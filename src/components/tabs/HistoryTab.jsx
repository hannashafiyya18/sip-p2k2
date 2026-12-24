import React, { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import { FileText, ChevronDown, Loader2, Eye, Download, Filter, History, Trash2, Archive, Calculator, CalendarDays, Camera, ImageOff, CheckCircle, Plus, Send, Upload, Search, X, Check, Thermometer, ArrowUpDown, CheckSquare, Square, Pencil } from 'lucide-react';
import EmptyState from '../ui/EmptyState';
import JembatanStatus from '../ui/JembatanStatus';
import { useReveal } from '../../hooks/useReveal';
import DateBlock from '../ui/DateBlock';
import PageHead from '../ui/PageHead';
import { countArchivedAttendance, isLegacyAttendance } from '../../utils/helpers';

const NAMA_BULAN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const tanggalPendek = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }); };
// "2026-06-11" -> "11 Jun 2026" (lebih mudah dipindai daripada format ISO)
const formatTanggal = (iso) => {
  const d = new Date(iso);
  return isNaN(d) ? iso : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
};
// Dipakai pengurutan "Kehadiran terendah" — sesi paling perlu ditindaklanjuti naik ke atas.
const pctHadir = (h) => { const t = h?.stats?.total || 0; return t ? (h.stats.present / t) * 100 : 0; };

// Jumlah kartu sesi per tahap. Sisa daftar dimuat otomatis saat digulir ke bawah,
// supaya riwayat bertahun-tahun tidak dirender sekaligus (tetap ringan di HP).
const PAGE_SIZE = 12;

const HARI = ['MIN', 'SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB'];
// "2026-06-11" dibaca sebagai tanggal LOKAL (new Date(iso) = UTC, bisa mundur sehari).
const tanggalLokal = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
  const d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(iso);
  return isNaN(d) ? null : d;
};

/**
 * Thumbnail foto sesi.
 * Sesi LAMA: fotonya sudah menempel di dokumen sesi → tampil langsung.
 * Sesi BARU: fotonya tinggal di koleksi terpisah, jadi baru diambil saat kartu ini
 * benar-benar muncul (loading="lazy" saja tak cukup — datanya memang belum ada).
 * Hasilnya di-cache di memori oleh utils/historyMedia.js, jadi tiap kartu = 1 unduhan.
 */
