import { afterAll, describe, expect, it } from 'vitest';
import { prisma } from '../src/config/prisma';
import { isOverlapping } from '../src/utils/dateOverlap';
import { loginAgent } from './helpers';

describe('Anti Bentrok Jadwal & Concurrency Locking', () => {
  const createdReservationIds: number[] = [];

  afterAll(async () => {
    if (createdReservationIds.length > 0) {
      await prisma.reservation.deleteMany({
        where: { id: { in: createdReservationIds } },
      });
    }
  });

  it('unit test aturan half-open interval startA < endB && endA > startB', () => {
    const t1Start = new Date('2028-06-01T08:00:00.000Z');
    const t1End = new Date('2028-06-01T12:00:00.000Z');

    // Beririsan sebagian
    expect(
      isOverlapping(
        t1Start,
        t1End,
        new Date('2028-06-01T11:00:00.000Z'),
        new Date('2028-06-01T15:00:00.000Z')
      )
    ).toBe(true);

    // Tepat bersebelahan (endA === startB) diizinkan pada half-open interval
    expect(
      isOverlapping(
        t1Start,
        t1End,
        new Date('2028-06-01T12:00:00.000Z'),
        new Date('2028-06-01T16:00:00.000Z')
      )
    ).toBe(false);
  });

  it('menolak jadwal bentrok & jadwal maintenance, serta mengizinkan slot setelah buffer', async () => {
    const trpl = await loginAgent('admin.trpl@polinela.ac.id');
    const horti = await loginAgent('admin.horti@polinela.ac.id');
    const manager = await loginAgent('transport@polinela.ac.id');

    const bus1 = await prisma.bus.findUniqueOrThrow({ where: { code: 'BUS-01' } });
    const driver1 = await prisma.driver.findUniqueOrThrow({ where: { employeeCode: 'DRV-001' } });
    const driver2 = await prisma.driver.findUniqueOrThrow({ where: { employeeCode: 'DRV-002' } });

    // Buat R1: 08:00 - 12:00 (dengan default buffer 60 menit -> terkunci sampai 13:00)
    const r1Res = await trpl.agent
      .post('/api/v1/reservations')
      .set('X-CSRF-Token', trpl.csrfToken)
      .send({
        activityName: 'Uji Bentrok R1',
        activityType: 'FIELD_TRIP',
        picName: 'PIC 1',
        picPhone: '0811111111',
        destination: 'Lampung Tengah',
        departurePoint: 'Polinela',
        departureTime: '2028-08-15T08:00:00.000Z',
        returnTime: '2028-08-15T12:00:00.000Z',
        participantCount: 30,
      });
    expect(r1Res.status).toBe(201);
    const r1Id = r1Res.body.data.id as number;
    createdReservationIds.push(r1Id);

    // Buat R2 (beririsan waktu buffer 12:30 - 15:00)
    const r2Res = await horti.agent
      .post('/api/v1/reservations')
      .set('X-CSRF-Token', horti.csrfToken)
      .send({
        activityName: 'Uji Bentrok R2',
        activityType: 'KUNJUNGAN_INDUSTRI',
        picName: 'PIC 2',
        picPhone: '0822222222',
        destination: 'Metro',
        departurePoint: 'Polinela',
        departureTime: '2028-08-15T12:30:00.000Z',
        returnTime: '2028-08-15T15:00:00.000Z',
        participantCount: 25,
      });
    expect(r2Res.status).toBe(201);
    const r2Id = r2Res.body.data.id as number;
    createdReservationIds.push(r2Id);

    // Buat R3 (tepat setelah buffer 13:00 - 17:00)
    const r3Res = await horti.agent
      .post('/api/v1/reservations')
      .set('X-CSRF-Token', horti.csrfToken)
      .send({
        activityName: 'Uji Half-Open R3',
        activityType: 'STUDI_BANDING',
        picName: 'PIC 3',
        picPhone: '0833333333',
        destination: 'Pringsewu',
        departurePoint: 'Polinela',
        departureTime: '2028-08-15T13:00:00.000Z',
        returnTime: '2028-08-15T17:00:00.000Z',
        participantCount: 25,
      });
    expect(r3Res.status).toBe(201);
    const r3Id = r3Res.body.data.id as number;
    createdReservationIds.push(r3Id);

    // Approve R1 -> sukses
    const app1 = await manager.agent
      .post(`/api/v1/reservations/${r1Id}/approve`)
      .set('X-CSRF-Token', manager.csrfToken)
      .send({ assignments: [{ busId: bus1.id, driverId: driver1.id }] });
    expect(app1.status).toBe(200);

    // Approve R2 dengan bus1 (meski sopir berbeda) -> ditolak 409 Conflict karena masuk periode buffer
    const app2 = await manager.agent
      .post(`/api/v1/reservations/${r2Id}/approve`)
      .set('X-CSRF-Token', manager.csrfToken)
      .send({ assignments: [{ busId: bus1.id, driverId: driver2.id }] });
    expect(app2.status).toBe(409);

    // Buat jadwal perawatan bus1 bertabrakan dengan R1 -> ditolak 409 Conflict
    const maintConflict = await manager.agent
      .post('/api/v1/maintenance')
      .set('X-CSRF-Token', manager.csrfToken)
      .send({
        busId: bus1.id,
        title: 'Perawatan Bentrok',
        maintenanceType: 'ROUTINE_SERVICE',
        startTime: '2028-08-15T09:00:00.000Z',
        endTime: '2028-08-15T11:00:00.000Z',
      });
    expect(maintConflict.status).toBe(409);

    // Approve R3 (mulai 13:00 tepat saat effectiveEnd R1 berakhir) -> sukses 200 OK
    const app3 = await manager.agent
      .post(`/api/v1/reservations/${r3Id}/approve`)
      .set('X-CSRF-Token', manager.csrfToken)
      .send({ assignments: [{ busId: bus1.id, driverId: driver1.id }] });
    expect(app3.status).toBe(200);
  });

  it('concurrency test: dua permintaan persetujuan bersamaan untuk bus sama tidak menghasilkan double booking', async () => {
    const trpl = await loginAgent('admin.trpl@polinela.ac.id');
    const horti = await loginAgent('admin.horti@polinela.ac.id');
    const manager = await loginAgent('transport@polinela.ac.id');

    const bus2 = await prisma.bus.findUniqueOrThrow({ where: { code: 'BUS-02' } });
    const driver2 = await prisma.driver.findUniqueOrThrow({ where: { employeeCode: 'DRV-002' } });
    const driver3 = await prisma.driver.findUniqueOrThrow({ where: { employeeCode: 'DRV-003' } });

    const [c1, c2] = await Promise.all([
      trpl.agent
        .post('/api/v1/reservations')
        .set('X-CSRF-Token', trpl.csrfToken)
        .send({
          activityName: 'Concurrency Test 1',
          activityType: 'FIELD_TRIP',
          picName: 'PIC C1',
          picPhone: '08120000111',
          destination: 'Pesawaran',
          departurePoint: 'Polinela',
          departureTime: '2029-02-10T08:00:00.000Z',
          returnTime: '2029-02-10T16:00:00.000Z',
          participantCount: 25,
        }),
      horti.agent
        .post('/api/v1/reservations')
        .set('X-CSRF-Token', horti.csrfToken)
        .send({
          activityName: 'Concurrency Test 2',
          activityType: 'FIELD_TRIP',
          picName: 'PIC C2',
          picPhone: '08120000222',
          destination: 'Kalianda',
          departurePoint: 'Polinela',
          departureTime: '2029-02-10T09:00:00.000Z',
          returnTime: '2029-02-10T17:00:00.000Z',
          participantCount: 25,
        }),
    ]);

    expect(c1.status).toBe(201);
    expect(c2.status).toBe(201);
    const id1 = c1.body.data.id as number;
    const id2 = c2.body.data.id as number;
    createdReservationIds.push(id1, id2);

    // Kirim dua persetujuan secara paralel tepat pada saat yang sama untuk bus2
    const [resA, resB] = await Promise.all([
      manager.agent
        .post(`/api/v1/reservations/${id1}/approve`)
        .set('X-CSRF-Token', manager.csrfToken)
        .send({ assignments: [{ busId: bus2.id, driverId: driver2.id }] }),
      manager.agent
        .post(`/api/v1/reservations/${id2}/approve`)
        .set('X-CSRF-Token', manager.csrfToken)
        .send({ assignments: [{ busId: bus2.id, driverId: driver3.id }] }),
    ]);

    const statuses = [resA.status, resB.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 409]);

    const assignedRows = await prisma.reservationBus.findMany({
      where: { reservationId: { in: [id1, id2] }, busId: bus2.id },
    });
    expect(assignedRows).toHaveLength(1);
  });
});
