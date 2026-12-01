import type { ModeId } from '../game/types';
import { modeMeta } from '../game/modes';

/** A snus tin seen from above: lid, rim and a little label. Sized like an emoji (1em). */
export function SnusIcon() {
  return (
    <svg className="snus-ico" viewBox="0 0 64 64" width="1em" height="1em" aria-hidden="true">
      <defs>
        <radialGradient id="snus-lid" cx="40%" cy="35%" r="70%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.55" stopColor="#dfe7ea" />
          <stop offset="1" stopColor="#9fb1b8" />
        </radialGradient>
      </defs>
      <ellipse cx="32" cy="38" rx="27" ry="20" fill="#0b4f3f" />
      <ellipse cx="32" cy="32" rx="27" ry="20" fill="url(#snus-lid)" stroke="#6b8a94" strokeWidth="2" />
      <ellipse cx="32" cy="32" rx="19" ry="13" fill="none" stroke="#1f8a70" strokeWidth="3" />
      <rect x="21" y="28" width="22" height="8" rx="4" fill="#1f8a70" />
    </svg>
  );
}

/** The game's icon: emoji for most games, a drawn icon where no emoji fits. */
export function ModeIcon({ id }: { id: ModeId }) {
  if (id === 'snus') return <SnusIcon />;
  return <>{modeMeta(id).emoji}</>;
}
