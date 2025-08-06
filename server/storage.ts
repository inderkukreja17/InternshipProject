import { S3Client, ListObjectsV2Command, GetObjectCommand, GetObjectTaggingCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { createReadStream } from "fs";
import { type S3File, type SearchFilters, type SearchResults } from "@shared/schema";

export interface IS3Storage {
  searchFiles(filters: SearchFilters): Promise<SearchResults>;
  downloadFile(bucketName: string, key: string): Promise<string>;
  generateBulkDownloadUrls(bucketName: string, keys: string[]): Promise<{ key: string; url: string }[]>;
  uploadFile(bucketName: string, filePath: string, originalName: string, prefix?: string): Promise<{ key: string; url: string }>;
}

export class S3Storage implements IS3Storage {
  private s3Client: S3Client;

  constructor() {
    this.s3Client = new S3Client({
      region: process.env.AWS_REGION || "eu-north-1",
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "",
      },
    });
  }

  async searchFiles(filters: SearchFilters): Promise<SearchResults> {
    const startTime = Date.now();
    const bucketName = filters.bucketName || process.env.DEFAULT_BUCKET_NAME || "";
    
    if (!bucketName) {
      throw new Error("Bucket name is required");
    }

    try {
      const command = new ListObjectsV2Command({
        Bucket: bucketName,
        Prefix: filters.prefix || undefined,
        MaxKeys: 1000, // AWS limit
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
        etag: obj.ETag || "",
        contentType: this.getContentType(obj.Key || ""),
        prefix: this.extractPrefix(obj.Key || ""),
      }));

      // Apply client-side filters
      files = this.applyFilters(files, filters);

      // Get tags for filtered files (limited to avoid too many requests)
      const filesWithTags = await this.enrichWithTags(bucketName, files.slice(0, 50));

      return {
        files: filesWithTags,
        total: files.length,
        searchTime: Date.now() - startTime,
      };
    } catch (error) {
      console.error("S3 search error:", error);
      throw new Error("Failed to search files in S3 bucket");
    }
  }

  async downloadFile(bucketName: string, key: string): Promise<string> {
    try {
      const command = new GetObjectCommand({
        Bucket: bucketName,
        Key: key,
      });

      // Generate presigned URL valid for 1 hour
      const signedUrl = await getSignedUrl(this.s3Client, command, { 
        expiresIn: 3600 
      });

      return signedUrl;
    } catch (error) {
      console.error("S3 download error:", error);
      throw new Error("Failed to generate download URL");
    }
  }

  async generateBulkDownloadUrls(bucketName: string, keys: string[]): Promise<{ key: string; url: string }[]> {
    try {
      const urls = await Promise.all(
        keys.map(async (key) => ({
          key,
          url: await this.downloadFile(bucketName, key),
        }))
      );

      return urls;
    } catch (error) {
      console.error("Bulk download error:", error);
      throw new Error("Failed to generate bulk download URLs");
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

  async uploadFile(bucketName: string, filePath: string, originalName: string, prefix?: string): Promise<{ key: string; url: string }> {
    // Clean the key to avoid double slashes
    const cleanPrefix = prefix?.replace(/^\/+|\/+$/g, '') || '';
    const key = cleanPrefix ? `${cleanPrefix}/${originalName}` : originalName;
    
    console.log(`S3 Upload: ${originalName} -> ${bucketName}/${key}`);
    
    try {
      const fs = require('fs').promises;
      
      // Check if file exists and get its stats
      const fileStats = await fs.stat(filePath);
      console.log(`File size: ${fileStats.size} bytes`);
      
      const fileBuffer = await fs.readFile(filePath);
      
      const command = new PutObjectCommand({
        Bucket: bucketName,
        Key: key,
        Body: fileBuffer,
        ContentType: this.getContentType(originalName),
        ContentLength: fileStats.size,
      });

      console.log("Sending to S3...");
      const result = await this.s3Client.send(command);
      console.log("S3 upload result:", result);
      
      // Generate a presigned URL for immediate access
      const getCommand = new GetObjectCommand({
        Bucket: bucketName,
        Key: key,
      });
      
      const url = await getSignedUrl(this.s3Client, getCommand, { expiresIn: 3600 });
      
      return { key, url };
    } catch (error) {
      console.error("S3 upload error:", error);
      if (error instanceof Error) {
        console.error("Error details:", {
          name: error.name,
          message: error.message,
          stack: error.stack
        });
      }
      throw new Error(`Failed to upload file to S3: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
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
        toDate.setHours(23, 59, 59, 999); // End of day
        if (file.lastModified > toDate) {
          return false;
        }
      }

      // Tags filter
      if (filters.tags && file.tags) {
        const searchTags = filters.tags.split(',').map(tag => tag.trim().toLowerCase());
        const fileTags = Object.keys(file.tags).concat(Object.values(file.tags))
          .map(tag => tag.toLowerCase());
        
        const hasMatchingTag = searchTags.some(searchTag =>
          fileTags.some(fileTag => fileTag.includes(searchTag))
        );
        
        if (!hasMatchingTag) {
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
    if (parts.length > 1) {
      return parts.slice(0, -1).join('/') + '/';
    }
    return '';
  }

  private getFileExtension(fileName: string): string {
    const lastDot = fileName.lastIndexOf('.');
    return lastDot > 0 ? fileName.substring(lastDot + 1).toLowerCase() : '';
  }

  private getContentType(key: string): string {
    const extension = this.getFileExtension(key);
    const mimeTypes: Record<string, string> = {
      pdf: 'application/pdf',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      gif: 'image/gif',
      csv: 'text/csv',
      txt: 'text/plain',
      docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    };
    
    return mimeTypes[extension] || 'application/octet-stream';
  }
}

export const s3Storage = new S3Storage();
