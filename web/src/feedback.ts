/** Tiny synthesized sound effects (no audio files) + vibration. */

let ctx: AudioContext | null = null;
let enabledSound = true;
let enabledHaptics = true;

export function configureFeedback(sound: boolean, haptics: boolean) {
  enabledSound = sound;
  enabledHaptics = haptics;
}

function audio(): AudioContext | null {
  if (!enabledSound) return null;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx ??= new AC();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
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
  o.connect(g).connect(a.destination);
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
  src.connect(f).connect(g).connect(a.destination);
  src.start();
}

export function vibrate(pattern: number | number[]) {
  if (!enabledHaptics) return;
  try {
    navigator.vibrate?.(pattern);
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
  spin() {
    for (let i = 0; i < 14; i++) setTimeout(() => tone(800 - i * 30, 0.03, 'square', 0.025), i * i * 9);
  },
};

/** Whether sound is switched on in the settings. */
export const soundEnabled = () => enabledSound;
