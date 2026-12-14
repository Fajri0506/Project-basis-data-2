import crypto from 'crypto';
import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UserRole } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { loginSchema, registerSchema, updateProfileSchema } from '../validators/auth.validator';
import { BadRequestError, ForbiddenError, UnauthorizedError } from '../utils/errors';
import { createAuditLog } from '../utils/audit';

function getCookieOptions() {
  const isProd = env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax' as const,
    maxAge: 24 * 60 * 60 * 1000,
    path: '/',
  };
}

export async function login(req: Request, res: Response): Promise<void> {
  const parsed = loginSchema.parse(req.body);

  const user = await prisma.user.findFirst({
    where: { email: parsed.email, deletedAt: null },
    include: {
      tenant: {
        include: {
          studyProgram: {
            include: { department: true },
          },
        },
      },
      driverProfile: true,
    },
  });

  if (!user) {
    throw new UnauthorizedError('Email atau kata sandi salah');
  }

  const passwordValid = await bcrypt.compare(parsed.password, user.passwordHash);
  if (!passwordValid) {
    throw new UnauthorizedError('Email atau kata sandi salah');
  }

  if (!user.isActive) {
    throw new ForbiddenError('Akun pengguna dinonaktifkan oleh administrator');
  }

  if (user.role === UserRole.PRODI_ADMIN) {
    if (!user.tenant || user.tenant.deletedAt || user.tenant.status !== 'ACTIVE') {
      throw new ForbiddenError('Tenant Program Studi Anda sedang tidak aktif');
    }
  }

  const csrfToken = crypto.randomBytes(24).toString('hex');
  const accessToken = jwt.sign(
    {
      userId: user.id,
      role: user.role,
      tenantId: user.tenantId,
      csrfToken,
    },
    env.JWT_SECRET,
    { expiresIn: '24h' }
  );

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  await createAuditLog({
    userId: user.id,
    tenantId: user.tenantId,
    action: 'USER_LOGIN',
    entityType: 'USER',
    entityId: user.id,
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });

  res.cookie('access_token', accessToken, getCookieOptions());
  res.cookie('csrf_token', csrfToken, {
    httpOnly: false,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000,
    path: '/',
  });

  res.json({
    success: true,
    message: 'Login berhasil',
    data: {
      csrfToken,
      user: {
        id: user.id,
        role: user.role,
        tenantId: user.tenantId,
        fullName: user.fullName,
        email: user.email,
        nipNim: user.nipNim,
        phone: user.phone,
        tenant: user.tenant
          ? {
              id: user.tenant.id,
              code: user.tenant.code,
              name: user.tenant.name,
              slug: user.tenant.slug,
              status: user.tenant.status,
              studyProgram: user.tenant.studyProgram,
            }
          : null,
        driverProfile: user.driverProfile,
      },
    },
  });
}

export async function logout(req: Request, res: Response): Promise<void> {
  if (req.user) {
    await createAuditLog({
      userId: req.user.id,
      tenantId: req.user.tenantId,
      action: 'USER_LOGOUT',
      entityType: 'USER',
      entityId: req.user.id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }

  res.clearCookie('access_token', { path: '/' });
  res.clearCookie('csrf_token', { path: '/' });

  res.json({
    success: true,
    message: 'Logout berhasil',
  });
}

export async function getMe(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError();
  }

  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: {
      id: true,
      role: true,
      tenantId: true,
      fullName: true,
      email: true,
      nipNim: true,
      phone: true,
      isActive: true,
      lastLoginAt: true,
      tenant: {
        include: {
          studyProgram: {
            include: { department: true },
          },
        },
      },
      driverProfile: true,
    },
  });

  res.json({
    success: true,
    data: {
      csrfToken: req.user.csrfToken,
      user,
    },
  });
}

export async function updateProfile(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError();
  }

  const parsed = updateProfileSchema.parse(req.body);
  const existing = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!existing) {
    throw new UnauthorizedError();
  }

  let newPasswordHash: string | undefined;
  if (parsed.newPassword) {
    if (!parsed.currentPassword) {
      throw new BadRequestError('Kata sandi saat ini wajib diisi untuk mengganti kata sandi');
    }
    const valid = await bcrypt.compare(parsed.currentPassword, existing.passwordHash);
    if (!valid) {
      throw new BadRequestError('Kata sandi saat ini tidak sesuai');
    }
    newPasswordHash = await bcrypt.hash(parsed.newPassword, 10);
  }

  const updated = await prisma.user.update({
    where: { id: req.user.id },
    data: {
      fullName: parsed.fullName ?? existing.fullName,
      phone: parsed.phone !== undefined ? parsed.phone : existing.phone,
      ...(newPasswordHash ? { passwordHash: newPasswordHash } : {}),
    },
    select: {
      id: true,
      role: true,
      tenantId: true,
      fullName: true,
      email: true,
      nipNim: true,
      phone: true,
    },
  });

  res.json({
    success: true,
    message: 'Profil berhasil diperbarui',
    data: updated,
  });
}

