import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Camera, Check, CheckCheck, ChevronDown, ImageUp, Loader2, MapPin, MapPinOff, Save, Search, Star, Thermometer, Trash2, X } from 'lucide-react';
import DateBlock from './DateBlock';
import { UNDERSTANDING_LEVELS, ATTENDANCE_HADIR, ATTENDANCE_SAKIT, ATTENDANCE_ALFA, ATTENDANCE_STATUSES, ATTENDANCE_LABELS } from '../../utils/constants';
import { archivedStatus, countArchivedAttendance } from '../../utils/helpers';
import { fotoPunyaGeotag, kompresFotoKegiatan } from '../../utils/geotagFoto';

const STATUS = {
  [ATTENDANCE_HADIR]: { Ikon: Check, angka: 'text-hadir-600 dark:text-hadir-400', aktif: 'bg-hadir-50 border-hadir-600 text-hadir-700 dark:bg-hadir-900/60 dark:border-hadir-400 dark:text-hadir-300' },
  [ATTENDANCE_SAKIT]: { Ikon: Thermometer, angka: 'text-sakit-600 dark:text-sakit-300', aktif: 'bg-sakit-50 border-sakit-600 text-sakit-700 dark:bg-sakit-900/60 dark:border-sakit-300 dark:text-sakit-300' },
  [ATTENDANCE_ALFA]: { Ikon: X, angka: 'text-alfa-600 dark:text-alfa-400', aktif: 'bg-alfa-50 border-alfa-600 text-alfa-700 dark:bg-alfa-900/60 dark:border-alfa-400 dark:text-alfa-300' },
};
const LABEL_META = { tanggal: 'Tanggal', jamMulai: 'Jam mulai', jamSelesai: 'Jam selesai', tempat: 'Tempat', materi: 'Materi', pemateri: 'Pemateri' };
const BARIS_RINGKASAN = 6;

const tblNetral = 'h-12 px-5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 font-bold text-[15px] hover:bg-gray-50 dark:hover:bg-gray-800 transition flex items-center justify-center gap-2';
const tblUtama = 'h-12 px-5 rounded-xl bg-dongker-600 hover:bg-dongker-700 text-white dark:bg-dongker-300 dark:text-dongker-950 dark:hover:bg-dongker-200 font-bold text-[15px] transition disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2';
const tblKecil = 'h-11 lg:h-10 px-3 rounded-[10px] border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-sm font-bold text-gray-900 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-800 transition flex items-center justify-center gap-1.5';
const kelasInput = (berubah) => `w-full rounded-xl border bg-white dark:bg-gray-800 px-3.5 text-base lg:text-[15px] font-semibold text-gray-900 dark:text-white placeholder:font-medium placeholder:text-gray-500 dark:placeholder:text-gray-400 outline-none focus:ring-2 focus:ring-dongker-500 ${berubah ? 'border-dongker-600 dark:border-dongker-300' : 'border-gray-300 dark:border-gray-600'}`;

const uraiTanggal = (t) => {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(t || '') ? new Date(`${t}T00:00:00`) : null;
  if (!d || Number.isNaN(d.getTime())) return null;
  return {
    hari: d.getDate(),
    bulan: d.toLocaleDateString('id-ID', { month: 'short' }),
    lengkap: d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
  };
};
const ringkas = (v) => { const t = String(v || '').trim(); return !t ? 'kosong' : t.length > 28 ? `${t.slice(0, 27)}…` : t; };

function Kolom({ label, info, children }) {
  const id = useId();
  return (
    <div className="min-w-0">
      <div className="mb-1.5 flex items-baseline justify-between gap-2 text-[13px]">
        <label htmlFor={id} className="shrink-0 font-bold text-gray-600 dark:text-gray-300">{label}</label>
        {info && <span className="truncate font-semibold tabular-nums text-gray-600 dark:text-gray-300">{info}</span>}
      </div>
      {children(id)}
    </div>
  );
}

/**
 * Halaman penuh untuk mengubah sesi yang sudah masuk Riwayat.
 * Laptop: daftar KPM dan detail sesi berdampingan. HP: dua tab.
 * @param sesi       dokumen riwayat yang diedit
 * @param detailAwal baris KPM; `statusWarisan` = status diturunkan dari data lama
 * @param metaAwal   { tanggal, tempat, materi, pemateri, jamMulai, jamSelesai, fotoKegiatan }
 * @param muatFoto   () => Promise<string|null>  untuk foto yang disimpan terpisah
 * @param onSimpan   ({ details, meta, fotoBelumTermuat }) => Promise
 */
