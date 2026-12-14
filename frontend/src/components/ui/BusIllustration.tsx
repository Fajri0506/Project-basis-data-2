import React from 'react';

interface BusIllustrationProps {
  variant?: 'hero' | 'card' | 'compact' | 'mini';
  code?: string;
  name?: string;
  plateNumber?: string;
  capacity?: number;
  status?: string;
  photoUrl?: string | null;
  className?: string;
}

const BUS_PHOTO_MAP: Record<string, string> = {
  'BUS-01': '/images/buses/bus-01.jpg',
  'BUS-02': '/images/buses/bus-02.jpg',
  'BUS-03': '/images/buses/bus-03.jpg',
  'BUS-04': '/images/buses/bus-04.jpg',
};

const FALLBACK_BUS_PHOTOS = [
  '/images/buses/bus-01.jpg',
  '/images/buses/bus-02.jpg',
  '/images/buses/bus-03.jpg',
  '/images/buses/bus-04.jpg',
];

export function resolveBusPhotoUrl(
  code?: string,
  photoUrl?: string | null,
  capacity?: number
): string {
  if (photoUrl && photoUrl.trim().length > 0) {
    return photoUrl;
  }
  const normalized = (code || '').trim().toUpperCase();
  if (BUS_PHOTO_MAP[normalized]) {
    return BUS_PHOTO_MAP[normalized];
  }
  // Extract trailing digits for deterministic photo mapping on newly created buses
  const numMatch = normalized.match(/(\d+)$/);
  if (numMatch) {
    const idx = (Math.max(1, parseInt(numMatch[1], 10)) - 1) % FALLBACK_BUS_PHOTOS.length;
    return FALLBACK_BUS_PHOTOS[idx];
  }
  // Fallback by capacity: big bus vs medium bus
  if (capacity && capacity <= 32) {
    return '/images/buses/bus-03.jpg';
  }
  return '/images/buses/bus-01.jpg';
}

export function BusIllustration({
  variant = 'card',
  code = 'BUS-01',
  name = 'Bus Polinela Eksekutif',
  plateNumber = 'BE 7011 PZ',
  capacity = 45,
  photoUrl,
  className = '',
}: BusIllustrationProps) {
  const imageSrc = resolveBusPhotoUrl(code, photoUrl, capacity);

  if (variant === 'mini') {
    return (
      <div
        className={`relative overflow-hidden rounded-xl bg-[#0A1128] border border-slate-200/80 shadow-sm aspect-[16/10] ${className}`}
      >
        <img
          src={imageSrc}
          alt={`${code} - ${name}`}
          loading="lazy"
          className="w-full h-full object-cover object-center transition-transform duration-300 hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#0A1128]/75 to-transparent" />
        <span className="absolute bottom-1.5 left-2 px-1.5 py-0.5 rounded bg-[#0A1128]/80 backdrop-blur-sm text-[9px] font-mono font-bold text-emerald-300 border border-white/10">
          {plateNumber}
        </span>
      </div>
    );
  }

  if (variant === 'hero') {
    return (
      <div className={`relative w-full max-w-lg mx-auto select-none ${className}`}>
        {/* Emerald ambient glow */}
        <div className="absolute -inset-4 bg-gradient-to-r from-emerald-500/25 to-teal-500/15 rounded-3xl blur-2xl" />

        <div className="relative rounded-3xl bg-[#0F1B38] border border-white/15 p-3.5 shadow-2xl backdrop-blur-md overflow-hidden group">
          {/* Realistic Bus Photo Frame */}
          <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-[#0A1128]">
            <img
              src={imageSrc}
              alt={`${code} - ${name}`}
              className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
            />
            {/* Top & bottom readability gradients */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A1128]/85 via-transparent to-[#0A1128]/45" />

            {/* Top Floating Badges */}
            <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-emerald-500 text-[#0A1128] text-xs font-black tracking-wider uppercase shadow-md">
                  {code}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-[#0A1128]/75 backdrop-blur-md border border-white/15 text-[11px] font-bold text-white">
                  Armada Kampus Resmi
                </span>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#0A1128]/80 backdrop-blur-md text-emerald-400 border border-emerald-400/35 text-[11px] font-mono font-bold shadow">
                {plateNumber}
              </span>
            </div>

            {/* Bottom Caption Overlay */}
            <div className="absolute bottom-3 inset-x-3 flex items-end justify-between gap-2">
              <div>
                <p className="text-sm sm:text-base font-extrabold text-white drop-shadow">
                  {name}
                </p>
                <p className="text-[11px] text-slate-200">
                  Politeknik Negeri Lampung &bull; Siap Field Trip & Kunjungan Industri
                </p>
              </div>
            </div>
          </div>

          {/* Quick Specs Footer */}
          <div className="mt-3 px-1.5 flex items-center justify-between text-xs text-slate-300">
            <span className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              Kapasitas: <strong className="text-white font-bold">{capacity} Kursi</strong>
            </span>
            <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-md border border-emerald-500/20">
              AC Sentral &bull; Bagasi Luas &bull; P3K
            </span>
          </div>
        </div>
      </div>
    );
  }

  // Variant: 'card' or 'compact' (Standard for fleet catalog, login/register showcase, buses gallery)
  return (
    <div
      className={`group/bus relative overflow-hidden rounded-2xl bg-[#0A1128] text-white shadow-md border border-slate-700/60 flex flex-col justify-between ${className}`}
    >
      {/* Realistic Bus Photo */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-900">
        <img
          src={imageSrc}
          alt={`${code} - ${name}`}
          loading="lazy"
          className="w-full h-full object-cover object-center transition-transform duration-500 group-hover/bus:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A1128]/90 via-transparent to-[#0A1128]/45" />

        {/* Top Overlay Badges */}
        <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between gap-2">
          <span className="px-2 py-0.5 rounded-md bg-emerald-500 text-[#0A1128] text-[10px] font-black tracking-wider uppercase shadow">
            {code}
          </span>
          <span className="text-[10px] font-mono font-bold text-emerald-300 bg-[#0A1128]/80 backdrop-blur-sm px-2 py-0.5 rounded-md border border-emerald-400/30">
            {plateNumber}
          </span>
        </div>

        {/* Bottom Info Bar */}
        <div className="absolute bottom-2 inset-x-2.5 flex items-center justify-between gap-2 text-[11px]">
          <span className="font-bold text-white truncate drop-shadow">{name}</span>
          <span className="shrink-0 text-emerald-300 font-bold bg-[#0A1128]/70 backdrop-blur-sm px-2 py-0.5 rounded-md border border-white/10">
            {capacity} Kursi
          </span>
        </div>
      </div>
    </div>
  );
}
