import React, { useMemo, useState } from 'react';
import { X, ArrowLeft, Copy, Check, CheckCircle, Camera, FileText, AlertTriangle, ExternalLink, Bot, Download } from 'lucide-react';
import { SIKS_MATERI } from '../../utils/constants';
import { tanggalPanjangID } from '../../utils/siksGenerator';
import TandaGeotag from './TandaGeotag';
import { fotoPunyaGeotag } from '../../utils/geotagFoto';
import { SIKS_URL, buatPerintahAgen, tanggalDMY, tebakPeriodeSalur } from '../../utils/paketAgenSiks';

// Batas berkas di form SIKS-NG (info box wizard): dokumentasi & dokumen pendukung ≤500 KB.
const BATAS_BERKAS_KB = 500;

const ukuranDataUrlKB = (dataUrl) => {
  if (!dataUrl) return 0;
  const koma = dataUrl.indexOf(',');
  const b64 = koma >= 0 ? dataUrl.slice(koma + 1) : dataUrl;
  return Math.round((b64.length * 3) / 4 / 1024);
};

// NIK tampil seperti di SIKS-NG: 12 digit awal terlihat, sisanya tersamar.
const nikSamar = (nik) => (nik && nik.length === 16 ? `${nik.slice(0, 12)}••••` : '—');

const KELAS_HADIR = {
  HADIR: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  SAKIT: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  ALFA: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
};

function TombolSalin({ kunci, teks, label = 'Salin', tersalin, salin }) {
  return (
    <button type="button" onClick={() => salin(kunci, teks)} disabled={!teks}
      className={`shrink-0 inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-xs font-bold transition active:scale-95 disabled:opacity-30 ${tersalin === kunci ? 'bg-emerald-600 text-white' : 'bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300 dark:hover:bg-blue-900/50'}`}
      aria-label={`${label} ${kunci}`}>
      {tersalin === kunci ? <><Check size={13} /> Tersalin</> : <><Copy size={13} /> {label}</>}
    </button>
  );
}

// Satu baris isian form: nomor urut, label kolom SIKS, nilai, dan aksi.
function Baris({ no, kunci, label, cara, nilai, salinTeks, children, centang, tandai, tersalin, salin }) {
  return (
    <div className={`flex items-start gap-3 py-3 border-b border-gray-100 dark:border-gray-700/60 ${centang.has(kunci) ? 'opacity-60' : ''}`}>
      <button type="button" onClick={() => tandai(kunci)} title="Tandai sudah diisi"
        className={`mt-0.5 w-6 h-6 shrink-0 rounded-full text-[11px] font-bold flex items-center justify-center transition ${centang.has(kunci) ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-300'}`}>
        {centang.has(kunci) ? <Check size={13} /> : no}
      </button>
      <div className="min-w-0 flex-1">
        <div className="text-xs font-bold text-gray-500 dark:text-gray-400">{label}{cara && <span className="font-normal text-gray-400"> · {cara}</span>}</div>
        {nilai !== undefined && <div className="text-sm text-gray-800 dark:text-gray-100 break-words whitespace-pre-line mt-0.5">{nilai || <span className="text-gray-400">— (kosongkan)</span>}</div>}
        {children}
      </div>
      {salinTeks !== undefined && <TombolSalin kunci={kunci} teks={salinTeks} tersalin={tersalin} salin={salin} />}
    </div>
  );
}

/**
 * Mode Salin Manual: isian SIKS-NG yang sudah lolos pemeriksaan ditampilkan
 * berurutan PERSIS seperti wizard "Form Tambah Kegiatan P2K2", tiap nilai bisa
 * disalin sekali klik. Dipakai saat bot tidak bisa masuk (SIKS-NG memblokir
 * browser otomatis) — pendamping mengisi sendiri di Chrome biasa.
 */
