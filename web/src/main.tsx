import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import './styles.css';
import { AppProvider } from './app-context';
import { App } from './App';
import { unlockAudio } from './feedback';

/**
 * Fit the app to the screen. Phones use the design as is (zoom 1). On tablets
 * and computers (shortest side 700px+) everything is scaled up so it fills the
 * screen instead of sitting in a small column: by width, but never taller than
 * the screen, and at most 1.5x.
 */
function fitToScreen() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const big = Math.min(w, h) >= 700;
  const zoom = big ? Math.min(1.5, Math.max(1, Math.min(w / 520, h / 740))) : 1;
  const root = document.documentElement.style;
  root.setProperty('--zoom', zoom.toFixed(3));
  // zoomed: give the app the exact screen height in (zoomed) pixels, which every
  // browser scales the same way; phones keep the CSS default (100dvh)
  if (zoom > 1) root.setProperty('--app-h', `${(window.visualViewport?.height ?? h) / zoom}px`);
  else root.removeProperty('--app-h');
}
fitToScreen();
window.addEventListener('resize', fitToScreen);
window.visualViewport?.addEventListener('resize', fitToScreen);
window.addEventListener('orientationchange', () => setTimeout(fitToScreen, 200));

// sound needs one tap to wake up (also lets it play when an iPhone is on silent)
unlockAudio();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProvider>
      <App />
    </AppProvider>
  </StrictMode>,
);

// Offline support + "Add to Home Screen" (production only).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => undefined);
  });
}
