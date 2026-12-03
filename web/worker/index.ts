/**
 * Vorstid Cloudflare Worker.
 *
 * The app itself is plain static files (./dist). This worker only runs for
 *   POST /api/hit   – anonymous visit pings from the app (see src/stats.ts)
 *   /admin          – the owner's password-protected dashboard
 * Everything else goes straight to the static files.
 *
 * Privacy: IP addresses are never stored. Country, city and network provider
 * come from Cloudflare's request info; device, OS and browser from the user agent.
 */
import { ADMIN_CSS, ADMIN_JS, dashboardPage, loginPage } from './admin';

interface D1Result<T> { results: T[] }
interface D1Prepared {
  bind(...v: unknown[]): D1Prepared;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<unknown>;
}
interface D1Database { prepare(q: string): D1Prepared; batch(s: D1Prepared[]): Promise<unknown> }
interface Fetcher { fetch(r: Request): Promise<Response> }
interface Ctx { waitUntil(p: Promise<unknown>): void }
interface CfInfo { country?: string; region?: string; city?: string; asOrganization?: string; timezone?: string }

export interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  /** owner password for /admin (secret) */
  ADMIN_PASSWORD?: string;
  /** optional Cloudflare API token with "Zone · Analytics · Read" (secret) */
  CF_API_TOKEN?: string;
  CF_ZONE_ID?: string;
}

const ORIGINS = new Set(['https://vorstid.no', 'https://www.vorstid.no']);
const MIN = 60_000;
const DAY = 86_400_000;

/* ------------------------------ helpers ------------------------------ */

const clip = (v: unknown, n = 64) => (typeof v === 'string' ? v.slice(0, n) : '');
const slug = (v: unknown) => (typeof v === 'string' && /^[a-z0-9-]{0,24}$/.test(v) ? v : '');

function where(req: Request) {
  const cf = ((req as unknown as { cf?: CfInfo }).cf ?? {}) as CfInfo;
  return { country: clip(cf.country, 4), region: clip(cf.region), city: clip(cf.city), as_org: clip(cf.asOrganization, 80) };
}

const AUTOMATED = /bot|crawl|spider|slurp|curl|wget|python|httpx|aiohttp|axios|node-fetch|undici|go-http|java\/|okhttp|libwww|scrapy|headless|phantom|selenium|puppeteer|playwright|postman|insomnia|http-client|powershell|scan/i;

export function parseUA(ua: string, touch = 0) {
  const ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && touch > 1);
  const os = /iPhone|iPod/.test(ua) ? 'iOS' : ipad ? 'iPadOS' : /Android/.test(ua) ? 'Android' : /CrOS/.test(ua) ? 'ChromeOS'
    : /Windows/.test(ua) ? 'Windows' : /Mac OS X|Macintosh/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'Other';
  const device = ipad || (/Android/.test(ua) && !/Mobile/.test(ua)) ? 'Tablet'
    : /iPhone|iPod|Mobile|Android/.test(ua) ? 'Phone' : os === 'Other' ? 'Other' : 'Computer';
  const browser = /FBAN|FBAV|Instagram|Snapchat|Messenger|musical_ly|TikTok/.test(ua) ? 'In-app (social)'
    : /Edg\//.test(ua) ? 'Edge' : /OPR\/|Opera/.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet'
    : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /FxiOS|Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Other';
  return { device, os, browser, automated: !ua || AUTOMATED.test(ua) };
}

