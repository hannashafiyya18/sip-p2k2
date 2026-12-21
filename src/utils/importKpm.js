// Logika import data KPM (CSV/Excel) — murni fungsi, tanpa React.
// Alur: baca baris -> kenali kolom dari judulnya -> ubah jadi KPM -> analisis
// (ringkasan kelompok, peringatan NIK) -> gabungkan dengan data lama sesuai mode.

import { safeSetItem } from './helpers';

// --- DEFINISI KOLOM ---
// `aliases` dibandingkan setelah dinormalisasi (huruf besar, tanpa spasi/tanda baca).
// `pos` = posisi kolom pada format ekspor resmi lama (dipakai bila judul tak dikenali).
export const IMPORT_FIELDS = [
  { key: 'name', label: 'Nama KPM', required: true, pos: 1, example: 'SITI AMINAH', aliases: ['NAMA', 'NAMAKPM', 'NAMAPENGURUS', 'NAMAPENERIMA', 'NAMALENGKAP', 'NAMAIBU', 'PENGURUS', 'NAMAKRT'] },
  { key: 'nik', label: 'NIK', required: true, pos: 3, example: '16 digit, format kolom Teks', aliases: ['NIK', 'NIKPENGURUS', 'NIKKPM', 'NOMORINDUKKEPENDUDUKAN', 'NIKPENERIMA'] },
  { key: 'group', label: 'Kelompok', required: true, pos: 21, example: 'PUNDONG I — tulis sama persis', aliases: ['KELOMPOK', 'NAMAKELOMPOK', 'KELOMPOKP2K2', 'NAMAKELOMPOKP2K2', 'KELOMPOKPKH', 'GROUP'] },
  { key: 'noKK', label: 'No. KK', pos: 2, example: '16 digit', aliases: ['NOKK', 'NOMORKK', 'KK', 'NOKARTUKELUARGA', 'NOMORKARTUKELUARGA'] },
  { key: 'address', label: 'Alamat', pos: 4, example: 'PUNDONG I RT 6 RW 2', aliases: ['ALAMAT', 'ALAMATLENGKAP', 'ALAMATKPM'] },
  { key: 'desa', label: 'Desa', pos: 5, example: 'Sumberadi', aliases: ['DESA', 'KELURAHAN', 'DESAKELURAHAN', 'KELURAHANDESA', 'DESAKEL', 'KELDESA'] },
  { key: 'kecamatan', label: 'Kecamatan', pos: 6, example: 'Mlati', aliases: ['KECAMATAN', 'KEC'] },
  { key: 'kabupaten', label: 'Kabupaten', pos: 7, example: 'Sleman', aliases: ['KABUPATEN', 'KABUPATENKOTA', 'KOTA', 'KAB'] },
  { key: 'provinsi', label: 'Provinsi', pos: 8, example: 'DI Yogyakarta', aliases: ['PROVINSI', 'PROV'] },
  { key: 'balita', label: 'Balita', pos: 11, comp: true, aliases: ['BALITA', 'ANAKBALITA', 'ANAKUSIADINI', 'USIADINI', 'APRAS'] },
  { key: 'sd', label: 'SD', pos: 12, comp: true, aliases: ['SD', 'ANAKSD', 'SISWASD'] },
  { key: 'smp', label: 'SMP', pos: 13, comp: true, aliases: ['SMP', 'ANAKSMP', 'SISWASMP'] },
  { key: 'sma', label: 'SMA', pos: 14, comp: true, aliases: ['SMA', 'SMU', 'ANAKSMA', 'SISWASMA'] },
  { key: 'disabilitas', label: 'Disabilitas', pos: 15, comp: true, aliases: ['DISABILITAS', 'DISABILITASBERAT', 'PENYANDANGDISABILITAS'] },
  { key: 'lansia', label: 'Lansia', pos: 16, comp: true, aliases: ['LANSIA', 'LANJUTUSIA'] },
  { key: 'hamil', label: 'Ibu Hamil', pos: 17, comp: true, aliases: ['HAMIL', 'IBUHAMIL', 'BUMIL'] },
  { key: 'bpnt', label: 'BPNT', pos: 22, example: 'YA, atau kosongkan', aliases: ['BPNT', 'STATUSBPNT', 'KETBPNT', 'PENERIMABPNT'] },
];
export const REQUIRED_FIELDS = IMPORT_FIELDS.filter((f) => f.required).map((f) => f.key);
export const COMPONENT_KEYS = IMPORT_FIELDS.filter((f) => f.comp).map((f) => f.key);
const MIN_OFFICIAL_COLS = 22; // format resmi lama punya kolom kelompok di posisi 21

