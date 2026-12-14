import { Request, Response } from 'express';
import {
  MaintenanceStatus,
  NotificationType,
  ReservationStatus,
  UserRole,
} from '@prisma/client';
import { prisma } from '../config/prisma';
import {
  approveReservationSchema,
  cancelReservationSchema,
  createReservationSchema,
  participantSchema,
  rejectReservationSchema,
  updateReservationSchema,
} from '../validators/reservation.validator';
import {
  approveReservationWithLock,
  findAvailableBusesAndDrivers,
} from '../services/schedule-conflict.service';
import { generateReservationVoucherPdf } from '../services/pdf-excel.service';
import { assertValidPdfMagicBytes } from '../middleware/upload.middleware';
import { BadRequestError, ForbiddenError, NotFoundError } from '../utils/errors';
import { createAuditLog } from '../utils/audit';
import { createNotification, notifyRole } from '../utils/notification';

function generateReservationCode(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `RSV-${y}${m}${d}-${rand}`;
}

function assertReservationAccess(
  user: Express.Request['user'],
  reservationTenantId: number
): void {
  if (!user) throw new ForbiddenError();
  if (user.role === UserRole.PRODI_ADMIN && user.tenantId !== reservationTenantId) {
    throw new ForbiddenError('Anda tidak berhak mengakses data reservasi program studi lain');
  }
}

