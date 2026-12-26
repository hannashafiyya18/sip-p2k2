import React, { useState } from 'react';
import { CaretDownIcon, UploadSimpleIcon, EyeIcon, DownloadSimpleIcon, CircleNotchIcon } from '@phosphor-icons/react';
import { PKH_MODULES } from '../../utils/constants';
import FotoSesi from './FotoSesi';

const MODUL_ADAPTIF = 'P2K2 Adaptif / Materi Tambahan';
const KOTAK = 'w-full min-w-0 h-11 max-xl:h-12 px-3 rounded-[11px] border border-gray-200 bg-white text-[15px] max-xl:text-base font-semibold text-gray-900 outline-none transition focus:border-dongker-500 focus:ring-1 focus:ring-dongker-500 placeholder:font-medium placeholder:text-gray-500 dark:bg-gray-900 dark:border-gray-700 dark:text-white';
const LABEL = 'block space-y-1.5 text-[13px] font-semibold text-gray-600 dark:text-gray-300';

/** Isian detail sesi & laporan. Setiap perubahan langsung tersimpan lewat handler dari App. */
export default function SesiForm({
  currentConfig, handleConfigChange, handlePendampingChange, selectedModule, setSelectedModule,
  isCompressing, handlePhotoUpload, handleLogoKiriUpload, handleLogoKananUpload,
  autoAssess, setAutoAssess, generateAbsensiPDF, isGeneratingPDF,
}) {
  const [kopTerbuka, setKopTerbuka] = useState(false);
  const awalan = `Modul ${selectedModule} - `;
  const topik = currentConfig.materi ? currentConfig.materi.split(awalan)[1] || '' : '';
  const ubahTopik = (e) => handleConfigChange('materi', e.target.value ? awalan + e.target.value : '');

  return (
    <div className="space-y-4">
      <div className="relative">
        <label className={LABEL}><span className="block">Tanggal</span>
          <input type="date" value={currentConfig.tanggal} onChange={e => handleConfigChange('tanggal', e.target.value)} className={KOTAK} />
        </label>
        <button type="button" onClick={() => handleConfigChange('tanggal', new Date().toISOString().split('T')[0])} className="absolute -top-2.5 right-0 h-9 px-1 text-[13px] font-bold text-dongker-500 dark:text-dongker-300 hover:underline">Hari ini</button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className={LABEL}><span className="block">Jam mulai</span>
          <input type="time" value={currentConfig.jamMulai || ''} onChange={e => handleConfigChange('jamMulai', e.target.value)} className={KOTAK} />
        </label>
        <label className={LABEL}><span className="block">Jam selesai</span>
          <input type="time" value={currentConfig.jamSelesai || ''} onChange={e => handleConfigChange('jamSelesai', e.target.value)} className={KOTAK} />
        </label>
      </div>
      <label className={LABEL}><span className="block">Tempat</span>
        <input type="text" value={currentConfig.tempat} onChange={e => handleConfigChange('tempat', e.target.value)} placeholder="Rumah Ketua Kelompok" className={KOTAK} />
      </label>
      <label className={LABEL}><span className="block">Modul</span>
        <select value={selectedModule} onChange={e => { setSelectedModule(e.target.value); if (e.target.value !== selectedModule) handleConfigChange('materi', ''); }} className={KOTAK}>
          <option value="">Pilih Modul...</option>{Object.keys(PKH_MODULES).map(m => <option key={m} value={m}>{m}</option>)}
        </select>
      </label>
      {selectedModule === MODUL_ADAPTIF ? (
        <label className={LABEL}><span className="block">Topik materi</span>
          <input type="text" value={topik} onChange={ubahTopik} placeholder="Misal: Literasi Keuangan Digital" className={KOTAK} />
        </label>
      ) : selectedModule ? (
        <label className={LABEL}><span className="block">Sesi</span>
          <select value={topik} onChange={ubahTopik} className={KOTAK}>
            <option value="">Pilih Sesi...</option>{PKH_MODULES[selectedModule].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
      ) : null}

      <FotoSesi foto={currentConfig.fotoKegiatan} sibuk={isCompressing} onUnggah={handlePhotoUpload} />

      <label className="flex items-start gap-3 cursor-pointer">
        <span className="flex-1 min-w-0">
          <span className="block text-sm font-bold">Penilaian otomatis</span>
          <span className="block text-[13px] leading-relaxed text-gray-600 dark:text-gray-400 mt-0.5">Saat kehadiran diisi massal (scan foto / hadir semua): hadir = <b>Baik</b>, komponen lansia tunggal = <b>Kurang</b>, absen = <b>Tidak Dapat Dinilai</b>. Penilaian yang sudah Anda koreksi manual tidak akan ditimpa.</span>
        </span>
        <span className="relative shrink-0 mt-0.5">
          <input type="checkbox" role="switch" checked={autoAssess} onChange={e => setAutoAssess(e.target.checked)} className="peer sr-only" />
          <span className="block w-11 h-[26px] rounded-full bg-gray-400 peer-checked:bg-dongker-600 dark:peer-checked:bg-dongker-400 peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-dongker-500 transition-colors" />
          <span className="absolute top-[3px] left-[3px] w-5 h-5 rounded-full bg-white transition-transform peer-checked:translate-x-[18px]" />
        </span>
      </label>

      <div className="border-y border-gray-200 dark:border-gray-800">
        <button type="button" onClick={() => setKopTerbuka(v => !v)} aria-expanded={kopTerbuka} className="w-full min-h-[48px] flex items-center gap-1.5 text-left text-sm font-bold">
          Identitas &amp; Kop <span className="flex-1 text-[13px] font-medium text-gray-600 dark:text-gray-400">atur sekali</span>
          <CaretDownIcon size={16} className={`text-gray-500 transition-transform ${kopTerbuka ? 'rotate-180' : ''}`} />
        </button>
        {kopTerbuka && (
          <div className="pt-1 pb-4 space-y-4">
            <label className={LABEL}><span className="block">Nama Pendamping <span className="font-medium">· berlaku semua kelompok</span></span>
              <input type="text" value={currentConfig.pendamping || ''} onChange={e => handlePendampingChange(e.target.value)} placeholder="Nama pendamping" className={KOTAK} />
            </label>
            {[['Logo Kiri', '(Kemensos)', currentConfig.logoKiri, handleLogoKiriUpload], ['Logo Kanan', '(PKH/Siger)', currentConfig.logoKanan, handleLogoKananUpload]].map(([l, ket, gambar, unggah]) => (
              <div key={l} className="flex items-center gap-3">
                <span className="flex-1 min-w-0 text-[13px] font-semibold text-gray-600 dark:text-gray-300">{l} <span className="font-medium">{ket}</span></span>
                <span className="h-11 w-20 px-2 rounded-[11px] border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 flex items-center justify-center">
                  {gambar ? <img src={gambar} alt={`${l} saat ini`} className="max-h-8 object-contain" /> : <span className="text-xs font-medium text-gray-600 dark:text-gray-400">Kosong</span>}
                </span>
                <label title={`Unggah ${l}`} className="h-11 w-11 shrink-0 rounded-[11px] flex items-center justify-center bg-dongker-50 text-dongker-600 hover:bg-dongker-100 dark:bg-gray-800 dark:text-dongker-200 cursor-pointer focus-within:ring-2 focus-within:ring-dongker-500">
                  <UploadSimpleIcon size={18} /><input type="file" accept="image/*" aria-label={`Unggah ${l}`} className="sr-only" onChange={unggah} />
                </label>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {[{ label: 'Preview Absensi', mode: 'preview', Icon: EyeIcon }, { label: 'Unduh Absensi', mode: 'download', Icon: DownloadSimpleIcon }].map((c) => (
          <button key={c.mode} type="button" onClick={() => generateAbsensiPDF(c.mode)} disabled={isGeneratingPDF}
            className="min-h-[46px] px-1.5 rounded-xl border border-gray-200 dark:border-gray-700 text-[13px] font-bold text-dongker-600 dark:text-dongker-200 hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center justify-center gap-1.5 transition disabled:opacity-60">
            {isGeneratingPDF ? <CircleNotchIcon size={16} className="animate-spin" /> : <c.Icon size={16} />}{c.label}
          </button>
        ))}
      </div>
    </div>
  );
}
