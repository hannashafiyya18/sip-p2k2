import React, { useEffect, useRef, useState } from 'react';

const BISA_FOKUS = 'textarea:not([disabled]), button:not([disabled]), input:not([disabled]), select:not([disabled]), summary, a[href]';

// Area yang benar-benar terlihat: menyusut saat papan ketik HP terbuka.
const areaTerlihat = () => {
  const v = window.visualViewport;
  return v ? { top: v.offsetTop, height: v.height } : { top: 0, height: window.innerHeight };
};

/**
 * Lembar yang naik dari bawah layar (HP). Lapisannya di atas navigasi bawah (z-50) tetapi di
 * bawah semua modal (z-60 ke atas), supaya konfirmasi & peringatan tidak pernah tertutup.
 * `kepala`: pengganti teks judul di layar (judul tetap dipakai pembaca layar).
 * `penuh`: untuk menulis — setinggi area di atas papan ketik, dengan tombol `awal` & `aksi` di kepala.
 */
export default function LembarBawah({ judul, kepala, awal, aksi, kaki, penuh = false, onTutup, children }) {
  const [area, setArea] = useState(areaTerlihat);
  useEffect(() => {
    const v = window.visualViewport;
    if (!penuh || !v) return undefined;
    const ubah = () => setArea(areaTerlihat());
    v.addEventListener('resize', ubah);
    v.addEventListener('scroll', ubah);
    return () => { v.removeEventListener('resize', ubah); v.removeEventListener('scroll', ubah); };
  }, [penuh]);
  const panelRef = useRef(null);
  const tutupRef = useRef(onTutup);
  useEffect(() => { tutupRef.current = onTutup; });

  useEffect(() => {
    const asal = document.activeElement;
    const overflowAwal = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    // Isian yang meminta fokus sendiri (autoFocus) dibiarkan supaya papan ketik langsung terbuka.
    if (!panelRef.current?.contains(asal)) panelRef.current?.focus({ preventScroll: true });
    const tombol = (e) => {
      if (e.key === 'Escape') { tutupRef.current(); return; }
      if (e.key !== 'Tab' || !panelRef.current?.contains(document.activeElement)) return;
      const isi = [...panelRef.current.querySelectorAll(BISA_FOKUS)].filter(el => el.getClientRects().length);
      if (!isi.length) return;
      const [awal, akhir] = [isi[0], isi[isi.length - 1]];
      if (e.shiftKey && (document.activeElement === awal || document.activeElement === panelRef.current)) { e.preventDefault(); akhir.focus(); }
      else if (!e.shiftKey && document.activeElement === akhir) { e.preventDefault(); awal.focus(); }
    };
    window.addEventListener('keydown', tombol);
    return () => {
      window.removeEventListener('keydown', tombol);
      document.body.style.overflow = overflowAwal;
      // Jangan merebut fokus dari dialog yang dibuka tepat setelah lembar ini ditutup.
      if (asal?.isConnected && document.activeElement === document.body) asal.focus?.({ preventScroll: true });
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[55] flex items-end justify-center" style={penuh ? { top: area.top, bottom: 'auto', height: area.height } : undefined}>
      <div className="fixed inset-0 bg-dongker-900/50 animate-in fade-in duration-200" onClick={onTutup} />
      <div ref={panelRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={judul}
        className={`relative w-full max-w-lg ${penuh ? 'h-[calc(100%-40px)]' : 'max-h-[90dvh]'} flex flex-col rounded-t-3xl bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus-visible:!outline-none animate-in slide-in-from-bottom-10 fade-in duration-300`}>
        <button type="button" onClick={onTutup} aria-label="Tutup" className="shrink-0 h-8 w-full flex items-center justify-center rounded-t-3xl">
          <span className="w-10 h-1 rounded-full bg-gray-300 dark:bg-gray-700" />
        </button>
        <div className="shrink-0 px-5 pb-2 min-h-[44px] flex items-center justify-between gap-3">
          {awal && <div className="flex-1 flex justify-start">{awal}</div>}
          {kepala || <h2 className={`font-extrabold min-w-0 ${awal ? 'text-base' : 'text-xl tracking-tight leading-snug'}`}>{judul}</h2>}
          {awal ? <div className="flex-1 flex justify-end">{aksi}</div> : aksi}
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-6">{children}</div>
        {kaki && <div className="shrink-0 px-5 pt-3 pb-safe border-t border-gray-200 dark:border-gray-800"><div className="pb-2">{kaki}</div></div>}
      </div>
    </div>
  );
}
