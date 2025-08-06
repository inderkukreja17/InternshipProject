// PM2 ecosystem configuration for EC2 deployment
module.exports = {
  apps: [{
    name: 's3-file-manager',
    script: 'dist/server/index.js',
    instances: 'max', // Use all CPU cores
    exec_mode: 'cluster',
    
    // Environment variables
    env: {
      NODE_ENV: 'development',
      PORT: 5000,
      AWS_REGION: 'eu-north-1'
    },
    
    env_production: {
      NODE_ENV: 'production',
      PORT: 5000,
      AWS_REGION: 'eu-north-1'
    },
    
    // Logging
    log_file: './logs/combined.log',
    out_file: './logs/out.log',
    error_file: './logs/error.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    
    // Auto-restart configuration
    max_memory_restart: '500M',
    min_uptime: '10s',
    max_restarts: 10,
    
    // Watch files for changes (disable in production)
    watch: false,
    ignore_watch: [
      'node_modules',
      'logs',
      'dist/client'
    ],
    
    // Health check
    health_check_grace_period: 3000,
    
    // Process management
    kill_timeout: 5000,
    listen_timeout: 8000,
    
    // Cluster settings
    instance_var: 'INSTANCE_ID'
  }]
};