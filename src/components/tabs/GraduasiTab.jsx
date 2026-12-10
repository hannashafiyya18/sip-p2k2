import React from 'react';
import { GraduationCap, X, CheckCheck, Undo2, Loader2, FileText, Award, Sparkles, ChevronRight } from 'lucide-react';
import EmptyState from '../ui/EmptyState';
import PageHead from '../ui/PageHead';
import { useReveal } from '../../hooks/useReveal';

// Graduasi: alur Usulan → Siap ditampilkan sebagai pipeline berangka di kepala halaman.
export default function GraduasiTab({
  filteredGraduationData,
  handleCancelGraduation, handleUpdateGraduationStatus,
  generateGraduationLetter, isGeneratingPDF
}) {
  const listRef = useReveal({ deps: [filteredGraduationData.length], stagger: 0.05, y: 16 });
  const usulan = filteredGraduationData.filter(i => i.graduationStatus !== 'ready').length;
  const siap = filteredGraduationData.length - usulan;
  // Siap tampil lebih dulu: itu yang tinggal diunduh suratnya.
  const urut = [...filteredGraduationData].sort((a, b) => (b.graduationStatus === 'ready') - (a.graduationStatus === 'ready'));

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
      <PageHead title="Graduasi" subtitle="KPM yang disiapkan mandiri">
        <div className="mt-4 flex items-center gap-2" aria-label="Alur graduasi">
          {[['Usulan', usulan, false], ['Siap graduasi', siap, true]].map(([l, n, sorot], i) => (
            <React.Fragment key={l}>
              {i > 0 && <ChevronRight size={18} className="text-dongker-300 shrink-0" />}
              <div className={`flex-1 rounded-xl px-3.5 py-2.5 ${sorot ? 'bg-white text-dongker-600' : 'bg-white/[0.08] text-white'}`}>
                <p className="font-num font-bold text-[28px] leading-none tabular-nums">{n}</p>
                <p className={`text-xs font-bold mt-1 ${sorot ? 'text-gray-600' : 'text-dongker-200'}`}>{l}</p>
              </div>
            </React.Fragment>
          ))}
        </div>
      </PageHead>

      {filteredGraduationData.length === 0 ? (
        <EmptyState
          title="Belum Ada Usulan Graduasi"
          description={"KPM yang sudah mandiri bisa diusulkan graduasi\ndari tab Input (buka detail KPM > Usulkan Graduasi)."}
          icons={[Award, GraduationCap, Sparkles]}
        />
      ) : (
        <div ref={listRef} className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {urut.map(item => {
            const ready = item.graduationStatus === 'ready';
            return (
              <article key={item.id} className="p-4 rounded-[14px] bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 flex flex-col gap-3.5">
                <div className="flex items-center gap-3">
                  <span className="w-11 h-11 rounded-xl shrink-0 flex items-center justify-center bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300 text-lg font-extrabold">{item.name.charAt(0).toUpperCase()}</span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-base text-gray-900 dark:text-white truncate">{item.name}</h3>
                    <p className="text-[13px] text-gray-500 dark:text-gray-400 truncate">{[item.group, item.address].filter(Boolean).join(' · ')}</p>
                  </div>
                  <span className={`shrink-0 text-xs font-bold px-2.5 py-1 rounded-full ${ready ? 'bg-hadir-50 text-hadir-700 dark:bg-hadir-950 dark:text-hadir-400' : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'}`}>
                    {ready ? 'Siap' : 'Usulan'}
                  </span>
                </div>
                <div className="flex gap-2">
                  {ready ? (
                    <>
                      <button onClick={() => handleUpdateGraduationStatus(item, 'proposed')} className="flex-1 h-12 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-100 font-bold text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition flex items-center justify-center gap-2 active:scale-[0.98]">
                        <Undo2 size={17} /> Ke usulan
                      </button>
                      <button onClick={() => generateGraduationLetter(item)} disabled={isGeneratingPDF} className="flex-1 h-12 rounded-xl bg-dongker-600 hover:bg-dongker-700 dark:bg-dongker-300 dark:text-dongker-950 text-white font-bold text-sm transition flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-60">
                        {isGeneratingPDF ? <Loader2 className="animate-spin" size={17} /> : <FileText size={17} />} Unduh surat
                      </button>
                    </>
                  ) : (
                    <>
                      <button onClick={() => handleCancelGraduation(item)} className="h-12 px-4 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-100 font-bold text-sm hover:bg-alfa-50 hover:text-alfa-700 hover:border-alfa-200 dark:hover:bg-alfa-950 dark:hover:text-alfa-400 transition flex items-center justify-center gap-2 active:scale-[0.98]">
                        <X size={17} /> Batalkan
                      </button>
                      <button onClick={() => handleUpdateGraduationStatus(item, 'ready')} className="flex-1 h-12 rounded-xl bg-dongker-50 text-dongker-600 hover:bg-dongker-100 dark:bg-dongker-900 dark:text-dongker-200 font-bold text-sm transition flex items-center justify-center gap-2 active:scale-[0.98]">
                        <CheckCheck size={17} /> Tandai siap
                      </button>
                    </>
                  )}
                </div>
                {ready && (
                  <button onClick={() => handleCancelGraduation(item)} className="self-start -mt-1 text-[13px] font-semibold text-gray-500 hover:text-alfa-600 dark:text-gray-400 dark:hover:text-alfa-400 transition">Batalkan usulan</button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
