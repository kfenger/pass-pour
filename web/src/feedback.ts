/** Tiny synthesized sound effects (no audio files) + vibration. */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let enabledSound = true;
let enabledHaptics = true;
/** play even when the iPhone is on silent (that pauses other music apps) */
let onSilent = true;

export function configureFeedback(sound: boolean, haptics: boolean, silent = true) {
  enabledSound = sound;
  enabledHaptics = haptics;
  onSilent = silent;
  mediaSession();
}

/**
 * iPhone audio session. "ambient" mixes with other apps (Spotify keeps
 * playing) but the silent switch mutes it. "playback" is heard even on
 * silent, but pauses other music. The Opus song always uses "playback";
 * the effects use it when "sound on silent" is on (the default).
 */
export function setAudioSession(type: 'ambient' | 'playback') {
  try {
    const s = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (s && s.type !== type) s.type = type;
  } catch {
    /* older browsers */
  }
}

let songPlaying = false;
export function setSongPlaying(on: boolean) {
  songPlaying = on;
  mediaSession();
}

function mediaSession() {
  setAudioSession(songPlaying || (enabledSound && onSilent) ? 'playback' : 'ambient');
}

/** wake the sound up again: iPhone suspends or "interrupts" it (calls, other apps, the lock screen) */
function wake(a: AudioContext) {
  if (a.state !== 'running') void a.resume().catch(() => {});
}

function audio(): AudioContext | null {
  if (!enabledSound) return null;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      mediaSession();
      ctx = new AC();
      // phone speakers are quiet: one master volume for all effects
      master = ctx.createGain();
      master.gain.value = 2.6;
      const comp = ctx.createDynamicsCompressor();
      master.connect(comp).connect(ctx.destination);
    }
    wake(ctx);
    return ctx;
  } catch {
    return null;
  }
}

const out = (a: AudioContext) => master ?? a.destination;

/**
 * Browsers only allow sound after a tap. On every tap we make sure the audio
 * is awake: the first tap starts it (with a silent sound), later taps revive
 * it after the iPhone paused it (a call, another app, the Opus song, the lock screen).
 */
let primed = false;
let silentEl: HTMLAudioElement | null = null;

/** Older iPhones without the audio-session API: a silent media element moves sound out of the silent-switch category. */
function silentTrack() {
  if (silentEl || !onSilent || (navigator as Navigator & { audioSession?: unknown }).audioSession) return;
  try {
    const n = 2205;
    const buf = new ArrayBuffer(44 + n * 2);
    const v = new DataView(buf);
    const w = (o: number, str: string) => [...str].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true);
    v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 22050, true); v.setUint32(28, 44100, true);
    v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
    silentEl = new Audio(URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })));
    silentEl.loop = true;
    silentEl.setAttribute('playsinline', '');
    void silentEl.play().catch(() => {
      silentEl = null;
    });
  } catch {
    silentEl = null;
  }
}

export function unlockAudio() {
  if (typeof document === 'undefined') return;
  const go = () => {
    if (!enabledSound) return;
    mediaSession();
    const a = audio();
    if (!a) return;
    if (!primed) {
      const src = a.createBufferSource();
      src.buffer = a.createBuffer(1, 1, 22050);
      src.connect(a.destination);
      src.start(0);
      primed = true;
    }
    wake(a);
    silentTrack();
  };
  document.addEventListener('pointerdown', go, true);
  document.addEventListener('touchend', go, true);
  document.addEventListener('keydown', go, true);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && ctx) wake(ctx);
  });
}

function tone(freq: number, dur: number, type: OscillatorType = 'sine', gain = 0.08, slideTo?: number) {
  const a = audio();
  if (!a) return;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, a.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, a.currentTime + dur);
  g.gain.setValueAtTime(gain, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
  o.connect(g).connect(out(a));
  o.start();
  o.stop(a.currentTime + dur + 0.02);
}

function noise(dur: number, gain = 0.4) {
  const a = audio();
  if (!a) return;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
  const src = a.createBufferSource();
  const g = a.createGain();
  const f = a.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 900;
  g.gain.value = gain;
  src.buffer = buf;
  src.connect(f).connect(g).connect(out(a));
  src.start();
}

