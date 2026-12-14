import { describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { loginAgent } from './helpers';

describe('Authentication & RBAC', () => {
  it('berhasil login dan mengembalikan HTTP-only cookie serta csrfToken', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'superadmin@polinela.ac.id',
      password: 'Password123!',
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.csrfToken).toBeTruthy();
    expect(res.body.data.user.passwordHash).toBeUndefined();

    const setCookies = res.headers['set-cookie'] as unknown as string[];
    expect(setCookies.some((c) => c.includes('access_token=') && c.includes('HttpOnly'))).toBe(
      true
    );
  });

  it('menolak login dengan password yang salah', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'superadmin@polinela.ac.id',
      password: 'WrongPassword!',
    });
    expect(res.status).toBe(401);
  });

  it('menolak akses endpoint terproteksi tanpa sesi login', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
  });

  it('menolak request mutasi tanpa header X-CSRF-Token yang valid', async () => {
    const { agent } = await loginAgent('admin.trpl@polinela.ac.id');
    const res = await agent.post('/api/v1/reservations').send({
      activityName: 'Test Tanpa CSRF',
    });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
  });

  it('menerapkan RBAC: Admin Prodi tidak boleh mengakses manajemen tenant atau approve reservasi', async () => {
    const { agent, csrfToken } = await loginAgent('admin.trpl@polinela.ac.id');

    const tenantRes = await agent.get('/api/v1/tenants');
    expect(tenantRes.status).toBe(403);

    const busCreateRes = await agent
      .post('/api/v1/buses')
      .set('X-CSRF-Token', csrfToken)
      .send({ code: 'BUS-99' });
    expect(busCreateRes.status).toBe(403);

    const approveRes = await agent
      .post('/api/v1/reservations/1/approve')
      .set('X-CSRF-Token', csrfToken)
      .send({ assignments: [{ busId: 1, driverId: 1 }] });
    expect(approveRes.status).toBe(403);
  });

  it('menerapkan RBAC: Sopir tidak boleh melihat daftar seluruh reservasi tenant', async () => {
    const { agent } = await loginAgent('sopir1@polinela.ac.id');
    const res = await agent.get('/api/v1/reservations');
    expect(res.status).toBe(403);

    const driverAssignments = await agent.get('/api/v1/driver/assignments');
    expect(driverAssignments.status).toBe(200);
  });
});
