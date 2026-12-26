import React from 'react';
import { CaretDownIcon } from '@phosphor-icons/react';
import { formatRupiah } from '../../utils/helpers';

const KOMPONEN = [['SD', 'sd'], ['SMP', 'smp'], ['SMA', 'sma'], ['Lansia', 'lansia'], ['Balita', 'balita'], ['Bumil', 'hamil'], ['Disabilitas', 'disabilitas']];

/** Rincian buka-tutup: jumlah anggota per komponen dan estimasi dana daftar yang sedang tampil. */
export default function RincianDana({ stats }) {
  return (
    <details className="group/komp border-t border-gray-200 dark:border-gray-800">
      <summary className="list-none cursor-pointer min-h-[52px] py-2 flex items-center gap-3 text-sm font-semibold text-gray-700 dark:text-gray-200 [&::-webkit-details-marker]:hidden">
        <span className="flex-1 min-w-0">
          <span className="block">Komponen &amp; estimasi dana</span>
          <span className="block font-num text-[17px] leading-tight tabular-nums text-gray-600 dark:text-gray-400">{formatRupiah(stats.totalAid)}</span>
        </span>
        <CaretDownIcon size={16} className="shrink-0 text-gray-500 transition-transform group-open/komp:rotate-180" />
      </summary>
      <div className="grid grid-cols-4 gap-x-2 gap-y-3 pt-1">
        {[...KOMPONEN.map(([l, k]) => [l, stats.componentsCount[k] || 0]), ['Total', stats.totalComponents]].map(([l, n]) => (
          <div key={l} className="min-w-0">
            <p className="font-num font-bold text-xl leading-tight tabular-nums">{n}</p>
            <p className="text-xs font-medium text-gray-600 dark:text-gray-400">{l}</p>
          </div>
        ))}
      </div>
      <p className="pt-3 pb-3 text-xs leading-relaxed text-gray-600 dark:text-gray-400">Estimasi untuk {stats.total} KPM · rata-rata {formatRupiah(Math.round(stats.totalAid / stats.total))}/KPM</p>
    </details>
  );
}
