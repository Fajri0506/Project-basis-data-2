import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { Reservation } from '../types';
import { LoadingSkeleton } from './ui/CommonUi';
import { StatusBadge } from './ui/StatusBadge';
import { formatDateTime } from '../utils/format';

export function ReportsView({ title = 'Laporan & Ekspor Data' }: { title?: string }) {
  const { user } = useAuth();
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [status, setStatus] = useState('');

  const queryParams = {
    ...(startDate ? { startDate } : {}),
    ...(endDate ? { endDate } : {}),
    ...(status ? { status } : {}),
  };

  const { data: summary, isLoading: loadingSummary } = useQuery({
    queryKey: ['report-summary', queryParams],
    queryFn: async () => {
      const res = await api.get('/reports/summary', { params: queryParams });
      return res.data.data as {
        totalReservations: number;
        byMonth: Array<{ month: string; count: number }>;
        byStatus: Array<{ status: string; count: number }>;
        byTenant: Array<{ code: string; name: string; count: number }>;
      };
    },
  });

  const { data: rows = [], isLoading: loadingRows } = useQuery({
    queryKey: ['report-reservations', queryParams],
    queryFn: async () => {
      const res = await api.get('/reports/reservations', { params: queryParams });
      return res.data.data as Reservation[];
    },
  });

  const { data: busReport = [] } = useQuery({
    queryKey: ['report-buses', queryParams],
    queryFn: async () => {
      const res = await api.get('/reports/buses', { params: queryParams });
      return res.data.data as Array<{
        id: number;
        code: string;
        name: string;
        plateNumber: string;
        tripFrequency: number;
        totalDistanceKm: number;
        lastOdometerKm: number;
      }>;
    },
    enabled: user?.role !== 'PRODI_ADMIN',
  });

  const handleExport = (format: 'pdf' | 'excel', type = 'reservations') => {
    const qs = new URLSearchParams({
      ...queryParams,
      type,
    }).toString();
    window.open(`/api/v1/reports/export/${format}?${qs}`, '_blank');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#0A1128]">{title}</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {user?.role === 'PRODI_ADMIN'
              ? 'Rekapitulasi reservasi dan kegiatan khusus Program Studi Anda.'
              : 'Rekapitulasi reservasi lintas program studi dan utilisasi armada kampus.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleExport('pdf', 'reservations')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition"
          >
            <FileText className="w-4 h-4" />
            Ekspor PDF
          </button>
          <button
            type="button"
            onClick={() => handleExport('excel', 'reservations')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Ekspor Excel
          </button>
          {user?.role !== 'PRODI_ADMIN' && (
            <button
              type="button"
              onClick={() => handleExport('excel', 'buses')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0A1128] hover:bg-[#162242] text-white text-xs font-bold shadow-sm transition"
            >
              <Download className="w-4 h-4" />
              Excel Armada
            </button>
          )}
        </div>
      </div>

      {/* Filter */}
      <div className="saas-card rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-bold text-[#0A1128]/70 mb-1">Dari Tanggal</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-slate-50/70 focus:bg-white"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#0A1128]/70 mb-1">Sampai Tanggal</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-slate-50/70 focus:bg-white"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#0A1128]/70 mb-1">
            Status Reservasi
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white"
          >
            <option value="">Semua Status</option>
            <option value="PENDING">Menunggu Persetujuan</option>
            <option value="APPROVED">Disetujui</option>
            <option value="ON_TRIP">Sedang Perjalanan</option>
            <option value="COMPLETED">Selesai</option>
            <option value="REJECTED">Ditolak</option>
            <option value="CANCELLED">Dibatalkan</option>
          </select>
        </div>
      </div>

      {loadingSummary ? (
        <LoadingSkeleton rows={3} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="saas-card rounded-2xl p-6">
            <h3 className="text-sm font-extrabold text-[#0A1128] mb-4">Reservasi per Bulan</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary?.byMonth || []}>
                  <defs>
                    <linearGradient id="repEmeraldGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0a6ed1" />
                      <stop offset="100%" stopColor="#00356b" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#0A1128' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                  <Tooltip />
                  <Bar
                    dataKey="count"
                    name="Jumlah Reservasi"
                    fill="url(#repEmeraldGrad)"
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="saas-card rounded-2xl p-6">
            <h3 className="text-sm font-extrabold text-[#0A1128] mb-4">
              {user?.role === 'PRODI_ADMIN'
                ? 'Distribusi Status Pengajuan Prodi'
                : 'Reservasi per Program Studi'}
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={
                    user?.role === 'PRODI_ADMIN' ? summary?.byStatus || [] : summary?.byTenant || []
                  }
                >
                  <defs>
                    <linearGradient id="repNavyGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f5b301" />
                      <stop offset="100%" stopColor="#d97706" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey={user?.role === 'PRODI_ADMIN' ? 'status' : 'code'}
                    tick={{ fontSize: 11, fill: '#0A1128' }}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                  <Tooltip />
                  <Bar
                    dataKey="count"
                    name="Total"
                    fill="url(#repNavyGrad)"
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {user?.role !== 'PRODI_ADMIN' && busReport.length > 0 && (
        <div className="saas-card rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h3 className="text-sm font-extrabold text-[#0A1128]">
              Frekuensi Penggunaan Armada Bus
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#0A1128]/[0.03] text-[11px] uppercase font-bold text-[#0A1128]/70">
                <tr>
                  <th className="px-5 py-3">Kode</th>
                  <th className="px-5 py-3">Nama Armada</th>
                  <th className="px-5 py-3">No. Polisi</th>
                  <th className="px-5 py-3">Frekuensi Perjalanan</th>
                  <th className="px-5 py-3">Total Jarak (KM)</th>
                  <th className="px-5 py-3">Odometer Terakhir</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {busReport.map((b) => (
                  <tr key={b.id} className="hover:bg-emerald-50/25">
                    <td className="px-5 py-3.5 font-extrabold text-emerald-700">{b.code}</td>
                    <td className="px-5 py-3.5 font-semibold text-[#0A1128]">{b.name}</td>
                    <td className="px-5 py-3.5">{b.plateNumber}</td>
                    <td className="px-5 py-3.5 font-bold">{b.tripFrequency}x</td>
                    <td className="px-5 py-3.5">{b.totalDistanceKm.toLocaleString('id-ID')} km</td>
                    <td className="px-5 py-3.5">{b.lastOdometerKm.toLocaleString('id-ID')} km</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="saas-card rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="text-sm font-extrabold text-[#0A1128]">
            Rincian Data Reservasi ({rows.length})
          </h3>
        </div>
        {loadingRows ? (
          <div className="p-4">
            <LoadingSkeleton rows={4} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#0A1128]/[0.03] text-[11px] uppercase font-bold text-[#0A1128]/70">
                <tr>
                  <th className="px-5 py-3">Kode</th>
                  <th className="px-5 py-3">Program Studi</th>
                  <th className="px-5 py-3">Kegiatan</th>
                  <th className="px-5 py-3">Tujuan</th>
                  <th className="px-5 py-3">Keberangkatan</th>
                  <th className="px-5 py-3">Peserta</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-emerald-50/25">
                    <td className="px-5 py-3.5 font-bold text-[#0A1128]">{r.reservationCode}</td>
                    <td className="px-5 py-3.5 text-xs">{r.tenant?.name}</td>
                    <td className="px-5 py-3.5 font-semibold text-[#0A1128]">{r.activityName}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">{r.destination}</td>
                    <td className="px-5 py-3.5 text-xs">{formatDateTime(r.departureTime)}</td>
                    <td className="px-5 py-3.5 font-semibold">{r.participantCount}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={r.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
