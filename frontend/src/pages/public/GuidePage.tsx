import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export function GuidePage() {
  const steps = [
    {
      num: '01',
      title: 'Cek Kalender Ketersediaan Bus',
      desc: 'Admin Program Studi login ke portal dan membuka Kalender Bus untuk melihat slot armada yang masih tersedia pada tanggal kegiatan.',
    },
    {
      num: '02',
      title: 'Ajukan Formulir Reservasi & Unggah Surat PDF',
      desc: 'Isi nama kegiatan, jenis kegiatan, PIC, tujuan, jadwal keberangkatan & estimasi kepulangan, jumlah peserta, serta unggah surat permohonan PDF.',
    },
    {
      num: '03',
      title: 'Verifikasi & Penetapan Armada oleh Pengelola',
      desc: 'Pengelola Transportasi memeriksa pengajuan. Jika disetujui, pengelola menetapkan 1 atau lebih bus beserta sopir dengan validasi anti-bentrok transaksi database.',
    },
    {
      num: '04',
      title: 'Unduh Bukti Reservasi & Lengkapi Peserta',
      desc: 'Admin Program Studi mengunduh Bukti Reservasi PDF dan melengkapi daftar peserta mahasiswa/dosen sebelum keberangkatan.',
    },
    {
      num: '05',
      title: 'Checklist Sopir & Monitoring Perjalanan',
      desc: 'Sopir mengonfirmasi kesiapan, mengisi checklist pra-perjalanan, mencatat KM awal saat berangkat, dan mencatat KM akhir setelah selesai.',
    },
  ];

  return (
    <div className="bg-[#F4F7FA] bg-grid-slate min-h-[calc(100vh-4rem)] py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
        <div>
          <span className="inline-block px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold uppercase tracking-wider">
            Alur Operasional
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0A1128] mt-3 tracking-tight">
            Panduan Reservasi Bus Kampus
          </h1>
          <p className="text-slate-600 mt-2">
            Ikuti lima langkah standar berikut untuk melakukan pemesanan armada bus kegiatan
            akademik.
          </p>
        </div>

        <div className="space-y-4">
          {steps.map((s) => (
            <div
              key={s.num}
              className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm flex items-start gap-5 hover:border-emerald-300 transition"
            >
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white font-extrabold text-sm flex items-center justify-center shrink-0 shadow-md shadow-emerald-600/20">
                {s.num}
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">{s.title}</h3>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-[#0A1128] text-white rounded-3xl p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl">
          <div>
            <h3 className="font-bold text-lg">Siap Mengajukan Reservasi?</h3>
            <p className="text-xs text-slate-400 mt-1">
              Masuk ke portal menggunakan akun program studi atau peran operasional Anda.
            </p>
          </div>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-[#0A1128] text-sm font-extrabold shrink-0 transition"
          >
            Login Sekarang
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
