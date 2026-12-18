import path from 'path';
import fs from 'fs';
import os from 'os';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const isVercel = Boolean(process.env.VERCEL);

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  IS_VERCEL: isVercel,
  PORT: Number(process.env.PORT || 3000),
  DATABASE_URL: process.env.DATABASE_URL || '',
  JWT_SECRET: process.env.JWT_SECRET || 'bustrip-polinela-fallback-jwt-secret-key-2026',
  CSRF_SECRET: process.env.CSRF_SECRET || 'bustrip-polinela-fallback-csrf-secret-key-2026',
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:5173',
  UPLOAD_DIR: isVercel
    ? path.join(os.tmpdir(), 'bustrip-uploads')
    : path.resolve(process.cwd(), process.env.UPLOAD_DIR || './uploads'),
};

export function ensureUploadDirs(): void {
  const dirs = [
    env.UPLOAD_DIR,
    path.join(env.UPLOAD_DIR, 'letters'),
    path.join(env.UPLOAD_DIR, 'reports'),
    path.join(env.UPLOAD_DIR, 'buses'),
  ];
  for (const dir of dirs) {
    try {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    } catch {
      // Abaikan jika filesystem bersifat read-only saat cold start
    }
  }
}
