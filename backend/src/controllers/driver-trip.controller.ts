import { Request, Response } from 'express';
import { NotificationType, ReservationStatus, TripStatus, UserRole } from '@prisma/client';
import { prisma } from '../config/prisma';
import {
  checklistSchema,
  completeTripSchema,
  reportIssueSchema,
  startTripSchema,
} from '../validators/reservation.validator';
import { BadRequestError, ForbiddenError, NotFoundError } from '../utils/errors';
import { createAuditLog } from '../utils/audit';
import { createNotification, notifyRole } from '../utils/notification';

async function getTripOrThrow(tripId: number, user: Express.Request['user']) {
  const trip = await prisma.tripLog.findUnique({
    where: { id: tripId },
    include: {
      bus: true,
      driver: true,
      reservationBus: true,
      reservation: {
        include: {
          tenant: { select: { id: true, code: true, name: true } },
        },
      },
    },
  });
  if (!trip) throw new NotFoundError('Data perjalanan tidak ditemukan');

  if (user?.role === UserRole.DRIVER) {
    if (!user.driverId || trip.driverId !== user.driverId) {
      throw new ForbiddenError('Anda hanya berhak mengakses perjalanan yang ditugaskan kepada Anda');
    }
  }
  return trip;
}

export async function getDriverAssignments(req: Request, res: Response): Promise<void> {
  const user = req.user!;
  if (!user.driverId) {
    res.json({ success: true, data: [] });
    return;
  }

  const trips = await prisma.tripLog.findMany({
    where: {
      driverId: user.driverId,
      reservation: { deletedAt: null },
    },
    include: {
      bus: true,
      reservationBus: true,
      reservation: {
        include: {
          tenant: { select: { id: true, code: true, name: true } },
        },
      },
    },
    orderBy: { reservation: { departureTime: 'asc' } },
  });

  res.json({ success: true, data: trips });
}

