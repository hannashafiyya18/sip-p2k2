import React from 'react';
import { ArrowLeftIcon } from '@phosphor-icons/react';
import BilahKepala from './BilahKepala';

// Kepala halaman Kelola Kelompok dan Data & cadangan, seukuran dengan kepala Input, Jurnal & Riwayat.
// HP & tablet: bilah dongker 92px dengan `menu` di kanan. Laptop: BilahKepala selebar area kerja.
export default function PageHead({ title, subtitle, fakta, actions, menu, peringatan, onBack, backLabel = 'Kembali' }) {
  return (
    <>
      <header className="xl:hidden -mx-4 md:-mx-6 h-[92px] pl-5 pr-2 flex items-center gap-3.5 bg-dongker-600 dark:bg-dongker-800 text-white">
        {onBack && (
          <button type="button" onClick={onBack} aria-label={backLabel} className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition bg-white/10 focus-visible:outline-white"><ArrowLeftIcon size={20} /></button>
        )}
        <div className="flex-1 min-w-0">
          <h1 className="text-[22px] font-extrabold tracking-tight leading-7 truncate">{title}</h1>
          <p className="h-8 pt-1 truncate text-[13px] font-medium tabular-nums text-dongker-200">{subtitle}</p>
        </div>
        {menu}
      </header>
      <BilahKepala judul={title} fakta={fakta} className="hidden xl:flex xl:-mx-6 xl:!mt-0">{actions}</BilahKepala>
      {peringatan && <div className="mt-5">{peringatan}</div>}
    </>
  );
}
