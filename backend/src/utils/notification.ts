import { NotificationType, Prisma, PrismaClient, UserRole } from '@prisma/client';
import { prisma } from '../config/prisma';

type DbClient = PrismaClient | Prisma.TransactionClient;

export interface NotificationInput {
  userId: number;
  tenantId?: number | null;
  type: NotificationType;
  title: string;
  message: string;
  referenceId?: string | number | null;
}

export async function createNotification(
  input: NotificationInput,
  db: DbClient = prisma
): Promise<void> {
  await db.notification.create({
    data: {
      userId: input.userId,
      tenantId: input.tenantId ?? null,
      type: input.type,
      title: input.title,
      message: input.message,
      referenceId: input.referenceId !== undefined && input.referenceId !== null ? String(input.referenceId) : null,
    },
  });
}

export async function notifyRole(
  role: UserRole,
  payload: Omit<NotificationInput, 'userId'>,
  db: DbClient = prisma
): Promise<void> {
  const users = await db.user.findMany({
    where: { role, isActive: true, deletedAt: null },
    select: { id: true },
  });

  if (users.length === 0) return;

  await db.notification.createMany({
    data: users.map((u) => ({
      userId: u.id,
      tenantId: payload.tenantId ?? null,
      type: payload.type,
      title: payload.title,
      message: payload.message,
      referenceId:
        payload.referenceId !== undefined && payload.referenceId !== null
          ? String(payload.referenceId)
          : null,
    })),
  });
}