const normHeader = (s) => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');

// --- PEMBACA CSV ---
// Memahami tanda kutip (koma/titik-koma di dalam "..." tidak memecah kolom) dan
// tanda kutip ganda "". Pemisah dideteksi dari baris pertama: ; , atau tab.
export const parseCsv = (text) => {
  const src = String(text || '').replace(/^\uFEFF/, '');
  const firstLine = src.split(/\r?\n/, 1)[0] || '';
  const count = (ch) => (firstLine.match(new RegExp(ch === '\t' ? '\\t' : `\\${ch}`, 'g')) || []).length;
  const delim = [';', ',', '\t'].reduce((best, ch) => (count(ch) > count(best) ? ch : best), ',');
  const rows = []; let row = []; let cell = ''; let inQ = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQ) {
      if (ch === '"') { if (src[i + 1] === '"') { cell += '"'; i++; } else inQ = false; }
      else cell += ch;
    } else if (ch === '"') inQ = true;
    else if (ch === delim) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return { rows: rows.map((r) => r.map((c) => c.trim())), delimiter: delim };
};

/** Baca File (csv/xlsx/xls) -> { rows, delimiter } */
export const readImportFile = async (file) => {
  const name = (file?.name || '').toLowerCase();
  if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
    const XLSX = await import('xlsx');
    const wb = XLSX.read(new Uint8Array(await file.arrayBuffer()), { type: 'array' });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: '' });
    return { rows: rows.map((r) => (r || []).map((c) => String(c ?? '').trim())), delimiter: null };
  }
  return parseCsv(await file.text());
};

// --- PENGENALAN KOLOM ---
/**
 * Petakan judul kolom file ke kolom aplikasi.
 * 1) cocok persis dengan alias, 2) judul mengandung alias (alias terpanjang menang),
 * 3) untuk file berformat resmi lama (>= 22 kolom): posisi kolom.
 * @returns {{ mapping: Record<string, number|null>, source: Record<string, 'header'|'posisi'|'ingat'|null> }}
 */
export const detectColumns = (header = [], sampleRows = []) => {
  const H = header.map(normHeader);
  const mapping = {}; const source = {};
  IMPORT_FIELDS.forEach((f) => { mapping[f.key] = null; source[f.key] = null; });
  const taken = new Set();

  // Kandidat (kolom, field, skor). Skor persis > mengandung; alias panjang > pendek.
  const cands = [];
  H.forEach((h, col) => {
    if (!h) return;
    for (const f of IMPORT_FIELDS) {
      for (const a of f.aliases) {
        if (h === a) cands.push({ col, key: f.key, score: 1000 + a.length });
        else if (a.length >= 3 && h.includes(a)) cands.push({ col, key: f.key, score: a.length });
      }
    }
  });
  cands.sort((a, b) => b.score - a.score);
  for (const c of cands) {
    if (mapping[c.key] != null || taken.has(c.col)) continue;
    mapping[c.key] = c.col; source[c.key] = 'header'; taken.add(c.col);
  }

  // Format resmi lama: kolom posisi tetap, judulnya bisa apa saja.
  const width = Math.max(header.length, ...sampleRows.slice(0, 5).map((r) => r.length));
  if (width >= MIN_OFFICIAL_COLS) {
    for (const f of IMPORT_FIELDS) {
      if (mapping[f.key] == null && f.pos < width && !taken.has(f.pos)) {
        mapping[f.key] = f.pos; source[f.key] = 'posisi'; taken.add(f.pos);
      }
    }
  }
  return { mapping, source };
};

