# Panduan Deploy BusTrip Polinela ke Vercel + Neon (PostgreSQL)

Proyek **BusTrip Polinela** sudah disesuaikan penuh untuk dideploy dalam **1 Project Vercel** (Frontend React + Backend Express Serverless pada 1 domain yang sama) dengan **Database PostgreSQL di Neon**.

---

## 1. Buat Database di Neon (Gratis)

1. Buka [https://console.neon.tech](https://console.neon.tech) lalu login (bisa pakai akun GitHub).
2. Klik **New Project**:
   - **Project name:** `bustrip-polinela`
   - **Postgres version:** `16` atau `17`
   - **Region:** pilih `Asia Pacific (Singapore)` agar cepat dari Indonesia.
3. Setelah project selesai dibuat, klik tombol **Connect** dan salin **Connection String** (pilih tab **Prisma** / **Connection string**):
   ```text
   postgresql://neondb_owner:PASSWORD@ep-xxxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require
   ```
   Simpan URL ini sebagai nilai `DATABASE_URL`.

---

## 2. Isi Tabel, Objek SQL Enterprise, & Akun Demo ke Neon

Jalankan satu kali dari terminal VS Code di komputer Anda agar seluruh 44 tabel, SQL VIEW/FUNCTION/PROCEDURE/TRIGGER, dan akun demo langsung terpasang di Neon:

1. Buka file `backend/.env` dan ganti baris `DATABASE_URL` dengan connection string Neon Anda:
   ```env
   DATABASE_URL="postgresql://neondb_owner:PASSWORD@ep-xxxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"
   ```
2. Jalankan perintah berikut di terminal (dari folder root proyek):
   ```powershell
   npm run db:setup
   ```
   Perintah ini otomatis menjalankan:
   - `prisma generate`
   - `prisma db push` (membuat 44 tabel di Neon)
   - `apply-enterprise-sql.ts` (memasang VIEW, FUNCTION, PROCEDURE, TRIGGER, dan GIN FULLTEXT PostgreSQL)
   - `seed.ts` & `seed-enterprise.ts` (mengisi akun demo, 4 bus, sopir, prodi, dan contoh reservasi)

---

## 3. Push Perubahan ke GitHub

Pastikan perubahan konfigurasi Neon & Vercel sudah di-push ke repositori GitHub Anda (`Fajri0506/Project-basis-data-2`):

```powershell
git add .
git commit -m "chore: configure PostgreSQL Neon and Vercel full-stack deployment"
git push origin main
```

---

## 4. Deploy Frontend + Backend ke Vercel (1 Project)

1. Buka [https://vercel.com/new](https://vercel.com/new) dan login dengan GitHub.
2. Pilih repositori **`Fajri0506/Project-basis-data-2`** → klik **Import**.
3. **Root Directory:** biarkan kosong / root (`./`), karena `vercel.json` di root sudah mengatur:
   - Install dependencies (`root`, `backend`, `frontend`)
   - Generate Prisma Client (`rhel-openssl-3.0.x`) + Build Backend + Build Frontend
   - Routing `/api/*` dan `/uploads/*` ke `api/index.js` (Express Serverless)
   - SPA routing React ke `frontend/dist/index.html`
4. Buka bagian **Environment Variables**, lalu tambahkan variabel berikut:

   | Key | Contoh Nilai |
   |---|---|
   | `NODE_ENV` | `production` |
   | `DATABASE_URL` | `postgresql://neondb_owner:...@ep-xxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require` |
   | `JWT_SECRET` | String acak minimal 32 karakter (contoh: `polinela-bustrip-prod-jwt-9f8e7d6c5b4a3210`) |
   | `CSRF_SECRET` | String acak minimal 32 karakter (contoh: `polinela-bustrip-prod-csrf-1a2b3c4d5e6f7890`) |
   | `FRONTEND_URL` | `https://nama-project-anda.vercel.app` *(bisa diisi setelah deploy pertama, atau biarkan sementara karena CORS sudah mengizinkan `*.vercel.app`)* |

5. Klik **Deploy** dan tunggu proses build selesai (±2–3 menit).

---

## 5. Verifikasi Setelah Deploy

1. Buka `https://nama-project-anda.vercel.app/api/v1/health` → pastikan muncul status `ok` / `200`.
2. Buka `https://nama-project-anda.vercel.app/login` → uji login dengan akun demo:
   - **Super Admin:** `superadmin@polinela.ac.id` / `Password123!`
   - **Pengelola Transportasi:** `transport@polinela.ac.id` / `Password123!`
   - **Admin Prodi D4 TRPL:** `admin.trpl@polinela.ac.id` / `Password123!`
   - **Sopir:** `sopir1@polinela.ac.id` / `Password123!`

> **Catatan Upload PDF di Vercel:** Pada lingkungan serverless Vercel, file PDF yang diunggah disimpan sementara di `/tmp/bustrip-uploads`. Jika nantinya dibutuhkan penyimpanan permanen lintas restart di produksi kampus, dapat disambungkan ke Vercel Blob atau S3/Cloudflare R2.
