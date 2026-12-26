import React, { useEffect, useState } from 'react';
import { ArrowSquareOutIcon, CameraSlashIcon, CircleNotchIcon, EyeIcon, ImageBrokenIcon, ImageIcon, PencilSimpleIcon, ThermometerSimpleIcon, TrashIcon, XIcon } from '@phosphor-icons/react';
import { archivedStatus, isLegacyAttendance, namaRapi, ringkasMateri } from '../../utils/helpers';
import { adaFotoSesi } from '../../utils/historyMedia';
import { HARI, bulanTahun, cacahSesi, detailSesi, tanggalLokal } from '../../utils/riwayat';
import DateBlock from './DateBlock';
import { BilahKehadiran } from './KehadiranSesi';
import TandaGeotag from './TandaGeotag';

/** Kepala rincian: blok tanggal, kelompok, bulan, dan jam. */
export function KepalaSesi({ sesi }) {
  const tgl = tanggalLokal(sesi.date);
  const jam = [sesi.jamMulai, sesi.jamSelesai].filter(Boolean).map((j) => String(j).replace(':', '.')).join('–');
  return (
    <div className="flex items-center gap-3.5 min-w-0">
      {tgl && <DateBlock day={String(tgl.getDate()).padStart(2, '0')} label={HARI[tgl.getDay()]} />}
      <div className="min-w-0">
        <h2 className="break-words text-xl font-extrabold tracking-tight leading-snug">{sesi.groupName}</h2>
        <p className="mt-0.5 text-sm font-medium text-gray-600 dark:text-gray-400 tabular-nums">{[bulanTahun(sesi.date), jam].filter(Boolean).join(', ')}</p>
      </div>
    </div>
  );
}

/**
 * Foto sesi. Sesi lama menyimpan foto di dokumennya; sesi baru mengambilnya dari koleksi
 * terpisah, jadi baru diunduh saat rinciannya dibuka. Pakai `key={sesi.id}`.
 */
function Foto({ sesi, loadPhoto }) {
  const punya = adaFotoSesi(sesi);
  const [muat, setMuat] = useState(null); // null = belum selesai | { foto }
  const foto = sesi.fotoKegiatan || (punya && muat?.foto) || null;
  useEffect(() => {
    if (sesi.fotoKegiatan || !punya) return undefined;
    let batal = false;
    Promise.resolve(loadPhoto(sesi)).catch(() => null).then((f) => { if (!batal) setMuat({ foto: f || null }); });
    return () => { batal = true; };
  }, [sesi, punya, loadPhoto]);

  const Ikon = !punya ? CameraSlashIcon : muat && !foto ? ImageBrokenIcon : ImageIcon;
  return (
    <div className="flex items-center gap-3.5">
      {foto
        ? <img src={foto} alt={`Foto kegiatan ${sesi.groupName}`} className="w-[88px] h-16 rounded-xl object-cover shrink-0 bg-gray-100 dark:bg-gray-800" />
        : <span className="w-[88px] h-16 rounded-xl shrink-0 flex items-center justify-center bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400"><Ikon size={24} /></span>}
      <div className="min-w-0">
        <p className="text-sm font-bold">Foto kegiatan</p>
        <p className="mt-0.5 text-[13px] font-semibold text-gray-600 dark:text-gray-400">
          {foto ? <TandaGeotag foto={foto} />
            : !punya ? <span className="text-sakit-600 dark:text-sakit-300">Belum ada. Tambahkan lewat Ubah sesi.</span>
              : muat ? 'Foto gagal dimuat. Periksa koneksi.'
                : <span className="inline-flex items-center gap-1.5"><CircleNotchIcon size={14} className="animate-spin" />Memuat foto…</span>}
        </p>
      </div>
    </div>
  );
}