export async function listReservations(req: Request, res: Response): Promise<void> {
  const user = req.user!;
  const status = req.query.status as ReservationStatus | undefined;
  const search = (req.query.search as string | undefined)?.trim();
  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit || 20), 1), 100);

  // Tenant isolation wajib dari sesi JWT untuk PRODI_ADMIN
  const enforcedTenantId =
    user.role === UserRole.PRODI_ADMIN
      ? user.tenantId!
      : req.query.tenantId
        ? Number(req.query.tenantId)
        : undefined;

  const where = {
    deletedAt: null,
    ...(enforcedTenantId ? { tenantId: enforcedTenantId } : {}),
    ...(status ? { status } : {}),
    ...(search
      ? {
          OR: [
            { reservationCode: { contains: search } },
            { activityName: { contains: search } },
            { destination: { contains: search } },
            { picName: { contains: search } },
          ],
        }
      : {}),
  };

  const [total, items] = await Promise.all([
    prisma.reservation.count({ where }),
    prisma.reservation.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        tenant: { select: { id: true, code: true, name: true } },
        requester: { select: { id: true, fullName: true, email: true } },
        preferredBus: { select: { id: true, code: true, name: true, capacity: true } },
        assignedBuses: {
          include: {
            bus: { select: { id: true, code: true, name: true, plateNumber: true, capacity: true } },
            driver: {
              include: { user: { select: { id: true, fullName: true, phone: true } } },
            },
          },
        },
        _count: { select: { participants: true } },
      },
    }),
  ]);

  res.json({
    success: true,
    data: items,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

export async function getCalendarEvents(req: Request, res: Response): Promise<void> {
  const user = req.user!;
  const startRaw = req.query.start as string | undefined;
  const endRaw = req.query.end as string | undefined;
  const busIdFilter = req.query.busId ? Number(req.query.busId) : undefined;

  const startDate = startRaw ? new Date(startRaw) : undefined;
  const endDate = endRaw ? new Date(endRaw) : undefined;

  const [reservations, maintenances] = await Promise.all([
    prisma.reservation.findMany({
      where: {
        deletedAt: null,
        status: {
          in: [
            ReservationStatus.APPROVED,
            ReservationStatus.ON_TRIP,
            ReservationStatus.COMPLETED,
          ],
        },
        ...(startDate && endDate
          ? {
              departureTime: { lt: endDate },
              returnTime: { gt: startDate },
            }
          : {}),
        ...(busIdFilter
          ? {
              assignedBuses: { some: { busId: busIdFilter } },
            }
          : {}),
      },
      include: {
        tenant: { select: { id: true, code: true, name: true } },
        assignedBuses: {
          include: {
            bus: { select: { id: true, code: true, name: true, plateNumber: true } },
            driver: { include: { user: { select: { fullName: true } } } },
          },
        },
      },
      orderBy: { departureTime: 'asc' },
    }),
    prisma.maintenanceSchedule.findMany({
      where: {
        status: { in: [MaintenanceStatus.SCHEDULED, MaintenanceStatus.IN_PROGRESS] },
        ...(busIdFilter ? { busId: busIdFilter } : {}),
        ...(startDate && endDate
          ? {
              startTime: { lt: endDate },
              endTime: { gt: startDate },
            }
          : {}),
      },
      include: {
        bus: { select: { id: true, code: true, name: true, plateNumber: true } },
      },
    }),
  ]);

  const now = new Date();

  const reservationEvents = reservations.map((r) => {
    const isGlobalRole =
      user.role === UserRole.SUPER_ADMIN || user.role === UserRole.TRANSPORT_MANAGER;
    const isOwnTenant = user.tenantId === r.tenantId;
    const canViewDetails = isGlobalRole || isOwnTenant;

    const isOngoing =
      r.status === ReservationStatus.ON_TRIP ||
      (r.status === ReservationStatus.APPROVED && r.departureTime <= now && r.returnTime >= now);

    const statusCategory = isOngoing ? 'IN_USE' : r.status;

    if (!canViewDetails) {
      // Masking privasi antartenant: sembunyikan detail kegiatan, PIC, peserta, dokumen
      return {
        id: `res-${r.id}`,
        reservationId: null,
        kind: 'UNAVAILABLE_SLOT',
        statusCategory,
        title: 'Slot Armada Terpakai (Program Studi Lain)',
        start: r.departureTime,
        end: r.returnTime,
        isOwnTenant: false,
        buses: r.assignedBuses.map((ab) => ({
          id: ab.bus.id,
          code: ab.bus.code,
          name: ab.bus.name,
        })),
      };
    }

    return {
      id: `res-${r.id}`,
      reservationId: r.id,
      reservationCode: r.reservationCode,
      kind: 'RESERVATION',
      statusCategory,
      status: r.status,
      title: r.activityName,
      destination: r.destination,
      tenantName: r.tenant.name,
      tenantCode: r.tenant.code,
      participantCount: r.participantCount,
      start: r.departureTime,
      end: r.returnTime,
      isOwnTenant,
      buses: r.assignedBuses.map((ab) => ({
        id: ab.bus.id,
        code: ab.bus.code,
        name: ab.bus.name,
        driverName: ab.driver.user.fullName,
      })),
    };
  });

  const maintenanceEvents = maintenances.map((m) => ({
    id: `maint-${m.id}`,
    maintenanceId: m.id,
    kind: 'MAINTENANCE',
    statusCategory: 'MAINTENANCE',
    title: `Perawatan ${m.bus.code}: ${m.title}`,
    start: m.startTime,
    end: m.endTime,
    isOwnTenant: false,
    buses: [{ id: m.bus.id, code: m.bus.code, name: m.bus.name }],
  }));

  res.json({
    success: true,
    data: [...reservationEvents, ...maintenanceEvents],
  });
}

export async function createReservation(req: Request, res: Response): Promise<void> {
  const user = req.user!;

  if (
    user.role === UserRole.PRODI_ADMIN &&
    req.body.tenantId !== undefined &&
    Number(req.body.tenantId) !== user.tenantId
  ) {
    throw new ForbiddenError('Tidak diperbolehkan memanipulasi tenant_id pengajuan');
  }

  let effectiveTenantId: number;
  if (user.role === UserRole.PRODI_ADMIN) {
    effectiveTenantId = user.tenantId!;
  } else if (req.body.tenantId) {
    effectiveTenantId = Number(req.body.tenantId);
  } else {
    throw new BadRequestError('tenantId wajib disertakan untuk Super Admin');
  }

  const parsed = createReservationSchema.parse(req.body);

  let requestLetterUrl: string | null = null;
  if (req.file) {
    assertValidPdfMagicBytes(req.file.path);
    requestLetterUrl = `/uploads/letters/${req.file.filename}`;
  }

  if (parsed.preferredBusId) {
    const prefBus = await prisma.bus.findFirst({
      where: { id: parsed.preferredBusId, deletedAt: null },
    });
    if (!prefBus) {
      throw new NotFoundError('Bus preferensi tidak ditemukan');
    }
  }

  const reservation = await prisma.reservation.create({
    data: {
      reservationCode: generateReservationCode(),
      tenantId: effectiveTenantId,
      requesterId: user.id,
      preferredBusId: parsed.preferredBusId ?? null,
      activityName: parsed.activityName,
      activityType: parsed.activityType,
      picName: parsed.picName,
      picPhone: parsed.picPhone,
      destination: parsed.destination,
      departurePoint: parsed.departurePoint,
      departureTime: parsed.departureTime,
      returnTime: parsed.returnTime,
      participantCount: parsed.participantCount,
      description: parsed.description ?? null,
      requestLetterUrl,
      status: ReservationStatus.PENDING,
    },
    include: {
      tenant: { select: { id: true, code: true, name: true } },
    },
  });

  await notifyRole(UserRole.TRANSPORT_MANAGER, {
    tenantId: effectiveTenantId,
    type: NotificationType.RESERVATION_CREATED,
    title: 'Pengajuan Reservasi Baru',
    message: `${reservation.tenant.name} mengajukan reservasi ${reservation.reservationCode} (${reservation.activityName}).`,
    referenceId: reservation.reservationCode,
  });

  await createAuditLog({
    userId: user.id,
    tenantId: effectiveTenantId,
    action: 'RESERVATION_CREATED',
    entityType: 'RESERVATION',
    entityId: reservation.id,
    newValues: {
      reservationCode: reservation.reservationCode,
      activityName: reservation.activityName,
      departureTime: reservation.departureTime,
      returnTime: reservation.returnTime,
    },
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });

  res.status(201).json({
    success: true,
    message: 'Pengajuan reservasi berhasil dikirim dan menunggu persetujuan',
    data: reservation,
  });
}

export async function getReservationById(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const reservation = await prisma.reservation.findFirst({
    where: { id, deletedAt: null },
    include: {
      tenant: { include: { studyProgram: { include: { department: true } } } },
      requester: { select: { id: true, fullName: true, email: true, phone: true } },
      approvedBy: { select: { id: true, fullName: true, email: true } },
      preferredBus: true,
      assignedBuses: {
        include: {
          bus: true,
          driver: { include: { user: { select: { id: true, fullName: true, phone: true } } } },
          tripLog: true,
        },
      },
      participants: { orderBy: { createdAt: 'asc' } },
    },
  });

  if (!reservation) {
    throw new NotFoundError('Data reservasi tidak ditemukan');
  }

  assertReservationAccess(req.user, reservation.tenantId);

  let liveConflictAnalysis = null;
  if (reservation.status === ReservationStatus.PENDING) {
    const rawCheck = await findAvailableBusesAndDrivers({
      start: reservation.departureTime,
      end: reservation.returnTime,
      participants: reservation.participantCount,
    });
    const isGlobal =
      req.user?.role === UserRole.SUPER_ADMIN || req.user?.role === UserRole.TRANSPORT_MANAGER;
    liveConflictAnalysis = {
      summary: rawCheck.summary,
      bufferMinutes: rawCheck.bufferMinutes,
      conflicts: rawCheck.conflicts.map((c) => {
        const isOwnTenant = req.user?.tenantId != null && c.tenantId === req.user.tenantId;
        if (isGlobal || isOwnTenant || c.type === 'MAINTENANCE') {
          return { ...c, isOwnTenant };
        }
        return {
          ...c,
          isOwnTenant: false,
          activityName: `Kegiatan Field Trip (${c.tenantName})`,
          reservationCode: undefined,
        };
      }),
      buses: rawCheck.buses.map((b) => ({
        id: b.id,
        code: b.code,
        name: b.name,
        capacity: b.capacity,
        isAvailable: b.isAvailable,
        meetsSingleCapacity: b.meetsSingleCapacity,
        conflict: b.conflict
          ? {
              type: b.conflict.type,
              tenantName: b.conflict.tenantName,
              departureTime: b.conflict.departureTime,
              returnTime: b.conflict.returnTime,
            }
          : null,
      })),
    };
  }

  res.json({
    success: true,
    data: {
      ...reservation,
      liveConflictAnalysis,
    },
  });
}

export async function updateReservation(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const user = req.user!;

  if (
    user.role === UserRole.PRODI_ADMIN &&
    req.body.tenantId !== undefined &&
    Number(req.body.tenantId) !== user.tenantId
  ) {
    throw new ForbiddenError('Tidak diperbolehkan memindahkan tenant_id reservasi');
  }

  const existing = await prisma.reservation.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new NotFoundError('Data reservasi tidak ditemukan');

  assertReservationAccess(user, existing.tenantId);

  const parsed = updateReservationSchema.parse(req.body);

  let requestLetterUrl = existing.requestLetterUrl;
  if (req.file) {
    assertValidPdfMagicBytes(req.file.path);
    requestLetterUrl = `/uploads/letters/${req.file.filename}`;
  }

  // Jika sudah COMPLETED, hanya boleh memperbarui laporan kegiatan
  if (existing.status === ReservationStatus.COMPLETED) {
    const updatedCompleted = await prisma.reservation.update({
      where: { id },
      data: {
        activityReportSummary:
          parsed.activityReportSummary !== undefined
            ? parsed.activityReportSummary
            : existing.activityReportSummary,
      },
    });
    res.json({
      success: true,
      message: 'Laporan kegiatan berhasil disimpan',
      data: updatedCompleted,
    });
    return;
  }

  if (
    existing.status !== ReservationStatus.PENDING &&
    existing.status !== ReservationStatus.REJECTED
  ) {
    throw new BadRequestError(
      `Reservasi dengan status ${existing.status} tidak dapat diedit. Hanya PENDING atau REJECTED yang dapat direvisi.`
    );
  }

  const nextDeparture = parsed.departureTime ?? existing.departureTime;
  const nextReturn = parsed.returnTime ?? existing.returnTime;
  if (nextReturn <= nextDeparture) {
    throw new BadRequestError('Tanggal & jam kepulangan harus lebih besar dari keberangkatan');
  }

  const shouldResubmit = existing.status === ReservationStatus.REJECTED && parsed.resubmit !== false;

  const updated = await prisma.reservation.update({
    where: { id },
    data: {
      preferredBusId:
        parsed.preferredBusId !== undefined ? parsed.preferredBusId : existing.preferredBusId,
      activityName: parsed.activityName ?? existing.activityName,
      activityType: parsed.activityType ?? existing.activityType,
      picName: parsed.picName ?? existing.picName,
      picPhone: parsed.picPhone ?? existing.picPhone,
      destination: parsed.destination ?? existing.destination,
      departurePoint: parsed.departurePoint ?? existing.departurePoint,
      departureTime: nextDeparture,
      returnTime: nextReturn,
      participantCount: parsed.participantCount ?? existing.participantCount,
      description: parsed.description !== undefined ? parsed.description : existing.description,
      requestLetterUrl,
      ...(shouldResubmit
        ? { status: ReservationStatus.PENDING, rejectionReason: null }
        : {}),
    },
  });

  if (shouldResubmit) {
    await notifyRole(UserRole.TRANSPORT_MANAGER, {
      tenantId: existing.tenantId,
      type: NotificationType.RESERVATION_CREATED,
      title: 'Pengajuan Ulang Reservasi',
      message: `Reservasi ${existing.reservationCode} telah direvisi dan diajukan ulang.`,
      referenceId: existing.reservationCode,
    });
  }

  res.json({
    success: true,
    message: shouldResubmit
      ? 'Reservasi berhasil direvisi dan diajukan ulang'
      : 'Data reservasi berhasil diperbarui',
    data: updated,
  });
}

export async function uploadActivityReport(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const existing = await prisma.reservation.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new NotFoundError('Data reservasi tidak ditemukan');
  assertReservationAccess(req.user, existing.tenantId);

  let activityReportUrl = existing.activityReportUrl;
  if (req.file) {
    assertValidPdfMagicBytes(req.file.path);
    activityReportUrl = `/uploads/reports/${req.file.filename}`;
  }

  const updated = await prisma.reservation.update({
    where: { id },
    data: {
      activityReportSummary:
        typeof req.body.activityReportSummary === 'string'
          ? req.body.activityReportSummary
          : existing.activityReportSummary,
      activityReportUrl,
    },
  });

  res.json({
    success: true,
    message: 'Laporan kegiatan berhasil diunggah',
    data: updated,
  });
}

export async function approveReservation(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const parsed = approveReservationSchema.parse(req.body);

  const approved = await approveReservationWithLock({
    reservationId: id,
    assignments: parsed.assignments,
    approverId: req.user!.id,
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });

  res.json({
    success: true,
    message: 'Reservasi berhasil disetujui dan armada telah dikunci',
    data: approved,
  });
}

export async function rejectReservation(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const parsed = rejectReservationSchema.parse(req.body);

  const existing = await prisma.reservation.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new NotFoundError('Data reservasi tidak ditemukan');

  if (existing.status !== ReservationStatus.PENDING) {
    throw new BadRequestError(`Reservasi berstatus ${existing.status} tidak dapat ditolak`);
  }

  const updated = await prisma.reservation.update({
    where: { id },
    data: {
      status: ReservationStatus.REJECTED,
      approvedById: req.user!.id,
      rejectionReason: parsed.rejectionReason,
    },
  });

  await createNotification({
    userId: existing.requesterId,
    tenantId: existing.tenantId,
    type: NotificationType.RESERVATION_REJECTED,
    title: 'Reservasi Ditolak',
    message: `Pengajuan ${existing.reservationCode} ditolak. Alasan: ${parsed.rejectionReason}`,
    referenceId: existing.reservationCode,
  });

  await createAuditLog({
    userId: req.user!.id,
    tenantId: existing.tenantId,
    action: 'RESERVATION_REJECTED',
    entityType: 'RESERVATION',
    entityId: id,
    newValues: { rejectionReason: parsed.rejectionReason },
    ipAddress: req.ip,
  });

  res.json({
    success: true,
    message: 'Reservasi telah ditolak dengan alasan tercatat',
    data: updated,
  });
}

export async function cancelReservation(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const parsed = cancelReservationSchema.parse(req.body);

  const existing = await prisma.reservation.findFirst({
    where: { id, deletedAt: null },
    include: { assignedBuses: { include: { driver: true } } },
  });
  if (!existing) throw new NotFoundError('Data reservasi tidak ditemukan');

  assertReservationAccess(req.user, existing.tenantId);

  if (
    existing.status === ReservationStatus.ON_TRIP ||
    existing.status === ReservationStatus.COMPLETED ||
    existing.status === ReservationStatus.CANCELLED
  ) {
    throw new BadRequestError(`Reservasi berstatus ${existing.status} tidak dapat dibatalkan`);
  }

  const updated = await prisma.$transaction(async (tx) => {
    const resUpdated = await tx.reservation.update({
      where: { id },
      data: {
        status: ReservationStatus.CANCELLED,
        cancelledReason: parsed.cancelledReason,
      },
    });

    if (existing.assignedBuses.length > 0) {
      await tx.reservationBus.deleteMany({ where: { reservationId: id } });
      for (const ab of existing.assignedBuses) {
        await createNotification(
          {
            userId: ab.driver.userId,
            type: NotificationType.RESERVATION_CANCELLED,
            title: 'Penugasan Dibatalkan',
            message: `Reservasi ${existing.reservationCode} (${existing.activityName}) telah dibatalkan.`,
            referenceId: existing.reservationCode,
          },
          tx
        );
      }
    }

    await notifyRole(
      UserRole.TRANSPORT_MANAGER,
      {
        tenantId: existing.tenantId,
        type: NotificationType.RESERVATION_CANCELLED,
        title: 'Reservasi Dibatalkan',
        message: `Reservasi ${existing.reservationCode} dibatalkan. Alasan: ${parsed.cancelledReason}`,
        referenceId: existing.reservationCode,
      },
      tx
    );

    await createAuditLog(
      {
        userId: req.user!.id,
        tenantId: existing.tenantId,
        action: 'RESERVATION_CANCELLED',
        entityType: 'RESERVATION',
        entityId: id,
        oldValues: { status: existing.status },
        newValues: { status: ReservationStatus.CANCELLED, cancelledReason: parsed.cancelledReason },
        ipAddress: req.ip,
      },
      tx
    );

    return resUpdated;
  });

  res.json({
    success: true,
    message: 'Reservasi berhasil dibatalkan',
    data: updated,
  });
}

export async function downloadVoucher(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const reservation = await prisma.reservation.findFirst({
    where: { id, deletedAt: null },
    include: {
      tenant: { select: { name: true, code: true } },
      assignedBuses: {
        include: {
          bus: { select: { code: true, name: true, plateNumber: true, capacity: true } },
          driver: {
            include: { user: { select: { fullName: true, phone: true } } },
          },
        },
      },
    },
  });

  if (!reservation) throw new NotFoundError('Data reservasi tidak ditemukan');
  assertReservationAccess(req.user, reservation.tenantId);

  if (
    reservation.status !== ReservationStatus.APPROVED &&
    reservation.status !== ReservationStatus.ON_TRIP &&
    reservation.status !== ReservationStatus.COMPLETED
  ) {
    throw new BadRequestError('Bukti reservasi hanya tersedia untuk reservasi yang sudah disetujui');
  }

  const pdfBuffer = await generateReservationVoucherPdf(reservation);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="bukti-${reservation.reservationCode}.pdf"`
  );
  res.send(pdfBuffer);
}

// --- PARTICIPANTS (ISOLATED BY TENANT) ---
export async function listParticipants(req: Request, res: Response): Promise<void> {
  const reservationId = Number(req.params.id);
  const reservation = await prisma.reservation.findFirst({
    where: { id: reservationId, deletedAt: null },
    select: { id: true, tenantId: true },
  });
  if (!reservation) throw new NotFoundError('Data reservasi tidak ditemukan');

  assertReservationAccess(req.user, reservation.tenantId);

  const participants = await prisma.reservationParticipant.findMany({
    where: {
      reservationId,
      tenantId: reservation.tenantId,
    },
    orderBy: { createdAt: 'asc' },
  });

  res.json({ success: true, data: participants });
}

export async function addParticipant(req: Request, res: Response): Promise<void> {
  const reservationId = Number(req.params.id);
  const reservation = await prisma.reservation.findFirst({
    where: { id: reservationId, deletedAt: null },
    select: { id: true, tenantId: true },
  });
  if (!reservation) throw new NotFoundError('Data reservasi tidak ditemukan');

  assertReservationAccess(req.user, reservation.tenantId);

  const parsed = participantSchema.parse(req.body);
  const created = await prisma.reservationParticipant.create({
    data: {
      tenantId: reservation.tenantId,
      reservationId,
      fullName: parsed.fullName,
      identifierNumber: parsed.identifierNumber,
      participantRole: parsed.participantRole,
      phone: parsed.phone ?? null,
      notes: parsed.notes ?? null,
    },
  });

  res.status(201).json({
    success: true,
    message: 'Peserta kegiatan berhasil ditambahkan',
    data: created,
  });
}

export async function deleteParticipant(req: Request, res: Response): Promise<void> {
  const reservationId = Number(req.params.id);
  const participantId = Number(req.params.participantId);

  const participant = await prisma.reservationParticipant.findFirst({
    where: { id: participantId, reservationId },
  });
  if (!participant) throw new NotFoundError('Data peserta tidak ditemukan');

  assertReservationAccess(req.user, participant.tenantId);

  await prisma.reservationParticipant.delete({ where: { id: participantId } });
  res.json({ success: true, message: 'Peserta berhasil dihapus' });
}
