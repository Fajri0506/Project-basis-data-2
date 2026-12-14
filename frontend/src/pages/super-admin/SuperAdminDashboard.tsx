import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Building2, Bus, CheckCircle2, Clock, ListChecks, ShieldCheck } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../../services/api';
import { StatCard } from '../../components/ui/StatCard';
import { LoadingSkeleton } from '../../components/ui/CommonUi';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Reservation } from '../../types';
import { formatDateTime } from '../../utils/format';

export function SuperAdminDashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-stats', 'SUPER_ADMIN'],
    queryFn: async () => {
      const res = await api.get('/dashboard/stats');
      return res.data.data;
    },
  });

  if (isLoading) return <LoadingSkeleton rows={6} />;

  const s = data?.summary || {};

  return (
    <div className="space-y-6">
      {/* Premium Dark Navy + Emerald Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl navy-hero-gradient text-white p-6 sm:p-8 shadow-xl">
        <div className="pointer-events-none absolute -right-12 -top-12 w-64 h-64 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full emerald-pill text-[11px] font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              Pusat Kendali Multi-Tenant
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-2.5">
              Dashboard Statistik Global
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
              Ringkasan menyeluruh tenant program studi, utilisasi armada bus kampus, dan aktivitas
              reservasi lintas jurusan.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link
              to="/super-admin/tenants"
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0A1128] text-xs font-extrabold shadow-lg shadow-emerald-500/25 transition"
            >
              Onboarding Tenant
            </Link>
            <Link
              to="/super-admin/reports"
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-bold transition"
            >
              Ekspor Laporan
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          title="Total Tenant"
          value={s.totalTenants ?? 0}
          subtitle={`${s.activeTenants ?? 0} Tenant Aktif`}
          icon={Building2}
          accent="emerald"
        />
        <StatCard title="Total Armada" value={s.totalBuses ?? 0} icon={Bus} accent="blue" />
        <StatCard
          title="Total Reservasi"
          value={s.totalReservations ?? 0}
          icon={ListChecks}
          accent="indigo"
        />
        <StatCard
          title="Reservasi Aktif"
          value={s.activeReservations ?? 0}
          subtitle={`${s.pendingReservations ?? 0} Menunggu`}
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="Reservasi Selesai"
          value={s.completedReservations ?? 0}
          icon={CheckCircle2}
          accent="emerald"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="saas-card rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-extrabold text-[#0A1128]">Statistik Penggunaan Bus</h3>
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
              Emerald Metrics
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.busUsageChart || []}>
                <defs>
                  <linearGradient id="saEmeraldBar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" />
                    <stop offset="100%" stopColor="#047857" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#0A1128' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip />
                <Bar
                  dataKey="totalTrips"
                  name="Total Perjalanan"
                  fill="url(#saEmeraldBar)"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="saas-card rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-extrabold text-[#0A1128]">
              Reservasi per Tenant Program Studi
            </h3>
            <span className="text-[11px] font-bold text-[#0A1128] bg-slate-100 px-2.5 py-0.5 rounded-full">
              Distribusi Prodi
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.tenantUsageChart || []}>
                <defs>
                  <linearGradient id="saNavyBar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1e3a8a" />
                    <stop offset="100%" stopColor="#0a1128" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#0A1128' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip />
                <Bar
                  dataKey="totalReservations"
                  name="Jumlah Reservasi"
                  fill="url(#saNavyBar)"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="saas-card rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-[#0A1128]">Reservasi Terbaru Lintas Tenant</h3>
          <Link
            to="/super-admin/reservations"
            className="text-xs font-bold text-emerald-700 hover:underline"
          >
            Lihat Semua &rarr;
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#0A1128]/[0.03] text-[11px] uppercase font-bold text-[#0A1128]/70">
              <tr>
                <th className="px-5 py-3.5">Kode</th>
                <th className="px-5 py-3.5">Program Studi</th>
                <th className="px-5 py-3.5">Kegiatan</th>
                <th className="px-5 py-3.5">Keberangkatan</th>
                <th className="px-5 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data?.recentReservations as Reservation[] | undefined)?.map((r) => (
                <tr key={r.id} className="hover:bg-emerald-50/30">
                  <td className="px-5 py-3.5 font-extrabold text-[#0A1128]">{r.reservationCode}</td>
                  <td className="px-5 py-3.5 text-xs font-medium text-slate-600">
                    {r.tenant?.name}
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-[#0A1128]">{r.activityName}</td>
                  <td className="px-5 py-3.5 text-xs text-slate-500">
                    {formatDateTime(r.departureTime)}
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={r.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