export const missingRequired = (mapping) => REQUIRED_FIELDS.filter((k) => mapping[k] == null);

// Ingat pemetaan manual per "tanda tangan" judul kolom, supaya file berikutnya
// dengan judul yang sama langsung dikenali.
const MAPPING_MEMORY_KEY = 'pkh_import_mapping_v1';
const headerSignature = (header) => header.map(normHeader).join('|');
export const recallMapping = (header) => {
  try {
    const all = JSON.parse(localStorage.getItem(MAPPING_MEMORY_KEY) || '{}');
    return all[headerSignature(header)] || null;
  } catch { return null; }
};
export const rememberMapping = (header, mapping) => {
  try {
    const all = JSON.parse(localStorage.getItem(MAPPING_MEMORY_KEY) || '{}');
    all[headerSignature(header)] = mapping;
    safeSetItem(MAPPING_MEMORY_KEY, JSON.stringify(all));
  } catch { /* abaikan: hanya kenyamanan */ }
};

/** 3 contoh isi (tidak kosong) dari kolom tertentu, untuk layar Cocokkan Kolom. */
export const sampleValues = (rows, col, n = 3) => {
  if (col == null) return [];
  const out = [];
  for (let i = 1; i < rows.length && out.length < n; i++) {
    const v = String(rows[i]?.[col] ?? '').trim();
    out.push(v);
  }
  return out;
};

// --- NILAI ---
const SCI_RE = /^\d+([.,]\d+)?E\+?\d+$/i;
export const isNik16 = (v) => /^\d{16}$/.test(String(v || ''));
const cleanDigits = (v) => String(v ?? '').replace(/^'/, '').replace(/[\s.-]/g, '');
const isTruthyYa = (v) => ['YA', 'Y', 'YES', 'IYA', '1', 'TRUE', 'V', '✓', 'BPNT'].includes(String(v || '').trim().toUpperCase());
export const normGroupName = (g) => String(g || '').replace(/\s+/g, ' ').trim();
/** Sembunyikan tengah NIK untuk tampilan (data sensitif). */
export const maskNik = (nik) => (isNik16(nik) ? `${nik.slice(0, 4)}…${nik.slice(-4)}` : (nik && nik !== '-' ? nik : '—'));

/**
 * Ubah baris tabel jadi calon KPM + daftar masalah per baris.
 * Tiap item membawa `_row` (nomor baris di file, 1 = judul) dan `_fields`
 * (kolom yang memang ada di file — dipakai mode Perbarui agar tidak menghapus isi lama).
 */
export const rowsToItems = (rows, mapping) => {
  const items = [];
  const get = (r, key) => (mapping[key] == null ? '' : String(r[mapping[key]] ?? '').trim());
  const fields = IMPORT_FIELDS.filter((f) => mapping[f.key] != null).map((f) => f.key);
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i] || [];
    const name = get(r, 'name');
    if (!name) continue; // baris kosong / tanpa nama dilewati
    const rawNik = get(r, 'nik');
    const nik = cleanDigits(rawNik);
    const components = {};
    for (const k of COMPONENT_KEYS) { const n = parseInt(get(r, k), 10); if (!isNaN(n) && n > 0) components[k] = n; }
    const rawGroup = normGroupName(get(r, 'group'));
    items.push({
      _row: i + 1,
      _fields: fields,
      _nikSci: SCI_RE.test(rawNik.replace(/\s/g, '')),
      _groupEmpty: !rawGroup,
      name,
      nik: nik || '-',
      noKK: cleanDigits(get(r, 'noKK')) || '-',
      address: get(r, 'address') || '-',
      desa: get(r, 'desa') || '-',
      kecamatan: get(r, 'kecamatan') || '-',
      kabupaten: get(r, 'kabupaten') || '-',
      provinsi: get(r, 'provinsi') || '-',
      group: rawGroup || 'Umum',
      bpnt: isTruthyYa(get(r, 'bpnt')),
      components,
    });
  }
  return items;
};

