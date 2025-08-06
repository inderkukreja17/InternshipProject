interface AppConfig {
  api: {
    baseUrl: string;
    timeout: number;
    retryAttempts: number;
  };
  upload: {
    maxFileSize: number; // in bytes
    maxFiles: number;
    allowedTypes: string[];
    chunkSize: number;
  };
  ui: {
    theme: 'light' | 'dark' | 'system';
    itemsPerPage: number;
    debounceDelay: number;
    autoRefreshInterval: number;
  };
  features: {
    enableBulkDownload: boolean;
    enableFilePreview: boolean;
    enableAdvancedSearch: boolean;
    enableKeyboardShortcuts: boolean;
    enableDragAndDrop: boolean;
  };
  aws: {
    defaultRegion: string;
    defaultBucket?: string;
  };
}

const defaultConfig: AppConfig = {
  api: {
    baseUrl: '',
    timeout: 30000, // 30 seconds
    retryAttempts: 3,
  },
  upload: {
    maxFileSize: 10 * 1024 * 1024, // 10MB
    maxFiles: 10,
    allowedTypes: [], // Empty means all types allowed
    chunkSize: 1024 * 1024, // 1MB chunks for large uploads
  },
  ui: {
    theme: 'system',
    itemsPerPage: 25,
    debounceDelay: 300,
    autoRefreshInterval: 30000, // 30 seconds
  },
  features: {
    enableBulkDownload: true,
    enableFilePreview: true,
    enableAdvancedSearch: true,
    enableKeyboardShortcuts: true,
    enableDragAndDrop: true,
  },
  aws: {
    defaultRegion: 'eu-north-1',
    defaultBucket: undefined,
  },
};

class AppConfigService {
  private static instance: AppConfigService;
  private config: AppConfig;

  private constructor() {
    this.config = this.loadConfig();
  }

  public static getInstance(): AppConfigService {
    if (!AppConfigService.instance) {
      AppConfigService.instance = new AppConfigService();
    }
    return AppConfigService.instance;
  }

  private loadConfig(): AppConfig {
    // Load from environment variables (for Vite, these must be prefixed with VITE_)
    const envConfig: Partial<AppConfig> = {
      api: {
        baseUrl: import.meta.env.VITE_API_BASE_URL || defaultConfig.api.baseUrl,
        timeout: parseInt(import.meta.env.VITE_API_TIMEOUT) || defaultConfig.api.timeout,
        retryAttempts: parseInt(import.meta.env.VITE_API_RETRY_ATTEMPTS) || defaultConfig.api.retryAttempts,
      },
      upload: {
        maxFileSize: parseInt(import.meta.env.VITE_MAX_FILE_SIZE) || defaultConfig.upload.maxFileSize,
        maxFiles: parseInt(import.meta.env.VITE_MAX_FILES) || defaultConfig.upload.maxFiles,
        allowedTypes: import.meta.env.VITE_ALLOWED_FILE_TYPES?.split(',') || defaultConfig.upload.allowedTypes,
        chunkSize: parseInt(import.meta.env.VITE_CHUNK_SIZE) || defaultConfig.upload.chunkSize,
      },
      aws: {
        defaultRegion: import.meta.env.VITE_AWS_DEFAULT_REGION || defaultConfig.aws.defaultRegion,
        defaultBucket: import.meta.env.VITE_AWS_DEFAULT_BUCKET || defaultConfig.aws.defaultBucket,
      },
    };

    // Load from localStorage for user preferences
    const userConfig = this.loadUserPreferences();

    // Merge configurations: default < env < user preferences
    return {
      ...defaultConfig,
      ...envConfig,
      ...userConfig,
    };
  }

  private loadUserPreferences(): Partial<AppConfig> {
    try {
      const stored = localStorage.getItem('app-config');
      return stored ? JSON.parse(stored) : {};
    } catch (error) {
      console.warn('Failed to load user preferences:', error);
      return {};
    }
  }

  public get<K extends keyof AppConfig>(section: K): AppConfig[K] {
    return this.config[section];
  }

  public getPath<K extends keyof AppConfig, P extends keyof AppConfig[K]>(
    section: K,
    path: P
  ): AppConfig[K][P] {
    return this.config[section][path];
  }

  public updateUserPreference<K extends keyof AppConfig>(
    section: K,
    updates: Partial<AppConfig[K]>
  ): void {
    this.config[section] = { ...this.config[section], ...updates };
    this.saveUserPreferences();
  }

  private saveUserPreferences(): void {
    try {
      // Only save UI preferences and feature toggles to localStorage
      const userPrefs = {
        ui: this.config.ui,
        features: this.config.features,
      };
      localStorage.setItem('app-config', JSON.stringify(userPrefs));
    } catch (error) {
      console.warn('Failed to save user preferences:', error);
    }
  }

  public getAll(): AppConfig {
    return { ...this.config };
  }

  // Utility methods
  public isFeatureEnabled(feature: keyof AppConfig['features']): boolean {
    return this.config.features[feature];
  }

  public formatFileSize(bytes: number): string {
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let size = bytes;
    let unitIndex = 0;

    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }

    return `${Math.round(size * 100) / 100} ${units[unitIndex]}`;
  }

  public isFileSizeValid(size: number): boolean {
    return size <= this.config.upload.maxFileSize;
  }

  public isFileTypeAllowed(fileName: string): boolean {
    const allowedTypes = this.config.upload.allowedTypes;
    if (allowedTypes.length === 0) return true; // All types allowed

    const extension = fileName.split('.').pop()?.toLowerCase() || '';
    return allowedTypes.some(type => 
      type.toLowerCase() === extension || 
      type.toLowerCase() === `.${extension}`
    );
  }

  public getMaxFileCount(): number {
    return this.config.upload.maxFiles;
  }
}

export const appConfig = AppConfigService.getInstance();
export type { AppConfig };
export { AppConfigService };