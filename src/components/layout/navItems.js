import { UserListIcon, NotebookIcon, CalendarCheckIcon, GraduationCapIcon } from '@phosphor-icons/react';

// Halaman utama — dipakai bersama oleh sidebar (laptop) dan navigasi bawah (HP).
export const NAV_ITEMS = [
  { id: 'input', label: 'Input', Icon: UserListIcon },
  { id: 'jurnal', label: 'Jurnal', Icon: NotebookIcon },
  { id: 'history', label: 'Riwayat', Icon: CalendarCheckIcon },
  { id: 'graduasi', label: 'Graduasi', Icon: GraduationCapIcon },
];
