import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Bus,
  CalendarCheck,
  CheckCircle2,
  FileBarChart,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { api } from '../../services/api';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { BusIllustration } from '../../components/ui/BusIllustration';

interface PublicFleetBus {
  id: number;
  code: string;
  plateNumber: string;
  name: string;
  brandModel: string;
  capacity: number;
  year: number;
  operationalStatus: string;
  photoUrl?: string | null;
  facilities?: string[] | null;
}

export function LandingPage() {
  const { data } = useQuery({
    queryKey: ['public-overview'],
    queryFn: async () => {
      const res = await api.get('/public/overview');
      return res.data.data as {
        stats: { activeTenants: number; totalBuses: number; completedTrips: number };
        fleet: PublicFleetBus[];
      };
    },
  });

  return (
    <div>
      {/* Polinela Institutional Royal Blue & Golden Crest Hero */}
      <section className="relative overflow-hidden polinela-hero-bg text-white py-20 lg:py-28 border-b-2 border-amber-400/60">
        <div className="pointer-events-none absolute -top-32 left-1/4 w-[580px] h-[580px] rounded-full bg-[#0A6ED1]/25 blur-[140px]" />
        <div className="pointer-events-none absolute -bottom-28 right-1/5 w-[460px] h-[460px] rounded-full bg-amber-400/15 blur-[130px]" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2.5 pl-2 pr-4 py-1.5 rounded-full emerald-pill text-xs font-bold mb-6">
              <img
                src="/logo-bustrip-polinela.png"
                alt="Logo BusTrip Polinela"
                className="w-6 h-6 object-contain drop-shadow"
              />
              Sistem Multi-Tenant Resmi Politeknik Negeri Lampung
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1] text-white drop-shadow-sm">
              Reservasi Bus Kampus{' '}
              <span className="bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 bg-clip-text text-transparent">
                Cepat, Aman & Terjadwal
              </span>
            </h1>

            <p className="mt-6 text-slate-100 text-base sm:text-lg leading-relaxed max-w-2xl">
              Platform SaaS terpusat untuk pemesanan armada bus kegiatan field trip, kunjungan
              industri, dan praktik lapangan program studi di Politeknik Negeri Lampung dengan
              penguncian jadwal otomatis berbasis transaksi database.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to="/login"
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-2xl polinela-gold-btn font-extrabold text-sm transition-all"
              >
                Masuk Portal Reservasi
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-[#06152E]/65 hover:bg-[#06152E]/85 border border-white/35 text-white font-bold text-sm backdrop-blur-md shadow-md transition-all"
              >
                Daftarkan Program Studi
              </Link>
            </div>

            {data?.stats && (
              <div className="mt-10 grid grid-cols-3 gap-4 max-w-lg">
                {[
                  { value: data.stats.activeTenants, label: 'Prodi Tenant Aktif', accent: true },
                  { value: data.stats.totalBuses, label: 'Armada Bus Kampus', accent: false },
                  { value: data.stats.completedTrips, label: 'Perjalanan Tuntas', accent: true },
                ].map((st) => (
                  <div
                    key={st.label}
                    className="p-4 rounded-2xl bg-[#061A3A]/85 border border-amber-400/20 backdrop-blur shadow-lg"
                  >
                    <p
                      className={`text-2xl sm:text-3xl font-extrabold ${
                        st.accent ? 'text-amber-300' : 'text-white'
                      }`}
                    >
                      {st.value}
                    </p>
                    <p className="text-[11px] font-medium text-slate-300 mt-1">{st.label}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-6">
            {/* Visual Bus Kampus Polinela Hero Showcase */}
            <BusIllustration
              variant="hero"
              code="BUS-01"
              name="Bus Polinela Eksekutif 01"
              plateNumber="BE 7011 PZ"
              capacity={45}
            />

            <div className="rounded-3xl bg-[#071B3B]/90 border border-amber-400/25 p-5 sm:p-6 shadow-2xl backdrop-blur-xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 flex items-center justify-center shadow">
                    <Layers className="w-4 h-4 text-[#06152E]" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-white">Arsitektur Terintegrasi</p>
                    <p className="text-[10px] text-slate-300">4 Role &bull; 1 Database Terisolasi</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full emerald-pill text-[10px] font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                  Validasi Jadwal Ketat
                </span>
              </div>

              <div className="space-y-2.5">
                {[
                  {
                    title: 'Isolasi Tenant Program Studi',
                    desc: 'Setiap program studi memiliki workspace terisolasi berdasarkan tenant_id.',
                    icon: Lock,
                  },
                  {
                    title: 'Validasi Konflik Jadwal Otomatis',
                    desc: 'Validasi startA < endB && endA > startB dengan lock baris InnoDB.',
                    icon: CalendarCheck,
                  },
                  {
                    title: 'Checklist Sopir & Ekspor PDF/Excel',
                    desc: 'Bukti reservasi resmi, checklist keselamatan, dan laporan utilisasi armada.',
                    icon: FileBarChart,
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="flex items-center gap-3 p-2.5 rounded-xl bg-[#06152E]/75 border border-white/[0.09]"
                    >
                      <div className="p-2 rounded-lg bg-amber-400/15 text-amber-300 shrink-0">
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-white">{item.title}</h3>
                        <p className="text-[10px] text-slate-300/80 leading-snug">{item.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Katalog Armada Live */}
      {data?.fleet && data.fleet.length > 0 && (
        <section className="py-16 bg-white border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                  Katalog Armada Live
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0A1128] mt-1">
                  Armada Bus Kampus Polinela
                </h2>
              </div>
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition"
              >
                Ajukan Pemesanan Armada
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {data.fleet.map((bus) => (
                <div
                  key={bus.id}
                  className="group saas-card saas-card-interactive rounded-3xl p-5 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-black px-2.5 py-1 rounded-lg bg-[#0A1128] text-white">
                        <Bus className="w-3.5 h-3.5 text-emerald-400" />
                        {bus.code}
                      </span>
                      <StatusBadge status={bus.operationalStatus} />
                    </div>

                    {/* Visual Bus Render */}
                    <BusIllustration
                      variant="card"
                      code={bus.code}
                      name={bus.name}
                      plateNumber={bus.plateNumber}
                      capacity={bus.capacity}
                      photoUrl={bus.photoUrl}
                    />

                    <div>
                      <h3 className="text-sm font-extrabold text-[#0A1128] group-hover:text-emerald-700 transition">
                        {bus.name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {bus.brandModel} &bull; Tahun {bus.year}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#0A1128]">
                      <span className="flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-emerald-600" />
                        {bus.capacity} Kursi Penumpang
                      </span>
                      <span className="font-mono text-slate-500 font-normal">
                        {bus.plateNumber}
                      </span>
                    </div>
                  </div>

                  {Array.isArray(bus.facilities) && bus.facilities.length > 0 && (
                    <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-1.5">
                      {bus.facilities.slice(0, 4).map((fac) => (
                        <span
                          key={fac}
                          className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-[#0A1128]/70"
                        >
                          {fac}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Bento Fitur */}
      <section className="py-16 bg-[#F4F7FA] bg-grid-slate">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0A1128]">
              Dirancang untuk Tata Kelola Transportasi Modern
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Memastikan setiap kegiatan field trip program studi berjalan terjadwal, transparan,
              dan bebas bentrok.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: CalendarCheck,
                title: 'Kalender Armada Bersama',
                desc: 'Tampilan bulanan, mingguan, dan harian real-time dengan masking privasi otomatis untuk jadwal milik tenant lain.',
              },
              {
                icon: ShieldCheck,
                title: 'Persetujuan & Multi-Armada',
                desc: 'Pengelola transportasi dapat menetapkan lebih dari satu armada beserta sopir dengan validasi kapasitas peserta otomatis.',
              },
              {
                icon: CheckCircle2,
                title: 'Dokumen PDF & Audit Trail',
                desc: 'Surat permohonan tervalidasi, bukti reservasi PDF resmi, hingga ekspor rekapitulasi PDF dan Excel terfilter.',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="saas-card rounded-3xl p-7 hover:shadow-md transition"
                >
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-500/20 flex items-center justify-center mb-5">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-extrabold text-[#0A1128]">{card.title}</h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">{card.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