export async function getPublicTenants(_req: Request, res: Response): Promise<void> {
  const [tenants, departments] = await Promise.all([
    prisma.tenant.findMany({
      where: { deletedAt: null, status: 'ACTIVE' },
      select: {
        id: true,
        code: true,
        name: true,
        studyProgram: {
          select: {
            id: true,
            name: true,
            degreeLevel: true,
            department: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
      orderBy: { name: 'asc' },
    }),
    prisma.department.findMany({
      where: { deletedAt: null, isActive: true },
      select: { id: true, code: true, name: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  res.json({ success: true, data: tenants, meta: { departments } });
}

export async function register(req: Request, res: Response): Promise<void> {
  const parsed = registerSchema.parse(req.body);

  // Check email collision
  const existingUser = await prisma.user.findFirst({
    where: { email: parsed.email, deletedAt: null },
  });
  if (existingUser) {
    throw new BadRequestError('Alamat email sudah terdaftar. Silakan masuk atau gunakan email lain.');
  }

  let finalTenantId: number;

  if (parsed.isNewTenant && parsed.newStudyProgramName) {
    const cleanName = parsed.newStudyProgramName.trim();
    const code = 'PRODI-' + cleanName.replace(/[^A-Za-z0-9]/g, '').slice(0, 8).toUpperCase();
    const deptId = parsed.departmentId || 1;

    // Cari atau buat Program Studi
    let sp = await prisma.studyProgram.findFirst({
      where: { name: cleanName, deletedAt: null },
    });
    if (!sp) {
      sp = await prisma.studyProgram.create({
        data: {
          departmentId: deptId,
          code,
          name: cleanName,
          degreeLevel: parsed.degreeLevel || 'D4',
          isActive: true,
        },
      });
    }

    // Cari atau buat Tenant Program Studi
    let newTenant = await prisma.tenant.findFirst({
      where: { studyProgramId: sp.id, deletedAt: null },
    });
    if (!newTenant) {
      const tenantCode = 'TENANT-' + sp.code;
      newTenant = await prisma.tenant.create({
        data: {
          studyProgramId: sp.id,
          code: tenantCode,
          name: cleanName.toLowerCase().startsWith('prodi') ? cleanName : `Prodi ${cleanName}`,
          slug: cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          contactEmail: parsed.email,
          contactPhone: parsed.phone,
          status: 'ACTIVE',
          maxActiveReservations: 5,
        },
      });
    }
    finalTenantId = newTenant.id;
  } else {
    if (!parsed.tenantId) {
      throw new BadRequestError('Program Studi wajib dipilih');
    }
    const tenant = await prisma.tenant.findFirst({
      where: { id: parsed.tenantId, deletedAt: null, status: 'ACTIVE' },
    });
    if (!tenant) {
      throw new BadRequestError('Program Studi tidak ditemukan atau sedang nonaktif');
    }
    finalTenantId = tenant.id;
  }

  const passwordHash = await bcrypt.hash(parsed.password, 10);

  const newUser = await prisma.user.create({
    data: {
      role: UserRole.PRODI_ADMIN,
      tenantId: finalTenantId,
      fullName: parsed.fullName,
      email: parsed.email,
      nipNim: parsed.nipNim,
      phone: parsed.phone,
      passwordHash,
      isActive: true,
    },
    include: {
      tenant: {
        include: {
          studyProgram: { include: { department: true } },
        },
      },
    },
  });

  const csrfToken = crypto.randomBytes(24).toString('hex');
  const accessToken = jwt.sign(
    {
      userId: newUser.id,
      role: newUser.role,
      tenantId: newUser.tenantId,
      csrfToken,
    },
    env.JWT_SECRET,
    { expiresIn: '24h' }
  );

  await createAuditLog({
    userId: newUser.id,
    tenantId: newUser.tenantId,
    action: 'USER_REGISTERED',
    entityType: 'USER',
    entityId: newUser.id,
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });

  res.cookie('access_token', accessToken, getCookieOptions());
  res.cookie('csrf_token', csrfToken, {
    httpOnly: false,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000,
    path: '/',
  });

  res.status(201).json({
    success: true,
    message: 'Pendaftaran akun berhasil! Selamat datang di BusTrip Polinela.',
    data: {
      csrfToken,
      user: {
        id: newUser.id,
        role: newUser.role,
        tenantId: newUser.tenantId,
        fullName: newUser.fullName,
        email: newUser.email,
        nipNim: newUser.nipNim,
        phone: newUser.phone,
        tenant: newUser.tenant,
        driverProfile: null,
      },
    },
  });
}
