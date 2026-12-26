import React, { useMemo } from 'react';
import { CaretDownIcon, CheckIcon, CircleNotchIcon, CopyIcon, DownloadSimpleIcon, EyeIcon, WarningIcon } from '@phosphor-icons/react';
import { adaFotoSesi } from '../../utils/historyMedia';
import { NAMA_BULAN, SEMUA, tanggalLokal } from '../../utils/riwayat';

const UTAMA = 'w-full h-12 rounded-xl bg-dongker-600 hover:bg-dongker-700 text-white dark:bg-dongker-300 dark:text-dongker-950 dark:hover:bg-dongker-200 font-bold text-[15px] flex items-center justify-center gap-2 transition active:scale-[0.98] disabled:bg-gray-100 disabled:text-gray-600 dark:disabled:bg-gray-800 dark:disabled:text-gray-400 disabled:cursor-not-allowed disabled:active:scale-100';
const KEDUA = 'mt-2 w-full h-11 rounded-xl border border-gray-300 dark:border-gray-700 text-sm font-bold flex items-center justify-center gap-2 hover:bg-gray-50 dark:hover:bg-gray-800 transition active:scale-[0.98] disabled:text-gray-500 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:active:scale-100';
// text-base di HP: di bawah 16px, iPhone memperbesar layar saat isian diketuk.
const ISIAN = 'w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent px-3 text-base xl:text-sm font-semibold text-gray-900 dark:text-white outline-none focus:border-dongker-500 dark:focus:border-dongker-300 placeholder:font-medium placeholder:text-gray-600 dark:placeholder:text-gray-400 transition-colors';

const Isian = ({ label, children }) => <label className="block min-w-0"><span className="mb-1.5 block text-sm font-bold text-gray-700 dark:text-gray-200">{label}</span>{children}</label>;

