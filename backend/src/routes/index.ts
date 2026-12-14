import { Router } from 'express';
import { getPublicOverview } from '../controllers/dashboard.controller';
import { asyncHandler } from '../utils/asyncHandler';
import authRoutes from './auth.routes';
import masterRoutes from './master.routes';
import fleetRoutes from './fleet.routes';
import reservationRoutes from './reservation.routes';
import enterpriseRoutes from './enterprise.routes';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    success: true,
    service: 'BusTrip Polinela API',
    version: 'v1',
    timestamp: new Date().toISOString(),
  });
});

router.get('/public/overview', asyncHandler(getPublicOverview));

router.use('/auth', authRoutes);
router.use('/', masterRoutes);
router.use('/', fleetRoutes);
router.use('/', reservationRoutes);
router.use('/enterprise', enterpriseRoutes);

export default router;
