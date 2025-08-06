import { S3Client, ListObjectsV2Command, GetObjectCommand, GetObjectTaggingCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { promises as fs } from "fs";
import { env } from "../config/environment";
import { S3Error, NotFoundError } from "../utils/errors";
import { type S3File, type SearchFilters, type SearchResults } from "@shared/schema";

export interface S3UploadResult {
  key: string;
  url: string;
  etag: string;
  size: number;
}

export interface S3ServiceConfig {
  defaultBucket?: string;
  defaultRegion?: string;
  urlExpirationTime?: number;
}

class S3EnhancedService {
  private s3Client: S3Client;
  private config: S3ServiceConfig;

  constructor(config: S3ServiceConfig = {}) {
    this.config = {
      defaultBucket: env.get("DEFAULT_BUCKET_NAME"),
      defaultRegion: env.get("AWS_REGION"),
      urlExpirationTime: 3600, // 1 hour
      ...config,
    };

    this.s3Client = new S3Client(env.getAWSConfig());
  }

  async searchFiles(filters: SearchFilters): Promise<SearchResults> {
    const startTime = Date.now();
    const bucketName = filters.bucketName || this.config.defaultBucket;
    
    if (!bucketName) {
      throw new S3Error("Bucket name is required and no default bucket configured");
    }

    try {
      const command = new ListObjectsV2Command({
        Bucket: bucketName,
        Prefix: filters.prefix || undefined,
        MaxKeys: 1000,
      });

      const response = await this.s3Client.send(command);
      
      if (!response.Contents) {
        return {
          files: [],
          total: 0,
          searchTime: Date.now() - startTime,
        };
      }

      let files: S3File[] = response.Contents.map(obj => ({
        key: obj.Key || "",
        name: this.extractFileName(obj.Key || ""),
        size: obj.Size || 0,
        lastModified: obj.LastModified || new Date(),
        etag: obj.ETag?.replace(/"/g, '') || "",
        contentType: this.getContentTypeFromExtension(obj.Key || ""),
        prefix: this.extractPrefix(obj.Key || ""),
      }));

      // Apply client-side filtering
      files = this.applyFilters(files, filters);

      // Add tags if requested
      if (filters.tags) {
        files = await this.enrichWithTags(bucketName, files);
      }

      return {
        files,
        total: files.length,
        searchTime: Date.now() - startTime,
      };
    } catch (error) {
      console.error("S3 search error:", error);
      throw new S3Error("Failed to search files", error as Error);
    }
  }

  async uploadFile(
    bucketName: string,
    filePath: string,
    key: string,
    options: {
      contentType?: string;
      metadata?: Record<string, string>;
      tags?: Record<string, string>;
    } = {}
  ): Promise<S3UploadResult> {
    if (!bucketName) {
      throw new S3Error("Bucket name is required");
    }

    try {
      const fileStats = await fs.stat(filePath);
      const fileBuffer = await fs.readFile(filePath);
      
      const command = new PutObjectCommand({
        Bucket: bucketName,
        Key: key,
        Body: fileBuffer,
        ContentType: options.contentType || this.getContentTypeFromExtension(key),
        ContentLength: fileStats.size,
        Metadata: options.metadata,
        Tagging: options.tags ? this.formatTags(options.tags) : undefined,
      });

      const result = await this.s3Client.send(command);
      
      // Generate presigned URL for immediate access
      const url = await this.generateDownloadUrl(bucketName, key);
      
      return {
        key,
        url,
        etag: result.ETag?.replace(/"/g, '') || "",
        size: fileStats.size,
      };
    } catch (error) {
      console.error("S3 upload error:", error);
      throw new S3Error("Failed to upload file", error as Error);
    }
  }

  async generateDownloadUrl(bucketName: string, key: string): Promise<string> {
    try {
      const command = new GetObjectCommand({
        Bucket: bucketName,
        Key: key,
      });
      
      return await getSignedUrl(this.s3Client, command, { 
        expiresIn: this.config.urlExpirationTime 
      });
    } catch (error) {
      console.error("Failed to generate download URL:", error);
      throw new S3Error("Failed to generate download URL", error as Error);
    }
  }

  async generateBulkDownloadUrls(
    bucketName: string, 
    keys: string[]
  ): Promise<{ key: string; url: string }[]> {
    const maxConcurrent = 10;
    const results: { key: string; url: string }[] = [];
    
    for (let i = 0; i < keys.length; i += maxConcurrent) {
      const batch = keys.slice(i, i + maxConcurrent);
      const batchPromises = batch.map(async (key) => {
        try {
          const url = await this.generateDownloadUrl(bucketName, key);
          return { key, url };
        } catch (error) {
          console.error(`Failed to generate URL for ${key}:`, error);
          throw new S3Error(`Failed to generate download URL for ${key}`, error as Error);
        }
      });

      const batchResults = await Promise.all(batchPromises);
      results.push(...batchResults);
    }

    return results;
  }

  async checkFileExists(bucketName: string, key: string): Promise<boolean> {
    try {
      const command = new GetObjectCommand({
        Bucket: bucketName,
        Key: key,
      });
      
      await this.s3Client.send(command);
      return true;
    } catch (error: any) {
      if (error.name === 'NoSuchKey') {
        return false;
      }
      throw new S3Error("Failed to check file existence", error);
    }
  }

  private async enrichWithTags(bucketName: string, files: S3File[]): Promise<S3File[]> {
    return Promise.all(
      files.map(async (file) => {
        try {
          const taggingCommand = new GetObjectTaggingCommand({
            Bucket: bucketName,
            Key: file.key,
          });
          
          const taggingResponse = await this.s3Client.send(taggingCommand);
          const tags = taggingResponse.TagSet?.reduce((acc, tag) => {
            if (tag.Key && tag.Value) {
              acc[tag.Key] = tag.Value;
            }
            return acc;
          }, {} as Record<string, string>) || {};

          return { ...file, tags };
        } catch (error) {
          // Tags might not be available, continue without them
          return file;
        }
      })
    );
  }

  private applyFilters(files: S3File[], filters: SearchFilters): S3File[] {
    return files.filter(file => {
      // File name filter
      if (filters.fileName) {
        const searchTerm = filters.fileName.toLowerCase();
        const fileName = file.name.toLowerCase();
        if (!fileName.includes(searchTerm)) {
          return false;
        }
      }

      // File type filter
      if (filters.fileType && filters.fileType !== 'all') {
        const extension = this.getFileExtension(file.name);
        if (extension !== filters.fileType.toLowerCase().replace('.', '')) {
          return false;
        }
      }

      // Size range filter
      const fileSizeMB = file.size / (1024 * 1024);
      if (filters.minSize !== undefined && fileSizeMB < filters.minSize) {
        return false;
      }
      if (filters.maxSize !== undefined && fileSizeMB > filters.maxSize) {
        return false;
      }

      // Date range filter
      if (filters.dateFrom) {
        const fromDate = new Date(filters.dateFrom);
        if (file.lastModified < fromDate) {
          return false;
        }
      }
      if (filters.dateTo) {
        const toDate = new Date(filters.dateTo);
        if (file.lastModified > toDate) {
          return false;
        }
      }

      return true;
    });
  }

  private extractFileName(key: string): string {
    return key.split('/').pop() || key;
  }

  private extractPrefix(key: string): string {
    const parts = key.split('/');
    return parts.length > 1 ? parts.slice(0, -1).join('/') : '';
  }

  private getFileExtension(fileName: string): string {
    return fileName.split('.').pop()?.toLowerCase() || '';
  }

  private getContentTypeFromExtension(fileName: string): string {
    const extension = this.getFileExtension(fileName);
    const mimeTypes: Record<string, string> = {
      'jpg': 'image/jpeg',
      'jpeg': 'image/jpeg',
      'png': 'image/png',
      'gif': 'image/gif',
      'pdf': 'application/pdf',
      'txt': 'text/plain',
      'csv': 'text/csv',
      'json': 'application/json',
      'xml': 'application/xml',
      'zip': 'application/zip',
      'mp4': 'video/mp4',
      'mp3': 'audio/mpeg',
    };

    return mimeTypes[extension] || 'application/octet-stream';
  }

  private formatTags(tags: Record<string, string>): string {
    return Object.entries(tags)
      .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
      .join('&');
  }
}

export const s3EnhancedService = new S3EnhancedService();