import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { protect } from '../middleware/auth.middleware.js';
import { requireAdmin } from '../middleware/admin.middleware.js';
import { overview, bootstrapAdmin } from '../controllers/admin.controller.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
const bootstrapLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, code: 'BOOTSTRAP_RATE_LIMITED', message: 'Too many admin setup attempts. Try again later.' },
});

router.post('/bootstrap', bootstrapLimiter, protect, asyncHandler(bootstrapAdmin));
router.use(protect, requireAdmin);
router.get('/overview', overview);
export default router;
