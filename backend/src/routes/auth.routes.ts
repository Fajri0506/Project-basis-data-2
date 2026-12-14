import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  getMe,
  getPublicTenants,
  login,
  logout,
  register,
  updateProfile,
} from '../controllers/auth.controller';
import { authenticate, verifyCsrf } from '../middleware/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 500 : 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    code: 'TOO_MANY_REQUESTS',
    message: 'Terlalu banyak percobaan login. Silakan coba lagi dalam 15 menit.',
  },
});

router.post('/login', loginLimiter, asyncHandler(login));
router.post('/register', loginLimiter, asyncHandler(register));
router.get('/tenants', asyncHandler(getPublicTenants));
router.post('/logout', authenticate, verifyCsrf, asyncHandler(logout));
router.get('/me', authenticate, asyncHandler(getMe));
router.patch('/profile', authenticate, verifyCsrf, asyncHandler(updateProfile));

export default router;
