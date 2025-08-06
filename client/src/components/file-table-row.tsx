import { Download, Eye, Share, File, FileImage, FileText, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { type S3File } from "@shared/schema";
import { downloadFile } from "@/services/s3";

interface FileTableRowProps {
  file: S3File;
  isSelected: boolean;
  onSelect: (checked: boolean) => void;
}

export default function FileTableRow({ file, isSelected, onSelect }: FileTableRowProps) {
  const { toast } = useToast();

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

  const getFileIcon = (fileName: string, contentType?: string) => {
    const extension = fileName.split('.').pop()?.toLowerCase() || '';
    const type = contentType || '';

    if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(extension) || type.startsWith('image/')) {
      return <FileImage className="w-4 h-4 text-green-500" />;
    }
    if (['pdf'].includes(extension) || type.includes('pdf')) {
      return <File className="w-4 h-4 text-red-500" />;
    }
    if (['csv', 'xlsx', 'xls'].includes(extension) || type.includes('spreadsheet')) {
      return <FileSpreadsheet className="w-4 h-4 text-blue-500" />;
    }
    if (['txt', 'doc', 'docx'].includes(extension) || type.includes('text')) {
      return <FileText className="w-4 h-4 text-yellow-600" />;
    }
    return <File className="w-4 h-4 text-slate-500" />;
  };

  const getFileTypeColor = (fileName: string): string => {
    const extension = fileName.split('.').pop()?.toUpperCase() || '';
    const colorMap: Record<string, string> = {
      'PDF': 'bg-red-100 text-red-800',
      'JPG': 'bg-green-100 text-green-800',
      'JPEG': 'bg-green-100 text-green-800',
      'PNG': 'bg-green-100 text-green-800',
      'CSV': 'bg-blue-100 text-blue-800',
      'TXT': 'bg-yellow-100 text-yellow-800',
      'DOCX': 'bg-purple-100 text-purple-800',
      'XLSX': 'bg-blue-100 text-blue-800',
    };
    return colorMap[extension] || 'bg-slate-100 text-slate-800';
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
    toast({
      title: "Preview",
      description: "File preview functionality coming soon",
    });
  };

  const handleShare = () => {
    navigator.clipboard.writeText(`${window.location.origin}/file/${file.key}`);
    toast({
      title: "Link copied",
      description: "Share link copied to clipboard",
    });
  };

  return (
    <tr className="hover:bg-slate-50 transition-colors">
      <td className="px-6 py-4">
        <Checkbox
          checked={isSelected}
          onCheckedChange={onSelect}
        />
      </td>
      <td className="px-6 py-4">
        <div className="flex items-center space-x-3">
          <div className="flex-shrink-0">
            {getFileIcon(file.name, file.contentType)}
          </div>
          <div>
            <div className="text-sm font-medium text-slate-900">{file.name}</div>
            {file.prefix && (
              <div className="text-xs text-slate-500">{file.prefix}</div>
            )}
          </div>
        </div>
      </td>
      <td className="px-6 py-4 text-sm text-slate-900">
        {formatFileSize(file.size)}
      </td>
      <td className="px-6 py-4">
        <Badge
          variant="secondary"
          className={`text-xs font-medium ${getFileTypeColor(file.name)}`}
        >
          {file.name.split('.').pop()?.toUpperCase() || 'FILE'}
        </Badge>
      </td>
      <td className="px-6 py-4 text-sm text-slate-900">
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
  );
}