/** One hard little knock: a die hitting the table or another die. */
function clack(gain: number, freq: number, at = 0) {
  const a = audio();
  if (!a) return;
  const t0 = a.currentTime + at;
  const len = Math.floor(a.sampleRate * 0.035);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 4;
  const src = a.createBufferSource();
  const f = a.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = 3.5;
  const g = a.createGain();
  g.gain.value = gain;
  src.buffer = buf;
  src.connect(f).connect(g).connect(out(a));
  src.start(t0);
  // the wooden "body" of the hit
  const o = a.createOscillator();
  const og = a.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(freq / 6, t0);
  o.frequency.exponentialRampToValueAtTime(freq / 12, t0 + 0.05);
  og.gain.setValueAtTime(gain * 0.12, t0);
  og.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.06);
  o.connect(og).connect(out(a));
  o.start(t0);
  o.stop(t0 + 0.08);
}

/**
 * Vibration. Android has navigator.vibrate. iPhone Safari doesn't — but
 * since iOS 18, toggling a hidden switch control gives a small haptic tick.
 */
let hapticLabel: HTMLLabelElement | null = null;
function iosTick() {
  try {
    if (!hapticLabel) {
      hapticLabel = document.createElement('label');
      hapticLabel.setAttribute('aria-hidden', 'true');
      hapticLabel.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.setAttribute('switch', '');
      input.tabIndex = -1;
      hapticLabel.appendChild(input);
      document.body.appendChild(hapticLabel);
    }
    hapticLabel.click();
  } catch {
    /* not available */
  }
}

export function vibrate(pattern: number | number[]) {
  if (!enabledHaptics) return;
  try {
    if (typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
      return;
    }
    // iPhone: one tick, or a few for a pattern
    const n = Array.isArray(pattern) ? Math.ceil(pattern.length / 2) : 1;
    for (let i = 0; i < Math.min(3, n); i++) setTimeout(iosTick, i * 120);
  } catch {
    /* unsupported */
  }
}

export const sfx = {
  tap() {
    tone(520, 0.05, 'triangle', 0.04);
    vibrate(8);
  },
  card() {
    tone(380, 0.09, 'triangle', 0.05, 620);
    vibrate(10);
  },
  tick() {
    tone(1200, 0.03, 'square', 0.03);
  },
  success() {
    tone(660, 0.12, 'sine', 0.07);
    setTimeout(() => tone(990, 0.16, 'sine', 0.07), 90);
    vibrate([10, 40, 10]);
  },
  fail() {
    tone(300, 0.25, 'sawtooth', 0.05, 140);
    vibrate([40, 30, 40]);
  },
  boom() {
    noise(0.9, 0.6);
    tone(90, 0.6, 'sine', 0.3, 40);
    vibrate([200, 60, 300]);
  },
  /**
   * A die bouncing on the table. `hits` are the moments (ms from now) the die
   * lands in the animation, with how hard: the sound is scheduled on the audio
   * clock so every knock lines up with a bounce.
   */
  dice(hits: [number, number][]) {
    hits.forEach(([ms, power], i) => {
      clack(0.25 + power * 0.75, 1350 + i * 140 + Math.random() * 200, ms / 1000);
      // a corner touches down a moment after the face: the double "tak-tak" of a real die
      if (power > 0.3) clack(power * 0.35, 2300 + Math.random() * 500, ms / 1000 + 0.028 + Math.random() * 0.02);
    });
    const last = hits[hits.length - 1];
    if (last) setTimeout(() => vibrate(12), last[0]);
  },
  /** shortcut: a little rocket going up */
  whoosh() {
    tone(260, 0.75, 'triangle', 0.06, 1300);
    vibrate(10);
  },
  /** slide: a whistle going down */
  slideDown() {
    tone(1100, 0.95, 'sine', 0.05, 200);
    vibrate([10, 60, 10]);
  },
  /** a pawn tapping down on the board */
  hop() {
    clack(0.45, 1100);
    vibrate(6);
  },
  spin() {
    for (let i = 0; i < 14; i++) setTimeout(() => tone(800 - i * 30, 0.03, 'square', 0.025), i * i * 9);
  },
};

/** Whether sound is switched on in the settings. */
export const soundEnabled = () => enabledSound;
