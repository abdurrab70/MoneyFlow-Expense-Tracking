import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { asyncHandler } from '../utils/asyncHandler.js';
import { protect, optionalProtect } from '../middleware/auth.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import { signupValidator, loginValidator, profileValidator, changePasswordValidator, googleValidator, forgotPasswordValidator, resetPasswordValidator } from '../validators/auth.validators.js';
import { signup, login, googleLogin, getCurrentUser, logout, updateProfile, changePassword, forgotPassword, resetPassword } from '../controllers/auth.controller.js';

const router = Router();
const authAttemptLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, code: 'TOO_MANY_ATTEMPTS', message: 'Too many authentication attempts. Please try again later.' },
});

router.post('/signup', authAttemptLimiter, signupValidator, validateRequest, asyncHandler(signup));
router.post('/login', authAttemptLimiter, loginValidator, validateRequest, asyncHandler(login));
router.post('/google', authAttemptLimiter, googleValidator, validateRequest, asyncHandler(googleLogin));
router.post('/forgot-password', authAttemptLimiter, forgotPasswordValidator, validateRequest, asyncHandler(forgotPassword));
router.post('/reset-password', authAttemptLimiter, resetPasswordValidator, validateRequest, asyncHandler(resetPassword));
router.get('/me', optionalProtect, asyncHandler((req, res) => {
  if (!req.user) return res.json({ success: true, user: null });
  return getCurrentUser(req, res);
}));
router.post('/logout', protect, asyncHandler(logout));
router.patch('/profile', protect, profileValidator, validateRequest, asyncHandler(updateProfile));
router.patch('/change-password', protect, changePasswordValidator, validateRequest, asyncHandler(changePassword));

export default router;
