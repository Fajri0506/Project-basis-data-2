import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'light' | 'dark';
  showCrestBadge?: boolean;
  className?: string;
}

/**
 * Emblem Resmi BusTrip Polinela:
 * Perisai segi-lima Biru Royal & Emas Polinela yang memadukan Bus Kampus Eksekutif,
 * Roda Gigi Politeknik, Buku & Obor Akademik + Lambang Polinela.
 */
export function BrandLogo({
  size = 'md',
  variant = 'light',
  showCrestBadge = true,
  className = '',
}: BrandLogoProps) {
  const dims = {
    sm: {
      wrap: 'w-10 h-10',
      badge: 'w-4 h-4 -bottom-0.5 -right-0.5 p-[1px]',
    },
    md: {
      wrap: 'w-12 h-12',
      badge: 'w-[19px] h-[19px] -bottom-0.5 -right-0.5 p-[1.5px]',
    },
    lg: {
      wrap: 'w-14 h-14',
      badge: 'w-[22px] h-[22px] -bottom-0.5 -right-0.5 p-[1.5px]',
    },
    xl: {
      wrap: 'w-20 h-20',
      badge: 'w-7 h-7 -bottom-1 -right-1 p-[2px]',
    },
  }[size];

  const glowClass =
    variant === 'dark'
      ? 'drop-shadow-[0_4px_12px_rgba(245,179,1,0.28)]'
      : 'drop-shadow-[0_4px_10px_rgba(0,53,107,0.22)]';

  return (
    <div
      className={`relative shrink-0 inline-flex items-center justify-center select-none transition-transform duration-200 group-hover:scale-105 ${dims.wrap} ${className}`}
    >
      <img
        src="/logo-bustrip-polinela.png"
        alt="Logo BusTrip Polinela"
        className={`w-full h-full object-contain ${glowClass}`}
      />

      {showCrestBadge && (
        <span
          title="Politeknik Negeri Lampung"
          className={`absolute ${dims.badge} rounded-full bg-white ring-[1.5px] ring-amber-400 shadow-md flex items-center justify-center overflow-hidden`}
        >
          <img
            src="/logo-polinela.png"
            alt="Lambang Polinela"
            className="w-full h-full object-contain"
          />
        </span>
      )}
    </div>
  );
}
