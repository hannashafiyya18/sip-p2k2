import React, { useLayoutEffect, useRef, useState } from 'react';

/** Saringan Semua/Belum/Sudah. `lebar`: segmen (laptop); selain itu tab bergaris bawah (HP). */
export default function SaringKehadiran({ nilai, onPilih, jumlah, lebar }) {
  const ref = useRef(null);
  const [garis, setGaris] = useState(null);
  // Penanda mengikuti lebar tombol aktif, yang berubah bersama angkanya dan saat font termuat.
  useLayoutEffect(() => {
    const el = ref.current?.querySelector('[aria-pressed="true"]');
    if (!el) return;
    const ukur = () => setGaris({ x: el.offsetLeft, w: el.offsetWidth });
    ukur();
    const ro = new ResizeObserver(ukur);
    ro.observe(el); ro.observe(ref.current);
    return () => ro.disconnect();
  }, [nilai, lebar, jumlah.belum]);

  return (
    <div ref={ref} role="group" aria-label="Saring daftar KPM" className={`relative shrink-0 flex ${lebar ? 'h-11 p-[3px] rounded-[11px] bg-gray-100 dark:bg-gray-800' : 'h-[50px] gap-6 px-5'}`}>
      {garis && <span aria-hidden="true" style={{ width: garis.w, transform: `translateX(${garis.x}px)` }}
        className={`absolute left-0 transition-[transform,width] duration-300 ease-out ${lebar ? 'inset-y-[3px] rounded-lg bg-white shadow-sm dark:bg-gray-600' : 'bottom-0 h-[3px] bg-dongker-600 dark:bg-dongker-300'}`} />}
      {[['semua', 'Semua'], ['belum', 'Belum'], ['sudah', 'Sudah']].map(([k, l]) => {
        const on = nilai === k;
        return (
          <button key={k} type="button" aria-pressed={on} onClick={() => onPilih(k)}
            className={`relative flex items-center gap-1.5 transition-colors ${lebar ? 'px-3 text-[13px] rounded-lg' : 'text-sm'} ${on
              ? `font-bold ${lebar ? 'text-gray-900 dark:text-white' : 'text-dongker-600 dark:text-dongker-300'}` : 'font-semibold text-gray-600 dark:text-gray-400'}`}>
            {l}<span className="font-num font-semibold text-[17px] tabular-nums">{jumlah[k]}</span>
          </button>
        );
      })}
    </div>
  );
}
