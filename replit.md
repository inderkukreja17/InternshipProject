# AWS S3 File Manager

## Overview

This is a full-stack web application that provides a comprehensive interface for searching, filtering, and downloading files from AWS S3 buckets. The application features a React frontend with shadcn/ui components and a Node.js/Express backend that interfaces with AWS S3 using the AWS SDK v3. Users can search files using various filters including file name, type, size range, date range, folder prefix, and tags, then download individual files or perform bulk downloads.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Enhancements

### January 6, 2025 - Comprehensive Modularity Improvements
- **Backend Service Layer**: Separated business logic into dedicated service classes (S3, File Upload)
- **Configuration Management**: Centralized environment variable handling with validation
- **Middleware Organization**: Modular middleware system with security, CORS, rate limiting
- **Error Handling System**: Comprehensive error classes with proper HTTP status codes
- **Frontend API Layer**: Type-safe API service with progress tracking and error handling
- **Application Configuration**: Client-side config management with user preferences
- **Custom Hooks Architecture**: Specialized React hooks for uploads, downloads, and API operations
- **Enhanced Type Safety**: Full TypeScript coverage with runtime validation using Zod

### Previous UI/UX Improvements
- **Dark Theme System**: Complete dark/light mode toggle with system preference detection
- **Advanced File Icons**: 15+ file type categories with color-coded icons
- **Keyboard Shortcuts**: Full hotkey support (Ctrl+K, Ctrl+D, Ctrl+A, ?, Esc)
- **File Preview Modal**: Professional preview system with metadata display
- **Enhanced Color Theming**: Consistent dark mode support across all components
- **Status Indicators**: Professional status badges and progress components

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Library**: shadcn/ui components built on Radix UI primitives
- **Styling**: TailwindCSS with custom design system using CSS variables
- **State Management**: TanStack Query (React Query) for server state management
- **API Layer**: Type-safe API service with error handling and progress tracking
- **Configuration**: Client-side configuration management with environment variables and user preferences
- **Custom Hooks**: Specialized hooks for uploads, downloads, and API operations
- **Form Handling**: React Hook Form with Zod validation
- **Routing**: Wouter for lightweight client-side routing
- **File Structure**: Modular architecture with separate directories for pages, components, services, hooks, and configuration

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Service Layer**: Modular services for S3 operations, file uploads, and business logic
- **Configuration**: Environment-based configuration management with validation
- **Middleware**: Organized middleware for security, CORS, rate limiting, and logging
- **Error Handling**: Comprehensive error classes with proper HTTP status codes and structured responses
- **API Design**: RESTful API with async error handling and Zod validation
- **File Structure**: Clean separation of concerns with dedicated modules for routes, services, middleware, and configuration

### Data Storage Solutions
- **Primary Storage**: AWS S3 for file storage and management
- **Database**: PostgreSQL (via Neon) for application metadata and session management
- **Session Management**: PostgreSQL-based session storage using connect-pg-simple
- **Schema Management**: Drizzle ORM with TypeScript-first schema definitions

### Authentication and Authorization
- **Session-based Authentication**: Uses Express sessions with PostgreSQL storage
- **AWS Credentials**: Secure credential management through environment variables
- **CORS**: Configured for cross-origin requests with credential support
- **Security Headers**: Basic security middleware implementation

### External Dependencies

#### AWS Services
- **AWS S3**: Primary file storage service accessed via AWS SDK v3
- **AWS SDK Components**: 
  - `@aws-sdk/client-s3` for S3 operations
  - `@aws-sdk/s3-request-presigner` for generating secure download URLs
- **Authentication**: IAM credentials managed through environment variables

#### Database Services
- **Neon Database**: PostgreSQL hosting service via `@neondatabase/serverless`
- **Drizzle ORM**: Database toolkit with PostgreSQL dialect
- **Connection Management**: Serverless-optimized database connections

#### UI and Styling
- **Radix UI**: Comprehensive set of unstyled, accessible UI primitives
- **TailwindCSS**: Utility-first CSS framework
- **Lucide React**: Icon library for consistent iconography
- **shadcn/ui**: Pre-built component library combining Radix UI and TailwindCSS

#### Development and Build Tools
- **Vite**: Frontend build tool with HMR and optimized bundling
- **esbuild**: Backend bundling for production builds
- **TypeScript**: Type safety across the entire application
- **Zod**: Runtime validation and TypeScript integration

#### Additional Libraries
- **TanStack Query**: Server state management and caching
- **date-fns**: Date manipulation and formatting utilities
- **clsx + tailwind-merge**: Dynamic className handling
- **cmdk**: Command palette functionality
- **wouter**: Lightweight routing solution