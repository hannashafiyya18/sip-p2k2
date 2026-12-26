import React from 'react';
import { CheckIcon, ChecksIcon, NoteIcon, PencilSimpleIcon, GraduationCapIcon, CaretRightIcon } from '@phosphor-icons/react';
import { UNDERSTANDING_LEVELS } from '../../utils/constants';

const KOSONG = UNDERSTANDING_LEVELS[0]; // "-" = belum dinilai

/**
 * Pemahaman + tindakan untuk satu KPM. Laptop: kotak di bawah barisnya; HP: isi lembar bawah.
 * Hapus data sengaja tidak di sini, tetapi di formulir Edit, supaya tidak tersentuh saat menilai.
 */
export default function RincianKpm({ item, lebar, onPemahaman, onCatatan, onEdit, onGraduasi }) {
  const diusulkan = !!item.graduationStatus;
  const tindakan = [
    { label: item.note ? 'Lihat catatan' : 'Catatan', Icon: NoteIcon, aksi: onCatatan },
    { label: 'Edit data', Icon: PencilSimpleIcon, aksi: onEdit },
    { label: diusulkan ? 'Sudah Diusulkan' : 'Usulkan Graduasi', Icon: diusulkan ? ChecksIcon : GraduationCapIcon, aksi: onGraduasi, mati: diusulkan },
  ];
  const nilai = (
    <div role="group" aria-label="Pemahaman" className={lebar ? 'flex gap-0.5 p-1 rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900' : 'grid grid-cols-2 gap-2.5'}>
      {UNDERSTANDING_LEVELS.filter(l => l !== KOSONG).map((l) => {
        const on = item.understanding === l;
        return (
          <button key={l} type="button" disabled={!item.presence} aria-pressed={on} onClick={() => onPemahaman(on ? KOSONG : l)}
            className={`flex items-center justify-center gap-1.5 transition disabled:cursor-not-allowed disabled:opacity-60 ${lebar ? 'h-9 px-3.5 rounded-[9px] text-[13px] whitespace-nowrap' : 'min-h-[48px] px-2 rounded-xl text-sm'} ${on
              ? 'bg-dongker-100 text-dongker-600 font-bold dark:bg-dongker-500 dark:text-white'
              : `font-semibold ${lebar ? 'text-gray-600 enabled:hover:bg-gray-100 dark:text-gray-300 dark:enabled:hover:bg-gray-800' : 'text-gray-700 bg-gray-100 dark:text-gray-200 dark:bg-gray-800'}`}`}>
            {on && <CheckIcon size={14} weight="bold" />}{l}
          </button>
        );
      })}
    </div>
  );
  const petunjuk = !item.presence && <p className="text-[13px] font-medium text-gray-600 dark:text-gray-400">Bisa diisi setelah KPM ditandai Hadir.</p>;

  if (lebar) {
    return (
      <div className="px-5 pt-0.5 pb-4">
        <div className="rounded-[14px] border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800/50">
          <dl className="px-[18px] py-4 grid grid-cols-[92px_minmax(0,1fr)] items-center gap-x-3.5 gap-y-3.5 text-sm font-semibold">
            <dt className="text-gray-600 dark:text-gray-300">Bantuan</dt>
            <dd className="text-gray-900 dark:text-white">{item.bpnt ? 'PKH dan BPNT' : 'PKH'}</dd>
            <dt className="text-gray-600 dark:text-gray-300">Pemahaman</dt>
            <dd className="flex flex-wrap items-center gap-x-3.5 gap-y-2">{nilai}{petunjuk}</dd>
          </dl>
          <div className="px-1.5 py-1 flex flex-wrap gap-x-2 border-t border-gray-200 dark:border-gray-700">
            {tindakan.map((t) => (
              <button key={t.label} type="button" onClick={t.aksi} disabled={t.mati}
                className="h-11 px-3 rounded-[10px] text-sm font-bold flex items-center gap-2 text-dongker-600 dark:text-dongker-200 enabled:hover:bg-gray-200/70 dark:enabled:hover:bg-gray-700 transition active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed">
                <t.Icon size={18} />{t.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }
  return (
    <>
      <h3 className="mt-4 mb-3 text-sm font-bold">Pemahaman</h3>
      {petunjuk && <div className="-mt-1.5 mb-3">{petunjuk}</div>}
      {nilai}
      <div className="mt-3 divide-y divide-gray-100 dark:divide-gray-800">
        {tindakan.map((t) => (
          <button key={t.label} type="button" onClick={t.aksi} disabled={t.mati}
            className="w-full min-h-[58px] flex items-center gap-3.5 text-left text-[15px] font-semibold disabled:opacity-60">
            <t.Icon size={22} className="shrink-0 text-dongker-600 dark:text-dongker-300" />
            <span className="flex-1">{t.label}</span>
            {!t.mati && <CaretRightIcon size={16} className="text-gray-500" />}
          </button>
        ))}
      </div>
    </>
  );
}
