import React from 'react';
import { CheckIcon, ChecksIcon, NoteIcon, PencilSimpleIcon, GraduationCapIcon, TrashIcon, CaretRightIcon } from '@phosphor-icons/react';
import { UNDERSTANDING_LEVELS } from '../../utils/constants';

const KOSONG = UNDERSTANDING_LEVELS[0]; // "-" = belum dinilai

/** Pemahaman + tindakan untuk satu KPM. Laptop: di bawah barisnya; HP: isi lembar bawah. */
export default function RincianKpm({ item, lebar, onPemahaman, onCatatan, onEdit, onGraduasi, onHapus }) {
  const diusulkan = !!item.graduationStatus;
  const tindakan = [
    { label: item.note ? 'Lihat catatan' : 'Catatan', Icon: NoteIcon, aksi: onCatatan },
    { label: 'Edit', Icon: PencilSimpleIcon, aksi: onEdit },
    { label: diusulkan ? 'Sudah Diusulkan' : 'Usulkan Graduasi', Icon: diusulkan ? ChecksIcon : GraduationCapIcon, aksi: onGraduasi, mati: diusulkan },
    { label: 'Hapus Data KPM', Icon: TrashIcon, aksi: onHapus, bahaya: true },
  ];
  const nilai = (
    <div role="group" aria-label="Pemahaman" className={lebar ? 'flex flex-wrap gap-2' : 'grid grid-cols-2 gap-2.5'}>
      {UNDERSTANDING_LEVELS.filter(l => l !== KOSONG).map((l) => {
        const on = item.understanding === l;
        return (
          <button key={l} type="button" disabled={!item.presence} aria-pressed={on} onClick={() => onPemahaman(on ? KOSONG : l)}
            className={`flex items-center justify-center gap-1.5 transition disabled:cursor-not-allowed disabled:opacity-60 ${lebar ? 'h-10 px-3.5 rounded-[10px] text-[13px]' : 'min-h-[48px] px-2 rounded-xl text-sm'} ${on
              ? 'bg-dongker-600 text-white font-bold dark:bg-dongker-300 dark:text-dongker-950'
              : `font-semibold text-gray-700 dark:text-gray-200 ${lebar ? 'bg-white border border-gray-200 enabled:hover:bg-gray-50 dark:bg-gray-900 dark:border-gray-700' : 'bg-gray-100 dark:bg-gray-800'}`}`}>
            {on && <CheckIcon size={14} weight="bold" />}{l}
          </button>
        );
      })}
    </div>
  );
  const petunjuk = !item.presence && <p className="text-[13px] font-medium text-gray-600 dark:text-gray-400">Bisa diisi setelah KPM ditandai Hadir.</p>;

  if (lebar) {
    return (
      <div className="px-5 pt-1 pb-4 space-y-3.5">
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2">
          <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">Pemahaman</span>{nilai}{petunjuk}
        </div>
        <div className="flex flex-wrap gap-2">
          {tindakan.map((t) => (
            <button key={t.label} type="button" onClick={t.aksi} disabled={t.mati}
              className={`h-10 px-3.5 rounded-xl text-sm font-bold flex items-center gap-2 transition active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed ${t.bahaya
                ? 'ml-auto text-alfa-600 hover:bg-alfa-50 dark:text-alfa-400 dark:hover:bg-alfa-950'
                : 'bg-white border border-gray-200 text-dongker-600 enabled:hover:bg-gray-50 dark:bg-gray-900 dark:border-gray-700 dark:text-dongker-200'}`}>
              <t.Icon size={18} />{t.label}
            </button>
          ))}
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
            className={`w-full min-h-[58px] flex items-center gap-3.5 text-left text-[15px] font-semibold disabled:opacity-60 ${t.bahaya ? 'text-alfa-600 dark:text-alfa-400' : ''}`}>
            <t.Icon size={22} className={`shrink-0 ${t.bahaya ? '' : 'text-dongker-600 dark:text-dongker-300'}`} />
            <span className="flex-1">{t.label}</span>
            {!t.bahaya && !t.mati && <CaretRightIcon size={16} className="text-gray-500" />}
          </button>
        ))}
      </div>
    </>
  );
}
