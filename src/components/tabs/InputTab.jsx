import React from 'react';
import {
  MagnifyingGlassIcon, XIcon, CaretDownIcon, CaretRightIcon, ChecksIcon, CheckIcon, PlusIcon,
  PencilSimpleIcon, CircleNotchIcon, UsersThreeIcon, FileArrowUpIcon,
} from '@phosphor-icons/react';
import { formatRupiah, calculateTotalAid, workingStatus, ringkasKomponen, namaRapi, alamatRapi, ringkasMateri } from '../../utils/helpers';
import { useLayarLebar } from '../../hooks/useMedia';
import DateBlock from '../ui/DateBlock';
import DetailSesi from '../ui/DetailSesi';
import EmptyState from '../ui/EmptyState';
import KpmRow from '../ui/KpmRow';
import LembarBawah from '../ui/LembarBawah';
import PanelSesi from '../ui/PanelSesi';
import RincianKpm from '../ui/RincianKpm';
import SaringKehadiran from '../ui/SaringKehadiran';
import ScanAbsenButton from '../ui/ScanAbsenButton';
import SesiForm from '../ui/SesiForm';

// Lama baris yang tak lagi cocok dengan saringan ditahan: jeda 380ms + menutup 300ms (KpmRow).
const LAMA_KELUAR = 680;
const TOMBOL_UTAMA = 'bg-dongker-600 hover:bg-dongker-700 text-white dark:bg-dongker-300 dark:text-dongker-950 dark:hover:bg-dongker-200 font-bold text-[15px] transition active:scale-[0.98]';

