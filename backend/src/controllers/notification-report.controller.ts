import { Request, Response } from 'express';
import { Prisma, UserRole } from '@prisma/client';
import { prisma } from '../config/prisma';
import { generateReportExcel, generateReportPdf } from '../services/pdf-excel.service';
import { NotFoundError } from '../utils/errors';

// --- NOTIFICATIONS ---
export async function listNotifications(req: Request, res: Response): Promise<void> {
  const userId = req.user!.id;
  const [items, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
    prisma.notification.count({
      where: { userId, isRead: false },
    }),
  ]);

  res.json({
    success: true,
    data: {
      items,
      unreadCount,
    },
  });
}

export async function markNotificationRead(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const existing = await prisma.notification.findFirst({
    where: { id, userId: req.user!.id },
  });
  if (!existing) throw new NotFoundError('Notifikasi tidak ditemukan');

  const updated = await prisma.notification.update({
    where: { id },
    data: { isRead: true, readAt: new Date() },
  });
  res.json({ success: true, data: updated });
}

export async function markAllNotificationsRead(req: Request, res: Response): Promise<void> {
  await prisma.notification.updateMany({
    where: { userId: req.user!.id, isRead: false },
    data: { isRead: true, readAt: new Date() },
  });
  res.json({ success: true, message: 'Semua notifikasi ditandai telah dibaca' });
}

// --- REPORTS ---
function buildReservationReportWhere(req: Request): Prisma.ReservationWhereInput {
  const user = req.user!;
  const startDate = req.query.startDate ? new Date(String(req.query.startDate)) : undefined;
  const endDate = req.query.endDate ? new Date(String(req.query.endDate)) : undefined;
  const status = req.query.status ? String(req.query.status) : undefined;

  // Isolasi tenant mutlak untuk Admin Prodi
  const tenantId =
    user.role === UserRole.PRODI_ADMIN
      ? user.tenantId!
      : req.query.tenantId
        ? Number(req.query.tenantId)
        : undefined;

  return {
    deletedAt: null,
    ...(tenantId ? { tenantId } : {}),
    ...(status ? { status: status as never } : {}),
    ...(startDate || endDate
      ? {
          departureTime: {
            ...(startDate ? { gte: startDate } : {}),
            ...(endDate ? { lte: endDate } : {}),
          },
        }
      : {}),
  };
}

export async function getReportSummary(req: Request, res: Response): Promise<void> {
  const where = buildReservationReportWhere(req);
  const reservations = await prisma.reservation.findMany({
    where,
    include: {
      tenant: { select: { id: true, code: true, name: true } },
    },
    orderBy: { departureTime: 'asc' },
  });

  // Agregasi per bulan
  const monthlyMap = new Map<string, number>();
  const statusMap = new Map<string, number>();
  const tenantMap = new Map<string, { name: string; count: number }>();

  for (const r of reservations) {
    const monthKey = `${r.departureTime.getFullYear()}-${String(
      r.departureTime.getMonth() + 1
    ).padStart(2, '0')}`;
    monthlyMap.set(monthKey, (monthlyMap.get(monthKey) || 0) + 1);
    statusMap.set(r.status, (statusMap.get(r.status) || 0) + 1);

    const existingT = tenantMap.get(r.tenant.code) || { name: r.tenant.name, count: 0 };
    existingT.count += 1;
    tenantMap.set(r.tenant.code, existingT);
  }

  res.json({
    success: true,
    data: {
      totalReservations: reservations.length,
      byMonth: Array.from(monthlyMap.entries()).map(([month, count]) => ({ month, count })),
      byStatus: Array.from(statusMap.entries()).map(([status, count]) => ({ status, count })),
      byTenant: Array.from(tenantMap.entries()).map(([code, val]) => ({
        code,
        name: val.name,
        count: val.count,
      })),
    },
  });
}

export async function getReservationsReport(req: Request, res: Response): Promise<void> {
  const where = buildReservationReportWhere(req);
  const items = await prisma.reservation.findMany({
    where,
    include: {
      tenant: { select: { id: true, code: true, name: true } },
      assignedBuses: {
        include: {
          bus: { select: { code: true, name: true, plateNumber: true } },
          driver: { include: { user: { select: { fullName: true } } } },
        },
      },
    },
    orderBy: { departureTime: 'desc' },
  });

  res.json({ success: true, data: items });
}

export async function getBusesReport(req: Request, res: Response): Promise<void> {
  const startDate = req.query.startDate ? new Date(String(req.query.startDate)) : undefined;
  const endDate = req.query.endDate ? new Date(String(req.query.endDate)) : undefined;

  const buses = await prisma.bus.findMany({
    where: { deletedAt: null },
    include: {
      reservationBuses: {
        where: {
          reservation: {
            deletedAt: null,
            status: { in: ['APPROVED', 'ON_TRIP', 'COMPLETED'] },
            ...(startDate || endDate
              ? {
                  departureTime: {
                    ...(startDate ? { gte: startDate } : {}),
                    ...(endDate ? { lte: endDate } : {}),
                  },
                }
              : {}),
          },
        },
      },
      tripLogs: {
        where: { status: 'COMPLETED' },
        select: { startOdometerKm: true, endOdometerKm: true },
      },
      maintenanceSchedules: {
        select: { id: true, status: true, cost: true },
      },
    },
    orderBy: { code: 'asc' },
  });

  const data = buses.map((bus) => {
    const totalDistanceKm = bus.tripLogs.reduce((acc, log) => {
      if (log.startOdometerKm !== null && log.endOdometerKm !== null) {
        return acc + Math.max(0, log.endOdometerKm - log.startOdometerKm);
      }
      return acc;
    }, 0);

    return {
      id: bus.id,
      code: bus.code,
      plateNumber: bus.plateNumber,
      name: bus.name,
      capacity: bus.capacity,
      status: bus.status,
      lastOdometerKm: bus.lastOdometerKm,
      tripFrequency: bus.reservationBuses.length,
      totalDistanceKm,
      maintenanceCount: bus.maintenanceSchedules.length,
    };
  });

  res.json({ success: true, data });
}

