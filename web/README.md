# Pass & Pour — web app (v2)

The all‑in‑one party & drinking game, rebuilt as a fast, installable web app
(PWA). Runs on GitHub Pages today and on your own domain later — no App Store
needed. On iPhone: open it in Safari → Share → **Add to Home Screen** and it
launches full‑screen like a native app, and works offline.

## What's inside

**17 games** — Snusboksen (100 questions), Party Mix, Drink If…, Never Have
I Ever, Most Likely To, Would You Rather, Truth or Dare, Back to Back (Rygg
mot rygg), Hot Seat, The Bomb, Ring of Fire, Ride the Bus (Bussruten), Horse
Race (Hesteløpet), Three Man (Terningen), Higher or Lower, Spin the Bottle and
House Rules (your own cards) — plus a rulebook for classics you play without
the phone (beer pong, flip cup, the thumb game, Thunderstruck, icing …).

The app opens on a mode picker: **Party** today, with room for more modes
(Casino is shown as coming soon).

- **Rules for every game:** tap ⓘ on a game, in a game, or in an online lobby
  for an illustrated, step‑by‑step rules sheet — with a short looping
  animation for the games where seeing it helps.
- **Fair turns:** a random player starts. In online rooms only the player
  whose turn it is can act — the host too. The host can switch on "Play for an
  absent player" if someone left their phone.
- **Automatic scoring** only in games that need it: Snusboksen counts the
  receiver and neighbours (and throw‑backs), Truth or Dare counts refusals,
  and the Bomb, Bussruten, Hesteløpet, Terningen and Higher or Lower count
  sips by themselves. Other games have no scoreboard.
- **Two ways to play:** pass one phone around, or **online rooms** where
  everyone joins on their own phone (QR code / link / 6‑letter code). Online,
  everyone votes in Most Likely To and Would You Rather, bets on their own
  horse, rolls the dice / flips their own bus cards / draws from the ring when
  it's their turn, and whoever has to drink gets a big "DRINK!" on their own
  phone. The host's phone runs the rules and keeps the deck hidden.
- **Animations:** cards are dealt out and flipped, dice tumble, horses gallop,
  a glass drains when someone has to drink, confetti for winners, a shake for
  losers — short and never in the way.
- **3 intensity levels:** Chill, Party, Spicy 18+ (needs an extra confirmation).
- **18+ only, sips only.**
- Results screen, active "virus" rules, water‑break reminders, resume a game
  after closing the app, keyboard and swipe controls.
- **Ride the Bus** starts every round with everyone drawing a card — the
  lowest card rides. **Higher or Lower** shows every card of the round and
  clearly ends a round on a wrong guess. **Ring of Fire** has a real ring:
  tap a card, it flies onto the pile in the middle and leaves a gap.
- **English + Norsk** (UI and ~640 cards in each language).
- Apple‑style design: system fonts (SF Pro on Apple, Inter elsewhere), light
  and dark mode, large titles, grouped lists, safe‑area aware, haptics on
  Android, synthesized sound effects, screen stays awake during games.

## Security & privacy

- **No accounts, no tracking, no ads.** Players and custom cards live only in
  the browser's localStorage, and everything read back is validated.
- **No database.** Online rooms use Supabase Realtime *broadcast* only, so
  there are no tables anyone could read, modify or delete (the old app's
  tables allowed exactly that; they have been removed).
- **Signed messages.** Each device creates an ECDSA P‑256 key pair (WebCrypto);
  every room message is signed. Guests pin the host's key (invite links/QR
  codes carry its fingerprint), so nobody in a room can impersonate the host
  or another player. The host validates every message, limits text lengths,
  rate‑limits each sender, and can kick players or lock the room.
- Room codes come from the CSPRNG (≈1 billion combinations, no 0/O/1/I).
- Strict Content‑Security‑Policy, `no-referrer`, React renders all user text
  as text (never HTML), control / bidi‑override characters are stripped.

## Develop

```bash
cd web
npm install
npm run dev        # http://localhost:5173 (online rooms work between tabs)
npm test           # unit tests (engine, content, signing, validation)
npm run build      # production build in web/dist
```

Add `?transport=local` to the URL to test online rooms between browser tabs
without Supabase. Regenerate icons after editing `public/logo.svg` with
`node scripts/make-icons.mjs` (needs Playwright).

## Deploy to GitHub Pages

1. Repository **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Push to `main` (or this branch) — `.github/workflows/deploy-web.yml` tests,
   builds and publishes `web/dist`. You can also run it by hand from the
   **Actions** tab.
   *If the deploy step says the branch is not allowed, open Settings →
   Environments → github-pages and add the branch, or merge to `main`.*
3. The app appears at `https://<your-user>.github.io/pass-pour/`.

### Own domain later

Add a file `web/public/CNAME` containing your domain (e.g. `play.example.com`),
point a DNS CNAME record at `<your-user>.github.io`, and set the domain under
Settings → Pages. All paths are relative, so nothing else changes.

### Online rooms (Supabase)

Online rooms use the existing Supabase project **Pass & Pour** (`cuzoomohtgxskfzuimot`, Paris).

- **No game data is stored.** Rooms run on Realtime *broadcast*, so a room only
  exists while its players are connected. The old app's tables (where anyone
  could read, change or delete every room) have been removed; the migration is
  in `supabase/migrations/`.
- **Always on:** free Supabase projects pause after about 7 days without
  traffic. `.github/workflows/supabase-keepalive.yml` calls the tiny
  `pp_ping()` function once a day so that never happens.
- **Scale:** a room is just a realtime channel, so rooms don't load the
  database. Heartbeats are slow (every 15 s) to keep message counts low. On
  the free plan the limits are about 200 phones connected at the same time and
  2 million messages a month (roughly 100+ hours of 6‑player parties). If you
  outgrow that, the Pro plan raises both limits and no code changes are needed.
- To use another project, set repository **variables** `SUPABASE_URL` and
  `SUPABASE_ANON_KEY` (Settings → Secrets and variables → Actions →
  Variables) and run `supabase/migrations/*.sql` in its SQL editor. Without
  these values the site still works in pass‑the‑phone mode; the online
  buttons are hidden.

## Project layout

```
web/
  src/content/      card text (en.ts, no.ts) by intensity level
  src/game/         game engine (pure, unit‑tested), modes, RNG
  src/online/       room protocol, message signing, transports
  src/screens/      UI screens
  src/ui/           design‑system components and the card renderer
  public/           logo, icons, manifest, service worker
  tests/            vitest unit tests
```

Drink responsibly. Know your limits, drink water, never drink and drive.
