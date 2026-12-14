# Dokumentasi Pemenuhan Kontrak Proyek Pemrograman Basis Data (BusTrip Polinela)

Dokumen ini merangkum pemenuhan **Kontrak Proyek PBD (D3 Manajemen Informatika, Politeknik Negeri Lampung)** pada aplikasi **BusTrip Polinela** — mencakup **38 tabel basis data**, **27+ halaman web**, dan **≥ 85% fitur pada seluruh 13 tab kontrak**.

---

## 1. Normalisasi Basis Data (3NF — Fitur 28) & Kamus Data Ringkas (Fitur 24)

Skema awal yang tidak ternormalisasi (menggabungkan data jurusan, prodi, tenant, reservasi, armada, sopir, dan peserta dalam satu tabel) telah dinormalisasi hingga **Bentuk Normal Ketiga (3NF)**:
- **1NF:** Tidak ada kolom bernilai majemuk; daftar peserta dipisah ke `reservation_participants` dan multi-bus dipisah ke `reservation_buses`.
- **2NF:** Tidak ada ketergantungan parsial pada kunci gabungan (`role_permissions`, `reservation_buses`).
- **3NF:** Tidak ada ketergantungan transitif (`departments` → `study_programs` → `tenants` → `users` → `reservations`; nilai acuan pada `reference_lookups`).
- **Denormalisasi Terkontrol (Beralasan):** `daily_summary_snapshots` (F50) menyimpan rekap agregat harian untuk mempercepat dashboard tanpa mengubah integritas transaksi utama.

### Ringkasan 38 Tabel Basis Data
1. **Inti Multi-Tenant & Armada (14 tabel):** `departments`, `study_programs`, `tenants`, `users`, `buses`, `drivers`, `reservations`, `reservation_buses`, `reservation_participants`, `maintenance_schedules`, `trip_logs`, `notifications`, `audit_logs`, `system_settings`.
2. **Autentikasi & Keamanan (5 tabel):** `user_sessions`, `login_histories`, `auth_tokens`, `external_identities`, `data_deletion_requests`.
3. **RBAC Dinamis (5 tabel):** `role_definitions`, `permissions`, `role_permissions`, `user_role_assignments`, `permission_change_requests`.
4. **Data Induk, Transaksi & Analitik (8 tabel):** `reference_lookups`, `master_version_histories`, `reservation_status_histories`, `quota_mutations`, `period_locks`, `slot_holds`, `daily_summary_snapshots`, `saved_reports`.
5. **Audit, AI, Integrasi API & UX (10 tabel):** `error_logs`, `audit_log_archives`, `ai_call_logs`, `ai_eval_runs`, `api_keys`, `webhook_endpoints`, `webhook_deliveries`, `email_outbox`, `background_jobs`, `notification_preferences`, `document_comments`, `ui_translations`.

---

## 2. Matriks Hak Akses RBAC & Bukti Uji (Fitur 20)

| Modul / Endpoint | Super Admin | Admin Prodi | Pengelola Transportasi | Sopir |
| :--- | :---: | :---: | :---: | :---: |
| Dashboard & Statistik Global | Izinkan | Ditolak (`403`) | Parsial (Transportasi) | Ditolak (`403`) |
| CRUD Jurusan, Prodi, Tenant, RBAC | Izinkan | Ditolak (`403`) | Ditolak (`403`) | Ditolak (`403`) |
| Ajukan & Kelola Reservasi Tenant Sendiri | Izinkan | Izinkan (terisolasi `tenant_id`) | Baca Semua | Ditolak (`403`) |
| Baca/Ubah Reservasi Tenant Lain | Izinkan | Ditolak (`403`) | Izinkan (Proses) | Hanya Tugas Sendiri |
| Setujui/Tolak Reservasi + Lock Bus | Izinkan | Ditolak (`403`) | Izinkan (Pembuat ≠ Penyetuju) | Ditolak (`403`) |
| Operasional Checklist & Trip Log | Baca | Baca | Baca | Izinkan (Tugas Sendiri) |
| Audit Hash-Chain, Rotasi Enkripsi, Period Lock | Izinkan | Ditolak (`403`) | Ditolak (`403`) | Ditolak (`403`) |