function SessionThumb({ item, loadPhoto }) {
  const punyaFoto = !!(item.fotoKegiatan || item.hasFoto);
  const [src, setSrc] = useState(item.fotoKegiatan || null);

  useEffect(() => {
    if (src || !punyaFoto || !loadPhoto) return;
    let batal = false;
    Promise.resolve(loadPhoto(item)).then(f => { if (!batal && f) setSrc(f); }).catch(() => {});
    return () => { batal = true; };
  }, [item, punyaFoto, src, loadPhoto]);

  if (!punyaFoto) {
    return <span className="inline-flex items-center gap-1.5 text-xs font-bold px-2 py-1 rounded-full bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/60"><ImageOff size={11}/> Belum ada foto</span>;
  }
  if (!src) {
    return (
      <span className="inline-flex items-center gap-2">
        <span className="w-9 h-9 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center shrink-0"><Loader2 className="animate-spin text-gray-400" size={12}/></span>
        <span className="text-xs font-bold text-gray-400 dark:text-gray-500">Memuat foto…</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2">
      <img src={src} alt="Foto kegiatan" loading="lazy" className="w-9 h-9 rounded-lg object-cover ring-1 ring-gray-200 dark:ring-gray-700 shrink-0" />
      <span className="inline-flex items-center gap-1.5 text-xs font-bold px-2 py-1 rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400"><Camera size={11}/> Foto</span>
    </span>
  );
}

export default function HistoryTab({
  setShowBulananMonthModal,
  bulananMonth, bulananYear, setBulananYear, setShowBulananGroupModal,
  bulananGroup, generateLaporanBulananPDF, isGeneratingPDF,
  setShowSemesterModal,
  selectedSemester, semesterYear, setSemesterYear, setShowSemesterGroupModal,
  semesterGroup, generateSemesterPDF, filteredHistory, setShowHistoryGroupFilter,
  historyFilterGroup, historyFilterYear, setHistoryFilterYear,
  historyFilterMonth, setHistoryFilterMonth,
  handleEditHistory, handleDeleteHistory, onInputSiks, onImportSiksResult,
  rekapMonth, rekapYear, setRekapYear, setShowRekapMonthModal, handleBuildRekap,
  historyCoverage, handleInputKelompok, loadPhoto, onDeleteMany, onKirimSiks
}) {
  const listRef = useReveal({ deps: [filteredHistory.length, historyFilterMonth, historyFilterGroup], stagger: 0.045, y: 16 });
  const importSiksRef = useRef(null);
  const loadMoreRef = useRef(null);
  const [showSudah, setShowSudah] = useState(false);
  const [caraLama, setCaraLama] = useState(false);          // tombol bot/jembatan (cadangan)
  const [saringSiks, setSaringSiks] = useState('semua');    // semua | belum | sudah
  const [historySearch, setHistorySearch] = useState('');
  const [historySort, setHistorySort] = useState('terbaru');
  // Mode "Pilih": banyak sesi sekaligus untuk dihapus (satu-satu = terlalu banyak konfirmasi).
  const [pilihMode, setPilihMode] = useState(false);
  const [terpilih, setTerpilih] = useState(() => new Set());
  const togglePilih = (id) => setTerpilih(prev => { const next = new Set(prev); const k = String(id); if (next.has(k)) next.delete(k); else next.add(k); return next; });

  // Tahun kosong/typo bikin filter tidak cocok sama sekali. Dulu hasilnya "Belum Ada Riwayat"
  // (terkesan data hilang) — sekarang dibedakan dan kolomnya ditandai merah.
  const tahunValid = /^\d{4}$/.test(String(historyFilterYear ?? '').trim());

  // --- Pencarian + pemuatan bertahap ---
  const searchTerm = historySearch.trim().toLowerCase();
  // Kunci daftar: berubah saat filter/pencarian/urutan berubah → jumlah tampil otomatis
  // kembali ke PAGE_SIZE tanpa useEffect (menghindari setState-di-dalam-effect).
  const listKey = `${historyFilterGroup}|${historyFilterYear}|${historyFilterMonth}|${searchTerm}|${historySort}|${saringSiks}`;
  const [pageState, setPageState] = useState({ key: '', n: PAGE_SIZE });
  const shownCount = pageState.key === listKey ? pageState.n : PAGE_SIZE;
  const muatLagi = useCallback(() => setPageState(prev => ({ key: listKey, n: (prev.key === listKey ? prev.n : PAGE_SIZE) + PAGE_SIZE })), [listKey]);

  const hasilCari = useMemo(() => {
    if (!Array.isArray(filteredHistory)) return [];
    if (!searchTerm) return filteredHistory;
    return filteredHistory.filter(h => {
      if (!h) return false;
      const teks = [h.groupName, h.materi, h.tempat, h.pemateri, h.date, formatTanggal(h.date)];
      if (teks.some(v => String(v || '').toLowerCase().includes(searchTerm))) return true;
      // Cari juga nama KPM yang ikut di sesi itu ("sesi mana Bu X hadir?")
      return Array.isArray(h.details) && h.details.some(d => String(d?.name || '').toLowerCase().includes(searchTerm));
    });
  }, [filteredHistory, searchTerm]);

  // Jumlah chip mengikuti bulan, kelompok, dan pencarian yang sedang aktif.
  const jumlahSudahSiks = hasilCari.filter(h => h?.siks === 'sudah').length;
  const searchedHistory = useMemo(() => (saringSiks === 'semua' ? hasilCari : hasilCari.filter(h => (h?.siks === 'sudah') === (saringSiks === 'sudah'))), [hasilCari, saringSiks]);

  const urutHistory = useMemo(() => {
    const arr = [...searchedHistory];
    if (historySort === 'terlama') return arr.sort((a, b) => (a.id || 0) - (b.id || 0));
    if (historySort === 'kelompok') return arr.sort((a, b) => String(a.groupName || '').localeCompare(String(b.groupName || ''), 'id') || String(b.date || '').localeCompare(String(a.date || '')));
    if (historySort === 'hadir-terendah') return arr.sort((a, b) => pctHadir(a) - pctHadir(b));
    return arr.sort((a, b) => (b.id || 0) - (a.id || 0));   // default: terbaru dulu
  }, [searchedHistory, historySort]);

  const shownHistory = useMemo(() => urutHistory.slice(0, shownCount), [urutHistory, shownCount]);

  useEffect(() => {
    const io = new IntersectionObserver((entries) => { if (entries.some(e => e.isIntersecting)) muatLagi(); }, { threshold: 0.1 });
    if (loadMoreRef.current) io.observe(loadMoreRef.current);
    return () => io.disconnect();
  }, [listKey, searchedHistory.length, muatLagi]);

  // Laporan: tiga jenis cetak dalam satu panel bersegmen (dulu tiga akordeon terpisah).
  const [laporanOpen, setLaporanOpen] = useState(false);
  const [jenisLaporan, setJenisLaporan] = useState('bulanan');
  const perBulan = historyCoverage?.perBulan || [];
  const totalKelompok = historyCoverage?.total || 0;
  const field = 'h-11 px-3 rounded-[10px] border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm font-semibold text-gray-800 dark:text-gray-100 outline-none focus:ring-2 focus:ring-dongker-500';
  const pickBtn = `${field} flex items-center justify-between gap-2 text-left hover:bg-gray-50 dark:hover:bg-gray-800 transition`;
  const btnSec = 'h-11 rounded-[10px] border border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-100 font-bold text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-60';
  const btnPri = 'h-11 rounded-[10px] bg-dongker-600 hover:bg-dongker-700 text-white dark:bg-dongker-300 dark:text-dongker-950 dark:hover:bg-dongker-200 font-bold text-sm transition flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-60';

  return (
    <div className="space-y-5 animate-in fade-in slide-in-from-bottom-4">

        {/* KEPALA: kalender 12 bulan — tiap petak = berapa kelompok sudah diinput */}
        <PageHead
            title="Riwayat"
            subtitle={`${searchedHistory.length} sesi · ${historyFilterGroup}`}
            actions={
                <button type="button" onClick={() => setCaraLama(v => !v)} aria-expanded={caraLama} title="Input SIKS lewat bot dan jembatan di laptop" className="h-11 px-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-[13px] font-bold inline-flex items-center gap-2 transition active:scale-95">
                    Cara lama <ChevronDown size={16} className={`transition-transform ${caraLama ? 'rotate-180' : ''}`}/>
                </button>
            }
        >
            {caraLama && (
            <div className="mt-4 p-3 rounded-xl bg-white/[0.06] flex flex-wrap items-center gap-2">
                <p className="basis-full text-xs text-dongker-200">Input lewat bot. Saat ini bot ditolak SIKS-NG, jadi pakai tombol <b className="text-white">Input SIKS</b> di kartu sesi.</p>
                <JembatanStatus varian="kepala" onBukaAntrean={onKirimSiks ? () => onKirimSiks([]) : undefined} />
                <input ref={importSiksRef} type="file" accept=".json,application/json" className="hidden" onChange={(e) => { if (e.target.files && e.target.files[0]) onImportSiksResult(e.target.files[0]); e.target.value = ""; }} />
                <button onClick={() => importSiksRef.current && importSiksRef.current.click()} title="Tandai sesi yang sudah diinput bot SIKS-NG (pilih status-sudah-*.json dari p2k2-siks-bot)" aria-label="Impor hasil bot SIKS-NG" className="h-11 px-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-[13px] font-bold inline-flex items-center gap-2 transition active:scale-95">
                    <Upload size={16}/> Impor hasil bot
                </button>
            </div>
            )}
            <div className="mt-4 flex items-center gap-2">
                <button onClick={() => setHistoryFilterMonth('all')} aria-pressed={historyFilterMonth === 'all'} className={`h-10 px-4 rounded-full text-[13px] font-bold transition ${historyFilterMonth === 'all' ? 'bg-white text-dongker-600' : 'bg-white/[0.08] text-white hover:bg-white/15'}`}>Semua bulan</button>
                <span className="flex-1" />
                <label className="text-xs font-bold text-dongker-200" htmlFor="riwayat-tahun">Tahun</label>
                <input id="riwayat-tahun" type="number" value={historyFilterYear} onChange={(e) => setHistoryFilterYear(e.target.value)} aria-invalid={!tahunValid} title={tahunValid ? "Tahun filter" : "Isi tahun dengan 4 angka, contoh 2026"} className={`w-24 h-10 px-3 rounded-[10px] bg-white/10 text-white font-num font-bold text-lg text-center outline-none focus:ring-2 tabular-nums ${tahunValid ? 'focus:ring-white/60' : 'ring-2 ring-alfa-300'}`} placeholder="Tahun"/>
            </div>
            <div className="mt-3 grid grid-cols-6 gap-1.5" role="group" aria-label="Pilih bulan">
                {NAMA_BULAN.map((m, i) => {
                    const pb = perBulan[i];
                    const aktif = historyFilterMonth !== 'all' && Number(historyFilterMonth) === i;
                    const tanda = !pb || pb.belumWaktunya ? '' : pb.jumlah >= totalKelompok ? 'bg-hadir-400' : pb.jumlah === 0 ? 'bg-alfa-400' : 'bg-sakit-300';
                    return (
                        <button key={m} onClick={() => setHistoryFilterMonth(i)} aria-pressed={aktif} aria-label={`${m}${pb && !pb.belumWaktunya ? `, ${pb.jumlah} dari ${totalKelompok} kelompok diinput` : ''}`} className={`relative h-14 rounded-[10px] overflow-hidden flex flex-col items-center justify-center transition active:scale-95 ${aktif ? 'bg-white text-dongker-600' : pb?.belumWaktunya ? 'bg-white/[0.04] text-dongker-300' : 'bg-white/[0.08] text-white hover:bg-white/15'}`}>
                            <span className="text-xs font-bold">{m.slice(0, 3)}</span>
                            <span className="font-num font-bold text-base leading-none tabular-nums mt-0.5">{pb ? (pb.belumWaktunya ? '–' : `${pb.jumlah}/${totalKelompok}`) : ''}</span>
                            {tanda && <span className={`absolute bottom-0 inset-x-0 h-[3px] ${tanda}`} />}
                        </button>
                    );
                })}
            </div>
        </PageHead>

        {/* --- CAPAIAN INPUT: kelompok mana yang sudah & belum diinput (bulan terpilih) --- */}
        {historyCoverage && historyCoverage.mode === 'bulan' && (() => {
            const { sudah, belum, total, bulan, year, belumWaktunya } = historyCoverage;
            const pct = total ? Math.round((sudah.length / total) * 100) : 0;
            const tuntas = belum.length === 0;
            return (
            <section className="bg-white dark:bg-gray-900 rounded-[14px] p-4 border border-gray-200 dark:border-gray-800">
                <div className="flex items-baseline gap-2">
                    <b className="font-num text-[34px] font-bold leading-none text-gray-900 dark:text-white tabular-nums">{sudah.length}<span className="text-gray-400 dark:text-gray-500">/{total}</span></b>
                    <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-gray-900 dark:text-white">kelompok sudah diinput</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{NAMA_BULAN[bulan]} {year}</p>
                    </div>
                    <span className="text-sm font-bold text-gray-500 dark:text-gray-400 tabular-nums">{pct}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-gray-100 dark:bg-gray-800 mt-3 overflow-hidden">
                    <div className={`h-full rounded-full transition-all duration-500 ${tuntas ? 'bg-hadir-600 dark:bg-hadir-400' : 'bg-dongker-600 dark:bg-dongker-300'}`} style={{ width: `${pct}%` }} />
                </div>

                {tuntas ? (
                    <p className="mt-3 text-[13px] font-bold text-hadir-700 dark:text-hadir-400 flex items-center gap-1.5"><CheckCircle size={15}/> Semua kelompok sudah diinput bulan ini.</p>
                ) : (
                    <div className="mt-4">
                        <p className="text-[13px] font-bold text-gray-900 dark:text-white mb-2">
                            Belum diinput ({belum.length})
                            {belumWaktunya && <span className="font-medium text-gray-500 dark:text-gray-400"> · bulan ini belum berjalan</span>}
                        </p>
                        <div className="flex flex-wrap gap-2">
                            {belum.map(g => (
                                <button key={g} onClick={() => handleInputKelompok(g)} title={`Buka tab Input untuk ${g}`} className="h-10 inline-flex items-center gap-1.5 px-3 rounded-[10px] text-[13px] font-bold border border-gray-200 text-gray-800 hover:border-dongker-600 hover:text-dongker-600 active:scale-[0.97] transition dark:border-gray-700 dark:text-gray-100 dark:hover:border-dongker-300 dark:hover:text-dongker-300">
                                    <span className="truncate max-w-[190px]">{g}</span><Plus size={15} className="shrink-0"/>
                                </button>
                            ))}
                        </div>
                        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">Ketuk kelompok untuk langsung membukanya di tab Input.</p>
                    </div>
                )}

                {sudah.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-800">
                        <button onClick={() => setShowSudah(!showSudah)} aria-expanded={showSudah} className="w-full min-h-[40px] flex items-center gap-1.5 text-[13px] font-bold text-gray-600 dark:text-gray-300">
                            <CheckCircle size={15} className="text-hadir-600 dark:text-hadir-400"/> Sudah diinput ({sudah.length})
                            <ChevronDown size={16} className={`ml-auto text-gray-400 transition-transform ${showSudah ? 'rotate-180' : ''}`}/>
                        </button>
                        {showSudah && (
                            <div className="flex flex-wrap gap-1.5 mt-2">
                                {sudah.map(s => (
                                    <span key={s.group} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-200">
                                        <span className="truncate max-w-[190px]">{s.group}</span>
                                        <i className="not-italic font-semibold text-gray-500 dark:text-gray-400">{tanggalPendek(s.date)}</i>
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </section>
            );
        })()}

        {/* --- CETAK LAPORAN: Bulanan / Semester / Rekap Kecamatan --- */}
        <section className="bg-white dark:bg-gray-900 rounded-[14px] border border-gray-200 dark:border-gray-800">
            <button onClick={() => setLaporanOpen(v => !v)} aria-expanded={laporanOpen} className="w-full min-h-[56px] flex items-center gap-3 px-4 text-left">
                <FileText size={19} className="text-dongker-600 dark:text-dongker-300 shrink-0"/>
                <span className="flex-1 min-w-0">
                    <span className="block text-[15px] font-bold text-gray-900 dark:text-white">Cetak laporan</span>
                    <span className="block text-xs text-gray-500 dark:text-gray-400 truncate">Bulanan · Semester · Rekap Kecamatan (Excel)</span>
                </span>
                <ChevronDown size={18} className={`text-gray-400 shrink-0 transition-transform duration-300 ${laporanOpen ? 'rotate-180' : ''}`} />
            </button>

            {laporanOpen && (
            <div className="px-4 pb-4 space-y-3 animate-in fade-in">
                <div className="grid grid-cols-3 p-1 rounded-xl bg-gray-100 dark:bg-gray-800" role="tablist" aria-label="Jenis laporan">
                    {[['bulanan', 'Bulanan'], ['semester', 'Semester'], ['rekap', 'Rekap Kec.']].map(([k, l]) => (
                        <button key={k} role="tab" aria-selected={jenisLaporan === k} onClick={() => setJenisLaporan(k)} className={`h-10 rounded-[10px] text-[13px] font-bold transition ${jenisLaporan === k ? 'bg-white text-dongker-600 shadow-sm dark:bg-gray-950 dark:text-dongker-200' : 'text-gray-600 dark:text-gray-300'}`}>{l}</button>
                    ))}
                </div>

                {jenisLaporan === 'bulanan' && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <button onClick={() => setShowBulananMonthModal(true)} className={pickBtn}>
                            <span>{NAMA_BULAN[bulananMonth]}</span><ChevronDown size={16} className="text-gray-400 shrink-0"/>
                        </button>
                        <input type="number" aria-label="Tahun laporan bulanan" className={`${field} font-num text-base tabular-nums`} value={bulananYear} onChange={(e) => setBulananYear(e.target.value)} placeholder="Tahun" />
                        <button onClick={() => setShowBulananGroupModal(true)} className={`${pickBtn} col-span-2`}>
                            <span className="truncate">{bulananGroup}</span><ChevronDown size={16} className="text-gray-400 shrink-0"/>
                        </button>
                        <button onClick={() => generateLaporanBulananPDF('preview')} disabled={isGeneratingPDF} className={`${btnSec} sm:col-span-2`}>
                            {isGeneratingPDF ? <Loader2 className="animate-spin" size={16}/> : <Eye size={16}/>} Preview
                        </button>
                        <button onClick={() => generateLaporanBulananPDF('download')} disabled={isGeneratingPDF} className={`${btnPri} sm:col-span-2`}>
                            {isGeneratingPDF ? <Loader2 className="animate-spin" size={16}/> : <Download size={16}/>} Unduh PDF
                        </button>
                    </div>
                )}

                {jenisLaporan === 'semester' && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <button onClick={() => setShowSemesterModal(true)} className={pickBtn}>
                            <span>{selectedSemester === 1 ? 'Sem 1 (Jan-Jun)' : 'Sem 2 (Jul-Des)'}</span><ChevronDown size={16} className="text-gray-400 shrink-0"/>
                        </button>
                        <input type="number" aria-label="Tahun laporan semester" className={`${field} font-num text-base tabular-nums`} value={semesterYear} onChange={(e) => setSemesterYear(e.target.value)} placeholder="Tahun" />
                        <button onClick={() => setShowSemesterGroupModal(true)} className={`${pickBtn} col-span-2`}>
                            <span className="truncate">{semesterGroup}</span><ChevronDown size={16} className="text-gray-400 shrink-0"/>
                        </button>
                        <button onClick={() => generateSemesterPDF('preview')} disabled={isGeneratingPDF} className={`${btnSec} sm:col-span-2`}>
                            {isGeneratingPDF ? <Loader2 className="animate-spin" size={16}/> : <Eye size={16}/>} Preview
                        </button>
                        <button onClick={() => generateSemesterPDF('download')} disabled={isGeneratingPDF} className={`${btnPri} sm:col-span-2`}>
                            {isGeneratingPDF ? <Loader2 className="animate-spin" size={16}/> : <Download size={16}/>} Unduh PDF
                        </button>
                    </div>
                )}

                {jenisLaporan === 'rekap' && (
                    <>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            <button onClick={() => setShowRekapMonthModal(true)} className={pickBtn}>
                                <span>{NAMA_BULAN[rekapMonth]}</span><ChevronDown size={16} className="text-gray-400 shrink-0"/>
                            </button>
                            <input type="number" aria-label="Tahun rekap kecamatan" className={`${field} font-num text-base tabular-nums`} value={rekapYear} onChange={(e) => setRekapYear(e.target.value)} placeholder="Tahun" />
                            <button onClick={handleBuildRekap} className={`${btnPri} col-span-2`}>
                                <Calculator size={16}/> Hitung &amp; pratinjau rekap
                            </button>
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">Baris data Anda untuk sheet rekap koordinator. Dihitung dari sesi yang sudah diarsipkan ke Riwayat; bisa dikoreksi dulu, lalu diunduh sebagai Excel format resmi atau disalin ke sheet kecamatan.</p>
                    </>
                )}
            </div>
            )}
        </section>

        {/* --- STATUS SIKS: sisa sesi yang belum diinput --- */}
        <div className="grid grid-cols-3 p-1 rounded-xl bg-gray-200/70 dark:bg-gray-800" role="group" aria-label="Saring status SIKS">
            {[['semua', 'Semua', hasilCari.length], ['belum', 'Belum SIKS', hasilCari.length - jumlahSudahSiks], ['sudah', 'Sudah SIKS', jumlahSudahSiks]].map(([k, l, n]) => (
                <button key={k} type="button" aria-pressed={saringSiks === k} onClick={() => { setSaringSiks(k); setTerpilih(new Set()); }} className={`h-10 px-1 rounded-[10px] text-[13px] font-bold transition ${saringSiks === k ? 'bg-white text-dongker-600 shadow-sm dark:bg-gray-950 dark:text-dongker-200' : 'text-gray-600 dark:text-gray-300'}`}>{l} <span className="tabular-nums">({n})</span></button>
            ))}
        </div>

        {/* --- SARING SESI: cari, kelompok, urutan, mode pilih --- */}
        <div className="sticky top-0 z-30 -mx-4 px-4 md:-mx-8 md:px-8 py-2 bg-gray-50 dark:bg-gray-950 flex flex-col gap-2">
            {/* Pencarian: kelompok, materi, atau nama KPM yang ikut di sesi */}
            <div className="flex items-center h-12 px-4 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 focus-within:ring-2 focus-within:ring-dongker-500">
                <Search size={18} className="text-gray-400 mr-2.5 shrink-0" />
                <input type="search" inputMode="search" aria-label="Cari riwayat: kelompok, materi, atau nama KPM" placeholder="Cari kelompok, materi, atau nama KPM" value={historySearch} onChange={(e) => setHistorySearch(e.target.value)} className="bg-transparent border-none outline-none w-full text-[15px] text-gray-900 dark:text-white placeholder-gray-400" />
                {historySearch && (
                    <button type="button" onClick={() => setHistorySearch('')} aria-label="Hapus pencarian" title="Hapus pencarian" className="shrink-0 ml-1.5 w-9 h-9 flex items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800 dark:hover:text-gray-200 transition active:scale-90">
                        <X size={16} />
                    </button>
                )}
            </div>

            <div className="flex gap-2">
                <button onClick={() => setShowHistoryGroupFilter(true)} className={`${pickBtn} flex-1 min-w-0`} aria-label={`Saring kelompok, sekarang ${historyFilterGroup}`}>
                    <span className="truncate">{historyFilterGroup}</span><ChevronDown size={16} className="shrink-0 text-gray-400"/>
                </button>
                <div className={`${field} flex items-center gap-1.5 w-[136px] sm:w-48 shrink-0`}>
                    <ArrowUpDown size={15} className="text-gray-400 shrink-0"/>
                    <select value={historySort} onChange={(e) => setHistorySort(e.target.value)} aria-label="Urutkan sesi riwayat" className="flex-1 min-w-0 bg-transparent border-none outline-none text-sm font-semibold text-gray-800 dark:text-gray-100 dark:bg-gray-900">
                        <option value="terbaru">Terbaru</option>
                        <option value="terlama">Terlama</option>
                        <option value="kelompok">Kelompok A–Z</option>
                        <option value="hadir-terendah">Hadir terendah</option>
                    </select>
                </div>
                <button type="button" onClick={() => { setPilihMode(v => !v); setTerpilih(new Set()); }} title={pilihMode ? 'Selesai memilih' : 'Pilih beberapa sesi untuk dihapus sekaligus'} aria-label={pilihMode ? 'Selesai memilih' : 'Pilih sesi'} aria-pressed={pilihMode} className={`shrink-0 h-11 min-w-[44px] justify-center inline-flex items-center gap-1.5 px-3 rounded-[10px] text-sm font-bold border transition active:scale-[0.97] ${pilihMode ? 'bg-dongker-600 text-white border-dongker-600 dark:bg-dongker-300 dark:text-dongker-950 dark:border-dongker-300' : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'}`}>
                    {pilihMode ? <CheckSquare size={16}/> : <Square size={16}/>} <span className="hidden min-[400px]:inline">{pilihMode ? 'Selesai' : 'Pilih'}</span>
                </button>
            </div>
        </div>

        {!tahunValid ? (
            <EmptyState
                title="Tahun Belum Valid"
                description={`Isi kolom Tahun dengan 4 angka (contoh 2026) supaya daftar sesi bisa disaring.\nSaat ini: "${String(historyFilterYear ?? '').trim() || 'kosong'}"`}
                icons={[CalendarDays, Filter, History]}
            />
        ) : filteredHistory.length === 0 ? (
            <EmptyState
                title="Belum Ada Riwayat"
                description={"Tidak ada sesi pertemuan pada filter ini.\nCoba ganti tahun/bulan/kelompok, atau simpan sesi\ndari tab Input (tombol Simpan sesi)."}
                icons={[Filter, History, Archive]}
            />
        ) : searchedHistory.length === 0 && hasilCari.length > 0 ? (
            <EmptyState
                title={saringSiks === 'belum' ? 'Semua Sudah Masuk SIKS' : 'Belum Ada yang Masuk SIKS'}
                description={saringSiks === 'belum' ? 'Tidak ada sesi yang belum diinput pada filter ini.' : 'Tandai sesi lewat tombol Input SIKS setelah tersimpan di SIKS-NG.'}
                icons={[CheckCircle, Filter, History]}
            />
        ) : searchedHistory.length === 0 ? (
            <EmptyState
                title="Tidak Ada Hasil"
                description={`Tidak ditemukan sesi dengan kata kunci "${historySearch.trim()}".\nCoba kata kunci lain, atau hapus pencarian.`}
                icons={[Search, Filter, History]}
            />
        ) : (
        <div ref={listRef} className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {shownHistory.map(h => {
                const st = h.stats || { present: 0, total: 0 };
                const pct = st.total ? Math.round((st.present / st.total) * 100) : 0;
                const dipilih = terpilih.has(String(h.id));
                // Rincian tri-state dari baris yang diarsipkan (details[].status).
                const att = countArchivedAttendance(h.details);
                const legacy = Array.isArray(h.details) && h.details.length > 0 && h.details.some(isLegacyAttendance);
                const tgl = tanggalLokal(h.date);
                const lebar = (n) => `${att.total ? (n / att.total) * 100 : 0}%`;
                return (
                <article key={h.id} role={pilihMode ? 'checkbox' : 'button'} aria-checked={pilihMode ? dipilih : undefined} tabIndex={0} onClick={() => (pilihMode ? togglePilih(h.id) : handleEditHistory(h))} onKeyDown={(e) => { if (e.target !== e.currentTarget) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (pilihMode) togglePilih(h.id); else handleEditHistory(h); } }} className={`group p-4 rounded-[14px] bg-white dark:bg-gray-900 border transition-colors flex flex-col gap-3 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-dongker-500 ${dipilih ? 'border-dongker-600 ring-1 ring-dongker-600 dark:border-dongker-300 dark:ring-dongker-300' : 'border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700'}`}>
                    <div className="flex items-start gap-3">
                        {tgl
                            ? <DateBlock day={String(tgl.getDate()).padStart(2, '0')} label={HARI[tgl.getDay()]} />
                            : <div className="w-14 shrink-0" aria-hidden="true" />}
                        <div className="flex-1 min-w-0">
                            <h3 className="font-bold text-base leading-tight text-gray-900 dark:text-white truncate">{h.groupName}</h3>
                            <p className="text-[13px] text-gray-500 dark:text-gray-400 mt-0.5">{formatTanggal(h.date)}</p>
                            <p className="text-[13px] text-gray-600 dark:text-gray-300 line-clamp-1 mt-0.5">{h.materi || '—'}</p>
                        </div>
                        {pilihMode ? (
                            <span className={`shrink-0 p-1.5 transition ${dipilih ? 'text-dongker-600 dark:text-dongker-300' : 'text-gray-300 dark:text-gray-600'}`} aria-hidden="true">
                                {dipilih ? <CheckSquare size={22} /> : <Square size={22} />}
                            </span>
                        ) : (
                        <div className="flex items-center shrink-0 -mt-1 -mr-1.5">
                            <button onClick={(e) => { e.stopPropagation(); handleEditHistory(h); }} className="w-10 h-10 flex items-center justify-center rounded-lg text-gray-500 dark:text-gray-400 hover:text-dongker-600 hover:bg-dongker-50 dark:hover:bg-dongker-900 dark:hover:text-dongker-200 transition" title="Edit sesi" aria-label="Edit sesi"><Pencil size={17} /></button>
                            <button onClick={(e) => { e.stopPropagation(); handleDeleteHistory(h.id); }} className="w-10 h-10 flex items-center justify-center rounded-lg text-gray-500 dark:text-gray-400 hover:text-alfa-600 hover:bg-alfa-50 dark:hover:bg-alfa-950 dark:hover:text-alfa-400 transition" title="Hapus Riwayat" aria-label="Hapus Riwayat"><Trash2 size={17} /></button>
                        </div>
                        )}
                    </div>

                    <div>
                        <div className="flex items-baseline gap-1.5 mb-1.5">
                            <span className="font-num font-bold text-2xl leading-none text-gray-900 dark:text-white tabular-nums">{st.present}<span className="text-gray-400 dark:text-gray-500">/{st.total}</span></span>
                            <span className="text-xs font-bold text-gray-500 dark:text-gray-400">hadir · {pct}%</span>
                            <span className="flex-1" />
                            {h.siks === 'sudah' && (
                                <span className="inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full bg-dongker-50 text-dongker-600 dark:bg-dongker-900 dark:text-dongker-200" title="Sesi ini sudah ditandai diinput ke SIKS-NG"><CheckCircle size={13}/> SIKS</span>
                            )}
                        </div>
                        {/* Bilah tri-state: hadir / sakit / alfa (sesi tanpa rincian: hadir saja) */}
                        <div className="h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden flex">
                            {att.total > 0 ? (
                                <>
                                    <span className="h-full bg-hadir-600 dark:bg-hadir-400" style={{ width: lebar(att.hadir) }} />
                                    <span className="h-full bg-sakit-500 dark:bg-sakit-300" style={{ width: lebar(att.sakit) }} />
                                    <span className="h-full bg-alfa-600 dark:bg-alfa-400" style={{ width: lebar(att.alfa) }} />
                                </>
                            ) : (
                                <span className="h-full bg-hadir-600 dark:bg-hadir-400" style={{ width: `${pct}%` }} />
                            )}
                        </div>
                        {att.total > 0 && (
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs font-bold tabular-nums">
                                <span title="Hadir" className="inline-flex items-center gap-1 text-hadir-700 dark:text-hadir-400"><Check strokeWidth={3} size={13}/> {att.hadir}</span>
                                <span title="Sakit" className="inline-flex items-center gap-1 text-sakit-700 dark:text-sakit-300"><Thermometer size={13}/> {att.sakit}</span>
                                <span title="Alfa" className="inline-flex items-center gap-1 text-alfa-700 dark:text-alfa-400"><X size={13}/> {att.alfa}</span>
                                {legacy && (
                                    <span title="Sesi lama: sakit/alfa hanya perkiraan dari data kehadiran (belum ada penandaan sakit/alfa saat diarsipkan)" className="font-semibold px-1.5 py-0.5 rounded-md bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400">perkiraan</span>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-gray-200 dark:border-gray-800">
                        <SessionThumb item={h} loadPhoto={loadPhoto} />
                        {pilihMode ? (
                            <span className={`text-[13px] font-bold ${dipilih ? 'text-dongker-600 dark:text-dongker-300' : 'text-gray-500 dark:text-gray-400'}`}>{dipilih ? 'Dipilih' : 'Ketuk untuk memilih'}</span>
                        ) : (
                            <button type="button" onClick={(e) => { e.stopPropagation(); onInputSiks(h); }} className={`shrink-0 h-10 px-3 rounded-[10px] text-[13px] font-bold inline-flex items-center gap-1.5 transition active:scale-95 ${h.siks === 'sudah' ? 'border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800' : 'bg-dongker-600 text-white hover:bg-dongker-700 dark:bg-dongker-300 dark:text-dongker-950 dark:hover:bg-dongker-200'}`}>
                                {h.siks === 'sudah' ? 'Lihat isian' : <><Send size={15}/> Input SIKS</>}
                            </button>
                        )}
                    </div>
                </article>
                );
            })}

            {/* Pemuatan bertahap: sisa sesi muncul saat digulir ke bawah */}
            {shownCount < searchedHistory.length && (
                <div className="col-span-full flex flex-col items-center gap-2 py-6">
                    <div ref={loadMoreRef} className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                        <Loader2 className="animate-spin" size={16}/>
                        <span className="text-[13px] font-bold">Memuat sesi berikutnya…</span>
                    </div>
                    <button type="button" onClick={muatLagi} className="h-10 px-3 text-[13px] font-bold text-dongker-600 hover:underline dark:text-dongker-300">
                        Muat {Math.min(PAGE_SIZE, searchedHistory.length - shownCount)} sesi lagi ({shownCount}/{searchedHistory.length})
                    </button>
                </div>
            )}
        </div>
        )}

        {/* Bilah aksi hapus massal — menempel di bawah supaya terjangkau saat daftar panjang */}
        {pilihMode && (
            <div className="fixed left-3 right-3 bottom-[88px] md:left-[272px] md:right-8 md:bottom-6 z-40 bg-white dark:bg-gray-900 rounded-2xl shadow-[0_-8px_20px_-14px_rgba(17,23,38,0.35)] border border-gray-200 dark:border-gray-800 p-3 flex items-center gap-2 animate-in fade-in slide-in-from-bottom-4">
                <span className="flex-1 min-w-0 text-sm font-bold text-gray-800 dark:text-gray-100 tabular-nums">{terpilih.size} sesi dipilih</span>
                <button type="button" onClick={() => setTerpilih(new Set(urutHistory.map(h => String(h.id))))} className="shrink-0 h-11 px-3 rounded-[10px] text-[13px] font-bold border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition">Pilih semua ({urutHistory.length})</button>
                {/* Kirim ke SIKS-NG lewat Jembatan SIKS - hanya di laptop (jembatan ada di sana) */}
                {caraLama && onKirimSiks && <button type="button" disabled={terpilih.size === 0} onClick={() => onKirimSiks([...terpilih])} title="Kirim sesi terpilih ke bot SIKS-NG lewat Jembatan SIKS" className="hidden sm:inline-flex shrink-0 h-11 items-center gap-1.5 px-4 rounded-[10px] text-[13px] font-bold text-white bg-blue-600 hover:bg-blue-700 active:scale-95 transition disabled:opacity-40 disabled:pointer-events-none"><Send size={15}/> Kirim ke SIKS</button>}
                <button type="button" disabled={terpilih.size === 0} onClick={() => { onDeleteMany([...terpilih]); setTerpilih(new Set()); setPilihMode(false); }} className="shrink-0 h-11 inline-flex items-center gap-1.5 px-4 rounded-[10px] text-[13px] font-bold text-white bg-alfa-600 hover:bg-alfa-700 active:scale-95 transition disabled:opacity-40 disabled:pointer-events-none"><Trash2 size={15}/> Hapus</button>
            </div>
        )}
    </div>
  );
}
