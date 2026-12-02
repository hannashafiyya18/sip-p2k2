import React, { useEffect, useRef } from 'react';
import {
  Check, ChevronDown, StickyNote, Edit2, GraduationCap, Trash2,
  CheckCheck, MapPin, Wallet, Thermometer, X as XIcon, RotateCcw
} from 'lucide-react';
import {
  UNDERSTANDING_LEVELS, ATTENDANCE_STATUSES, ATTENDANCE_LABELS, ATTENDANCE_SHORT, ATTENDANCE_HADIR
} from '../../utils/constants';
import { formatRupiah, calculateTotalAid, workingStatus } from '../../utils/helpers';

// Gaya per status kehadiran. Dipakai bersama oleh avatar, pil status, bingkai
// kartu, dan tombol di panel kehadiran supaya satu status selalu terbaca dengan
// warna yang sama: hijau = hadir, oranye = sakit, merah = alfa.
const STATUS_STYLE = {
  HADIR: {
    icon: Check,
    avatar: 'bg-hadir-600 text-white dark:bg-hadir-400 dark:text-gray-950',
    card: 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800',
    pill: 'bg-hadir-50 text-hadir-700 border-transparent dark:bg-hadir-950 dark:text-hadir-400',
    active: 'bg-hadir-50 text-hadir-700 border-hadir-600 ring-1 ring-hadir-600 dark:bg-hadir-950 dark:text-hadir-400 dark:border-hadir-400 dark:ring-hadir-400',
    idle: 'bg-hadir-50/60 text-hadir-700 border-transparent hover:bg-hadir-50 dark:bg-hadir-950/60 dark:text-hadir-400',
  },
  SAKIT: {
    icon: Thermometer,
    avatar: 'bg-sakit-500 text-white dark:bg-sakit-300 dark:text-gray-950',
    card: 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800',
    pill: 'bg-sakit-50 text-sakit-700 border-transparent dark:bg-sakit-950 dark:text-sakit-300',
    active: 'bg-sakit-50 text-sakit-700 border-sakit-600 ring-1 ring-sakit-600 dark:bg-sakit-950 dark:text-sakit-300 dark:border-sakit-300 dark:ring-sakit-300',
    idle: 'bg-sakit-50/60 text-sakit-700 border-transparent hover:bg-sakit-50 dark:bg-sakit-950/60 dark:text-sakit-300',
  },
  ALFA: {
    icon: XIcon,
    avatar: 'bg-alfa-600 text-white dark:bg-alfa-400 dark:text-gray-950',
    card: 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800',
    pill: 'bg-alfa-50 text-alfa-700 border-transparent dark:bg-alfa-950 dark:text-alfa-400',
    active: 'bg-alfa-50 text-alfa-700 border-alfa-600 ring-1 ring-alfa-600 dark:bg-alfa-950 dark:text-alfa-400 dark:border-alfa-400 dark:ring-alfa-400',
    idle: 'bg-alfa-50/60 text-alfa-700 border-transparent hover:bg-alfa-50 dark:bg-alfa-950/60 dark:text-alfa-400',
  },
};

// Keadaan "belum ditandai": sengaja netral (abu), supaya warna status benar-benar
// jadi satu-satunya penanda — avatar bernama-warna akan mengaburkan arti warna.
const AVATAR_IDLE = 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300';
const PILL_IDLE = 'bg-gray-100 text-gray-600 border-transparent hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700';

// Lama tahan (ms) untuk membuka pilihan Sakit/Alfa dari avatar.
const LONG_PRESS_MS = 450;
// Toleransi geser (px): lebih dari ini dianggap menggulir daftar, bukan menekan.
const MOVE_TOLERANCE = 12;

