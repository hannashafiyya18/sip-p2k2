import React from 'react';
import {
  MagnifyingGlassIcon, XIcon, CaretDownIcon, NotebookIcon, PencilSimpleIcon, PencilSimpleLineIcon, TrashIcon,
} from '@phosphor-icons/react';
import { namaRapi } from '../../utils/helpers';
import { useLayarLebar } from '../../hooks/useMedia';
import BarisCatatan from '../ui/BarisCatatan';
import DateBlock from '../ui/DateBlock';
import IsiCatatan from '../ui/IsiCatatan';
import LembarBawah from '../ui/LembarBawah';
import PilihKpm from '../ui/PilihKpm';

const HARI = ['MIN', 'SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB'];
const UTAMA = 'bg-dongker-600 hover:bg-dongker-700 text-white dark:bg-dongker-300 dark:text-dongker-950 dark:hover:bg-dongker-200 font-bold transition active:scale-[0.98] disabled:bg-gray-100 disabled:text-gray-600 dark:disabled:bg-gray-800 dark:disabled:text-gray-400 disabled:cursor-not-allowed disabled:active:scale-100';
const HAPUS = 'font-bold text-sm text-alfa-600 hover:bg-alfa-50 dark:text-alfa-400 dark:hover:bg-alfa-950 flex items-center justify-center gap-2 transition active:scale-[0.98]';
const KOTAK = 'block w-full resize-none rounded-[14px] border-2 border-gray-300 dark:border-gray-700 bg-transparent p-4 text-base font-medium leading-relaxed outline-none focus:border-dongker-500 dark:focus:border-dongker-300 placeholder:text-gray-600 dark:placeholder:text-gray-400 disabled:bg-gray-50 dark:disabled:bg-gray-800/40 transition-colors';

// Kunci hari lokal (YYYY-M-D) untuk mengelompokkan catatan per tanggal.
const kunciHari = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const formatBulan = (d) => d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
const alamat = (item) => [item.group, item.address].filter(Boolean).join(' · ');

const kelompokkanHari = (items) => {
  const kini = new Date();
  const kemarin = new Date(kini.getFullYear(), kini.getMonth(), kini.getDate() - 1);
  const map = new Map();
  for (const item of items) {
    const d = item.noteUpdatedAt ? new Date(item.noteUpdatedAt) : null;
    const key = d ? kunciHari(d) : 'tanpa';
    if (!map.has(key)) {
      const dekat = !d ? null : key === kunciHari(kini) ? 'Hari ini' : key === kunciHari(kemarin) ? 'Kemarin' : null;
      map.set(key, { key, d, dekat, items: [] });
    }
    map.get(key).items.push(item);
  }
  return [...map.values()];
};

