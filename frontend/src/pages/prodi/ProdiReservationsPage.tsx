import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Calendar, Eye, FilePlus2, Users } from 'lucide-react';
import { api } from '../../services/api';
import { Reservation } from '../../types';
import { DataTable } from '../../components/ui/DataTable';
import { LoadingSkeleton } from '../../components/ui/CommonUi';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatDateTime } from '../../utils/format';

export function ProdiReservationsPage() {
  const [statusFilter, setStatusFilter] = useState('');

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['prodi-reservations', statusFilter],
    queryFn: async () => {
      const res = await api.get('/reservations', {
        params: { limit: 100, ...(statusFilter ? { status: statusFilter } : {}) },
      });
      return res.data.data as Reservation[];
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Daftar Reservasi Program Studi</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Kelola seluruh pengajuan reservasi bus, daftar peserta, dan bukti persetujuan.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            to="/prodi/calendar"
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold shadow-sm transition"
          >
            <Calendar className="w-4 h-4 text-emerald-600" />
            Cek Kalender Armada
          </Link>
          <Link
            to="/prodi/reservations/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm"
          >
            <FilePlus2 className="w-4 h-4" />
            Buat Reservasi Baru
          </Link>
        </div>
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={5} />
      ) : (
        <DataTable
          data={items}
          searchPlaceholder="Cari kode, nama kegiatan, atau tujuan..."
          searchFilter={(r, q) =>
            r.reservationCode.toLowerCase().includes(q) ||
            r.activityName.toLowerCase().includes(q) ||
            r.destination.toLowerCase().includes(q)
          }
          filterSlot={
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
            >
              <option value="">Semua Status</option>
              <option value="PENDING">Menunggu Persetujuan</option>
              <option value="APPROVED">Disetujui</option>
              <option value="ON_TRIP">Sedang Perjalanan</option>
              <option value="COMPLETED">Selesai</option>
              <option value="REJECTED">Ditolak</option>
              <option value="CANCELLED">Dibatalkan</option>
            </select>
          }
          columns={[
            {
              key: 'code',
              header: 'Kode',
              render: (r) => <span className="font-bold text-emerald-700">{r.reservationCode}</span>,
            },
            {
              key: 'activity',
              header: 'Kegiatan & Tujuan',
              render: (r) => (
                <div>
                  <p className="font-semibold text-slate-900">{r.activityName}</p>
                  <p className="text-xs text-slate-500">{r.destination}</p>
                </div>
              ),
            },
            {
              key: 'schedule',
              header: 'Waktu Berangkat',
              render: (r) => (
                <div className="text-xs">
                  <p>{formatDateTime(r.departureTime)}</p>
                  <p className="text-slate-400">s.d. {formatDateTime(r.returnTime)}</p>
                </div>
              ),
            },
            {
              key: 'participants',
              header: 'Peserta',
              render: (r) => (
                <span className="inline-flex items-center gap-1 text-xs font-medium">
                  <Users className="w-3.5 h-3.5 text-slate-400" />
                  {r.participantCount} ({r._count?.participants ?? 0} terdata)
                </span>
              ),
            },
            {
              key: 'status',
              header: 'Status',
              render: (r) => <StatusBadge status={r.status} />,
            },
            {
              key: 'actions',
              header: 'Aksi',
              render: (r) => (
                <Link
                  to={`/prodi/reservations/${r.id}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 text-xs font-semibold transition"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Detail & Peserta
                </Link>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
