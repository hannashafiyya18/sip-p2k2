import { useCallback, useEffect, useRef, useState } from 'react';
import { bacaKodeTersimpan, cekJembatan, normalKode, simpanKode } from '../services/jembatanSiks';

const INTERVAL_MS = 15000;

/**
 * Status Jembatan SIKS, diperiksa ulang tiap 15 detik selama tab terlihat.
 * status: 'memeriksa' | 'tersambung' | 'perlu-kode' | 'kode-salah' | 'mati'
 */
export function useJembatanSiks() {
  const [kode, setKode] = useState(bacaKodeTersimpan);
  const [status, setStatus] = useState('memeriksa');
  const [info, setInfo] = useState(null);
  // Nilai terbaru kode untuk callback; diperbarui manual di pasangkan/lepaskan.
  const kodeRef = useRef(kode);

  const periksa = useCallback(async (kodeUji = kodeRef.current) => {
    const hasil = await cekJembatan(kodeUji);
    // Abaikan jawaban basi bila kode sudah diganti selama menunggu.
    if (kodeUji !== kodeRef.current) return hasil;
    setStatus(hasil.status);
    setInfo(hasil.info);
    return hasil;
  }, []);

  useEffect(() => {
    let hidup = true;
    const jalan = () => { if (hidup && document.visibilityState === 'visible') periksa(); };
    jalan();
    const id = setInterval(jalan, INTERVAL_MS);
    document.addEventListener('visibilitychange', jalan);
    return () => { hidup = false; clearInterval(id); document.removeEventListener('visibilitychange', jalan); };
  }, [periksa]);

  // Simpan kode hanya bila jembatan membenarkannya.
  const pasangkan = useCallback(async (kodeBaru) => {
    const k = normalKode(kodeBaru);
    const hasil = await cekJembatan(k);
    if (hasil.status === 'tersambung') {
      simpanKode(k);
      kodeRef.current = k;
      setKode(k);
      setStatus('tersambung');
      setInfo(hasil.info);
    }
    return hasil;
  }, []);

  const lepaskan = useCallback(() => {
    simpanKode('');
    kodeRef.current = '';
    setKode('');
    periksa('');
  }, [periksa]);

  return { status, info, kode, periksa, pasangkan, lepaskan };
}
