import { Router } from 'express';
import { body, param } from 'express-validator';
import { protect } from '../middleware/auth.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import { listLoans, createLoan, addRepayment, deleteLoan } from '../controllers/loan.controller.js';

const router = Router();
const money = (field) => body(field).custom((value) => typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= 999999999999 && Math.round(value * 100) === value * 100);
const date = (field, optional = false) => { const rule = body(field); return (optional ? rule.optional() : rule).isISO8601().withMessage(`${field} must be a valid date.`); };
router.use(protect);
router.get('/', listLoans);
router.post('/',
  body().custom((v) => v && Object.keys(v).every((k) => ['direction','person','amount','date','dueDate','note'].includes(k))),
  body('direction').isIn(['lent','borrowed']),
  body('person').isString().trim().isLength({ min: 1, max: 100 }), money('amount'), date('date'), date('dueDate', true),
  body('note').optional().isString().isLength({ max: 300 }), validateRequest, createLoan);
router.post('/:id/repay',
  param('id').isMongoId(), body().custom((v) => v && Object.keys(v).every((k) => ['amount','date','note'].includes(k))),
  money('amount'), date('date'), body('note').optional().isString().isLength({ max: 240 }), validateRequest, addRepayment);
router.delete('/:id', param('id').isMongoId(), validateRequest, deleteLoan);
export default router;
