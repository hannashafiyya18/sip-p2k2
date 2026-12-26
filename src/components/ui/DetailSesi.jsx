import React from 'react';
import { CalendarBlankIcon, ClockIcon, MapPinIcon, EyeIcon, DownloadSimpleIcon, CircleNotchIcon, CaretRightIcon } from '@phosphor-icons/react';
import FotoSesi from './FotoSesi';
import HitungStatus from './HitungStatus';
import RincianDana from './RincianDana';

/** Isi lembar "Sesi pertemuan" di HP. */
export default function DetailSesi({ sesi, stats, att, form }) {
  const { currentConfig, isCompressing, handlePhotoUpload, generateAbsensiPDF, isGeneratingPDF } = form;
  const info = [
    { Icon: CalendarBlankIcon, teks: sesi.panjang },
    { Icon: ClockIcon, teks: sesi.jam || 'Jam belum diisi' },
    { Icon: MapPinIcon, teks: currentConfig.tempat || 'Tempat belum diisi' },
  ];
  const cetak = [
    { label: 'Preview Absensi', mode: 'preview', Icon: EyeIcon },
    { label: 'Unduh Absensi', mode: 'download', Icon: DownloadSimpleIcon },
  ];
  return (
    <div className="space-y-5 pt-1">
      <div className="space-y-3">
        <p className="text-base font-bold leading-snug">{currentConfig.materi || 'Materi belum dipilih'}</p>
        {info.map((i) => (
          <p key={i.teks} className="flex items-center gap-2.5 text-sm font-medium text-gray-700 dark:text-gray-200"><i.Icon size={18} className="shrink-0 text-gray-500 dark:text-gray-400" />{i.teks}</p>
        ))}
      </div>
      {stats.total > 0 && <div className="py-4 border-y border-gray-200 dark:border-gray-800"><HitungStatus att={att} /></div>}
      <FotoSesi foto={currentConfig.fotoKegiatan} sibuk={isCompressing} onUnggah={handlePhotoUpload} />
      <div>
        {stats.total > 0 && <RincianDana stats={stats} />}
        <div className="divide-y divide-gray-100 dark:divide-gray-800 border-t border-gray-200 dark:border-gray-800">
          {cetak.map((c) => (
            <button key={c.mode} type="button" onClick={() => generateAbsensiPDF(c.mode)} disabled={isGeneratingPDF} className="w-full min-h-[58px] flex items-center gap-3.5 text-left text-[15px] font-semibold disabled:opacity-60">
              {isGeneratingPDF ? <CircleNotchIcon size={22} className="shrink-0 animate-spin" /> : <c.Icon size={22} className="shrink-0 text-dongker-600 dark:text-dongker-300" />}
              <span className="flex-1">{c.label}</span>
              <CaretRightIcon size={16} className="text-gray-500" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