// --- KELOMPOK MIRIP ---
const ROMAN = { I: '1', II: '2', III: '3', IV: '4', V: '5', VI: '6', VII: '7', VIII: '8', IX: '9', X: '10', XI: '11', XII: '12' };
/** Token nama kelompok: huruf besar, angka romawi -> angka. "Pundong 1" == "PUNDONG I". */
export const groupTokens = (g) => String(g || '').toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean).map((t) => ROMAN[t] || t);
export const groupKey = (g) => groupTokens(g).join(' ');

/** Pasangan kelompok berbeda tulisan tetapi sama kunci (kemungkinan salah tulis). */
export const findSimilarGroups = (names) => {
  const byKey = new Map();
  for (const n of names) { const k = groupKey(n); if (!k) continue; if (!byKey.has(k)) byKey.set(k, []); byKey.get(k).push(n); }
  return [...byKey.values()].filter((arr) => arr.length > 1);
};

/** true bila deret token `needle` muncul berurutan di dalam `hay`. */
const containsSeq = (hay, needle) => {
  if (!needle.length || needle.length > hay.length) return false;
  for (let i = 0; i <= hay.length - needle.length; i++) {
    // Token utuh dibandingkan, jadi "PUNDONG 1" tidak cocok dengan "PUNDONG 12".
    if (needle.every((t, j) => hay[i + j] === t)) return true;
  }
  return false;
};

/**
 * Kelompok lain yang namanya tertulis di alamat KPM, padahal kelompoknya sendiri tidak.
 * Contoh: KPM di "PUNDONG I" dengan alamat "PUNDONG II RT 3" -> "PUNDONG II".
 */
export const addressSuggestsGroup = (kpm, groupNames) => {
  const addr = groupTokens(kpm?.address);
  if (!addr.length) return null;
  const own = groupTokens(kpm.group);
  if (own.length && containsSeq(addr, own)) return null;
  let best = null;
  for (const g of groupNames) {
    if (g === kpm.group) continue;
    const t = groupTokens(g);
    if (t.length && containsSeq(addr, t) && (!best || t.length > groupTokens(best).length)) best = g;
  }
  return best;
};

// --- ANALISIS UNTUK LANGKAH PERIKSA ---
/**
 * @returns {{
 *   groups: Array<{ name, count, exists, similarTo, empty }>,
 *   warnings: Array<{ id, kind, rows:number[], names:string[], options:Array<{value,label}>, defaultValue }>,
 * }}
 */
export const analyzeImport = (items, existingData = []) => {
  const existingGroups = [...new Set(existingData.map((d) => d.group).filter(Boolean))];
  const existingByKey = new Map(existingGroups.map((g) => [groupKey(g), g]));
  const counts = new Map();
  for (const it of items) counts.set(it.group, (counts.get(it.group) || 0) + 1);
  const fileGroups = [...counts.keys()];

  const groups = fileGroups.map((name) => {
    const exists = existingGroups.includes(name);
    let similarTo = null;
    if (!exists && name !== 'Umum') {
      const k = groupKey(name);
      similarTo = existingByKey.get(k) || null;
      if (!similarTo) {
        // Mirip kelompok lain DI FILE yang lebih besar (mis. 3 baris "Pundong 1" vs 12 "PUNDONG I").
        // Jika jumlahnya seri, penulisan yang muncul lebih dulu di file dijadikan acuan.
        const idx = fileGroups.indexOf(name);
        const twin = fileGroups.find((o, oi) => o !== name && groupKey(o) === k
          && (counts.get(o) > counts.get(name) || (counts.get(o) === counts.get(name) && oi < idx)));
        similarTo = twin || null;
      }
    }
    return { name, count: counts.get(name), exists, similarTo, empty: name === 'Umum' && items.some((i) => i._groupEmpty) };
  }).sort((a, b) => (a.similarTo || a.empty ? 1 : 0) - (b.similarTo || b.empty ? 1 : 0) || a.name.localeCompare(b.name));

  const warnings = [];
  for (const it of items) {
    if (it._nikSci) {
      warnings.push({ id: `sci-${it._row}`, kind: 'sci', rows: [it._row], names: [it.name],
        text: 'NIK terbaca dalam format ilmiah (mis. 3,40E+15) — digit terakhirnya hilang karena format Excel.',
        options: [{ value: 'skip', label: 'Lewati baris' }, { value: 'nonik', label: 'Impor tanpa NIK' }], defaultValue: 'skip' });
    } else if (it.nik !== '-' && !isNik16(it.nik)) {
      warnings.push({ id: `len-${it._row}`, kind: 'len', rows: [it._row], names: [it.name],
        text: `NIK ${it.nik.length} digit (seharusnya 16). Tetap bisa diimpor lalu dibetulkan di aplikasi.`,
        options: [{ value: 'keep', label: 'Biarkan' }, { value: 'skip', label: 'Lewati baris' }], defaultValue: 'keep' });
    }
  }
  const byNik = new Map();
  for (const it of items) { if (isNik16(it.nik)) { if (!byNik.has(it.nik)) byNik.set(it.nik, []); byNik.get(it.nik).push(it); } }
  for (const [nik, arr] of byNik) {
    if (arr.length < 2) continue;
    warnings.push({ id: `dup-${nik}`, kind: 'dup', rows: arr.map((a) => a._row), names: arr.map((a) => a.name),
      text: `NIK sama (${maskNik(nik)}) muncul ${arr.length}× di file.`,
      options: [{ value: 'first', label: `Pakai baris ${arr[0]._row}` }, { value: 'all', label: 'Impor semua' }], defaultValue: 'first' });
  }
  return { groups, warnings };
};

