import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Play, Flag } from 'lucide-react';
import { toast } from 'sonner';
import { api, getApiErrorMessage } from '../../services/api';
import { TripLog } from '../../types';
import { DataTable } from '../../components/ui/DataTable';
import { LoadingSkeleton, Modal } from '../../components/ui/CommonUi';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatDateTime } from '../../utils/format';

export function TripsMonitoringPage() {
  const qc = useQueryClient();
  const [activeTrip, setActiveTrip] = useState<{ trip: TripLog; mode: 'start' | 'complete' } | null>(
    null
  );
  const [odometer, setOdometer] = useState(0);

  const { data: trips = [], isLoading } = useQuery({
    queryKey: ['all-trips'],
    queryFn: async () => (await api.get('/trips')).data.data as TripLog[],
  });

  const actionMutation = useMutation({
    mutationFn: async () => {
      if (!activeTrip) return;
      if (activeTrip.mode === 'start') {
        await api.post(`/trips/${activeTrip.trip.id}/start`, {
          startOdometerKm: Number(odometer),
        });
      } else {
        await api.post(`/trips/${activeTrip.trip.id}/complete`, {
          endOdometerKm: Number(odometer),
        });
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['all-trips'] });
      qc.invalidateQueries({ queryKey: ['buses'] });
      toast.success('Status perjalanan berhasil diperbarui');
      setActiveTrip(null);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Monitoring & Riwayat Perjalanan</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Pantau status keberangkatan, kepulangan, odometer, dan laporan kendala armada.
        </p>
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={5} />
      ) : (
        <DataTable
          data={trips}
          searchPlaceholder="Cari kode reservasi, bus, atau sopir..."
          searchFilter={(t, q) =>
            (t.reservation?.reservationCode || '').toLowerCase().includes(q) ||
            (t.bus?.code || '').toLowerCase().includes(q) ||
            (t.driver?.user?.fullName || '').toLowerCase().includes(q)
          }
          columns={[
            {
              key: 'res',
              header: 'Reservasi & Prodi',
              render: (t) => (
                <div>
                  <span className="font-bold text-emerald-700">
                    {t.reservation?.reservationCode}
                  </span>
                  <p className="text-xs text-slate-600">{t.reservation?.tenant?.name}</p>
                </div>
              ),
            },
            {
              key: 'bus',
              header: 'Armada & Sopir',
              render: (t) => (
                <div className="text-xs">
                  <p className="font-bold text-slate-900">
                    {t.bus?.code} — {t.bus?.plateNumber}
                  </p>
                  <p className="text-slate-500">Sopir: {t.driver?.user?.fullName}</p>
                </div>
              ),
            },
            {
              key: 'odo',
              header: 'Odometer & Kendala',
              render: (t) => (
                <div className="text-xs">
                  <p>
                    KM Awal: {t.startOdometerKm ?? '-'} &bull; Akhir: {t.endOdometerKm ?? '-'}
                  </p>
                  {t.incidentReport && (
                    <p className="text-rose-600 font-semibold mt-0.5">
                      Kendala: {t.incidentReport}
                    </p>
                  )}
                </div>
              ),
            },
            {
              key: 'time',
              header: 'Jadwal',
              render: (t) => (
                <span className="text-xs">
                  {t.reservation?.departureTime ? formatDateTime(t.reservation.departureTime) : '-'}
                </span>
              ),
            },
            {
              key: 'status',
              header: 'Status Trip',
              render: (t) => <StatusBadge status={t.status} />,
            },
            {
              key: 'actions',
              header: 'Kontrol',
              render: (t) => (
                <div className="flex items-center gap-2">
                  {(t.status === 'ASSIGNED' || t.status === 'READY') && (
                    <button
                      type="button"
                      onClick={() => {
                        setOdometer(t.bus?.lastOdometerKm || 0);
                        setActiveTrip({ trip: t, mode: 'start' });
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-semibold"
                    >
                      <Play className="w-3 h-3" />
                      Berangkat
                    </button>
                  )}
                  {(t.status === 'DEPARTED' || t.status === 'ISSUE_REPORTED') && (
                    <button
                      type="button"
                      onClick={() => {
                        setOdometer(t.startOdometerKm || t.bus?.lastOdometerKm || 0);
                        setActiveTrip({ trip: t, mode: 'complete' });
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                    >
                      <Flag className="w-3 h-3" />
                      Selesai
                    </button>
                  )}
                </div>
              ),
            },
          ]}
        />
      )}

      <Modal
        open={!!activeTrip}
        onClose={() => setActiveTrip(null)}
        title={
          activeTrip?.mode === 'start'
            ? 'Catat Keberangkatan Perjalanan'
            : 'Catat Kepulangan / Selesai Perjalanan'
        }
        maxWidth="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            actionMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {activeTrip?.mode === 'start' ? 'Kilometer Awal (KM)' : 'Kilometer Akhir (KM)'}
            </label>
            <input
              type="number"
              required
              min={0}
              value={odometer}
              onChange={(e) => setOdometer(Number(e.target.value))}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setActiveTrip(null)}
              className="px-4 py-2 text-sm rounded-xl bg-slate-100 text-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={actionMutation.isPending}
              className="px-4 py-2 text-sm rounded-xl bg-emerald-600 text-white font-semibold"
            >
              Simpan Status
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
