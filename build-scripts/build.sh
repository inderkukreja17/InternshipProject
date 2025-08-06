#!/bin/bash

# Build script for production deployment
set -e

echo "🏗️  Building AWS S3 File Manager for production..."

# Clean previous builds
echo "🧹 Cleaning previous builds..."
rm -rf dist/
mkdir -p dist/client dist/server

# Install dependencies
echo "📦 Installing dependencies..."
npm ci --only=production

# Build frontend
echo "🎨 Building frontend..."
npm run build:client

# Build backend
echo "⚙️  Building backend..."
npm run build:server

# Copy necessary files
echo "📁 Copying configuration files..."
cp package*.json dist/
cp -r node_modules dist/ 2>/dev/null || true

# Create logs directory for PM2
mkdir -p logs

echo "✅ Build completed successfully!"
echo ""
echo "Deployment options:"
echo "  🚀 Lambda: cd deployment/lambda && serverless deploy"
echo "  🖥️  EC2 Docker: docker-compose -f deployment/ec2/docker-compose.yml up -d"
echo "  🖥️  EC2 PM2: pm2 start ecosystem.config.js --env production"