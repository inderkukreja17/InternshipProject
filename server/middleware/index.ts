import express, { type Request, Response, NextFunction } from "express";
import { env } from "../config/environment";
import { log } from "../vite";

// Request logging middleware
export function requestLogger(req: Request, res: Response, next: NextFunction) {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
}

// CORS middleware
export function corsHandler(req: Request, res: Response, next: NextFunction) {
  const origin = env.get("CORS_ORIGIN");
  
  res.header("Access-Control-Allow-Origin", origin);
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.header("Access-Control-Allow-Credentials", "true");
  
  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }
  
  next();
}

// Security headers middleware
export function securityHeaders(req: Request, res: Response, next: NextFunction) {
  res.header("X-Content-Type-Options", "nosniff");
  res.header("X-Frame-Options", "DENY");
  res.header("X-XSS-Protection", "1; mode=block");
  res.header("Referrer-Policy", "strict-origin-when-cross-origin");
  
  if (env.isProduction()) {
    res.header("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  
  next();
}

// Rate limiting middleware (simple implementation)
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

export function rateLimit(req: Request, res: Response, next: NextFunction) {
  const clientIP = req.ip || req.connection.remoteAddress || "unknown";
  const limit = env.get("API_RATE_LIMIT");
  const windowMs = 60 * 1000; // 1 minute
  const now = Date.now();
  
  const clientData = rateLimitStore.get(clientIP);
  
  if (!clientData || now > clientData.resetTime) {
    rateLimitStore.set(clientIP, { count: 1, resetTime: now + windowMs });
    return next();
  }
  
  if (clientData.count >= limit) {
    return res.status(429).json({
      message: "Too many requests, please try again later",
      retryAfter: Math.ceil((clientData.resetTime - now) / 1000),
    });
  }
  
  clientData.count++;
  next();
}

// Body parser setup
export function setupBodyParsers(app: express.Application) {
  const maxSize = env.get("MAX_FILE_SIZE");
  
  app.use(express.json({ limit: `${maxSize}b` }));
  app.use(express.urlencoded({ extended: false, limit: `${maxSize}b` }));
}

// Apply all middleware
export function applyMiddleware(app: express.Application) {
  // Security first
  app.use(securityHeaders);
  app.use(corsHandler);
  
  // Body parsing
  setupBodyParsers(app);
  
  // Logging
  app.use(requestLogger);
  
  // Rate limiting for API routes
  app.use("/api", rateLimit);
}