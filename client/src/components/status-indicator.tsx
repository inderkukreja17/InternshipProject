import { CheckCircle, AlertTriangle, Info, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface StatusIndicatorProps {
  status: 'success' | 'warning' | 'info' | 'error';
  message: string;
  className?: string;
}

export default function StatusIndicator({ status, message, className = "" }: StatusIndicatorProps) {
  const config = {
    success: {
      icon: CheckCircle,
      bgColor: 'bg-green-100 dark:bg-green-900',
      textColor: 'text-green-800 dark:text-green-200',
      borderColor: 'border-green-200 dark:border-green-800'
    },
    warning: {
      icon: AlertTriangle,
      bgColor: 'bg-yellow-100 dark:bg-yellow-900',
      textColor: 'text-yellow-800 dark:text-yellow-200',
      borderColor: 'border-yellow-200 dark:border-yellow-800'
    },
    info: {
      icon: Info,
      bgColor: 'bg-blue-100 dark:bg-blue-900',
      textColor: 'text-blue-800 dark:text-blue-200',
      borderColor: 'border-blue-200 dark:border-blue-800'
    },
    error: {
      icon: XCircle,
      bgColor: 'bg-red-100 dark:bg-red-900',
      textColor: 'text-red-800 dark:text-red-200',
      borderColor: 'border-red-200 dark:border-red-800'
    }
  };

  const { icon: Icon, bgColor, textColor, borderColor } = config[status];

  return (
    <div className={`flex items-center space-x-2 px-3 py-2 rounded-lg border ${bgColor} ${borderColor} ${className}`}>
      <Icon className={`w-4 h-4 ${textColor}`} />
      <span className={`text-sm font-medium ${textColor}`}>{message}</span>
    </div>
  );
}

// Quick status badge component
export function StatusBadge({ status, children }: { status: 'success' | 'warning' | 'info' | 'error'; children: React.ReactNode }) {
  const colorMap = {
    success: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    warning: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
    info: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
    error: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
  };
  
  return (
    <Badge variant="secondary" className={colorMap[status]}>
      {children}
    </Badge>
  );
}