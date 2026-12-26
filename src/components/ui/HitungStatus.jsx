import React from 'react';

const STATUS = [
  ['hadir', 'Hadir', 'text-hadir-600 dark:text-hadir-400'],
  ['sakit', 'Sakit', 'text-sakit-600 dark:text-sakit-300'],
  ['alfa', 'Alfa', 'text-alfa-600 dark:text-alfa-400'],
  ['belum', 'Belum', 'text-gray-600 dark:text-gray-300'],
];

/** Empat angka kehadiran sesi berjalan. "Belum" penting: menunjukkan KPM yang terlewat. */
export default function HitungStatus({ att }) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {STATUS.map(([k, l, warna]) => (
        <div key={k}>
          <p className={`font-num font-bold text-[28px] leading-tight tabular-nums ${warna}`}>{att[k]}</p>
          <p className="text-[13px] font-medium text-gray-600 dark:text-gray-400">{l}</p>
        </div>
      ))}
    </div>
  );
}