export async function listAllTrips(req: Request, res: Response): Promise<void> {
  const status = req.query.status as TripStatus | undefined;
  const trips = await prisma.tripLog.findMany({
    where: {
      ...(status ? { status } : {}),
      reservation: { deletedAt: null },
    },
    include: {
      bus: { select: { id: true, code: true, name: true, plateNumber: true, lastOdometerKm: true } },
      driver: {
        include: { user: { select: { id: true, fullName: true, phone: true } } },
      },
      reservationBus: true,
      reservation: {
        include: {
          tenant: { select: { id: true, code: true, name: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json({ success: true, data: trips });
}

export async function confirmReadiness(req: Request, res: Response): Promise<void> {
  const tripId = Number(req.params.id);
  const trip = await getTripOrThrow(tripId, req.user);

  const updated = await prisma.$transaction(async (tx) => {
    await tx.reservationBus.update({
      where: { id: trip.reservationBusId },
      data: {
        driverConfirmed: true,
        driverConfirmedAt: new Date(),
      },
    });

    return tx.tripLog.update({
      where: { id: tripId },
      data: {
        status: trip.status === TripStatus.ASSIGNED ? TripStatus.READY : trip.status,
      },
      include: { bus: true, reservationBus: true, reservation: true },
    });
  });

  res.json({
    success: true,
    message: 'Kesiapan sopir berhasil dikonfirmasi',
    data: updated,
  });
}

export async function submitChecklist(req: Request, res: Response): Promise<void> {
  const tripId = Number(req.params.id);
  const trip = await getTripOrThrow(tripId, req.user);
  const parsed = checklistSchema.parse(req.body);

  const updated = await prisma.reservationBus.update({
    where: { id: trip.reservationBusId },
    data: {
      checklistPassed: parsed.checklistPassed,
      checklistData: parsed.checklistData,
      checklistNotes: parsed.checklistNotes ?? null,
    },
  });

  res.json({
    success: true,
    message: 'Checklist kendaraan pra-perjalanan berhasil disimpan',
    data: updated,
  });
}

export async function startTrip(req: Request, res: Response): Promise<void> {
  const tripId = Number(req.params.id);
  const trip = await getTripOrThrow(tripId, req.user);
  const parsed = startTripSchema.parse(req.body);

  if (trip.status === TripStatus.COMPLETED) {
    throw new BadRequestError('Perjalanan sudah selesai dan tidak dapat dimulai ulang');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const t = await tx.tripLog.update({
      where: { id: tripId },
      data: {
        status: TripStatus.DEPARTED,
        departedAt: new Date(),
        startOdometerKm: parsed.startOdometerKm,
        weatherCondition: parsed.weatherCondition ?? null,
        driverNotes: parsed.driverNotes ?? trip.driverNotes,
      },
    });

    await tx.reservation.update({
      where: { id: trip.reservationId },
      data: { status: ReservationStatus.ON_TRIP },
    });

    await tx.driver.update({
      where: { id: trip.driverId },
      data: { status: 'ON_DUTY' },
    });

    await createAuditLog(
      {
        userId: req.user!.id,
        tenantId: trip.reservation.tenantId,
        action: 'TRIP_STARTED',
        entityType: 'TRIP_LOG',
        entityId: tripId,
        newValues: { startOdometerKm: parsed.startOdometerKm },
        ipAddress: req.ip,
      },
      tx
    );

    return t;
  });

  res.json({
    success: true,
    message: 'Status perjalanan berhasil diperbarui menjadi Berangkat',
    data: updated,
  });
}

export async function completeTrip(req: Request, res: Response): Promise<void> {
  const tripId = Number(req.params.id);
  const trip = await getTripOrThrow(tripId, req.user);
  const parsed = completeTripSchema.parse(req.body);

  if (
    trip.startOdometerKm !== null &&
    parsed.endOdometerKm < trip.startOdometerKm
  ) {
    throw new BadRequestError('Kilometer akhir tidak boleh lebih kecil dari kilometer awal');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const t = await tx.tripLog.update({
      where: { id: tripId },
      data: {
        status: TripStatus.COMPLETED,
        arrivedAt: new Date(),
        endOdometerKm: parsed.endOdometerKm,
        fuelLiters: parsed.fuelLiters ?? trip.fuelLiters,
        driverNotes: parsed.driverNotes ?? trip.driverNotes,
      },
    });

    await tx.bus.update({
      where: { id: trip.busId },
      data: { lastOdometerKm: Math.max(trip.bus.lastOdometerKm, parsed.endOdometerKm) },
    });

    await tx.driver.update({
      where: { id: trip.driverId },
      data: { status: 'AVAILABLE' },
    });

    // Jika semua trip log pada reservasi ini sudah COMPLETED, selesaikan status reservasi
    const remainingTrips = await tx.tripLog.count({
      where: {
        reservationId: trip.reservationId,
        id: { not: tripId },
        status: { not: TripStatus.COMPLETED },
      },
    });

    if (remainingTrips === 0) {
      await tx.reservation.update({
        where: { id: trip.reservationId },
        data: { status: ReservationStatus.COMPLETED },
      });

      await createNotification(
        {
          userId: trip.reservation.requesterId,
          tenantId: trip.reservation.tenantId,
          type: NotificationType.TRIP_COMPLETED,
          title: 'Perjalanan Selesai',
          message: `Seluruh armada untuk reservasi ${trip.reservation.reservationCode} telah kembali dan perjalanan selesai.`,
          referenceId: trip.reservation.reservationCode,
        },
        tx
      );
    }

    await createAuditLog(
      {
        userId: req.user!.id,
        tenantId: trip.reservation.tenantId,
        action: 'TRIP_COMPLETED',
        entityType: 'TRIP_LOG',
        entityId: tripId,
        newValues: { endOdometerKm: parsed.endOdometerKm },
        ipAddress: req.ip,
      },
      tx
    );

    return t;
  });

  res.json({
    success: true,
    message: 'Perjalanan berhasil ditandai selesai',
    data: updated,
  });
}

export async function reportTripIssue(req: Request, res: Response): Promise<void> {
  const tripId = Number(req.params.id);
  const trip = await getTripOrThrow(tripId, req.user);
  const parsed = reportIssueSchema.parse(req.body);

  const updated = await prisma.tripLog.update({
    where: { id: tripId },
    data: {
      status: TripStatus.ISSUE_REPORTED,
      incidentReport: parsed.incidentReport,
    },
  });

  await notifyRole(UserRole.TRANSPORT_MANAGER, {
    tenantId: trip.reservation.tenantId,
    type: NotificationType.SYSTEM,
    title: `Laporan Kendala Armada ${trip.bus.code}`,
    message: `Sopir melaporkan kendala pada reservasi ${trip.reservation.reservationCode}: ${parsed.incidentReport}`,
    referenceId: trip.reservation.reservationCode,
  });

  res.json({
    success: true,
    message: 'Laporan kendala kendaraan berhasil dikirim ke Pengelola Transportasi',
    data: updated,
  });
}
