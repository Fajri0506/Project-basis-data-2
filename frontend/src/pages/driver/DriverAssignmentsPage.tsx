import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Flag,
  MapPin,
  Play,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { api, getApiErrorMessage } from '../../services/api';
import { TripLog } from '../../types';
import { EmptyState, LoadingSkeleton, Modal } from '../../components/ui/CommonUi';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatDateTime } from '../../utils/format';

export function DriverAssignmentsPage() {
  const qc = useQueryClient();
  const [checklistTarget, setChecklistTarget] = useState<TripLog | null>(null);
  const [checks, setChecks] = useState({
    tiresOk: true,
    brakesOk: true,
    lightsOk: true,
    acOk: true,
    fuelLevel: 'Penuh',
    documentsOk: true,
    safetyKitOk: true,
  });
  const [checklistNotes, setChecklistNotes] = useState('');

  const [odoTarget, setOdoTarget] = useState<{ trip: TripLog; mode: 'start' | 'complete' } | null>(
    null
  );
  const [odometer, setOdometer] = useState(0);
  const [fuelLiters, setFuelLiters] = useState('');
  const [driverNotes, setDriverNotes] = useState('');

  const [issueTarget, setIssueTarget] = useState<TripLog | null>(null);
  const [incidentReport, setIncidentReport] = useState('');

  const { data: trips = [], isLoading } = useQuery({
    queryKey: ['driver-assignments'],
    queryFn: async () => (await api.get('/driver/assignments')).data.data as TripLog[],
  });

  const activeTrips = trips.filter((t) => t.status !== 'COMPLETED');

  const readyMutation = useMutation({
    mutationFn: async (tripId: number) => api.post(`/trips/${tripId}/confirm-readiness`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['driver-assignments'] });
      toast.success('Kesiapan tugas dikonfirmasi');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const checklistMutation = useMutation({
    mutationFn: async () => {
      if (!checklistTarget) return;
      const allPassed =
        checks.tiresOk &&
        checks.brakesOk &&
        checks.lightsOk &&
        checks.acOk &&
        checks.documentsOk &&
        checks.safetyKitOk;
      await api.post(`/trips/${checklistTarget.id}/checklist`, {
        checklistPassed: allPassed,
        checklistData: checks,
        checklistNotes: checklistNotes || null,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['driver-assignments'] });
      toast.success('Checklist kendaraan tersimpan');
      setChecklistTarget(null);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const tripOdoMutation = useMutation({
    mutationFn: async () => {
      if (!odoTarget) return;
      if (odoTarget.mode === 'start') {
        await api.post(`/trips/${odoTarget.trip.id}/start`, {
          startOdometerKm: Number(odometer),
          driverNotes: driverNotes || null,
        });
      } else {
        await api.post(`/trips/${odoTarget.trip.id}/complete`, {
          endOdometerKm: Number(odometer),
          fuelLiters: fuelLiters ? Number(fuelLiters) : null,
          driverNotes: driverNotes || null,
        });
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['driver-assignments'] });
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] });
      toast.success(
        odoTarget?.mode === 'start' ? 'Perjalanan dimulai!' : 'Perjalanan selesai dicatat!'
      );
      setOdoTarget(null);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const issueMutation = useMutation({
    mutationFn: async () => {
      if (!issueTarget) return;
      await api.post(`/trips/${issueTarget.id}/report-issue`, { incidentReport });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['driver-assignments'] });
      toast.success('Kendala kendaraan dilaporkan ke Pengelola Transportasi');
      setIssueTarget(null);
      setIncidentReport('');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  if (isLoading) return <LoadingSkeleton rows={4} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Jadwal Tugas & Checklist Armada</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Konfirmasi kesiapan, periksa kondisi bus sebelum berangkat, dan catat kilometer perjalanan.
        </p>
      </div>

      {activeTrips.length === 0 ? (
        <EmptyState
          title="Belum ada jadwal tugas aktif"
          description="Penugasan baru dari Pengelola Transportasi akan muncul di halaman ini."
        />
      ) : (
        <div className="space-y-4">
          {activeTrips.map((t) => (
            <div
              key={t.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-emerald-700">
                      {t.reservation?.reservationCode}
                    </span>
                    <StatusBadge status={t.status} />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 mt-1">
                    {t.reservation?.activityName}
                  </h3>
                </div>
                <div className="text-left sm:text-right text-xs">
                  <p className="font-bold text-slate-800">
                    {t.bus?.code} — {t.bus?.name}
                  </p>
                  <p className="text-slate-500">{t.bus?.plateNumber}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50">
                  <p className="text-slate-500">Program Studi & PIC</p>
                  <p className="font-semibold text-slate-900 mt-0.5">
                    {t.reservation?.tenant?.name}
                  </p>
                  <p className="text-slate-600 mt-0.5">
                    PIC: {t.reservation?.picName} ({t.reservation?.picPhone})
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50">
                  <p className="text-slate-500 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                    Rute Perjalanan
                  </p>
                  <p className="font-semibold text-slate-900 mt-0.5">
                    {t.reservation?.departurePoint} &rarr; {t.reservation?.destination}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50">
                  <p className="text-slate-500 flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-emerald-600" />
                    Waktu & Jumlah Peserta
                  </p>
                  <p className="font-semibold text-slate-900 mt-0.5">
                    {t.reservation?.departureTime
                      ? formatDateTime(t.reservation.departureTime)
                      : '-'}
                  </p>
                  <p className="text-slate-600 mt-0.5">
                    {t.reservation?.participantCount} Peserta
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {!t.reservationBus?.driverConfirmed && (
                  <button
                    type="button"
                    onClick={() => readyMutation.mutate(t.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Konfirmasi Kesiapan
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setChecklistTarget(t);
                    setChecklistNotes(t.reservationBus?.checklistNotes || '');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                >
                  <ClipboardCheck className="w-4 h-4" />
                  {t.reservationBus?.checklistPassed
                    ? 'Checklist Lulus ✓'
                    : 'Isi Checklist Kendaraan'}
                </button>

                {(t.status === 'ASSIGNED' || t.status === 'READY') && (
                  <button
                    type="button"
                    onClick={() => {
                      setOdometer(t.bus?.lastOdometerKm || 0);
                      setDriverNotes('');
                      setOdoTarget({ trip: t, mode: 'start' });
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold"
                  >
                    <Play className="w-4 h-4" />
                    Tandai Berangkat
                  </button>
                )}

                {(t.status === 'DEPARTED' || t.status === 'ISSUE_REPORTED') && (
                  <button
                    type="button"
                    onClick={() => {
                      setOdometer(t.startOdometerKm || t.bus?.lastOdometerKm || 0);
                      setFuelLiters('');
                      setDriverNotes('');
                      setOdoTarget({ trip: t, mode: 'complete' });
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                  >
                    <Flag className="w-4 h-4" />
                    Tandai Selesai
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setIssueTarget(t)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold ml-auto"
                >
                  <AlertTriangle className="w-4 h-4" />
                  Laporkan Kendala
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Checklist Kendaraan */}
      <Modal
        open={!!checklistTarget}
        onClose={() => setChecklistTarget(null)}
        title={`Checklist Kendaraan (${checklistTarget?.bus?.code || ''})`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            checklistMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            {[
              { key: 'tiresOk', label: 'Kondisi & Tekanan Ban Aman' },
              { key: 'brakesOk', label: 'Sistem Pengereman Berfungsi Baik' },
              { key: 'lightsOk', label: 'Lampu Utama, Rem & Sein Menyala' },
              { key: 'acOk', label: 'AC Kabin Dingin & Normal' },
              { key: 'documentsOk', label: 'STNK, KIR & Surat Jalan Lengkap' },
              { key: 'safetyKitOk', label: 'APAR, P3K & Palu Pemecah Kaca Ada' },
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
              Catatan Pemeriksaan
            </label>
            <textarea
              rows={2}
              value={checklistNotes}
              onChange={(e) => setChecklistNotes(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setChecklistTarget(null)}
              className="px-4 py-2 text-sm rounded-xl bg-slate-100 text-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={checklistMutation.isPending}
              className="px-4 py-2 text-sm rounded-xl bg-emerald-600 text-white font-semibold"
            >
              Simpan Checklist
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Odometer Start/Complete */}
      <Modal
        open={!!odoTarget}
        onClose={() => setOdoTarget(null)}
        title={
          odoTarget?.mode === 'start'
            ? 'Mulai Perjalanan (Input KM Awal)'
            : 'Selesaikan Perjalanan (Input KM Akhir)'
        }
        maxWidth="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            tripOdoMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {odoTarget?.mode === 'start' ? 'Kilometer Awal (KM) *' : 'Kilometer Akhir (KM) *'}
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
          {odoTarget?.mode === 'complete' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Konsumsi BBM (Liter, opsional)
              </label>
              <input
                type="number"
                step="0.1"
                value={fuelLiters}
                onChange={(e) => setFuelLiters(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Catatan Perjalanan
            </label>
            <textarea
              rows={2}
              value={driverNotes}
              onChange={(e) => setDriverNotes(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOdoTarget(null)}
              className="px-4 py-2 text-sm rounded-xl bg-slate-100 text-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={tripOdoMutation.isPending}
              className="px-4 py-2 text-sm rounded-xl bg-emerald-600 text-white font-semibold"
            >
              Simpan
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Lapor Kendala */}
      <Modal
        open={!!issueTarget}
        onClose={() => setIssueTarget(null)}
        title="Laporkan Kendala Kendaraan"
        maxWidth="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            issueMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Deskripsi Kendala *
            </label>
            <textarea
              required
              minLength={5}
              rows={3}
              value={incidentReport}
              onChange={(e) => setIncidentReport(e.target.value)}
              placeholder="Contoh: Ban belakang kanan bocor di tol, sedang ganti ban serep..."
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIssueTarget(null)}
              className="px-4 py-2 text-sm rounded-xl bg-slate-100 text-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={issueMutation.isPending}
              className="px-4 py-2 text-sm rounded-xl bg-rose-600 text-white font-semibold"
            >
              Kirim Laporan Kendala
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
