import React from 'react';
import { CheckIcon, ThermometerSimpleIcon, XIcon } from '@phosphor-icons/react';
import { ATTENDANCE_STATUSES, ATTENDANCE_LABELS, ATTENDANCE_SHORT } from '../../utils/constants';

// Satu status selalu terbaca dengan warna DAN ikon yang sama: hijau = hadir, kuning = sakit, merah = alfa.
const GAYA = {
  HADIR: { Icon: CheckIcon, latar: 'bg-hadir-600 dark:bg-hadir-400', geser: 'translate-x-0' },
  SAKIT: { Icon: ThermometerSimpleIcon, latar: 'bg-sakit-600 dark:bg-sakit-300', geser: 'translate-x-full' },
  ALFA: { Icon: XIcon, latar: 'bg-alfa-600 dark:bg-alfa-400', geser: 'translate-x-[200%]' },
};
const ISI = 'text-white dark:text-gray-950';

/**
 * Tombol Hadir/Sakit/Alfa satu ketukan. Mengetuk status yang sedang aktif membatalkannya
 * (ditangani `onPilih`). `lebar`: segmen bertulisan (laptop); selain itu tiga tombol bulat (HP).
 */
export default function StatusKehadiran({ nama, status, onPilih, lebar }) {
  const judul = (s) => (status === s ? `Batalkan ${ATTENDANCE_LABELS[s]}` : `Tandai ${ATTENDANCE_LABELS[s]}`);
  if (lebar) {
    return (
      <div role="group" aria-label={`Kehadiran ${nama}`} className="relative shrink-0 flex w-[234px] h-10 p-[3px] rounded-[11px] bg-gray-100 dark:bg-gray-800">
        <span aria-hidden="true" className={`absolute left-[3px] inset-y-[3px] w-[calc((100%-6px)/3)] rounded-lg transition duration-200 ease-out ${status ? `${GAYA[status].latar} ${GAYA[status].geser} opacity-100` : 'opacity-0'}`} />
        {ATTENDANCE_STATUSES.map((s) => {
          const aktif = status === s;
          const { Icon } = GAYA[s];
          return (
            <button key={s} type="button" onClick={() => onPilih(s)} aria-pressed={aktif} title={judul(s)}
              className={`relative flex-1 rounded-lg flex items-center justify-center gap-1.5 text-[13px] transition-colors duration-200 ${aktif ? `font-bold ${ISI}` : 'font-semibold text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white'}`}>
              {aktif && <Icon size={14} weight="bold" className="shrink-0" />}{ATTENDANCE_LABELS[s]}
            </button>
          );
        })}
      </div>
    );
  }
  return (
    <div role="group" aria-label={`Kehadiran ${nama}`} className="shrink-0 flex gap-2">
      {ATTENDANCE_STATUSES.map((s) => {
        const aktif = status === s;
        const { Icon, latar } = GAYA[s];
        return (
          <button key={s} type="button" onClick={() => onPilih(s)} aria-pressed={aktif} aria-label={ATTENDANCE_LABELS[s]} title={judul(s)}
            className="relative w-[46px] h-[46px] rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 text-[15px] font-bold flex items-center justify-center active:scale-90 transition-transform">
            <span aria-hidden="true">{ATTENDANCE_SHORT[s]}</span>
            <span aria-hidden="true" className={`absolute inset-0 rounded-full flex items-center justify-center transition duration-200 ease-out ${latar} ${ISI} ${aktif ? 'scale-100 opacity-100' : 'scale-50 opacity-0'}`}>
              <Icon size={20} weight="bold" />
            </span>
          </button>
        );
      })}
    </div>
  );
}
