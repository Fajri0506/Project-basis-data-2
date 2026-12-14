import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Eye } from 'lucide-react';
import { api } from '../../services/api';
import { Reservation } from '../../types';
import { DataTable } from '../../components/ui/DataTable';
import { LoadingSkeleton } from '../../components/ui/CommonUi';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatDateTime } from '../../utils/format';

export function ProdiHistoryPage() {
  const { data: items = [], isLoading } = useQuery({
    queryKey: ['prodi-history'],
    queryFn: async () => {
      const res = await api.get('/reservations', { params: { status: 'COMPLETED', limit: 100 } });
      return res.data.data as Reservation[];
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Riwayat Kegiatan Field Trip</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Dokumentasi kegiatan yang telah selesai dilaksanakan beserta laporan kegiatan.
        </p>
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={4} />
      ) : (
        <DataTable
          data={items}
          searchPlaceholder="Cari kegiatan atau tujuan..."
          searchFilter={(r, q) =>
            r.activityName.toLowerCase().includes(q) || r.destination.toLowerCase().includes(q)
          }
          emptyTitle="Belum ada kegiatan selesai"
          emptyDescription="Kegiatan dengan status selesai akan otomatis terdokumentasi di halaman ini."
          columns={[
            {
              key: 'code',
              header: 'Kode',
              render: (r) => <span className="font-bold text-emerald-700">{r.reservationCode}</span>,
            },
            {
              key: 'activity',
              header: 'Nama Kegiatan',
              render: (r) => (
                <div>
                  <p className="font-semibold text-slate-900">{r.activityName}</p>
                  <p className="text-xs text-slate-500">{r.destination}</p>
                </div>
              ),
            },
            {
              key: 'date',
              header: 'Tanggal Pelaksanaan',
              render: (r) => <span className="text-xs">{formatDateTime(r.departureTime)}</span>,
            },
            {
              key: 'report',
              header: 'Laporan Kegiatan',
              render: (r) => (
                <span className="text-xs">
                  {r.activityReportSummary ? 'Sudah Diisi' : 'Belum Diisi'}
                </span>
              ),
            },
            {
              key: 'status',
              header: 'Status',
              render: (r) => <StatusBadge status={r.status} />,
            },
            {
              key: 'action',
              header: 'Aksi',
              render: (r) => (
                <Link
                  to={`/prodi/reservations/${r.id}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Buka / Isi Laporan
                </Link>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
