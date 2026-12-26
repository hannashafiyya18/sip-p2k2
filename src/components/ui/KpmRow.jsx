import React from 'react';
import { CaretDownIcon, CaretRightIcon, NoteIcon } from '@phosphor-icons/react';
import { formatRupiah, calculateTotalAid, workingStatus, ringkasKomponen, namaRapi } from '../../utils/helpers';
import StatusKehadiran from './StatusKehadiran';

/**
 * Satu baris KPM di lembar absen. Status ditandai langsung dari baris; ketuk nama untuk rincian
 * (laptop: `children` terbuka di bawah baris, HP: lembar bawah yang dibuka InputTab).
 * `keluar`: baris sudah tidak cocok dengan saringan — tahan sejenak agar tandanya terlihat, lalu menutup.
 */
export default function KpmRow({ item, lebar, isCompact, terbuka, keluar, onStatus, onBuka, children }) {
  const nama = namaRapi(item.name);
  const dana = calculateTotalAid(item.components);
  const komponen = ringkasKomponen(item.components);
  const tinggi = lebar ? (isCompact ? 'min-h-[52px]' : 'min-h-[62px]') : (isCompact ? 'min-h-[66px]' : 'min-h-[82px]');
  return (
    <div className={`grid ${keluar ? 'grid-rows-[0fr] opacity-0 transition-[grid-template-rows,opacity] duration-300 delay-[380ms]' : 'grid-rows-[1fr]'}`}>
      <div className={`min-h-0 overflow-hidden transition-colors ${lebar ? 'border-b border-gray-100 dark:border-gray-800' : ''} ${terbuka && lebar ? 'bg-dongker-50 dark:bg-dongker-950' : lebar ? 'hover:bg-gray-50 dark:hover:bg-gray-800/40' : ''}`}>
        <div className={`flex items-center ${tinggi} ${lebar ? 'gap-4 pl-5 pr-2.5' : 'gap-3 px-5'}`}>
          <button type="button" onClick={onBuka} aria-expanded={lebar ? terbuka : undefined} aria-haspopup={lebar ? undefined : 'dialog'}
            className="flex-1 min-w-0 self-stretch flex flex-col justify-center gap-0.5 py-1.5 text-left focus-visible:-outline-offset-2">
            <span className="w-full flex items-center gap-1.5">
              <span className={`font-bold text-gray-900 dark:text-white ${lebar ? 'text-[15px] truncate' : 'text-base leading-snug line-clamp-2'}`}>{nama}</span>
              {item.note && <NoteIcon size={16} weight="fill" className="shrink-0 text-dongker-500 dark:text-dongker-300" aria-label="Ada catatan" />}
              {!lebar && <CaretRightIcon size={13} className="shrink-0 text-gray-500" />}
            </span>
            <span className="w-full flex items-center gap-2 text-[13px] font-medium text-gray-600 dark:text-gray-400">
              <span className={lebar ? 'truncate' : 'line-clamp-2 leading-snug'}>
                {item.address}{komponen && <span className={lebar ? 'min-[1480px]:hidden' : ''}>{item.address ? ' · ' : ''}{komponen}</span>}
              </span>
              {lebar && item.bpnt && <span className="shrink-0 text-xs font-bold text-dongker-500 dark:text-dongker-300">BPNT</span>}
            </span>
          </button>
          {lebar && (
            <div className="hidden min-[1480px]:block w-[180px] shrink-0 text-[13px] font-semibold text-gray-700 dark:text-gray-200">
              <span className="block truncate" title={komponen}>{komponen || 'Tanpa komponen'}</span>
              {dana > 0 && <span className="block font-num text-[15px] leading-tight tabular-nums text-gray-500 dark:text-gray-400">{formatRupiah(dana)}</span>}
            </div>
          )}
          <StatusKehadiran nama={nama} status={workingStatus(item)} onPilih={onStatus} lebar={lebar} />
          {lebar && (
            <button type="button" onClick={onBuka} aria-label={`${terbuka ? 'Tutup' : 'Buka'} rincian ${nama}`} aria-expanded={terbuka}
              className="shrink-0 w-10 h-10 rounded-[10px] flex items-center justify-center text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800 transition-colors">
              <CaretDownIcon size={18} className={`transition-transform duration-200 ${terbuka ? 'rotate-180' : ''}`} />
            </button>
          )}
        </div>
        {lebar && terbuka && children}
      </div>
    </div>
  );
}
