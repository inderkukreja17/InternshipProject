import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { s3EnhancedService } from "./services/s3-enhanced.service";
import { fileUploadService } from "./services/file-upload.service";
import { handleAsyncError, ValidationError, AppError } from "./utils/errors";
import { searchFiltersSchema, downloadRequestSchema, bulkDownloadRequestSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Search files endpoint
  app.post("/api/search", handleAsyncError(async (req: Request, res: Response) => {
    const result = searchFiltersSchema.safeParse(req.body);
    if (!result.success) {
      throw new ValidationError("Invalid search parameters", result.error.errors);
    }

    const searchResults = await s3EnhancedService.searchFiles(result.data);
    res.json(searchResults);
  }));

  // Download single file endpoint
  app.post("/api/download", handleAsyncError(async (req: Request, res: Response) => {
    const result = downloadRequestSchema.safeParse(req.body);
    if (!result.success) {
      throw new ValidationError("Invalid download parameters", result.error.errors);
    }

    const { bucketName, key } = result.data;
    const downloadUrl = await s3EnhancedService.generateDownloadUrl(bucketName, key);
    res.json({ downloadUrl });
  }));

  // Bulk download endpoint
  app.post("/api/download/bulk", handleAsyncError(async (req: Request, res: Response) => {
    const result = bulkDownloadRequestSchema.safeParse(req.body);
    if (!result.success) {
      throw new ValidationError("Invalid bulk download parameters", result.error.errors);
    }

    const { bucketName, keys } = result.data;
    
    if (keys.length > 50) {
      throw new AppError("Too many files selected. Maximum 50 files allowed for bulk download.", 400);
    }

    const downloadUrls = await s3EnhancedService.generateBulkDownloadUrls(bucketName, keys);
    res.json({ downloads: downloadUrls });
  }));

  // File upload endpoint
  app.post("/api/upload", fileUploadService.getMulterMiddleware(), handleAsyncError(async (req: Request, res: Response) => {
    console.log("Upload request received:", {
      file: req.file ? { name: req.file.originalname, size: req.file.size } : null,
      body: req.body
    });

    const { bucketName, prefix } = req.body;
    const uploadOptions = { bucketName, prefix };

    // Validate upload
    await fileUploadService.validateUpload(req.file, uploadOptions);

    const fileInfo = fileUploadService.getFileInfo(req.file!);
    const uploadKey = fileUploadService.generateUploadKey(fileInfo.originalName, prefix);

    console.log(`Starting upload: ${fileInfo.originalName} to ${bucketName}/${uploadKey}`);

    try {
      const result = await s3EnhancedService.uploadFile(
        bucketName,
        fileInfo.path,
        uploadKey,
        {
          contentType: fileInfo.mimeType,
          metadata: {
            originalName: fileInfo.originalName,
            uploadedAt: new Date().toISOString(),
          }
        }
      );

      console.log("Upload successful:", result.key);

      // Clean up temporary file
      await fileUploadService.cleanupTempFile(fileInfo.path);

      res.json({ 
        message: "File uploaded successfully",
        key: result.key,
        url: result.url,
        size: result.size,
        etag: result.etag
      });
    } catch (error) {
      // Clean up temporary file on error
      if (req.file?.path) {
        await fileUploadService.cleanupTempFile(req.file.path);
      }
      throw error; // Re-throw to be handled by error middleware
    }
  }));

  // Health check endpoint
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  const httpServer = createServer(app);
  return httpServer;
}
