import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';

/** The real "Opus" by Eric Prydz (official upload, album version). */
export const OPUS_VIDEO = 'gt1pKrwxAJU';

interface YTPlayer {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(s: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  getPlayerState(): number;
  destroy(): void;
}
interface YTNamespace {
  Player: new (el: HTMLElement, opts: Record<string, unknown>) => YTPlayer;
}
declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<YTNamespace> | null = null;

/** Load the YouTube IFrame API once. */
function loadApi(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  apiPromise ??= new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      if (window.YT) resolve(window.YT);
    };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.async = true;
    s.onerror = () => {
      apiPromise = null;
      reject(new Error('youtube'));
    };
    document.head.appendChild(s);
  });
  return apiPromise;
}

export interface YouTubeHandle {
  play(): void;
  pause(): void;
  restart(): void;
  time(): number;
}

/**
 * A YouTube player that reports when it starts playing and the song time.
 * On iPhone the first play must be a tap on the video itself.
 */
export const YouTube = forwardRef<YouTubeHandle, { video: string; onPlaying?: (t: number) => void; onTime?: (t: number) => void; onFailed?: () => void; loading: string; failed: string }>(
  function YouTube({ video, onPlaying, onTime, onFailed, loading, failed }, ref) {
    const host = useRef<HTMLDivElement>(null);
    const player = useRef<YTPlayer | null>(null);
    const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
    const cb = useRef({ onPlaying, onTime, onFailed });
    cb.current = { onPlaying, onTime, onFailed };
    useEffect(() => {
      if (state === 'failed') cb.current.onFailed?.();
    }, [state]);

    useImperativeHandle(ref, () => ({
      play: () => player.current?.playVideo(),
      pause: () => player.current?.pauseVideo(),
      restart: () => {
        player.current?.pauseVideo();
        player.current?.seekTo(0, true);
      },
      time: () => player.current?.getCurrentTime() ?? 0,
    }));

    useEffect(() => {
      let dead = false;
      let poll: ReturnType<typeof setInterval> | undefined;
      // no answer from YouTube in time (bad network, blocked): fall back
      const slow = setTimeout(() => !dead && setState((s) => (s === 'loading' ? 'failed' : s)), 12000);
      const el = document.createElement('div');
      host.current?.appendChild(el);
      loadApi()
        .then((YT) => {
          if (dead) return;
          player.current = new YT.Player(el, {
            videoId: video,
            host: 'https://www.youtube-nocookie.com',
            playerVars: { playsinline: 1, rel: 0, modestbranding: 1, controls: 1 },
            events: {
              onReady: () => !dead && setState('ready'),
              onError: () => !dead && setState('failed'),
              onStateChange: (e: { data: number }) => {
                // 1 = playing
                if (e.data === 1) cb.current.onPlaying?.(player.current?.getCurrentTime() ?? 0);
              },
            },
          });
          poll = setInterval(() => {
            const p = player.current;
            if (p && p.getPlayerState?.() === 1) cb.current.onTime?.(p.getCurrentTime());
          }, 200);
        })
        .catch(() => !dead && setState('failed'));
      return () => {
        dead = true;
        clearInterval(poll);
        clearTimeout(slow);
        try {
          player.current?.destroy();
        } catch {
          /* gone */
        }
        player.current = null;
        el.remove();
      };
    }, [video]);

    return (
      <div className="yt-wrap">
        <div ref={host} className="yt-frame" />
        {state !== 'ready' && <div className="yt-state">{state === 'failed' ? failed : loading}</div>}
      </div>
    );
  },
);
