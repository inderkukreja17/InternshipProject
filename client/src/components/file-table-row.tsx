import { useState } from "react";
import { Download, Eye, Share } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import FilePreviewModal from "@/components/file-preview-modal";
import { AdvancedFileIcon, getFileTypeColor } from "./advanced-file-icons";
import { type S3File } from "@shared/schema";
import { downloadFile } from "@/services/s3";

interface FileTableRowProps {
  file: S3File;
  isSelected: boolean;
  onSelect: (checked: boolean) => void;
}

export default function FileTableRow({ file, isSelected, onSelect }: FileTableRowProps) {
  const { toast } = useToast();
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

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
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(date));
  };



  const handleDownload = async () => {
    try {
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
    }
  };

  const handlePreview = () => {
    setIsPreviewOpen(true);
  };

  const handleShare = () => {
    navigator.clipboard.writeText(`${window.location.origin}/file/${file.key}`);
    toast({
      title: "Link copied",
      description: "Share link copied to clipboard",
    });
  };

  return (
    <>
      <tr className="hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
      <td className="px-6 py-4">
        <Checkbox
          checked={isSelected}
          onCheckedChange={onSelect}
        />
      </td>
      <td className="px-6 py-4">
        <div className="flex items-center space-x-3">
          <div className="flex-shrink-0">
            <AdvancedFileIcon fileName={file.name} contentType={file.contentType} size={16} />
          </div>
          <div>
            <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{file.name}</div>
            {file.prefix && (
              <div className="text-xs text-slate-500 dark:text-slate-400">{file.prefix}</div>
            )}
          </div>
        </div>
      </td>
      <td className="px-6 py-4 text-sm text-slate-900 dark:text-slate-100">
        {formatFileSize(file.size)}
      </td>
      <td className="px-6 py-4">
        <Badge
          variant="secondary"
          className={`text-xs font-medium ${getFileTypeColor(file.name, file.contentType)}`}
        >
          {file.name.split('.').pop()?.toUpperCase() || 'FILE'}
        </Badge>
      </td>
      <td className="px-6 py-4 text-sm text-slate-900 dark:text-slate-100">
        {formatDate(file.lastModified)}
      </td>
      <td className="px-6 py-4">
        <div className="flex items-center space-x-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDownload}
            className="p-2 text-slate-400 hover:text-primary transition-colors"
          >
            <Download className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handlePreview}
            className="p-2 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <Eye className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleShare}
            className="p-2 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <Share className="w-4 h-4" />
          </Button>
        </div>
      </td>
    </tr>
    
    <FilePreviewModal
      file={file}
      isOpen={isPreviewOpen}
      onClose={() => setIsPreviewOpen(false)}
    />
  </>
  );
}
