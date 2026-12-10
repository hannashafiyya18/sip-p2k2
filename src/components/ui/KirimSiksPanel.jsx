import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { X, Loader2, Send, AlertTriangle, CheckCircle, Square, Camera, ImageOff, Wrench, LogIn, Info, FlaskConical, ShieldCheck, RotateCcw, MousePointerClick, HelpCircle } from 'lucide-react';
import { useJembatanSiks } from '../../hooks/useJembatanSiks';
import { kirimAntrean, ambilAntreanTerkini, hentikanAntrean, jawabPertanyaan } from '../../services/jembatanSiks';
import { defaultFormExport, buildExportKegiatan } from '../../utils/siksGenerator';

const INTERVAL_PANTAU_MS = 2000;

// Label & warna status per kegiatan (status dari hasil-*.json bot + status jembatan).
const STATUS = {
  menunggu:         { teks: 'Menunggu',              kelas: 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-300' },
  diproses:         { teks: 'Diisi bot…',            kelas: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300' },
  konfirmasi:       { teks: 'Menunggu konfirmasi',   kelas: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300' },
  'dry-run':        { teks: 'Terisi (uji coba)',     kelas: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' },
  sukses:           { teks: 'Tersimpan di SIKS',     kelas: 'bg-emerald-600 text-white' },
  sudah:            { teks: 'Sudah SIKS',            kelas: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' },
  'perlu-cek':      { teks: 'Perlu cek',             kelas: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' },
  gagal:            { teks: 'Gagal',                 kelas: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' },
  dilewati:         { teks: 'Dilewati',              kelas: 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-300' },
  'tidak-diproses': { teks: 'Tidak diproses',        kelas: 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-300' },
};
// Status yang layak dikirim ulang lewat "Ulangi yang gagal" (perlu-cek butuh perbaikan dulu).
const BISA_ULANG = new Set(['gagal', 'tidak-diproses']);

const MODE = {
  confirm: { judul: 'Kirim ke SIKS', ket: 'Bot mengisi form, lalu kamu konfirmasi sebelum tiap simpan.', ikon: ShieldCheck },
  'dry-run': { judul: 'Uji coba', ket: 'Bot mengisi form tanpa menyimpan — untuk mengecek.', ikon: FlaskConical },
};

const tahapInfo = (tahap, mode) => ({
  menyiapkan:        { ikon: Loader2, putar: true, teks: 'Menyiapkan antrean…' },
  'membuka-browser': { ikon: Loader2, putar: true, teks: 'Membuka jendela Chromium bot…' },
  'menunggu-login':  { ikon: LogIn, teks: 'Silakan login SIKS-NG di jendela Chromium (username, password, captcha, OTP Telegram). Bot menunggu dan melanjutkan sendiri dari kegiatan yang tertunda.' },
  memproses:         { ikon: Loader2, putar: true, teks: mode === 'confirm' ? 'Bot sedang mengisi form SIKS-NG. Kamu akan diminta konfirmasi sebelum tiap simpan.' : 'Bot sedang mengisi form SIKS-NG. Uji coba: tidak ada yang disimpan.' },
  selesai:           { ikon: CheckCircle, teks: 'Antrean selesai.' },
  dihentikan:        { ikon: Square, teks: 'Antrean dihentikan. Jendela bot ditutup.' },
  galat:             { ikon: AlertTriangle, teks: 'Bot berhenti dengan galat. Lihat log di bawah.' },
}[tahap] || { ikon: Loader2, putar: true, teks: 'Memproses…' });

const JUDUL_TANYA = {
  simpan: { ikon: ShieldCheck, judul: 'Simpan kegiatan ini ke SIKS-NG?', ket: 'Form sudah terisi di jendela Chromium. Periksa dulu di sana bila perlu — entri SIKS resmi dan tidak bisa dibatalkan dari sini.' },
  'klik-manual': { ikon: MousePointerClick, judul: 'Perlu klik manual di Chromium', ket: 'Bot ragu memilih baris peserta. Klik sendiri pilihan kehadirannya di jendela Chromium, lalu tekan "Sudah saya klik".' },
  'masalah-data': { ikon: HelpCircle, judul: 'Bot menemukan masalah data', ket: 'Bot bertanya apakah tetap lanjut. Disarankan batalkan dan perbaiki dulu di sip-p2k2.' },
};

const tglPendek = (iso) => { const d = new Date(iso); return isNaN(d) ? iso : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }); };

function Chip({ status }) {
  const s = STATUS[status] || STATUS.menunggu;
  return <span className={`shrink-0 text-[10px] font-extrabold px-2 py-0.5 rounded-full ${s.kelas}`}>{s.teks}</span>;
}

/** Kartu pertanyaan bot: jawaban diteruskan jembatan ke bot (stdin). */
function KartuTanya({ tanya, item, onJawab, sibuk }) {
  const j = JUDUL_TANYA[tanya.jenis] || JUDUL_TANYA['masalah-data'];
  const Ikon = j.ikon;
  return (
    <div className="rounded-2xl border-2 border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-900/20 p-4 mb-4" role="alertdialog" aria-labelledby="judul-tanya" aria-describedby="ket-tanya">
      <h4 id="judul-tanya" className="font-bold text-amber-900 dark:text-amber-200 flex items-center gap-2"><Ikon size={18}/> {j.judul}</h4>
      {item && <p className="text-xs font-bold text-amber-800 dark:text-amber-300 mt-1">{item.kelompok} · {tglPendek(item.tanggal)}</p>}
      <p id="ket-tanya" className="text-[11px] text-amber-800/80 dark:text-amber-300/80 mt-1 leading-relaxed">{j.ket}</p>
      {tanya.konteks && tanya.konteks.length > 0 && (
        <pre className="mt-2 rounded-xl bg-white/70 dark:bg-gray-900/60 text-[10px] leading-relaxed p-2.5 whitespace-pre-wrap text-gray-700 dark:text-gray-200 max-h-48 overflow-auto">{tanya.konteks.join('\n')}</pre>
      )}
      <div className="flex flex-wrap gap-2 mt-3">
        {tanya.opsi.map((o) => (
          <button key={o.nilai + o.teks} onClick={() => onJawab(o.nilai)} disabled={sibuk}
            className={`flex-1 min-w-[120px] py-3 rounded-xl text-sm font-bold transition disabled:opacity-50 ${o.utama ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-lg shadow-emerald-600/25' : o.bahaya ? 'bg-white dark:bg-gray-800 text-red-600 border border-red-200 dark:border-red-900 hover:bg-red-50' : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 hover:bg-gray-50'}`}>
            {o.teks}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Panel "Kirim ke SIKS-NG": periksa sesi terpilih -> kirim ke Jembatan SIKS ->
 * pantau bot & jawab pertanyaannya (konfirmasi simpan, klik manual).
 * Mode: "confirm" (simpan dgn konfirmasi tiap kegiatan) atau "dry-run" (uji coba).
 *
 * @param sesi           item riwayat yang dipilih (boleh kosong: hanya memantau antrean berjalan)
 * @param pendamping     nama pendamping (isi default form export)
 * @param formTersimpan  { [id]: form } hasil perbaikan lewat modal Export SIKS
 * @param muatFoto       (h) => Promise<dataURL|null>
 * @param onPerbaiki     (h) => buka modal Export SIKS untuk sesi itu
 * @param onTutup        () => tutup panel
 * @param onAdaSukses    () => dipanggil saat ada kegiatan baru tersimpan (sinkron tanda "Sudah SIKS")
 */
export default function KirimSiksPanel({ sesi, pendamping, formTersimpan, muatFoto, onPerbaiki, onTutup, onAdaSukses }) {
  const { status: statusJembatan } = useJembatanSiks();
  const [fase, setFase] = useState('periksa');   // periksa | mengirim | pantau
  const [mode, setMode] = useState('confirm');
  const [tugas, setTugas] = useState(null);
  const [galat, setGalat] = useState('');
  const [sibuk, setSibuk] = useState(false);

  const periksa = useMemo(() => sesi.map((h) => {
    const id = String(h.id);
    const form = formTersimpan[id] || defaultFormExport(h, pendamping);
    const res = buildExportKegiatan(h, form);
    const sudah = h.siks === 'sudah';
    return { h, id, form, res, sudah, diubah: !!formTersimpan[id], siap: !sudah && res.masalah.length === 0, punyaFoto: !!(h.fotoKegiatan || h.hasFoto) };
  }), [sesi, pendamping, formTersimpan]);

  const siap = periksa.filter((p) => p.siap);
  const bermasalah = periksa.filter((p) => !p.sudah && !p.siap);
  const berjalan = tugas && tugas.status === 'berjalan';
  const modeTugas = tugas ? tugas.mode : mode;

  // Antrean yang masih berjalan (mis. panel sempat ditutup) langsung ditampilkan.
  useEffect(() => {
    let batal = false;
    ambilAntreanTerkini().then((t) => { if (!batal && t && t.status === 'berjalan') { setTugas(t); setFase('pantau'); } }).catch(() => {});
    return () => { batal = true; };
  }, []);

  useEffect(() => {
    if (fase !== 'pantau' || !berjalan) return undefined;
    const id = setInterval(() => {
      ambilAntreanTerkini().then((t) => { if (t) setTugas(t); }).catch((e) => setGalat(e.message));
    }, INTERVAL_PANTAU_MS);
    return () => clearInterval(id);
  }, [fase, berjalan]);

  // Kegiatan baru tersimpan -> minta App menandai "Sudah SIKS" sekarang juga.
  const jumlahSukses = tugas ? tugas.item.filter((x) => x.status === 'sukses').length : 0;
  const suksesLalu = useRef(0);
  useEffect(() => {
    if (jumlahSukses > suksesLalu.current && onAdaSukses) onAdaSukses();
    suksesLalu.current = jumlahSukses;
  }, [jumlahSukses, onAdaSukses]);

  const kirim = useCallback(async (daftar, modeKirim) => {
    setGalat(''); setFase('mengirim');
    try {
      const kegiatan = [];
      for (const p of daftar) {
        let foto = p.h.fotoKegiatan || null;
        if (!foto && p.h.hasFoto) foto = await Promise.resolve(muatFoto(p.h)).catch(() => null);
        kegiatan.push({ json: p.res.json, foto: foto || null });
      }
      const t = await kirimAntrean({ mode: modeKirim, kegiatan });
      setTugas(t); setFase('pantau');
    } catch (e) {
      setGalat(e.alasan === 'antrean-masih-berjalan' ? 'Masih ada antrean lain yang berjalan di jembatan. Tunggu selesai atau hentikan dulu.' : `Gagal mengirim: ${e.message}`);
      setFase(tugas ? 'pantau' : 'periksa');
    }
  }, [muatFoto, tugas]);

  const jawab = async (nilai) => {
    if (!tugas || !tugas.tanya) return;
    setSibuk(true); setGalat('');
    try { const t = await jawabPertanyaan(tugas.tanya.id, nilai); if (t) setTugas(t); }
    catch (e) { setGalat(`Jawaban tidak terkirim: ${e.message}`); }
    setSibuk(false);
  };

  const hentikan = async () => {
    setSibuk(true);
    try { await hentikanAntrean(); } catch (e) { setGalat(e.message); }
    setSibuk(false);
  };

  // Kirim ulang kegiatan yang gagal/tidak diproses (mis. login hangus di tengah pengisian).
  const ulang = tugas && !berjalan
    ? periksa.filter((p) => p.siap && tugas.item.some((x) => x.id === p.id && BISA_ULANG.has(x.status)))
    : [];

  const tahap = tugas ? tahapInfo(tugas.tahap, modeTugas) : null;
  const IkonTahap = tahap ? tahap.ikon : null;
  const ringkas = tugas ? tugas.item.reduce((a, x) => { a[x.status] = (a[x.status] || 0) + 1; return a; }, {}) : {};
  const itemTanya = tugas && tugas.tanya ? tugas.item.find((x) => x.id === tugas.tanya.kegiatanId) : null;
  const IkonMode = MODE[modeTugas].ikon;

  return (
    <div className="fixed inset-0 z-[65] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-gray-800 w-full sm:max-w-2xl max-h-[92vh] rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 overflow-y-auto shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="judul-kirim-siks">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h3 id="judul-kirim-siks" className="font-bold text-lg dark:text-white leading-tight flex items-center gap-2"><Send size={18} className="text-blue-600"/> Kirim ke SIKS-NG</h3>
            <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5 flex items-center gap-1">Lewat Jembatan SIKS di laptop ini · <IkonMode size={11}/> <b className="text-gray-600 dark:text-gray-300">{MODE[modeTugas].judul}</b></p>
          </div>
          <button onClick={onTutup} className="p-2 bg-gray-100 dark:bg-gray-700 rounded-full shrink-0" aria-label="Tutup" title={berjalan ? 'Tutup panel (antrean tetap berjalan di jembatan)' : 'Tutup'}><X size={18} className="dark:text-white"/></button>
        </div>

        {fase !== 'pantau' && (
          <>
            {statusJembatan !== 'tersambung' && statusJembatan !== 'memeriksa' && (
              <div className="rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/40 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300 mb-4 flex gap-2">
                <AlertTriangle size={14} className="shrink-0 mt-0.5"/>
                <span>Jembatan SIKS belum tersambung. Jalankan <b>jalankan-jembatan.bat</b> di folder p2k2-siks-bot, lalu pasangkan lewat lampu "Jembatan" di header Filter Sesi.</span>
              </div>
            )}

            {periksa.length === 0 && (
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Belum ada sesi dipilih. Tutup panel ini, klik <b>Pilih</b> di tab Riwayat, centang sesi, lalu <b>Kirim ke SIKS</b>.</p>
            )}

            <ul className="space-y-2 mb-4">
              {periksa.map((p) => (
                <li key={p.id} className={`rounded-xl border px-3.5 py-3 ${p.siap ? 'border-gray-100 dark:border-gray-700' : p.sudah ? 'border-emerald-100 dark:border-emerald-900/40 opacity-70' : 'border-amber-200 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-900/10'}`}>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold dark:text-white truncate">{p.h.groupName}</p>
                      <p className="text-[11px] text-gray-400 dark:text-gray-500 flex items-center gap-2 flex-wrap">
                        <span>{tglPendek(p.h.date)}</span>
                        <span>· {p.res.pesertaCount} peserta</span>
                        <span className="inline-flex items-center gap-1">· {p.punyaFoto ? <><Camera size={11}/> foto</> : <><ImageOff size={11}/> tanpa foto</>}</span>
                        {p.diubah && <span className="text-blue-600 dark:text-blue-400 font-bold">· isian diperbaiki</span>}
                      </p>
                    </div>
                    {p.sudah ? <Chip status="sudah"/> : p.siap ? (
                      <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400"><CheckCircle size={12}/> Siap</span>
                    ) : (
                      <button onClick={() => onPerbaiki(p.h)} className="shrink-0 inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-amber-500 text-white hover:bg-amber-600 transition"><Wrench size={12}/> Perbaiki</button>
                    )}
                  </div>
                  {!p.sudah && p.res.masalah.length > 0 && <p className="text-[11px] text-red-600 dark:text-red-400 font-bold mt-1.5">✋ {p.res.masalah.join(' ')}</p>}
                  {p.siap && p.res.peringatan.length > 0 && (
                    <details className="mt-1.5">
                      <summary className="text-[11px] text-amber-700 dark:text-amber-400 cursor-pointer">⚠ {p.res.peringatan.length} peringatan (tidak menghalangi)</summary>
                      <p className="text-[11px] text-amber-700 dark:text-amber-400 mt-1 leading-relaxed">{p.res.peringatan.join(' ')}</p>
                      <button onClick={() => onPerbaiki(p.h)} className="mt-1 text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline">Ubah isian…</button>
                    </details>
                  )}
                </li>
              ))}
            </ul>

            {periksa.length > 0 && (
              <fieldset className="grid sm:grid-cols-2 gap-2 mb-4">
                <legend className="sr-only">Mode pengiriman</legend>
                {Object.entries(MODE).map(([k, m]) => {
                  const Ikon = m.ikon;
                  const aktif = mode === k;
                  return (
                    <label key={k} className={`cursor-pointer rounded-xl border-2 px-3.5 py-3 transition ${aktif ? 'border-blue-600 bg-blue-50 dark:bg-blue-900/20' : 'border-gray-100 dark:border-gray-700 hover:border-gray-200'}`}>
                      <input type="radio" name="mode-kirim-siks" value={k} checked={aktif} onChange={() => setMode(k)} className="sr-only"/>
                      <span className={`text-sm font-bold flex items-center gap-1.5 ${aktif ? 'text-blue-700 dark:text-blue-300' : 'dark:text-white'}`}><Ikon size={15}/> {m.judul}</span>
                      <span className="block text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">{m.ket}</span>
                    </label>
                  );
                })}
              </fieldset>
            )}

            <div className="rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-900/40 px-3.5 py-2.5 text-[11px] leading-relaxed text-blue-700 dark:text-blue-300 mb-4 flex gap-2">
              <Info size={13} className="shrink-0 mt-0.5"/>
              <span>Data & foto dikirim langsung ke folder bot di laptop ini (tidak lewat internet). Bukti absensi bertanda tangan tetap dicari bot dari folder sesi, folder bot, atau Downloads seperti biasa. Login SIKS-NG tetap kamu lakukan sendiri di jendela Chromium.</span>
            </div>

            {galat && <p className="text-xs text-red-600 dark:text-red-400 mb-3" role="alert">{galat}</p>}

            <div className="flex gap-3">
              <button onClick={onTutup} className="flex-1 py-3.5 rounded-xl font-bold bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition text-sm">Batal</button>
              <button onClick={() => kirim(siap, mode)} disabled={fase === 'mengirim' || siap.length === 0 || statusJembatan !== 'tersambung'} className="flex-[2] py-3.5 rounded-xl font-bold bg-blue-600 text-white shadow-lg shadow-blue-600/25 hover:bg-blue-700 transition text-sm flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed">
                {fase === 'mengirim' ? <Loader2 size={16} className="animate-spin"/> : <Send size={16}/>}
                {mode === 'confirm' ? 'Mulai Kirim' : 'Mulai Uji Coba'} ({siap.length} sesi){bermasalah.length ? ` · ${bermasalah.length} perlu diperbaiki` : ''}
              </button>
            </div>
          </>
        )}

        {fase === 'pantau' && tugas && (
          <>
            {tugas.tanya ? (
              <KartuTanya tanya={tugas.tanya} item={itemTanya} onJawab={jawab} sibuk={sibuk}/>
            ) : (
              <div className={`rounded-xl px-3.5 py-3 mb-4 flex gap-2.5 text-sm ${tugas.tahap === 'menunggu-login' ? 'bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-900/50' : tugas.status === 'galat' ? 'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300' : 'bg-blue-50 text-blue-800 dark:bg-blue-900/20 dark:text-blue-300'}`} role="status" aria-live="polite">
                {IkonTahap && <IkonTahap size={16} className={`shrink-0 mt-0.5 ${tahap.putar && berjalan ? 'animate-spin' : ''}`}/>}
                <span className="font-semibold">{tugas.pesan || tahap.teks}</span>
              </div>
            )}

            <ul className="space-y-2 mb-4">
              {tugas.item.map((x) => (
                <li key={x.id} className={`rounded-xl border px-3.5 py-2.5 ${x.status === 'konfirmasi' ? 'border-amber-300 dark:border-amber-700' : 'border-gray-100 dark:border-gray-700'}`}>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold dark:text-white truncate">{x.kelompok}</p>
                      <p className="text-[11px] text-gray-400 dark:text-gray-500">{tglPendek(x.tanggal)}{x.folder ? ` · export\\${x.folder}` : ''}</p>
                    </div>
                    <Chip status={x.status}/>
                  </div>
                  {x.pesan && !['menunggu', 'diproses', 'konfirmasi'].includes(x.status) && <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">{x.pesan}</p>}
                  {Array.isArray(x.perluCek) && x.perluCek.length > 0 && (
                    <ul className="mt-1 text-[11px] text-amber-700 dark:text-amber-400 list-disc pl-4">
                      {x.perluCek.map((p, i) => <li key={i}>{p.nama} ({p.kehadiran}): {p.alasan}</li>)}
                    </ul>
                  )}
                </li>
              ))}
            </ul>

            {!berjalan && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
                Ringkasan: {Object.entries(ringkas).map(([k, n]) => `${n} ${(STATUS[k] || { teks: k }).teks.toLowerCase()}`).join(', ')}.
                {ringkas.sukses ? ' Sesi yang tersimpan otomatis ditandai "Sudah SIKS" di Riwayat.' : ''}
              </p>
            )}

            <details className="mb-4">
              <summary className="text-[11px] font-bold text-gray-400 cursor-pointer">Log bot ({tugas.log.length} baris terakhir)</summary>
              <pre className="mt-2 max-h-56 overflow-auto rounded-xl bg-gray-900 text-gray-100 text-[10px] leading-relaxed p-3 whitespace-pre-wrap">{tugas.log.join('\n') || '(belum ada keluaran)'}</pre>
            </details>

            {galat && <p className="text-xs text-red-600 dark:text-red-400 mb-3" role="alert">{galat}</p>}

            <div className="flex gap-3">
              {berjalan ? (
                <button onClick={hentikan} disabled={sibuk} className="flex-1 py-3.5 rounded-xl font-bold bg-white dark:bg-gray-800 text-red-600 border border-red-200 dark:border-red-900 hover:bg-red-50 dark:hover:bg-red-900/20 transition text-sm flex items-center justify-center gap-2 disabled:opacity-50">
                  {sibuk ? <Loader2 size={16} className="animate-spin"/> : <Square size={16}/>} Hentikan antrean
                </button>
              ) : (
                <>
                  {ulang.length > 0 && (
                    <button onClick={() => kirim(ulang, tugas.mode)} disabled={statusJembatan !== 'tersambung'} className="flex-1 py-3.5 rounded-xl font-bold bg-amber-500 text-white hover:bg-amber-600 transition text-sm flex items-center justify-center gap-2 disabled:opacity-40">
                      <RotateCcw size={16}/> Ulangi {ulang.length} yang gagal
                    </button>
                  )}
                  <button onClick={onTutup} className="flex-1 py-3.5 rounded-xl font-bold bg-blue-600 text-white hover:bg-blue-700 transition text-sm">Tutup</button>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
