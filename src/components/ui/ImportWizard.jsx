import React, { useMemo, useRef, useState } from 'react';
import {
  X, ArrowLeft, ArrowRight, Check, FileUp, CloudUpload, FileSpreadsheet, Download, BookOpen, ChevronDown, ChevronUp,
  TriangleAlert, ShieldCheck, FileText, CircleCheck, CircleAlert, CirclePlus, Minus, Pencil, GitMerge, ArrowRightLeft,
  Save, Info, Loader2, GitCompare, Settings2,
} from 'lucide-react';
import {
  IMPORT_FIELDS, readImportFile, detectColumns, missingRequired, recallMapping, rememberMapping, sampleValues,
  rowsToItems, analyzeImport, applyReviewDecisions, planImport, downloadTemplateXlsx, maskNik, isNik16,
} from '../../utils/importKpm';

const STEPS = ['Pilih file', 'Cocokkan kolom', 'Periksa', 'Simpan'];
const GUIDE_ROWS = [
  ['Nama KPM', true, 'SITI AMINAH'],
  ['NIK', true, '16 digit · format kolom Teks'],
  ['Kelompok', true, 'PUNDONG I — tulis sama persis'],
  ['No. KK', false, '16 digit'],
  ['Alamat', false, 'PUNDONG I RT 6 RW 2'],
  ['Desa · Kec · Kab · Prov', false, 'Sumberadi · Mlati · …'],
  ['BPNT', false, 'YA, atau kosongkan'],
  ['Balita · SD · SMP · SMA', false, 'angka jumlah, mis. 1'],
  ['Disabilitas · Lansia · Hamil', false, 'angka jumlah, mis. 2'],
];
const MISTAKES = [
  ['NIK berubah jadi 3,40E+15', 'Format kolom NIK & No. KK sebagai Teks sebelum mengetik/menempel.'],
  ['Satu kelompok ditulis beda-beda', '"Pundong 1" dan "PUNDONG I" terbaca sebagai 2 kelompok. Samakan penulisannya.'],
  ['Kelompok kosong', 'KPM masuk kelompok "Umum" — bisa dipindahkan di langkah Periksa.'],
];

const btn = {
  primary: 'h-11 px-5 rounded-xl bg-dongker-600 hover:bg-dongker-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition active:scale-[0.98] disabled:opacity-45 disabled:pointer-events-none',
  danger: 'h-11 px-5 rounded-xl bg-alfa-600 hover:bg-alfa-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition active:scale-[0.98] disabled:opacity-45',
  secondary: 'h-10 px-4 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-100 font-bold text-[13px] flex items-center justify-center gap-2 hover:bg-gray-50 dark:hover:bg-gray-700 transition active:scale-[0.98]',
  quiet: 'h-11 px-4 rounded-xl bg-dongker-50 dark:bg-dongker-900/50 text-dongker-600 dark:text-dongker-300 font-bold text-sm flex items-center justify-center gap-2 hover:bg-dongker-100 transition active:scale-[0.98]',
};

/**
 * Wizard import data KPM: Pilih file -> Cocokkan kolom -> Periksa -> Simpan.
 * Tidak menulis apa pun sampai `onSave(plan, mode)` dipanggil di langkah terakhir.
 */
