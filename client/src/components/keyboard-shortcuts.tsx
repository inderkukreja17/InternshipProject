import { useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';

interface KeyboardShortcutsProps {
  onSearch?: () => void;
  onToggleTheme?: () => void;
  onSelectAll?: () => void;
  onClearSelection?: () => void;
}

export function useKeyboardShortcuts({
  onSearch,
  onToggleTheme,
  onSelectAll,
  onClearSelection
}: KeyboardShortcutsProps) {
  const { toast } = useToast();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is typing in an input/textarea
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }

      // Ctrl/Cmd + K: Focus search
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        const searchInput = document.querySelector('input[placeholder*="bucket"]') as HTMLInputElement;
        searchInput?.focus();
        return;
      }

      // Ctrl/Cmd + D: Toggle dark mode
      if ((e.ctrlKey || e.metaKey) && e.key === 'd') {
        e.preventDefault();
        onToggleTheme?.();
        return;
      }

      // Ctrl/Cmd + A: Select all files
      if ((e.ctrlKey || e.metaKey) && e.key === 'a') {
        e.preventDefault();
        onSelectAll?.();
        return;
      }

      // Escape: Clear selection
      if (e.key === 'Escape') {
        onClearSelection?.();
        return;
      }

      // ? or /: Show keyboard shortcuts
      if (e.key === '?' || e.key === '/') {
        e.preventDefault();
        showShortcuts();
        return;
      }

      // Enter: Trigger search
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        onSearch?.();
        return;
      }
    };

    const showShortcuts = () => {
      toast({
        title: "Keyboard Shortcuts",
        description: (
          <div className="space-y-1 text-sm">
            <div><kbd>Ctrl+K</kbd> Focus search</div>
            <div><kbd>Ctrl+D</kbd> Toggle theme</div>
            <div><kbd>Ctrl+A</kbd> Select all</div>
            <div><kbd>Esc</kbd> Clear selection</div>
            <div><kbd>?</kbd> Show shortcuts</div>
          </div>
        ) as any,
      });
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onSearch, onToggleTheme, onSelectAll, onClearSelection, toast]);
}

// Keyboard shortcuts help component
export function KeyboardShortcutsHelp() {
  return (
    <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
      <div className="font-medium mb-2">Keyboard Shortcuts:</div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1">
        <div><kbd className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700 rounded text-xs">Ctrl+K</kbd> Search</div>
        <div><kbd className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700 rounded text-xs">Ctrl+D</kbd> Theme</div>
        <div><kbd className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700 rounded text-xs">Ctrl+A</kbd> Select All</div>
        <div><kbd className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700 rounded text-xs">?</kbd> Help</div>
      </div>
    </div>
  );
}