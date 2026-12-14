import crypto from 'crypto';
import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { NotificationType, UserRole } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { BadRequestError, ForbiddenError, NotFoundError, UnauthorizedError } from '../utils/errors';
import { createAuditLog } from '../utils/audit';
import {
  generateRandomToken,
  sha256,
  validatePasswordPolicy,
} from '../utils/crypto';

function setAuthCookies(res: Response, accessToken: string, csrfToken: string) {
  const isProd = env.NODE_ENV === 'production';
  res.cookie('access_token', accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000,
    path: '/',
  });
  res.cookie('csrf_token', csrfToken, {
    httpOnly: false,
    secure: isProd,
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000,
    path: '/',
  });
}

// F06: Riwayat masuk pengguna
export async function getLoginHistory(req: Request, res: Response): Promise<void> {
  const user = req.user!;
  const isSuper = user.role === UserRole.SUPER_ADMIN && req.query.scope === 'all';
  const items = await prisma.loginHistory.findMany({
    where: isSuper ? {} : { userId: user.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  res.json({ success: true, data: items });
}

// F09 & F88: Daftar sesi & perangkat tepercaya
export async function listSessions(req: Request, res: Response): Promise<void> {
  const user = req.user!;
  const sessions = await prisma.userSession.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
    take: 30,
    select: {
      id: true,
      ipAddress: true,
      userAgent: true,
      deviceName: true,
      isTrusted: true,
      expiresAt: true,
      revokedAt: true,
      createdAt: true,
    },
  });
  res.json({ success: true, data: sessions });
}

export async function toggleTrustedDevice(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const session = await prisma.userSession.findFirst({
    where: { id, userId: req.user!.id },
  });
  if (!session) throw new NotFoundError('Sesi perangkat tidak ditemukan');

  const updated = await prisma.userSession.update({
    where: { id },
    data: { isTrusted: !session.isTrusted },
  });
  res.json({
    success: true,
    message: updated.isTrusted ? 'Perangkat ditandai tepercaya' : 'Status tepercaya dicabut',
    data: updated,
  });
}

export async function revokeSession(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const session = await prisma.userSession.findFirst({
    where: { id, userId: req.user!.id },
  });
  if (!session) throw new NotFoundError('Sesi tidak ditemukan');

  await prisma.userSession.update({
    where: { id },
    data: { revokedAt: new Date() },
  });
  res.json({ success: true, message: 'Sesi perangkat berhasil dicabut' });
}

export async function revokeAllSessions(req: Request, res: Response): Promise<void> {
  const result = await prisma.userSession.updateMany({
    where: { userId: req.user!.id, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  await createAuditLog({
    userId: req.user!.id,
    tenantId: req.user!.tenantId,
    action: 'SESSIONS_REVOKED_ALL',
    entityType: 'USER',
    entityId: req.user!.id,
    newValues: { revokedCount: result.count },
    ipAddress: req.ip,
  });
  res.json({
    success: true,
    message: `Berhasil mengakhiri ${result.count} sesi aktif di semua perangkat`,
    data: { revokedCount: result.count },
  });
}

// F10: Aktifkan / nonaktifkan Verifikasi 2 Langkah (2FA OTP)
export async function toggleTwoFactor(req: Request, res: Response): Promise<void> {
  const enable = Boolean(req.body.enabled);
  const updated = await prisma.user.update({
    where: { id: req.user!.id },
    data: { twoFactorEnabled: enable },
    select: { id: true, twoFactorEnabled: true },
  });
  await createAuditLog({
    userId: req.user!.id,
    tenantId: req.user!.tenantId,
    action: enable ? 'TWO_FACTOR_ENABLED' : 'TWO_FACTOR_DISABLED',
    entityType: 'USER',
    entityId: req.user!.id,
    ipAddress: req.ip,
  });
  res.json({
    success: true,
    message: enable ? 'Verifikasi dua langkah (2FA) diaktifkan' : 'Verifikasi dua langkah (2FA) dinonaktifkan',
    data: updated,
  });
}

// F07: Lupa kata sandi dengan token hash sekali pakai berbatas waktu
export async function requestPasswordReset(req: Request, res: Response): Promise<void> {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!email) throw new BadRequestError('Alamat email wajib diisi');

  const user = await prisma.user.findFirst({ where: { email, deletedAt: null } });
  let devTokenPreview: string | undefined;

  if (user) {
    const rawToken = generateRandomToken(20);
    await prisma.authToken.create({
      data: {
        userId: user.id,
        purpose: 'PASSWORD_RESET',
        tokenHash: sha256(rawToken),
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      },
    });
    await prisma.emailOutbox.create({
      data: {
        recipientEmail: user.email,
        subject: 'Pemulihan Kata Sandi BusTrip Polinela',
        body: `Gunakan token pemulihan sekali pakai ini dalam 15 menit: ${rawToken}`,
        status: 'QUEUED',
      },
    });
    if (env.NODE_ENV !== 'production') {
      devTokenPreview = rawToken;
    }
  }

  res.json({
    success: true,
    message: 'Jika email terdaftar, token pemulihan sekali pakai telah dikirimkan (berlaku 15 menit).',
    data: devTokenPreview ? { devTokenPreview } : {},
  });
}

export async function confirmPasswordReset(req: Request, res: Response): Promise<void> {
  const token = String(req.body.token || '').trim();
  const newPassword = String(req.body.newPassword || '');
  if (!token) throw new BadRequestError('Token pemulihan wajib diisi');

  const policy = validatePasswordPolicy(newPassword);
  if (!policy.valid) throw new BadRequestError(policy.reason || 'Kata sandi tidak memenuhi kebijakan');

  const row = await prisma.authToken.findFirst({
    where: {
      purpose: 'PASSWORD_RESET',
      tokenHash: sha256(token),
      usedAt: null,
      expiresAt: { gt: new Date() },
    },
  });
  if (!row) {
    throw new BadRequestError('Token pemulihan tidak valid, sudah digunakan, atau kedaluwarsa');
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await prisma.$transaction([
    prisma.user.update({
      where: { id: row.userId },
      data: { passwordHash, failedLoginAttempts: 0, lockedUntil: null },
    }),
    prisma.authToken.update({
      where: { id: row.id },
      data: { usedAt: new Date() },
    }),
    prisma.userSession.updateMany({
      where: { userId: row.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
    prisma.notification.create({
      data: {
        userId: row.userId,
        type: NotificationType.SYSTEM,
        title: 'Kata Sandi Akun Berhasil Diubah',
        message: 'Kata sandi akun Anda baru saja diatur ulang melalui token pemulihan.',
      },
    }),
  ]);

  res.json({ success: true, message: 'Kata sandi berhasil diperbarui. Silakan masuk kembali.' });
}

// F87: Masuk tanpa kata sandi lewat tautan sekali pakai (Magic Link)
export async function requestMagicLink(req: Request, res: Response): Promise<void> {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!email) throw new BadRequestError('Email wajib diisi');

  const user = await prisma.user.findFirst({ where: { email, deletedAt: null, isActive: true } });
  let devMagicToken: string | undefined;

  if (user) {
    const rawToken = generateRandomToken(20);
    await prisma.authToken.create({
      data: {
        userId: user.id,
        purpose: 'MAGIC_LINK',
        tokenHash: sha256(rawToken),
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    });
    await prisma.emailOutbox.create({
      data: {
        recipientEmail: user.email,
        subject: 'Tautan Masuk Sekali Pakai — BusTrip Polinela',
        body: `Gunakan token masuk sekali pakai ini dalam 10 menit: ${rawToken}`,
        status: 'QUEUED',
      },
    });
    if (env.NODE_ENV !== 'production') {
      devMagicToken = rawToken;
    }
  }

  res.json({
    success: true,
    message: 'Tautan masuk sekali pakai telah dikirim ke email terdaftar (berlaku 10 menit).',
    data: devMagicToken ? { devMagicToken } : {},
  });
}

export async function verifyMagicLink(req: Request, res: Response): Promise<void> {
  const token = String(req.body.token || '').trim();
  if (!token) throw new BadRequestError('Token tautan masuk wajib diisi');

  const row = await prisma.authToken.findFirst({
    where: {
      purpose: 'MAGIC_LINK',
      tokenHash: sha256(token),
      usedAt: null,
      expiresAt: { gt: new Date() },
    },
  });
  if (!row) {
    throw new UnauthorizedError('Tautan masuk tidak valid, sudah digunakan, atau kedaluwarsa');
  }

  const user = await prisma.user.findFirst({
    where: { id: row.userId, deletedAt: null, isActive: true },
    include: {
      tenant: { include: { studyProgram: { include: { department: true } } } },
      driverProfile: true,
    },
  });
  if (!user) throw new UnauthorizedError('Akun pengguna tidak aktif');

  const csrfToken = crypto.randomBytes(24).toString('hex');
  const accessToken = jwt.sign(
    { userId: user.id, role: user.role, tenantId: user.tenantId, csrfToken },
    env.JWT_SECRET,
    { expiresIn: '24h' }
  );

  await prisma.$transaction([
    prisma.authToken.update({ where: { id: row.id }, data: { usedAt: new Date() } }),
    prisma.userSession.create({
      data: {
        userId: user.id,
        tokenHash: sha256(accessToken),
        ipAddress: req.ip || null,
        userAgent: (req.get('user-agent') || 'MagicLink').slice(0, 255),
        deviceName: 'Magic Link Session',
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    }),
  ]);

  setAuthCookies(res, accessToken, csrfToken);
  res.json({
    success: true,
    message: 'Berhasil masuk melalui tautan sekali pakai',
    data: {
      csrfToken,
      user: {
        id: user.id,
        role: user.role,
        tenantId: user.tenantId,
        fullName: user.fullName,
        email: user.email,
        tenant: user.tenant,
        driverProfile: user.driverProfile,
      },
    },
  });
}

// F82–F86: Login Sosial (Google, Facebook, X) & Penautan Akun di Profil
export async function socialLogin(req: Request, res: Response): Promise<void> {
  const provider = String(req.body.provider || '').toUpperCase();
  const providerUserId = String(req.body.providerUserId || '').trim();
  const providerEmail = String(req.body.email || '').trim().toLowerCase();
  const fullName = String(req.body.fullName || 'Pengguna Sosial Polinela').trim();
  const confirmPassword = typeof req.body.confirmPassword === 'string' ? req.body.confirmPassword : undefined;

  if (!['GOOGLE', 'FACEBOOK', 'X'].includes(provider)) {
    throw new BadRequestError('Penyedia sosial tidak didukung (gunakan GOOGLE, FACEBOOK, atau X)');
  }
  if (!providerUserId || !providerEmail) {
    throw new BadRequestError('Identitas penyedia dan email wajib disertakan');
  }

  // 1. Cek apakah identitas eksternal sudah tertaut
  const existingIdentity = await prisma.externalIdentity.findUnique({
    where: { provider_providerUserId: { provider, providerUserId } },
    include: {
      user: {
        include: {
          tenant: { include: { studyProgram: { include: { department: true } } } },
          driverProfile: true,
        },
      },
    },
  });

  let targetUser = existingIdentity?.user || null;

  if (!targetUser) {
    // 2. Cek apakah email sudah ada (F86: cegah pengambilalihan akun tanpa bukti kepemilikan)
    const existingEmailUser = await prisma.user.findFirst({
      where: { email: providerEmail, deletedAt: null },
      include: {
        tenant: { include: { studyProgram: { include: { department: true } } } },
        driverProfile: true,
      },
    });

    if (existingEmailUser) {
      if (!confirmPassword) {
        res.status(409).json({
          success: false,
          code: 'ACCOUNT_MERGE_REQUIRED',
          message:
            'Email sudah terdaftar. Masukkan kata sandi akun lama untuk memverifikasi kepemilikan sebelum menautkan akun sosial.',
        });
        return;
      }
      const valid = await bcrypt.compare(confirmPassword, existingEmailUser.passwordHash);
      if (!valid) {
        throw new UnauthorizedError('Kata sandi verifikasi akun lama tidak sesuai');
      }
      await prisma.externalIdentity.create({
        data: { userId: existingEmailUser.id, provider, providerUserId, providerEmail },
      });
      targetUser = existingEmailUser;
    } else {
      // Buat akun baru pada tenant aktif pertama
      const defaultTenant = await prisma.tenant.findFirst({
        where: { deletedAt: null, status: 'ACTIVE' },
        orderBy: { id: 'asc' },
      });
      const randomHash = await bcrypt.hash(generateRandomToken(16), 10);
      targetUser = await prisma.user.create({
        data: {
          role: UserRole.PRODI_ADMIN,
          tenantId: defaultTenant?.id ?? null,
          fullName,
          email: providerEmail,
          passwordHash: randomHash,
          emailVerifiedAt: new Date(),
          isActive: true,
          externalIdentities: {
            create: { provider, providerUserId, providerEmail },
          },
        },
        include: {
          tenant: { include: { studyProgram: { include: { department: true } } } },
          driverProfile: true,
        },
      });
    }
  }

  const csrfToken = crypto.randomBytes(24).toString('hex');
  const accessToken = jwt.sign(
    { userId: targetUser.id, role: targetUser.role, tenantId: targetUser.tenantId, csrfToken },
    env.JWT_SECRET,
    { expiresIn: '24h' }
  );

  await prisma.userSession.create({
    data: {
      userId: targetUser.id,
      tokenHash: sha256(accessToken),
      ipAddress: req.ip || null,
      userAgent: `OAuth:${provider}`,
      deviceName: `Login Sosial (${provider})`,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  });

  setAuthCookies(res, accessToken, csrfToken);
  res.json({
    success: true,
    message: `Berhasil masuk menggunakan ${provider}`,
    data: {
      csrfToken,
      user: {
        id: targetUser.id,
        role: targetUser.role,
        tenantId: targetUser.tenantId,
        fullName: targetUser.fullName,
        email: targetUser.email,
        tenant: targetUser.tenant,
        driverProfile: targetUser.driverProfile,
      },
    },
  });
}

export async function listSocialIdentities(req: Request, res: Response): Promise<void> {
  const items = await prisma.externalIdentity.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ success: true, data: items });
}

export async function linkSocialIdentity(req: Request, res: Response): Promise<void> {
  const provider = String(req.body.provider || '').toUpperCase();
  const providerUserId = String(req.body.providerUserId || '').trim();
  const providerEmail = String(req.body.providerEmail || req.user!.email).trim().toLowerCase();

  if (!['GOOGLE', 'FACEBOOK', 'X'].includes(provider) || !providerUserId) {
    throw new BadRequestError('Penyedia (GOOGLE/FACEBOOK/X) dan ID akun eksternal wajib diisi');
  }

  const created = await prisma.externalIdentity.create({
    data: {
      userId: req.user!.id,
      provider,
      providerUserId,
      providerEmail,
    },
  });

  await createAuditLog({
    userId: req.user!.id,
    tenantId: req.user!.tenantId,
    action: 'SOCIAL_IDENTITY_LINKED',
    entityType: 'EXTERNAL_IDENTITY',
    entityId: created.id,
    newValues: { provider, providerEmail },
    ipAddress: req.ip,
  });

  res.status(201).json({ success: true, message: `Akun ${provider} berhasil ditautkan`, data: created });
}

export async function unlinkSocialIdentity(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const existing = await prisma.externalIdentity.findFirst({
    where: { id, userId: req.user!.id },
  });
  if (!existing) throw new NotFoundError('Tautan akun sosial tidak ditemukan');

  await prisma.externalIdentity.delete({ where: { id } });
  await createAuditLog({
    userId: req.user!.id,
    tenantId: req.user!.tenantId,
    action: 'SOCIAL_IDENTITY_UNLINKED',
    entityType: 'EXTERNAL_IDENTITY',
    entityId: id,
    oldValues: { provider: existing.provider },
    ipAddress: req.ip,
  });

  res.json({ success: true, message: `Tautan akun ${existing.provider} berhasil dilepas` });
}

// F148 & F156: Persetujuan Privasi, Ekspor Data Pribadi, & Permintaan Hapus Data
export async function acceptPrivacyPolicy(req: Request, res: Response): Promise<void> {
  const version = String(req.body.version || 'v1.0-2026');
  const updated = await prisma.user.update({
    where: { id: req.user!.id },
    data: { privacyAcceptedAt: new Date(), privacyPolicyVersion: version },
    select: { id: true, privacyAcceptedAt: true, privacyPolicyVersion: true },
  });
  res.json({ success: true, message: 'Persetujuan kebijakan privasi tercatat', data: updated });
}

export async function exportPersonalData(req: Request, res: Response): Promise<void> {
  const userId = req.user!.id;
  const [profile, reservations, loginHistories, notifications, comments] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        nipNim: true,
        phone: true,
        preferredLocale: true,
        privacyAcceptedAt: true,
        createdAt: true,
      },
    }),
    prisma.reservation.findMany({
      where: { requesterId: userId, deletedAt: null },
      select: {
        reservationCode: true,
        activityName: true,
        destination: true,
        departureTime: true,
        returnTime: true,
        status: true,
      },
    }),
    prisma.loginHistory.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 50 }),
    prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 50 }),
    prisma.documentComment.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } }),
  ]);

  await createAuditLog({
    userId,
    tenantId: req.user!.tenantId,
    action: 'PERSONAL_DATA_EXPORTED',
    entityType: 'USER',
    entityId: userId,
    ipAddress: req.ip,
  });

  res.json({
    success: true,
    data: {
      exportedAt: new Date().toISOString(),
      profile,
      reservations,
      loginHistories,
      notifications,
      comments,
    },
  });
}

export async function requestDataDeletion(req: Request, res: Response): Promise<void> {
  const reason = String(req.body.reason || 'Permintaan penghapusan data pribadi sesuai kebijakan privasi').trim();
  const created = await prisma.dataDeletionRequest.create({
    data: {
      userId: req.user!.id,
      reason,
      status: 'PENDING',
      deadlineAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    },
  });
  await createAuditLog({
    userId: req.user!.id,
    tenantId: req.user!.tenantId,
    action: 'DATA_DELETION_REQUESTED',
    entityType: 'DATA_DELETION_REQUEST',
    entityId: created.id,
    newValues: { reason },
    ipAddress: req.ip,
  });
  res.status(201).json({
    success: true,
    message: 'Permintaan penghapusan data pribadi berhasil diajukan (batas proses 14 hari).',
    data: created,
  });
}
