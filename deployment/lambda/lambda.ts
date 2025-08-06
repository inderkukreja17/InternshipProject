// AWS Lambda handler for serverless deployment
import express from 'express';
import { registerRoutes } from '../../server/routes';

const app = express();

// Middleware
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check for Lambda
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    environment: 'lambda',
    timestamp: new Date().toISOString() 
  });
});

// Register API routes
registerRoutes(app);

// Serve static files in production (if needed)
if (process.env.NODE_ENV === 'production') {
  app.use(express.static('dist/client'));
  
  // Catch-all handler for SPA
  app.get('*', (req, res) => {
    res.sendFile('index.html', { root: 'dist/client' });
  });
}

// For Lambda deployment, we need to use serverless-http wrapper
// Install: npm install serverless-http
// Then uncomment: export const handler = serverless(app);

export default app;