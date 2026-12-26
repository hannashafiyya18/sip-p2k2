import React from 'react';
import { CheckIcon, PlusIcon } from '@phosphor-icons/react';
import { tanggalPendek } from '../../utils/riwayat';

/** Kelompok yang belum & sudah diinput pada bulan terpilih. */
export default function KelompokBulan({ capaian, onInput }) {
  const { sudah, belum, total } = capaian;
  return (
    <div>
      <p className="flex items-baseline gap-2.5">
        <span className="font-num font-bold text-[40px] leading-[0.9] tabular-nums">{sudah.length}</span>
        <span className="text-sm font-medium text-gray-600 dark:text-gray-400">dari {total} kelompok diinput</span>
      </p>
      <div aria-hidden="true" className="mt-3 h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden"><div className="h-full rounded-full bg-dongker-600 dark:bg-dongker-300 transition-[width] duration-300" style={{ width: `${total ? (sudah.length / total) * 100 : 0}%` }} /></div>
      {belum.length > 0 && (
        <section className="mt-5">
          <h3 className="text-sm font-bold text-gray-700 dark:text-gray-200">Belum diinput</h3>
          <ul className="mt-1.5">
            {belum.map((g) => (
              <li key={g} className="py-1 flex items-center justify-between gap-3">
                <span className="min-w-0 break-words text-[15px] font-bold">{g}</span>
                <button type="button" onClick={() => onInput(g)} aria-label={`Input ${g}`} className="shrink-0 h-11 px-4 rounded-xl bg-dongker-50 hover:bg-dongker-100 dark:bg-gray-800 dark:hover:bg-gray-700 text-dongker-600 dark:text-dongker-200 text-sm font-bold flex items-center gap-2 transition active:scale-[0.98]"><PlusIcon size={15} weight="bold" />Input</button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {sudah.length > 0 && (
        <section className={`mt-4 ${belum.length ? 'pt-4 border-t border-gray-200 dark:border-gray-800' : ''}`}>
          <h3 className="text-sm font-bold text-gray-700 dark:text-gray-200">Sudah diinput</h3>
          <ul className="mt-1">
            {sudah.map((s) => (
              <li key={s.group} className="py-2 flex items-center gap-2.5 text-sm">
                <CheckIcon size={15} weight="bold" className="shrink-0 text-dongker-500 dark:text-dongker-300" />
                <span className="flex-1 min-w-0 break-words font-semibold">{s.group}</span>
                <span className="shrink-0 font-medium text-gray-600 dark:text-gray-400 tabular-nums">{tanggalPendek(s.date)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
