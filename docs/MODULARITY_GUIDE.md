# Modularity Architecture Guide

## Overview

This guide outlines the modular architecture improvements implemented to make the AWS S3 File Manager more maintainable, scalable, and robust.

## Backend Modularity Improvements

### 1. Configuration Management (`server/config/environment.ts`)

**Purpose**: Centralized environment variable management with validation and type safety.

**Features**:
- Environment schema validation using Zod
- Singleton pattern for consistent configuration access
- Grouped configuration by domain (AWS, Database, Session, Upload)
- Development/production environment detection
- Type-safe configuration access

**Usage**:
```typescript
import { env } from '../config/environment';

const port = env.get('PORT');
const awsConfig = env.getAWSConfig();
const isDev = env.isDevelopment();
```

### 2. Middleware Organization (`server/middleware/index.ts`)

**Purpose**: Modular middleware with specific responsibilities.

**Components**:
- **Request Logger**: API request/response logging
- **CORS Handler**: Cross-origin request management
- **Security Headers**: Security middleware for production
- **Rate Limiting**: API rate limiting with in-memory store
- **Body Parsers**: Centralized body parsing configuration

**Benefits**:
- Easy to enable/disable individual middleware
- Environment-specific middleware application
- Centralized security configuration

### 3. Service Layer Architecture

#### File Upload Service (`server/services/file-upload.service.ts`)

**Responsibilities**:
- File validation (size, type, security)
- Temporary file management
- Upload key generation and sanitization
- Multer configuration

**Features**:
- Configurable file type restrictions
- Automatic dangerous file blocking
- File name sanitization
- Size validation with human-readable formatting

#### Enhanced S3 Service (`server/services/s3-enhanced.service.ts`)

**Improvements over original**:
- Better error handling with custom error types
- Batch operations with concurrency control
- File existence checking
- Metadata and tagging support
- Presigned URL generation with configurable expiration

**Features**:
- Configurable service settings
- Async batch processing
- Enhanced filtering capabilities
- Content type detection

### 4. Error Handling System (`server/utils/errors.ts`)

**Purpose**: Comprehensive error management with proper HTTP status codes.

**Error Types**:
- `AppError`: Base application error
- `ValidationError`: Input validation failures
- `S3Error`: AWS S3 operation failures
- `AuthenticationError`: Authentication issues
- `AuthorizationError`: Permission issues
- `NotFoundError`: Resource not found
- `RateLimitError`: Rate limiting violations

**Features**:
- Operational vs system error classification
- Structured error responses
- Error response formatting
- Global error handler middleware

### 5. Enhanced Route Handlers

**Improvements**:
- Async error handling wrapper
- Zod validation with proper error responses
- Service layer integration
- Reduced route handler complexity

## Frontend Modularity Improvements

### 1. API Service Layer (`client/src/services/api.service.ts`)

**Purpose**: Centralized API communication with error handling.

**Features**:
- Type-safe API methods
- Custom ApiError class
- Upload progress tracking
- Batch operations support
- Automatic retry logic
- Request/response interceptors

**Benefits**:
- Consistent error handling across app
- Easy API endpoint management
- Progress tracking for uploads
- Type safety for API calls

### 2. Application Configuration (`client/src/config/app.config.ts`)

**Purpose**: Client-side configuration management with user preferences.

**Configuration Domains**:
- **API**: Base URL, timeout, retry settings
- **Upload**: File size limits, allowed types
- **UI**: Theme, pagination, debounce settings
- **Features**: Feature flags for functionality
- **AWS**: Default region and bucket settings

**Features**:
- Environment variable loading (VITE_ prefixed)
- localStorage persistence for user preferences
- Utility methods for validation
- Type-safe configuration access

### 3. Custom Hooks Architecture

#### Upload Hook (`client/src/hooks/use-upload.ts`)

**Purpose**: Comprehensive file upload management.

**Features**:
- File validation before upload
- Progress tracking
- Batch upload support
- Error handling per file
- Toast notifications
- Query cache invalidation

#### API Hooks (`client/src/hooks/use-api.ts`)

**Purpose**: React Query integration for API operations.

**Hooks**:
- `useSearchFiles`: File searching with caching
- `useDownloadFile`: Single file downloads
- `useBulkDownload`: Multiple file downloads
- `useHealthCheck`: System health monitoring
- `useApiMutation`: Generic API mutations
- `useAutoRefresh`: Real-time data updates

## Architecture Benefits

### 1. Separation of Concerns
- Each module has a single responsibility
- Business logic separated from HTTP handling
- Configuration isolated from application logic

### 2. Maintainability
- Easy to modify individual components
- Clear dependencies between modules
- Comprehensive error handling

### 3. Testability
- Services can be unit tested independently
- Mock-friendly architecture
- Clear interfaces for testing

### 4. Scalability
- Easy to add new features
- Plugin-like middleware system
- Configurable components

### 5. Type Safety
- Full TypeScript coverage
- Runtime validation with Zod
- Type-safe configuration management

## Usage Examples

### Adding a New Service

1. Create service class in `server/services/`
2. Define interface for dependency injection
3. Add configuration to environment schema
4. Register in route handlers
5. Add corresponding frontend hooks

### Adding New Middleware

1. Create middleware function in `server/middleware/`
2. Add to middleware application chain
3. Add configuration options to environment schema
4. Document usage and dependencies

### Adding Frontend Feature

1. Add feature flag to app configuration
2. Create service methods in API service
3. Create custom hooks for React integration
4. Implement UI components with proper error handling

## Migration Notes

The modular architecture maintains backward compatibility while providing:
- Better error messages
- Enhanced logging
- Improved performance
- Better user experience
- Easier debugging

All existing functionality continues to work while benefiting from the improved architecture.