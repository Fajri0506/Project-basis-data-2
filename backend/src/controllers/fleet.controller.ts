import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { BusStatus, MaintenanceStatus, ReservationStatus, UserRole } from '@prisma/client';
import { prisma } from '../config/prisma';
import {
  busSchema,
  createDriverSchema,
  maintenanceSchema,
  updateBusSchema,
  updateDriverSchema,
  updateMaintenanceSchema,
} from '../validators/fleet.validator';
import {
  assertMaintenanceNoConflict,
  findAvailableBusesAndDrivers,
} from '../services/schedule-conflict.service';
import { BadRequestError, NotFoundError } from '../utils/errors';
import { createAuditLog } from '../utils/audit';

// --- BUSES ---
export async function listBuses(req: Request, res: Response): Promise<void> {
  const status = req.query.status as BusStatus | undefined;
  const search = (req.query.search as string | undefined)?.trim();
  const now = new Date();

  const [buses, activeTripBusIds, activeMaintBusIds] = await Promise.all([
    prisma.bus.findMany({
      where: {
        deletedAt: null,
        ...(status ? { status } : {}),
        ...(search
          ? {
              OR: [
                { code: { contains: search } },
                { name: { contains: search } },
                { plateNumber: { contains: search } },
              ],
            }
          : {}),
      },
      orderBy: { code: 'asc' },
    }),
    prisma.reservationBus.findMany({
      where: {
        reservation: {
          deletedAt: null,
          OR: [
            { status: ReservationStatus.ON_TRIP },
            {
              status: ReservationStatus.APPROVED,
              departureTime: { lte: now },
              returnTime: { gte: now },
            },
          ],
        },
      },
      select: { busId: true },
    }),
    prisma.maintenanceSchedule.findMany({
      where: {
        status: { in: [MaintenanceStatus.IN_PROGRESS, MaintenanceStatus.SCHEDULED] },
        startTime: { lte: now },
        endTime: { gte: now },
      },
      select: { busId: true },
    }),
  ]);

  const inUseSet = new Set(activeTripBusIds.map((b) => b.busId));
  const maintSet = new Set(activeMaintBusIds.map((m) => m.busId));

  const enriched = buses.map((bus) => {
    let operationalStatus: string = bus.status;
    if (bus.status === BusStatus.ACTIVE) {
      if (inUseSet.has(bus.id)) {
        operationalStatus = 'SEDANG_DIGUNAKAN';
      } else if (maintSet.has(bus.id)) {
        operationalStatus = 'MAINTENANCE';
      }
    }
    return {
      ...bus,
      operationalStatus,
      isCurrentlyInUse: inUseSet.has(bus.id),
    };
  });

  res.json({ success: true, data: enriched });
}

export async function getBusAvailability(req: Request, res: Response): Promise<void> {
  const startRaw = req.query.start as string | undefined;
  const endRaw = req.query.end as string | undefined;
  const participants = req.query.participants ? Number(req.query.participants) : undefined;

  if (!startRaw || !endRaw) {
    throw new BadRequestError('Parameter query start dan end wajib diisi');
  }

  const start = new Date(startRaw);
  const end = new Date(endRaw);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    throw new BadRequestError('Rentang waktu keberangkatan dan kepulangan tidak valid');
  }

  const availability = await findAvailableBusesAndDrivers({
    start,
    end,
    participants,
  });

  const user = req.user;
  const isGlobalRole =
    user?.role === UserRole.SUPER_ADMIN || user?.role === UserRole.TRANSPORT_MANAGER;
  const currentTenantId = user?.tenantId;

  // Masking privasi multi-tenant pada daftar bentrok
  const sanitizedConflicts = availability.conflicts.map((c) => {
    const isOwnTenant = currentTenantId != null && c.tenantId === currentTenantId;
    if (isGlobalRole || isOwnTenant || c.type === 'MAINTENANCE') {
      return { ...c, isOwnTenant };
    }
    return {
      ...c,
      isOwnTenant: false,
      activityName: `Kegiatan Field Trip / Akademik (${c.tenantName})`,
      reservationCode: undefined,
    };
  });

  const sanitizedBuses = availability.buses.map((b) => {
    if (!b.conflict) return b;
    const isOwnTenant = currentTenantId != null && b.conflict.tenantId === currentTenantId;
    if (isGlobalRole || isOwnTenant || b.conflict.type === 'MAINTENANCE') {
      return { ...b, conflict: { ...b.conflict, isOwnTenant } };
    }
    return {
      ...b,
      conflict: {
        ...b.conflict,
        isOwnTenant: false,
        activityName: `Kegiatan Field Trip / Akademik (${b.conflict.tenantName})`,
        reservationCode: undefined,
      },
    };
  });

  res.json({
    success: true,
    data: {
      ...availability,
      buses: sanitizedBuses,
      conflicts: sanitizedConflicts,
    },
  });
}

