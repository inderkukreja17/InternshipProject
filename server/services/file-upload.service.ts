import multer from "multer";
import { promises as fs } from "fs";
import path from "path";
import { env } from "../config/environment";
import { AppError } from "../utils/errors";

export interface UploadResult {
  key: string;
  url: string;
  originalName: string;
  size: number;
  mimeType: string;
}

export interface UploadOptions {
  bucketName: string;
  prefix?: string;
  allowedTypes?: string[];
  maxSize?: number;
}

class FileUploadService {
  private upload: multer.Multer;

  constructor() {
    const uploadDir = env.get("UPLOAD_DIR");
    const maxFileSize = env.get("MAX_FILE_SIZE");
    
    // Ensure upload directory exists
    this.ensureUploadDir(uploadDir);
    
    this.upload = multer({
      dest: uploadDir,
      limits: {
        fileSize: maxFileSize,
        files: 1,
      },
      fileFilter: (req, file, cb) => {
        // Basic file validation
        if (!file.originalname) {
          return cb(new AppError("Invalid file", 400));
        }
        
        // Check for dangerous file extensions
        const dangerousExtensions = ['.exe', '.bat', '.sh', '.php', '.jsp'];
        const extension = path.extname(file.originalname).toLowerCase();
        
        if (dangerousExtensions.includes(extension)) {
          return cb(new AppError("File type not allowed", 400));
        }
        
        cb(null, true);
      },
    });
  }

  private async ensureUploadDir(dir: string): Promise<void> {
    try {
      await fs.mkdir(dir, { recursive: true });
    } catch (error) {
      console.error("Failed to create upload directory:", error);
      throw new AppError("Upload directory setup failed", 500);
    }
  }

  public getMulterMiddleware() {
    return this.upload.single('file');
  }

  public async validateUpload(
    file: Express.Multer.File | undefined,
    options: UploadOptions
  ): Promise<void> {
    if (!file) {
      throw new AppError("No file provided", 400);
    }

    if (!options.bucketName) {
      throw new AppError("Bucket name is required", 400);
    }

    // Validate file type if restrictions are set
    if (options.allowedTypes && options.allowedTypes.length > 0) {
      const extension = path.extname(file.originalname).toLowerCase().replace('.', '');
      if (!options.allowedTypes.includes(extension)) {
        throw new AppError(
          `File type .${extension} not allowed. Allowed types: ${options.allowedTypes.join(', ')}`,
          400
        );
      }
    }

    // Validate file size if custom limit is set
    if (options.maxSize && file.size > options.maxSize) {
      throw new AppError(
        `File too large. Maximum size: ${this.formatFileSize(options.maxSize)}`,
        400
      );
    }
  }

  public async cleanupTempFile(filePath: string): Promise<void> {
    try {
      await fs.unlink(filePath);
    } catch (error) {
      console.warn("Failed to cleanup temporary file:", error);
      // Don't throw error for cleanup failures
    }
  }

  public generateUploadKey(originalName: string, prefix?: string): string {
    // Clean the prefix to avoid double slashes
    const cleanPrefix = prefix?.replace(/^\/+|\/+$/g, '') || '';
    
    // Sanitize file name
    const sanitizedName = this.sanitizeFileName(originalName);
    
    return cleanPrefix ? `${cleanPrefix}/${sanitizedName}` : sanitizedName;
  }

  private sanitizeFileName(fileName: string): string {
    // Remove or replace dangerous characters
    return fileName
      .replace(/[^a-zA-Z0-9.-]/g, '_') // Replace special chars with underscore
      .replace(/_{2,}/g, '_') // Replace multiple underscores with single
      .replace(/^_|_$/g, ''); // Remove leading/trailing underscores
  }

  private formatFileSize(bytes: number): string {
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 Bytes';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  }

  public getFileInfo(file: Express.Multer.File) {
    return {
      originalName: file.originalname,
      size: file.size,
      mimeType: file.mimetype,
      path: file.path,
    };
  }
}

export const fileUploadService = new FileUploadService();