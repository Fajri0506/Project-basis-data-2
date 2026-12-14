import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  CheckCircle2,
  Download,
  Globe,
  History,
  KeyRound,
  Link2,
  LogOut,
  Monitor,
  ShieldCheck,
  Trash2,
  UserX,
} from 'lucide-react';
import { toast } from 'sonner';
import { api, getApiErrorMessage } from '../../services/api';
import { formatDateTime } from '../../utils/format';

type SecurityTab = 'sessions' | 'history' | 'social' | 'privacy';

export function AccountSecurityPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<SecurityTab>('sessions');
  const [twoFaEnabled, setTwoFaEnabled] = useState(false);
  const [socialProvider, setSocialProvider] = useState<'GOOGLE' | 'FACEBOOK' | 'X'>('GOOGLE');
  const [socialId, setSocialId] = useState('');
  const [deleteReason, setDeleteReason] = useState('');
  const [locale, setLocale] = useState<'id' | 'en'>('id');

  const { data: sessions = [] } = useQuery({
    queryKey: ['user-sessions'],
    queryFn: async () => (await api.get('/auth/sessions')).data.data as Array<{
      id: number;
      ipAddress: string | null;
      deviceName: string | null;
      isTrusted: boolean;
      expiresAt: string;
      revokedAt: string | null;
      createdAt: string;
    }>,
  });

  const { data: loginHistory = [] } = useQuery({
    queryKey: ['login-history'],
    queryFn: async () => (await api.get('/auth/login-history')).data.data as Array<{
      id: number;
      emailAttempted: string;
      ipAddress: string | null;
      deviceName: string | null;
      success: boolean;
      failureReason: string | null;
      createdAt: string;
    }>,
  });

  const { data: identities = [] } = useQuery({
    queryKey: ['social-identities'],
    queryFn: async () => (await api.get('/auth/social/identities')).data.data as Array<{
      id: number;
      provider: string;
      providerUserId: string;
      providerEmail: string | null;
      createdAt: string;
    }>,
  });

  const trustMutation = useMutation({
    mutationFn: async (id: number) => api.patch(`/auth/sessions/${id}/trust`),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['user-sessions'] });
      toast.success(res.data.message);
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });

  const revokeMutation = useMutation({
    mutationFn: async (id: number) => api.delete(`/auth/sessions/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['user-sessions'] });
      toast.success('Sesi perangkat dicabut');
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });

  const revokeAllMutation = useMutation({
    mutationFn: async () => api.post('/auth/sessions/revoke-all'),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['user-sessions'] });
      toast.success(res.data.message);
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });

  const toggle2FaMutation = useMutation({
    mutationFn: async (enabled: boolean) => api.post('/auth/2fa/toggle', { enabled }),
    onSuccess: (res, enabled) => {
      setTwoFaEnabled(enabled);
      toast.success(res.data.message);
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });

  const linkSocialMutation = useMutation({
    mutationFn: async () =>
      api.post('/auth/social/link', {
        provider: socialProvider,
        providerUserId: socialId || `${socialProvider.toLowerCase()}-${Date.now()}`,
      }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['social-identities'] });
      setSocialId('');
      toast.success(res.data.message);
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });

  const unlinkSocialMutation = useMutation({
    mutationFn: async (id: number) => api.delete(`/auth/social/unlink/${id}`),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['social-identities'] });
      toast.success(res.data.message);
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });

  const handleExportPersonalData = async () => {
    try {
      const res = await api.get('/auth/privacy/export');
      const blob = new Blob([JSON.stringify(res.data.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `data-pribadi-bustrip-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Ekspor data pribadi (JSON) berhasil diunduh');
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  const handleDeleteRequest = async () => {
    try {
      const res = await api.post('/auth/privacy/delete-request', {
        reason: deleteReason || 'Permintaan hak penghapusan data pribadi',
      });
      setDeleteReason('');
      toast.success(res.data.message);
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  const handleChangeLocale = async (nextLocale: 'id' | 'en') => {
    try {
      await api.put('/enterprise/translations/locale', { locale: nextLocale });
      setLocale(nextLocale);
      toast.success(`Bahasa antarmuka disimpan: ${nextLocale.toUpperCase()}`);
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl navy-hero-gradient text-white p-6 sm:p-7 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full emerald-pill text-[11px] font-bold">
            <ShieldCheck className="w-3.5 h-3.5" /> Keamanan Akun & Privasi Enterprise
          </span>
          <h1 className="text-2xl font-extrabold mt-2">Keamanan, Sesi & Privasi Pengguna</h1>
          <p className="text-xs text-slate-300 mt-1">
            Kelola verifikasi dua langkah (2FA), perangkat tepercaya, akun sosial, riwayat masuk, dan hak data pribadi.
          </p>
        </div>
        <button
          type="button"
          onClick={() => revokeAllMutation.mutate()}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/90 hover:bg-rose-500 text-white text-xs font-bold shadow transition"
        >
          <LogOut className="w-4 h-4" />
          Keluar dari Semua Perangkat
        </button>
      </div>

      {/* Tab Bar */}
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
        {[
          { id: 'sessions', label: 'Sesi, Perangkat & 2FA', icon: Monitor },
          { id: 'history', label: 'Riwayat Masuk', icon: History },
          { id: 'social', label: 'Akun Sosial (Google/FB/X)', icon: Link2 },
          { id: 'privacy', label: 'Privasi, Notifikasi & Bahasa', icon: Globe },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as SecurityTab)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
                tab === t.id
                  ? 'bg-[#0A1128] text-white shadow'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5 text-emerald-500" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'sessions' && (
        <div className="space-y-5">
          {/* 2FA Card */}
          <div className="saas-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-[#0A1128]">
                  Verifikasi Dua Langkah (2FA OTP Sekali Pakai)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tambahkan kode OTP 6 digit berbatas waktu setiap kali masuk untuk melindungi akun dari penyalahgunaan kata sandi.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => toggle2FaMutation.mutate(!twoFaEnabled)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                twoFaEnabled
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-[#0A1128] text-white hover:bg-[#162242]'
              }`}
            >
              {twoFaEnabled ? '2FA Aktif (Klik untuk Nonaktifkan)' : 'Aktifkan 2FA Sekarang'}
            </button>
          </div>

          {/* Sessions Table */}
          <div className="saas-card rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-extrabold text-[#0A1128]">
              Daftar Sesi & Perangkat Tepercaya ({sessions.length})
            </h2>
            <div className="space-y-2.5">
              {sessions.map((s) => (
                <div
                  key={s.id}
                  className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#0A1128] flex items-center gap-2">
                      {s.deviceName || 'Perangkat Web'}
                      {s.isTrusted && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                          Tepercaya
                        </span>
                      )}
                      {s.revokedAt && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 text-[10px] font-bold">
                          Dicabut
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      IP: {s.ipAddress || 'localhost'} &bull; Masuk: {formatDateTime(s.createdAt)} &bull; Kedaluwarsa: {formatDateTime(s.expiresAt)}
                    </p>
                  </div>
                  {!s.revokedAt && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => trustMutation.mutate(s.id)}
                        className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-emerald-50 text-xs font-semibold text-[#0A1128]"
                      >
                        {s.isTrusted ? 'Cabut Tepercaya' : 'Tandai Tepercaya'}
                      </button>
                      <button
                        type="button"
                        onClick={() => revokeMutation.mutate(s.id)}
                        className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold"
                      >
                        Akhiri Sesi
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'history' && (
        <div className="saas-card rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-extrabold text-[#0A1128]">Riwayat Percobaan Masuk</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-2.5">Waktu</th>
                  <th className="px-4 py-2.5">Email</th>
                  <th className="px-4 py-2.5">Perangkat & IP</th>
                  <th className="px-4 py-2.5">Hasil</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loginHistory.map((h) => (
                  <tr key={h.id}>
                    <td className="px-4 py-2.5 font-medium">{formatDateTime(h.createdAt)}</td>
                    <td className="px-4 py-2.5">{h.emailAttempted}</td>
                    <td className="px-4 py-2.5 text-slate-500">
                      {h.deviceName || '-'} ({h.ipAddress || '-'})
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          h.success
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {h.success ? 'Berhasil' : `Gagal (${h.failureReason || 'Salah'})`}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'social' && (
        <div className="saas-card rounded-2xl p-5 space-y-4">
          <h2 className="text-sm font-extrabold text-[#0A1128]">
            Penautan Akun Sosial (Google, Facebook, X)
          </h2>
          <div className="flex flex-wrap gap-2">
            <select
              value={socialProvider}
              onChange={(e) => setSocialProvider(e.target.value as 'GOOGLE' | 'FACEBOOK' | 'X')}
              className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white font-semibold"
            >
              <option value="GOOGLE">Google</option>
              <option value="FACEBOOK">Facebook</option>
              <option value="X">X (Twitter)</option>
            </select>
            <input
              type="text"
              value={socialId}
              onChange={(e) => setSocialId(e.target.value)}
              placeholder="ID Akun Eksternal (opsional, otomatis jika kosong)"
              className="flex-1 min-w-[220px] px-3.5 py-2 text-xs border border-slate-200 rounded-xl"
            />
            <button
              type="button"
              onClick={() => linkSocialMutation.mutate()}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
            >
              Tautkan Akun
            </button>
          </div>

          <div className="space-y-2">
            {identities.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada akun sosial yang ditautkan.</p>
            ) : (
              identities.map((idn) => (
                <div
                  key={idn.id}
                  className="p-3 rounded-xl border border-slate-200 flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-extrabold text-[#0A1128]">{idn.provider}</span>
                    <span className="text-slate-500 ml-2">({idn.providerEmail || idn.providerUserId})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => unlinkSocialMutation.mutate(idn.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-semibold hover:bg-rose-100"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Lepas
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'privacy' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="saas-card rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-extrabold text-[#0A1128] flex items-center gap-2">
              <Globe className="w-4 h-4 text-emerald-600" />
              Bahasa Antarmuka (Tersimpan di Basis Data)
            </h2>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleChangeLocale('id')}
                className={`px-4 py-2 rounded-xl text-xs font-bold ${
                  locale === 'id' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                Bahasa Indonesia (ID)
              </button>
              <button
                type="button"
                onClick={() => handleChangeLocale('en')}
                className={`px-4 py-2 rounded-xl text-xs font-bold ${
                  locale === 'en' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                English (EN)
              </button>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-2">
              <h3 className="text-xs font-bold text-[#0A1128] flex items-center gap-1.5">
                <Bell className="w-3.5 h-3.5 text-emerald-600" /> Portabilitas Data Pribadi
              </h3>
              <p className="text-xs text-slate-500">
                Unduh seluruh salinan data pribadi, riwayat login, reservasi, dan komentar Anda dalam format JSON terstruktur.
              </p>
              <button
                type="button"
                onClick={handleExportPersonalData}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0A1128] hover:bg-[#162242] text-white text-xs font-bold"
              >
                <Download className="w-4 h-4 text-emerald-400" />
                Unduh Data Pribadi (JSON)
              </button>
            </div>
          </div>

          <div className="saas-card rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-extrabold text-rose-800 flex items-center gap-2">
              <UserX className="w-4 h-4 text-rose-600" />
              Permintaan Hak Hapus / Anonimisasi Data Pribadi
            </h2>
            <p className="text-xs text-slate-600">
              Sesuai kebijakan privasi data, Anda dapat mengajukan penghapusan/anonimisasi data pribadi. Laporan operasional tetap terjaga keutuhannya.
            </p>
            <textarea
              rows={3}
              value={deleteReason}
              onChange={(e) => setDeleteReason(e.target.value)}
              placeholder="Tuliskan alasan pengajuan penghapusan data..."
              className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl"
            />
            <button
              type="button"
              onClick={handleDeleteRequest}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
            >
              <CheckCircle2 className="w-4 h-4" />
              Ajukan Penghapusan Data Pribadi
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
