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
        <span className="absolute bottom-1.5 left-2 px-1.5 py-0.5 rounded bg-[#06152E]/85 backdrop-blur-sm text-[9px] font-mono font-bold text-amber-300 border border-amber-400/30">
          {plateNumber}
        </span>
      </div>
    );
  }

  if (variant === 'hero') {
    return (
      <div className={`relative w-full max-w-lg mx-auto select-none ${className}`}>
        {/* Polinela Royal Blue & Gold ambient glow */}
        <div className="absolute -inset-4 bg-gradient-to-r from-[#0A6ED1]/35 via-[#0054A6]/25 to-amber-400/20 rounded-3xl blur-2xl" />

        <div className="relative rounded-3xl bg-[#071B3B] border border-amber-400/30 p-3.5 shadow-2xl backdrop-blur-md overflow-hidden group">
          {/* Realistic Bus Photo Frame */}
          <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-[#06152E]">
            <img
              src={imageSrc}
              alt={`${code} - ${name}`}
              className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
            />
            {/* Top & bottom readability gradients */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06152E]/90 via-transparent to-[#06152E]/45" />

            {/* Top Floating Badges */}
            <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-amber-400 text-[#06152E] text-xs font-black tracking-wider uppercase shadow-md">
                  {code}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-[#06152E]/80 backdrop-blur-md border border-white/20 text-[11px] font-bold text-white">
                  Armada Resmi Polinela
                </span>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#06152E]/85 backdrop-blur-md text-amber-300 border border-amber-400/40 text-[11px] font-mono font-bold shadow">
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
          <div className="mt-3 px-1.5 flex items-center justify-between text-xs text-slate-200">
            <span className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400" />
              </span>
              Kapasitas: <strong className="text-white font-bold">{capacity} Kursi</strong>
            </span>
            <span className="text-[11px] font-semibold text-amber-300 bg-amber-400/15 px-2.5 py-0.5 rounded-md border border-amber-400/30">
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
          <span className="px-2 py-0.5 rounded-md bg-amber-400 text-[#06152E] text-[10px] font-black tracking-wider uppercase shadow">
            {code}
          </span>
          <span className="text-[10px] font-mono font-bold text-amber-300 bg-[#06152E]/85 backdrop-blur-sm px-2 py-0.5 rounded-md border border-amber-400/35">
            {plateNumber}
          </span>
        </div>

        {/* Bottom Info Bar */}
        <div className="absolute bottom-2 inset-x-2.5 flex items-center justify-between gap-2 text-[11px]">
          <span className="font-bold text-white truncate drop-shadow">{name}</span>
          <span className="shrink-0 text-amber-300 font-bold bg-[#06152E]/80 backdrop-blur-sm px-2 py-0.5 rounded-md border border-white/15">
            {capacity} Kursi
          </span>
        </div>
      </div>
    </div>
  );
}
