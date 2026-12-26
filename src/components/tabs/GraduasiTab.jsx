import React from 'react';
import { GraduationCap, Award, Sparkles } from 'lucide-react';
import { ArrowUUpLeftIcon, CaretRightIcon, ChecksIcon, CircleNotchIcon, FileTextIcon, XIcon } from '@phosphor-icons/react';
import EmptyState from '../ui/EmptyState';
import PageHead from '../ui/PageHead';
import { useReveal } from '../../hooks/useReveal';

const TOMBOL = 'h-12 md:h-11 px-4 rounded-xl font-bold text-sm whitespace-nowrap flex items-center justify-center gap-2 transition active:scale-[0.98] disabled:opacity-60';
const GARIS = 'border border-gray-300 dark:border-gray-700 text-dongker-600 dark:text-dongker-200 hover:bg-gray-50 dark:hover:bg-gray-800';
const BATAL = 'border border-gray-300 dark:border-gray-700 text-gray-900 dark:text-white hover:bg-alfa-50 hover:text-alfa-700 hover:border-alfa-200 dark:hover:bg-alfa-950 dark:hover:text-alfa-400';
const UTAMA = 'bg-dongker-600 hover:bg-dongker-700 text-white dark:bg-dongker-300 dark:text-dongker-950 dark:hover:bg-dongker-200';

// Graduasi: Siap graduasi lalu Usulan. Di HP alurnya juga tampil sebagai angka di kepala halaman.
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

  const kelompok = [
    ['Siap graduasi', urut.filter(i => i.graduationStatus === 'ready')],
    ['Usulan', urut.filter(i => i.graduationStatus !== 'ready')],
  ].filter(([, isi]) => isi.length > 0);

  return (
    <div className="space-y-6 animate-in fade-in">
      <PageHead title="Graduasi" subtitle="KPM yang disiapkan mandiri" fakta={[[siap, 'siap graduasi'], [usulan, 'usulan']]}>
        <div className="mt-4 flex items-center gap-2" aria-label="Alur graduasi">
          {[['Usulan', usulan, false], ['Siap graduasi', siap, true]].map(([l, n, sorot], i) => (
            <React.Fragment key={l}>
              {i > 0 && <CaretRightIcon size={18} className="text-dongker-300 shrink-0" />}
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
        <div ref={listRef} className="space-y-3 md:space-y-7">
          {kelompok.map(([judul, isi]) => (
            <section key={judul} aria-label={judul}>
              <h2 className="hidden md:block mb-3 text-base font-bold tracking-tight text-gray-900 dark:text-white">{judul}</h2>
              <div className="space-y-3 md:space-y-0 md:divide-y divide-gray-200 dark:divide-gray-800 md:rounded-2xl md:border border-gray-200 dark:border-gray-800 md:bg-white md:dark:bg-gray-900 md:overflow-hidden">
                {isi.map(item => {
                  const ready = item.graduationStatus === 'ready';
                  return (
                    <article key={item.id} className="p-4 md:py-3.5 md:pl-5 rounded-[14px] md:rounded-none bg-white dark:bg-gray-900 border md:border-x-0 border-gray-200 dark:border-gray-800 flex flex-col lg:flex-row lg:items-center gap-3.5">
                      <div className="min-w-0 flex-1 flex items-center gap-3">
                        <div className="min-w-0 flex-1">
                          <h3 className="font-bold text-base text-gray-900 dark:text-white truncate">{item.name}</h3>
                          <p className="mt-0.5 text-sm text-gray-600 dark:text-gray-400 truncate">{[item.group, item.address].filter(Boolean).join(' · ')}</p>
                        </div>
                        <span className={`md:hidden shrink-0 text-xs font-bold px-2.5 py-1 rounded-full ${ready ? 'bg-hadir-50 text-hadir-700 dark:bg-hadir-950 dark:text-hadir-400' : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'}`}>
                          {ready ? 'Siap' : 'Usulan'}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2 lg:shrink-0">
                        <button type="button" onClick={() => handleCancelGraduation(item)} className={`${TOMBOL} ${BATAL} ${ready ? 'order-last md:order-none w-full md:w-auto' : ''}`}><XIcon size={18} />{ready ? 'Batalkan usulan' : 'Batalkan'}</button>
                        {ready ? (
                          <>
                            <button type="button" onClick={() => handleUpdateGraduationStatus(item, 'proposed')} className={`${TOMBOL} ${GARIS} flex-1 md:flex-none`}><ArrowUUpLeftIcon size={18} />Ke usulan</button>
                            <button type="button" onClick={() => generateGraduationLetter(item)} disabled={isGeneratingPDF} className={`${TOMBOL} ${UTAMA} flex-1 md:flex-none`}>{isGeneratingPDF ? <CircleNotchIcon size={18} className="animate-spin" /> : <FileTextIcon size={18} />}Unduh surat</button>
                          </>
                        ) : (
                          <button type="button" onClick={() => handleUpdateGraduationStatus(item, 'ready')} className={`${TOMBOL} ${GARIS} flex-1 md:flex-none`}><ChecksIcon size={18} />Tandai siap</button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
