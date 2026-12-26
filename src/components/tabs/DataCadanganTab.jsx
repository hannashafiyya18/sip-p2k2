import React, { useRef, useState } from 'react';
import { ShieldCheck, ShieldAlert, Download, Copy, History, Trash2, Loader2 } from 'lucide-react';
import PageHead from '../ui/PageHead';
import { umurCadangan, BATAS_HARI_CADANGAN } from '../../utils/cadangan';

const KATA_KUNCI = 'HAPUS';
const kartu = 'rounded-2xl bg-white dark:bg-gray-900 border overflow-hidden';
const garis = 'border-gray-200 dark:border-gray-800';
const baris = 'flex flex-wrap sm:flex-nowrap items-center gap-x-3.5 gap-y-3 px-4 py-4';
const tombol = 'w-full sm:w-auto shrink-0 h-11 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 whitespace-nowrap transition active:scale-95 disabled:opacity-50 disabled:pointer-events-none';
const tombolNetral = `${tombol} border border-gray-300 dark:border-gray-700 text-gray-800 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-800`;

// eslint-disable-next-line no-unused-vars -- Icon dipakai sebagai komponen JSX
const Keterangan = ({ Icon, warna = 'text-gray-500 dark:text-gray-400', judul, children }) => (
  <div className="flex-1 min-w-0 basis-full sm:basis-0 flex items-start gap-3.5">
    <Icon size={20} className={`shrink-0 mt-0.5 ${warna}`} aria-hidden="true" />
    <div className="min-w-0">
      <p className="text-[15px] font-bold leading-snug text-gray-900 dark:text-white">{judul}</p>
      <p className="text-[13px] leading-snug mt-0.5 text-gray-600 dark:text-gray-300">{children}</p>
    </div>
  </div>
);

/**
 * Halaman "Data & cadangan": aksi yang menyangkut SELURUH data akun, bukan sesi hari ini.
 * `sibuk`: null | 'cadangan' | 'pulihkan' | 'hapus' — mengunci semua tombol selama satu aksi berjalan.
 */
