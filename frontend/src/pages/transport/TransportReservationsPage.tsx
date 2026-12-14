import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, FileText, Plus, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { api, getApiErrorMessage } from '../../services/api';
import { Bus, DriverProfile, Reservation } from '../../types';
import { DataTable } from '../../components/ui/DataTable';
import { LoadingSkeleton, Modal } from '../../components/ui/CommonUi';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatDateTime } from '../../utils/format';

export function TransportReservationsPage() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('PENDING');

  const [approveTarget, setApproveTarget] = useState<Reservation | null>(null);
  const [assignments, setAssignments] = useState<Array<{ busId: string; driverId: string }>>([
    { busId: '', driverId: '' },
  ]);
  const [availData, setAvailData] = useState<{
    buses: Bus[];
    drivers: DriverProfile[];
    bufferMinutes: number;
  } | null>(null);

  const [rejectTarget, setRejectTarget] = useState<Reservation | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const { data: reservations = [], isLoading } = useQuery({
    queryKey: ['transport-reservations', statusFilter],
    queryFn: async () => {
      const res = await api.get('/reservations', {
        params: { limit: 100, ...(statusFilter ? { status: statusFilter } : {}) },
      });
      return res.data.data as Reservation[];
    },
  });

  const openApproveModal = async (r: Reservation) => {
    setApproveTarget(r);
    setAssignments([{ busId: r.preferredBusId ? String(r.preferredBusId) : '', driverId: '' }]);
    setAvailData(null);
    try {
      const res = await api.get('/buses/availability', {
        params: {
          start: r.departureTime,
          end: r.returnTime,
          participants: r.participantCount,
        },
      });
      setAvailData(res.data.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const approveMutation = useMutation({
    mutationFn: async () => {
      if (!approveTarget) return;
      const clean = assignments.map((a) => ({
        busId: Number(a.busId),
        driverId: Number(a.driverId),
      }));
      await api.post(`/reservations/${approveTarget.id}/approve`, { assignments: clean });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['transport-reservations'] });
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] });
      toast.success('Reservasi disetujui & jadwal armada berhasil dikunci!');
      setApproveTarget(null);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const rejectMutation = useMutation({
    mutationFn: async () => {
      if (!rejectTarget) return;
      await api.post(`/reservations/${rejectTarget.id}/reject`, { rejectionReason });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['transport-reservations'] });
      toast.success('Pengajuan reservasi telah ditolak');
      setRejectTarget(null);
      setRejectionReason('');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const totalSelectedCapacity = (availData?.buses || [])
    .filter((b) => assignments.some((a) => Number(a.busId) === b.id))
    .reduce((acc, b) => acc + b.capacity, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Pengajuan Masuk & Persetujuan</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Tinjau pengajuan reservasi dari program studi, tetapkan bus & sopir dengan sistem anti
          bentrok otomatis, atau tolak dengan alasan tercatat.
        </p>
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={5} />
      ) : (
        <DataTable
          data={reservations}
          searchPlaceholder="Cari kode, prodi, kegiatan, atau tujuan..."
          searchFilter={(r, q) =>
            r.reservationCode.toLowerCase().includes(q) ||
            r.activityName.toLowerCase().includes(q) ||
            (r.tenant?.name || '').toLowerCase().includes(q)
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
            </select>
          }
          columns={[
            {
              key: 'code',
              header: 'Kode & Prodi',
              render: (r) => (
                <div>
                  <span className="font-bold text-emerald-700">{r.reservationCode}</span>
                  <p className="text-xs text-slate-600 mt-0.5">{r.tenant?.name}</p>
                </div>
              ),
            },
            {
              key: 'activity',
              header: 'Kegiatan & Tujuan',
              render: (r) => (
                <div>
                  <p className="font-semibold text-slate-900">{r.activityName}</p>
                  <p className="text-xs text-slate-500">
                    {r.destination} &bull; {r.participantCount} Peserta
                  </p>
                  {r.requestLetterUrl && (
                    <a
                      href={r.requestLetterUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline mt-1"
                    >
                      <FileText className="w-3 h-3" />
                      Surat PDF
                    </a>
                  )}
                </div>
              ),
            },
            {
              key: 'time',
              header: 'Waktu Perjalanan',
              render: (r) => (
                <div className="text-xs">
                  <p>{formatDateTime(r.departureTime)}</p>
                  <p className="text-slate-400">s.d. {formatDateTime(r.returnTime)}</p>
                </div>
              ),
            },
            {
              key: 'status',
              header: 'Status & Armada',
              render: (r) => (
                <div className="space-y-1">
                  <StatusBadge status={r.status} />
                  {r.assignedBuses && r.assignedBuses.length > 0 && (
                    <p className="text-[11px] text-slate-600">
                      {r.assignedBuses.map((ab) => ab.bus.code).join(', ')}
                    </p>
                  )}
                </div>
              ),
            },
            {
              key: 'actions',
              header: 'Keputusan',
              render: (r) =>
                r.status === 'PENDING' ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openApproveModal(r)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Setujui
                    </button>
                    <button
                      type="button"
                      onClick={() => setRejectTarget(r)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold"
                    >
                      <X className="w-3.5 h-3.5" />
                      Tolak
                    </button>
                  </div>
                ) : (
                  <span className="text-xs text-slate-400">Sudah diproses</span>
                ),
            },
          ]}
        />
      )}

      {/* Modal Persetujuan & Penetapan Armada */}
      <Modal
        open={!!approveTarget}
        onClose={() => setApproveTarget(null)}
        title={`Setujui & Tetapkan Armada (${approveTarget?.reservationCode || ''})`}
        maxWidth="max-w-2xl"
      >
        {approveTarget && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              approveMutation.mutate();
            }}
            className="space-y-4"
          >
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <p className="font-bold text-slate-900">{approveTarget.activityName}</p>
              <p className="text-slate-600">
                {approveTarget.tenant?.name} &bull; Kebutuhan:{' '}
                <strong>{approveTarget.participantCount} Peserta</strong>
              </p>
              <p className="text-slate-500">
                Jadwal: {formatDateTime(approveTarget.departureTime)} s.d.{' '}
                {formatDateTime(approveTarget.returnTime)} (Buffer:{' '}
                {availData?.bufferMinutes ?? 60} menit)
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-slate-800">
                  Penetapan Bus & Sopir (Total Kapasitas Dipilih: {totalSelectedCapacity} /{' '}
                  {approveTarget.participantCount} Kursi)
                </p>
                <button
                  type="button"
                  onClick={() => setAssignments((prev) => [...prev, { busId: '', driverId: '' }])}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tambah Bus
                </button>
              </div>

              {assignments.map((item, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-11 gap-2 items-center p-3 rounded-xl bg-slate-50 border border-slate-200"
                >
                  <div className="sm:col-span-5">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Armada Bus #{idx + 1}
                    </label>
                    <select
                      required
                      value={item.busId}
                      onChange={(e) => {
                        const next = [...assignments];
                        next[idx].busId = e.target.value;
                        setAssignments(next);
                      }}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="">Pilih Bus...</option>
                      {(availData?.buses || []).map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.code} — {b.name} ({b.capacity} Kursi){' '}
                          {b.isAvailable ? '✓ Tersedia' : '⚠ Bentrok'}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-5">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Sopir Bertugas
                    </label>
                    <select
                      required
                      value={item.driverId}
                      onChange={(e) => {
                        const next = [...assignments];
                        next[idx].driverId = e.target.value;
                        setAssignments(next);
                      }}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="">Pilih Sopir...</option>
                      {(availData?.drivers || []).map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.user?.fullName} ({d.employeeCode}){' '}
                          {d.isAvailable ? '✓ Tersedia' : '⚠ Bertugas'}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-1 flex justify-end pt-4">
                    {assignments.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setAssignments((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setApproveTarget(null)}
                className="px-4 py-2 text-sm rounded-xl bg-slate-100 text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={approveMutation.isPending}
                className="px-5 py-2 text-sm rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
              >
                {approveMutation.isPending ? 'Mengunci Jadwal...' : 'Setujui & Kunci Armada'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal Penolakan */}
      <Modal
        open={!!rejectTarget}
        onClose={() => setRejectTarget(null)}
        title={`Tolak Pengajuan (${rejectTarget?.reservationCode || ''})`}
        maxWidth="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            rejectMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Alasan Penolakan (Wajib, minimal 10 karakter) *
            </label>
            <textarea
              required
              minLength={10}
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Jelaskan kendala ketersediaan armada atau penyesuaian yang dibutuhkan..."
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRejectTarget(null)}
              className="px-4 py-2 text-sm rounded-xl bg-slate-100 text-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={rejectMutation.isPending}
              className="px-4 py-2 text-sm rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold"
            >
              Tolak Pengajuan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
