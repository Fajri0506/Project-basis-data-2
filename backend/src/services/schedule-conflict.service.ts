import { BusStatus, MaintenanceStatus, NotificationType, Prisma, ReservationStatus, TripStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { addMinutes } from '../utils/dateOverlap';
import { createAuditLog } from '../utils/audit';
import { createNotification } from '../utils/notification';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/errors';

type DbClient = Prisma.TransactionClient | typeof prisma;

export interface BusDriverAssignmentInput {
  busId: number;
  driverId: number;
}

export async function getBufferMinutes(db: DbClient = prisma): Promise<number> {
  const setting = await db.systemSetting.findUnique({
    where: { settingKey: 'buffer_minutes_between_trips' },
  });
  const parsed = Number(setting?.settingValue ?? 60);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 60;
}

export async function approveReservationWithLock(params: {
  reservationId: number;
  assignments: BusDriverAssignmentInput[];
  approverId: number;
  ipAddress?: string;
  userAgent?: string;
}) {
  const { reservationId, assignments, approverId, ipAddress, userAgent } = params;

  const uniqueBusIds = [...new Set(assignments.map((a) => a.busId))].sort((a, b) => a - b);
  const uniqueDriverIds = [...new Set(assignments.map((a) => a.driverId))].sort((a, b) => a - b);

  if (uniqueBusIds.length !== assignments.length) {
    throw new BadRequestError('Tidak boleh memilih bus yang sama lebih dari satu kali dalam satu reservasi');
  }
  if (uniqueDriverIds.length !== assignments.length) {
    throw new BadRequestError('Satu sopir hanya dapat mengemudikan satu armada pada perjalanan yang sama');
  }

  return prisma.$transaction(
    async (tx) => {
      // 1. Kunci baris reservasi agar dua request persetujuan paralel terserialisasi
      const lockedReservations = await tx.$queryRaw<
        Array<{
          id: number;
          reservation_code: string;
          tenant_id: number;
          requester_id: number;
          activity_name: string;
          departure_time: Date;
          return_time: Date;
          participant_count: number;
          status: ReservationStatus;
          deleted_at: Date | null;
        }>
      >(
        Prisma.sql`SELECT id, reservation_code, tenant_id, requester_id, activity_name, departure_time, return_time, participant_count, status, deleted_at FROM reservations WHERE id = ${reservationId} FOR UPDATE`
      );

      const reservation = lockedReservations[0];
      if (!reservation || reservation.deleted_at) {
        throw new NotFoundError('Data reservasi tidak ditemukan');
      }
      if (reservation.status !== ReservationStatus.PENDING) {
        throw new ConflictError(
          `Reservasi ${reservation.reservation_code} sudah diproses dengan status ${reservation.status}`
        );
      }

      // 2. Kunci baris buses dan drivers dalam urutan menaik untuk menghindari deadlock
      const lockedBuses = await tx.$queryRaw<
        Array<{ id: number; code: string; name: string; capacity: number; status: BusStatus }>
      >(
        Prisma.sql`SELECT id, code, name, capacity, status FROM buses WHERE id IN (${Prisma.join(uniqueBusIds)}) AND deleted_at IS NULL ORDER BY id ASC FOR UPDATE`
      );

      if (lockedBuses.length !== uniqueBusIds.length) {
        throw new NotFoundError('Sebagian armada bus yang dipilih tidak ditemukan');
      }

      for (const bus of lockedBuses) {
        if (bus.status !== BusStatus.ACTIVE) {
          throw new ConflictError(
            `Armada ${bus.code} (${bus.name}) sedang berstatus ${bus.status} dan tidak dapat ditugaskan`
          );
        }
      }

      const totalCapacity = lockedBuses.reduce((acc, b) => acc + b.capacity, 0);
      if (totalCapacity < reservation.participant_count) {
        throw new BadRequestError(
          `Total kapasitas armada terpilih (${totalCapacity} kursi) tidak mencukupi untuk ${reservation.participant_count} peserta`
        );
      }

      const lockedDrivers = await tx.$queryRaw<
        Array<{ id: number; user_id: number; employee_code: string; status: string }>
      >(
        Prisma.sql`SELECT id, user_id, employee_code, status FROM drivers WHERE id IN (${Prisma.join(uniqueDriverIds)}) AND deleted_at IS NULL ORDER BY id ASC FOR UPDATE`
      );

      if (lockedDrivers.length !== uniqueDriverIds.length) {
        throw new NotFoundError('Sebagian data sopir yang dipilih tidak ditemukan');
      }

      for (const drv of lockedDrivers) {
        if (drv.status === 'INACTIVE') {
          throw new ConflictError(`Sopir ${drv.employee_code} berstatus tidak aktif`);
        }
      }

      // 3. Hitung interval setengah terbuka [effectiveStart, effectiveEnd) dengan buffer
      const bufferMinutes = await getBufferMinutes(tx);
      const effectiveStart = new Date(reservation.departure_time);
      const effectiveEnd = addMinutes(new Date(reservation.return_time), bufferMinutes);

      // 4. Cek bentrok jadwal bus pada reservation_buses aktif (APPROVED / ON_TRIP)
      // Aturan: startA < endB AND endA > startB
      const busConflicts = await tx.reservationBus.findMany({
        where: {
          busId: { in: uniqueBusIds },
          reservationId: { not: reservationId },
          effectiveStart: { lt: effectiveEnd },
          effectiveEnd: { gt: effectiveStart },
          reservation: {
            deletedAt: null,
            status: { in: [ReservationStatus.APPROVED, ReservationStatus.ON_TRIP] },
          },
        },
        include: {
          bus: { select: { code: true, name: true } },
          reservation: {
            select: {
              reservationCode: true,
              departureTime: true,
              returnTime: true,
            },
          },
        },
      });

      if (busConflicts.length > 0) {
        const first = busConflicts[0];
        throw new ConflictError(
          `Bentrok jadwal pada armada ${first.bus.code} (${first.bus.name}) dengan reservasi ${first.reservation.reservationCode}`,
          {
            type: 'BUS_SCHEDULE_CONFLICT',
            busId: first.busId,
            conflictingReservationCode: first.reservation.reservationCode,
            effectiveStart: first.effectiveStart,
            effectiveEnd: first.effectiveEnd,
          }
        );
      }

      // 5. Cek bentrok jadwal perawatan bus (SCHEDULED / IN_PROGRESS)
      const maintenanceConflicts = await tx.maintenanceSchedule.findMany({
        where: {
          busId: { in: uniqueBusIds },
          status: { in: [MaintenanceStatus.SCHEDULED, MaintenanceStatus.IN_PROGRESS] },
          startTime: { lt: effectiveEnd },
          endTime: { gt: effectiveStart },
        },
        include: {
          bus: { select: { code: true, name: true } },
        },
      });

      if (maintenanceConflicts.length > 0) {
        const first = maintenanceConflicts[0];
        throw new ConflictError(
          `Armada ${first.bus.code} (${first.bus.name}) memiliki jadwal perawatan "${first.title}" pada rentang waktu tersebut`,
          {
            type: 'MAINTENANCE_CONFLICT',
            busId: first.busId,
            maintenanceId: first.id,
            startTime: first.startTime,
            endTime: first.endTime,
          }
        );
      }

      // 6. Cek bentrok penugasan sopir
      const driverConflicts = await tx.reservationBus.findMany({
        where: {
          driverId: { in: uniqueDriverIds },
          reservationId: { not: reservationId },
          effectiveStart: { lt: effectiveEnd },
          effectiveEnd: { gt: effectiveStart },
          reservation: {
            deletedAt: null,
            status: { in: [ReservationStatus.APPROVED, ReservationStatus.ON_TRIP] },
          },
        },
        include: {
          driver: {
            include: { user: { select: { fullName: true } } },
          },
          reservation: { select: { reservationCode: true } },
        },
      });

      if (driverConflicts.length > 0) {
        const first = driverConflicts[0];
        throw new ConflictError(
          `Sopir ${first.driver.user.fullName} sudah bertugas pada reservasi ${first.reservation.reservationCode} di waktu yang beririsan`,
          {
            type: 'DRIVER_SCHEDULE_CONFLICT',
            driverId: first.driverId,
            conflictingReservationCode: first.reservation.reservationCode,
          }
        );
      }

      // 7. Simpan alokasi armada & buat TripLog awal
      for (const assign of assignments) {
        const createdAssignment = await tx.reservationBus.create({
          data: {
            reservationId,
            busId: assign.busId,
            driverId: assign.driverId,
            assignedById: approverId,
            effectiveStart,
            effectiveEnd,
          },
        });

        await tx.tripLog.create({
          data: {
            reservationId,
            reservationBusId: createdAssignment.id,
            busId: assign.busId,
            driverId: assign.driverId,
            status: TripStatus.ASSIGNED,
          },
        });
      }

      // 8. Update status reservasi menjadi APPROVED
      const updatedReservation = await tx.reservation.update({
        where: { id: reservationId },
        data: {
          status: ReservationStatus.APPROVED,
          approvedById: approverId,
          approvedAt: new Date(),
          rejectionReason: null,
        },
        include: {
          tenant: true,
          assignedBuses: {
            include: {
              bus: true,
              driver: { include: { user: { select: { id: true, fullName: true, phone: true } } } },
            },
          },
        },
      });

      // 9. Notifikasi untuk Admin Prodi pengaju & setiap sopir
      await createNotification(
        {
          userId: reservation.requester_id,
          tenantId: reservation.tenant_id,
          type: NotificationType.RESERVATION_APPROVED,
          title: 'Reservasi Bus Disetujui',
          message: `Pengajuan ${reservation.reservation_code} (${reservation.activity_name}) telah disetujui dengan ${assignments.length} armada.`,
          referenceId: reservation.reservation_code,
        },
        tx
      );

      for (const drv of lockedDrivers) {
        await createNotification(
          {
            userId: drv.user_id,
            type: NotificationType.DRIVER_ASSIGNED,
            title: 'Penugasan Perjalanan Baru',
            message: `Anda ditugaskan untuk kegiatan "${reservation.activity_name}" (${reservation.reservation_code}).`,
            referenceId: reservation.reservation_code,
          },
          tx
        );
      }

      await createAuditLog(
        {
          userId: approverId,
          tenantId: reservation.tenant_id,
          action: 'RESERVATION_APPROVED',
          entityType: 'RESERVATION',
          entityId: reservationId,
          oldValues: { status: ReservationStatus.PENDING },
          newValues: {
            status: ReservationStatus.APPROVED,
            assignments,
            effectiveStart,
            effectiveEnd,
          },
          ipAddress,
          userAgent,
        },
        tx
      );

      return updatedReservation;
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
      timeout: 15000,
    }
  );
}

export async function assertMaintenanceNoConflict(params: {
  busId: number;
  startTime: Date;
  endTime: Date;
  excludeMaintenanceId?: number;
}) {
  const { busId, startTime, endTime } = params;
  const conflict = await prisma.reservationBus.findFirst({
    where: {
      busId,
      effectiveStart: { lt: endTime },
      effectiveEnd: { gt: startTime },
      reservation: {
        deletedAt: null,
        status: { in: [ReservationStatus.APPROVED, ReservationStatus.ON_TRIP] },
      },
    },
    include: {
      reservation: { select: { reservationCode: true, activityName: true } },
    },
  });

  if (conflict) {
    throw new ConflictError(
      `Jadwal perawatan bentrok dengan reservasi terkonfirmasi ${conflict.reservation.reservationCode} (${conflict.reservation.activityName})`
    );
  }
}

export async function findAvailableBusesAndDrivers(params: {
  start: Date;
  end: Date;
  participants?: number;
}) {
  const bufferMinutes = await getBufferMinutes();
  const effectiveStart = params.start;
  const effectiveEnd = addMinutes(params.end, bufferMinutes);

  const [allBuses, allDrivers, busyBusAssignments, maintenanceBuses, busyDriverAssignments] =
    await Promise.all([
      prisma.bus.findMany({
        where: { deletedAt: null, status: BusStatus.ACTIVE },
        orderBy: { capacity: 'desc' },
      }),
      prisma.driver.findMany({
        where: { deletedAt: null, status: { not: 'INACTIVE' } },
        include: { user: { select: { id: true, fullName: true, phone: true, email: true } } },
      }),
      prisma.reservationBus.findMany({
        where: {
          effectiveStart: { lt: effectiveEnd },
          effectiveEnd: { gt: effectiveStart },
          reservation: {
            deletedAt: null,
            status: { in: [ReservationStatus.APPROVED, ReservationStatus.ON_TRIP] },
          },
        },
        include: {
          bus: { select: { id: true, code: true, name: true, plateNumber: true, capacity: true } },
          reservation: {
            select: {
              id: true,
              reservationCode: true,
              activityName: true,
              tenantId: true,
              departureTime: true,
              returnTime: true,
              status: true,
              tenant: { select: { id: true, code: true, name: true } },
            },
          },
        },
      }),
      prisma.maintenanceSchedule.findMany({
        where: {
          status: { in: [MaintenanceStatus.SCHEDULED, MaintenanceStatus.IN_PROGRESS] },
          startTime: { lt: effectiveEnd },
          endTime: { gt: effectiveStart },
        },
        include: {
          bus: { select: { id: true, code: true, name: true, plateNumber: true, capacity: true } },
        },
      }),
      prisma.reservationBus.findMany({
        where: {
          effectiveStart: { lt: effectiveEnd },
          effectiveEnd: { gt: effectiveStart },
          reservation: {
            deletedAt: null,
            status: { in: [ReservationStatus.APPROVED, ReservationStatus.ON_TRIP] },
          },
        },
        select: { driverId: true },
      }),
    ]);

  const conflicts = [
    ...busyBusAssignments.map((ba) => ({
      id: `res-bus-${ba.reservationId}-${ba.busId}`,
      type: 'RESERVATION' as const,
      busId: ba.busId,
      busCode: ba.bus.code,
      busName: ba.bus.name,
      plateNumber: ba.bus.plateNumber,
      capacity: ba.bus.capacity,
      tenantId: ba.reservation.tenantId,
      tenantName: ba.reservation.tenant?.name || 'Program Studi Lain',
      tenantCode: ba.reservation.tenant?.code || 'PRODI',
      activityName: ba.reservation.activityName,
      departureTime: ba.reservation.departureTime,
      returnTime: ba.reservation.returnTime,
      effectiveStart: ba.effectiveStart,
      effectiveEnd: ba.effectiveEnd,
      reservationCode: ba.reservation.reservationCode,
    })),
    ...maintenanceBuses.map((m) => ({
      id: `maint-${m.id}-${m.busId}`,
      type: 'MAINTENANCE' as const,
      busId: m.busId,
      busCode: m.bus.code,
      busName: m.bus.name,
      plateNumber: m.bus.plateNumber,
      capacity: m.bus.capacity,
      tenantId: null,
      tenantName: 'Unit Transportasi & Perawatan',
      tenantCode: 'MAINTENANCE',
      activityName: m.title || 'Perawatan Berkala Armada Bus',
      departureTime: m.startTime,
      returnTime: m.endTime,
      effectiveStart: m.startTime,
      effectiveEnd: m.endTime,
      reservationCode: `MAINT-${m.id}`,
    })),
  ];

  const busyBusSet = new Set(conflicts.map((c) => c.busId));
  const busyDriverSet = new Set(busyDriverAssignments.map((d) => d.driverId));

  const availableBuses = allBuses.map((bus) => {
    const busConflict = conflicts.find((c) => c.busId === bus.id);
    return {
      ...bus,
      isAvailable: !busConflict,
      meetsSingleCapacity: params.participants ? bus.capacity >= params.participants : true,
      conflict: busConflict || null,
    };
  });

  const availableDrivers = allDrivers.map((drv) => ({
    ...drv,
    isAvailable: !busyDriverSet.has(drv.id),
  }));

  const totalBuses = allBuses.length;
  const availableBusesCount = availableBuses.filter((b) => b.isAvailable).length;
  const busyBusesCount = totalBuses - availableBusesCount;

  let conflictLevel: 'NONE' | 'PARTIAL' | 'FULL' = 'NONE';
  if (availableBusesCount === 0 && totalBuses > 0) {
    conflictLevel = 'FULL';
  } else if (busyBusesCount > 0) {
    conflictLevel = 'PARTIAL';
  }

  const summary = {
    totalBuses,
    availableBusesCount,
    busyBusesCount,
    conflictLevel,
    isFullyAvailable: busyBusesCount === 0,
    hasConflict: busyBusesCount > 0,
  };

  return {
    bufferMinutes,
    effectiveStart,
    effectiveEnd,
    summary,
    conflicts,
    buses: availableBuses,
    drivers: availableDrivers,
  };
}
