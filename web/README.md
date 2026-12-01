# Vorslag — web app

_Formerly “Pass & Pour”._

The all‑in‑one party & drinking game, rebuilt as a fast, installable web app
(PWA). Runs on GitHub Pages today and on your own domain later — no App Store
needed. On iPhone: open it in Safari → Share → **Add to Home Screen** and it
launches full‑screen like a native app, and works offline.

## What's inside

The app opens on a **mode picker**. Each mode has its own games and only
shows the rules and mechanics that belong to it.

| Mode | What it is |
| --- | --- |
| 🎉 **Fest** | The general party / drinking mode: Snusboksen, Party Mix, Drink If…, Never Have I Ever, Most Likely To, Would You Rather, Truth or Dare, **Up or Down**, **Opus** (plays the real song from YouTube or a song file saved on the host’s phone; drop at 3:44), Back to Back, The Bomb, Ring of Fire (as a classic with every card explained — the in-app version is coming soon), Ride the Bus, Three Man, Spin the Bottle, House Rules, plus a rulebook for real-world classics. Penalty size (mild / normal / double) for the party cards, with a table showing the exact sips. Every game has an animated how-to demo. |
| 🎄 **Julebord** | Christmas Party: Christmas Mix (challenges, quiz, Santa’s penalty, gifts you can keep and use, Christmas chaos every 7th card), Christmas Quiz, Never Have I Ever: Christmas, Most Likely: Christmas. Snowy theme. |
| 🎰 **Casino** | Virtual chips only (never real money), a group game: tap a table to open a room, everyone plays on their own phone, and every new game starts with fresh chips (roulette spins when everyone taps Ready): **Roulette** (European wheel, numbers / colours / dozens / odd-even), **Blackjack** (dealer stands on 17, blackjack pays 3:2, double down), **Texas Hold'em Poker** (blinds 10/20, side pots, hole cards end-to-end encrypted to each phone), **Horse Race** (bet chips on a suit, winner pays 4×), High Card, Higher or Lower, Red or Black, Odd or Even. One shared chip bank across all tables, rebuy when you run dry, host deals/spins, leaderboard. |

Game details worth knowing:

- **Up or Down:** 2 is low, Ace is high. One prediction per turn, play moves
  on every turn. A miss costs one sip per card in the pile, then the pile is
  cleared. Same value = miss (optionally double).
- **Opus:** roll until a 6 and pass left; a 6 on your first roll lets you
  choose who gets the die; dropping the die or ending up with both dice costs
  a sip; whoever holds a die at the drop takes the penalty you chose. Set the
  drop time for your version of the song, or the host taps “Drop!” live.
  Online, the die is on the holder’s own phone.
- **Online rooms** stay together across games and modes (the host closing a game takes everyone back to the lobby) and work for the Fest card and table games, Opus and every Casino table.
  Only the player whose turn it is can act (the host too, with an override for
  absent players), and whoever has to drink gets a big “DRINK!” on their own
  phone.
- **Rules for every game** (ⓘ), with looping how-to animations for several.
- **English + Norsk**, Apple-style design, light/dark, installable, offline.

## Security & privacy

- **No accounts, no tracking, no ads.** Players and custom cards live only in
  the browser's localStorage, and everything read back is validated.
- **Private messages are end-to-end encrypted.** Secret game data (each
  player's poker hole cards) is encrypted per player with
  ECDH P‑256 + AES‑GCM, so even someone listening to the room channel can’t
  read it.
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
