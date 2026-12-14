# Product Requirements Document (PRD)
## BusTrip Polinela — Sistem Informasi Reservasi Bus untuk Kegiatan Field Trip Program Studi Berbasis Web dengan Arsitektur Multi-Tenant di Politeknik Negeri Lampung

---

## 1. Informasi Dokumen

| Atribut | Keterangan |
|---|---|
| Nama Aplikasi | **BusTrip Polinela** |
| Judul Akademik | Sistem Informasi Reservasi Bus untuk Kegiatan Field Trip Program Studi Berbasis Web dengan Arsitektur Multi-Tenant di Politeknik Negeri Lampung |
| Arsitektur Multi-Tenant | Shared Database, Shared Schema dengan `tenant_id` |
| Target Platform | Web Application (Desktop, Tablet, Mobile Responsive) |
| Bahasa Antarmuka | Bahasa Indonesia |
| Catatan Data | Seluruh data contoh pada seed adalah **data dummy akademik**, bukan data resmi Politeknik Negeri Lampung |

---

## 2. Latar Belakang & Permasalahan

Politeknik Negeri Lampung (Polinela) menyelenggarakan berbagai kegiatan akademik luar kampus pada tingkat program studi, antara lain:
- Field trip
- Kunjungan industri
- Praktik lapangan
- Studi banding
- Kegiatan akademik lainnya

Permasalahan operasional yang diselesaikan oleh BusTrip Polinela:
1. Proses pemesanan bus kampus yang sebelumnya manual dan tersebar melalui komunikasi pesan/surat fisik sulit dilacak.
2. Program studi mengalami kesulitan mengetahui ketersediaan armada bus kampus secara real-time.
3. Potensi terjadinya jadwal ganda (double booking) atau bentrok jadwal antara dua kegiatan akademik maupun jadwal pemeliharaan bus.
4. Riwayat perjalanan, kilometer kendaraan, kendala di lapangan, dan daftar peserta kegiatan tidak terdokumentasi secara terpusat.
5. Proses persetujuan peminjaman armada memerlukan alur verifikasi terstruktur antara pengaju (Program Studi) dan Pengelola Transportasi.
6. Pengelola Transportasi dan pimpinan kampus membutuhkan laporan penggunaan armada yang dapat difilter dan diekspor ke format PDF dan Excel.

---

## 3. Arsitektur Multi-Tenant

BusTrip Polinela menerapkan model **Shared Database, Shared Schema dengan `tenant_id`**:
- Setiap **Program Studi** yang di-onboarding ke sistem merepresentasikan satu **Tenant**.
- Seluruh tenant berbagi satu basis data MySQL (`bustrip_polinela`) dan satu aplikasi web yang sama.
- Entitas privat milik tenant (`users` prodi, `reservations`, `reservation_participants`, `notifications` prodi, `audit_logs` tenant) terikat oleh kolom `tenant_id`.
- **Armada bus (`buses`), data sopir (`drivers`), jadwal perawatan (`maintenance_schedules`), dan log perjalanan (`trip_logs`)** merupakan *shared operational resources* yang dikelola secara terpusat oleh unit transportasi.
- **Tenant Isolation Backend**:
  - Setiap token autentikasi (JWT dalam HTTP-only cookie) memuat `userId`, `role`, dan `tenantId`.
  - Middleware backend mengekstrak `tenantId` langsung dari token sesi terverifikasi — **bukan** dari parameter query atau request body klien.
  - Pengguna `PRODI_ADMIN` dilarang keras membaca, mengubah, menghapus, atau membuat data untuk `tenant_id` milik program studi lain.
  - Pada **Kalender Bersama**, reservasi milik tenant lain hanya ditampilkan sebagai *slot ketidaktersediaan anonim* ("Slot Armada Terpakai") tanpa mengekspos nama kegiatan, nama peserta, kontak penanggung jawab, atau surat permohonan.

---

## 4. Aktor, Role, dan Matriks Hak Akses

