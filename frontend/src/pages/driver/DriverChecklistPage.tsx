import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ClipboardCheck } from 'lucide-react';
import { toast } from 'sonner';
import { api, getApiErrorMessage } from '../../services/api';
import { TripLog } from '../../types';
import { EmptyState, LoadingSkeleton } from '../../components/ui/CommonUi';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function DriverChecklistPage() {
  const qc = useQueryClient();
  const [selectedTripId, setSelectedTripId] = useState<string>('');
  const [checks, setChecks] = useState({
    tiresOk: true,
    brakesOk: true,
    lightsOk: true,
    acOk: true,
    fuelLevel: 'Penuh',
    documentsOk: true,
    safetyKitOk: true,
  });
  const [notes, setNotes] = useState('');

  const { data: trips = [], isLoading } = useQuery({
    queryKey: ['driver-assignments'],
    queryFn: async () => (await api.get('/driver/assignments')).data.data as TripLog[],
  });

  const activeTrips = trips.filter((t) => t.status !== 'COMPLETED');

  useEffect(() => {
    if (!selectedTripId && activeTrips.length > 0) {
      setSelectedTripId(String(activeTrips[0].id));
    }
  }, [activeTrips, selectedTripId]);

  const selectedTrip = activeTrips.find((t) => String(t.id) === selectedTripId);

  const submitMutation = useMutation({
    mutationFn: async () => {
      const allPassed =
        checks.tiresOk &&
        checks.brakesOk &&
        checks.lightsOk &&
        checks.acOk &&
        checks.documentsOk &&
        checks.safetyKitOk;
      await api.post(`/trips/${selectedTripId}/checklist`, {
        checklistPassed: allPassed,
        checklistData: checks,
        checklistNotes: notes || null,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['driver-assignments'] });
      toast.success('Checklist kendaraan pra-perjalanan berhasil disimpan');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  if (isLoading) return <LoadingSkeleton rows={4} />;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Checklist Kendaraan Pra-Perjalanan</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Pemeriksaan kelayakan armada bus sebelum keberangkatan kegiatan akademik.
        </p>
      </div>

      {activeTrips.length === 0 ? (
        <EmptyState
          title="Tidak ada penugasan aktif"
          description="Checklist tersedia ketika Anda memiliki tugas perjalanan yang sedang berjalan atau terjadwal."
        />
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitMutation.mutate();
          }}
          className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-sm"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Pilih Tugas Perjalanan
            </label>
            <select
              value={selectedTripId}
              onChange={(e) => setSelectedTripId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white"
            >
              {activeTrips.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.reservation?.reservationCode} — {t.bus?.code} ({t.reservation?.activityName})
                </option>
              ))}
            </select>
          </div>

          {selectedTrip && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
              <span>
                Status Checklist:{' '}
                <strong>
                  {selectedTrip.reservationBus?.checklistPassed
                    ? 'Sudah Terisi & Lulus'
                    : 'Belum Lulus / Belum Diisi'}
                </strong>
              </span>
              <StatusBadge status={selectedTrip.status} />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { key: 'tiresOk', label: 'Kondisi & Tekanan Ban Aman' },
              { key: 'brakesOk', label: 'Sistem Pengereman Berfungsi Baik' },
              { key: 'lightsOk', label: 'Lampu Utama, Rem & Sein Menyala' },
              { key: 'acOk', label: 'AC Kabin Dingin & Normal' },
              { key: 'documentsOk', label: 'STNK, KIR & Surat Jalan Lengkap' },
              { key: 'safetyKitOk', label: 'APAR, P3K & Palu Darurat Tersedia' },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={checks[item.key as keyof typeof checks] as boolean}
                  onChange={(e) =>
                    setChecks((prev) => ({ ...prev, [item.key]: e.target.checked }))
                  }
                />
                <span className="text-xs font-medium text-slate-800">{item.label}</span>
              </label>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Level Bahan Bakar
            </label>
            <select
              value={checks.fuelLevel}
              onChange={(e) => setChecks((p) => ({ ...p, fuelLevel: e.target.value }))}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white"
            >
              <option value="Penuh">Penuh (Full)</option>
              <option value="3/4">3/4 Tangki</option>
              <option value="1/2">1/2 Tangki</option>
              <option value="Perlu Isi BBM">Perlu Isi BBM</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Catatan Kondisi Kendaraan
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Catat kondisi tambahan kendaraan sebelum keberangkatan..."
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitMutation.isPending}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
            >
              <ClipboardCheck className="w-4 h-4" />
              {submitMutation.isPending ? 'Menyimpan...' : 'Simpan Checklist'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
