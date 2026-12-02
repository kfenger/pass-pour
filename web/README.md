# Vorslag — web app

This folder is the Vorslag app that runs on [vorslag.no](https://vorslag.no).
See the [main README](../README.md) for what the app is, how it works, hosting,
branches and backups.

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (engine, content, signing, validation)
npm run build      # production build in dist/
```

- `?transport=local` in the URL tests online rooms between browser tabs
  without Supabase.
- Supabase settings come from `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
  (put them in `.env.local` for local work). Without them the online buttons
  are hidden.
- Card text lives in `src/content/`; how-to texts in `src/content/rules.ts`.
- Regenerate icons after editing `public/logo.svg`:
  `node scripts/make-icons.mjs` (needs Playwright).

Pushing to `main` deploys to Cloudflare (vorslag.no). Pushing to the work
branch deploys only to the GitHub Pages test site.
