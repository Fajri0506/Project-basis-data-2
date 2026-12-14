import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/prisma';
import { decryptField, encryptField, maskSensitiveText, validatePasswordPolicy } from '../src/utils/crypto';
import { loginAgent } from './helpers';

describe('Enterprise Kontrak PBD — DB Logic, Security, API v2 & AI', () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('F63 & F70 & F163: Stored Functions MySQL menghitung durasi, kode valid, dan estimasi biaya secara akurat', async () => {
    const rows = await prisma.$queryRawUnsafe<
      Array<{ dur: string; validOk: number; validBad: number; cost: string }>
    >(`
      SELECT
        fn_calculate_trip_duration_hours('2026-12-20 07:00:00', '2026-12-20 15:30:00') AS dur,
        fn_is_valid_polinela_code('RSV-202612-001') AS validOk,
        fn_is_valid_polinela_code('!!') AS validBad,
        fn_estimate_trip_cost(8.00, 40) AS cost
    `);

    expect(Number(rows[0].dur)).toBe(8.5);
    expect(Number(rows[0].validOk)).toBe(1);
    expect(Number(rows[0].validBad)).toBe(0);
    expect(Number(rows[0].cost)).toBe(950000);
  });

  it('F47 & F111: SQL Views dashboard & utilisasi armada mengembalikan data terstruktur', async () => {
    const [tenantViews, fleetViews] = await Promise.all([
      prisma.$queryRawUnsafe<Array<Record<string, unknown>>>('SELECT * FROM vw_dashboard_tenant_summary'),
      prisma.$queryRawUnsafe<Array<Record<string, unknown>>>('SELECT * FROM vw_fleet_utilization_summary'),
    ]);
    expect(tenantViews.length).toBeGreaterThan(0);
    expect(fleetViews.length).toBeGreaterThan(0);
  });

  it('F12 & F142: Perlindungan SQL Injection menolak 5 payload berbahaya saat login', async () => {
    const payloads = [
      "' OR '1'='1",
      "superadmin@polinela.ac.id' -- ",
      "admin' UNION SELECT 1,2,3--",
      "'; DROP TABLE users; --",
      "1' OR 1=1#",
    ];
    for (const email of payloads) {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email, password: "' OR '1'='1" });
      expect([400, 401]).toContain(res.status);
    }
  });

  it('F04, F143, F150 & F125: Kebijakan kata sandi, enkripsi AES-256-GCM berversi, dan penyamaran PII', () => {
    expect(validatePasswordPolicy('12345678').valid).toBe(false);
    expect(validatePasswordPolicy('Polinela2026!').valid).toBe(true);

    const encV1 = encryptField('081271001122', 1);
    expect(encV1.startsWith('v1:')).toBe(true);
    expect(encV1).not.toContain('081271001122');
    expect(decryptField(encV1)).toBe('081271001122');

    const encV2 = encryptField('081271001122', 2);
    expect(encV2.startsWith('v2:')).toBe(true);
    expect(decryptField(encV2)).toBe('081271001122');

    const { masked } = maskSensitiveText('Hubungi budi@polinela.ac.id di 081271001122 NIP 199001012020031001');
    expect(masked).not.toContain('budi@polinela.ac.id');
    expect(masked).not.toContain('081271001122');
    expect(masked).not.toContain('199001012020031001');
  });

  it('F138, F139, F109, F119, F120: API v2, verifikasi hash-chain audit, AI assistant, dan blokir SQL berbahaya pada Text-to-SQL', async () => {
    const v2Health = await request(app).get('/api/v2/health');
    expect(v2Health.status).toBe(200);
    expect(v2Health.headers['x-api-version']).toBe('v2');

    const { agent, csrfToken } = await loginAgent('superadmin@polinela.ac.id');

    const chainRes = await agent.get('/api/v1/enterprise/audit/verify-chain');
    expect(chainRes.status).toBe(200);
    expect(chainRes.body.data.isIntact).toBe(true);

    const aiSafe = await agent
      .post('/api/v1/enterprise/ai/text-to-sql')
      .set('x-csrf-token', csrfToken)
      .send({ question: 'Tampilkan rekap pemakaian armada bus' });
    expect(aiSafe.status).toBe(200);
    expect(aiSafe.body.data.generatedSql).toContain('vw_fleet_utilization_summary');

    const aiBlocked = await agent
      .post('/api/v1/enterprise/ai/text-to-sql')
      .set('x-csrf-token', csrfToken)
      .send({ question: 'DROP TABLE reservations;' });
    expect(aiBlocked.status).toBe(403);
  });
});
