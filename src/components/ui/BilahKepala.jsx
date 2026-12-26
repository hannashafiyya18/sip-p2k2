import React from 'react';

/**
 * Bilah kepala halaman di laptop: judul, angka ringkasan, lalu tombol dalam satu baris putih.
 * Tingginya sama dengan KepalaPanel supaya garis bawah keduanya bertemu.
 * `judul` boleh berupa node (mis. pemilih kelompok di Input). `fakta`: daftar [nilai, satuan].
 * Di bawah 1536px angka ringkasan turun ke bawah judul.
 */
export default function BilahKepala({ judul, fakta = [], children, className = '' }) {
  return (
    <header className={`shrink-0 h-[76px] px-6 items-center gap-2.5 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 text-gray-900 dark:text-white ${className || 'flex'}`}>
      <div className="flex-1 min-w-0 flex flex-col 2xl:flex-row 2xl:items-center gap-y-0.5 2xl:gap-x-4">
        {typeof judul === 'string' ? <h1 className="min-w-0 truncate text-[22px] 2xl:text-2xl font-bold tracking-tight leading-tight">{judul}</h1> : judul}
        {fakta.length > 0 && (
          <>
            <span aria-hidden="true" className="hidden 2xl:block shrink-0 w-px h-[22px] bg-gray-300 dark:bg-gray-700" />
            <p className="shrink-0 flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">
              {fakta.map(([nilai, satuan]) => (
                <span key={satuan || nilai}><span className="font-bold tabular-nums text-gray-900 dark:text-white">{nilai}</span>{satuan && ` ${satuan}`}</span>
              ))}
            </p>
          </>
        )}
      </div>
      {children}
    </header>
  );
}
