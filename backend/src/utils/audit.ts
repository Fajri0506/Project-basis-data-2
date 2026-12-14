import { Prisma, PrismaClient } from '@prisma/client';
import { prisma } from '../config/prisma';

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
}

export async function createAuditLog(input: AuditLogInput, db: DbClient = prisma): Promise<void> {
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
    },
  });
}
