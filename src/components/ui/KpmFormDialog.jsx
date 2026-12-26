import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, Plus, Minus, Check, Loader2, ScanLine, ChevronDown, CircleAlert, CircleCheck, Trash2 } from 'lucide-react';
import { COMPONENT_LABELS } from '../../utils/constants';
import { namaRapi } from '../../utils/helpers';
import { findSimilarGroups, normGroupName } from '../../utils/importKpm';

const WILAYAH = [['desa', 'Desa/Kelurahan'], ['kecamatan', 'Kecamatan'], ['kabupaten', 'Kabupaten/Kota'], ['provinsi', 'Provinsi']];
const KELOMPOK_BARU = '__baru__';
const digit = (v) => String(v || '').replace(/\D/g, '');
const isi = (v) => (v && v !== '-' ? String(v) : '');

/** Wilayah yang SAMA di semua anggota kelompok; kolom yang berbeda-beda dibiarkan kosong. */
const wilayahKelompok = (data, group) => Object.fromEntries(WILAYAH.map(([k]) => {
  const nilai = new Set(data.filter((d) => group && d.group === group).map((d) => isi(d[k]).trim()).filter(Boolean));
  return [k, nilai.size === 1 ? [...nilai][0] : ''];
}));

const kelasInput = (salah) => `w-full h-12 px-3.5 rounded-xl border bg-white dark:bg-gray-800 text-base font-semibold text-gray-900 dark:text-white placeholder:text-gray-500 dark:placeholder:text-gray-400 placeholder:font-medium outline-none focus:ring-2 focus:ring-dongker-500 ${salah ? 'border-alfa-600 dark:border-alfa-400' : 'border-gray-300 dark:border-gray-600'}`;

function Kolom({ id, label, wajib, info, pesan, jenis = 'peringatan', children }) {
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-2 mb-1.5">
        <label htmlFor={id} className="text-[13px] font-bold text-gray-700 dark:text-gray-200">{label}{wajib && <span className="font-medium text-gray-500 dark:text-gray-400"> (wajib)</span>}</label>
        {info}
      </div>
      {children}
      {pesan && (
        <p id={`${id}-pesan`} className={`mt-1.5 flex items-start gap-1.5 text-[13px] font-semibold ${jenis === 'galat' ? 'text-alfa-700 dark:text-alfa-300' : 'text-sakit-700 dark:text-sakit-300'}`}>
          <CircleAlert size={15} className="shrink-0 mt-0.5" /> <span>{pesan}</span>
        </p>
      )}
    </div>
  );
}

/** NIK / No. KK: hanya angka, dengan hitungan digit supaya angka yang kurang langsung terlihat. */
function KolomDigit({ id, label, nilai, onUbah, pesan }) {
  const n = digit(nilai).length;
  const pesanDigit = n > 0 && n !== 16 ? (n < 16 ? `Kurang ${16 - n} digit.` : `Lebih ${n - 16} digit.`) : '';
  return (
    <Kolom id={id} label={label} pesan={pesan || pesanDigit}
      info={<span className={`font-num font-semibold text-[15px] tabular-nums ${n === 16 ? 'text-hadir-700 dark:text-hadir-400' : 'text-gray-500 dark:text-gray-400'}`}>{n}/16</span>}>
      <input id={id} type="text" inputMode="numeric" autoComplete="off" value={nilai} onChange={(e) => onUbah(digit(e.target.value))}
        aria-describedby={pesan || pesanDigit ? `${id}-pesan` : undefined} placeholder="16 digit" className={`${kelasInput(false)} tabular-nums`} />
    </Kolom>
  );
}

const Judul = ({ children }) => <h4 className="text-[15px] font-extrabold text-gray-900 dark:text-white mb-3">{children}</h4>;

