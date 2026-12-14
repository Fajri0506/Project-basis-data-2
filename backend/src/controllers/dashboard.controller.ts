import { Request, Response } from 'express';
import { BusStatus, MaintenanceStatus, ReservationStatus, TripStatus, UserRole } from '@prisma/client';
import { prisma } from '../config/prisma';
import { UnauthorizedError } from '../utils/errors';

export async function getPublicOverview(_req: Request, res: Response): Promise<void> {
  const now = new Date();
  const [totalTenants, totalBuses, completedTrips, buses, activeBusAssignments] = await Promise.all([
    prisma.tenant.count({ where: { deletedAt: null, status: 'ACTIVE' } }),
    prisma.bus.count({ where: { deletedAt: null } }),
    prisma.reservation.count({ where: { deletedAt: null, status: ReservationStatus.COMPLETED } }),
    prisma.bus.findMany({
      where: { deletedAt: null },
      select: {
        id: true,
        code: true,
        plateNumber: true,
        name: true,
        brandModel: true,
        capacity: true,
        year: true,
        status: true,
        photoUrl: true,
        facilities: true,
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
  ]);

  const inUseSet = new Set(activeBusAssignments.map((b) => b.busId));

  res.json({
    success: true,
    data: {
      stats: {
        activeTenants: totalTenants,
        totalBuses,
        completedTrips,
      },
      fleet: buses.map((b) => ({
        ...b,
        operationalStatus:
          b.status === BusStatus.ACTIVE && inUseSet.has(b.id) ? 'SEDANG_DIGUNAKAN' : b.status,
      })),
    },
  });
}

export async function getDashboardStats(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError();
  }

  const now = new Date();
  const role = req.user.role;

  if (role === UserRole.SUPER_ADMIN) {
    const [
      totalTenants,
      activeTenants,
      totalBuses,
      totalReservations,
      activeReservations,
      completedReservations,
      pendingReservations,
      recentReservations,
      busesUsage,
      reservationsByTenant,
    ] = await Promise.all([
      prisma.tenant.count({ where: { deletedAt: null } }),
      prisma.tenant.count({ where: { deletedAt: null, status: 'ACTIVE' } }),
      prisma.bus.count({ where: { deletedAt: null } }),
      prisma.reservation.count({ where: { deletedAt: null } }),
      prisma.reservation.count({
        where: { deletedAt: null, status: { in: [ReservationStatus.APPROVED, ReservationStatus.ON_TRIP] } },
      }),
      prisma.reservation.count({
        where: { deletedAt: null, status: ReservationStatus.COMPLETED },
      }),
      prisma.reservation.count({
        where: { deletedAt: null, status: ReservationStatus.PENDING },
      }),
      prisma.reservation.findMany({
        where: { deletedAt: null },
        take: 6,
        orderBy: { createdAt: 'desc' },
        include: {
          tenant: { select: { name: true, code: true } },
        },
      }),
      prisma.bus.findMany({
        where: { deletedAt: null },
        select: {
          id: true,
          code: true,
          name: true,
          _count: {
            select: { reservationBuses: true },
          },
        },
      }),
      prisma.tenant.findMany({
        where: { deletedAt: null },
        select: {
          id: true,
          name: true,
          code: true,
          _count: {
            select: { reservations: true },
          },
        },
      }),
    ]);

    res.json({
      success: true,
      data: {
        role,
        summary: {
          totalTenants,
          activeTenants,
          totalBuses,
          totalReservations,
          activeReservations,
          completedReservations,
          pendingReservations,
        },
        busUsageChart: busesUsage.map((b) => ({
          name: b.code,
          fullName: b.name,
          totalTrips: b._count.reservationBuses,
        })),
        tenantUsageChart: reservationsByTenant.map((t) => ({
          name: t.code.replace('TENANT-', ''),
          fullName: t.name,
          totalReservations: t._count.reservations,
        })),
        recentReservations,
      },
    });
    return;
  }

  if (role === UserRole.PRODI_ADMIN) {
    const tenantId = req.user.tenantId!;
    const [
      totalSubmissions,
      pendingCount,
      approvedCount,
      rejectedCount,
      completedCount,
      upcomingSchedules,
      recentHistory,
    ] = await Promise.all([
      prisma.reservation.count({ where: { tenantId, deletedAt: null } }),
      prisma.reservation.count({
        where: { tenantId, deletedAt: null, status: ReservationStatus.PENDING },
      }),
      prisma.reservation.count({
        where: {
          tenantId,
          deletedAt: null,
          status: { in: [ReservationStatus.APPROVED, ReservationStatus.ON_TRIP] },
        },
      }),
      prisma.reservation.count({
        where: { tenantId, deletedAt: null, status: ReservationStatus.REJECTED },
      }),
      prisma.reservation.count({
        where: { tenantId, deletedAt: null, status: ReservationStatus.COMPLETED },
      }),
      prisma.reservation.findMany({
        where: {
          tenantId,
          deletedAt: null,
          status: { in: [ReservationStatus.APPROVED, ReservationStatus.ON_TRIP] },
          returnTime: { gte: now },
        },
        orderBy: { departureTime: 'asc' },
        take: 5,
        include: {
          assignedBuses: {
            include: {
              bus: { select: { code: true, name: true, plateNumber: true } },
              driver: { include: { user: { select: { fullName: true } } } },
            },
          },
        },
      }),
      prisma.reservation.findMany({
        where: { tenantId, deletedAt: null },
        orderBy: { createdAt: 'desc' },
        take: 6,
      }),
    ]);

    res.json({
      success: true,
      data: {
        role,
        summary: {
          totalSubmissions,
          pendingCount,
          approvedCount,
          rejectedCount,
          completedCount,
        },
        upcomingSchedules,
        recentHistory,
      },
    });
    return;
  }

  if (role === UserRole.TRANSPORT_MANAGER) {
    const [
      totalActiveBuses,
      maintenanceMasterBuses,
      activeBusAssignmentsNow,
      activeMaintenanceNow,
      pendingRequests,
      upcomingTrips,
      recentMaintenances,
    ] = await Promise.all([
      prisma.bus.count({ where: { deletedAt: null, status: BusStatus.ACTIVE } }),
      prisma.bus.count({ where: { deletedAt: null, status: BusStatus.MAINTENANCE } }),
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
      prisma.reservation.count({
        where: { deletedAt: null, status: ReservationStatus.PENDING },
      }),
      prisma.reservation.findMany({
        where: {
          deletedAt: null,
          status: { in: [ReservationStatus.APPROVED, ReservationStatus.ON_TRIP] },
          returnTime: { gte: now },
        },
        orderBy: { departureTime: 'asc' },
        take: 6,
        include: {
          tenant: { select: { name: true, code: true } },
          assignedBuses: {
            include: {
              bus: { select: { code: true, name: true } },
              driver: { include: { user: { select: { fullName: true } } } },
            },
          },
        },
      }),
      prisma.maintenanceSchedule.findMany({
        where: { status: { in: [MaintenanceStatus.SCHEDULED, MaintenanceStatus.IN_PROGRESS] } },
        orderBy: { startTime: 'asc' },
        take: 5,
        include: { bus: { select: { code: true, name: true } } },
      }),
    ]);

    const inUseBusIds = new Set(activeBusAssignmentsNow.map((a) => a.busId));
    const maintNowSet = new Set(activeMaintenanceNow.map((m) => m.busId));
    const busesInUse = inUseBusIds.size;
    const busesInMaintenance = Math.max(maintenanceMasterBuses, maintNowSet.size);
    const availableBuses = Math.max(totalActiveBuses - busesInUse, 0);

    res.json({
      success: true,
      data: {
        role,
        summary: {
          availableBuses,
          busesInUse,
          busesInMaintenance,
          pendingRequests,
          upcomingTripsCount: upcomingTrips.length,
        },
        upcomingTrips,
        recentMaintenances,
      },
    });
    return;
  }

  // DRIVER
  const driverId = req.user.driverId;
  if (!driverId) {
    res.json({
      success: true,
      data: {
        role,
        summary: { totalAssignments: 0, todayAssignments: 0, upcomingAssignments: 0, completedTrips: 0 },
        upcomingAssignmentsList: [],
      },
    });
    return;
  }

  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(now);
  endOfDay.setHours(23, 59, 59, 999);

  const [totalAssignments, todayAssignments, upcomingAssignments, completedTrips, upcomingList] =
    await Promise.all([
      prisma.tripLog.count({ where: { driverId } }),
      prisma.tripLog.count({
        where: {
          driverId,
          reservation: {
            departureTime: { lte: endOfDay },
            returnTime: { gte: startOfDay },
            status: { in: [ReservationStatus.APPROVED, ReservationStatus.ON_TRIP] },
          },
        },
      }),
      prisma.tripLog.count({
        where: {
          driverId,
          status: { in: [TripStatus.ASSIGNED, TripStatus.READY, TripStatus.DEPARTED] },
          reservation: { returnTime: { gte: now } },
        },
      }),
      prisma.tripLog.count({ where: { driverId, status: TripStatus.COMPLETED } }),
      prisma.tripLog.findMany({
        where: {
          driverId,
          status: { not: TripStatus.COMPLETED },
          reservation: {
            deletedAt: null,
            status: { in: [ReservationStatus.APPROVED, ReservationStatus.ON_TRIP] },
          },
        },
        orderBy: { reservation: { departureTime: 'asc' } },
        take: 6,
        include: {
          bus: true,
          reservationBus: true,
          reservation: {
            include: { tenant: { select: { name: true, code: true } } },
          },
        },
      }),
    ]);

  res.json({
    success: true,
    data: {
      role,
      summary: {
        totalAssignments,
        todayAssignments,
        upcomingAssignments,
        completedTrips,
      },
      upcomingAssignmentsList: upcomingList,
    },
  });
}
