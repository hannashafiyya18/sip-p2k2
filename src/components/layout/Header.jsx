import React from 'react';
import AppLogo from '../ui/AppLogo';

// Header HP: pita dongker yang menyambung ke kepala halaman tiap tab (PageHead).
// Di laptop header disembunyikan — navigasi pindah ke SideRail. Halaman Input, Jurnal, Riwayat & Graduasi
// punya kepala sendiri sehingga header ini tidak dipasang di sana.
export default function Header({ menu }) {
  return (
    <header className="md:hidden bg-dongker-600 dark:bg-dongker-800 text-white pl-4 pr-2 pt-3 pb-1">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex items-center gap-2.5">
          <AppLogo size={36} onDark />
          <div className="min-w-0">
            <p className="font-extrabold text-[15px] leading-tight tracking-tight">SIP-P2K2</p>
            <p className="text-xs font-semibold text-dongker-200">Pendamping PKH · Mlati</p>
          </div>
        </div>
        {menu}
      </div>
    </header>
  );
}
