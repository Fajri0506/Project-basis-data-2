import React from 'react';
import { Building2, Database, ShieldCheck } from 'lucide-react';

export function AboutPage() {
  return (
    <div className="bg-[#F4F7FA] bg-grid-slate min-h-[calc(100vh-4rem)] py-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-10">
        <div className="saas-card rounded-3xl p-8 sm:p-10">
          <span className="inline-block px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold uppercase tracking-wider">
            Tentang Sistem
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0A1128] mt-3 tracking-tight">
            Sistem Informasi Reservasi Bus Kegiatan Field Trip Program Studi
          </h1>
          <p className="text-slate-600 mt-4 leading-relaxed text-base">
            <strong>BusTrip Polinela</strong> dibangun untuk mendigitalisasi seluruh proses
            peminjaman bus kampus Politeknik Negeri Lampung—mulai dari pengecekan ketersediaan
            armada, pengajuan kegiatan akademik program studi, verifikasi dan penetapan bus &
            sopir tanpa bentrok jadwal, hingga pelaporan perjalanan terpusat.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: Database,
              title: 'Shared Database, Shared Schema',
              desc: 'Seluruh program studi menggunakan satu basis data MySQL terintegrasi dengan pemisahan akses berbasis kolom tenant_id.',
            },
            {
              icon: ShieldCheck,
              title: 'Keamanan & Isolasi Backend',
              desc: 'Token JWT dalam HTTP-only cookie, proteksi CSRF, serta validasi kepemilikan tenant pada setiap endpoint REST API.',
            },
            {
              icon: Building2,
              title: 'Shared Resource Armada',
              desc: 'Armada bus kampus dan sopir dikelola terpusat sebagai sumber daya bersama yang dapat dipesan oleh semua tenant.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-white rounded-3xl border border-slate-200/80 p-7 shadow-sm hover:shadow-md transition"
              >
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">{item.title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
