import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Bus,
  Clock,
  Download,
  FileText,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { api, getApiErrorMessage } from '../../services/api';
import { ParticipantRole, Reservation } from '../../types';
import { ConfirmModal, LoadingSkeleton, Modal } from '../../components/ui/CommonUi';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatDateTime, getActivityTypeLabel, toLocalInputValue } from '../../utils/format';

export function ProdiReservationDetailPage() {
  const { id } = useParams();
  const qc = useQueryClient();

  const [participantModal, setParticipantModal] = useState(false);
  const [pName, setPName] = useState('');
  const [pIdNumber, setPIdNumber] = useState('');
  const [pRole, setPRole] = useState<ParticipantRole>('MAHASISWA');
  const [pPhone, setPPhone] = useState('');

  const [cancelModal, setCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const [reviseModal, setReviseModal] = useState(false);
  const [revName, setRevName] = useState('');
  const [revDest, setRevDest] = useState('');
  const [revDep, setRevDep] = useState('');
  const [revRet, setRevRet] = useState('');
  const [revCount, setRevCount] = useState(1);

  const [reportSummary, setReportSummary] = useState('');
  const [reportFile, setReportFile] = useState<File | null>(null);

  const { data: reservation, isLoading } = useQuery({
    queryKey: ['reservation-detail', id],
    queryFn: async () => {
      const res = await api.get(`/reservations/${id}`);
      const r = res.data.data as Reservation;
      setReportSummary(r.activityReportSummary || '');
      return r;
    },
  });

  const addParticipantMutation = useMutation({
    mutationFn: async () => {
      await api.post(`/reservations/${id}/participants`, {
        fullName: pName,
        identifierNumber: pIdNumber,
        participantRole: pRole,
        phone: pPhone || null,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reservation-detail', id] });
      toast.success('Peserta berhasil ditambahkan');
      setPName('');
      setPIdNumber('');
      setPPhone('');
      setParticipantModal(false);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const deleteParticipantMutation = useMutation({
    mutationFn: async (participantId: number) => {
      await api.delete(`/reservations/${id}/participants/${participantId}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reservation-detail', id] });
      toast.success('Peserta dihapus');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const cancelMutation = useMutation({
    mutationFn: async () => {
      await api.post(`/reservations/${id}/cancel`, { cancelledReason: cancelReason });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reservation-detail', id] });
      toast.success('Reservasi berhasil dibatalkan');
      setCancelModal(false);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const reviseMutation = useMutation({
    mutationFn: async () => {
      await api.patch(`/reservations/${id}`, {
        activityName: revName,
        destination: revDest,
        departureTime: new Date(revDep).toISOString(),
        returnTime: new Date(revRet).toISOString(),
        participantCount: Number(revCount),
        resubmit: true,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reservation-detail', id] });
      toast.success('Reservasi berhasil direvisi & diajukan ulang');
      setReviseModal(false);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const uploadReportMutation = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      fd.append('activityReportSummary', reportSummary);
      if (reportFile) fd.append('activityReport', reportFile);
      await api.post(`/reservations/${id}/report-upload`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reservation-detail', id] });
      toast.success('Laporan kegiatan berhasil disimpan');
      setReportFile(null);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (!reservation) return null;

  const canDownloadVoucher = ['APPROVED', 'ON_TRIP', 'COMPLETED'].includes(reservation.status);
  const canEditOrResubmit = ['PENDING', 'REJECTED'].includes(reservation.status);
  const canCancel = ['PENDING', 'APPROVED', 'REJECTED'].includes(reservation.status);

  const openRevise = () => {
    setRevName(reservation.activityName);
    setRevDest(reservation.destination);
    setRevDep(toLocalInputValue(reservation.departureTime));
    setRevRet(toLocalInputValue(reservation.returnTime));
    setRevCount(reservation.participantCount);
    setReviseModal(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/prodi/reservations"
            className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-bold text-slate-900">{reservation.reservationCode}</h1>
              <StatusBadge status={reservation.status} />
            </div>
            <p className="text-sm text-slate-500 mt-0.5">{reservation.activityName}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canDownloadVoucher && (
            <button
              type="button"
              onClick={() => window.open(`/api/v1/reservations/${id}/voucher`, '_blank')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm"
            >
              <Download className="w-4 h-4" />
              Unduh Bukti Reservasi (PDF)
            </button>
          )}
          {canEditOrResubmit && (
            <button
              type="button"
              onClick={openRevise}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
            >
              <RefreshCw className="w-4 h-4" />
              {reservation.status === 'REJECTED' ? 'Revisi & Ajukan Ulang' : 'Ubah Pengajuan'}
            </button>
          )}
          {canCancel && (
            <button
              type="button"
              onClick={() => setCancelModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold"
            >
              <XCircle className="w-4 h-4" />
              Batalkan
            </button>
          )}
        </div>
      </div>

      {reservation.status === 'REJECTED' && reservation.rejectionReason && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-rose-900">Alasan Penolakan Pengelola</p>
            <p className="text-xs text-rose-800 mt-1">{reservation.rejectionReason}</p>
          </div>
        </div>
      )}

      {/* Analisis Ketersediaan & Anti-Bentrok Jadwal Prodi Lain */}
      {reservation.status === 'PENDING' && reservation.liveConflictAnalysis && (
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#0A1128] flex items-center gap-2">
              <Clock className="w-4 h-4 text-emerald-600" />
              Status Bentrok Jadwal terhadap Program Studi Lain
            </h3>
            <span className="text-xs text-slate-500">
              Evaluasi otomatis ketersediaan jadwal (+buffer 60 mnt)
            </span>
          </div>

          {reservation.liveConflictAnalysis.summary.conflictLevel === 'NONE' ? (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-xs sm:text-sm">Jadwal Pengajuan Aman — Bebas Bentrok</p>
                <p className="text-xs text-emerald-800 mt-0.5">
                  Tidak ada jadwal bentrok dengan kegiatan program studi lain atau perawatan armada. Seluruh armada bus kampus siap ditetapkan oleh Pengelola Transportasi.
                </p>
              </div>
            </div>
          ) : reservation.liveConflictAnalysis.summary.conflictLevel === 'PARTIAL' ? (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-xs sm:text-sm">
                  Bentrok Sebagian: {reservation.liveConflictAnalysis.summary.busyBusesCount} Armada Terpakai oleh Prodi Lain
                </p>
                <p className="text-xs text-amber-800 mt-0.5">
                  Masih tersedia {reservation.liveConflictAnalysis.summary.availableBusesCount} armada bus yang bebas jadwal. Pengelola Transportasi tetap dapat menyetujui pengajuan ini menggunakan armada yang tersedia.
                </p>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-xs sm:text-sm">Peringatan: Seluruh Armada Bus Terisi Penuh pada Jam Ini</p>
                <p className="text-xs text-rose-800 mt-0.5">
                  Semua bus kampus telah digunakan oleh program studi lain atau sedang perawatan. Jika mendesak, silakan gunakan tombol <strong>"Revisi Jadwal"</strong> di atas untuk memindahkan jam atau hari kegiatan agar pengajuan dapat disetujui.
                </p>
              </div>
            </div>
          )}

          {reservation.liveConflictAnalysis.conflicts.length > 0 && (
            <div className="pt-2 text-xs">
              <p className="font-semibold text-slate-700 mb-1.5">Armada yang terpakai pada rentang waktu ini:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {reservation.liveConflictAnalysis.conflicts.map((c) => (
                  <div key={c.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                    <span className="font-bold text-slate-800">{c.busCode} — {c.busName}</span>
                    <span className="block text-[11px] text-slate-500 mt-0.5">
                      Dipakai: {c.tenantName} ({formatDateTime(c.departureTime)} - {formatDateTime(c.returnTime)})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
            Informasi Kegiatan & Perjalanan
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-slate-500">Jenis Kegiatan</p>
              <p className="font-semibold text-slate-900">
                {getActivityTypeLabel(reservation.activityType)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Jumlah Peserta</p>
              <p className="font-semibold text-slate-900">{reservation.participantCount} Orang</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Penanggung Jawab (PIC)</p>
              <p className="font-semibold text-slate-900">
                {reservation.picName} ({reservation.picPhone})
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Surat Permohonan</p>
              {reservation.requestLetterUrl ? (
                <a
                  href={reservation.requestLetterUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline mt-0.5"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Buka Surat Permohonan PDF
                </a>
              ) : (
                <p className="text-xs text-slate-400">Tidak dilampirkan</p>
              )}
            </div>
            <div>
              <p className="text-xs text-slate-500">Titik Keberangkatan</p>
              <p className="font-semibold text-slate-900">{reservation.departurePoint}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Lokasi Tujuan</p>
              <p className="font-semibold text-slate-900">{reservation.destination}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Waktu Keberangkatan</p>
              <p className="font-semibold text-slate-900">
                {formatDateTime(reservation.departureTime)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Estimasi Kepulangan</p>
              <p className="font-semibold text-slate-900">
                {formatDateTime(reservation.returnTime)}
              </p>
            </div>
          </div>
          {reservation.description && (
            <div className="pt-2 border-t border-slate-100">
              <p className="text-xs text-slate-500">Keterangan Tambahan</p>
              <p className="text-sm text-slate-700 mt-1">{reservation.description}</p>
            </div>
          )}
        </div>

        {/* Assigned Buses */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
            <Bus className="w-4 h-4 text-emerald-600" />
            Armada & Sopir Ditugaskan
          </h3>
          {!reservation.assignedBuses || reservation.assignedBuses.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              Armada bus dan sopir akan ditetapkan setelah pengajuan disetujui oleh Pengelola
              Transportasi.
            </p>
          ) : (
            <div className="space-y-3">
              {reservation.assignedBuses.map((ab) => (
                <div
                  key={ab.id}
                  className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-emerald-800">{ab.bus.code}</span>
                    <span className="text-[11px] font-semibold text-slate-600">
                      {ab.bus.plateNumber}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-slate-900">{ab.bus.name}</p>
                  <p className="text-xs text-slate-600">Kapasitas: {ab.bus.capacity} Kursi</p>
                  <p className="text-xs text-slate-700 pt-1 border-t border-emerald-200/60">
                    Sopir: <strong>{ab.driver.user?.fullName}</strong> (
                    {ab.driver.user?.phone || '-'})
                  </p>
                  {ab.tripLog && (
                    <div className="pt-1">
                      <StatusBadge status={ab.tripLog.status} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Daftar Peserta */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Daftar Peserta Kegiatan ({reservation.participants?.length ?? 0} Terdata)
            </h3>
            <p className="text-xs text-slate-500">
              Data peserta terisolasi khusus untuk program studi Anda.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setParticipantModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Tambah Peserta
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Nama Lengkap</th>
                <th className="px-5 py-3">NIM / NIP</th>
                <th className="px-5 py-3">Peran</th>
                <th className="px-5 py-3">No. Telepon</th>
                <th className="px-5 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(reservation.participants || []).length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-6 text-center text-xs text-slate-500">
                    Belum ada peserta yang didaftarkan pada reservasi ini.
                  </td>
                </tr>
              ) : (
                reservation.participants!.map((p) => (
                  <tr key={p.id}>
                    <td className="px-5 py-3 font-semibold text-slate-900">{p.fullName}</td>
                    <td className="px-5 py-3 text-xs">{p.identifierNumber}</td>
                    <td className="px-5 py-3 text-xs">{p.participantRole}</td>
                    <td className="px-5 py-3 text-xs">{p.phone || '-'}</td>
                    <td className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => deleteParticipantMutation.mutate(p.id)}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Laporan Kegiatan jika COMPLETED */}
      {reservation.status === 'COMPLETED' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h3 className="text-sm font-bold text-slate-900">Laporan Kegiatan Field Trip</h3>
          <textarea
            rows={3}
            value={reportSummary}
            onChange={(e) => setReportSummary(e.target.value)}
            placeholder="Ringkasan hasil pelaksanaan kegiatan field trip..."
            className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
          />
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => setReportFile(e.target.files?.[0] || null)}
                className="text-xs"
              />
              {reservation.activityReportUrl && (
                <a
                  href={reservation.activityReportUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-semibold text-emerald-700 hover:underline"
                >
                  Lihat File Laporan Tersimpan
                </a>
              )}
            </div>
            <button
              type="button"
              onClick={() => uploadReportMutation.mutate()}
              disabled={uploadReportMutation.isPending}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
            >
              Simpan Laporan Kegiatan
            </button>
          </div>
        </div>
      )}

      {/* Modal Tambah Peserta */}
      <Modal
        open={participantModal}
        onClose={() => setParticipantModal(false)}
        title="Tambah Peserta Kegiatan"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addParticipantMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Lengkap</label>
            <input
              type="text"
              required
              value={pName}
              onChange={(e) => setPName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">NIM / NIP</label>
              <input
                type="text"
                required
                value={pIdNumber}
                onChange={(e) => setPIdNumber(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Peran</label>
              <select
                value={pRole}
                onChange={(e) => setPRole(e.target.value as ParticipantRole)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white"
              >
                <option value="MAHASISWA">Mahasiswa</option>
                <option value="DOSEN_PEMBIMBING">Dosen Pembimbing</option>
                <option value="TEKNISI">Teknisi</option>
                <option value="TAMU">Tamu</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">No. Telepon</label>
            <input
              type="text"
              value={pPhone}
              onChange={(e) => setPPhone(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setParticipantModal(false)}
              className="px-4 py-2 text-sm rounded-xl bg-slate-100 text-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={addParticipantMutation.isPending}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm rounded-xl bg-emerald-600 text-white font-semibold"
            >
              <Plus className="w-4 h-4" />
              Simpan Peserta
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Revisi */}
      <Modal
        open={reviseModal}
        onClose={() => setReviseModal(false)}
        title="Revisi & Ajukan Ulang Reservasi"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            reviseMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Kegiatan
            </label>
            <input
              type="text"
              required
              value={revName}
              onChange={(e) => setRevName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tujuan</label>
            <input
              type="text"
              required
              value={revDest}
              onChange={(e) => setRevDest(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Berangkat</label>
              <input
                type="datetime-local"
                required
                value={revDep}
                onChange={(e) => setRevDep(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Pulang</label>
              <input
                type="datetime-local"
                required
                value={revRet}
                onChange={(e) => setRevRet(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Jumlah Peserta
            </label>
            <input
              type="number"
              min={1}
              required
              value={revCount}
              onChange={(e) => setRevCount(Number(e.target.value))}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setReviseModal(false)}
              className="px-4 py-2 text-sm rounded-xl bg-slate-100 text-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={reviseMutation.isPending}
              className="px-4 py-2 text-sm rounded-xl bg-emerald-600 text-white font-semibold"
            >
              Simpan & Ajukan Ulang
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Cancel */}
      <Modal
        open={cancelModal}
        onClose={() => setCancelModal(false)}
        title="Batalkan Pengajuan Reservasi"
        maxWidth="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            cancelMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Alasan Pembatalan *
            </label>
            <textarea
              required
              minLength={5}
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Contoh: Jadwal praktikum lapangan dijadwalkan ulang"
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCancelModal(false)}
              className="px-4 py-2 text-sm rounded-xl bg-slate-100 text-slate-700"
            >
              Tutup
            </button>
            <button
              type="submit"
              disabled={cancelMutation.isPending}
              className="px-4 py-2 text-sm rounded-xl bg-rose-600 text-white font-semibold"
            >
              Ya, Batalkan Reservasi
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal open={false} onClose={() => {}} onConfirm={() => {}} title="" message="" />
    </div>
  );
}
