// paketAgenSiks.js — Berkas perintah + data satu kegiatan untuk agen AI di browser
// (extension Claude, ChatGPT, dll.) yang membantu mengisi form SIKS-NG di Chrome
// pendamping sendiri. Terpisah dari kontrak JSON bot di siksGenerator.js.
//
// PRIVASI: isi berkas ini dikirim ke layanan AI pihak ketiga. Karena itu No. KK
// tidak ikut, dan NIK hanya 12 digit awal — sama dengan yang ditampilkan SIKS-NG.
import { SIKS_MATERI } from './constants';
import { tanggalPanjangID } from './siksGenerator';

export const SIKS_URL = 'https://siks.kemensos.go.id/pkh/p2k2';

const TRIWULAN = ['JAN - MAR', 'APR - JUN', 'JUL - SEP', 'OKT - DES'];

/** Perkiraan opsi "Periode Salur Bansos" dari triwulan tanggal kegiatan. */
export function tebakPeriodeSalur(iso) {
  const m = /^(\d{4})-(\d{2})-\d{2}$/.exec(iso || '');
  return m ? `PKH ${TRIWULAN[Math.floor((Number(m[2]) - 1) / 3)]} ${m[1]}` : '';
}

/** "2026-12-04" -> "04/12/2026" (format kolom tanggal SIKS-NG). */
export const tanggalDMY = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso || '—';
};

const kunciNama = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

/**
 * Susun teks yang dikirim ke agen AI.
 * @param {object} json   hasil buildExportKegiatan().json (sudah lolos pemeriksaan)
 * @param {object} opsi   { periodeSalur, fotoName, fotoBergeotag, pdfName } — fotoName kosong bila sesi tanpa foto
 */
export function buatPerintahAgen(json, { periodeSalur, fotoName, fotoBergeotag, pdfName }) {
  const keg = json.kegiatan;
  const peserta = json.peserta;
  const [jamMulai, menitMulai] = keg.jamMulai.split(':');
  const [jamSelesai, menitSelesai] = keg.jamSelesai.split(':');
  const hitung = (s) => peserta.filter((p) => p.kehadiran === s).length;

  const jumlahNama = new Map();
  for (const p of peserta) jumlahNama.set(kunciNama(p.nama), (jumlahNama.get(kunciNama(p.nama)) || 0) + 1);

  const barisPemateri = [0, 1, 2].flatMap((i) => {
    const p = keg.pemateri[i] || {};
    const akhiran = i ? ` ${i + 1}` : '';
    return [
      `- Nama Pemateri${akhiran}: ${p.nama || '(kosongkan)'}`,
      `- Instansi Pemateri${akhiran}: ${p.instansi || '(kosongkan)'}`,
    ];
  });

  const barisPeserta = peserta.map((p, i) => {
    const catatan = [];
    if (p.nik.length !== 16) catatan.push('NIK tidak lengkap, cocokkan nama saja');
    if (jumlahNama.get(kunciNama(p.nama)) > 1) catatan.push('nama kembar, wajib cocokkan NIK');
    return `${i + 1}. ${p.nama} | NIK awal: ${p.nik.length === 16 ? p.nik.slice(0, 12) : '-'} | ${p.kehadiran}${catatan.length ? ` | CATATAN: ${catatan.join('; ')}` : ''}`;
  });

  return `TUGAS: ISI FORM TAMBAH KEGIATAN P2K2 DI SIKS-NG
Kelompok: ${keg.kelompok} | Tanggal: ${tanggalPanjangID(keg.tanggal)} | Peserta: ${peserta.length} KPM

Tolong isikan SATU kegiatan P2K2 di tab SIKS-NG yang sudah saya buka dan sudah login (${SIKS_URL}, tombol TAMBAH KEGIATAN). Pakai data di bawah ini apa adanya.

ATURAN
1. Sebelum mengisi, cek tabel kegiatan. Kalau kegiatan kelompok ini pada tanggal yang sama sudah ada, berhenti dan beri tahu saya.
2. Salin teks persis seperti tertulis. Jangan meringkas, memperbaiki ejaan, atau menambah isi.
3. Kalau ada pilihan yang tidak tersedia, kolom yang tidak disebut di sini, atau pesan galat, tanya saya. Jangan menebak.
4. JANGAN klik tombol simpan akhir sebelum saya menyetujui ringkasan isian. Kalau tombol "Proses" hanya berpindah ke tab KPM, boleh diklik; kalau tidak yakin, tanya dulu.
5. Kalau diminta login, kode OTP, atau verifikasi keamanan, berhenti. Saya yang mengerjakannya.
6. Jangan mengubah atau menghapus kegiatan lain.

BAGIAN 1 - TAB P2K2
- Nama Kegiatan: ${keg.nama}
- Materi (opsi nomor ${SIKS_MATERI.indexOf(keg.materiSiks) + 1}): ${keg.materiSiks}
- Modul (aktif setelah Materi dipilih): ${keg.modulSiks}
- Periode Salur Bansos: ${periodeSalur || '(tanya saya)'}
- Tempat Kegiatan: ${keg.tempat || '(tanya saya)'}
- Tanggal Acara: ${tanggalDMY(keg.tanggal)} (hari/bulan/tahun)
- Jam Mulai: ${jamMulai}
- Menit Mulai: ${menitMulai}
- Jam Selesai: ${jamSelesai}
- Menit Selesai: ${menitSelesai}
${barisPemateri.join('\n')}
- Uraian Kegiatan (${keg.uraian.length} dari maks 1000 karakter):
${keg.uraian}

BAGIAN 2 - DOKUMEN
Berkas ada di komputer saya. Setelah kolom lain terisi, berhenti dan minta saya mengunggah sendiri:
- Dokumentasi Kegiatan (JPG/PNG ber-geotag, maks 500 KB): ${!fotoName ? 'belum ada di aplikasi, saya siapkan dari HP' : fotoBergeotag ? fotoName : 'foto di aplikasi tidak punya lokasi, saya siapkan foto aslinya dari HP'}
- Dokumen Pendukung (PDF, maks 500 KB): scan daftar hadir bertanda tangan, atau ${pdfName}
Lanjutkan setelah saya bilang berkas sudah terunggah.

BAGIAN 3 - TAB KPM (PRESENSI)
Untuk setiap orang: cari namanya di kotak CARI NAMA KPM, cocokkan 12 digit awal NIK, lalu pilih statusnya.
- Nama tidak ditemukan atau NIK tidak cocok: lewati dan catat.
- Lebih dari satu orang cocok: berhenti dan tanya saya.
- KPM yang tidak ada di daftar ini jangan diubah.
Jumlah: HADIR ${hitung('HADIR')}, SAKIT ${hitung('SAKIT')}, ALFA ${hitung('ALFA')}, total ${peserta.length}.

${barisPeserta.join('\n')}

BAGIAN 4 - SEBELUM DISIMPAN
Tampilkan ringkasan: isi tiap kolom, jumlah HADIR/SAKIT/ALFA yang sudah dipilih, dan daftar KPM yang dilewati. Tunggu persetujuan saya, baru simpan. Setelah itu pastikan kegiatan muncul di tabel dan laporkan hasilnya.
`;
}

/** Unduh teks UTF-8 (dengan BOM supaya huruf khusus terbaca benar di Windows). */
export function unduhTeks(filename, teks) {
  const url = URL.createObjectURL(new Blob(['\ufeff', teks], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
