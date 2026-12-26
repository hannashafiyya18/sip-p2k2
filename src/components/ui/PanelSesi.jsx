import React from 'react';
import { PencilSimpleIcon, XIcon, ArchiveIcon } from '@phosphor-icons/react';
import DateBlock from './DateBlock';
import CountUp from './CountUp';
import FotoSesi from './FotoSesi';
import HitungStatus from './HitungStatus';
import RincianDana from './RincianDana';
import SesiForm from './SesiForm';

const UTAMA = 'w-full h-12 rounded-xl bg-dongker-600 hover:bg-dongker-700 text-white dark:bg-dongker-300 dark:text-dongker-950 dark:hover:bg-dongker-200 font-bold text-[15px] flex items-center justify-center gap-2 active:scale-[0.98] transition';

/** Panel kanan (laptop): ringkasan sesi pertemuan, atau formulirnya saat `ubah`. */
export default function PanelSesi({ sesi, stats, att, ditandai, ubah, onUbah, onSelesai, onSimpan, form }) {
  const { currentConfig, isCompressing, handlePhotoUpload } = form;
  return (
    <aside aria-label={ubah ? 'Ubah sesi' : 'Sesi pertemuan'} className="w-[348px] shrink-0 h-full flex flex-col bg-white dark:bg-gray-900 border-l border-gray-200 dark:border-gray-800 text-gray-900 dark:text-white">
      <div className="shrink-0 px-6 pt-5 pb-3 flex items-center justify-between gap-3">
        <h2 className="text-lg font-extrabold tracking-tight">{ubah ? 'Ubah sesi' : 'Sesi pertemuan'}</h2>
        {ubah
          ? <button type="button" onClick={onSelesai} aria-label="Tutup formulir sesi" className="w-11 h-11 -mr-2.5 rounded-xl flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition"><XIcon size={20} /></button>
          : <button type="button" onClick={onUbah} aria-label="Ubah sesi" className="h-11 px-3 -mr-3 rounded-xl flex items-center gap-1.5 text-sm font-bold text-dongker-600 dark:text-dongker-200 hover:bg-dongker-50 dark:hover:bg-gray-800 transition"><PencilSimpleIcon size={18} />Ubah</button>}
      </div>

      <div key={ubah ? 'form' : 'ringkas'} className="flex-1 min-h-0 overflow-y-auto custom-scrollbar px-6 pb-5 animate-in fade-in duration-200">
        {ubah ? <div className="pt-2"><SesiForm {...form} /></div> : (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <DateBlock size="lg" day={sesi.day} label={sesi.hari} />
              <div className="min-w-0">
                <p className="text-[15px] font-bold">{sesi.bulan}</p>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400 tabular-nums">{sesi.jam || 'Jam belum diisi'}</p>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400 line-clamp-2">{currentConfig.tempat || 'Tempat belum diisi'}</p>
              </div>
            </div>
            <p className="text-[15px] font-bold leading-snug">{currentConfig.materi || 'Materi belum dipilih'}</p>
            <FotoSesi foto={currentConfig.fotoKegiatan} sibuk={isCompressing} onUnggah={handlePhotoUpload} />
            {stats.total > 0 && (
              <>
                <div className="pt-5 border-t border-gray-200 dark:border-gray-800">
                  <p className="flex items-baseline gap-2">
                    <CountUp value={ditandai} className="font-num font-bold text-[44px] leading-[0.9] tabular-nums" />
                    <span className="text-sm font-semibold text-gray-600 dark:text-gray-400">dari {stats.total} ditandai</span>
                  </p>
                  <div className="my-4 h-2.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden flex gap-0.5" role="progressbar" aria-valuenow={Math.round((ditandai / stats.total) * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Kemajuan penandaan kehadiran">
                    {[['hadir', 'bg-hadir-600 dark:bg-hadir-400'], ['sakit', 'bg-sakit-500 dark:bg-sakit-300'], ['alfa', 'bg-alfa-600 dark:bg-alfa-400']].map(([k, c]) => att[k] > 0 && (
                      <div key={k} className={`${c} h-full transition-all duration-500`} style={{ width: `${(att[k] / stats.total) * 100}%` }} />
                    ))}
                  </div>
                  <HitungStatus att={att} />
                </div>
                <RincianDana stats={stats} />
              </>
            )}
          </div>
        )}
      </div>

      {(ubah || stats.total > 0) && (
        <div className="shrink-0 px-6 py-5 border-t border-gray-200 dark:border-gray-800">
          {ubah ? <button type="button" onClick={onSelesai} className={UTAMA}>Selesai</button> : (
            <>
              <p className={`text-sm font-bold ${att.belum > 0 ? 'text-sakit-600 dark:text-sakit-300' : 'text-hadir-600 dark:text-hadir-400'}`}>{att.belum > 0 ? `${att.belum} KPM belum ditandai` : 'Semua KPM sudah ditandai'}</p>
              <p className="text-[13px] font-medium text-gray-600 dark:text-gray-400 mt-0.5 mb-3">Arsipkan ke Riwayat, lalu ceklis dikosongkan</p>
              <button type="button" onClick={onSimpan} className={UTAMA}><ArchiveIcon size={20} weight="fill" />Simpan sesi</button>
            </>
          )}
        </div>
      )}
    </aside>
  );
}
