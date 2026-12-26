import React from 'react';

// Blok tanggal "sobek" — tanda tangan visual design system Kalender Kerja.
// Pita bulan/hari dongker di atas, angka tanggal condensed besar di bawah.
const SIZES = {
  sm: { box: 'w-11', band: 'text-[9px] py-px', day: 'text-[22px] py-1' },
  hp: { box: 'w-12', band: 'text-[11px] py-[3px]', day: 'text-[27px] py-[3px]' },
  md: { box: 'w-14', band: 'text-[10px] py-0.5', day: 'text-[28px] py-1.5' },
  lg: { box: 'w-[72px]', band: 'text-[11px] py-1', day: 'text-[38px] py-2' },
};

export default function DateBlock({ day, label, size = 'md', onDark = false, className = '' }) {
  const s = SIZES[size] || SIZES.md;
  return (
    <div
      aria-hidden="true"
      className={`${s.box} shrink-0 overflow-hidden rounded-[10px] text-center bg-white dark:bg-gray-900 border ${onDark ? 'border-white/25' : 'border-gray-200 dark:border-gray-700'} ${className}`}
    >
      <div className={`${s.band} font-extrabold uppercase tracking-wider leading-none text-white bg-dongker-600 dark:bg-dongker-700 ${onDark ? 'border-b border-white/20' : ''}`}>
        {label}
      </div>
      <div className={`${s.day} font-num font-bold leading-none tabular-nums text-gray-900 dark:text-white`}>{day}</div>
    </div>
  );
}
