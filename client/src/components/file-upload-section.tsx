import { useState } from "react";
import { Upload, FolderOpen, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import FileUploadDropZone from "./file-upload-drop-zone";
import { useToast } from "@/hooks/use-toast";

export default function FileUploadSection() {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [uploadPath, setUploadPath] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  const handleFileUpload = async (files: File[]) => {
    if (files.length === 0) return;

    setIsUploading(true);
    
    try {
      const uploadPromises = files.map(async (file) => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('bucketName', 'mydemobucket0819');
        formData.append('prefix', uploadPath);

        console.log(`Starting upload for: ${file.name}`);

        const response = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
          headers: {
            // Don't set Content-Type, let browser set it with boundary
          },
        });

        if (!response.ok) {
          const errorText = await response.text();
          console.error(`Upload failed for ${file.name}:`, errorText);
          throw new Error(`Failed to upload ${file.name}: ${response.status} ${response.statusText}`);
        }

        const result = await response.json();

        console.log(`Upload successful for ${file.name}:`, result);
        return result;
      });

      const results = await Promise.all(uploadPromises);
      
      toast({
        title: "Upload successful",
        description: `${files.length} file(s) uploaded to S3 successfully`,
      });
      
      console.log('All uploads completed:', results);
      
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "Failed to upload files",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <CollapsibleTrigger asChild>
        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Upload className="w-5 h-5 text-primary" />
                <span>Upload Files to S3</span>
              </div>
              <Button variant="ghost" size="sm">
                {isOpen ? 'Hide' : 'Show'} Upload
              </Button>
            </CardTitle>
          </CardHeader>
        </Card>
      </CollapsibleTrigger>
      
      <CollapsibleContent className="mt-4">
        <Card>
          <CardContent className="p-6 space-y-6">
            {/* Upload Settings */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="upload-path" className="flex items-center space-x-2">
                  <FolderOpen className="w-4 h-4" />
                  <span>Upload Path (optional)</span>
                </Label>
                <Input
                  id="upload-path"
                  placeholder="folder/subfolder/"
                  value={uploadPath}
                  onChange={(e) => setUploadPath(e.target.value)}
                  className="font-mono text-sm"
                />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Files will be uploaded to: mydemobucket0819/{uploadPath || 'root'}
                </p>
              </div>
              
              <div className="space-y-2">
                <Label className="flex items-center space-x-2">
                  <Settings className="w-4 h-4" />
                  <span>Upload Settings</span>
                </Label>
                <div className="text-sm text-slate-600 dark:text-slate-400 space-y-1">
                  <div>• Max file size: 100 MB</div>
                  <div>• Bucket: mydemobucket0819</div>
                  <div>• Region: eu-north-1</div>
                </div>
              </div>
            </div>

            {/* Upload Drop Zone */}
            <FileUploadDropZone
              onFileUpload={handleFileUpload}
              maxFileSize={100}
              acceptedTypes={['*/*']}
            />

            {/* Upload Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-700">
              <div className="text-sm text-slate-600 dark:text-slate-400">
                Files will be uploaded directly to your S3 bucket
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  onClick={() => setUploadPath("")}
                  size="sm"
                >
                  Clear Path
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setIsOpen(false)}
                  size="sm"
                >
                  Close Upload
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </CollapsibleContent>
    </Collapsible>
  );
}