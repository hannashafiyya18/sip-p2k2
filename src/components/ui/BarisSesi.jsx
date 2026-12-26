import React from 'react';
import { CameraSlashIcon, CheckIcon } from '@phosphor-icons/react';
import { ringkasMateri } from '../../utils/helpers';
import { adaFotoSesi } from '../../utils/historyMedia';
import { cacahSesi } from '../../utils/riwayat';
import { BilahKehadiran, StatusSiks } from './KehadiranSesi';

const Kotak = ({ dipilih }) => (
  <span aria-hidden="true" className={`shrink-0 w-[22px] h-[22px] rounded-md border-2 flex items-center justify-center transition-colors ${dipilih ? 'bg-dongker-600 border-dongker-600 text-white dark:bg-dongker-300 dark:border-dongker-300 dark:text-dongker-950' : 'border-gray-400 dark:border-gray-500'}`}>
    {dipilih && <CheckIcon size={13} weight="bold" />}
  </span>
);

// `ringkas`: di laptop kecil cukup ikonnya, supaya nama kelompok tidak terpotong.
const TanpaFoto = ({ ringkas }) => <span title="Belum ada foto" className="shrink-0 inline-flex items-center gap-1 text-[13px] font-semibold text-sakit-600 dark:text-sakit-300"><CameraSlashIcon size={15} /><span className={ringkas ? 'sr-only min-[1440px]:not-sr-only' : ''}>Belum ada foto</span></span>;

/** Satu sesi di daftar Riwayat. Mode pilih: seluruh baris menjadi kotak centang.
    Jumlah sakit & alfa sengaja tidak ditulis di sini supaya lega; ada di rincian sesi. */
export default function BarisSesi({ sesi, lebar, isCompact, awalan, terbuka, memilih, dipilih, onKlik }) {
  const c = cacahSesi(sesi);
  const materi = [awalan, ringkasMateri(sesi.materi) || 'Materi belum diisi'].filter(Boolean).join(' · ');
  const sorot = memilih ? dipilih : terbuka;
  const peran = memilih ? { role: 'checkbox', 'aria-checked': dipilih } : { 'aria-current': lebar && terbuka ? 'true' : undefined, 'aria-haspopup': lebar ? undefined : 'dialog' };
  const angka = <><b className="font-num font-bold text-[17px] leading-none tabular-nums text-gray-900 dark:text-white">{c.hadir}/{c.total}</b> hadir</>;

  if (lebar) {
    return (
      <button type="button" onClick={onKlik} {...peran}
        className={`w-full rounded-xl px-3 flex items-center gap-3 min-[1440px]:gap-4 text-left transition-colors focus-visible:-outline-offset-2 ${isCompact ? 'py-1.5' : 'py-2.5'} ${sorot ? 'bg-dongker-50 dark:bg-dongker-950' : 'hover:bg-gray-50 dark:hover:bg-gray-800/40'}`}>
        {memilih && <Kotak dipilih={dipilih} />}
        <span className="flex-1 min-w-0">
          <span className="flex items-center gap-2.5">
            <span className="min-w-0 truncate text-[15px] font-bold text-gray-900 dark:text-white">{sesi.groupName}</span>
            {!adaFotoSesi(sesi) && <TanpaFoto ringkas />}
          </span>
          <span className="mt-0.5 block truncate text-sm font-medium text-gray-600 dark:text-gray-400">{materi}</span>
        </span>
        <span className="shrink-0 w-[124px] min-[1440px]:w-[148px]">
          <span className="mb-1.5 block text-[13px] font-medium text-gray-600 dark:text-gray-400">{angka}</span>
          <BilahKehadiran c={c} />
        </span>
        <span className="shrink-0 w-[104px]"><StatusSiks sudah={sesi.siks === 'sudah'} /></span>
      </button>
    );
  }
  return (
    <button type="button" onClick={onKlik} {...peran}
      className={`w-full pr-5 flex items-center gap-3.5 text-left transition-colors focus-visible:-outline-offset-2 ${isCompact ? 'py-1.5' : 'py-2.5'} active:bg-gray-50 dark:active:bg-gray-900`}>
      {memilih && <Kotak dipilih={dipilih} />}
      <span className="flex-1 min-w-0">
        <span className="flex items-start justify-between gap-3">
          <span className="min-w-0 break-words text-base font-bold leading-snug text-gray-900 dark:text-white">{sesi.groupName}</span>
          <span className="shrink-0 pt-px"><StatusSiks sudah={sesi.siks === 'sudah'} /></span>
        </span>
        <span className="mt-0.5 block truncate text-[15px] font-medium text-gray-600 dark:text-gray-400">{materi}</span>
        <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] font-medium text-gray-600 dark:text-gray-400">
          <span>{angka}</span>{!adaFotoSesi(sesi) && <TanpaFoto />}
        </span>
      </span>
    </button>
  );
}
