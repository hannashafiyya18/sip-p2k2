/** @type {import('tailwindcss').Config} */

// Design system "Kalender Kerja" (lihat PRODUCT.md & .impeccable/surfaces).
// Aturan warna: SATU biru dongker untuk kerangka & aksi; hijau/kuning/merah
// HANYA untuk status Hadir/Sakit/Alfa (dan sukses/peringatan/bahaya).
// Palet aksen lama (blue/indigo/violet/purple/orange/yellow/…) sengaja dipetakan
// ke dongker supaya seluruh layar — termasuk modal lama — ikut satu bahasa warna.
const dongker = {
  50: '#EEF2FB', 100: '#DFE6F7', 200: '#C3D0F2', 300: '#9DB1EA', 400: '#7189D0',
  500: '#2D4489', 600: '#17295E', 700: '#12214D', 800: '#0F1C42', 900: '#0B1533', 950: '#070D22',
};
// Netral dingin: 50 = latar, 900/950 = permukaan & latar mode gelap.
const kertas = {
  50: '#F3F4F6', 100: '#EDEFF3', 200: '#DCE0E7', 300: '#C2C8D3', 400: '#8C94A8',
  500: '#667085', 600: '#454E61', 700: '#283049', 800: '#1C2234', 900: '#151A28', 950: '#0D111C',
};
// Status — dikalibrasi agar teks -600/-700 lolos kontras 4.5:1 di atas putih.
const hadir = {
  50: '#EAF6EF', 100: '#D3EDDD', 200: '#A8DABB', 300: '#73C192', 400: '#4CC982',
  500: '#1F8A4C', 600: '#13753B', 700: '#0F5F30', 800: '#0C4A26', 900: '#0A3A1F', 950: '#052113',
};
const sakit = {
  50: '#FDF6E7', 100: '#FCEBC8', 200: '#F7D592', 300: '#F0B35A', 400: '#E39A2E',
  500: '#C27A0E', 600: '#9A5600', 700: '#7E4600', 800: '#623700', 900: '#4A2A03', 950: '#2B1801',
};
const alfa = {
  50: '#FDF0EF', 100: '#FBE0DD', 200: '#F5BEB8', 300: '#EE958C', 400: '#F2857B',
  500: '#C9382B', 600: '#B42318', 700: '#941C13', 800: '#74170F', 900: '#57120C', 950: '#330906',
};

export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        dongker, kertas, hadir, sakit, alfa,
        gray: kertas, slate: kertas, zinc: kertas, neutral: kertas,
        blue: dongker, indigo: dongker, violet: dongker, purple: dongker, sky: dongker,
        cyan: dongker, teal: dongker, orange: dongker, yellow: dongker, pink: dongker, rose: dongker,
        fuchsia: dongker,
        green: hadir, emerald: hadir, lime: hadir,
        amber: sakit,
        red: alfa,
      },
      fontFamily: {
        sans: ['Geist', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        num: ['"Barlow Condensed"', 'Geist', 'system-ui', 'sans-serif'],
      },
      // Geist sudah tegas di 600. Angka Barlow Condensed (font-num) tetap 700, lihat index.css.
      fontWeight: { bold: '600', extrabold: '600' },
    },
  },
  plugins: [
    // eslint-disable-next-line no-undef -- file config diproses PostCSS (CommonJS interop)
    require('tailwindcss-animate'),
  ],
}
