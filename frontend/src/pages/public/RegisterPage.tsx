import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Building2,
  Bus,
  Check,
  CheckCircle2,
  ChevronDown,
  Edit3,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Lock,
  Mail,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';
import { api, getApiErrorMessage } from '../../services/api';
import { getRoleHomePath } from '../../utils/format';
import { BusIllustration } from '../../components/ui/BusIllustration';

interface TenantOption {
  id: number;
  code: string;
  name: string;
  studyProgram?: {
    id: number;
    name: string;
    degreeLevel: string;
    department?: {
      id: number;
      name: string;
    };
  };
}

interface DepartmentOption {
  id: number;
  code: string;
  name: string;
}

export function RegisterPage() {
  const { registerUser } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [nipNim, setNipNim] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Mode Pilihan Program Studi
  const [isManualInput, setIsManualInput] = useState(false);

  // Mode 1: Pilih / Ketik Cari dari list yang ada
  const [selectedTenant, setSelectedTenant] = useState<TenantOption | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);

  // Mode 2: Ketik Manual Nama Prodi Baru
  const [manualProdiName, setManualProdiName] = useState('');
  const [degreeLevel, setDegreeLevel] = useState('D4');
  const [departmentId, setDepartmentId] = useState<number>(1);

  const { data: responseData, isLoading: loadingTenants } = useQuery({
    queryKey: ['public-tenants'],
    queryFn: async () => {
      const res = await api.get('/auth/tenants');
      return {
        tenants: (res.data.data || []) as TenantOption[],
        departments: (res.data.meta?.departments || [
          { id: 1, code: 'JTI', name: 'Jurusan Teknologi Informasi' },
          { id: 2, code: 'JBTP', name: 'Jurusan Budidaya Tanaman Pangan' },
          { id: 3, code: 'JEB', name: 'Jurusan Ekonomi dan Bisnis' },
          { id: 4, code: 'JTP', name: 'Jurusan Teknologi Pertanian' },
        ]) as DepartmentOption[],
      };
    },
  });

  const tenants = responseData?.tenants || [];
  const departments = responseData?.departments || [];

  const filteredTenants = useMemo(() => {
    if (!searchQuery.trim()) return tenants;
    const q = searchQuery.toLowerCase();
    return tenants.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        (t.studyProgram?.department?.name || '').toLowerCase().includes(q)
    );
  }, [tenants, searchQuery]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isManualInput && !selectedTenant) {
      toast.error('Silakan ketik atau pilih Program Studi Anda');
      return;
    }

    if (isManualInput && (!manualProdiName.trim() || manualProdiName.trim().length < 3)) {
      toast.error('Nama Program Studi minimal 3 karakter');
      return;
    }

    if (password.length < 8) {
      toast.error('Kata sandi minimal 8 karakter');
      return;
    }
    if (password !== confirmPassword) {
      toast.error('Konfirmasi kata sandi tidak cocok');
      return;
    }

    setSubmitting(true);
    try {
      const user = await registerUser({
        fullName,
        email,
        nipNim,
        phone,
        password,
        isNewTenant: isManualInput,
        tenantId: isManualInput ? null : selectedTenant?.id,
        newStudyProgramName: isManualInput ? manualProdiName.trim() : null,
        degreeLevel: isManualInput ? degreeLevel : null,
        departmentId: isManualInput ? Number(departmentId) : null,
      });
      toast.success(`Pendaftaran berhasil! Selamat datang, ${user.fullName}`);
      navigate(getRoleHomePath(user.role), { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Pendaftaran akun gagal'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-[#F4F7FA] bg-grid-slate">
      <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 saas-card rounded-3xl shadow-2xl overflow-hidden">
        {/* Form Panel (White) */}
        <div className="lg:col-span-7 p-8 sm:p-12 bg-white flex flex-col justify-center">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white flex items-center justify-center shadow-md shadow-emerald-600/20">
              <Bus className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#0A1128]">
                Daftar Akun Program Studi
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Registrasi pengelola tenant prodi untuk reservasi bus Politeknik Negeri Lampung
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#0A1128] mb-1">
                  Nama Lengkap & Gelar *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Contoh: Dr. Budi Santoso, S.Kom., M.T."
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition"
                  />
                </div>
              </div>

              {/* BAGIAN PROGRAM STUDI - DAPAT DIKETIK MAUPUN DILIHAT LISTNYA */}
              <div className="sm:col-span-2 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-[#0A1128]">
                    {isManualInput ? 'Ketik Nama Program Studi Baru *' : 'Ketik / Cari Program Studi Anda *'}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setIsManualInput(!isManualInput);
                      setDropdownOpen(false);
                    }}
                    className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 hover:underline flex items-center gap-1"
                  >
                    <Edit3 className="w-3 h-3" />
                    {isManualInput
                      ? 'Pilih dari daftar prodi yang ada'
                      : 'Prodi belum ada? Ketik manual di sini'}
                  </button>
                </div>

                {!isManualInput ? (
                  /* MODE 1: SEARCHABLE INPUT (BISA MENGETIK NAMA PRODI UNTUK FILTER) */
                  <div className="relative">
                    <div className="relative">
                      <Search className="w-4 h-4 text-emerald-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={selectedTenant ? selectedTenant.name : searchQuery}
                        onChange={(e) => {
                          setSelectedTenant(null);
                          setSearchQuery(e.target.value);
                          setDropdownOpen(true);
                        }}
                        onFocus={() => setDropdownOpen(true)}
                        placeholder="Ketik nama prodi Anda (misal: TRPL, Hortikultura, Agribisnis)..."
                        className="w-full pl-10 pr-10 py-2.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition font-medium text-slate-900"
                      />
                      {selectedTenant ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTenant(null);
                            setSearchQuery('');
                          }}
                          className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setDropdownOpen(!dropdownOpen)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
                        >
                          <ChevronDown className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {/* Popover List Hasil Pencarian */}
                    {dropdownOpen && (
                      <div className="absolute z-30 left-0 right-0 mt-1 max-h-56 overflow-y-auto bg-white rounded-2xl border border-slate-200 shadow-xl p-1.5 space-y-1 animate-fadeIn">
                        {loadingTenants ? (
                          <p className="p-3 text-xs text-slate-400 text-center">Memuat data prodi...</p>
                        ) : filteredTenants.length === 0 ? (
                          <div className="p-3 text-center space-y-2">
                            <p className="text-xs text-slate-500">
                              Program studi <strong>"{searchQuery}"</strong> tidak ditemukan.
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                setManualProdiName(searchQuery);
                                setIsManualInput(true);
                                setDropdownOpen(false);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 text-xs font-bold hover:bg-emerald-100"
                            >
                              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                              Ketik manual sebagai Program Studi baru
                            </button>
                          </div>
                        ) : (
                          filteredTenants.map((t) => {
                            const isSelected = selectedTenant?.id === t.id;
                            return (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => {
                                  setSelectedTenant(t);
                                  setSearchQuery(t.name);
                                  setDropdownOpen(false);
                                }}
                                className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs flex items-center justify-between transition ${
                                  isSelected
                                    ? 'bg-emerald-50 text-emerald-900 font-bold'
                                    : 'hover:bg-slate-50 text-slate-800'
                                }`}
                              >
                                <div>
                                  <p className="font-semibold text-slate-900">{t.name}</p>
                                  <p className="text-[11px] text-slate-500">
                                    {t.studyProgram?.department?.name || 'Politeknik Negeri Lampung'}
                                  </p>
                                </div>
                                {isSelected && <Check className="w-4 h-4 text-emerald-600" />}
                              </button>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  /* MODE 2: INPUT KETIK MANUAL PRODI BARU */
                  <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 space-y-3 animate-fadeIn">
                    <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                      <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Ketik nama Program Studi baru yang belum ada di sistem:</span>
                    </div>

                    <div>
                      <input
                        type="text"
                        required={isManualInput}
                        value={manualProdiName}
                        onChange={(e) => setManualProdiName(e.target.value)}
                        placeholder="Contoh: D4 Pengelolaan Konvensi dan Acara / D3 Akuntansi"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-emerald-300 rounded-xl focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 font-medium"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Jenjang Pendidikan
                        </label>
                        <select
                          value={degreeLevel}
                          onChange={(e) => setDegreeLevel(e.target.value)}
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                        >
                          <option value="D4">D4 (Sarjana Terapan)</option>
                          <option value="D3">D3 (Diploma Tiga)</option>
                          <option value="S2">Magister Terapan (S2)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Jurusan Polinela
                        </label>
                        <select
                          value={departmentId}
                          onChange={(e) => setDepartmentId(Number(e.target.value))}
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                        >
                          {departments.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0A1128] mb-1">
                  NIP / NIDN / NIM *
                </label>
                <input
                  type="text"
                  required
                  value={nipNim}
                  onChange={(e) => setNipNim(e.target.value)}
                  placeholder="Nomor identitas institusi"
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0A1128] mb-1">
                  Nomor Telepon / WhatsApp *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0812xxxxxxxx"
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#0A1128] mb-1">
                  Alamat Email Institusi *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@polinela.ac.id"
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0A1128] mb-1">Kata Sandi *</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 8 karakter"
                    className="w-full pl-10 pr-11 py-2.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0A1128] mb-1">
                  Ulangi Kata Sandi *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi kata sandi"
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-md shadow-emerald-600/25 flex items-center justify-center gap-2 transition disabled:opacity-60 mt-2"
            >
              {submitting ? 'Mendaftarkan Akun...' : 'Daftar Sebagai Admin Prodi'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Sudah memiliki akun?</span>
            <Link to="/login" className="font-bold text-emerald-700 hover:text-emerald-800 hover:underline">
              Masuk ke Sistem &rarr;
            </Link>
          </div>
        </div>

        {/* Right Info & Bus Showcase Panel (Dark Navy) */}
        <div className="lg:col-span-5 bg-[#0A1128] text-white p-8 flex flex-col justify-between bg-grid-dark space-y-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full emerald-pill text-[11px] font-bold uppercase tracking-wider mb-4">
              <ShieldCheck className="w-3.5 h-3.5" />
              Portal Multi-Tenant Polinela
            </div>

            <h2 className="text-xl font-extrabold text-white leading-snug mb-3">
              Fasilitas Transportasi Resmi untuk Program Studi
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed mb-6">
              Daftarkan akun program studi Anda untuk mengajukan armada bus kampus Polinela dengan jadwal terpusat dan anti-bentrok.
            </p>

            {/* Visual Bus Kampus */}
            <div className="p-3 rounded-2xl bg-[#111C38]/90 border border-emerald-500/30 shadow-xl mb-6">
              <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 block mb-2 px-1">
                Armada Bus Kampus Polinela
              </span>
              <BusIllustration
                variant="card"
                code="BUS-01"
                name="Bus Polinela Eksekutif 01"
                plateNumber="BE 7011 PZ"
                capacity={45}
                className="border-white/10"
              />
            </div>

            {/* Benefit Bullets */}
            <div className="space-y-3">
              {[
                'Isolasi data peserta & surat permohonan aman khusus prodi Anda.',
                'Deteksi ketersediaan armada bus & bebas bentrok secara real-time.',
                'Unduh bukti konfirmasi reservasi dan persetujuan pengelola.',
              ].map((text, idx) => (
                <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{text}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 text-xs text-slate-400 flex items-center justify-between">
            <span>Butuh bantuan akun?</span>
            <Link to="/panduan" className="text-emerald-400 font-semibold hover:underline">
              Panduan Sistem
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
