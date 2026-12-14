import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * F72 & F73: Pembangkit 50.000 baris data uji pada audit_logs + pengukuran EXPLAIN & waktu kueri.
 * Jalankan: npx tsx scripts/benchmark-50k.ts
 */
async function runBenchmark50k() {
  const target = 50000;
  const current = await prisma.auditLog.count();
  const toInsert = Math.max(0, target - current);

  if (toInsert > 0) {
    console.log(`Mengisi ${toInsert} baris data uji audit_logs agar mencapai ${target} baris...`);
    const batchSize = 2500;
    for (let offset = 0; offset < toInsert; offset += batchSize) {
      const size = Math.min(batchSize, toInsert - offset);
      const batch = Array.from({ length: size }, (_, i) => ({
        tenantId: ((offset + i) % 3) + 1,
        action: i % 2 === 0 ? 'BENCHMARK_READ' : 'BENCHMARK_CHECK',
        entityType: 'RESERVATION',
        entityId: String((offset + i) % 500 + 1),
        ipAddress: '127.0.0.1',
        userAgent: 'Benchmark50K/1.0',
      }));
      await prisma.auditLog.createMany({ data: batch });
    }
  }

  const totalAfter = await prisma.auditLog.count();
  console.log(`Total baris audit_logs saat ini: ${totalAfter}`);

  const t0 = Date.now();
  const explainIndexed = await prisma.$queryRawUnsafe<Array<Record<string, unknown>>>(
    `EXPLAIN SELECT id, action, created_at FROM audit_logs WHERE tenant_id = 1 ORDER BY created_at DESC LIMIT 20`
  );
  const indexedMs = Date.now() - t0;

  console.log('EXPLAIN (dengan indeks tenant_id, created_at):', explainIndexed);
  console.log(`Waktu eksekusi terindeks: ${indexedMs} ms`);
}

runBenchmark50k()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
