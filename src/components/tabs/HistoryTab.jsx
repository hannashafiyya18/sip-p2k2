import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArchiveIcon, CalendarBlankIcon, CaretDownIcon, CaretRightIcon, CheckCircleIcon, CheckIcon, CheckSquareIcon, CircleNotchIcon,
  MagnifyingGlassIcon, PaperPlaneTiltIcon, PrinterIcon, SlidersHorizontalIcon, TrashIcon, XIcon,
} from '@phosphor-icons/react';
import { useLayarLebar } from '../../hooks/useMedia';
import {
  HARI, NAMA_BULAN, PILIHAN_URUT, SEMUA, bulanTahun, cocokCari, kelompokkanTanggal, tanggalLokal, tanggalPendek, urutPerTanggal, urutkanSesi,
} from '../../utils/riwayat';
import { DeretBulan, LembarBulan, PilihBulan } from '../ui/BarisBulan';
import BarisSesi from '../ui/BarisSesi';
import CetakLaporan from '../ui/CetakLaporan';
import DateBlock from '../ui/DateBlock';
import KelompokBulan from '../ui/KelompokBulan';
import LembarBawah from '../ui/LembarBawah';
import MenuBot from '../ui/MenuBot';
import { AksiSesi, IsiSesi, KepalaSesi } from '../ui/RincianSesi';

const UTAMA = 'bg-dongker-600 hover:bg-dongker-700 text-white dark:bg-dongker-300 dark:text-dongker-950 dark:hover:bg-dongker-200 font-bold transition active:scale-[0.98]';
const GARIS = 'border border-gray-300 dark:border-gray-700 text-sm font-bold text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-gray-800 transition';
const LEMBUT = 'bg-dongker-50 hover:bg-dongker-100 text-dongker-600 dark:bg-gray-800 dark:hover:bg-gray-700 dark:text-dongker-200 font-bold transition active:scale-[0.98]';
const HAPUS = 'border border-gray-300 dark:border-gray-700 font-bold text-alfa-600 hover:bg-alfa-50 dark:text-alfa-400 dark:hover:bg-alfa-950 flex items-center justify-center gap-2 transition active:scale-[0.98] disabled:text-gray-500 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:active:scale-100';

// Sesi yang dirender per tahap; sisanya dimuat otomatis saat digulir supaya tetap ringan di HP.
const PER_TAHAP = 24;
const KOSONG = new Set();

const TombolTutup = ({ onClick }) => <button type="button" onClick={onClick} aria-label="Tutup" className="shrink-0 w-11 h-11 -mr-2.5 rounded-xl flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition"><XIcon size={20} /></button>;

const Kosong = ({ judul, ket, aksi, onAksi, ikon }) => (
  <div className="flex-1 flex flex-col items-center justify-center px-9 py-16 text-center">
    {React.createElement(ikon, { size: 44, className: "text-dongker-500 dark:text-dongker-300" })}
    <h2 className="mt-2.5 text-xl font-extrabold tracking-tight text-gray-900 dark:text-white">{judul}</h2>
    <p className="mt-2 max-w-[38ch] break-words text-[15px] font-medium leading-normal text-gray-600 dark:text-gray-400">{ket}</p>
    {aksi && <button type="button" onClick={onAksi} className={`mt-5 h-11 px-5 rounded-xl text-sm ${LEMBUT}`}>{aksi}</button>}
  </div>
);