export default function ImportWizard({ existingData = [], onClose, onSave }) {
  const [step, setStep] = useState(1);
  const [file, setFile] = useState(null); // { name, rows, delimiter }
  const [readError, setReadError] = useState('');
  const [reading, setReading] = useState(false);
  const [mapping, setMapping] = useState({});
  const [source, setSource] = useState({});
  const [remember, setRemember] = useState(true);
  const [mapVisited, setMapVisited] = useState(false);
  const [renames, setRenames] = useState({});
  const [choices, setChoices] = useState({});
  const [mode, setMode] = useState(existingData.length > 0 ? 'update' : 'add');
  const [editing, setEditing] = useState(null); // { name, value, kind: 'rename'|'move' }
  const [warnOpen, setWarnOpen] = useState(() => typeof window !== 'undefined' && window.innerWidth >= 768);
  const [guideOpen, setGuideOpen] = useState(true);
  const [mistakesOpen, setMistakesOpen] = useState(() => typeof window !== 'undefined' && window.innerWidth >= 768);
  const [showAllChanges, setShowAllChanges] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef(null);

  const header = file?.rows?.[0] || [];
  const missing = useMemo(() => missingRequired(mapping), [mapping]);
  const items = useMemo(() => (file && missing.length === 0 ? rowsToItems(file.rows, mapping) : []), [file, mapping, missing]);
  const analysis = useMemo(() => analyzeImport(items, existingData), [items, existingData]);
  const decided = useMemo(() => applyReviewDecisions(items, { renames, choices, warnings: analysis.warnings }), [items, renames, choices, analysis.warnings]);
  const plan = useMemo(() => planImport(decided, existingData, mode), [decided, existingData, mode]);
  const existingNiks = useMemo(() => new Set(existingData.map((d) => String(d.nik || '').replace(/\D/g, '')).filter(isNik16)), [existingData]);
  const dupWithExisting = useMemo(() => decided.filter((d) => existingNiks.has(d.nik)).length, [decided, existingNiks]);
  const allGroupNames = useMemo(() => [...new Set([...existingData.map((d) => d.group), ...analysis.groups.map((g) => g.name)].filter(Boolean))].sort(), [existingData, analysis.groups]);
  const finalGroups = useMemo(() => new Set(decided.map((d) => d.group)).size, [decided]);
  const pendingFlags = analysis.groups.filter((g) => (g.similarTo || g.empty) && !renames[g.name]).length;
  const mappedCount = IMPORT_FIELDS.filter((f) => mapping[f.key] != null).length;

  const pickFile = async (f) => {
    if (!f) return;
    setReadError(''); setReading(true);
    try {
      const parsed = await readImportFile(f);
      const rows = parsed.rows.filter((r) => r.some((c) => c !== ''));
      if (rows.length < 2) { setReadError('File kosong atau hanya berisi judul kolom. Baris pertama = judul kolom, baris berikutnya = satu KPM per baris.'); return; }
      const detected = detectColumns(rows[0], rows.slice(1));
      const remembered = recallMapping(rows[0]);
      let m = detected.mapping; let s = detected.source;
      if (remembered) {
        m = { ...detected.mapping, ...remembered };
        s = { ...detected.source };
        Object.keys(remembered).forEach((k) => { if (remembered[k] != null) s[k] = 'ingat'; });
      }
      setFile({ name: f.name, rows, delimiter: parsed.delimiter });
      setMapping(m); setSource(s); setRenames({}); setChoices({}); setEditing(null);
      const needMap = missingRequired(m).length > 0;
      setMapVisited(needMap);
      setStep(needMap ? 2 : 3);
    } catch (err) {
      console.error('Import: gagal membaca file', err?.message);
      setReadError('File tidak bisa dibaca. Pastikan formatnya .csv, .xlsx, atau .xls dan tidak rusak.');
    } finally {
      setReading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const goReview = () => {
    if (missing.length) return;
    if (remember && mapVisited) rememberMapping(header, mapping);
    setStep(3);
  };

  const doSave = async () => {
    setSaving(true); setStep(4);
    const ok = await onSave(plan, mode);
    setSaving(false);
    if (!ok) setStep(3);
  };

  const subtitle = step === 1
    ? 'Unggah file CSV atau Excel. Isinya diperiksa dulu — belum ada yang disimpan sampai langkah terakhir.'
    : step === 2
      ? 'Judul kolom di file Anda berbeda dari format resmi. Pasangkan sekali — pilihan ini diingat untuk import berikutnya.'
      : `${items.length} KPM terbaca dari ${file?.name || 'file'}. Rapikan kelompoknya di sini sebelum disimpan.`;

  // ---------- Kerangka ----------
  return (
    <div className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm flex md:items-center md:justify-center md:p-6 animate-in fade-in duration-200" role="dialog" aria-modal="true" aria-labelledby="import-title">
      <div className="bg-gray-50 md:bg-white dark:bg-gray-900 w-full md:max-w-5xl h-full md:h-auto md:max-h-[92vh] md:rounded-[20px] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Kepala: pita dongker di HP, putih di laptop */}
        <div className="shrink-0 bg-dongker-600 md:bg-white dark:bg-dongker-800 md:dark:bg-gray-900 text-white md:text-gray-900 md:dark:text-white pt-[max(env(safe-area-inset-top),12px)] md:pt-0">
          <div className="flex items-center gap-3 md:gap-3.5 px-4 md:px-7 pt-2 md:pt-6 pb-3 md:pb-4">
            <button onClick={step === 2 || step === 3 ? () => setStep(step === 3 && mapVisited ? 2 : 1) : onClose} disabled={saving}
              aria-label={step > 1 ? 'Kembali' : 'Tutup'} className="md:hidden w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
              {step > 1 ? <ArrowLeft size={20} /> : <X size={20} />}
            </button>
            <span className="hidden md:flex w-11 h-11 rounded-xl bg-dongker-50 dark:bg-dongker-900/60 text-dongker-600 dark:text-dongker-300 items-center justify-center shrink-0"><FileUp size={22} /></span>
            <div className="min-w-0 flex-1">
              <h3 id="import-title" className="text-xl font-extrabold leading-tight">Import Data KPM</h3>
              <p className="text-xs md:text-[13px] font-medium text-dongker-200 md:text-gray-500 md:dark:text-gray-400 mt-0.5">{subtitle}</p>
            </div>
            <button onClick={onClose} disabled={saving} aria-label="Tutup" className="hidden md:flex w-9 h-9 rounded-lg items-center justify-center text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"><X size={20} /></button>
          </div>
          {/* Stepper laptop */}
          <div className="hidden md:flex items-center gap-2.5 px-7 pb-5 border-b border-gray-200 dark:border-gray-800">
            {STEPS.map((label, i) => {
              const k = i + 1; const done = k < step || (k === 2 && step > 2 && !mapVisited); const now = k === step;
              return (
                <React.Fragment key={label}>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`w-[26px] h-[26px] rounded-full flex items-center justify-center text-[13px] font-extrabold ${done ? 'bg-hadir-600 text-white' : now ? 'bg-dongker-600 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-500'}`}>{done ? <Check size={14} strokeWidth={3} /> : k}</span>
                    <span className={`text-[13px] ${now ? 'font-extrabold text-gray-900 dark:text-white' : done ? 'font-bold text-gray-600 dark:text-gray-300' : 'font-semibold text-gray-500'}`}>{label}</span>
                  </div>
                  {k < 4 && <span className="flex-1 h-0.5 rounded bg-gray-200 dark:bg-gray-800" />}
                </React.Fragment>
              );
            })}
          </div>
          {/* Stepper HP */}
          <div className="md:hidden px-4 pb-4">
            <p className="text-xs font-bold text-dongker-200">Langkah {step} dari 4 <span className="text-white font-extrabold">· {STEPS[step - 1]}</span></p>
            <div className="flex gap-1.5 mt-2">{STEPS.map((s, i) => <span key={s} className={`flex-1 h-1 rounded ${i + 1 < step ? 'bg-hadir-400' : i + 1 === step ? 'bg-white' : 'bg-white/20'}`} />)}</div>
          </div>
        </div>

        {/* Isi */}
        <div className="flex-1 overflow-y-auto custom-scrollbar px-4 md:px-7 py-4 md:py-6">
          {step === 1 && renderPick()}
          {step === 2 && renderMap()}
          {(step === 3 || step === 4) && renderReview()}
        </div>

        {/* Kaki */}
        <div className="shrink-0 bg-white md:bg-gray-50 dark:bg-gray-900 md:dark:bg-gray-950/40 border-t border-gray-200 dark:border-gray-800 px-4 md:px-7 pt-3 pb-[max(env(safe-area-inset-bottom),16px)] md:py-4">
          {renderFooter()}
        </div>
      </div>
    </div>
  );

  // ---------- Langkah 1: pilih file + panduan ----------
  function renderPick() {
    return (
      <div className="flex flex-col md:flex-row gap-4 md:gap-6">
        <div className="flex-1 min-w-0 flex flex-col gap-3.5">
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); pickFile(e.dataTransfer.files?.[0]); }}
            className="cursor-pointer rounded-2xl border-[1.5px] border-dashed border-gray-400 dark:border-gray-600 bg-white md:bg-gray-50 dark:bg-gray-800/50 hover:border-dongker-400 transition flex flex-col items-center justify-center gap-2 px-4 py-7 md:py-0 md:h-[230px] text-center">
            <span className="w-14 h-14 rounded-full bg-dongker-50 md:bg-white dark:bg-gray-800 flex items-center justify-center text-dongker-600 dark:text-dongker-300">
              {reading ? <Loader2 size={26} className="animate-spin" /> : <CloudUpload size={26} />}
            </span>
            <span className="text-[15px] font-extrabold text-gray-900 dark:text-white">{reading ? 'Membaca file…' : <><span className="md:hidden">Pilih file dari HP atau Drive</span><span className="hidden md:inline">Tarik file ke sini, atau pilih dari perangkat</span></>}</span>
            <span className="text-xs font-medium text-gray-500">.csv · .xlsx · .xls — satu baris = satu KPM</span>
            <span className={`${btn.primary} hidden md:flex mt-1`}>Pilih File</span>
            <input ref={fileRef} type="file" className="hidden" accept=".csv,.xlsx,.xls" onChange={(e) => pickFile(e.target.files?.[0])} />
          </label>
          {readError && <p className="flex gap-2 items-start rounded-xl bg-alfa-50 dark:bg-alfa-900/20 text-alfa-700 dark:text-alfa-300 text-xs font-semibold px-3.5 py-3"><CircleAlert size={15} className="shrink-0 mt-0.5" />{readError}</p>}

          <div className="rounded-2xl bg-hadir-50 dark:bg-hadir-900/20 p-3.5 md:p-4 flex items-start gap-3.5">
            <span className="w-10 h-10 rounded-[10px] bg-white dark:bg-gray-900 flex items-center justify-center text-hadir-600 shrink-0"><FileSpreadsheet size={20} /></span>
            <div className="flex-1 min-w-0 flex flex-col gap-1">
              <p className="text-sm font-extrabold text-gray-900 dark:text-white">Belum punya format? Mulai dari templat</p>
              <p className="text-xs font-medium text-gray-600 dark:text-gray-300">Judul kolom resmi + 2 baris contoh fiktif. Kolom NIK & No. KK sudah berformat Teks.</p>
              <button onClick={() => downloadTemplateXlsx()} className={`${btn.secondary} self-start mt-1.5`}><Download size={16} /> Unduh Templat .xlsx</button>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-sakit-50 md:bg-white dark:bg-gray-800/50 overflow-hidden">
            <button onClick={() => setMistakesOpen(!mistakesOpen)} aria-expanded={mistakesOpen} className="w-full flex items-center gap-2 px-4 py-3 text-left">
              <TriangleAlert size={16} className="text-sakit-600" />
              <span className="text-[13px] font-extrabold text-gray-900 dark:text-white flex-1">Kesalahan yang sering terjadi</span>
              {mistakesOpen ? <ChevronUp size={18} className="text-gray-400" /> : <ChevronDown size={18} className="text-gray-400" />}
            </button>
            {mistakesOpen && (
              <ul className="px-4 pb-4 flex flex-col gap-2.5">
                {MISTAKES.map(([t, d]) => (
                  <li key={t} className="flex gap-2.5"><span className="w-1.5 h-1.5 rounded-full bg-sakit-600 mt-1.5 shrink-0" /><span><span className="block text-xs font-bold text-gray-900 dark:text-white">{t}</span><span className="block text-xs font-medium text-gray-500 dark:text-gray-400">{d}</span></span></li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="md:w-[440px] shrink-0 rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/50 overflow-hidden self-start w-full">
          <button onClick={() => setGuideOpen(!guideOpen)} aria-expanded={guideOpen} className="w-full flex items-center gap-2 px-4 py-3.5 bg-gray-100 dark:bg-gray-800 text-left">
            <BookOpen size={16} className="text-dongker-600 dark:text-dongker-300" />
            <span className="text-[13px] font-extrabold text-gray-900 dark:text-white flex-1">Panduan format kolom</span>
            {guideOpen ? <ChevronUp size={18} className="text-gray-400" /> : <ChevronDown size={18} className="text-gray-400" />}
          </button>
          {guideOpen && (
            <>
              <p className="px-4 pt-3 pb-1 text-xs font-medium text-gray-600 dark:text-gray-300">Kolom dikenali dari judulnya, jadi urutan boleh berbeda. Baris pertama wajib berisi judul kolom.</p>
              <div className="hidden md:flex gap-2.5 px-4 py-2.5 border-b border-gray-200 dark:border-gray-700 text-[10px] font-extrabold text-gray-500">
                <span className="w-[150px]">KOLOM</span><span className="w-16">STATUS</span><span className="flex-1">CONTOH ISI</span>
              </div>
              {GUIDE_ROWS.map(([k, req, e], i) => (
                <div key={k} className={`flex flex-col md:flex-row md:items-center gap-1 md:gap-2.5 px-4 py-2.5 border-t md:border-t-0 border-gray-100 dark:border-gray-700 ${i % 2 ? 'md:bg-gray-50 md:dark:bg-gray-900/40' : ''}`}>
                  <span className="md:w-[150px] flex items-center gap-2 text-xs font-bold text-gray-900 dark:text-white">{k}<span className="md:hidden">{pill(req)}</span></span>
                  <span className="hidden md:block w-16">{pill(req)}</span>
                  <span className="flex-1 text-xs font-medium text-gray-500 md:text-gray-600 dark:text-gray-400">{e}</span>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    );
  }

  function pill(req) {
    return <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold ${req ? 'bg-dongker-50 text-dongker-600 dark:bg-dongker-900/60 dark:text-dongker-300' : 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400'}`}>{req ? 'Wajib' : 'Opsional'}</span>;
  }

  // ---------- Langkah 2: cocokkan kolom ----------
  function renderMap() {
    const autoN = Object.values(source).filter((v) => v === 'header' || v === 'posisi' || v === 'ingat').length;
    const colLabel = (i) => `${header[i] || `Kolom ${i + 1}`}`;
    const setField = (key, val) => {
      const col = val === '' ? null : Number(val);
      setMapping((m) => {
        const next = { ...m };
        if (col != null) Object.keys(next).forEach((k) => { if (next[k] === col) next[k] = null; }); // satu kolom file -> satu kolom aplikasi
        next[key] = col; return next;
      });
      setSource((s) => ({ ...s, [key]: 'manual' }));
    };
    return (
      <div className="flex flex-col gap-3.5">
        <div className="flex flex-wrap items-center gap-2 md:gap-3 rounded-xl bg-white md:bg-gray-100 dark:bg-gray-800 px-3.5 py-3">
          <FileText size={18} className="text-dongker-600 dark:text-dongker-300 hidden md:block" />
          <span className="text-[13px] font-extrabold text-gray-900 dark:text-white truncate max-w-full">{file?.name}</span>
          <span className="text-xs font-medium text-gray-500">{file.rows.length - 1} baris · {header.length} kolom{file.delimiter ? ` · pemisah ${file.delimiter === ';' ? 'titik-koma (;)' : file.delimiter === ',' ? 'koma (,)' : 'tab'}` : ''}</span>
          <span className="md:flex-1" />
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-hadir-50 dark:bg-hadir-900/30 text-hadir-700 dark:text-hadir-300 text-xs font-bold"><Check size={13} /> {autoN} dikenali otomatis</span>
          {missing.length > 0 && <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-alfa-50 dark:bg-alfa-900/30 text-alfa-700 dark:text-alfa-300 text-xs font-bold"><CircleAlert size={13} /> {missing.length} wajib belum dipilih</span>}
        </div>

        <div className="md:rounded-2xl md:border border-gray-200 dark:border-gray-700 md:overflow-hidden flex flex-col gap-2.5 md:gap-0">
          <div className="hidden md:flex gap-4 px-4 py-2.5 bg-gray-100 dark:bg-gray-800 text-[10px] font-extrabold text-gray-500">
            <span className="w-[200px]">KOLOM DI APLIKASI</span><span className="w-[280px]">AMBIL DARI KOLOM FILE</span><span className="flex-1">CONTOH ISI (3 BARIS PERTAMA)</span><span className="w-[150px]">STATUS</span>
          </div>
          {IMPORT_FIELDS.map((f) => {
            const col = mapping[f.key]; const need = f.required && col == null; const src = source[f.key];
            const ex = sampleValues(file.rows, col).map((v) => (f.key === 'nik' || f.key === 'noKK' ? maskNik(v.replace(/\D/g, '')) : v || '(kosong)'));
            return (
              <div key={f.key} className={`flex flex-col md:flex-row md:items-center gap-2 md:gap-4 p-3 md:px-4 md:py-2.5 rounded-2xl md:rounded-none border md:border-0 md:border-t ${need ? 'bg-alfa-50 dark:bg-alfa-900/20 border-alfa-500 md:border-gray-200' : 'bg-white dark:bg-gray-800/40 border-gray-200 dark:border-gray-700'}`}>
                <div className="md:w-[200px] flex items-center gap-1.5">
                  <span className="text-sm md:text-[13px] font-extrabold text-gray-900 dark:text-white">{f.label}</span>
                  {f.required && <span className="text-[10px] font-extrabold text-dongker-600 dark:text-dongker-300">wajib</span>}
                  <span className="flex-1 md:hidden" />
                  <span className="md:hidden">{statusIcon(need, col, src)}</span>
                </div>
                <div className="md:w-[280px] relative">
                  <select value={col ?? ''} onChange={(e) => setField(f.key, e.target.value)} aria-label={`Kolom file untuk ${f.label}`}
                    className={`w-full h-[42px] md:h-[38px] appearance-none rounded-[10px] pl-3 pr-9 text-sm md:text-[13px] font-bold bg-white dark:bg-gray-900 ${need ? 'border-2 border-alfa-600 text-alfa-700 dark:text-alfa-300' : 'border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white'}`}>
                    <option value="">{f.required ? 'Pilih kolom…' : '— Lewati, tidak ada di file —'}</option>
                    {header.map((h, i) => <option key={i} value={i}>{colLabel(i)}</option>)}
                  </select>
                  <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                </div>
                <span className="flex-1 text-[11px] md:text-xs font-medium text-gray-500 md:text-gray-600 dark:text-gray-400 truncate">{col != null ? <><span className="md:hidden">Contoh: </span>{ex.join(' · ')}</> : '—'}</span>
                <span className="hidden md:flex w-[150px] items-center gap-1.5">{statusIcon(need, col, src, true)}</span>
              </div>
            );
          })}
        </div>

        <label className="flex items-center gap-2.5 text-[13px] font-semibold text-gray-600 dark:text-gray-300 cursor-pointer">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="w-[18px] h-[18px] rounded accent-dongker-600" />
          Ingat pasangan kolom ini untuk file berikutnya dengan judul yang sama
        </label>
      </div>
    );
  }

  function statusIcon(need, col, src, withText = false) {
    if (need) return <><CircleAlert size={15} className="text-alfa-600" />{withText && <span className="text-xs font-extrabold text-alfa-600">Belum dipilih</span>}</>;
    if (col == null) return <><Minus size={15} className="text-gray-400" />{withText && <span className="text-xs font-semibold text-gray-500">Dilewati</span>}</>;
    const t = src === 'manual' ? 'Dipilih manual' : src === 'posisi' ? 'Posisi format resmi' : src === 'ingat' ? 'Diingat' : 'Cocok otomatis';
    return <><CircleCheck size={15} className="text-hadir-600" />{withText && <span className="text-xs font-bold text-hadir-700 dark:text-hadir-400">{t}</span>}</>;
  }

  // ---------- Langkah 3: periksa ----------
  function renderReview() {
    const warnN = analysis.warnings.length;
    return (
      <div className="flex flex-col md:flex-row gap-4 md:gap-6">
        <div className="flex-1 min-w-0 flex flex-col gap-3.5">
          {/* Ringkasan angka (HP) */}
          <div className="grid grid-cols-3 gap-2 md:hidden">
            {[[decided.length, 'KPM', false], [finalGroups, 'kelompok', false], [warnN, 'perlu dicek', warnN > 0]].map(([n, l, bad]) => (
              <div key={l} className={`rounded-xl px-3 py-2.5 ${bad ? 'bg-alfa-50 dark:bg-alfa-900/20' : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700'}`}>
                <p className={`font-num font-bold text-[26px] leading-none ${bad ? 'text-alfa-600' : 'text-dongker-600 dark:text-dongker-300'}`}>{n}</p>
                <p className="text-[11px] font-bold text-gray-500 mt-1">{l}</p>
              </div>
            ))}
          </div>

          <div className="flex items-baseline gap-2">
            <h4 className="text-sm font-extrabold text-gray-900 dark:text-white">Ringkasan per kelompok</h4>
            <span className="text-xs font-semibold text-gray-500">{analysis.groups.length} kelompok · {items.length} KPM</span>
            <span className="flex-1" />
            <button onClick={() => { setMapVisited(true); setStep(2); }} className="text-xs font-bold text-dongker-600 dark:text-dongker-300 inline-flex items-center gap-1"><Settings2 size={13} /> Ubah kolom</button>
          </div>

          <div className="flex flex-col gap-2 md:gap-0 md:rounded-2xl md:border border-gray-200 dark:border-gray-700 md:overflow-hidden">
            {analysis.groups.map((g, i) => groupRow(g, i))}
          </div>

          {warnN > 0 && (
            <div className="flex flex-col gap-2">
              <button onClick={() => setWarnOpen(!warnOpen)} aria-expanded={warnOpen}
                className="flex items-center gap-2 rounded-2xl md:rounded-none border md:border-0 border-alfa-500 bg-white md:bg-transparent dark:bg-transparent px-3.5 py-3 md:p-0 text-left">
                <CircleAlert size={16} className="text-alfa-600 md:hidden" />
                <span className="text-sm font-extrabold text-gray-900 dark:text-white">Perlu dicek</span>
                <span className="px-2 py-0.5 rounded-full bg-alfa-50 dark:bg-alfa-900/30 text-alfa-600 text-[11px] font-extrabold">{warnN}</span>
                <span className="flex-1" />
                <span className="text-xs font-bold text-alfa-600 inline-flex items-center gap-1">{warnOpen ? 'Tutup' : 'Lihat'}{warnOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}</span>
              </button>
              {warnOpen && analysis.warnings.map((w) => (
                <div key={w.id} className="flex flex-col sm:flex-row sm:items-center gap-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/40 px-3 py-2.5">
                  <CircleAlert size={16} className="text-alfa-600 shrink-0 hidden sm:block" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-extrabold text-gray-900 dark:text-white">Baris {w.rows.join(' & ')} · {w.names.join(', ')}</p>
                    <p className="text-xs font-medium text-gray-600 dark:text-gray-300">{w.text}</p>
                  </div>
                  <div className="relative shrink-0">
                    <select value={choices[w.id] ?? w.defaultValue} onChange={(e) => setChoices((c) => ({ ...c, [w.id]: e.target.value }))} aria-label={`Tindakan untuk baris ${w.rows.join(' & ')}`}
                      className="appearance-none h-8 pl-2.5 pr-8 rounded-lg bg-gray-100 dark:bg-gray-700 text-xs font-bold text-gray-900 dark:text-white">
                      {w.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                    <ChevronDown size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="md:w-[380px] shrink-0 flex flex-col gap-2.5">
          {existingData.length > 0 ? (
            <>
              <h4 className="text-sm font-extrabold text-gray-900 dark:text-white">Cara menyimpan</h4>
              {modeCard('update', 'Perbarui berdasarkan NIK', 'Disarankan',
                `${countMatches()} KPM cocok NIK → kelompok, alamat & komponen diperbarui. Kehadiran, catatan & graduasi tetap. ${decided.length - countMatches()} KPM baru ditambahkan.`)}
              {modeCard('add', 'Tambah semua sebagai baru', '',
                dupWithExisting > 0 ? `Hati-hati: ${dupWithExisting} NIK sudah ada → akan jadi kartu ganda.` : 'Semua baris ditambahkan sebagai KPM baru.')}
              {modeCard('replace', `Ganti semua data lama (${existingData.length} KPM)`, '',
                'Semua KPM lama dihapus lalu diganti isi file. Riwayat sesi tetap aman.', true)}
              {mode === 'update' && plan.changes.length > 0 && (
                <div className="rounded-2xl bg-gray-100 dark:bg-gray-800 p-3.5 flex flex-col gap-2">
                  <div className="flex items-center gap-1.5">
                    <GitCompare size={14} className="text-dongker-600 dark:text-dongker-300" />
                    <span className="text-xs font-extrabold text-gray-900 dark:text-white flex-1">Contoh perubahan</span>
                    {plan.changes.length > 3 && <button onClick={() => setShowAllChanges(!showAllChanges)} className="text-xs font-bold text-dongker-600 dark:text-dongker-300">{showAllChanges ? 'ringkas' : `lihat ${plan.changes.length}`}</button>}
                  </div>
                  <div className={`flex flex-col gap-1.5 ${showAllChanges ? 'max-h-64 overflow-y-auto custom-scrollbar' : ''}`}>
                    {(showAllChanges ? plan.changes : plan.changes.slice(0, 3)).map((c, i) => (
                      <div key={i} className="flex items-center gap-1.5 text-xs">
                        <span className="font-extrabold text-gray-900 dark:text-white truncate max-w-[120px]">{c.name}</span>
                        <span className="font-medium text-gray-500 shrink-0">· {c.field}</span>
                        <span className="flex-1" />
                        <span className="px-1.5 rounded-md bg-alfa-50 dark:bg-alfa-900/30 text-alfa-700 dark:text-alfa-300 font-bold text-[11px] truncate max-w-[90px]">{c.from}</span>
                        <ArrowRight size={12} className="text-gray-400 shrink-0" />
                        <span className="px-1.5 rounded-md bg-hadir-50 dark:bg-hadir-900/30 text-hadir-700 dark:text-hadir-300 font-bold text-[11px] truncate max-w-[90px]">{c.to}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {mode === 'update' && plan.matched > 0 && plan.changes.length === 0 && (
                <p className="text-xs font-semibold text-gray-500 px-1">Data yang cocok NIK sudah sama persis dengan file — tidak ada yang berubah.</p>
              )}
            </>
          ) : (
            <div className="rounded-2xl bg-dongker-50 dark:bg-dongker-900/40 p-4 text-xs font-semibold text-dongker-700 dark:text-dongker-200 flex gap-2.5"><Info size={16} className="shrink-0" />Belum ada data KPM di aplikasi — semua baris akan disimpan sebagai data baru.</div>
          )}
        </div>
      </div>
    );
  }

  function countMatches() {
    return decided.filter((d) => existingNiks.has(d.nik)).length;
  }

  function modeCard(value, title, tag, desc, danger = false) {
    const on = mode === value;
    return (
      <button onClick={() => setMode(value)} aria-pressed={on}
        className={`w-full text-left flex gap-3 p-3.5 rounded-2xl transition ${on ? 'bg-dongker-50 dark:bg-dongker-900/40 border-2 border-dongker-600 dark:border-dongker-300' : 'bg-white dark:bg-gray-800/40 border border-gray-200 dark:border-gray-700 hover:border-gray-300'}`}>
        <span className={`w-5 h-5 rounded-full shrink-0 mt-0.5 bg-white dark:bg-gray-900 ${on ? 'border-[6px] border-dongker-600 dark:border-dongker-300' : 'border-[1.5px] border-gray-400'}`} />
        <span className="flex-1 min-w-0">
          <span className="flex items-center gap-2 flex-wrap">
            <span className={`text-[13px] font-extrabold ${danger ? 'text-alfa-600' : on ? 'text-dongker-600 dark:text-dongker-300' : 'text-gray-900 dark:text-white'}`}>{title}</span>
            {tag && <span className="px-2 py-0.5 rounded-full bg-dongker-600 text-white text-[10px] font-extrabold">{tag}</span>}
          </span>
          <span className="block text-xs font-medium text-gray-600 dark:text-gray-300 mt-1">{desc}</span>
        </span>
      </button>
    );
  }

  function groupRow(g, i) {
    const target = renames[g.name];
    const warn = (g.similarTo || g.empty) && !target;
    const isEditing = editing?.name === g.name;
    const note = target
      ? { icon: <CircleCheck size={13} className="text-hadir-600" />, text: `Akan disimpan sebagai "${target}"`, cls: 'text-hadir-700 dark:text-hadir-400 font-bold' }
      : g.similarTo ? { icon: <TriangleAlert size={13} className="text-sakit-600" />, text: `Mirip "${g.similarTo}" — salah tulis?`, cls: 'text-sakit-700 dark:text-sakit-300 font-bold' }
        : g.empty ? { icon: <TriangleAlert size={13} className="text-sakit-600" />, text: 'Kolom kelompok kosong', cls: 'text-sakit-700 dark:text-sakit-300 font-bold' }
          : g.exists ? { icon: <CircleCheck size={13} className="text-hadir-600" />, text: 'Sudah ada di aplikasi', cls: 'text-gray-500 font-medium' }
            : { icon: <CirclePlus size={13} className="text-dongker-600" />, text: 'Kelompok baru', cls: 'text-gray-500 font-medium' };
    const listId = `grp-opts-${i}`;
    return (
      <div key={g.name} className={`flex flex-col gap-2.5 p-3 md:px-3.5 md:py-3 rounded-2xl md:rounded-none border md:border-0 ${i ? 'md:border-t' : ''} ${warn ? 'bg-sakit-50 dark:bg-sakit-900/20 border-sakit-200 md:border-gray-200 dark:border-gray-700' : 'bg-white dark:bg-gray-800/40 border-gray-200 dark:border-gray-700'}`}>
        <div className="flex items-center gap-3">
          <span className={`w-11 h-11 rounded-[10px] shrink-0 flex items-center justify-center font-num font-bold text-[22px] ${warn ? 'bg-white dark:bg-gray-900 text-sakit-600' : 'bg-dongker-50 dark:bg-dongker-900/50 text-dongker-600 dark:text-dongker-300'}`}>{g.count}</span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <span className={`text-[15px] md:text-sm font-extrabold truncate ${target ? 'text-gray-400 line-through' : 'text-gray-900 dark:text-white'}`}>{g.name}</span>
              {target && <><ArrowRight size={13} className="text-gray-400 shrink-0" /><span className="text-sm font-extrabold text-gray-900 dark:text-white truncate">{target}</span></>}
              {!isEditing && <button onClick={() => setEditing({ name: g.name, value: target || g.name })} aria-label={`Ganti nama kelompok ${g.name}`} className="p-1 rounded text-gray-400 hover:text-gray-700"><Pencil size={13} /></button>}
            </div>
            <p className={`flex items-center gap-1.5 text-xs mt-0.5 ${note.cls}`}>{note.icon}<span className="truncate">{note.text}</span></p>
          </div>
          {target && !isEditing && <button onClick={() => setRenames((r) => { const n = { ...r }; delete n[g.name]; return n; })} className="text-xs font-bold text-gray-500 hover:text-gray-800 shrink-0">Batal</button>}
          {!target && !isEditing && g.similarTo && <button onClick={() => setRenames((r) => ({ ...r, [g.name]: g.similarTo }))} className={`${btn.secondary} hidden md:flex shrink-0`}><GitMerge size={15} /> Gabung ke {g.similarTo}</button>}
          {!target && !isEditing && g.empty && <button onClick={() => setEditing({ name: g.name, value: '' })} className={`${btn.secondary} hidden md:flex shrink-0`}><ArrowRightLeft size={15} /> Pindahkan…</button>}
        </div>
        {!target && !isEditing && g.similarTo && <button onClick={() => setRenames((r) => ({ ...r, [g.name]: g.similarTo }))} className={`${btn.secondary} md:hidden w-full`}><GitMerge size={15} /> Gabung ke {g.similarTo}</button>}
        {!target && !isEditing && g.empty && <button onClick={() => setEditing({ name: g.name, value: '' })} className={`${btn.secondary} md:hidden w-full`}><ArrowRightLeft size={15} /> Pindahkan ke kelompok…</button>}
        {isEditing && (
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const v = editing.value.replace(/\s+/g, ' ').trim(); if (v) setRenames((r) => { const n = { ...r }; if (v === g.name) delete n[g.name]; else n[g.name] = v; return n; }); setEditing(null); }}>
            <input autoFocus list={listId} value={editing.value} onChange={(e) => setEditing({ ...editing, value: e.target.value })} placeholder="Nama kelompok tujuan…"
              className="flex-1 min-w-0 h-10 px-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-sm font-bold text-gray-900 dark:text-white" />
            <datalist id={listId}>{allGroupNames.filter((n) => n !== g.name).map((n) => <option key={n} value={n} />)}</datalist>
            <button type="submit" className={btn.primary.replace('h-11', 'h-10')}><Check size={16} /> Pakai</button>
            <button type="button" onClick={() => setEditing(null)} className="h-10 px-3 rounded-xl text-sm font-bold text-gray-500">Batal</button>
          </form>
        )}
      </div>
    );
  }

  // ---------- Kaki ----------
  function renderFooter() {
    if (step === 1) {
      return (
        <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-3">
          <button onClick={() => fileRef.current?.click()} disabled={reading} className={`${btn.primary} md:hidden w-full h-12 text-[15px]`}><FileUp size={18} /> Pilih File CSV / Excel</button>
          <p className="flex items-center justify-center md:justify-start gap-2 text-[11px] md:text-xs font-semibold text-gray-500 md:text-gray-600 dark:text-gray-400 md:flex-1"><ShieldCheck size={15} className="text-hadir-600 shrink-0" />Data warga hanya dibaca di perangkat ini sampai Anda menekan Simpan.</p>
          <button onClick={onClose} className={`${btn.quiet} hidden md:flex`}><X size={16} /> Batal</button>
        </div>
      );
    }
    if (step === 2) {
      return (
        <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-3">
          <p className="order-2 md:order-1 flex items-center justify-center md:justify-start gap-2 text-[11px] md:text-xs font-semibold text-gray-500 md:text-gray-600 dark:text-gray-400 md:flex-1"><Info size={15} className="text-dongker-600 shrink-0" />{missing.length ? 'Kelompok, Nama & NIK wajib dipasangkan agar setiap KPM masuk ke kelompok yang benar.' : `${mappedCount} kolom dipasangkan.`}</p>
          <div className="order-1 md:order-2 flex gap-2">
            <button onClick={() => setStep(1)} className={btn.quiet}><ArrowLeft size={16} /> <span className="hidden md:inline">Kembali</span><span className="md:hidden">Kembali</span></button>
            <button onClick={goReview} disabled={missing.length > 0} className={`${btn.primary} flex-1 md:flex-none`}><ArrowRight size={16} /> Lanjut ke Periksa</button>
          </div>
        </div>
      );
    }
    const label = mode === 'replace' && existingData.length ? 'Ganti semua data' : `Simpan ${decided.length} KPM`;
    return (
      <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-3">
        <p className="order-2 md:order-1 flex items-center justify-center md:justify-start gap-2 text-[11px] md:text-xs font-semibold text-gray-500 md:text-gray-600 dark:text-gray-400 md:flex-1">
          {pendingFlags > 0
            ? <><Info size={15} className="text-sakit-600 shrink-0" />Masih ada {pendingFlags} kelompok bertanda kuning. Boleh tetap disimpan, lalu dirapikan di Kelola Kelompok.</>
            : <><ShieldCheck size={15} className="text-hadir-600 shrink-0" />Siap disimpan.</>}
        </p>
        <div className="order-1 md:order-2 flex gap-2">
          <button onClick={() => setStep(mapVisited ? 2 : 1)} disabled={saving} aria-label="Kembali" className={btn.quiet}><ArrowLeft size={16} /><span className="hidden md:inline">Kembali</span></button>
          <button onClick={doSave} disabled={saving || decided.length === 0} className={`${mode === 'replace' && existingData.length ? btn.danger : btn.primary} flex-1 md:flex-none`}>
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} {saving ? 'Menyimpan…' : label}
          </button>
        </div>
      </div>
    );
  }
}
