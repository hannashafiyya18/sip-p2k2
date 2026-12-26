import React from 'react';

/** Kepala panel kanan (laptop), setinggi BilahKepala. Judul panjang boleh menambah tinggi. */
export default function KepalaPanel({ children, className = 'px-7' }) {
  return (
    <div className={`shrink-0 min-h-[76px] py-2 flex items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-800 ${className}`}>
      {children}
    </div>
  );
}
