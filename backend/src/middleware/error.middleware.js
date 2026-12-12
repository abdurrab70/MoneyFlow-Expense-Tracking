import { AppError } from '../utils/appError.js';

export function notFound(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.path}`, 404, 'NOT_FOUND'));
}

export function errorHandler(err, _req, res, _next) {
  const isProduction = process.env.NODE_ENV === 'production';
  // Log full details server-side only; never send stack traces to clients.
  if (err.statusCode >= 500 || !err.statusCode) console.error(err);

  if (err.code === 11000) {
    return res.status(409).json({ success: false, code: 'DUPLICATE_RESOURCE', message: 'A record with the same unique value already exists.' });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, code: 'INVALID_ID', message: 'The supplied identifier is invalid.' });
  }
  if (err.name === 'ValidationError') {
    return res.status(422).json({ success: false, code: 'DATABASE_VALIDATION_ERROR', message: 'Submitted data is invalid.' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ success: false, code: 'PAYLOAD_TOO_LARGE', message: 'Request payload is too large.' });
  }

  const status = err.statusCode || err.status || 500;
  const body = {
    success: false,
    code: err.code || 'SERVER_ERROR',
    message: status >= 500 && isProduction ? 'Something went wrong. Please try again.' : (err.message || 'Server error.'),
  };
  if (err.details) body.errors = err.details;
  if (!isProduction && status >= 500) body.debug = { name: err.name };
  res.status(status).json(body);
}
