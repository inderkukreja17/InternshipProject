import { apiRequest } from "@/lib/queryClient";
import { type SearchFilters, type SearchResults } from "@shared/schema";

export const searchFiles = async (filters: SearchFilters): Promise<SearchResults> => {
  const response = await apiRequest("POST", "/api/search", filters);
  return response.json();
};

export const downloadFile = async (bucketName: string, key: string): Promise<void> => {
  const response = await apiRequest("POST", "/api/download", { bucketName, key });
  const { downloadUrl } = await response.json();
  
  // Open download URL in new window
  window.open(downloadUrl, '_blank');
};

export const downloadFiles = async (bucketName: string, keys: string[]): Promise<void> => {
  const response = await apiRequest("POST", "/api/download/bulk", { bucketName, keys });
  const { downloads } = await response.json();
  
  // Open each download URL in sequence with small delay
  downloads.forEach(({ url }: { url: string }, index: number) => {
    setTimeout(() => {
      window.open(url, '_blank');
    }, index * 100); // Stagger downloads by 100ms
  });
};