export async function getTripsReport(req: Request, res: Response): Promise<void> {
  const user = req.user!;
  const tenantId =
    user.role === UserRole.PRODI_ADMIN
      ? user.tenantId!
      : req.query.tenantId
        ? Number(req.query.tenantId)
        : undefined;

  const trips = await prisma.tripLog.findMany({
    where: {
      reservation: {
        deletedAt: null,
        ...(tenantId ? { tenantId } : {}),
      },
    },
    include: {
      bus: { select: { code: true, name: true, plateNumber: true } },
      driver: { include: { user: { select: { fullName: true } } } },
      reservation: {
        select: {
          reservationCode: true,
          activityName: true,
          destination: true,
          departureTime: true,
          returnTime: true,
          tenant: { select: { code: true, name: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json({ success: true, data: trips });
}

async function prepareExportPayload(req: Request) {
  const reportType = String(req.query.type || 'reservations');
  if (reportType === 'buses' && req.user!.role !== UserRole.PRODI_ADMIN) {
    const buses = await prisma.bus.findMany({
      where: { deletedAt: null },
      include: { _count: { select: { reservationBuses: true, maintenanceSchedules: true } } },
    });
    return {
      title: 'Laporan Penggunaan Armada Bus Kampus',
      subtitle: 'BusTrip Polinela — Rekapitulasi Frekuensi Armada',
      sheetName: 'Armada Bus',
      columns: [
        { header: 'Kode Bus', key: 'code', width: 14 },
        { header: 'Nama Bus', key: 'name', width: 28 },
        { header: 'No. Polisi', key: 'plateNumber', width: 18 },
        { header: 'Kapasitas', key: 'capacity', width: 12 },
        { header: 'Status', key: 'status', width: 15 },
        { header: 'Total Perjalanan', key: 'trips', width: 18 },
        { header: 'Odometer (KM)', key: 'odometer', width: 16 },
      ],
      rows: buses.map((b) => ({
        code: b.code,
        name: b.name,
        plateNumber: b.plateNumber,
        capacity: `${b.capacity} Kursi`,
        status: b.status,
        trips: b._count.reservationBuses,
        odometer: b.lastOdometerKm,
      })),
    };
  }

  const where = buildReservationReportWhere(req);
  const reservations = await prisma.reservation.findMany({
    where,
    include: {
      tenant: { select: { name: true, code: true } },
      assignedBuses: {
        include: {
          bus: { select: { code: true } },
          driver: { include: { user: { select: { fullName: true } } } },
        },
      },
    },
    orderBy: { departureTime: 'desc' },
  });

  return {
    title: 'Laporan Reservasi Bus Kegiatan Akademik',
    subtitle:
      req.user!.role === UserRole.PRODI_ADMIN
        ? 'Laporan Khusus Program Studi (Terisolasi Tenant)'
        : 'Laporan Global Lintas Program Studi — BusTrip Polinela',
    sheetName: 'Laporan Reservasi',
    columns: [
      { header: 'Kode Reservasi', key: 'code', width: 22 },
      { header: 'Program Studi', key: 'tenant', width: 28 },
      { header: 'Kegiatan', key: 'activity', width: 32 },
      { header: 'Tujuan', key: 'destination', width: 26 },
      { header: 'Berangkat', key: 'departure', width: 20 },
      { header: 'Peserta', key: 'participants', width: 10 },
      { header: 'Armada', key: 'buses', width: 18 },
      { header: 'Status', key: 'status', width: 14 },
    ],
    rows: reservations.map((r) => ({
      code: r.reservationCode,
      tenant: r.tenant.name,
      activity: r.activityName,
      destination: r.destination,
      departure: new Date(r.departureTime).toLocaleString('id-ID'),
      participants: r.participantCount,
      buses:
        r.assignedBuses.length > 0
          ? r.assignedBuses.map((ab) => ab.bus.code).join(', ')
          : '-',
      status: r.status,
    })),
  };
}

export async function exportReportPdf(req: Request, res: Response): Promise<void> {
  const payload = await prepareExportPayload(req);
  const buffer = await generateReportPdf(payload);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="laporan-bustrip-polinela.pdf"');
  res.send(buffer);
}

export async function exportReportExcel(req: Request, res: Response): Promise<void> {
  const payload = await prepareExportPayload(req);
  const buffer = await generateReportExcel(payload);

  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader('Content-Disposition', 'attachment; filename="laporan-bustrip-polinela.xlsx"');
  res.send(buffer);
}
