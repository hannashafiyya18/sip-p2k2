import React from 'react';
import { ChevronDown, StickyNote, Edit2, Trash2, PenLine, BookOpen } from 'lucide-react';
import EmptyState from '../ui/EmptyState';
import DateBlock from '../ui/DateBlock';
import PageHead from '../ui/PageHead';
import { useReveal } from '../../hooks/useReveal';

const HARI = ['MIN', 'SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB'];

const formatJam = (ts) => new Date(ts).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

// Kunci hari lokal (YYYY-M-D) untuk mengelompokkan catatan per tanggal.
const kunciHari = (ts) => { const d = new Date(ts); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };

// Jurnal bergaya kalender: catatan dikelompokkan per tanggal, tiap hari dipimpin
// blok tanggal. Interaksi dipertahankan: filter kelompok, edit, hapus catatan.
export default function JurnalTab({
  selectedGroupJurnal, setShowGroupFilter,
  filteredJurnalData, openNoteModal, deleteNote
}) {
  const listRef = useReveal({ deps: [selectedGroupJurnal, filteredJurnalData.length], stagger: 0.05, y: 16 });

  const hariList = React.useMemo(() => {
    const urut = [...filteredJurnalData].sort((a, b) => (b.noteUpdatedAt || 0) - (a.noteUpdatedAt || 0));
    const map = new Map();
    for (const item of urut) {
      const k = item.noteUpdatedAt ? kunciHari(item.noteUpdatedAt) : 'tanpa';
      if (!map.has(k)) map.set(k, { key: k, ts: item.noteUpdatedAt || null, items: [] });
      map.get(k).items.push(item);
    }
    return [...map.values()];
  }, [filteredJurnalData]);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
      <PageHead
        title="Jurnal"
        subtitle={`${filteredJurnalData.length} catatan pendamping`}
      >
        <button onClick={() => setShowGroupFilter(true)} className="mt-4 h-11 px-4 rounded-full bg-white text-dongker-600 font-bold text-sm inline-flex items-center gap-2 max-w-full active:scale-95 transition" aria-label={`Saring kelompok, sekarang ${selectedGroupJurnal}`}>
          <span className="truncate">{selectedGroupJurnal}</span>
          <ChevronDown size={16} className="shrink-0" />
        </button>
      </PageHead>

      {filteredJurnalData.length === 0 ? (
        <EmptyState
          title="Belum Ada Catatan Jurnal"
          description={"Tulis catatan perkembangan KPM dari tab Input\n(buka detail KPM lalu pilih tombol Catatan)."}
          icons={[PenLine, StickyNote, BookOpen]}
        />
      ) : (
        <div ref={listRef} className="space-y-6">
          {hariList.map(({ key, ts, items }) => {
            const d = ts ? new Date(ts) : null;
            return (
              <section key={key} className="flex gap-3.5">
                {d
                  ? <DateBlock day={String(d.getDate()).padStart(2, '0')} label={HARI[d.getDay()]} />
                  : <div className="w-14 shrink-0" aria-hidden="true" />}
                <div className="flex-1 min-w-0">
                  <h3 className="text-[13px] font-bold text-gray-500 dark:text-gray-400 mb-2.5">
                    {d ? d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : 'Tanpa tanggal'}
                  </h3>
                  <div className="rounded-[14px] bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 divide-y divide-gray-200 dark:divide-gray-800">
                    {items.map((item) => (
                      <article key={item.id} className="p-3.5">
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-[15px] text-gray-900 dark:text-white truncate">{item.name}</h4>
                          <span className="shrink-0 text-xs font-bold px-2 py-0.5 rounded-md bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300 truncate max-w-[45%]">{item.group}</span>
                          {item.noteUpdatedAt && <span className="text-xs text-gray-500 dark:text-gray-400 tabular-nums shrink-0">{formatJam(item.noteUpdatedAt)}</span>}
                          <span className="flex-1" />
                          <button onClick={() => openNoteModal(item.id, item.name, item.note)} aria-label={`Edit catatan ${item.name}`} className="w-9 h-9 -my-1 rounded-lg flex items-center justify-center text-gray-500 hover:bg-gray-100 hover:text-dongker-600 dark:hover:bg-gray-800 dark:hover:text-dongker-300 transition active:scale-90"><Edit2 size={15} /></button>
                          <button onClick={() => deleteNote(item)} aria-label={`Hapus catatan ${item.name}`} className="w-9 h-9 -my-1 rounded-lg flex items-center justify-center text-gray-500 hover:bg-alfa-50 hover:text-alfa-600 dark:hover:bg-alfa-950 dark:hover:text-alfa-400 transition active:scale-90"><Trash2 size={15} /></button>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed mt-1.5 whitespace-pre-line">{item.note}</p>
                      </article>
                    ))}
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
