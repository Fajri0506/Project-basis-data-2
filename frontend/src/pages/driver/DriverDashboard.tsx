import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, CheckCircle2, ClipboardList, Navigation } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { TripLog } from '../../types';
import { StatCard } from '../../components/ui/StatCard';
import { LoadingSkeleton } from '../../components/ui/CommonUi';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatDateTime } from '../../utils/format';

export function DriverDashboard() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-stats', 'DRIVER'],
    queryFn: async () => (await api.get('/dashboard/stats')).data.data,
  });

  if (isLoading) return <LoadingSkeleton rows={4} />;

  const s = data?.summary || {};
  const list = (data?.upcomingAssignmentsList || []) as TripLog[];

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl navy-hero-gradient text-white p-6 sm:p-8 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="pointer-events-none absolute -right-12 -top-12 w-60 h-60 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="relative z-10">
          <span className="inline-block px-3 py-1 rounded-full emerald-pill text-[11px] font-bold">
            Portal Tugas Pengemudi
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-2.5">
            Halo, {user?.fullName}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Periksa jadwal tugas perjalanan Anda, lakukan checklist kendaraan, dan laporkan status
            keberangkatan.
          </p>
        </div>
        <div className="relative z-10 flex flex-wrap gap-2.5 shrink-0">
          <Link
            to="/driver/checklist"
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-bold transition"
          >
            Checklist Kendaraan
          </Link>
          <Link
            to="/driver/assignments"
            className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0A1128] text-xs font-extrabold shadow-lg shadow-emerald-500/25 transition"
          >
            Jadwal Tugas
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Tugas"
          value={s.totalAssignments ?? 0}
          icon={ClipboardList}
          accent="blue"
        />
        <StatCard
          title="Jadwal Hari Ini"
          value={s.todayAssignments ?? 0}
          icon={CalendarDays}
          accent="emerald"
        />
        <StatCard
          title="Perjalanan Mendatang"
          value={s.upcomingAssignments ?? 0}
          icon={Navigation}
          accent="amber"
        />
        <StatCard
          title="Tugas Selesai"
          value={s.completedTrips ?? 0}
          icon={CheckCircle2}
          accent="emerald"
        />
      </div>

      <div className="saas-card rounded-2xl p-6">
        <h3 className="text-sm font-extrabold text-[#0A1128] mb-4">Tugas Aktif & Mendatang</h3>
        {list.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">
            Tidak ada penugasan aktif saat ini.
          </p>
        ) : (
          <div className="space-y-3">
            {list.map((t) => (
              <div
                key={t.id}
                className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-emerald-300 transition"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-lg bg-[#0A1128] text-white">
                      {t.reservation?.reservationCode}
                    </span>
                    <StatusBadge status={t.status} />
                  </div>
                  <p className="text-sm font-bold text-[#0A1128] mt-2">
                    {t.reservation?.activityName}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {t.reservation?.tenant?.name} &bull; Tujuan: {t.reservation?.destination}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Berangkat:{' '}
                    {t.reservation?.departureTime
                      ? formatDateTime(t.reservation.departureTime)
                      : '-'}{' '}
                    &bull; Armada: {t.bus?.code} ({t.bus?.plateNumber})
                  </p>
                </div>
                <Link
                  to={`/driver/assignments/${t.id}`}
                  className="px-4 py-2 rounded-xl bg-[#0A1128] hover:bg-[#162242] text-white text-xs font-bold text-center shrink-0 transition"
                >
                  Detail Tugas
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