export function IsiSesi({ sesi, loadPhoto }) {
  const c = cacahSesi(sesi);
  const tidakHadir = detailSesi(sesi).filter((d) => archivedStatus(d) !== 'HADIR');
  const info = [['Tempat', sesi.tempat], ['Pemateri', sesi.pemateri], ['SIKS-NG', sesi.siks === 'sudah' ? 'Sudah diinput' : 'Belum diinput']];
  return (
    <div className="divide-y divide-gray-200 dark:divide-gray-800">
      <div className="pb-5 space-y-4">
        <p className="break-words text-[15px] font-bold leading-snug">{ringkasMateri(sesi.materi) || 'Materi belum diisi'}</p>
        <Foto key={sesi.id} sesi={sesi} loadPhoto={loadPhoto} />
      </div>
      <div className="py-5">
        <p className="flex items-baseline gap-2.5">
          <span className="font-num font-bold text-[40px] leading-[0.9] tabular-nums">{c.hadir}</span>
          <span className="text-sm font-medium text-gray-600 dark:text-gray-400">dari {c.total} KPM hadir</span>
        </p>
        <BilahKehadiran c={c} className="mt-3 h-2" />
        {tidakHadir.length > 0 && (
          <ul className="mt-3">
            {tidakHadir.map((d, i) => {
              const sakit = archivedStatus(d) === 'SAKIT';
              return (
                <li key={d.kpmId ?? i} className="py-1.5 flex items-start justify-between gap-3 text-sm">
                  <span className="min-w-0 break-words font-semibold">{namaRapi(d.name)}</span>
                  {isLegacyAttendance(d)
                    ? <span className="shrink-0 font-semibold text-gray-600 dark:text-gray-400">Tidak hadir</span>
                    : <span className={`shrink-0 inline-flex items-center gap-1.5 font-bold ${sakit ? 'text-sakit-600 dark:text-sakit-300' : 'text-alfa-600 dark:text-alfa-400'}`}>{sakit ? <ThermometerSimpleIcon size={15} weight="bold" /> : <XIcon size={15} weight="bold" />}{sakit ? 'Sakit' : 'Alfa'}</span>}
                </li>
              );
            })}
          </ul>
        )}
        {c.takPasti > 0 && <p className="mt-2 text-[13px] font-medium leading-normal text-gray-600 dark:text-gray-400">Data lama tidak mencatat sakit atau alfa. Pastikan lewat Ubah sesi sebelum input SIKS-NG.</p>}
      </div>
      <dl className="pt-5 grid grid-cols-[72px_1fr] gap-x-3 gap-y-2.5 text-sm">
        {info.map(([k, v]) => (
          <React.Fragment key={k}>
            <dt className="font-medium text-gray-600 dark:text-gray-400">{k}</dt>
            <dd className="min-w-0 break-words font-semibold">{v || 'Belum diisi'}</dd>
          </React.Fragment>
        ))}
      </dl>
    </div>
  );
}

export function AksiSesi({ sesi, onInputSiks, onUbah, onHapus }) {
  const sudah = sesi.siks === 'sudah';
  return (
    <>
      <button type="button" onClick={onInputSiks} className={`w-full h-12 rounded-xl text-[15px] font-bold flex items-center justify-center gap-2 transition active:scale-[0.98] ${sudah ? 'border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800' : 'bg-dongker-600 hover:bg-dongker-700 text-white dark:bg-dongker-300 dark:text-dongker-950 dark:hover:bg-dongker-200'}`}>
        {sudah ? <><EyeIcon size={20} />Lihat isian SIKS-NG</> : <><ArrowSquareOutIcon size={20} />Input ke SIKS-NG</>}
      </button>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button type="button" onClick={onUbah} className="h-11 rounded-xl border border-gray-300 dark:border-gray-700 text-sm font-bold flex items-center justify-center gap-2 hover:bg-gray-50 dark:hover:bg-gray-800 transition active:scale-[0.98]"><PencilSimpleIcon size={18} />Ubah sesi</button>
        <button type="button" onClick={onHapus} className="h-11 rounded-xl text-sm font-bold flex items-center justify-center gap-2 text-alfa-600 hover:bg-alfa-50 dark:text-alfa-400 dark:hover:bg-alfa-950 transition active:scale-[0.98]"><TrashIcon size={18} />Hapus</button>
      </div>
    </>
  );
}
