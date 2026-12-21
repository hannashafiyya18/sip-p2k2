import React, { useState } from 'react';
import { GitMerge, Pencil, ArrowRight, ArrowDown, CircleCheck, Info, X, ChevronDown, Loader2 } from 'lucide-react';

/**
 * Dialog Ganti nama / Gabungkan kelompok. Di HP tampil sebagai panel dari bawah.
 * Menggabungkan = memindahkan semua KPM `from` ke `to`, lalu `from` hilang dari daftar.
 * Sesi Riwayat tidak diubah kecuali pendamping mencentang opsinya.
 */
export default function GroupActionDialog({ mode, from: initialFrom, to: initialTo = '', groups, sessionCounts = {}, onClose, onConfirm }) {
  const counts = Object.fromEntries(groups.map((g) => [g.name, g.count]));
  const names = groups.map((g) => g.name);
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo || (mode === 'rename' ? initialFrom : names.find((n) => n !== initialFrom) || ''));
  const [includeHistory, setIncludeHistory] = useState(false);
  const [busy, setBusy] = useState(false);

  const target = to.replace(/\s+/g, ' ').trim();
  const isMerge = mode === 'merge' || (target !== from && names.includes(target));
  const sessions = sessionCounts[from] || 0;
  const valid = target && target !== from;
  const moved = counts[from] || 0;

  const submit = async (e) => {
    e.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    const ok = await onConfirm(from, target, { includeHistory });
    setBusy(false);
    if (ok) onClose();
  };

  const groupSelect = (value, onChange, exclude, label) => (
    <div className="relative">
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}
        className="w-full appearance-none bg-transparent pr-7 text-base font-extrabold text-gray-900 dark:text-white focus:outline-none">
        {names.filter((n) => n !== exclude).map((n) => <option key={n} value={n}>{n}</option>)}
      </select>
      <ChevronDown size={16} className="absolute right-0 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
    </div>
  );

  return (
    <div className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-sm flex items-end md:items-center justify-center md:p-6 animate-in fade-in duration-200" role="dialog" aria-modal="true" aria-labelledby="group-dialog-title">
      <form onSubmit={submit} className="w-full md:max-w-[560px] bg-white dark:bg-gray-900 rounded-t-[20px] md:rounded-[20px] shadow-2xl overflow-hidden animate-in slide-in-from-bottom-8 md:zoom-in-95 duration-200">
        <div className="md:hidden flex justify-center pt-2.5"><span className="w-10 h-1 rounded bg-gray-200 dark:bg-gray-700" /></div>
        <div className="flex items-center gap-3 px-5 md:px-6 pt-4 md:pt-6 pb-2">
          <span className="hidden md:flex w-10 h-10 rounded-[10px] bg-dongker-50 dark:bg-dongker-900/60 text-dongker-600 dark:text-dongker-300 items-center justify-center shrink-0">{isMerge ? <GitMerge size={20} /> : <Pencil size={18} />}</span>
          <div className="flex-1 min-w-0">
            <h3 id="group-dialog-title" className="text-lg font-extrabold text-gray-900 dark:text-white">{mode === 'merge' ? 'Gabungkan kelompok' : 'Ganti nama kelompok'}</h3>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">{mode === 'merge' ? 'KPM dari kelompok sumber dipindah, lalu kelompok sumber hilang dari daftar.' : `Berlaku untuk ${moved} KPM di kelompok ini.`}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Tutup" className="hidden md:flex w-9 h-9 rounded-lg items-center justify-center text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"><X size={20} /></button>
        </div>

        <div className="px-5 md:px-6 py-3 flex flex-col gap-3.5">
          {mode === 'merge' ? (
            <>
              <div className="flex flex-col md:flex-row md:items-center gap-2.5">
                <div className="flex-1 rounded-2xl bg-sakit-50 dark:bg-sakit-900/20 p-3.5">
                  <p className="text-[10px] font-extrabold text-gray-500">DARI (DIHAPUS)</p>
                  {groupSelect(from, (v) => { setFrom(v); if (v === to) setTo(names.find((n) => n !== v) || ''); }, null, 'Kelompok sumber')}
                  <p className="text-xs font-semibold text-gray-600 dark:text-gray-300">{counts[from] || 0} KPM · {sessions} sesi di Riwayat</p>
                </div>
                <ArrowRight size={20} className="hidden md:block text-gray-400 shrink-0" />
                <ArrowDown size={18} className="md:hidden self-center text-gray-400" />
                <div className="flex-1 rounded-2xl bg-dongker-50 dark:bg-dongker-900/40 p-3.5">
                  <p className="text-[10px] font-extrabold text-gray-500">KE (DIPERTAHANKAN)</p>
                  {groupSelect(to, setTo, from, 'Kelompok tujuan')}
                  <p className="text-xs font-semibold text-gray-600 dark:text-gray-300">{counts[to] || 0} KPM · {sessionCounts[to] || 0} sesi di Riwayat</p>
                </div>
              </div>
              {valid && (
                <p className="flex items-center gap-2.5 rounded-xl border border-gray-200 dark:border-gray-700 px-3.5 py-3 text-[13px] font-extrabold text-gray-900 dark:text-white">
                  <CircleCheck size={16} className="text-hadir-600 shrink-0" /> Hasil: {target} berisi {(counts[target] || 0) + moved} KPM
                </p>
              )}
            </>
          ) : (
            <>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-bold text-gray-500">Nama baru</span>
                <input autoFocus list="group-rename-opts" value={to} onChange={(e) => setTo(e.target.value)} maxLength={60}
                  className="h-12 px-3.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-base font-bold text-gray-900 dark:text-white" />
                <datalist id="group-rename-opts">{names.filter((n) => n !== from).map((n) => <option key={n} value={n} />)}</datalist>
              </label>
              {isMerge && valid && (
                <p className="flex gap-2 rounded-xl bg-sakit-50 dark:bg-sakit-900/20 px-3.5 py-3 text-xs font-semibold text-sakit-800 dark:text-sakit-200">
                  <Info size={15} className="shrink-0" /> Nama "{target}" sudah dipakai — {moved} KPM akan digabung ke kelompok tersebut ({(counts[target] || 0) + moved} KPM).
                </p>
              )}
            </>
          )}

          {sessions > 0 && (
            <label className="flex gap-3 rounded-xl bg-gray-100 dark:bg-gray-800 p-3.5 cursor-pointer">
              <input type="checkbox" checked={includeHistory} onChange={(e) => setIncludeHistory(e.target.checked)} className="w-5 h-5 mt-0.5 rounded accent-dongker-600 shrink-0" />
              <span>
                <span className="block text-[13px] font-extrabold text-gray-900 dark:text-white">Ubah juga nama kelompok di {sessions} sesi Riwayat</span>
                <span className="block text-xs font-medium text-gray-500 dark:text-gray-400 mt-0.5">Biarkan kosong jika sesi tersebut sudah dicetak atau dikirim ke SIKS-NG dengan nama lama.</span>
              </span>
            </label>
          )}
        </div>

        <div className="flex gap-2.5 md:justify-end px-5 md:px-6 pt-3 pb-[max(env(safe-area-inset-bottom),20px)] md:py-4 md:bg-gray-50 md:dark:bg-gray-950/40 md:border-t border-gray-200 dark:border-gray-800">
          <button type="button" onClick={onClose} className="h-12 md:h-11 px-4 rounded-xl bg-dongker-50 dark:bg-dongker-900/50 text-dongker-600 dark:text-dongker-300 font-bold text-sm flex items-center gap-2"><X size={16} /> Batal</button>
          <button type="submit" disabled={!valid || busy} className="flex-1 md:flex-none h-12 md:h-11 px-5 rounded-xl bg-dongker-600 hover:bg-dongker-700 text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-45">
            {busy ? <Loader2 size={16} className="animate-spin" /> : isMerge ? <GitMerge size={16} /> : <Pencil size={16} />}
            {isMerge ? `Gabungkan ${moved} KPM` : 'Simpan nama'}
          </button>
        </div>
      </form>
    </div>
  );
}
