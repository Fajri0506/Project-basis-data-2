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
import {
  acceptPrivacyPolicy,
  confirmPasswordReset,
  exportPersonalData,
  getLoginHistory,
  linkSocialIdentity,
  listSessions,
  listSocialIdentities,
  requestDataDeletion,
  requestMagicLink,
  requestPasswordReset,
  revokeAllSessions,
  revokeSession,
  socialLogin,
  toggleTrustedDevice,
  toggleTwoFactor,
  unlinkSocialIdentity,
  verifyMagicLink,
} from '../controllers/enterprise-auth.controller';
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

// F07: Lupa kata sandi (token hash sekali pakai)
router.post('/forgot-password', loginLimiter, asyncHandler(requestPasswordReset));
router.post('/reset-password', loginLimiter, asyncHandler(confirmPasswordReset));

// F87: Masuk tanpa kata sandi (Magic Link sekali pakai)
router.post('/magic-link/request', loginLimiter, asyncHandler(requestMagicLink));
router.post('/magic-link/verify', loginLimiter, asyncHandler(verifyMagicLink));

// F82–F86: Login Sosial (Google, Facebook, X) & Penautan Profil
router.post('/social/login', loginLimiter, asyncHandler(socialLogin));
router.get('/social/identities', authenticate, asyncHandler(listSocialIdentities));
router.post('/social/link', authenticate, verifyCsrf, asyncHandler(linkSocialIdentity));
router.delete('/social/unlink/:id', authenticate, verifyCsrf, asyncHandler(unlinkSocialIdentity));

// F06, F09, F10, F88: Riwayat Login, Sesi, Perangkat Tepercaya, 2FA
router.get('/login-history', authenticate, asyncHandler(getLoginHistory));
router.get('/sessions', authenticate, asyncHandler(listSessions));
router.patch('/sessions/:id/trust', authenticate, verifyCsrf, asyncHandler(toggleTrustedDevice));
router.delete('/sessions/:id', authenticate, verifyCsrf, asyncHandler(revokeSession));
router.post('/sessions/revoke-all', authenticate, verifyCsrf, asyncHandler(revokeAllSessions));
router.post('/2fa/toggle', authenticate, verifyCsrf, asyncHandler(toggleTwoFactor));

// F148 & F156: Privasi, Ekspor Data Pribadi, & Hak Hapus
router.post('/privacy/accept', authenticate, verifyCsrf, asyncHandler(acceptPrivacyPolicy));
router.get('/privacy/export', authenticate, asyncHandler(exportPersonalData));
router.post('/privacy/delete-request', authenticate, verifyCsrf, asyncHandler(requestDataDeletion));

export default router;
