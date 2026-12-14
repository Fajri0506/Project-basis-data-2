import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, CheckCircle2, Clock, FilePlus2, ListChecks, XCircle } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { Reservation } from '../../types';
import { StatCard } from '../../components/ui/StatCard';
import { LoadingSkeleton } from '../../components/ui/CommonUi';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatDateTime } from '../../utils/format';
import { BusIllustration } from '../../components/ui/BusIllustration';

export function ProdiDashboard() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-stats', 'PRODI_ADMIN'],
    queryFn: async () => (await api.get('/dashboard/stats')).data.data,
  });

  if (isLoading) return <LoadingSkeleton rows={5} />;

  const s = data?.summary || {};
  const upcoming = (data?.upcomingSchedules || []) as Reservation[];
  const recent = (data?.recentHistory || []) as Reservation[];

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl navy-hero-gradient text-white p-6 sm:p-8 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="pointer-events-none absolute -right-12 -top-12 w-60 h-60 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="relative z-10 flex items-center gap-6">
          <div className="max-w-xl">
            <span className="inline-block px-3 py-1 rounded-full emerald-pill text-[11px] font-bold">
              {user?.tenant?.name || 'Portal Program Studi'}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-2.5">
              Dashboard Reservasi Program Studi
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Kelola pengajuan reservasi bus field trip, peserta kegiatan, dan jadwal terkonfirmasi.
            </p>
          </div>
          <div className="hidden xl:block shrink-0 p-1.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm shadow-lg">
            <BusIllustration
              variant="mini"
              code="BUS-01"
              name="Bus Polinela Eksekutif 01"
              plateNumber="BE 7011 PZ"
              className="w-44 border-white/15"
            />
          </div>
        </div>
        <div className="relative z-10 flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            to="/prodi/calendar"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-bold transition"
          >
            <CalendarDays className="w-4 h-4 text-emerald-400" />
            Kalender Bus
          </Link>
          <Link
            to="/prodi/reservations/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0A1128] text-xs font-extrabold shadow-lg shadow-emerald-500/25 transition"
          >
            <FilePlus2 className="w-4 h-4" />
            Ajukan Reservasi
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Pengajuan"
          value={s.totalSubmissions ?? 0}
          icon={ListChecks}
          accent="blue"
        />
        <StatCard
          title="Menunggu Persetujuan"
          value={s.pendingCount ?? 0}
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="Reservasi Disetujui"
          value={s.approvedCount ?? 0}
          subtitle={`${s.completedCount ?? 0} Kegiatan Selesai`}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Reservasi Ditolak"
          value={s.rejectedCount ?? 0}
          icon={XCircle}
          accent="rose"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="saas-card rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-extrabold text-[#0A1128]">Jadwal Bus Mendatang</h3>
            <Link to="/prodi/calendar" className="text-xs font-bold text-emerald-700 hover:underline">
              Kalender &rarr;
            </Link>
          </div>
          {upcoming.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              Belum ada jadwal bus terkonfirmasi dalam waktu dekat.
            </p>
          ) : (
            <div className="space-y-3">
              {upcoming.map((r) => (
                <Link
                  key={r.id}
                  to={`/prodi/reservations/${r.id}`}
                  className="block p-4 rounded-2xl border border-slate-200/80 bg-slate-50/40 hover:border-emerald-400 hover:bg-emerald-50/30 transition"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-lg bg-[#0A1128] text-white">
                      {r.reservationCode}
                    </span>
                    <StatusBadge status={r.status} />
                  </div>
                  <p className="text-sm font-bold text-[#0A1128] mt-2">{r.activityName}</p>
                  <p className="text-xs text-slate-500 mt-1">
                    {formatDateTime(r.departureTime)} &bull; {r.destination}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="saas-card rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-extrabold text-[#0A1128]">Riwayat Pengajuan Terbaru</h3>
            <Link
              to="/prodi/reservations"
              className="text-xs font-bold text-emerald-700 hover:underline"
            >
              Semua Pengajuan &rarr;
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">Belum ada riwayat pengajuan.</p>
          ) : (
            <div className="space-y-2.5">
              {recent.map((r) => (
                <Link
                  key={r.id}
                  to={`/prodi/reservations/${r.id}`}
                  className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 hover:bg-emerald-50/40 border border-transparent hover:border-emerald-200 transition"
                >
                  <div className="min-w-0 pr-3">
                    <p className="text-xs font-bold text-[#0A1128] truncate">{r.activityName}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {r.reservationCode} &bull; {r.participantCount} Peserta
                    </p>
                  </div>
                  <StatusBadge status={r.status} />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
