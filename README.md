# BusTrip Polinela

**Sistem Informasi Reservasi Bus untuk Kegiatan Field Trip Program Studi Berbasis Web dengan Arsitektur Multi-Tenant di Politeknik Negeri Lampung.**

---

## Ringkasan Arsitektur

- **Arsitektur Multi-Tenant**: *Shared Database, Shared Schema* menggunakan kolom `tenant_id` pada MySQL (`bustrip_polinela`).
- **Role Pengguna**:
  1. **Super Admin** (`SUPER_ADMIN`) — pengelola global, onboarding & aktivasi tenant, jurusan/prodi, pengguna, audit log, pengaturan aplikasi, dan laporan global.
  2. **Admin Program Studi** (`PRODI_ADMIN`) — pengelola tenant program studi (terisolasi per `tenant_id`), mengajukan reservasi, mengelola daftar peserta, melihat kalender ketersediaan, mengunduh bukti reservasi PDF, dan melaporkan kegiatan.
  3. **Pengelola Transportasi** (`TRANSPORT_MANAGER`) — mengelola armada bus kampus, sopir, perawatan berkala, persetujuan/penolakan reservasi, penetapan multi-bus & sopir dengan sistem anti-bentrok, monitoring perjalanan, dan laporan armada.
  4. **Sopir** (`DRIVER`) — melihat jadwal tugas pribadi, konfirmasi kesiapan, checklist kendaraan pra-perjalanan, update status berangkat/selesai & odometer, serta pelaporan kendala kendaraan.
- **Sistem Anti Bentrok Jadwal**: Validasi irisan interval setengah terbuka `startA < endB AND endA > startB` dengan buffer waktu antarperjalanan serta *row-level locking* InnoDB (`SELECT ... FOR UPDATE`) dalam transaksi Prisma.

---

## Struktur Proyek

```text
bustrip-polinela/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── types/
│   │   ├── utils/
│   │   ├── validators/
│   │   ├── app.ts
│   │   └── server.ts
│   ├── tests/
│   └── uploads/
├── frontend/
│   └── src/
│       ├── components/
│       ├── contexts/
│       ├── layouts/
│       ├── pages/
│       ├── services/
│       ├── types/
│       ├── utils/
│       ├── App.tsx
│       └── main.tsx
├── docs/
│   ├── PRD.md
│   ├── ERD.md
│   ├── API.md
│   └── INSTALLATION.md
└── README.md
```

---

## Teknologi yang Digunakan

- **Frontend**: React.js (Vite), TypeScript, Tailwind CSS, React Router, Axios, TanStack Query, React Hook Form, Zod, Lucide React, Recharts, Sonner.
- **Backend**: Node.js, Express.js, TypeScript, Prisma ORM, JWT (HTTP-only Cookie) + CSRF Protection, bcrypt, Zod, Multer, Helmet, Rate Limiter, PDFKit, ExcelJS.
- **Database**: MySQL 8 / MariaDB (XAMPP).
- **Testing**: Vitest & Supertest.

---

## Instalasi & Menjalankan Secara Lokal

1. Aktifkan layanan **MySQL** melalui **XAMPP Control Panel** (port `3306`).
2. Buat database `bustrip_polinela` atau biarkan Prisma migration membuatnya.
3. Instal dependensi dan siapkan database:
   ```bash
   cd backend
   npm install
   copy .env.example .env
   npx prisma generate
   npx prisma migrate dev --name init
   npm run prisma:seed
   ```
4. Instal dependensi frontend:
   ```bash
   cd ../frontend
   npm install
   ```
5. Jalankan backend (`http://localhost:3000`) dan frontend (`http://localhost:5173`):
   ```bash
   # Terminal 1
   cd backend && npm run dev

   # Terminal 2
   cd frontend && npm run dev
   ```

---

## Akun Demo (Data Dummy Akademik)

Seluruh akun demo menggunakan password: `Password123!`

| Role | Email | Catatan |
|---|---|---|
| Super Admin | `superadmin@polinela.ac.id` | Akses Global |
| Pengelola Transportasi | `transport@polinela.ac.id` | Operasional Armada & Persetujuan |
| Admin Prodi TRPL | `admin.trpl@polinela.ac.id` | Tenant D4 TRPL |
| Admin Prodi Hortikultura | `admin.horti@polinela.ac.id` | Tenant D3 Hortikultura |
| Admin Prodi Agribisnis | `admin.agribisnis@polinela.ac.id` | Tenant D4 Agribisnis Pangan |
| Sopir 1 | `sopir1@polinela.ac.id` | Hendra Wijaya |

> **Catatan:** Seluruh data program studi, armada bus, sopir, dan reservasi pada seed merupakan data dummy akademik, bukan data resmi Politeknik Negeri Lampung.

---

## Menjalankan Automated Tests

```bash
cd backend
npm test
```

## Dokumentasi Lengkap

- [Product Requirements Document (PRD)](docs/PRD.md)
- [Entity Relationship Diagram (ERD) & Flowchart](docs/ERD.md)
- [Spesifikasi REST API](docs/API.md)
- [Panduan Instalasi](docs/INSTALLATION.md)
