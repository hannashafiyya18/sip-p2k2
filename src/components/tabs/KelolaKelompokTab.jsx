import React, { useMemo, useState } from 'react';
import { Search, Sparkles, GitMerge, Pencil, Plus, TriangleAlert, ChevronRight, ArrowRightLeft, FileUp, History, CheckCheck, Check, Minus, MapPin, Layers, Loader2 } from 'lucide-react';
import PageHead from '../ui/PageHead';
import GroupActionDialog from '../ui/GroupActionDialog';
import { findSimilarGroups, addressSuggestsGroup, maskNik } from '../../utils/importKpm';

const COMP_SHORT = { balita: 'Balita', sd: 'SD', smp: 'SMP', sma: 'SMA', disabilitas: 'Disab.', lansia: 'Lansia', hamil: 'Bumil' };
const compText = (c = {}) => Object.entries(c).filter(([, n]) => n > 0).map(([k, n]) => `${n} ${COMP_SHORT[k] || k}`).join(' · ') || '—';
const fmtDate = (d) => { try { return new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }); } catch { return ''; } };

/**
 * Tab Kelola Kelompok: rapikan nama kelompok, gabungkan yang kembar,
 * dan pindahkan KPM yang salah kelompok (mis. salah pemetaan saat import).
 * HP: daftar -> detail. Laptop: daftar dan detail berdampingan.
 */
