import React, { useEffect, useRef, useState } from 'react';
import { DotsThreeVerticalIcon, PaperPlaneTiltIcon, UploadSimpleIcon } from '@phosphor-icons/react';
import JembatanStatus from './JembatanStatus';

const BUTIR = 'w-full min-h-[56px] px-4 py-2 flex items-center gap-3.5 text-left hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors focus-visible:-outline-offset-2';

/** Titik tiga di Riwayat (laptop & tablet): input SIKS-NG cara lama lewat bot, sebagai cadangan. */
export default function MenuBot({ onImpor, onAntrean, onPilihKirim, className }) {
  const [buka, setBuka] = useState(false);
  const berkasRef = useRef(null);
  useEffect(() => {
    if (!buka) return undefined;
    const tombol = (e) => { if (e.key === 'Escape') setBuka(false); };
    window.addEventListener('keydown', tombol);
    return () => window.removeEventListener('keydown', tombol);
  }, [buka]);
  return (
    <div className="relative shrink-0">
      <button type="button" onClick={() => setBuka((v) => !v)} aria-label="Input SIKS-NG lewat bot" title="Input SIKS-NG lewat bot" aria-expanded={buka} className={className}><DotsThreeVerticalIcon size={20} weight="bold" /></button>
      <input ref={berkasRef} type="file" accept=".json,application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onImpor(f); }} />
      {buka && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setBuka(false)} />
          <div className="absolute right-0 top-full mt-2 z-50 w-72 py-1.5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-[0_12px_32px_-12px_rgba(17,23,38,0.35)] text-gray-900 dark:text-white animate-in fade-in duration-150">
            <p className="px-4 pt-2 pb-1.5 text-[13px] font-medium leading-snug text-gray-600 dark:text-gray-400">Cara lama lewat bot. Bot sedang ditolak SIKS-NG, jadi pakai tombol Input ke SIKS-NG di rincian sesi.</p>
            <JembatanStatus varian="menu" onBukaAntrean={() => { setBuka(false); onAntrean(); }} />
            <button type="button" onClick={() => { setBuka(false); berkasRef.current?.click(); }} className={BUTIR}>
              <UploadSimpleIcon size={22} className="shrink-0" /><span><span className="block text-sm font-bold">Impor hasil bot</span><span className="block text-[13px] font-medium text-gray-600 dark:text-gray-400">Menandai sesi yang sudah masuk</span></span>
            </button>
            <button type="button" onClick={() => { setBuka(false); onPilihKirim(); }} className={BUTIR}>
              <PaperPlaneTiltIcon size={22} className="shrink-0" /><span><span className="block text-sm font-bold">Kirim sesi ke bot</span><span className="block text-[13px] font-medium text-gray-600 dark:text-gray-400">Pilih sesi yang mau dikirim</span></span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
