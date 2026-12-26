import React from 'react';
import { namaRapi } from '../../utils/helpers';

const formatJam = (ts) => new Date(ts).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

/** Satu catatan di daftar Jurnal. Ketuk untuk membaca lengkap (laptop: panel kanan, HP: lembar bawah). */
export default function BarisCatatan({ item, lebar, isCompact, terpilih, onBuka }) {
  const jam = item.noteUpdatedAt ? formatJam(item.noteUpdatedAt) : '';
  const jamEl = jam && <span className="shrink-0 font-num font-semibold text-base leading-5 tabular-nums text-gray-600 dark:text-gray-400">{jam}</span>;

  if (lebar) {
    return (
      <button type="button" onClick={onBuka} aria-current={terpilih ? 'true' : undefined}
        className={`w-full rounded-xl px-4 text-left transition-colors focus-visible:-outline-offset-2 ${isCompact ? 'py-2' : 'py-3'} ${terpilih ? 'bg-dongker-50 dark:bg-dongker-950' : 'hover:bg-gray-50 dark:hover:bg-gray-800/40'}`}>
        <span className="flex items-baseline gap-2.5">
          <span className="min-w-0 truncate text-[15px] font-bold text-gray-900 dark:text-white">{namaRapi(item.name)}</span>
          <span className="max-w-[40%] shrink-0 truncate text-[13px] font-medium text-gray-600 dark:text-gray-400">{item.group}</span>
          <span className="flex-1" />
          {jamEl}
        </span>
        <span className="mt-1 line-clamp-2 break-words text-sm font-medium leading-normal text-gray-700 dark:text-gray-300">{item.note}</span>
      </button>
    );
  }
  return (
    <button type="button" onClick={onBuka} aria-haspopup="dialog"
      className={`w-full px-5 text-left active:bg-gray-50 dark:active:bg-gray-900 transition-colors focus-visible:-outline-offset-2 ${isCompact ? 'py-2.5' : 'py-3.5'}`}>
      <span className="flex items-start justify-between gap-3">
        <span className="min-w-0 break-words text-base font-bold leading-snug text-gray-900 dark:text-white">{namaRapi(item.name)}</span>
        {jamEl}
      </span>
      <span className="mt-1.5 line-clamp-3 break-words text-[15px] font-medium leading-normal text-gray-700 dark:text-gray-300">{item.note}</span>
      <span className="mt-1.5 block text-[13px] font-medium leading-snug text-gray-600 dark:text-gray-400">{[item.group, item.address].filter(Boolean).join(' · ')}</span>
    </button>
  );
}
