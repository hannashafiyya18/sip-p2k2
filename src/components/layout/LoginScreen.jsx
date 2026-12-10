import React from 'react';
import { Check, FileText, RefreshCw, ShieldCheck } from 'lucide-react';
import AppLogo from '../ui/AppLogo';

// Layar masuk. HP: panggung dongker bergradasi + lembar putih di bawah.
// Laptop (lg ke atas): dua kolom — panggung kiri (judul + cuplikan aplikasi), form masuk di kanan.
// Nama di kartu cuplikan hanya contoh rekaan (dekoratif, aria-hidden), bukan data KPM.
const CONTOH_ANGGOTA = [
  { ini: 'SW', nama: 'Ibu Sri W.', hadir: true },
  { ini: 'PT', nama: 'Ibu Partini', hadir: true },
  { ini: 'NG', nama: 'Ibu Ngatini', hadir: false },
];

const KEPERCAYAAN = [
  { Icon: RefreshCw, pendek: 'Sinkron HP & laptop', judul: 'Tersinkron otomatis', isi: 'Mulai di HP saat pertemuan, lanjut rekap di laptop.' },
  { Icon: ShieldCheck, pendek: 'Tersimpan di akun Google', judul: 'Tersimpan di akun Google Anda', isi: 'Data KPM tidak dibagikan ke pihak lain.' },
];

const bayangan = 'shadow-[0_18px_40px_rgba(5,11,36,0.35)]';