| Role | Kode Role | Cakupan Akses | Tanggung Jawab Utama |
|---|---|---|---|
| **Super Admin** | `SUPER_ADMIN` | Global (Lintas Tenant) | Mengelola jurusan, program studi, onboarding & aktivasi/nonaktivasi tenant, manajemen seluruh akun pengguna, monitoring reservasi global, audit log sistem, pengaturan global, dan ekspor laporan global. |
| **Admin Program Studi** | `PRODI_ADMIN` | Terbatas pada `tenant_id` sendiri | Melihat kalender ketersediaan bus, mengajukan reservasi field trip, mengunggah surat permohonan PDF, mengelola daftar peserta, merevisi/membatalkan pengajuan, mengunduh bukti reservasi, membuat laporan kegiatan, dan ekspor laporan tenant. |
| **Pengelola Transportasi** | `TRANSPORT_MANAGER` | Operasional Lintas Tenant | CRUD armada bus dan sopir, mengelola jadwal perawatan bus, memproses persetujuan atau penolakan reservasi, menetapkan satu atau lebih bus beserta sopir melalui mekanisme anti-bentrok, memantau keberangkatan/kepulangan, serta ekspor laporan operasional armada. |
| **Sopir** | `DRIVER` | Hanya tugas milik sendiri | Melihat jadwal tugas perjalanan yang ditugaskan kepadanya, konfirmasi kesiapan, mengisi checklist kendaraan pra-perjalanan, mencatat status berangkat & kilometer awal, mencatat status selesai & kilometer akhir, serta melaporkan kendala kendaraan. |

---

## 5. Use Case Utama per Role

### 5.1 Use Case Super Admin
- **UC-SA-01**: Login & Logout dengan proteksi sesi HTTP-only Cookie dan CSRF.
- **UC-SA-02**: Melihat Dashboard Statistik Global (total tenant, armada, reservasi total/aktif/selesai, grafik penggunaan bus).
- **UC-SA-03**: CRUD Data Jurusan (`departments`) dan Program Studi (`study_programs`).
- **UC-SA-04**: Onboarding Tenant baru (membuat tenant beserta akun Admin Prodi awal) serta mengaktifkan/menonaktifkan status tenant.
- **UC-SA-05**: CRUD seluruh akun pengguna (`users`) termasuk reset status aktif.
- **UC-SA-06**: Melihat seluruh reservasi lintas program studi dan mengakses laporan & ekspor PDF/Excel global.
- **UC-SA-07**: Melihat Audit Log aktivitas penting sistem serta mengelola Pengaturan Sistem (seperti buffer waktu antarperjalanan dan batas ukuran unggahan).

### 5.2 Use Case Admin Program Studi
- **UC-AP-01**: Melihat Dashboard khusus program studi (total pengajuan, menunggu persetujuan, disetujui, ditolak, jadwal mendatang).
- **UC-AP-02**: Melihat Kalender Ketersediaan Bus (tampilan bulanan, mingguan, harian) dengan perlindungan privasi antartenant.
- **UC-AP-03**: Mengajukan Reservasi Bus baru (kegiatan, jenis kegiatan, PIC, kontak, titik keberangkatan, tujuan, waktu berangkat & pulang, jumlah peserta, preferensi armada, unggah surat permohonan PDF).
- **UC-AP-04**: Mengelola Daftar Peserta (`reservation_participants`) untuk setiap reservasi milik tenant-nya.
- **UC-AP-05**: Merevisi dan mengajukan ulang reservasi yang berstatus `PENDING` atau `REJECTED`, atau membatalkan reservasi sesuai aturan.
- **UC-AP-06**: Mengunduh Bukti Reservasi resmi format PDF setelah reservasi disetujui (`APPROVED`).
- **UC-AP-07**: Mengisi ringkasan & mengunggah laporan kegiatan setelah perjalanan selesai (`COMPLETED`), serta mengekspor laporan reservasi khusus program studinya.