const Pilih = ({ label, value, onChange, pilihan }) => (
  <Isian label={label}>
    <span className="relative block">
      <select value={value} onChange={(e) => onChange(e.target.value)} className={`${ISIAN} h-12 xl:h-11 pr-9 appearance-none truncate dark:bg-gray-900`}>
        {pilihan.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <CaretDownIcon size={14} weight="bold" className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500" />
    </span>
  </Isian>
);

const Butir = ({ perhatian, children }) => {
  const Icon = perhatian ? WarningIcon : CheckIcon;
  return (
    <li className={`flex items-start gap-2.5 text-sm font-semibold leading-snug ${perhatian ? 'text-sakit-600 dark:text-sakit-300' : ''}`}>
      <Icon size={17} weight={perhatian ? 'regular' : 'bold'} className={`shrink-0 mt-px ${perhatian ? '' : 'text-dongker-500 dark:text-dongker-300'}`} /><span className="min-w-0 break-words">{children}</span>
    </li>
  );
};

const ANGKA_REKAP = [
  ['Kelompok terealisasi', (r) => `${r.kelompokTerrealisasi} dari ${r.totalKelompok}`],
  ['Total KPM', (r) => r.totalKPM], ['Hadir', (r) => r.hadir], ['Tidak hadir', (r) => r.tidakHadir],
  ['Pemahaman kurang', (r) => r.kurang], ['Pemahaman baik', (r) => r.baik], ['Pemahaman sangat baik', (r) => r.sangatBaik], ['Tidak dapat dinilai', (r) => r.tidakDapatDinilai],
];

/**
 * Cetak laporan bulanan, semester, dan rekap kecamatan. Hanya mengatur pilihan; isi PDF dan Excel
 * tetap dibuat pdfGenerator.js / rekapGenerator.js. `children({ isi, kaki })`: panel atau lembar bawah.
 */
export default function CetakLaporan({
  jenis, setJenis, laporan, setLaporan, history, daftarKelompok, tahunPilihan, sibuk, cetakBulanan, cetakSemester,
  rekap, setKoreksi, salinRekap, unduhRekap, children,
}) {
  const { bulan, tahun, semester, kelompok } = laporan;
  const ubah = (k) => (v) => setLaporan((l) => ({ ...l, [k]: k === 'kelompok' ? v : Number(v) }));

  const isiPeriode = useMemo(() => {
    const [awal, akhir] = jenis === 'semester' ? (semester === 1 ? [0, 5] : [6, 11]) : [bulan, bulan];
    const sesi = history.filter((h) => {
      const d = h?.date && tanggalLokal(h.date);
      return d && d.getFullYear() === tahun && d.getMonth() >= awal && d.getMonth() <= akhir && (kelompok === SEMUA || h.groupName === kelompok);
    });
    const ada = new Set(sesi.map((h) => h.groupName));
    return {
      jumlah: sesi.length, kelompok: ada.size,
      tanpaFoto: [...new Set(sesi.filter((h) => !adaFotoSesi(h)).map((h) => h.groupName))],
      jumlahTanpaFoto: sesi.filter((h) => !adaFotoSesi(h)).length,
      belum: kelompok === SEMUA ? daftarKelompok.filter((g) => !ada.has(g)).length : 0,
    };
  }, [history, jenis, bulan, tahun, semester, kelompok, daftarKelompok]);

  const kosong = jenis === 'rekap' ? !rekap : isiPeriode.jumlah === 0;
  const pilihTahun = <Pilih label="Tahun" value={tahun} onChange={ubah('tahun')} pilihan={tahunPilihan.map((t) => [t, t])} />;
  const pilihBulan = <Pilih label="Bulan" value={bulan} onChange={ubah('bulan')} pilihan={NAMA_BULAN.map((n, i) => [i, n])} />;
  const koreksi = (k) => ({ value: rekap[k], onChange: (e) => setKoreksi(k, e.target.value) });
  const namaTanpaFoto = isiPeriode.tanpaFoto.slice(0, 3).join(', ') + (isiPeriode.tanpaFoto.length > 3 ? `, dan ${isiPeriode.tanpaFoto.length - 3} kelompok lain` : '');

  const isi = (
    <div className="space-y-4">
      <div role="group" aria-label="Jenis laporan" className="grid grid-cols-3 p-1 rounded-xl bg-gray-100 dark:bg-gray-800">
        {[['bulanan', 'Bulanan'], ['semester', 'Semester'], ['rekap', 'Rekap']].map(([k, l]) => (
          <button key={k} type="button" aria-pressed={jenis === k} onClick={() => setJenis(k)} className={`h-10 rounded-lg text-sm transition-colors ${jenis === k ? 'bg-white dark:bg-gray-950 font-bold text-gray-900 dark:text-white' : 'font-semibold text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'}`}>{l}</button>
        ))}
      </div>
      <div className="grid grid-cols-[1.6fr_1fr] gap-2.5">
        {jenis === 'semester'
          ? <Pilih label="Semester" value={semester} onChange={ubah('semester')} pilihan={[[1, 'Januari – Juni'], [2, 'Juli – Desember']]} />
          : pilihBulan}
        {pilihTahun}
      </div>
      {jenis !== 'rekap' && <Pilih label="Kelompok" value={kelompok} onChange={ubah('kelompok')} pilihan={[SEMUA, ...daftarKelompok].map((g) => [g, g])} />}

      {kosong && <p className="pt-4 border-t border-gray-200 dark:border-gray-800 text-sm font-medium leading-relaxed text-gray-600 dark:text-gray-400">Belum ada sesi tersimpan pada periode ini. Pilih periode lain, atau simpan sesinya dulu di halaman Input.</p>}

      {!kosong && jenis !== 'rekap' && (
        <div className="pt-4 border-t border-gray-200 dark:border-gray-800">
          <p className="text-sm font-bold">Yang akan tercetak</p>
          <ul className="mt-2.5 space-y-2.5">
            <Butir>{isiPeriode.jumlah} sesi dari {isiPeriode.kelompok} kelompok</Butir>
            {jenis === 'bulanan' && isiPeriode.jumlahTanpaFoto > 0 && <Butir perhatian>{isiPeriode.jumlahTanpaFoto} sesi belum ada foto: {namaTanpaFoto}</Butir>}
            {isiPeriode.belum > 0 && <Butir perhatian>{isiPeriode.belum} kelompok belum diinput</Butir>}
          </ul>
        </div>
      )}

      {!kosong && jenis === 'rekap' && (
        <>
          <dl className="divide-y divide-gray-100 dark:divide-gray-800 border-y border-gray-200 dark:border-gray-800">
            {ANGKA_REKAP.map(([l, f]) => (
              <div key={l} className="py-1.5 flex items-baseline justify-between gap-3">
                <dt className="text-sm font-medium text-gray-600 dark:text-gray-400">{l}</dt>
                <dd className="font-num font-bold text-lg leading-tight tabular-nums">{f(rekap)}</dd>
              </div>
            ))}
          </dl>
          {rekap.adaKelompokMultiSesi && <p className="text-[13px] font-medium leading-normal text-gray-600 dark:text-gray-400">Ada kelompok dengan lebih dari satu sesi. Yang dihitung sesi terbarunya, supaya KPM tidak terhitung dobel.</p>}
          <div className="grid grid-cols-2 gap-2.5">
            <Isian label="Kecamatan"><input type="text" {...koreksi('kecamatan')} placeholder="Nama kecamatan" className={`${ISIAN} h-12 xl:h-11`} /></Isian>
            <Isian label="Kabupaten"><input type="text" {...koreksi('kabupaten')} placeholder="Nama kabupaten" className={`${ISIAN} h-12 xl:h-11`} /></Isian>
          </div>
          <Isian label="Materi"><textarea rows={3} {...koreksi('materi')} className={`${ISIAN} py-2.5 resize-none leading-snug`} /></Isian>
          <Isian label="Pemateri"><input type="text" {...koreksi('pemateri')} className={`${ISIAN} h-12 xl:h-11`} /></Isian>
          <Isian label="Alasan bila tidak terlaksana"><input type="text" {...koreksi('alasan')} placeholder="Kosongkan bila terlaksana" className={`${ISIAN} h-12 xl:h-11`} /></Isian>
          <p className="text-[13px] font-medium leading-normal text-gray-600 dark:text-gray-400">Pendamping: <b className="text-gray-900 dark:text-white">{rekap.pendamping || 'belum diisi'}</b>. Ubah lewat Konfigurasi laporan di halaman Input.</p>
        </>
      )}
    </div>
  );

  const cetak = jenis === 'semester' ? cetakSemester : cetakBulanan;
  const kaki = jenis === 'rekap' ? (
    <>
      <button type="button" onClick={() => unduhRekap(rekap)} disabled={kosong} className={UTAMA}><DownloadSimpleIcon size={20} />Unduh Excel</button>
      <button type="button" onClick={() => salinRekap(rekap)} disabled={kosong} className={KEDUA}><CopyIcon size={18} />Salin angka</button>
    </>
  ) : (
    <>
      <button type="button" onClick={() => cetak('download')} disabled={kosong || sibuk} className={UTAMA}>{sibuk ? <><CircleNotchIcon size={20} className="animate-spin" />Menyiapkan PDF…</> : <><DownloadSimpleIcon size={20} />Unduh PDF</>}</button>
      <button type="button" onClick={() => cetak('preview')} disabled={kosong || sibuk} className={KEDUA}><EyeIcon size={18} />Pratinjau</button>
    </>
  );
  return children({ isi, kaki });
}
