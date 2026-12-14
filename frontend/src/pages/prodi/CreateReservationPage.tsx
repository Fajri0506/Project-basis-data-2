import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  AlertOctagon,
  AlertTriangle,
  Bus as BusIcon,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  Info,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { api, getApiErrorMessage } from '../../services/api';
import { Bus, LiveConflictAnalysis } from '../../types';
import { formatDateTime, toLocalInputValue } from '../../utils/format';
import { ConfirmModal, Modal } from '../../components/ui/CommonUi';
import { ReservationCalendar } from '../../components/ReservationCalendar';
import { BusIllustration } from '../../components/ui/BusIllustration';

const reservationFormSchema = z
  .object({
    activityName: z.string().min(3, 'Nama kegiatan minimal 3 karakter'),
    activityType: z.enum([
      'FIELD_TRIP',
      'KUNJUNGAN_INDUSTRI',
      'PRAKTIK_LAPANGAN',
      'STUDI_BANDING',
      'LAINNYA',
    ]),
    picName: z.string().min(3, 'Nama penanggung jawab wajib diisi'),
    picPhone: z.string().min(8, 'Nomor kontak minimal 8 digit'),
    departurePoint: z.string().min(3, 'Titik keberangkatan wajib diisi'),
    destination: z.string().min(3, 'Lokasi tujuan wajib diisi'),
    departureTime: z.string().min(1, 'Waktu keberangkatan wajib diisi'),
    returnTime: z.string().min(1, 'Estimasi kepulangan wajib diisi'),
    participantCount: z.coerce.number().int().min(1, 'Jumlah peserta harus lebih dari 0'),
    preferredBusId: z.string().optional(),
    description: z.string().optional(),
  })
  .refine((data) => new Date(data.returnTime) > new Date(data.departureTime), {
    message: 'Waktu kepulangan harus lebih besar dari waktu keberangkatan',
    path: ['returnTime'],
  });

type ReservationFormValues = z.infer<typeof reservationFormSchema>;

