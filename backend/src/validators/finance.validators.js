import { body, param, query } from 'express-validator';

const onlyKeys = (allowed) => body().custom((value) =>
  value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).every((key) => allowed.includes(key)),
).withMessage('Unexpected fields are not allowed.');

const money = (field, { optional = false, allowZero = false } = {}) => {
  let rule = body(field);
  if (optional) rule = rule.optional();
  return rule.custom((value) => typeof value === 'number' && Number.isFinite(value))
    .withMessage(`${field} must be a number.`)
    .bail().custom((value) => (allowZero ? value >= 0 : value > 0) && value <= 999999999999)
    .withMessage(`${field} is outside the allowed range.`)
    .bail().custom((value) => Math.round(value * 100) === value * 100)
    .withMessage(`${field} can contain at most 2 decimal places.`);
};

const isoDate = (field, optional = false) => {
  let rule = body(field);
  if (optional) rule = rule.optional();
  return rule.isString().matches(/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})?)?$/)
    .withMessage(`${field} must be an ISO date or datetime.`)
    .bail().custom((value) => !Number.isNaN(new Date(value).getTime()))
    .withMessage(`${field} is invalid.`);
};

export const idParamValidator = [param('id').isMongoId().withMessage('Invalid resource identifier.')];

export const createTransactionValidator = [
  onlyKeys(['type', 'amount', 'category', 'description', 'date', 'paymentMethod']),
  body('type').isIn(['income', 'expense']).withMessage('Type must be income or expense.'),
  money('amount'),
  body('category').isString().trim().isLength({ min: 1, max: 50 }).withMessage('Category must be 1–50 characters.'),
  body('description').optional().isString().trim().isLength({ max: 240 }).withMessage('Description is too long.'),
  isoDate('date'),
  body('paymentMethod').optional().isIn(['Cash', 'Bank', 'Card', 'Mobile Banking', 'Other']).withMessage('Invalid payment method.'),
];

export const updateTransactionValidator = [
  ...idParamValidator,
  onlyKeys(['type', 'amount', 'category', 'description', 'date', 'paymentMethod']),
  body().custom((value) => Object.keys(value || {}).length > 0).withMessage('At least one field is required.'),
  body('type').optional().isIn(['income', 'expense']).withMessage('Type must be income or expense.'),
  money('amount', { optional: true }),
  body('category').optional().isString().trim().isLength({ min: 1, max: 50 }).withMessage('Category must be 1–50 characters.'),
  body('description').optional().isString().trim().isLength({ max: 240 }).withMessage('Description is too long.'),
  isoDate('date', true),
  body('paymentMethod').optional().isIn(['Cash', 'Bank', 'Card', 'Mobile Banking', 'Other']).withMessage('Invalid payment method.'),
];

export const listTransactionValidator = [
  query().custom((value) => Object.keys(value || {}).every((key) => ['type', 'from', 'to', 'limit', 'page'].includes(key))).withMessage('Unexpected query parameters are not allowed.'),
  query('type').optional().isIn(['income', 'expense']),
  query('from').optional().matches(/^\d{4}-\d{2}-\d{2}$/),
  query('to').optional().matches(/^\d{4}-\d{2}-\d{2}$/),
  query('limit').optional().isInt({ min: 1, max: 200 }),
  query('page').optional().isInt({ min: 1, max: 1000000 }),
];

export const createNoteValidator = [
  onlyKeys(['title', 'description', 'cost']),
  body('title').isString().trim().isLength({ min: 1, max: 120 }).withMessage('Title must be 1–120 characters.'),
  body('description').optional().isString().trim().isLength({ max: 300 }),
  money('cost', { optional: true, allowZero: true }),
];

export const updateNoteValidator = [
  ...idParamValidator,
  onlyKeys(['title', 'description', 'cost', 'date', 'paymentMethod']),
  body().custom((value) => Object.keys(value || {}).length > 0).withMessage('At least one field is required.'),
  body('title').optional().isString().trim().isLength({ min: 1, max: 120 }),
  body('description').optional().isString().trim().isLength({ max: 300 }),
  money('cost', { optional: true, allowZero: true }),
  isoDate('date', true),
  body('paymentMethod').optional().isIn(['Cash', 'Bank', 'Card', 'Mobile Banking', 'Other']).withMessage('Invalid payment method.'),
];

export const toggleNoteValidator = [
  ...idParamValidator,
  onlyKeys(['isCompleted']),
  body('isCompleted').isBoolean().withMessage('isCompleted must be a boolean.'),
];
