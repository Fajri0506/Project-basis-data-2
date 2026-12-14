import { Router } from 'express';
import { UserRole } from '@prisma/client';
import {
  createBus,
  createDriver,
  createMaintenance,
  deleteBus,
  deleteMaintenance,
  getBusAvailability,
  getBusById,
  getDriverById,
  listBuses,
  listDrivers,
  listMaintenance,
  updateBus,
  updateDriver,
  updateMaintenance,
} from '../controllers/fleet.controller';
import {
  completeTrip,
  confirmReadiness,
  getDriverAssignments,
  listAllTrips,
  reportTripIssue,
  startTrip,
  submitChecklist,
} from '../controllers/driver-trip.controller';
import { authenticate, authorizeRoles, verifyCsrf } from '../middleware/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

// Buses
router.get('/buses/availability', authenticate, asyncHandler(getBusAvailability));
router.get('/buses', authenticate, asyncHandler(listBuses));
router.get('/buses/:id', authenticate, asyncHandler(getBusById));
router.post(
  '/buses',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.TRANSPORT_MANAGER, UserRole.SUPER_ADMIN),
  asyncHandler(createBus)
);
router.patch(
  '/buses/:id',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.TRANSPORT_MANAGER, UserRole.SUPER_ADMIN),
  asyncHandler(updateBus)
);
router.delete(
  '/buses/:id',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.TRANSPORT_MANAGER, UserRole.SUPER_ADMIN),
  asyncHandler(deleteBus)
);

// Maintenance Schedules
router.get('/maintenance', authenticate, asyncHandler(listMaintenance));
router.post(
  '/maintenance',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.TRANSPORT_MANAGER, UserRole.SUPER_ADMIN),
  asyncHandler(createMaintenance)
);
router.patch(
  '/maintenance/:id',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.TRANSPORT_MANAGER, UserRole.SUPER_ADMIN),
  asyncHandler(updateMaintenance)
);
router.delete(
  '/maintenance/:id',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.TRANSPORT_MANAGER, UserRole.SUPER_ADMIN),
  asyncHandler(deleteMaintenance)
);

// Drivers
router.get(
  '/drivers',
  authenticate,
  authorizeRoles(UserRole.TRANSPORT_MANAGER, UserRole.SUPER_ADMIN),
  asyncHandler(listDrivers)
);
router.get(
  '/drivers/:id',
  authenticate,
  authorizeRoles(UserRole.TRANSPORT_MANAGER, UserRole.SUPER_ADMIN),
  asyncHandler(getDriverById)
);
router.post(
  '/drivers',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.TRANSPORT_MANAGER, UserRole.SUPER_ADMIN),
  asyncHandler(createDriver)
);
router.patch(
  '/drivers/:id',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.TRANSPORT_MANAGER, UserRole.SUPER_ADMIN),
  asyncHandler(updateDriver)
);

// Driver Assignments & Trip Execution
router.get(
  '/driver/assignments',
  authenticate,
  authorizeRoles(UserRole.DRIVER),
  asyncHandler(getDriverAssignments)
);
router.get(
  '/trips',
  authenticate,
  authorizeRoles(UserRole.TRANSPORT_MANAGER, UserRole.SUPER_ADMIN),
  asyncHandler(listAllTrips)
);
router.post(
  '/trips/:id/confirm-readiness',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.DRIVER),
  asyncHandler(confirmReadiness)
);
router.post(
  '/trips/:id/checklist',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.DRIVER),
  asyncHandler(submitChecklist)
);
router.post(
  '/trips/:id/start',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.DRIVER, UserRole.TRANSPORT_MANAGER),
  asyncHandler(startTrip)
);
router.post(
  '/trips/:id/complete',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.DRIVER, UserRole.TRANSPORT_MANAGER),
  asyncHandler(completeTrip)
);
router.post(
  '/trips/:id/report-issue',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.DRIVER),
  asyncHandler(reportTripIssue)
);

export default router;
