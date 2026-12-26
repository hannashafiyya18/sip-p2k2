import { archivedStatus, isLegacyAttendance } from './helpers';

// Fungsi bantu halaman Riwayat: tanggal, rincian kehadiran, pengurutan, dan pengelompokan sesi.

export const NAMA_BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const HARI = ['MIN', 'SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB'];
export const SEMUA = 'Semua Kelompok';

/** "2026-06-11" dibaca sebagai tanggal LOKAL (new Date(iso) = UTC, bisa mundur sehari). */
export const tanggalLokal = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
  const d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(iso);
  return isNaN(d) ? null : d;
};
const format = (opsi) => (iso) => { const d = tanggalLokal(iso); return d ? d.toLocaleDateString('id-ID', opsi) : String(iso || ''); };
export const tanggalPendek = format({ day: 'numeric', month: 'short' });
export const tanggalSedang = format({ day: 'numeric', month: 'short', year: 'numeric' });
export const tanggalPanjang = format({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const bulanTahun = format({ month: 'long', year: 'numeric' });

export const detailSesi = (sesi) => (Array.isArray(sesi?.details) ? sesi.details : Object.values(sesi?.details || {}));

/**
 * Cacah kehadiran satu sesi. `takPasti` = tidak hadir pada data lama yang belum membedakan
 * sakit dan alfa, jadi tidak boleh ditampilkan seolah-olah sudah pasti Alfa.
 */
export const cacahSesi = (sesi) => {
  const details = detailSesi(sesi);
  const c = { total: details.length, hadir: 0, sakit: 0, alfa: 0, takPasti: 0 };
  if (!details.length) {
    const st = sesi?.stats || {};
    const total = st.total || 0;
    const hadir = Math.min(st.present || 0, total);
    return { ...c, total, hadir, takPasti: total - hadir };
  }
  for (const d of details) {
    const s = archivedStatus(d);
    if (s === 'HADIR') c.hadir++;
    else if (s === 'SAKIT') c.sakit++;
    else if (isLegacyAttendance(d)) c.takPasti++;
    else c.alfa++;
  }
  return c;
};
const persenHadir = (sesi) => { const c = cacahSesi(sesi); return c.total ? c.hadir / c.total : 0; };

export const PILIHAN_URUT = [
  ['terbaru', 'Tanggal terbaru', 'Terbaru'],
  ['terlama', 'Tanggal terlama', 'Terlama'],
  ['kelompok', 'Kelompok A sampai Z', 'Kelompok A–Z'],
  ['hadir-terendah', 'Kehadiran terendah', 'Hadir terendah'],
];
export const urutPerTanggal = (urutan) => urutan === 'terbaru' || urutan === 'terlama';

/** Urut menurut TANGGAL PERTEMUAN; `id` (waktu disimpan) hanya penentu bila tanggalnya sama. */
export const urutkanSesi = (daftar, urutan) => {
  const tgl = (h) => String(h.date || '');
  const terbaru = (a, b) => tgl(b).localeCompare(tgl(a)) || (b.id || 0) - (a.id || 0);
  const arr = [...daftar];
  if (urutan === 'terlama') return arr.sort((a, b) => terbaru(b, a));
  if (urutan === 'kelompok') return arr.sort((a, b) => String(a.groupName || '').localeCompare(String(b.groupName || ''), 'id', { numeric: true }) || terbaru(a, b));
  if (urutan === 'hadir-terendah') {
    const nilai = new Map(arr.map((h) => [h, persenHadir(h)]));
    return arr.sort((a, b) => nilai.get(a) - nilai.get(b) || terbaru(a, b));
  }
  return arr.sort(terbaru);
};

/** Satukan sesi bertanggal sama yang berurutan, supaya tanggalnya cukup ditulis sekali. */
export const kelompokkanTanggal = (daftar, gabung) => {
  const hasil = [];
  for (const h of daftar) {
    const akhir = hasil[hasil.length - 1];
    if (gabung && akhir && akhir.date === h.date) akhir.sesi.push(h);
    else hasil.push({ key: `${h.date}-${h.id}`, date: h.date, tgl: tanggalLokal(h.date), sesi: [h] });
  }
  return hasil;
};

/** Cocok bila kata kunci ada di kelompok, materi, tempat, pemateri, tanggal, atau nama KPM yang ikut. */
export const cocokCari = (h, kata) => {
  if (!kata) return true;
  const teks = [h.groupName, h.materi, h.tempat, h.pemateri, h.date, tanggalSedang(h.date), tanggalPanjang(h.date)];
  return teks.some((v) => String(v || '').toLowerCase().includes(kata))
    || detailSesi(h).some((d) => String(d?.name || '').toLowerCase().includes(kata));
};
