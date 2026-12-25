import React from 'react';
import { Settings, UserX } from 'lucide-react';
import ViewMenu from './ViewMenu';
import AppLogo from '../ui/AppLogo';

// Header HP: pita dongker yang menyambung ke kepala halaman tiap tab (PageHead).
// Di laptop header disembunyikan — navigasi pindah ke SideRail.
export default function Header({
  setActiveTab,
  isInstallable, handleInstallClick,
  onOpenImport,
  showViewMenu, setShowViewMenu,
  viewSettings, setViewSettings,
  setShowReportConfig, setIsConfigOpen,
  user, handleLogin, handleLogout, perluCadangan
}) {
  return (
    <header className="md:hidden bg-dongker-600 dark:bg-dongker-800 text-white px-4 pt-3 pb-1">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex items-center gap-2.5">
          <AppLogo size={36} onDark />
          <div className="min-w-0">
            <p className="font-extrabold text-[15px] leading-tight tracking-tight">SIP-P2K2</p>
            <p className="text-xs font-semibold text-dongker-200">Pendamping PKH · Mlati</p>
          </div>
        </div>

        <div className="flex items-center gap-2 relative">
          {user?.isAnonymous && (
            <button onClick={handleLogin} title="Data hanya tersimpan di perangkat ini dan TIDAK tersinkron antar perangkat. Klik untuk login Google." className="h-11 px-3 rounded-xl bg-sakit-100 text-sakit-800 font-bold text-xs flex items-center gap-1.5 active:scale-95 transition">
              <UserX size={15} /> Mode Tamu
            </button>
          )}
          {!user && (
            <button onClick={handleLogin} className="h-11 px-4 rounded-xl bg-white text-dongker-600 font-bold text-sm active:scale-95 transition">Login</button>
          )}
          <button onClick={() => setShowViewMenu(!showViewMenu)} aria-label="Pengaturan" aria-expanded={showViewMenu} className="w-11 h-11 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center active:scale-95 transition">
            <Settings size={19} />
          </button>
          {showViewMenu && (
            <ViewMenu
              placement="down" onClose={() => setShowViewMenu(false)}
              viewSettings={viewSettings} setViewSettings={setViewSettings}
              isInstallable={isInstallable} handleInstallClick={handleInstallClick} onOpenImport={onOpenImport}
              setShowReportConfig={setShowReportConfig} setIsConfigOpen={setIsConfigOpen} setActiveTab={setActiveTab}
              user={user} handleLogout={handleLogout} perluCadangan={perluCadangan}
            />
          )}
        </div>
      </div>
    </header>
  );
}
