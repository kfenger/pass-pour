/**
 * The built-in Opus track: an original, synthesized progressive-house build-up
 * (Web Audio only, no audio files) that keeps rising and hits its drop exactly
 * at the game's drop time. It is scheduled against the song clock, so every
 * phone that turns the music on plays the same part of the song.
 */
import { soundEnabled } from './feedback';

const BPM = 126;
const BEAT = 60 / BPM;
const STEP = BEAT / 4; // 16th note
const BAR = BEAT * 4;
/** after the drop the party section plays this long, then fades out */
const AFTER_DROP = 32 * BEAT;

// A minor – F – C – G, one chord per bar
const CHORDS = [
  [220, 261.63, 329.63, 440],
  [174.61, 220, 261.63, 349.23],
  [196, 261.63, 329.63, 392],
  [196, 246.94, 293.66, 392],
];
const ROOTS = [55, 43.65, 65.41, 49];
const ARP = [0, 2, 1, 3, 2, 1, 0, 2, 1, 3, 2, 3, 0, 1, 2, 1];

interface Player {
  ac: AudioContext;
  master: GainNode;
  arpFilter: BiquadFilterNode;
  /** audio time when the song was at 0:00 */
  t0: number;
  drop: number;
  /** next 16th-note step to schedule */
  step: number;
  timer: ReturnType<typeof setInterval>;
  riser: boolean;
  noise: AudioBuffer;
}

let cur: Player | null = null;

function context(): AudioContext | null {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    return AC ? new AC() : null;
  } catch {
    return null;
  }
}

function noiseBuffer(ac: AudioContext, sec: number) {
  const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * sec), ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

function env(ac: AudioContext, at: number, peak: number, attack: number, decay: number, dest: AudioNode) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
  g.connect(dest);
  return g;
}

function osc(p: Player, type: OscillatorType, freq: number, at: number, dur: number, peak: number, dest: AudioNode, slideTo?: number) {
  const o = p.ac.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, at);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, at + dur);
  o.connect(env(p.ac, at, peak, 0.005, dur, dest));
  o.start(at);
  o.stop(at + dur + 0.05);
}

function kick(p: Player, at: number, gain: number) {
  osc(p, 'sine', 150, at, 0.32, gain, p.master, 42);
}

function hat(p: Player, at: number, gain: number) {
  const s = p.ac.createBufferSource();
  s.buffer = p.noise;
  const f = p.ac.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = 7000;
  s.connect(f).connect(env(p.ac, at, gain, 0.002, 0.05, p.master));
  s.start(at, Math.random(), 0.08);
}

function snare(p: Player, at: number, gain: number) {
  const s = p.ac.createBufferSource();
  s.buffer = p.noise;
  const f = p.ac.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = 1800;
  s.connect(f).connect(env(p.ac, at, gain, 0.002, 0.12, p.master));
  s.start(at, Math.random(), 0.15);
  osc(p, 'triangle', 220, at, 0.08, gain * 0.5, p.master, 160);
}

/** the long white-noise sweep into the drop */
function riser(p: Player, from: number, to: number) {
  const s = p.ac.createBufferSource();
  s.buffer = p.noise;
  s.loop = true;
  const f = p.ac.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 2;
  f.frequency.setValueAtTime(300, from);
  f.frequency.exponentialRampToValueAtTime(9000, to);
  const g = p.ac.createGain();
  g.gain.setValueAtTime(0.0001, from);
  g.gain.exponentialRampToValueAtTime(0.22, to - 0.05);
  g.gain.linearRampToValueAtTime(0, to);
  s.connect(f).connect(g).connect(p.master);
  s.start(from);
  s.stop(to + 0.05);
}

function boom(p: Player, at: number) {
  osc(p, 'sine', 120, at, 1.6, 0.9, p.master, 30);
  const s = p.ac.createBufferSource();
  s.buffer = p.noise;
  const f = p.ac.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 1200;
  s.connect(f).connect(env(p.ac, at, 0.5, 0.005, 1.2, p.master));
  s.start(at, 0, 1.4);
}