export function CreateReservationPage() {
  const navigate = useNavigate();
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [conflictData, setConflictData] = useState<LiveConflictAnalysis | null>(null);
  const [checkingAvail, setCheckingAvail] = useState(false);
  const [calendarModalOpen, setCalendarModalOpen] = useState(false);
  const [fullConflictConfirmOpen, setFullConflictConfirmOpen] = useState(false);
  const [pendingSubmitValues, setPendingSubmitValues] = useState<ReservationFormValues | null>(null);

  const defaultStart = new Date(Date.now() + 2 * 24 * 3600_000);
  defaultStart.setHours(7, 30, 0, 0);
  const defaultEnd = new Date(defaultStart);
  defaultEnd.setHours(16, 30, 0, 0);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ReservationFormValues>({
    resolver: zodResolver(reservationFormSchema),
    defaultValues: {
      activityType: 'FIELD_TRIP',
      departurePoint: 'Lapangan Parkir Politeknik Negeri Lampung',
      departureTime: toLocalInputValue(defaultStart),
      returnTime: toLocalInputValue(defaultEnd),
      participantCount: 30,
      preferredBusId: '',
    },
  });

  const { data: buses = [] } = useQuery({
    queryKey: ['buses-list'],
    queryFn: async () => (await api.get('/buses')).data.data as Bus[],
  });

  const departureVal = watch('departureTime');
  const returnVal = watch('returnTime');
  const participantVal = watch('participantCount');
  const selectedBusId = watch('preferredBusId');

  // Pemeriksaan live anti-bentrok jadwal dengan prodi lain
  const checkAvailability = async (isManual = false) => {
    if (!departureVal || !returnVal || new Date(returnVal) <= new Date(departureVal)) {
      if (isManual) {
        toast.error('Pastikan tanggal keberangkatan dan kepulangan sudah valid');
      }
      return;
    }

    setCheckingAvail(true);
    try {
      const res = await api.get('/buses/availability', {
        params: {
          start: new Date(departureVal).toISOString(),
          end: new Date(returnVal).toISOString(),
          participants: participantVal,
        },
      });
      const data = res.data.data as LiveConflictAnalysis;
      setConflictData(data);
      if (isManual) {
        if (data.summary.conflictLevel === 'NONE') {
          toast.success('Jadwal aman! Tidak ada bentrok dengan program studi lain.');
        } else if (data.summary.conflictLevel === 'PARTIAL') {
          toast.warning(`Perhatian: ${data.summary.busyBusesCount} armada telah terpakai oleh prodi lain.`);
        } else {
          toast.error('Bentrok Penuh: Seluruh armada bus kampus sudah terisi pada waktu tersebut.');
        }
      }
    } catch (err) {
      if (isManual) toast.error(getApiErrorMessage(err));
    } finally {
      setCheckingAvail(false);
    }
  };

  // Debounced auto-check saat tanggal atau peserta berubah
  useEffect(() => {
    const timer = setTimeout(() => {
      if (departureVal && returnVal && new Date(returnVal) > new Date(departureVal)) {
        checkAvailability(false);
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [departureVal, returnVal, participantVal]);

  const executeSubmit = async (values: ReservationFormValues) => {
    try {
      const formData = new FormData();
      formData.append('activityName', values.activityName);
      formData.append('activityType', values.activityType);
      formData.append('picName', values.picName);
      formData.append('picPhone', values.picPhone);
      formData.append('departurePoint', values.departurePoint);
      formData.append('destination', values.destination);
      formData.append('departureTime', new Date(values.departureTime).toISOString());
      formData.append('returnTime', new Date(values.returnTime).toISOString());
      formData.append('participantCount', String(values.participantCount));
      if (values.preferredBusId) formData.append('preferredBusId', values.preferredBusId);
      if (values.description) formData.append('description', values.description);
      if (pdfFile) {
        if (pdfFile.type !== 'application/pdf') {
          toast.error('Surat permohonan harus berupa file PDF');
          return;
        }
        if (pdfFile.size > 5 * 1024 * 1024) {
          toast.error('Ukuran surat permohonan maksimal 5 MB');
          return;
        }
        formData.append('requestLetter', pdfFile);
      }

      const res = await api.post('/reservations', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Pengajuan reservasi berhasil dikirim!');
      navigate(`/prodi/reservations/${res.data.data.id}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const onSubmit = async (values: ReservationFormValues) => {
    // Jika terdeteksi bentrok penuh dengan prodi lain, minta konfirmasi ekstra
    if (conflictData?.summary.conflictLevel === 'FULL') {
      setPendingSubmitValues(values);
      setFullConflictConfirmOpen(true);
      return;
    }
    await executeSubmit(values);
  };

  const summary = conflictData?.summary;
  const conflicts = conflictData?.conflicts || [];
  const availableBuses = (conflictData?.buses || []).filter((b) => b.isAvailable);

  return (
    <div className="max-w-5xl space-y-6">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#0A1128]">Buat Pengajuan Reservasi Bus</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Lengkapi formulir kegiatan dan pantau langsung ketersediaan armada agar tidak bentrok dengan jadwal program studi lain.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCalendarModalOpen(true)}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-[#0A1128] text-xs font-bold shadow-sm hover:bg-slate-50 transition shrink-0"
        >
          <Calendar className="w-4 h-4 text-emerald-600" />
          Lihat Kalender Armada Kampus
        </button>
      </div>

      {/* CARD DETEKSI BENTROK JADWAL PRODI LAIN */}
      <div className="saas-card rounded-2xl p-5 border shadow-sm transition-all">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-[#0A1128] flex items-center gap-2">
                Pemeriksaan Bentrok Jadwal Real-Time
                {checkingAvail && (
                  <RefreshCw className="w-3.5 h-3.5 text-emerald-600 animate-spin" />
                )}
              </h2>
              <p className="text-[11px] text-slate-500">
                Sistem otomatis memvalidasi jadwal terhadap reservasi prodi lain & jadwal perawatan (+buffer 60 menit).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => checkAvailability(true)}
              disabled={checkingAvail}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition disabled:opacity-50"
            >
              <Search className="w-3.5 h-3.5" />
              {checkingAvail ? 'Memeriksa...' : 'Cek Ketersediaan Ulang'}
            </button>
          </div>
        </div>

        {/* Status Banner */}
        <div className="mt-4">
          {!conflictData ? (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center gap-2.5">
              <Info className="w-4 h-4 text-slate-400 shrink-0" />
              <span>
                Pilih tanggal & jam keberangkatan serta estimasi kepulangan di bawah untuk mendeteksi ketersediaan bus.
              </span>
            </div>
          ) : summary?.conflictLevel === 'NONE' ? (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold text-xs sm:text-sm text-emerald-900">
                  Jadwal Aman — Bebas Bentrok dengan Program Studi Lain
                </p>
                <p className="text-xs text-emerald-800 leading-relaxed">
                  Semua armada bus kampus ({summary.availableBusesCount} armada aktif) tersedia dan tidak ada kegiatan prodi lain yang menggunakan armada pada rentang waktu ini.
                </p>
              </div>
            </div>
          ) : summary?.conflictLevel === 'PARTIAL' ? (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold text-xs sm:text-sm text-amber-900">
                  Perhatian: Terdapat {summary.busyBusesCount} Armada Telah Terjadwal oleh Program Studi Lain
                </p>
                <p className="text-xs text-amber-800 leading-relaxed">
                  Sebagian armada sudah dipesan oleh prodi lain atau sedang dalam jadwal perawatan. Namun masih ada{' '}
                  <span className="font-bold text-emerald-800">{summary.availableBusesCount} armada lain</span> yang bebas dan dapat Anda ajukan.
                </p>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-300 text-rose-950 flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold text-xs sm:text-sm text-rose-900">
                  BENTROK PENUH — Seluruh Armada Bus Kampus Telah Terisi
                </p>
                <p className="text-xs text-rose-800 leading-relaxed">
                  Seluruh {summary?.totalBuses} armada bus kampus Polinela telah terkonfirmasi untuk kegiatan program studi lain atau jadwal perawatan pada rentang waktu ini. Pengajuan pada jam ini kemungkinan besar akan ditolak oleh Pengelola Transportasi.
                </p>
                <p className="text-[11px] font-semibold text-rose-700 mt-1">
                  Saran: Silakan geser waktu keberangkatan atau pilih tanggal lain yang masih memiliki slot bus kosong.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* DAFTAR JADWAL BENTROK (PRODI LAIN / PERAWATAN) */}
        {conflicts.length > 0 && (
          <div className="mt-4 pt-4 border-t border-slate-100 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                Daftar Jadwal Bus Terpakai pada Rentang Waktu Tersebut:
              </h3>
              <span className="text-[11px] text-slate-500 font-medium">
                {conflicts.length} armada terkunci
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {conflicts.map((c) => (
                <div
                  key={c.id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex flex-col justify-between gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-bold text-[#0A1128] block">
                        {c.busCode} — {c.busName}
                      </span>
                      <span className="text-[11px] text-slate-500 font-mono">
                        Plat: {c.plateNumber} (Kapasitas {c.capacity} kursi)
                      </span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        c.type === 'MAINTENANCE'
                          ? 'bg-orange-100 text-orange-800 border border-orange-200'
                          : 'bg-amber-100 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {c.type === 'MAINTENANCE' ? 'Perawatan' : 'Prodi Lain'}
                    </span>
                  </div>

                  <div className="pt-2 border-t border-slate-200/60 text-[11px] space-y-0.5">
                    <p className="text-slate-700">
                      <span className="text-slate-500">Pemesan:</span>{' '}
                      <span className="font-semibold text-[#0A1128]">{c.tenantName}</span>
                    </p>
                    <p className="text-slate-700">
                      <span className="text-slate-500">Jadwal:</span>{' '}
                      <span className="font-semibold text-slate-900">
                        {formatDateTime(c.departureTime)} s.d. {formatDateTime(c.returnTime)}
                      </span>
                    </p>
                    <p className="text-[10px] text-slate-500 italic">
                      Terkunci dengan buffer armada 60 menit.
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* DAFTAR BUS YANG MASIH BEBAS & BISA DIPILIH */}
        {availableBuses.length > 0 && (
          <div className="mt-4 pt-4 border-t border-slate-100 space-y-2.5">
            <h3 className="text-xs font-extrabold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
              <BusIcon className="w-3.5 h-3.5 text-emerald-600" />
              Armada Bus yang Bebas Jadwal & Siap Digunakan ({availableBuses.length} Bus):
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {availableBuses.map((b) => {
                const isSelected = selectedBusId === String(b.id);
                const isEnough = b.capacity >= participantVal;
                return (
                  <div
                    key={b.id}
                    className={`p-3 rounded-xl border text-xs flex flex-col justify-between transition-all ${
                      isSelected
                        ? 'bg-emerald-50 border-emerald-400 ring-2 ring-emerald-500/20'
                        : 'bg-white border-slate-200 hover:border-emerald-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1.5">
                        <span className="font-extrabold text-slate-900">{b.code}</span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                            isEnough
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {isEnough ? 'Cukup' : 'Kapasitas Kurang'}
                        </span>
                      </div>

                      {/* Foto Armada Bus Asli */}
                      <div className="my-1.5">
                        <BusIllustration
                          variant="mini"
                          code={b.code}
                          name={b.name}
                          plateNumber={b.plateNumber}
                          capacity={b.capacity}
                          photoUrl={b.photoUrl}
                          className="w-full"
                        />
                      </div>

                      <p className="font-semibold text-slate-800 text-center mt-1">{b.name}</p>
                      <p className="text-[11px] text-slate-500 text-center">
                        Kapasitas: <span className="font-bold text-slate-800">{b.capacity}</span> kursi
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setValue('preferredBusId', String(b.id))}
                      className={`mt-2.5 w-full py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition ${
                        isSelected
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-slate-700'
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="w-3 h-3" /> Dipilih sebagai Preferensi
                        </>
                      ) : (
                        'Pilih Bus Ini'
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* FORMULIR PENGAJUAN */}
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h2 className="text-sm font-extrabold text-[#0A1128]">Formulir Detail Kegiatan & Jadwal</h2>
          <span className="text-xs text-slate-500 font-medium">* Wajib diisi</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Kegiatan *
            </label>
            <input
              type="text"
              {...register('activityName')}
              placeholder="Contoh: Field Trip Agribisnis ke Perkebunan Kopi Lampung Barat"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
            {errors.activityName && (
              <p className="text-xs text-rose-600 mt-1">{errors.activityName.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Jenis Kegiatan *
            </label>
            <select
              {...register('activityType')}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            >
              <option value="FIELD_TRIP">Field Trip</option>
              <option value="KUNJUNGAN_INDUSTRI">Kunjungan Industri</option>
              <option value="PRAKTIK_LAPANGAN">Praktik Lapangan</option>
              <option value="STUDI_BANDING">Studi Banding</option>
              <option value="LAINNYA">Kegiatan Akademik Lainnya</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Jumlah Peserta (Mahasiswa & Dosen) *
            </label>
            <input
              type="number"
              min={1}
              {...register('participantCount')}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
            {errors.participantCount && (
              <p className="text-xs text-rose-600 mt-1">{errors.participantCount.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Penanggung Jawab Kegiatan (PIC) *
            </label>
            <input
              type="text"
              {...register('picName')}
              placeholder="Nama Dosen Pembimbing / Koordinator"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
            {errors.picName && (
              <p className="text-xs text-rose-600 mt-1">{errors.picName.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nomor Kontak PIC (WhatsApp/HP) *
            </label>
            <input
              type="text"
              {...register('picPhone')}
              placeholder="0812xxxxxxxx"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
            {errors.picPhone && (
              <p className="text-xs text-rose-600 mt-1">{errors.picPhone.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Titik Keberangkatan Kampus *
            </label>
            <input
              type="text"
              {...register('departurePoint')}
              placeholder="Contoh: Lapangan Parkir Polinela"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
            {errors.departurePoint && (
              <p className="text-xs text-rose-600 mt-1">{errors.departurePoint.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Lokasi Tujuan Kegiatan *
            </label>
            <input
              type="text"
              {...register('destination')}
              placeholder="Alamat instansi / tempat tujuan field trip"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
            {errors.destination && (
              <p className="text-xs text-rose-600 mt-1">{errors.destination.message}</p>
            )}
          </div>

          {/* Tanggal & Waktu */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tanggal & Jam Keberangkatan *
            </label>
            <input
              type="datetime-local"
              {...register('departureTime')}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
            <p className="text-[11px] text-slate-400 mt-1">Mengubah waktu akan otomatis mengecek bentrok jadwal.</p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Estimasi Tanggal & Jam Kepulangan *
            </label>
            <input
              type="datetime-local"
              {...register('returnTime')}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
            {errors.returnTime && (
              <p className="text-xs text-rose-600 mt-1">{errors.returnTime.message}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Preferensi Armada Bus (Opsional)
            </label>
            <select
              {...register('preferredBusId')}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            >
              <option value="">Serahkan ke Pengelola Transportasi</option>
              {buses
                .filter((b) => b.status === 'ACTIVE')
                .map((b) => {
                  const isConflict = conflicts.some((c) => c.busId === b.id);
                  return (
                    <option key={b.id} value={b.id}>
                      {b.code} — {b.name} ({b.capacity} Kursi) {isConflict ? '⚠️ [Terjadwal Prodi Lain]' : '✅ [Tersedia]'}
                    </option>
                  );
                })}
            </select>
            <p className="text-[11px] text-slate-500 mt-1">
              Pengelola akan menetapkan armada final saat menyetujui pengajuan.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Surat Permohonan Resmi Prodi (PDF, maks 5 MB)
            </label>
            <label className="flex items-center gap-2 px-3.5 py-2.5 text-sm border border-dashed border-slate-300 rounded-xl cursor-pointer hover:border-emerald-500 bg-slate-50 transition">
              <Upload className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="text-xs text-slate-600 truncate">
                {pdfFile ? pdfFile.name : 'Pilih file surat permohonan (.pdf)...'}
              </span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
              />
            </label>
            <p className="text-[11px] text-slate-400 mt-1">
              Dapat menyusul atau diunggah saat revisi jika belum diterbitkan.
            </p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Keterangan & Catatan Khusus Kegiatan
          </label>
          <textarea
            rows={3}
            {...register('description')}
            placeholder="Catatan rute khusus, agenda singgah, atau kebutuhan bagasi peralatan..."
            className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="text-xs text-slate-500">
            {conflictData?.summary.conflictLevel === 'FULL' && (
              <span className="text-rose-600 font-bold flex items-center gap-1">
                <AlertOctagon className="w-3.5 h-3.5" /> Bentrok penuh: Harap pertimbangkan mengubah tanggal/jam.
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/prodi/reservations')}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold transition"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-white text-sm font-bold shadow-md transition disabled:opacity-60 ${
                conflictData?.summary.conflictLevel === 'FULL'
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              {isSubmitting
                ? 'Mengirim Pengajuan...'
                : conflictData?.summary.conflictLevel === 'FULL'
                ? 'Kirim dengan Catatan Bentrok'
                : 'Kirim Pengajuan Reservasi'}
            </button>
          </div>
        </div>
      </form>

      {/* Modal Kalender Armada Lengkap */}
      <Modal
        open={calendarModalOpen}
        onClose={() => setCalendarModalOpen(false)}
        title="Kalender Ketersediaan Armada Bus Kampus"
        maxWidth="max-w-5xl"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-500">
            Gunakan tampilan kalender ini untuk melihat hari dan jam yang bebas jadwal di seluruh armada bus kampus Polinela.
          </p>
          <ReservationCalendar title="Jadwal Armada Kampus" />
        </div>
      </Modal>

      {/* Modal Konfirmasi Jika Bentrok Penuh */}
      <ConfirmModal
        open={fullConflictConfirmOpen}
        onClose={() => {
          setFullConflictConfirmOpen(false);
          setPendingSubmitValues(null);
        }}
        onConfirm={async () => {
          if (pendingSubmitValues) {
            setFullConflictConfirmOpen(false);
            await executeSubmit(pendingSubmitValues);
          }
        }}
        title="Konfirmasi Bentrok Jadwal Penuh"
        message="Seluruh armada bus kampus Polinela saat ini telah terisi jadwalnya oleh kegiatan program studi lain atau jadwal perawatan pada rentang waktu yang Anda ajukan. Pengelola Transportasi kemungkinan besar akan menolak atau meminta penggeseran jadwal. Apakah Anda tetap ingin mengirimkan pengajuan ini?"
        confirmText="Tetap Kirim Pengajuan"
        danger={true}
      />
    </div>
  );
}
