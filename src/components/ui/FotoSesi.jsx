import React from 'react';
import { CameraIcon, CircleNotchIcon } from '@phosphor-icons/react';
import TandaGeotag from './TandaGeotag';

/** Foto kegiatan sesi: keadaan saat ini + tombol unggah/ganti. */
export default function FotoSesi({ foto, sibuk, onUnggah }) {
  return (
    <div className="min-h-[56px] pl-3.5 pr-2 py-1.5 rounded-xl border border-gray-200 dark:border-gray-700 flex items-center gap-3">
      {foto
        ? <img src={foto} alt="Foto kegiatan sesi ini" className="w-10 h-10 rounded-lg object-cover shrink-0" />
        : <CameraIcon size={20} className="shrink-0 text-gray-600 dark:text-gray-300" />}
      <span className="flex-1 min-w-0 text-sm font-semibold text-gray-700 dark:text-gray-200">
        <span className="block">{foto ? 'Foto kegiatan' : 'Foto belum ada'}</span>
        <TandaGeotag foto={foto} />
      </span>
      <label className={`shrink-0 h-11 px-2.5 rounded-lg flex items-center gap-1.5 text-[13px] font-bold text-dongker-500 dark:text-dongker-300 hover:bg-dongker-50 dark:hover:bg-gray-800 cursor-pointer focus-within:ring-2 focus-within:ring-dongker-500 ${sibuk ? 'opacity-60 pointer-events-none' : ''}`}>
        {sibuk && <CircleNotchIcon size={16} className="animate-spin" />}{foto ? 'Ganti Foto' : 'Upload Foto'}
        <input type="file" accept="image/*" className="sr-only" disabled={sibuk} onChange={onUnggah} />
      </label>
    </div>
  );
}