// Riwayat: sesi yang sudah disimpan, per bulan. Laptop (xl ke atas): daftar + panel di kanan.
// HP & tablet: satu daftar penuh; rincian, saringan, dan cetak laporan dibuka sebagai lembar bawah.
//   mode: 'sesi' | 'cetak' | 'kelompok' | 'pilih' | 'kirim' (pilih untuk bot) | 'bulan' & 'saring' (HP)
export default function HistoryTab({
  menu, peringatan, isCompact, memuat, history, filteredHistory, daftarKelompok, capaian,
  tahun, setTahun, bulan, setBulan, kelompok, setKelompok, setShowGroupFilter,
  laporan, setLaporan, cetakBulanan, cetakSemester, isGeneratingPDF, hitungRekap, salinRekap, unduhRekap,
  onInput, onBukaInput, onUbah, onHapus, onHapusBanyak, onInputSiks, onImporBot, onKirimBot, loadPhoto,
}) {
  const lebar = useLayarLebar();
  const [mode, setMode] = useState('sesi');
  const [idBuka, setIdBuka] = useState(null);
  const [cari, setCari] = useState('');
  const [urutan, setUrutan] = useState('terbaru');
  const [siks, setSiks] = useState('semua'); // semua | belum | sudah
  const [jenis, setJenis] = useState('bulanan');
  const [koreksi, setKoreksi] = useState({ kunci: '', isi: {} }); // koreksi rekap, hanya untuk periodenya
  const memilih = mode === 'pilih' || mode === 'kirim';

  // ---------- Daftar sesi ----------
  const kata = cari.trim().toLowerCase();
  const hasilCari = useMemo(() => filteredHistory.filter((h) => cocokCari(h, kata)), [filteredHistory, kata]);
  const jumlahSudah = hasilCari.filter((h) => h.siks === 'sudah').length;
  const daftar = useMemo(
    () => urutkanSesi(siks === 'semua' ? hasilCari : hasilCari.filter((h) => (h.siks === 'sudah') === (siks === 'sudah')), urutan),
    [hasilCari, siks, urutan],
  );

  // Pilihan dan jumlah yang dimuat terikat pada saringan. Begitu bulan, kelompok, pencarian, atau
  // status berganti, keduanya kembali kosong: sesi yang tidak terlihat tidak boleh ikut terhapus.
  const saringan = [tahun, bulan, kelompok, siks, kata].join('|');
  const [pilihan, setPilihan] = useState({ kunci: '', id: KOSONG });
  if (pilihan.kunci !== saringan) setPilihan({ kunci: saringan, id: KOSONG });
  const idPilihan = pilihan.kunci === saringan ? pilihan.id : KOSONG;
  const terpilih = daftar.filter((h) => idPilihan.has(String(h.id)));
  const setTerpilih = (id) => setPilihan({ kunci: saringan, id: new Set(id) });
  const ubahPilihan = (id) => { const s = new Set(idPilihan); if (!s.delete(String(id))) s.add(String(id)); setTerpilih(s); };

  const kunciDaftar = `${saringan}|${urutan}`;
  const [tahap, setTahap] = useState({ kunci: '', n: PER_TAHAP });
  const batas = tahap.kunci === kunciDaftar ? tahap.n : PER_TAHAP;
  const muatLagi = useCallback(() => setTahap((t) => ({ kunci: kunciDaftar, n: (t.kunci === kunciDaftar ? t.n : PER_TAHAP) + PER_TAHAP })), [kunciDaftar]);
  const ujungRef = useRef(null);
  useEffect(() => {
    if (!ujungRef.current) return undefined;
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) muatLagi(); }, { rootMargin: '200px' });
    io.observe(ujungRef.current);
    return () => io.disconnect();
  }, [muatLagi, batas, daftar.length, lebar]);
  const gulirRef = useRef(null);
  const awalRef = useRef(null); // HP: batas atas daftar, tepat di bawah capaian bulan
  // Isi daftar berganti = mulai lagi dari sesi teratas, bukan dari posisi gulir yang lama.
  useEffect(() => {
    if (gulirRef.current) gulirRef.current.scrollTop = 0;
    else if (awalRef.current?.getBoundingClientRect().top < 0) awalRef.current.scrollIntoView();
  }, [kunciDaftar]);

  const perTanggal = urutPerTanggal(urutan);
  const bagian = kelompokkanTanggal(daftar.slice(0, batas), perTanggal);
  const terbuka = daftar.find((h) => h.id === idBuka) || (lebar ? daftar[0] : null) || null;

  // ---------- Periode ----------
  const perBulan = capaian?.perBulan || [];
  const total = capaian?.total || 0;
  const capaianBulan = capaian?.mode === 'bulan' ? capaian : null;
  const { tahunMin, tahunMaks } = useMemo(() => {
    const semuaTahun = history.flatMap((h) => tanggalLokal(h?.date)?.getFullYear() ?? []);
    const kini = new Date().getFullYear();
    return { tahunMin: Math.min(kini, ...semuaTahun), tahunMaks: Math.max(kini, ...semuaTahun) };
  }, [history]);
  const periode = bulan === 'all' ? `Semua bulan ${tahun}` : `${NAMA_BULAN[bulan]} ${tahun}`;
  // Laporan mengikuti bulan yang sedang dibuka, supaya periodenya tidak perlu dipilih dua kali.
  const gantiBulan = (b) => {
    setBulan(b);
    if (b !== 'all') setLaporan((l) => ({ ...l, bulan: b, semester: b < 6 ? 1 : 2 }));
    if (mode === 'bulan' || (mode === 'kelompok' && b === 'all')) setMode('sesi');
  };
  const gantiTahun = (t) => { setTahun(t); setLaporan((l) => ({ ...l, tahun: t })); };
  const propsBulan = { bulan, setBulan: gantiBulan, tahun, setTahun: gantiTahun, perBulan, total, tahunMin, tahunMaks };

  // ---------- Aksi ----------
  const tutup = () => setMode('sesi');
  const bukaCetak = () => { setIdBuka(null); setLaporan((l) => ({ ...l, kelompok })); setMode('cetak'); };
  const bukaKelompok = () => { setIdBuka(null); setMode('kelompok'); };
  const mulaiPilih = (m) => { setIdBuka(null); setTerpilih([]); setMode(m); };
  const klik = (h) => { if (memilih) ubahPilihan(h.id); else { setIdBuka(h.id); setMode('sesi'); } };
  const aksiPilihan = () => {
    const id = terpilih.map((h) => String(h.id));
    // Dibatalkan = pilihan tetap; mode pilih baru selesai setelah sesinya benar-benar terhapus.
    if (mode === 'kirim') { onKirimBot(id); tutup(); } else onHapusBanyak(id, tutup);
  };

  const kunciRekap = `${laporan.tahun}-${laporan.bulan}`;
  const rekapHitung = useMemo(() => (mode === 'cetak' && jenis === 'rekap' ? hitungRekap(laporan.bulan, laporan.tahun) : null), [mode, jenis, hitungRekap, laporan.bulan, laporan.tahun]);
  const rekap = rekapHitung && { ...rekapHitung, ...(koreksi.kunci === kunciRekap ? koreksi.isi : {}) };
  const propsCetak = {
    jenis, setJenis, laporan, setLaporan, history, daftarKelompok, sibuk: isGeneratingPDF, cetakBulanan, cetakSemester,
    tahunPilihan: Array.from({ length: tahunMaks - tahunMin + 1 }, (_, i) => tahunMaks - i),
    rekap, salinRekap, unduhRekap,
    setKoreksi: (k, v) => setKoreksi((r) => ({ kunci: kunciRekap, isi: { ...(r.kunci === kunciRekap ? r.isi : {}), [k]: v } })),
  };

  // ---------- Potongan tampilan ----------
  const kotakCari = (
    <label className={`flex-1 min-w-0 flex items-center gap-2.5 px-3.5 text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 focus-within:ring-2 focus-within:ring-dongker-500 transition-shadow ${lebar ? 'h-11 rounded-[11px]' : 'h-[50px] rounded-[14px]'}`}>
      <MagnifyingGlassIcon size={20} className="shrink-0" />
      <input type="search" inputMode="search" aria-label="Cari kelompok, materi, atau nama KPM" placeholder={lebar ? 'Cari kelompok atau nama KPM' : 'Cari kelompok atau KPM'} value={cari} onChange={(e) => setCari(e.target.value)}
        className="flex-1 min-w-0 bg-transparent border-none outline-none text-base xl:text-sm font-medium text-gray-900 dark:text-white placeholder:text-gray-600 dark:placeholder:text-gray-400 [&::-webkit-search-cancel-button]:hidden" />
      {cari && <button type="button" onClick={() => setCari('')} aria-label="Hapus pencarian" className="shrink-0 w-9 h-9 -mr-2 rounded-lg flex items-center justify-center hover:text-gray-900 dark:hover:text-white"><XIcon size={16} weight="bold" /></button>}
    </label>
  );

  const tabSiks = (
    <div role="group" aria-label="Saring status SIKS-NG" className="flex gap-6">
      {[['semua', 'Semua', hasilCari.length], ['belum', 'Belum SIKS', hasilCari.length - jumlahSudah], ['sudah', 'Sudah SIKS', jumlahSudah]].map(([k, l, n]) => (
        <button key={k} type="button" aria-pressed={siks === k} onClick={() => setSiks(k)}
          className={`relative h-11 flex items-center gap-2 whitespace-nowrap text-sm transition-colors ${siks === k ? 'font-bold text-dongker-600 dark:text-dongker-200' : 'font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}>
          {l}<span className="font-num font-bold text-base leading-none tabular-nums">{n}</span>
          {siks === k && <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[3px] rounded-full bg-dongker-600 dark:bg-dongker-300" />}
        </button>
      ))}
    </div>
  );

  const kosong = daftar.length > 0 ? null
    : memuat ? <div className="flex-1 flex items-center justify-center gap-2.5 py-20 text-sm font-semibold text-gray-600 dark:text-gray-400"><CircleNotchIcon size={20} className="animate-spin" />Memuat riwayat…</div>
      : history.length === 0 ? <Kosong ikon={ArchiveIcon} judul="Belum ada sesi tersimpan" ket="Isi kehadiran di halaman Input, lalu tekan Simpan sesi." aksi="Buka Input" onAksi={onBukaInput} />
        : kata && hasilCari.length === 0 ? <Kosong ikon={MagnifyingGlassIcon} judul="Tidak ada sesi yang cocok" ket={`Kata kunci “${cari.trim()}” tidak ditemukan di ${bulan === 'all' ? `tahun ${tahun}` : periode}.`} aksi={bulan === 'all' ? 'Hapus pencarian' : 'Cari di semua bulan'} onAksi={() => (bulan === 'all' ? setCari('') : gantiBulan('all'))} />
          : hasilCari.length > 0 ? (siks === 'belum'
            ? <Kosong ikon={CheckCircleIcon} judul={`${hasilCari.length} sesi sudah masuk`} ket="Tidak ada yang perlu diinput ke SIKS-NG pada daftar ini." />
            : <Kosong ikon={ArchiveIcon} judul="Belum ada yang masuk SIKS-NG" ket="Tandai sesi setelah tersimpan di SIKS-NG, lewat tombol Input ke SIKS-NG." />)
            : kelompok !== SEMUA ? <Kosong ikon={ArchiveIcon} judul={`Belum ada sesi ${kelompok}`} ket={`Tidak ada sesi kelompok ini pada ${periode}.`} aksi="Lihat semua kelompok" onAksi={() => setKelompok(SEMUA)} />
              : capaianBulan?.belumWaktunya ? <Kosong ikon={CalendarBlankIcon} judul={`${periode} belum berjalan`} ket="Sesi muncul di sini setelah disimpan dari halaman Input." />
                : <Kosong ikon={CalendarBlankIcon} judul="Belum ada sesi" ket={`Belum ada sesi tersimpan pada ${periode}.`} aksi={bulan === 'all' ? null : 'Lihat semua bulan'} onAksi={() => gantiBulan('all')} />;

  const baris = (h) => (
    <BarisSesi key={h.id} sesi={h} lebar={lebar} isCompact={isCompact} terbuka={mode === 'sesi' && terbuka?.id === h.id}
      awalan={!perTanggal ? tanggalPendek(h.date) : null} memilih={memilih} dipilih={idPilihan.has(String(h.id))} onKlik={() => klik(h)} />
  );
  const isiDaftar = bagian.map(({ key, date, tgl, sesi }, i) => {
    const judulBulan = bulan === 'all' && perTanggal ? bulanTahun(date) : null;
    const bulanBaru = judulBulan && (i === 0 || bulanTahun(bagian[i - 1].date) !== judulBulan);
    const pb = bulanBaru && kelompok === SEMUA && tgl ? perBulan[tgl.getMonth()] : null;
    return (
      <React.Fragment key={key}>
        {bulanBaru && (
          <h2 className={`flex items-baseline justify-between gap-3 bg-gray-50 dark:bg-gray-950 border-gray-200 dark:border-gray-800 py-2.5 text-sm font-bold text-gray-700 dark:text-gray-200 ${lebar ? 'px-6' : 'px-5'} ${i ? 'border-y' : 'border-b'}`}>
            {judulBulan}{pb && total > 0 && <span className="font-medium text-gray-600 dark:text-gray-400 tabular-nums">{pb.jumlah} dari {total} kelompok</span>}
          </h2>
        )}
        <section aria-label={date} className={`flex ${lebar ? 'gap-3 pl-6 pr-3 py-2.5' : 'gap-3.5 pl-5 py-2'} ${i && !bulanBaru ? 'border-t border-gray-200 dark:border-gray-800' : ''}`}>
          <div className={`w-14 shrink-0 ${isCompact ? 'pt-0' : 'pt-0.5'}`}>{tgl && <DateBlock day={String(tgl.getDate()).padStart(2, '0')} label={HARI[tgl.getDay()]} />}</div>
          <div className="flex-1 min-w-0">{sesi.map(baris)}</div>
        </section>
      </React.Fragment>
    );
  });
  const ujung = batas < daftar.length && (
    <div ref={ujungRef} className="py-3 flex justify-center border-t border-gray-200 dark:border-gray-800">
      <button type="button" onClick={muatLagi} className="h-11 px-4 rounded-xl text-sm font-bold text-dongker-600 dark:text-dongker-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition">Muat sesi berikutnya ({batas} dari {daftar.length})</button>
    </div>
  );

  const pilihSemua = daftar.length > 0 && (
    <button type="button" onClick={() => setTerpilih(terpilih.length === daftar.length ? [] : daftar.map((h) => String(h.id)))} className="shrink-0 h-11 px-2 text-sm font-bold">{terpilih.length === daftar.length ? 'Kosongkan' : `Pilih semua ${daftar.length}`}</button>
  );
  const tombolPilihan = (kelas) => (mode === 'kirim'
    ? <button type="button" disabled={!terpilih.length} onClick={aksiPilihan} className={`w-full flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed ${UTAMA} ${kelas}`}><PaperPlaneTiltIcon size={20} />Kirim {terpilih.length} sesi ke bot</button>
    : <button type="button" disabled={!terpilih.length} onClick={aksiPilihan} className={`w-full ${HAPUS} ${kelas}`}><TrashIcon size={20} />Hapus {terpilih.length} sesi</button>);

  const aksiSesi = terbuka && <AksiSesi sesi={terbuka} onInputSiks={() => onInputSiks(terbuka)} onUbah={() => onUbah(terbuka)} onHapus={() => onHapus(terbuka)} />;
  const menuBot = (kelas) => <MenuBot onImpor={onImporBot} onAntrean={() => onKirimBot([])} onPilihKirim={() => mulaiPilih('kirim')} className={kelas} />;

  // ---------- Laptop ----------
  if (lebar) {
    const panel = (judul, ket, isi, kaki) => (
      <div key={mode} className="flex-1 min-h-0 flex flex-col animate-in fade-in duration-200" onKeyDown={(e) => { if (e.key === 'Escape') tutup(); }}>
        <div className="shrink-0 px-7 pt-5 pb-3 flex items-start justify-between gap-3">
          <div className="min-w-0 pt-1.5"><h2 className="text-xl font-extrabold tracking-tight leading-snug">{judul}</h2>{ket && <p className="mt-0.5 text-sm font-medium text-gray-600 dark:text-gray-400">{ket}</p>}</div>
          <TombolTutup onClick={tutup} />
        </div>
        <div className="flex-1 min-h-0 relative overflow-y-auto custom-scrollbar px-7 pt-1 pb-6">{isi}</div>
        {kaki && <div className="shrink-0 px-7 py-4 border-t border-gray-200 dark:border-gray-800">{kaki}</div>}
      </div>
    );
    return (
      <div className="h-dvh flex animate-in fade-in duration-300">
        <div className="flex-1 min-w-0 flex flex-col px-6 pt-6">
          {peringatan && <div className="mb-4">{peringatan}</div>}
          <div className="shrink-0 flex items-center gap-2.5">
            <div className="flex-1 min-w-0">
              <h1 className="text-[26px] font-extrabold tracking-tight leading-tight text-gray-900 dark:text-white">Riwayat</h1>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mt-0.5">{periode} · {filteredHistory.length} sesi</p>
            </div>
            <button type="button" onClick={bukaCetak} aria-pressed={mode === 'cetak'} className="shrink-0 h-11 px-4 rounded-xl bg-dongker-100 hover:bg-dongker-200 text-dongker-600 dark:bg-gray-800 dark:hover:bg-gray-700 dark:text-dongker-200 font-bold text-sm flex items-center gap-2 transition active:scale-[0.98]"><PrinterIcon size={20} />Cetak laporan</button>
            {menuBot(`w-11 h-11 rounded-xl bg-white dark:bg-gray-900 flex items-center justify-center ${GARIS}`)}
          </div>

          <LembarBulan {...propsBulan} capaian={capaianBulan} onBukaKelompok={bukaKelompok} onInput={onInput} />

          <section aria-label="Daftar sesi" className="mt-4 flex-1 min-h-0 flex flex-col rounded-t-2xl border border-b-0 border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
            <div className="shrink-0 border-b border-gray-200 dark:border-gray-800">
              <div className="flex items-center gap-2.5 p-3 pb-1">
                {kotakCari}
                <button type="button" onClick={() => setShowGroupFilter(true)} aria-label={`Ganti kelompok, sekarang ${kelompok}`} className={`shrink-0 max-w-[30%] h-11 px-3.5 rounded-[11px] flex items-center gap-2 ${GARIS}`}><span className="truncate">{kelompok}</span><CaretDownIcon size={14} weight="bold" className="shrink-0 text-gray-500" /></button>
                <span className="relative shrink-0">
                  <select value={urutan} onChange={(e) => setUrutan(e.target.value)} aria-label="Urutkan sesi" className={`h-11 pl-3.5 pr-9 rounded-[11px] appearance-none bg-transparent dark:bg-gray-900 outline-none focus-visible:ring-2 focus-visible:ring-dongker-500 ${GARIS}`}>
                    {PILIHAN_URUT.map(([v, , l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                  <CaretDownIcon size={14} weight="bold" className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500" />
                </span>
                <button type="button" onClick={() => (memilih ? tutup() : mulaiPilih('pilih'))} aria-pressed={memilih} aria-label={memilih ? 'Selesai memilih' : 'Pilih beberapa sesi'} title={memilih ? 'Selesai memilih' : 'Pilih beberapa sesi'} className={`shrink-0 h-11 px-3 min-[1440px]:px-3.5 rounded-[11px] flex items-center gap-2 text-sm ${memilih ? LEMBUT : GARIS}`}>{memilih ? <><CheckIcon size={16} weight="bold" />Selesai</> : <><CheckSquareIcon size={18} /><span className="hidden min-[1440px]:inline">Pilih</span></>}</button>
              </div>
              <div className="flex items-center justify-between gap-3 pl-6 pr-4 text-dongker-600 dark:text-dongker-200">{tabSiks}{memilih && pilihSemua}</div>
            </div>
            <div ref={gulirRef} className="relative flex-1 min-h-0 overflow-y-auto custom-scrollbar flex flex-col">{kosong || <div>{isiDaftar}{ujung}</div>}</div>
          </section>
        </div>

        <aside aria-label={{ cetak: 'Cetak laporan', kelompok: 'Kelompok bulan ini', pilih: 'Sesi dipilih', kirim: 'Sesi dipilih' }[mode] || 'Rincian sesi'} className="w-[348px] min-[1440px]:w-[400px] shrink-0 h-full flex flex-col bg-white dark:bg-gray-900 border-l border-gray-200 dark:border-gray-800 text-gray-900 dark:text-white">
          {mode === 'cetak' ? <CetakLaporan {...propsCetak}>{({ isi, kaki }) => panel('Cetak laporan', null, isi, kaki)}</CetakLaporan>
            : mode === 'kelompok' && capaianBulan ? panel(periode, null, <KelompokBulan capaian={capaianBulan} onInput={onInput} />)
              : memilih ? panel(`${terpilih.length} sesi dipilih`, periode, (
                <>
                  <ul className="divide-y divide-gray-200 dark:divide-gray-800">
                    {terpilih.map((h) => (
                      <li key={h.id} className="flex items-center gap-2 text-sm">
                        <span className="flex-1 min-w-0 truncate font-bold">{h.groupName}</span>
                        <span className="shrink-0 font-medium text-gray-600 dark:text-gray-400 tabular-nums">{tanggalPendek(h.date)}</span>
                        <button type="button" onClick={() => ubahPilihan(h.id)} aria-label={`Batal pilih ${h.groupName}, ${tanggalPendek(h.date)}`} className="shrink-0 w-11 h-11 -mr-3 flex items-center justify-center text-gray-500 hover:text-gray-900 dark:hover:text-white"><XIcon size={16} /></button>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-[13px] font-medium leading-relaxed text-gray-600 dark:text-gray-400">{terpilih.length ? 'Mengganti bulan, pencarian, atau saringan mengosongkan pilihan.' : 'Klik sesi di daftar untuk memilihnya.'}</p>
                </>
              ), tombolPilihan('h-12 rounded-xl text-[15px]'))
                : terbuka ? (
                  <div key={terbuka.id} className="flex-1 min-h-0 flex flex-col animate-in fade-in duration-200">
                    <div className="flex-1 min-h-0 relative overflow-y-auto custom-scrollbar px-7 pt-7 pb-5 space-y-4"><KepalaSesi sesi={terbuka} /><IsiSesi sesi={terbuka} loadPhoto={loadPhoto} /></div>
                    <div className="shrink-0 px-7 py-4 border-t border-gray-200 dark:border-gray-800">{aksiSesi}</div>
                  </div>
                ) : <p className="m-auto max-w-[26ch] text-center text-sm font-medium text-gray-600 dark:text-gray-400">Rincian sesi yang dipilih tampil di sini.</p>}
        </aside>
      </div>
    );
  }

  // ---------- HP & tablet ----------
  const disaring = kelompok !== SEMUA || urutan !== 'terbaru';
  return (
    <div className={`min-h-[calc(100dvh-96px)] flex flex-col bg-white dark:bg-gray-950 animate-in fade-in duration-300 ${memilih ? 'pb-16' : ''}`}>
      {memilih ? (
        <header className="sticky top-0 z-30 shrink-0 h-[92px] pl-2 pr-3 flex items-center gap-1.5 bg-dongker-600 dark:bg-dongker-800 text-white">
          <button type="button" onClick={tutup} aria-label="Selesai memilih" className="w-12 h-12 rounded-xl flex items-center justify-center hover:bg-white/10 focus-visible:outline-white"><XIcon size={22} /></button>
          <h1 aria-live="polite" className="flex-1 min-w-0 text-xl font-extrabold tracking-tight">{terpilih.length} sesi dipilih</h1>
          {pilihSemua}
        </header>
      ) : (
        <header className="shrink-0 h-[92px] pl-5 pr-2 flex items-center gap-1 bg-dongker-600 dark:bg-dongker-800 text-white">
          <div className="flex-1 min-w-0">
            <h1 className="text-[22px] font-extrabold tracking-tight leading-7">Riwayat</h1>
            <button type="button" onClick={() => setMode('bulan')} aria-haspopup="dialog" aria-label={`Ganti bulan, sekarang ${periode}`} className="max-w-full h-11 -mb-3 pt-1 flex items-start gap-1.5 text-left focus-visible:outline-white text-[13px] font-medium text-dongker-200">
              <span className="truncate">{periode} · {filteredHistory.length} sesi</span><CaretDownIcon size={12} weight="bold" className="shrink-0 mt-1" />
            </button>
          </div>
          <button type="button" onClick={bukaCetak} aria-label="Cetak laporan" aria-haspopup="dialog" className="shrink-0 w-12 h-12 rounded-xl flex items-center justify-center hover:bg-white/10 focus-visible:outline-white active:scale-95 transition"><PrinterIcon size={24} /></button>
          <div className="hidden md:block">{menuBot('w-12 h-12 rounded-xl flex items-center justify-center hover:bg-white/10 focus-visible:outline-white transition')}</div>
          {menu}
        </header>
      )}
      {peringatan && <div className="px-4 pt-4">{peringatan}</div>}
      <DeretBulan {...propsBulan} />
      {capaianBulan && !memilih && (
        <button type="button" onClick={bukaKelompok} aria-haspopup="dialog" className="shrink-0 min-h-[50px] px-5 flex items-center gap-2 text-left text-sm font-bold text-gray-900 dark:text-white border-b border-gray-200 dark:border-gray-800 focus-visible:-outline-offset-2">
          {capaianBulan.belum.length === 0 && <CheckCircleIcon size={18} weight="fill" className="shrink-0 text-hadir-600 dark:text-hadir-400" />}
          <span className="flex-1">{capaianBulan.belum.length === 0 ? `Semua ${total} kelompok sudah diinput` : `${capaianBulan.sudah.length} dari ${total} kelompok sudah diinput`}</span>
          <CaretRightIcon size={14} weight="bold" className="shrink-0 text-dongker-600 dark:text-dongker-300" />
        </button>
      )}
      <div ref={awalRef} />
      {history.length > 0 && (
        <div className={`z-20 bg-white dark:bg-gray-950 border-b border-gray-200 dark:border-gray-800 ${memilih ? '' : 'sticky top-0'}`}>
          {!memilih && (
            <div className="flex gap-2.5 px-5 pt-3">
              {kotakCari}
              <button type="button" onClick={() => setMode('saring')} aria-haspopup="dialog" aria-label={disaring ? 'Saring dan urutkan, sedang aktif' : 'Saring dan urutkan'} className={`relative shrink-0 w-[50px] h-[50px] rounded-[14px] flex items-center justify-center ${LEMBUT}`}>
                <SlidersHorizontalIcon size={22} />{disaring && <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-dongker-600 dark:bg-dongker-300 ring-2 ring-dongker-50 dark:ring-gray-800" />}
              </button>
            </div>
          )}
          <div className="px-5 pt-1 overflow-x-auto no-scrollbar">{tabSiks}</div>
        </div>
      )}
      {kosong || isiDaftar}
      {ujung}

      {memilih && (
        <div className="fixed inset-x-0 bottom-0 md:left-[248px] z-[52] bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 px-5 pt-3 pb-safe"><div className="pb-3">{tombolPilihan('h-[50px] rounded-[14px] text-base')}</div></div>
      )}
      {mode === 'sesi' && terbuka && (
        <LembarBawah key="sesi" judul={`Sesi ${terbuka.groupName}`} kepala={<KepalaSesi sesi={terbuka} />} onTutup={() => setIdBuka(null)} kaki={aksiSesi}>
          <div className="pt-2"><IsiSesi sesi={terbuka} loadPhoto={loadPhoto} /></div>
        </LembarBawah>
      )}
      {mode === 'bulan' && (
        <LembarBawah key="bulan" judul="Pilih bulan" aksi={<TombolTutup onClick={tutup} />} onTutup={tutup}
          kaki={<button type="button" onClick={() => gantiBulan('all')} className={`w-full h-[50px] rounded-[14px] text-[15px] ${LEMBUT}`}>Tampilkan semua bulan</button>}>
          <PilihBulan {...propsBulan} />
        </LembarBawah>
      )}
      {mode === 'kelompok' && capaianBulan && (
        <LembarBawah key="kelompok" judul={periode} aksi={<TombolTutup onClick={tutup} />} onTutup={tutup}><div className="pt-2"><KelompokBulan capaian={capaianBulan} onInput={onInput} /></div></LembarBawah>
      )}
      {mode === 'cetak' && (
        <CetakLaporan {...propsCetak}>{({ isi, kaki }) => <LembarBawah key="cetak" judul="Cetak laporan" aksi={<TombolTutup onClick={tutup} />} onTutup={tutup} kaki={kaki}>{isi}</LembarBawah>}</CetakLaporan>
      )}
      {mode === 'saring' && (
        <LembarBawah key="saring" judul="Saring dan urutkan" aksi={<TombolTutup onClick={tutup} />} onTutup={tutup}
          kaki={(
            <>
              <button type="button" onClick={tutup} className={`w-full h-[50px] rounded-[14px] text-base ${UTAMA}`}>Tampilkan {daftar.length} sesi</button>
              <button type="button" onClick={() => mulaiPilih('pilih')} className="mt-1 w-full h-12 rounded-[14px] text-sm font-bold text-dongker-600 dark:text-dongker-200 flex items-center justify-center gap-2"><CheckSquareIcon size={20} />Pilih beberapa sesi</button>
            </>
          )}>
          <p className="text-sm font-bold text-gray-700 dark:text-gray-200">Kelompok</p>
          <button type="button" onClick={() => setShowGroupFilter(true)} aria-label={`Ganti kelompok, sekarang ${kelompok}`} className={`mt-1.5 w-full h-12 px-3.5 rounded-xl flex items-center justify-between gap-2 !text-base ${GARIS}`}><span className="truncate">{kelompok}</span><CaretDownIcon size={14} weight="bold" className="shrink-0 text-gray-500" /></button>
          <p className="mt-5 text-sm font-bold text-gray-700 dark:text-gray-200">Urutkan menurut</p>
          <div role="radiogroup" aria-label="Urutkan menurut" className="divide-y divide-gray-200 dark:divide-gray-800">
            {PILIHAN_URUT.map(([v, l]) => (
              <button key={v} type="button" role="radio" aria-checked={urutan === v} onClick={() => setUrutan(v)} className={`w-full h-12 flex items-center justify-between text-left text-[15px] ${urutan === v ? 'font-bold text-dongker-600 dark:text-dongker-200' : 'font-medium'}`}>{l}{urutan === v && <CheckIcon size={18} weight="bold" />}</button>
            ))}
          </div>
        </LembarBawah>
      )}
    </div>
  );
}
