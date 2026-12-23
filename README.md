# Typing Desk

**Adaptive typing practice and real-exam mocks** for SSC, CPCT, High Court, railway, and other clerk and court typing exams — English and Hindi.

[![Live demo](https://img.shields.io/badge/live-typing--desk.workers.dev-1f5c4a?style=flat-square)](https://typing-desk.ayushmany845.workers.dev)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square)](https://nextjs.org/)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?style=flat-square)](https://workers.cloudflare.com/)

**Live:** [typing-desk.ayushmany845.workers.dev](https://typing-desk.ayushmany845.workers.dev)  
**Source:** [github.com/ayushman1-coder/typing_desk](https://github.com/ayushman1-coder/typing_desk)

<p align="center">
  <img src="docs/screenshots/practice-adaptive.png" alt="Typing Desk — Adaptive practice" width="900" />
</p>

No account required. Progress stays in the browser. Install as a PWA for offline use after the first visit.

---

## Features

| Area | What you get |
| --- | --- |
| **Learn** | Adaptive unlock path — words from unlocked keys (home row → full alphabet at ~95% accuracy) |
| **Practice** | Mixed words (both upper / lower / mix) and chapter drills for speed after keys unlock |
| **Exam** | Real-exam mocks — Start mock shows a short marking warning, then a full exam screen. Each exam uses an original sample paper at that exam’s length |
| **Hindi** | Remington Gail + InScript typed from a normal English keyboard, Hindi UI |
| **My Plan** | Target exam, countdown, three daily tasks, gap to qualifying, top mistakes and typing basics |
| **Analysis** | Heatmaps, improved-this-week / still-weak keys, streaks |
| **Optional sync** | Google Sign-In + Postgres when configured |

---

## Quick start

```bash
npm install
cp .env.example .env.local   # optional — app runs without secrets
npm run dev
```

Open [http://localhost:3847](http://localhost:3847).

```bash
npm run build && npm start
npm run selftest
```

---

## Environment

| Variable | Required | Purpose |
| --- | --- | --- |
| `GOOGLE_CLIENT_ID` | No | Google OAuth Web client ID |
| `AUTH_SECRET` | With Google | Session cookie signing secret (≥16 chars) |
| `DATABASE_URL` | No | Postgres URL; falls back to local in-memory DB |

Create a Web client in [Google Cloud Console](https://console.cloud.google.com/), add your origins (including `http://localhost:3847`), then set the variables on your host. **Never commit secrets.**

---

## Deploy (Cloudflare Workers)

Worker name: **`typing-desk`** → [typing-desk.ayushmany845.workers.dev](https://typing-desk.ayushmany845.workers.dev)

```bash
git pull
npm install
npx wrangler login    # once
npm run deploy        # OpenNext build + wrangler deploy
```

Or in the Cloudflare dashboard → Workers → **typing-desk** → Settings → Builds:

- Build / deploy command: `npm run deploy`
- Branch: `main`

Set Worker secrets (not in git): `GOOGLE_CLIENT_ID`, `AUTH_SECRET`, and optionally `DATABASE_URL`.

Authorized JavaScript origin for Google OAuth:  
`https://typing-desk.ayushmany845.workers.dev`

---

## Privacy

- Guest progress: browser storage only  
- Signed-in: profile + sessions + key stats under `google:<id>`  
- Delete cloud data from `/privacy`

---

## Project layout

```
src/app          Pages and API routes
src/components   UI
src/data         Passages, presets, key unlock path
src/lib          Scoring, storage, adaptive lessons, auth
migrations       SQL schema
public           Icons, PWA, OG image
docs             Screenshots and notes
scripts          Generators and selftests
```

---

## License

MIT — see [LICENSE](LICENSE).
