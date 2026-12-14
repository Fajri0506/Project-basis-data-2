import React from 'react';
import { LucideIcon } from 'lucide-react';

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'emerald',
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  accent?: 'emerald' | 'blue' | 'amber' | 'rose' | 'indigo';
}) {
  const accentMap = {
    emerald: {
      topBar: 'from-emerald-400 via-emerald-500 to-teal-500',
      glow: 'bg-emerald-500/10',
      iconBg:
        'bg-gradient-to-br from-emerald-50 to-teal-50/80 text-emerald-600 ring-1 ring-emerald-500/20 shadow-sm shadow-emerald-500/10',
      badge: 'text-emerald-800 bg-emerald-50/90 border border-emerald-200/70',
    },
    blue: {
      topBar: 'from-[#0A1128] via-slate-800 to-emerald-800',
      glow: 'bg-slate-900/5',
      iconBg:
        'bg-gradient-to-br from-slate-50 to-slate-100 text-[#0A1128] ring-1 ring-[#0A1128]/15 shadow-sm',
      badge: 'text-[#0A1128] bg-slate-100/90 border border-slate-200/80',
    },
    amber: {
      topBar: 'from-amber-400 via-amber-500 to-orange-500',
      glow: 'bg-amber-500/10',
      iconBg:
        'bg-gradient-to-br from-amber-50 to-orange-50/70 text-amber-600 ring-1 ring-amber-500/25 shadow-sm shadow-amber-500/10',
      badge: 'text-amber-800 bg-amber-50/90 border border-amber-200/70',
    },
    rose: {
      topBar: 'from-rose-400 via-rose-500 to-pink-500',
      glow: 'bg-rose-500/10',
      iconBg:
        'bg-gradient-to-br from-rose-50 to-pink-50/70 text-rose-600 ring-1 ring-rose-500/20 shadow-sm shadow-rose-500/10',
      badge: 'text-rose-800 bg-rose-50/90 border border-rose-200/70',
    },
    indigo: {
      topBar: 'from-teal-400 via-emerald-600 to-[#0A1128]',
      glow: 'bg-teal-500/10',
      iconBg:
        'bg-gradient-to-br from-emerald-50 to-teal-100/60 text-emerald-700 ring-1 ring-emerald-600/20 shadow-sm',
      badge: 'text-emerald-900 bg-emerald-50/90 border border-emerald-200/70',
    },
  };

  const theme = accentMap[accent];

  return (
    <div className="relative overflow-hidden saas-card saas-card-interactive rounded-2xl p-5 group">
      <div className={`absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r ${theme.topBar}`} />
      <div
        className={`pointer-events-none absolute -right-8 -top-8 w-28 h-28 rounded-full blur-2xl opacity-70 group-hover:opacity-100 transition-opacity ${theme.glow}`}
      />
      <div className="relative flex items-start justify-between gap-3 pt-0.5">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500 truncate">
            {title}
          </p>
          <p className="text-3xl font-extrabold tracking-tight text-[#0A1128] mt-1.5 tabular-nums">
            {value}
          </p>
          {subtitle && (
            <span
              className={`inline-flex items-center mt-2.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${theme.badge}`}
            >
              {subtitle}
            </span>
          )}
        </div>
        <div
          className={`p-3 rounded-2xl shrink-0 transition-transform duration-300 group-hover:scale-105 ${theme.iconBg}`}
        >
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}
