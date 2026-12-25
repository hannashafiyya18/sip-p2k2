import React from 'react';

// Logo SIP-P2K2 (konsep "Anyam"): dua bilah anyaman tikar membentuk huruf P.
// Bilah tegak = pendamping, bilah melingkar = keluarga yang didampingi.
// Geometri sama dengan public/logo.svg dan ikon PNG di public/.
// onDark: ubin putih + P dongker, untuk dipasang di atas latar dongker (sidebar/header).
export default function AppLogo({ size = 40, onDark = false, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false" className={`shrink-0 ${className}`}>
      <rect width="64" height="64" rx="14.4" fill={onDark ? '#FFFFFF' : '#17295E'} />
      <path d="M14 11H25.5V26.2H14ZM14 40.8H25.5V53H14Z" fill={onDark ? '#17295E' : '#FFFFFF'} />
      <path d="M27.7 11H37.8A13.8 13.8 0 0 1 37.8 38.6H14V28.4H37.8A3.6 3.6 0 0 0 37.8 21.2H27.7Z" fill={onDark ? '#7189D0' : '#9DB1EA'} />
    </svg>
  );
}
