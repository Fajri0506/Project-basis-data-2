import { NotificationType, Prisma, PrismaClient, UserRole } from '@prisma/client';
import { prisma } from '../config/prisma';
import { sha256 } from './crypto';

type DbClient = PrismaClient | Prisma.TransactionClient;

export interface AuditLogInput {
  userId?: number | null;
  tenantId?: number | null;
  action: string;
  entityType: string;
  entityId: string | number;
  oldValues?: unknown;
  newValues?: unknown;
  ipAddress?: string | null;
  userAgent?: string | null;
  isSuspicious?: boolean;
}

function computeAuditRowHash(params: {
  prevHash: string;
  userId: number | null;
  action: string;
  entityType: string;
  entityId: string;
}): string {
  return sha256(
    `${params.prevHash}|${params.userId ?? 'SYSTEM'}|${params.action}|${params.entityType}|${params.entityId}`
  );
}

export async function createAuditLog(input: AuditLogInput, db: DbClient = prisma): Promise<void> {
  const lastLog = await db.auditLog.findFirst({
    where: { rowHash: { not: null } },
    orderBy: { id: 'desc' },
    select: { rowHash: true },
  });

  const prevHash = lastLog?.rowHash || 'GENESIS';
  const rowHash = computeAuditRowHash({
    prevHash,
    userId: input.userId ?? null,
    action: input.action,
    entityType: input.entityType,
    entityId: String(input.entityId),
  });

  await db.auditLog.create({
    data: {
      userId: input.userId ?? null,
      tenantId: input.tenantId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: String(input.entityId),
      oldValues: input.oldValues !== undefined ? (input.oldValues as Prisma.InputJsonValue) : undefined,
      newValues: input.newValues !== undefined ? (input.newValues as Prisma.InputJsonValue) : undefined,
      ipAddress: input.ipAddress ?? null,
      userAgent: input.userAgent ? input.userAgent.slice(0, 255) : null,
      prevHash,
      rowHash,
      isSuspicious: Boolean(input.isSuspicious),
    },
  });
}

export async function verifyAuditHashChain(limit = 500) {
  const rows = await prisma.auditLog.findMany({
    where: { rowHash: { not: null } },
    orderBy: { id: 'asc' },
    take: limit,
    select: {
      id: true,
      userId: true,
      action: true,
      entityType: true,
      entityId: true,
      prevHash: true,
      rowHash: true,
      createdAt: true,
    },
  });

  const brokenIds: number[] = [];
  const validHashes = new Set<string>(['GENESIS']);

  for (const row of rows) {
    const prev = row.prevHash || 'GENESIS';
    const recalculated = computeAuditRowHash({
      prevHash: prev,
      userId: row.userId,
      action: row.action,
      entityType: row.entityType,
      entityId: row.entityId,
    });
    if (!validHashes.has(prev) || row.rowHash !== recalculated) {
      brokenIds.push(row.id);
    } else if (row.rowHash) {
      validHashes.add(row.rowHash);
    }
  }

  return {
    checkedCount: rows.length,
    isIntact: brokenIds.length === 0,
    brokenIds,
    verifiedAt: new Date().toISOString(),
  };
}

export async function logStructuredError(params: {
  level: 'WARN' | 'ERROR' | 'CRITICAL';
  code: string;
  message: string;
  stackTrace?: string | null;
  endpoint?: string | null;
  userId?: number | null;
}) {
  try {
    const created = await prisma.errorLog.create({
      data: {
        level: params.level,
        code: params.code,
        message: params.message.slice(0, 1000),
        stackTrace: params.stackTrace ? params.stackTrace.slice(0, 3000) : null,
        endpoint: params.endpoint ? params.endpoint.slice(0, 200) : null,
        userId: params.userId ?? null,
      },
    });

    // F167: Galat berat memicu pemberitahuan otomatis ke Super Admin
    if (params.level === 'CRITICAL') {
      const admins = await prisma.user.findMany({
        where: { role: UserRole.SUPER_ADMIN, isActive: true, deletedAt: null },
        select: { id: true },
      });
      if (admins.length > 0) {
        await prisma.notification.createMany({
          data: admins.map((a) => ({
            userId: a.id,
            type: NotificationType.SYSTEM,
            title: `[CRITICAL] Galat Sistem: ${params.code}`,
            message: `Terjadi galat berat pada ${params.endpoint || 'server'}. Periksa Log Kesalahan #${created.id}.`,
            referenceId: `ERR-${created.id}`,
          })),
        });
      }
    }
    return created;
  } catch {
    return null;
  }
}
