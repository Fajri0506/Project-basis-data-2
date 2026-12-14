import React from 'react';
import {
  Bell,
  Bus,
  CalendarDays,
  ClipboardCheck,
  FileSpreadsheet,
  Lock,
  ShieldAlert,
  Users,
} from 'lucide-react';

export function FeaturesPage() {
  const features = [
    {
      icon: Lock,
      title: 'Arsitektur Multi-Tenant Terisolasi',
      desc: 'Onboarding tenant program studi oleh Super Admin, aktivasi/nonaktivasi tenant, serta isolasi penuh data pengajuan dan peserta.',
    },
    {
      icon: ShieldAlert,
      title: 'Validasi Konflik Jadwal & Row Locking',
      desc: 'Menggunakan aturan irisan interval setengah terbuka dengan buffer waktu dan penguncian baris InnoDB (SELECT ... FOR UPDATE).',
    },
    {
      icon: CalendarDays,
      title: 'Kalender Interaktif Multi-View',
      desc: 'Tampilan Bulanan, Mingguan, dan Harian dengan kode warna status serta masking privasi untuk jadwal milik tenant lain.',
    },
    {
      icon: Bus,
      title: 'Manajemen Armada & Status Dinamis',
      desc: 'Pemantauan status bus aktif, perawatan, atau sedang digunakan secara real-time berdasarkan jadwal perjalanan yang berlangsung.',
    },
    {
      icon: ClipboardCheck,
      title: 'Alur Sopir & Checklist Kendaraan',
      desc: 'Sopir mengonfirmasi kesiapan, mengisi checklist keselamatan kendaraan, mencatat odometer awal/akhir, dan melaporkan kendala.',
    },
    {
      icon: Bell,
      title: 'Notifikasi & Audit Log Tersimpan',
      desc: 'Setiap pengajuan, persetujuan, penolakan, penugasan, dan penyelesaian trip tercatat di notifikasi dan audit log database.',
    },
    {
      icon: Users,
      title: 'Manajemen Peserta Field Trip',
      desc: 'Admin Program Studi dapat mendata mahasiswa, dosen pembimbing, dan teknisi peserta pada setiap reservasi.',
    },
    {
      icon: FileSpreadsheet,
      title: 'Ekspor Bukti Reservasi & Laporan',
      desc: 'Unduh bukti reservasi PDF resmi dan ekspor rekapitulasi reservasi maupun penggunaan armada ke PDF dan Excel.',
    },
  ];

  return (
    <div className="bg-[#F4F7FA] bg-grid-slate min-h-[calc(100vh-4rem)] py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mb-10">
          <span className="inline-block px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold uppercase tracking-wider">
            Kapabilitas Sistem
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0A1128] mt-3 tracking-tight">
            Fitur Lengkap BusTrip Polinela
          </h1>
          <p className="text-slate-600 mt-2">
            Dirancang untuk memastikan operasional transportasi akademik berjalan tertib, aman, dan
            terdokumentasi.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all"
              >
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-100 text-emerald-700 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">{f.title}</h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
