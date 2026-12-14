import { Router } from 'express';
import { UserRole } from '@prisma/client';
import {
  createDepartment,
  createStudyProgram,
  createTenant,
  createUser,
  deleteDepartment,
  deleteStudyProgram,
  deleteUser,
  getSettings,
  getTenantById,
  listAuditLogs,
  listDepartments,
  listStudyPrograms,
  listTenants,
  listUsers,
  updateDepartment,
  updateSettings,
  updateStudyProgram,
  updateTenant,
  updateUser,
} from '../controllers/master.controller';
import { authenticate, authorizeRoles, verifyCsrf } from '../middleware/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

// Departments
router.get('/departments', authenticate, asyncHandler(listDepartments));
router.post(
  '/departments',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.SUPER_ADMIN),
  asyncHandler(createDepartment)
);
router.patch(
  '/departments/:id',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.SUPER_ADMIN),
  asyncHandler(updateDepartment)
);
router.delete(
  '/departments/:id',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.SUPER_ADMIN),
  asyncHandler(deleteDepartment)
);

// Study Programs
router.get('/study-programs', authenticate, asyncHandler(listStudyPrograms));
router.post(
  '/study-programs',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.SUPER_ADMIN),
  asyncHandler(createStudyProgram)
);
router.patch(
  '/study-programs/:id',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.SUPER_ADMIN),
  asyncHandler(updateStudyProgram)
);
router.delete(
  '/study-programs/:id',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.SUPER_ADMIN),
  asyncHandler(deleteStudyProgram)
);

// Tenants
router.get(
  '/tenants',
  authenticate,
  authorizeRoles(UserRole.SUPER_ADMIN, UserRole.TRANSPORT_MANAGER),
  asyncHandler(listTenants)
);
router.post(
  '/tenants',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.SUPER_ADMIN),
  asyncHandler(createTenant)
);
router.get(
  '/tenants/:id',
  authenticate,
  authorizeRoles(UserRole.SUPER_ADMIN, UserRole.TRANSPORT_MANAGER, UserRole.PRODI_ADMIN),
  asyncHandler(getTenantById)
);
router.patch(
  '/tenants/:id',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.SUPER_ADMIN),
  asyncHandler(updateTenant)
);

// Users
router.get('/users', authenticate, authorizeRoles(UserRole.SUPER_ADMIN), asyncHandler(listUsers));
router.post(
  '/users',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.SUPER_ADMIN),
  asyncHandler(createUser)
);
router.patch(
  '/users/:id',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.SUPER_ADMIN),
  asyncHandler(updateUser)
);
router.delete(
  '/users/:id',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.SUPER_ADMIN),
  asyncHandler(deleteUser)
);

// Audit Logs & System Settings
router.get(
  '/audit-logs',
  authenticate,
  authorizeRoles(UserRole.SUPER_ADMIN),
  asyncHandler(listAuditLogs)
);
router.get(
  '/settings',
  authenticate,
  authorizeRoles(UserRole.SUPER_ADMIN, UserRole.TRANSPORT_MANAGER),
  asyncHandler(getSettings)
);
router.patch(
  '/settings',
  authenticate,
  verifyCsrf,
  authorizeRoles(UserRole.SUPER_ADMIN),
  asyncHandler(updateSettings)
);

export default router;
