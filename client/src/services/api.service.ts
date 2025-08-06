import { type SearchFilters, type SearchResults, type DownloadRequest, type BulkDownloadRequest } from "@shared/schema";

class ApiError extends Error {
  constructor(
    public message: string,
    public status: number,
    public errors?: any[]
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

class ApiService {
  private baseUrl: string;

  constructor(baseUrl: string = '') {
    this.baseUrl = baseUrl;
  }

  private async request<T>(
    endpoint: string,
    options: {
      method?: string;
      body?: any;
      headers?: Record<string, string>;
    } = {}
  ): Promise<T> {
    const { method = 'GET', body, headers = {} } = options;

    const url = `${this.baseUrl}${endpoint}`;
    const config: RequestInit = {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      credentials: 'include', // Include cookies for sessions
    };

    if (body && method !== 'GET') {
      config.body = JSON.stringify(body);
    }

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ 
          message: 'An error occurred',
          status: response.status 
        }));
        
        throw new ApiError(
          errorData.message || 'Request failed',
          response.status,
          errorData.errors
        );
      }

      return await response.json();
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      
      // Network or other errors
      throw new ApiError(
        error instanceof Error ? error.message : 'Network error occurred',
        0
      );
    }
  }

  private async uploadRequest<T>(
    endpoint: string,
    formData: FormData
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    
    try {
      const response = await fetch(url, {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ 
          message: 'Upload failed',
          status: response.status 
        }));
        
        throw new ApiError(
          errorData.message || 'Upload failed',
          response.status,
          errorData.errors
        );
      }

      return await response.json();
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      
      throw new ApiError(
        error instanceof Error ? error.message : 'Upload error occurred',
        0
      );
    }
  }

  // File search
  async searchFiles(filters: SearchFilters): Promise<SearchResults> {
    return this.request<SearchResults>('/api/search', {
      method: 'POST',
      body: filters,
    });
  }

  // Single file download
  async getDownloadUrl(request: DownloadRequest): Promise<{ downloadUrl: string }> {
    return this.request<{ downloadUrl: string }>('/api/download', {
      method: 'POST',
      body: request,
    });
  }

  // Bulk download
  async getBulkDownloadUrls(request: BulkDownloadRequest): Promise<{ downloads: { key: string; url: string }[] }> {
    return this.request<{ downloads: { key: string; url: string }[] }>('/api/download/bulk', {
      method: 'POST',
      body: request,
    });
  }

  // File upload
  async uploadFile(
    file: File,
    bucketName: string,
    prefix?: string
  ): Promise<{
    message: string;
    key: string;
    url: string;
    size: number;
    etag: string;
  }> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('bucketName', bucketName);
    if (prefix) {
      formData.append('prefix', prefix);
    }

    return this.uploadRequest('/api/upload', formData);
  }

  // Health check
  async healthCheck(): Promise<{ status: string; timestamp: string }> {
    return this.request<{ status: string; timestamp: string }>('/api/health');
  }

  // Batch operations with progress tracking
  async uploadMultipleFiles(
    files: File[],
    bucketName: string,
    prefix?: string,
    onProgress?: (completed: number, total: number, currentFile: string) => void
  ): Promise<Array<{
    file: File;
    result?: any;
    error?: string;
  }>> {
    const results: Array<{
      file: File;
      result?: any;
      error?: string;
    }> = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      
      try {
        onProgress?.(i, files.length, file.name);
        
        const result = await this.uploadFile(file, bucketName, prefix);
        results.push({ file, result });
        
        onProgress?.(i + 1, files.length, file.name);
      } catch (error) {
        const errorMessage = error instanceof ApiError ? error.message : 'Upload failed';
        results.push({ file, error: errorMessage });
      }
    }

    return results;
  }
}

// Singleton instance
export const apiService = new ApiService();
export { ApiError };
export type { ApiService };