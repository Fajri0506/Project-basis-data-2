# Dokumentasi REST API — BusTrip Polinela

Base URL lokal: `http://localhost:3000/api/v1`

---

## 1. Mekanisme Autentikasi & Keamanan

1. **JWT HTTP-only Cookie**:
   - Endpoint `POST /auth/login` mengeset HTTP-only cookie `access_token` dan cookie `csrf_token`, serta mengembalikan informasi user dan `csrfToken` di response body.
2. **Proteksi CSRF**:
   - Seluruh endpoint yang mengubah state (`POST`, `PUT`, `PATCH`, `DELETE`) kecuali `/auth/login` wajib menyertakan header `X-CSRF-Token` yang nilainya cocok dengan klaim `csrfToken` dalam cookie JWT.
3. **Tenant Isolation**:
   - Pengguna ber-role `PRODI_ADMIN` selalu dibatasi ke `tenantId` yang tersimpan pada token sesi terautentikasi. Field `tenantId` pada payload/query dari klien diabaikan atau ditolak jika mencoba mengakses tenant lain.

---

## 2. Daftar Endpoint

### A. Autentikasi (`/auth`)
| Method | Endpoint | Akses | Deskripsi |
|---|---|---|---|
| `POST` | `/auth/login` | Publik (Rate limited) | Login dengan `email` & `password`. Mengembalikan data user & `csrfToken` serta set cookie. |
| `POST` | `/auth/logout` | Authenticated | Menghapus cookie `access_token` & `csrf_token`. |
| `GET` | `/auth/me` | Authenticated | Mendapatkan profil user aktif beserta info tenant/driver terkait. |
| `PATCH` | `/auth/profile` | Authenticated | Memperbarui profil pribadi (nama, telepon, password). |

### B. Dashboard (`/dashboard`)
| Method | Endpoint | Akses | Deskripsi |
|---|---|---|---|
| `GET` | `/dashboard/stats` | Authenticated | Statistik ringkas sesuai role (`SUPER_ADMIN`, `PRODI_ADMIN`, `TRANSPORT_MANAGER`, `DRIVER`). |

### C. Jurusan, Program Studi & Tenant (`/departments`, `/study-programs`, `/tenants`)
| Method | Endpoint | Akses | Deskripsi |
|---|---|---|---|
| `GET` | `/departments` | Authenticated | Daftar jurusan aktif/semua. |
| `POST` | `/departments` | `SUPER_ADMIN` | Tambah jurusan baru. |
| `PATCH` | `/departments/:id` | `SUPER_ADMIN` | Ubah data jurusan. |
| `DELETE` | `/departments/:id` | `SUPER_ADMIN` | Soft delete jurusan. |
| `GET` | `/study-programs` | Authenticated | Daftar program studi. |
| `POST` | `/study-programs` | `SUPER_ADMIN` | Tambah program studi baru. |
| `PATCH` | `/study-programs/:id` | `SUPER_ADMIN` | Ubah data program studi. |
| `DELETE` | `/study-programs/:id` | `SUPER_ADMIN` | Soft delete program studi. |
| `GET` | `/tenants` | `SUPER_ADMIN`, `TRANSPORT_MANAGER` | Daftar tenant (prodi terdaftar). |
| `POST` | `/tenants` | `SUPER_ADMIN` | Onboarding tenant baru (opsional langsung membuat akun `PRODI_ADMIN`). |
| `GET` | `/tenants/:id` | `SUPER_ADMIN`, `PRODI_ADMIN` (tenant sendiri) | Detail tenant. |
| `PATCH` | `/tenants/:id` | `SUPER_ADMIN` | Ubah data / aktivasi / nonaktivasi tenant. |

### D. Manajemen Pengguna (`/users`)
| Method | Endpoint | Akses | Deskripsi |
|---|---|---|---|
| `GET` | `/users` | `SUPER_ADMIN` | Daftar pengguna dengan filter role, tenant, status, pencarian. |
| `POST` | `/users` | `SUPER_ADMIN` | Membuat akun pengguna baru (Super Admin, Admin Prodi, Pengelola Transportasi). |
| `PATCH` | `/users/:id` | `SUPER_ADMIN` | Mengubah data/role/status pengguna. |
| `DELETE` | `/users/:id` | `SUPER_ADMIN` | Soft delete pengguna. |

