# AWS S3 File Manager - Deployment Guide

This guide covers how to deploy your S3 File Manager application on AWS Lambda and EC2 instances.

## Table of Contents
- [AWS Lambda Deployment (Serverless)](#aws-lambda-deployment-serverless)
- [EC2 Instance Deployment](#ec2-instance-deployment)
- [Environment Variables](#environment-variables)
- [Production Considerations](#production-considerations)

## AWS Lambda Deployment (Serverless)

### Prerequisites
- AWS CLI configured with appropriate permissions
- Node.js 20.x
- Serverless Framework

### Step 1: Install Serverless Framework
```bash
npm install -g serverless
npm install serverless-http serverless-offline
```

### Step 2: Build for Production
```bash
# Build the application (current command)
npm run build

# For Lambda deployment, also install serverless dependencies
npm install serverless-http

# Copy Lambda handler
cp deployment/lambda/lambda.ts server/
```

### Step 3: Configure Serverless
Update `deployment/lambda/serverless.yml`:
- Set your AWS region (currently: eu-north-1)
- Update IAM permissions for your S3 buckets
- Configure environment variables

### Step 4: Deploy to Lambda
```bash
cd deployment/lambda
serverless deploy --stage prod
```

### Step 5: Get Your API Endpoint
After deployment, you'll receive an API Gateway endpoint:
```
endpoints:
  ANY - https://abc123.execute-api.eu-north-1.amazonaws.com/prod/{proxy+}
  ANY - https://abc123.execute-api.eu-north-1.amazonaws.com/prod
```

### Lambda Benefits
- ✅ Pay per request (cost-effective for low traffic)
- ✅ Automatic scaling
- ✅ No server management
- ✅ Built-in AWS integration
- ❌ Cold start latency (first request)
- ❌ 15-minute execution timeout
- ❌ Limited concurrent executions

## EC2 Instance Deployment

### Option 1: Docker Deployment (Recommended)

#### Prerequisites
- EC2 instance with Docker installed
- Security group allowing HTTP (80) and HTTPS (443) traffic
- IAM role with S3 permissions attached to EC2

#### Step 1: Clone and Build
```bash
# On your EC2 instance
git clone <your-repo>
cd s3-file-manager

# Build and run with Docker Compose
cd deployment/ec2
docker-compose up -d
```

#### Step 2: Configure Nginx (Optional)
If using the nginx service in docker-compose:
```bash
# Update the domain in nginx.conf
sudo nano nginx.conf

# Restart containers
docker-compose restart
```

### Option 2: Direct Node.js Deployment

#### Prerequisites
- EC2 instance with Node.js 20.x
- PM2 for process management
- Nginx as reverse proxy

#### Step 1: Install Dependencies
```bash
# Install Node.js 20.x
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2 globally
sudo npm install -g pm2
```

#### Step 2: Deploy Application
```bash
# Clone repository
git clone <your-repo>
cd s3-file-manager

# Install dependencies
npm ci

# Build application
npm run build

# Start with PM2
pm2 start ecosystem.config.js --env production
pm2 save
pm2 startup
```

#### Step 3: Configure Nginx
```bash
sudo apt update
sudo apt install nginx

# Copy nginx configuration
sudo cp deployment/ec2/nginx.conf /etc/nginx/sites-available/s3-file-manager
sudo ln -s /etc/nginx/sites-available/s3-file-manager /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default

# Test and reload
sudo nginx -t
sudo systemctl reload nginx
```

### EC2 Benefits
- ✅ Full control over environment
- ✅ No execution time limits
- ✅ Consistent performance
- ✅ Can handle large file operations
- ❌ Fixed costs regardless of usage
- ❌ Requires server management
- ❌ Manual scaling required

## Environment Variables

### Required Variables
```bash
# AWS Configuration
AWS_REGION=eu-north-1
AWS_ACCESS_KEY_ID=your_access_key_id      # If not using IAM roles
AWS_SECRET_ACCESS_KEY=your_secret_key     # If not using IAM roles

# Application
NODE_ENV=production
PORT=5000

# Optional
DEFAULT_BUCKET_NAME=your-default-bucket
```

### Best Practices for Credentials

#### Lambda (Recommended)
Use IAM roles attached to Lambda function:
```yaml
# In serverless.yml
provider:
  iamRoleStatements:
    - Effect: Allow
      Action:
        - s3:ListBucket
        - s3:GetObject
        - s3:GetObjectTagging
      Resource:
        - "arn:aws:s3:::your-bucket-name"
        - "arn:aws:s3:::your-bucket-name/*"
```

#### EC2 (Recommended)
Use IAM roles attached to EC2 instance:
```bash
# No need to set AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY
# The AWS SDK will automatically use the instance profile
```

## Production Considerations

### Security
1. **IAM Permissions**: Use least-privilege principle
2. **CORS**: Configure proper CORS origins in production
3. **Rate Limiting**: Implement API rate limiting (included in nginx config)
4. **HTTPS**: Use SSL certificates (Let's Encrypt recommended)

### Performance
1. **Caching**: Implement CloudFront for static assets
2. **Database**: Consider adding Redis for session storage
3. **Monitoring**: Set up CloudWatch logs and metrics
4. **Auto-scaling**: Configure auto-scaling groups for EC2

### Monitoring and Logging
```bash
# Lambda
- CloudWatch Logs (automatic)
- X-Ray tracing (optional)

# EC2
- Application logs: /var/log/app/
- Nginx logs: /var/log/nginx/
- PM2 logs: pm2 logs
```

### Cost Optimization

#### Lambda
- Best for: < 1M requests/month
- Estimated cost: $0.20-$5.00/month

#### EC2
- Best for: Consistent traffic or > 1M requests/month  
- t3.micro: ~$8.50/month (Free tier eligible)
- t3.small: ~$17.00/month

### Backup and Recovery
1. **Code**: Use Git with automated deployments
2. **Configuration**: Store configs in AWS Parameter Store
3. **Database**: If added later, implement automated backups

## Quick Start Commands

### Lambda Deployment
```bash
npm install -g serverless
npm install serverless-http
npm run build
cd deployment/lambda
serverless deploy --stage prod
```

### EC2 Docker Deployment  
```bash
git clone <repo>
cd s3-file-manager/deployment/ec2
docker-compose up -d
```

### EC2 Direct Deployment
```bash
git clone <repo>
cd s3-file-manager
npm ci
npm run build
pm2 start ecosystem.config.js --env production
```

## Support
For issues or questions:
1. Check CloudWatch logs (Lambda) or application logs (EC2)
2. Verify IAM permissions
3. Test S3 connectivity: `aws s3 ls s3://your-bucket-name`
4. Check security groups and network configuration