import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Bus, Eye, EyeOff, KeyRound, Lock, Mail, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';
import { api, getApiErrorMessage } from '../../services/api';
import { getRoleHomePath } from '../../utils/format';
import { BusIllustration } from '../../components/ui/BusIllustration';
import { BrandLogo } from '../../components/ui/BrandLogo';

const QUICK_ACCOUNTS = [
  { label: 'Super Admin', email: 'superadmin@polinela.ac.id', role: 'Administrator Global' },
  { label: 'Pengelola Transportasi', email: 'transport@polinela.ac.id', role: 'Unit Transportasi' },
  { label: 'Admin Prodi D4 TRPL', email: 'admin.trpl@polinela.ac.id', role: 'Tenant D4 TRPL' },
  { label: 'Admin Prodi D3 Horti', email: 'admin.horti@polinela.ac.id', role: 'Tenant D3 Hortikultura' },
  { label: 'Admin Prodi D4 Agribisnis', email: 'admin.agribisnis@polinela.ac.id', role: 'Tenant D4 Agribisnis' },
  { label: 'Sopir Bus 1', email: 'sopir1@polinela.ac.id', role: 'Hendra Wijaya' },
];

export function LoginPage() {
  const { login, refreshMe } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authToolMode, setAuthToolMode] = useState<'none' | 'forgot' | 'magic'>('none');
  const [toolEmail, setToolEmail] = useState('');
  const [toolToken, setToolToken] = useState('');
  const [toolNewPass, setToolNewPass] = useState('');

  const handleSocialLogin = async (provider: 'GOOGLE' | 'FACEBOOK' | 'X') => {
    setSubmitting(true);
    try {
      const res = await api.post('/auth/social/login', {
        provider,
        providerUserId: `demo-${provider.toLowerCase()}-polinela`,
        email: `mahasiswa.${provider.toLowerCase()}@polinela.ac.id`,
        fullName: `Pengguna ${provider} Polinela`,
      });
      await refreshMe();
      toast.success(res.data.message);
      navigate(getRoleHomePath(res.data.data.user.role), { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, `Login ${provider} gagal`));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestToken = async () => {
    try {
      const endpoint = authToolMode === 'forgot' ? '/auth/forgot-password' : '/auth/magic-link/request';
      const res = await api.post(endpoint, { email: toolEmail });
      const preview = res.data.data?.devTokenPreview || res.data.data?.devMagicToken;
      if (preview) setToolToken(preview);
      toast.success(res.data.message);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleConfirmTool = async () => {
    try {
      if (authToolMode === 'forgot') {
        const res = await api.post('/auth/reset-password', { token: toolToken, newPassword: toolNewPass });
        toast.success(res.data.message);
        setAuthToolMode('none');
      } else {
        const res = await api.post('/auth/magic-link/verify', { token: toolToken });
        await refreshMe();
        toast.success(res.data.message);
        navigate(getRoleHomePath(res.data.data.user.role), { replace: true });
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const performLogin = async (targetEmail: string, targetPassword: string) => {
    setSubmitting(true);
    try {
      const user = await login(targetEmail, targetPassword);
      toast.success(`Selamat datang, ${user.fullName}`);
      navigate(getRoleHomePath(user.role), { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Login gagal'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLogin(email, password);
  };

  const fillAccount = (targetEmail: string) => {
    setEmail(targetEmail);
    setPassword('Password123!');
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-[#F4F7FA] bg-grid-slate">
      <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 saas-card rounded-3xl shadow-2xl overflow-hidden">
        {/* Crisp White Form Panel */}
        <div className="lg:col-span-7 p-8 sm:p-12 bg-white flex flex-col justify-center">
          <div className="flex items-center gap-4 mb-7">
            <BrandLogo size="lg" variant="light" />
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#06152E]">
                Masuk ke BusTrip Polinela
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Portal resmi reservasi bus program studi Politeknik Negeri Lampung
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#0A1128] mb-1.5">
                Alamat Email Institusi
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@polinela.ac.id"
                  className="w-full pl-10 pr-4 py-3 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0A1128] mb-1.5">Kata Sandi</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="w-full pl-10 pr-11 py-3 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0A1128]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-md shadow-emerald-600/25 flex items-center justify-center gap-2 transition disabled:opacity-60"
            >
              {submitting ? 'Memverifikasi Sesi...' : 'Masuk ke Dashboard'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Lupa Sandi & Magic Link (F07 & F87) */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
            <button
              type="button"
              onClick={() => setAuthToolMode(authToolMode === 'forgot' ? 'none' : 'forgot')}
              className="font-semibold text-slate-600 hover:text-emerald-700 hover:underline"
            >
              Lupa Kata Sandi?
            </button>
            <button
              type="button"
              onClick={() => setAuthToolMode(authToolMode === 'magic' ? 'none' : 'magic')}
              className="font-semibold text-emerald-700 hover:underline"
            >
              Masuk Tanpa Sandi (Tautan Sekali Pakai)
            </button>
          </div>

          {authToolMode !== 'none' && (
            <div className="mt-3 p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
              <p className="font-bold text-[#0A1128]">
                {authToolMode === 'forgot'
                  ? 'Pemulihan Kata Sandi (Token Hash Sekali Pakai)'
                  : 'Masuk Tanpa Kata Sandi (Magic Link)'}
              </p>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={toolEmail}
                  onChange={(e) => setToolEmail(e.target.value)}
                  placeholder="Masukkan email akun..."
                  className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-xl"
                />
                <button
                  type="button"
                  onClick={handleRequestToken}
                  className="px-3 py-2 rounded-xl bg-[#0A1128] text-white font-bold"
                >
                  Kirim Token
                </button>
              </div>
              {toolToken && (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={toolToken}
                    onChange={(e) => setToolToken(e.target.value)}
                    placeholder="Token sekali pakai"
                    className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-xl font-mono text-[11px]"
                  />
                  {authToolMode === 'forgot' && (
                    <input
                      type="password"
                      value={toolNewPass}
                      onChange={(e) => setToolNewPass(e.target.value)}
                      placeholder="Kata sandi baru (min. 8 karakter, huruf+angka)"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                    />
                  )}
                  <button
                    type="button"
                    onClick={handleConfirmTool}
                    className="w-full py-2 rounded-xl bg-emerald-600 text-white font-bold"
                  >
                    {authToolMode === 'forgot' ? 'Simpan Kata Sandi Baru' : 'Verifikasi & Masuk'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Login Sosial OAuth (Google, Facebook, X — F82–F84) */}
          <div className="mt-5">
            <div className="relative flex items-center justify-center mb-3">
              <div className="border-t border-slate-200 w-full" />
              <span className="bg-white px-3 text-[11px] text-slate-400 font-semibold whitespace-nowrap">
                Atau masuk dengan akun sosial
              </span>
              <div className="border-t border-slate-200 w-full" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(['GOOGLE', 'FACEBOOK', 'X'] as const).map((prov) => (
                <button
                  key={prov}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSocialLogin(prov)}
                  className="py-2 px-3 rounded-xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 text-xs font-bold text-[#0A1128] transition"
                >
                  {prov === 'GOOGLE' ? 'Google' : prov === 'FACEBOOK' ? 'Facebook' : 'X'}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs">
            <span className="text-slate-600">Belum memiliki akun Program Studi?</span>
            <Link
              to="/register"
              className="font-bold text-emerald-700 hover:text-emerald-800 hover:underline"
            >
              Daftar Sekarang &rarr;
            </Link>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Sesi dilindungi JWT HTTP-only Cookie, proteksi CSRF, dan isolasi tenant.</span>
          </div>
        </div>

        {/* Polinela Royal Navy & Gold Quick Access Panel */}
        <div className="lg:col-span-5 polinela-panel-dark text-white p-6 sm:p-8 flex flex-col justify-between space-y-6 border-l border-amber-400/20">
          <div>
            {/* Visual Bus Kampus Polinela Showcase */}
            <div className="mb-6 p-3 rounded-2xl bg-[#071B3B]/90 border border-amber-400/30 shadow-xl backdrop-blur-sm">
              <div className="flex items-center justify-between mb-2 px-1">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-amber-300">
                  Armada Resmi Polinela
                </span>
                <span className="text-[10px] text-slate-200 font-semibold">Mercedes-Benz OH 1526</span>
              </div>
              <BusIllustration
                variant="card"
                code="BUS-01"
                name="Bus Polinela Eksekutif 01"
                plateNumber="BE 7011 PZ"
                capacity={45}
                className="border-white/10"
              />
              <p className="text-[10px] text-slate-200 text-center mt-2">
                Politeknik Negeri Lampung &bull; Siap Operasional Field Trip
              </p>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full emerald-pill text-[11px] font-bold uppercase tracking-wider mb-2">
              <KeyRound className="w-3.5 h-3.5" />
              Akses Cepat Role Sistem
            </div>
            <p className="text-xs text-slate-300 mb-4 leading-relaxed">
              Pilih peran untuk mengisi kredensial otomatis, atau klik{' '}
              <strong className="text-amber-300">Masuk</strong> untuk langsung membuka dashboard.
            </p>

            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {QUICK_ACCOUNTS.map((acc) => (
                <div
                  key={acc.email}
                  className="p-2.5 rounded-xl bg-[#071B3B]/90 hover:bg-[#0B2552] border border-white/10 hover:border-amber-400/45 transition flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => fillAccount(acc.email)}
                    className="text-left min-w-0 flex-1"
                  >
                    <p className="text-xs font-bold text-white truncate">{acc.label}</p>
                    <p className="text-[10px] text-slate-300/80 truncate">
                      {acc.email} &bull; {acc.role}
                    </p>
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => performLogin(acc.email, 'Password123!')}
                    className="px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#06152E] text-xs font-extrabold shrink-0 shadow transition"
                  >
                    Masuk
                  </button>
                </div>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-slate-300 pt-2 border-t border-white/10">
            Kata sandi bawaan: <code className="text-amber-300 font-semibold">Password123!</code>
          </p>
        </div>
      </div>
    </div>
  );
}
