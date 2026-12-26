import React, { useEffect, useRef } from 'react';
import { CaretLeftIcon, CaretRightIcon, CheckCircleIcon, PlusIcon } from '@phosphor-icons/react';
import { NAMA_BULAN } from '../../utils/riwayat';

const AKTIF = 'bg-dongker-600 text-white dark:bg-dongker-300 dark:text-dongker-950 font-bold';
const BIASA = 'font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800';
const MAKS_CHIP = 3;

const kurang = (pb, total) => !!pb && !pb.belumWaktunya && pb.jumlah < total;
const keterangan = (nama, pb, total) => (!pb || pb.belumWaktunya ? nama : `${nama}, ${pb.jumlah} dari ${total} kelompok sudah diinput`);

/** Satu bulan. Titik kecil = masih ada kelompok yang belum diinput; bulan lengkap tanpa tanda. */
function TombolBulan({ i, bulan, setBulan, perBulan, total, className }) {
  const pb = perBulan[i];
  const aktif = bulan === i;
  return (
    <button type="button" data-bulan={i} onClick={() => setBulan(i)} aria-pressed={aktif} aria-label={keterangan(NAMA_BULAN[i], pb, total)} title={keterangan(NAMA_BULAN[i], pb, total)}
      className={`relative h-11 rounded-[10px] text-sm transition-colors ${aktif ? AKTIF : pb?.belumWaktunya ? 'font-semibold text-gray-500 dark:text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800' : BIASA} ${className}`}>
      {NAMA_BULAN[i].slice(0, 3)}
      {kurang(pb, total) && <span aria-hidden="true" className={`absolute left-1/2 -translate-x-1/2 bottom-[5px] w-[5px] h-[5px] rounded-full ${aktif ? 'bg-white dark:bg-dongker-950' : 'bg-dongker-500 dark:bg-dongker-300'}`} />}
    </button>
  );
}

function LangkahTahun({ tahun, setTahun, tahunMin, tahunMaks, besar }) {
  const kelas = `${besar ? 'w-12 h-12 border border-gray-200 dark:border-gray-700 rounded-[14px]' : 'w-9 h-11 rounded-[10px]'} flex items-center justify-center text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-800 disabled:text-gray-300 dark:disabled:text-gray-700 disabled:hover:bg-transparent transition-colors`;
  return (
    <div className={`flex items-center ${besar ? 'justify-between' : 'shrink-0'}`}>
      <button type="button" onClick={() => setTahun(tahun - 1)} disabled={tahun <= tahunMin} aria-label={`Tahun ${tahun - 1}`} className={kelas}><CaretLeftIcon size={besar ? 18 : 14} weight="bold" /></button>
      <span aria-live="polite" className={`tabular-nums text-gray-900 dark:text-white ${besar ? 'font-num font-bold text-[32px] leading-none' : 'w-11 text-center text-base font-extrabold'}`}>{tahun}</span>
      <button type="button" onClick={() => setTahun(tahun + 1)} disabled={tahun >= tahunMaks} aria-label={`Tahun ${tahun + 1}`} className={kelas}><CaretRightIcon size={besar ? 18 : 14} weight="bold" /></button>
    </div>
  );
}

