import { AppError } from '../utils/appError.js';
export function requireAdmin(req, _res, next) {
  if (req.user?.role !== 'admin') return next(new AppError('Administrator access is required.', 403, 'FORBIDDEN'));
  next();
}
