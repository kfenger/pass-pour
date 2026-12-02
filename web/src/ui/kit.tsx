import { useEffect, useMemo, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from './icons';
import { PLAYER_COLORS } from '../game/modes';
import { useApp, useBackHandler } from '../app-context';

export function NavBar({ title, right, onBack, backLabel, left }: { title?: string; right?: ReactNode; onBack?: () => void; backLabel?: string; left?: ReactNode }) {
  const { back, t } = useApp();
  return (
    <header className="navbar">
      {left ?? (
        <button className="nav-btn" onClick={onBack ?? back} aria-label={backLabel ?? t.common.back}>
          <ChevronLeft />
          <span>{backLabel ?? t.common.back}</span>
        </button>
      )}
      {title && <div className="navbar-title">{title}</div>}
      <div className="row" style={{ paddingRight: 4 }}>{right}</div>
    </header>
  );
}

export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  label,
  large,
}: {
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
  label: string;
  large?: boolean;
}) {
  return (
    <div className={`segmented${large ? ' large' : ''}`} role="group" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.value)} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button className="switch" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} />;
}

export function Cell({
  icon,
  iconBg,
  title,
  sub,
  value,
  onClick,
  chevron,
  children,
}: {
  icon?: ReactNode;
  iconBg?: string;
  title: ReactNode;
  sub?: ReactNode;
  value?: ReactNode;
  onClick?: () => void;
  chevron?: boolean;
  children?: ReactNode;
}) {
  const inner = (
    <>
      {icon && (
        <span className="cell-icon" style={{ background: iconBg ?? 'var(--fill)' }}>
          {icon}
        </span>
      )}
      <span className="cell-main">
        <div className="cell-title">{title}</div>
        {sub && <div className="cell-sub">{sub}</div>}
      </span>
      {value !== undefined && <span className="cell-value">{value}</span>}
      {children}
      {chevron && <ChevronRight className="chev" />}
    </>
  );
  return onClick ? (
    <button className="cell" onClick={onClick}>
      {inner}
    </button>
  ) : (
    <div className="cell">{inner}</div>
  );
}

export function Avatar({ name, color, size }: { name: string; color: number; size?: number }) {
  return (
    <span
      className="avatar"
      style={{ background: PLAYER_COLORS[color % PLAYER_COLORS.length], ...(size ? { width: size, height: size } : {}) }}
      aria-hidden="true"
    >
      {Array.from(name)[0] ?? '?'}
    </span>
  );
}

let scrollLocks = 0;
let lockedY = 0;

/** Keep the page behind a popup still (iOS ignores overflow:hidden on body alone). */
export function useScrollLock() {
  useEffect(() => {
    const b = document.body.style;
    if (scrollLocks++ === 0) {
      lockedY = window.scrollY;
      b.position = 'fixed';
      b.top = `-${lockedY}px`;
      b.left = '0';
      b.right = '0';
      b.overflow = 'hidden';
    }
    return () => {
      if (--scrollLocks === 0) {
        b.position = '';
        b.top = '';
        b.left = '';
        b.right = '';
        b.overflow = '';
        window.scrollTo(0, lockedY);
      }
    };
  }, []);
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const { t } = useApp();
  useScrollLock();
  useBackHandler(onClose); // swiping back closes the popup
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="grabber" />
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="btn btn-secondary btn-small" onClick={onClose}>
            {t.common.done}
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.8,
        dur: 2.2 + Math.random() * 1.8,
        color: PLAYER_COLORS[i % PLAYER_COLORS.length],
        rot: Math.random() * 360,
      })),
    [],
  );
  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((p, i) => (
        <i
          key={i}
          style={{
            left: `${p.left}%`,
            background: p.color,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.dur}s`,
            transform: `rotate(${p.rot}deg)`,
          }}
        />
      ))}
    </div>
  );
}

/** Keep the screen awake while a game is on screen (where supported). */
export function useWakeLock() {
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    let cancelled = false;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } };
    const request = async () => {
      try {
        if (nav.wakeLock && document.visibilityState === 'visible') {
          const l = await nav.wakeLock.request('screen');
          if (cancelled) void l.release();
          else lock = l;
        }
      } catch {
        /* not allowed — fine */
      }
    };
    void request();
    const onVis = () => document.visibilityState === 'visible' && void request();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVis);
      void lock?.release().catch(() => undefined);
    };
  }, []);
}
