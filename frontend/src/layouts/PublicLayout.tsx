import React, { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { ArrowRight, Bus, MapPin, Menu, PhoneCall, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { getRoleHomePath } from '../utils/format';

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
    <div className="min-h-screen flex flex-col bg-[#F4F7FA]">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-[0_1px_2px_rgba(10,17,40,0.03)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white flex items-center justify-center shadow-md shadow-emerald-600/25 group-hover:scale-105 transition">
              <Bus className="w-5 h-5" />
            </div>
            <div>
              <span className="text-base font-extrabold tracking-tight text-[#0A1128] block leading-none">
                BusTrip Polinela
              </span>
              <span className="text-[11px] font-semibold text-emerald-700">
                Smart Academic Transport
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1 bg-slate-100/90 p-1 rounded-2xl border border-slate-200/70">
            {navItems.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`px-4 py-1.5 rounded-xl text-xs font-bold transition ${
                    active
                      ? 'bg-white text-emerald-700 shadow-sm'
                      : 'text-[#0A1128]/70 hover:text-[#0A1128]'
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
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition"
              >
                Buka Dashboard
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-600/30 hover:bg-emerald-50 text-emerald-700 text-xs font-bold transition"
                >
                  Daftar
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0A1128] hover:bg-[#162242] text-white text-xs font-bold shadow-sm transition"
                >
                  Masuk
                  <ArrowRight className="w-3.5 h-3.5" />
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

      <footer className="bg-[#0A1128] text-slate-300 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center gap-2.5 text-white mb-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center">
                <Bus className="w-4 h-4" />
              </div>
              <span className="font-bold text-base tracking-tight">BusTrip Polinela</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              Sistem Informasi Reservasi Bus untuk Kegiatan Field Trip Program Studi Berbasis Web
              dengan Arsitektur Multi-Tenant di Politeknik Negeri Lampung.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 px-3 py-1 rounded-full emerald-pill text-[11px] font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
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
                  Fitur Utama & Anti Bentrok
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
