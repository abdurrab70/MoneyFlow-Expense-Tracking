import { AppError } from './appError.js';

export function assertMoney(value, { allowZero = false, field = 'amount' } = {}) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new AppError(`${field} must be a valid number.`, 422, 'INVALID_AMOUNT');
  }
  if ((!allowZero && value <= 0) || (allowZero && value < 0) || value > 999999999999) {
    throw new AppError(`${field} is outside the allowed range.`, 422, 'INVALID_AMOUNT');
  }
  if (Math.round(value * 100) !== value * 100) {
    throw new AppError(`${field} can contain at most 2 decimal places.`, 422, 'INVALID_AMOUNT_PRECISION');
  }
  return Number(value.toFixed(2));
}

export function parseIsoDate(value, field = 'date') {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})?)?$/.test(value)) {
    throw new AppError(`${field} must be an ISO date or datetime string.`, 422, 'INVALID_DATE');
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new AppError(`${field} is invalid.`, 422, 'INVALID_DATE');
  if (/^\d{4}-\d{2}-\d{2}$/.test(value) && date.toISOString().slice(0, 10) !== value) {
    throw new AppError(`${field} is not a real calendar date.`, 422, 'INVALID_DATE');
  }
  return date;
}

export function assertObjectId(value, field = 'id') {
  if (!/^[a-f\d]{24}$/i.test(value || '')) throw new AppError(`Invalid ${field}.`, 400, 'INVALID_ID');
}
