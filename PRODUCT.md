# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Pendamping PKH (pekerja sosial Kemensos) Kecamatan Mlati, Sleman. Satu pendamping mengampu banyak kelompok KPM (Keluarga Penerima Manfaat). Dipakai seimbang di HP (di lokasi pertemuan P2K2: absen, catatan, foto kegiatan) dan laptop (rekap, cetak laporan, export SIKS-NG). (Dikonfirmasi user, 2026-12-02.)

## Product Purpose
Mencatat pertemuan P2K2 (Pertemuan Peningkatan Kemampuan Keluarga) per kelompok — kehadiran tri-state (Hadir/Sakit/Alfa), pemahaman, catatan pendamping, foto — lalu mengubahnya menjadi dokumen resmi: absensi PDF, laporan bulanan & semester, rekap kecamatan (Excel), surat graduasi, dan data siap input SIKS-NG. Sukses = laporan wajib bulan berjalan tuntas untuk semua kelompok tanpa ketik ulang.

## Positioning
Satu alur dari lapangan ke dokumen dinas: kartu KPM yang diketuk di balai warga berakhir sebagai laporan berformat dinas dan uraian SIKS-NG ≤1000 karakter. Dibuat oleh pendamping untuk pekerjaan pendamping, bukan aplikasi admin generik.

## Operating Context
- Tab utama: Input (daftar KPM + sesi pertemuan), Jurnal (catatan per KPM), Riwayat (arsip sesi, capaian input bulanan, laporan, export SIKS-NG), Graduasi (usulan → siap graduasi → surat).
- Alat pendukung: scan foto lembar absen (AI), import CSV/Excel, backup/restore JSON, bersihkan data ganda, asisten chat AI, mode Tamu vs login Google (Firebase), PWA terpasang.
- Laporan dicetak/ditandatangani dan diserahkan ke dinas; format cetak ditetapkan dinas.

## Capabilities and Constraints
- React 19 + Vite + Tailwind 3, Firebase Hosting, lucide-react ikon, GSAP untuk reveal.
- `src/utils/pdfGenerator.js` beku total — format cetak tidak boleh berubah karena redesign UI.
- Tema terang & gelap, kepadatan Normal/Padat sudah ada dan dipertahankan.
- Istilah domain wajib dipakai apa adanya: KPM, P2K2, PKH, BPNT, SIKS-NG, Graduasi, komponen (SD/SMP/SMA/Balita/Bumil/Lansia/Disabilitas).

## Brand Commitments
Nama "SIP-P2K2" dan sub-label "Pendamping PKH". Tidak ada logo/brand guideline resmi selain itu. Laporan memakai logo kiri/kanan yang diunggah pengguna (Kemensos, PKH).

## Evidence on Hand
Data KPM nyata bersifat sensitif (nama, NIK, KK) — mockup wajib memakai data contoh sintetis berlabel. Contoh laporan: `Laporan_Bulanan_RajekKidul_2026-05-12.pdf`.

## Product Principles
1. Lapangan dulu: aksi paling sering (tandai hadir) harus satu ketukan dan terbaca di bawah terik.
2. Status selalu satu arti: hijau = hadir, kuning = sakit, merah = alfa — warna tidak dipakai untuk dekorasi.
3. Dokumen dinas adalah hasil akhir: tiap layar mengarah ke laporan yang tuntas.
4. Data warga dijaga: tampilkan secukupnya, jangan berlebihan.
5. Tidak ada yang hilang diam-diam: konfirmasi jelas untuk hapus/arsip, pratinjau sebelum import/cetak.

## Accessibility & Inclusion
Dipakai di luar ruangan di HP: kontras tinggi, target sentuh ≥44px, teks isi tidak di bawah 12px. Hormati prefers-reduced-motion (sudah ada).