// Jurnal: catatan pendamping per hari. Laptop (xl ke atas): daftar + panel baca/ubah di kanan.
// HP & tablet: satu daftar penuh; membaca, mengubah, dan menulis dibuka sebagai lembar bawah.
// `kerja` (catatan yang sedang ditulis) disimpan di App supaya tidak hilang saat pindah halaman:
//   null | { mode: 'pilih' } | { mode: 'isi', id, awal, teks }
export default function JurnalTab({
  menu, peringatan, isCompact, data, filteredJurnalData, selectedGroupJurnal, setSelectedGroupJurnal, setShowGroupFilter,
  kerja, setKerja, simpanCatatan, deleteNote, showConfirm, closeModal,
}) {
  const lebar = useLayarLebar();
  const [cari, setCari] = React.useState('');
  const [idBuka, setIdBuka] = React.useState(null);

  const catatan = React.useMemo(() => {
    const k = cari.trim().toLowerCase();
    return filteredJurnalData
      .filter(i => !k || String(i.name || '').toLowerCase().includes(k) || i.note.toLowerCase().includes(k))
      .sort((a, b) => (b.noteUpdatedAt || 0) - (a.noteUpdatedAt || 0));
  }, [filteredJurnalData, cari]);
  const hariList = kelompokkanHari(catatan);

  const terbuka = catatan.find(i => i.id === idBuka) || (lebar ? catatan[0] : null) || null;
  const kpmDitulis = kerja?.mode === 'isi' ? data.find(i => i.id === kerja.id) : null;
  const memilih = kerja?.mode === 'pilih';
  const berubah = !!kpmDitulis && kerja.teks.trim() !== kerja.awal.trim();
  const bisaSimpan = berubah && kerja.teks.trim() !== '';
  const judulTulis = kerja?.awal ? 'Ubah catatan' : 'Tulis catatan';

  // Tulisan yang belum disimpan tidak boleh hilang karena salah ketuk.
  const jaga = (fn) => () => {
    if (!berubah) { fn(); return; }
    showConfirm('Buang tulisan ini?', `Perubahan catatan ${namaRapi(kpmDitulis.name)} belum disimpan.`, () => { closeModal(); fn(); });
  };
  const batal = jaga(() => setKerja(null));
  const buka = (id) => jaga(() => { setKerja(null); setIdBuka(id); })();
  const tulis = jaga(() => { setIdBuka(null); setKerja({ mode: 'pilih' }); });
  const isi = (item) => { const awal = item.note?.trim() ? item.note : ''; setIdBuka(null); setKerja({ mode: 'isi', id: item.id, awal, teks: awal }); };
  const simpan = () => {
    const draf = kerja;
    setKerja(null);
    // Pastikan catatan yang baru disimpan terlihat di daftar.
    setCari('');
    if (selectedGroupJurnal !== 'Semua Kelompok' && kpmDitulis.group !== selectedGroupJurnal) setSelectedGroupJurnal('Semua Kelompok');
    if (lebar) setIdBuka(draf.id);
    simpanCatatan(draf);
  };
  const hapus = (item) => { setIdBuka(null); deleteNote(item); };

  const kotakCari = (
    <label className={`flex-1 min-w-0 flex items-center gap-2.5 px-3.5 text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 focus-within:ring-2 focus-within:ring-dongker-500 transition-shadow ${lebar ? 'h-11 rounded-[11px]' : 'h-[50px] rounded-[14px]'}`}>
      <MagnifyingGlassIcon size={20} className="shrink-0" />
      <input type="search" inputMode="search" aria-label="Cari nama KPM atau isi catatan" placeholder={lebar ? 'Cari nama atau isi catatan' : 'Cari catatan'} value={cari} onChange={e => setCari(e.target.value)}
        className="flex-1 min-w-0 bg-transparent border-none outline-none text-base xl:text-sm font-medium text-gray-900 dark:text-white placeholder:text-gray-600 dark:placeholder:text-gray-400 [&::-webkit-search-cancel-button]:hidden" />
      {cari && (
        <>
          <span className="shrink-0 text-[13px] font-semibold tabular-nums">{catatan.length} hasil</span>
          <button type="button" onClick={() => setCari('')} aria-label="Hapus pencarian" className="shrink-0 w-9 h-9 -mr-2 rounded-lg flex items-center justify-center hover:text-gray-900 dark:hover:text-white"><XIcon size={16} weight="bold" /></button>
        </>
      )}
    </label>
  );

  const semuaKelompok = selectedGroupJurnal === 'Semua Kelompok';
  const kosong = (
    <div className="flex-1 flex flex-col items-center justify-center px-9 py-20 text-center">
      {cari ? <MagnifyingGlassIcon size={44} className="text-dongker-500 dark:text-dongker-300" /> : <NotebookIcon size={44} className="text-dongker-500 dark:text-dongker-300" />}
      <h2 className="mt-2.5 text-xl font-extrabold tracking-tight text-gray-900 dark:text-white">{cari ? 'Tidak ada hasil' : semuaKelompok ? 'Belum ada catatan' : 'Belum ada catatan di kelompok ini'}</h2>
      <p className="mt-2 max-w-[34ch] break-words text-[15px] font-medium leading-normal text-gray-600 dark:text-gray-400">{cari ? `Tidak ditemukan catatan dengan kata kunci "${cari}".` : 'Catat perkembangan KPM atau hal yang perlu ditindaklanjuti.'}</p>
      {!cari && <button type="button" onClick={tulis} className={`mt-5 h-[50px] px-5 rounded-[14px] text-[15px] flex items-center gap-2 ${UTAMA}`}><PencilSimpleLineIcon size={20} />Tulis catatan</button>}
    </div>
  );

  const kotakTulis = (kelas) => (
    <textarea key={kerja.id} autoFocus value={kerja.teks} onChange={e => setKerja({ ...kerja, teks: e.target.value })}
      onFocus={e => { const n = e.target.value.length; e.target.setSelectionRange(n, n); }}
      aria-label={`Catatan untuk ${namaRapi(kpmDitulis.name)}`} placeholder="Tulis perkembangan atau tindak lanjutnya di sini." className={`${KOTAK} ${kelas}`} />
  );

  if (lebar) {
    const mode = kpmDitulis ? 'isi' : memilih ? 'pilih' : 'baca';
    return (
      <div className="h-dvh flex animate-in fade-in duration-300">
        <div className="flex-1 min-w-0 flex flex-col px-6 pt-6">
          {peringatan && <div className="mb-4">{peringatan}</div>}
          <div className="flex items-center gap-2.5">
            <div className="flex-1 min-w-0">
              <h1 className="text-[26px] font-extrabold tracking-tight leading-tight text-gray-900 dark:text-white">Jurnal</h1>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mt-0.5">{filteredJurnalData.length} catatan pendamping</p>
            </div>
            <button type="button" onClick={tulis} className="shrink-0 h-11 px-4 rounded-xl bg-dongker-100 hover:bg-dongker-200 text-dongker-600 dark:bg-gray-800 dark:hover:bg-gray-700 dark:text-dongker-200 font-bold text-sm flex items-center gap-2 transition active:scale-[0.98]"><PencilSimpleLineIcon size={20} />Tulis catatan</button>
          </div>
          <section aria-label="Daftar catatan" className="mt-5 flex-1 min-h-0 flex flex-col rounded-t-2xl border border-b-0 border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
            <div className="shrink-0 flex items-center gap-2.5 p-3 border-b border-gray-200 dark:border-gray-800">
              {kotakCari}
              <button type="button" onClick={() => setShowGroupFilter(true)} aria-label={`Ganti kelompok, sekarang ${selectedGroupJurnal}`} className="shrink-0 max-w-[45%] h-11 px-3.5 rounded-[11px] border border-gray-300 dark:border-gray-700 text-sm font-bold text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center gap-2 transition">
                <span className="truncate">{selectedGroupJurnal}</span><CaretDownIcon size={14} weight="bold" className="shrink-0 text-gray-500" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar flex flex-col">
              {catatan.length === 0 && kosong}
              {hariList.map(({ key, d, dekat, items }, i) => {
                const lalu = hariList[i - 1];
                const bulan = d ? formatBulan(d) : 'Tanpa tanggal';
                const bulanBaru = !lalu || (lalu.d ? formatBulan(lalu.d) : 'Tanpa tanggal') !== bulan;
                return (
                  <section key={key} aria-label={d ? d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : bulan} className={i ? 'border-t border-gray-100 dark:border-gray-800' : ''}>
                    {bulanBaru && <h2 className="px-6 pt-4 text-sm font-bold text-gray-600 dark:text-gray-400">{bulan}</h2>}
                    <div className="flex gap-3 pl-6 pr-4 py-4">
                      <div className="w-[60px] shrink-0 pt-2.5 flex flex-col items-center gap-1.5">
                        {d && <DateBlock day={String(d.getDate()).padStart(2, '0')} label={HARI[d.getDay()]} />}
                        {dekat && <span className="text-xs font-semibold text-gray-600 dark:text-gray-400">{dekat}</span>}
                      </div>
                      <div className="flex-1 min-w-0 space-y-0.5">
                        {items.map(item => <BarisCatatan key={item.id} item={item} lebar isCompact={isCompact} terpilih={mode === 'baca' ? terbuka?.id === item.id : kpmDitulis?.id === item.id} onBuka={() => buka(item.id)} />)}
                      </div>
                    </div>
                  </section>
                );
              })}
            </div>
          </section>
        </div>

        <aside aria-label={mode === 'baca' ? 'Isi catatan' : judulTulis} className="w-[348px] min-[1440px]:w-[400px] shrink-0 h-full flex flex-col bg-white dark:bg-gray-900 border-l border-gray-200 dark:border-gray-800 text-gray-900 dark:text-white">
          {mode !== 'baca' ? (
            <div key={mode} className="flex-1 min-h-0 flex flex-col animate-in fade-in duration-200" onKeyDown={e => { if (e.key === 'Escape') batal(); }}>
              <div className="shrink-0 px-7 pt-5 pb-3 flex items-center justify-between gap-3">
                <h2 className="text-lg font-extrabold tracking-tight">{judulTulis}</h2>
                <button type="button" onClick={batal} aria-label="Tutup" className="w-11 h-11 -mr-2.5 rounded-xl flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition"><XIcon size={20} /></button>
              </div>
              <div className="flex-1 min-h-0 flex flex-col px-7 pb-5">
                {mode === 'isi' ? (
                  <>
                    <h3 className="break-words text-base font-extrabold leading-snug">{namaRapi(kpmDitulis.name)}</h3>
                    <p className="mt-1 mb-4 text-sm font-medium text-gray-600 dark:text-gray-400">{alamat(kpmDitulis)}</p>
                    {kotakTulis('flex-1 min-h-0 max-h-[420px]')}
                  </>
                ) : (
                  <>
                    <PilihKpm data={data} onPilih={isi} className="flex-1" />
                    <p className="shrink-0 mt-4 mb-2 text-sm font-bold">Catatan</p>
                    <textarea disabled aria-label="Catatan" placeholder="Pilih KPM dulu, lalu tulis perkembangan atau tindak lanjutnya di sini." className={`shrink-0 h-32 ${KOTAK}`} />
                  </>
                )}
              </div>
              <div className="shrink-0 px-7 py-5 border-t border-gray-200 dark:border-gray-800 grid grid-cols-2 gap-2.5">
                <button type="button" onClick={batal} className="h-12 rounded-xl border border-gray-300 dark:border-gray-700 text-[15px] font-bold hover:bg-gray-50 dark:hover:bg-gray-800 transition active:scale-[0.98]">Batal</button>
                <button type="button" onClick={simpan} disabled={!bisaSimpan} className={`h-12 rounded-xl text-[15px] ${UTAMA}`}>Simpan</button>
              </div>
            </div>
          ) : terbuka ? (
            <div key={terbuka.id} className="flex-1 min-h-0 flex flex-col animate-in fade-in duration-200">
              <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar px-7 pt-7 pb-5">
                <h2 className="break-words text-xl font-extrabold tracking-tight leading-snug">{namaRapi(terbuka.name)}</h2>
                <p className="mt-1 mb-5 text-sm font-medium text-gray-600 dark:text-gray-400">{alamat(terbuka)}</p>
                <IsiCatatan item={terbuka} />
              </div>
              <div className="shrink-0 px-7 pt-5 pb-4 border-t border-gray-200 dark:border-gray-800">
                <button type="button" onClick={() => isi(terbuka)} className={`w-full h-12 rounded-xl text-[15px] flex items-center justify-center gap-2 ${UTAMA}`}><PencilSimpleIcon size={20} />Ubah catatan</button>
                <button type="button" onClick={() => hapus(terbuka)} className={`mt-1.5 w-full h-11 rounded-xl ${HAPUS}`}><TrashIcon size={20} />Hapus catatan</button>
              </div>
            </div>
          ) : (
            <p className="m-auto max-w-[26ch] text-center text-sm font-medium text-gray-600 dark:text-gray-400">Isi catatan yang dipilih tampil di sini.</p>
          )}
        </aside>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100dvh-96px)] flex flex-col bg-white dark:bg-gray-950 animate-in fade-in duration-300">
      <header className="shrink-0 h-[92px] pl-5 pr-2 flex items-center gap-3.5 bg-dongker-600 dark:bg-dongker-800 text-white">
        <div className="flex-1 min-w-0">
          <h1 className="text-[22px] font-extrabold tracking-tight leading-7">Jurnal</h1>
          <button type="button" onClick={() => setShowGroupFilter(true)} aria-label={`Ganti kelompok, sekarang ${selectedGroupJurnal}`} className="max-w-full h-11 -mb-3 pt-1 flex items-start gap-1.5 text-left focus-visible:outline-white text-[13px] font-medium text-dongker-200">
            <span className="truncate">{selectedGroupJurnal}</span>
            {filteredJurnalData.length > 0 && <span className="shrink-0 tabular-nums">· {filteredJurnalData.length} catatan</span>}
            <CaretDownIcon size={12} weight="bold" className="shrink-0 mt-1" />
          </button>
        </div>
        {menu}
      </header>
      {peringatan && <div className="px-4 pt-4">{peringatan}</div>}

      {filteredJurnalData.length > 0 && (
        <div className="sticky top-0 z-30 flex gap-2.5 px-5 pt-4 pb-3.5 bg-white dark:bg-gray-950 border-b border-gray-200 dark:border-gray-800">
          {kotakCari}
          <button type="button" onClick={tulis} aria-label="Tulis catatan" className="shrink-0 h-[50px] px-4 rounded-[14px] bg-dongker-50 dark:bg-gray-800 text-dongker-600 dark:text-dongker-200 text-[15px] font-bold flex items-center gap-2 transition active:scale-[0.98]"><PencilSimpleLineIcon size={20} />Tulis</button>
        </div>
      )}
      {catatan.length === 0 && kosong}
      {hariList.map(({ key, d, dekat, items }, i) => (
        <section key={key} className={`pb-2.5 ${i ? 'pt-6 border-t border-gray-200 dark:border-gray-800' : 'pt-5'}`}>
          <h2 className="px-5 pb-1 flex items-center gap-3">
            {d && <span className="font-num font-bold text-[34px] leading-none tabular-nums text-dongker-600 dark:text-dongker-200">{String(d.getDate()).padStart(2, '0')}</span>}
            <span>
              <span className="block text-[15px] font-bold leading-tight text-gray-900 dark:text-white">{d ? dekat || d.toLocaleDateString('id-ID', { weekday: 'long' }) : 'Tanpa tanggal'}</span>
              {d && <span className="mt-0.5 block text-[13px] font-medium leading-tight text-gray-600 dark:text-gray-400">{dekat && `${d.toLocaleDateString('id-ID', { weekday: 'long' })}, `}{formatBulan(d)}</span>}
            </span>
          </h2>
          {items.map(item => <BarisCatatan key={item.id} item={item} isCompact={isCompact} onBuka={() => buka(item.id)} />)}
        </section>
      ))}

      {terbuka && !kerja && (
        <LembarBawah key="baca" judul={namaRapi(terbuka.name)} onTutup={() => setIdBuka(null)}
          kaki={(
            <>
              <button type="button" onClick={() => isi(terbuka)} className={`w-full h-[50px] rounded-[14px] text-base flex items-center justify-center gap-2 ${UTAMA}`}><PencilSimpleIcon size={20} />Ubah catatan</button>
              <button type="button" onClick={() => hapus(terbuka)} className={`mt-1 w-full h-12 rounded-[14px] ${HAPUS}`}><TrashIcon size={20} />Hapus catatan</button>
            </>
          )}>
          <p className="mb-4 text-sm font-medium leading-relaxed text-gray-600 dark:text-gray-400">{alamat(terbuka)}</p>
          <IsiCatatan item={terbuka} />
        </LembarBawah>
      )}
      {(memilih || kpmDitulis) && (
        <LembarBawah key="tulis" penuh judul={judulTulis} onTutup={batal}
          awal={<button type="button" onClick={batal} className="h-11 pr-3 text-[15px] font-semibold text-gray-700 dark:text-gray-200">Batal</button>}
          aksi={<button type="button" onClick={simpan} disabled={!bisaSimpan} className={`h-11 px-4 rounded-xl text-[15px] ${UTAMA}`}>Simpan</button>}>
          {memilih ? <PilihKpm data={data} onPilih={isi} className="h-full pt-2" /> : (
            <div className="h-full flex flex-col pt-2">
              <h3 className="break-words text-base font-bold leading-snug">{namaRapi(kpmDitulis.name)}</h3>
              <p className="mt-1 mb-3.5 text-[13px] font-medium leading-snug text-gray-600 dark:text-gray-400">{alamat(kpmDitulis)}</p>
              {kotakTulis('flex-1 min-h-[96px]')}
            </div>
          )}
        </LembarBawah>
      )}
    </div>
  );
}
