import { useCallback, useRef, useState } from "react";
import { type SearchFilters, type SearchResults } from "@shared/schema";

export function useDebouncedSearch(
  searchFunction: (filters: SearchFilters) => Promise<void>,
  delay: number = 500
) {
  const [isSearching, setIsSearching] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout>();

  const debouncedSearch = useCallback(
    (filters: SearchFilters) => {
      // Clear existing timeout
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      // Set new timeout
      timeoutRef.current = setTimeout(async () => {
        setIsSearching(true);
        try {
          await searchFunction(filters);
        } finally {
          setIsSearching(false);
        }
      }, delay);
    },
    [searchFunction, delay]
  );

  // Cleanup timeout on unmount
  const cleanup = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
  }, []);

  return {
    debouncedSearch,
    isSearching,
    cleanup,
  };
}
