# Typing Desk

Typing practice for SSC, CPCT, High Court, and railway exams.

Open the site and start typing — no account required. Progress stays in the browser (Export / Import to move devices). Install as a PWA for offline use after the first visit.

**Live demo:** https://typing-desk.ayushmany845.workers.dev  
**Source:** https://github.com/ayushman1-coder/typing_desk

## Features

- **Practice · Adaptive** — Keybr-style lessons from your weak keys, with a letter unlock path (home row → full alphabet)
- **Practice · Chapters** — 10 chapters × 3 difficulty levels, warm-up, and mistake replay
- **Learn** — English finger-map drills (correct key only advances)
- **Real exam** — Passage above, empty box below; no backspace; SSC/CPCT-style scoring
- **Live practice** — Coloured timed passage mode
- **Hindi** — Remington Gail + InScript layouts, Hindi UI toggle
- **Guide & Analysis** — Targets, streaks, improved-this-week / still-weak keys, heatmaps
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

Live Worker: **`typing-desk`** → https://typing-desk.ayushmany845.workers.dev  
(`wrangler.jsonc` `name` and `WORKER_SELF_REFERENCE` must stay `typing-desk`.)

From your machine (with Cloudflare login):

```bash
git pull
npm install
npx wrangler login          # once
npm run deploy              # OpenNext build + wrangler deploy
```

Or in Cloudflare dashboard → Workers → **typing-desk** → Settings → Builds, set deploy command to `npm run deploy` and trigger a new build from `main`.

Set secrets in the Worker (Settings → Variables / Secrets), not in git:

- `GOOGLE_CLIENT_ID`
- `AUTH_SECRET`
- `DATABASE_URL` (if you use Postgres)

In Google Cloud OAuth, add Authorized JavaScript origin:  
`https://typing-desk.ayushmany845.workers.dev`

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
