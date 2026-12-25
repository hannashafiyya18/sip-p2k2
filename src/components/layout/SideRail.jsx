import React from 'react';
import { Users, NotebookPen, CalendarDays, GraduationCap, Upload, Wrench, Settings, UserX, Layers, DatabaseBackup } from 'lucide-react';
import AppLogo from '../ui/AppLogo';
import ViewMenu from './ViewMenu';

const NAV = [
  { id: 'input', label: 'Input', Icon: Users },
  { id: 'jurnal', label: 'Jurnal', Icon: NotebookPen },
  { id: 'history', label: 'Riwayat', Icon: CalendarDays },
  { id: 'graduasi', label: 'Graduasi', Icon: GraduationCap },
];

// Rail samping (laptop): navigasi utama + alat yang di HP ada di menu Pengaturan.
export default function SideRail({
  activeTab, setActiveTab, counts = {},
  onOpenImport, setShowReportConfig, setIsConfigOpen,
  showViewMenu, setShowViewMenu, viewSettings, setViewSettings,
  isInstallable, handleInstallClick,
  user, handleLogin, handleLogout, cloudOffline, perluCadangan,
}) {
  const tool = 'w-full h-10 px-3 rounded-lg flex items-center gap-3 text-sm font-semibold text-dongker-200 hover:bg-white/10 hover:text-white transition';
  return (
    <aside className="hidden md:flex fixed inset-y-0 left-0 z-40 w-[248px] flex-col gap-7 bg-dongker-600 dark:bg-dongker-800 text-white px-4 py-6">
      <div className="flex items-center gap-3 px-2">
        <AppLogo size={44} onDark />
        <div className="min-w-0">
          <p className="font-extrabold text-[17px] leading-tight tracking-tight">SIP-P2K2</p>
          <p className="text-xs font-semibold text-dongker-200">Pendamping PKH · Mlati</p>
        </div>
      </div>

      <nav className="flex flex-col gap-1" aria-label="Navigasi utama">
        {/* eslint-disable-next-line no-unused-vars -- Icon dipakai sebagai komponen JSX */}
        {NAV.map(({ id, label, Icon }) => {
          const on = activeTab === id;
          return (
            <button key={id} onClick={() => setActiveTab(id)} aria-current={on ? 'page' : undefined}
              className={`h-11 px-3 rounded-[10px] flex items-center gap-3 text-[15px] transition ${on ? 'bg-white text-dongker-600 font-bold' : 'text-white font-semibold hover:bg-white/10'}`}>
              <Icon size={19} strokeWidth={on ? 2.4 : 2} className={on ? '' : 'text-dongker-200'} />
              <span className="flex-1 text-left">{label}</span>
              {counts[id] != null && <span className={`font-num font-bold text-[15px] tabular-nums ${on ? 'text-gray-500' : 'text-dongker-200'}`}>{counts[id]}</span>}
            </button>
          );
        })}
      </nav>

      <div className="flex-1" />

      <div className="flex flex-col gap-0.5">
        <button onClick={onOpenImport} className={tool}>
          <Upload size={17} /> Import CSV / Excel
        </button>
        <button onClick={() => setActiveTab('kelompok')} aria-current={activeTab === 'kelompok' ? 'page' : undefined}
          className={`${tool} ${activeTab === 'kelompok' ? 'bg-white/15 text-white' : ''}`}>
          <Layers size={17} /> Kelola kelompok
        </button>
        <button onClick={() => { setShowReportConfig(true); setIsConfigOpen(true); setActiveTab('input'); }} className={tool}>
          <Wrench size={17} /> Konfigurasi laporan
        </button>
        <button onClick={() => setActiveTab('data')} aria-current={activeTab === 'data' ? 'page' : undefined}
          className={`${tool} ${activeTab === 'data' ? 'bg-white/15 text-white' : ''}`}>
          <DatabaseBackup size={17} /> <span className="flex-1 text-left">Data &amp; cadangan</span>
          {perluCadangan && <span title="Cadangan sudah lama atau belum ada" className="w-2 h-2 rounded-full bg-sakit-300"><span className="sr-only">Perlu dicadangkan</span></span>}
        </button>
      </div>

      <div className="relative">
        {user && !user.isAnonymous ? (
          <button onClick={() => setShowViewMenu(!showViewMenu)} aria-expanded={showViewMenu} className="w-full p-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] flex items-center gap-3 text-left transition">
            <span className="w-9 h-9 rounded-[10px] bg-white text-dongker-600 font-extrabold flex items-center justify-center shrink-0">{(user.displayName || user.email || 'P').charAt(0).toUpperCase()}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold truncate">{user.displayName || 'Pendamping'}</span>
              <span className={`block text-xs font-semibold truncate ${cloudOffline ? 'text-sakit-300' : 'text-dongker-200'}`}>{cloudOffline ? 'Cloud terputus' : 'Tersinkron'}</span>
            </span>
            <Settings size={17} className="text-dongker-200 shrink-0" />
          </button>
        ) : (
          <div className="flex gap-2">
            <button onClick={handleLogin} className="flex-1 h-11 rounded-xl bg-white text-dongker-600 font-bold text-sm flex items-center justify-center gap-2">
              {user?.isAnonymous && <UserX size={16} />}{user?.isAnonymous ? 'Mode Tamu · Login' : 'Login'}
            </button>
            <button onClick={() => setShowViewMenu(!showViewMenu)} aria-label="Pengaturan" className="w-11 h-11 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center"><Settings size={18} /></button>
          </div>
        )}
        {showViewMenu && (
          <ViewMenu
            placement="up" onClose={() => setShowViewMenu(false)}
            viewSettings={viewSettings} setViewSettings={setViewSettings}
            isInstallable={isInstallable} handleInstallClick={handleInstallClick} onOpenImport={onOpenImport}
            setShowReportConfig={setShowReportConfig} setIsConfigOpen={setIsConfigOpen} setActiveTab={setActiveTab}
            user={user} handleLogout={handleLogout} perluCadangan={perluCadangan}
          />
        )}
      </div>
    </aside>
  );
}
