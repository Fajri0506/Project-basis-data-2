import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { TenantStatus, UserRole } from '@prisma/client';
import { prisma } from '../config/prisma';
import {
  createTenantSchema,
  createUserSchema,
  departmentSchema,
  studyProgramSchema,
  updateTenantSchema,
  updateUserSchema,
} from '../validators/master.validator';
import { updateSettingsSchema } from '../validators/reservation.validator';
import { BadRequestError, ForbiddenError, NotFoundError } from '../utils/errors';
import { createAuditLog } from '../utils/audit';

// --- DEPARTMENTS ---
export async function listDepartments(_req: Request, res: Response): Promise<void> {
  const departments = await prisma.department.findMany({
    where: { deletedAt: null },
    orderBy: { name: 'asc' },
    include: {
      _count: { select: { studyPrograms: { where: { deletedAt: null } } } },
    },
  });
  res.json({ success: true, data: departments });
}

export async function createDepartment(req: Request, res: Response): Promise<void> {
  const parsed = departmentSchema.parse(req.body);
  const dept = await prisma.department.create({ data: parsed });
  await createAuditLog({
    userId: req.user?.id,
    action: 'DEPARTMENT_CREATED',
    entityType: 'DEPARTMENT',
    entityId: dept.id,
    newValues: dept,
    ipAddress: req.ip,
  });
  res.status(201).json({ success: true, message: 'Jurusan berhasil ditambahkan', data: dept });
}

export async function updateDepartment(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const parsed = departmentSchema.partial().parse(req.body);
  const existing = await prisma.department.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new NotFoundError('Jurusan tidak ditemukan');

  const updated = await prisma.department.update({ where: { id }, data: parsed });
  res.json({ success: true, message: 'Jurusan berhasil diperbarui', data: updated });
}

export async function deleteDepartment(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const existing = await prisma.department.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new NotFoundError('Jurusan tidak ditemukan');

  await prisma.department.update({
    where: { id },
    data: { deletedAt: new Date(), isActive: false },
  });
  res.json({ success: true, message: 'Jurusan berhasil dihapus' });
}

// --- STUDY PROGRAMS ---
export async function listStudyPrograms(req: Request, res: Response): Promise<void> {
  const departmentId = req.query.departmentId ? Number(req.query.departmentId) : undefined;
  const items = await prisma.studyProgram.findMany({
    where: {
      deletedAt: null,
      ...(departmentId ? { departmentId } : {}),
    },
    include: {
      department: { select: { id: true, code: true, name: true } },
      tenant: { select: { id: true, code: true, status: true } },
    },
    orderBy: { name: 'asc' },
  });
  res.json({ success: true, data: items });
}

export async function createStudyProgram(req: Request, res: Response): Promise<void> {
  const parsed = studyProgramSchema.parse(req.body);
  const dept = await prisma.department.findFirst({
    where: { id: parsed.departmentId, deletedAt: null },
  });
  if (!dept) throw new NotFoundError('Jurusan tidak ditemukan');

  const created = await prisma.studyProgram.create({
    data: parsed,
    include: { department: true },
  });
  res.status(201).json({ success: true, message: 'Program studi berhasil ditambahkan', data: created });
}

export async function updateStudyProgram(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const parsed = studyProgramSchema.partial().parse(req.body);
  const existing = await prisma.studyProgram.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new NotFoundError('Program studi tidak ditemukan');

  const updated = await prisma.studyProgram.update({ where: { id }, data: parsed });
  res.json({ success: true, message: 'Program studi berhasil diperbarui', data: updated });
}

export async function deleteStudyProgram(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const existing = await prisma.studyProgram.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new NotFoundError('Program studi tidak ditemukan');

  await prisma.studyProgram.update({
    where: { id },
    data: { deletedAt: new Date(), isActive: false },
  });
  res.json({ success: true, message: 'Program studi berhasil dihapus' });
}

