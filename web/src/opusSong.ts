/**
 * The real "Opus" (bundled as public/opus.mp3, trimmed to the first 4:30).
 * Played through an <audio> element: media elements keep playing when the
 * iPhone is on silent, and start reliably from a tap.
 */
let el: HTMLAudioElement | null = null;

export const OPUS_SRC = `${import.meta.env.BASE_URL}opus.mp3`;

export function opusAudio(): HTMLAudioElement {
  if (!el) {
    el = new Audio(OPUS_SRC);
    el.preload = 'auto';
    el.setAttribute('playsinline', '');
    try {
      const s = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
      if (s) s.type = 'playback';
    } catch {
      /* older browsers */
    }
  }
  return el;
}

/** Start from the beginning. Must be called from a tap. */
export function playOpus(): Promise<boolean> {
  const a = opusAudio();
  a.currentTime = 0;
  a.volume = 1;
  return a.play().then(
    () => true,
    () => false,
  );
}

export function stopOpus() {
  if (!el) return;
  el.pause();
  el.currentTime = 0;
}
