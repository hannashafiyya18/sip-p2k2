// Penghubung ke "Jembatan SIKS" - program kecil di laptop pendamping
// (MY APPS/p2k2-siks-bot/jembatan.js) yang menjalankan bot SIKS-NG.
// Hanya bicara ke 127.0.0.1: data warga tidak pernah lewat server mana pun.
// Tahap 1: cek status & kode pasangan. Tahap 2: kirim antrean & pantau.
// Tahap 3: jawab pertanyaan bot (konfirmasi simpan, klik manual) dari panel.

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

// ---------------------------------------------------------------- antrean (tahap 2)

async function panggil(path, { method = 'GET', body, kode = bacaKodeTersimpan(), batasMs = 8000 } = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), batasMs);
  try {
    const headers = { 'X-Kode-Pasangan': kode };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const res = await fetch(`${JEMBATAN_URL}${path}`, {
      method, headers, signal: ctrl.signal, cache: 'no-store',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      const err = new Error(data.pesan || data.alasan || `HTTP ${res.status}`);
      err.alasan = data.alasan;
      throw err;
    }
    return data;
  } catch (e) {
    if (e.name === 'AbortError') { const err = new Error('Jembatan tidak menjawab (waktu habis).'); err.alasan = 'waktu-habis'; throw err; }
    if (e instanceof TypeError) { const err = new Error('Jembatan tidak bisa dihubungi.'); err.alasan = 'mati'; throw err; }
    throw e;
  } finally {
    clearTimeout(t);
  }
}

/** Kirim antrean: kegiatan = [{ json, foto }] (json = kontrak export v2, foto = dataURL|null). */
export function kirimAntrean({ mode, kegiatan }) {
  return panggil('/antrean', { method: 'POST', body: { mode, kegiatan }, batasMs: 60000 }).then((d) => d.tugas);
}

export function ambilAntreanTerkini() {
  return panggil('/antrean/terkini').then((d) => d.tugas);
}

export function hentikanAntrean() {
  return panggil('/antrean/terkini/hentikan', { method: 'POST', body: {} });
}

// ---------------------------------------------------------------- tahap 3

/** Jawab pertanyaan bot (simpan / klik manual / masalah data). nilai = salah satu opsi.nilai. */
export function jawabPertanyaan(tanyaId, nilai) {
  return panggil('/antrean/terkini/jawab', { method: 'POST', body: { tanyaId, nilai } }).then((d) => d.tugas);
}