export default function LoginScreen({ onLogin, children }) {
  const kartuAbsen = (
    <div className={`relative w-[300px] rounded-[20px] bg-white p-[18px] text-gray-900 ${bayangan} flex flex-col gap-3.5`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[15px] font-extrabold leading-tight">Pertemuan P2K2</p>
          <p className="text-xs font-semibold text-gray-500 mt-0.5">Kelompok Melati · Sesi 11</p>
        </div>
        <div className="rounded-[10px] bg-dongker-50 px-2.5 py-1 text-center text-dongker-600">
          <p className="text-[10px] font-extrabold tracking-wider leading-none">DES</p>
          <p className="font-num text-[22px] font-bold leading-none mt-0.5">10</p>
        </div>
      </div>
      <div>
        <div className="flex items-baseline justify-between">
          <span className="text-xs font-semibold text-gray-600">Kehadiran</span>
          <span className="font-num text-[15px] font-bold text-hadir-600">18 / 22</span>
        </div>
        <div className="mt-1.5 h-2 rounded-full bg-gray-100">
          <div className="h-2 w-[82%] rounded-full bg-hadir-500" />
        </div>
      </div>
      {CONTOH_ANGGOTA.map(a => (
        <div key={a.ini} className="flex items-center gap-2.5">
          <span className="grid size-[30px] place-items-center rounded-full bg-dongker-50 text-[11px] font-extrabold text-dongker-600">{a.ini}</span>
          <span className="flex-1 text-[13px] font-semibold">{a.nama}</span>
          <span className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${a.hadir ? 'bg-hadir-50 text-hadir-600' : 'bg-sakit-50 text-sakit-600'}`}>
            <span className={`size-1.5 rounded-full ${a.hadir ? 'bg-hadir-600' : 'bg-sakit-600'}`} />
            {a.hadir ? 'Hadir' : 'Sakit'}
          </span>
        </div>
      ))}
    </div>
  );

  const notifSiks = (
    <div className="relative inline-flex items-center gap-2 rounded-[14px] border border-white/10 bg-dongker-800 px-3.5 py-2.5 shadow-[0_10px_24px_rgba(5,11,36,0.4)]">
      <span className="grid size-[22px] place-items-center rounded-full bg-hadir-400 text-dongker-800"><Check size={14} strokeWidth={3} /></span>
      <span className="text-[12.5px] font-bold text-white">Laporan terkirim ke SIKS-NG</span>
    </div>
  );

  return (
    <div className="min-h-screen font-sans flex flex-col lg:flex-row bg-[linear-gradient(225deg,#2B4BA3_0%,#17295E_55%,#0C1636_100%)] lg:bg-white">
      {/* Panggung: gradasi, cahaya, cuplikan aplikasi */}
      <section className="relative flex-1 lg:flex-none lg:w-[54%] overflow-hidden text-white lg:bg-[linear-gradient(225deg,#2B4BA3_0%,#17295E_55%,#0C1636_100%)] flex flex-col px-6 pt-6 pb-14 lg:px-16 lg:pt-14 lg:pb-14">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -right-40 -top-24 size-[520px] lg:-right-48 lg:-top-80 lg:size-[900px] rounded-full bg-[radial-gradient(closest-side,rgba(91,127,240,0.6),transparent)]" />
          <div className="absolute -left-36 top-1/3 size-[400px] lg:-left-72 lg:top-[42%] lg:size-[780px] rounded-full bg-[radial-gradient(closest-side,rgba(76,201,130,0.24),transparent)]" />
          <div className="hidden lg:block absolute left-40 top-[38%] w-[560px] h-[480px] rounded-full bg-[radial-gradient(closest-side,rgba(124,155,255,0.3),transparent)]" />
          <div className="hidden lg:block absolute -right-36 -top-44 size-[520px] rounded-full border-[1.5px] border-white/[0.14]" />
          <div className="hidden lg:block absolute -right-2 -top-16 size-[320px] rounded-full border-[1.5px] border-white/10" />
        </div>

        <div className="relative flex items-center gap-2.5 lg:gap-3">
          <AppLogo size={36} onDark className="lg:hidden" />
          <AppLogo size={40} onDark className="hidden lg:block" />
          <div>
            <p className="font-extrabold text-[17px] lg:text-lg leading-tight tracking-tight">SIP-P2K2</p>
            <p className="hidden lg:block text-[12.5px] font-semibold text-dongker-200">Pendamping PKH · Mlati</p>
          </div>
        </div>

        <div className="relative hidden lg:block mt-16 max-w-[600px]">
          <p className="font-extrabold text-[46px] leading-[1.08] tracking-[-0.03em]">Absen sekali ketuk, laporan langsung jadi.</p>
          <p className="mt-4 max-w-[520px] text-[17px] leading-relaxed text-dongker-200">Satu tempat untuk absensi P2K2, jurnal pendampingan, graduasi, dan kiriman ke SIKS-NG.</p>
        </div>

        <div aria-hidden="true" className="relative flex-1 lg:flex-none max-lg:[@media(max-height:700px)]:hidden flex items-center justify-center lg:justify-start lg:items-start gap-10 pt-10 lg:pt-16">
          <div className="relative lg:mt-8">
            <div className="lg:hidden absolute -top-6 left-6 right-6 h-16 rounded-[18px] bg-white/[0.12]" />
            <div className="lg:hidden absolute -top-3 left-3 right-3 h-16 rounded-[19px] bg-white/[0.28]" />
            {kartuAbsen}
            <div className="lg:hidden relative -mt-4 flex justify-center">{notifSiks}</div>
          </div>
          <div className="hidden lg:flex flex-col items-start">
            <div className={`w-[290px] rotate-[4deg] rounded-[20px] bg-white p-5 text-gray-900 ${bayangan}`}>
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-dongker-50 text-dongker-600"><FileText size={20} /></span>
                <div>
                  <p className="text-[15px] font-extrabold leading-tight">Laporan Desember</p>
                  <p className="text-xs font-semibold text-gray-500 mt-0.5">Siap cetak · format dinas</p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {[['82%', 'Hadir', 'text-hadir-600'], ['11', 'Sesi', ''], ['221', 'KPM', '']].map(([v, l, c]) => (
                  <div key={l} className="rounded-xl bg-gray-100 px-3 py-2.5">
                    <p className={`font-num text-2xl font-bold leading-none ${c}`}>{v}</p>
                    <p className="text-[11.5px] font-semibold text-gray-500 mt-1">{l}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-12 ml-6">{notifSiks}</div>
          </div>
        </div>
      </section>

      {/* Form masuk */}
      <section className="relative z-10 -mt-7 lg:mt-0 rounded-t-[28px] lg:rounded-none bg-white text-gray-900 lg:flex-1 lg:flex lg:items-center lg:justify-center px-6 pt-8 pb-7 lg:p-16">
        <div className="w-full max-w-md mx-auto lg:mx-0 lg:max-w-[400px] flex flex-col gap-[22px] lg:gap-7">
          <AppLogo size={56} className="hidden lg:block" />
          <div>
            <p className="lg:hidden text-[11.5px] font-extrabold tracking-[0.12em] text-hadir-600 mb-2">PENDAMPING PKH · MLATI</p>
            <h1 className="font-extrabold text-[28px] lg:text-[34px] leading-tight tracking-[-0.03em]">Selamat datang kembali</h1>
            <p className="lg:hidden mt-2 text-[15px] leading-relaxed text-gray-600">Absen, jurnal, dan laporan P2K2 dalam satu tempat — dari balai warga sampai berkas dinas.</p>
            <p className="hidden lg:block mt-2.5 text-base leading-relaxed text-gray-600">Masuk dengan akun Google yang Anda pakai di HP agar data kelompok ikut tersinkron.</p>
          </div>
          <button onClick={onLogin} className="w-full h-[54px] lg:h-14 rounded-[14px] bg-dongker-600 text-white font-bold text-base hover:bg-dongker-700 active:scale-[0.98] transition flex items-center justify-center gap-3">
            <span className="grid size-7 lg:size-[30px] place-items-center rounded-full bg-white">
              <svg viewBox="0 0 48 48" width="17" height="17" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
              </svg>
            </span>
            Masuk dengan Google
          </button>
          <div className="hidden lg:block h-px bg-gray-200" />
          <ul className="flex flex-wrap lg:flex-col justify-center gap-x-4 gap-y-2 lg:gap-3.5">
            {/* eslint-disable-next-line no-unused-vars -- Icon dipakai sebagai komponen JSX */}
            {KEPERCAYAAN.map(({ Icon, pendek, judul, isi }) => (
              <li key={judul} className="flex items-center lg:items-start gap-1.5 lg:gap-3">
                <span className="lg:grid lg:size-[34px] lg:place-items-center lg:rounded-[10px] lg:bg-hadir-50 text-gray-500 lg:text-hadir-600">
                  <Icon size={15} className="lg:size-[17px]" />
                </span>
                <span className="lg:hidden text-xs font-semibold text-gray-500">{pendek}</span>
                <span className="hidden lg:block">
                  <span className="block text-sm font-bold">{judul}</span>
                  <span className="block text-[13px] leading-snug text-gray-500 mt-0.5">{isi}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="hidden lg:block absolute bottom-6 inset-x-0 text-center text-xs font-semibold text-gray-500">Kecamatan Mlati · Kabupaten Sleman</p>
      </section>
      {children}
    </div>
  );
}