/** Schedule one 16th-note step of the song. */
function playStep(p: Player, i: number) {
  const t = i * STEP; // song time
  const at = p.t0 + t;
  const D = p.drop;
  const bar = Math.floor(t / BAR + 1e-6);
  const inBar = i % 16;
  const chord = CHORDS[bar % 4];
  const root = ROOTS[bar % 4];
  const after = t >= D - 1e-6;
  const breakStart = Math.max(0, D - 16 * BEAT); // last 4 bars: the break
  const inBreak = !after && t >= breakStart;
  const prog = Math.min(1, t / D); // 0 → 1 towards the drop

  if (after) {
    // THE DROP: everything at once, then a fade-out
    if (t > D + AFTER_DROP) return;
    if (Math.abs(t - D) < STEP / 2) boom(p, at);
    if (inBar % 4 === 0) kick(p, at, 0.75);
    if (inBar % 4 === 2) hat(p, at, 0.18);
    if (inBar % 8 === 4) snare(p, at, 0.3);
    if (inBar % 2 === 1) osc(p, 'sawtooth', root * 2, at, STEP * 0.9, 0.11, p.master);
    p.arpFilter.frequency.setValueAtTime(7000, at);
    osc(p, 'sawtooth', chord[ARP[inBar]] * 2, at, STEP * 0.85, 0.07, p.arpFilter);
    return;
  }

  // the arpeggio is there from the start and opens up as the drop gets closer
  p.arpFilter.frequency.setValueAtTime(inBreak ? 1500 + 6000 * ((t - breakStart) / (D - breakStart)) : 350 + 3200 * prog * prog, at);
  osc(p, 'sawtooth', chord[ARP[inBar]] * (prog > 0.5 ? 2 : 1), at, STEP * 0.8, 0.05 + 0.03 * prog, p.arpFilter);
  // a soft pad on every bar
  if (inBar === 0 && !inBreak) for (const f of chord.slice(0, 3)) osc(p, 'triangle', f, at, BAR * 0.95, 0.025 + 0.02 * prog, p.master);
  if (inBreak) {
    // snare roll that speeds up into the drop
    const left = D - t;
    const every = left > 8 * BEAT ? 4 : left > 4 * BEAT ? 2 : 1;
    if (inBar % every === 0) snare(p, at, 0.08 + 0.25 * (1 - left / (16 * BEAT)));
    if (!p.riser) {
      p.riser = true;
      riser(p, p.t0 + breakStart, p.t0 + D);
    }
    return;
  }
  if (prog > 0.12 && inBar % 4 === 0) kick(p, at, 0.35 + 0.3 * prog);
  if (prog > 0.35 && inBar % 4 === 2) hat(p, at, 0.06 + 0.08 * prog);
  if (prog > 0.25 && inBar % 2 === 1) osc(p, 'sawtooth', root * 2, at, STEP * 0.9, 0.05 + 0.05 * prog, p.master);
}

/**
 * Start (or jump into) the track.
 * @param elapsed seconds since the song started
 * @param drop seconds from the start to the drop
 */
export function startOpusMusic(elapsed: number, drop: number) {
  stopOpusMusic();
  if (!soundEnabled()) return;
  const ac = context();
  if (!ac) return;
  void ac.resume();
  const master = ac.createGain();
  master.gain.value = 0.8;
  const comp = ac.createDynamicsCompressor();
  master.connect(comp).connect(ac.destination);
  const arpFilter = ac.createBiquadFilter();
  arpFilter.type = 'lowpass';
  arpFilter.Q.value = 6;
  arpFilter.connect(master);
  const t0 = ac.currentTime + 0.1 - elapsed;
  const p: Player = {
    ac, master, arpFilter, t0, drop, riser: false, noise: noiseBuffer(ac, 2),
    step: Math.max(0, Math.ceil((ac.currentTime + 0.1 - t0) / STEP)),
    timer: 0 as unknown as ReturnType<typeof setInterval>,
  };
  // the riser is only scheduled from its start; joining mid-break skips it
  if (elapsed > drop - 16 * BEAT) p.riser = true;
  const tick = () => {
    const horizon = ac.currentTime + 0.3;
    while (p.t0 + p.step * STEP < horizon) {
      if (p.step * STEP > drop + AFTER_DROP) {
        stopOpusMusic(3);
        return;
      }
      playStep(p, p.step);
      p.step += 1;
    }
  };
  p.timer = setInterval(tick, 60);
  cur = p;
  tick();
}

/** Stop the track (with a short fade). */
export function stopOpusMusic(fade = 0.3) {
  const p = cur;
  if (!p) return;
  cur = null;
  clearInterval(p.timer);
  try {
    const now = p.ac.currentTime;
    p.master.gain.cancelScheduledValues(now);
    p.master.gain.setValueAtTime(p.master.gain.value, now);
    p.master.gain.linearRampToValueAtTime(0, now + fade);
    setTimeout(() => void p.ac.close().catch(() => {}), (fade + 0.2) * 1000);
  } catch {
    /* already closed */
  }
}

export const opusMusicPlaying = () => cur !== null;
