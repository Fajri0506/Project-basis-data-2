import { Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { BadRequestError, ForbiddenError, NotFoundError } from '../utils/errors';
import { createAuditLog, verifyAuditHashChain } from '../utils/audit';
import { decryptField, encryptField, maskIdentifier, maskPhone } from '../utils/crypto';

// F13 & F17: Daftar Peran & Izin Dinamis (termasuk pewarisan hierarki)
export async function listRolesAndPermissions(_req: Request, res: Response): Promise<void> {
  const [roles, permissions] = await Promise.all([
    prisma.roleDefinition.findMany({
      include: {
        parentRole: { select: { id: true, code: true, name: true } },
        permissions: { include: { permission: true } },
        _count: { select: { assignments: true } },
      },
      orderBy: { id: 'asc' },
    }),
    prisma.permission.findMany({ orderBy: [{ module: 'asc' }, { code: 'asc' }] }),
  ]);

  res.json({ success: true, data: { roles, permissions } });
}

export async function createRoleDefinition(req: Request, res: Response): Promise<void> {
  const code = String(req.body.code || '').trim().toUpperCase();
  const name = String(req.body.name || '').trim();
  const description = req.body.description ? String(req.body.description) : null;
  const parentRoleId = req.body.parentRoleId ? Number(req.body.parentRoleId) : null;
  const permissionIds = Array.isArray(req.body.permissionIds)
    ? req.body.permissionIds.map(Number)
    : [];

  if (!code || !name) throw new BadRequestError('Kode dan nama peran wajib diisi');

  const role = await prisma.roleDefinition.create({
    data: {
      code,
      name,
      description,
      parentRoleId,
      permissions: {
        create: permissionIds.map((pid: number) => ({ permissionId: pid })),
      },
    },
    include: { permissions: { include: { permission: true } } },
  });

  await createAuditLog({
    userId: req.user!.id,
    action: 'ROLE_CREATED',
    entityType: 'ROLE_DEFINITION',
    entityId: role.id,
    newValues: { code, name, parentRoleId, permissionIds },
    ipAddress: req.ip,
  });

  res.status(201).json({ success: true, message: 'Peran baru berhasil dibuat', data: role });
}

// F14 & F21: Penetapan peran (permanen atau sementara berbatas waktu)
export async function assignUserRole(req: Request, res: Response): Promise<void> {
  const userId = Number(req.body.userId);
  const roleId = Number(req.body.roleId);
  const expiresAt = req.body.expiresAt ? new Date(req.body.expiresAt) : null;

  if (!userId || !roleId) throw new BadRequestError('userId dan roleId wajib diisi');

  const assignment = await prisma.userRoleAssignment.create({
    data: {
      userId,
      roleId,
      expiresAt,
      grantedById: req.user!.id,
    },
    include: {
      user: { select: { id: true, fullName: true, email: true } },
      role: { select: { id: true, code: true, name: true } },
    },
  });

  await createAuditLog({
    userId: req.user!.id,
    action: expiresAt ? 'TEMPORARY_ROLE_ASSIGNED' : 'ROLE_ASSIGNED',
    entityType: 'USER_ROLE_ASSIGNMENT',
    entityId: assignment.id,
    newValues: { userId, roleId, expiresAt },
    ipAddress: req.ip,
  });

  res.status(201).json({ success: true, message: 'Peran berhasil ditetapkan', data: assignment });
}

// F22: Pengajuan & Persetujuan Perubahan Hak Akses (Dual Control: Pengaju ≠ Penyetuju)
export async function listPermissionChangeRequests(_req: Request, res: Response): Promise<void> {
  const items = await prisma.permissionChangeRequest.findMany({
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  res.json({ success: true, data: items });
}

export async function createPermissionChangeRequest(req: Request, res: Response): Promise<void> {
  const targetUserId = Number(req.body.targetUserId);
  const requestedRoleId = Number(req.body.requestedRoleId);
  const actionType = String(req.body.actionType || 'GRANT').toUpperCase();
  const reason = String(req.body.reason || '').trim();
  const expiresAt = req.body.expiresAt ? new Date(req.body.expiresAt) : null;

  if (!targetUserId || !requestedRoleId || reason.length < 5) {
    throw new BadRequestError('Target pengguna, peran, dan alasan (min. 5 karakter) wajib diisi');
  }

  const created = await prisma.permissionChangeRequest.create({
    data: {
      targetUserId,
      requestedRoleId,
      actionType,
      reason,
      expiresAt,
      requestedById: req.user!.id,
      status: 'PENDING',
    },
  });

  res.status(201).json({
    success: true,
    message: 'Pengajuan perubahan hak akses tercatat dan menunggu persetujuan orang kedua',
    data: created,
  });
}

export async function decidePermissionChangeRequest(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const decision = String(req.body.decision || '').toUpperCase(); // APPROVED | REJECTED
  const decisionNotes = String(req.body.decisionNotes || '').trim();

  if (!['APPROVED', 'REJECTED'].includes(decision)) {
    throw new BadRequestError('Keputusan harus APPROVED atau REJECTED');
  }

  const existing = await prisma.permissionChangeRequest.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError('Permintaan perubahan hak tidak ditemukan');
  if (existing.status !== 'PENDING') throw new BadRequestError('Permintaan ini sudah diputuskan');

  // F22 & F92: Pemisahan tugas
  if (existing.requestedById === req.user!.id) {
    throw new ForbiddenError('Pemisahan tugas: pengaju tidak boleh menyetujui permintaannya sendiri');
  }

  const updated = await prisma.permissionChangeRequest.update({
    where: { id },
    data: {
      status: decision,
      approvedById: req.user!.id,
      decisionNotes: decisionNotes || null,
      decidedAt: new Date(),
    },
  });

  if (decision === 'APPROVED') {
    if (existing.actionType === 'REVOKE') {
      await prisma.userRoleAssignment.updateMany({
        where: { userId: existing.targetUserId, roleId: existing.requestedRoleId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    } else {
      await prisma.userRoleAssignment.create({
        data: {
          userId: existing.targetUserId,
          roleId: existing.requestedRoleId,
          expiresAt: existing.expiresAt,
          grantedById: req.user!.id,
        },
      });
    }
  }

  await createAuditLog({
    userId: req.user!.id,
    action: `PERMISSION_CHANGE_${decision}`,
    entityType: 'PERMISSION_CHANGE_REQUEST',
    entityId: id,
    newValues: { targetUserId: existing.targetUserId, decision, decisionNotes },
    ipAddress: req.ip,
  });

  res.json({ success: true, message: `Permintaan perubahan hak akses: ${decision}`, data: updated });
}

// F91: Tinjauan hak akses berkala (menampilkan pengguna, peran, terakhir login, data masking F149)
export async function getAccessReviewList(_req: Request, res: Response): Promise<void> {
  const users = await prisma.user.findMany({
    where: { deletedAt: null },
    include: {
      tenant: { select: { id: true, code: true, name: true } },
      roleAssignments: {
        where: { revokedAt: null },
        include: { role: { select: { id: true, code: true, name: true } } },
      },
    },
    orderBy: [{ isActive: 'desc' }, { lastLoginAt: 'desc' }],
  });

  const data = users.map((u) => ({
    id: u.id,
    fullName: u.fullName,
    email: u.email,
    role: u.role,
    tenantName: u.tenant?.name || 'Global Polinela',
    maskedNipNim: maskIdentifier(u.nipNim),
    maskedPhone: maskPhone(u.phone),
    isActive: u.isActive,
    twoFactorEnabled: u.twoFactorEnabled,
    lastLoginAt: u.lastLoginAt,
    extraRoles: u.roleAssignments.map((ra) => ({
      id: ra.id,
      code: ra.role.code,
      name: ra.role.name,
      expiresAt: ra.expiresAt,
    })),
  }));

  res.json({ success: true, data });
}

// F109: Verifikasi keutuhan rantai hash log audit
export async function checkAuditHashChain(_req: Request, res: Response): Promise<void> {
  const report = await verifyAuditHashChain(1000);
  res.json({ success: true, data: report });
}

// F60: Deteksi aktivitas mencurigakan
export async function listSuspiciousActivities(_req: Request, res: Response): Promise<void> {
  const [flaggedAudits, recentFailedLogins] = await Promise.all([
    prisma.auditLog.findMany({
      where: { isSuspicious: true },
      include: { user: { select: { id: true, fullName: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    }),
    prisma.loginHistory.findMany({
      where: { success: false },
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
  ]);

  res.json({ success: true, data: { flaggedAudits, recentFailedLogins } });
}

// F61: Retensi & pengarsipan log lama
export async function archiveOldAuditLogs(req: Request, res: Response): Promise<void> {
  const olderThanDays = Math.max(1, Number(req.body.olderThanDays || 90));
  const cutoff = new Date(Date.now() - olderThanDays * 24 * 60 * 60 * 1000);

  const oldLogs = await prisma.auditLog.findMany({
    where: { createdAt: { lt: cutoff } },
    take: 500,
  });

  if (oldLogs.length > 0) {
    await prisma.auditLogArchive.createMany({
      data: oldLogs.map((l) => ({
        originalId: l.id,
        userId: l.userId,
        tenantId: l.tenantId,
        action: l.action,
        entityType: l.entityType,
        entityId: l.entityId,
        oldValues: l.oldValues ?? undefined,
        newValues: l.newValues ?? undefined,
        originalCreatedAt: l.createdAt,
      })),
    });
  }

  res.json({
    success: true,
    message: `${oldLogs.length} baris log lama (> ${olderThanDays} hari) berhasil disalin ke arsip.`,
    data: { archivedCount: oldLogs.length, cutoffDate: cutoff.toISOString() },
  });
}

// F110: Penelusuran riwayat satu dokumen reservasi dari awal sampai akhir
export async function getReservationTimeline(req: Request, res: Response): Promise<void> {
  const reservationId = Number(req.params.reservationId);
  const reservation = await prisma.reservation.findFirst({
    where: { id: reservationId, deletedAt: null },
    select: { id: true, reservationCode: true, activityName: true, tenantId: true, createdAt: true },
  });
  if (!reservation) throw new NotFoundError('Reservasi tidak ditemukan');

  const [statusHistories, audits, comments] = await Promise.all([
    prisma.reservationStatusHistory.findMany({
      where: { reservationId },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.auditLog.findMany({
      where: { entityType: 'RESERVATION', entityId: String(reservationId) },
      include: { user: { select: { id: true, fullName: true, role: true } } },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.documentComment.findMany({
      where: { reservationId },
      include: { user: { select: { id: true, fullName: true, role: true } } },
      orderBy: { createdAt: 'asc' },
    }),
  ]);

  const timeline = [
    ...statusHistories.map((h) => ({
      timestamp: h.createdAt,
      kind: 'STATUS_TRANSITION',
      title: `Status: ${h.fromStatus || 'BARU'} → ${h.toStatus}`,
      detail: h.notes || `Level persetujuan ${h.approvalLevel}`,
      actor: h.changedById ? `User #${h.changedById}` : 'Sistem',
    })),
    ...audits.map((a) => ({
      timestamp: a.createdAt,
      kind: 'AUDIT',
      title: a.action,
      detail: a.newValues ? JSON.stringify(a.newValues) : '-',
      actor: a.user?.fullName || 'Sistem / Trigger DB',
    })),
    ...comments.map((c) => ({
      timestamp: c.createdAt,
      kind: 'COMMENT',
      title: c.deletedAt ? 'Komentar dihapus (terjejak)' : 'Komentar Dokumen',
      detail: c.deletedAt ? '[Dihapus]' : c.content,
      actor: c.user.fullName,
    })),
  ].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  res.json({ success: true, data: { reservation, timeline } });
}

// F57: Log kesalahan aplikasi & basis data terstruktur
export async function listErrorLogs(_req: Request, res: Response): Promise<void> {
  const logs = await prisma.errorLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  res.json({ success: true, data: logs });
}

// F143 & F150: Rotasi kunci enkripsi kolom data pribadi (v1 -> v2)
export async function rotateEncryptionKeys(req: Request, res: Response): Promise<void> {
  const targetVersion = Number(req.body.targetVersion || 2);
  const users = await prisma.user.findMany({
    where: { deletedAt: null },
    select: {
      id: true,
      phone: true,
      nipNim: true,
      encryptedPhone: true,
      encryptedNipNim: true,
      encryptionKeyVersion: true,
    },
  });

  let rotatedCount = 0;
  for (const u of users) {
    const plainPhone = u.encryptedPhone ? decryptField(u.encryptedPhone) : u.phone;
    const plainNip = u.encryptedNipNim ? decryptField(u.encryptedNipNim) : u.nipNim;
    await prisma.user.update({
      where: { id: u.id },
      data: {
        encryptedPhone: plainPhone ? encryptField(plainPhone, targetVersion) : null,
        encryptedNipNim: plainNip ? encryptField(plainNip, targetVersion) : null,
        encryptionKeyVersion: targetVersion,
      },
    });
    rotatedCount++;
  }

  await createAuditLog({
    userId: req.user!.id,
    action: 'ENCRYPTION_KEYS_ROTATED',
    entityType: 'SECURITY',
    entityId: `v${targetVersion}`,
    newValues: { rotatedCount, targetVersion },
    ipAddress: req.ip,
  });

  res.json({
    success: true,
    message: `Rotasi kunci enkripsi ke versi v${targetVersion} selesai untuk ${rotatedCount} pengguna.`,
    data: { rotatedCount, targetVersion },
  });
}

// F113 & F148: Daftar permintaan hapus data & eksekusi prosedur anonimisasi DB
export async function listDataDeletionRequests(_req: Request, res: Response): Promise<void> {
  const items = await prisma.dataDeletionRequest.findMany({
    include: { user: { select: { id: true, fullName: true, email: true, role: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ success: true, data: items });
}

export async function anonymizeUserPrivacy(req: Request, res: Response): Promise<void> {
  const targetUserId = Number(req.params.userId);
  if (targetUserId === req.user!.id) {
    throw new BadRequestError('Tidak dapat menganonimisasi akun yang sedang login');
  }
  await prisma.$executeRawUnsafe(`CALL sp_anonymize_user_pii(${targetUserId}, ${req.user!.id})`);
  res.json({
    success: true,
    message: `Data pribadi pengguna #${targetUserId} telah dianonimisasi secara permanen melalui prosedur basis data.`,
  });
}
