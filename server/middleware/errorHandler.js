/**
 * Structured HTTP error for predictable API responses.
 */
export class ApiError extends Error {
  /**
   * @param {number} statusCode
   * @param {string} message
   * @param {string} [code='API_ERROR']
   */
  constructor(statusCode, message, code = 'API_ERROR') {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

/**
 * Catch-all 404 handler for unmatched /api/* routes.
 */
export function apiNotFoundHandler(req, res) {
  res.status(404).json({
    error: {
      status: 404,
      code: 'NOT_FOUND',
      message: `API endpoint ${req.method} ${req.originalUrl} does not exist.`
    }
  });
}

/**
 * Centralized Express error handler.
 */
export function errorHandler(err, _req, res, _next) {
  const status = err instanceof ApiError ? err.statusCode : 500;
  const code = err instanceof ApiError ? err.code : 'INTERNAL_SERVER_ERROR';
  const message =
    status >= 500 && process.env.NODE_ENV === 'production'
      ? 'An unexpected server error occurred.'
      : err.message || 'An unexpected error occurred.';

  res.status(status).json({
    error: {
      status,
      code,
      message
    }
  });
}