### E. Manajemen Armada Bus & Perawatan (`/buses`, `/maintenance`)
| Method | Endpoint | Akses | Deskripsi |
|---|---|---|---|
| `GET` | `/buses` | Authenticated | Daftar bus beserta status operasional dinamis (`SEDANG_DIGUNAKAN` dihitung real-time). |
| `GET` | `/buses/availability` | Authenticated | Cek bus yang tersedia untuk rentang `start`, `end`, dan `participants`. |
| `POST` | `/buses` | `TRANSPORT_MANAGER`, `SUPER_ADMIN` | Tambah armada bus baru. |
| `GET` | `/buses/:id` | Authenticated | Detail armada bus beserta jadwal terkait. |
| `PATCH` | `/buses/:id` | `TRANSPORT_MANAGER`, `SUPER_ADMIN` | Ubah data armada bus. |
| `DELETE` | `/buses/:id` | `TRANSPORT_MANAGER`, `SUPER_ADMIN` | Soft delete armada bus. |
| `GET` | `/maintenance` | `TRANSPORT_MANAGER`, `SUPER_ADMIN`, `PRODI_ADMIN` | Daftar jadwal perawatan bus. |
| `POST` | `/maintenance` | `TRANSPORT_MANAGER`, `SUPER_ADMIN` | Buat jadwal perawatan (divalidasi tidak bentrok dengan reservasi `APPROVED`/`ON_TRIP`). |
| `PATCH` | `/maintenance/:id` | `TRANSPORT_MANAGER`, `SUPER_ADMIN` | Ubah jadwal / status perawatan. |
| `DELETE` | `/maintenance/:id` | `TRANSPORT_MANAGER`, `SUPER_ADMIN` | Hapus jadwal perawatan. |

### F. Manajemen Sopir & Eksekusi Perjalanan (`/drivers`, `/driver`, `/trips`)
| Method | Endpoint | Akses | Deskripsi |
|---|---|---|---|
| `GET` | `/drivers` | `TRANSPORT_MANAGER`, `SUPER_ADMIN` | Daftar sopir beserta status & masa berlaku SIM. |
| `POST` | `/drivers` | `TRANSPORT_MANAGER`, `SUPER_ADMIN` | Tambah data sopir & akun user `DRIVER`. |
| `GET` | `/drivers/:id` | `TRANSPORT_MANAGER`, `SUPER_ADMIN` | Detail sopir. |
| `PATCH` | `/drivers/:id` | `TRANSPORT_MANAGER`, `SUPER_ADMIN` | Update data/status sopir. |
| `GET` | `/driver/assignments` | `DRIVER` | Jadwal tugas perjalanan khusus sopir yang sedang login. |
| `POST` | `/trips/:id/confirm-readiness` | `DRIVER` | Konfirmasi kesiapan sopir sebelum perjalanan. |
| `POST` | `/trips/:id/checklist` | `DRIVER` | Simpan hasil checklist kendaraan pra-perjalanan. |
| `POST` | `/trips/:id/start` | `DRIVER`, `TRANSPORT_MANAGER` | Mulai perjalanan (`ON_TRIP` / `DEPARTED`) & catat KM awal. |
| `POST` | `/trips/:id/complete` | `DRIVER`, `TRANSPORT_MANAGER` | Selesaikan perjalanan (`COMPLETED`) & catat KM akhir. |
| `POST` | `/trips/:id/report-issue` | `DRIVER` | Laporkan kendala kendaraan selama perjalanan. |