// Kartu KPM — pola "user list card" 21st.dev dengan design language app.
// Kartu sengaja dibuat lapang: tombol Hadir/Sakit/Alfa yang dulu selalu tampil
// penuh selebar kartu kini masuk panel buka-tutup, sehingga daftar KPM rapi dan
// tiap KPM tetap bisa ditandai cepat (ketuk avatar = Hadir; tahan = Sakit/Alfa).
export default function KpmCard({
  item, isExpanded, isAttendOpen, onAttendanceChange, onToggleAttendMenu, onToggleExpand,
  onOpenNote, onEdit, onProposeGraduation, onDelete, onUnderstandingChange, renderBadges,
  cardColor, textColor, subText, cardPadding, cardGap, isCompact, textSizeBase, textSizeSub,
}) {
  const totalAid = calculateTotalAid(item.components);
  const status = workingStatus(item);
  const style = status ? STATUS_STYLE[status] : null;
  const StatusIcon = style?.icon;
  const avatarSize = isCompact ? 'w-10 h-10 rounded-[10px]' : 'w-11 h-11 rounded-xl';
  const statusLabel = status ? ATTENDANCE_LABELS[status] : 'Tandai';

  // Ketuk avatar = Hadir (ketuk ulang = batalkan). Tahan = buka pilihan Sakit/Alfa.
  const pressTimer = useRef(null);
  const longPressed = useRef(false);
  const pressStart = useRef({ x: 0, y: 0 });

  const clearPress = () => {
    if (pressTimer.current) { clearTimeout(pressTimer.current); pressTimer.current = null; }
  };
  useEffect(() => clearPress, []);

  const handleAvatarDown = (e) => {
    longPressed.current = false;
    pressStart.current = { x: e.clientX, y: e.clientY };
    clearPress();
    pressTimer.current = setTimeout(() => {
      longPressed.current = true;
      if (!isAttendOpen) onToggleAttendMenu(true);
    }, LONG_PRESS_MS);
  };
  const handleAvatarMove = (e) => {
    const dx = Math.abs(e.clientX - pressStart.current.x);
    const dy = Math.abs(e.clientY - pressStart.current.y);
    if (dx > MOVE_TOLERANCE || dy > MOVE_TOLERANCE) clearPress();
  };
  const handleAvatarClick = (e) => {
    e.stopPropagation();
    if (longPressed.current) { longPressed.current = false; return; } // tahan tadi → jangan tulis Hadir
    onAttendanceChange(ATTENDANCE_HADIR);
  };

  return (
    <div
      className={`group relative rounded-[14px] ${cardPadding} transition-colors duration-200 border ${
        isExpanded || isAttendOpen ? 'bg-white dark:bg-gray-900 border-dongker-600 dark:border-dongker-300 ring-1 ring-dongker-600/40 dark:ring-dongker-300/40' : style ? style.card : `${cardColor} hover:border-gray-300 dark:hover:border-gray-700`
      }`}
    >
      <div className={`flex items-start ${cardGap}`}>
        {/* Avatar = tombol kehadiran: warna mengikuti status, tahan untuk Sakit/Alfa */}
        <button
          type="button"
          onPointerDown={handleAvatarDown}
          onPointerMove={handleAvatarMove}
          onPointerUp={clearPress}
          onPointerLeave={clearPress}
          onPointerCancel={clearPress}
          onClick={handleAvatarClick}
          onContextMenu={(e) => e.preventDefault()}
          aria-label={status
            ? `${item.name} — ${statusLabel}. Ketuk untuk batalkan, tahan untuk pilih Sakit atau Alfa`
            : `${item.name} belum ditandai. Ketuk untuk Hadir, tahan untuk pilih Sakit atau Alfa`}
          title={status === ATTENDANCE_HADIR ? 'Ketuk: batalkan · Tahan: Sakit/Alfa' : 'Ketuk: Hadir · Tahan: Sakit/Alfa'}
          className={`shrink-0 ${avatarSize} flex items-center justify-center relative transition-colors duration-200 active:scale-90 select-none touch-manipulation ${style ? style.avatar : AVATAR_IDLE}`}
        >
          <span className={`${isCompact ? 'text-base' : 'text-lg'} font-extrabold`}>{item.name.charAt(0).toUpperCase()}</span>
          {StatusIcon && (
            <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center border-2 border-white dark:border-gray-900 bg-white dark:bg-gray-900 text-current">
              <StatusIcon strokeWidth={3} size={11} className={status === 'HADIR' ? 'text-hadir-600 dark:text-hadir-400' : status === 'SAKIT' ? 'text-sakit-600 dark:text-sakit-300' : 'text-alfa-600 dark:text-alfa-400'} />
            </span>
          )}
        </button>

        {/* Info KPM */}
        <div className="flex-1 min-w-0 pt-1 cursor-pointer" onClick={onToggleExpand}>
          <div className="flex items-center justify-between gap-2">
            <h3 className={`font-bold ${textSizeBase} truncate ${textColor}`}>{item.name}</h3>
            {item.note && <StickyNote size={14} className="text-dongker-500 dark:text-dongker-300 shrink-0" aria-label="Ada catatan" />}
          </div>
          <p className={`${textSizeSub} ${subText} flex items-center gap-1 mt-0.5 truncate`}>
            <MapPin size={12} className="shrink-0 opacity-60" />
            <span className="truncate">{item.address}</span>
            {item.bpnt && (
              <span className="shrink-0 text-[11px] bg-dongker-50 text-dongker-600 px-1.5 py-px rounded-md font-bold dark:bg-dongker-900 dark:text-dongker-200">BPNT</span>
            )}
          </p>
          <div className="flex flex-wrap items-center gap-1.5 mt-2">
            {renderBadges(item.components, isCompact)}
            {totalAid > 0 && (
              <span className={`${isCompact ? 'text-xs' : 'text-[13px]'} font-num font-semibold tabular-nums text-gray-500 dark:text-gray-400 flex items-center gap-1`}>
                <Wallet size={12} /> {formatRupiah(totalAid)}
              </span>
            )}
          </div>
        </div>

        {/* Pil status kehadiran — pintu buka-tutup panel H/S/A */}
        <div className="shrink-0 flex items-center gap-1 self-center">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onToggleAttendMenu(!isAttendOpen); }}
            aria-expanded={isAttendOpen}
            aria-label={`Status kehadiran ${item.name}: ${statusLabel}`}
            title="Pilih Sakit / Alfa"
            className={`flex items-center gap-1 rounded-full border font-bold transition-colors duration-200 active:scale-95 ${
              isCompact ? 'h-9 px-2.5 text-xs' : 'h-9 px-3 text-xs'
            } ${style ? style.pill : PILL_IDLE}`}
          >
            <span>{isCompact ? ATTENDANCE_SHORT[status] || '—' : statusLabel}</span>
            <ChevronDown size={13} className={`transition-transform duration-300 ${isAttendOpen ? 'rotate-180' : ''}`} />
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onToggleExpand(); }}
            aria-label={isExpanded ? 'Tutup detail' : 'Buka detail'}
            className={`w-10 h-10 -mr-1.5 flex items-center justify-center rounded-full transition-colors duration-200 ${
              isExpanded
                ? 'bg-dongker-50 text-dongker-600 dark:bg-dongker-900 dark:text-dongker-200'
                : 'text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300'
            }`}
          >
            <ChevronDown size={18} className={`transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      {/* Panel kehadiran (buka-tutup): Hadir / Sakit / Alfa + batalkan */}
      {isAttendOpen && (
        <div
          className="mt-3 pt-3 border-t border-dashed border-gray-200 dark:border-gray-700 animate-in slide-in-from-top-2"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="grid grid-cols-3 gap-1.5" role="group" aria-label={`Status kehadiran ${item.name}`}>
            {ATTENDANCE_STATUSES.map((s) => {
              const st = STATUS_STYLE[s];
              const isActive = status === s;
              const Icon = st.icon;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => { onAttendanceChange(s); onToggleAttendMenu(false); }}
                  aria-pressed={isActive}
                  title={isActive ? `Batalkan ${ATTENDANCE_LABELS[s]}` : `Tandai ${ATTENDANCE_LABELS[s]}`}
                  className={`${isCompact ? 'h-10 text-[13px]' : 'h-12 text-[15px]'} rounded-xl font-bold border transition-colors active:scale-95 flex items-center justify-center gap-1.5 ${
                    isActive ? st.active : `bg-transparent ${st.idle}`
                  }`}
                >
                  <Icon strokeWidth={3} size={isCompact ? 12 : 14} className="shrink-0" />
                  <span>{isCompact ? ATTENDANCE_SHORT[s] : ATTENDANCE_LABELS[s]}</span>
                </button>
              );
            })}
          </div>
          {status && (
            <button
              type="button"
              onClick={() => onAttendanceChange(status)}
              className="w-full mt-1.5 h-10 rounded-xl text-[13px] font-semibold text-gray-600 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-700/60 active:scale-[0.99] transition flex items-center justify-center gap-1.5"
            >
              <RotateCcw size={13} /> Batalkan status (kembali belum ditandai)
            </button>
          )}
        </div>
      )}

      {isExpanded && (
        <div className="mt-4 pt-4 border-t border-dashed border-gray-200 dark:border-gray-700 animate-in slide-in-from-top-2" onClick={(e) => e.stopPropagation()}>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-500 dark:text-gray-400">Pemahaman</label>
              <select
                disabled={!item.presence}
                value={item.understanding}
                onChange={(e) => onUnderstandingChange(e.target.value)}
                className="w-full h-11 text-sm px-2.5 rounded-[10px] bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 outline-none focus:ring-2 focus:ring-dongker-500 dark:text-white disabled:opacity-50"
              >
                {UNDERSTANDING_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            <div className="flex items-end gap-2">
              <button onClick={onOpenNote} className="flex-1 h-11 rounded-[10px] text-[13px] font-semibold border border-gray-200 text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800 active:scale-95 transition flex items-center justify-center gap-1.5"><StickyNote size={14} /> Catatan</button>
              <button onClick={onEdit} className="flex-1 h-11 rounded-[10px] text-[13px] font-semibold border border-gray-200 text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800 active:scale-95 transition flex items-center justify-center gap-1.5"><Edit2 size={14} /> Edit</button>
            </div>
            <button
              onClick={onProposeGraduation}
              disabled={!!item.graduationStatus}
              className={`col-span-2 h-11 rounded-[10px] text-[13px] font-semibold flex items-center justify-center gap-2 border transition active:scale-95 ${
                item.graduationStatus
                  ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed dark:bg-gray-800 dark:text-gray-500 dark:border-gray-700'
                  : 'border-gray-200 text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800'
              }`}
            >
              {item.graduationStatus ? <><CheckCheck size={14} /> Sudah Diusulkan</> : <><GraduationCap size={14} /> Usulkan Graduasi</>}
            </button>
          </div>
          <button onClick={onDelete} className="w-full h-10 text-[13px] font-semibold text-alfa-600 dark:text-alfa-400 hover:bg-alfa-50 active:scale-[0.99] dark:hover:bg-red-900/20 rounded-lg transition flex items-center justify-center gap-2 mt-2"><Trash2 size={14} /> Hapus Data KPM</button>
        </div>
      )}
    </div>
  );
}
