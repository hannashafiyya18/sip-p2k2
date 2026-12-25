import React from 'react';
import { Sun, Moon, Smartphone, Download, Wrench, ChevronRight, Upload, LogOut, Layers, DatabaseBackup } from 'lucide-react';

// Isi menu Pengaturan (tema, kepadatan, laporan & data). Dipakai header HP
// (membuka ke bawah) dan rail samping laptop (membuka ke atas).
export default function ViewMenu({
  placement = 'down', onClose,
  viewSettings, setViewSettings,
  isInstallable, handleInstallClick, onOpenImport,
  setShowReportConfig, setIsConfigOpen, setActiveTab,
  user, handleLogout, perluCadangan,
}) {
  const pos = placement === 'up'
    ? 'bottom-full left-0 mb-2 origin-bottom-left'
    : 'top-full right-0 mt-2 origin-top-right';
  const seg = (on) => `px-3 py-1.5 text-xs font-bold rounded-md transition ${on ? 'bg-white text-dongker-600 shadow-sm dark:bg-gray-600 dark:text-white' : 'text-gray-500 dark:text-gray-400'}`;
  const row = 'w-full flex items-center justify-between gap-2 px-2.5 py-2.5 rounded-lg text-sm font-semibold text-gray-800 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-700/60 transition';

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose}></div>
      <div className={`absolute ${pos} w-72 bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-3 z-50 animate-in fade-in zoom-in-95 text-gray-900 dark:text-white`}>
        <p className="px-2.5 pt-1 pb-2 text-xs font-bold text-gray-500 dark:text-gray-400">Tampilan</p>
        <div className="flex items-center justify-between px-2.5 py-1.5">
          <span className="text-sm font-semibold">Tema</span>
          <div className="flex bg-gray-100 dark:bg-gray-700 p-1 rounded-lg">
            <button onClick={() => setViewSettings({ ...viewSettings, theme: 'light' })} aria-label="Tema terang" aria-pressed={viewSettings.theme === 'light'} className={seg(viewSettings.theme === 'light')}><Sun size={15} /></button>
            <button onClick={() => setViewSettings({ ...viewSettings, theme: 'dark' })} aria-label="Tema gelap" aria-pressed={viewSettings.theme === 'dark'} className={seg(viewSettings.theme === 'dark')}><Moon size={15} /></button>
          </div>
        </div>
        <div className="flex items-center justify-between px-2.5 py-1.5">
          <span className="text-sm font-semibold">Kepadatan</span>
          <div className="flex bg-gray-100 dark:bg-gray-700 p-1 rounded-lg">
            <button onClick={() => setViewSettings({ ...viewSettings, density: 'normal' })} aria-pressed={viewSettings.density === 'normal'} className={seg(viewSettings.density === 'normal')}>Normal</button>
            <button onClick={() => setViewSettings({ ...viewSettings, density: 'compact' })} aria-pressed={viewSettings.density === 'compact'} className={seg(viewSettings.density === 'compact')}>Padat</button>
          </div>
        </div>

        <div className="border-t border-gray-100 dark:border-gray-700 mt-2 pt-2 space-y-0.5">
          <p className="px-2.5 pt-1 pb-1 text-xs font-bold text-gray-500 dark:text-gray-400">Laporan &amp; data</p>
          <button onClick={() => { setShowReportConfig(true); setIsConfigOpen(true); setActiveTab('input'); onClose(); }} className={row}>
            <span className="flex items-center gap-2.5"><Wrench size={16} className="text-dongker-600 dark:text-dongker-300" />Konfigurasi laporan</span>
            <ChevronRight size={16} className="text-gray-400" />
          </button>
          <button onClick={() => { onOpenImport(); onClose(); }} className={row}>
            <span className="flex items-center gap-2.5"><Upload size={16} className="text-dongker-600 dark:text-dongker-300" />Import CSV / Excel</span>
            <ChevronRight size={16} className="text-gray-400" />
          </button>
          <button onClick={() => { setActiveTab('kelompok'); onClose(); }} className={row}>
            <span className="flex items-center gap-2.5"><Layers size={16} className="text-dongker-600 dark:text-dongker-300" />Kelola kelompok</span>
            <ChevronRight size={16} className="text-gray-400" />
          </button>
          <button onClick={() => { setActiveTab('data'); onClose(); }} className={row}>
            <span className="flex items-center gap-2.5"><DatabaseBackup size={16} className="text-dongker-600 dark:text-dongker-300" />Data &amp; cadangan</span>
            {perluCadangan ? <span className="text-xs font-bold text-sakit-700 dark:text-sakit-300">Perlu dicadangkan</span> : <ChevronRight size={16} className="text-gray-400" />}
          </button>
          {isInstallable && (
            <button onClick={() => { handleInstallClick(); onClose(); }} className={row}>
              <span className="flex items-center gap-2.5"><Smartphone size={16} className="text-dongker-600 dark:text-dongker-300" />Pasang aplikasi (PWA)</span>
              <Download size={16} className="text-gray-400" />
            </button>
          )}
          {user && !user.isAnonymous && (
            <button onClick={() => { onClose(); handleLogout(); }} className={`${row} text-red-600 dark:text-red-400`} title={`Keluar dari ${user.email || 'akun Google'}`}>
              <span className="flex items-center gap-2.5"><LogOut size={16} />Keluar</span>
              <span className="text-xs font-medium text-gray-400 truncate max-w-[120px]">{user.email}</span>
            </button>
          )}
        </div>
      </div>
    </>
  );
}
