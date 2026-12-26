import React from 'react';
import { CheckIcon, ThermometerIcon, XIcon } from '@phosphor-icons/react';
import { formatRupiah, calculateTotalAid, workingStatus, ringkasKomponen } from '../../utils/helpers';

const STATUS = {
  HADIR: { label: 'Hadir', Icon: CheckIcon, warna: 'text-hadir-600 dark:text-hadir-400' },
  SAKIT: { label: 'Sakit', Icon: ThermometerIcon, warna: 'text-sakit-600 dark:text-sakit-300' },
  ALFA: { label: 'Alfa', Icon: XIcon, warna: 'text-alfa-600 dark:text-alfa-400' },
};

/** Isi lengkap satu catatan beserta data singkat KPM-nya (panel kanan laptop & lembar baca HP). */
export default function IsiCatatan({ item }) {
  const status = STATUS[workingStatus(item)];
  const dana = calculateTotalAid(item.components);
  const diubah = item.noteUpdatedAt ? new Date(item.noteUpdatedAt) : null;
  return (
    <>
      <p className="whitespace-pre-line break-words text-base font-medium leading-[1.65] text-gray-900 dark:text-white">{item.note}</p>
      <p className="mt-3 text-[13px] font-medium text-gray-600 dark:text-gray-400">
        {diubah
          ? `Diubah ${diubah.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}, ${diubah.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`
          : 'Tanggal catatan tidak tersimpan'}
      </p>
      <dl className="mt-5 pt-5 border-t border-gray-200 dark:border-gray-800 space-y-3 text-sm [&>div]:flex [&>div]:items-baseline [&>div]:justify-between [&>div]:gap-6 [&_dt]:shrink-0 [&_dt]:font-medium [&_dt]:text-gray-600 dark:[&_dt]:text-gray-400 [&_dd]:text-right [&_dd]:font-bold">
        <div><dt>Komponen</dt><dd>{ringkasKomponen(item.components) || 'Tanpa komponen'}</dd></div>
        {dana > 0 && <div><dt>Estimasi bantuan</dt><dd className="tabular-nums">{formatRupiah(dana)}</dd></div>}
        <div>
          <dt>Sesi ini</dt>
          <dd className={status ? `flex items-center gap-1.5 ${status.warna}` : ''}>{status ? <><status.Icon size={15} weight="bold" />{status.label}</> : 'Belum ditandai'}</dd>
        </div>
      </dl>
    </>
  );
}
