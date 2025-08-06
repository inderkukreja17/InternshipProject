import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { env } from "./config/environment";
import { applyMiddleware } from "./middleware";
import { globalErrorHandler } from "./utils/errors";

const app = express();

// Apply all middleware
applyMiddleware(app);

(async () => {
  const server = await registerRoutes(app);

  // Global error handler
  app.use(globalErrorHandler);

  // Setup development/production serving
  if (env.isDevelopment()) {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const port = env.get("PORT");
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
  });
})();
