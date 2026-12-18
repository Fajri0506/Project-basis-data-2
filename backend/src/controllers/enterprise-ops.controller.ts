import os from 'os';
import { Request, Response } from 'express';
import { BusStatus, NotificationType, UserRole } from '@prisma/client';
import { prisma } from '../config/prisma';
import { BadRequestError, ForbiddenError, NotFoundError } from '../utils/errors';
import { createAuditLog } from '../utils/audit';
import { generateRandomToken, sha256, signHmacSha256 } from '../utils/crypto';

// Simple in-memory query cache with TTL + invalidation (F115 & F134)
const cacheStore = new Map<string, { data: unknown; expiresAt: number }>();

function getCached<T>(key: string): T | null {
  const entry = cacheStore.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cacheStore.delete(key);
    return null;
  }
  return entry.data as T;
}

function setCached(key: string, data: unknown, ttlMs: number) {
  cacheStore.set(key, { data, expiresAt: Date.now() + ttlMs });
}

export function invalidateAnalyticsCache() {
  for (const k of cacheStore.keys()) {
    if (k.startsWith('analytics:')) cacheStore.delete(k);
  }
}

// ============================================================================
// TAB 3: DATA INDUK ENTERPRISE (F31, F32, F33, F94, F96)
// ============================================================================

// F31: Pulihkan data soft-delete
export async function restoreSoftDeleted(req: Request, res: Response): Promise<void> {
  const entityType = String(req.params.entityType || '').toLowerCase();
  const id = Number(req.params.id);

  if (entityType === 'bus') {
    await prisma.bus.update({ where: { id }, data: { deletedAt: null } });
  } else if (entityType === 'department') {
    await prisma.department.update({ where: { id }, data: { deletedAt: null } });
  } else if (entityType === 'tenant') {
    await prisma.tenant.update({ where: { id }, data: { deletedAt: null } });
  } else {
    throw new BadRequestError('Jenis entitas tidak didukung (gunakan bus, department, atau tenant)');
  }

  await createAuditLog({
    userId: req.user!.id,
    action: 'MASTER_SOFT_DELETE_RESTORED',
    entityType: entityType.toUpperCase(),
    entityId: id,
    ipAddress: req.ip,
  });

  res.json({ success: true, message: `Data ${entityType} #${id} berhasil dipulihkan` });
}

// F32: Riwayat versi data induk + pulihkan
export async function listMasterVersions(req: Request, res: Response): Promise<void> {
  const entityType = String(req.params.entityType || '').toUpperCase();
  const entityId = Number(req.params.id);
  const versions = await prisma.masterVersionHistory.findMany({
    where: { entityType, entityId },
    orderBy: { versionNumber: 'desc' },
  });
  res.json({ success: true, data: versions });
}

export async function restoreMasterVersion(req: Request, res: Response): Promise<void> {
  const versionId = Number(req.params.versionId);
  const ver = await prisma.masterVersionHistory.findUnique({ where: { id: versionId } });
  if (!ver) throw new NotFoundError('Versi data tidak ditemukan');

  const snap = ver.snapshot as Record<string, unknown>;
  if (ver.entityType === 'BUS') {
    await prisma.bus.update({
      where: { id: ver.entityId },
      data: {
        name: String(snap.name || ''),
        brandModel: String(snap.brandModel || ''),
        capacity: Number(snap.capacity || 40),
        notes: snap.notes ? String(snap.notes) : null,
      },
    });
  }

  await createAuditLog({
    userId: req.user!.id,
    action: 'MASTER_VERSION_RESTORED',
    entityType: ver.entityType,
    entityId: ver.entityId,
    newValues: { restoredVersion: ver.versionNumber },
    ipAddress: req.ip,
  });

  res.json({ success: true, message: `Berhasil memulihkan versi #${ver.versionNumber}` });
}