export default function SalinSiksPanel({ sesi, ekspor, sudahSiks, namaBerkas, memuatFoto, onKembali, onTutup, onUnduhAgen, onUnduhFoto, onUnduhPdf, onTandaiSudah, onToast }) {
  const keg = ekspor.json.kegiatan;
  const peserta = ekspor.json.peserta;
  const [tersalin, setTersalin] = useState(null);
  const [centang, setCentang] = useState(() => new Set());
  const [periode, setPeriode] = useState(() => keg.periodeSalur || tebakPeriodeSalur(keg.tanggal));

  const fotoKB = ukuranDataUrlKB(sesi.fotoKegiatan);
  const geotag = useMemo(() => fotoPunyaGeotag(sesi.fotoKegiatan), [sesi.fotoKegiatan]);
  const perintahAgen = buatPerintahAgen(ekspor.json, {
    periodeSalur: periode.trim(),
    fotoName: sesi.fotoKegiatan ? namaBerkas.fotoName : '',
    fotoBergeotag: geotag,
    pdfName: namaBerkas.pdfName,
  });
  const nomorMateri = SIKS_MATERI.indexOf(keg.materiSiks) + 1;

  const tandai = (kunci) => setCentang((prev) => {
    const baru = new Set(prev);
    if (baru.has(kunci)) baru.delete(kunci); else baru.add(kunci);
    return baru;
  });

  const salin = async (kunci, teks) => {
    try {
      try { await navigator.clipboard.writeText(teks); }
      catch {
        // Cadangan bila izin Clipboard API ditolak (iframe/HTTP/kebijakan browser).
        const ta = document.createElement('textarea');
        ta.value = teks; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        if (!ok) throw new Error('salin ditolak');
      }
      setTersalin(kunci);
      setCentang((prev) => new Set(prev).add(kunci));
      setTimeout(() => setTersalin((k) => (k === kunci ? null : k)), 1500);
    } catch {
      onToast?.('Gagal menyalin — blok teksnya lalu salin manual (Ctrl+C).', 'warning');
    }
  };

  const ringkasHadir = useMemo(() => ({
    HADIR: peserta.filter((p) => p.kehadiran === 'HADIR').length,
    SAKIT: peserta.filter((p) => p.kehadiran === 'SAKIT').length,
    ALFA: peserta.filter((p) => p.kehadiran === 'ALFA').length,
  }), [peserta]);

  const pesertaSelesai = peserta.filter((_, i) => centang.has(`kpm-${i}`)).length;

  const st = { centang, tandai, tersalin, salin };
  const pemateri = [0, 1, 2].map((i) => keg.pemateri[i] || { nama: '', instansi: '' });

  return (
    <div className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4">
      <div className="bg-white dark:bg-gray-800 w-full sm:max-w-2xl h-[92vh] sm:h-auto sm:max-h-[92vh] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        <div className="shrink-0 px-5 sm:px-6 pt-5 sm:pt-6 pb-3 border-b border-gray-100 dark:border-gray-700/60">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="font-bold text-lg dark:text-white leading-tight">Input SIKS-NG</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Sesi: <b className="text-gray-700 dark:text-gray-200">{sesi.groupName}</b> · {sesi.date} · {peserta.length} peserta</p>
            </div>
            <button onClick={onTutup} className="p-2 bg-gray-100 dark:bg-gray-700 rounded-full shrink-0" aria-label="Tutup" title="Tutup"><X size={18} className="dark:text-white" /></button>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 leading-relaxed">
            Login SIKS-NG di Chrome biasa → menu P2K2 → <b>TAMBAH KEGIATAN</b>. Pakai agen AI, atau salin isiannya satu per satu di bawah.
            {' '}<a href={SIKS_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-bold text-blue-600 dark:text-blue-400 hover:underline">Buka SIKS-NG <ExternalLink size={11} /></a>
          </p>
        </div>

        <div className="flex-1 overflow-y-auto px-5 sm:px-6 pb-4">
          <section className="mt-4 rounded-2xl border border-blue-200 dark:border-blue-900/60 bg-blue-50 dark:bg-blue-900/20 p-4">
            <h4 className="flex items-center gap-2 text-sm font-bold text-gray-800 dark:text-gray-100"><Bot size={16} className="text-blue-600 dark:text-blue-400" /> Isi dengan agen AI di browser</h4>
            <p className="text-xs text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">
              Buka SIKS-NG dan login sendiri, lalu kirim berkas perintah (.txt) ke extension AI di tab itu. Agen diminta menunggu persetujuan Anda sebelum menyimpan.
            </p>
            <label className="block mt-3 text-xs font-bold text-gray-600 dark:text-gray-300" htmlFor="periode-salur">Periode Salur Bansos</label>
            <input id="periode-salur" type="text" value={periode} onChange={(e) => setPeriode(e.target.value)} placeholder="mis. PKH OKT - DES 2026"
              className="mt-1 w-full p-2.5 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
            <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">Terisi otomatis dari tanggal kegiatan. Samakan dengan pilihan di SIKS-NG.</p>
            <div className="flex flex-wrap gap-2 mt-3">
              <button type="button" disabled={memuatFoto} onClick={() => onUnduhAgen(perintahAgen)} className="disabled:opacity-50 inline-flex items-center gap-1.5 h-10 px-4 rounded-xl text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 transition active:scale-95"><Download size={15} /> {memuatFoto ? 'Memuat foto…' : `Unduh paket (${sesi.fotoKegiatan ? 3 : 2} berkas)`}</button>
              <button type="button" onClick={() => salin('perintah-agen', perintahAgen)} className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl text-sm font-bold bg-white text-blue-700 border border-blue-200 hover:bg-blue-100 dark:bg-gray-800 dark:text-blue-300 dark:border-blue-900/60 transition active:scale-95">
                {tersalin === 'perintah-agen' ? <><Check size={15} /> Tersalin</> : <><Copy size={15} /> Salin perintah</>}
              </button>
            </div>
            <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-2 leading-relaxed">
              {sesi.fotoKegiatan && !geotag && <b className="block mb-1 text-amber-700 dark:text-amber-400">Foto sesi ini tidak punya data lokasi. Siapkan foto asli dari HP untuk diunggah ke SIKS-NG.</b>}
              Berkas .txt memuat nama KPM, 12 digit awal NIK, dan status hadir, tanpa No. KK. Cukup kirim .txt itu ke agen; foto dan PDF Anda unggah sendiri ke SIKS-NG.
            </p>
          </section>

          <h4 className="mt-5 text-sm font-bold text-gray-800 dark:text-gray-100">Atau salin manual</h4>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Klik <b>Salin</b> lalu tempel (Ctrl+V). Klik nomor untuk menandai kolom yang sudah diisi.</p>
          <h4 className="mt-3 mb-1 text-[11px] font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400">Tab P2K2</h4>
          <Baris {...st} no={1} kunci="nama" label="Nama Kegiatan" cara={`${keg.nama.length}/100 karakter`} nilai={keg.nama} salinTeks={keg.nama} />
          <Baris {...st} no={2} kunci="materi" label="Materi" cara={`pilih opsi nomor ${nomorMateri}`} nilai={keg.materiSiks} />
          <Baris {...st} no={3} kunci="modul" label="Modul" cara="aktif setelah Materi dipilih — pilih satu-satunya opsi" nilai={keg.modulSiks} />
          <Baris {...st} no={4} kunci="periode" label="Periode Salur Bansos" cara="pilih dari daftar"
            nilai={periode.trim() || 'Pilih periode salur yang sedang berjalan (mis. "PKH OKT - DES 2026").'} />
          <Baris {...st} no={5} kunci="tempat" label="Tempat Kegiatan" nilai={keg.tempat} salinTeks={keg.tempat} />
          <Baris {...st} no={6} kunci="tanggal" label="Tanggal Acara" cara="ketik di kolom tanggal" nilai={`${tanggalDMY(keg.tanggal)} (${tanggalPanjangID(keg.tanggal)})`} />
          <Baris {...st} no={7} kunci="jam" label="Jam Mulai / Menit Mulai / Jam Selesai / Menit Selesai" cara="4 pilihan">
            <div className="flex flex-wrap gap-2 mt-1">
              {[['Mulai', keg.jamMulai], ['Selesai', keg.jamSelesai]].map(([lbl, jam]) => {
                const [hh, mm] = String(jam).split(':');
                return <span key={lbl} className="text-sm font-mono font-bold text-gray-800 dark:text-gray-100 bg-gray-100 dark:bg-gray-700 rounded-lg px-2.5 py-1">{lbl}: {hh} jam · {mm} menit</span>;
              })}
            </div>
          </Baris>
          {pemateri.map((p, i) => (
            <React.Fragment key={i}>
              <Baris {...st} no={`${8 + i * 2}`} kunci={`pemateri${i}`} label={`Nama Pemateri ${i + 1}`} nilai={p.nama} salinTeks={p.nama || undefined} />
              <Baris {...st} no={`${9 + i * 2}`} kunci={`instansi${i}`} label={`Instansi Pemateri ${i + 1}`} nilai={p.instansi} salinTeks={p.instansi || undefined} />
            </React.Fragment>
          ))}
          <Baris {...st} no={14} kunci="foto" label="Dokumentasi Kegiatan" cara="JPG/PNG ber-geotag, maks 500 KB">
            {sesi.fotoKegiatan ? (
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <button type="button" onClick={() => { onUnduhFoto(); tandai('foto'); }} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-bold bg-blue-600 text-white hover:bg-blue-700"><Camera size={13} /> Unduh foto (±{fotoKB} KB)</button>
                <TandaGeotag foto={sesi.fotoKegiatan} />
                {fotoKB > BATAS_BERKAS_KB && <span className="text-xs font-bold text-red-600 dark:text-red-400 inline-flex items-center gap-1"><AlertTriangle size={12} /> melebihi 500 KB — kecilkan dulu</span>}
              </div>
            ) : memuatFoto ? <div className="text-xs text-gray-500 mt-1">Memuat foto…</div> : <div className="text-xs text-amber-700 dark:text-amber-400 mt-1">Sesi ini belum punya foto — unggah foto geotag asli dari HP.</div>}
            <div className="text-[11px] text-gray-400 mt-1">Bila SIKS menolak karena geotag, unggah foto asli dari galeri HP.</div>
          </Baris>
          <Baris {...st} no={15} kunci="pdf" label="Dokumen Pendukung" cara="PDF, maks 500 KB">
            <div className="text-xs text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">Utamakan <b>scan daftar hadir bertanda tangan</b>. Bila tidak ada, pakai PDF pemantauan sesi ini.</div>
            <button type="button" onClick={() => { onUnduhPdf(); tandai('pdf'); }} className="mt-1.5 inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-bold bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600"><FileText size={13} /> Unduh PDF pemantauan</button>
          </Baris>
          <Baris {...st} no={16} kunci="uraian" label="Uraian Kegiatan" cara={`${keg.uraian.length}/1000 karakter`} nilai={keg.uraian} salinTeks={keg.uraian} />

          <div className="mt-5 mb-1 flex items-center justify-between gap-2">
            <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400">Tab KPM — status presensi</h4>
            <span className="text-xs text-gray-500 dark:text-gray-400">{pesertaSelesai}/{peserta.length} ditandai</span>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-2 leading-relaxed">
            Salin nama → tempel di kotak <b>CARI NAMA KPM</b> → cocokkan 12 digit awal NIK → pilih status. KPM lain di daftar SIKS jangan diubah.
            {' '}Hadir <b>{ringkasHadir.HADIR}</b> · Sakit <b>{ringkasHadir.SAKIT}</b> · Alfa <b>{ringkasHadir.ALFA}</b>
          </p>
          <div className="rounded-xl border border-gray-100 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
            {peserta.map((p, i) => {
              const kunci = `kpm-${i}`;
              return (
                <div key={kunci} className={`flex items-center gap-2.5 px-3 py-2 ${centang.has(kunci) ? 'opacity-50' : ''}`}>
                  <button type="button" onClick={() => tandai(kunci)} title="Tandai sudah diisi"
                    className={`w-6 h-6 shrink-0 rounded-md border flex items-center justify-center ${centang.has(kunci) ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-gray-300 dark:border-gray-600'}`}>
                    {centang.has(kunci) && <Check size={13} />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-gray-800 dark:text-gray-100 truncate">{p.nama}</div>
                    <div className="text-[11px] font-mono text-gray-400">NIK {nikSamar(p.nik)}</div>
                  </div>
                  <span className={`shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full ${KELAS_HADIR[p.kehadiran] || ''}`}>{p.kehadiran}</span>
                  <TombolSalin {...st} kunci={`nama-${i}`} teks={p.nama} label="Nama" />
                </div>
              );
            })}
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-4 leading-relaxed">Terakhir: klik <b>Proses</b> di SIKS-NG, pastikan kegiatan muncul di tabel, lalu tandai sesi ini di bawah.</p>
        </div>

        <div className="shrink-0 px-5 sm:px-6 py-4 border-t border-gray-100 dark:border-gray-700/60 bg-white dark:bg-gray-800 pb-safe">
          <div className="flex gap-3">
            <button onClick={onKembali} className="flex-1 py-3.5 rounded-xl font-bold bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition text-sm inline-flex items-center justify-center gap-2"><ArrowLeft size={16} /> Ubah isian</button>
            <button onClick={onTandaiSudah} disabled={sudahSiks} className="flex-[2] py-3.5 rounded-xl font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition text-sm inline-flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed">
              <CheckCircle size={16} /> {sudahSiks ? 'Sudah ditandai SIKS' : 'Sudah saya input — tandai Sudah SIKS'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
