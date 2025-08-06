import { useState } from "react";
import { Download, Table, Grid, ChevronLeft, ChevronRight, Search, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { type SearchResults, type S3File } from "@shared/schema";
import { downloadFiles } from "@/services/s3";
import FileTableRow from "./file-table-row";

interface FileResultsProps {
  results: SearchResults | null;
  isLoading: boolean;
  error: string | null;
}

export default function FileResults({ results, isLoading, error }: FileResultsProps) {
  const { toast } = useToast();
  const [selectedFiles, setSelectedFiles] = useState<Set<string>>(new Set());
  const [currentPage, setCurrentPage] = useState(1);
  const [isDownloading, setIsDownloading] = useState(false);
  
  const filesPerPage = 25;
  const files = results?.files || [];
  const totalFiles = results?.total || 0;
  const totalPages = Math.ceil(totalFiles / filesPerPage);
  const startIndex = (currentPage - 1) * filesPerPage;
  const endIndex = Math.min(startIndex + filesPerPage, totalFiles);
  const currentFiles = files.slice(startIndex, endIndex);

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedFiles(new Set(currentFiles.map(file => file.key)));
    } else {
      setSelectedFiles(new Set());
    }
  };

  const handleSelectFile = (fileKey: string, checked: boolean) => {
    const newSelectedFiles = new Set(selectedFiles);
    if (checked) {
      newSelectedFiles.add(fileKey);
    } else {
      newSelectedFiles.delete(fileKey);
    }
    setSelectedFiles(newSelectedFiles);
  };

  const handleBulkDownload = async () => {
    if (selectedFiles.size === 0) {
      toast({
        title: "No files selected",
        description: "Please select files to download",
        variant: "destructive",
      });
      return;
    }

    if (selectedFiles.size > 50) {
      toast({
        title: "Too many files selected",
        description: "Maximum 50 files allowed for bulk download",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsDownloading(true);
      const bucketName = process.env.VITE_DEFAULT_BUCKET_NAME || "";
      await downloadFiles(bucketName, Array.from(selectedFiles));
      
      toast({
        title: "Download started",
        description: `Downloading ${selectedFiles.size} files`,
      });
      
      setSelectedFiles(new Set());
    } catch (error) {
      toast({
        title: "Download failed",
        description: error instanceof Error ? error.message : "Failed to start download",
        variant: "destructive",
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const handleClearFilters = () => {
    setSelectedFiles(new Set());
    setCurrentPage(1);
  };

  // Loading state
  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            <span className="ml-3 text-slate-600 dark:text-slate-400">Searching files...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Error state
  if (error) {
    return (
      <Card className="bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800">
        <CardContent className="p-6">
          <div className="flex items-center space-x-3">
            <AlertTriangle className="h-5 w-5 text-red-500 flex-shrink-0" />
            <div>
              <h3 className="text-sm font-medium text-red-800 dark:text-red-200">Error occurred while searching files</h3>
              <p className="text-sm text-red-700 dark:text-red-300 mt-1">{error}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Empty state
  if (results && totalFiles === 0) {
    return (
      <Card>
        <CardContent className="text-center py-12">
          <div className="text-slate-400 dark:text-slate-500 mb-4">
            <Search className="h-12 w-12 mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100 mb-2">No files found</h3>
          <p className="text-slate-600 dark:text-slate-400 mb-4">
            Try adjusting your search criteria or check if the bucket name is correct.
          </p>
          <Button variant="ghost" onClick={handleClearFilters}>
            Clear all filters
          </Button>
        </CardContent>
      </Card>
    );
  }

  // No search performed yet
  if (!results) {
    return (
      <Card>
        <CardContent className="text-center py-12">
          <div className="text-slate-400 dark:text-slate-500 mb-4">
            <Search className="h-12 w-12 mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100 mb-2">Ready to search</h3>
          <p className="text-slate-600 dark:text-slate-400">
            Enter your search criteria above to find files in your S3 bucket.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      {/* Results Header */}
      <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
        <div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Search Results</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {totalFiles} files found in {results.searchTime}ms
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Button
            variant="outline"
            onClick={handleBulkDownload}
            disabled={selectedFiles.size === 0 || isDownloading}
            className="flex items-center space-x-2"
          >
            {isDownloading ? (
              <>
                <div className="animate-spin w-4 h-4 border-2 border-current border-t-transparent rounded-full" />
                <span>Downloading...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Download Selected ({selectedFiles.size})</span>
              </>
            )}
          </Button>
          
          <div className="flex border border-slate-300 dark:border-slate-600 rounded-lg overflow-hidden">
            <Button variant="ghost" size="sm" className="px-3 py-2 bg-primary/10 text-primary">
              <Table className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" className="px-3 py-2">
              <Grid className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Results Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
            <tr>
              <th className="px-6 py-3 text-left">
                <Checkbox
                  checked={currentFiles.length > 0 && currentFiles.every(file => selectedFiles.has(file.key))}
                  onCheckedChange={handleSelectAll}
                />
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                File Name
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Size
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Type
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Last Modified
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-700">
            {currentFiles.map((file) => (
              <FileTableRow
                key={file.key}
                file={file}
                isSelected={selectedFiles.has(file.key)}
                onSelect={(checked) => handleSelectFile(file.key, checked)}
              />
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center justify-between">
          <div className="text-sm text-slate-600 dark:text-slate-400">
            Showing {startIndex + 1} to {endIndex} of {totalFiles} results
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCurrentPage(currentPage - 1)}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            
            {/* Page numbers */}
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const pageNum = currentPage <= 3 ? i + 1 : currentPage - 2 + i;
              if (pageNum > totalPages) return null;
              
              return (
                <Button
                  key={pageNum}
                  variant={currentPage === pageNum ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setCurrentPage(pageNum)}
                >
                  {pageNum}
                </Button>
              );
            })}
            
            {currentPage < totalPages - 2 && <span className="px-2 text-slate-500 dark:text-slate-400">...</span>}
            
            {currentPage < totalPages - 2 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCurrentPage(totalPages)}
              >
                {totalPages}
              </Button>
            )}
            
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCurrentPage(currentPage + 1)}
              disabled={currentPage === totalPages}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
