import { ActivityType, UserRole } from '../types';

export function formatDateTime(value: string | Date): string {
  const d = new Date(value);
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function formatDateOnly(value: string | Date): string {
  const d = new Date(value);
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

export function toLocalInputValue(value: string | Date): string {
  const d = new Date(value);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function getRoleLabel(role: UserRole): string {
  const map: Record<UserRole, string> = {
    SUPER_ADMIN: 'Super Admin',
    PRODI_ADMIN: 'Admin Program Studi',
    TRANSPORT_MANAGER: 'Pengelola Transportasi',
    DRIVER: 'Sopir Bus',
  };
  return map[role] || role;
}

export function getRoleHomePath(role: UserRole): string {
  switch (role) {
    case 'SUPER_ADMIN':
      return '/super-admin';
    case 'PRODI_ADMIN':
      return '/prodi';
    case 'TRANSPORT_MANAGER':
      return '/transport';
    case 'DRIVER':
      return '/driver';
  }
}

export function getActivityTypeLabel(type: ActivityType): string {
  const map: Record<ActivityType, string> = {
    FIELD_TRIP: 'Field Trip',
    KUNJUNGAN_INDUSTRI: 'Kunjungan Industri',
    PRAKTIK_LAPANGAN: 'Praktik Lapangan',
    STUDI_BANDING: 'Studi Banding',
    LAINNYA: 'Kegiatan Akademik Lainnya',
  };
  return map[type] || type;
}

export function formatCurrencyIdr(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return '-';
  const num = Number(value);
  if (Number.isNaN(num)) return '-';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num);
}
