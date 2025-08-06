# AWS S3 File Manager

## Overview

This is a full-stack web application that provides a comprehensive interface for searching, filtering, and downloading files from AWS S3 buckets. The application features a React frontend with shadcn/ui components and a Node.js/Express backend that interfaces with AWS S3 using the AWS SDK v3. Users can search files using various filters including file name, type, size range, date range, folder prefix, and tags, then download individual files or perform bulk downloads.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Enhancements (January 6, 2025)

### UI/UX Improvements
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
- **Form Handling**: React Hook Form with Zod validation
- **Routing**: Wouter for lightweight client-side routing
- **File Structure**: Modular component architecture with separate directories for pages, components, services, and hooks

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Database**: PostgreSQL with Drizzle ORM for database operations
- **API Design**: RESTful API with separate endpoints for search, single download, and bulk download
- **File Structure**: Separation of concerns with dedicated modules for routes, storage operations, and server setup
- **Error Handling**: Centralized error handling with proper HTTP status codes and error responses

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