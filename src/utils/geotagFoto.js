// geotagFoto.js — Kompres FOTO KEGIATAN tanpa membuang lokasi & waktu pengambilan.
//
// compressImage() menggambar ulang foto lewat canvas, sehingga seluruh EXIF hilang,
// padahal SIKS-NG meminta foto ber-geotag. Di sini blok EXIF foto ASLI disalin apa
// adanya ke hasil kompres. Lokasi tidak pernah dibuat atau diubah: foto asli tanpa
// geotag tetap tanpa geotag dan hanya ditandai.
import { compressImage } from './helpers';

const TAG_ORIENTASI = 0x0112;
const TAG_GPS_IFD = 0x8825;

/** Cari segmen EXIF (APP1) dalam byte JPEG. @returns {Uint8Array|null} termasuk penanda FF E1. */
function ambilExif(bytes) {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let i = 2;
  while (i + 10 <= bytes.length && bytes[i] === 0xff) {
    const penanda = bytes[i + 1];
    if (penanda === 0xda || penanda === 0xd9) return null;      // data gambar dimulai
    const panjang = (bytes[i + 2] << 8) | bytes[i + 3];
    if (panjang < 2 || i + 2 + panjang > bytes.length) return null;
    const exif = penanda === 0xe1 && String.fromCharCode(...bytes.subarray(i + 4, i + 8)) === 'Exif';
    if (exif) return bytes.slice(i, i + 2 + panjang);
    i += 2 + panjang;
  }
  return null;
}

/** Pembaca TIFF di dalam segmen EXIF (offset relatif terhadap awal TIFF). */
function bacaTiff(exif) {
  const awal = 10;                                             // FFE1 + panjang + "Exif\0\0"
  const dv = new DataView(exif.buffer, exif.byteOffset + awal, exif.length - awal);
  const le = dv.getUint16(0) === 0x4949;
  const entri = (ifd) => {
    const n = dv.getUint16(ifd, le);
    return Array.from({ length: n }, (_, k) => ifd + 2 + k * 12)
      .map((pos) => ({ pos, tag: dv.getUint16(pos, le) }));
  };
  return { dv, le, entri, ifd0: dv.getUint32(4, le) };
}

function exifPunyaGps(exif) {
  try {
    const { dv, le, entri, ifd0 } = bacaTiff(exif);
    const gps = entri(ifd0).find((e) => e.tag === TAG_GPS_IFD);
    if (!gps) return false;
    const isi = entri(dv.getUint32(gps.pos + 8, le));
    // Lintang (2) & bujur (4): tiga pecahan derajat/menit/detik; semuanya nol = lokasi kosong.
    const nilai = (tag) => {
      const e = isi.find((x) => x.tag === tag);
      if (!e) return null;
      const off = dv.getUint32(e.pos + 8, le);
      return [0, 1, 2].reduce((jumlah, k) => {
        const penyebut = dv.getUint32(off + k * 8 + 4, le);
        return jumlah + (penyebut ? dv.getUint32(off + k * 8, le) / penyebut : 0);
      }, 0);
    };
    const lintang = nilai(2);
    const bujur = nilai(4);
    return lintang !== null && bujur !== null && (lintang > 0 || bujur > 0);
  } catch { return false; }                                    // EXIF rusak = dianggap tanpa lokasi
}

/** Canvas sudah memutar gambarnya; tanpa ini foto HP akan terputar dua kali. */
function netralkanOrientasi(exif) {
  try {
    const { dv, le, entri, ifd0 } = bacaTiff(exif);
    const o = entri(ifd0).find((e) => e.tag === TAG_ORIENTASI);
    if (o) dv.setUint16(o.pos + 8, 1, le);
    return true;
  } catch { return false; }
}

const byteDataUrl = (dataUrl, maks) => {
  const b64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  const biner = atob(maks ? b64.slice(0, Math.ceil(maks / 3) * 4) : b64);
  return Uint8Array.from(biner, (c) => c.charCodeAt(0));
};

const keDataUrl = (bytes) => {
  let biner = '';
  for (let i = 0; i < bytes.length; i += 0x8000) biner += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:image/jpeg;base64,${btoa(biner)}`;
};

/** true bila foto (data URL) memuat koordinat lokasi. */
export function fotoPunyaGeotag(dataUrl) {
  if (!dataUrl || !/^data:image\/jpe?g;base64,/i.test(dataUrl)) return false;
  try {
    // EXIF selalu di awal berkas; satu segmen maksimal 64 KB.
    const exif = ambilExif(byteDataUrl(dataUrl, 140000));
    return !!exif && exifPunyaGps(exif);
  } catch { return false; }
}

/**
 * Kompres foto kegiatan dan pertahankan EXIF aslinya.
 * @returns {Promise<{dataUrl: string, geotag: boolean}>}
 */
export async function kompresFotoKegiatan(file) {
  const [kecil, asli] = await Promise.all([compressImage(file), file.arrayBuffer()]);
  const exif = ambilExif(new Uint8Array(asli));
  if (!exif || !netralkanOrientasi(exif)) return { dataUrl: kecil, geotag: false };
  const jpg = byteDataUrl(kecil);
  // Sisipkan sesudah segmen JFIF supaya kepala berkas tetap dikenali pembuat PDF.
  const sisip = jpg[2] === 0xff && jpg[3] === 0xe0 ? 4 + ((jpg[4] << 8) | jpg[5]) : 2;
  const gabung = new Uint8Array(jpg.length + exif.length);
  gabung.set(jpg.subarray(0, sisip));
  gabung.set(exif, sisip);
  gabung.set(jpg.subarray(sisip), sisip + exif.length);
  return { dataUrl: keDataUrl(gabung), geotag: exifPunyaGps(exif) };
}