export default function EditRiwayatDialog({ sesi, detailAwal, metaAwal, muatFoto, onSimpan, onTutup, showToast, showAlert }) {
  const [details, setDetails] = useState(detailAwal);
  const [meta, setMeta] = useState(metaAwal);
  const [statusFoto, setStatusFoto] = useState(() => (!metaAwal.fotoKegiatan && sesi.hasFoto ? 'memuat' : 'siap')); // 'memuat' | 'gagal' | 'siap'
  const [fotoDiubah, setFotoDiubah] = useState(false);
  const [mengompres, setMengompres] = useState(false);
  const [tab, setTab] = useState('hadir');               // hanya berpengaruh di bawah lg
  const [cari, setCari] = useState('');
  const [saring, setSaring] = useState(null);            // null | { status, idx: Set }
  const [menuBuka, setMenuBuka] = useState(false);
  const [urung, setUrung] = useState(null);              // { pesan, details } sesudah Isi cepat
  const [mauTutup, setMauTutup] = useState(false);
  const [menyimpan, setMenyimpan] = useState(false);
  const dialogRef = useRef(null);
  const konfirmasiRef = useRef(null);
  const menuRef = useRef(null);
  const fotoDisentuh = useRef(false);
  const muatFotoRef = useRef(muatFoto);

  // ---------- Foto yang disimpan terpisah menyusul ----------
  const perluMuat = !metaAwal.fotoKegiatan && !!sesi.hasFoto;
  useEffect(() => {
    if (!perluMuat) return undefined;
    let batal = false;
    muatFotoRef.current().catch(() => null).then((foto) => {
      if (batal || fotoDisentuh.current) return;
      if (foto) setMeta((p) => ({ ...p, fotoKegiatan: foto }));
      setStatusFoto(foto ? 'siap' : 'gagal');
    });
    return () => { batal = true; };
  }, [perluMuat]);

  const gantiFoto = (foto) => { fotoDisentuh.current = true; setMeta((p) => ({ ...p, fotoKegiatan: foto })); setStatusFoto('siap'); setFotoDiubah(true); };
  const unggahFoto = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setMengompres(true);
    try {
      const { dataUrl, geotag } = await kompresFotoKegiatan(file);
      gantiFoto(dataUrl);
      if (!geotag) showToast('Foto dimuat, tetapi tidak punya data lokasi.', 'warning');
    } catch {
      showAlert('Foto Gagal Dimuat', 'Foto tidak bisa diproses. Coba pilih foto lain.');
    } finally {
      setMengompres(false);
    }
  };
  const adaLokasi = useMemo(() => fotoPunyaGeotag(meta.fotoKegiatan), [meta.fotoKegiatan]);

  // ---------- Kehadiran ----------
  const ubahStatus = (index, status) => {
    setUrung(null);
    setDetails((prev) => prev.map((d, i) => {
      if (i !== index) return d;
      const hadir = status === ATTENDANCE_HADIR;
      // Nilai pemahaman yang sudah dibetulkan pendamping (mis. "Sangat Baik") dipertahankan.
      const understanding = hadir ? (d.understanding && d.understanding !== '-' ? d.understanding : 'Baik') : '-';
      return { ...d, status, presence: hadir, understanding, statusWarisan: false };
    }));
  };
  const ubahPemahaman = (index, nilai) => { setUrung(null); setDetails((prev) => prev.map((d, i) => (i === index ? { ...d, understanding: nilai } : d))); };
  const jumlah = countArchivedAttendance(details);
  const isiCepat = (pesan, ubah) => {
    setUrung({ pesan, details });
    setDetails(details.map(ubah));
    setSaring(null);
    setMenuBuka(false);
  };
  const tandaiSemua = (status) => {
    const hadir = status === ATTENDANCE_HADIR;
    isiCepat(`${details.length} KPM ditandai ${hadir ? 'hadir' : 'alfa'}`, (d) => ({ ...d, presence: hadir, status, statusWarisan: false, understanding: hadir ? 'Baik' : '-' }));
  };
  const samakanBaik = () => isiCepat(`Pemahaman ${jumlah.hadir} KPM diisi Baik`, (d) => (d.presence ? { ...d, understanding: 'Baik' } : d));

  // ---------- Apa saja yang berubah ----------
  const ubahanBaris = details.map((d, i) => {
    const a = detailAwal[i];
    const [lama, baru] = [archivedStatus(a), archivedStatus(d)];
    if (lama !== baru) return { dari: ATTENDANCE_LABELS[lama], ke: ATTENDANCE_LABELS[baru] };
    if (d.presence && (a.understanding || '-') !== (d.understanding || '-')) return { dari: a.understanding || '-', ke: d.understanding };
    if (a.statusWarisan && !d.statusWarisan) return { dari: 'Data lama', ke: ATTENDANCE_LABELS[baru] };
    return null;
  });
  const metaBerubah = (k) => (meta[k] || '') !== (metaAwal[k] || '');
  const perubahan = [
    ...details.flatMap((d, i) => (ubahanBaris[i] ? [{ kunci: `kpm-${i}`, nama: d.name, ...ubahanBaris[i] }] : [])),
    ...Object.keys(LABEL_META).filter(metaBerubah).map((k) => ({ kunci: k, nama: LABEL_META[k], dari: ringkas(metaAwal[k]), ke: ringkas(meta[k]) })),
    ...(fotoDiubah ? [{ kunci: 'foto', nama: 'Foto kegiatan', dari: '', ke: meta.fotoKegiatan ? 'Diganti' : 'Dihapus' }] : []),
  ];

  const kata = cari.trim().toLowerCase();
  // Baris tetap di tempatnya walau statusnya baru diubah, supaya salah ketuk mudah dibetulkan.
  const tampil = details.map((kpm, idx) => ({ kpm, idx }))
    .filter(({ kpm, idx }) => (kpm.name || '').toLowerCase().includes(kata) && (!saring || saring.idx.has(idx)));
  const pilihSaring = (status) => setSaring(status ? { status, idx: new Set(details.flatMap((d, i) => (archivedStatus(d) === status ? [i] : []))) } : null);

  // ---------- Simpan, tutup, papan ketik ----------
  const simpan = async () => {
    if (menyimpan) return;
    setMauTutup(false);
    setMenyimpan(true);
    const tersimpan = await onSimpan({ details, meta, fotoBelumTermuat: statusFoto !== 'siap' });
    if (tersimpan === false) setMenyimpan(false);
  };
  const tutup = () => { if (perubahan.length && !menyimpan) setMauTutup(true); else onTutup(); };

  useEffect(() => {
    const asal = document.activeElement;
    dialogRef.current?.focus();
    // Halaman di belakang tidak ikut bergulir (menghindari dua bilah gulir).
    const gulir = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => { document.documentElement.style.overflow = gulir; asal?.focus?.(); };
  }, []);
  useEffect(() => { if (mauTutup) konfirmasiRef.current?.focus(); }, [mauTutup]);
  useEffect(() => {
    if (!urung) return undefined;
    const t = setTimeout(() => setUrung(null), 10000);
    return () => clearTimeout(t);
  }, [urung]);
  useEffect(() => {
    if (!menuBuka) return undefined;
    const klikLuar = (e) => { if (!menuRef.current?.contains(e.target)) setMenuBuka(false); };
    document.addEventListener('pointerdown', klikLuar);
    return () => document.removeEventListener('pointerdown', klikLuar);
  }, [menuBuka]);

  const lanjutMengedit = () => { setMauTutup(false); dialogRef.current?.focus(); };
  const tekanTombol = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      if (mauTutup) lanjutMengedit(); else if (menuBuka) setMenuBuka(false); else tutup();
      return;
    }
    if (e.key !== 'Tab') return;
    const wadah = mauTutup ? konfirmasiRef.current : dialogRef.current;
    const fokus = [...wadah.querySelectorAll('button:not(:disabled), input:not(:disabled), select, textarea')].filter((el) => el.offsetParent !== null);
    const [awal, akhir] = [fokus[0], fokus[fokus.length - 1]];
    if (e.shiftKey && (document.activeElement === awal || document.activeElement === wadah)) { e.preventDefault(); akhir.focus(); }
    else if (!e.shiftKey && document.activeElement === akhir) { e.preventDefault(); awal.focus(); }
  };

  const tgl = uraiTanggal(meta.tanggal || sesi.date);
  const isian = (k, tinggi = 'h-12') => ({ value: meta[k] || '', onChange: (e) => { const v = e.target.value; setMeta((p) => ({ ...p, [k]: v })); }, className: `${kelasInput(metaBerubah(k))} ${tinggi}` });
  const infoJam = (k) => (metaBerubah(k) && metaAwal[k] ? `Semula ${metaAwal[k]}` : null);
  const teksPerubahan = perubahan.length ? `${perubahan.length} perubahan` : 'Belum ada perubahan';
  const tombolSimpan = (
    <><span className="shrink-0">{menyimpan ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}</span>{menyimpan ? 'Menyimpan…' : 'Simpan perubahan'}</>
  );
  const inputFoto = <input type="file" accept="image/*" className="sr-only" onChange={unggahFoto} disabled={mengompres} />;
  const fokusLabel = 'cursor-pointer focus-within:ring-2 focus-within:ring-dongker-500';

  return (
    <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="edit-riwayat-judul" onKeyDown={tekanTombol}
      className="fixed inset-0 z-[90] flex flex-col bg-gray-50 dark:bg-gray-950 outline-none animate-in fade-in duration-200">

      {/* ---------- Kepala ---------- */}
      <header className="shrink-0 bg-dongker-600 dark:bg-dongker-800 lg:bg-white lg:dark:bg-gray-900 lg:border-b lg:border-gray-200 lg:dark:border-gray-700 pt-[env(safe-area-inset-top)]">
        <div className="flex items-center gap-3 lg:gap-4 px-4 lg:px-6 xl:px-8 pt-3 pb-3">
          <button type="button" onClick={tutup} aria-label="Kembali ke Riwayat" title="Kembali" className="w-11 h-11 shrink-0 rounded-xl flex items-center justify-center text-white bg-white/10 hover:bg-white/20 lg:text-gray-900 lg:bg-gray-100 lg:hover:bg-gray-200 lg:dark:text-white lg:dark:bg-gray-800 lg:dark:hover:bg-gray-700 transition"><ArrowLeft size={20} /></button>
          {tgl && <DateBlock day={tgl.hari} label={tgl.bulan} className="order-last lg:order-none" />}
          <div className="flex-1 min-w-0">
            <h2 id="edit-riwayat-judul" className="text-xl lg:text-[22px] leading-tight font-extrabold tracking-tight text-white lg:text-gray-900 lg:dark:text-white">Edit Riwayat Sesi</h2>
            <p className="mt-0.5 truncate text-[13px] lg:text-sm font-semibold text-dongker-200 lg:text-gray-500 lg:dark:text-gray-400">{sesi.groupName}{tgl && <span className="hidden sm:inline"> · {tgl.lengkap}</span>}</p>
          </div>
          <p className="hidden lg:block shrink-0 text-sm font-semibold text-gray-600 dark:text-gray-300">{teksPerubahan}{perubahan.length > 0 && ' belum disimpan'}</p>
          <button type="button" onClick={tutup} className={`hidden lg:flex shrink-0 ${tblNetral}`}>Batal</button>
          <button type="button" onClick={simpan} disabled={!perubahan.length || menyimpan || mengompres} className={`hidden lg:flex shrink-0 ${tblUtama}`}>{tombolSimpan}</button>
        </div>
        <div className="lg:hidden px-4 pb-4">
          <div className="flex gap-1 p-1 rounded-xl bg-white/10" role="group" aria-label="Bagian sesi">
            {[['hadir', 'Kehadiran'], ['detail', 'Detail sesi']].map(([k, l]) => (
              <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={`flex-1 h-11 rounded-[9px] text-sm font-bold transition ${tab === k ? 'bg-white text-dongker-600' : 'text-white hover:bg-white/10'}`}>{l}</button>
            ))}
          </div>
        </div>
      </header>

      <div className="flex-1 min-h-0 flex lg:gap-5 xl:gap-6 lg:px-6 xl:px-8 lg:py-5">

        {/* ---------- Kehadiran ---------- */}
        <section aria-label="Kehadiran KPM" className={`${tab === 'hadir' ? 'flex' : 'hidden'} lg:flex flex-1 min-w-0 flex-col lg:bg-white lg:dark:bg-gray-900 lg:border border-gray-200 dark:border-gray-700 lg:rounded-[14px]`}>
          <div className="shrink-0 flex flex-wrap items-center gap-2 lg:gap-3 p-4 pb-3 lg:p-3.5">
            <div className="w-full sm:w-auto flex gap-0.5 p-1 rounded-xl bg-gray-200/70 lg:bg-gray-100 dark:bg-gray-800 lg:dark:bg-gray-800" role="group" aria-label="Saring menurut kehadiran">
              {[[null, 'Semua', jumlah.total], [ATTENDANCE_HADIR, 'Hadir', jumlah.hadir], [ATTENDANCE_SAKIT, 'Sakit', jumlah.sakit], [ATTENDANCE_ALFA, 'Alfa', jumlah.alfa]].map(([s, l, n]) => {
                const aktif = (saring?.status ?? null) === s;
                return (
                  <button key={l} type="button" aria-pressed={aktif} onClick={() => pilihSaring(s)} className={`flex-1 h-10 lg:h-9 px-2.5 rounded-[9px] text-sm transition flex items-center justify-center gap-1.5 ${aktif ? 'bg-white dark:bg-gray-950 font-bold text-gray-900 dark:text-white' : 'font-semibold text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'}`}>
                    {l} <span className={`font-extrabold tabular-nums ${s ? STATUS[s].angka : ''}`}>{n}</span>
                  </button>
                );
              })}
            </div>
            <div className="relative flex-1 min-w-[150px] lg:max-w-[260px] lg:ml-auto">
              <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400 pointer-events-none" />
              <input type="text" value={cari} onChange={(e) => setCari(e.target.value)} aria-label="Cari nama KPM" placeholder="Cari nama KPM" className={`${kelasInput(false)} h-12 lg:h-11 pl-10 pr-10`} />
              {cari && <button type="button" onClick={() => setCari('')} aria-label="Hapus pencarian" className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"><X size={16} /></button>}
            </div>
            <div ref={menuRef} className="relative shrink-0">
              <button type="button" aria-expanded={menuBuka} onClick={() => setMenuBuka((v) => !v)} disabled={!details.length} className="h-12 lg:h-11 px-3.5 rounded-xl bg-dongker-100 hover:bg-dongker-200 text-dongker-600 dark:bg-dongker-700 dark:hover:bg-dongker-500 dark:text-dongker-100 text-sm font-bold transition disabled:opacity-50 flex items-center gap-2">
                <CheckCheck size={18} /> Isi cepat <ChevronDown size={16} className={`transition-transform ${menuBuka ? 'rotate-180' : ''}`} />
              </button>
              {menuBuka && (
                <div className="absolute right-0 top-full mt-2 z-20 w-[290px] p-2 rounded-[14px] bg-white dark:bg-gray-800 shadow-xl shadow-gray-900/15 dark:shadow-black/50">
                  {[
                    [CheckCheck, 'Tandai semua hadir', `${jumlah.total} KPM, pemahaman diisi Baik`, () => tandaiSemua(ATTENDANCE_HADIR), STATUS[ATTENDANCE_HADIR].angka],
                    [Star, 'Samakan pemahaman: Baik', `Hanya ${jumlah.hadir} KPM yang hadir`, samakanBaik, 'text-dongker-600 dark:text-dongker-300'],
                    [X, 'Tandai semua alfa', `${jumlah.total} KPM, pemahaman dikosongkan`, () => tandaiSemua(ATTENDANCE_ALFA), STATUS[ATTENDANCE_ALFA].angka],
                  ].map((butir, i) => {
                    const [Ikon, l, ket, aksi, warna] = butir;
                    return (
                      <button key={l} type="button" onClick={aksi} disabled={i === 1 && !jumlah.hadir} className="w-full p-3 rounded-[10px] flex items-center gap-3 text-left hover:bg-gray-100 dark:hover:bg-gray-700 transition disabled:opacity-50">
                        <Ikon size={20} className={`shrink-0 ${warna}`} />
                        <span><span className={`block text-[15px] font-bold ${i === 2 ? warna : 'text-gray-900 dark:text-white'}`}>{l}</span><span className="block text-[13px] text-gray-500 dark:text-gray-300">{ket}</span></span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="hidden lg:flex shrink-0 items-center gap-4 h-10 pl-4 pr-[21px] bg-gray-100 dark:bg-gray-800 border-y border-gray-200 dark:border-gray-700 text-xs font-bold text-gray-600 dark:text-gray-300" aria-hidden="true">
            <span className="w-6">No</span><span className="flex-1">Nama KPM</span><span className="w-[264px] xl:w-[288px]">Kehadiran</span><span className="w-[130px] xl:w-[150px]">Pemahaman</span>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar lg:[scrollbar-gutter:stable] px-4 pb-4 lg:p-0 lg:rounded-b-[14px]">
            {tampil.length > 0 ? (
              <ul className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-[14px] lg:border-0 lg:rounded-none divide-y divide-gray-200 dark:divide-gray-700 overflow-hidden">
                {tampil.map(({ kpm, idx }) => {
                  const st = archivedStatus(kpm);
                  const u = ubahanBaris[idx];
                  const warisan = kpm.statusWarisan === true;
                  return (
                    <li key={idx} className={`flex flex-wrap md:flex-nowrap items-center gap-x-3 lg:gap-x-4 gap-y-2 px-3 lg:px-4 pt-2.5 pb-3.5 md:py-2.5 ${u ? 'bg-dongker-50 dark:bg-dongker-900' : ''}`}>
                      <span className="w-6 shrink-0 text-sm font-semibold tabular-nums text-gray-500 dark:text-gray-400">{idx + 1}</span>
                      <div className="flex-1 min-w-0">
                        <p className="break-words text-base lg:text-[15px] leading-snug font-bold text-gray-900 dark:text-white">{kpm.name}</p>
                        {u ? <p className="text-[13px] font-semibold text-gray-600 dark:text-gray-300">Semula {u.dari}</p>
                          : warisan && <p title="Data lama hanya mencatat hadir atau tidak hadir. Ketuk salah satu status untuk memastikan." className="text-[13px] font-medium text-gray-500 dark:text-gray-400">Data lama, status perkiraan</p>}
                      </div>
                      <div className="order-last md:order-none w-full md:w-[264px] xl:w-[288px] shrink-0 grid grid-cols-3 gap-2 md:gap-1.5" role="group" aria-label={`Kehadiran ${kpm.name}`}>
                        {ATTENDANCE_STATUSES.map((s) => {
                          const aktif = st === s;
                          const { Ikon, aktif: warna } = STATUS[s];
                          return (
                            <button key={s} type="button" aria-pressed={aktif} onClick={() => ubahStatus(idx, s)} className={`h-11 md:h-10 rounded-[10px] border text-sm transition active:scale-[0.97] flex items-center justify-center gap-1.5 ${aktif ? `font-bold ${warna} ${warisan ? 'border-dashed' : ''}` : 'font-semibold bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-gray-400 dark:hover:border-gray-500'}`}>
                              <Ikon size={15} strokeWidth={aktif ? 2.75 : 2} className="shrink-0" /> {ATTENDANCE_LABELS[s]}
                            </button>
                          );
                        })}
                      </div>
                      <div className="w-[130px] xl:w-[150px] shrink-0">
                        {kpm.presence ? (
                          <div className="relative">
                            <select aria-label={`Pemahaman ${kpm.name}`} value={kpm.understanding || '-'} onChange={(e) => ubahPemahaman(idx, e.target.value)} className="w-full h-11 md:h-10 pl-3 pr-8 appearance-none truncate rounded-[10px] border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm font-semibold text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-dongker-500">
                              {UNDERSTANDING_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                            </select>
                            <ChevronDown size={16} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400 pointer-events-none" />
                          </div>
                        ) : <span className="block px-3 text-right md:text-left text-sm text-gray-500 dark:text-gray-400" title="Pemahaman hanya dinilai untuk KPM yang hadir">—</span>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="px-6 py-14 text-center">
                <p className="text-[15px] font-bold text-gray-900 dark:text-white">{details.length ? 'Tidak ada KPM yang cocok' : 'Sesi ini belum punya daftar KPM'}</p>
                {details.length > 0 && <button type="button" onClick={() => { setCari(''); setSaring(null); }} className={`mx-auto mt-3 ${tblKecil}`}>Tampilkan semua KPM</button>}
              </div>
            )}
          </div>
        </section>

        {/* ---------- Detail sesi ---------- */}
        <section aria-label="Detail sesi" className={`${tab === 'detail' ? 'block' : 'hidden'} lg:block w-full lg:w-[340px] xl:w-[392px] shrink-0 overflow-y-auto custom-scrollbar lg:bg-white lg:dark:bg-gray-900 lg:border border-gray-200 dark:border-gray-700 lg:rounded-[14px]`}>
          <div className="max-w-xl mx-auto p-4 lg:p-5 space-y-4">
            <h3 className="hidden lg:block text-lg font-extrabold text-gray-900 dark:text-white">Detail sesi</h3>
            <div>
              {meta.fotoKegiatan ? (
                <>
                  <img src={meta.fotoKegiatan} alt="Foto kegiatan sesi ini" className="w-full aspect-[16/10] object-cover rounded-xl bg-gray-100 dark:bg-gray-800" />
                  <div className="mt-3 flex items-center gap-2">
                    <span className={`flex-1 min-w-0 whitespace-nowrap flex items-center gap-1.5 text-sm font-semibold ${adaLokasi ? 'text-hadir-600 dark:text-hadir-400' : 'text-sakit-600 dark:text-sakit-300'}`}>{adaLokasi ? <><MapPin size={16} className="shrink-0" /> Ada lokasi</> : <><MapPinOff size={16} className="shrink-0" /> Tanpa lokasi</>}</span>
                    <label className={`${tblKecil} ${fokusLabel}`}>{mengompres ? <Loader2 size={16} className="animate-spin" /> : <ImageUp size={16} className="lg:max-xl:hidden" />} Ganti{inputFoto}</label>
                    <button type="button" onClick={() => gantiFoto(null)} disabled={mengompres} className={tblKecil}><Trash2 size={16} className="lg:max-xl:hidden" /> Hapus</button>
                  </div>
                  {!adaLokasi && <p className="mt-3 rounded-xl bg-sakit-50 dark:bg-sakit-900/50 px-3.5 py-3 text-[13px] leading-relaxed font-semibold text-sakit-700 dark:text-sakit-200">SIKS-NG meminta foto berlokasi. Ganti dengan foto asli dari kamera, bukan kiriman WhatsApp.</p>}
                </>
              ) : statusFoto === 'memuat' && !mengompres ? (
                <div role="status" className="w-full aspect-[16/10] rounded-xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center gap-2 text-sm font-semibold text-gray-600 dark:text-gray-300"><Loader2 size={18} className="animate-spin" /> Memuat foto…</div>
              ) : (
                <label className={`w-full px-5 py-7 rounded-xl border border-dashed border-gray-400 dark:border-gray-500 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 transition flex flex-col items-center text-center ${fokusLabel}`}>
                  {mengompres ? <Loader2 size={26} className="animate-spin text-dongker-600 dark:text-dongker-300" /> : <Camera size={26} className="text-dongker-600 dark:text-dongker-300" />}
                  <span className="mt-2.5 text-[15px] font-bold text-gray-900 dark:text-white">{mengompres ? 'Memproses foto…' : statusFoto === 'gagal' ? 'Foto lama belum bisa dimuat' : 'Unggah foto kegiatan'}</span>
                  <span className="mt-1 text-[13px] leading-relaxed text-gray-500 dark:text-gray-400">{statusFoto === 'gagal' ? 'Foto lama tidak akan terhapus. Ketuk hanya bila ingin menggantinya.' : 'Pakai foto asli dari kamera agar lokasinya terbaca SIKS-NG.'}</span>
                  {inputFoto}
                </label>
              )}
            </div>
            <Kolom label="Tanggal" info={metaBerubah('tanggal') && metaAwal.tanggal ? `Semula ${metaAwal.tanggal.split('-').reverse().join('/')}` : null}>{(id) => <input id={id} type="date" {...isian('tanggal')} />}</Kolom>
            <div>
              <div className="grid grid-cols-2 gap-3">
                <Kolom label="Mulai" info={infoJam('jamMulai')}>{(id) => <input id={id} type="time" {...isian('jamMulai')} />}</Kolom>
                <Kolom label="Selesai" info={infoJam('jamSelesai')}>{(id) => <input id={id} type="time" {...isian('jamSelesai')} />}</Kolom>
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-gray-500 dark:text-gray-400">Tercetak sebagai Waktu Pelaksanaan di laporan SIKS.</p>
            </div>
            <Kolom label="Tempat">{(id) => <input id={id} type="text" placeholder="Contoh: Rumah ketua kelompok, RT 4 RW 32" {...isian('tempat')} />}</Kolom>
            <Kolom label="Materi" info={`${(meta.materi || '').length} karakter`}>{(id) => <textarea id={id} rows={3} placeholder="Tulis materi lengkap seperti di laporan SIKS" {...isian('materi', 'py-3 leading-relaxed resize-y block')} />}</Kolom>
            <Kolom label="Pemateri">{(id) => <input id={id} type="text" placeholder="Contoh: Pendamping PKH" {...isian('pemateri')} />}</Kolom>
          </div>
        </section>
      </div>

      {/* ---------- Kaki (HP) ---------- */}
      <footer className="lg:hidden shrink-0 flex items-center gap-3 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700">
        <p className="flex-1 min-w-0 text-sm font-bold text-gray-900 dark:text-white">{teksPerubahan}{perubahan.length > 0 && <span className="block text-[13px] font-medium text-gray-500 dark:text-gray-400">Belum disimpan</span>}</p>
        <button type="button" onClick={simpan} disabled={!perubahan.length || menyimpan || mengompres} className={`shrink-0 ${tblUtama}`}>{tombolSimpan}</button>
      </footer>

      <div role="status" className="absolute inset-x-0 bottom-24 lg:bottom-8 z-30 px-4 flex justify-center pointer-events-none">
        {urung && (
          <div className="pointer-events-auto w-full max-w-sm flex items-center gap-3 pl-4 pr-2 py-2 rounded-xl bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 shadow-lg shadow-gray-900/25 animate-in fade-in slide-in-from-bottom-2 duration-200">
            <span className="flex-1 text-sm font-semibold">{urung.pesan}</span>
            <button type="button" onClick={() => { setDetails(urung.details); setUrung(null); }} className="h-10 px-3.5 rounded-lg bg-white/15 hover:bg-white/25 dark:bg-gray-900/10 dark:hover:bg-gray-900/20 text-sm font-bold transition">Urungkan</button>
          </div>
        )}
      </div>

      {/* ---------- Keluar dengan perubahan ---------- */}
      {mauTutup && (
        <div className="fixed inset-0 z-40 bg-black/60 flex items-end sm:items-center justify-center sm:p-6 animate-in fade-in duration-150">
          <div ref={konfirmasiRef} tabIndex={-1} role="alertdialog" aria-modal="true" aria-labelledby="edit-riwayat-keluar" className="w-full sm:max-w-[460px] max-h-[90dvh] overflow-y-auto bg-white dark:bg-gray-900 rounded-t-[20px] sm:rounded-[20px] p-5 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl outline-none">
            <div className="flex items-center gap-3 mb-4">
              <h3 id="edit-riwayat-keluar" className="flex-1 text-xl font-extrabold text-gray-900 dark:text-white">Simpan {perubahan.length} perubahan?</h3>
              <button type="button" onClick={lanjutMengedit} aria-label="Lanjut mengedit" title="Lanjut mengedit" className="w-11 h-11 rounded-xl flex items-center justify-center bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 transition"><X size={18} /></button>
            </div>
            <ul className="mb-5 border-t border-gray-200 dark:border-gray-700 divide-y divide-gray-200 dark:divide-gray-700 text-sm">
              {perubahan.slice(0, BARIS_RINGKASAN).map((p) => (
                <li key={p.kunci} className="flex items-center gap-2 py-3">
                  <span className="flex-1 min-w-0 truncate font-semibold text-gray-900 dark:text-white">{p.nama}</span>
                  {p.dari && <><span className="min-w-0 max-w-[32%] truncate text-gray-500 dark:text-gray-400">{p.dari}</span><ArrowRight size={14} className="shrink-0 text-gray-500 dark:text-gray-400" aria-label="menjadi" /></>}
                  <span className="min-w-0 max-w-[32%] truncate font-bold text-gray-900 dark:text-white">{p.ke}</span>
                </li>
              ))}
              {perubahan.length > BARIS_RINGKASAN && <li className="py-3 text-gray-500 dark:text-gray-400">dan {perubahan.length - BARIS_RINGKASAN} perubahan lain</li>}
            </ul>
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={onTutup} className={`${tblNetral} !px-2`}>Buang perubahan</button>
              <button type="button" onClick={simpan} disabled={mengompres} className={tblUtama}><Save size={18} /> Simpan</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
