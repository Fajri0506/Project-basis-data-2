import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';
import {
  ActivityType,
  BusStatus,
  DriverStatus,
  MaintenanceStatus,
  MaintenanceType,
  NotificationType,
  ParticipantRole,
  PrismaClient,
  ReservationStatus,
  TenantStatus,
  TripStatus,
  UserRole,
} from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function addDays(base: Date, days: number, hour: number, minute = 0): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return d;
}

async function createSamplePdf(
  filePath: string,
  title: string,
  subtitle: string,
  bodyLines: string[]
): Promise<void> {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  await new Promise<void>((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    doc.fillColor('#065f46').fontSize(16).font('Helvetica-Bold').text('POLITEKNIK NEGERI LAMPUNG');
    doc
      .fillColor('#334155')
      .fontSize(10)
      .font('Helvetica')
      .text('Jl. Soekarno Hatta No. 10, Rajabasa, Bandar Lampung 35144');
    doc.moveDown(0.5);
    doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#059669').lineWidth(1.5).stroke();
    doc.moveDown(1);

    doc.fillColor('#0f172a').fontSize(13).font('Helvetica-Bold').text(title);
    doc.fillColor('#047857').fontSize(10).font('Helvetica-Bold').text(subtitle);
    doc.moveDown(1);

    doc.fillColor('#1e293b').fontSize(10.5).font('Helvetica');
    for (const line of bodyLines) {
      doc.text(line, { lineGap: 4 });
      doc.moveDown(0.4);
    }

    doc.moveDown(2);
    doc.text('Bandar Lampung, ' + new Date().toLocaleDateString('id-ID', { dateStyle: 'long' }), {
      align: 'right',
    });
    doc.moveDown(2.5);
    doc.font('Helvetica-Bold').text('Ketua Program Studi / Koordinator Lapangan', {
      align: 'right',
    });

    doc.end();
    stream.on('finish', resolve);
    stream.on('error', reject);
  });
}

