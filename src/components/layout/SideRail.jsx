import React, { useState } from 'react';
import { GearSixIcon, CloudCheckIcon, CloudSlashIcon } from '@phosphor-icons/react';
import AppLogo from '../ui/AppLogo';
import ViewMenu from './ViewMenu';
import { NAV_ITEMS } from './navItems';

const TINGGI = 44; // tinggi satu baris menu
const JARAK = 6;   // jarak antar baris

// Rail samping (laptop): hanya halaman harian. Alat & pengaturan ada di menu kartu Pendamping.
export default function SideRail({
  activeTab, setActiveTab, counts = {},
  showViewMenu, setShowViewMenu,
  user, handleLogin, cloudOffline, perluCadangan, ...menu
}) {
  // Penanda halaman aktif meluncur antar menu. Saat halaman alat dibuka (kelompok/data)
  // tidak ada menu yang aktif: penanda memudar di tempat terakhirnya.
  const idx = NAV_ITEMS.findIndex(n => n.id === activeTab);
  const [penanda, setPenanda] = useState({ idx: Math.max(idx, 0), naik: false });
  if (idx >= 0 && idx !== penanda.idx) setPenanda({ idx, naik: idx < penanda.idx });
  const atas = penanda.idx * (TINGGI + JARAK);
  const diHalamanAlat = idx < 0;

  return (
    <aside className="hidden md:flex fixed inset-y-0 left-0 z-40 w-[248px] flex-col bg-dongker-600 dark:bg-dongker-800 text-white px-3 pt-6 pb-3">
      <div className="flex items-center gap-3 pl-[7px] pb-7">
        <AppLogo size={40} onDark />
        <div className="min-w-0">
          <p className="font-extrabold text-[17px] leading-tight tracking-tight">SIP-P2K2</p>
          <p className="text-xs font-medium text-dongker-300">Pendamping PKH · Mlati</p>
        </div>
      </div>

      <nav aria-label="Navigasi utama" className={`rel-menu relative ${penanda.naik ? 'naik' : ''}`}
        style={{ '--atas': `${atas}px`, '--bawah': `${atas + TINGGI}px` }}>
        <div className="flex flex-col gap-1.5">
          {NAV_ITEMS.map((item) => (
            <button key={item.id} type="button" onClick={() => setActiveTab(item.id)} aria-current={activeTab === item.id ? 'page' : undefined}
              className="h-11 pl-[7px] pr-3 rounded-xl flex items-center gap-2.5 text-[15px] font-semibold text-white hover:bg-white/10 active:bg-white/[0.14] focus-visible:outline-white transition-colors">
              <span className="w-[30px] h-[30px] flex items-center justify-center text-dongker-200"><item.Icon size={22} /></span>
              <span className="flex-1 text-left">{item.label}</span>
              {counts[item.id] != null && <span className="font-num font-semibold text-[17px] tabular-nums text-dongker-200">{counts[item.id]}</span>}
            </button>
          ))}
        </div>
        <div aria-hidden="true" className={`rel-penanda absolute inset-0 pointer-events-none flex flex-col gap-1.5 bg-dongker-500 transition-opacity duration-200 ${diHalamanAlat ? 'opacity-0' : ''}`}>
          {NAV_ITEMS.map((item) => (
            <div key={item.id} className="h-11 pl-[7px] pr-3 flex items-center gap-2.5 text-[15px] font-bold">
              <span className="w-[30px] h-[30px] rounded-[7px] flex items-center justify-center bg-white text-dongker-600"><item.Icon size={22} weight="fill" /></span>
              <span className="flex-1">{item.label}</span>
              {counts[item.id] != null && <span className="font-num font-semibold text-[17px] tabular-nums">{counts[item.id]}</span>}
            </div>
          ))}
        </div>
      </nav>

      <div className="flex-1" />

      <div className="relative">
        {user && !user.isAnonymous ? (
          <button type="button" onClick={() => setShowViewMenu(!showViewMenu)} aria-haspopup="true" aria-expanded={showViewMenu}
            title="Alat & pengaturan"
            className={`w-full h-[60px] px-3 rounded-[14px] flex items-center gap-3 text-left focus-visible:outline-white transition-colors ${showViewMenu || diHalamanAlat ? 'bg-dongker-500' : 'bg-white/[0.08] hover:bg-white/[0.14]'}`}>
            <span className="w-9 h-9 rounded-lg bg-white text-dongker-600 font-extrabold flex items-center justify-center shrink-0">{(user.displayName || user.email || 'P').charAt(0).toUpperCase()}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold truncate">{user.displayName || 'Pendamping'}</span>
              <span className={`flex items-center gap-1 text-xs font-semibold ${cloudOffline ? 'text-sakit-300' : 'text-dongker-200'}`}>
                {cloudOffline ? <CloudSlashIcon size={14} weight="fill" /> : <CloudCheckIcon size={14} weight="fill" />}
                {cloudOffline ? 'Cloud terputus' : 'Tersinkron'}
              </span>
            </span>
            <span className="relative shrink-0 text-dongker-200">
              <GearSixIcon size={22} />
              {perluCadangan && <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-sakit-300"><span className="sr-only">Data perlu dicadangkan</span></span>}
            </span>
          </button>
        ) : (
          <div className="flex gap-2">
            <button type="button" onClick={handleLogin} className="flex-1 h-11 rounded-xl bg-white text-dongker-600 font-bold text-sm flex items-center justify-center">Login</button>
            <button type="button" onClick={() => setShowViewMenu(!showViewMenu)} aria-label="Alat & pengaturan" aria-expanded={showViewMenu} className="w-11 h-11 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center"><GearSixIcon size={20} /></button>
          </div>
        )}
        {showViewMenu && (
          <ViewMenu placement="up" onClose={() => setShowViewMenu(false)} setActiveTab={setActiveTab} user={user} perluCadangan={perluCadangan} {...menu} />
        )}
      </div>
    </aside>
  );
}
