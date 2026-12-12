import { Router } from 'express';
import { protect } from '../middleware/auth.middleware.js';
import { summary, daily, monthly, yearly } from '../controllers/report.controller.js';

const router = Router();
router.use(protect);
router.get('/summary', summary);
router.get('/daily', daily);
router.get('/monthly', monthly);
router.get('/yearly', yearly);
export default router;
