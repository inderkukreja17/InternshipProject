import { useState } from "react";
import { X, Download, ExternalLink, AlertCircle } from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { type S3File } from "@shared/schema";
import { downloadFile } from "@/services/s3";

interface FilePreviewModalProps {
  file: S3File | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function FilePreviewModal({ file, isOpen, onClose }: FilePreviewModalProps) {
  const { toast } = useToast();
  const [previewError, setPreviewError] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  if (!file) return null;

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  const formatDate = (date: Date): string => {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZoneName: 'short'
    }).format(new Date(date));
  };

  const getFileExtension = (fileName: string): string => {
    return fileName.split('.').pop()?.toLowerCase() || '';
  };

  const isImageFile = (fileName: string): boolean => {
    const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg'];
    return imageExtensions.includes(getFileExtension(fileName));
  };

  const isTextFile = (fileName: string): boolean => {
    const textExtensions = ['txt', 'csv', 'json', 'xml', 'md', 'log'];
    return textExtensions.includes(getFileExtension(fileName));
  };

  const handleDownload = async () => {
    try {
      setIsDownloading(true);
      const bucketName = process.env.VITE_DEFAULT_BUCKET_NAME || "";
      await downloadFile(bucketName, file.key);
      
      toast({
        title: "Download started",
        description: file.name,
      });
    } catch (error) {
      toast({
        title: "Download failed",
        description: error instanceof Error ? error.message : "Failed to download file",
        variant: "destructive",
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const getPreviewUrl = (file: S3File): string => {
    // In production, you would generate a presigned URL for preview
    // For now, we'll simulate this with a placeholder
    return `https://${process.env.VITE_DEFAULT_BUCKET_NAME || 'bucket'}.s3.eu-north-1.amazonaws.com/${file.key}`;
  };

  const renderPreview = () => {
    const extension = getFileExtension(file.name);
    
    if (previewError) {
      return (
        <div className="flex flex-col items-center justify-center h-96 text-center">
          <AlertCircle className="w-16 h-16 text-slate-400 mb-4" />
          <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100 mb-2">
            Preview not available
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
            This file type cannot be previewed or the file is not accessible.
          </p>
          <Button onClick={handleDownload} disabled={isDownloading}>
            <Download className="w-4 h-4 mr-2" />
            Download to view
          </Button>
        </div>
      );
    }

    if (isImageFile(file.name)) {
      return (
        <div className="flex justify-center">
          <img
            src={getPreviewUrl(file)}
            alt={file.name}
            className="max-w-full max-h-96 object-contain rounded-lg"
            onError={() => setPreviewError(true)}
          />
        </div>
      );
    }

    if (isTextFile(file.name)) {
      return (
        <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-4 font-mono text-sm">
          <div className="text-slate-600 dark:text-slate-400 text-center">
            <AlertCircle className="w-8 h-8 mx-auto mb-2" />
            <p>Text preview requires file content loading.</p>
            <p className="mt-2">Download the file to view its contents.</p>
          </div>
        </div>
      );
    }

    // Default preview for other file types
    return (
      <div className="flex flex-col items-center justify-center h-96 text-center">
        <div className="w-24 h-24 bg-slate-100 dark:bg-slate-700 rounded-lg flex items-center justify-center mb-4">
          <span className="text-2xl font-bold text-slate-500 dark:text-slate-400">
            {extension.toUpperCase()}
          </span>
        </div>
        <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100 mb-2">
          {file.name}
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
          Preview not available for this file type
        </p>
        <Button onClick={handleDownload} disabled={isDownloading}>
          <Download className="w-4 h-4 mr-2" />
          {isDownloading ? 'Downloading...' : 'Download file'}
        </Button>
      </div>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-4">
          <div className="flex items-center space-x-3">
            <div>
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                {file.name}
              </h2>
              <div className="flex items-center space-x-4 mt-1">
                <span className="text-sm text-slate-600 dark:text-slate-400">
                  {formatFileSize(file.size)}
                </span>
                <span className="text-sm text-slate-600 dark:text-slate-400">
                  Modified {formatDate(file.lastModified)}
                </span>
                <Badge variant="secondary" className="text-xs">
                  {getFileExtension(file.name).toUpperCase()}
                </Badge>
              </div>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownload}
              disabled={isDownloading}
            >
              <Download className="w-4 h-4 mr-2" />
              {isDownloading ? 'Downloading...' : 'Download'}
            </Button>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={() => window.open(getPreviewUrl(file), '_blank')}
            >
              <ExternalLink className="w-4 h-4" />
            </Button>
            
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
        
        <div className="overflow-auto max-h-[calc(90vh-120px)]">
          {renderPreview()}
        </div>
        
        {file.tags && Object.keys(file.tags).length > 0 && (
          <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
            <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100 mb-2">
              Tags
            </h3>
            <div className="flex flex-wrap gap-2">
              {Object.entries(file.tags).map(([key, value]) => (
                <Badge key={key} variant="outline" className="text-xs">
                  {key}: {value}
                </Badge>
              ))}
            </div>
          </div>
        )}
        
        {file.prefix && (
          <div className="border-t border-slate-200 dark:border-slate-700 pt-2">
            <p className="text-xs text-slate-600 dark:text-slate-400">
              <span className="font-medium">Path:</span> {file.prefix}{file.name}
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}