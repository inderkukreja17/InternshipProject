import { useState } from "react";
import { Cloud, User } from "lucide-react";
import SearchForm from "@/components/search-form";
import FileResults from "@/components/file-results";
import { type SearchFilters, type SearchResults } from "@shared/schema";

export default function Home() {
  const [searchResults, setSearchResults] = useState<SearchResults | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = (results: SearchResults) => {
    setSearchResults(results);
  };

  const handleLoading = (loading: boolean) => {
    setIsLoading(loading);
  };

  const handleError = (errorMessage: string | null) => {
    setError(errorMessage);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <Cloud className="text-white text-sm" size={16} />
              </div>
              <h1 className="text-xl font-semibold text-slate-900">AWS S3 File Manager</h1>
            </div>
            <div className="flex items-center space-x-3">
              <span className="text-sm text-slate-600">File Manager</span>
              <div className="w-8 h-8 bg-slate-300 rounded-full flex items-center justify-center">
                <User size={16} className="text-slate-600" />
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <SearchForm 
          onSearch={handleSearch}
          onLoading={handleLoading}
          onError={handleError}
        />
        
        <FileResults 
          results={searchResults}
          isLoading={isLoading}
          error={error}
        />
      </main>
    </div>
  );
}
