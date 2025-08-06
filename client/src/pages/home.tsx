import { useState } from "react";
import { Cloud, User } from "lucide-react";
import SearchForm from "@/components/search-form";
import FileResults from "@/components/file-results";
import ThemeToggle from "@/components/theme-toggle";
import FileUploadSection from "@/components/file-upload-section";
import { useKeyboardShortcuts } from "../components/keyboard-shortcuts";
import { useTheme } from "../hooks/use-theme";
import { type SearchFilters, type SearchResults } from "@shared/schema";

export default function Home() {
  const [searchResults, setSearchResults] = useState<SearchResults | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<Set<string>>(new Set());
  const { toggleTheme } = useTheme();

  const handleSearchResults = (results: SearchResults) => {
    setSearchResults(results);
  };

  const handleLoading = (loading: boolean) => {
    setIsLoading(loading);
  };

  const handleError = (errorMessage: string | null) => {
    setError(errorMessage);
  };

  // Keyboard shortcuts handlers
  const handleSelectAll = () => {
    if (searchResults?.files) {
      setSelectedFiles(new Set(searchResults.files.map(f => f.key)));
    }
  };

  const handleClearSelection = () => {
    setSelectedFiles(new Set());
  };

  const focusSearchInput = () => {
    // Focus on the bucket name input
    const input = document.querySelector('input[placeholder*="bucket"]') as HTMLInputElement;
    input?.focus();
  };

  // Set up keyboard shortcuts
  useKeyboardShortcuts({
    onSearch: focusSearchInput,
    onToggleTheme: toggleTheme,
    onSelectAll: handleSelectAll,
    onClearSelection: handleClearSelection
  });

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      {/* Header */}
      <header className="bg-white dark:bg-slate-800 shadow-sm border-b border-slate-200 dark:border-slate-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <Cloud className="text-white text-sm" size={16} />
              </div>
              <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">AWS S3 File Manager</h1>
            </div>
            <div className="flex items-center space-x-3">
              <ThemeToggle />
              <span className="text-sm text-slate-600 dark:text-slate-400">File Manager</span>
              <div className="w-8 h-8 bg-slate-300 dark:bg-slate-600 rounded-full flex items-center justify-center">
                <User size={16} className="text-slate-600 dark:text-slate-400" />
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <SearchForm 
          onSearch={handleSearchResults}
          onLoading={handleLoading}
          onError={handleError}
        />

        <FileUploadSection />
        
        <FileResults 
          results={searchResults}
          isLoading={isLoading}
          error={error}
        />
        
        {/* Keyboard Shortcuts Footer */}
        <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-700">
          <div className="flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center space-x-1">
              <kbd className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700 rounded text-xs font-mono">Ctrl</kbd>
              <span>+</span>
              <kbd className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700 rounded text-xs font-mono">K</kbd>
              <span>Focus search</span>
            </div>
            <div className="flex items-center space-x-1">
              <kbd className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700 rounded text-xs font-mono">Ctrl</kbd>
              <span>+</span>
              <kbd className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700 rounded text-xs font-mono">D</kbd>
              <span>Toggle theme</span>
            </div>
            <div className="flex items-center space-x-1">
              <kbd className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700 rounded text-xs font-mono">?</kbd>
              <span>Show all shortcuts</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
