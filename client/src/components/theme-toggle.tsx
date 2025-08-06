import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "../hooks/use-theme";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={toggleTheme}
      className="w-8 h-8 p-0"
    >
      {theme === 'dark' ? (
        <Sun className="h-4 w-4 text-slate-400 hover:text-slate-200 transition-colors" />
      ) : (
        <Moon className="h-4 w-4 text-slate-600 hover:text-slate-900 transition-colors" />
      )}
      <span className="sr-only">Toggle theme</span>
    </Button>
  );
}