import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import './styles.css';
import { AppProvider } from './app-context';
import { App } from './App';
import { unlockAudio } from './feedback';
import { startStats } from './stats';

/**
 * Fit the app to the screen on tablets (iPad, Android tablets).
 *
 * Phones use the design as is. On a tablet we tell the browser how wide the
 * page is (the viewport meta tag), and the browser scales everything up by
 * itself — text, cards, screen heights, taps. It is computed from the device
 * screen and only changes when the tablet is rotated, so it never jumps while
 * you scroll (the browser toolbar coming and going doesn't affect it).
 */
const VIEWPORT_DEFAULT = 'width=device-width, initial-scale=1, viewport-fit=cover';
function fitToScreen() {
  const meta = document.querySelector('meta[name="viewport"]');
  if (!meta) return;
  const long = Math.max(screen.width, screen.height);
  const short = Math.min(screen.width, screen.height);
  const tablet = navigator.maxTouchPoints > 0 && short >= 700;
  if (!tablet) {
    meta.setAttribute('content', VIEWPORT_DEFAULT);
    return;
  }
  const landscape = screen.orientation?.type?.startsWith('landscape') ?? window.matchMedia('(orientation: landscape)').matches;
  const w = landscape ? long : short;
  const h = (landscape ? short : long) * 0.92; // room for the browser bar
  const zoom = Math.min(1.5, Math.max(1, Math.min(w / 520, h / 740)));
  meta.setAttribute('content', `width=${Math.round(w / zoom)}, viewport-fit=cover`);
}
fitToScreen();
screen.orientation?.addEventListener?.('change', () => setTimeout(fitToScreen, 50));
window.addEventListener('orientationchange', () => setTimeout(fitToScreen, 50));

// sound needs one tap to wake up (also lets it play when an iPhone is on silent)
unlockAudio();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProvider>
      <App />
    </AppProvider>
  </StrictMode>,
);

// anonymous visit counter for the owner's dashboard (live site only)
startStats();

// Offline support + "Add to Home Screen" (production only).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => undefined);
  });
}
