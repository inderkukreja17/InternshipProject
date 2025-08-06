import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { s3Storage } from "./storage";
import { searchFiltersSchema, downloadRequestSchema, bulkDownloadRequestSchema } from "@shared/schema";
import { z } from "zod";

// Configure multer for file uploads
const upload = multer({ dest: 'uploads/' });

export async function registerRoutes(app: Express): Promise<Server> {
  // Search files endpoint
  app.post("/api/search", async (req, res) => {
    try {
      const filters = searchFiltersSchema.parse(req.body);
      const results = await s3Storage.searchFiles(filters);
      res.json(results);
    } catch (error) {
      console.error("Search error:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Invalid search parameters",
          errors: error.errors 
        });
      }
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to search files" 
      });
    }
  });

  // Download single file endpoint
  app.post("/api/download", async (req, res) => {
    try {
      const { bucketName, key } = downloadRequestSchema.parse(req.body);
      const downloadUrl = await s3Storage.downloadFile(bucketName, key);
      res.json({ downloadUrl });
    } catch (error) {
      console.error("Download error:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Invalid download parameters",
          errors: error.errors 
        });
      }
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to generate download URL" 
      });
    }
  });

  // Bulk download endpoint
  app.post("/api/download/bulk", async (req, res) => {
    try {
      const { bucketName, keys } = bulkDownloadRequestSchema.parse(req.body);
      
      if (keys.length > 50) {
        return res.status(400).json({ 
          message: "Too many files selected. Maximum 50 files allowed for bulk download." 
        });
      }

      const downloadUrls = await s3Storage.generateBulkDownloadUrls(bucketName, keys);
      res.json({ downloads: downloadUrls });
    } catch (error) {
      console.error("Bulk download error:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Invalid bulk download parameters",
          errors: error.errors 
        });
      }
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to generate bulk download URLs" 
      });
    }
  });

  // File upload endpoint
  app.post("/api/upload", upload.single('file'), async (req, res) => {
    try {
      console.log("Upload request received:", {
        file: req.file ? { name: req.file.originalname, size: req.file.size } : null,
        body: req.body
      });

      if (!req.file) {
        return res.status(400).json({ message: "No file provided" });
      }

      const { bucketName, prefix } = req.body;
      
      if (!bucketName) {
        return res.status(400).json({ message: "Bucket name is required" });
      }

      console.log(`Starting upload: ${req.file.originalname} to ${bucketName}/${prefix || 'root'}`);

      const result = await s3Storage.uploadFile(
        bucketName,
        req.file.path,
        req.file.originalname,
        prefix || ''
      );

      console.log("Upload successful:", result.key);

      // Clean up temporary file
      const fs = require('fs').promises;
      try {
        await fs.unlink(req.file.path);
      } catch (cleanupError) {
        console.warn("Failed to cleanup temporary file:", cleanupError);
      }

      res.json({ 
        message: "File uploaded successfully",
        key: result.key,
        url: result.url 
      });
    } catch (error) {
      console.error("Upload error:", error);
      
      // Clean up temporary file on error
      if (req.file?.path) {
        const fs = require('fs').promises;
        try {
          await fs.unlink(req.file.path);
        } catch (cleanupError) {
          console.warn("Failed to cleanup temporary file on error:", cleanupError);
        }
      }

      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to upload file" 
      });
    }
  });

  // Health check endpoint
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  const httpServer = createServer(app);
  return httpServer;
}
