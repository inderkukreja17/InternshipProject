import { useState, useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiService, ApiError } from '@/services/api.service';
import { appConfig } from '@/config/app.config';
import { useToast } from '@/hooks/use-toast';

interface UploadProgress {
  completed: number;
  total: number;
  currentFile: string;
  percentage: number;
}

interface UploadResult {
  file: File;
  result?: {
    message: string;
    key: string;
    url: string;
    size: number;
    etag: string;
  };
  error?: string;
}

interface UseUploadOptions {
  bucketName: string;
  prefix?: string;
  onProgress?: (progress: UploadProgress) => void;
  onComplete?: (results: UploadResult[]) => void;
  onError?: (error: string) => void;
}

export function useUpload(options: UseUploadOptions) {
  const { bucketName, prefix, onProgress, onComplete, onError } = options;
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [results, setResults] = useState<UploadResult[]>([]);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const validateFiles = useCallback((files: File[]): { valid: File[]; invalid: Array<{ file: File; reason: string }> } => {
    const valid: File[] = [];
    const invalid: Array<{ file: File; reason: string }> = [];

    const maxFiles = appConfig.getMaxFileCount();
    const maxFileSize = appConfig.getPath('upload', 'maxFileSize');

    if (files.length > maxFiles) {
      files.slice(maxFiles).forEach(file => {
        invalid.push({ file, reason: `Exceeds maximum file count (${maxFiles})` });
      });
      files = files.slice(0, maxFiles);
    }

    files.forEach(file => {
      if (!appConfig.isFileSizeValid(file.size)) {
        invalid.push({ 
          file, 
          reason: `File too large (max: ${appConfig.formatFileSize(maxFileSize)})` 
        });
        return;
      }

      if (!appConfig.isFileTypeAllowed(file.name)) {
        invalid.push({ 
          file, 
          reason: 'File type not allowed' 
        });
        return;
      }

      valid.push(file);
    });

    return { valid, invalid };
  }, []);

  const uploadMutation = useMutation({
    mutationFn: async (files: File[]) => {
      setResults([]);
      
      const { valid, invalid } = validateFiles(files);
      
      if (invalid.length > 0) {
        const invalidResults: UploadResult[] = invalid.map(({ file, reason }) => ({
          file,
          error: reason,
        }));
        setResults(prev => [...prev, ...invalidResults]);

        // Show validation errors
        invalid.forEach(({ file, reason }) => {
          toast({
            title: "Upload Error",
            description: `${file.name}: ${reason}`,
            variant: "destructive",
          });
        });
      }

      if (valid.length === 0) {
        throw new Error('No valid files to upload');
      }

      const uploadResults = await apiService.uploadMultipleFiles(
        valid,
        bucketName,
        prefix,
        (completed, total, currentFile) => {
          const progressData: UploadProgress = {
            completed,
            total,
            currentFile,
            percentage: Math.round((completed / total) * 100),
          };
          setProgress(progressData);
          onProgress?.(progressData);
        }
      );

      return [...(invalid.map(({ file, reason }) => ({ file, error: reason }))), ...uploadResults];
    },
    onSuccess: (results) => {
      setResults(results);
      setProgress(null);
      
      const successful = results.filter(r => 'result' in r && r.result);
      const failed = results.filter(r => 'error' in r && r.error);

      if (successful.length > 0) {
        toast({
          title: "Upload Complete",
          description: `${successful.length} file(s) uploaded successfully`,
        });

        // Invalidate search queries to refresh file list
        queryClient.invalidateQueries({ queryKey: ['/api/search'] });
      }

      if (failed.length > 0) {
        toast({
          title: "Upload Issues",
          description: `${failed.length} file(s) failed to upload`,
          variant: "destructive",
        });
      }

      onComplete?.(results);
    },
    onError: (error) => {
      setProgress(null);
      const errorMessage = error instanceof ApiError ? error.message : 'Upload failed';
      
      toast({
        title: "Upload Failed",
        description: errorMessage,
        variant: "destructive",
      });

      onError?.(errorMessage);
    },
  });

  const uploadFiles = useCallback((files: File[]) => {
    if (!bucketName) {
      toast({
        title: "Configuration Error",
        description: "Bucket name is required",
        variant: "destructive",
      });
      return;
    }

    uploadMutation.mutate(files);
  }, [bucketName, uploadMutation, toast]);

  const uploadSingleFile = useCallback((file: File) => {
    uploadFiles([file]);
  }, [uploadFiles]);

  const reset = useCallback(() => {
    setProgress(null);
    setResults([]);
    uploadMutation.reset();
  }, [uploadMutation]);

  return {
    uploadFiles,
    uploadSingleFile,
    reset,
    isUploading: uploadMutation.isPending,
    progress,
    results,
    error: uploadMutation.error,
    isSuccess: uploadMutation.isSuccess,
    isError: uploadMutation.isError,
  };
}

export type { UploadProgress, UploadResult, UseUploadOptions };