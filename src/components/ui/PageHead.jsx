import React from 'react';

// Kepala halaman berpita dongker. Di HP menyatu dengan header (pita penuh selebar
// layar), di laptop menjadi panel dongker bersudut di atas area kerja.
// `title` boleh berupa node (mis. tombol pemilih kelompok di tab Input).
export default function PageHead({ title, subtitle, actions, children }) {
  return (
    <section className="-mx-4 -mt-6 md:mx-0 md:mt-0 px-4 pt-1 pb-5 md:px-6 md:pt-5 md:pb-6 md:rounded-2xl bg-dongker-600 dark:bg-dongker-800 text-white">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          {typeof title === 'string'
            ? <h2 className="text-[28px] font-extrabold tracking-tight leading-tight truncate">{title}</h2>
            : title}
          {subtitle && <p className="text-[13px] font-semibold text-dongker-200 mt-0.5 truncate">{subtitle}</p>}
        </div>
        {actions && <div className="shrink-0 flex items-center gap-2">{actions}</div>}
      </div>
      {children}
    </section>
  );
}
