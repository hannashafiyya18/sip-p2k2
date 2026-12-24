import React from 'react';
import {
  Search,
  ChevronDown, Grid, Plus, CheckSquare, Archive, Trash2, Settings,
  Camera, Upload, Loader2, Eye, Download, X, Check, Thermometer,
  Users,
  Calendar, Clock, MapPin, BookOpen, User, Image as ImageIcon, ScanLine, Sparkles, CopyX, Pencil, CheckCheck, CircleDashed
} from 'lucide-react';
import { PKH_MODULES } from '../../utils/constants';
import { formatRupiah, workingStatus } from '../../utils/helpers';
import DateBlock from '../ui/DateBlock';
import PageHead from '../ui/PageHead';
import TandaGeotag from '../ui/TandaGeotag';
import EmptyState from '../ui/EmptyState';
import CountUp from '../ui/CountUp';
import KpmCard from '../ui/KpmCard';
import { useReveal } from '../../hooks/useReveal';

export default function InputTab({
  cardColor, subText, stats,
  searchTerm, setSearchTerm, setShowGroupFilter, selectedGroup, textColor,
  showToolsMenu, setShowToolsMenu, handleAddKPM, handleMarkAllPresent,
  handleArchiveSession, handleDeleteAllData, handleBackupData, handleRestoreFile,
  showReportConfig, isConfigOpen,
  setIsConfigOpen, currentConfig, handleConfigChange, handlePendampingChange, selectedModule,
  setSelectedModule, isCompressing, handlePhotoUpload, handleLogoKiriUpload,
  handleLogoKananUpload, generateAbsensiPDF, isGeneratingPDF, paginatedData,
  cardPadding, isCompact, cardGap, handleAttendanceChange, expandedId, setExpandedId,
  textSizeBase, textSizeSub, renderComponentBadges, handleUnderstandingChange,
  openNoteModal, openEditModal, handleProposeGraduation, handleDeleteKPM,
  visibleCount, filteredData, mobileLoadMoreRef,
  handleScanAbsen, isScanningAbsen, autoAssess, setAutoAssess, handleFindDuplicates, setShowReportConfig
}) {
  const listRef = useReveal({ deps: [selectedGroup], stagger: 0.04, y: 14, max: 12 });
  const [identityOpen, setIdentityOpen] = React.useState(false);
  // Panel kehadiran (Hadir/Sakit/Alfa) kartu KPM: hanya SATU kartu terbuka pada
  // satu waktu, supaya daftar tetap rapi walau KPM-nya banyak.
  const [attendMenuId, setAttendMenuId] = React.useState(null);
  // Kemajuan penandaan kehadiran sesi ini — dipakai bilah "X/Y ditandai".
  const att = stats?.attendance || { hadir: 0, sakit: 0, alfa: 0, belum: 0 };
  const ditandai = att.hadir + att.sakit + att.alfa;
  const pctDitandai = stats?.total > 0 ? Math.round((ditandai / stats.total) * 100) : 0;
  // Saring daftar: semua / belum / sudah ditandai. Urutan asli dipertahankan supaya
  // kartu tidak "melompat" di bawah jari saat menandai cepat di mode Semua.
  const [saring, setSaring] = React.useState('semua');
  const daftarTampil = saring === 'semua' ? paginatedData
    : paginatedData.filter(i => (saring === 'belum') === !workingStatus(i));
  const openSesi = () => { setShowReportConfig(true); setIsConfigOpen(true); };
  const sesi = React.useMemo(() => {
    const [y, m, d] = String(currentConfig.tanggal || '').split('-').map(Number);
    const dt = y && m && d ? new Date(y, m - 1, d) : new Date();
    const jam = [currentConfig.jamMulai, currentConfig.jamSelesai].filter(Boolean).map(j => j.replace(':', '.')).join('–');
    return {
      day: String(dt.getDate()).padStart(2, '0'),
      hari: ['MIN', 'SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB'][dt.getDay()],
      panjang: dt.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
      jam,
    };
  }, [currentConfig.tanggal, currentConfig.jamMulai, currentConfig.jamSelesai]);
  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
      
      {/* KEPALA SESI — kelompok aktif + blok tanggal sesi pertemuan (tanda tangan Kalender Kerja) */}
      <PageHead
        title={
          <button onClick={() => setShowGroupFilter(true)} className="flex items-center gap-1.5 max-w-full min-h-[44px] text-left active:opacity-80" aria-label={`Ganti kelompok, sekarang ${selectedGroup}`}>
            <h2 className="text-[26px] md:text-[28px] font-extrabold tracking-tight leading-tight truncate">{selectedGroup}</h2>
            <ChevronDown size={22} className="shrink-0 text-dongker-200" />
          </button>
        }
        subtitle={`${stats.total} KPM · estimasi bantuan ${formatRupiah(stats.totalAid)}`}
        actions={
          <button onClick={openSesi} aria-label="Ubah detail sesi pertemuan" title="Ubah detail sesi" className="w-11 h-11 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center active:scale-95 transition">
            <Pencil size={18} />
          </button>
        }
      >
        <button onClick={openSesi} className="mt-4 w-full flex items-center gap-3.5 text-left group">
          <DateBlock size="lg" day={sesi.day} label={sesi.hari} onDark />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-dongker-200 tabular-nums">{sesi.panjang}{sesi.jam && ` · ${sesi.jam}`}</p>
            <p className="text-base font-bold leading-snug line-clamp-2 mt-0.5 group-hover:underline underline-offset-4 decoration-white/40">{currentConfig.materi || 'Materi belum dipilih'}</p>
            <p className="text-[13px] text-dongker-200 truncate mt-0.5">{currentConfig.tempat || 'Tempat belum diisi'}</p>
          </div>
        </button>
      </PageHead>

      {/* RINGKASAN KEHADIRAN — "Belum ditandai" penting: satu-satunya angka yang
          memberi tahu ada KPM terlewat sebelum sesi disimpan. */}
      {stats.total > 0 && (
        <section className={`rounded-2xl p-4 ${cardColor}`} aria-label="Ringkasan kehadiran">
          <div className="flex items-end justify-between gap-3">
            <p className="flex items-baseline gap-2 min-w-0">
              <CountUp value={ditandai} className="font-num font-bold text-[40px] leading-[0.9] tabular-nums text-gray-900 dark:text-white" />
              <span className="text-sm font-semibold text-gray-600 dark:text-gray-300">dari {stats.total} KPM ditandai</span>
            </p>
            <button onClick={handleMarkAllPresent} title="Tandai semua KPM di daftar ini Hadir, lalu ubah yang sakit/alfa" className="shrink-0 h-11 px-3.5 rounded-xl bg-dongker-50 text-dongker-600 hover:bg-dongker-100 dark:bg-dongker-900 dark:text-dongker-200 dark:hover:bg-dongker-800 font-bold text-sm flex items-center gap-1.5 active:scale-95 transition">
              <CheckCheck size={17} /> Hadir semua
            </button>
          </div>
          <div className="mt-3 h-2.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden flex gap-0.5" role="progressbar" aria-valuenow={pctDitandai} aria-valuemin={0} aria-valuemax={100} aria-label="Kemajuan penandaan kehadiran">
            {[['hadir', 'bg-hadir-600 dark:bg-hadir-400'], ['sakit', 'bg-sakit-500 dark:bg-sakit-300'], ['alfa', 'bg-alfa-600 dark:bg-alfa-400']].map(([k, c]) => att[k] > 0 && (
              <div key={k} className={`${c} h-full transition-all duration-500`} style={{ width: `${(att[k] / stats.total) * 100}%` }} />
            ))}
          </div>
          <div className="mt-3 flex flex-wrap justify-between gap-x-3 gap-y-1.5 text-[13px]">
            <span className="flex items-center gap-1.5"><Check size={14} strokeWidth={3} className="text-hadir-600 dark:text-hadir-400" /><b className="font-extrabold text-hadir-600 dark:text-hadir-400 tabular-nums">{att.hadir}</b><span className="text-gray-600 dark:text-gray-300">Hadir</span></span>
            <span className="flex items-center gap-1.5"><Thermometer size={14} className="text-sakit-600 dark:text-sakit-300" /><b className="font-extrabold text-sakit-600 dark:text-sakit-300 tabular-nums">{att.sakit}</b><span className="text-gray-600 dark:text-gray-300">Sakit</span></span>
            <span className="flex items-center gap-1.5"><X size={14} strokeWidth={3} className="text-alfa-600 dark:text-alfa-400" /><b className="font-extrabold text-alfa-600 dark:text-alfa-400 tabular-nums">{att.alfa}</b><span className="text-gray-600 dark:text-gray-300">Alfa</span></span>
            <span className="flex items-center gap-1.5"><CircleDashed size={14} className="text-gray-500" /><b className="font-extrabold text-gray-600 dark:text-gray-300 tabular-nums">{att.belum}</b><span className="text-gray-600 dark:text-gray-300">Belum</span></span>
          </div>
          <details className="mt-3 pt-3 border-t border-dashed border-gray-200 dark:border-gray-700 group/komp">
            <summary className="list-none cursor-pointer flex items-center justify-between gap-2 text-[13px] font-semibold text-gray-600 dark:text-gray-300 [&::-webkit-details-marker]:hidden">
              <span className="flex items-center gap-1.5">Komponen &amp; estimasi dana <ChevronDown size={14} className="transition-transform group-open/komp:rotate-180" /></span>
              <span className="font-num font-bold text-[15px] text-gray-900 dark:text-white tabular-nums">{formatRupiah(stats.totalAid)}</span>
            </summary>
            <div className="grid grid-cols-4 gap-2 mt-3">
              {[['SD', 'sd'], ['SMP', 'smp'], ['SMA', 'sma'], ['Lansia', 'lansia'], ['Balita', 'balita'], ['Bumil', 'hamil'], ['Disabilitas', 'disabilitas']].map(([l, k]) => (
                <div key={k} className="rounded-lg bg-gray-50 dark:bg-gray-800 px-2 py-1.5 text-center">
                  <p className="font-num font-bold text-lg leading-tight tabular-nums text-gray-900 dark:text-white">{stats.componentsCount[k] || 0}</p>
                  <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">{l}</p>
                </div>
              ))}
              <div className="rounded-lg bg-dongker-50 dark:bg-dongker-900 px-2 py-1.5 text-center">
                <p className="font-num font-bold text-lg leading-tight tabular-nums text-dongker-600 dark:text-dongker-200">{stats.totalComponents}</p>
                <p className="text-xs font-semibold text-dongker-600 dark:text-dongker-200">Total</p>
              </div>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">Estimasi untuk {stats.total} KPM · rata-rata {formatRupiah(Math.round(stats.totalAid / stats.total))}/KPM</p>
          </details>
        </section>
      )}

      <div className={`flex flex-col gap-2 sticky top-0 -mx-4 px-4 md:-mx-8 md:px-8 py-2 bg-gray-50 dark:bg-gray-950 ${showToolsMenu ? 'z-[70]' : 'z-30'}`}>
       <div className="flex gap-2">
         <div className="flex-1 min-w-0 flex flex-col gap-2">
            <div className={`flex items-center h-12 px-4 rounded-xl transition-all focus-within:ring-2 focus-within:ring-dongker-500/25 ${cardColor}`}>
                <Search className="text-gray-400 mr-3 shrink-0" size={18} />
                <input type="search" inputMode="search" aria-label="Cari nama KPM atau NIK" placeholder="Cari nama KPM atau NIK..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="bg-transparent border-none outline-none w-full text-sm font-medium dark:text-white placeholder-gray-400" />
                {searchTerm ? (
                    <>
                        <span className={`shrink-0 text-xs font-bold px-2 py-0.5 rounded-full tabular-nums ${subText}`}>{filteredData.length} hasil</span>
                        <button type="button" onClick={() => setSearchTerm('')} aria-label="Hapus pencarian" title="Hapus pencarian" className="shrink-0 ml-1.5 p-1.5 rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-700 dark:hover:text-gray-200 transition active:scale-90">
                            <X size={15} />
                        </button>
                    </>
                ) : (
                    <span className={`shrink-0 text-xs font-bold tabular-nums ${subText}`}>{filteredData.length} KPM</span>
                )}
            </div>

         </div>

         <div className="flex gap-2 shrink-0">
             <div className="relative">
                 <button onClick={() => setShowToolsMenu(!showToolsMenu)} aria-label="Alat sesi & data" aria-expanded={showToolsMenu} className={`w-12 h-12 flex items-center justify-center rounded-xl transition active:scale-95 ${showToolsMenu ? 'bg-dongker-600 text-white' : 'bg-dongker-50 text-dongker-600 hover:bg-dongker-100 dark:bg-dongker-900 dark:text-dongker-200'}`}>{showToolsMenu ? <X size={20} /> : <Grid size={20} />}</button>
                  {showToolsMenu && (
                      <>
                          <div className="fixed inset-0 z-[1] bg-black/30 backdrop-blur-[2px] animate-in fade-in duration-200" onClick={() => setShowToolsMenu(false)}></div>
                          <div className="fixed left-3 right-3 bottom-6 sm:bottom-auto sm:left-auto sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:w-72 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-700 z-[2] p-2 animate-in fade-in slide-in-from-bottom-6 sm:slide-in-from-bottom-0 sm:slide-in-from-top-2 duration-200 origin-top-right max-h-[70vh] overflow-y-auto custom-scrollbar pb-safe">
                              <p className="px-3 pt-2 pb-1.5 text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">Sesi Pertemuan</p>
                              <button onClick={() => { handleAddKPM(); setShowToolsMenu(false); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700/60 active:scale-[0.98] transition text-left">
                                  <div className="w-9 h-9 rounded-lg shrink-0 flex items-center justify-center bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"><Plus size={18} /></div>
                                  <div className="min-w-0"><p className="text-sm font-bold text-gray-800 dark:text-gray-100 leading-tight">Tambah KPM</p><p className="text-xs text-gray-400 dark:text-gray-500">Buat data KPM baru</p></div>
                              </button>
                              <button onClick={() => { handleMarkAllPresent(); setShowToolsMenu(false); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700/60 active:scale-[0.98] transition text-left">
                                  <div className="w-9 h-9 rounded-lg shrink-0 flex items-center justify-center bg-green-50 text-green-600 dark:bg-green-900/30 dark:text-green-400"><CheckSquare size={18} /></div>
                                  <div className="min-w-0"><p className="text-sm font-bold text-gray-800 dark:text-gray-100 leading-tight">Hadir Semua</p><p className="text-xs text-gray-400 dark:text-gray-500">Tandai semua KPM hadir</p></div>
                              </button>
                              <div className="w-full flex items-center gap-1">
                                  <label className={`flex-1 flex items-center gap-3 px-3 py-2.5 rounded-xl transition text-left min-w-0 ${isScanningAbsen ? 'opacity-50 pointer-events-none' : 'hover:bg-gray-50 dark:hover:bg-gray-700/60 active:scale-[0.98] cursor-pointer'}`}>
                                      <div className="w-9 h-9 rounded-lg shrink-0 flex items-center justify-center bg-violet-50 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400">{isScanningAbsen ? <Loader2 size={18} className="animate-spin"/> : <ScanLine size={18} />}</div>
                                      <div className="min-w-0"><p className="text-sm font-bold text-gray-800 dark:text-gray-100 leading-tight">Scan Absen (Foto)</p><p className="text-xs text-gray-400 dark:text-gray-500">Galeri — foto lembar TTD, bisa 2 halaman</p></div>
                                      <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { setShowToolsMenu(false); handleScanAbsen(e); }} />
                                  </label>
                                  <label className={`shrink-0 w-10 h-10 mr-2 rounded-xl flex items-center justify-center transition ${isScanningAbsen ? 'opacity-50 pointer-events-none bg-gray-100 dark:bg-gray-700' : 'bg-violet-50 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400 hover:bg-violet-100 dark:hover:bg-violet-900/50 active:scale-95 cursor-pointer'}`} title="Ambil langsung dari kamera">
                                      <Camera size={17} />
                                      <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { setShowToolsMenu(false); handleScanAbsen(e); }} />
                                  </label>
                              </div>
                              <p className="px-3 pt-3 pb-1.5 text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500 border-t border-gray-100 dark:border-gray-700 mt-2">Data</p>
                              <button onClick={() => { handleBackupData(); setShowToolsMenu(false); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700/60 active:scale-[0.98] transition text-left">
                                  <div className="w-9 h-9 rounded-lg shrink-0 flex items-center justify-center bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400"><Download size={18} /></div>
                                  <div className="min-w-0"><p className="text-sm font-bold text-gray-800 dark:text-gray-100 leading-tight">Backup Data</p><p className="text-xs text-gray-400 dark:text-gray-500">Unduh cadangan (JSON)</p></div>
                              </button>
                              <label className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700/60 active:scale-[0.98] transition text-left cursor-pointer">
                                  <div className="w-9 h-9 rounded-lg shrink-0 flex items-center justify-center bg-teal-50 text-teal-600 dark:bg-teal-900/30 dark:text-teal-400"><Upload size={18} /></div>
                                  <div className="min-w-0"><p className="text-sm font-bold text-gray-800 dark:text-gray-100 leading-tight">Pulihkan Data</p><p className="text-xs text-gray-400 dark:text-gray-500">Impor file backup</p></div>
                                  <input type="file" accept=".json,application/json" className="hidden" onChange={(e) => { handleRestoreFile(e); setShowToolsMenu(false); }} />
                              </label>
                              <button onClick={() => { handleFindDuplicates(); setShowToolsMenu(false); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700/60 active:scale-[0.98] transition text-left">
                                  <div className="w-9 h-9 rounded-lg shrink-0 flex items-center justify-center bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400"><CopyX size={18} /></div>
                                  <div className="min-w-0"><p className="text-sm font-bold text-gray-800 dark:text-gray-100 leading-tight">Bersihkan Data Ganda</p><p className="text-xs text-gray-400 dark:text-gray-500">Cari KPM dobel lalu periksa</p></div>
                              </button>
                              <div className="border-t border-gray-100 dark:border-gray-700 mt-2 pt-2">
                                  <button onClick={() => { handleDeleteAllData(); setShowToolsMenu(false); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20 active:scale-[0.98] transition text-left">
                                      <div className="w-9 h-9 rounded-lg shrink-0 flex items-center justify-center bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400"><Trash2 size={18} /></div>
                                      <div className="min-w-0"><p className="text-sm font-bold text-red-600 dark:text-red-400 leading-tight">Hapus Semua Data</p><p className="text-xs text-red-400/70 dark:text-red-500/60">Tidak bisa dibatalkan</p></div>
                                  </button>
                              </div>
                          </div>
                      </>
                  )}
             </div>
         </div>
       </div>
       {stats.total > 0 && (
         <div className="flex p-1 gap-1 rounded-xl bg-gray-200/70 dark:bg-gray-900" role="tablist" aria-label="Saring daftar KPM">
           {[['semua', 'Semua', stats.total], ['belum', 'Belum', att.belum], ['sudah', 'Sudah', ditandai]].map(([k, l, n]) => (
             <button key={k} role="tab" aria-selected={saring === k} onClick={() => setSaring(k)}
               className={`flex-1 h-9 rounded-lg text-[13px] transition flex items-center justify-center gap-1.5 ${saring === k ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white font-bold shadow-sm' : 'text-gray-600 dark:text-gray-400 font-semibold'}`}>
               {l}<span className="font-num font-bold text-[15px] tabular-nums text-gray-500 dark:text-gray-400">{n}</span>
             </button>
           ))}
         </div>
       )}
      </div>

      {/* KONFIGURASI LAPORAN (ACCORDION) */}
      {showReportConfig && (
          <div className={`rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm animate-in fade-in overflow-hidden transition-all duration-300 mb-4`}>
              <button onClick={() => setIsConfigOpen(!isConfigOpen)} className="w-full flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-gray-800/60 transition text-gray-800 dark:text-gray-100 font-bold border-b border-gray-100 dark:border-gray-800">
                  <div className="flex items-center gap-2.5"><span className="w-8 h-8 rounded-lg flex items-center justify-center bg-orange-50 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400 shrink-0"><Settings size={16} /></span> <span>Konfigurasi Laporan &amp; Absensi</span></div><ChevronDown size={20} className={`text-gray-400 transition-transform duration-300 ${isConfigOpen ? 'rotate-180' : ''}`} />
              </button>
              <div className={`transition-all duration-500 ease-in-out overflow-hidden ${isConfigOpen ? 'max-h-[1600px] opacity-100' : 'max-h-0 opacity-0'}`}>
                  <div className="p-5 pt-4 space-y-5">

                      {/* ===== DATA SESI ===== */}
                      <div className="space-y-3">
                          <p className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">Data Sesi</p>
                          <div className="grid md:grid-cols-2 gap-4">
                              <div className="space-y-1.5">
                                  <div className="flex items-center justify-between gap-2">
                                      <label className="flex items-center gap-1.5 text-xs font-bold text-gray-500 dark:text-gray-400"><Calendar size={13} className="text-orange-500"/> Tanggal Pelaksanaan</label>
                                      <button type="button" onClick={() => handleConfigChange('tanggal', new Date().toISOString().split('T')[0])} className="text-xs font-bold text-orange-600 dark:text-orange-400 hover:text-orange-700 dark:hover:text-orange-300 hover:underline transition">Hari ini</button>
                                  </div>
                                  <input type="date" value={currentConfig.tanggal} onChange={e=>handleConfigChange('tanggal', e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 outline-none transition focus:bg-white focus:ring-2 focus:ring-orange-500/20 focus:border-orange-400 dark:bg-gray-800 dark:border-gray-700 dark:text-white" />
                              </div>
                              <div className="space-y-1.5">
                                  <label className="flex items-center gap-1.5 text-xs font-bold text-gray-500 dark:text-gray-400"><Clock size={13} className="text-orange-500"/> Jam Mulai</label>
                                  <input type="time" value={currentConfig.jamMulai || ""} onChange={e=>handleConfigChange('jamMulai', e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 outline-none transition focus:bg-white focus:ring-2 focus:ring-orange-500/20 focus:border-orange-400 dark:bg-gray-800 dark:border-gray-700 dark:text-white" />
                              </div>
                              <div className="space-y-1.5">
                                  <label className="flex items-center gap-1.5 text-xs font-bold text-gray-500 dark:text-gray-400"><Clock size={13} className="text-orange-500"/> Jam Selesai</label>
                                  <input type="time" value={currentConfig.jamSelesai || ""} onChange={e=>handleConfigChange('jamSelesai', e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 outline-none transition focus:bg-white focus:ring-2 focus:ring-orange-500/20 focus:border-orange-400 dark:bg-gray-800 dark:border-gray-700 dark:text-white" />
                              </div>
                              <div className="space-y-1.5">
                                  <label className="flex items-center gap-1.5 text-xs font-bold text-gray-500 dark:text-gray-400"><MapPin size={13} className="text-orange-500"/> Tempat</label>
                                  <input type="text" value={currentConfig.tempat} onChange={e=>handleConfigChange('tempat', e.target.value)} placeholder="Rumah Ketua Kelompok..." className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 outline-none transition focus:bg-white focus:ring-2 focus:ring-orange-500/20 focus:border-orange-400 dark:bg-gray-800 dark:border-gray-700 dark:text-white placeholder-gray-400" />
                              </div>
                              <div className="space-y-1.5">
                                  <label className="flex items-center gap-1.5 text-xs font-bold text-gray-500 dark:text-gray-400"><BookOpen size={13} className="text-orange-500"/> Materi / Sesi</label>
                                  <select className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 outline-none transition focus:bg-white focus:ring-2 focus:ring-orange-500/20 focus:border-orange-400 dark:bg-gray-800 dark:border-gray-700 dark:text-white" onChange={e => { setSelectedModule(e.target.value); if(e.target.value !== selectedModule) handleConfigChange('materi', ''); }} value={selectedModule}>
                                     <option value="">Pilih Modul...</option>{Object.keys(PKH_MODULES).map(m => <option key={m} value={m}>{m}</option>)}
                                  </select>
                                  {selectedModule === "P2K2 Adaptif / Materi Tambahan" ? (
                                     <input 
                                         type="text" 
                                         placeholder="Ketik topik materi (misal: Literasi Keuangan Digital)..." 
                                         className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 outline-none transition focus:bg-white focus:ring-2 focus:ring-orange-500/20 focus:border-orange-400 dark:bg-gray-800 dark:border-gray-700 dark:text-white placeholder-gray-400" 
                                         value={currentConfig.materi ? currentConfig.materi.split(`Modul ${selectedModule} - `)[1] || "" : ""} 
                                         onChange={e => handleConfigChange('materi', e.target.value ? `Modul ${selectedModule} - ${e.target.value}` : '')}
                                     />
                                  ) : selectedModule ? (
                                     <select className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 outline-none transition focus:bg-white focus:ring-2 focus:ring-orange-500/20 focus:border-orange-400 dark:bg-gray-800 dark:border-gray-700 dark:text-white" value={currentConfig.materi ? currentConfig.materi.split(`Modul ${selectedModule} - `)[1] || "" : ""} onChange={e => handleConfigChange('materi', e.target.value ? `Modul ${selectedModule} - ${e.target.value}` : '')}>
                                        <option value="">Pilih Sesi...</option>{PKH_MODULES[selectedModule].map(s => <option key={s} value={s}>{s}</option>)}
                                     </select>
                                  ) : null}
                              </div>
                              <div className="space-y-1.5">
                                  <label className="flex items-center gap-1.5 text-xs font-bold text-gray-500 dark:text-gray-400"><Camera size={13} className="text-orange-500"/> Foto Kegiatan</label>
                                  <div className="flex items-center gap-2">
                                      <label className="flex-1 cursor-pointer flex items-center justify-center gap-2 px-3 py-2.5 border border-dashed border-gray-300 dark:border-gray-600 rounded-xl hover:border-orange-400 hover:bg-orange-50/40 dark:hover:bg-gray-800 transition">
                                          {isCompressing ? <Loader2 className="animate-spin text-gray-400" size={16}/> : <Camera size={16} className="text-gray-400"/>}<span className="text-xs font-medium text-gray-500 dark:text-gray-400">{currentConfig.fotoKegiatan ? 'Ganti Foto' : 'Upload Foto'}</span><input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                                      </label>
                                      {currentConfig.fotoKegiatan && <div className="w-11 h-11 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 shrink-0"><img src={currentConfig.fotoKegiatan} alt="Preview" className="w-full h-full object-cover"/></div>}
                                  </div>
                                  <TandaGeotag foto={currentConfig.fotoKegiatan} />
                              </div>
                          </div>
                      </div>

                      {/* ===== IDENTITAS & KOP (atur sekali) ===== */}
                      <div className="rounded-xl border border-gray-100 dark:border-gray-800 overflow-hidden">
                          <button type="button" onClick={() => setIdentityOpen(v => !v)} className="w-full flex items-center justify-between px-3.5 py-3 bg-gray-50 dark:bg-gray-800/50 hover:bg-gray-100 dark:hover:bg-gray-800 transition">
                              <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400"><User size={13} className="text-orange-500"/> Identitas &amp; Kop <span className="normal-case font-normal tracking-normal text-gray-400">· atur sekali</span></span>
                              <ChevronDown size={16} className={`text-gray-400 transition-transform duration-300 ${identityOpen ? 'rotate-180' : ''}`} />
                          </button>
                          <div className={`transition-all duration-300 ease-in-out overflow-hidden ${identityOpen ? 'max-h-[600px] opacity-100' : 'max-h-0 opacity-0'}`}>
                              <div className="p-3.5 space-y-4 border-t border-gray-100 dark:border-gray-800">
                                  <div className="space-y-1.5">
                                      <label className="flex items-center gap-1.5 text-xs font-bold text-gray-500 dark:text-gray-400"><User size={13} className="text-orange-500"/> Nama Pendamping <span className="font-normal text-gray-400">· berlaku semua kelompok</span></label>
                                      <input type="text" value={currentConfig.pendamping || ""} onChange={e=>handlePendampingChange(e.target.value)} placeholder="Nama pendamping..." className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 outline-none transition focus:bg-white focus:ring-2 focus:ring-orange-500/20 focus:border-orange-400 dark:bg-gray-800 dark:border-gray-700 dark:text-white placeholder-gray-400" />
                                  </div>
                                  <div className="grid grid-cols-2 gap-3">
                                      <div className="space-y-1.5">
                                          <label className="flex items-center gap-1.5 text-xs font-bold text-gray-500 dark:text-gray-400"><ImageIcon size={13} className="text-orange-500"/> Logo Kiri <span className="font-normal text-gray-400">(Kemensos)</span></label>
                                          <div className="flex items-center gap-2">
                                              <div className="flex-1 h-11 px-2 border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 flex items-center justify-center">{currentConfig.logoKiri ? <img src={currentConfig.logoKiri} className="h-7 object-contain"/> : <span className="text-xs text-gray-400">Kosong</span>}</div>
                                              <label className="h-11 w-11 shrink-0 flex items-center justify-center bg-gray-100 dark:bg-gray-700 rounded-xl cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600 transition text-gray-500 dark:text-gray-300"><Upload size={16}/><input type="file" accept="image/*" className="hidden" onChange={handleLogoKiriUpload} /></label>
                                          </div>
                                      </div>
                                      <div className="space-y-1.5">
                                          <label className="flex items-center gap-1.5 text-xs font-bold text-gray-500 dark:text-gray-400"><ImageIcon size={13} className="text-orange-500"/> Logo Kanan <span className="font-normal text-gray-400">(PKH/Siger)</span></label>
                                          <div className="flex items-center gap-2">
                                              <div className="flex-1 h-11 px-2 border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 flex items-center justify-center">{currentConfig.logoKanan ? <img src={currentConfig.logoKanan} className="h-7 object-contain"/> : <span className="text-xs text-gray-400">Kosong</span>}</div>
                                              <label className="h-11 w-11 shrink-0 flex items-center justify-center bg-gray-100 dark:bg-gray-700 rounded-xl cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600 transition text-gray-500 dark:text-gray-300"><Upload size={16}/><input type="file" accept="image/*" className="hidden" onChange={handleLogoKananUpload} /></label>
                                          </div>
                                      </div>
                                  </div>
                              </div>
                          </div>
                      </div>
                      
                      {/* ===== PENILAIAN OTOMATIS (aturan transparan, bisa dimatikan) ===== */}
                      <label className="flex items-start gap-3 p-3.5 rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 transition">
                          <input type="checkbox" checked={autoAssess} onChange={e => setAutoAssess(e.target.checked)} className="mt-0.5 w-4 h-4 shrink-0 accent-orange-500 cursor-pointer" />
                          <div className="min-w-0">
                              <p className="text-xs font-bold text-gray-700 dark:text-gray-200 flex items-center gap-1.5"><Sparkles size={13} className="text-orange-500"/> Terapkan penilaian otomatis</p>
                              <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 leading-relaxed">Saat kehadiran diisi massal (scan foto / hadir semua): hadir = <b>Baik</b>, komponen lansia tunggal = <b>Kurang</b>, absen = <b>Tidak Dapat Dinilai</b>. Penilaian yang sudah Anda koreksi manual tidak akan ditimpa.</p>
                          </div>
                      </label>

                      <div className="grid grid-cols-2 gap-3 pt-2">
                           <button onClick={() => generateAbsensiPDF('preview')} disabled={isGeneratingPDF} className="w-full py-3 bg-blue-50 text-blue-600 rounded-xl font-bold hover:bg-blue-100 transition flex justify-center gap-2 items-center text-xs dark:bg-blue-900/30 dark:text-blue-400">
                               {isGeneratingPDF ? <Loader2 className="animate-spin"/> : <Eye size={16}/>} Preview Absensi
                           </button>
                           <button onClick={() => generateAbsensiPDF('download')} disabled={isGeneratingPDF} className="w-full py-3 bg-dongker-600 text-white rounded-xl font-bold hover:bg-dongker-700 transition flex justify-center gap-2 items-center text-xs">
                               {isGeneratingPDF ? <Loader2 className="animate-spin"/> : <Download size={16}/>} Unduh Absensi
                           </button>
                      </div>
                  </div>
              </div>
          </div>
      )}

      {/* LIST DATA KPM */}
      <div ref={listRef} className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {daftarTampil.map(item => (
             <KpmCard
                key={item.id}
                item={item}
                isExpanded={expandedId === item.id}
                isAttendOpen={attendMenuId === item.id}
                onAttendanceChange={(s) => handleAttendanceChange(item, s)}
                onToggleAttendMenu={(open) => setAttendMenuId(open ? item.id : null)}
                onToggleExpand={() => setExpandedId(expandedId === item.id ? null : item.id)}
                onOpenNote={() => openNoteModal(item.id, item.name, item.note)}
                onEdit={() => openEditModal(item)}
                onProposeGraduation={() => handleProposeGraduation(item)}
                onDelete={() => handleDeleteKPM(item.id)}
                onUnderstandingChange={(v) => handleUnderstandingChange(item, v)}
                renderBadges={renderComponentBadges}
                cardColor={cardColor}
                textColor={textColor}
                subText={subText}
                cardPadding={cardPadding}
                cardGap={cardGap}
                isCompact={isCompact}
                textSizeBase={textSizeBase}
                textSizeSub={textSizeSub}
             />
          ))}
          
          {visibleCount < filteredData.length && <div ref={mobileLoadMoreRef} className="py-6 flex justify-center col-span-full"><Loader2 className="animate-spin text-gray-400"/></div>}
          {filteredData.length === 0 && (
              <div className="col-span-full">
                  <EmptyState
                      title={searchTerm ? "Tidak Ada Hasil" : "Belum Ada Data KPM"}
                      description={searchTerm ? `Tidak ditemukan KPM dengan kata kunci "${searchTerm}".` : "Import file CSV/Excel dari menu Pengaturan,\natau tambahkan data KPM secara manual."}
                      icons={searchTerm ? [Search] : [Upload, Users, Plus]}
                      action={searchTerm ? undefined : { label: "+ Tambah KPM Manual", onClick: handleAddKPM }}
                  />
              </div>
          )}
      </div>

      {/* SIMPAN SESI — aksi utama sesi, selalu dalam jangkauan jempol */}
      {stats.total > 0 && (
        <div className="sticky bottom-[76px] md:bottom-4 z-20 -mx-4 md:mx-0 px-4 py-3 md:rounded-2xl bg-white dark:bg-gray-900 border-y md:border border-gray-200 dark:border-gray-800 flex items-center gap-3 shadow-[0_-8px_20px_-14px_rgba(17,23,38,0.35)]">
          <div className="min-w-0 flex-1">
            {att.belum > 0
              ? <p className="text-[13px] font-bold text-sakit-600 dark:text-sakit-300">{att.belum} KPM belum ditandai</p>
              : <p className="text-[13px] font-bold text-hadir-600 dark:text-hadir-400">Semua KPM sudah ditandai</p>}
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">Arsipkan ke Riwayat, lalu ceklis dikosongkan</p>
          </div>
          <button onClick={handleArchiveSession} aria-label="Simpan sesi — arsipkan kehadiran ke Riwayat lalu kosongkan ceklis" className="shrink-0 h-12 px-5 rounded-xl bg-dongker-600 hover:bg-dongker-700 dark:bg-dongker-300 dark:text-dongker-950 dark:hover:bg-dongker-200 text-white font-bold text-[15px] flex items-center gap-2 active:scale-95 transition">
            <Archive size={18} /> Simpan sesi
          </button>
        </div>
      )}
    </div>
  );
}