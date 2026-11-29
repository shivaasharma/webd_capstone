import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { login, logout, me, refresh, register } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
const authLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false, message: { message: 'Too many attempts. Try again in 15 minutes.' } });
router.post('/register', authLimit, register);
router.post('/login', authLimit, login);
router.post('/refresh', authLimit, refresh);
router.post('/logout', logout);
router.get('/me', protect, me);
export default router;
