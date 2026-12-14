import React from 'react';

const STATUS_MAP: Record<
  string,
  { label: string; className: string; dotClass: string; pulse?: boolean }
> = {
  PENDING: {
    label: 'Menunggu Persetujuan',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
    pulse: true,
  },
  APPROVED: {
    label: 'Disetujui',
    className: 'bg-green-50 text-green-800 border-green-200',
    dotClass: 'bg-green-600',
  },
  REJECTED: {
    label: 'Ditolak',
    className: 'bg-rose-50 text-rose-800 border-rose-200',
    dotClass: 'bg-rose-500',
  },
  CANCELLED: {
    label: 'Dibatalkan',
    className: 'bg-slate-100 text-slate-600 border-slate-200',
    dotClass: 'bg-slate-400',
  },
  ON_TRIP: {
    label: 'Sedang Perjalanan',
    className: 'bg-emerald-100/70 text-[#0A1128] border-emerald-300',
    dotClass: 'bg-emerald-600',
    pulse: true,
  },
  COMPLETED: {
    label: 'Selesai',
    className: 'bg-[#0A1128]/5 text-[#0A1128] border-[#0A1128]/20',
    dotClass: 'bg-[#0A1128]',
  },

  ACTIVE: {
    label: 'Aktif',
    className: 'bg-green-50 text-green-800 border-green-200',
    dotClass: 'bg-green-600',
  },
  INACTIVE: {
    label: 'Tidak Aktif',
    className: 'bg-slate-100 text-slate-600 border-slate-200',
    dotClass: 'bg-slate-400',
  },
  SUSPENDED: {
    label: 'Ditangguhkan',
    className: 'bg-rose-50 text-rose-800 border-rose-200',
    dotClass: 'bg-rose-500',
  },
  MAINTENANCE: {
    label: 'Perawatan',
    className: 'bg-orange-50 text-orange-800 border-orange-200',
    dotClass: 'bg-orange-500',
  },
  SEDANG_DIGUNAKAN: {
    label: 'Sedang Digunakan',
    className: 'bg-emerald-100/70 text-[#0A1128] border-emerald-300',
    dotClass: 'bg-emerald-600',
    pulse: true,
  },

  AVAILABLE: {
    label: 'Tersedia',
    className: 'bg-green-50 text-green-800 border-green-200',
    dotClass: 'bg-green-600',
  },
  ON_DUTY: {
    label: 'Sedang Bertugas',
    className: 'bg-[#0A1128]/5 text-[#0A1128] border-[#0A1128]/20',
    dotClass: 'bg-emerald-500',
    pulse: true,
  },
  OFF_DUTY: {
    label: 'Libur / Off',
    className: 'bg-slate-100 text-slate-600 border-slate-200',
    dotClass: 'bg-slate-400',
  },

  SCHEDULED: {
    label: 'Terjadwal',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
  },
  IN_PROGRESS: {
    label: 'Sedang Berlangsung',
    className: 'bg-orange-50 text-orange-800 border-orange-200',
    dotClass: 'bg-orange-500',
    pulse: true,
  },

  ASSIGNED: {
    label: 'Ditugaskan',
    className: 'bg-slate-100 text-[#0A1128] border-slate-200',
    dotClass: 'bg-[#0A1128]',
  },
  READY: {
    label: 'Siap Berangkat',
    className: 'bg-green-50 text-green-800 border-green-200',
    dotClass: 'bg-green-600',
  },
  DEPARTED: {
    label: 'Dalam Perjalanan',
    className: 'bg-emerald-100/70 text-[#0A1128] border-emerald-300',
    dotClass: 'bg-emerald-600',
    pulse: true,
  },
  ISSUE_REPORTED: {
    label: 'Kendala Dilaporkan',
    className: 'bg-rose-50 text-rose-800 border-rose-200',
    dotClass: 'bg-rose-500',
    pulse: true,
  },
};

export function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_MAP[status] || {
    label: status,
    className: 'bg-slate-100 text-[#0A1128] border-slate-200',
    dotClass: 'bg-slate-400',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold tracking-tight border shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] whitespace-nowrap ${cfg.className}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ring-2 ring-current/15 ${cfg.dotClass} ${cfg.pulse ? 'animate-pulse' : ''}`}
      />
      {cfg.label}
    </span>
  );
}