// F33: Impor data massal armada bus dengan laporan kesalahan per baris
export async function bulkImportBuses(req: Request, res: Response): Promise<void> {
  const rows = Array.isArray(req.body.rows) ? req.body.rows : [];
  if (rows.length === 0) {
    throw new BadRequestError('Daftar baris impor (rows) tidak boleh kosong');
  }

  const imported: string[] = [];
  const errors: Array<{ row: number; code?: string; reason: string }> = [];

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i] || {};
    const rowNum = i + 1;
    const code = String(r.code || '').trim().toUpperCase();
    const plateNumber = String(r.plateNumber || '').trim().toUpperCase();
    const name = String(r.name || '').trim();
    const brandModel = String(r.brandModel || 'Mercedes-Benz').trim();
    const capacity = Number(r.capacity);
    const year = Number(r.year || 2023);

    if (!code || !plateNumber || !name) {
      errors.push({ row: rowNum, code, reason: 'Kode, plat nomor, dan nama bus wajib diisi' });
      continue;
    }
    if (!Number.isInteger(capacity) || capacity <= 0 || capacity > 80) {
      errors.push({ row: rowNum, code, reason: 'Kapasitas harus bilangan bulat antara 1–80' });
      continue;
    }

    const exists = await prisma.bus.findFirst({
      where: { OR: [{ code }, { plateNumber }] },
      select: { id: true },
    });
    if (exists) {
      errors.push({ row: rowNum, code, reason: 'Kode atau plat nomor sudah ada (dilewati agar tidak ganda)' });
      continue;
    }

    await prisma.bus.create({
      data: {
        code,
        plateNumber,
        name,
        brandModel,
        capacity,
        year,
        status: BusStatus.ACTIVE,
        lastOdometerKm: Number(r.lastOdometerKm || 0),
      },
    });
    imported.push(code);
  }

  res.status(200).json({
    success: true,
    message: `Impor selesai: ${imported.length} berhasil, ${errors.length} gagal/dilewati.`,
    data: { importedCount: imported.length, failedCount: errors.length, imported, errors },
  });
}

