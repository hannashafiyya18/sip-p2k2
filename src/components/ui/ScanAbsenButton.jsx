import React, { useEffect, useRef, useState } from 'react';
import { CameraIcon, CaretDownIcon, CircleNotchIcon, ImageIcon, ScanIcon } from '@phosphor-icons/react';

// Atribut `capture` hanya berfungsi di HP/tablet. Di laptop kedua pilihan akan membuka jendela
// berkas yang sama, jadi di sana tombol langsung membuka pemilih berkas tanpa menu.
const layarSentuh = () => typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;

/** Tombol "Scan absen": foto lembar TTD dari kamera atau galeri. `onScan` menerima event input berkas. */
export default function ScanAbsenButton({ onScan, sibuk, terbuka, setTerbuka }) {
  const kameraRef = useRef(null);
  const galeriRef = useRef(null);
  const tombolRef = useRef(null);
  const [pakaiMenu] = useState(layarSentuh);

  useEffect(() => {
    if (!terbuka) return;
    const tutup = (e) => { if (e.key === 'Escape') { setTerbuka(false); tombolRef.current?.focus(); } };
    window.addEventListener('keydown', tutup);
    return () => window.removeEventListener('keydown', tutup);
  }, [terbuka, setTerbuka]);

  const pilih = (ref) => { setTerbuka(false); ref.current?.click(); };
  const opsi = [
    { ref: kameraRef, Icon: CameraIcon, judul: 'Ambil foto', ket: 'Pakai kamera sekarang' },
    { ref: galeriRef, Icon: ImageIcon, judul: 'Pilih dari galeri', ket: 'Bisa lebih dari satu halaman' },
  ];

  return (
    <div className="relative">
      <button ref={tombolRef} type="button" disabled={sibuk} onClick={() => (pakaiMenu ? setTerbuka(!terbuka) : pilih(galeriRef))}
        aria-label="Scan absen dari foto lembar tanda tangan" title="Baca kehadiran dari foto lembar tanda tangan" aria-expanded={pakaiMenu ? terbuka : undefined}
        className="h-[50px] xl:h-11 px-4 rounded-[14px] xl:rounded-xl xl:border xl:border-gray-300 xl:dark:border-gray-700 bg-dongker-50 xl:bg-white text-dongker-600 hover:bg-dongker-100 xl:hover:bg-gray-50 dark:bg-dongker-900 xl:dark:bg-gray-900 dark:text-dongker-200 dark:hover:bg-dongker-800 xl:dark:hover:bg-gray-800 font-bold text-sm flex items-center gap-1.5 whitespace-nowrap transition active:scale-95 disabled:opacity-50 disabled:pointer-events-none">
        {sibuk ? <CircleNotchIcon size={20} className="animate-spin" /> : <ScanIcon size={20} />}
        <span>Scan<span className="hidden sm:inline"> absen</span></span>
        {pakaiMenu && <CaretDownIcon size={15} className={`hidden sm:block transition-transform ${terbuka ? 'rotate-180' : ''}`} />}
      </button>
      <input ref={kameraRef} type="file" accept="image/*" capture="environment" className="hidden" aria-label="Foto lembar absen dari kamera" onChange={onScan} />
      <input ref={galeriRef} type="file" accept="image/*" multiple className="hidden" aria-label="Foto lembar absen dari galeri" onChange={onScan} />
      {terbuka && (
        <>
          <div className="fixed inset-0 z-[1] bg-black/30 animate-in fade-in duration-200" onClick={() => setTerbuka(false)} />
          <div className="fixed left-3 right-3 bottom-6 sm:bottom-auto sm:left-auto sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:w-72 z-[2] bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 p-2 animate-in fade-in duration-200">
            <p className="px-3 pt-2 pb-1.5 text-[13px] font-bold text-gray-600 dark:text-gray-300">Scan lembar tanda tangan</p>
            {/* eslint-disable-next-line no-unused-vars -- Icon dipakai sebagai komponen JSX */}
            {opsi.map(({ ref, Icon, judul, ket }) => (
              <button key={judul} type="button" onClick={() => pilih(ref)} className="w-full min-h-[56px] flex items-center gap-3.5 px-3 py-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700/60 transition text-left">
                <Icon size={20} className="shrink-0 text-gray-500 dark:text-gray-400" />
                <span className="min-w-0">
                  <span className="block text-[15px] font-bold leading-snug text-gray-900 dark:text-white">{judul}</span>
                  <span className="block text-[13px] leading-snug text-gray-600 dark:text-gray-300">{ket}</span>
                </span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