export default function KelolaKelompokTab({ data, history, onRename, onMove, onOpenImport, onAddKpm }) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [picked, setPicked] = useState(() => new Set());
  const [moveTo, setMoveTo] = useState('');
  const [moving, setMoving] = useState(false);
  const [dialog, setDialog] = useState(null); // { mode, from, to }

  const groups = useMemo(() => {
    const m = new Map();
    for (const k of data) { const g = k.group || 'Umum'; m.set(g, (m.get(g) || 0) + 1); }
    return [...m.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name));
  }, [data]);
  const names = useMemo(() => groups.map((g) => g.name), [groups]);
  const similarPairs = useMemo(() => findSimilarGroups(names), [names]);
  const similarSet = useMemo(() => new Set(similarPairs.flat()), [similarPairs]);
  const sessionCounts = useMemo(() => {
    const c = {};
    for (const h of history) if (h.groupName) c[h.groupName] = (c[h.groupName] || 0) + 1;
    return c;
  }, [history]);
  const lastSession = useMemo(() => {
    const c = {};
    for (const h of history) if (h.groupName && (!c[h.groupName] || new Date(h.date) > new Date(c[h.groupName]))) c[h.groupName] = h.date;
    return c;
  }, [history]);

  const current = selected && names.includes(selected) ? selected : null;
  const members = useMemo(() => (current ? data.filter((k) => (k.group || 'Umum') === current).sort((a, b) => a.name.localeCompare(b.name)) : []), [data, current]);
  const hints = useMemo(() => {
    const h = new Map();
    for (const k of members) { const s = addressSuggestsGroup(k, names); if (s) h.set(k.id, s); }
    return h;
  }, [members, names]);
  const pickedIds = members.filter((k) => picked.has(k.id)).map((k) => k.id);
  const allPicked = members.length > 0 && pickedIds.length === members.length;
  const shown = groups.filter((g) => g.name.toLowerCase().includes(query.trim().toLowerCase()));

  const openGroup = (g) => { setSelected(g); setPicked(new Set()); setMoveTo(''); };
  const toggle = (id) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const toggleAll = () => setPicked(allPicked ? new Set() : new Set(members.map((k) => k.id)));
  const pickMismatched = () => {
    setPicked(new Set(hints.keys()));
    const targets = [...new Set(hints.values())];
    if (targets.length === 1) setMoveTo(targets[0]);
  };

  const doMove = async () => {
    if (!moveTo.trim() || pickedIds.length === 0) return;
    setMoving(true);
    const ok = await onMove(pickedIds, moveTo);
    setMoving(false);
    if (ok) { setPicked(new Set()); setMoveTo(''); }
  };

  const openMergeFromBanner = () => {
    const pair = similarPairs[0]; if (!pair) return;
    const sorted = [...pair].sort((a, b) => (groups.find((g) => g.name === a)?.count || 0) - (groups.find((g) => g.name === b)?.count || 0));
    setDialog({ mode: 'merge', from: sorted[0], to: sorted[sorted.length - 1] });
  };

  const confirmDialog = async (from, to, opts) => {
    const ok = await onRename(from, to, opts);
    if (ok && current === from) openGroup(to);
    return ok;
  };

  // ---------- Kepala ----------
  const head = current ? (
    <div className="xl:hidden">
      <PageHead
        title={current} onBack={() => openGroup(null)} backLabel="Kembali ke daftar kelompok"
        subtitle={`${members.length} KPM · ${sessionCounts[current] || 0} sesi di Riwayat`}
        fakta={[[members.length, 'KPM'], [sessionCounts[current] || 0, 'sesi di Riwayat']]}
      />
    </div>
  ) : null;

  return (
    <div className="flex flex-col gap-4 xl:gap-5">
      {head}
      <div className={current ? 'hidden xl:block' : ''}>
        <PageHead
          title="Kelola Kelompok"
          subtitle={`${groups.length} kelompok · ${data.length} KPM — rapikan nama, gabungkan yang kembar, pindahkan KPM yang salah kelompok.`}
          fakta={[[groups.length, 'kelompok'], [data.length, 'KPM']]}
          actions={<div className="hidden xl:flex gap-2">
            <button onClick={onOpenImport} className="shrink-0 h-11 px-4 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-dongker-600 dark:text-dongker-200 hover:bg-gray-50 dark:hover:bg-gray-800 font-bold text-sm flex items-center gap-2 transition"><FileUp size={17} /> Import ulang file koreksi</button>
            <button onClick={() => onAddKpm(current || '')} className="shrink-0 h-11 px-4 rounded-xl bg-dongker-600 hover:bg-dongker-700 text-white dark:bg-dongker-300 dark:text-dongker-950 dark:hover:bg-dongker-200 font-bold text-sm flex items-center gap-2 transition"><Plus size={17} /> Tambah KPM</button>
          </div>}
        />
        <p className="hidden md:block mt-4 text-sm text-gray-600 dark:text-gray-400">Rapikan nama, gabungkan yang kembar, pindahkan KPM yang salah kelompok.</p>
      </div>

      {similarPairs.length > 0 && !current && (
        <div className="flex flex-col xl:flex-row xl:items-center gap-3 rounded-2xl bg-sakit-50 dark:bg-sakit-900/20 px-4 py-3.5">
          <div className="flex gap-3 flex-1 min-w-0">
            <Sparkles size={18} className="text-sakit-600 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-gray-900 dark:text-white">{similarPairs.length} pasang nama kelompok mirip — kemungkinan salah tulis saat import</p>
              <p className="text-xs font-semibold text-sakit-700 dark:text-sakit-300 mt-0.5">{similarPairs.map((p) => p.join(' ↔ ')).join('  ·  ')}</p>
            </div>
          </div>
          <button onClick={openMergeFromBanner} className="h-10 px-4 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-100 font-bold text-[13px] flex items-center justify-center gap-2 shrink-0"><GitMerge size={15} /> Tinjau &amp; gabungkan</button>
        </div>
      )}

      {groups.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-8 text-center flex flex-col items-center gap-3">
          <Layers size={28} className="text-gray-400" />
          <p className="text-sm font-bold text-gray-700 dark:text-gray-200">Belum ada data KPM.</p>
          <button onClick={onOpenImport} className="h-11 px-5 rounded-xl bg-dongker-600 text-white font-bold text-sm flex items-center gap-2"><FileUp size={16} /> Import CSV / Excel</button>
          <button onClick={() => onAddKpm('')} className="h-11 px-5 rounded-xl text-dongker-600 dark:text-dongker-300 font-bold text-sm flex items-center gap-2 hover:bg-dongker-50 dark:hover:bg-dongker-900/50"><Plus size={16} /> Tambah satu per satu</button>
        </div>
      ) : (
        <div className="flex gap-4 xl:gap-[18px] items-start">
          {/* Daftar kelompok */}
          <div className={`${current ? 'hidden xl:flex' : 'flex'} w-full xl:w-[330px] shrink-0 flex-col gap-3 xl:gap-0 xl:rounded-2xl xl:bg-white xl:dark:bg-gray-800 xl:border border-gray-200 dark:border-gray-700 xl:overflow-hidden xl:sticky xl:top-6`}>
            <div className="xl:p-3 xl:border-b border-gray-200 dark:border-gray-700">
              <label className="flex items-center gap-2 h-11 xl:h-[38px] px-3.5 rounded-xl xl:rounded-[10px] bg-white xl:bg-gray-100 dark:bg-gray-900 border xl:border-0 border-gray-200 dark:border-gray-700">
                <Search size={16} className="text-gray-400" />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari kelompok…" aria-label="Cari kelompok" className="flex-1 min-w-0 bg-transparent text-sm font-medium text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none" />
              </label>
            </div>
            <div className="rounded-2xl xl:rounded-none bg-white dark:bg-gray-800 border xl:border-0 border-gray-200 dark:border-gray-700 overflow-hidden xl:max-h-[calc(100vh-260px)] xl:overflow-y-auto custom-scrollbar">
              {shown.map((g, i) => {
                const on = g.name === current;
                const flag = g.name === 'Umum' ? 'tanpa kelompok' : similarSet.has(g.name) ? 'mirip' : null;
                return (
                  <button key={g.name} onClick={() => openGroup(g.name)} aria-current={on ? 'true' : undefined}
                    className={`w-full h-[52px] xl:h-12 px-3.5 flex items-center gap-2.5 text-left transition ${i ? 'border-t border-gray-100 dark:border-gray-700/60' : ''} ${on ? 'bg-dongker-50 dark:bg-dongker-900/40 shadow-[inset_3px_0_0] shadow-dongker-600' : 'hover:bg-gray-50 dark:hover:bg-gray-700/40'}`}>
                    <span className={`text-sm xl:text-[13px] truncate ${on ? 'font-extrabold text-dongker-600 dark:text-dongker-300' : 'font-bold text-gray-900 dark:text-white'}`}>{g.name}</span>
                    {flag && <span className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-sakit-50 dark:bg-sakit-900/30 text-sakit-700 dark:text-sakit-300 text-[10px] font-extrabold"><TriangleAlert size={11} />{flag}</span>}
                    <span className="flex-1" />
                    <span className={`font-num font-bold text-[17px] xl:text-base ${on ? 'text-dongker-600 dark:text-dongker-300' : 'text-gray-500'}`}>{g.count}</span>
                    <ChevronRight size={16} className="text-gray-400 xl:hidden" />
                  </button>
                );
              })}
              {shown.length === 0 && <p className="px-4 py-6 text-center text-xs font-semibold text-gray-500">Tidak ada kelompok yang cocok.</p>}
            </div>
            <button onClick={() => onAddKpm('')} className="xl:hidden h-11 rounded-xl bg-dongker-600 text-white dark:bg-dongker-300 dark:text-dongker-950 font-bold text-sm flex items-center justify-center gap-2"><Plus size={16} /> Tambah KPM</button>
            <button onClick={onOpenImport} className="xl:hidden h-11 rounded-xl bg-dongker-50 dark:bg-dongker-900/50 text-dongker-600 dark:text-dongker-300 font-bold text-sm flex items-center justify-center gap-2"><FileUp size={16} /> Import ulang file koreksi</button>
          </div>

          {/* Detail kelompok */}
          <div className={`${current ? 'flex' : 'hidden xl:flex'} flex-1 min-w-0 flex-col xl:rounded-2xl xl:bg-white xl:dark:bg-gray-800 xl:border border-gray-200 dark:border-gray-700 xl:overflow-hidden`}>
            {!current ? (
              <div className="p-10 text-center flex flex-col items-center gap-2">
                <Layers size={28} className="text-gray-400" />
                <p className="text-sm font-bold text-gray-700 dark:text-gray-200">Pilih kelompok di kiri</p>
                <p className="text-xs font-medium text-gray-500">untuk mengganti nama, menggabungkan, atau memindahkan KPM.</p>
              </div>
            ) : (
              <>
                <div className="hidden xl:flex items-center gap-3 px-5 py-4 border-b border-gray-200 dark:border-gray-700">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-[22px] font-extrabold text-gray-900 dark:text-white truncate">{current}</h3>
                    <p className="text-xs font-semibold text-gray-500">{members.length} KPM · {sessionCounts[current] || 0} sesi di Riwayat{lastSession[current] ? ` · sesi terakhir ${fmtDate(lastSession[current])}` : ''}</p>
                  </div>
                  {actionButtons()}
                </div>
                <div className="xl:hidden grid grid-cols-2 gap-2 mb-2.5">
                  <button onClick={() => onAddKpm(current)} className="col-span-2 h-11 rounded-xl bg-dongker-600 text-white dark:bg-dongker-300 dark:text-dongker-950 font-bold text-sm flex items-center justify-center gap-2"><Plus size={16} /> Tambah KPM ke kelompok ini</button>
                  {actionButtons(true)}
                </div>

                {hints.size > 0 && (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-xl xl:rounded-none bg-sakit-50 dark:bg-sakit-900/20 px-3.5 xl:px-5 py-2.5 mb-2.5 xl:mb-0">
                    <p className="flex-1 text-xs font-semibold text-sakit-800 dark:text-sakit-200 flex gap-2"><MapPin size={14} className="shrink-0 mt-0.5" />{hints.size} KPM alamatnya menyebut kelompok lain — mungkin salah pemetaan.</p>
                    <button onClick={pickMismatched} className="text-xs font-extrabold text-sakit-700 dark:text-sakit-300 underline underline-offset-2 self-start sm:self-auto">Pilih {hints.size} KPM ini</button>
                  </div>
                )}

                <div className="flex items-center gap-3.5 px-1 xl:px-5 py-2 xl:py-2.5 xl:bg-gray-50 xl:dark:bg-gray-900/40 xl:border-b border-gray-200 dark:border-gray-700">
                  <button onClick={toggleAll} aria-label={allPicked ? 'Batal pilih semua' : 'Pilih semua'} className={`w-[18px] h-[18px] rounded-[5px] flex items-center justify-center shrink-0 ${pickedIds.length ? 'bg-dongker-600 text-white' : 'border-[1.5px] border-gray-400 bg-white dark:bg-gray-900'}`}>
                    {allPicked ? <Check size={13} strokeWidth={3} /> : pickedIds.length ? <Minus size={13} strokeWidth={3} /> : null}
                  </button>
                  <span className="xl:hidden text-[13px] font-extrabold text-dongker-600 dark:text-dongker-300 flex-1">{pickedIds.length ? `${pickedIds.length} dipilih` : 'Pilih KPM untuk dipindah'}</span>
                  <span className="hidden xl:block w-[220px] text-[10px] font-extrabold text-gray-500">NAMA KPM</span>
                  <span className="hidden xl:block w-[120px] text-[10px] font-extrabold text-gray-500">NIK</span>
                  <span className="hidden xl:block flex-1 text-[10px] font-extrabold text-gray-500">ALAMAT</span>
                  <span className="hidden 2xl:block w-[130px] text-[10px] font-extrabold text-gray-500">KOMPONEN</span>
                </div>

                <div className="flex flex-col gap-2 xl:gap-0 xl:max-h-[calc(100vh-360px)] xl:overflow-y-auto custom-scrollbar">
                  {members.map((k) => {
                    const on = picked.has(k.id); const hint = hints.get(k.id);
                    return (
                      <label key={k.id} className={`flex items-center gap-3 xl:gap-3.5 p-3 xl:px-5 xl:py-0 xl:min-h-[52px] cursor-pointer rounded-2xl xl:rounded-none border xl:border-0 xl:border-b transition ${on ? 'bg-dongker-50 dark:bg-dongker-900/40 border-dongker-600 xl:border-gray-100 dark:xl:border-gray-700/60' : 'bg-white dark:bg-gray-800 xl:bg-transparent border-gray-200 xl:border-gray-100 dark:border-gray-700 dark:xl:border-gray-700/60 hover:xl:bg-gray-50 dark:hover:xl:bg-gray-700/30'}`}>
                        <input type="checkbox" checked={on} onChange={() => toggle(k.id)} className="sr-only" />
                        <span aria-hidden className={`w-[22px] h-[22px] xl:w-[18px] xl:h-[18px] rounded-md xl:rounded-[5px] flex items-center justify-center shrink-0 ${on ? 'bg-dongker-600 text-white' : 'border-[1.5px] border-gray-400 bg-white dark:bg-gray-900'}`}>{on && <Check size={14} strokeWidth={3} />}</span>
                        <span className="flex-1 xl:flex-none xl:w-[220px] min-w-0 flex items-center gap-2.5">
                          <span className={`hidden xl:flex w-7 h-7 rounded-lg items-center justify-center text-[13px] font-extrabold text-white shrink-0 ${on ? 'bg-dongker-600' : 'bg-hadir-600'}`}>{k.name.charAt(0)}</span>
                          <span className="min-w-0">
                            <span className="block text-sm xl:text-[13px] font-extrabold text-gray-900 dark:text-white truncate">{k.name}</span>
                            <span className="xl:hidden flex items-center gap-1 text-xs mt-0.5"><MapPin size={12} className={hint ? 'text-sakit-600' : 'text-gray-400'} /><span className={`truncate ${hint ? 'font-bold text-sakit-700 dark:text-sakit-300' : 'font-medium text-gray-500'}`}>{k.address && k.address !== '-' ? k.address : 'Alamat kosong'}</span></span>
                            {hint && <span className="xl:hidden inline-block mt-1 px-1.5 rounded-md bg-sakit-50 dark:bg-sakit-900/30 text-sakit-700 dark:text-sakit-300 text-[10px] font-extrabold">alamat menyebut {hint}</span>}
                          </span>
                        </span>
                        <span className="hidden xl:block w-[120px] font-num font-semibold text-[13px] text-gray-600 dark:text-gray-300">{maskNik(String(k.nik || '').replace(/\D/g, ''))}</span>
                        <span className="hidden xl:flex flex-1 min-w-0 flex-col items-start gap-0.5 py-2">
                          <span className={`text-xs truncate max-w-full ${hint ? 'font-bold text-sakit-700 dark:text-sakit-300' : 'font-medium text-gray-600 dark:text-gray-300'}`}>{k.address && k.address !== '-' ? k.address : '—'}</span>
                          {hint && <span className="px-1.5 rounded-md bg-sakit-50 dark:bg-sakit-900/30 text-sakit-700 dark:text-sakit-300 text-[10px] font-extrabold">alamat menyebut {hint}</span>}
                        </span>
                        <span className="hidden 2xl:block w-[130px] text-xs font-semibold text-gray-600 dark:text-gray-300 truncate">{compText(k.components)}</span>
                      </label>
                    );
                  })}
                </div>

                {pickedIds.length > 0 && (
                  <div className="sticky bottom-[84px] md:bottom-4 xl:bottom-0 z-20 mt-3 xl:mt-0 rounded-2xl xl:rounded-none bg-dongker-600 dark:bg-dongker-800 text-white px-4 xl:px-5 py-3.5 flex flex-col xl:flex-row xl:items-center gap-2.5 xl:gap-3.5 shadow-xl xl:shadow-none">
                    <div className="flex items-center gap-2 xl:contents">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/15 text-[13px] font-extrabold"><CheckCheck size={15} />{pickedIds.length} KPM dipilih</span>
                      <span className="text-[13px] font-semibold text-dongker-200">Pindahkan ke</span>
                      <span className="flex-1 xl:hidden" />
                      <button onClick={() => setPicked(new Set())} className="xl:hidden text-[13px] font-extrabold">Batal</button>
                    </div>
                    <div className="flex gap-2 xl:contents">
                      <input list="kelola-move-opts" value={moveTo} onChange={(e) => setMoveTo(e.target.value)} placeholder="Pilih / ketik kelompok…" aria-label="Kelompok tujuan"
                        className="flex-1 xl:flex-none xl:w-[240px] min-w-0 h-11 xl:h-10 px-3 rounded-xl xl:rounded-[10px] bg-white dark:bg-gray-900 text-sm font-extrabold text-gray-900 dark:text-white placeholder:text-gray-400 placeholder:font-semibold" />
                      <datalist id="kelola-move-opts">{names.filter((n) => n !== current).map((n) => <option key={n} value={n}>{groups.find((g) => g.name === n)?.count} KPM</option>)}</datalist>
                      <span className="hidden xl:block flex-1" />
                      <button onClick={() => setPicked(new Set())} className="hidden xl:block text-[13px] font-bold text-dongker-200 hover:text-white px-1.5">Batal pilih</button>
                      <button onClick={doMove} disabled={!moveTo.trim() || moveTo.trim() === current || moving}
                        className="h-11 xl:h-10 px-4 rounded-xl xl:rounded-[10px] bg-white text-dongker-600 font-extrabold text-sm flex items-center gap-2 disabled:opacity-50 shrink-0">
                        {moving ? <Loader2 size={16} className="animate-spin" /> : <ArrowRightLeft size={16} />}<span className="xl:hidden">Pindahkan</span><span className="hidden xl:inline">Pindahkan {pickedIds.length} KPM</span>
                      </button>
                    </div>
                    <p className="xl:hidden flex items-center gap-1.5 text-[11px] font-semibold text-dongker-200"><History size={12} />Riwayat lama tidak berubah · bisa dibatalkan 10 detik</p>
                  </div>
                )}
                <p className="hidden xl:flex items-center gap-2 px-5 py-2.5 bg-gray-50 dark:bg-gray-900/40 border-t border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-500">
                  <History size={14} /> Sesi lama di Riwayat tidak berubah saat KPM dipindah — tetap tercatat di {current}. Bisa dibatalkan selama 10 detik setelah dipindah.
                </p>
              </>
            )}
          </div>
        </div>
      )}

      {dialog && (
        <GroupActionDialog
          mode={dialog.mode} from={dialog.from} to={dialog.to}
          groups={groups} sessionCounts={sessionCounts}
          onClose={() => setDialog(null)} onConfirm={confirmDialog}
        />
      )}
    </div>
  );

  function actionButtons(mobile = false) {
    const cls = `${mobile ? 'h-11' : 'h-10'} px-4 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-100 font-bold text-[13px] flex items-center justify-center gap-2 hover:bg-gray-50 dark:hover:bg-gray-700`;
    return (
      <>
        <button onClick={() => setDialog({ mode: 'rename', from: current })} className={cls}><Pencil size={15} /> Ganti nama</button>
        <button onClick={() => setDialog({ mode: 'merge', from: current })} disabled={groups.length < 2} className={`${cls} disabled:opacity-45`}><GitMerge size={15} /> Gabungkan{mobile ? '' : '…'}</button>
      </>
    );
  }
}
