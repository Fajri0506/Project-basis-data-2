import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../services/api';
import { TripLog } from '../../types';
import { DataTable } from '../../components/ui/DataTable';
import { LoadingSkeleton } from '../../components/ui/CommonUi';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatDateTime } from '../../utils/format';

export function DriverHistoryPage() {
  const { data: trips = [], isLoading } = useQuery({
    queryKey: ['driver-assignments'],
    queryFn: async () => (await api.get('/driver/assignments')).data.data as TripLog[],
  });

  const completed = trips.filter((t) => t.status === 'COMPLETED');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Riwayat Perjalanan Sopir</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Catatan seluruh perjalanan yang telah Anda selesaikan.
        </p>
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={4} />
      ) : (
        <DataTable
          data={completed}
          searchPlaceholder="Cari kegiatan atau tujuan..."
          searchFilter={(t, q) =>
            (t.reservation?.activityName || '').toLowerCase().includes(q) ||
            (t.reservation?.destination || '').toLowerCase().includes(q)
          }
          emptyTitle="Belum ada riwayat perjalanan selesai"
          emptyDescription="Perjalanan yang telah diselesaikan akan tercatat di sini."
          columns={[
            {
              key: 'code',
              header: 'Kode Reservasi',
              render: (t) => (
                <span className="font-bold text-emerald-700">{t.reservation?.reservationCode}</span>
              ),
            },
            {
              key: 'activity',
              header: 'Kegiatan & Prodi',
              render: (t) => (
                <div>
                  <p className="font-semibold text-slate-900">{t.reservation?.activityName}</p>
                  <p className="text-xs text-slate-500">{t.reservation?.tenant?.name}</p>
                </div>
              ),
            },
            {
              key: 'bus',
              header: 'Armada',
              render: (t) => (
                <span className="text-xs font-semibold">
                  {t.bus?.code} ({t.bus?.plateNumber})
                </span>
              ),
            },
            {
              key: 'odo',
              header: 'KM Awal - Akhir',
              render: (t) => (
                <span className="text-xs">
                  {t.startOdometerKm ?? '-'} &rarr; {t.endOdometerKm ?? '-'} km
                </span>
              ),
            },
            {
              key: 'time',
              header: 'Waktu Tiba',
              render: (t) => (
                <span className="text-xs">{t.arrivedAt ? formatDateTime(t.arrivedAt) : '-'}</span>
              ),
            },
            {
              key: 'status',
              header: 'Status',
              render: (t) => <StatusBadge status={t.status} />,
            },
          ]}
        />
      )}
    </div>
  );
}
