# Vorstid 🍻

**Kveldens beste forslag** — the all-in-one party and drinking game for the
pre-party (*vorspiel*). Card games, table games, a Christmas party mode and a
virtual casino, on one phone or with everyone on their own phone.

**▶ Play: [vorstid.no](https://vorstid.no)**

It is a web app (PWA), so there is nothing to download from an app store.
On iPhone open it in Safari → Share → **Add to Home Screen**; on Android use
Chrome's **Install app**. It then opens full-screen like a normal app and
works offline (except online rooms).

> Vorstid was called **Vorslag** (vorslag.no) and before that **Pass & Pour**.
> The repository is now `kfenger/vorstid` (renamed from `pass-pour`, then
> `vorslag`; old links redirect). vorslag.no forwards to vorstid.no, and the
> last Vorslag version is kept in the protected branch `version/vorslag`.

---

## Contents

- [What's in the app](#whats-in-the-app)
- [How it works](#how-it-works)
- [Hosting and setup](#hosting-and-setup)
- [Branches, releases and backups](#branches-releases-and-backups)
- [Develop locally](#develop-locally)
- [Repository layout](#repository-layout)
- [Monitoring and dashboard](#monitoring-and-dashboard)
- [Security and privacy](#security-and-privacy)

---

## What's in the app

The app opens on a **mode picker**. Each mode has its own games.

### 🎉 Fest (party)

| Game | Notes |
| --- | --- |
| Snusboksen | "Who is most likely…" questions — throw (or point) the snus box at the one who fits. |
| Party Mix | A mix of every card type below. |
| Drikk hvis / Drink If… | Everyone it applies to drinks. |
| Jeg har aldri / Never Have I Ever | |
| Mest sannsynlig / Most Likely To | |
| Hva vil du helst / Would You Rather | |
| Nøtt eller sannhet / Truth or Dare | |
| Opp eller ned / Up or Down | 2 is low, Ace is high; a miss costs one sip per card in the pile. |
| Opus | Roll for a 6 and pass the die while the bundled song plays; whoever holds a die at the drop drinks. |
| Rygg mot rygg / Back to Back | |
| Bomben / The Bomb | Say one from the category and pass the phone before it explodes. |
| Ride the Bus | |
| Three Man (dice) | |
| Spinn flaska / Spin the Bottle | The bottle picks someone; they get a task with its penalty (shots, drinking buddies, toasts, sips). |
| Egne kort / Own cards | Players write anonymous cards — group (online) only. |
| Ring of Fire | Rules for the classic with every card explained; the in-app version is *coming soon*. |

**Klassikere (classics):** rule pages for games you play without the app:
Beerpong, Flip Cup, Tommelen (The Thumb Game), Søk dekning, president!,
Thunderstruck, Rattlin' Bog, Icing and Langfingeren (The Long Finger: a drink
too close to the table edge gets pushed in).

### 🎄 Julebord (Christmas)

Christmas Mix, Christmas Quiz (flip cards), Never Have I Ever: Christmas and
Most Likely: Christmas — with a snowy Christmas theme.

### 🎲 Brettspill (board game): Vorsløypa

One big drinking board game on a snake-shaped trail of 36 squares that fits
an iPhone screen without scrolling. Roll the 3D die (with matching dice
sounds) and hop your pawn forward. Squares include drink, give out,
everyone drinks, neighbours, duo (two random players, everyone gets picked
once per round), shortcuts up and slides down, roll again, skip, swap places,
new rule, challenges (only the penalty for refusing is shown), category
rounds and **drinking buddies** (chosen with a button and tracked for the
rest of the game). Landing on someone costs them a sip; first to the goal
wins and the board resets for the next game.
Playable on **one phone** (only the board, no buttons for who drinks) or in
an online group.

### 🎰 Casino (virtual chips only — never real money)

A group-only mode: everyone plays on their own phone and every game starts
with fresh chips. Roulette (European wheel), Blackjack, Texas Hold'em Poker,
Horse Race, High Card, Higher or Lower, Red or Black and Odd or Even.

### Settings that apply everywhere

- **Level:** Rolig (calm) · Fest (party, default) · Krydret 18+ (spicy).
- **Drinking amount 1x / 2x / 3x:** multiplies every number of sips. In an
  online room the host's setting applies to the whole room.
- **Language:** Norsk and English. Light and dark theme.
- **Sound and vibration.** The sound effects mix with other music, so Spotify
  and other apps keep playing (on iPhone the silent switch mutes the effects).
  Only the Opus song pauses other music while it plays.
- **How to play (ⓘ):** every game has rules and an animated demo.

---

## How it works

### One phone

Add the players, pick a game and pass the phone around. Players and settings
are saved only in the browser on that phone.

### Online rooms (everyone on their own phone)

1. One person taps **Create group** and becomes the host.
2. The others join with the room code, the invite link or the QR code.
3. The group stays together across games and modes. While you are in a group
   the lobby is your home screen: back and swipe stay in the lobby (⚙️ opens
   settings), and you leave with **Leave group**, which opens the game list of the mode the
   lobby was showing.
   When the host closes a game, everyone goes back to the lobby.
4. Only the player whose turn it is can act (the host can override for
   someone who is away). Whoever has to drink gets a big **DRINK!** on their
   own phone.

Rooms run on **Supabase Realtime broadcast**: phones talk through a realtime
channel and nothing is stored in a database. A room exists only while its
players are connected.

### Tech stack

- **Vite + React 19 + TypeScript**, plain CSS, no UI framework.
- **PWA:** web manifest and a service worker (`web/public/sw.js`) for offline
  play and fast loading.
- **Supabase Realtime** for online rooms; **WebCrypto** for signed and
  encrypted room messages.
- **Vitest** unit tests for the game engine, content and security code.

---

## Hosting and setup

| What | Where |
| --- | --- |
| **Production** | Cloudflare Workers (static assets), worker `pass-pour` → **vorstid.no** and **www.vorstid.no** (also `pass-pour.kfenger.workers.dev`) |
| **Test site** | GitHub Pages — `https://kfenger.github.io/vorstid/` |
| **Domain** | `vorstid.no` and the old `vorslag.no`, both bought at Webhuset, DNS on Cloudflare (nameservers `magnolia` / `randy.ns.cloudflare.com`) |
| **Online rooms** | Supabase project `cuzoomohtgxskfzuimot` (Realtime broadcast only, no tables) |

### Cloudflare (production)

- Cloudflare **Workers Builds** is connected to this repository and builds
  every push to `main`:
  - root directory: `/web`
  - build command: `npm ci && npm run build`
  - deploy command: `npx wrangler@4 deploy` (reads `web/wrangler.jsonc`)
  - build variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `NODE_VERSION=22`
- `web/wrangler.jsonc` describes the worker: the static app from `./dist`, plus
  a small worker (`web/worker/`) that only runs for `/api/*` and `/admin`
  (see [Monitoring and dashboard](#monitoring-and-dashboard)).
- `web/public/_headers` sets security headers and caching (the app shell and
  service worker are never cached; hashed files are cached for a year).
- **vorstid.no** is the only address of the app. **vorslag.no** (the old
  name) is no longer connected to the worker: a Cloudflare redirect rule on
  the vorslag.no zone forwards every request (301, same path and query) to
  vorstid.no, so old links and QR codes still work.
- The domain has HTTPS certificates for `vorstid.no` / `*.vorstid.no` (and the same for vorslag.no), and
  **Always Use HTTPS** is on.

### GitHub Pages (test site)

`.github/workflows/deploy-web.yml` runs the tests, builds `web/` and publishes
it to GitHub Pages on every push to `main` **and** to the work branch
`claude/drinking-game-modernize-i99num`, so new changes can be tried on the
test site before they go to production. All asset paths are relative
(`base: './'`), so the same build works on any path or domain.

### Supabase

- Free projects pause after about 7 days without traffic.
  `.github/workflows/supabase-keepalive.yml` calls the small `pp_ping()`
  function once a day to keep the project awake.
- The anon key is a public, browser-side key by design. To use another
  project, set the repository **variables** `SUPABASE_URL` and
  `SUPABASE_ANON_KEY` (Settings → Secrets and variables → Actions →
  Variables) and the same two `VITE_…` variables in Cloudflare, then run
  `web/supabase/migrations/*.sql` in the new project.
- Without Supabase settings the app still works in one-phone mode; the online
  buttons are hidden.

---

## Branches, releases and backups

| Branch | Purpose |
| --- | --- |
| `main` | Production — what runs on vorstid.no. |
| `claude/drinking-game-modernize-i99num` | Work branch — changes land here first and show up on the GitHub Pages test site. |
| `mvp-v1` | The first version (MVP): the original "Pass & Pour" Expo / React Native app made with Rork (the `expo/` folder, removed from `main`). **Must never be deleted.** |
| `version/v2`, `version/v3`, … | A backup of `main` taken right before each merge. |
| `version/vorslag` | The last version under the old name **Vorslag**, kept before the rename to Vorstid. |
| `version/vorstid-mvp` | The first Vorstid release (MVP) on vorstid.no. |

**Release routine:** before every merge into `main`, the current `main` is
copied to the next `version/vN` branch, then the work branch is merged.
A GitHub ruleset named **Backup** protects `mvp-v1` and `version/*` from
deletion and force-pushes. To roll back, deploy (or merge) the matching
`version/vN` branch.

---

## Develop locally

Requires Node.js 22.

```bash
cd web
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests
npm run typecheck  # TypeScript check
npm run build      # production build in web/dist
npm run preview    # serve the production build
```

- Add `?transport=local` to the URL to test online rooms between browser tabs
  without Supabase.
- To use Supabase locally, create `web/.env.local` with `VITE_SUPABASE_URL`
  and `VITE_SUPABASE_ANON_KEY`.
- After editing `web/public/logo.svg`, regenerate the icons with
  `node scripts/make-icons.mjs` (needs Playwright).

### Editing the cards

All game text is in `web/src/content/`:

| File | Content |
| --- | --- |
| `no.ts`, `en.ts` | The main packs (Drink If, Never Have I Ever, Truth or Dare, challenges, rules, Ring of Fire cards), split into levels 1–3 |
| `extra-no.ts`, `extra-en.ts` | Snusboksen questions, drink challenges and drink dares |
| `jul.ts` | Christmas content and quiz |
| `spin.ts` | Spin the Bottle tasks and penalties |
| `rules.ts` | "How to play" texts for every game |

Placeholders: `{p}` / `{p2}` = random players, `{n1}` `{n2}` `{n3}` = a
number of sips that follows the 1x/2x/3x setting.

---

## Repository layout

```
.github/workflows/   GitHub Pages deploy + Supabase keep-alive
web/                 the Vorstid web app (everything live comes from here)
  src/content/       card text, rules texts (Norsk + English)
  src/game/          game engine (pure and unit-tested), modes, randomness
  src/online/        room protocol, message signing, transports
  src/screens/       screens (home, setup, card games, table games, casino…)
  src/ui/            design-system components and the card renderer
  public/            logo, icons, manifest, service worker, Opus song, _headers
  supabase/          database migrations (keep-alive function only)
  tests/             vitest unit tests
  worker/            Cloudflare worker: anonymous visit stats + /admin dashboard
  wrangler.jsonc     Cloudflare Workers config
```

---

## Monitoring and dashboard

**Owner dashboard: [vorstid.no/admin](https://vorstid.no/admin)** (password protected).

- **On the site now**: country, city, network provider, device, OS, browser,
  installed app or browser, which screen and game is open, and how long they
  have been there.
- **Visitors**: visits per day and per hour, countries, cities, network
  providers, devices, browsers, languages and the most played games.
- **Unusual activity**: automated browsers, visitors that send far too many
  requests, requests sent from other websites, and wrong dashboard passwords.
- **Cloudflare (all requests, also bots that never open the app)**: requests
  and threats per hour, countries, blocked requests, automated clients,
  scanners looking for weak spots (e.g. `/.env`) and known bots. This part
  needs a read-only API token: create a Custom token with
  `Zone · Analytics · Read` for vorstid.no, then add it to the worker as a
  secret named `CF_API_TOKEN` (Workers & Pages → pass-pour → Settings →
  Variables and Secrets).

How it works:

- The app (live site only, `src/stats.ts`) sends a small anonymous ping when it
  opens, when the screen changes and once a minute while it is visible. It
  holds a random id for the browser tab — no cookies, nothing personal.
- The worker (`web/worker/`) adds country, city and network from Cloudflare and
  device/OS/browser from the user agent, and saves it in the **D1 database
  `vorstid-stats`** (EU jurisdiction, schema in `web/worker/schema.sql`).
  **IP addresses are never stored.** A daily job deletes visits after 90 days
  and events after 30.
- The dashboard password is the worker secret `ADMIN_PASSWORD` (change it in
  Workers & Pages → pass-pour → Settings → Variables and Secrets; changing it
  signs everyone out). Sign-ins last 12 hours; 8 wrong passwords from the same
  network locks it for 15 minutes.

Also in Cloudflare:

- **Web Analytics** (Analytics & Logs → Web Analytics): cookie-free page views,
  countries, devices and Core Web Vitals. The app loads the beacon itself.
- **Security → Events**: every blocked or challenged request, with IP,
  country, network and user agent.
- **Protection**: DDoS protection (always on), Bot Fight Mode, security level
  medium, and a rate-limiting rule that blocks anyone sending more than 60
  requests in 10 seconds (for 10 seconds).
- **Email alerts** (Notifications): HTTP DDoS attack, and Security Insights.

Run the worker locally: `npm run build`, then
`npx wrangler d1 execute vorstid-stats --local --file worker/schema.sql`, put
`ADMIN_PASSWORD=...` in `web/.dev.vars`, and run `npx wrangler dev`.

---

## Security and privacy

- **No accounts, no ads, no cookies.** Players and custom cards are stored
  only in the browser (localStorage), and everything read back is validated.
  Visits are counted anonymously for the owner's dashboard (no IP addresses,
  deleted after 90 days).
- **No database for game data.** Rooms use Realtime broadcast only, so there
  are no tables anyone could read or change.
- **Signed messages.** Each device makes an ECDSA P-256 key pair; every room
  message is signed and guests pin the host's key (the invite link / QR code
  carries its fingerprint), so nobody can pretend to be the host or another
  player. The host validates and rate-limits messages and can kick players or
  lock the room.
- **Encrypted private data.** Poker hole cards are encrypted for each player
  (ECDH P-256 + AES-GCM).
- Room codes come from a cryptographic random generator. A strict
  Content-Security-Policy is built into `index.html`, and all user text is
  rendered as plain text.

---

**Drink responsibly.** Know your limits, drink water, and never drink and
drive. Vorstid is for adults of legal drinking age.
