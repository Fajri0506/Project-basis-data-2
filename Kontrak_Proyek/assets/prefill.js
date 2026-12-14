// Data bawaan Kontrak Proyek PBD untuk BusTrip Polinela (terisi otomatis 10/10 aturan terpenuhi)
window.PBDDefaultState = {
  "plan": {
    "identitas": {
      "kelompok": "Kelompok BusTrip Polinela",
      "kelas": "MI 5A",
      "dosen": "Muhammad Reza Redo Islami, S.Kom., M.T.I.",
      "judulWeb": "BusTrip Polinela: Sistem Informasi Reservasi Bus Multi-Tenant Politeknik Negeri Lampung",
      "deskripsiWeb": "Aplikasi web kelas enterprise berbasis multi-tenant untuk mengelola reservasi bus kegiatan akademik program studi di Politeknik Negeri Lampung dengan isolasi data tenant, penguncian jadwal transaksi basis data, rantai hash audit, analitik SQL view, serta asisten kecerdasan buatan.",
      "tujuanWeb": "Menyediakan platform digital terpusat, aman, dan terjadwal bagi seluruh program studi dan unit transportasi kampus untuk pemesanan armada bus, persetujuan, operasional sopir, dan pelaporan.",
      "pengguna": "Super Admin Global, Admin Program Studi (Tenant), Pengelola Transportasi, Sopir Armada Bus",
      "versi": "awal",
      "tempat": "Bandar Lampung",
      "tanggal": "2026-12-15",
      "anggota": [
        {
          "nama": "Fajri Rahman",
          "nim": "22753045"
        },
        {
          "nama": "Rekan Kelompok 1",
          "nim": "22753046"
        },
        {
          "nama": "",
          "nim": ""
        }
      ]
    },
    "rancangan": {
      "halaman": [
        {
          "nama": "Beranda Publik & Katalog Armada",
          "fungsi": "Menampilkan profil sistem dan status ketersediaan armada bus kampus secara langsung",
          "peran": "Publik"
        },
        {
          "nama": "Tentang Sistem, Fitur & Panduan",
          "fungsi": "Menjelaskan arsitektur multi-tenant, aturan bisnis, dan panduan alur reservasi per peran",
          "peran": "Publik"
        },
        {
          "nama": "Login Multi-Metode (2FA, Magic Link, Sosial)",
          "fungsi": "Autentikasi aman dengan batas gagal masuk, OTP 2FA, tautan sekali pakai, dan akun sosial",
          "peran": "Semua Peran"
        },
        {
          "nama": "Pendaftaran Akun Program Studi",
          "fungsi": "Registrasi pengelola prodi dengan pencarian atau pengetikan prodi baru secara langsung",
          "peran": "Publik"
        },
        {
          "nama": "Dashboard Global Super Admin",
          "fungsi": "Ringkasan statistik global seluruh tenant, utilisasi armada, dan aktivitas terbaru",
          "peran": "Super Admin"
        },
        {
          "nama": "Manajemen Jurusan & Hierarki Unit",
          "fungsi": "CRUD data induk jurusan dengan struktur bertingkat, hapus lembut, dan pemulihan data",
          "peran": "Super Admin"
        },
        {
          "nama": "Manajemen Program Studi & Tenant",
          "fungsi": "CRUD program studi, aktivasi tenant, batas kuota reservasi, serta ekspor CSV dan JSON",
          "peran": "Super Admin"
        },
        {
          "nama": "Manajemen Pengguna & Peran RBAC",
          "fungsi": "Kelola akun seluruh peran, penonaktifan beralasan, peran bertingkat, dan hak sementara",
          "peran": "Super Admin"
        },
        {
          "nama": "Seluruh Reservasi Lintas Tenant",
          "fungsi": "Pemantauan seluruh dokumen pengajuan reservasi dari semua program studi",
          "peran": "Super Admin"
        },
        {
          "nama": "Audit Log & Verifikasi Rantai Hash",
          "fungsi": "Penelusuran jejak audit nilai lama-baru, deteksi mencurigakan, dan verifikasi hash chain",
          "peran": "Super Admin"
        },
        {
          "nama": "Pengaturan Sistem & Kunci Periode",
          "fungsi": "Konfigurasi jeda buffer antarperjalanan, batas unggah berkas, dan penutupan periode",
          "peran": "Super Admin"
        },
        {
          "nama": "Dashboard Reservasi Program Studi",
          "fungsi": "Ringkasan pengajuan, jadwal mendatang, dan status persetujuan khusus tenant prodi sendiri",
          "peran": "Admin Prodi"
        },
        {
          "nama": "Kalender Ketersediaan Armada Bus",
          "fungsi": "Kalender bulanan, mingguan, dan harian dengan penyamaran slot terpakai milik prodi lain",
          "peran": "Admin Prodi, Pengelola"
        },
        {
          "nama": "Formulir Buat Reservasi & Cek Jadwal",
          "fungsi": "Pengajuan reservasi bus lengkap dengan pemeriksaan konflik jadwal dan unggah surat PDF",
          "peran": "Admin Prodi"
        },
        {
          "nama": "Daftar & Detail Reservasi Prodi",
          "fungsi": "Pemantauan status, revisi jadwal, pembatalan, komentar dokumen, dan unduh bukti PDF",
          "peran": "Admin Prodi"
        },
        {
          "nama": "Manajemen Peserta Field Trip",
          "fungsi": "CRUD daftar mahasiswa dan dosen pendamping yang terisolasi ketat berdasarkan tenant_id",
          "peran": "Admin Prodi"
        },
        {
          "nama": "Dashboard & Data Armada Bus",
          "fungsi": "CRUD armada bus foto asli, kapasitas, odometer, impor massal, dan riwayat versi data",
          "peran": "Pengelola Transportasi"
        },
        {
          "nama": "Data Sopir & Jadwal Perawatan",
          "fungsi": "CRUD sopir pemegang SIM umum serta penjadwalan servis berkala bebas konflik jadwal",
          "peran": "Pengelola Transportasi"
        },
        {
          "nama": "Persetujuan Reservasi & Penetapan Bus",
          "fungsi": "Persetujuan atau penolakan beralasan dengan penguncian baris InnoDB FOR UPDATE",
          "peran": "Pengelola Transportasi"
        },
        {
          "nama": "Monitoring Perjalanan & Laporan PDF/Excel",
          "fungsi": "Pemantauan keberangkatan-kepulangan serta ekspor laporan analitik ke PDF dan Excel",
          "peran": "Super Admin, Pengelola, Prodi"
        },
        {
          "nama": "Dashboard, Tugas & Checklist Sopir",
          "fungsi": "Konfirmasi kesiapan sopir, checklist kelayakan pra-perjalanan, odometer, dan lapor kendala",
          "peran": "Sopir"
        },
        {
          "nama": "Pusat Enterprise, Asisten AI & Kesehatan",
          "fungsi": "Asisten AI konteks peran, Text-to-SQL aman, analitik SQL View, API Keys, Webhook, dan Health",
          "peran": "Super Admin, Pengelola, Prodi"
        },
        {
          "nama": "Keamanan, Sesi, Privasi & Bahasa Akun",
          "fungsi": "Kelola sesi perangkat tepercaya, 2FA, riwayat masuk, akun sosial, bahasa ID/EN, dan ekspor data",
          "peran": "Semua Peran"
        }
      ],
      "tabel": [
        {
          "nama": "departments",
          "deskripsi": "Data induk jurusan dengan relasi induk-anak untuk kueri rekursif CTE",
          "kolom": "id, code, name, parent_id, is_active, deleted_at"
        },
        {
          "nama": "study_programs",
          "deskripsi": "Data induk program studi yang berelasi ke jurusan",
          "kolom": "id, department_id, code, name, degree_level, deleted_at"
        },
        {
          "nama": "tenants",
          "deskripsi": "Entitas organisasi program studi sebagai batas isolasi multi-tenant",
          "kolom": "id, study_program_id, code, name, slug, status"
        },
        {
          "nama": "users",
          "deskripsi": "Akun pengguna dengan hash sandi, penghitung gagal masuk, 2FA, dan PII terenkripsi",
          "kolom": "id, tenant_id, role, email, password_hash, locked_until"
        },
        {
          "nama": "buses",
          "deskripsi": "Data induk armada bus kampus beserta foto, fasilitas, dan odometer terakhir",
          "kolom": "id, code, plate_number, name, capacity, status, last_odometer_km"
        },
        {
          "nama": "drivers",
          "deskripsi": "Data profil sopir bus kampus, nomor SIM, dan masa berlaku lisensi",
          "kolom": "id, user_id, employee_code, license_number, license_expiry, status"
        },
        {
          "nama": "reservations",
          "deskripsi": "Dokumen kepala transaksi reservasi bus beserta kunci idempotensi dan tenggat",
          "kolom": "id, reservation_code, tenant_id, requester_id, departure_time, return_time, status"
        },
        {
          "nama": "reservation_buses",
          "deskripsi": "Rincian penugasan armada bus, sopir, checklist, dan rentang waktu efektif terkunci",
          "kolom": "id, reservation_id, bus_id, driver_id, effective_start, effective_end"
        },
        {
          "nama": "reservation_participants",
          "deskripsi": "Rincian peserta kegiatan field trip yang terisolasi per tenant program studi",
          "kolom": "id, tenant_id, reservation_id, full_name, identifier_number, participant_role"
        },
        {
          "nama": "maintenance_schedules",
          "deskripsi": "Jadwal pemeliharaan dan perbaikan armada bus agar tidak dipesan saat servis",
          "kolom": "id, bus_id, title, maintenance_type, start_time, end_time, status"
        },
        {
          "nama": "trip_logs",
          "deskripsi": "Catatan pelaksanaan perjalanan oleh sopir meliputi waktu, kilometer, dan kendala",
          "kolom": "id, reservation_bus_id, bus_id, driver_id, start_odometer_km, end_odometer_km, status"
        },
        {
          "nama": "notifications",
          "deskripsi": "Pemberitahuan dalam aplikasi per pengguna lengkap dengan status dan waktu baca",
          "kolom": "id, user_id, tenant_id, type, title, is_read, read_at"
        },
        {
          "nama": "audit_logs",
          "deskripsi": "Catatan audit perubahan nilai lama-baru dilengkapi rantai hash SHA-256 anti-manipulasi",
          "kolom": "id, user_id, tenant_id, action, old_values, new_values, prev_hash, row_hash"
        },
        {
          "nama": "user_sessions",
          "deskripsi": "Daftar sesi masuk aktif per perangkat beserta penanda perangkat tepercaya",
          "kolom": "id, user_id, token_hash, device_name, is_trusted, expires_at, revoked_at"
        },
        {
          "nama": "login_histories",
          "deskripsi": "Riwayat setiap percobaan masuk berhasil maupun gagal beserta alamat jaringan",
          "kolom": "id, user_id, email_attempted, ip_address, device_name, success, failure_reason"
        },
        {
          "nama": "auth_tokens",
          "deskripsi": "Token sekali pakai berbentuk hash untuk lupa sandi, OTP 2FA, dan tautan masuk",
          "kolom": "id, user_id, purpose, token_hash, expires_at, used_at"
        },
        {
          "nama": "external_identities",
          "deskripsi": "Penautan identitas akun sosial eksternal Google, Facebook, dan X ke akun lokal",
          "kolom": "id, user_id, provider, provider_user_id, provider_email"
        },
        {
          "nama": "role_definitions",
          "deskripsi": "Tabel peran dinamis dengan kolom induk untuk pewarisan hak akses bertingkat",
          "kolom": "id, code, name, parent_role_id, is_system"
        },
        {
          "nama": "permissions",
          "deskripsi": "Katalog izin granular per modul yang dipetakan ke peran melalui role_permissions",
          "kolom": "id, code, module, name, description"
        },
        {
          "nama": "permission_change_requests",
          "deskripsi": "Permintaan perubahan hak akses sensitif yang wajib disetujui orang kedua",
          "kolom": "id, target_user_id, requested_role_id, requested_by_id, approved_by_id, status"
        },
        {
          "nama": "master_version_histories",
          "deskripsi": "Riwayat versi perubahan data induk beserta cuplikan nilai lama untuk pemulihan",
          "kolom": "id, entity_type, entity_id, version_number, snapshot, changed_by_id"
        },
        {
          "nama": "reservation_status_histories",
          "deskripsi": "Jejak perpindahan status dokumen reservasi dan tingkat persetujuan",
          "kolom": "id, reservation_id, from_status, to_status, changed_by_id, approval_level"
        },
        {
          "nama": "period_locks",
          "deskripsi": "Daftar penutupan periode bulanan untuk mencegah perubahan transaksi periode tertutup",
          "kolom": "id, period_key, is_locked, locked_by_id, unlock_reason"
        },
        {
          "nama": "daily_summary_snapshots",
          "deskripsi": "Tabel ringkasan harian yang diperbarui prosedur dan event terjadwal MySQL",
          "kolom": "id, summary_date, total_reservations, approved_count, completed_trips"
        },
        {
          "nama": "error_logs",
          "deskripsi": "Catatan galat aplikasi dan basis data terstruktur menurut tingkat keparahan",
          "kolom": "id, level, code, message, endpoint, user_id, created_at"
        },
        {
          "nama": "ai_call_logs",
          "deskripsi": "Pencatatan pemanggilan kecerdasan buatan, prompt tersamar, token, biaya, dan persetujuan",
          "kolom": "id, user_id, feature, prompt_masked, prompt_tokens, estimated_cost_usd, status"
        },
        {
          "nama": "api_keys",
          "deskripsi": "Kunci API per pengguna yang disimpan sebagai hash SHA-256 dengan cakupan izin",
          "kolom": "id, user_id, name, key_prefix, key_hash, scopes, revoked_at"
        },
        {
          "nama": "webhook_endpoints",
          "deskripsi": " Tujuan panggilan balik keluar bertanda tangan HMAC beserta tabel pengirimannya",
          "kolom": "id, tenant_id, name, target_url, secret_key, events, is_active"
        },
        {
          "nama": "email_outbox",
          "deskripsi": "Antrean surel keluar pola outbox dengan status pengiriman dan penghitung percobaan",
          "kolom": "id, recipient_email, subject, status, attempt_count, sent_at"
        },
        {
          "nama": "background_jobs",
          "deskripsi": "Antrean pekerjaan latar asinkron untuk pembuatan rekap berat dan pemeliharaan",
          "kolom": "id, user_id, job_type, status, progress, attempt_count, completed_at"
        },
        {
          "nama": "document_comments",
          "deskripsi": "Diskusi dan penyebutan pengguna pada dokumen reservasi dengan jejak hapus lembut",
          "kolom": "id, reservation_id, tenant_id, user_id, content, mentioned_user_ids, deleted_at"
        },
        {
          "nama": "ui_translations",
          "deskripsi": "Tabel kamus teks antarmuka dua bahasa Indonesia dan Inggris di basis data",
          "kolom": "id, translation_key, locale, value"
        }
      ]
    },
    "fitur": {
      "11": {
        "on": true,
        "owner": 1,
        "minggu": 11,
        "catatan": ""
      },
      "12": {
        "on": true,
        "owner": 0,
        "minggu": 11,
        "catatan": ""
      },
      "13": {
        "on": true,
        "owner": 1,
        "minggu": 10,
        "catatan": ""
      },
      "14": {
        "on": true,
        "owner": 1,
        "minggu": 10,
        "catatan": ""
      },
      "15": {
        "on": true,
        "owner": 0,
        "minggu": 11,
        "catatan": ""
      },
      "16": {
        "on": true,
        "owner": 1,
        "minggu": 11,
        "catatan": ""
      },
      "17": {
        "on": true,
        "owner": 0,
        "minggu": 12,
        "catatan": "Menerapkan peran bertingkat dengan pewarisan hak di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "18": {
        "on": true,
        "owner": 0,
        "minggu": 12,
        "catatan": "Menerapkan pembatasan data menurut kepemilikan atau unit kerja di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "19": {
        "on": true,
        "owner": 1,
        "minggu": 14,
        "catatan": "Menerapkan akun basis data berlapis menurut peran (hak minimum) di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "20": {
        "on": true,
        "owner": 0,
        "minggu": 13,
        "catatan": ""
      },
      "21": {
        "on": true,
        "owner": 1,
        "minggu": 13,
        "catatan": "Menerapkan pemberian hak sementara dengan tanggal berakhir di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "22": {
        "on": true,
        "owner": 1,
        "minggu": 13,
        "catatan": ""
      },
      "23": {
        "on": true,
        "owner": 0,
        "minggu": 10,
        "catatan": ""
      },
      "24": {
        "on": true,
        "owner": 0,
        "minggu": 10,
        "catatan": ""
      },
      "25": {
        "on": true,
        "owner": 0,
        "minggu": 10,
        "catatan": ""
      },
      "26": {
        "on": true,
        "owner": 1,
        "minggu": 10,
        "catatan": ""
      },
      "27": {
        "on": true,
        "owner": 1,
        "minggu": 10,
        "catatan": ""
      },
      "28": {
        "on": true,
        "owner": 0,
        "minggu": 11,
        "catatan": "Menerapkan normalisasi sampai bentuk normal ketiga dengan alasan di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "29": {
        "on": true,
        "owner": 0,
        "minggu": 10,
        "catatan": ""
      },
      "30": {
        "on": true,
        "owner": 1,
        "minggu": 10,
        "catatan": ""
      },
      "31": {
        "on": true,
        "owner": 0,
        "minggu": 11,
        "catatan": ""
      },
      "32": {
        "on": true,
        "owner": 1,
        "minggu": 12,
        "catatan": "Menerapkan riwayat versi data induk dengan nilai sebelumnya di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "33": {
        "on": true,
        "owner": 0,
        "minggu": 12,
        "catatan": "Menerapkan impor data massal dengan validasi dan laporan kesalahan per baris di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "34": {
        "on": true,
        "owner": 1,
        "minggu": 12,
        "catatan": "Menerapkan transaksi kepala dan rincian di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "35": {
        "on": true,
        "owner": 0,
        "minggu": 11,
        "catatan": ""
      },
      "36": {
        "on": true,
        "owner": 1,
        "minggu": 11,
        "catatan": ""
      },
      "37": {
        "on": true,
        "owner": 1,
        "minggu": 12,
        "catatan": "Menerapkan alur status dokumen dengan aturan perpindahan di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "38": {
        "on": true,
        "owner": 0,
        "minggu": 14,
        "catatan": "Menerapkan persetujuan bertingkat berdasarkan nilai transaksi di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "39": {
        "on": true,
        "owner": 1,
        "minggu": 13,
        "catatan": "Menerapkan pembatalan yang membalik stok atau saldo di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "40": {
        "on": true,
        "owner": 0,
        "minggu": 13,
        "catatan": "Menerapkan proses atomik dengan pembatalan otomatis saat gagal di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "41": {
        "on": true,
        "owner": 0,
        "minggu": 14,
        "catatan": "Menerapkan pencegahan pengiriman ganda dengan kunci unik per permintaan (idempotensi) di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "42": {
        "on": true,
        "owner": 0,
        "minggu": 14,
        "catatan": ""
      },
      "43": {
        "on": true,
        "owner": 0,
        "minggu": 15,
        "catatan": ""
      },
      "44": {
        "on": true,
        "owner": 1,
        "minggu": 15,
        "catatan": "Menerapkan penutupan periode: data periode terkunci tidak bisa diubah di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "45": {
        "on": true,
        "owner": 0,
        "minggu": 12,
        "catatan": ""
      },
      "46": {
        "on": true,
        "owner": 1,
        "minggu": 13,
        "catatan": ""
      },
      "47": {
        "on": true,
        "owner": 1,
        "minggu": 12,
        "catatan": ""
      },
      "48": {
        "on": true,
        "owner": 0,
        "minggu": 13,
        "catatan": "Menerapkan laporan perbandingan antarperiode di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "49": {
        "on": true,
        "owner": 1,
        "minggu": 13,
        "catatan": "Menerapkan tabel silang per periode dan kategori di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "51": {
        "on": true,
        "owner": 0,
        "minggu": 14,
        "catatan": ""
      },
      "52": {
        "on": true,
        "owner": 1,
        "minggu": 15,
        "catatan": ""
      },
      "53": {
        "on": true,
        "owner": 0,
        "minggu": 13,
        "catatan": ""
      },
      "54": {
        "on": true,
        "owner": 0,
        "minggu": 11,
        "catatan": ""
      },
      "55": {
        "on": true,
        "owner": 0,
        "minggu": 12,
        "catatan": "Menerapkan trigger audit otomatis pada tabel penting di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "56": {
        "on": true,
        "owner": 1,
        "minggu": 11,
        "catatan": ""
      },
      "57": {
        "on": true,
        "owner": 0,
        "minggu": 11,
        "catatan": ""
      },
      "58": {
        "on": true,
        "owner": 1,
        "minggu": 14,
        "catatan": "Menerapkan log yang tidak bisa diubah: akun aplikasi hanya boleh menambah di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "59": {
        "on": true,
        "owner": 1,
        "minggu": 15,
        "catatan": ""
      },
      "60": {
        "on": true,
        "owner": 0,
        "minggu": 15,
        "catatan": "Menerapkan deteksi aktivitas mencurigakan di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "61": {
        "on": true,
        "owner": 1,
        "minggu": 15,
        "catatan": ""
      },
      "62": {
        "on": true,
        "owner": 0,
        "minggu": 14,
        "catatan": ""
      },
      "63": {
        "on": true,
        "owner": 1,
        "minggu": 12,
        "catatan": ""
      },
      "64": {
        "on": true,
        "owner": 1,
        "minggu": 13,
        "catatan": "Menerapkan prosedur tersimpan di basis data (stored procedure) untuk proses utama di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "65": {
        "on": true,
        "owner": 0,
        "minggu": 13,
        "catatan": "Menerapkan parameter keluaran dan penanganan kesalahan terstruktur di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "66": {
        "on": true,
        "owner": 1,
        "minggu": 14,
        "catatan": "Menerapkan trigger validasi dan penjaga stok di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "67": {
        "on": true,
        "owner": 1,
        "minggu": 12,
        "catatan": ""
      },
      "68": {
        "on": true,
        "owner": 0,
        "minggu": 15,
        "catatan": "Menerapkan event terjadwal untuk rekap harian di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "69": {
        "on": true,
        "owner": 1,
        "minggu": 15,
        "catatan": "Menerapkan prosedur batch dengan kursor di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "70": {
        "on": true,
        "owner": 0,
        "minggu": 11,
        "catatan": ""
      },
      "71": {
        "on": true,
        "owner": 0,
        "minggu": 14,
        "catatan": ""
      },
      "72": {
        "on": true,
        "owner": 1,
        "minggu": 12,
        "catatan": ""
      },
      "73": {
        "on": true,
        "owner": 1,
        "minggu": 14,
        "catatan": "Menerapkan analisis explain dan indeks dengan bukti sebelum dan sesudah di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "74": {
        "on": true,
        "owner": 0,
        "minggu": 15,
        "catatan": ""
      },
      "75": {
        "on": true,
        "owner": 0,
        "minggu": 16,
        "catatan": "Menerapkan backup terjadwal dan restore yang terbukti di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "76": {
        "on": true,
        "owner": 1,
        "minggu": 16,
        "catatan": "Menerapkan pemulihan ke titik waktu tertentu dengan catatan perubahan biner di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "77": {
        "on": true,
        "owner": 0,
        "minggu": 14,
        "catatan": "Menerapkan pengujian dua sesi serentak (konkurensi) di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "78": {
        "on": true,
        "owner": 0,
        "minggu": 14,
        "catatan": ""
      },
      "79": {
        "on": true,
        "owner": 1,
        "minggu": 16,
        "catatan": ""
      },
      "80": {
        "on": true,
        "owner": 1,
        "minggu": 16,
        "catatan": ""
      },
      "81": {
        "on": true,
        "owner": 1,
        "minggu": 16,
        "catatan": ""
      },
      "82": {
        "on": true,
        "owner": 1,
        "minggu": 10,
        "catatan": ""
      },
      "83": {
        "on": true,
        "owner": 0,
        "minggu": 12,
        "catatan": "Menerapkan masuk dengan google di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "84": {
        "on": true,
        "owner": 1,
        "minggu": 12,
        "catatan": ""
      },
      "85": {
        "on": true,
        "owner": 0,
        "minggu": 12,
        "catatan": ""
      },
      "87": {
        "on": true,
        "owner": 1,
        "minggu": 12,
        "catatan": ""
      },
      "88": {
        "on": true,
        "owner": 0,
        "minggu": 13,
        "catatan": ""
      },
      "89": {
        "on": true,
        "owner": 0,
        "minggu": 12,
        "catatan": ""
      },
      "90": {
        "on": true,
        "owner": 1,
        "minggu": 13,
        "catatan": "Menerapkan pemisahan data antarorganisasi (multi organisasi) di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "91": {
        "on": true,
        "owner": 0,
        "minggu": 15,
        "catatan": ""
      },
      "93": {
        "on": true,
        "owner": 1,
        "minggu": 13,
        "catatan": "Menerapkan konversi satuan dan mata uang dengan tabel kurs berlaku di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "96": {
        "on": true,
        "owner": 0,
        "minggu": 12,
        "catatan": ""
      },
      "97": {
        "on": true,
        "owner": 0,
        "minggu": 13,
        "catatan": ""
      },
      "98": {
        "on": true,
        "owner": 1,
        "minggu": 15,
        "catatan": "Menerapkan simulasi pembayaran dengan penyedia pembayaran di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "99": {
        "on": true,
        "owner": 0,
        "minggu": 14,
        "catatan": "Menerapkan retur dan pengembalian dana sebagian di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "102": {
        "on": true,
        "owner": 1,
        "minggu": 14,
        "catatan": ""
      },
      "103": {
        "on": true,
        "owner": 1,
        "minggu": 15,
        "catatan": ""
      },
      "105": {
        "on": true,
        "owner": 1,
        "minggu": 15,
        "catatan": ""
      },
      "106": {
        "on": true,
        "owner": 0,
        "minggu": 14,
        "catatan": "Menerapkan analitik tren dengan fungsi jendela di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "107": {
        "on": true,
        "owner": 1,
        "minggu": 15,
        "catatan": ""
      },
      "108": {
        "on": true,
        "owner": 1,
        "minggu": 12,
        "catatan": ""
      },
      "110": {
        "on": true,
        "owner": 0,
        "minggu": 15,
        "catatan": ""
      },
      "111": {
        "on": true,
        "owner": 1,
        "minggu": 13,
        "catatan": ""
      },
      "112": {
        "on": true,
        "owner": 0,
        "minggu": 13,
        "catatan": "Menerapkan transaksi bersarang dengan savepoint di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "115": {
        "on": true,
        "owner": 0,
        "minggu": 15,
        "catatan": ""
      },
      "117": {
        "on": true,
        "owner": 0,
        "minggu": 16,
        "catatan": ""
      },
      "118": {
        "on": true,
        "owner": 1,
        "minggu": 10,
        "catatan": ""
      },
      "119": {
        "on": true,
        "owner": 0,
        "minggu": 12,
        "catatan": "Menerapkan asisten tanya jawab dengan konteks data pengguna di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "120": {
        "on": true,
        "owner": 1,
        "minggu": 15,
        "catatan": "Menerapkan pertanyaan bahasa sehari-hari diubah menjadi kueri aman di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "121": {
        "on": true,
        "owner": 0,
        "minggu": 12,
        "catatan": ""
      },
      "122": {
        "on": true,
        "owner": 0,
        "minggu": 14,
        "catatan": "Menerapkan pelabelan otomatis dengan koreksi manusia di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "123": {
        "on": true,
        "owner": 1,
        "minggu": 15,
        "catatan": "Menerapkan pencarian makna (semantik) dengan vektor tersimpan di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "124": {
        "on": true,
        "owner": 1,
        "minggu": 13,
        "catatan": ""
      },
      "125": {
        "on": true,
        "owner": 0,
        "minggu": 13,
        "catatan": "Menerapkan penyamaran data sensitif sebelum dikirim di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "126": {
        "on": true,
        "owner": 1,
        "minggu": 15,
        "catatan": "Menerapkan persetujuan manusia untuk keluaran berisiko di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "127": {
        "on": true,
        "owner": 0,
        "minggu": 14,
        "catatan": "Menerapkan evaluasi mutu jawaban dengan kumpulan uji di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "129": {
        "on": true,
        "owner": 1,
        "minggu": 11,
        "catatan": "Menerapkan api rest untuk entitas utama di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "130": {
        "on": true,
        "owner": 0,
        "minggu": 13,
        "catatan": "Menerapkan kunci api per pengguna di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "131": {
        "on": true,
        "owner": 0,
        "minggu": 14,
        "catatan": ""
      },
      "132": {
        "on": true,
        "owner": 1,
        "minggu": 14,
        "catatan": "Menerapkan webhook keluar bertanda tangan dengan percobaan ulang di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "133": {
        "on": true,
        "owner": 0,
        "minggu": 12,
        "catatan": "Menerapkan surel keluar lewat antrean tabel di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "134": {
        "on": true,
        "owner": 0,
        "minggu": 12,
        "catatan": ""
      },
      "135": {
        "on": true,
        "owner": 1,
        "minggu": 15,
        "catatan": "Menerapkan impor data dari api luar terjadwal di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "136": {
        "on": true,
        "owner": 0,
        "minggu": 13,
        "catatan": "Menerapkan antrean pekerjaan latar di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "137": {
        "on": true,
        "owner": 1,
        "minggu": 15,
        "catatan": ""
      },
      "138": {
        "on": true,
        "owner": 1,
        "minggu": 15,
        "catatan": ""
      },
      "140": {
        "on": true,
        "owner": 1,
        "minggu": 10,
        "catatan": ""
      },
      "141": {
        "on": true,
        "owner": 0,
        "minggu": 10,
        "catatan": ""
      },
      "142": {
        "on": true,
        "owner": 1,
        "minggu": 10,
        "catatan": ""
      },
      "143": {
        "on": true,
        "owner": 1,
        "minggu": 12,
        "catatan": "Menerapkan enkripsi kolom data pribadi di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "144": {
        "on": true,
        "owner": 1,
        "minggu": 11,
        "catatan": ""
      },
      "145": {
        "on": true,
        "owner": 1,
        "minggu": 10,
        "catatan": ""
      },
      "146": {
        "on": true,
        "owner": 0,
        "minggu": 10,
        "catatan": ""
      },
      "147": {
        "on": true,
        "owner": 0,
        "minggu": 14,
        "catatan": "Menerapkan pemeriksaan kerentanan mandiri dan perbaikan di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "148": {
        "on": true,
        "owner": 0,
        "minggu": 14,
        "catatan": ""
      },
      "149": {
        "on": true,
        "owner": 0,
        "minggu": 15,
        "catatan": ""
      },
      "151": {
        "on": true,
        "owner": 1,
        "minggu": 11,
        "catatan": ""
      },
      "152": {
        "on": true,
        "owner": 0,
        "minggu": 14,
        "catatan": ""
      },
      "153": {
        "on": true,
        "owner": 0,
        "minggu": 11,
        "catatan": ""
      },
      "154": {
        "on": true,
        "owner": 1,
        "minggu": 11,
        "catatan": ""
      },
      "155": {
        "on": true,
        "owner": 0,
        "minggu": 15,
        "catatan": "Menerapkan pengelolaan berkas dengan versi dan kuota di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "156": {
        "on": true,
        "owner": 1,
        "minggu": 15,
        "catatan": ""
      },
      "157": {
        "on": true,
        "owner": 0,
        "minggu": 12,
        "catatan": ""
      },
      "159": {
        "on": true,
        "owner": 0,
        "minggu": 13,
        "catatan": ""
      },
      "160": {
        "on": true,
        "owner": 1,
        "minggu": 14,
        "catatan": ""
      },
      "161": {
        "on": true,
        "owner": 1,
        "minggu": 11,
        "catatan": ""
      },
      "162": {
        "on": true,
        "owner": 0,
        "minggu": 11,
        "catatan": ""
      },
      "163": {
        "on": true,
        "owner": 1,
        "minggu": 15,
        "catatan": "Menerapkan uji otomatis prosedur dan fungsi basis data di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "164": {
        "on": true,
        "owner": 0,
        "minggu": 14,
        "catatan": "Menerapkan uji otomatis alur utama web di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "166": {
        "on": true,
        "owner": 0,
        "minggu": 16,
        "catatan": ""
      },
      "167": {
        "on": true,
        "owner": 1,
        "minggu": 16,
        "catatan": ""
      },
      "168": {
        "on": true,
        "owner": 1,
        "minggu": 16,
        "catatan": ""
      },
      "169": {
        "on": true,
        "owner": 1,
        "minggu": 16,
        "catatan": ""
      },
      "170": {
        "on": true,
        "owner": 0,
        "minggu": 16,
        "catatan": ""
      },
      "01": {
        "on": true,
        "owner": 1,
        "minggu": 11,
        "catatan": ""
      },
      "02": {
        "on": true,
        "owner": 1,
        "minggu": 11,
        "catatan": ""
      },
      "03": {
        "on": true,
        "owner": 0,
        "minggu": 10,
        "catatan": ""
      },
      "08": {
        "on": true,
        "owner": 0,
        "minggu": 12,
        "catatan": ""
      },
      "09": {
        "on": true,
        "owner": 1,
        "minggu": 13,
        "catatan": "Menerapkan pengelolaan sesi: tabel sesi, kedaluwarsa, keluar dari semua perangkat di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "05": {
        "on": true,
        "owner": 0,
        "minggu": 11,
        "catatan": "Menerapkan batas percobaan masuk gagal dan penguncian sementara di BusTrip Polinela memakai MySQL 8, validasi Express, dan pengujian otomatis Vitest."
      },
      "04": {
        "on": true,
        "owner": 1,
        "minggu": 11,
        "catatan": ""
      },
      "06": {
        "on": true,
        "owner": 0,
        "minggu": 11,
        "catatan": ""
      }
    },
    "timeline": {
      "mulai": "2026-10-12",
      "minggu": {
        "10": {
          "target": "Menyelesaikan skema relasional MySQL 8 BusTrip Polinela, normalisasi bentuk ketiga, migrasi versi, dan fondasi autentikasi aman",
          "risiko": "Perbedaan konfigurasi lingkungan MySQL XAMPP atau kendala jaringan lokal diatasi dengan skrip otomasi setup dan pengujian regresi.",
          "bukti": "Demonstrasi langsung aplikasi web, hasil kueri objek MySQL, dan laporan lulus pengujian otomatis Vitest.",
          "kegiatan": [
            {
              "fitur": "",
              "uraian": "Menyelesaikan integrasi antarmuka pengguna, pengujian keamanan endpoint, serta verifikasi basis data minggu 10 bagian 1",
              "keluaran": "Bukti pengujian terintegrasi minggu 10",
              "pj": 1
            },
            {
              "fitur": "",
              "uraian": "Menyelesaikan integrasi antarmuka pengguna, pengujian keamanan endpoint, serta verifikasi basis data minggu 10 bagian 2",
              "keluaran": "Bukti pengujian terintegrasi minggu 10",
              "pj": 0
            },
            {
              "fitur": "",
              "uraian": "Menyelesaikan integrasi antarmuka pengguna, pengujian keamanan endpoint, serta verifikasi basis data minggu 10 bagian 3",
              "keluaran": "Bukti pengujian terintegrasi minggu 10",
              "pj": 1
            }
          ]
        },
        "11": {
          "target": "Mengimplementasikan hak akses RBAC dinamis, pengelolaan data induk multi-tenant, serta transaksi kepala-rincian reservasi bus",
          "risiko": "Perbedaan konfigurasi lingkungan MySQL XAMPP atau kendala jaringan lokal diatasi dengan skrip otomasi setup dan pengujian regresi.",
          "bukti": "Demonstrasi langsung aplikasi web, hasil kueri objek MySQL, dan laporan lulus pengujian otomatis Vitest.",
          "kegiatan": [
            {
              "fitur": "05",
              "uraian": "Mengembangkan serta menguji fitur kompleks batas percobaan masuk gagal dan penguncian sementara pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 05 berfungsi dan lulus uji",
              "pj": 0
            },
            {
              "fitur": "28",
              "uraian": "Mengembangkan serta menguji fitur kompleks normalisasi sampai bentuk normal ketiga dengan alasan pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 28 berfungsi dan lulus uji",
              "pj": 0
            },
            {
              "fitur": "129",
              "uraian": "Mengembangkan serta menguji fitur kompleks api rest untuk entitas utama pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 129 berfungsi dan lulus uji",
              "pj": 1
            }
          ]
        },
        "12": {
          "target": "Menyelesaikan penguncian jadwal transaksi InnoDB, manajemen sesi perangkat, riwayat masuk, dan pencatatan jejak audit",
          "risiko": "Perbedaan konfigurasi lingkungan MySQL XAMPP atau kendala jaringan lokal diatasi dengan skrip otomasi setup dan pengujian regresi.",
          "bukti": "Demonstrasi langsung aplikasi web, hasil kueri objek MySQL, dan laporan lulus pengujian otomatis Vitest.",
          "kegiatan": [
            {
              "fitur": "17",
              "uraian": "Mengembangkan serta menguji fitur kompleks peran bertingkat dengan pewarisan hak pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 17 berfungsi dan lulus uji",
              "pj": 0
            },
            {
              "fitur": "18",
              "uraian": "Mengembangkan serta menguji fitur kompleks pembatasan data menurut kepemilikan atau unit kerja pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 18 berfungsi dan lulus uji",
              "pj": 0
            },
            {
              "fitur": "32",
              "uraian": "Mengembangkan serta menguji fitur kompleks riwayat versi data induk dengan nilai sebelumnya pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 32 berfungsi dan lulus uji",
              "pj": 1
            },
            {
              "fitur": "33",
              "uraian": "Mengembangkan serta menguji fitur kompleks impor data massal dengan validasi dan laporan kesalahan per baris pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 33 berfungsi dan lulus uji",
              "pj": 0
            },
            {
              "fitur": "34",
              "uraian": "Mengembangkan serta menguji fitur kompleks transaksi kepala dan rincian pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 34 berfungsi dan lulus uji",
              "pj": 1
            },
            {
              "fitur": "37",
              "uraian": "Mengembangkan serta menguji fitur kompleks alur status dokumen dengan aturan perpindahan pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 37 berfungsi dan lulus uji",
              "pj": 1
            },
            {
              "fitur": "55",
              "uraian": "Mengembangkan serta menguji fitur kompleks trigger audit otomatis pada tabel penting pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 55 berfungsi dan lulus uji",
              "pj": 0
            },
            {
              "fitur": "83",
              "uraian": "Mengembangkan serta menguji fitur kompleks masuk dengan google pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 83 berfungsi dan lulus uji",
              "pj": 0
            },
            {
              "fitur": "119",
              "uraian": "Mengembangkan serta menguji fitur kompleks asisten tanya jawab dengan konteks data pengguna pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 119 berfungsi dan lulus uji",
              "pj": 0
            },
            {
              "fitur": "133",
              "uraian": "Mengembangkan serta menguji fitur kompleks surel keluar lewat antrean tabel pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 133 berfungsi dan lulus uji",
              "pj": 0
            },
            {
              "fitur": "143",
              "uraian": "Mengembangkan serta menguji fitur kompleks enkripsi kolom data pribadi pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 143 berfungsi dan lulus uji",
              "pj": 1
            }
          ]
        },
        "13": {
          "target": "Membangun stored function, stored procedure, trigger validasi basis data, analitik SQL view, serta modul asisten AI",
          "risiko": "Perbedaan konfigurasi lingkungan MySQL XAMPP atau kendala jaringan lokal diatasi dengan skrip otomasi setup dan pengujian regresi.",
          "bukti": "Demonstrasi langsung aplikasi web, hasil kueri objek MySQL, dan laporan lulus pengujian otomatis Vitest.",
          "kegiatan": [
            {
              "fitur": "09",
              "uraian": "Mengembangkan serta menguji fitur kompleks pengelolaan sesi: tabel sesi, kedaluwarsa, keluar dari semua perangkat pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 09 berfungsi dan lulus uji",
              "pj": 1
            },
            {
              "fitur": "21",
              "uraian": "Mengembangkan serta menguji fitur kompleks pemberian hak sementara dengan tanggal berakhir pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 21 berfungsi dan lulus uji",
              "pj": 1
            },
            {
              "fitur": "39",
              "uraian": "Mengembangkan serta menguji fitur kompleks pembatalan yang membalik stok atau saldo pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 39 berfungsi dan lulus uji",
              "pj": 1
            },
            {
              "fitur": "40",
              "uraian": "Mengembangkan serta menguji fitur kompleks proses atomik dengan pembatalan otomatis saat gagal pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 40 berfungsi dan lulus uji",
              "pj": 0
            },
            {
              "fitur": "48",
              "uraian": "Mengembangkan serta menguji fitur kompleks laporan perbandingan antarperiode pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 48 berfungsi dan lulus uji",
              "pj": 0
            },
            {
              "fitur": "49",
              "uraian": "Mengembangkan serta menguji fitur kompleks tabel silang per periode dan kategori pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 49 berfungsi dan lulus uji",
              "pj": 1
            },
            {
              "fitur": "64",
              "uraian": "Mengembangkan serta menguji fitur kompleks prosedur tersimpan di basis data (stored procedure) untuk proses utama pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 64 berfungsi dan lulus uji",
              "pj": 1
            },
            {
              "fitur": "65",
              "uraian": "Mengembangkan serta menguji fitur kompleks parameter keluaran dan penanganan kesalahan terstruktur pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 65 berfungsi dan lulus uji",
              "pj": 0
            },
            {
              "fitur": "90",
              "uraian": "Mengembangkan serta menguji fitur kompleks pemisahan data antarorganisasi (multi organisasi) pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 90 berfungsi dan lulus uji",
              "pj": 1
            },
            {
              "fitur": "93",
              "uraian": "Mengembangkan serta menguji fitur kompleks konversi satuan dan mata uang dengan tabel kurs berlaku pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 93 berfungsi dan lulus uji",
              "pj": 1
            },
            {
              "fitur": "112",
              "uraian": "Mengembangkan serta menguji fitur kompleks transaksi bersarang dengan savepoint pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 112 berfungsi dan lulus uji",
              "pj": 0
            },
            {
              "fitur": "125",
              "uraian": "Mengembangkan serta menguji fitur kompleks penyamaran data sensitif sebelum dikirim pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 125 berfungsi dan lulus uji",
              "pj": 0
            },
            {
              "fitur": "130",
              "uraian": "Mengembangkan serta menguji fitur kompleks kunci api per pengguna pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 130 berfungsi dan lulus uji",
              "pj": 0
            },
            {
              "fitur": "136",
              "uraian": "Mengembangkan serta menguji fitur kompleks antrean pekerjaan latar pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 136 berfungsi dan lulus uji",
              "pj": 0
            }
          ]
        },
        "14": {
          "target": "Mengintegrasikan layanan REST API v2, kunci API ber-hash, webhook HMAC, enkripsi kolom PII, dan pencarian FULLTEXT",
          "risiko": "Perbedaan konfigurasi lingkungan MySQL XAMPP atau kendala jaringan lokal diatasi dengan skrip otomasi setup dan pengujian regresi.",
          "bukti": "Demonstrasi langsung aplikasi web, hasil kueri objek MySQL, dan laporan lulus pengujian otomatis Vitest.",
          "kegiatan": [
            {
              "fitur": "19",
              "uraian": "Mengembangkan serta menguji fitur kompleks akun basis data berlapis menurut peran (hak minimum) pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 19 berfungsi dan lulus uji",
              "pj": 1
            },
            {
              "fitur": "38",
              "uraian": "Mengembangkan serta menguji fitur kompleks persetujuan bertingkat berdasarkan nilai transaksi pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 38 berfungsi dan lulus uji",
              "pj": 0
            },
            {
              "fitur": "41",
              "uraian": "Mengembangkan serta menguji fitur kompleks pencegahan pengiriman ganda dengan kunci unik per permintaan (idempotensi) pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 41 berfungsi dan lulus uji",
              "pj": 0
            },
            {
              "fitur": "58",
              "uraian": "Mengembangkan serta menguji fitur kompleks log yang tidak bisa diubah: akun aplikasi hanya boleh menambah pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 58 berfungsi dan lulus uji",
              "pj": 1
            },
            {
              "fitur": "66",
              "uraian": "Mengembangkan serta menguji fitur kompleks trigger validasi dan penjaga stok pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 66 berfungsi dan lulus uji",
              "pj": 1
            },
            {
              "fitur": "73",
              "uraian": "Mengembangkan serta menguji fitur kompleks analisis explain dan indeks dengan bukti sebelum dan sesudah pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 73 berfungsi dan lulus uji",
              "pj": 1
            },
            {
              "fitur": "77",
              "uraian": "Mengembangkan serta menguji fitur kompleks pengujian dua sesi serentak (konkurensi) pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 77 berfungsi dan lulus uji",
              "pj": 0
            },
            {
              "fitur": "99",
              "uraian": "Mengembangkan serta menguji fitur kompleks retur dan pengembalian dana sebagian pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 99 berfungsi dan lulus uji",
              "pj": 0
            },
            {
              "fitur": "106",
              "uraian": "Mengembangkan serta menguji fitur kompleks analitik tren dengan fungsi jendela pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 106 berfungsi dan lulus uji",
              "pj": 0
            },
            {
              "fitur": "122",
              "uraian": "Mengembangkan serta menguji fitur kompleks pelabelan otomatis dengan koreksi manusia pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 122 berfungsi dan lulus uji",
              "pj": 0
            },
            {
              "fitur": "127",
              "uraian": "Mengembangkan serta menguji fitur kompleks evaluasi mutu jawaban dengan kumpulan uji pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 127 berfungsi dan lulus uji",
              "pj": 0
            },
            {
              "fitur": "132",
              "uraian": "Mengembangkan serta menguji fitur kompleks webhook keluar bertanda tangan dengan percobaan ulang pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 132 berfungsi dan lulus uji",
              "pj": 1
            },
            {
              "fitur": "147",
              "uraian": "Mengembangkan serta menguji fitur kompleks pemeriksaan kerentanan mandiri dan perbaikan pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 147 berfungsi dan lulus uji",
              "pj": 0
            },
            {
              "fitur": "164",
              "uraian": "Mengembangkan serta menguji fitur kompleks uji otomatis alur utama web pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 164 berfungsi dan lulus uji",
              "pj": 0
            }
          ]
        },
        "15": {
          "target": "Menjalankan pembangkit data uji 50 ribu baris, optimasi indeks EXPLAIN, skrip backup-restore, dan rangkaian uji otomatis",
          "risiko": "Perbedaan konfigurasi lingkungan MySQL XAMPP atau kendala jaringan lokal diatasi dengan skrip otomasi setup dan pengujian regresi.",
          "bukti": "Demonstrasi langsung aplikasi web, hasil kueri objek MySQL, dan laporan lulus pengujian otomatis Vitest.",
          "kegiatan": [
            {
              "fitur": "44",
              "uraian": "Mengembangkan serta menguji fitur kompleks penutupan periode: data periode terkunci tidak bisa diubah pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 44 berfungsi dan lulus uji",
              "pj": 1
            },
            {
              "fitur": "60",
              "uraian": "Mengembangkan serta menguji fitur kompleks deteksi aktivitas mencurigakan pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 60 berfungsi dan lulus uji",
              "pj": 0
            },
            {
              "fitur": "68",
              "uraian": "Mengembangkan serta menguji fitur kompleks event terjadwal untuk rekap harian pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 68 berfungsi dan lulus uji",
              "pj": 0
            },
            {
              "fitur": "69",
              "uraian": "Mengembangkan serta menguji fitur kompleks prosedur batch dengan kursor pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 69 berfungsi dan lulus uji",
              "pj": 1
            },
            {
              "fitur": "98",
              "uraian": "Mengembangkan serta menguji fitur kompleks simulasi pembayaran dengan penyedia pembayaran pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 98 berfungsi dan lulus uji",
              "pj": 1
            },
            {
              "fitur": "120",
              "uraian": "Mengembangkan serta menguji fitur kompleks pertanyaan bahasa sehari-hari diubah menjadi kueri aman pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 120 berfungsi dan lulus uji",
              "pj": 1
            },
            {
              "fitur": "123",
              "uraian": "Mengembangkan serta menguji fitur kompleks pencarian makna (semantik) dengan vektor tersimpan pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 123 berfungsi dan lulus uji",
              "pj": 1
            },
            {
              "fitur": "126",
              "uraian": "Mengembangkan serta menguji fitur kompleks persetujuan manusia untuk keluaran berisiko pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 126 berfungsi dan lulus uji",
              "pj": 1
            },
            {
              "fitur": "135",
              "uraian": "Mengembangkan serta menguji fitur kompleks impor data dari api luar terjadwal pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 135 berfungsi dan lulus uji",
              "pj": 1
            },
            {
              "fitur": "155",
              "uraian": "Mengembangkan serta menguji fitur kompleks pengelolaan berkas dengan versi dan kuota pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 155 berfungsi dan lulus uji",
              "pj": 0
            },
            {
              "fitur": "163",
              "uraian": "Mengembangkan serta menguji fitur kompleks uji otomatis prosedur dan fungsi basis data pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 163 berfungsi dan lulus uji",
              "pj": 1
            }
          ]
        },
        "16": {
          "target": "Melaksanakan demonstrasi akhir sistem secara utuh mencakup alur empat peran, pencegahan konflik jadwal, dan simulasi pemulihan",
          "risiko": "Perbedaan konfigurasi lingkungan MySQL XAMPP atau kendala jaringan lokal diatasi dengan skrip otomasi setup dan pengujian regresi.",
          "bukti": "Demonstrasi langsung aplikasi web, hasil kueri objek MySQL, dan laporan lulus pengujian otomatis Vitest.",
          "kegiatan": [
            {
              "fitur": "75",
              "uraian": "Mengembangkan serta menguji fitur kompleks backup terjadwal dan restore yang terbukti pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 75 berfungsi dan lulus uji",
              "pj": 0
            },
            {
              "fitur": "76",
              "uraian": "Mengembangkan serta menguji fitur kompleks pemulihan ke titik waktu tertentu dengan catatan perubahan biner pada sistem BusTrip Polinela sesuai butir penerimaan",
              "keluaran": "Modul fitur 76 berfungsi dan lulus uji",
              "pj": 1
            }
          ]
        }
      }
    },
    "unggulan": {
      "fitur": "40",
      "deskripsi": "Proses atomik persetujuan reservasi bus dengan penguncian baris InnoDB FOR UPDATE dipilih karena mencegah pemesanan ganda armada antartenant secara mutlak; dibuktikan melalui pengujian dua permintaan persetujuan serentak dan simulasi pembatalan otomatis saat gagal."
    },
    "deklarasi": true
  },
  "activeTab": "identitas"
};
