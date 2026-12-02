import { useEffect, useState } from 'react';
import { useApp } from '../app-context';
import { Share } from './icons';
import { Sheet } from './kit';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

let deferredInstall: InstallPromptEvent | null = null;
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstall = e as InstallPromptEvent;
  });
}

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** "Add to Home Screen" row + help sheet (shown in Settings while not installed). */
export function InstallSection() {
  const { t } = useApp();
  const [install, setInstall] = useState(false);
  const [canInstall, setCanInstall] = useState(!isStandalone());
  useEffect(() => {
    const onInstalled = () => setCanInstall(false);
    window.addEventListener('appinstalled', onInstalled);
    return () => window.removeEventListener('appinstalled', onInstalled);
  }, []);
  return (
    <>
  {canInstall && (
    <>
      <h2 className="section-title">App</h2>
      <div className="group">
        <button className="cell" onClick={() => setInstall(true)}>
          <span className="cell-icon" style={{ background: 'var(--accent-grad)', color: '#fff' }}>
            <Share width={18} height={18} />
          </span>
          <span className="cell-main">
            <div className="cell-title">{t.home.install}</div>
            <div className="cell-sub">{t.home.installSub}</div>
          </span>
        </button>
      </div>
    </>
  )}

  {install && (
    <Sheet title={t.installHelp.title} onClose={() => setInstall(false)}>
      {isIOS() ? (
        <ol className="stack" style={{ paddingLeft: 22, margin: '8px 0 16px' }}>
          {t.installHelp.ios.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
      ) : (
        <div className="stack">
          <p>{t.installHelp.android}</p>
          {deferredInstall && (
            <button
              className="btn btn-primary"
              onClick={async () => {
                await deferredInstall?.prompt();
                deferredInstall = null;
                setInstall(false);
              }}
            >
              {t.installHelp.installNow}
            </button>
          )}
        </div>
      )}
    </Sheet>
  )}
    </>
  );
}
