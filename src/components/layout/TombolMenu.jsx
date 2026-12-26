import React from 'react';
import { DotsThreeVerticalIcon } from '@phosphor-icons/react';
import ViewMenu from './ViewMenu';
import { useLayarHp } from '../../hooks/useMedia';

// Tombol titik tiga di kepala halaman HP; membuka lembar "Lainnya" (alat & tampilan).
export default function TombolMenu({ showViewMenu, setShowViewMenu, user, handleLogin, perluCadangan, ...menu }) {
  const hp = useLayarHp(); // di laptop menu yang sama dibuka dari kartu Pendamping di sidebar
  return (
    <div className="md:hidden flex items-center gap-1 shrink-0">
      {!user && (
        <button type="button" onClick={handleLogin} className="h-11 px-4 rounded-xl bg-white text-dongker-600 font-bold text-sm active:scale-95 transition">Login</button>
      )}
      <button type="button" onClick={() => setShowViewMenu(!showViewMenu)} aria-label={perluCadangan ? 'Menu lainnya, data perlu dicadangkan' : 'Menu lainnya'} aria-haspopup="dialog" aria-expanded={showViewMenu}
        className="relative w-12 h-12 rounded-xl text-white hover:bg-white/10 focus-visible:outline-white flex items-center justify-center active:scale-95 transition">
        <DotsThreeVerticalIcon size={24} weight="bold" />
        {perluCadangan && <span className="absolute top-2.5 right-3 w-2.5 h-2.5 rounded-full bg-sakit-300" />}
      </button>
      {hp && showViewMenu && (
        <ViewMenu placement="sheet" onClose={() => setShowViewMenu(false)} user={user} perluCadangan={perluCadangan} {...menu} />
      )}
    </div>
  );
}
