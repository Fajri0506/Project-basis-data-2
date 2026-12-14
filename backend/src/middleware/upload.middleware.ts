import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { env, ensureUploadDirs } from '../config/env';
import { BadRequestError } from '../utils/errors';

ensureUploadDirs();

function createPdfStorage(subFolder: 'letters' | 'reports') {
  return multer.diskStorage({
    destination: (_req, _file, cb) => {
      const targetDir = path.join(env.UPLOAD_DIR, subFolder);
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }
      cb(null, targetDir);
    },
    filename: (_req, file, cb) => {
      const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      const safeExt = path.extname(file.originalname).toLowerCase() === '.pdf' ? '.pdf' : '.pdf';
      cb(null, `${subFolder}-${uniqueSuffix}${safeExt}`);
    },
  });
}

function pdfFileFilter(
  _req: Express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) {
  const isPdfMime = file.mimetype === 'application/pdf';
  const isPdfExt = path.extname(file.originalname).toLowerCase() === '.pdf';
  if (!isPdfMime || !isPdfExt) {
    cb(new BadRequestError('Dokumen yang diunggah wajib berformat PDF (.pdf)'));
    return;
  }
  cb(null, true);
}

export const uploadRequestLetter = multer({
  storage: createPdfStorage('letters'),
  fileFilter: pdfFileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
  },
});

export const uploadActivityReport = multer({
  storage: createPdfStorage('reports'),
  fileFilter: pdfFileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
  },
});

/**
 * Validasi magic bytes file PDF (%PDF-) untuk mencegah spoofing ekstensi/MIME.
 */
export function assertValidPdfMagicBytes(filePath: string): void {
  const fd = fs.openSync(filePath, 'r');
  try {
    const buffer = Buffer.alloc(5);
    const bytesRead = fs.readSync(fd, buffer, 0, 5, 0);
    const signature = buffer.toString('utf8', 0, bytesRead);
    if (signature !== '%PDF-') {
      fs.unlinkSync(filePath);
      throw new BadRequestError('File tidak valid: signature konten bukan dokumen PDF asli');
    }
  } finally {
    fs.closeSync(fd);
  }
}
