import { useCallback, useSyncExternalStore } from 'react';

/** true selama media query terpenuhi; ikut berubah saat ukuran layar berubah. */
export const useMedia = (kueri) => {
  const langganan = useCallback((fn) => {
    const mq = window.matchMedia(kueri);
    mq.addEventListener('change', fn);
    return () => mq.removeEventListener('change', fn);
  }, [kueri]);
  return useSyncExternalStore(langganan, () => window.matchMedia(kueri).matches);
};

/** Breakpoint `xl` Tailwind: mulai lebar ini halaman Input memakai panel sesi di kanan. */
export const useLayarLebar = () => useMedia('(min-width: 1280px)');
/** Di bawah breakpoint `md`: tata letak HP dengan navigasi bawah. */
export const useLayarHp = () => useMedia('(max-width: 767.98px)');
