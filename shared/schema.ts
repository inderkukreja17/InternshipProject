import { z } from "zod";

// S3 File interface
export interface S3File {
  key: string;
  name: string;
  size: number;
  lastModified: Date;
  etag: string;
  contentType?: string;
  tags?: Record<string, string>;
  prefix?: string;
}

// Search filters schema
export const searchFiltersSchema = z.object({
  bucketName: z.string().optional(),
  fileName: z.string().optional(),
  fileType: z.string().optional(),
  minSize: z.number().min(0).optional(),
  maxSize: z.number().min(0).optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  prefix: z.string().optional(),
  tags: z.string().optional(),
});

export type SearchFilters = z.infer<typeof searchFiltersSchema>;

// Search results interface
export interface SearchResults {
  files: S3File[];
  total: number;
  searchTime: number;
}

// Download request schema
export const downloadRequestSchema = z.object({
  bucketName: z.string(),
  key: z.string(),
});

export type DownloadRequest = z.infer<typeof downloadRequestSchema>;

// Bulk download request schema
export const bulkDownloadRequestSchema = z.object({
  bucketName: z.string(),
  keys: z.array(z.string()),
});

export type BulkDownloadRequest = z.infer<typeof bulkDownloadRequestSchema>;