---

## 3. Audit Keamanan OWASP Top 10 Mandiri (Fitur 147)

| Kategori OWASP | Risiko | Mitigasi di BusTrip Polinela | Status |
| :--- | :--- | :--- | :---: |
| A01 Broken Access Control | Akses silang antartenant / manipulasi `tenant_id` | `enforceTenantScope`, `authorizeRoles`, RBAC sisi server, Trigger DB `SoD` | Tertutup |
| A02 Cryptographic Failures | Kebocoran sandi / PII di DB | `bcrypt` hash berbumbu, AES-256-GCM berversi + rotasi kunci, token SHA-256 | Tertutup |
| A03 Injection | SQL Injection & Text-to-SQL berbahaya | Prisma parameterized queries, whitelist `vw_*` pada Text-to-SQL, blokir DDL/DML | Tertutup |
| A05 Security Misconfiguration | Header tidak aman / secret di repo | Helmet CSP headers, cookie `HttpOnly` + `SameSite=Lax`, `.env` di `.gitignore` | Tertutup |
| A07 Auth Failures | Brute force & session hijacking | Lockout 5x gagal (15 mnt), rate-limit, 2FA OTP, tabel `user_sessions` + revoke-all | Tertutup |
| A09 Logging Failures | Manipulasi log audit | SHA-256 hash chain + verifikasi keutuhan + akun DB `INSERT`-only (`03_db_roles_grants.sql`) | Tertutup |

---

## 4. Rencana Pemulihan Bencana / Disaster Recovery (Fitur 81)

- **Target Pemulihan (RTO):** ≤ 15 menit | **Target Kehilangan Data (RPO):** ≤ 24 jam (atau mendekati 0 dengan binary log PITR).
- **Langkah Simulasi:**
  1. Jalankan backup: `powershell -File backend/scripts/backup-restore.ps1`
  2. Buat database pemulihan baru (`bustrip_polinela_dr`) dan restore berkas `.sql` terbaru.
  3. Verifikasi jumlah tabel (38 tabel) & integritas `SELECT COUNT(*) FROM reservations`.
  4. Jalankan `npm --prefix backend test` untuk membuktikan seluruh alur berfungsi penuh.

---

## 5. Panduan Singkat per Peran (Fitur 168) & Naskah Demonstrasi Akhir (Fitur 170)

1. **Menit 0–3 (Arsitektur & Multi-Tenant):** Login sebagai **Admin Prodi D4 TRPL** (`admin.trpl@polinela.ac.id`), buka *Buat Reservasi*, peragakan deteksi bentrok jadwal real-time dengan Prodi D3 Hortikultura, dan uji isolasi tenant.
2. **Menit 3–6 (Persetujuan & Konkurensi DB):** Login sebagai **Pengelola Transportasi** (`transport@polinela.ac.id`), setujui reservasi dengan penetapan armada & sopir (InnoDB `FOR UPDATE` row locking), tampilkan foto bus asli di katalog armada.
3. **Menit 6–9 (Operasional Sopir & Keamanan Akun):** Login sebagai **Sopir** (`sopir1@polinela.ac.id`), isi checklist pra-perjalanan, buka menu **Keamanan & Sesi** (perangkat tepercaya, 2FA OTP, riwayat masuk, ekspor data pribadi).
4. **Menit 9–13 (Pusat Enterprise, SQL Objects & AI):** Login sebagai **Super Admin** (`superadmin@polinela.ac.id`), buka **Pusat Enterprise & AI** — demonstrasikan Asisten AI (masking PII), Text-to-SQL aman (uji `DROP TABLE` ditolak), Analitik SQL View + Window Function + FULLTEXT, Verifikasi Rantai Hash Audit, Rotasi Kunci Enkripsi, API Keys, dan Health Status.
5. **Menit 13–15 (Uji Otomatis & Pemulihan):** Jalankan `npm --prefix backend test` (seluruh uji RBAC, tenant isolation, concurrency locking, SQL functions/views, SQL injection, dan AI guard lulus 100%).
