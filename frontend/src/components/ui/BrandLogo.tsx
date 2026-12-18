import React from 'react';
import { Bus } from 'lucide-react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'light' | 'dark';
  className?: string;
}

/**
 * Logo BusTrip Polinela: Ikon Bus bersih & elegan dengan warna Biru Royal & aksen Emas Polinela
 */
export function BrandLogo({ size = 'md', variant = 'light', className = '' }: BrandLogoProps) {
  const dims = {
    sm: {
      box: 'w-9 h-9 rounded-xl',
      icon: 'w-[18px] h-[18px]',
    },
    md: {
      box: 'w-10 h-10 rounded-2xl',
      icon: 'w-5 h-5',
    },
    lg: {
      box: 'w-12 h-12 rounded-2xl',
      icon: 'w-6 h-6',
    },
    xl: {
      box: 'w-16 h-16 rounded-3xl',
      icon: 'w-8 h-8',
    },
  }[size];

  const boxStyle =
    variant === 'dark'
      ? 'bg-gradient-to-br from-[#0A6ED1] via-[#0054A6] to-[#002855] ring-1 ring-amber-400/55 shadow-lg shadow-black/30'
      : 'bg-gradient-to-br from-[#0A6ED1] via-[#0054A6] to-[#00356B] ring-1 ring-[#0054A6]/25 shadow-md shadow-[#0054A6]/25';

  return (
    <div
      className={`relative shrink-0 inline-flex items-center justify-center text-white select-none transition-transform duration-200 group-hover:scale-105 ${dims.box} ${boxStyle} ${className}`}
    >
      {/* Top golden highlight accent */}
      <span className="pointer-events-none absolute inset-x-2 top-0 h-[2px] rounded-full bg-gradient-to-r from-transparent via-amber-300/90 to-transparent" />
      <Bus className={`${dims.icon} text-white drop-shadow-sm`} />
    </div>
  );
}
