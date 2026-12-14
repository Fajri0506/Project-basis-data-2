import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { authenticate, authorizeRoles, verifyCsrf } from '../middleware/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import {
  anonymizeUserPrivacy,
  archiveOldAuditLogs,
  assignUserRole,
  checkAuditHashChain,
  createPermissionChangeRequest,
  createRoleDefinition,
  decidePermissionChangeRequest,
  getAccessReviewList,
  getReservationTimeline,
  listDataDeletionRequests,
  listErrorLogs,
  listPermissionChangeRequests,
  listRolesAndPermissions,
  listSuspiciousActivities,
  rotateEncryptionKeys,
} from '../controllers/enterprise-security.controller';
import {
  addDocumentComment,
  bulkImportBuses,
  createApiKey,
  createSavedReport,
  createSlotHold,
  createWebhook,
  deleteDocumentComment,
  deleteSavedReport,
  enqueueBackgroundJob,
  exportMasterData,
  fulltextSearchReservations,
  getAdvancedAnalytics,
  getDepartmentHierarchyTree,
  getNotificationPreferences,
  getPublicWeather,
  getRecentActivity,
  getSystemHealthStatus,
  getUiTranslations,
  getViewAnalytics,
  listApiKeys,
  listBackgroundJobs,
  listDocumentComments,
  listEmailOutbox,
  listMasterVersions,
  listOverdueReservations,
  listPeriodLocks,
  listSavedReports,
  listWebhooks,
  lockPeriod,
  processEmailOutbox,
  releaseSlotHold,
  restoreMasterVersion,
  restoreSoftDeleted,
  revokeApiKey,
  runOverdueCursorBatch,
  triggerTestWebhook,
  unlockPeriod,
  updateNotificationPreferences,
  updateUserLocale,
} from '../controllers/enterprise-ops.controller';
import {
  askAiAssistant,
  autoClassifyReservation,
  correctReservationLabel,
  decideAiRiskyAction,
  getAiLogsAndQuota,
  listAiEvaluations,
  runAiEvaluation,
  safeTextToSql,
  semanticSearchReservations,
  summarizeReservation,
} from '../controllers/enterprise-ai.controller';

const router = Router();

// Publik (tanpa login): Terjemahan UI (F158) & Cuaca Kampus Polinela dengan Cache (F134)
router.get('/translations', asyncHandler(getUiTranslations));
router.get('/public-weather', asyncHandler(getPublicWeather));

// Memerlukan autentikasi
router.use(authenticate);

// --- TAB 2: RBAC DINAMIS, PERAN BERTINGKAT, DUAL CONTROL & TINJAUAN BERKALA ---
router.get('/rbac/roles', authorizeRoles(UserRole.SUPER_ADMIN), asyncHandler(listRolesAndPermissions));
router.post('/rbac/roles', authorizeRoles(UserRole.SUPER_ADMIN), verifyCsrf, asyncHandler(createRoleDefinition));
router.post('/rbac/assign', authorizeRoles(UserRole.SUPER_ADMIN), verifyCsrf, asyncHandler(assignUserRole));
router.get('/rbac/change-requests', authorizeRoles(UserRole.SUPER_ADMIN), asyncHandler(listPermissionChangeRequests));
router.post('/rbac/change-requests', authorizeRoles(UserRole.SUPER_ADMIN), verifyCsrf, asyncHandler(createPermissionChangeRequest));
router.post('/rbac/change-requests/:id/decide', authorizeRoles(UserRole.SUPER_ADMIN), verifyCsrf, asyncHandler(decidePermissionChangeRequest));
router.get('/rbac/access-review', authorizeRoles(UserRole.SUPER_ADMIN), asyncHandler(getAccessReviewList));

// --- TAB 3: DATA INDUK ENTERPRISE ---
router.post('/master/restore/:entityType/:id', authorizeRoles(UserRole.SUPER_ADMIN, UserRole.TRANSPORT_MANAGER), verifyCsrf, asyncHandler(restoreSoftDeleted));
router.get('/master/versions/:entityType/:id', authorizeRoles(UserRole.SUPER_ADMIN, UserRole.TRANSPORT_MANAGER), asyncHandler(listMasterVersions));
router.post('/master/versions/:versionId/restore', authorizeRoles(UserRole.SUPER_ADMIN, UserRole.TRANSPORT_MANAGER), verifyCsrf, asyncHandler(restoreMasterVersion));
router.post('/master/import-buses', authorizeRoles(UserRole.SUPER_ADMIN, UserRole.TRANSPORT_MANAGER), verifyCsrf, asyncHandler(bulkImportBuses));
router.get('/master/export/:entityType', authorizeRoles(UserRole.SUPER_ADMIN, UserRole.TRANSPORT_MANAGER), asyncHandler(exportMasterData));
router.get('/master/department-tree', asyncHandler(getDepartmentHierarchyTree));

// --- TAB 4: TRANSAKSI ENTERPRISE ---
router.get('/periods', authorizeRoles(UserRole.SUPER_ADMIN, UserRole.TRANSPORT_MANAGER), asyncHandler(listPeriodLocks));
router.post('/periods/lock', authorizeRoles(UserRole.SUPER_ADMIN), verifyCsrf, asyncHandler(lockPeriod));
router.post('/periods/unlock', authorizeRoles(UserRole.SUPER_ADMIN), verifyCsrf, asyncHandler(unlockPeriod));
router.get('/reservations/overdue', asyncHandler(listOverdueReservations));
router.post('/reservations/flag-overdue', authorizeRoles(UserRole.SUPER_ADMIN, UserRole.TRANSPORT_MANAGER), verifyCsrf, asyncHandler(runOverdueCursorBatch));
router.post('/slot-holds', verifyCsrf, asyncHandler(createSlotHold));
router.delete('/slot-holds/:id', verifyCsrf, asyncHandler(releaseSlotHold));

