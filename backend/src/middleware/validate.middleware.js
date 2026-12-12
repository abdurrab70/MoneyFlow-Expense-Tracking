import { validationResult } from 'express-validator';
import { AppError } from '../utils/appError.js';

export function validateRequest(req, _res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const error = new AppError('Please check the submitted information.', 422, 'VALIDATION_ERROR');
    error.details = result.array({ onlyFirstError: true }).map(({ path, msg }) => ({ field: path, message: msg }));
    return next(error);
  }
  next();
}