export default function DataCadanganTab({ jumlahKpm, jumlahRiwayat, cadanganTerakhir, sibuk, onCadangkan, onPilihBerkas, onPeriksaGanda, onHapusSemua, menu, peringatan }) {
  const berkasRef = useRef(null);
  const [bukaHapus, setBukaHapus] = useState(false);
  const [ketikan, setKetikan] = useState('');

  const umur = umurCadangan(cadanganTerakhir);
  const perluCadangan = umur === null || umur >= BATAS_HARI_CADANGAN;
  const tanggal = cadanganTerakhir && new Date(cadanganTerakhir).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const kapan = umur === 0 ? 'Hari ini' : umur === 1 ? 'Kemarin' : `${umur} hari lalu`;
  const kosong = jumlahKpm === 0 && jumlahRiwayat === 0;
  const cocok = ketikan.trim().toUpperCase() === KATA_KUNCI;

  const tutupHapus = () => { setBukaHapus(false); setKetikan(''); };
  const kirimHapus = (e) => {
    e.preventDefault();
    if (!cocok || sibuk) return;
    tutupHapus();
    onHapusSemua();
  };

  return (
    <div className="animate-in fade-in duration-300 space-y-6">
      <PageHead title="Data & cadangan" subtitle={`${jumlahKpm} KPM · ${jumlahRiwayat} sesi di Riwayat`} fakta={[[jumlahKpm, 'KPM'], [jumlahRiwayat, 'sesi di Riwayat']]} menu={menu} peringatan={peringatan} />

      <div className="max-w-3xl space-y-6">
        <section aria-label="Status cadangan" className={`${kartu} ${!kosong && perluCadangan ? 'border-sakit-200 dark:border-sakit-800' : garis}`}>
          <div className={baris}>
            {kosong ? (
              <Keterangan Icon={ShieldCheck} judul="Belum ada data untuk dicadangkan">Tambahkan KPM dulu, atau pulihkan dari berkas cadangan di bawah.</Keterangan>
            ) : umur === null ? (
              <Keterangan Icon={ShieldAlert} warna="text-sakit-600 dark:text-sakit-300" judul="Belum pernah dicadangkan dari perangkat ini">Unduh satu berkas berisi semua KPM, riwayat, dan foto sesi.</Keterangan>
            ) : (
              <Keterangan Icon={perluCadangan ? ShieldAlert : ShieldCheck} warna={perluCadangan ? 'text-sakit-600 dark:text-sakit-300' : 'text-hadir-600 dark:text-hadir-400'} judul={`Cadangan terakhir: ${tanggal}`}>
                {kapan}, dari perangkat ini{perluCadangan && '. Sudah waktunya mengunduh yang baru.'}
              </Keterangan>
            )}
            <button onClick={onCadangkan} disabled={!!sibuk || kosong} className={`${tombol} bg-dongker-600 hover:bg-dongker-700 text-white dark:bg-dongker-300 dark:text-dongker-950 dark:hover:bg-dongker-200`}>
              {sibuk === 'cadangan' ? <Loader2 size={17} className="animate-spin" /> : <Download size={17} />} {sibuk === 'cadangan' ? 'Menyiapkan…' : 'Unduh cadangan'}
            </button>
          </div>
          <p className={`px-4 py-3 border-t ${garis} text-[13px] leading-snug text-gray-600 dark:text-gray-300`}>Berkas cadangan memuat NIK dan No. KK warga. Simpan di tempat aman dan jangan dibagikan.</p>
        </section>

        <section>
          <h3 className="px-1 pb-2 text-sm font-bold text-gray-700 dark:text-gray-200">Perawatan data</h3>
          <div className={`${kartu} ${garis}`}>
            <div className={baris}>
              <Keterangan Icon={Copy} judul="Periksa data ganda">Memeriksa semua kelompok. Anda memilih mana yang dihapus.</Keterangan>
              <button onClick={onPeriksaGanda} disabled={!!sibuk || jumlahKpm === 0} className={tombolNetral}>Periksa</button>
            </div>
            <div className={`${baris} border-t ${garis}`}>
              <Keterangan Icon={History} judul="Pulihkan dari cadangan">Mengganti seluruh data saat ini dengan isi berkas.</Keterangan>
              <button onClick={() => berkasRef.current?.click()} disabled={!!sibuk} className={tombolNetral}>Pilih berkas</button>
              <input ref={berkasRef} type="file" accept=".json,application/json" className="hidden" aria-label="Berkas cadangan" onChange={onPilihBerkas} />
            </div>
          </div>
        </section>

        <section>
          <h3 className="px-1 pb-2 text-sm font-bold text-alfa-600 dark:text-alfa-400">Zona berbahaya</h3>
          <div className={`${kartu} border-alfa-200 dark:border-alfa-800`}>
            <div className={baris}>
              <Keterangan Icon={Trash2} warna="text-alfa-600 dark:text-alfa-400" judul="Hapus semua data KPM">
                {jumlahKpm === 0 ? 'Tidak ada data KPM.' : `${jumlahKpm} KPM di semua kelompok. Riwayat sesi tidak ikut terhapus.`}
              </Keterangan>
              {!bukaHapus && (
                <button onClick={() => setBukaHapus(true)} disabled={!!sibuk || jumlahKpm === 0} className={`${tombol} border border-alfa-300 dark:border-alfa-700 text-alfa-600 dark:text-alfa-400 hover:bg-alfa-50 dark:hover:bg-alfa-900/30`}>Hapus…</button>
              )}
            </div>
            {bukaHapus && jumlahKpm > 0 && (
              <form onSubmit={kirimHapus} onKeyDown={(e) => { if (e.key === 'Escape') tutupHapus(); }} className="px-4 py-4 bg-alfa-50 dark:bg-alfa-900/20 border-t border-alfa-200 dark:border-alfa-800">
                <label htmlFor="kata-hapus" className="block text-sm font-bold text-alfa-700 dark:text-alfa-300">Ketik {KATA_KUNCI} untuk melanjutkan</label>
                <p id="ket-hapus" className="text-[13px] leading-snug mt-0.5 text-alfa-700 dark:text-alfa-300">Cadangan diunduh otomatis lebih dulu. Setelah terhapus, data hanya bisa kembali lewat berkas itu.</p>
                <div className="flex flex-col sm:flex-row gap-2 mt-3">
                  <input id="kata-hapus" autoFocus autoComplete="off" autoCapitalize="characters" aria-describedby="ket-hapus" value={ketikan} onChange={(e) => setKetikan(e.target.value)}
                    className="w-full sm:w-auto sm:flex-1 min-w-0 h-11 shrink-0 sm:shrink px-3.5 rounded-xl border border-alfa-300 dark:border-alfa-700 bg-white dark:bg-gray-900 text-base font-bold text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-alfa-500/30" />
                  <button type="button" onClick={tutupHapus} className={`${tombolNetral} bg-white dark:bg-gray-900`}>Batal</button>
                  <button type="submit" disabled={!cocok || !!sibuk} className={`${tombol} bg-alfa-600 hover:bg-alfa-700 text-white`}>Hapus {jumlahKpm} KPM</button>
                </div>
              </form>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
