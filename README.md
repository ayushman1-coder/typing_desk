# Typing Desk

Typing practice for SSC, CPCT, High Court, and railway exams.

Open the site and start typing — no account required. Progress stays in the browser (Export / Import to move devices). Install as a PWA for offline use after the first visit.

**Live demo:** https://meridian-type.apps.grok.bot

## Features

- **Practice** — 10 chapters × 3 difficulty levels, warm-up, and mistake replay
- **Learn** — English finger-map drills (correct key only advances)
- **Real exam** — Passage above, empty box below; no backspace; SSC/CPCT-style scoring
- **Live practice** — Coloured timed passage mode
- **Hindi** — Remington Gail + InScript layouts, Hindi UI toggle
- **Guide & Analysis** — Targets, streaks, weak keys, charts
- **Optional Google Sign-In** — Sync sessions and key stats to Postgres

## Quick start

```bash
npm install
cp .env.example .env.local   # optional
npm run dev
```

App runs on [http://localhost:3847](http://localhost:3847).

```bash
npm run build && npm start
npm run selftest
```

## Environment

| Variable | Required | Purpose |
|---|---|---|
| `GOOGLE_CLIENT_ID` | No | Google OAuth Web client ID for sign-in |
| `AUTH_SECRET` | With Google | Long random string (≥16 chars) to sign session cookies |
| `DATABASE_URL` | No | Postgres URL; falls back to local in-memory DB |

Create a Web client in [Google Cloud Console](https://console.cloud.google.com/), add your origins (including `http://localhost:3847`), then set the variables on your host. Never commit secrets.

## Deploy

### Cloudflare Workers (OpenNext)

Worker name in `wrangler.jsonc` is `typing-website` (must match the Cloudflare project and `WORKER_SELF_REFERENCE`).

Dashboard → Workers → Settings → Build → **Deploy command:** `npm run deploy`

Set `GOOGLE_CLIENT_ID`, `AUTH_SECRET`, and `DATABASE_URL` in Worker secrets.

```bash
npm run preview   # local Workers runtime
npm run deploy
```

## Data & privacy

- Guest progress: browser storage only
- Signed-in: profile + sessions + key stats in Postgres under `google:<id>`
- Delete cloud data from `/privacy`

## Project layout

```
src/app          Pages and API routes
src/components   UI
src/data         Passages, presets, rules
src/lib          Scoring, storage, auth, DB
migrations       SQL schema
public           Icons, service worker
scripts          Generators and selftests
```

## License

MIT — see [LICENSE](LICENSE).
