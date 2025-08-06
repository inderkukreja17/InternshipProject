import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { RotateCcw, Search, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { searchFiltersSchema, type SearchFilters, type SearchResults } from "@shared/schema";
import { useDebouncedSearch } from "@/hooks/use-debounced-search";
import { searchFiles } from "@/services/s3";

interface SearchFormProps {
  onSearch: (results: SearchResults) => void;
  onLoading: (loading: boolean) => void;
  onError: (error: string | null) => void;
}

export default function SearchForm({ onSearch, onLoading, onError }: SearchFormProps) {
  const { toast } = useToast();

  const form = useForm<SearchFilters>({
    resolver: zodResolver(searchFiltersSchema),
    defaultValues: {
      bucketName: "",
      fileName: "",
      fileType: "",
      minSize: undefined,
      maxSize: undefined,
      dateFrom: "",
      dateTo: "",
      prefix: "",
      tags: "",
    },
  });

  const handleSearchSubmit = async (filters: SearchFilters) => {
    try {
      onLoading(true);
      onError(null);
      
      const results = await searchFiles(filters);
      onSearch(results);
      
      toast({
        title: "Search completed",
        description: `Found ${results.total} files in ${results.searchTime}ms`,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to search files";
      onError(errorMessage);
      toast({
        title: "Search failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      onLoading(false);
    }
  };

  const { debouncedSearch, isSearching } = useDebouncedSearch(handleSearchSubmit, 500);

  const onSubmit = (data: SearchFilters) => {
    handleSearchSubmit(data);
  };

  const handleReset = () => {
    form.reset();
    onSearch({ files: [], total: 0, searchTime: 0 });
    onError(null);
  };

  const handleInputChange = () => {
    const values = form.getValues();
    // Only trigger debounced search if there are meaningful values
    const hasValues = Object.values(values).some(value => 
      value !== "" && value !== undefined && value !== null
    );
    
    if (hasValues) {
      debouncedSearch(values);
    }
  };

  return (
    <Card className="mb-8">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-slate-900">Search Files</h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="text-slate-500 hover:text-slate-700"
          >
            <RotateCcw className="w-4 h-4 mr-1" />
            Reset
          </Button>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Bucket Name */}
              <FormField
                control={form.control}
                name="bucketName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Bucket Name</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="my-s3-bucket"
                        {...field}
                        onChange={(e) => {
                          field.onChange(e);
                          handleInputChange();
                        }}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              {/* File Name */}
              <FormField
                control={form.control}
                name="fileName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>File Name</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="document.pdf or *.pdf"
                        {...field}
                        onChange={(e) => {
                          field.onChange(e);
                          handleInputChange();
                        }}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              {/* File Type */}
              <FormField
                control={form.control}
                name="fileType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>File Type</FormLabel>
                    <Select
                      onValueChange={(value) => {
                        field.onChange(value);
                        handleInputChange();
                      }}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="All Types" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="all">All Types</SelectItem>
                        <SelectItem value=".jpg">JPG Images</SelectItem>
                        <SelectItem value=".png">PNG Images</SelectItem>
                        <SelectItem value=".pdf">PDF Documents</SelectItem>
                        <SelectItem value=".csv">CSV Files</SelectItem>
                        <SelectItem value=".txt">Text Files</SelectItem>
                        <SelectItem value=".docx">Word Documents</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />

              {/* File Size Range */}
              <div className="space-y-2">
                <Label>File Size Range (MB)</Label>
                <div className="flex space-x-2">
                  <FormField
                    control={form.control}
                    name="minSize"
                    render={({ field }) => (
                      <Input
                        type="number"
                        placeholder="Min"
                        min="0"
                        step="0.1"
                        {...field}
                        onChange={(e) => {
                          field.onChange(e.target.value ? parseFloat(e.target.value) : undefined);
                          handleInputChange();
                        }}
                        value={field.value || ""}
                      />
                    )}
                  />
                  <span className="flex items-center text-slate-500 px-2">to</span>
                  <FormField
                    control={form.control}
                    name="maxSize"
                    render={({ field }) => (
                      <Input
                        type="number"
                        placeholder="Max"
                        min="0"
                        step="0.1"
                        {...field}
                        onChange={(e) => {
                          field.onChange(e.target.value ? parseFloat(e.target.value) : undefined);
                          handleInputChange();
                        }}
                        value={field.value || ""}
                      />
                    )}
                  />
                </div>
              </div>

              {/* Date Range */}
              <div className="space-y-2">
                <Label>Last Modified Date Range</Label>
                <div className="space-y-2">
                  <FormField
                    control={form.control}
                    name="dateFrom"
                    render={({ field }) => (
                      <Input
                        type="date"
                        {...field}
                        onChange={(e) => {
                          field.onChange(e);
                          handleInputChange();
                        }}
                      />
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="dateTo"
                    render={({ field }) => (
                      <Input
                        type="date"
                        {...field}
                        onChange={(e) => {
                          field.onChange(e);
                          handleInputChange();
                        }}
                      />
                    )}
                  />
                </div>
              </div>

              {/* Folder/Prefix */}
              <FormField
                control={form.control}
                name="prefix"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Folder/Prefix</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="uploads/ or documents/"
                        {...field}
                        onChange={(e) => {
                          field.onChange(e);
                          handleInputChange();
                        }}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>

            {/* Tags */}
            <FormField
              control={form.control}
              name="tags"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tags (comma separated)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="project, important, archive"
                      {...field}
                      onChange={(e) => {
                        field.onChange(e);
                        handleInputChange();
                      }}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            {/* Search Button */}
            <div className="flex justify-between items-center">
              <div className="flex items-center text-sm text-slate-600">
                <Info className="w-4 h-4 mr-1" />
                Leave fields empty to search all files
              </div>
              <Button
                type="submit"
                disabled={isSearching}
                className="px-6 py-2"
              >
                {isSearching ? (
                  <>
                    <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2" />
                    Searching...
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4 mr-2" />
                    Search Files
                  </>
                )}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
