import React, { useMemo } from 'react';
import { MapPin, MapPinOff } from 'lucide-react';
import { fotoPunyaGeotag } from '../../utils/geotagFoto';

/** Tanda apakah foto kegiatan memuat lokasi (syarat unggah SIKS-NG). */
export default function TandaGeotag({ foto }) {
  const ada = useMemo(() => fotoPunyaGeotag(foto), [foto]);
  if (!foto) return null;
  return ada
    ? <span className="inline-flex items-center gap-1 text-xs font-bold text-hadir-700 dark:text-hadir-400"><MapPin size={12} className="shrink-0" /> Ada lokasi</span>
    : <span title="Pakai foto asli dari kamera dengan lokasi aktif. Foto dari WhatsApp biasanya sudah kehilangan lokasi." className="inline-flex items-center gap-1 text-xs font-bold text-sakit-700 dark:text-sakit-300"><MapPinOff size={12} className="shrink-0" /> Tanpa lokasi</span>;
}
