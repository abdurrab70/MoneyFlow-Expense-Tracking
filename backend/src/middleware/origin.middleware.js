import { allowedOrigins } from '../config/env.js';
import { AppError } from '../utils/appError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

// Cookie-authenticated state changes must originate from an explicitly trusted frontend.
export function enforceTrustedOrigin(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) return next();
  const origin = req.get('origin');
  if (!origin || !allowedOrigins.includes(origin)) {
    return next(new AppError('Request origin is not allowed.', 403, 'ORIGIN_NOT_ALLOWED'));
  }
  next();
}
