import React, { useId } from 'react';

// Logo SIP-P2K2 (konsep "Monogram P"): huruf P tebal = Pendamping / P2K2,
// titik hijau di rongganya = tanda Hadir. Geometri sama dengan public/logo.svg.
// onDark: ubin putih + P dongker, untuk dipasang di atas latar dongker (sidebar/header).
export default function AppLogo({ size = 40, onDark = false, className = '' }) {
  const gradId = `logo-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const fg = onDark ? '#17295E' : '#FFFFFF';
  const dot = onDark ? '#1F8A4C' : '#4CC982';
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false" className={`shrink-0 ${className}`}>
      {!onDark && (
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#2D4489" />
            <stop offset="1" stopColor="#17295E" />
          </linearGradient>
        </defs>
      )}
      <rect width="64" height="64" rx="15" fill={onDark ? '#FFFFFF' : `url(#${gradId})`} />
      <path d="M23.5 18.5H33A10 10 0 0 1 33 38.5H23.5" fill="none" stroke={fg} strokeWidth="9" />
      <rect x="19" y="14" width="9" height="36" rx="4.5" fill={fg} />
      <circle cx="33" cy="28.5" r="3.3" fill={dot} />
    </svg>
  );
}
