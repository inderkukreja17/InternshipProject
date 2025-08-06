export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode: number = 500, isOperational: boolean = true) {
    super(message);
    
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    
    // Maintains proper stack trace for where our error was thrown
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, errors?: any[]) {
    super(message, 400);
    this.name = 'ValidationError';
    
    if (errors) {
      (this as any).errors = errors;
    }
  }
}

export class S3Error extends AppError {
  constructor(message: string, originalError?: Error) {
    super(`S3 Operation Failed: ${message}`, 500);
    this.name = 'S3Error';
    
    if (originalError) {
      (this as any).originalError = originalError;
    }
  }
}

export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication required') {
    super(message, 401);
    this.name = 'AuthenticationError';
  }
}

export class AuthorizationError extends AppError {
  constructor(message: string = 'Insufficient permissions') {
    super(message, 403);
    this.name = 'AuthorizationError';
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string = 'Resource') {
    super(`${resource} not found`, 404);
    this.name = 'NotFoundError';
  }
}

export class RateLimitError extends AppError {
  constructor(retryAfter?: number) {
    super('Too many requests, please try again later', 429);
    this.name = 'RateLimitError';
    
    if (retryAfter) {
      (this as any).retryAfter = retryAfter;
    }
  }
}

// Error handler utility functions
export function handleAsyncError(fn: Function) {
  return (req: any, res: any, next: any) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function isOperationalError(error: Error): boolean {
  if (error instanceof AppError) {
    return error.isOperational;
  }
  return false;
}

// Error response formatter
export function formatErrorResponse(error: Error) {
  if (error instanceof AppError) {
    const response: any = {
      message: error.message,
      status: 'error',
      statusCode: error.statusCode,
    };

    // Include validation errors if available
    if ((error as any).errors) {
      response.errors = (error as any).errors;
    }

    // Include retry information for rate limit errors
    if ((error as any).retryAfter) {
      response.retryAfter = (error as any).retryAfter;
    }

    return response;
  }

  // Default error response for unknown errors
  return {
    message: 'Internal server error',
    status: 'error',
    statusCode: 500,
  };
}

// Global error handler middleware
export function globalErrorHandler(
  error: Error,
  req: any,
  res: any,
  next: any
) {
  console.error('Error occurred:', {
    message: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
  });

  const errorResponse = formatErrorResponse(error);
  
  // Set appropriate headers for rate limiting
  if (error instanceof RateLimitError && (error as any).retryAfter) {
    res.set('Retry-After', (error as any).retryAfter);
  }

  res.status(errorResponse.statusCode).json(errorResponse);
}