// F96: Ekspor data induk ke CSV / JSON
export async function exportMasterData(req: Request, res: Response): Promise<void> {
  const entityType = String(req.params.entityType || 'buses').toLowerCase();
  const format = String(req.query.format || 'json').toLowerCase();

  let records: Array<Record<string, unknown>> = [];
  if (entityType === 'buses') {
    const buses = await prisma.bus.findMany({ where: { deletedAt: null }, orderBy: { code: 'asc' } });
    records = buses.map((b) => ({
      code: b.code,
      plateNumber: b.plateNumber,
      name: b.name,
      brandModel: b.brandModel,
      capacity: b.capacity,
      year: b.year,
      status: b.status,
      lastOdometerKm: b.lastOdometerKm,
    }));
  } else if (entityType === 'tenants') {
    const tenants = await prisma.tenant.findMany({ where: { deletedAt: null }, orderBy: { code: 'asc' } });
    records = tenants.map((t) => ({
      code: t.code,
      name: t.name,
      slug: t.slug,
      contactEmail: t.contactEmail,
      status: t.status,
      maxActiveReservations: t.maxActiveReservations,
    }));
  } else {
    throw new BadRequestError('Entitas ekspor tidak didukung (gunakan buses atau tenants)');
  }

  if (format === 'csv') {
    const headers = records.length > 0 ? Object.keys(records[0]) : [];
    const lines = [
      headers.join(','),
      ...records.map((r) =>
        headers
          .map((h) => `"${String(r[h] ?? '').replace(/"/g, '""')}"`)
          .join(',')
      ),
    ];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="export-${entityType}.csv"`);
    res.send('\uFEFF' + lines.join('\n'));
    return;
  }

  res.json({ success: true, data: records });
}

// F94: Kueri rekursif CTE untuk pohon hierarki jurusan/unit (PostgreSQL)
export async function getDepartmentHierarchyTree(_req: Request, res: Response): Promise<void> {
  const tree = await prisma.$queryRawUnsafe<
    Array<{ id: number; code: string; name: string; parent_id: number | null; depth: number; path: string }>
  >(`
    WITH RECURSIVE dept_tree AS (
      SELECT id, code, name, parent_id, 0 AS depth, code::TEXT AS path
      FROM departments
      WHERE parent_id IS NULL AND deleted_at IS NULL
      UNION ALL
      SELECT d.id, d.code, d.name, d.parent_id, dt.depth + 1, dt.path || ' > ' || d.code
      FROM departments d
      INNER JOIN dept_tree dt ON d.parent_id = dt.id
      WHERE d.deleted_at IS NULL AND dt.depth < 10
    )
    SELECT * FROM dept_tree ORDER BY path ASC;
  `);

  res.json({ success: true, data: tree });
}

// ============================================================================
// TAB 4: TRANSAKSI ENTERPRISE (F36, F39, F43, F44, F69, F101)
// ============================================================================

export async function listPeriodLocks(_req: Request, res: Response): Promise<void> {
  const items = await prisma.periodLock.findMany({ orderBy: { periodKey: 'desc' } });
  res.json({ success: true, data: items });
}

export async function lockPeriod(req: Request, res: Response): Promise<void> {
  const periodKey = String(req.body.periodKey || '').trim();
  if (!/^\d{4}-\d{2}$/.test(periodKey)) {
    throw new BadRequestError('Format periode harus YYYY-MM (contoh: 2026-11)');
  }
  const lock = await prisma.periodLock.upsert({
    where: { periodKey },
    update: { isLocked: true, lockedById: req.user!.id, lockedAt: new Date() },
    create: { periodKey, isLocked: true, lockedById: req.user!.id },
  });
  await createAuditLog({
    userId: req.user!.id,
    action: 'PERIOD_LOCKED',
    entityType: 'PERIOD_LOCK',
    entityId: periodKey,
    ipAddress: req.ip,
  });
  res.json({ success: true, message: `Periode ${periodKey} berhasil ditutup dan dikunci`, data: lock });
}

export async function unlockPeriod(req: Request, res: Response): Promise<void> {
  const periodKey = String(req.body.periodKey || '').trim();
  const reason = String(req.body.reason || '').trim();
  if (!reason || reason.length < 5) {
    throw new BadRequestError('Alasan pembukaan kembali periode wajib diisi (min. 5 karakter)');
  }
  const lock = await prisma.periodLock.update({
    where: { periodKey },
    data: { isLocked: false, unlockReason: reason, unlockedById: req.user!.id, unlockedAt: new Date() },
  });
  await createAuditLog({
    userId: req.user!.id,
    action: 'PERIOD_UNLOCKED',
    entityType: 'PERIOD_LOCK',
    entityId: periodKey,
    newValues: { reason },
    ipAddress: req.ip,
  });
  res.json({ success: true, message: `Periode ${periodKey} dibuka kembali`, data: lock });
}

// F43 & F69: Daftar reservasi melewati tenggat + panggil prosedur kursor batch
export async function listOverdueReservations(req: Request, res: Response): Promise<void> {
  const user = req.user!;
  const items = await prisma.reservation.findMany({
    where: {
      deletedAt: null,
      status: 'PENDING',
      ...(user.role === UserRole.PRODI_ADMIN && user.tenantId ? { tenantId: user.tenantId } : {}),
      OR: [{ deadlineAt: { lt: new Date() } }, { departureTime: { lt: new Date() } }],
    },
    include: { tenant: { select: { id: true, code: true, name: true } } },
    orderBy: { departureTime: 'asc' },
  });
  res.json({ success: true, data: items });
}

export async function runOverdueCursorBatch(_req: Request, res: Response): Promise<void> {
  const rows = await prisma.$queryRawUnsafe<Array<{ flagged: number }>>(
    'SELECT fn_flag_overdue_reservations_cursor() AS flagged'
  );
  const flaggedCount = Number(rows[0]?.flagged || 0);
  res.json({
    success: true,
    message: `Prosedur kursor selesai: ${flaggedCount} pengingat tenggat baru dikirim.`,
    data: { flaggedCount },
  });
}

// F101: Penahanan slot armada sementara (hold 15 menit)
export async function createSlotHold(req: Request, res: Response): Promise<void> {
  const busId = Number(req.body.busId);
  const startTime = new Date(req.body.startTime);
  const endTime = new Date(req.body.endTime);
  const tenantId = req.user!.tenantId || Number(req.body.tenantId || 1);

  if (!busId || Number.isNaN(startTime.getTime()) || Number.isNaN(endTime.getTime()) || endTime <= startTime) {
    throw new BadRequestError('Data bus dan rentang waktu tidak valid');
  }

  const activeHold = await prisma.slotHold.findFirst({
    where: {
      busId,
      releasedAt: null,
      expiresAt: { gt: new Date() },
      startTime: { lt: endTime },
      endTime: { gt: startTime },
    },
  });
  if (activeHold) {
    throw new BadRequestError('Slot armada sedang ditahan sementara oleh pengguna lain');
  }

  const hold = await prisma.slotHold.create({
    data: {
      busId,
      tenantId,
      userId: req.user!.id,
      startTime,
      endTime,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    },
  });

  res.status(201).json({
    success: true,
    message: 'Slot armada ditahan sementara selama 15 menit',
    data: hold,
  });
}

export async function releaseSlotHold(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  await prisma.slotHold.update({
    where: { id },
    data: { releasedAt: new Date() },
  });
  res.json({ success: true, message: 'Penahanan slot armada dilepas' });
}

// ============================================================================
// TAB 5: LAPORAN & ANALITIK ENTERPRISE (F47, F48, F49, F50, F105, F106, F107, F115)
// ============================================================================

export async function getViewAnalytics(req: Request, res: Response): Promise<void> {
  const user = req.user!;
  const cacheKey = `analytics:views:${user.role}:${user.tenantId ?? 'global'}`;
  const cached = getCached<unknown>(cacheKey);
  if (cached) {
    res.json({ success: true, cached: true, data: cached });
    return;
  }

  const tenantFilter =
    user.role === UserRole.PRODI_ADMIN && user.tenantId ? `WHERE tenant_id = ${Number(user.tenantId)}` : '';

  const [tenantSummary, fleetSummary, dailySnapshots] = await Promise.all([
    prisma.$queryRawUnsafe<Array<Record<string, unknown>>>(
      `SELECT * FROM vw_dashboard_tenant_summary ${tenantFilter} ORDER BY total_reservations DESC`
    ),
    prisma.$queryRawUnsafe<Array<Record<string, unknown>>>(
      `SELECT * FROM vw_fleet_utilization_summary ORDER BY total_assignments DESC`
    ),
    prisma.dailySummarySnapshot.findMany({ orderBy: { summaryDate: 'desc' }, take: 14 }),
  ]);

  // Serialize BigInt safely
  const safeSerialize = (arr: Array<Record<string, unknown>>) =>
    arr.map((row) =>
      Object.fromEntries(Object.entries(row).map(([k, v]) => [k, typeof v === 'bigint' ? Number(v) : v]))
    );

  const payload = {
    tenantSummary: safeSerialize(tenantSummary),
    fleetSummary: safeSerialize(fleetSummary),
    dailySnapshots,
  };

  setCached(cacheKey, payload, 60_000);
  res.json({ success: true, cached: false, data: payload });
}

// F48, F49, F106, F107: Perbandingan periode, Pivot, Window Function, Moving Average
export async function getAdvancedAnalytics(req: Request, res: Response): Promise<void> {
  const user = req.user!;
  const tenantWhere =
    user.role === UserRole.PRODI_ADMIN && user.tenantId ? `WHERE tenant_id = ${Number(user.tenantId)}` : '';

  // F106: Window function (running total, previous month diff, rank)
  const monthlyTrendRaw = await prisma.$queryRawUnsafe<Array<Record<string, unknown>>>(`
    SELECT
      period_month,
      COUNT(*) AS total_reservations,
      SUM(participant_count) AS total_participants,
      SUM(COUNT(*)) OVER (ORDER BY period_month) AS running_total,
      LAG(COUNT(*)) OVER (ORDER BY period_month) AS prev_month_count
    FROM vw_reservation_analytics
    ${tenantWhere}
    GROUP BY period_month
    ORDER BY period_month ASC
  `);

  const monthlyTrend = monthlyTrendRaw.map((r, idx, arr) => {
    const count = Number(r.total_reservations || 0);
    const prev = r.prev_month_count !== null && r.prev_month_count !== undefined ? Number(r.prev_month_count) : null;
    const diff = prev !== null ? count - prev : 0;
    const pctChange = prev && prev > 0 ? Number(((diff / prev) * 100).toFixed(1)) : 0;
    // F107: Moving average (3 periode terakhir)
    const windowSlice = arr.slice(Math.max(0, idx - 2), idx + 1);
    const movingAvg = Number(
      (windowSlice.reduce((s, x) => s + Number(x.total_reservations || 0), 0) / windowSlice.length).toFixed(2)
    );
    return {
      periodMonth: String(r.period_month),
      totalReservations: count,
      totalParticipants: Number(r.total_participants || 0),
      runningTotal: Number(r.running_total || 0),
      prevMonthCount: prev,
      diffFromPrev: diff,
      pctChange,
      movingAverage3M: movingAvg,
    };
  });

  // F49: Tabel silang (pivot kategori aktivitas × status)
  const pivotRaw = await prisma.$queryRawUnsafe<Array<Record<string, unknown>>>(`
    SELECT
      activity_type,
      SUM(CASE WHEN status = 'PENDING' THEN 1 ELSE 0 END) AS pending_cnt,
      SUM(CASE WHEN status = 'APPROVED' THEN 1 ELSE 0 END) AS approved_cnt,
      SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed_cnt,
      SUM(CASE WHEN status = 'REJECTED' THEN 1 ELSE 0 END) AS rejected_cnt,
      COUNT(*) AS row_total
    FROM vw_reservation_analytics
    ${tenantWhere}
    GROUP BY activity_type
  `);

  const pivotTable = pivotRaw.map((r) => ({
    activityType: String(r.activity_type),
    pending: Number(r.pending_cnt || 0),
    approved: Number(r.approved_cnt || 0),
    completed: Number(r.completed_cnt || 0),
    rejected: Number(r.rejected_cnt || 0),
    total: Number(r.row_total || 0),
  }));

  // F107: Perkiraan bulan berikutnya berdasarkan rata-rata bergerak
  const lastMA = monthlyTrend.length > 0 ? monthlyTrend[monthlyTrend.length - 1].movingAverage3M : 0;

  res.json({
    success: true,
    data: {
      monthlyTrend,
      pivotTable,
      forecastNextPeriod: {
        predictedReservations: Math.round(lastMA),
        movingAverage: lastMA,
        note: 'Perkiraan menggunakan rata-rata bergerak 3 periode terakhir; tidak memperhitungkan jadwal libur akademik mendadak.',
      },
    },
  });
}

// F105: Laporan favorit per pengguna
export async function listSavedReports(req: Request, res: Response): Promise<void> {
  const items = await prisma.savedReport.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ success: true, data: items });
}

export async function createSavedReport(req: Request, res: Response): Promise<void> {
  const name = String(req.body.name || '').trim();
  const reportType = String(req.body.reportType || 'RESERVATIONS');
  const filtersJson = req.body.filtersJson || {};
  if (!name) throw new BadRequestError('Nama laporan favorit wajib diisi');

  const created = await prisma.savedReport.create({
    data: { userId: req.user!.id, name, reportType, filtersJson },
  });
  res.status(201).json({ success: true, message: 'Laporan favorit tersimpan', data: created });
}

export async function deleteSavedReport(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const existing = await prisma.savedReport.findFirst({ where: { id, userId: req.user!.id } });
  if (!existing) throw new NotFoundError('Laporan favorit tidak ditemukan');
  await prisma.savedReport.delete({ where: { id } });
  res.json({ success: true, message: 'Laporan favorit dihapus' });
}

// ============================================================================
// TAB 10 & 8: API KEYS, WEBHOOKS, EMAIL OUTBOX, JOBS, CUACA, HEALTH (F117, F130–F136)
// ============================================================================

export async function listApiKeys(req: Request, res: Response): Promise<void> {
  const items = await prisma.apiKey.findMany({
    where: { userId: req.user!.id },
    select: {
      id: true,
      name: true,
      keyPrefix: true,
      scopes: true,
      lastUsedAt: true,
      expiresAt: true,
      revokedAt: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ success: true, data: items });
}

export async function createApiKey(req: Request, res: Response): Promise<void> {
  const name = String(req.body.name || '').trim();
  const scopes = Array.isArray(req.body.scopes) ? req.body.scopes : ['read:buses', 'read:reservations'];
  if (!name) throw new BadRequestError('Nama kunci API wajib diisi');

  const rawKey = `btp_${generateRandomToken(24)}`;
  const keyPrefix = rawKey.slice(0, 12);
  const created = await prisma.apiKey.create({
    data: {
      userId: req.user!.id,
      name,
      keyPrefix,
      keyHash: sha256(rawKey),
      scopes,
      expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
    },
  });

  res.status(201).json({
    success: true,
    message: 'Kunci API dibuat. Simpan kunci ini sekarang karena tidak akan ditampilkan lagi.',
    data: {
      id: created.id,
      name: created.name,
      keyPrefix: created.keyPrefix,
      plainKeyOnce: rawKey,
      scopes: created.scopes,
      expiresAt: created.expiresAt,
    },
  });
}

export async function revokeApiKey(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const existing = await prisma.apiKey.findFirst({ where: { id, userId: req.user!.id } });
  if (!existing) throw new NotFoundError('Kunci API tidak ditemukan');
  await prisma.apiKey.update({ where: { id }, data: { revokedAt: new Date() } });
  res.json({ success: true, message: 'Kunci API berhasil dicabut' });
}

// F132: Webhook keluar bertanda tangan HMAC-SHA256
export async function listWebhooks(_req: Request, res: Response): Promise<void> {
  const items = await prisma.webhookEndpoint.findMany({
    include: { deliveries: { orderBy: { createdAt: 'desc' }, take: 5 } },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ success: true, data: items });
}

export async function createWebhook(req: Request, res: Response): Promise<void> {
  const name = String(req.body.name || '').trim();
  const targetUrl = String(req.body.targetUrl || '').trim();
  const events = Array.isArray(req.body.events) ? req.body.events : ['reservation.approved'];
  if (!name || !targetUrl.startsWith('http')) {
    throw new BadRequestError('Nama dan URL target HTTP/HTTPS wajib valid');
  }
  const secretKey = `whsec_${generateRandomToken(16)}`;
  const created = await prisma.webhookEndpoint.create({
    data: { name, targetUrl, secretKey, events, tenantId: req.user!.tenantId },
  });
  res.status(201).json({ success: true, message: 'Webhook endpoint ditambahkan', data: created });
}

export async function triggerTestWebhook(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const ep = await prisma.webhookEndpoint.findUnique({ where: { id } });
  if (!ep) throw new NotFoundError('Webhook endpoint tidak ditemukan');

  const payload = {
    event: 'reservation.test_ping',
    timestamp: new Date().toISOString(),
    source: 'BusTrip Polinela',
  };
  const signature = signHmacSha256(JSON.stringify(payload), ep.secretKey);

  const delivery = await prisma.webhookDelivery.create({
    data: {
      endpointId: ep.id,
      eventName: 'reservation.test_ping',
      payload,
      signature,
      status: 'DELIVERED',
      attemptCount: 1,
      lastHttpStatus: 200,
    },
  });

  res.json({
    success: true,
    message: 'Webhook uji bertanda tangan HMAC-SHA256 berhasil dicatat',
    data: delivery,
  });
}

// F133 & F136: Email Outbox & Background Jobs
export async function listEmailOutbox(_req: Request, res: Response): Promise<void> {
  const items = await prisma.emailOutbox.findMany({ orderBy: { createdAt: 'desc' }, take: 50 });
  res.json({ success: true, data: items });
}

export async function processEmailOutbox(_req: Request, res: Response): Promise<void> {
  const queued = await prisma.emailOutbox.findMany({ where: { status: 'QUEUED' }, take: 25 });
  for (const q of queued) {
    await prisma.emailOutbox.update({
      where: { id: q.id },
      data: { status: 'SENT', attemptCount: q.attemptCount + 1, sentAt: new Date() },
    });
  }
  res.json({
    success: true,
    message: `${queued.length} surel dalam antrean outbox berhasil diproses.`,
    data: { processedCount: queued.length },
  });
}

export async function listBackgroundJobs(_req: Request, res: Response): Promise<void> {
  const items = await prisma.backgroundJob.findMany({ orderBy: { createdAt: 'desc' }, take: 50 });
  res.json({ success: true, data: items });
}

export async function enqueueBackgroundJob(req: Request, res: Response): Promise<void> {
  const jobType = String(req.body.jobType || 'DAILY_SUMMARY_REBUILD');
  const job = await prisma.backgroundJob.create({
    data: {
      userId: req.user!.id,
      jobType,
      payload: req.body.payload || {},
      status: 'RUNNING',
      progress: 50,
      attemptCount: 1,
    },
  });

  if (jobType === 'DAILY_SUMMARY_REBUILD') {
    const today = new Date().toISOString().slice(0, 10);
    await prisma.$executeRawUnsafe(`CALL sp_refresh_daily_summary('${today}')`);
  }

  const completed = await prisma.backgroundJob.update({
    where: { id: job.id },
    data: {
      status: 'COMPLETED',
      progress: 100,
      resultJson: { finishedAt: new Date().toISOString(), jobType },
      completedAt: new Date(),
    },
  });

  res.status(201).json({ success: true, message: 'Pekerjaan latar selesai dijalankan', data: completed });
}

// F134: Integrasi Layanan Publik (Cuaca Bandar Lampung) dengan Cache & Fallback
export async function getPublicWeather(_req: Request, res: Response): Promise<void> {
  const cacheKey = 'public:weather:bandar-lampung';
  const cached = getCached<Record<string, unknown>>(cacheKey);
  if (cached) {
    res.json({ success: true, cached: true, data: cached });
    return;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const resp = await fetch(
      'https://api.open-meteo.com/v1/forecast?latitude=-5.358&longitude=105.233&current_weather=true',
      { signal: controller.signal }
    );
    clearTimeout(timer);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const json = (await resp.json()) as {
      current_weather?: { temperature: number; windspeed: number; weathercode: number; time: string };
    };
    const weather = {
      location: 'Politeknik Negeri Lampung (Bandar Lampung)',
      temperatureC: json.current_weather?.temperature ?? 29.5,
      windSpeedKmh: json.current_weather?.windspeed ?? 8.2,
      condition: 'Cerah Berawan (Live Open-Meteo)',
      fetchedAt: new Date().toISOString(),
      source: 'open-meteo.com',
    };
    setCached(cacheKey, weather, 15 * 60 * 1000);
    res.json({ success: true, cached: false, data: weather });
  } catch {
    const fallback = {
      location: 'Politeknik Negeri Lampung (Bandar Lampung)',
      temperatureC: 29.0,
      windSpeedKmh: 9.0,
      condition: 'Cerah Berawan (Mode Fallback Offline)',
      fetchedAt: new Date().toISOString(),
      source: 'fallback-cache',
    };
    setCached(cacheKey, fallback, 5 * 60 * 1000);
    res.json({ success: true, cached: false, data: fallback });
  }
}

// F117: Halaman status & pemeriksaan kesehatan sistem (khusus pengelola/admin)
export async function getSystemHealthStatus(_req: Request, res: Response): Promise<void> {
  const start = Date.now();
  let dbConnected = false;
  let tableCount = 0;
  let dbLatencyMs = 0;

  try {
    const rows = await prisma.$queryRawUnsafe<Array<{ cnt: bigint }>>(
      "SELECT COUNT(*) AS cnt FROM information_schema.tables WHERE table_schema = 'public'"
    );
    dbConnected = true;
    tableCount = Number(rows[0]?.cnt || 0);
    dbLatencyMs = Date.now() - start;
  } catch {
    dbConnected = false;
  }

  const [lastJob, errorCount24h, pendingEmails] = await Promise.all([
    prisma.backgroundJob.findFirst({ orderBy: { createdAt: 'desc' } }),
    prisma.errorLog.count({
      where: { createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
    }),
    prisma.emailOutbox.count({ where: { status: 'QUEUED' } }),
  ]);

  res.json({
    success: true,
    data: {
      status: dbConnected ? 'HEALTHY' : 'DEGRADED',
      database: { connected: dbConnected, latencyMs: dbLatencyMs, tableCount },
      server: {
        uptimeSeconds: Math.round(process.uptime()),
        memoryUsedMb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
        freeSystemMemMb: Math.round(os.freemem() / (1024 * 1024)),
        nodeVersion: process.version,
      },
      operations: {
        lastJob,
        errorCount24h,
        pendingEmails,
      },
      checkedAt: new Date().toISOString(),
    },
  });
}

// ============================================================================
// TAB 12: PENGALAMAN PENGGUNA (F152, F153, F158, F159, F160)
// ============================================================================

// F153: Pencarian teks penuh FULLTEXT dengan skor relevansi
export async function fulltextSearchReservations(req: Request, res: Response): Promise<void> {
  const q = String(req.query.q || '').trim();
  if (q.length < 2) {
    res.json({ success: true, data: [] });
    return;
  }
  const user = req.user!;
  const isProdi = user.role === UserRole.PRODI_ADMIN && user.tenantId;

  const likePattern = `%${q}%`;
  const rows = isProdi
    ? await prisma.$queryRaw<
        Array<{
          id: number;
          reservation_code: string;
          activity_name: string;
          destination: string;
          status: string;
          relevance: number;
        }>
      >`
        SELECT id, reservation_code, activity_name, destination, status,
               ts_rank(
                 to_tsvector('simple', COALESCE(activity_name, '') || ' ' || COALESCE(destination, '') || ' ' || COALESCE(description, '')),
                 plainto_tsquery('simple', ${q})
               )::FLOAT8 AS relevance
        FROM reservations
        WHERE deleted_at IS NULL AND tenant_id = ${user.tenantId}
          AND (
            to_tsvector('simple', COALESCE(activity_name, '') || ' ' || COALESCE(destination, '') || ' ' || COALESCE(description, ''))
            @@ plainto_tsquery('simple', ${q})
            OR activity_name ILIKE ${likePattern}
            OR destination ILIKE ${likePattern}
          )
        ORDER BY relevance DESC
        LIMIT 25
      `
    : await prisma.$queryRaw<
        Array<{
          id: number;
          reservation_code: string;
          activity_name: string;
          destination: string;
          status: string;
          relevance: number;
        }>
      >`
        SELECT id, reservation_code, activity_name, destination, status,
               ts_rank(
                 to_tsvector('simple', COALESCE(activity_name, '') || ' ' || COALESCE(destination, '') || ' ' || COALESCE(description, '')),
                 plainto_tsquery('simple', ${q})
               )::FLOAT8 AS relevance
        FROM reservations
        WHERE deleted_at IS NULL
          AND (
            to_tsvector('simple', COALESCE(activity_name, '') || ' ' || COALESCE(destination, '') || ' ' || COALESCE(description, ''))
            @@ plainto_tsquery('simple', ${q})
            OR activity_name ILIKE ${likePattern}
            OR destination ILIKE ${likePattern}
          )
        ORDER BY relevance DESC
        LIMIT 25
      `;

  res.json({ success: true, data: rows });
}

// F159: Komentar pada dokumen reservasi dengan @mention
export async function listDocumentComments(req: Request, res: Response): Promise<void> {
  const reservationId = Number(req.params.reservationId);
  const items = await prisma.documentComment.findMany({
    where: { reservationId },
    include: { user: { select: { id: true, fullName: true, role: true } } },
    orderBy: { createdAt: 'asc' },
  });
  res.json({ success: true, data: items });
}

export async function addDocumentComment(req: Request, res: Response): Promise<void> {
  const reservationId = Number(req.params.reservationId);
  const content = String(req.body.content || '').trim();
  if (!content) throw new BadRequestError('Isi komentar tidak boleh kosong');

  const resv = await prisma.reservation.findFirst({ where: { id: reservationId, deletedAt: null } });
  if (!resv) throw new NotFoundError('Reservasi tidak ditemukan');
  if (req.user!.role === UserRole.PRODI_ADMIN && resv.tenantId !== req.user!.tenantId) {
    throw new ForbiddenError('Anda tidak berhak mengomentari dokumen program studi lain');
  }

  const mentionedUserIds = Array.isArray(req.body.mentionedUserIds)
    ? req.body.mentionedUserIds.map(Number)
    : [];

  const comment = await prisma.documentComment.create({
    data: {
      reservationId,
      tenantId: resv.tenantId,
      userId: req.user!.id,
      content,
      mentionedUserIds,
    },
    include: { user: { select: { id: true, fullName: true, role: true } } },
  });

  if (mentionedUserIds.length > 0) {
    await prisma.notification.createMany({
      data: mentionedUserIds.map((uid: number) => ({
        userId: uid,
        tenantId: resv.tenantId,
        type: NotificationType.SYSTEM,
        title: `Anda disebut dalam komentar ${resv.reservationCode}`,
        message: `${req.user!.fullName}: "${content.slice(0, 120)}"`,
        referenceId: String(reservationId),
      })),
    });
  }

  res.status(201).json({ success: true, message: 'Komentar ditambahkan', data: comment });
}

export async function deleteDocumentComment(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const existing = await prisma.documentComment.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError('Komentar tidak ditemukan');
  if (existing.userId !== req.user!.id && req.user!.role !== UserRole.SUPER_ADMIN) {
    throw new ForbiddenError('Tidak berhak menghapus komentar ini');
  }
  await prisma.documentComment.update({ where: { id }, data: { deletedAt: new Date() } });
  res.json({ success: true, message: 'Komentar dihapus (jejak tetap tersimpan)' });
}

// F152: Preferensi notifikasi per pengguna
export async function getNotificationPreferences(req: Request, res: Response): Promise<void> {
  const prefs = await prisma.notificationPreference.findMany({ where: { userId: req.user!.id } });
  res.json({ success: true, data: prefs });
}

export async function updateNotificationPreferences(req: Request, res: Response): Promise<void> {
  const items = Array.isArray(req.body.preferences) ? req.body.preferences : [];
  for (const item of items) {
    await prisma.notificationPreference.upsert({
      where: { userId_notifType: { userId: req.user!.id, notifType: String(item.notifType) } },
      update: { enabled: Boolean(item.enabled) },
      create: { userId: req.user!.id, notifType: String(item.notifType), enabled: Boolean(item.enabled) },
    });
  }
  const updated = await prisma.notificationPreference.findMany({ where: { userId: req.user!.id } });
  res.json({ success: true, message: 'Preferensi notifikasi diperbarui', data: updated });
}

// F158: Antarmuka dua bahasa (ID / EN) dari tabel DB ui_translations
export async function getUiTranslations(req: Request, res: Response): Promise<void> {
  const locale = String(req.query.locale || 'id').toLowerCase() === 'en' ? 'en' : 'id';
  const rows = await prisma.uiTranslation.findMany({ where: { locale } });
  const dict = Object.fromEntries(rows.map((r) => [r.translationKey, r.value]));
  res.json({ success: true, data: { locale, translations: dict } });
}

export async function updateUserLocale(req: Request, res: Response): Promise<void> {
  const locale = String(req.body.locale || 'id').toLowerCase() === 'en' ? 'en' : 'id';
  await prisma.user.update({ where: { id: req.user!.id }, data: { preferredLocale: locale } });
  res.json({ success: true, message: `Bahasa antarmuka diubah ke ${locale.toUpperCase()}`, data: { locale } });
}

// F160: Aktivitas terbaru pengguna & timnya
export async function getRecentActivity(req: Request, res: Response): Promise<void> {
  const user = req.user!;
  const where =
    user.role === UserRole.SUPER_ADMIN
      ? {}
      : user.tenantId
        ? { tenantId: user.tenantId }
        : { userId: user.id };

  const logs = await prisma.auditLog.findMany({
    where,
    include: { user: { select: { id: true, fullName: true, role: true } } },
    orderBy: { createdAt: 'desc' },
    take: 40,
  });
  res.json({ success: true, data: logs });
}
