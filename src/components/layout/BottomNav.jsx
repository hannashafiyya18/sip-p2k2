import React from 'react';
import { Users, NotebookPen, CalendarDays, GraduationCap } from 'lucide-react';

// Satu warna aktif (dongker) untuk semua tab — warna tidak lagi membedakan tab.
const NAV_ITEMS = [
  { id: 'input', label: 'Input', Icon: Users },
  { id: 'jurnal', label: 'Jurnal', Icon: NotebookPen },
  { id: 'history', label: 'Riwayat', Icon: CalendarDays },
  { id: 'graduasi', label: 'Graduasi', Icon: GraduationCap },
];

export default function BottomNav({ activeTab, setActiveTab }) {
  return (
    <nav aria-label="Navigasi utama" className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 pb-safe z-50 md:hidden">
      <div className="flex items-stretch px-2 pt-2">
        {/* eslint-disable-next-line no-unused-vars -- Icon dipakai sebagai komponen JSX di bawah */}
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button key={id} onClick={() => setActiveTab(id)} aria-current={isActive ? 'page' : undefined}
              className="flex-1 flex flex-col items-center gap-1 py-1 active:scale-95 transition-transform">
              <span className={`w-[60px] h-8 rounded-full flex items-center justify-center transition-colors duration-200 ${isActive ? 'bg-dongker-50 text-dongker-600 dark:bg-dongker-900 dark:text-dongker-300' : 'text-gray-500 dark:text-gray-400'}`}>
                <Icon size={22} strokeWidth={isActive ? 2.4 : 2} />
              </span>
              <span className={`text-xs leading-none ${isActive ? 'font-bold text-dongker-600 dark:text-dongker-300' : 'font-semibold text-gray-500 dark:text-gray-400'}`}>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
