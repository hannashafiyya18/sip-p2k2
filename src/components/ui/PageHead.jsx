import React from 'react';
import { ArrowLeftIcon } from '@phosphor-icons/react';
import BilahKepala from './BilahKepala';

// Kepala halaman yang tidak punya panel kanan. Di HP: pita dongker yang menyatu dengan header.
// Di laptop: BilahKepala selebar area kerja. `children` (mis. alur graduasi) hanya tampil di HP.
export default function PageHead({ title, subtitle, fakta, actions, onBack, backLabel = 'Kembali', children }) {
  const kembali = (kelas) => onBack && (
    <button type="button" onClick={onBack} aria-label={backLabel} className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition ${kelas}`}><ArrowLeftIcon size={20} /></button>
  );
  return (
    <>
      <section className="md:hidden -mx-4 -mt-6 px-4 pt-1 pb-5 bg-dongker-600 dark:bg-dongker-800 text-white">
        <div className="flex items-center gap-3">
          {kembali('bg-white/10 focus-visible:outline-white')}
          <div className="min-w-0 flex-1">
            <h1 className="text-[26px] font-bold tracking-tight leading-tight truncate">{title}</h1>
            {subtitle && <p className="text-[13px] font-medium text-dongker-200 mt-0.5 truncate">{subtitle}</p>}
          </div>
        </div>
        {children}
      </section>
      <BilahKepala judul={title} fakta={fakta} className="hidden md:flex md:-mx-6 md:!mt-0">
        {kembali('order-first border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800')}
        {actions}
      </BilahKepala>
    </>
  );
}