/** Laptop: tahun, "Semua", 12 bulan, lalu capaian bulan terpilih dalam satu lembar. */
export function LembarBulan({ bulan, setBulan, perBulan, total, capaian, onBukaKelompok, onInput, ...tahun }) {
  const chip = capaian && !capaian.belumWaktunya ? capaian.belum.slice(0, MAKS_CHIP) : [];
  // Laptop kecil hanya muat satu chip; sisanya lewat tombol "+n lagi".
  const belum = chip.length ? capaian.belum.length : 0;
  return (
    <section aria-label="Pilih bulan" className="shrink-0 mt-5 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
      <div className="flex items-center gap-2 px-3 py-2">
        <LangkahTahun {...tahun} />
        <span aria-hidden="true" className="w-px h-6 mx-1 bg-gray-200 dark:bg-gray-800" />
        <div className="flex-1 min-w-0 flex gap-0.5">
          <button type="button" onClick={() => setBulan('all')} aria-pressed={bulan === 'all'} className={`shrink-0 h-11 px-2.5 rounded-[10px] text-sm transition-colors ${bulan === 'all' ? AKTIF : BIASA}`}>Semua</button>
          {NAMA_BULAN.map((n, i) => <TombolBulan key={n} i={i} bulan={bulan} setBulan={setBulan} perBulan={perBulan} total={total} className="flex-1 min-w-0" />)}
        </div>
      </div>
      {capaian && (
        <div className="flex items-center gap-2 min-h-[56px] pl-3 pr-3 border-t border-gray-200 dark:border-gray-800">
          <button type="button" onClick={onBukaKelompok} aria-haspopup="true" title="Lihat kelompok yang sudah dan belum diinput" className="shrink-0 h-11 px-2 rounded-[10px] flex items-center gap-1.5 text-sm font-bold text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            {capaian.belum.length === 0 && <CheckCircleIcon size={18} weight="fill" className="text-hadir-600 dark:text-hadir-400" />}
            {capaian.belum.length === 0 ? `Semua ${total} kelompok sudah diinput` : `${capaian.sudah.length} dari ${total} kelompok sudah diinput`}
            <CaretRightIcon size={12} weight="bold" className="text-gray-500" />
          </button>
          <span className="flex-1" />
          {capaian.belumWaktunya && capaian.belum.length > 0 && <span className="pr-2 text-sm font-medium text-gray-600 dark:text-gray-400">Bulan ini belum berjalan</span>}
          {chip.length > 0 && (
            <div className="min-w-0 flex items-center gap-2">
              <span className="shrink-0 text-sm font-medium text-gray-600 dark:text-gray-400">Belum:</span>
              {chip.map((g, i) => (
                <button key={g} type="button" onClick={() => onInput(g)} title={`Input ${g}`} className={`${i ? 'hidden min-[1440px]:flex' : 'flex'} min-w-0 h-9 px-3 rounded-[10px] bg-dongker-50 hover:bg-dongker-100 dark:bg-gray-800 dark:hover:bg-gray-700 text-sm font-bold text-dongker-600 dark:text-dongker-200 items-center gap-1.5 transition-colors`}>
                  <PlusIcon size={13} weight="bold" className="shrink-0" /><span className="truncate">{g}</span>
                </button>
              ))}
              {belum > 1 && <button type="button" onClick={onBukaKelompok} className={`${belum > MAKS_CHIP ? '' : 'min-[1440px]:hidden'} shrink-0 h-9 px-2 rounded-[10px] text-sm font-bold text-dongker-600 dark:text-dongker-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors`}><span className="min-[1440px]:hidden">+{belum - 1} lagi</span><span className="hidden min-[1440px]:inline">+{belum - MAKS_CHIP} lagi</span></button>}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/** HP: enam bulan terlihat, sisanya digeser. Bulan terpilih selalu digulir ke dalam layar. */
export function DeretBulan({ bulan, tahun, setBulan, perBulan, total }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const kini = new Date();
    const i = bulan !== 'all' ? bulan : tahun === kini.getFullYear() ? kini.getMonth() : 11;
    const t = el.querySelector(`[data-bulan="${i}"]`);
    if (!t) return;
    const [awal, akhir] = [t.offsetLeft - el.offsetLeft, t.offsetLeft - el.offsetLeft + t.offsetWidth];
    if (akhir > el.scrollLeft + el.clientWidth) el.scrollLeft = akhir - el.clientWidth + 12;
    else if (awal < el.scrollLeft) el.scrollLeft = awal - 12;
  }, [bulan, tahun]);
  return (
    <div ref={ref} role="group" aria-label={`Pilih bulan ${tahun}`} className="shrink-0 flex gap-0.5 px-3 py-2 overflow-x-auto no-scrollbar border-b border-gray-200 dark:border-gray-800">
      {NAMA_BULAN.map((n, i) => <TombolBulan key={n} i={i} bulan={bulan} setBulan={setBulan} perBulan={perBulan} total={total} className="shrink-0 basis-[calc((100%-10px)/6)] md:basis-0 md:grow" />)}
    </div>
  );
}

/** Isi lembar "Pilih bulan" di HP. */
export function PilihBulan({ bulan, setBulan, perBulan, total, ...tahun }) {
  return (
    <div className="pt-1">
      <LangkahTahun besar {...tahun} />
      <div className="mt-4 grid grid-cols-4 gap-2">
        {NAMA_BULAN.map((n, i) => <TombolBulan key={n} i={i} bulan={bulan} setBulan={setBulan} perBulan={perBulan} total={total} className={`!h-14 !rounded-xl !text-base ${bulan === i ? '' : 'bg-gray-100 dark:bg-gray-800'}`} />)}
      </div>
      {perBulan.some((pb) => kurang(pb, total)) && (
        <p className="mt-3 flex items-center gap-2 text-[13px] font-medium text-gray-600 dark:text-gray-400"><span className="w-1.5 h-1.5 rounded-full bg-dongker-500 dark:bg-dongker-300" />Masih ada kelompok yang belum diinput</p>
      )}
    </div>
  );
}
