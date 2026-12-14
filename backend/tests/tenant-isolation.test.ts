import { afterAll, describe, expect, it } from 'vitest';
import { prisma } from '../src/config/prisma';
import { loginAgent } from './helpers';

describe('Multi-Tenant Isolation', () => {
  const createdReservationIds: number[] = [];

  afterAll(async () => {
    if (createdReservationIds.length > 0) {
      await prisma.reservation.deleteMany({
        where: { id: { in: createdReservationIds } },
      });
    }
  });

  it('mencegah Admin Prodi memanipulasi tenantId dan mengisolasi pembacaan antar tenant', async () => {
    const trpl = await loginAgent('admin.trpl@polinela.ac.id');
    const horti = await loginAgent('admin.horti@polinela.ac.id');

    // 1. Coba manipulasi tenantId milik tenant lain pada body request
    const spoofAttempt = await trpl.agent
      .post('/api/v1/reservations')
      .set('X-CSRF-Token', trpl.csrfToken)
      .send({
        tenantId: horti.user.tenantId,
        activityName: 'Percobaan Spoofing Tenant',
        activityType: 'FIELD_TRIP',
        picName: 'Tester TRPL',
        picPhone: '08123456789',
        destination: 'Lampung Selatan',
        departurePoint: 'Polinela',
        departureTime: '2028-03-10T08:00:00.000Z',
        returnTime: '2028-03-10T17:00:00.000Z',
        participantCount: 25,
      });

    expect(spoofAttempt.status).toBe(403);

    // 2. Buat reservasi sah milik TRPL
    const createRes = await trpl.agent
      .post('/api/v1/reservations')
      .set('X-CSRF-Token', trpl.csrfToken)
      .send({
        activityName: 'Field Trip Khusus Tenant TRPL (Test)',
        activityType: 'FIELD_TRIP',
        picName: 'Rina TRPL',
        picPhone: '08123456789',
        destination: 'Bandar Lampung',
        departurePoint: 'Gedung A Polinela',
        departureTime: '2028-03-12T08:00:00.000Z',
        returnTime: '2028-03-12T17:00:00.000Z',
        participantCount: 20,
      });

    expect(createRes.status).toBe(201);
    const trplReservationId = createRes.body.data.id as number;
    expect(createRes.body.data.tenantId).toBe(trpl.user.tenantId);
    createdReservationIds.push(trplReservationId);

    // 3. Admin Hortikultura dilarang membaca, mengubah, mengelola peserta, atau membatalkan reservasi TRPL
    const readOther = await horti.agent.get(`/api/v1/reservations/${trplReservationId}`);
    expect(readOther.status).toBe(403);

    const patchOther = await horti.agent
      .patch(`/api/v1/reservations/${trplReservationId}`)
      .set('X-CSRF-Token', horti.csrfToken)
      .send({ activityName: 'Diubah Tenant Lain' });
    expect(patchOther.status).toBe(403);

    const addParticipantOther = await horti.agent
      .post(`/api/v1/reservations/${trplReservationId}/participants`)
      .set('X-CSRF-Token', horti.csrfToken)
      .send({
        fullName: 'Penyusup',
        identifierNumber: '999999',
        participantRole: 'MAHASISWA',
      });
    expect(addParticipantOther.status).toBe(403);

    const cancelOther = await horti.agent
      .post(`/api/v1/reservations/${trplReservationId}/cancel`)
      .set('X-CSRF-Token', horti.csrfToken)
      .send({ cancelledReason: 'Pembatalan tidak sah' });
    expect(cancelOther.status).toBe(403);

    // 4. List reservasi Admin Hortikultura tidak boleh memuat data TRPL
    const listHorti = await horti.agent.get('/api/v1/reservations');
    expect(listHorti.status).toBe(200);
    const leaked = (listHorti.body.data as Array<{ id: number; tenantId: number }>).some(
      (r) => r.id === trplReservationId || r.tenantId !== horti.user.tenantId
    );
    expect(leaked).toBe(false);

    // 5. Kalender bersama menyamarkan detail reservasi milik tenant lain
    const calHorti = await horti.agent.get('/api/v1/reservations/calendar');
    expect(calHorti.status).toBe(200);
    const otherTenantEvents = (
      calHorti.body.data as Array<{
        kind: string;
        isOwnTenant: boolean;
        title: string;
        destination?: string;
      }>
    ).filter((e) => e.kind === 'UNAVAILABLE_SLOT');
    for (const ev of otherTenantEvents) {
      expect(ev.isOwnTenant).toBe(false);
      expect(ev.destination).toBeUndefined();
      expect(ev.title).toContain('Slot Armada Terpakai');
    }
  });
});