/**
 * Formulir Tambah / Ubah KPM.
 * HP: lembar penuh dari bawah. Laptop: dialog.
 * Isian yang meragukan (digit kurang, NIK ganda, nama kelompok mirip) ditunjukkan di
 * kolomnya, lalu tombol simpan berubah menjadi "Tetap simpan" untuk memastikan.
 * @param onSave (item) => Promise<bool>  false = gagal, isian tetap terbuka
 * @param onScan (file) => Promise<object|null>  hasil baca KTP/KK
 * @param onHapus () => void  meminta konfirmasi hapus; hanya untuk KPM yang sudah ada
 */
export default function KpmFormDialog({ item, isNew, data, onSave, onScan, onClose, onSelesai, onHapus }) {
  const [form, setForm] = useState(() => ({ ...item, group: item.group || (isNew ? '' : 'Umum'), nik: isi(item.nik), noKK: isi(item.noKK), address: isi(item.address), components: item.components || {}, ...Object.fromEntries(WILAYAH.map(([k]) => [k, isi(item[k])])) }));
  const groups = useMemo(() => [...new Set(data.map((d) => d.group).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [data]);
  const [ketikKelompok, setKetikKelompok] = useState(() => groups.length === 0);
  const [wilayahOtomatis, setWilayahOtomatis] = useState(!!isNew);
  const [dicoba, setDicoba] = useState(false);          // sudah menekan simpan sekali
  const [disetujui, setDisetujui] = useState('');       // peringatan yang sudah dilihat
  const [berubah, setBerubah] = useState(false);
  const [mauTutup, setMauTutup] = useState(false);
  const [proses, setProses] = useState('');             // '' | 'simpan' | 'lagi'
  const [lambat, setLambat] = useState(false);
  const [memindai, setMemindai] = useState(false);
  const [tersimpan, setTersimpan] = useState([]);       // nama yang masuk lewat "tambah lagi"
  const dialogRef = useRef(null);
  const badanRef = useRef(null);
  const namaRef = useRef(null);
  const fotoRef = useRef(null);
  const asalFokus = useRef(null);

  const usulan = useMemo(() => wilayahKelompok(data, form.group), [data, form.group]);
  const nilai = wilayahOtomatis ? { ...form, ...usulan } : form;
  const adaUsulan = wilayahOtomatis && Object.values(usulan).some(Boolean);

  const ubah = (perubahan) => { setForm((p) => ({ ...p, ...perubahan })); setBerubah(true); setMauTutup(false); };
  const ubahWilayah = (k, v) => { ubah({ ...(wilayahOtomatis ? usulan : {}), [k]: v }); setWilayahOtomatis(false); };
  const ubahKomponen = (k, d) => ubah({ components: { ...form.components, [k]: Math.max(0, (form.components[k] || 0) + d) } });

  // ---------- Pemeriksaan ----------
  const nama = (form.name || '').trim();
  const kelompok = normGroupName(form.group);
  const kembar = digit(form.nik).length === 16 ? data.find((k) => k.id !== form.id && digit(k.nik) === digit(form.nik)) : null;
  const mirip = ketikKelompok && kelompok && !groups.includes(kelompok)
    ? findSimilarGroups([...groups, kelompok]).find((p) => p.includes(kelompok))?.find((g) => g !== kelompok) : null;
  const ragu = [];
  if (form.nik && digit(form.nik).length !== 16) ragu.push('NIK belum 16 digit');
  if (form.noKK && digit(form.noKK).length !== 16) ragu.push('No. KK belum 16 digit');
  if (kembar) ragu.push('NIK sudah dipakai KPM lain');
  if (mirip) ragu.push(`nama kelompok mirip ${mirip}`);
  const kunciRagu = ragu.length ? `${ragu.join(', ')}|${form.nik}|${form.noKK}|${kelompok}` : '';
  const perluPastikan = !!kunciRagu && disetujui === kunciRagu;

  // ---------- Dialog: fokus, Escape, Tab ----------
  useEffect(() => {
    asalFokus.current = document.activeElement;
    // Di HP keyboard tidak langsung dibuka supaya tombol foto KTP tetap terlihat.
    if (isNew && window.matchMedia('(pointer: fine)').matches) namaRef.current?.focus();
    else dialogRef.current?.focus();
    return () => asalFokus.current?.focus?.();
  }, [isNew]);

  const tutup = () => { if (berubah && !proses) setMauTutup(true); else onClose(); };
  const tekanTombol = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); tutup(); return; }
    if (e.key !== 'Tab') return;
    const fokus = [...dialogRef.current.querySelectorAll('button:not(:disabled), input:not(:disabled):not([type=file]), select')];
    const [awal, akhir] = [fokus[0], fokus[fokus.length - 1]];
    if (e.shiftKey && (document.activeElement === awal || document.activeElement === dialogRef.current)) { e.preventDefault(); akhir.focus(); }
    else if (!e.shiftKey && document.activeElement === akhir) { e.preventDefault(); awal.focus(); }
  };

  const pindai = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setMemindai(true);
    const hasil = await onScan(file);
    setMemindai(false);
    if (!hasil) return;
    // Hanya mengisi kolom yang masih kosong; ketikan pengguna tidak ditimpa.
    setForm((p) => {
      const f = { ...p };
      for (const k of ['name', 'nik', 'noKK', 'address', ...WILAYAH.map(([w]) => w)]) {
        if (hasil[k] && !String(f[k] || '').trim()) f[k] = String(hasil[k]).trim();
      }
      if (wilayahOtomatis) for (const [k] of WILAYAH) if (!f[k]) f[k] = usulan[k];
      return f;
    });
    setWilayahOtomatis(false);
    setBerubah(true);
  };

  const simpan = async (lagi) => {
    if (proses) return;
    setMauTutup(false);
    setDicoba(true);
    if (!nama || !kelompok) {
      const tujuan = !nama ? namaRef.current : dialogRef.current.querySelector('#kpm-kelompok');
      tujuan?.focus();
      return;
    }
    if (kunciRagu && disetujui !== kunciRagu) { setDisetujui(kunciRagu); return; }
    setProses(lagi ? 'lagi' : 'simpan');
    const jeda = setTimeout(() => setLambat(true), 6000);
    const hasil = { ...nilai, name: nama, group: kelompok };
    // Data import memakai "-" untuk kolom kosong; pertahankan bila tidak diisi.
    for (const k of ['nik', 'noKK', 'address', ...WILAYAH.map(([w]) => w)]) if (!hasil[k] && item[k] === '-') hasil[k] = '-';
    const ok = await onSave(hasil);
    clearTimeout(jeda);
    setLambat(false);
    setProses('');
    if (ok === false) return;
    if (!lagi) { onSelesai(nama, tersimpan.length + 1); return; }
    // Kelompok & wilayah dipertahankan: anggota berikutnya biasanya dari tempat yang sama.
    setTersimpan((p) => [...p, nama]);
    setForm((p) => ({ ...p, id: Date.now(), group: kelompok, name: '', nik: '', noKK: '', address: '', bpnt: false, components: {} }));
    setKetikKelompok(false);
    setDicoba(false); setDisetujui(''); setBerubah(false);
    badanRef.current?.scrollTo({ top: 0 });
    namaRef.current?.focus();
  };

  const tblNetral = 'h-12 px-4 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-800 dark:text-gray-100 font-bold text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition disabled:opacity-50 flex items-center justify-center gap-2';
  const tblUtama = 'h-12 px-5 rounded-xl bg-dongker-600 hover:bg-dongker-700 text-white dark:bg-dongker-300 dark:text-dongker-950 dark:hover:bg-dongker-200 font-bold text-sm transition disabled:opacity-60 flex items-center justify-center gap-2';

  return (
    <div className="fixed inset-0 z-[60] bg-black/60 flex items-end sm:items-center justify-center sm:p-6 animate-in fade-in duration-200">
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="kpm-judul" onKeyDown={tekanTombol}
        className="w-full sm:max-w-[640px] h-[94dvh] sm:h-auto sm:max-h-[90dvh] bg-white dark:bg-gray-900 rounded-t-[20px] sm:rounded-[20px] shadow-2xl flex flex-col overflow-hidden outline-none">
        <header className="shrink-0 flex items-center gap-3 pl-5 sm:pl-6 pr-3 sm:pr-4 py-3 border-b border-gray-200 dark:border-gray-700">
          <div className="flex-1 min-w-0">
            <h3 id="kpm-judul" className="truncate text-lg font-extrabold text-gray-900 dark:text-white">{isNew ? 'Tambah KPM' : 'Ubah data KPM'}</h3>
            {!isNew && <p className="truncate text-[13px] font-medium text-gray-600 dark:text-gray-400">{namaRapi(item.name)}</p>}
          </div>
          <button type="button" onClick={tutup} aria-label="Tutup" className="w-11 h-11 rounded-xl flex items-center justify-center text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition"><X size={20} /></button>
        </header>

        <form id="kpm-form" noValidate onSubmit={(e) => { e.preventDefault(); simpan(false); }} className="flex-1 min-h-0 flex flex-col">
          <div ref={badanRef} className="flex-1 min-h-0 overflow-y-auto custom-scrollbar px-5 sm:px-6 py-5 space-y-7">
            <div role="status" className={tersimpan.length ? '-mb-2' : 'sr-only'}>
              {tersimpan.length > 0 && (
                <p className="flex items-start gap-2 rounded-xl bg-hadir-50 dark:bg-hadir-900/40 px-3.5 py-3 text-[13px] font-semibold text-hadir-800 dark:text-hadir-200">
                  <CircleCheck size={16} className="shrink-0 mt-0.5" /> <span className="min-w-0 break-words">{tersimpan[tersimpan.length - 1]} tersimpan.{tersimpan.length > 1 && ` Total ${tersimpan.length} KPM baru.`} Isi KPM berikutnya.</span>
                </p>
              )}
            </div>

            <section className={`space-y-4 ${tersimpan.length ? '' : '!mt-0'}`}>
              <div>
                <input ref={fotoRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={pindai} />
                <button type="button" onClick={() => fotoRef.current?.click()} disabled={memindai} className={`${tblNetral} w-full sm:w-auto`}>
                  {memindai ? <><Loader2 size={17} className="animate-spin" /> Membaca foto…</> : <><ScanLine size={17} /> Isi dari foto KTP atau KK</>}
                </button>
                <p className="mt-1.5 text-[13px] text-gray-600 dark:text-gray-300">Foto dibaca oleh layanan AI. Periksa hasilnya sebelum disimpan.</p>
              </div>

              <Kolom id="kpm-nama" label="Nama lengkap" wajib jenis="galat" pesan={dicoba && !nama ? 'Isi nama KPM sesuai KTP.' : ''}>
                <input ref={namaRef} id="kpm-nama" type="text" autoComplete="off" value={form.name || ''} onChange={(e) => ubah({ name: e.target.value })}
                  aria-invalid={dicoba && !nama} aria-describedby={dicoba && !nama ? 'kpm-nama-pesan' : undefined} className={kelasInput(dicoba && !nama)} />
              </Kolom>

              <Kolom id="kpm-kelompok" label={ketikKelompok ? 'Nama kelompok baru' : 'Kelompok'} wajib jenis={dicoba && !kelompok ? 'galat' : 'peringatan'}
                info={ketikKelompok && groups.length > 0 && <button type="button" onClick={() => { setKetikKelompok(false); ubah({ group: groups.includes(item.group) ? item.group : '' }); }} className="text-[13px] font-bold text-dongker-600 dark:text-dongker-300 underline underline-offset-2">Pilih dari daftar</button>}
                pesan={dicoba && !kelompok ? (ketikKelompok ? 'Isi nama kelompoknya.' : 'Pilih kelompok KPM ini.') : mirip ? <>Mirip dengan {mirip}. <button type="button" onClick={() => { setKetikKelompok(false); ubah({ group: mirip }); }} className="underline underline-offset-2 font-bold">Pakai {mirip}</button></> : ''}>
                {ketikKelompok ? (
                  <input id="kpm-kelompok" type="text" autoComplete="off" autoFocus={groups.length > 0} maxLength={60} value={form.group || ''} onChange={(e) => ubah({ group: e.target.value })}
                    aria-invalid={dicoba && !kelompok} aria-describedby={mirip || (dicoba && !kelompok) ? 'kpm-kelompok-pesan' : undefined} placeholder="Contoh: PUNDONG 1" className={kelasInput(dicoba && !kelompok)} />
                ) : (
                  <div className="relative">
                    <select id="kpm-kelompok" value={form.group || ''} aria-invalid={dicoba && !kelompok} aria-describedby={dicoba && !kelompok ? 'kpm-kelompok-pesan' : undefined}
                      onChange={(e) => { if (e.target.value === KELOMPOK_BARU) { setKetikKelompok(true); ubah({ group: '' }); } else ubah({ group: e.target.value }); }}
                      className={`${kelasInput(dicoba && !kelompok)} appearance-none pr-10 truncate`}>
                      <option value="" disabled>Pilih kelompok</option>
                      {[...new Set([...groups, ...(form.group ? [form.group] : [])])].map((g) => <option key={g} value={g}>{g}</option>)}
                      <option value={KELOMPOK_BARU}>+ Buat kelompok baru</option>
                    </select>
                    <ChevronDown size={18} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400 pointer-events-none" />
                  </div>
                )}
              </Kolom>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <KolomDigit id="kpm-nik" label="NIK" nilai={form.nik} onUbah={(v) => ubah({ nik: v })} pesan={kembar ? `Sudah dipakai ${kembar.name} (${kembar.group || 'Umum'}).` : ''} />
                <KolomDigit id="kpm-kk" label="No. KK" nilai={form.noKK} onUbah={(v) => ubah({ noKK: v })} />
              </div>
            </section>

            <section>
              <Judul>Bantuan yang diterima</Judul>
              <div className="grid grid-cols-1 sm:grid-cols-2 sm:gap-x-8">
                {Object.entries(COMPONENT_LABELS).map(([k, label]) => {
                  const n = form.components[k] || 0;
                  return (
                    <div key={k} className="flex items-center gap-2 min-h-[52px] border-b border-gray-200 dark:border-gray-700">
                      <span className={`flex-1 min-w-0 text-sm ${n ? 'font-bold text-gray-900 dark:text-white' : 'font-medium text-gray-700 dark:text-gray-300'}`}>{label}</span>
                      <button type="button" onClick={() => ubahKomponen(k, -1)} disabled={!n} aria-label={`Kurangi ${label}`} className="w-11 h-11 rounded-xl flex items-center justify-center text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30 transition"><Minus size={17} /></button>
                      <span aria-live="polite" className={`w-5 text-center font-num font-bold text-xl tabular-nums ${n ? 'text-dongker-600 dark:text-dongker-300' : 'text-gray-500 dark:text-gray-400'}`}>{n}</span>
                      <button type="button" onClick={() => ubahKomponen(k, 1)} aria-label={`Tambah ${label}`} className="w-11 h-11 rounded-xl flex items-center justify-center text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition"><Plus size={17} /></button>
                    </div>
                  );
                })}
                <label className="flex items-center gap-2 min-h-[52px] border-b border-gray-200 dark:border-gray-700 cursor-pointer">
                  <span className={`flex-1 text-sm ${form.bpnt ? 'font-bold text-gray-900 dark:text-white' : 'font-medium text-gray-700 dark:text-gray-300'}`}>Penerima BPNT</span>
                  <input type="checkbox" checked={!!form.bpnt} onChange={(e) => ubah({ bpnt: e.target.checked })} className="w-[22px] h-[22px] mr-[11px] accent-dongker-600 dark:accent-dongker-300" />
                </label>
              </div>
            </section>

            <section>
              <Judul>Alamat</Judul>
              <div className="space-y-4">
                <Kolom id="kpm-alamat" label="Dusun, RT/RW, atau jalan">
                  <input id="kpm-alamat" type="text" autoComplete="off" value={form.address} onChange={(e) => ubah({ address: e.target.value })} className={kelasInput(false)} />
                </Kolom>
                <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-4">
                  {WILAYAH.map(([k, label]) => (
                    <Kolom key={k} id={`kpm-${k}`} label={label}>
                      <input id={`kpm-${k}`} type="text" autoComplete="off" value={nilai[k] || ''} onChange={(e) => ubahWilayah(k, e.target.value)} className={kelasInput(false)} />
                    </Kolom>
                  ))}
                </div>
                {adaUsulan && <p className="text-[13px] text-gray-600 dark:text-gray-300">Wilayah diisi mengikuti anggota lain di {form.group}. Ubah bila berbeda.</p>}
              </div>
            </section>

            {!isNew && onHapus && (
              <div className="pt-3.5 border-t border-gray-200 dark:border-gray-700">
                <button type="button" onClick={onHapus} disabled={!!proses} className="h-11 px-3 -ml-3 rounded-xl flex items-center gap-2 text-sm font-bold text-alfa-600 dark:text-alfa-400 hover:bg-alfa-50 dark:hover:bg-alfa-950 transition disabled:opacity-50"><Trash2 size={18} /> Hapus data KPM ini</button>
              </div>
            )}
          </div>

          <footer className="shrink-0 px-5 sm:px-6 pt-3 pb-[max(env(safe-area-inset-bottom),16px)] border-t border-gray-200 dark:border-gray-700">
            {mauTutup ? (
              <div role="alert" className="flex flex-col sm:flex-row sm:items-center gap-3">
                <p className="flex-1 text-sm font-semibold text-gray-900 dark:text-white">Isian belum disimpan. Buang isian ini?</p>
                <div className="flex gap-2.5">
                  <button type="button" onClick={onClose} className="h-12 px-4 rounded-xl border border-alfa-600 dark:border-alfa-400 text-alfa-700 dark:text-alfa-300 font-bold text-sm hover:bg-alfa-50 dark:hover:bg-alfa-950 transition flex-1 sm:flex-none">Buang isian</button>
                  <button type="button" autoFocus onClick={() => setMauTutup(false)} className={`${tblUtama} flex-1 sm:flex-none`}>Lanjut mengisi</button>
                </div>
              </div>
            ) : (
              <>
                {(perluPastikan || lambat) && (
                  <p role="alert" className="mb-3 flex items-start gap-2 text-[13px] font-semibold text-sakit-700 dark:text-sakit-300">
                    <CircleAlert size={16} className="shrink-0 mt-0.5" />
                    <span>{lambat ? 'Koneksi lambat, data masih dikirim. Jangan tutup aplikasi dulu.' : `Periksa lagi: ${ragu.join(', ')}. Kalau memang benar, tekan Tetap simpan.`}</span>
                  </p>
                )}
                <div className="flex flex-wrap gap-2 sm:gap-2.5 sm:justify-end">
                  {isNew && (
                    <button type="button" onClick={() => simpan(true)} disabled={!!proses} className={`${tblNetral} flex-1 sm:flex-none !px-3 sm:!px-4 whitespace-nowrap`}>
                      {proses === 'lagi' && <Loader2 size={16} className="animate-spin" />} Simpan &amp; tambah lagi
                    </button>
                  )}
                  <button type="submit" disabled={!!proses} className={`${tblUtama} grow sm:grow-0 !px-4 sm:!px-5 sm:min-w-[140px]`}>
                    {proses === 'simpan' ? <Loader2 size={16} className="animate-spin" /> : <Check size={17} className="hidden sm:block" />} {proses === 'simpan' ? 'Menyimpan…' : perluPastikan ? 'Tetap simpan' : 'Simpan'}
                  </button>
                </div>
              </>
            )}
          </footer>
        </form>
      </div>
    </div>
  );
}
