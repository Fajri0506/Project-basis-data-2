import React, { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { ArrowRight, Bus, MapPin, Menu, PhoneCall, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { getRoleHomePath } from '../utils/format';
import { BrandLogo } from '../components/ui/BrandLogo';

export function PublicLayout() {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  const navItems = [
    { to: '/', label: 'Beranda' },
    { to: '/tentang', label: 'Tentang Sistem' },
    { to: '/fitur', label: 'Fitur' },
    { to: '/panduan', label: 'Panduan Reservasi' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FC]">
      <header className="sticky top-0 z-40 glass-panel border-b border-[#0054A6]/15 shadow-[0_4px_24px_-12px_rgba(6,21,46,0.1)]">
        {/* Polinela Institutional Royal Blue & Gold Crest Top Strip */}
        <div className="h-1 w-full bg-gradient-to-r from-[#06152E] via-[#0054A6] via-55% to-[#F5B301]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[68px] flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3.5 group">
            <BrandLogo size="md" variant="light" />
            <div>
              <span className="text-[16px] font-extrabold tracking-tight text-[#06152E] block leading-none">
                BusTrip Polinela
              </span>
              <span className="text-[11px] font-bold text-[#0054A6] tracking-wide">
                Politeknik Negeri Lampung
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1 bg-slate-100/80 p-1.5 rounded-2xl border border-slate-200/80 shadow-inner">
            {navItems.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    active
                      ? 'bg-white text-[#0A1128] shadow-sm ring-1 ring-slate-900/5'
                      : 'text-slate-600 hover:text-[#0A1128]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            {user ? (
              <Link
                to={getRoleHomePath(user.role)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-md shadow-emerald-600/25 transition-all"
              >
                Buka Dashboard
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-white border border-slate-200/90 hover:border-emerald-300 hover:bg-emerald-50/50 text-[#0A1128] text-xs font-bold shadow-sm transition-all"
                >
                  Daftar Prodi
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-gradient-to-r from-[#0054A6] to-[#00356B] hover:from-[#0A6ED1] hover:to-[#004285] text-white text-xs font-bold shadow-md shadow-[#0054A6]/25 transition-all"
                >
                  Masuk
                  <ArrowRight className="w-3.5 h-3.5 text-amber-300" />
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="md:hidden p-2 rounded-xl text-[#0A1128] hover:bg-slate-100"
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {menuOpen && (
          <div className="md:hidden border-t border-slate-100 bg-white px-4 py-3 space-y-1">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMenuOpen(false)}
                className="block px-3 py-2 rounded-xl text-sm font-medium text-[#0A1128] hover:bg-emerald-50 hover:text-emerald-700"
              >
                {item.label}
              </Link>
            ))}
            {user ? (
              <Link
                to={getRoleHomePath(user.role)}
                onClick={() => setMenuOpen(false)}
                className="block mt-2 text-center px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold"
              >
                Buka Dashboard
              </Link>
            ) : (
              <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-slate-100">
                <Link
                  to="/register"
                  onClick={() => setMenuOpen(false)}
                  className="text-center px-3 py-2 rounded-xl border border-emerald-600/30 text-emerald-700 text-sm font-semibold hover:bg-emerald-50"
                >
                  Daftar
                </Link>
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="text-center px-3 py-2 rounded-xl bg-[#0A1128] text-white text-sm font-semibold hover:bg-[#162242]"
                >
                  Masuk
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-gradient-to-b from-[#06152E] to-[#040E20] text-slate-300 border-t-2 border-amber-400/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center gap-3.5 text-white mb-3">
              <BrandLogo size="md" variant="dark" />
              <div>
                <span className="font-extrabold text-base tracking-tight block leading-tight">
                  BusTrip Polinela
                </span>
                <span className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
                  Politeknik Negeri Lampung
                </span>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-slate-300/80">
              Sistem Informasi Reservasi Bus untuk Kegiatan Field Trip Program Studi Berbasis Web
              dengan Arsitektur Multi-Tenant di Politeknik Negeri Lampung.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 px-3 py-1 rounded-full emerald-pill text-[11px] font-semibold">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
              Sistem Operasional Aktif
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white mb-3">Navigasi Portal</h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li>
                <Link to="/tentang" className="hover:text-emerald-400 transition">
                  Tentang Aplikasi
                </Link>
              </li>
              <li>
                <Link to="/fitur" className="hover:text-emerald-400 transition">
                  Fitur Utama & Validasi Jadwal
                </Link>
              </li>
              <li>
                <Link to="/panduan" className="hover:text-emerald-400 transition">
                  Panduan Reservasi
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-emerald-400 transition">
                  Masuk Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white mb-3">Unit Transportasi Kampus</h4>
            <div className="space-y-2 text-xs text-slate-400">
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                Jl. Soekarno Hatta No. 10, Rajabasa, Bandar Lampung 35144
              </p>
              <p className="flex items-center gap-2">
                <PhoneCall className="w-4 h-4 text-emerald-400 shrink-0" />
                Layanan Operasional: Senin – Minggu, 06.00 – 21.00 WIB
              </p>
            </div>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs text-slate-500">
          &copy; {new Date().getFullYear()} BusTrip Polinela — Politeknik Negeri Lampung
        </div>
      </footer>
    </div>
  );
}
