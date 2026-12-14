import { Router } from 'express';
import { UserRole } from '@prisma/client';
import {
  addParticipant,
  approveReservation,
  cancelReservation,
  createReservation,
  deleteParticipant,
  downloadVoucher,
  getCalendarEvents,
  getReservationById,
  listParticipants,
  listReservations,
  rejectReservation,
  updateReservation,
  uploadActivityReport,
} from '../controllers/reservation.controller';
import { getDashboardStats } from '../controllers/dashboard.controller';
import {
  exportReportExcel,
  exportReportPdf,
  getBusesReport,
  getReportSummary,
  getReservationsReport,
  getTripsReport,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../controllers/notification-report.controller';
import {
  authenticate,
  authorizeRoles,
  enforceTenantScope,
  verifyCsrf,
} from '../middleware/auth.middleware';
import { uploadActivityReport as multerReport, uploadRequestLetter } from '../middleware/upload.middleware';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

// Dashboard
router.get('/dashboard/stats', authenticate, asyncHandler(getDashboardStats));

// Reservations & Calendar
router.get('/reservations/calendar', authenticate, asyncHandler(getCalendarEvents));
router.get(
  '/reservations',
  authenticate,
  authorizeRoles(UserRole.SUPER_ADMIN, UserRole.TRANSPORT_MANAGER, UserRole.PRODI_ADMIN),
  enforceTenantScope,
  asyncHandler(listReservations)
);
router.post(
  '/reservations',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.PRODI_ADMIN, UserRole.SUPER_ADMIN),
  enforceTenantScope,
  uploadRequestLetter.single('requestLetter'),
  asyncHandler(createReservation)
);
router.get(
  '/reservations/:id',
  authenticate,
  authorizeRoles(UserRole.SUPER_ADMIN, UserRole.TRANSPORT_MANAGER, UserRole.PRODI_ADMIN),
  asyncHandler(getReservationById)
);
router.patch(
  '/reservations/:id',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.PRODI_ADMIN, UserRole.SUPER_ADMIN),
  uploadRequestLetter.single('requestLetter'),
  asyncHandler(updateReservation)
);
router.post(
  '/reservations/:id/report-upload',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.PRODI_ADMIN, UserRole.SUPER_ADMIN),
  multerReport.single('activityReport'),
  asyncHandler(uploadActivityReport)
);
router.post(
  '/reservations/:id/approve',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.TRANSPORT_MANAGER, UserRole.SUPER_ADMIN),
  asyncHandler(approveReservation)
);
router.post(
  '/reservations/:id/reject',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.TRANSPORT_MANAGER, UserRole.SUPER_ADMIN),
  asyncHandler(rejectReservation)
);
router.post(
  '/reservations/:id/cancel',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.PRODI_ADMIN, UserRole.TRANSPORT_MANAGER, UserRole.SUPER_ADMIN),
  asyncHandler(cancelReservation)
);
router.get(
  '/reservations/:id/voucher',
  authenticate,
  authorizeRoles(UserRole.PRODI_ADMIN, UserRole.TRANSPORT_MANAGER, UserRole.SUPER_ADMIN),
  asyncHandler(downloadVoucher)
);

// Participants
router.get(
  '/reservations/:id/participants',
  authenticate,
  authorizeRoles(UserRole.PRODI_ADMIN, UserRole.TRANSPORT_MANAGER, UserRole.SUPER_ADMIN),
  asyncHandler(listParticipants)
);
router.post(
  '/reservations/:id/participants',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.PRODI_ADMIN, UserRole.SUPER_ADMIN),
  asyncHandler(addParticipant)
);
router.delete(
  '/reservations/:id/participants/:participantId',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.PRODI_ADMIN, UserRole.SUPER_ADMIN),
  asyncHandler(deleteParticipant)
);

// Notifications
router.get('/notifications', authenticate, asyncHandler(listNotifications));
router.patch('/notifications/read-all', authenticate, verifyCsrf, asyncHandler(markAllNotificationsRead));
router.patch('/notifications/:id/read', authenticate, verifyCsrf, asyncHandler(markNotificationRead));

// Reports
router.get(
  '/reports/summary',
  authenticate,
  authorizeRoles(UserRole.SUPER_ADMIN, UserRole.TRANSPORT_MANAGER, UserRole.PRODI_ADMIN),
  asyncHandler(getReportSummary)
);
router.get(
  '/reports/reservations',
  authenticate,
  authorizeRoles(UserRole.SUPER_ADMIN, UserRole.TRANSPORT_MANAGER, UserRole.PRODI_ADMIN),
  asyncHandler(getReservationsReport)
);
router.get(
  '/reports/buses',
  authenticate,
  authorizeRoles(UserRole.SUPER_ADMIN, UserRole.TRANSPORT_MANAGER),
  asyncHandler(getBusesReport)
);
router.get(
  '/reports/trips',
  authenticate,
  authorizeRoles(UserRole.SUPER_ADMIN, UserRole.TRANSPORT_MANAGER, UserRole.PRODI_ADMIN),
  asyncHandler(getTripsReport)
);
router.get(
  '/reports/export/pdf',
  authenticate,
  authorizeRoles(UserRole.SUPER_ADMIN, UserRole.TRANSPORT_MANAGER, UserRole.PRODI_ADMIN),
  asyncHandler(exportReportPdf)
);
router.get(
  '/reports/export/excel',
  authenticate,
  authorizeRoles(UserRole.SUPER_ADMIN, UserRole.TRANSPORT_MANAGER, UserRole.PRODI_ADMIN),
  asyncHandler(exportReportExcel)
);

export default router;