// --- TENANTS (ONBOARDING & MANAGEMENT) ---
export async function listTenants(req: Request, res: Response): Promise<void> {
  const status = req.query.status as TenantStatus | undefined;
  const search = (req.query.search as string | undefined)?.trim();

  const tenants = await prisma.tenant.findMany({
    where: {
      deletedAt: null,
      ...(status ? { status } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search } },
              { code: { contains: search } },
              { contactEmail: { contains: search } },
            ],
          }
        : {}),
    },
    include: {
      studyProgram: { include: { department: true } },
      _count: {
        select: {
          users: { where: { deletedAt: null } },
          reservations: { where: { deletedAt: null } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json({ success: true, data: tenants });
}

export async function getTenantById(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  if (req.user?.role === UserRole.PRODI_ADMIN && req.user.tenantId !== id) {
    throw new ForbiddenError('Anda hanya dapat mengakses detail tenant milik sendiri');
  }

  const tenant = await prisma.tenant.findFirst({
    where: { id, deletedAt: null },
    include: {
      studyProgram: { include: { department: true } },
      users: {
        where: { deletedAt: null },
        select: { id: true, fullName: true, email: true, role: true, isActive: true },
      },
    },
  });
  if (!tenant) throw new NotFoundError('Tenant tidak ditemukan');

  res.json({ success: true, data: tenant });
}

export async function createTenant(req: Request, res: Response): Promise<void> {
  const parsed = createTenantSchema.parse(req.body);

  const studyProgram = await prisma.studyProgram.findFirst({
    where: { id: parsed.studyProgramId, deletedAt: null },
    include: { tenant: true },
  });
  if (!studyProgram) throw new NotFoundError('Program studi tidak ditemukan');
  if (studyProgram.tenant && !studyProgram.tenant.deletedAt) {
    throw new BadRequestError('Program studi tersebut sudah terdaftar sebagai tenant');
  }

  const result = await prisma.$transaction(async (tx) => {
    const tenant = await tx.tenant.create({
      data: {
        studyProgramId: parsed.studyProgramId,
        code: parsed.code,
        name: parsed.name,
        slug: parsed.slug,
        contactEmail: parsed.contactEmail,
        contactPhone: parsed.contactPhone,
        address: parsed.address,
        maxActiveReservations: parsed.maxActiveReservations,
        status: TenantStatus.ACTIVE,
      },
      include: { studyProgram: true },
    });

    let createdAdmin = null;
    if (parsed.adminUser) {
      const passwordHash = await bcrypt.hash(parsed.adminUser.password, 10);
      createdAdmin = await tx.user.create({
        data: {
          tenantId: tenant.id,
          role: UserRole.PRODI_ADMIN,
          fullName: parsed.adminUser.fullName,
          email: parsed.adminUser.email,
          nipNim: parsed.adminUser.nipNim,
          phone: parsed.adminUser.phone,
          passwordHash,
          isActive: true,
        },
        select: {
          id: true,
          fullName: true,
          email: true,
          role: true,
          tenantId: true,
        },
      });
    }

    await createAuditLog(
      {
        userId: req.user?.id,
        tenantId: tenant.id,
        action: 'TENANT_ONBOARDED',
        entityType: 'TENANT',
        entityId: tenant.id,
        newValues: { tenant, adminEmail: createdAdmin?.email },
        ipAddress: req.ip,
      },
      tx
    );

    return { tenant, adminUser: createdAdmin };
  });

  res.status(201).json({
    success: true,
    message: 'Onboarding tenant berhasil dibuat',
    data: result,
  });
}

export async function updateTenant(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const parsed = updateTenantSchema.parse(req.body);
  const existing = await prisma.tenant.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new NotFoundError('Tenant tidak ditemukan');

  const updated = await prisma.tenant.update({
    where: { id },
    data: parsed,
    include: { studyProgram: true },
  });

  await createAuditLog({
    userId: req.user?.id,
    tenantId: id,
    action: 'TENANT_UPDATED',
    entityType: 'TENANT',
    entityId: id,
    oldValues: { status: existing.status, name: existing.name },
    newValues: parsed,
    ipAddress: req.ip,
  });

  res.json({ success: true, message: 'Data tenant berhasil diperbarui', data: updated });
}

// --- USERS ---
export async function listUsers(req: Request, res: Response): Promise<void> {
  const role = req.query.role as UserRole | undefined;
  const tenantId = req.query.tenantId ? Number(req.query.tenantId) : undefined;
  const search = (req.query.search as string | undefined)?.trim();

  const users = await prisma.user.findMany({
    where: {
      deletedAt: null,
      ...(role ? { role } : {}),
      ...(tenantId ? { tenantId } : {}),
      ...(search
        ? {
            OR: [{ fullName: { contains: search } }, { email: { contains: search } }],
          }
        : {}),
    },
    select: {
      id: true,
      tenantId: true,
      role: true,
      fullName: true,
      email: true,
      nipNim: true,
      phone: true,
      isActive: true,
      lastLoginAt: true,
      createdAt: true,
      tenant: { select: { id: true, code: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json({ success: true, data: users });
}

export async function createUser(req: Request, res: Response): Promise<void> {
  const parsed = createUserSchema.parse(req.body);

  if (parsed.role === UserRole.PRODI_ADMIN && !parsed.tenantId) {
    throw new BadRequestError('Admin Program Studi wajib terhubung ke salah satu tenant');
  }

  const passwordHash = await bcrypt.hash(parsed.password, 10);
  const user = await prisma.user.create({
    data: {
      tenantId: parsed.role === UserRole.PRODI_ADMIN ? parsed.tenantId : null,
      role: parsed.role,
      fullName: parsed.fullName,
      email: parsed.email,
      nipNim: parsed.nipNim,
      phone: parsed.phone,
      passwordHash,
      isActive: parsed.isActive ?? true,
    },
    select: {
      id: true,
      tenantId: true,
      role: true,
      fullName: true,
      email: true,
      nipNim: true,
      phone: true,
      isActive: true,
    },
  });

  await createAuditLog({
    userId: req.user?.id,
    tenantId: user.tenantId,
    action: 'USER_CREATED',
    entityType: 'USER',
    entityId: user.id,
    newValues: { email: user.email, role: user.role },
    ipAddress: req.ip,
  });

  res.status(201).json({ success: true, message: 'Pengguna berhasil dibuat', data: user });
}

export async function updateUser(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const parsed = updateUserSchema.parse(req.body);
  const existing = await prisma.user.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new NotFoundError('Pengguna tidak ditemukan');

  const passwordHash = parsed.password ? await bcrypt.hash(parsed.password, 10) : undefined;
  const updated = await prisma.user.update({
    where: { id },
    data: {
      tenantId: parsed.tenantId !== undefined ? parsed.tenantId : existing.tenantId,
      role: parsed.role ?? existing.role,
      fullName: parsed.fullName ?? existing.fullName,
      email: parsed.email ?? existing.email,
      nipNim: parsed.nipNim !== undefined ? parsed.nipNim : existing.nipNim,
      phone: parsed.phone !== undefined ? parsed.phone : existing.phone,
      isActive: parsed.isActive !== undefined ? parsed.isActive : existing.isActive,
      ...(passwordHash ? { passwordHash } : {}),
    },
    select: {
      id: true,
      tenantId: true,
      role: true,
      fullName: true,
      email: true,
      nipNim: true,
      phone: true,
      isActive: true,
    },
  });

  res.json({ success: true, message: 'Pengguna berhasil diperbarui', data: updated });
}

export async function deleteUser(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  if (req.user?.id === id) {
    throw new BadRequestError('Tidak dapat menghapus akun sendiri yang sedang login');
  }
  const existing = await prisma.user.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new NotFoundError('Pengguna tidak ditemukan');

  await prisma.user.update({
    where: { id },
    data: { deletedAt: new Date(), isActive: false },
  });
  res.json({ success: true, message: 'Pengguna berhasil dinonaktifkan' });
}

// --- AUDIT LOGS & SETTINGS ---
export async function listAuditLogs(req: Request, res: Response): Promise<void> {
  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit || 25), 1), 100);
  const entityType = req.query.entityType as string | undefined;

  const where = {
    ...(entityType ? { entityType } : {}),
  };

  const [total, items] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, fullName: true, email: true, role: true } },
        tenant: { select: { id: true, code: true, name: true } },
      },
    }),
  ]);

  res.json({
    success: true,
    data: items,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

export async function getSettings(_req: Request, res: Response): Promise<void> {
  const settings = await prisma.systemSetting.findMany({
    orderBy: { settingKey: 'asc' },
  });
  res.json({ success: true, data: settings });
}

export async function updateSettings(req: Request, res: Response): Promise<void> {
  const parsed = updateSettingsSchema.parse(req.body);

  await prisma.$transaction(async (tx) => {
    for (const item of parsed.settings) {
      await tx.systemSetting.upsert({
        where: { settingKey: item.settingKey },
        update: {
          settingValue: item.settingValue,
          updatedById: req.user?.id,
        },
        create: {
          settingKey: item.settingKey,
          settingValue: item.settingValue,
          valueType: 'string',
          updatedById: req.user?.id,
        },
      });
    }

    await createAuditLog(
      {
        userId: req.user?.id,
        action: 'SETTINGS_UPDATED',
        entityType: 'SYSTEM_SETTING',
        entityId: 'GLOBAL',
        newValues: parsed.settings,
        ipAddress: req.ip,
      },
      tx
    );
  });

  const updated = await prisma.systemSetting.findMany({ orderBy: { settingKey: 'asc' } });
  res.json({ success: true, message: 'Pengaturan sistem berhasil disimpan', data: updated });
}
