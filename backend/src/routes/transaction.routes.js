import { Router } from 'express';
import { protect } from '../middleware/auth.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import { listTransactions, createTransaction, updateTransaction, deleteTransaction } from '../controllers/transaction.controller.js';
import { createTransactionValidator, updateTransactionValidator, listTransactionValidator, idParamValidator } from '../validators/finance.validators.js';

const router = Router();
router.use(protect);
router.get('/', listTransactionValidator, validateRequest, listTransactions);
router.post('/', createTransactionValidator, validateRequest, createTransaction);
router.patch('/:id', updateTransactionValidator, validateRequest, updateTransaction);
router.delete('/:id', idParamValidator, validateRequest, deleteTransaction);
export default router;