### G. Reservasi & Peserta (`/reservations`)
| Method | Endpoint | Akses | Deskripsi |
|---|---|---|---|
| `GET` | `/reservations` | `SUPER_ADMIN`, `TRANSPORT_MANAGER`, `PRODI_ADMIN` | Daftar reservasi (`PRODI_ADMIN` terisolasi pada `tenantId` sendiri). |
| `GET` | `/reservations/calendar` | Authenticated | Event kalender (slot tenant lain disamarkan untuk `PRODI_ADMIN`). |
| `POST` | `/reservations` | `PRODI_ADMIN`, `SUPER_ADMIN` | Ajukan reservasi baru (multipart PDF atau JSON). |
| `GET` | `/reservations/:id` | `SUPER_ADMIN`, `TRANSPORT_MANAGER`, `PRODI_ADMIN` (milik sendiri) | Detail reservasi lengkap. |
| `PATCH` | `/reservations/:id` | `PRODI_ADMIN` (milik sendiri), `SUPER_ADMIN` | Revisi pengajuan `PENDING`/`REJECTED` atau isi laporan kegiatan selesai. |
| `POST` | `/reservations/:id/approve` | `TRANSPORT_MANAGER`, `SUPER_ADMIN` | Setujui reservasi & tetapkan 1+ pasangan `{ busId, driverId }` dengan transaksi & `FOR UPDATE`. |
| `POST` | `/reservations/:id/reject` | `TRANSPORT_MANAGER`, `SUPER_ADMIN` | Tolak reservasi dengan alasan penolakan wajib. |
| `POST` | `/reservations/:id/cancel` | `PRODI_ADMIN` (milik sendiri), `TRANSPORT_MANAGER`, `SUPER_ADMIN` | Batalkan reservasi. |
| `GET` | `/reservations/:id/voucher` | `PRODI_ADMIN` (milik sendiri), `TRANSPORT_MANAGER`, `SUPER_ADMIN` | Unduh Bukti Reservasi PDF (status `APPROVED`/`ON_TRIP`/`COMPLETED`). |
| `GET` | `/reservations/:id/participants` | `PRODI_ADMIN` (milik sendiri), `TRANSPORT_MANAGER`, `SUPER_ADMIN` | Daftar peserta reservasi. |
| `POST` | `/reservations/:id/participants` | `PRODI_ADMIN` (milik sendiri), `SUPER_ADMIN` | Tambah peserta reservasi. |
| `DELETE` | `/reservations/:id/participants/:participantId` | `PRODI_ADMIN` (milik sendiri), `SUPER_ADMIN` | Hapus peserta reservasi. |

### H. Notifikasi, Laporan, Audit Log & Pengaturan
| Method | Endpoint | Akses | Deskripsi |
|---|---|---|---|
| `GET` | `/notifications` | Authenticated | Daftar notifikasi milik pengguna aktif + jumlah belum dibaca. |
| `PATCH` | `/notifications/:id/read` | Authenticated | Tandai satu notifikasi telah dibaca. |
| `PATCH` | `/notifications/read-all` | Authenticated | Tandai seluruh notifikasi pengguna telah dibaca. |
| `GET` | `/reports/summary` | `SUPER_ADMIN`, `TRANSPORT_MANAGER`, `PRODI_ADMIN` | Ringkasan statistik laporan (terisolasi tenant untuk `PRODI_ADMIN`). |
| `GET` | `/reports/reservations` | `SUPER_ADMIN`, `TRANSPORT_MANAGER`, `PRODI_ADMIN` | Laporan detail reservasi terfilter. |
| `GET` | `/reports/buses` | `SUPER_ADMIN`, `TRANSPORT_MANAGER` | Laporan frekuensi & utilisasi armada bus. |
| `GET` | `/reports/trips` | `SUPER_ADMIN`, `TRANSPORT_MANAGER`, `PRODI_ADMIN` | Laporan riwayat perjalanan & penugasan sopir. |
| `GET` | `/reports/export/pdf` | `SUPER_ADMIN`, `TRANSPORT_MANAGER`, `PRODI_ADMIN` | Ekspor laporan dalam format PDF. |
| `GET` | `/reports/export/excel` | `SUPER_ADMIN`, `TRANSPORT_MANAGER`, `PRODI_ADMIN` | Ekspor laporan dalam format Excel (`.xlsx`). |
| `GET` | `/audit-logs` | `SUPER_ADMIN` | Riwayat aktivitas sistem teraudit. |
| `GET` | `/settings` | `SUPER_ADMIN`, `TRANSPORT_MANAGER` | Pengaturan global aplikasi. |
| `PATCH` | `/settings` | `SUPER_ADMIN` | Perbarui pengaturan aplikasi (buffer waktu, ukuran file maksimal, dll.). |
