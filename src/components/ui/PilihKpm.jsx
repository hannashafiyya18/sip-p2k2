import React from 'react';
import { MagnifyingGlassIcon, NoteIcon, CaretRightIcon } from '@phosphor-icons/react';
import { namaRapi } from '../../utils/helpers';

const BATAS = 30; // cukup untuk dipilih langsung; selebihnya dipersempit dengan mengetik

/** Langkah pertama "Tulis catatan": cari KPM yang akan dicatat. */
export default function PilihKpm({ data, onPilih, className = '' }) {
  const [kata, setKata] = React.useState('');
  const cocok = React.useMemo(() => {
    const k = kata.trim().toLowerCase();
    const isi = k ? data.filter(i => String(i.name || '').toLowerCase().includes(k) || (i.nik && String(i.nik).includes(k))) : data;
    return [...isi].sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'id'));
  }, [data, kata]);

  return (
    <div className={`flex flex-col min-h-0 ${className}`}>
      <label className="shrink-0 block">
        <span className="block mb-2 text-sm font-bold">Untuk KPM</span>
        <span className="h-[50px] flex items-center gap-2.5 px-4 rounded-[14px] border-2 border-gray-300 dark:border-gray-700 focus-within:border-dongker-500 dark:focus-within:border-dongker-300 transition-colors">
          <MagnifyingGlassIcon size={20} className="shrink-0 text-gray-600 dark:text-gray-400" />
          <input type="search" autoFocus value={kata} onChange={e => setKata(e.target.value)} placeholder="Cari nama/NIK"
            className="flex-1 min-w-0 bg-transparent border-none outline-none text-base font-medium placeholder:text-gray-600 dark:placeholder:text-gray-400 [&::-webkit-search-cancel-button]:hidden" />
        </span>
      </label>
      <div className="mt-1.5 flex-1 min-h-0 overflow-y-auto overscroll-contain custom-scrollbar divide-y divide-gray-100 dark:divide-gray-800">
        {cocok.slice(0, BATAS).map((i) => {
          const ada = !!i.note?.trim();
          return (
            <button key={i.id} type="button" onClick={() => onPilih(i)}
              className="w-full min-h-[66px] py-2.5 px-1 flex items-center gap-3 text-left hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors focus-visible:-outline-offset-2">
              <span className="flex-1 min-w-0">
                <span className="block break-words text-[15px] font-bold leading-snug">{namaRapi(i.name)}</span>
                <span className="mt-0.5 block text-[13px] font-medium leading-snug text-gray-600 dark:text-gray-400">
                  {[i.group, i.address].filter(Boolean).join(' · ')}
                  {ada && <span className="block text-dongker-600 dark:text-dongker-300">Sudah ada catatan, dibuka untuk diubah</span>}
                </span>
              </span>
              {ada ? <NoteIcon size={20} weight="fill" className="shrink-0 text-dongker-500 dark:text-dongker-300" /> : <CaretRightIcon size={16} className="shrink-0 text-gray-500" />}
            </button>
          );
        })}
        {cocok.length > BATAS && <p className="py-4 text-[13px] font-medium text-gray-600 dark:text-gray-400">{cocok.length - BATAS} KPM lain. Ketik nama untuk mempersempit.</p>}
        {cocok.length === 0 && <p className="py-8 text-center text-sm font-medium text-gray-600 dark:text-gray-400">{data.length ? `Tidak ada KPM dengan kata kunci "${kata}".` : 'Belum ada data KPM.'}</p>}
      </div>
    </div>
  );
}
