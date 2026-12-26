import React from 'react';
import { NAV_ITEMS } from './navItems';

// Satu warna aktif (dongker) untuk semua tab — warna tidak lagi membedakan tab.
// Tinggi isinya (58px) dipakai juga oleh kelas `.atas-nav` di index.css.
export default function BottomNav({ activeTab, setActiveTab }) {
  return (
    <nav aria-label="Navigasi utama" className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-900 pb-safe z-50 md:hidden">
      <div className="flex items-stretch px-2 pt-2 h-[58px] border-t border-gray-200 dark:border-gray-800">
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button key={item.id} type="button" onClick={() => setActiveTab(item.id)} aria-current={isActive ? 'page' : undefined}
              className="flex-1 flex flex-col items-center gap-1 active:scale-95 transition-transform">
              <span className={`w-11 h-[30px] rounded-lg flex items-center justify-center transition-colors duration-200 ${isActive ? 'bg-dongker-600 text-white dark:bg-dongker-300 dark:text-dongker-950' : 'text-gray-600 dark:text-gray-400'}`}>
                <item.Icon size={22} weight={isActive ? 'fill' : 'regular'} />
              </span>
              <span className={`text-xs leading-none ${isActive ? 'font-bold text-dongker-600 dark:text-dongker-300' : 'font-semibold text-gray-600 dark:text-gray-400'}`}>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
