import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env, ensureUploadDirs } from './config/env';
import apiV1Routes from './routes';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';

ensureUploadDirs();

const app = express();

// Wajib di balik reverse proxy (Vercel / Nginx) agar req.ip, rate-limit, dan cookie secure bekerja tepat
app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

const vercelOrigins = [
  process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
  process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : '',
].filter(Boolean);

const allowedOrigins = Array.from(
  new Set([
    ...env.FRONTEND_URL.split(',').map((o) => o.trim()).filter(Boolean),
    ...vercelOrigins,
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ])
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        (env.IS_VERCEL && origin.endsWith('.vercel.app'))
      ) {
        callback(null, true);
      } else {
        callback(new Error('Origin tidak diizinkan oleh kebijakan CORS'));
      }
    },
    credentials: true,
  })
);

app.use(cookieParser());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

app.use('/uploads', express.static(env.UPLOAD_DIR));

app.use('/api/v1', apiV1Routes);

// F139: Versi API v2 berjalan berdampingan tanpa merusak klien v1
app.use(
  '/api/v2',
  (req, res, next) => {
    res.setHeader('X-API-Version', 'v2');
    next();
  },
  apiV1Routes
);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
