import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { X, Loader2, Send, AlertTriangle, CheckCircle, Square, Camera, ImageOff, Wrench, LogIn, Info } from 'lucide-react';
import { useJembatanSiks } from '../../hooks/useJembatanSiks';
import { kirimAntrean, ambilAntreanTerkini, hentikanAntrean } from '../../services/jembatanSiks';
import { defaultFormExport, buildExportKegiatan } from '../../utils/siksGenerator';

const INTERVAL_PANTAU_MS = 2000;

// Label & warna status per kegiatan (status dari hasil-*.json bot + status jembatan).
const STATUS = {
  menunggu:         { teks: 'Menunggu',            kelas: 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-300' },
  diproses:         { teks: 'Diisi bot…',          kelas: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300' },
  'dry-run':        { teks: 'Terisi (uji coba)',   kelas: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' },
  sukses:           { teks: 'Tersimpan',           kelas: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' },
  sudah:            { teks: 'Sudah SIKS',          kelas: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' },
  'perlu-cek':      { teks: 'Perlu cek',           kelas: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' },
  gagal:            { teks: 'Gagal',               kelas: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' },
  dilewati:         { teks: 'Dilewati',            kelas: 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-300' },
  'tidak-diproses': { teks: 'Tidak diproses',      kelas: 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-300' },
};

const TAHAP = {
  menyiapkan:       { ikon: Loader2, putar: true, teks: 'Menyiapkan antrean…' },
  'membuka-browser':{ ikon: Loader2, putar: true, teks: 'Membuka jendela Chromium bot…' },
  'menunggu-login': { ikon: LogIn, teks: 'Silakan login SIKS-NG di jendela Chromium (username, password, captcha, OTP Telegram). Bot menunggu dan mendeteksi sendiri.' },
  memproses:        { ikon: Loader2, putar: true, teks: 'Bot sedang mengisi form SIKS-NG. Uji coba: tidak ada yang disimpan.' },
  selesai:          { ikon: CheckCircle, teks: 'Antrean selesai.' },
  dihentikan:       { ikon: Square, teks: 'Antrean dihentikan. Jendela bot ditutup.' },
  galat:            { ikon: AlertTriangle, teks: 'Bot berhenti dengan galat. Lihat log di bawah.' },
};

const tglPendek = (iso) => { const d = new Date(iso); return isNaN(d) ? iso : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }); };

function Chip({ status }) {
  const s = STATUS[status] || STATUS.menunggu;
  return <span className={`shrink-0 text-[10px] font-extrabold px-2 py-0.5 rounded-full ${s.kelas}`}>{s.teks}</span>;
}

/**
 * Panel "Kirim ke SIKS-NG": periksa sesi terpilih -> kirim ke Jembatan SIKS ->
 * pantau bot. Tahap 2: hanya mode UJI COBA (bot mengisi form tanpa menyimpan).
 *
 * @param sesi           item riwayat yang dipilih
 * @param pendamping     nama pendamping (isi default form export)
 * @param formTersimpan  { [id]: form } hasil perbaikan lewat modal Export SIKS
 * @param muatFoto       (h) => Promise<dataURL|null>
 * @param onPerbaiki     (h) => buka modal Export SIKS untuk sesi itu
 * @param onTutup        () => tutup panel
 */
export default function KirimSiksPanel({ sesi, pendamping, formTersimpan, muatFoto, onPerbaiki, onTutup }) {
  const { status: statusJembatan } = useJembatanSiks();
  const [fase, setFase] = useState('periksa');   // periksa | mengirim | pantau
  const [tugas, setTugas] = useState(null);
  const [galat, setGalat] = useState('');
  const [sibukHenti, setSibukHenti] = useState(false);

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

  const mulai = useCallback(async () => {
    setGalat(''); setFase('mengirim');
    try {
      const kegiatan = [];
      for (const p of siap) {
        let foto = p.h.fotoKegiatan || null;
        if (!foto && p.h.hasFoto) foto = await Promise.resolve(muatFoto(p.h)).catch(() => null);
        kegiatan.push({ json: p.res.json, foto: foto || null });
      }
      const t = await kirimAntrean({ mode: 'dry-run', kegiatan });
      setTugas(t); setFase('pantau');
    } catch (e) {
      setGalat(e.alasan === 'antrean-masih-berjalan' ? 'Masih ada antrean lain yang berjalan di jembatan. Tunggu selesai atau hentikan dulu.' : `Gagal mengirim: ${e.message}`);
      setFase('periksa');
    }
  }, [siap, muatFoto]);

  const hentikan = async () => {
    setSibukHenti(true);
    try { await hentikanAntrean(); } catch (e) { setGalat(e.message); }
    setSibukHenti(false);
  };

  const tahap = tugas ? (TAHAP[tugas.tahap] || TAHAP.memproses) : null;
  const IkonTahap = tahap ? tahap.ikon : null;
  const ringkas = tugas ? tugas.item.reduce((a, x) => { a[x.status] = (a[x.status] || 0) + 1; return a; }, {}) : {};

  return (
    <div className="fixed inset-0 z-[65] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-gray-800 w-full sm:max-w-2xl max-h-[92vh] rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 overflow-y-auto shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="judul-kirim-siks">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h3 id="judul-kirim-siks" className="font-bold text-lg dark:text-white leading-tight flex items-center gap-2"><Send size={18} className="text-blue-600"/> Kirim ke SIKS-NG</h3>
            <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">Lewat Jembatan SIKS di laptop ini · mode <b className="text-gray-600 dark:text-gray-300">Uji coba</b> (bot mengisi form, tidak menyimpan)</p>
          </div>
          <button onClick={onTutup} className="p-2 bg-gray-100 dark:bg-gray-700 rounded-full shrink-0" aria-label="Tutup"><X size={18} className="dark:text-white"/></button>
        </div>

        {fase !== 'pantau' && (
          <>
            {statusJembatan !== 'tersambung' && statusJembatan !== 'memeriksa' && (
              <div className="rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/40 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300 mb-4 flex gap-2">
                <AlertTriangle size={14} className="shrink-0 mt-0.5"/>
                <span>Jembatan SIKS belum tersambung. Jalankan <b>jalankan-jembatan.bat</b> di folder p2k2-siks-bot, lalu pasangkan lewat lampu "Jembatan" di header Filter Sesi.</span>
              </div>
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

            <div className="rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-900/40 px-3.5 py-2.5 text-[11px] leading-relaxed text-blue-700 dark:text-blue-300 mb-4 flex gap-2">
              <Info size={13} className="shrink-0 mt-0.5"/>
              <span>Data & foto dikirim langsung ke folder bot di laptop ini (tidak lewat internet). Bukti absensi bertanda tangan tetap dicari bot dari folder sesi, folder bot, atau Downloads seperti biasa. Simpan sungguhan ke SIKS menyusul di tahap berikutnya.</span>
            </div>

            {galat && <p className="text-xs text-red-600 dark:text-red-400 mb-3" role="alert">{galat}</p>}

            <div className="flex gap-3">
              <button onClick={onTutup} className="flex-1 py-3.5 rounded-xl font-bold bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition text-sm">Batal</button>
              <button onClick={mulai} disabled={fase === 'mengirim' || siap.length === 0 || statusJembatan !== 'tersambung'} className="flex-[2] py-3.5 rounded-xl font-bold bg-blue-600 text-white shadow-lg shadow-blue-600/25 hover:bg-blue-700 transition text-sm flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed">
                {fase === 'mengirim' ? <Loader2 size={16} className="animate-spin"/> : <Send size={16}/>}
                Mulai Uji Coba ({siap.length} sesi){bermasalah.length ? ` · ${bermasalah.length} perlu diperbaiki` : ''}
              </button>
            </div>
          </>
        )}

        {fase === 'pantau' && tugas && (
          <>
            <div className={`rounded-xl px-3.5 py-3 mb-4 flex gap-2.5 text-sm ${tugas.tahap === 'menunggu-login' ? 'bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-900/50' : tugas.status === 'galat' ? 'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300' : 'bg-blue-50 text-blue-800 dark:bg-blue-900/20 dark:text-blue-300'}`} role="status" aria-live="polite">
              {IkonTahap && <IkonTahap size={16} className={`shrink-0 mt-0.5 ${tahap.putar && berjalan ? 'animate-spin' : ''}`}/>}
              <span className="font-semibold">{tugas.pesan || tahap.teks}</span>
            </div>

            <ul className="space-y-2 mb-4">
              {tugas.item.map((x) => (
                <li key={x.id} className="rounded-xl border border-gray-100 dark:border-gray-700 px-3.5 py-2.5">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold dark:text-white truncate">{x.kelompok}</p>
                      <p className="text-[11px] text-gray-400 dark:text-gray-500">{tglPendek(x.tanggal)}{x.folder ? ` · export\\${x.folder}` : ''}</p>
                    </div>
                    <Chip status={x.status}/>
                  </div>
                  {x.pesan && x.status !== 'menunggu' && <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">{x.pesan}</p>}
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
              </p>
            )}

            <details className="mb-4">
              <summary className="text-[11px] font-bold text-gray-400 cursor-pointer">Log bot ({tugas.log.length} baris terakhir)</summary>
              <pre className="mt-2 max-h-56 overflow-auto rounded-xl bg-gray-900 text-gray-100 text-[10px] leading-relaxed p-3 whitespace-pre-wrap">{tugas.log.join('\n') || '(belum ada keluaran)'}</pre>
            </details>

            {galat && <p className="text-xs text-red-600 dark:text-red-400 mb-3" role="alert">{galat}</p>}

            <div className="flex gap-3">
              {berjalan ? (
                <button onClick={hentikan} disabled={sibukHenti} className="flex-1 py-3.5 rounded-xl font-bold bg-red-600 text-white hover:bg-red-700 transition text-sm flex items-center justify-center gap-2 disabled:opacity-50">
                  {sibukHenti ? <Loader2 size={16} className="animate-spin"/> : <Square size={16}/>} Hentikan
                </button>
              ) : (
                <button onClick={onTutup} className="flex-1 py-3.5 rounded-xl font-bold bg-blue-600 text-white hover:bg-blue-700 transition text-sm">Tutup</button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