export async function getBusById(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const bus = await prisma.bus.findFirst({
    where: { id, deletedAt: null },
    include: {
      maintenanceSchedules: {
        orderBy: { startTime: 'desc' },
        take: 10,
      },
    },
  });
  if (!bus) throw new NotFoundError('Armada bus tidak ditemukan');
  res.json({ success: true, data: bus });
}

export async function createBus(req: Request, res: Response): Promise<void> {
  const parsed = busSchema.parse(req.body);
  const bus = await prisma.bus.create({
    data: {
      ...parsed,
      facilities: parsed.facilities,
    },
  });
  await createAuditLog({
    userId: req.user?.id,
    action: 'BUS_CREATED',
    entityType: 'BUS',
    entityId: bus.id,
    newValues: bus,
    ipAddress: req.ip,
  });
  res.status(201).json({ success: true, message: 'Armada bus berhasil ditambahkan', data: bus });
}

export async function updateBus(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const parsed = updateBusSchema.parse(req.body);
  const existing = await prisma.bus.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new NotFoundError('Armada bus tidak ditemukan');

  const updated = await prisma.bus.update({
    where: { id },
    data: parsed,
  });
  await createAuditLog({
    userId: req.user?.id,
    action: 'BUS_UPDATED',
    entityType: 'BUS',
    entityId: id,
    oldValues: existing,
    newValues: updated,
    ipAddress: req.ip,
  });
  res.json({ success: true, message: 'Data armada berhasil diperbarui', data: updated });
}

export async function deleteBus(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const existing = await prisma.bus.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new NotFoundError('Armada bus tidak ditemukan');

  await prisma.bus.update({
    where: { id },
    data: { deletedAt: new Date(), status: BusStatus.INACTIVE },
  });
  res.json({ success: true, message: 'Armada bus berhasil dihapus' });
}

// --- MAINTENANCE SCHEDULES ---
export async function listMaintenance(req: Request, res: Response): Promise<void> {
  const busId = req.query.busId ? Number(req.query.busId) : undefined;
  const status = req.query.status as MaintenanceStatus | undefined;

  const items = await prisma.maintenanceSchedule.findMany({
    where: {
      ...(busId ? { busId } : {}),
      ...(status ? { status } : {}),
    },
    include: {
      bus: { select: { id: true, code: true, name: true, plateNumber: true } },
      createdBy: { select: { id: true, fullName: true } },
    },
    orderBy: { startTime: 'desc' },
  });
  res.json({ success: true, data: items });
}

export async function createMaintenance(req: Request, res: Response): Promise<void> {
  const parsed = maintenanceSchema.parse(req.body);
  const bus = await prisma.bus.findFirst({ where: { id: parsed.busId, deletedAt: null } });
  if (!bus) throw new NotFoundError('Armada bus tidak ditemukan');

  if (
    parsed.status === MaintenanceStatus.SCHEDULED ||
    parsed.status === MaintenanceStatus.IN_PROGRESS
  ) {
    await assertMaintenanceNoConflict({
      busId: parsed.busId,
      startTime: parsed.startTime,
      endTime: parsed.endTime,
    });
  }

  const created = await prisma.maintenanceSchedule.create({
    data: {
      ...parsed,
      createdById: req.user!.id,
    },
    include: {
      bus: { select: { id: true, code: true, name: true } },
    },
  });

  if (parsed.status === MaintenanceStatus.IN_PROGRESS) {
    await prisma.bus.update({
      where: { id: parsed.busId },
      data: { status: BusStatus.MAINTENANCE },
    });
  }

  await createAuditLog({
    userId: req.user?.id,
    action: 'MAINTENANCE_CREATED',
    entityType: 'MAINTENANCE_SCHEDULE',
    entityId: created.id,
    newValues: created,
    ipAddress: req.ip,
  });

  res.status(201).json({
    success: true,
    message: 'Jadwal perawatan bus berhasil dibuat',
    data: created,
  });
}

