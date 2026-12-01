import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { YouTubeHandle } from './YouTube';

/*
 * A song file the host picks from their own phone. It is kept in this
 * browser only (IndexedDB) — never uploaded anywhere — so it is ready next time.
 */

const DB = 'pp-media';
const STORE = 'songs';

function db(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function loadSong(key: string): Promise<Blob | null> {
  try {
    const d = await db();
    return await new Promise((resolve) => {
      const req = d.transaction(STORE).objectStore(STORE).get(key);
      req.onsuccess = () => resolve(req.result instanceof Blob ? req.result : null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

async function saveSong(key: string, blob: Blob) {
  try {
    const d = await db();
    await new Promise<void>((resolve) => {
      const tx = d.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(blob, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    /* private mode: it still plays this time */
  }
}

interface Props {
  songKey: string;
  onPlaying?: (t: number) => void;
  onTime?: (t: number) => void;
  label: { pick: string; change: string; hint: string };
}

export const SongFile = forwardRef<YouTubeHandle, Props>(function SongFile({ songKey, onPlaying, onTime, label }, ref) {
  const audio = useRef<HTMLAudioElement>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [name, setName] = useState('');
  const cb = useRef({ onPlaying, onTime });
  cb.current = { onPlaying, onTime };

  useImperativeHandle(ref, () => ({
    play: () => void audio.current?.play().catch(() => {}),
    pause: () => audio.current?.pause(),
    restart: () => {
      if (!audio.current) return;
      audio.current.pause();
      audio.current.currentTime = 0;
    },
    time: () => audio.current?.currentTime ?? 0,
  }));

  useEffect(() => {
    let made: string | null = null;
    void loadSong(songKey).then((b) => {
      if (!b) return;
      made = URL.createObjectURL(b);
      setUrl(made);
      setName((b as File).name ?? '');
    });
    return () => {
      if (made) URL.revokeObjectURL(made);
    };
  }, [songKey]);

  const pick = (f: File | undefined) => {
    if (!f || !f.type.startsWith('audio/')) return;
    if (url) URL.revokeObjectURL(url);
    setUrl(URL.createObjectURL(f));
    setName(f.name);
    void saveSong(songKey, f);
  };

  return (
    <div className="song-file">
      {url && (
        <audio
          ref={audio}
          src={url}
          controls
          preload="auto"
          onPlaying={(e) => cb.current.onPlaying?.(e.currentTarget.currentTime)}
          onTimeUpdate={(e) => !e.currentTarget.paused && cb.current.onTime?.(e.currentTarget.currentTime)}
        />
      )}
      <label className="btn btn-secondary btn-small song-pick">
        🎵 {url ? `${label.change}${name ? ` · ${name.slice(0, 28)}` : ''}` : label.pick}
        <input type="file" accept="audio/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
      </label>
      {!url && <p className="hint">{label.hint}</p>}
    </div>
  );
});
