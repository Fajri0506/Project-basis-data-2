import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bus, Clock, Truck, Wrench } from 'lucide-react';
import { api } from '../../services/api';
import { MaintenanceSchedule, Reservation } from '../../types';
import { StatCard } from '../../components/ui/StatCard';
import { LoadingSkeleton } from '../../components/ui/CommonUi';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatDateTime } from '../../utils/format';

export function TransportDashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-stats', 'TRANSPORT_MANAGER'],
    queryFn: async () => (await api.get('/dashboard/stats')).data.data,
  });

  if (isLoading) return <LoadingSkeleton rows={5} />;

  const s = data?.summary || {};
  const upcomingTrips = (data?.upcomingTrips || []) as Reservation[];
  const recentMaint = (data?.recentMaintenances || []) as MaintenanceSchedule[];

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl navy-hero-gradient text-white p-6 sm:p-8 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="pointer-events-none absolute -right-12 -top-12 w-60 h-60 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="relative z-10">
          <span className="inline-block px-3 py-1 rounded-full emerald-pill text-[11px] font-bold">
            Unit Operasional Transportasi
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-2.5">
            Dashboard Operasional Armada
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Pantau ketersediaan armada real-time, proses pengajuan reservasi masuk, dan jadwal
            perawatan.
          </p>
        </div>
        <Link
          to="/transport/reservations"
          className="relative z-10 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0A1128] text-xs font-extrabold shadow-lg shadow-emerald-500/25 shrink-0 transition"
        >
          Proses Pengajuan ({s.pendingRequests ?? 0})
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Armada Tersedia" value={s.availableBuses ?? 0} icon={Bus} accent="emerald" />
        <StatCard
          title="Bus Sedang Digunakan"
          value={s.busesInUse ?? 0}
          subtitle="Dihitung real-time dari trip aktif"
          icon={Truck}
          accent="blue"
        />
        <StatCard
          title="Bus Dalam Perawatan"
          value={s.busesInMaintenance ?? 0}
          icon={Wrench}
          accent="amber"
        />
        <StatCard
          title="Menunggu Keputusan"
          value={s.pendingRequests ?? 0}
          icon={Clock}
          accent="rose"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="saas-card rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-extrabold text-[#0A1128]">Jadwal Perjalanan Mendatang</h3>
            <Link
              to="/transport/calendar"
              className="text-xs font-bold text-emerald-700 hover:underline"
            >
              Kalender Armada &rarr;
            </Link>
          </div>
          {upcomingTrips.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              Belum ada jadwal perjalanan mendatang.
            </p>
          ) : (
            <div className="space-y-3">
              {upcomingTrips.map((r) => (
                <div
                  key={r.id}
                  className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-lg bg-[#0A1128] text-white">
                      {r.reservationCode}
                    </span>
                    <StatusBadge status={r.status} />
                  </div>
                  <p className="text-sm font-bold text-[#0A1128] mt-2">{r.activityName}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {r.tenant?.name} &bull; {formatDateTime(r.departureTime)}
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                    {r.assignedBuses?.map((ab) => (
                      <span
                        key={ab.id}
                        className="px-2.5 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 text-[11px] font-bold"
                      >
                        {ab.bus.code} ({ab.driver.user?.fullName})
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="saas-card rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-extrabold text-[#0A1128]">Jadwal Pemeliharaan Armada</h3>
            <Link
              to="/transport/maintenance"
              className="text-xs font-bold text-emerald-700 hover:underline"
            >
              Kelola &rarr;
            </Link>
          </div>
          {recentMaint.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              Tidak ada jadwal pemeliharaan aktif.
            </p>
          ) : (
            <div className="space-y-3">
              {recentMaint.map((m) => (
                <div
                  key={m.id}
                  className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/40 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-xs font-extrabold text-emerald-700">
                      {m.bus?.code} — {m.bus?.name}
                    </p>
                    <p className="text-sm font-bold text-[#0A1128] mt-0.5">{m.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {formatDateTime(m.startTime)} s.d. {formatDateTime(m.endTime)}
                    </p>
                  </div>
                  <StatusBadge status={m.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