export async function updateMaintenance(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const parsed = updateMaintenanceSchema.parse(req.body);
  const existing = await prisma.maintenanceSchedule.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError('Jadwal perawatan tidak ditemukan');

  const nextStart = parsed.startTime ?? existing.startTime;
  const nextEnd = parsed.endTime ?? existing.endTime;
  if (nextEnd <= nextStart) {
    throw new BadRequestError('Waktu selesai harus lebih besar dari waktu mulai');
  }

  const nextStatus = parsed.status ?? existing.status;
  if (
    nextStatus === MaintenanceStatus.SCHEDULED ||
    nextStatus === MaintenanceStatus.IN_PROGRESS
  ) {
    await assertMaintenanceNoConflict({
      busId: existing.busId,
      startTime: nextStart,
      endTime: nextEnd,
      excludeMaintenanceId: id,
    });
  }

  const updated = await prisma.maintenanceSchedule.update({
    where: { id },
    data: parsed,
    include: { bus: { select: { id: true, code: true, name: true } } },
  });

  if (nextStatus === MaintenanceStatus.IN_PROGRESS) {
    await prisma.bus.update({
      where: { id: existing.busId },
      data: { status: BusStatus.MAINTENANCE },
    });
  } else if (
    nextStatus === MaintenanceStatus.COMPLETED ||
    nextStatus === MaintenanceStatus.CANCELLED
  ) {
    await prisma.bus.update({
      where: { id: existing.busId },
      data: { status: BusStatus.ACTIVE },
    });
  }

  res.json({ success: true, message: 'Jadwal perawatan berhasil diperbarui', data: updated });
}

export async function deleteMaintenance(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const existing = await prisma.maintenanceSchedule.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError('Jadwal perawatan tidak ditemukan');

  await prisma.maintenanceSchedule.delete({ where: { id } });
  res.json({ success: true, message: 'Jadwal perawatan berhasil dihapus' });
}

// --- DRIVERS ---
export async function listDrivers(_req: Request, res: Response): Promise<void> {
  const drivers = await prisma.driver.findMany({
    where: { deletedAt: null },
    include: {
      user: {
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          nipNim: true,
          isActive: true,
        },
      },
      _count: {
        select: { tripLogs: true },
      },
    },
    orderBy: { employeeCode: 'asc' },
  });
  res.json({ success: true, data: drivers });
}

export async function getDriverById(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const driver = await prisma.driver.findFirst({
    where: { id, deletedAt: null },
    include: {
      user: {
        select: { id: true, fullName: true, email: true, phone: true, isActive: true },
      },
      tripLogs: {
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          bus: { select: { code: true, name: true } },
          reservation: { select: { reservationCode: true, activityName: true, destination: true } },
        },
      },
    },
  });
  if (!driver) throw new NotFoundError('Data sopir tidak ditemukan');
  res.json({ success: true, data: driver });
}

export async function createDriver(req: Request, res: Response): Promise<void> {
  const parsed = createDriverSchema.parse(req.body);
  const passwordHash = await bcrypt.hash(parsed.password, 10);

  const created = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        role: UserRole.DRIVER,
        fullName: parsed.fullName,
        email: parsed.email,
        phone: parsed.phone,
        nipNim: parsed.nipNim,
        passwordHash,
        isActive: true,
      },
    });

    const driver = await tx.driver.create({
      data: {
        userId: user.id,
        employeeCode: parsed.employeeCode,
        licenseNumber: parsed.licenseNumber,
        licenseType: parsed.licenseType,
        licenseExpiry: parsed.licenseExpiry,
        status: parsed.status,
        experienceYears: parsed.experienceYears,
      },
      include: {
        user: { select: { id: true, fullName: true, email: true, phone: true, isActive: true } },
      },
    });

    return driver;
  });

  res.status(201).json({ success: true, message: 'Data sopir berhasil ditambahkan', data: created });
}

export async function updateDriver(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const parsed = updateDriverSchema.parse(req.body);
  const existing = await prisma.driver.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new NotFoundError('Data sopir tidak ditemukan');

  const updated = await prisma.$transaction(async (tx) => {
    if (parsed.fullName || parsed.phone || parsed.isActive !== undefined) {
      await tx.user.update({
        where: { id: existing.userId },
        data: {
          ...(parsed.fullName ? { fullName: parsed.fullName } : {}),
          ...(parsed.phone ? { phone: parsed.phone } : {}),
          ...(parsed.isActive !== undefined ? { isActive: parsed.isActive } : {}),
        },
      });
    }

    return tx.driver.update({
      where: { id },
      data: {
        ...(parsed.licenseNumber ? { licenseNumber: parsed.licenseNumber } : {}),
        ...(parsed.licenseType ? { licenseType: parsed.licenseType } : {}),
        ...(parsed.licenseExpiry ? { licenseExpiry: parsed.licenseExpiry } : {}),
        ...(parsed.status ? { status: parsed.status } : {}),
        ...(parsed.experienceYears !== undefined
          ? { experienceYears: parsed.experienceYears }
          : {}),
      },
      include: {
        user: { select: { id: true, fullName: true, email: true, phone: true, isActive: true } },
      },
    });
  });

  res.json({ success: true, message: 'Data sopir berhasil diperbarui', data: updated });
}
