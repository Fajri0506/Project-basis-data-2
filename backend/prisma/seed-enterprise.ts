import { PrismaClient } from '@prisma/client';
import { encryptField } from '../src/utils/crypto';

const prisma = new PrismaClient();

async function seedEnterprise() {
  console.log('Menyemai data Enterprise Kontrak PBD...');

  // 1. Dynamic Roles with Hierarchy Inheritance (F13 & F17)
  const roleDriver = await prisma.roleDefinition.upsert({
    where: { code: 'DRIVER' },
    update: {},
    create: {
      code: 'DRIVER',
      name: 'Sopir Armada',
      description: 'Melihat jadwal tugas, mengisi checklist kendaraan, dan melaporkan perjalanan.',
      isSystem: true,
    },
  });

  const roleProdi = await prisma.roleDefinition.upsert({
    where: { code: 'PRODI_ADMIN' },
    update: {},
    create: {
      code: 'PRODI_ADMIN',
      name: 'Admin Program Studi',
      description: 'Mengelola pengajuan reservasi bus dan daftar peserta khusus tenant program studi.',
      isSystem: true,
    },
  });

  const roleTransport = await prisma.roleDefinition.upsert({
    where: { code: 'TRANSPORT_MANAGER' },
    update: { parentRoleId: roleDriver.id },
    create: {
      code: 'TRANSPORT_MANAGER',
      name: 'Pengelola Transportasi',
      description: 'Mengelola armada, sopir, perawatan, dan menyetujui/menolak reservasi seluruh prodi.',
      parentRoleId: roleDriver.id,
      isSystem: true,
    },
  });

  const roleSuper = await prisma.roleDefinition.upsert({
    where: { code: 'SUPER_ADMIN' },
    update: { parentRoleId: roleTransport.id },
    create: {
      code: 'SUPER_ADMIN',
      name: 'Super Admin Global',
      description: 'Administrator utama yang mewarisi hak pengelola dan mengelola seluruh tenant & keamanan.',
      parentRoleId: roleTransport.id,
      isSystem: true,
    },
  });

  // 2. Permissions Catalog (F13)
  const perms = [
    { code: 'reservations.read', module: 'RESERVATION', name: 'Lihat Reservasi' },
    { code: 'reservations.create', module: 'RESERVATION', name: 'Ajukan Reservasi' },
    { code: 'reservations.approve', module: 'RESERVATION', name: 'Setujui/Tolak Reservasi' },
    { code: 'buses.manage', module: 'FLEET', name: 'Kelola Armada Bus' },
    { code: 'trips.operate', module: 'TRIP', name: 'Operasional Perjalanan Sopir' },
    { code: 'reports.export', module: 'REPORT', name: 'Ekspor Laporan PDF/Excel' },
    { code: 'audit.verify', module: 'AUDIT', name: 'Verifikasi Rantai Hash Audit' },
    { code: 'rbac.manage', module: 'SECURITY', name: 'Kelola Peran & Izin Dinamis' },
    { code: 'ai.use', module: 'AI', name: 'Gunakan Asisten AI & Analitik' },
  ];

  const permMap: Record<string, number> = {};
  for (const p of perms) {
    const row = await prisma.permission.upsert({
      where: { code: p.code },
      update: { name: p.name, module: p.module },
      create: p,
    });
    permMap[p.code] = row.id;
  }

  const grants: Array<[number, string[]]> = [
    [roleDriver.id, ['trips.operate']],
    [roleProdi.id, ['reservations.read', 'reservations.create', 'reports.export', 'ai.use']],
    [roleTransport.id, ['reservations.read', 'reservations.approve', 'buses.manage', 'reports.export', 'ai.use']],
    [roleSuper.id, ['audit.verify', 'rbac.manage']],
  ];

  for (const [roleId, codes] of grants) {
    for (const c of codes) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId, permissionId: permMap[c] } },
        update: {},
        create: { roleId, permissionId: permMap[c] },
      });
    }
  }

  // 3. Reference Lookups (F29)
  const lookups = [
    { category: 'ACTIVITY_TYPE', code: 'FIELD_TRIP', label: 'Field Trip', sortOrder: 1 },
    { category: 'ACTIVITY_TYPE', code: 'KUNJUNGAN_INDUSTRI', label: 'Kunjungan Industri', sortOrder: 2 },
    { category: 'ACTIVITY_TYPE', code: 'PRAKTIK_LAPANGAN', label: 'Praktik Lapangan', sortOrder: 3 },
    { category: 'ACTIVITY_TYPE', code: 'STUDI_BANDING', label: 'Studi Banding', sortOrder: 4 },
    { category: 'RESERVATION_STATUS', code: 'PENDING', label: 'Menunggu Persetujuan', sortOrder: 1 },
    { category: 'RESERVATION_STATUS', code: 'APPROVED', label: 'Disetujui', sortOrder: 2 },
    { category: 'RESERVATION_STATUS', code: 'ON_TRIP', label: 'Sedang Perjalanan', sortOrder: 3 },
    { category: 'RESERVATION_STATUS', code: 'COMPLETED', label: 'Selesai', sortOrder: 4 },
    { category: 'RESERVATION_STATUS', code: 'REJECTED', label: 'Ditolak', sortOrder: 5 },
    { category: 'RESERVATION_STATUS', code: 'CANCELLED', label: 'Dibatalkan', sortOrder: 6 },
  ];
  for (const l of lookups) {
    await prisma.referenceLookup.upsert({
      where: { category_code: { category: l.category, code: l.code } },
      update: { label: l.label },
      create: l,
    });
  }

  // 4. UI Translations ID & EN (F158)
  const translations = [
    ['app.title', 'id', 'BusTrip Polinela'],
    ['app.title', 'en', 'BusTrip Polinela'],
    ['nav.dashboard', 'id', 'Dashboard'],
    ['nav.dashboard', 'en', 'Dashboard'],
    ['nav.enterprise', 'id', 'Pusat Enterprise & AI'],
    ['nav.enterprise', 'en', 'Enterprise & AI Hub'],
    ['nav.security', 'id', 'Keamanan & Sesi Akun'],
    ['nav.security', 'en', 'Account Security & Sessions'],
    ['btn.logout', 'id', 'Keluar'],
    ['btn.logout', 'en', 'Sign Out'],
    ['btn.create_reservation', 'id', 'Ajukan Reservasi'],
    ['btn.create_reservation', 'en', 'New Reservation'],
  ];
  for (const [translationKey, locale, value] of translations) {
    await prisma.uiTranslation.upsert({
      where: { translationKey_locale: { translationKey, locale } },
      update: { value },
      create: { translationKey, locale, value },
    });
  }

  // 5. Enkripsi kolom PII untuk pengguna yang ada (F143)
  const users = await prisma.user.findMany({ where: { deletedAt: null } });
  for (const u of users) {
    if ((u.phone && !u.encryptedPhone) || (u.nipNim && !u.encryptedNipNim)) {
      await prisma.user.update({
        where: { id: u.id },
        data: {
          encryptedPhone: u.phone ? encryptField(u.phone, 1) : null,
          encryptedNipNim: u.nipNim ? encryptField(u.nipNim, 1) : null,
          encryptionKeyVersion: 1,
          emailVerifiedAt: u.emailVerifiedAt || new Date(),
          privacyAcceptedAt: u.privacyAcceptedAt || new Date(),
          privacyPolicyVersion: u.privacyPolicyVersion || 'v1.0-2026',
        },
      });
    }
  }

  console.log('Seed data Enterprise Kontrak PBD selesai!');
}

seedEnterprise()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