// Lembar absen. Laptop (xl ke atas): daftar + panel sesi di kanan. HP & tablet: satu daftar
// penuh; detail sesi, formulir, dan rincian KPM dibuka sebagai lembar bawah.
export default function InputTab({
  menu, peringatan, stats, isCompact,
  searchTerm, setSearchTerm, setShowGroupFilter, selectedGroup,
  handleAddKPM, handleMarkAllPresent, handleArchiveSession,
  showReportConfig, setShowReportConfig, isConfigOpen, setIsConfigOpen,
  currentConfig, handleConfigChange, handlePendampingChange, selectedModule, setSelectedModule,
  isCompressing, handlePhotoUpload, handleLogoKiriUpload, handleLogoKananUpload,
  generateAbsensiPDF, isGeneratingPDF, autoAssess, setAutoAssess,
  paginatedData, filteredData, visibleCount, loadMoreRef, expandedId, setExpandedId,
  handleAttendanceChange, handleUnderstandingChange, openNoteModal, openEditModal,
  handleProposeGraduation, handleScanAbsen, isScanningAbsen,
}) {
  const lebar = useLayarLebar();
  const [menuScan, setMenuScan] = React.useState(false);
  const [detailTerbuka, setDetailTerbuka] = React.useState(false);
  const att = stats?.attendance || { hadir: 0, sakit: 0, alfa: 0, belum: 0 };
  const ditandai = att.hadir + att.sakit + att.alfa;

  // Saring daftar: semua / belum / sudah ditandai. Urutan asli dipertahankan supaya
  // baris tidak "melompat" di bawah jari saat menandai cepat di mode Semua.
  const [saring, setSaring] = React.useState('semua');
  const cocok = (status) => saring === 'semua' || (saring === 'belum') === !status;
  // Baris yang baru ditandai lalu tak cocok dengan saringan ditahan sejenak agar tandanya terlihat.
  const [ditahan, setDitahan] = React.useState(() => new Set());
  const pewaktu = React.useRef(new Map());
  React.useEffect(() => {
    const p = pewaktu.current;
    return () => p.forEach(clearTimeout);
  }, []);
  const tandai = (item, status) => {
    if (saring !== 'semua') {
      clearTimeout(pewaktu.current.get(item.id));
      setDitahan(s => new Set(s).add(item.id));
      pewaktu.current.set(item.id, setTimeout(() => {
        pewaktu.current.delete(item.id);
        setDitahan(s => { const n = new Set(s); n.delete(item.id); return n; });
      }, LAMA_KELUAR));
    }
    handleAttendanceChange(item, status);
  };
  const daftarTampil = paginatedData.filter(i => cocok(workingStatus(i)) || ditahan.has(i.id));
  const masihAda = visibleCount < filteredData.length;

  const sesi = React.useMemo(() => {
    const [y, m, d] = String(currentConfig.tanggal || '').split('-').map(Number);
    const dt = y && m && d ? new Date(y, m - 1, d) : new Date();
    const jam = [currentConfig.jamMulai, currentConfig.jamSelesai].filter(Boolean).map(j => j.replace(':', '.')).join('–');
    return {
      day: String(dt.getDate()).padStart(2, '0'),
      hari: ['MIN', 'SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB'][dt.getDay()],
      bulan: dt.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }),
      panjang: dt.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
      jam,
    };
  }, [currentConfig.tanggal, currentConfig.jamMulai, currentConfig.jamSelesai]);

  const formTerbuka = showReportConfig && isConfigOpen;
  const bukaForm = () => { setDetailTerbuka(false); setShowReportConfig(true); setIsConfigOpen(true); };
  const tutupForm = () => setIsConfigOpen(false);
  const form = {
    currentConfig, handleConfigChange, handlePendampingChange, selectedModule, setSelectedModule,
    isCompressing, handlePhotoUpload, handleLogoKiriUpload, handleLogoKananUpload,
    autoAssess, setAutoAssess, generateAbsensiPDF, isGeneratingPDF,
  };

  const rincian = (item) => {
    // Di HP lembar ditutup dulu supaya formulir berikutnya tidak bertumpuk di atasnya.
    const lalu = (fn) => () => { if (!lebar) setExpandedId(null); fn(); };
    return (
      <RincianKpm item={item} lebar={lebar}
        onPemahaman={(v) => handleUnderstandingChange(item, v)}
        onCatatan={lalu(() => openNoteModal(item.id, item.name, item.note))}
        onEdit={lalu(() => openEditModal(item))}
        onGraduasi={lalu(() => handleProposeGraduation(item))} />
    );
  };

  const cari = (
    <label className={`flex-1 min-w-0 flex items-center gap-2.5 px-3.5 text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 focus-within:ring-2 focus-within:ring-dongker-500 transition-shadow ${lebar ? 'h-11 min-w-[160px] rounded-[11px]' : 'h-[50px] rounded-[14px]'}`}>
      <MagnifyingGlassIcon size={20} className="shrink-0" />
      <input type="search" inputMode="search" aria-label="Cari nama KPM atau NIK" placeholder="Cari nama/NIK" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
        className="flex-1 min-w-0 bg-transparent border-none outline-none text-base xl:text-sm font-medium text-gray-900 dark:text-white placeholder:text-gray-600 dark:placeholder:text-gray-400 [&::-webkit-search-cancel-button]:hidden" />
      {searchTerm && (
        <>
          <span className="shrink-0 text-[13px] font-semibold tabular-nums">{filteredData.length} hasil</span>
          <button type="button" onClick={() => setSearchTerm('')} aria-label="Hapus pencarian" className="shrink-0 w-9 h-9 -mr-2 rounded-lg flex items-center justify-center hover:text-gray-900 dark:hover:text-white"><XIcon size={16} weight="bold" /></button>
        </>
      )}
    </label>
  );
  const pindai = <ScanAbsenButton onScan={handleScanAbsen} sibuk={isScanningAbsen} terbuka={menuScan} setTerbuka={setMenuScan} />;
  const saringan = <SaringKehadiran nilai={saring} onPilih={setSaring} lebar={lebar} jumlah={{ semua: stats.total, belum: att.belum, sudah: ditandai }} />;
  const hadirSemua = (
    <button type="button" onClick={handleMarkAllPresent} title="Tandai semua KPM di daftar ini Hadir, lalu ubah yang sakit/alfa"
      className="shrink-0 h-11 px-3 -mr-3 xl:mr-0 rounded-xl text-sm font-bold text-dongker-600 dark:text-dongker-200 hover:bg-dongker-50 dark:hover:bg-gray-800 flex items-center gap-1.5 transition active:scale-[0.98]">
      <ChecksIcon size={18} weight="bold" />Hadir semua
    </button>
  );

  const kosong = filteredData.length === 0 ? (
    <div className="p-5">
      <EmptyState
        title={searchTerm ? 'Tidak ada hasil' : 'Belum ada data KPM'}
        description={searchTerm ? `Tidak ditemukan KPM dengan kata kunci "${searchTerm}".` : `Import file CSV/Excel dari ${lebar ? 'menu di kartu Pendamping (kiri bawah)' : 'menu Lainnya'},\natau tambahkan data KPM secara manual.`}
        icons={searchTerm ? [MagnifyingGlassIcon] : [FileArrowUpIcon, UsersThreeIcon, PlusIcon]}
        action={searchTerm ? undefined : { label: '+ Tambah KPM', onClick: () => handleAddKPM() }}
      />
    </div>
  ) : daftarTampil.length === 0 && !masihAda ? (
    <div className="px-8 py-16 text-center">
      <p className="text-[17px] font-bold text-gray-900 dark:text-white">{saring === 'belum' ? 'Semua KPM sudah ditandai' : 'Belum ada yang ditandai'}</p>
      <p className="mt-1.5 text-sm font-medium text-gray-600 dark:text-gray-400">{saring === 'belum' ? 'Sesi siap disimpan.' : 'Pilih Hadir, Sakit, atau Alfa pada daftar KPM.'}</p>
    </div>
  ) : null;

  const daftar = (
    <>
      {daftarTampil.map(item => (
        <KpmRow key={item.id} item={item} lebar={lebar} isCompact={isCompact}
          terbuka={expandedId === item.id} keluar={!cocok(workingStatus(item))}
          onStatus={(s) => tandai(item, s)}
          onBuka={() => setExpandedId(expandedId === item.id ? null : item.id)}>
          {lebar && expandedId === item.id && rincian(item)}
        </KpmRow>
      ))}
      {masihAda && <div ref={loadMoreRef} className="py-6 flex justify-center"><CircleNotchIcon size={24} className="animate-spin text-gray-500" aria-label="Memuat" /></div>}
      {kosong}
    </>
  );

  if (lebar) {
    return (
      <div className="h-dvh flex animate-in fade-in duration-300">
        <div className="flex-1 min-w-0 flex flex-col px-6 pt-6">
          {peringatan && <div className="mb-4">{peringatan}</div>}
          <div className={`relative flex items-center gap-2.5 ${menuScan ? 'z-[70]' : ''}`}>
            <div className="flex-1 min-w-0">
              <button type="button" onClick={() => setShowGroupFilter(true)} aria-label={`Ganti kelompok, sekarang ${selectedGroup}`} className="flex items-center gap-2 max-w-full text-left text-gray-900 dark:text-white">
                <h1 className="text-[26px] font-extrabold tracking-tight leading-tight truncate">{selectedGroup}</h1>
                <CaretDownIcon size={20} weight="bold" className="shrink-0 text-gray-500" />
              </button>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400 truncate mt-0.5">{stats.total} KPM · estimasi bantuan {formatRupiah(stats.totalAid)}</p>
            </div>
            <button type="button" onClick={() => handleAddKPM()} className="shrink-0 h-11 px-4 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-dongker-600 dark:text-dongker-200 hover:bg-gray-50 dark:hover:bg-gray-800 font-bold text-sm flex items-center gap-1.5 transition active:scale-[0.98]"><PlusIcon size={18} weight="bold" />Tambah KPM</button>
            {pindai}
          </div>
          <section aria-label="Daftar KPM" className="mt-5 flex-1 min-h-0 flex flex-col rounded-t-2xl border border-b-0 border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
            <div className="shrink-0 flex flex-wrap items-center gap-2.5 p-3 border-b border-gray-200 dark:border-gray-800">
              {cari}{stats.total > 0 && <>{saringan}{hadirSemua}</>}
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar">{daftar}</div>
          </section>
        </div>
        <PanelSesi sesi={sesi} stats={stats} att={att} ditandai={ditandai} form={form}
          ubah={formTerbuka} onUbah={bukaForm} onSelesai={tutupForm} onSimpan={handleArchiveSession} />
      </div>
    );
  }

  const kpmTerbuka = expandedId != null ? filteredData.find(i => i.id === expandedId) : null;
  const danaKpm = kpmTerbuka ? calculateTotalAid(kpmTerbuka.components) : 0;
  const belumLengkap = att.belum > 0;
  return (
    <div className="min-h-[calc(100dvh-154px)] pb-[58px] bg-white dark:bg-gray-950 animate-in fade-in duration-300">
      <header className="h-[92px] pl-5 pr-2 flex items-center gap-3.5 bg-dongker-600 dark:bg-dongker-800 text-white">
        <DateBlock size="hp" day={sesi.day} label={sesi.hari} onDark />
        <div className="flex-1 min-w-0">
          <button type="button" onClick={() => setShowGroupFilter(true)} aria-label={`Ganti kelompok, sekarang ${selectedGroup}`} className="max-w-full h-11 pb-0.5 flex items-end gap-1.5 text-left focus-visible:outline-white">
            <h1 className="text-[19px] font-extrabold tracking-tight truncate">{selectedGroup}</h1>
            <CaretDownIcon size={14} weight="bold" className="shrink-0 mb-[5px]" />
          </button>
          <button type="button" onClick={() => setDetailTerbuka(true)} aria-label="Lihat detail sesi pertemuan" aria-haspopup="dialog" className="max-w-full h-11 pt-1 flex items-start gap-1.5 text-left focus-visible:outline-white text-[13px] font-medium text-dongker-200">
            <span className="truncate">{ringkasMateri(currentConfig.materi) || 'Materi belum dipilih'}</span>
            {currentConfig.jamMulai && <span className="shrink-0 tabular-nums">· {currentConfig.jamMulai.replace(':', '.')}</span>}
            <CaretRightIcon size={13} className="shrink-0 mt-[3px]" />
          </button>
        </div>
        {menu}
      </header>
      {peringatan && <div className="px-4 pt-4">{peringatan}</div>}

      <div className={`sticky top-0 bg-white dark:bg-gray-950 border-b border-gray-200 dark:border-gray-800 ${menuScan ? 'z-[70]' : 'z-30'}`}>
        <div className="flex gap-2.5 px-5 pt-4 pb-2">{cari}{pindai}</div>
        {stats.total > 0 && saringan}
      </div>

      {stats.total > 0 && (
        <div className="h-[58px] px-5 pt-1.5 flex items-center justify-between gap-3 text-sm font-semibold text-gray-600 dark:text-gray-400">
          <span>{belumLengkap ? `${att.belum} belum ditandai` : 'Semua ditandai'}</span>
          {hadirSemua}
        </div>
      )}
      {daftar}

      {/* SIMPAN SESI — aksi utama sesi, selalu dalam jangkauan jempol */}
      {stats.total > 0 && (
        <div className="fixed inset-x-0 atas-nav md:left-[248px] md:bottom-0 z-20 h-[78px] px-5 flex items-center gap-5 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800">
          <div className="flex-1 min-w-0">
            {belumLengkap
              ? <p className="h-7 flex items-center gap-1.5 text-[13px] font-medium text-gray-600 dark:text-gray-400"><span className="font-num font-bold text-2xl tabular-nums text-gray-900 dark:text-white">{ditandai}</span>dari {stats.total} ditandai</p>
              : <p className="h-7 flex items-center gap-1.5 text-sm font-bold text-hadir-600 dark:text-hadir-400"><CheckIcon size={16} weight="bold" />Semua ditandai</p>}
            <div className="mt-1.5 h-1.5 rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden" role="progressbar" aria-valuenow={Math.round((ditandai / stats.total) * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Kemajuan penandaan kehadiran">
              <div className={`h-full origin-left transition-transform duration-500 ${belumLengkap ? 'bg-dongker-500 dark:bg-dongker-300' : 'bg-hadir-600 dark:bg-hadir-400'}`} style={{ transform: `scaleX(${ditandai / stats.total})` }} />
            </div>
          </div>
          <button type="button" onClick={handleArchiveSession} title="Arsipkan ke Riwayat, lalu ceklis dikosongkan" className={`shrink-0 h-[50px] px-5 rounded-[14px] ${TOMBOL_UTAMA}`}>Simpan sesi</button>
        </div>
      )}

      {kpmTerbuka && (
        <LembarBawah judul={namaRapi(kpmTerbuka.name)} onTutup={() => setExpandedId(null)}>
          <p className="text-sm font-medium leading-relaxed text-gray-600 dark:text-gray-400">
            <span className="block">{alamatRapi(kpmTerbuka.address) || 'Alamat belum diisi'}</span>
            <span className="block">{[ringkasKomponen(kpmTerbuka.components) || 'Tanpa komponen', danaKpm > 0 && formatRupiah(danaKpm)].filter(Boolean).join(' · ')}</span>
            <span className="block">Penerima {kpmTerbuka.bpnt ? 'PKH dan BPNT' : 'PKH'}</span>
          </p>
          {rincian(kpmTerbuka)}
        </LembarBawah>
      )}
      {detailTerbuka && !formTerbuka && (
        <LembarBawah judul="Sesi pertemuan" onTutup={() => setDetailTerbuka(false)}
          aksi={<button type="button" onClick={bukaForm} className="shrink-0 h-11 px-3.5 rounded-xl bg-dongker-50 dark:bg-gray-800 text-dongker-600 dark:text-dongker-200 text-sm font-bold flex items-center gap-1.5"><PencilSimpleIcon size={18} />Ubah</button>}>
          <DetailSesi sesi={sesi} stats={stats} att={att} form={form} />
        </LembarBawah>
      )}
      {formTerbuka && (
        <LembarBawah judul="Ubah sesi" onTutup={tutupForm} kaki={<button type="button" onClick={tutupForm} className={`w-full h-[50px] rounded-[14px] ${TOMBOL_UTAMA}`}>Selesai</button>}>
          <div className="pt-3"><SesiForm {...form} /></div>
        </LembarBawah>
      )}
    </div>
  );
}
