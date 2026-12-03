/* The owner's dashboard: login page, dashboard page, its CSS and its script.
 * Everything that comes from visitors (city, network name, user agent, ...) is
 * escaped before it is shown. */

const head = (title: string) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${title}</title>
<link rel="stylesheet" href="/admin/app.css">
</head>`;

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const loginPage = (message = '') => `${head('Vorstid dashboard')}
<body class="login">
  <form method="post" action="/admin/login" class="login-box">
    <h1>Vorstid dashboard</h1>
    ${message ? `<p class="msg">${escapeHtml(message)}</p>` : ''}
    <label>Password<input type="password" name="password" autocomplete="current-password" required autofocus></label>
    <button type="submit">Sign in</button>
  </form>
</body></html>`;

export const dashboardPage = () => `${head('Vorstid dashboard')}
<body>
  <header class="top">
    <h1>Vorstid dashboard</h1>
    <span id="updated" class="muted"></span>
    <form method="post" action="/admin/logout"><button class="ghost" type="submit">Sign out</button></form>
  </header>
  <main id="app"><p class="muted">Loading…</p></main>
  <script src="/admin/app.js"></script>
</body></html>`;

export const ADMIN_CSS = `
:root { color-scheme: dark; --bg:#0e0f13; --card:#181a21; --line:#2a2d37; --text:#eceef3; --muted:#9097a6; --accent:#ff7a45; --good:#30d158; --warn:#ffd60a; --bad:#ff453a; --bar:#ff7a45; }
* { box-sizing: border-box; }
body { margin:0; background:var(--bg); color:var(--text); font:14px/1.45 -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif; }
h1 { font-size:20px; margin:0; }
h2 { font-size:15px; margin:0 0 10px; }
.muted { color:var(--muted); }
.top { position:sticky; top:0; z-index:2; display:flex; gap:12px; align-items:center; padding:12px 16px; background:rgba(14,15,19,.92); backdrop-filter:blur(10px); border-bottom:1px solid var(--line); }
.top #updated { margin-left:auto; font-size:12px; }
button { font:inherit; border:0; border-radius:10px; padding:9px 14px; background:var(--accent); color:#111; font-weight:700; cursor:pointer; }
button.ghost { background:transparent; color:var(--muted); border:1px solid var(--line); padding:6px 10px; }
main { padding:16px; max-width:1300px; margin:0 auto; display:grid; gap:16px; }
.tiles { display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:12px; }
.tile, .card { background:var(--card); border:1px solid var(--line); border-radius:14px; padding:14px; min-width:0; }
.tile b { display:block; font-size:28px; line-height:1.1; }
.tile span { color:var(--muted); font-size:12px; }
.tile.live b { color:var(--good); }
.tile.alert b { color:var(--warn); }
.grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(290px, 1fr)); gap:12px; }
.section-title { font-size:13px; text-transform:uppercase; letter-spacing:.06em; color:var(--muted); margin:8px 0 -4px; }
.table-wrap { overflow-x:auto; }
table { width:100%; border-collapse:collapse; font-size:13px; }
th { text-align:left; color:var(--muted); font-weight:600; padding:6px 8px; border-bottom:1px solid var(--line); white-space:nowrap; }
td { padding:7px 8px; border-bottom:1px solid var(--line); vertical-align:top; }
tr:last-child td { border-bottom:0; }
.bars { display:grid; gap:6px; }
.bar { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:8px; position:relative; padding:4px 8px; border-radius:8px; overflow:hidden; }
.bar i { position:absolute; inset:0 auto 0 0; background:var(--bar); opacity:.22; border-radius:8px; }
.bar span { position:relative; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.bar em { position:relative; font-style:normal; color:var(--muted); font-variant-numeric:tabular-nums; }
.chart svg { width:100%; height:140px; display:block; }
.chart .lbl { display:flex; justify-content:space-between; color:var(--muted); font-size:11px; margin-top:4px; }
.pill { display:inline-block; font-size:11px; padding:1px 7px; border-radius:99px; background:#2a2d37; color:var(--muted); margin:1px 2px 1px 0; }
.pill.bad { background:rgba(255,69,58,.18); color:#ff8a80; }
.pill.warn { background:rgba(255,214,10,.15); color:var(--warn); }
.pill.good { background:rgba(48,209,88,.15); color:var(--good); }
.empty { color:var(--muted); padding:8px 0; }
.note { color:var(--muted); font-size:13px; }
.note code { background:#22252e; padding:1px 5px; border-radius:5px; }
.login { min-height:100vh; display:grid; place-items:center; padding:16px; }
.login-box { width:100%; max-width:340px; display:grid; gap:14px; background:var(--card); border:1px solid var(--line); border-radius:16px; padding:22px; }
.login-box label { display:grid; gap:6px; color:var(--muted); }
.login-box input { font:inherit; padding:10px 12px; border-radius:10px; border:1px solid var(--line); background:#0e0f13; color:var(--text); }
.login-box .msg { margin:0; color:var(--warn); }
@media (max-width:600px) { main { padding:12px; } .tile b { font-size:24px; } }
`;

export const ADMIN_JS = `(() => {
  const app = document.getElementById('app');
  const updated = document.getElementById('updated');
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  let regionNames; try { regionNames = new Intl.DisplayNames(['en'], { type: 'region' }); } catch { regionNames = null; }
  const flag = (cc) => /^[A-Z]{2}$/.test(cc || '') ? String.fromCodePoint(...[...cc].map((c) => 127397 + c.charCodeAt(0))) : '🏳️';
  const countryName = (cc) => { if (!cc || cc === '?') return 'Unknown'; if (cc === 'T1') return 'Tor network'; if (cc === 'XX') return 'Unknown'; try { return regionNames ? regionNames.of(cc) : cc; } catch { return cc; } };
  const country = (cc) => flag(cc) + ' ' + esc(countryName(cc));
  const num = (n) => Number(n || 0).toLocaleString('en');
  const time = (ts) => new Date(ts).toLocaleString('en-GB', { timeZone: 'Europe/Oslo', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  const dur = (ms) => { const m = Math.round(ms / 60000); return m < 1 ? '<1 min' : m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min'; };
  const GAMES = { snus: 'Snusboksen', mix: 'Mix', 'drink-if': 'Drink if', never: 'Never have I ever', 'most-likely': 'Most likely', wyr: 'Would you rather', 'truth-dare': 'Truth or dare', 'higher-lower': 'Up or down', opus: 'Opus', b2b: 'Back to back', bomb: 'Bomb', kings: 'Ring of fire', bus: 'Bus', dice: 'Dice', spin: 'Spin the bottle', custom: 'Own cards', 'jul-mix': 'Christmas mix', 'jul-quiz': 'Christmas quiz', 'jul-never': 'Christmas never', 'jul-likely': 'Christmas most likely', 'c-roulette': 'Roulette', 'c-blackjack': 'Blackjack', 'c-poker': 'Poker', horse: 'Horse race', 'c-highcard': 'High card', 'c-updown': 'Casino up/down', 'c-redblack': 'Red or black', 'c-oddeven': 'Odd or even', board: 'Board game' };
  const SCREENS = { age: 'Age check', start: 'Start screen', home: 'Game list', players: 'Adding players', setup: 'Game setup', play: 'Playing', settings: 'Settings', custom: 'Own cards', classics: 'Classic rules', online: 'Create / join group', room: 'Group lobby' };
  const MODES = { fest: 'Party', jul: 'Christmas', casino: 'Casino', board: 'Board game' };
  const AUTOMATED = /bot|crawl|spider|slurp|curl|wget|python|httpx|aiohttp|axios|node-fetch|undici|go-http|java\\/|okhttp|libwww|scrapy|headless|phantom|selenium|puppeteer|playwright|postman|insomnia|http-client|powershell|scan|zgrab|masscan|nmap|nikto|sqlmap/i;
  const EVENT_LABEL = { automated: ['Automated browser', 'bad'], 'ping-flood': ['Ping flood', 'bad'], 'bad-origin': ['Request from another site', 'warn'], 'login-failed': ['Wrong dashboard password', 'warn'], login: ['Dashboard sign-in', 'good'] };

  const bars = (rows, label = (k) => esc(k)) => {
    if (!rows || !rows.length) return '<div class="empty">No data yet</div>';
    const max = Math.max(...rows.map((r) => r.n));
    return '<div class="bars">' + rows.map((r) => '<div class="bar"><i style="width:' + (r.n / max * 100).toFixed(1) + '%"></i><span>' + label(r.k) + '</span><em>' + num(r.n) + '</em></div>').join('') + '</div>';
  };
  const card = (title, body) => '<section class="card"><h2>' + title + '</h2>' + body + '</section>';
  const column = (values, labels, color = 'var(--bar)', extra) => {
    if (!values.length || !values.some((v) => v)) return '<div class="empty">No data yet</div>';
    const max = Math.max(...values, 1), w = 100 / values.length;
    let s = '<svg viewBox="0 0 100 40" preserveAspectRatio="none">';
    values.forEach((v, i) => { const h = v / max * 38; s += '<rect x="' + (i * w + w * 0.12).toFixed(2) + '" y="' + (40 - h).toFixed(2) + '" width="' + (w * 0.76).toFixed(2) + '" height="' + h.toFixed(2) + '" rx="0.6" fill="' + color + '"><title>' + esc(labels[i]) + ': ' + num(v) + '</title></rect>'; });
    if (extra) extra.forEach((v, i) => { if (!v) return; const h = v / max * 38; s += '<rect x="' + (i * w + w * 0.12).toFixed(2) + '" y="' + (40 - h).toFixed(2) + '" width="' + (w * 0.76).toFixed(2) + '" height="' + h.toFixed(2) + '" fill="var(--bad)"><title>' + esc(labels[i]) + ': ' + num(v) + ' threats</title></rect>'; });
    return '<div class="chart">' + s + '</svg><div class="lbl"><span>' + esc(labels[0]) + '</span><span>' + esc(labels[labels.length - 1]) + '</span></div></div>';
  };

  function render(d) {
    const c = d.counts || {};
    const avg = c.week ? (c.weekTime || 0) / c.week : 0;
    const unusual = (d.eventKinds || []).filter((e) => e.k !== 'login').reduce((s, e) => s + e.n, 0);
    let h = '<div class="tiles">' +
      '<div class="tile live"><b>' + num(c.active) + '</b><span>On the site now</span></div>' +
      '<div class="tile"><b>' + num(c.day) + '</b><span>Visits, last 24 h</span></div>' +
      '<div class="tile"><b>' + num(c.week) + '</b><span>Visits, last 7 days</span></div>' +
      '<div class="tile"><b>' + num(c.month) + '</b><span>Visits, last 30 days</span></div>' +
      '<div class="tile"><b>' + dur(avg) + '</b><span>Average visit, 7 days</span></div>' +
      '<div class="tile' + (unusual ? ' alert' : '') + '"><b>' + num(unusual) + '</b><span>Unusual events, 7 days</span></div>' +
      '</div>';

    // who is on the site right now
    const act = d.active || [];
    h += card('On the site now <span class="muted">(active in the last 2 minutes)</span>', act.length ? '<div class="table-wrap"><table><thead><tr><th>Where</th><th>Network</th><th>Device</th><th>Doing</th><th>Here for</th></tr></thead><tbody>' + act.map((a) =>
      '<tr><td>' + country(a.country) + '<br><span class="muted">' + esc([a.city, a.region].filter(Boolean).join(', ')) + '</span></td>' +
      '<td>' + esc(a.as_org || '–') + '</td>' +
      '<td>' + esc(a.device) + ' · ' + esc(a.os) + '<br><span class="muted">' + esc(a.browser) + (a.pwa ? ' · installed app' : '') + '</span>' + (a.flags ? a.flags.split(',').map((f) => ' <span class="pill bad">' + esc(f) + '</span>').join('') : '') + '</td>' +
      '<td>' + esc(SCREENS[a.screen] || a.screen || '–') + (a.game ? ': <b>' + esc(GAMES[a.game] || a.game) + '</b>' : '') + '<br><span class="muted">' + esc(MODES[a.mode] || a.mode || '') + (a.online ? ' · in a group' : '') + '</span></td>' +
      '<td>' + dur(a.last_ts - a.first_ts) + '<br><span class="muted">since ' + time(a.first_ts) + '</span></td></tr>').join('') + '</tbody></table></div>' : '<div class="empty">Nobody right now</div>');

    // visits over time
    const days = [], dayN = [];
    const byDay = Object.fromEntries((d.daily || []).map((r) => [r.d, r.n]));
    for (let i = 29; i >= 0; i--) { const k = new Date(d.now - i * 86400000).toISOString().slice(0, 10); days.push(k.slice(5)); dayN.push(byDay[k] || 0); }
    const hours = [], hourN = [];
    const byHour = Object.fromEntries((d.hourly || []).map((r) => [r.h, r.n]));
    const nowH = Math.floor(d.now / 3600000);
    for (let i = 23; i >= 0; i--) { hours.push(new Date((nowH - i) * 3600000).toLocaleTimeString('en-GB', { timeZone: 'Europe/Oslo', hour: '2-digit', minute: '2-digit' })); hourN.push(byHour[nowH - i] || 0); }
    h += '<div class="grid">' + card('Visits per day <span class="muted">(30 days)</span>', column(dayN, days)) + card('Visits per hour <span class="muted">(24 h, Norway time)</span>', column(hourN, hours)) + '</div>';

    // who and where
    const b = d.breakdown || {};
    h += '<div class="section-title">Visitors, last 7 days</div><div class="grid">' +
      card('Countries', bars(b.country, country)) + card('Cities', bars(b.city)) + card('Network providers', bars(b.as_org)) +
      card('Devices', bars(b.device)) + card('Operating systems', bars(b.os)) + card('Browsers', bars(b.browser)) +
      card('Installed app or browser', bars(b.pwa)) + card('Languages', bars(b.lang)) +
      card('Games started', bars(d.games, (k) => esc(GAMES[k] || k))) + '</div>';

    // unusual activity
    const ev = d.events || [];
    h += '<div class="section-title">Unusual activity, last 7 days</div>' + card('What the app noticed', '<p class="note">Automated browsers that open the app, visitors that send far too many requests, requests made from other websites, and dashboard sign-ins. ' + num(d.flagged) + (d.flagged === 1 ? ' visit' : ' visits') + ' this week looked automated.</p>' +
      (ev.length ? '<div class="table-wrap"><table><thead><tr><th>When</th><th>What</th><th>Where</th><th>Network</th><th>Device</th></tr></thead><tbody>' + ev.map((e) => {
        const [label, cls] = EVENT_LABEL[e.kind] || [e.kind, 'warn'];
        return '<tr><td>' + time(e.ts) + '</td><td><span class="pill ' + cls + '">' + esc(label) + '</span><br><span class="muted">' + esc(e.detail) + '</span></td><td>' + country(e.country) + '<br><span class="muted">' + esc(e.city) + '</span></td><td>' + esc(e.as_org || '–') + '</td><td>' + esc(e.device) + ' · ' + esc(e.os) + '<br><span class="muted">' + esc(e.browser) + '</span></td></tr>';
      }).join('') + '</tbody></table></div>' : '<div class="empty">Nothing unusual 🎉</div>'));

    // Cloudflare's view (every request, also bots that never run the app)
    const cf = d.cloudflare || {};
    h += '<div class="section-title">Cloudflare, last 24 hours (all requests, also bots)</div>';
    if (!cf.enabled) {
      h += card('Not connected yet', '<p class="note">Add a read-only Cloudflare API token to show every request here: blocked attacks, automated clients, scanners and bots. In the Cloudflare dashboard: <b>My Profile → API Tokens → Create token → Custom token</b>, permission <code>Zone · Analytics · Read</code> for vorstid.no. Then <b>Workers &amp; Pages → pass-pour → Settings → Variables and Secrets → Add</b>, type <code>Secret</code>, name <code>CF_API_TOKEN</code>.</p>');
    } else if (cf.error) {
      h += card('Cloudflare data unavailable', '<p class="note">' + esc(cf.error) + '</p>');
    } else {
      const hrs = cf.hours || [];
      const total = hrs.reduce((s, x) => s + x.sum.requests, 0), threats = hrs.reduce((s, x) => s + x.sum.threats, 0);
      const agents = (cf.agents || []).map((a) => ({ k: a.dimensions.userAgent || '(no user agent)', n: a.count, bot: !a.dimensions.userAgent || AUTOMATED.test(a.dimensions.userAgent) }));
      const blocked = (cf.blocked || []);
      h += '<div class="tiles"><div class="tile"><b>' + num(total) + '</b><span>Requests</span></div><div class="tile"><b>' + num(hrs.reduce((s, x) => s + (x.uniq ? x.uniq.uniques : 0), 0)) + '</b><span>Unique visitors (sum per hour)</span></div><div class="tile' + (threats ? ' alert' : '') + '"><b>' + num(threats) + '</b><span>Threats stopped</span></div><div class="tile' + (blocked.length ? ' alert' : '') + '"><b>' + num(blocked.reduce((s, x) => s + x.count, 0)) + '</b><span>Blocked or challenged</span></div></div>';
      h += '<div class="grid">' + card('Requests per hour <span class="muted">(red = threats)</span>', column(hrs.map((x) => x.sum.requests), hrs.map((x) => new Date(x.dimensions.datetime).toLocaleTimeString('en-GB', { timeZone: 'Europe/Oslo', hour: '2-digit', minute: '2-digit' })), 'var(--bar)', hrs.map((x) => x.sum.threats))) +
        card('Countries', bars((cf.countries || []).map((x) => ({ k: x.dimensions.clientCountryName, n: x.count })), country)) + '</div>';
      h += card('Blocked or challenged by Cloudflare', blocked.length ? '<div class="table-wrap"><table><thead><tr><th>Action</th><th>Why</th><th>From</th><th>Requests</th></tr></thead><tbody>' + blocked.map((x) => '<tr><td><span class="pill bad">' + esc(x.dimensions.securityAction) + '</span></td><td>' + esc(x.dimensions.securitySource) + '</td><td>' + country(x.dimensions.clientCountryName) + '</td><td>' + num(x.count) + '</td></tr>').join('') + '</tbody></table></div>' : '<div class="empty">Nothing blocked in the last 24 hours</div>');
      h += '<div class="grid">' +
        card('Automated clients <span class="muted">(scripts, scanners, bots)</span>', bars(agents.filter((a) => a.bot), (k) => esc(k))) +
        card('Pages that do not exist <span class="muted">(often scanners looking for weak spots)</span>', bars((cf.notFound || []).map((x) => ({ k: x.dimensions.clientRequestPath, n: x.count })))) +
        card('Known good bots', bars((cf.bots || []).map((x) => ({ k: x.dimensions.verifiedBotCategory, n: x.count })))) +
        card('Device types', bars((cf.devices || []).map((x) => ({ k: x.dimensions.clientDeviceType, n: x.count })))) +
        card('Response codes', bars((cf.status || []).map((x) => ({ k: String(x.dimensions.edgeResponseStatus), n: x.count })))) +
        card('Top browsers and apps', bars(agents.filter((a) => !a.bot).slice(0, 12), (k) => esc(k))) + '</div>';
    }
    app.innerHTML = h;
  }

  async function load() {
    try {
      const r = await fetch('/admin/api/stats', { credentials: 'same-origin', cache: 'no-store' });
      if (r.status === 401) { location.href = '/admin'; return; }
      render(await r.json());
      updated.textContent = 'Updated ' + new Date().toLocaleTimeString('en-GB', { timeZone: 'Europe/Oslo' }) + ' · refreshes every 30 s';
    } catch (e) {
      updated.textContent = 'Could not refresh: ' + e;
    }
  }
  load();
  setInterval(() => { if (document.visibilityState === 'visible') load(); }, 30000);
})();`;
