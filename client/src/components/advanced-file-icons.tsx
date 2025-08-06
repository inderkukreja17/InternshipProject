import { 
  File, FileText, FileImage, FileVideo, FileAudio, FileSpreadsheet, 
  FileCode, Archive, Database, Settings, Palette, Globe
} from "lucide-react";

interface FileIconProps {
  fileName: string;
  contentType?: string;
  size?: number;
}

export function AdvancedFileIcon({ fileName, contentType, size = 16 }: FileIconProps) {
  const extension = fileName.split('.').pop()?.toLowerCase() || '';
  const type = contentType || '';

  // Image files
  if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg', 'ico', 'tiff', 'raw'].includes(extension) || type.startsWith('image/')) {
    return <FileImage className={`w-${size/4} h-${size/4} text-green-500`} size={size} />;
  }

  // Video files
  if (['mp4', 'avi', 'mov', 'wmv', 'flv', 'webm', 'mkv', '3gp'].includes(extension) || type.startsWith('video/')) {
    return <FileVideo className={`w-${size/4} h-${size/4} text-purple-500`} size={size} />;
  }

  // Audio files
  if (['mp3', 'wav', 'flac', 'aac', 'ogg', 'wma', 'm4a'].includes(extension) || type.startsWith('audio/')) {
    return <FileAudio className={`w-${size/4} h-${size/4} text-pink-500`} size={size} />;
  }

  // Spreadsheet files
  if (['xlsx', 'xls', 'csv', 'ods', 'xlsm'].includes(extension) || type.includes('spreadsheet') || type.includes('csv')) {
    return <FileSpreadsheet className={`w-${size/4} h-${size/4} text-blue-500`} size={size} />;
  }

  // Document files
  if (['doc', 'docx', 'pdf', 'rtf', 'odt', 'pages'].includes(extension)) {
    return <FileText className={`w-${size/4} h-${size/4} text-red-500`} size={size} />;
  }

  // Code files
  if ([
    'js', 'jsx', 'ts', 'tsx', 'py', 'java', 'c', 'cpp', 'cs', 'php', 'rb', 'go', 'rs', 'swift',
    'html', 'css', 'scss', 'sass', 'less', 'vue', 'svelte', 'json', 'xml', 'yaml', 'yml',
    'sh', 'bash', 'ps1', 'bat', 'sql', 'md', 'dockerfile', 'gitignore'
  ].includes(extension)) {
    return <FileCode className={`w-${size/4} h-${size/4} text-orange-500`} size={size} />;
  }

  // Archive files
  if (['zip', 'rar', '7z', 'tar', 'gz', 'bz2', 'xz', 'dmg', 'iso'].includes(extension)) {
    return <Archive className={`w-${size/4} h-${size/4} text-yellow-600`} size={size} />;
  }

  // Database files
  if (['db', 'sqlite', 'mdb', 'accdb', 'dbf'].includes(extension)) {
    return <Database className={`w-${size/4} h-${size/4} text-cyan-500`} size={size} />;
  }

  // Configuration files
  if (['ini', 'cfg', 'conf', 'config', 'env', 'properties', 'toml'].includes(extension)) {
    return <Settings className={`w-${size/4} h-${size/4} text-gray-500`} size={size} />;
  }

  // Design files
  if (['psd', 'ai', 'sketch', 'fig', 'xd', 'indd'].includes(extension)) {
    return <Palette className={`w-${size/4} h-${size/4} text-magenta-500`} size={size} />;
  }

  // Web files
  if (['html', 'htm', 'css', 'js', 'ts'].includes(extension)) {
    return <Globe className={`w-${size/4} h-${size/4} text-blue-600`} size={size} />;
  }

  // Plain text files
  if (['txt', 'log', 'readme'].includes(extension) || type.startsWith('text/')) {
    return <FileText className={`w-${size/4} h-${size/4} text-slate-500`} size={size} />;
  }

  // Default file icon
  return <File className={`w-${size/4} h-${size/4} text-slate-400`} size={size} />;
}

// Helper function to get file type category
export function getFileCategory(fileName: string, contentType?: string): string {
  const extension = fileName.split('.').pop()?.toLowerCase() || '';
  const type = contentType || '';

  if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg'].includes(extension) || type.startsWith('image/')) return 'Image';
  if (['mp4', 'avi', 'mov', 'wmv', 'flv', 'webm'].includes(extension) || type.startsWith('video/')) return 'Video';
  if (['mp3', 'wav', 'flac', 'aac', 'ogg'].includes(extension) || type.startsWith('audio/')) return 'Audio';
  if (['xlsx', 'xls', 'csv', 'ods'].includes(extension)) return 'Spreadsheet';
  if (['doc', 'docx', 'pdf', 'rtf', 'odt'].includes(extension)) return 'Document';
  if (['js', 'jsx', 'ts', 'tsx', 'py', 'java', 'html', 'css'].includes(extension)) return 'Code';
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(extension)) return 'Archive';
  if (['db', 'sqlite', 'mdb'].includes(extension)) return 'Database';
  if (['txt', 'log', 'md'].includes(extension) || type.startsWith('text/')) return 'Text';
  
  return 'Other';
}

// Enhanced file type colors for badges
export function getFileTypeColor(fileName: string, contentType?: string): string {
  const category = getFileCategory(fileName, contentType);
  
  const colorMap: Record<string, string> = {
    'Image': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    'Video': 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200', 
    'Audio': 'bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200',
    'Document': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
    'Spreadsheet': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
    'Code': 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
    'Archive': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
    'Database': 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-200',
    'Text': 'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-200',
    'Other': 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
  };
  
  return colorMap[category] || colorMap['Other'];
}