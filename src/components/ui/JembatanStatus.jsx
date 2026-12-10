import React, { useState } from 'react';
import { Loader2, X, Link2, Unlink, RefreshCw, Power } from 'lucide-react';
import { useJembatanSiks } from '../../hooks/useJembatanSiks';
import { normalKode } from '../../services/jembatanSiks';

// Tampilan per status: warna lampu + teks singkat.
const TAMPIL = {
  memeriksa:   { lampu: 'bg-gray-300 animate-pulse', teks: 'Memeriksa…',       kelas: 'bg-gray-50 text-gray-500 border-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700' },
  tersambung:  { lampu: 'bg-emerald-500',            teks: 'Jembatan SIKS',    kelas: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-900' },
  'perlu-kode':{ lampu: 'bg-amber-500',              teks: 'Pasangkan Jembatan', kelas: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-900' },
  'kode-salah':{ lampu: 'bg-amber-500',              teks: 'Kode Jembatan Salah', kelas: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-900' },
  mati:        { lampu: 'bg-red-500',                teks: 'Jembatan Mati',    kelas: 'bg-red-50 text-red-600 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-900' },
};

const PENJELASAN = {
  memeriksa: 'Sedang memeriksa jembatan di laptop ini…',
  tersambung: 'Jembatan di laptop ini hidup dan sudah dipasangkan. Fitur kirim langsung ke SIKS-NG akan memakai jalur ini.',
  'perlu-kode': 'Jembatan sudah hidup. Tempel kode pasangannya — tampil di jendela "Jembatan SIKS", atau klik dua kali lihat-kode-jembatan.bat di folder p2k2-siks-bot.',
  'kode-salah': 'Kode tersimpan tidak cocok (mungkin kode di jembatan dibuat ulang). Tempel kode yang baru.',
  mati: 'Jembatan belum berjalan di laptop ini, atau browser belum mengizinkan akses jaringan lokal.',
};

/**
 * Lampu status Jembatan SIKS + dialog pasangan.
 * Hanya tampil di layar lebar: jembatan memang hanya ada di laptop pendamping.
 * Bila ada antrean bot berjalan, lampu berubah jadi "Antrean berjalan" dan
 * klik langsung membuka panel pemantau (onBukaAntrean).
 * varian="kepala": gaya tombol untuk PageHead berlatar dongker (Kalender Kerja).
 */
export default function JembatanStatus({ onBukaAntrean, varian }) {
  const { status, info, kode, periksa, pasangkan, lepaskan } = useJembatanSiks();
  const [buka, setBuka] = useState(false);
  const [masukan, setMasukan] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState('');
  const t = TAMPIL[status] || TAMPIL.mati;
  const antreanJalan = status === 'tersambung' && info?.antrean?.status === 'berjalan' && onBukaAntrean;
  const kepala = varian === 'kepala';
  const kelasPil = kepala
    ? 'hidden sm:inline-flex items-center gap-2 h-11 px-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-[13px] font-bold transition active:scale-95'
    : null;

  const kirimKode = async (e) => {
    e.preventDefault();
    setSibuk(true); setGalat('');
    const hasil = await pasangkan(masukan);
    setSibuk(false);
    if (hasil.status === 'tersambung') { setMasukan(''); return; }
    setGalat(hasil.status === 'mati' ? 'Jembatan tidak menjawab. Pastikan jendela "Jembatan SIKS" terbuka.' : 'Kode tidak cocok. Periksa lagi kode di jendela jembatan.');
  };

  const cekUlang = async () => { setSibuk(true); await periksa(); setSibuk(false); };

  // Nyalakan jembatan lewat alamat jembatan-siks:// (didaftarkan sekali oleh
  // pasang-tombol-jembatan.bat). Browser tak memberi tahu apakah alamat itu
  // dikenal, jadi status diperiksa berkala ~20 detik; bila tetap mati, tampilkan
  // petunjuk pemasangan.
  const [menyalakan, setMenyalakan] = useState(false);
  const [belumMenyala, setBelumMenyala] = useState(false);
  const nyalakan = async () => {
    setMenyalakan(true); setBelumMenyala(false);
    const a = document.createElement('a');
    a.href = 'jembatan-siks://nyalakan';
    a.click();
    for (let i = 0; i < 13; i++) {
      await new Promise((r) => setTimeout(r, 1500));
      const hasil = await periksa();
      if (hasil?.status && hasil.status !== 'mati') { setMenyalakan(false); return; }
    }
    setMenyalakan(false); setBelumMenyala(true);
  };

  return (
    <>
      {antreanJalan ? (
        <button
          onClick={onBukaAntrean}
          title="Bot SIKS sedang berjalan - buka panel pemantau"
          className={kelasPil || 'hidden sm:inline-flex items-center gap-1.5 text-[10px] font-extrabold px-2.5 py-1.5 rounded-full border active:scale-[0.97] transition bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-900'}
        >
          <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" aria-hidden="true" />
          Antrean berjalan
        </button>
      ) : (
        <button
          onClick={() => { setBuka(true); setGalat(''); }}
          title="Status Jembatan SIKS (penghubung ke bot SIKS-NG di laptop ini)"
          className={kelasPil || `hidden sm:inline-flex items-center gap-1.5 text-[10px] font-extrabold px-2.5 py-1.5 rounded-full border active:scale-[0.97] transition ${t.kelas}`}
        >
          <span className={`w-2 h-2 rounded-full ${t.lampu}`} aria-hidden="true" />
          {t.teks}
        </button>
      )}

      {buka && (
        <div className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200" onClick={() => setBuka(false)}>
          <div className="bg-white dark:bg-gray-800 w-full max-w-md rounded-3xl p-5 sm:p-6 shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="judul-jembatan" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <h3 id="judul-jembatan" className="font-bold text-lg dark:text-white leading-tight flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${t.lampu}`} aria-hidden="true" /> Jembatan SIKS
                </h3>
                <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">Penghubung sip-p2k2 ke bot SIKS-NG di laptop ini</p>
              </div>
              <button onClick={() => setBuka(false)} className="p-2 bg-gray-100 dark:bg-gray-700 rounded-full shrink-0" aria-label="Tutup"><X size={18} className="dark:text-white"/></button>
            </div>

            <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">{PENJELASAN[status]}</p>

            {status === 'mati' && (
              <div className="mb-4 space-y-3">
                <button
                  onClick={nyalakan}
                  disabled={menyalakan}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition active:scale-[0.98]"
                >
                  {menyalakan ? <Loader2 size={16} className="animate-spin"/> : <Power size={16}/>}
                  {menyalakan ? 'Menyalakan jembatan…' : 'Nyalakan Jembatan'}
                </button>
                {menyalakan && (
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">Bila Chrome bertanya <i>Buka Windows Based Script Host?</i>, centang <b>Selalu izinkan</b> lalu pilih <b>Buka</b>. Bila ditanya izin <i>akses jaringan lokal</i>, pilih <b>Izinkan</b>.</p>
                )}
                <details open={belumMenyala} className="text-xs text-gray-500 dark:text-gray-400">
                  <summary className={`cursor-pointer font-bold ${belumMenyala ? 'text-amber-600 dark:text-amber-400' : ''}`}>
                    {belumMenyala ? 'Belum menyala? Pasang tombolnya sekali dulu' : 'Tombol belum bekerja?'}
                  </summary>
                  <ol className="space-y-1.5 mt-2 list-decimal pl-4">
                    <li>Buka folder <b className="text-gray-700 dark:text-gray-200">MY APPS\p2k2-siks-bot</b>, klik dua kali <b className="text-gray-700 dark:text-gray-200">pasang-tombol-jembatan.bat</b> — sekali saja.</li>
                    <li>Klik <b className="text-gray-700 dark:text-gray-200">Nyalakan Jembatan</b> lagi.</li>
                    <li>Cara lama tetap bisa: klik dua kali <b className="text-gray-700 dark:text-gray-200">jalankan-jembatan.bat</b>, atau pasang <b className="text-gray-700 dark:text-gray-200">pasang-autostart-jembatan.bat</b> supaya selalu hidup.</li>
                  </ol>
                </details>
              </div>
            )}

            {(status === 'perlu-kode' || status === 'kode-salah') && (
              <form onSubmit={kirimKode} className="space-y-2 mb-4">
                <label htmlFor="kode-jembatan" className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase">Kode pasangan</label>
                <div className="flex gap-2">
                  <input
                    id="kode-jembatan"
                    value={masukan}
                    onChange={(e) => setMasukan(normalKode(e.target.value))}
                    placeholder="XXXX-XXXX"
                    autoComplete="off"
                    spellCheck={false}
                    className="flex-1 p-3 rounded-xl border bg-gray-50 dark:bg-gray-900 dark:border-gray-700 text-sm font-mono font-bold tracking-widest dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button type="submit" disabled={sibuk || masukan.replace('-', '').length !== 8} className="px-4 rounded-xl bg-blue-600 text-white text-sm font-bold disabled:opacity-40 hover:bg-blue-700 transition inline-flex items-center gap-1.5">
                    {sibuk ? <Loader2 size={14} className="animate-spin"/> : <Link2 size={14}/>} Pasangkan
                  </button>
                </div>
                {galat && <p className="text-xs text-red-600 dark:text-red-400" role="alert">{galat}</p>}
              </form>
            )}

            {status === 'tersambung' && info && (
              <dl className="grid grid-cols-2 gap-2 text-xs mb-4">
                <div className="rounded-xl bg-gray-50 dark:bg-gray-900/60 px-3 py-2"><dt className="text-[10px] font-bold text-gray-400 uppercase">Versi</dt><dd className="font-bold dark:text-white">{info.versi}</dd></div>
                <div className="rounded-xl bg-gray-50 dark:bg-gray-900/60 px-3 py-2"><dt className="text-[10px] font-bold text-gray-400 uppercase">Bot SIKS</dt><dd className={`font-bold ${info.bot?.ada ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600'}`}>{info.bot?.ada ? 'Siap' : 'Tidak ditemukan'}</dd></div>
              </dl>
            )}

            <div className="flex justify-between gap-2">
              {kode ? (
                <button onClick={lepaskan} className="text-xs font-bold text-gray-400 hover:text-red-600 inline-flex items-center gap-1.5 transition"><Unlink size={13}/> Lepas pasangan</button>
              ) : <span />}
              <button onClick={cekUlang} disabled={sibuk} className="px-4 py-2 rounded-xl bg-gray-100 dark:bg-gray-700 text-xs font-bold dark:text-white inline-flex items-center gap-1.5 hover:bg-gray-200 dark:hover:bg-gray-600 transition">
                {sibuk ? <Loader2 size={13} className="animate-spin"/> : <RefreshCw size={13}/>} Periksa ulang
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