// --- TAB 5: LAPORAN & ANALITIK ENTERPRISE ---
router.get('/analytics/views', asyncHandler(getViewAnalytics));
router.get('/analytics/advanced', asyncHandler(getAdvancedAnalytics));
router.get('/saved-reports', asyncHandler(listSavedReports));
router.post('/saved-reports', verifyCsrf, asyncHandler(createSavedReport));
router.delete('/saved-reports/:id', verifyCsrf, asyncHandler(deleteSavedReport));

// --- TAB 6 & 11: AUDIT HASH-CHAIN, SUSPICIOUS, ERROR LOGS, ENKRIPSI & PRIVASI ---
router.get('/audit/verify-chain', authorizeRoles(UserRole.SUPER_ADMIN), asyncHandler(checkAuditHashChain));
router.get('/audit/suspicious', authorizeRoles(UserRole.SUPER_ADMIN), asyncHandler(listSuspiciousActivities));
router.post('/audit/archive', authorizeRoles(UserRole.SUPER_ADMIN), verifyCsrf, asyncHandler(archiveOldAuditLogs));
router.get('/audit/timeline/:reservationId', asyncHandler(getReservationTimeline));
router.get('/error-logs', authorizeRoles(UserRole.SUPER_ADMIN), asyncHandler(listErrorLogs));
router.post('/security/rotate-keys', authorizeRoles(UserRole.SUPER_ADMIN), verifyCsrf, asyncHandler(rotateEncryptionKeys));
router.get('/privacy/deletion-requests', authorizeRoles(UserRole.SUPER_ADMIN), asyncHandler(listDataDeletionRequests));
router.post('/privacy/anonymize/:userId', authorizeRoles(UserRole.SUPER_ADMIN), verifyCsrf, asyncHandler(anonymizeUserPrivacy));

// --- TAB 9: INTEGRASI KECERDASAN BUATAN (AI) ---
router.get('/ai/logs', asyncHandler(getAiLogsAndQuota));
router.post('/ai/assistant', verifyCsrf, asyncHandler(askAiAssistant));
router.post('/ai/text-to-sql', verifyCsrf, asyncHandler(safeTextToSql));
router.post('/ai/summarize/:reservationId', verifyCsrf, asyncHandler(summarizeReservation));
router.post('/ai/classify/:reservationId', verifyCsrf, asyncHandler(autoClassifyReservation));
router.patch('/ai/classify/:reservationId/correct', verifyCsrf, asyncHandler(correctReservationLabel));
router.post('/ai/semantic-search', verifyCsrf, asyncHandler(semanticSearchReservations));
router.post('/ai/approval/:logId', authorizeRoles(UserRole.SUPER_ADMIN, UserRole.TRANSPORT_MANAGER), verifyCsrf, asyncHandler(decideAiRiskyAction));
router.post('/ai/evaluate', authorizeRoles(UserRole.SUPER_ADMIN), verifyCsrf, asyncHandler(runAiEvaluation));
router.get('/ai/evaluations', authorizeRoles(UserRole.SUPER_ADMIN), asyncHandler(listAiEvaluations));

// --- TAB 10 & 8: API KEYS, WEBHOOKS, EMAIL OUTBOX, BACKGROUND JOBS, HEALTH ---
router.get('/api-keys', asyncHandler(listApiKeys));
router.post('/api-keys', verifyCsrf, asyncHandler(createApiKey));
router.delete('/api-keys/:id', verifyCsrf, asyncHandler(revokeApiKey));
router.get('/webhooks', authorizeRoles(UserRole.SUPER_ADMIN, UserRole.TRANSPORT_MANAGER), asyncHandler(listWebhooks));
router.post('/webhooks', authorizeRoles(UserRole.SUPER_ADMIN, UserRole.TRANSPORT_MANAGER), verifyCsrf, asyncHandler(createWebhook));
router.post('/webhooks/:id/test', authorizeRoles(UserRole.SUPER_ADMIN, UserRole.TRANSPORT_MANAGER), verifyCsrf, asyncHandler(triggerTestWebhook));
router.get('/email-outbox', authorizeRoles(UserRole.SUPER_ADMIN), asyncHandler(listEmailOutbox));
router.post('/email-outbox/process', authorizeRoles(UserRole.SUPER_ADMIN), verifyCsrf, asyncHandler(processEmailOutbox));
router.get('/jobs', authorizeRoles(UserRole.SUPER_ADMIN, UserRole.TRANSPORT_MANAGER), asyncHandler(listBackgroundJobs));
router.post('/jobs', authorizeRoles(UserRole.SUPER_ADMIN, UserRole.TRANSPORT_MANAGER), verifyCsrf, asyncHandler(enqueueBackgroundJob));
router.get('/health-status', authorizeRoles(UserRole.SUPER_ADMIN, UserRole.TRANSPORT_MANAGER), asyncHandler(getSystemHealthStatus));

// --- TAB 12: PENGALAMAN PENGGUNA ---
router.get('/search/fulltext', asyncHandler(fulltextSearchReservations));
router.get('/comments/:reservationId', asyncHandler(listDocumentComments));
router.post('/comments/:reservationId', verifyCsrf, asyncHandler(addDocumentComment));
router.delete('/comments/:id', verifyCsrf, asyncHandler(deleteDocumentComment));
router.get('/notification-preferences', asyncHandler(getNotificationPreferences));
router.put('/notification-preferences', verifyCsrf, asyncHandler(updateNotificationPreferences));
router.put('/translations/locale', verifyCsrf, asyncHandler(updateUserLocale));
router.get('/recent-activity', asyncHandler(getRecentActivity));

export default router;
