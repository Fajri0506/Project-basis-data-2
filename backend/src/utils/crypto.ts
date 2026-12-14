import crypto from 'crypto';
import { env } from '../config/env';

const COMMON_PASSWORDS = new Set([
  '12345678',
  '123456789',
  'password',
  'password123',
  'qwerty123',
  'admin123',
  'admin1234',
  'polinela123',
  'iloveyou',
  'letmein123',
]);

export function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function generateRandomToken(bytes = 24): string {
  return crypto.randomBytes(bytes).toString('hex');
}

export function generateOtpCode(): string {
  return String(crypto.randomInt(100000, 999999));
}

export function validatePasswordPolicy(password: string): { valid: boolean; reason?: string } {
  if (!password || password.length < 8) {
    return { valid: false, reason: 'Kata sandi minimal 8 karakter' };
  }
  if (COMMON_PASSWORDS.has(password.toLowerCase())) {
    return { valid: false, reason: 'Kata sandi terlalu umum dan mudah ditebak' };
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return { valid: false, reason: 'Kata sandi harus mengandung kombinasi huruf dan angka' };
  }
  return { valid: true };
}

function deriveKey(version: number): Buffer {
  const secretBase =
    (version === 2 ? process.env.ENCRYPTION_KEY_V2 : process.env.ENCRYPTION_KEY_V1) ||
    `${env.JWT_SECRET}:key-v${version}`;
  return crypto.createHash('sha256').update(secretBase).digest();
}

export const CURRENT_ENCRYPTION_KEY_VERSION = Number(process.env.ENCRYPTION_KEY_VERSION || '1');

export function encryptField(plain: string, keyVersion = CURRENT_ENCRYPTION_KEY_VERSION): string {
  const key = deriveKey(keyVersion);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v${keyVersion}:${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptField(payload: string): string {
  const parts = payload.split(':');
  if (parts.length !== 4 || !parts[0].startsWith('v')) {
    return payload;
  }
  const version = Number(parts[0].slice(1)) || 1;
  const key = deriveKey(version);
  const iv = Buffer.from(parts[1], 'hex');
  const tag = Buffer.from(parts[2], 'hex');
  const encrypted = Buffer.from(parts[3], 'hex');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
}

export function maskIdentifier(val?: string | null): string {
  if (!val) return '-';
  const clean = val.trim();
  if (clean.length <= 4) return '****';
  return `${'*'.repeat(Math.max(4, clean.length - 4))}${clean.slice(-4)}`;
}

export function maskPhone(val?: string | null): string {
  if (!val) return '-';
  const clean = val.trim();
  if (clean.length <= 6) return '****';
  return `${clean.slice(0, 4)}****${clean.slice(-3)}`;
}

export function maskSensitiveText(text: string): { masked: string; replacements: Record<string, string> } {
  const replacements: Record<string, string> = {};
  let idx = 1;
  let masked = text;

  // Mask email addresses
  masked = masked.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, (m) => {
    const tag = `[EMAIL_${idx++}]`;
    replacements[tag] = m;
    return tag;
  });

  // Mask Indonesian phone numbers & 10-18 digit NIP/NIK
  masked = masked.replace(/\b(?:\+62|08)\d[\d-]{7,13}\b/g, (m) => {
    const tag = `[PHONE_${idx++}]`;
    replacements[tag] = m;
    return tag;
  });

  masked = masked.replace(/\b\d{10,18}\b/g, (m) => {
    const tag = `[ID_${idx++}]`;
    replacements[tag] = m;
    return tag;
  });

  return { masked, replacements };
}

export function signHmacSha256(payload: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
}