### 5.3 Use Case Pengelola Transportasi
- **UC-PT-01**: Melihat Dashboard Operasional Transportasi (armada tersedia, armada sedang digunakan secara dinamis, armada dalam perawatan, pengajuan menunggu keputusan).
- **UC-PT-02**: CRUD Armada Bus (`buses`) dengan perhitungan status operasional dinamis (`SEDANG_DIGUNAKAN` dihitung dari perjalanan aktif pada waktu berjalan).
- **UC-PT-03**: CRUD Data Sopir (`drivers`) dan jadwal perawatan (`maintenance_schedules`).
- **UC-PT-04**: Meninjau pengajuan masuk dan menyetujui reservasi dengan menetapkan satu atau lebih pasangan `(busId, driverId)` menggunakan transaksi penguncian baris anti-bentrok, atau menolak dengan alasan wajib.
- **UC-PT-05**: Memantau perjalanan (`ON_TRIP`, `COMPLETED`), memperbarui status keberangkatan/kepulangan, serta mengekspor laporan penggunaan armada dan penugasan sopir (PDF/Excel).

### 5.4 Use Case Sopir
- **UC-DR-01**: Melihat Dashboard Sopir dan daftar jadwal tugas perjalanan milik sendiri.
- **UC-DR-02**: Melihat detail perjalanan (tujuan, program studi pemesan, PIC & nomor kontak, jumlah peserta, jadwal berangkat/pulang).
- **UC-DR-03**: Melakukan konfirmasi kesiapan tugas dan mengisi checklist kendaraan pra-perjalanan.
- **UC-DR-04**: Menandai perjalanan berangkat (`DEPARTED` + input kilometer awal), menyelesaikan perjalanan (`COMPLETED` + input kilometer akhir + update odometer terakhir bus), serta melaporkan kendala kendaraan bila terjadi di perjalanan.

---

## 6. Aturan Bisnis Utama

1. **Validasi Waktu & Kapasitas Reservasi**:
   - `returnTime > departureTime` wajib terpenuhi.
   - `participantCount > 0` wajib terpenuhi.
   - Saat persetujuan oleh Pengelola Transportasi, total kapasitas seluruh bus yang ditetapkan harus >= `participantCount`.
2. **Mekanisme Pending vs Terkunci**:
   - Pengajuan reservasi baru berstatus `PENDING` dan **belum mengunci jadwal armada**.
   - Penguncian jadwal armada (`reservation_buses`) baru terjadi pada saat Pengelola Transportasi melakukan **Persetujuan (`APPROVED`)** di dalam transaksi database yang aman.
3. **Aturan Anti Bentrok Jadwal (Half-Open Interval + Buffer)**:
   - Interval waktu menggunakan konvensi setengah terbuka `[effectiveStart, effectiveEnd)`, di mana:
     - `effectiveStart = departureTime`
     - `effectiveEnd = returnTime + bufferMinutes`
   - Dua jadwal `A` dan `B` dinyatakan **bertumpukan (overlap)** apabila:
     - `startA < endB AND endA > startB`
   - Karena perbandingan ketat (`<` dan `>`), sebuah jadwal baru yang dimulai tepat saat jadwal sebelumnya berakhir (setelah buffer) diperbolehkan.
   - Pemeriksaan bentrok mencakup:
     1. `reservation_buses` dari reservasi berstatus `APPROVED` atau `ON_TRIP`.
     2. `maintenance_schedules` dari jadwal perawatan berstatus `SCHEDULED` atau `IN_PROGRESS`.
     3. Penugasan sopir pada `reservation_buses` aktif di rentang waktu yang beririsan.
   - Penetapan armada berjalan dalam transaksi MySQL/InnoDB dengan penguncian baris (`SELECT ... FOR UPDATE`) secara terurut untuk mencegah *race condition* dan *double booking* saat dua persetujuan terjadi bersamaan.
4. **Status Operasional Dinamis Armada**:
   - Status master bus (`ACTIVE`, `MAINTENANCE`, `INACTIVE`) dikombinasikan dengan jadwal perjalanan aktual pada `NOW()`. Jika bus `ACTIVE` dan sedang memiliki perjalanan aktif (`ON_TRIP` atau `APPROVED` yang waktunya sedang berlangsung sekarang), status operasionalnya ditampilkan sebagai `SEDANG_DIGUNAKAN`.
5. **Keamanan Dokumen & Input**:
   - Surat permohonan reservasi wajib berupa file PDF dengan batas ukuran terkonfigurasi (default 5 MB) serta validasi magic bytes `%PDF-`.
   - Seluruh endpoint pengubah data dilindungi JWT HTTP-only Cookie, CSRF token header, Helmet, CORS whitelist, dan validasi schema Zod.
