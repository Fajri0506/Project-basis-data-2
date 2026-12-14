import crypto from 'crypto';
import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { NotificationType, UserRole } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { loginSchema, registerSchema, updateProfileSchema } from '../validators/auth.validator';
import { BadRequestError, ForbiddenError, UnauthorizedError } from '../utils/errors';
import { createAuditLog } from '../utils/audit';
import {
  CURRENT_ENCRYPTION_KEY_VERSION,
  encryptField,
  generateOtpCode,
  sha256,
  validatePasswordPolicy,
} from '../utils/crypto';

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
  const otpCode = typeof req.body.otpCode === 'string' ? req.body.otpCode.trim() : undefined;
  const userAgent = (req.get('user-agent') || 'Unknown Browser').slice(0, 255);
  const deviceName = userAgent.includes('Mobile')
    ? 'Perangkat Mobile'
    : userAgent.includes('Edg')
      ? 'Microsoft Edge (Desktop)'
      : userAgent.includes('Chrome')
        ? 'Google Chrome (Desktop)'
        : 'Perangkat Web';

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
    await prisma.loginHistory.create({
      data: {
        emailAttempted: parsed.email,
        ipAddress: req.ip || null,
        userAgent,
        deviceName,
        success: false,
        failureReason: 'INVALID_CREDENTIALS',
      },
    });
    throw new UnauthorizedError('Email atau kata sandi salah');
  }

  // F05: Cek penguncian sementara akibat percobaan gagal berulang
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    const remainingMin = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
    await prisma.loginHistory.create({
      data: {
        userId: user.id,
        emailAttempted: parsed.email,
        ipAddress: req.ip || null,
        userAgent,
        deviceName,
        success: false,
        failureReason: 'ACCOUNT_LOCKED',
      },
    });
    throw new ForbiddenError(
      `Akun terkunci sementara karena 5 kali percobaan gagal. Coba lagi dalam ${remainingMin} menit.`
    );
  }

  const passwordValid = await bcrypt.compare(parsed.password, user.passwordHash);
  if (!passwordValid) {
    const nextFails = (user.lockedUntil && user.lockedUntil <= new Date() ? 0 : user.failedLoginAttempts) + 1;
    const shouldLock = nextFails >= 5;
    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: nextFails,
        lockedUntil: shouldLock ? new Date(Date.now() + 15 * 60 * 1000) : null,
      },
    });
    await prisma.loginHistory.create({
      data: {
        userId: user.id,
        emailAttempted: parsed.email,
        ipAddress: req.ip || null,
        userAgent,
        deviceName,
        success: false,
        failureReason: shouldLock ? 'LOCKED_AFTER_5_FAILS' : 'INVALID_CREDENTIALS',
      },
    });
    if (shouldLock) {
      await createAuditLog({
        userId: user.id,
        tenantId: user.tenantId,
        action: 'SUSPICIOUS_BRUTE_FORCE_LOCKOUT',
        entityType: 'USER',
        entityId: user.id,
        newValues: { failedAttempts: nextFails },
        ipAddress: req.ip,
        userAgent,
        isSuspicious: true,
      });
    }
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

  // F10: Verifikasi dua langkah (OTP sekali pakai berbatas waktu)
  if (user.twoFactorEnabled) {
    if (!otpCode) {
      const code = generateOtpCode();
      await prisma.authToken.create({
        data: {
          userId: user.id,
          purpose: 'OTP_2FA',
          tokenHash: sha256(code),
          expiresAt: new Date(Date.now() + 5 * 60 * 1000),
        },
      });
      await prisma.emailOutbox.create({
        data: {
          recipientEmail: user.email,
          subject: 'Kode Verifikasi 2FA BusTrip Polinela',
          body: `Kode OTP Anda adalah ${code}. Berlaku selama 5 menit dan hanya dapat dipakai satu kali.`,
          status: 'SENT',
          sentAt: new Date(),
        },
      });
      res.status(200).json({
        success: true,
        message: 'Masukkan kode verifikasi 6 digit (2FA) yang telah dikirim',
        data: {
          requires2FA: true,
          ...(env.NODE_ENV !== 'production' ? { devOtpPreview: code } : {}),
        },
      });
      return;
    }

    const tokenRow = await prisma.authToken.findFirst({
      where: {
        userId: user.id,
        purpose: 'OTP_2FA',
        tokenHash: sha256(otpCode),
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
    });
    if (!tokenRow) {
      throw new UnauthorizedError('Kode verifikasi 2FA tidak valid atau sudah kedaluwarsa');
    }
    await prisma.authToken.update({
      where: { id: tokenRow.id },
      data: { usedAt: new Date() },
    });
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

  // Cek apakah perangkat baru untuk notifikasi keamanan (F108)
  const existingDevice = await prisma.userSession.findFirst({
    where: { userId: user.id, deviceName },
    select: { id: true },
  });

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date(), failedLoginAttempts: 0, lockedUntil: null },
    }),
    prisma.userSession.create({
      data: {
        userId: user.id,
        tokenHash: sha256(accessToken),
        ipAddress: req.ip || null,
        userAgent,
        deviceName,
        isTrusted: Boolean(existingDevice),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    }),
    prisma.loginHistory.create({
      data: {
        userId: user.id,
        emailAttempted: parsed.email,
        ipAddress: req.ip || null,
        userAgent,
        deviceName,
        success: true,
      },
    }),
  ]);

  if (!existingDevice) {
    await prisma.notification.create({
      data: {
        userId: user.id,
        tenantId: user.tenantId,
        type: NotificationType.SYSTEM,
        title: 'Aktivitas Masuk dari Perangkat Baru',
        message: `Akun Anda baru saja masuk melalui ${deviceName} (${req.ip || 'localhost'}).`,
      },
    });
  }

  await createAuditLog({
    userId: user.id,
    tenantId: user.tenantId,
    action: 'USER_LOGIN',
    entityType: 'USER',
    entityId: user.id,
    ipAddress: req.ip,
    userAgent,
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
