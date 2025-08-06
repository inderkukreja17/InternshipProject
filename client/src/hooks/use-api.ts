import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiService, ApiError } from '@/services/api.service';
import { useToast } from '@/hooks/use-toast';
import { type SearchFilters, type DownloadRequest, type BulkDownloadRequest } from '@shared/schema';

// Search files hook
export function useSearchFiles(filters: SearchFilters, enabled: boolean = true) {
  return useQuery({
    queryKey: ['/api/search', filters],
    queryFn: () => apiService.searchFiles(filters),
    enabled,
    staleTime: 30000, // 30 seconds
    retry: (failureCount, error) => {
      // Don't retry on client errors (4xx)
      if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
        return false;
      }
      return failureCount < 3;
    },
  });
}

// Download single file hook
export function useDownloadFile() {
  const { toast } = useToast();

  return useMutation({
    mutationFn: (request: DownloadRequest) => apiService.getDownloadUrl(request),
    onSuccess: (data) => {
      // Automatically trigger download
      const link = document.createElement('a');
      link.href = data.downloadUrl;
      link.download = ''; // Let browser determine filename
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast({
        title: "Download Started",
        description: "Your file download should begin shortly",
      });
    },
    onError: (error) => {
      const message = error instanceof ApiError ? error.message : 'Download failed';
      toast({
        title: "Download Failed",
        description: message,
        variant: "destructive",
      });
    },
  });
}

// Bulk download hook
export function useBulkDownload() {
  const { toast } = useToast();

  return useMutation({
    mutationFn: (request: BulkDownloadRequest) => apiService.getBulkDownloadUrls(request),
    onSuccess: (data) => {
      // Trigger all downloads
      data.downloads.forEach((download, index) => {
        setTimeout(() => {
          const link = document.createElement('a');
          link.href = download.url;
          link.download = ''; // Let browser determine filename
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        }, index * 500); // Stagger downloads to avoid browser limits
      });

      toast({
        title: "Bulk Download Started",
        description: `Downloading ${data.downloads.length} files...`,
      });
    },
    onError: (error) => {
      const message = error instanceof ApiError ? error.message : 'Bulk download failed';
      toast({
        title: "Bulk Download Failed",
        description: message,
        variant: "destructive",
      });
    },
  });
}

// Health check hook
export function useHealthCheck(enabled: boolean = false) {
  return useQuery({
    queryKey: ['/api/health'],
    queryFn: () => apiService.healthCheck(),
    enabled,
    refetchInterval: 60000, // Check every minute when enabled
    retry: false, // Don't retry health checks
  });
}

// Generic API mutation hook for custom endpoints
export function useApiMutation<TData = unknown, TVariables = unknown>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  options?: {
    onSuccess?: (data: TData, variables: TVariables) => void;
    onError?: (error: Error, variables: TVariables) => void;
    invalidateQueries?: string[];
  }
) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn,
    onSuccess: (data, variables) => {
      // Invalidate specified queries
      if (options?.invalidateQueries) {
        options.invalidateQueries.forEach(queryKey => {
          queryClient.invalidateQueries({ queryKey: [queryKey] });
        });
      }

      options?.onSuccess?.(data, variables);
    },
    onError: (error, variables) => {
      const message = error instanceof ApiError ? error.message : 'Operation failed';
      
      if (!options?.onError) {
        // Default error handling
        toast({
          title: "Error",
          description: message,
          variant: "destructive",
        });
      }

      options?.onError?.(error, variables);
    },
  });
}

// Auto-refresh hook for real-time updates
export function useAutoRefresh(
  queryKeys: string[],
  interval: number = 30000,
  enabled: boolean = true
) {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: ['auto-refresh', ...queryKeys],
    queryFn: async () => {
      // This doesn't actually fetch data, just triggers invalidation
      queryKeys.forEach(key => {
        queryClient.invalidateQueries({ queryKey: [key] });
      });
      return null;
    },
    enabled,
    refetchInterval: interval,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });
}