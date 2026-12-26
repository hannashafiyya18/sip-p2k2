import React from 'react';
import { CheckCircleIcon, CircleDashedIcon } from '@phosphor-icons/react';

/** Bilah hadir / sakit / alfa. Sisa abu-abu = tidak hadir pada data lama yang belum dibedakan. */
export function BilahKehadiran({ c, className = 'h-1' }) {
  return (
    <span aria-hidden="true" className={`flex w-full rounded-full overflow-hidden bg-gray-200 dark:bg-gray-700 ${className}`}>
      {[['hadir', 'bg-hadir-600 dark:bg-hadir-400'], ['sakit', 'bg-sakit-500 dark:bg-sakit-300'], ['alfa', 'bg-alfa-600 dark:bg-alfa-400']].map(([k, w]) => c[k] > 0 && (
        <span key={k} className={w} style={{ width: `${(c[k] / c.total) * 100}%` }} />
      ))}
    </span>
  );
}

export function StatusSiks({ sudah }) {
  return sudah
    ? <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-gray-600 dark:text-gray-400"><CheckCircleIcon size={17} weight="fill" className="shrink-0 text-dongker-500 dark:text-dongker-300" />Sudah SIKS</span>
    : <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-bold text-gray-900 dark:text-white"><CircleDashedIcon size={17} className="shrink-0 text-gray-500 dark:text-gray-400" />Belum SIKS</span>;
}
