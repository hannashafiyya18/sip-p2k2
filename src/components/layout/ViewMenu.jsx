import React, { useEffect } from 'react';
import {
  SunIcon, MoonIcon, DeviceMobileIcon, SlidersHorizontalIcon, CaretRightIcon, FileArrowUpIcon,
  SignOutIcon, UsersThreeIcon, HardDrivesIcon, PlusIcon,
} from '@phosphor-icons/react';
import LembarBawah from '../ui/LembarBawah';

// Satu-satunya tempat alat (import, kelompok, konfigurasi, cadangan) dan pengaturan tampilan.
// placement "up": melayang di atas kartu Pendamping (sidebar laptop); "sheet": lembar bawah (HP).
export default function ViewMenu({
  placement = 'sheet', onClose,
  viewSettings, setViewSettings,
  isInstallable, handleInstallClick, onOpenImport, onTambahKpm,
  setShowReportConfig, setIsConfigOpen, setActiveTab,
  user, handleLogout, perluCadangan, ketCadangan,
}) {
  const melayang = placement === 'up';
  useEffect(() => {
    if (!melayang) return; // lembar bawah menangani Escape sendiri
    const tutup = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', tutup);
    return () => window.removeEventListener('keydown', tutup);
  }, [melayang, onClose]);

  const alat = [
    onTambahKpm && { label: 'Tambah KPM', Icon: PlusIcon, aksi: onTambahKpm },
    { label: 'Import CSV / Excel', Icon: FileArrowUpIcon, aksi: onOpenImport },
    { label: 'Kelola kelompok', Icon: UsersThreeIcon, aksi: () => setActiveTab('kelompok') },
    { label: 'Konfigurasi laporan', Icon: SlidersHorizontalIcon, aksi: () => { setShowReportConfig(true); setIsConfigOpen(true); setActiveTab('input'); } },
    { label: 'Data & cadangan', Icon: HardDrivesIcon, aksi: () => setActiveTab('data'), ket: perluCadangan ? ketCadangan : null },
    isInstallable && { label: 'Pasang aplikasi', Icon: DeviceMobileIcon, aksi: handleInstallClick },
  ].filter(Boolean);

  const baris = `w-full flex items-center gap-3.5 px-2.5 rounded-xl text-left text-[15px] font-semibold hover:bg-dongker-50 dark:hover:bg-gray-800 transition ${melayang ? 'min-h-[52px]' : 'min-h-[58px]'}`;
  const judul = 'px-2.5 pt-1 pb-1.5 text-[13px] font-semibold text-gray-500 dark:text-gray-400';
  const opsi = (on) => `h-9 min-w-[44px] px-3 rounded-lg text-[13px] flex items-center justify-center transition ${on ? 'bg-white text-dongker-600 font-bold shadow-sm dark:bg-gray-600 dark:text-white' : 'text-gray-600 font-semibold dark:text-gray-300'}`;
  const atur = (k, v) => setViewSettings({ ...viewSettings, [k]: v });
  const garis = <div className="my-2 mx-2.5 border-t border-gray-100 dark:border-gray-800" />;

  const isi = (
    <>
      {melayang && <p className={judul}>Alat</p>}
      {alat.map((a) => (
        <button key={a.label} type="button" onClick={() => { onClose(); a.aksi(); }} className={baris}>
          <a.Icon size={22} className="shrink-0 text-dongker-600 dark:text-dongker-300" />
          <span className="flex-1 min-w-0 py-2">
            <span className="block leading-snug">{a.label}</span>
            {a.ket && <span className="block text-[13px] leading-snug text-sakit-600 dark:text-sakit-300">{a.ket}</span>}
          </span>
          <CaretRightIcon size={16} className="shrink-0 text-gray-500" />
        </button>
      ))}
      {garis}
      <p className={judul}>Tampilan</p>
      <div className="flex items-center justify-between px-2.5 min-h-[52px] text-[15px] font-semibold">
        <span>Tema</span>
        <div className="flex bg-gray-100 dark:bg-gray-800 p-[3px] rounded-[11px]" role="group" aria-label="Tema">
          <button type="button" onClick={() => atur('theme', 'light')} aria-label="Tema terang" aria-pressed={viewSettings.theme === 'light'} className={opsi(viewSettings.theme === 'light')}><SunIcon size={18} /></button>
          <button type="button" onClick={() => atur('theme', 'dark')} aria-label="Tema gelap" aria-pressed={viewSettings.theme === 'dark'} className={opsi(viewSettings.theme === 'dark')}><MoonIcon size={18} /></button>
        </div>
      </div>
      <div className="flex items-center justify-between px-2.5 min-h-[52px] text-[15px] font-semibold">
        <span>Kepadatan</span>
        <div className="flex bg-gray-100 dark:bg-gray-800 p-[3px] rounded-[11px]" role="group" aria-label="Kepadatan">
          <button type="button" onClick={() => atur('density', 'normal')} aria-pressed={viewSettings.density === 'normal'} className={opsi(viewSettings.density === 'normal')}>Normal</button>
          <button type="button" onClick={() => atur('density', 'compact')} aria-pressed={viewSettings.density === 'compact'} className={opsi(viewSettings.density === 'compact')}>Padat</button>
        </div>
      </div>
      {user && !user.isAnonymous && (
        <>
          {garis}
          <button type="button" onClick={() => { onClose(); handleLogout(); }} title={`Keluar dari ${user.email || 'akun Google'}`} className={`${baris} text-alfa-600 dark:text-alfa-400`}>
            <SignOutIcon size={22} className="shrink-0" />
            <span className="flex-1">Keluar</span>
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 truncate max-w-[140px]">{user.email}</span>
          </button>
        </>
      )}
    </>
  );

  if (!melayang) return <LembarBawah judul="Lainnya" onTutup={onClose}><div className="-mx-2.5">{isi}</div></LembarBawah>;
  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div className="absolute bottom-full left-0 mb-2 z-50 w-[324px] max-h-[calc(100dvh-100px)] overflow-y-auto custom-scrollbar origin-bottom-left rounded-[18px] border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white p-2.5 pt-3 shadow-[0_14px_36px_rgba(11,21,51,0.25)] animate-in fade-in slide-in-from-bottom-2 duration-200">
        {isi}
      </div>
    </>
  );
}
