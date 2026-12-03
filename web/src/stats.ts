/**
 * Anonymous visit counter for the owner's dashboard (vorstid.no/admin).
 *
 * Only runs on the live site. Once a minute, while the app is open and visible,
 * it tells the server: a random id for this browser tab (not stored after the tab
 * closes), which screen and game is open, app version, language, screen size and
 * whether it runs as an installed app. The server adds country, city, network
 * provider and device type from the request — it never stores IP addresses.
 */
let current = { screen: 'start', game: '', mode: '', online: false };

/** Called by the app whenever the screen changes. */
export function setStatsScreen(next: typeof current) {
  const changed = next.screen !== current.screen || next.game !== current.game || next.online !== current.online;
  current = next;
  if (changed && started) send();
}

let started = false;
let sid = '';

function newId() {
  const b = new Uint8Array(12);
  crypto.getRandomValues(b);
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_');
}

function send() {
  if (document.visibilityState !== 'visible') return;
  const nav = navigator as Navigator & { standalone?: boolean };
  const body = JSON.stringify({
    sid,
    v: __APP_VERSION__,
    ...current,
    pwa: nav.standalone === true || window.matchMedia('(display-mode: standalone)').matches,
    lang: navigator.language,
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
    w: screen.width,
    h: screen.height,
    touch: navigator.maxTouchPoints || 0,
  });
  fetch('/api/hit', { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: true, credentials: 'omit' }).catch(() => undefined);
}

export function startStats() {
  if (!import.meta.env.PROD || started) return;
  if (!/(^|\.)vorstid\.no$/.test(location.hostname)) return;
  try {
    sid = sessionStorage.getItem('vs-sid') || '';
    if (!sid) sessionStorage.setItem('vs-sid', (sid = newId()));
  } catch {
    sid = newId();
  }
  started = true;
  // Cloudflare Web Analytics: anonymous, cookie-free page-view counts (dashboard at cloudflare.com)
  const beacon = document.createElement('script');
  beacon.defer = true;
  beacon.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  beacon.dataset.cfBeacon = JSON.stringify({ token: '7a65063cae5e47099b12f141e073af89' });
  document.head.appendChild(beacon);
  send();
  setInterval(send, 60_000);
  document.addEventListener('visibilitychange', send);
}
