import { useCallback, useState } from "react";
import { Upload, X, CheckCircle, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";

interface FileUploadDropZoneProps {
  onFileUpload?: (files: File[]) => void;
  maxFileSize?: number; // in MB
  acceptedTypes?: string[];
  className?: string;
}

interface UploadFile extends File {
  id: string;
  progress: number;
  status: 'pending' | 'uploading' | 'success' | 'error';
  error?: string;
}

export default function FileUploadDropZone({
  onFileUpload,
  maxFileSize = 100,
  acceptedTypes = ['*/*'],
  className = ""
}: FileUploadDropZoneProps) {
  const { toast } = useToast();
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadFiles, setUploadFiles] = useState<UploadFile[]>([]);

  const validateFile = useCallback((file: File): string | null => {
    // Check file size
    if (file.size > maxFileSize * 1024 * 1024) {
      return `File size exceeds ${maxFileSize}MB limit`;
    }

    // Check file type if specified
    if (acceptedTypes.length > 0 && !acceptedTypes.includes('*/*')) {
      const fileType = file.type;
      const fileExtension = `.${file.name.split('.').pop()?.toLowerCase()}`;
      
      const isAccepted = acceptedTypes.some(type => 
        type === fileType || 
        type === fileExtension ||
        type.startsWith(fileType.split('/')[0] + '/')
      );
      
      if (!isAccepted) {
        return `File type not accepted. Allowed types: ${acceptedTypes.join(', ')}`;
      }
    }

    return null;
  }, [maxFileSize, acceptedTypes]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const processFiles = useCallback(async (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    const validFiles: UploadFile[] = [];
    const invalidFiles: string[] = [];

    fileArray.forEach(file => {
      const validationError = validateFile(file);
      if (validationError) {
        invalidFiles.push(`${file.name}: ${validationError}`);
      } else {
        validFiles.push({
          ...file,
          id: `${file.name}-${Date.now()}-${Math.random()}`,
          progress: 0,
          status: 'pending'
        } as UploadFile);
      }
    });

    if (invalidFiles.length > 0) {
      toast({
        title: "Some files were rejected",
        description: invalidFiles.slice(0, 3).join(', ') + (invalidFiles.length > 3 ? '...' : ''),
        variant: "destructive",
      });
    }

    if (validFiles.length > 0) {
      setUploadFiles(prev => [...prev, ...validFiles]);
      
      // Simulate upload process
      validFiles.forEach(file => simulateUpload(file));
      
      onFileUpload?.(validFiles);
      
      toast({
        title: "Files queued for upload",
        description: `${validFiles.length} file(s) ready to upload`,
      });
    }
  }, [validateFile, onFileUpload, toast]);

  const simulateUpload = async (file: UploadFile) => {
    const updateProgress = (progress: number, status: UploadFile['status'], error?: string) => {
      setUploadFiles(prev => prev.map(f => 
        f.id === file.id 
          ? { ...f, progress, status, error }
          : f
      ));
    };

    updateProgress(0, 'uploading');
    
    try {
      // Simulate upload progress
      for (let progress = 0; progress <= 100; progress += 10) {
        await new Promise(resolve => setTimeout(resolve, 200));
        updateProgress(progress, 'uploading');
      }
      
      // Simulate success/error
      const success = Math.random() > 0.1; // 90% success rate
      if (success) {
        updateProgress(100, 'success');
      } else {
        updateProgress(0, 'error', 'Upload failed. Please try again.');
      }
    } catch (error) {
      updateProgress(0, 'error', 'Network error occurred');
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      processFiles(files);
    }
  }, [processFiles]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      processFiles(files);
    }
    e.target.value = ''; // Reset input
  }, [processFiles]);

  const removeFile = (fileId: string) => {
    setUploadFiles(prev => prev.filter(f => f.id !== fileId));
  };

  const clearCompleted = () => {
    setUploadFiles(prev => prev.filter(f => f.status === 'uploading' || f.status === 'pending'));
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  return (
    <div className={className}>
      <Card 
        className={`border-2 border-dashed transition-colors ${
          isDragOver 
            ? 'border-primary bg-primary/5' 
            : 'border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500'
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <CardContent className="flex flex-col items-center justify-center py-12 px-6 text-center">
          <Upload className={`w-10 h-10 mb-4 ${isDragOver ? 'text-primary' : 'text-slate-400'}`} />
          <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100 mb-2">
            Upload Files to S3
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
            Drag and drop files here, or click to browse
          </p>
          <div className="flex flex-col sm:flex-row gap-2 mb-4">
            <Button 
              variant="outline" 
              onClick={() => document.getElementById('file-input')?.click()}
            >
              <Upload className="w-4 h-4 mr-2" />
              Choose Files
            </Button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Max file size: {maxFileSize}MB
            {acceptedTypes.length > 0 && !acceptedTypes.includes('*/*') && (
              <span> • Accepted: {acceptedTypes.join(', ')}</span>
            )}
          </p>
          
          <input
            id="file-input"
            type="file"
            multiple
            className="hidden"
            onChange={handleFileSelect}
            accept={acceptedTypes.join(',')}
          />
        </CardContent>
      </Card>

      {/* Upload Progress */}
      {uploadFiles.length > 0 && (
        <Card className="mt-4">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Upload Progress ({uploadFiles.length} files)
              </h4>
              <Button
                variant="ghost"
                size="sm"
                onClick={clearCompleted}
                className="text-xs"
              >
                Clear Completed
              </Button>
            </div>
            
            <div className="space-y-3">
              {uploadFiles.map(file => (
                <div key={file.id} className="flex items-center space-x-3">
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-slate-900 dark:text-slate-100 truncate">
                        {file.name}
                      </span>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs text-slate-500">
                          {formatFileSize(file.size)}
                        </span>
                        {file.status === 'success' && (
                          <CheckCircle className="w-4 h-4 text-green-500" />
                        )}
                        {file.status === 'error' && (
                          <AlertCircle className="w-4 h-4 text-red-500" />
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="w-4 h-4 p-0"
                          onClick={() => removeFile(file.id)}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                    
                    {file.status === 'uploading' && (
                      <Progress value={file.progress} className="h-1" />
                    )}
                    
                    {file.error && (
                      <p className="text-xs text-red-500 mt-1">{file.error}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}