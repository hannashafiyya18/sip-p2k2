// cadangan.js — logika murni di balik halaman "Data & cadangan".
// Sengaja tanpa React/Firebase supaya urutan tulis-hapusnya bisa diuji terpisah.

export const STORAGE_KEY_CADANGAN_TERAKHIR = 'pkh_app_cadangan_terakhir_v1';

// P2K2 berjalan bulanan: lewat 30 hari berarti minimal satu putaran sesi belum dicadangkan.
export const BATAS_HARI_CADANGAN = 30;

// Firestore membatasi 500 operasi DAN ±10 MB per kiriman. Riwayat dari berkas cadangan memuat
// foto base64 (±100–200 KB), jadi batas ukuran sering tercapai lebih dulu daripada batas jumlah.
const MAKS_OPERASI = 400;
const MAKS_UKURAN = 4_000_000;

/** Pecah daftar operasi menjadi beberapa kiriman yang aman dari sisi jumlah maupun ukuran. */
export const pecahKiriman = (ops, { maksOperasi = MAKS_OPERASI, maksUkuran = MAKS_UKURAN } = {}) => {
  const kiriman = [];
  let isi = []; let ukuran = 0;
  for (const op of ops) {
    const besar = op.item ? JSON.stringify(op.item).length : 100;
    if (isi.length && (isi.length >= maksOperasi || ukuran + besar > maksUkuran)) {
      kiriman.push(isi); isi = []; ukuran = 0;
    }
    isi.push(op); ukuran += besar;
  }
  if (isi.length) kiriman.push(isi);
  return kiriman;
};

/**
 * Ganti isi cloud dengan isi berkas cadangan, dengan urutan yang aman bila koneksi putus:
 * SEMUA data baru ditulis dulu, baru sisa data lama (yang tidak ada di berkas) dihapus.
 * @param {(ops: {koleksi: string, id: string, item?: object}[]) => Promise<void>} kirim
 *        satu kiriman atomik; operasi tanpa `item` berarti hapus.
 */
export const jalankanPemulihan = async ({ lama, baru, kirim }) => {
  const koleksi = Object.keys(baru);
  const tulis = koleksi.flatMap(k => baru[k].map(item => ({ koleksi: k, id: String(item.id), item })));
  const hapus = koleksi.flatMap(k => {
    const dipakai = new Set(baru[k].map(item => String(item.id)));
    return (lama[k] || []).filter(item => !dipakai.has(String(item.id))).map(item => ({ koleksi: k, id: String(item.id) }));
  });
  for (const ops of pecahKiriman(tulis)) await kirim(ops);
  for (const ops of pecahKiriman(hapus)) await kirim(ops);
};

/** Periksa isi berkas sebelum menyentuh data apa pun. Mengembalikan pesan kesalahan, atau null bila sah. */
export const periksaBerkasCadangan = (backup) => {
  if (!backup || backup.app !== 'SIP-P2K2' || !Array.isArray(backup.data)) return 'Berkas ini bukan cadangan SIP-P2K2.';
  if (backup.history != null && !Array.isArray(backup.history)) return 'Bagian riwayat di berkas ini rusak.';
  const adaId = (item) => item && typeof item === 'object' && item.id != null && item.id !== '';
  if (!backup.data.every(adaId) || !(backup.history || []).every(adaId)) return 'Sebagian isi berkas ini rusak (ada data tanpa ID).';
  if (backup.data.length === 0 && (backup.history || []).length === 0) return 'Berkas cadangan ini kosong.';
  return null;
};

// Tanggal cadangan terakhir dicatat per akun DI PERANGKAT INI saja (berkasnya memang tersimpan di sini).
const bacaCatatan = () => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY_CADANGAN_TERAKHIR)) || {}; } catch { return {}; }
};
export const bacaCadanganTerakhir = (uid) => bacaCatatan()[uid || 'lokal'] || null;
export const catatCadanganTerakhir = (uid, iso) => {
  try { localStorage.setItem(STORAGE_KEY_CADANGAN_TERAKHIR, JSON.stringify({ ...bacaCatatan(), [uid || 'lokal']: iso })); } catch { /* memori penuh: hanya catatan tanggal */ }
};

/** Selisih hari kalender dari tanggal cadangan ke hari ini; null bila belum pernah. */
export const umurCadangan = (iso, kini = new Date()) => {
  const t = iso ? new Date(iso) : null;
  if (!t || isNaN(t)) return null;
  const awalHari = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return Math.max(0, Math.round((awalHari(kini) - awalHari(t)) / 86400000));
};