/**
 * Terapkan keputusan di langkah Periksa: ganti nama kelompok & pilihan peringatan.
 * @param renames Record<namaDiFile, namaBaru>
 * @param choices Record<warningId, value>
 */
export const applyReviewDecisions = (items, { renames = {}, choices = {}, warnings = [] } = {}) => {
  const skipRows = new Set(); const noNikRows = new Set();
  for (const w of warnings) {
    const v = choices[w.id] ?? w.defaultValue;
    if (w.kind === 'sci') { if (v === 'skip') skipRows.add(w.rows[0]); else noNikRows.add(w.rows[0]); }
    if (w.kind === 'len' && v === 'skip') skipRows.add(w.rows[0]);
    if (w.kind === 'dup' && v === 'first') w.rows.slice(1).forEach((r) => skipRows.add(r));
  }
  return items
    .filter((it) => !skipRows.has(it._row))
    .map((it) => ({
      ...it,
      nik: noNikRows.has(it._row) ? '-' : it.nik,
      group: normGroupName(renames[it.group] ?? it.group) || 'Umum',
    }));
};

// --- MENYIMPAN ---
const UPDATE_KEYS = ['name', 'noKK', 'address', 'desa', 'kecamatan', 'kabupaten', 'provinsi', 'group', 'bpnt'];
// Buang field bantu (_row, _fields, dst.) sebelum disimpan.
const stripMeta = (it) => {
  const { _row, _fields, _nikSci, _groupEmpty, ...rest } = it;
  return rest;
};
const newKpm = (it, id) => ({ ...stripMeta(it), id, presence: false, status: null, understanding: '-', note: '', graduationStatus: null });

const sameComponents = (a = {}, b = {}) => {
  const keys = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]);
  for (const k of keys) if ((a?.[k] || 0) !== (b?.[k] || 0)) return false;
  return true;
};

/**
 * Rencana penyimpanan per mode.
 * - update: NIK cocok -> perbarui identitas/kelompok/komponen (kehadiran, catatan, graduasi tetap);
 *           sisanya ditambahkan baru. KPM lama yang tidak ada di file tidak disentuh.
 * - add:    semua jadi KPM baru.
 * - replace: semua KPM lama diganti.
 * @returns {{ upserts: object[], removeIds: any[], changes: Array<{name, field, from, to}>, matched: number, added: number }}
 */
