// Penghubung ke "Jembatan SIKS" - program kecil di laptop pendamping
// (MY APPS/p2k2-siks-bot/jembatan.js) yang menjalankan bot SIKS-NG.
// Hanya bicara ke 127.0.0.1: data warga tidak pernah lewat server mana pun.
// Tahap 1: cek status & kode pasangan.

export const JEMBATAN_URL = 'http://127.0.0.1:47821';
const KUNCI_SIMPAN = 'sip-p2k2:jembatan-kode';
const BATAS_WAKTU_MS = 2500;

export function normalKode(k) {
  const s = String(k || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  return s.length > 4 ? `${s.slice(0, 4)}-${s.slice(4)}` : s;
}

export function bacaKodeTersimpan() {
  try { return localStorage.getItem(KUNCI_SIMPAN) || ''; } catch { return ''; }
}

export function simpanKode(kode) {
  try {
    if (kode) localStorage.setItem(KUNCI_SIMPAN, normalKode(kode));
    else localStorage.removeItem(KUNCI_SIMPAN);
  } catch { /* mode privat: abaikan */ }
}

/**
 * Cek jembatan. Hasil `status`:
 *  - 'tersambung'  : jembatan hidup & kode cocok
 *  - 'perlu-kode'  : jembatan hidup, sip-p2k2 belum menyimpan kode
 *  - 'kode-salah'  : jembatan hidup, kode tersimpan tidak cocok (mis. dibuat ulang)
 *  - 'mati'        : jembatan tidak menjawab (belum dijalankan / diblokir browser)
 */
export async function cekJembatan(kode) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), BATAS_WAKTU_MS);
  try {
    const headers = kode ? { 'X-Kode-Pasangan': kode } : {};
    const res = await fetch(`${JEMBATAN_URL}/status`, { headers, signal: ctrl.signal, cache: 'no-store' });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.ok) return { status: 'tersambung', info: data };
    if (data.alasan === 'kode-salah') return { status: 'kode-salah', info: data };
    if (data.alasan === 'perlu-kode') return { status: 'perlu-kode', info: data };
    return { status: 'mati', info: data };
  } catch {
    return { status: 'mati', info: null };
  } finally {
    clearTimeout(t);
  }
}