async function logEvent(env: Env, req: Request, kind: string, detail: string, ua?: ReturnType<typeof parseUA>) {
  // never let an attacker fill the table: at most 300 events per hour
  const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM events WHERE ts > ?').bind(Date.now() - 60 * MIN).first<{ n: number }>();
  if ((n?.n ?? 0) >= 300) return;
  const w = where(req);
  const u = ua ?? parseUA(req.headers.get('user-agent') ?? '');
  await env.DB.prepare('INSERT INTO events (ts, kind, detail, country, city, as_org, device, os, browser) VALUES (?,?,?,?,?,?,?,?,?)')
    .bind(Date.now(), kind, clip(detail, 200), w.country, w.city, w.as_org, u.device, u.os, u.browser).run();
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

const ADMIN_HEADERS = {
  'content-type': 'text/html; charset=utf-8',
  'cache-control': 'no-store',
  'x-frame-options': 'DENY',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'x-robots-tag': 'noindex, nofollow',
  'content-security-policy':
    "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
};
const html = (body: string, status = 200, extra: Record<string, string> = {}) => new Response(body, { status, headers: { ...ADMIN_HEADERS, ...extra } });

/* ------------------------------ visit pings ------------------------------ */

async function hit(req: Request, env: Env) {
  const origin = req.headers.get('origin') ?? '';
  const uaText = req.headers.get('user-agent') ?? '';
  if (!ORIGINS.has(origin)) {
    await logEvent(env, req, 'bad-origin', `Ping from ${origin || 'no origin'}`);
    return new Response(null, { status: 403 });
  }
  const text = await req.text();
  if (text.length > 1024) return new Response(null, { status: 413 });
  let b: Record<string, unknown>;
  try {
    b = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }
  const sid = typeof b.sid === 'string' && /^[A-Za-z0-9_-]{16}$/.test(b.sid) ? b.sid : '';
  if (!sid) return new Response(null, { status: 400 });

  const touch = Number(b.touch) || 0;
  const ua = parseUA(uaText, touch);
  const w = where(req);
  const now = Date.now();
  const flags = [ua.automated && 'automated', !req.headers.get('accept-language') && 'no-language'].filter(Boolean).join(',');
  const s = {
    screen: slug(b.screen), game: slug(b.game), mode: slug(b.mode), online: b.online ? 1 : 0, pwa: b.pwa ? 1 : 0,
    lang: clip(b.lang, 16), tz: clip(b.tz, 40), size: `${Number(b.w) | 0}×${Number(b.h) | 0}`, v: clip(b.v, 16),
  };

  const prev = await env.DB.prepare('SELECT last_ts, fast, game, screen FROM sessions WHERE sid = ?').bind(sid)
    .first<{ last_ts: number; fast: number; game: string; screen: string }>();
  const fast = prev && now - prev.last_ts < 15_000 ? prev.fast + 1 : prev?.fast ?? 0;
  if (fast > 30) {
    if (fast === 31) await logEvent(env, req, 'ping-flood', 'One visitor sent far too many pings', ua);
    await env.DB.prepare('UPDATE sessions SET fast = ? WHERE sid = ?').bind(fast, sid).run();
    return new Response(null, { status: 204 });
  }

  const ops = [
    env.DB.prepare(
      `INSERT INTO sessions (sid, first_ts, last_ts, hits, fast, country, region, city, as_org, device, os, browser, pwa, lang, tz, screen_size, app_version, screen, game, mode, online, flags)
       VALUES (?1, ?2, ?2, 1, 0, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19)
       ON CONFLICT(sid) DO UPDATE SET last_ts = ?2, hits = hits + 1, fast = ?20, pwa = ?10, app_version = ?14,
         screen = ?15, game = ?16, mode = ?17, online = ?18`,
    ).bind(sid, now, w.country, w.region, w.city, w.as_org, ua.device, ua.os, ua.browser, s.pwa, s.lang, s.tz, s.size, s.v, s.screen, s.game, s.mode, s.online, flags, fast),
  ];
  if (s.screen === 'play' && s.game && (!prev || prev.game !== s.game || prev.screen !== 'play')) {
    ops.push(env.DB.prepare('INSERT INTO game_starts (ts, game, mode, online, country) VALUES (?,?,?,?,?)').bind(now, s.game, s.mode, s.online, w.country));
  }
  await env.DB.batch(ops);
  if (!prev && flags.includes('automated')) await logEvent(env, req, 'automated', `Automated browser opened the app: ${uaText.slice(0, 140)}`, ua);
  return new Response(null, { status: 204 });
}

/* ------------------------------ admin auth ------------------------------ */

const enc = new TextEncoder();
async function hmacKey(env: Env) {
  const raw = await crypto.subtle.digest('SHA-256', enc.encode(`vorstid-admin:${env.ADMIN_PASSWORD}`));
  return crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
const b64u = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function makeToken(env: Env) {
  const exp = String(Date.now() + 12 * 60 * MIN);
  return `${exp}.${b64u(await crypto.subtle.sign('HMAC', await hmacKey(env), enc.encode(exp)))}`;
}
async function authed(req: Request, env: Env) {
  if (!env.ADMIN_PASSWORD) return false;
  const m = /(?:^|;\s*)vs_admin=([^;]+)/.exec(req.headers.get('cookie') ?? '');
  if (!m) return false;
  const [exp, sig] = m[1].split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const expected = b64u(await crypto.subtle.sign('HMAC', await hmacKey(env), enc.encode(exp)));
  return safeEqual(sig, expected);
}
function safeEqual(a: string, b: string) {
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}
async function passwordOk(given: string, env: Env) {
  // compare hashes so the time taken does not reveal anything about the password
  const h = async (s: string) => b64u(await crypto.subtle.digest('SHA-256', enc.encode(s)));
  return safeEqual(await h(given), await h(env.ADMIN_PASSWORD ?? ''));
}

async function login(req: Request, env: Env) {
  if (!env.ADMIN_PASSWORD) return html(loginPage('The dashboard password has not been set yet.'), 503);
  const w = where(req);
  const fails = await env.DB.prepare("SELECT COUNT(*) AS n FROM events WHERE kind = 'login-failed' AND ts > ? AND country = ? AND as_org = ?")
    .bind(Date.now() - 15 * MIN, w.country, w.as_org).first<{ n: number }>();
  if ((fails?.n ?? 0) >= 8) return html(loginPage('Too many wrong passwords. Try again in 15 minutes.'), 429);
  const form = await req.formData().catch(() => null);
  const given = String(form?.get('password') ?? '').slice(0, 200);
  if (!(await passwordOk(given, env))) {
    await logEvent(env, req, 'login-failed', 'Wrong dashboard password');
    return html(loginPage('Wrong password.'), 401);
  }
  await logEvent(env, req, 'login', 'Signed in to the dashboard');
  return new Response(null, {
    status: 303,
    headers: { location: '/admin', 'set-cookie': `vs_admin=${await makeToken(env)}; Path=/admin; Max-Age=43200; HttpOnly; Secure; SameSite=Strict`, 'cache-control': 'no-store' },
  });
}

/* ------------------------------ dashboard data ------------------------------ */

type Row = Record<string, string | number | null>;

async function stats(env: Env) {
  const now = Date.now();
  const q = (sql: string, ...args: unknown[]) => env.DB.prepare(sql).bind(...args).all<Row>().then((r) => r.results);
  const one = (sql: string, ...args: unknown[]) => env.DB.prepare(sql).bind(...args).first<Row>();
  const top = (col: string, since: number) =>
    q(`SELECT COALESCE(NULLIF(${col}, ''), '?') AS k, COUNT(*) AS n FROM sessions WHERE last_ts > ? GROUP BY k ORDER BY n DESC LIMIT 15`, since);
  const week = now - 7 * DAY;
  const [counts, active, daily, hourly, country, city, asOrg, device, os, browser, pwa, lang, games, events, eventKinds, flagged] = await Promise.all([
    one(`SELECT
      SUM(last_ts > ?1) AS active, SUM(last_ts > ?2) AS day, SUM(last_ts > ?3) AS week, COUNT(*) AS month,
      SUM(CASE WHEN last_ts > ?3 THEN (last_ts - first_ts) END) AS weekTime
      FROM sessions WHERE last_ts > ?4`, now - 2 * MIN, now - DAY, week, now - 30 * DAY),
    q(`SELECT first_ts, last_ts, country, region, city, as_org, device, os, browser, pwa, lang, screen, game, mode, online, app_version, flags
       FROM sessions WHERE last_ts > ? ORDER BY last_ts DESC LIMIT 200`, now - 2 * MIN),
    q(`SELECT strftime('%Y-%m-%d', first_ts / 1000, 'unixepoch') AS d, COUNT(*) AS n FROM sessions WHERE first_ts > ? GROUP BY d ORDER BY d`, now - 30 * DAY),
    q(`SELECT (first_ts / 3600000) AS h, COUNT(*) AS n FROM sessions WHERE first_ts > ? GROUP BY h ORDER BY h`, now - DAY),
    top('country', week), top('city', week), top('as_org', week), top('device', week), top('os', week), top('browser', week),
    q(`SELECT CASE WHEN pwa = 1 THEN 'Installed app' ELSE 'Browser' END AS k, COUNT(*) AS n FROM sessions WHERE last_ts > ? GROUP BY k ORDER BY n DESC`, week),
    top('lang', week),
    q(`SELECT game AS k, COUNT(*) AS n, SUM(online) AS online FROM game_starts WHERE ts > ? GROUP BY game ORDER BY n DESC LIMIT 30`, week),
    q(`SELECT ts, kind, detail, country, city, as_org, device, os, browser FROM events WHERE ts > ? ORDER BY ts DESC LIMIT 60`, week),
    q(`SELECT kind AS k, COUNT(*) AS n FROM events WHERE ts > ? GROUP BY kind ORDER BY n DESC`, week),
    q(`SELECT COUNT(*) AS n FROM sessions WHERE last_ts > ? AND flags != ''`, week),
  ]);
  return {
    now, counts, active, daily, hourly, games, events, eventKinds, flagged: flagged[0]?.n ?? 0,
    breakdown: { country, city, as_org: asOrg, device, os, browser, pwa, lang },
    cloudflare: await cloudflare(env),
  };
}

/* Cloudflare's own traffic and security numbers (last 24 h), if a read-only API token is set. */
let cfCache: { at: number; data: unknown } | null = null;
async function cloudflare(env: Env) {
  if (!env.CF_API_TOKEN || !env.CF_ZONE_ID) return { enabled: false };
  if (cfCache && Date.now() - cfCache.at < 60_000) return cfCache.data;
  const since = new Date(Date.now() - DAY).toISOString();
  const until = new Date().toISOString();
  const g = (dims: string, extra = '', limit = 15) =>
    `httpRequestsAdaptiveGroups(limit: ${limit}, filter: {datetime_geq: $since, datetime_leq: $until${extra}}, orderBy: [count_DESC]) { count dimensions { ${dims} } }`;
  const query = `query ($zone: String!, $since: Time!, $until: Time!) { viewer { zones(filter: {zoneTag: $zone}) {
    hours: httpRequests1hGroups(limit: 25, filter: {datetime_geq: $since, datetime_lt: $until}, orderBy: [datetime_ASC]) { dimensions { datetime } sum { requests threats cachedRequests } uniq { uniques } }
    countries: ${g('clientCountryName')}
    agents: ${g('userAgent', '', 25)}
    notFound: ${g('clientRequestPath', ', edgeResponseStatus: 404')}
    blocked: ${g('securityAction securitySource clientCountryName', ', securityAction_neq: "unknown"', 20)}
    bots: ${g('verifiedBotCategory', ', verifiedBotCategory_neq: ""')}
    devices: ${g('clientDeviceType')}
    status: ${g('edgeResponseStatus')}
  } } }`;
  try {
    const r = await fetch('https://api.cloudflare.com/client/v4/graphql', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.CF_API_TOKEN}`, 'content-type': 'application/json' },
      body: JSON.stringify({ query, variables: { zone: env.CF_ZONE_ID, since, until } }),
    });
    const body = (await r.json()) as { data?: { viewer: { zones: unknown[] } }; errors?: { message: string }[] };
    const data = body.errors?.length ? { enabled: true, error: body.errors[0].message } : { enabled: true, ...(body.data?.viewer.zones[0] as object) };
    cfCache = { at: Date.now(), data };
    return data;
  } catch (e) {
    return { enabled: true, error: String(e) };
  }
}

/* ------------------------------ router ------------------------------ */

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    const p = url.pathname;

    if (p === '/api/hit') return req.method === 'POST' ? hit(req, env) : new Response(null, { status: 405 });

    if (p === '/admin' || p.startsWith('/admin/')) {
      if (p === '/admin/login' && req.method === 'POST') return login(req, env);
      if (p === '/admin/logout' && req.method === 'POST')
        return new Response(null, { status: 303, headers: { location: '/admin', 'set-cookie': 'vs_admin=; Path=/admin; Max-Age=0; HttpOnly; Secure; SameSite=Strict' } });
      // the stylesheet is needed by the sign-in page too (nothing secret in it)
      if (p === '/admin/app.css') return new Response(ADMIN_CSS, { headers: { ...ADMIN_HEADERS, 'content-type': 'text/css; charset=utf-8', 'cache-control': 'max-age=300' } });
      const ok = await authed(req, env);
      if (p === '/admin' || p === '/admin/') return html(ok ? dashboardPage() : loginPage(env.ADMIN_PASSWORD ? '' : 'The dashboard password has not been set yet.'));
      if (!ok) return json({ error: 'not signed in' }, 401);
      if (p === '/admin/app.js') return new Response(ADMIN_JS, { headers: { ...ADMIN_HEADERS, 'content-type': 'text/javascript; charset=utf-8' } });
      if (p === '/admin/api/stats') return json(await stats(env));
      return json({ error: 'not found' }, 404);
    }
    if (p.startsWith('/api/')) return json({ error: 'not found' }, 404);
    return env.ASSETS.fetch(req);
  },

  /** Daily clean-up: visits are kept 90 days, unusual-activity events 30 days. */
  async scheduled(_e: unknown, env: Env, ctx: Ctx) {
    const now = Date.now();
    ctx.waitUntil(
      env.DB.batch([
        env.DB.prepare('DELETE FROM sessions WHERE last_ts < ?').bind(now - 90 * DAY),
        env.DB.prepare('DELETE FROM game_starts WHERE ts < ?').bind(now - 90 * DAY),
        env.DB.prepare('DELETE FROM events WHERE ts < ?').bind(now - 30 * DAY),
      ]),
    );
  },
};