export const planImport = (items, existingData, mode, startId = Date.now()) => {
  let id = startId;
  if (mode === 'replace') {
    return { upserts: items.map((it) => newKpm(it, id++)), removeIds: existingData.map((d) => d.id), changes: [], matched: 0, added: items.length };
  }
  if (mode === 'add') {
    return { upserts: items.map((it) => newKpm(it, id++)), removeIds: [], changes: [], matched: 0, added: items.length };
  }
  const byNik = new Map();
  for (const d of existingData) { const n = String(d.nik || '').replace(/\D/g, ''); if (isNik16(n) && !byNik.has(n)) byNik.set(n, d); }
  const upserts = []; const changes = []; let matched = 0; let added = 0;
  const label = (k) => IMPORT_FIELDS.find((f) => f.key === k)?.label || k;
  for (const it of items) {
    const old = isNik16(it.nik) ? byNik.get(it.nik) : null;
    if (!old) { upserts.push(newKpm(it, id++)); added++; continue; }
    matched++;
    const next = { ...old };
    let changed = false;
    for (const k of UPDATE_KEYS) {
      if (!it._fields.includes(k)) continue;
      const from = old[k]; const to = it[k];
      if (k !== 'bpnt' && (to === '-' || to === '')) continue; // kolom kosong di file tidak menghapus isi lama
      if (String(from ?? '') !== String(to ?? '')) {
        next[k] = to; changed = true;
        changes.push({ name: old.name, field: label(k), from: k === 'bpnt' ? (from ? 'YA' : 'Tidak') : (from || '—'), to: k === 'bpnt' ? (to ? 'YA' : 'Tidak') : to });
      }
    }
    if (COMPONENT_KEYS.some((k) => it._fields.includes(k)) && !sameComponents(old.components, it.components)) {
      for (const k of COMPONENT_KEYS) {
        const a = old.components?.[k] || 0; const b = it.components?.[k] || 0;
        if (a !== b) changes.push({ name: old.name, field: label(k), from: String(a), to: String(b) });
      }
      next.components = it.components; changed = true;
    }
    if (changed) upserts.push(next);
  }
  return { upserts, removeIds: [], changes, matched, added };
};

// --- TEMPLAT ---
export const TEMPLATE_HEADERS = ['No', 'Nama KPM', 'NIK', 'No KK', 'Alamat', 'Desa', 'Kecamatan', 'Kabupaten', 'Provinsi', 'Kelompok', 'BPNT', 'Balita', 'SD', 'SMP', 'SMA', 'Disabilitas', 'Lansia', 'Ibu Hamil'];
// Contoh FIKTIF — bukan data warga asli.
const TEMPLATE_ROWS = [
  ['1', 'CONTOH SITI AMINAH', '3404000000000001', '3404000000000101', 'PUNDONG I RT 6 RW 2', 'Contoh Desa', 'Mlati', 'Sleman', 'DI Yogyakarta', 'PUNDONG I', 'YA', '0', '1', '0', '0', '0', '0', '0'],
  ['2', 'CONTOH SRI WAHYUNI', '3404000000000002', '3404000000000102', 'PUNDONG II RT 3 RW 7', 'Contoh Desa', 'Mlati', 'Sleman', 'DI Yogyakarta', 'PUNDONG II', '', '1', '0', '0', '0', '0', '1', '0'],
];
export const downloadTemplateXlsx = async () => {
  const XLSX = await import('xlsx');
  const ws = XLSX.utils.aoa_to_sheet([TEMPLATE_HEADERS, ...TEMPLATE_ROWS]);
  // NIK & No KK disimpan sebagai TEKS (format '@') supaya Excel tidak mengubahnya jadi 3,40E+15.
  for (let r = 1; r <= 200; r++) {
    for (const c of [2, 3]) {
      const ref = XLSX.utils.encode_cell({ r, c });
      if (!ws[ref]) ws[ref] = { t: 's', v: '' };
      ws[ref].t = 's'; ws[ref].z = '@';
    }
  }
  ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: 200, c: TEMPLATE_HEADERS.length - 1 } });
  ws['!cols'] = TEMPLATE_HEADERS.map((h) => ({ wch: ['Nama KPM', 'Alamat'].includes(h) ? 26 : ['NIK', 'No KK'].includes(h) ? 19 : Math.max(8, h.length + 2) }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Data KPM');
  XLSX.writeFile(wb, 'templat-data-kpm.xlsx');
};
