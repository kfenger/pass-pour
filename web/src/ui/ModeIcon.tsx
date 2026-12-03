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

/** A roulette wheel seen from above: red/black pockets, green zero, gold hub. */
export function RouletteIcon() {
  const n = 16;
  const seg = (Math.PI * 2) / n;
  const p = (a: number, r: number) => `${32 + r * Math.cos(a)} ${32 + r * Math.sin(a)}`;
  return (
    <svg className="ico-roulette" viewBox="0 0 64 64" width="1em" height="1em" aria-hidden="true">
      <circle cx="32" cy="32" r="31" fill="#6e2c00" />
      <circle cx="32" cy="32" r="29" fill="none" stroke="#f4d03f" strokeWidth="2" />
      {Array.from({ length: n }, (_, i) => {
        const a0 = i * seg - Math.PI / 2 - seg / 2;
        const a1 = a0 + seg;
        const fill = i === 0 ? '#1e8449' : i % 2 ? '#c0392b' : '#1c1c1e';
        return <path key={i} d={`M32 32 L${p(a0, 27)} A27 27 0 0 1 ${p(a1, 27)} Z`} fill={fill} stroke="#d4ac0d" strokeWidth="0.6" />;
      })}
      <circle cx="32" cy="32" r="15" fill="#8b4513" stroke="#f4d03f" strokeWidth="1.5" />
      <path d="M32 21v22M21 32h22" stroke="#f4d03f" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="32" cy="32" r="4" fill="#f4d03f" />
      <circle cx="44.5" cy="13.5" r="3.2" fill="#fff" stroke="#bbb" strokeWidth="0.6" />
    </svg>
  );
}

/** Red or Black: two fanned cards, a red heart and a black spade. */
export function RedBlackIcon() {
  return (
    <svg className="ico-redblack" viewBox="0 0 64 64" width="1em" height="1em" aria-hidden="true">
      <g transform="rotate(-14 26 36)">
        <rect x="9" y="12" width="30" height="42" rx="5" fill="#fff" stroke="#d1d1d6" strokeWidth="1.2" />
        <path d="M24 26c-2.6-4.4-9-2.6-9 2 0 4.6 9 10.6 9 10.6s9-6 9-10.6c0-4.6-6.4-6.4-9-2z" fill="#e0245e" />
      </g>
      <g transform="rotate(12 40 34)">
        <rect x="27" y="10" width="30" height="42" rx="5" fill="#fff" stroke="#d1d1d6" strokeWidth="1.2" />
        <path d="M42 20c0 0-10 8-10 13.5 0 3.6 3.6 5.4 7 3.4-.4 2.6-1.6 4.4-3.4 5.6h12.8c-1.8-1.2-3-3-3.4-5.6 3.4 2 7 .2 7-3.4C52 28 42 20 42 20z" fill="#1c1c1e" />
      </g>
    </svg>
  );
}

/** Odd or even: a casino chip split in two, an odd 1 on one side and an even 2 on the other. */
export function OddEvenIcon() {
  const notches = Array.from({ length: 8 }, (_, i) => i * 45);
  return (
    <svg className="ico-oddeven" viewBox="0 0 64 64" width="1em" height="1em" aria-hidden="true">
      <defs>
        <clipPath id="oe-l"><rect x="0" y="0" width="32" height="64" /></clipPath>
        <clipPath id="oe-r"><rect x="32" y="0" width="32" height="64" /></clipPath>
      </defs>
      <circle cx="32" cy="32" r="29" fill="#1f2a44" clipPath="url(#oe-l)" />
      <circle cx="32" cy="32" r="29" fill="#d4ac0d" clipPath="url(#oe-r)" />
      {notches.map((a) => (
        <rect key={a} x="29" y="3" width="6" height="8" rx="1.5" fill="#fff" opacity="0.9" transform={`rotate(${a + 22.5} 32 32)`} />
      ))}
      <circle cx="32" cy="32" r="19" fill="none" stroke="#fff" strokeWidth="1.6" strokeDasharray="3 3" opacity="0.8" />
      <line x1="32" y1="9" x2="32" y2="55" stroke="#fff" strokeWidth="2" />
      <text x="21" y="40" textAnchor="middle" fontFamily="system-ui, sans-serif" fontWeight="900" fontSize="21" fill="#fff">1</text>
      <text x="43" y="40" textAnchor="middle" fontFamily="system-ui, sans-serif" fontWeight="900" fontSize="21" fill="#1c1c1e">2</text>
    </svg>
  );
}

/** The game's icon: emoji for most games, a drawn icon where no emoji fits. */
export function ModeIcon({ id }: { id: ModeId }) {
  if (id === 'snus') return <SnusIcon />;
  if (id === 'c-roulette') return <RouletteIcon />;
  if (id === 'c-redblack') return <RedBlackIcon />;
  if (id === 'c-oddeven') return <OddEvenIcon />;
  return <>{modeMeta(id).emoji}</>;
}
