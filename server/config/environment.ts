import { z } from "zod";

// Environment schema for validation
const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.string().transform((val) => parseInt(val, 10)).default("5000"),
  
  // AWS Configuration
  AWS_REGION: z.string().default("eu-north-1"),
  AWS_ACCESS_KEY_ID: z.string().optional(),
  AWS_SECRET_ACCESS_KEY: z.string().optional(),
  DEFAULT_BUCKET_NAME: z.string().optional(),
  
  // Database Configuration
  DATABASE_URL: z.string().optional(),
  
  // Session Configuration
  SESSION_SECRET: z.string().default("fallback-secret-change-in-production"),
  SESSION_MAX_AGE: z.string().transform((val) => parseInt(val, 10)).default("86400000"), // 24 hours
  
  // File Upload Configuration
  MAX_FILE_SIZE: z.string().transform((val) => parseInt(val, 10)).default("10485760"), // 10MB
  UPLOAD_DIR: z.string().default("uploads/"),
  
  // API Configuration
  API_RATE_LIMIT: z.string().transform((val) => parseInt(val, 10)).default("100"), // requests per minute
  CORS_ORIGIN: z.string().default("*"),
});

type Environment = z.infer<typeof envSchema>;

class EnvironmentConfig {
  private static instance: EnvironmentConfig;
  private config: Environment;

  private constructor() {
    const result = envSchema.safeParse(process.env);
    
    if (!result.success) {
      console.error("Environment validation failed:", result.error.issues);
      throw new Error("Invalid environment configuration");
    }
    
    this.config = result.data;
  }

  public static getInstance(): EnvironmentConfig {
    if (!EnvironmentConfig.instance) {
      EnvironmentConfig.instance = new EnvironmentConfig();
    }
    return EnvironmentConfig.instance;
  }

  public get<K extends keyof Environment>(key: K): Environment[K] {
    return this.config[key];
  }

  public getAll(): Environment {
    return { ...this.config };
  }

  public isDevelopment(): boolean {
    return this.config.NODE_ENV === "development";
  }

  public isProduction(): boolean {
    return this.config.NODE_ENV === "production";
  }

  public isTest(): boolean {
    return this.config.NODE_ENV === "test";
  }

  // AWS specific getters
  public getAWSConfig() {
    return {
      region: this.config.AWS_REGION,
      credentials: {
        accessKeyId: this.config.AWS_ACCESS_KEY_ID || "",
        secretAccessKey: this.config.AWS_SECRET_ACCESS_KEY || "",
      },
    };
  }

  // Database specific getters  
  public getDatabaseConfig() {
    return {
      url: this.config.DATABASE_URL,
    };
  }

  // Session specific getters
  public getSessionConfig() {
    return {
      secret: this.config.SESSION_SECRET,
      maxAge: this.config.SESSION_MAX_AGE,
    };
  }

  // Upload specific getters
  public getUploadConfig() {
    return {
      maxFileSize: this.config.MAX_FILE_SIZE,
      uploadDir: this.config.UPLOAD_DIR,
    };
  }
}

export const env = EnvironmentConfig.getInstance();
export type { Environment };