export async function seedDatabase(): Promise<void> {
  console.log('Memulai inisialisasi database operasional BusTrip Polinela...');
  const passwordHash = await bcrypt.hash('Password123!', 10);

  // Bersihkan catatan lama bila pernah terisi format lama
  await prisma.reservation.deleteMany({
    where: { reservationCode: { startsWith: 'RSV-DUMMY-' } },
  });
  await prisma.notification.deleteMany({
    where: { referenceId: { startsWith: 'RSV-DUMMY-' } },
  });
  await prisma.maintenanceSchedule.deleteMany({
    where: { title: { contains: '(Dummy)' } },
  });

  // 1. Jurusan
  const deptTI = await prisma.department.upsert({
    where: { code: 'JTI' },
    update: {
      name: 'Jurusan Teknologi Informasi',
      description: 'Jurusan pengampu program studi bidang informatika, jaringan, dan rekayasa perangkat lunak.',
      isActive: true,
    },
    create: {
      code: 'JTI',
      name: 'Jurusan Teknologi Informasi',
      description: 'Jurusan pengampu program studi bidang informatika, jaringan, dan rekayasa perangkat lunak.',
      isActive: true,
    },
  });

  const deptBTP = await prisma.department.upsert({
    where: { code: 'JBTP' },
    update: {
      name: 'Jurusan Budidaya Tanaman Pangan',
      description: 'Jurusan pengampu program studi bidang hortikultura, agronomi, dan produksi tanaman.',
      isActive: true,
    },
    create: {
      code: 'JBTP',
      name: 'Jurusan Budidaya Tanaman Pangan',
      description: 'Jurusan pengampu program studi bidang hortikultura, agronomi, dan produksi tanaman.',
      isActive: true,
    },
  });

  const deptEB = await prisma.department.upsert({
    where: { code: 'JEB' },
    update: {
      name: 'Jurusan Ekonomi dan Bisnis',
      description: 'Jurusan pengampu program studi agribisnis, akuntansi, dan manajemen bisnis terapan.',
      isActive: true,
    },
    create: {
      code: 'JEB',
      name: 'Jurusan Ekonomi dan Bisnis',
      description: 'Jurusan pengampu program studi agribisnis, akuntansi, dan manajemen bisnis terapan.',
      isActive: true,
    },
  });

  await prisma.department.upsert({
    where: { code: 'JTP' },
    update: {
      name: 'Jurusan Teknologi Pertanian',
      description: 'Jurusan pengampu program studi teknologi pangan, mekanisasi, dan rekayasa sumber daya air.',
      isActive: true,
    },
    create: {
      code: 'JTP',
      name: 'Jurusan Teknologi Pertanian',
      description: 'Jurusan pengampu program studi teknologi pangan, mekanisasi, dan rekayasa sumber daya air.',
      isActive: true,
    },
  });

  // 2. Program Studi
  const prodiTRPL = await prisma.studyProgram.upsert({
    where: { code: 'TRPL' },
    update: {
      departmentId: deptTI.id,
      name: 'Teknologi Rekayasa Perangkat Lunak',
      degreeLevel: 'D4',
      accreditation: 'Baik Sekali',
      isActive: true,
    },
    create: {
      departmentId: deptTI.id,
      code: 'TRPL',
      name: 'Teknologi Rekayasa Perangkat Lunak',
      degreeLevel: 'D4',
      accreditation: 'Baik Sekali',
      isActive: true,
    },
  });

  const prodiHorti = await prisma.studyProgram.upsert({
    where: { code: 'HORTI' },
    update: {
      departmentId: deptBTP.id,
      name: 'Hortikultura',
      degreeLevel: 'D3',
      accreditation: 'Unggul',
      isActive: true,
    },
    create: {
      departmentId: deptBTP.id,
      code: 'HORTI',
      name: 'Hortikultura',
      degreeLevel: 'D3',
      accreditation: 'Unggul',
      isActive: true,
    },
  });

  const prodiAgribisnis = await prisma.studyProgram.upsert({
    where: { code: 'AGB' },
    update: {
      departmentId: deptEB.id,
      name: 'Agribisnis Pangan',
      degreeLevel: 'D4',
      accreditation: 'Baik Sekali',
      isActive: true,
    },
    create: {
      departmentId: deptEB.id,
      code: 'AGB',
      name: 'Agribisnis Pangan',
      degreeLevel: 'D4',
      accreditation: 'Baik Sekali',
      isActive: true,
    },
  });

  // 3. Tenants
  const tenantTRPL = await prisma.tenant.upsert({
    where: { code: 'TENANT-TRPL' },
    update: {
      name: 'Prodi D4 Teknologi Rekayasa Perangkat Lunak',
      contactEmail: 'trpl@polinela.ac.id',
      contactPhone: '0721-703995 ext. 210',
      address: 'Gedung Kuliah Terpadu Lt. 2, Kampus Politeknik Negeri Lampung',
      status: TenantStatus.ACTIVE,
    },
    create: {
      studyProgramId: prodiTRPL.id,
      code: 'TENANT-TRPL',
      name: 'Prodi D4 Teknologi Rekayasa Perangkat Lunak',
      slug: 'd4-trpl',
      contactEmail: 'trpl@polinela.ac.id',
      contactPhone: '0721-703995 ext. 210',
      address: 'Gedung Kuliah Terpadu Lt. 2, Kampus Politeknik Negeri Lampung',
      status: TenantStatus.ACTIVE,
      maxActiveReservations: 10,
    },
  });

  const tenantHorti = await prisma.tenant.upsert({
    where: { code: 'TENANT-HORTI' },
    update: {
      name: 'Prodi D3 Hortikultura',
      contactEmail: 'hortikultura@polinela.ac.id',
      contactPhone: '0721-703995 ext. 114',
      address: 'Gedung Jurusan Budidaya Tanaman Pangan, Kampus Politeknik Negeri Lampung',
      status: TenantStatus.ACTIVE,
    },
    create: {
      studyProgramId: prodiHorti.id,
      code: 'TENANT-HORTI',
      name: 'Prodi D3 Hortikultura',
      slug: 'd3-hortikultura',
      contactEmail: 'hortikultura@polinela.ac.id',
      contactPhone: '0721-703995 ext. 114',
      address: 'Gedung Jurusan Budidaya Tanaman Pangan, Kampus Politeknik Negeri Lampung',
      status: TenantStatus.ACTIVE,
      maxActiveReservations: 10,
    },
  });

  const tenantAgb = await prisma.tenant.upsert({
    where: { code: 'TENANT-AGB' },
    update: {
      name: 'Prodi D4 Agribisnis Pangan',
      contactEmail: 'agribisnis@polinela.ac.id',
      contactPhone: '0721-703995 ext. 308',
      address: 'Gedung Jurusan Ekonomi dan Bisnis, Kampus Politeknik Negeri Lampung',
      status: TenantStatus.ACTIVE,
    },
    create: {
      studyProgramId: prodiAgribisnis.id,
      code: 'TENANT-AGB',
      name: 'Prodi D4 Agribisnis Pangan',
      slug: 'd4-agribisnis',
      contactEmail: 'agribisnis@polinela.ac.id',
      contactPhone: '0721-703995 ext. 308',
      address: 'Gedung Jurusan Ekonomi dan Bisnis, Kampus Politeknik Negeri Lampung',
      status: TenantStatus.ACTIVE,
      maxActiveReservations: 10,
    },
  });

  // 4. Users
  const superAdmin = await prisma.user.upsert({
    where: { email: 'superadmin@polinela.ac.id' },
    update: {
      fullName: 'Dr. Ahmad Fauzi, S.Kom., M.T.',
      phone: '0811-7210-1001',
    },
    create: {
      role: UserRole.SUPER_ADMIN,
      fullName: 'Dr. Ahmad Fauzi, S.Kom., M.T.',
      email: 'superadmin@polinela.ac.id',
      nipNim: '198501012010011001',
      phone: '0811-7210-1001',
      passwordHash,
      isActive: true,
    },
  });

  const transportManager = await prisma.user.upsert({
    where: { email: 'transport@polinela.ac.id' },
    update: {
      fullName: 'Budi Santoso, S.T.',
      phone: '0811-7210-1002',
    },
    create: {
      role: UserRole.TRANSPORT_MANAGER,
      fullName: 'Budi Santoso, S.T.',
      email: 'transport@polinela.ac.id',
      nipNim: '198703122014021002',
      phone: '0811-7210-1002',
      passwordHash,
      isActive: true,
    },
  });

  const adminTrpl = await prisma.user.upsert({
    where: { email: 'admin.trpl@polinela.ac.id' },
    update: {
      fullName: 'Rina Marlina, S.Kom., M.T.I.',
      phone: '0812-7100-2201',
    },
    create: {
      tenantId: tenantTRPL.id,
      role: UserRole.PRODI_ADMIN,
      fullName: 'Rina Marlina, S.Kom., M.T.I.',
      email: 'admin.trpl@polinela.ac.id',
      nipNim: '199105152019032001',
      phone: '0812-7100-2201',
      passwordHash,
      isActive: true,
    },
  });

  const adminHorti = await prisma.user.upsert({
    where: { email: 'admin.horti@polinela.ac.id' },
    update: {
      fullName: 'Ir. Andi Prasetyo, M.P.',
      phone: '0812-7100-2202',
    },
    create: {
      tenantId: tenantHorti.id,
      role: UserRole.PRODI_ADMIN,
      fullName: 'Ir. Andi Prasetyo, M.P.',
      email: 'admin.horti@polinela.ac.id',
      nipNim: '199008202018031002',
      phone: '0812-7100-2202',
      passwordHash,
      isActive: true,
    },
  });

  const adminAgb = await prisma.user.upsert({
    where: { email: 'admin.agribisnis@polinela.ac.id' },
    update: {
      fullName: 'Dewi Anggraini, S.E., M.M.',
      phone: '0812-7100-2203',
    },
    create: {
      tenantId: tenantAgb.id,
      role: UserRole.PRODI_ADMIN,
      fullName: 'Dewi Anggraini, S.E., M.M.',
      email: 'admin.agribisnis@polinela.ac.id',
      nipNim: '199211052020032003',
      phone: '0812-7100-2203',
      passwordHash,
      isActive: true,
    },
  });

  // 5. 4 Sopir
  const driverSeedData = [
    {
      email: 'sopir1@polinela.ac.id',
      fullName: 'Hendra Wijaya',
      phone: '0813-7200-3101',
      employeeCode: 'DRV-001',
      licenseNumber: 'SIMB2-1409-88101',
      licenseType: 'B2 Umum',
      experienceYears: 9,
      status: DriverStatus.AVAILABLE,
    },
    {
      email: 'sopir2@polinela.ac.id',
      fullName: 'Slamet Riyadi',
      phone: '0813-7200-3102',
      employeeCode: 'DRV-002',
      licenseNumber: 'SIMB2-1409-88102',
      licenseType: 'B2 Umum',
      experienceYears: 7,
      status: DriverStatus.AVAILABLE,
    },
    {
      email: 'sopir3@polinela.ac.id',
      fullName: 'Agus Setiawan',
      phone: '0813-7200-3103',
      employeeCode: 'DRV-003',
      licenseNumber: 'SIMB1-1409-88103',
      licenseType: 'B1 Umum',
      experienceYears: 5,
      status: DriverStatus.AVAILABLE,
    },
    {
      email: 'sopir4@polinela.ac.id',
      fullName: 'Eko Purnomo',
      phone: '0813-7200-3104',
      employeeCode: 'DRV-004',
      licenseNumber: 'SIMB1-1409-88104',
      licenseType: 'B1 Umum',
      experienceYears: 4,
      status: DriverStatus.OFF_DUTY,
    },
  ];

  const drivers = [];
  for (const item of driverSeedData) {
    const driverUser = await prisma.user.upsert({
      where: { email: item.email },
      update: { fullName: item.fullName, phone: item.phone },
      create: {
        role: UserRole.DRIVER,
        fullName: item.fullName,
        email: item.email,
        phone: item.phone,
        passwordHash,
        isActive: true,
      },
    });

    const driver = await prisma.driver.upsert({
      where: { userId: driverUser.id },
      update: {
        licenseNumber: item.licenseNumber,
        licenseType: item.licenseType,
        experienceYears: item.experienceYears,
      },
      create: {
        userId: driverUser.id,
        employeeCode: item.employeeCode,
        licenseNumber: item.licenseNumber,
        licenseType: item.licenseType,
        licenseExpiry: addDays(new Date(), 540, 0, 0),
        status: item.status,
        experienceYears: item.experienceYears,
      },
    });

    drivers.push({ driver, user: driverUser });
  }

  // 6. 4 Armada Bus Kampus
  const bus1 = await prisma.bus.upsert({
    where: { code: 'BUS-01' },
    update: {
      plateNumber: 'BE 7011 PZ',
      name: 'Bus Polinela Eksekutif 01',
      photoUrl: '/images/buses/bus-01.jpg',
      notes: 'Armada utama kapasitas besar untuk kegiatan luar kota dan kunjungan industri.',
    },
    create: {
      code: 'BUS-01',
      plateNumber: 'BE 7011 PZ',
      name: 'Bus Polinela Eksekutif 01',
      brandModel: 'Mercedes-Benz OH 1526',
      capacity: 45,
      year: 2022,
      status: BusStatus.ACTIVE,
      photoUrl: '/images/buses/bus-01.jpg',
      facilities: ['AC Sentral', 'Audio/Video', 'Port Charger USB', 'Bagasi Luas', 'P3K & APAR'],
      lastOdometerKm: 42500,
      notes: 'Armada utama kapasitas besar untuk kegiatan luar kota dan kunjungan industri.',
    },
  });

  const bus2 = await prisma.bus.upsert({
    where: { code: 'BUS-02' },
    update: {
      plateNumber: 'BE 7012 PZ',
      name: 'Bus Polinela Eksekutif 02',
      photoUrl: '/images/buses/bus-02.jpg',
      notes: 'Armada reguler kegiatan field trip dan praktikum lintas kabupaten.',
    },
    create: {
      code: 'BUS-02',
      plateNumber: 'BE 7012 PZ',
      name: 'Bus Polinela Eksekutif 02',
      brandModel: 'Hino RK8 R260',
      capacity: 40,
      year: 2021,
      status: BusStatus.ACTIVE,
      photoUrl: '/images/buses/bus-02.jpg',
      facilities: ['AC Sentral', 'Mic Pemandu', 'Bagasi Luas', 'APAR & P3K'],
      lastOdometerKm: 58300,
      notes: 'Armada reguler kegiatan field trip dan praktikum lintas kabupaten.',
    },
  });

  const bus3 = await prisma.bus.upsert({
    where: { code: 'BUS-03' },
    update: {
      plateNumber: 'BE 7013 PZ',
      name: 'Medium Bus Polinela 03',
      photoUrl: '/images/buses/bus-03.jpg',
      notes: 'Armada medium untuk rombongan kelas kecil dan studi banding.',
    },
    create: {
      code: 'BUS-03',
      plateNumber: 'BE 7013 PZ',
      name: 'Medium Bus Polinela 03',
      brandModel: 'Isuzu ELF Giga NQR 71',
      capacity: 30,
      year: 2023,
      status: BusStatus.ACTIVE,
      photoUrl: '/images/buses/bus-03.jpg',
      facilities: ['AC', 'Audio', 'Bagasi Samping', 'P3K'],
      lastOdometerKm: 21400,
      notes: 'Armada medium untuk rombongan kelas kecil dan studi banding.',
    },
  });

  const bus4 = await prisma.bus.upsert({
    where: { code: 'BUS-04' },
    update: {
      plateNumber: 'BE 7014 PZ',
      name: 'Medium Bus Polinela 04',
      photoUrl: '/images/buses/bus-04.jpg',
      notes: 'Armada cadangan dalam jadwal servis berkala sistem pengereman.',
    },
    create: {
      code: 'BUS-04',
      plateNumber: 'BE 7014 PZ',
      name: 'Medium Bus Polinela 04',
      brandModel: 'Mitsubishi Fuso Canter Bus',
      capacity: 28,
      year: 2019,
      status: BusStatus.MAINTENANCE,
      photoUrl: '/images/buses/bus-04.jpg',
      facilities: ['AC', 'Audio', 'P3K'],
      lastOdometerKm: 81200,
      notes: 'Armada cadangan dalam jadwal servis berkala sistem pengereman.',
    },
  });

  // 7. System Settings
  const defaultSettings = [
    {
      settingKey: 'buffer_minutes_between_trips',
      settingValue: '60',
      valueType: 'number',
      description:
        'Jeda waktu minimum (menit) setelah jadwal kepulangan sebelum armada dapat digunakan kembali',
    },
    {
      settingKey: 'max_upload_size_mb',
      settingValue: '5',
      valueType: 'number',
      description: 'Batas maksimal ukuran file surat permohonan PDF (MB)',
    },
    {
      settingKey: 'allow_weekend_reservations',
      settingValue: 'true',
      valueType: 'boolean',
      description: 'Izinkan pengajuan reservasi bus pada hari Sabtu dan Minggu',
    },
    {
      settingKey: 'app_institution_name',
      settingValue: 'Politeknik Negeri Lampung',
      valueType: 'string',
      description: 'Nama institusi yang dicetak pada bukti reservasi & laporan resmi',
    },
  ];

  for (const s of defaultSettings) {
    await prisma.systemSetting.upsert({
      where: { settingKey: s.settingKey },
      update: { settingValue: s.settingValue, description: s.description },
      create: {
        ...s,
        updatedById: superAdmin.id,
      },
    });
  }

  // 8. Generate dokumen PDF nyata pada folder uploads/letters dan uploads/reports
  const uploadRoot = path.resolve(process.cwd(), process.env.UPLOAD_DIR || './uploads');
  const letter1 = path.join(uploadRoot, 'letters', 'surat-permohonan-rsv-202611-0001.pdf');
  const letter2 = path.join(uploadRoot, 'letters', 'surat-permohonan-rsv-202611-0002.pdf');
  const letter3 = path.join(uploadRoot, 'letters', 'surat-permohonan-rsv-202611-0003.pdf');
  const letter4 = path.join(uploadRoot, 'letters', 'surat-permohonan-rsv-202611-0004.pdf');
  const letter5 = path.join(uploadRoot, 'letters', 'surat-permohonan-rsv-202611-0005.pdf');
  const report1 = path.join(uploadRoot, 'reports', 'laporan-kegiatan-rsv-202611-0001.pdf');

  await Promise.all([
    createSamplePdf(
      letter1,
      'SURAT PERMOHONAN PEMINJAMAN BUS KAMPUS',
      'Nomor: 101/PL15.JTI.TRPL/KP/2026',
      [
        'Yth. Kepala Unit Transportasi Politeknik Negeri Lampung',
        'Dengan hormat, dalam rangka pelaksanaan Kunjungan Industri Mata Kuliah Cloud & DevOps pada Program Studi D4 Teknologi Rekayasa Perangkat Lunak, kami mengajukan permohonan peminjaman 1 unit Bus Kampus.',
        'Tujuan: Kawasan Bisnis & Teknologi Teluk Betung, Bandar Lampung',
        'Jumlah Peserta: 38 Mahasiswa & Dosen Pembimbing',
        'Penanggung Jawab: Rina Marlina, S.Kom., M.T.I. (0812-7100-2201)',
      ]
    ),
    createSamplePdf(
      letter2,
      'SURAT PERMOHONAN PEMINJAMAN BUS KAMPUS',
      'Nomor: 114/PL15.JTI.TRPL/KP/2026',
      [
        'Yth. Kepala Unit Transportasi Politeknik Negeri Lampung',
        'Sehubungan dengan kegiatan Field Trip Infrastruktur Jaringan & Pusat Data Provinsi Lampung, Program Studi D4 TRPL memohon izin penggunaan bus kampus.',
        'Tujuan: UPTD Pusat Data Provinsi Lampung & Lab Jaringan ITERA',
        'Jumlah Peserta: 35 Orang',
      ]
    ),
    createSamplePdf(
      letter3,
      'SURAT PERMOHONAN PEMINJAMAN BUS KAMPUS',
      'Nomor: 089/PL15.JBTP.HORTI/KP/2026',
      [
        'Yth. Kepala Unit Transportasi Politeknik Negeri Lampung',
        'Program Studi D3 Hortikultura bermaksud melaksanakan Praktik Lapangan Budidaya Buah Tropis di Kabupaten Lampung Timur.',
        'Tujuan: Sentra Agrowisata Hortikultura Lampung Timur',
        'Jumlah Peserta: 42 Mahasiswa & Dosen Pembimbing',
      ]
    ),
    createSamplePdf(
      letter4,
      'SURAT PERMOHONAN PEMINJAMAN BUS KAMPUS',
      'Nomor: 067/PL15.JEB.AGB/KP/2026',
      [
        'Yth. Kepala Unit Transportasi Politeknik Negeri Lampung',
        'Program Studi D4 Agribisnis Pangan mengajukan permohonan penggunaan bus kampus untuk kegiatan Studi Banding Koperasi Agroindustri di Kabupaten Pringsewu.',
        'Jumlah Peserta: 26 Orang',
      ]
    ),
    createSamplePdf(
      letter5,
      'SURAT PERMOHONAN PEMINJAMAN BUS KAMPUS',
      'Nomor: 122/PL15.JTI.TRPL/KP/2026',
      [
        'Yth. Kepala Unit Transportasi Politeknik Negeri Lampung',
        'Program Studi D4 TRPL mengajukan reservasi bus untuk Field Trip Pengujian Sistem Smart Farming & IoT di Kabupaten Pesawaran.',
        'Jumlah Peserta: 40 Orang',
      ]
    ),
    createSamplePdf(
      report1,
      'LAPORAN PELAKSANAAN KEGIATAN FIELD TRIP',
      'Kode Reservasi: RSV-202611-0001 — Prodi D4 TRPL',
      [
        'Kegiatan Kunjungan Industri ke Software House & Data Center Teluk Betung Bandar Lampung telah terlaksana dengan lancar.',
        'Seluruh 38 peserta berangkat tepat waktu pada pukul 07.30 WIB dan kembali ke kampus Polinela pada pukul 16.20 WIB dengan armada BUS-01.',
        'Hasil observasi industri telah didokumentasikan mahasiswa sebagai bahan penyusunan proyek mata kuliah semester 5.',
      ]
    ),
  ]);

  // 9. Jadwal Perawatan Bus
  const existingMaintCount = await prisma.maintenanceSchedule.count();
  if (existingMaintCount === 0) {
    const now = new Date();
    await prisma.maintenanceSchedule.create({
      data: {
        busId: bus4.id,
        title: 'Servis Berkala Rem & Penggantian Oli Mesin',
        maintenanceType: MaintenanceType.ROUTINE_SERVICE,
        description: 'Pemeriksaan sistem pengereman, filter solar, dan balancing roda.',
        startTime: addDays(now, 1, 8, 0),
        endTime: addDays(now, 1, 17, 0),
        status: MaintenanceStatus.SCHEDULED,
        cost: 3500000,
        vendorName: 'Bengkel Resmi Mitra Lampung',
        createdById: transportManager.id,
      },
    });
  }

  // 10. Data Reservasi Operasional
  const existingResCount = await prisma.reservation.count();
  if (existingResCount === 0) {
    const now = new Date();

    // 1. COMPLETED (TRPL)
    const resCompleted = await prisma.reservation.create({
      data: {
        reservationCode: 'RSV-202611-0001',
        tenantId: tenantTRPL.id,
        requesterId: adminTrpl.id,
        preferredBusId: bus1.id,
        activityName: 'Kunjungan Industri Software House & Cloud Center Bandar Lampung',
        activityType: ActivityType.KUNJUNGAN_INDUSTRI,
        picName: 'Rina Marlina, S.Kom., M.T.I.',
        picPhone: '0812-7100-2201',
        destination: 'Kawasan Bisnis & Teknologi Teluk Betung, Bandar Lampung',
        departurePoint: 'Lapangan Parkir Gedung A Polinela',
        departureTime: addDays(now, -5, 7, 30),
        returnTime: addDays(now, -5, 16, 30),
        participantCount: 38,
        description: 'Kunjungan pengenalan arsitektur cloud dan DevOps mahasiswa semester 5.',
        requestLetterUrl: '/uploads/letters/surat-permohonan-rsv-202611-0001.pdf',
        status: ReservationStatus.COMPLETED,
        approvedById: transportManager.id,
        approvedAt: addDays(now, -8, 10, 0),
        activityReportSummary:
          'Kegiatan kunjungan industri berjalan lancar dengan 38 peserta tepat waktu sesuai jadwal.',
        activityReportUrl: '/uploads/reports/laporan-kegiatan-rsv-202611-0001.pdf',
      },
    });

    const rb1 = await prisma.reservationBus.create({
      data: {
        reservationId: resCompleted.id,
        busId: bus1.id,
        driverId: drivers[0].driver.id,
        assignedById: transportManager.id,
        effectiveStart: resCompleted.departureTime,
        effectiveEnd: new Date(resCompleted.returnTime.getTime() + 60 * 60_000),
        driverConfirmed: true,
        driverConfirmedAt: addDays(now, -7, 9, 0),
        checklistPassed: true,
        checklistData: {
          tiresOk: true,
          brakesOk: true,
          lightsOk: true,
          acOk: true,
          fuelLevel: 'Penuh',
          documentsOk: true,
          safetyKitOk: true,
        },
        checklistNotes: 'Kondisi kendaraan prima dan surat jalan lengkap.',
      },
    });

    await prisma.tripLog.create({
      data: {
        reservationId: resCompleted.id,
        reservationBusId: rb1.id,
        busId: bus1.id,
        driverId: drivers[0].driver.id,
        status: TripStatus.COMPLETED,
        departedAt: addDays(now, -5, 7, 35),
        arrivedAt: addDays(now, -5, 16, 20),
        startOdometerKm: 42430,
        endOdometerKm: 42500,
        fuelLiters: 25,
        driverNotes: 'Lalu lintas lancar, perjalanan selesai tanpa kendala.',
        weatherCondition: 'Cerah',
      },
    });

    await prisma.reservationParticipant.createMany({
      data: [
        {
          tenantId: tenantTRPL.id,
          reservationId: resCompleted.id,
          fullName: 'Rina Marlina, S.Kom., M.T.I.',
          identifierNumber: '199105152019032001',
          participantRole: ParticipantRole.DOSEN_PEMBIMBING,
          phone: '0812-7100-2201',
        },
        {
          tenantId: tenantTRPL.id,
          reservationId: resCompleted.id,
          fullName: 'Dimas Pratama',
          identifierNumber: '22753001',
          participantRole: ParticipantRole.MAHASISWA,
          phone: '0852-1111-2201',
        },
        {
          tenantId: tenantTRPL.id,
          reservationId: resCompleted.id,
          fullName: 'Siti Nurhaliza',
          identifierNumber: '22753002',
          participantRole: ParticipantRole.MAHASISWA,
          phone: '0852-1111-2202',
        },
      ],
    });

    // 2. APPROVED (TRPL)
    const resApprovedTrpl = await prisma.reservation.create({
      data: {
        reservationCode: 'RSV-202611-0002',
        tenantId: tenantTRPL.id,
        requesterId: adminTrpl.id,
        preferredBusId: bus2.id,
        activityName: 'Field Trip Infrastruktur Jaringan & Data Center Lampung',
        activityType: ActivityType.FIELD_TRIP,
        picName: 'Rina Marlina, S.Kom., M.T.I.',
        picPhone: '0812-7100-2201',
        destination: 'UPTD Pusat Data Provinsi Lampung & Lab Jaringan ITERA',
        departurePoint: 'Gerbang Utama Polinela',
        departureTime: addDays(now, 3, 8, 0),
        returnTime: addDays(now, 3, 16, 0),
        participantCount: 35,
        description: 'Observasi langsung manajemen server rack dan pendingin data center.',
        requestLetterUrl: '/uploads/letters/surat-permohonan-rsv-202611-0002.pdf',
        status: ReservationStatus.APPROVED,
        approvedById: transportManager.id,
        approvedAt: now,
      },
    });

    const rb2 = await prisma.reservationBus.create({
      data: {
        reservationId: resApprovedTrpl.id,
        busId: bus2.id,
        driverId: drivers[1].driver.id,
        assignedById: transportManager.id,
        effectiveStart: resApprovedTrpl.departureTime,
        effectiveEnd: new Date(resApprovedTrpl.returnTime.getTime() + 60 * 60_000),
        driverConfirmed: true,
        driverConfirmedAt: now,
      },
    });

    await prisma.tripLog.create({
      data: {
        reservationId: resApprovedTrpl.id,
        reservationBusId: rb2.id,
        busId: bus2.id,
        driverId: drivers[1].driver.id,
        status: TripStatus.READY,
      },
    });

    await prisma.reservationParticipant.createMany({
      data: [
        {
          tenantId: tenantTRPL.id,
          reservationId: resApprovedTrpl.id,
          fullName: 'Bagas Saputra',
          identifierNumber: '22753015',
          participantRole: ParticipantRole.MAHASISWA,
        },
        {
          tenantId: tenantTRPL.id,
          reservationId: resApprovedTrpl.id,
          fullName: 'Nadia Kusuma',
          identifierNumber: '22753016',
          participantRole: ParticipantRole.MAHASISWA,
        },
      ],
    });

    // 3. APPROVED (Hortikultura)
    const resApprovedHorti = await prisma.reservation.create({
      data: {
        reservationCode: 'RSV-202611-0003',
        tenantId: tenantHorti.id,
        requesterId: adminHorti.id,
        preferredBusId: bus1.id,
        activityName: 'Praktik Lapangan Kebun Buah Tropis Lampung Timur',
        activityType: ActivityType.PRAKTIK_LAPANGAN,
        picName: 'Ir. Andi Prasetyo, M.P.',
        picPhone: '0812-7100-2202',
        destination: 'Sentra Agrowisata Hortikultura Lampung Timur',
        departurePoint: 'Area Greenhouse Jurusan BTP Polinela',
        departureTime: addDays(now, 5, 7, 0),
        returnTime: addDays(now, 5, 17, 0),
        participantCount: 42,
        description: 'Praktik okulasi dan pengendalian hama terpadu pada komoditas buah tropis.',
        requestLetterUrl: '/uploads/letters/surat-permohonan-rsv-202611-0003.pdf',
        status: ReservationStatus.APPROVED,
        approvedById: transportManager.id,
        approvedAt: now,
      },
    });

    const rb3 = await prisma.reservationBus.create({
      data: {
        reservationId: resApprovedHorti.id,
        busId: bus1.id,
        driverId: drivers[0].driver.id,
        assignedById: transportManager.id,
        effectiveStart: resApprovedHorti.departureTime,
        effectiveEnd: new Date(resApprovedHorti.returnTime.getTime() + 60 * 60_000),
      },
    });

    await prisma.tripLog.create({
      data: {
        reservationId: resApprovedHorti.id,
        reservationBusId: rb3.id,
        busId: bus1.id,
        driverId: drivers[0].driver.id,
        status: TripStatus.ASSIGNED,
      },
    });

    // 4. PENDING (Agribisnis)
    await prisma.reservation.create({
      data: {
        reservationCode: 'RSV-202611-0004',
        tenantId: tenantAgb.id,
        requesterId: adminAgb.id,
        preferredBusId: bus3.id,
        activityName: 'Studi Banding Koperasi Agroindustri Kabupaten Pringsewu',
        activityType: ActivityType.STUDI_BANDING,
        picName: 'Dewi Anggraini, S.E., M.M.',
        picPhone: '0812-7100-2203',
        destination: 'Sentra Agroindustri Kabupaten Pringsewu',
        departurePoint: 'Parkir Timur Polinela',
        departureTime: addDays(now, 7, 8, 0),
        returnTime: addDays(now, 7, 15, 30),
        participantCount: 26,
        description: 'Studi rantai pasok produk olahan pangan dan manajemen kemitraan petani.',
        requestLetterUrl: '/uploads/letters/surat-permohonan-rsv-202611-0004.pdf',
        status: ReservationStatus.PENDING,
      },
    });

    // 5. PENDING (TRPL)
    await prisma.reservation.create({
      data: {
        reservationCode: 'RSV-202611-0005',
        tenantId: tenantTRPL.id,
        requesterId: adminTrpl.id,
        preferredBusId: bus1.id,
        activityName: 'Field Trip Smart Farming & IoT Kabupaten Pesawaran',
        activityType: ActivityType.FIELD_TRIP,
        picName: 'Rina Marlina, S.Kom., M.T.I.',
        picPhone: '0812-7100-2201',
        destination: 'Lahan Riset Sensor Pertanian Pesawaran',
        departurePoint: 'Gedung Kuliah Terpadu Polinela',
        departureTime: addDays(now, 8, 7, 30),
        returnTime: addDays(now, 8, 16, 30),
        participantCount: 40,
        description: 'Pengujian lapangan sistem telemetri kelembapan tanah berbasis LoRaWAN.',
        requestLetterUrl: '/uploads/letters/surat-permohonan-rsv-202611-0005.pdf',
        status: ReservationStatus.PENDING,
      },
    });

    // 6. REJECTED (Hortikultura)
    await prisma.reservation.create({
      data: {
        reservationCode: 'RSV-202611-0006',
        tenantId: tenantHorti.id,
        requesterId: adminHorti.id,
        activityName: 'Kunjungan Kebun Pembibitan Kabupaten Tanggamus',
        activityType: ActivityType.KUNJUNGAN_INDUSTRI,
        picName: 'Ir. Andi Prasetyo, M.P.',
        picPhone: '0812-7100-2202',
        destination: 'Balai Benih Hortikultura Tanggamus',
        departurePoint: 'Parkir Gedung BTP Polinela',
        departureTime: addDays(now, 1, 8, 0),
        returnTime: addDays(now, 1, 17, 0),
        participantCount: 25,
        description: 'Observasi kultur jaringan tanaman hias dan perbanyakan vegetatif.',
        status: ReservationStatus.REJECTED,
        approvedById: transportManager.id,
        rejectionReason:
          'Jadwal pengajuan terlalu berdekatan dengan jadwal servis berkala armada medium bus.',
      },
    });

    // 11. Notifications & Audit Log
    await prisma.notification.createMany({
      data: [
        {
          userId: transportManager.id,
          type: NotificationType.RESERVATION_CREATED,
          title: 'Pengajuan Reservasi Baru',
          message:
            'Prodi D4 Agribisnis Pangan mengajukan reservasi RSV-202611-0004 untuk Studi Banding.',
          referenceId: 'RSV-202611-0004',
        },
        {
          userId: adminTrpl.id,
          tenantId: tenantTRPL.id,
          type: NotificationType.RESERVATION_APPROVED,
          title: 'Reservasi Disetujui',
          message:
            'Reservasi RSV-202611-0002 telah disetujui dengan armada Bus Polinela Eksekutif 02.',
          referenceId: 'RSV-202611-0002',
        },
        {
          userId: drivers[1].user.id,
          type: NotificationType.DRIVER_ASSIGNED,
          title: 'Penugasan Perjalanan Baru',
          message:
            'Anda ditugaskan mengoperasikan BUS-02 untuk kegiatan Field Trip Prodi D4 TRPL (RSV-202611-0002).',
          referenceId: 'RSV-202611-0002',
        },
      ],
    });

    await prisma.auditLog.create({
      data: {
        userId: superAdmin.id,
        action: 'SYSTEM_INITIALIZED',
        entityType: 'SYSTEM',
        entityId: 'INIT',
        newValues: {
          note: 'Inisialisasi data operasional awal BusTrip Polinela',
        },
      },
    });
  }

  console.log('Inisialisasi data operasional BusTrip Polinela selesai.');
}

if (require.main === module) {
  seedDatabase()
    .catch((err) => {
      console.error('Error seeding database:', err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
