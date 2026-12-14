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
      topBar: 'bg-emerald-500',
      iconBg: 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-500/20',
      badge: 'text-emerald-700 bg-emerald-50',
    },
    blue: {
      topBar: 'bg-[#0A1128]',
      iconBg: 'bg-slate-100 text-[#0A1128] ring-1 ring-[#0A1128]/15',
      badge: 'text-[#0A1128] bg-slate-100',
    },
    amber: {
      topBar: 'bg-amber-500',
      iconBg: 'bg-amber-50 text-amber-600 ring-1 ring-amber-500/20',
      badge: 'text-amber-700 bg-amber-50',
    },
    rose: {
      topBar: 'bg-rose-500',
      iconBg: 'bg-rose-50 text-rose-600 ring-1 ring-rose-500/20',
      badge: 'text-rose-700 bg-rose-50',
    },
    indigo: {
      topBar: 'bg-emerald-600',
      iconBg: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20',
      badge: 'text-emerald-800 bg-emerald-50',
    },
  };

  const theme = accentMap[accent];

  return (
    <div className="relative overflow-hidden saas-card rounded-2xl p-5 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 group">
      <div className={`absolute top-0 inset-x-0 h-1 ${theme.topBar}`} />
      <div className="flex items-start justify-between gap-3 pt-1">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{title}</p>
          <p className="text-3xl font-extrabold tracking-tight text-[#0A1128] mt-1.5">{value}</p>
          {subtitle && (
            <span
              className={`inline-block mt-2 px-2 py-0.5 rounded-md text-[11px] font-semibold ${theme.badge}`}
            >
              {subtitle}
            </span>
          )}
        </div>
        <div className={`p-3 rounded-2xl shrink-0 ${theme.iconBg}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}
