# Panduan Instalasi & Menjalankan Aplikasi — BusTrip Polinela

---

## 1. Prasyarat Sistem

1. **Node.js LTS** (v18+ atau v20+/v24+) & **npm**
2. **XAMPP** dengan modul **MySQL 8 / MariaDB**
3. **Visual Studio Code** (disarankan)
4. Browser modern (Chrome / Edge / Firefox)

---

## 2. Konfigurasi Database MySQL (XAMPP)

1. Buka **XAMPP Control Panel** dan klik **Start** pada layanan **MySQL** (pastikan port `3306` aktif).
2. Buat database kosong bernama `bustrip_polinela` melalui phpMyAdmin atau MySQL CLI:
   ```sql
   CREATE DATABASE IF NOT EXISTS bustrip_polinela CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

---

## 3. Instalasi Dependensi & Environment

### Backend
1. Masuk ke folder `backend`:
   ```bash
   cd backend
   npm install
   ```
2. Salin file `.env.example` menjadi `.env`:
   ```bash
   copy .env.example .env
   ```
3. Sesuaikan isi `backend/.env` dengan kredensial MySQL Anda:
   ```env
   NODE_ENV=development
   PORT=3000
   DATABASE_URL="mysql://root:@localhost:3306/bustrip_polinela"
   JWT_SECRET="ganti-dengan-secret-jwt-minimal-32-karakter"
   CSRF_SECRET="ganti-dengan-secret-csrf-minimal-32-karakter"
   FRONTEND_URL="http://localhost:5173"
   UPLOAD_DIR="./uploads"
   ```

### Frontend
1. Masuk ke folder `frontend`:
   ```bash
   cd frontend
   npm install
   ```

---

## 4. Migrasi Database & Seeding Data Dummy

Masuk ke folder `backend` dan jalankan perintah Prisma:
```bash
cd backend
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
```

> **Catatan:** Seluruh data hasil seeding adalah **data dummy akademik** untuk keperluan simulasi dan pengembangan sistem, bukan data resmi Politeknik Negeri Lampung.

---

## 5. Menjalankan Aplikasi Secara Lokal

Buka dua terminal di Visual Studio Code:

**Terminal 1 — Backend (http://localhost:3000)**
```bash
cd backend
npm run dev
```

**Terminal 2 — Frontend (http://localhost:5173)**
```bash
cd frontend
npm run dev
```

Atau dari root proyek:
```bash
npm run dev
```

Buka browser dan kunjungi `http://localhost:5173`.

---

## 6. Akun Demo Setiap Role (Seed Data Dummy)

Seluruh akun demo menggunakan password: `Password123!`

| Role | Email | Keterangan |
|---|---|---|
| **Super Admin** | `superadmin@polinela.ac.id` | Administrator global sistem |
| **Pengelola Transportasi** | `transport@polinela.ac.id` | Pengelola armada, persetujuan, dan sopir |
| **Admin Prodi (TRPL)** | `admin.trpl@polinela.ac.id` | Tenant: D4 Teknologi Rekayasa Perangkat Lunak |
| **Admin Prodi (Hortikultura)** | `admin.horti@polinela.ac.id` | Tenant: D3 Hortikultura |
| **Admin Prodi (Agribisnis)** | `admin.agribisnis@polinela.ac.id` | Tenant: D4 Agribisnis Pangan |
| **Sopir 1** | `sopir1@polinela.ac.id` | Sopir Bus Kampus (Hendra Wijaya) |
| **Sopir 2** | `sopir2@polinela.ac.id` | Sopir Bus Kampus (Slamet Riyadi) |

---

## 7. Menjalankan Automated Tests

Dari folder `backend`:
```bash
cd backend
npm test
```

Suite test mencakup:
- Autentikasi & proteksi RBAC (`auth-rbac.test.ts`)
- Isolasi data antartenant (`tenant-isolation.test.ts`)
- Validasi anti-bentrok jadwal & pengujian konkurensi *double booking* (`schedule-conflict.test.ts`)
