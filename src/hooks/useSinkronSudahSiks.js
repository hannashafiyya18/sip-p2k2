import { useCallback, useEffect, useRef } from 'react';
import { bacaKodeTersimpan, cekJembatan } from '../services/jembatanSiks';

const INTERVAL_MS = 30000;

/**
 * Sinkron otomatis tanda "Sudah SIKS" dari Jembatan SIKS (tahap 4).
 *
 * Jembatan melaporkan semua kegiatan.id yang pernah SUKSES diinput bot (lewat
 * jembatan maupun jalur lama jalankan-bot.bat). Sesi riwayat yang cocok tapi
 * belum bertanda langsung ditandai - pengganti impor manual status-sudah-*.json.
 *
 * Hanya berjalan bila laptop ini sudah dipasangkan (ada kode tersimpan), jadi di
 * HP tidak ada permintaan ke 127.0.0.1 sama sekali.
 *
 * @param history   daftar sesi riwayat
 * @param onTandai  async (sesiCocok[]) => jumlah yang berhasil ditandai
 * @returns sinkron() untuk dipanggil manual (mis. saat antrean bot selesai)
 */
export function useSinkronSudahSiks(history, onTandai) {
  const historyRef = useRef(history);
  const onTandaiRef = useRef(onTandai);
  const dicoba = useRef(new Set());   // id yang sudah dicoba di sesi app ini (anti tulis berulang)
  const sibuk = useRef(false);

  useEffect(() => { historyRef.current = history; onTandaiRef.current = onTandai; });

  const sinkron = useCallback(async () => {
    const kode = bacaKodeTersimpan();
    if (!kode || sibuk.current || !historyRef.current.length) return;
    sibuk.current = true;
    try {
      const { status, info } = await cekJembatan(kode);
      if (status !== 'tersambung' || !info || !Array.isArray(info.sukses)) return;
      const sukses = new Set(info.sukses.map(String));
      const cocok = historyRef.current.filter((h) => {
        const id = String(h.id);
        return sukses.has(id) && h.siks !== 'sudah' && !dicoba.current.has(id);
      });
      if (!cocok.length) return;
      cocok.forEach((h) => dicoba.current.add(String(h.id)));
      await onTandaiRef.current(cocok);
    } finally {
      sibuk.current = false;
    }
  }, []);

  const adaRiwayat = history.length > 0;
  useEffect(() => {
    if (!adaRiwayat) return undefined;
    const jalan = () => { if (document.visibilityState === 'visible') sinkron(); };
    jalan();
    const id = setInterval(jalan, INTERVAL_MS);
    document.addEventListener('visibilitychange', jalan);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', jalan); };
  }, [adaRiwayat, sinkron]);

  return sinkron;
}
