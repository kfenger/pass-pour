import { useEffect, useLayoutEffect, useRef } from 'react';
import { sfx } from '../feedback';

const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

/** cube rotation [x, y] that turns face n to the front */
const ORIENT: Record<number, [number, number]> = { 1: [0, 0], 2: [-90, 0], 3: [0, -90], 4: [0, 90], 5: [90, 0], 6: [0, 180] };
/** where each face sits on the cube */
const FACES: [number, string][] = [
  [1, 'translateZ(var(--half))'],
  [6, 'rotateY(180deg) translateZ(var(--half))'],
  [3, 'rotateY(90deg) translateZ(var(--half))'],
  [4, 'rotateY(-90deg) translateZ(var(--half))'],
  [2, 'rotateX(90deg) translateZ(var(--half))'],
  [5, 'rotateX(-90deg) translateZ(var(--half))'],
];
const tf = ([x, y]: [number, number]) => `rotateX(${x}deg) rotateY(${y}deg)`;

/*
 * One throw, choreographed: the die drops in, bounces lower and lower while
 * its spin slows down. The sound uses the same timeline, so every knock is a bounce.
 */
const BOUNCES: { at: number; up: number }[] = [
  { at: 0.25, up: 0.38 },
  { at: 0.5, up: 0.6 },
  { at: 0.69, up: 0.76 },
  { at: 0.82, up: 0.87 },
  { at: 0.91, up: 1 },
];
const HEIGHT = [1, 0.5, 0.25, 0.12, 0.05];
const POWER = [1, 0.62, 0.38, 0.2, 0.1];
const FALL = 'cubic-bezier(0.5, 0, 0.9, 0.5)';
const RISE = 'cubic-bezier(0.1, 0.5, 0.5, 1)';

function hopFrames(drop: number): Keyframe[] {
  const x = (o: number) => -0.55 * drop * (1 - o) ** 1.5;
  const f: Keyframe[] = [{ offset: 0, transform: `translate(${x(0)}px, -${drop}px)`, easing: FALL }];
  BOUNCES.forEach((b, i) => {
    f.push({ offset: b.at, transform: `translate(${x(b.at)}px, 0px) scale(1.06, 0.94)`, easing: RISE });
    if (i < BOUNCES.length - 1) f.push({ offset: b.up, transform: `translate(${x(b.up)}px, -${HEIGHT[i + 1] * drop}px)`, easing: FALL });
  });
  f.push({ offset: 1, transform: 'translate(0px, 0px)' });
  return f;
}

function shadowFrames(): Keyframe[] {
  const f: Keyframe[] = [{ offset: 0, transform: 'scale(0.45)', opacity: 0.25, easing: FALL }];
  BOUNCES.forEach((b, i) => {
    f.push({ offset: b.at, transform: 'scale(1)', opacity: 1, easing: RISE });
    if (i < BOUNCES.length - 1) f.push({ offset: b.up, transform: `scale(${1 - HEIGHT[i + 1] * 0.7})`, opacity: 1 - HEIGHT[i + 1] * 0.8, easing: FALL });
  });
  f.push({ offset: 1, transform: 'scale(1)', opacity: 1 });
  return f;
}

/**
 * A real little 3D die: it falls, bounces and rolls to `value` whenever
 * `rollKey` changes (a new throw). The same die is used by every dice game.
 */
export function Die3D({
  value,
  rollKey,
  duration,
  size = 54,
  className = '',
  onLand,
}: {
  value: number;
  rollKey: number;
  duration: number;
  size?: number;
  className?: string;
  onLand?: (v: number) => void;
}) {
  const cube = useRef<HTMLDivElement>(null);
  const hop = useRef<HTMLDivElement>(null);
  const shadow = useRef<HTMLSpanElement>(null);
  const last = useRef(rollKey);
  const v = Math.min(6, Math.max(1, value));
  useLayoutEffect(() => {
    if (cube.current) cube.current.style.transform = tf(ORIENT[v]);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const el = cube.current;
    if (!el) return;
    const target = ORIENT[v];
    if (rollKey === last.current) {
      // no throw (a hand-over, a resync): just show the face
      if (!el.getAnimations?.().length) el.style.transform = tf(target);
      return;
    }
    const fresh = rollKey === 0 || rollKey < last.current;
    last.current = rollKey;
    if (fresh || typeof el.animate !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.style.transform = tf(target);
      if (!fresh) onLand?.(v);
      return;
    }
    const from = el.style.transform || tf(ORIENT[1]);
    const sx = Math.random() < 0.5 ? -1 : 1;
    const spun: [number, number] = [target[0] + sx * 720, target[1] + 1080];
    sfx.dice(BOUNCES.map((b, i) => [b.at * duration, POWER[i]]));
    const spin = el.animate([{ transform: from }, { transform: tf(spun) }], { duration, easing: 'cubic-bezier(0.15, 0.7, 0.3, 1)', fill: 'forwards' });
    const h = hop.current?.animate(hopFrames(size), { duration });
    const sh = shadow.current?.animate(shadowFrames(), { duration });
    spin.onfinish = () => {
      el.style.transform = tf(target); // same face, without the extra turns
      spin.cancel();
      onLand?.(v);
    };
    return () => {
      spin.onfinish = null;
      spin.cancel();
      h?.cancel();
      sh?.cancel();
      el.style.transform = tf(target);
    };
  }, [rollKey, v]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div
      className={`bdie-wrap ${className}`}
      style={{ ['--size' as string]: `${size}px`, ['--half' as string]: `${size / 2}px` }}
      role="img"
      aria-label={String(v)}
    >
      <span ref={shadow} className="bdie-shadow" aria-hidden="true" />
      <div ref={hop} className="bdie-hop">
        <div className="bdie-tilt">
          <div ref={cube} className="bdie-cube">
            {FACES.map(([n, t]) => (
              <div key={n} className={`bdie-face${n === 3 ? ' three' : ''}`} style={{ transform: t }}>
                {Array.from({ length: 9 }, (_, i) => (PIPS[n].includes(i) ? <i key={i} /> : <span key={i} />))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
