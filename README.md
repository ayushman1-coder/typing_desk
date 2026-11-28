# Meridian — Honest Typing Practice

Typing practice with short word bursts, idle auto-end, live keyboard, analysis, dark theme, and a synced **Account** section.

## Words: code vs database

Practice words and quotes live in `src/data/texts.ts` (shipped with the app). They are **not** in the database.

**Keep word lists in code** when they are curated content you version with the app (fast, offline-friendly, no DB cost).

**Put words in a database** only if you need editors/CMS, user-uploaded passages, or huge multilingual libraries updated without redeploying.

The database is used for **accounts**: profiles, synced sessions, and per-key stats across devices.

## Sign-in

Published as **private** or **team**, Meridian uses your **Cursor account** (email + display name from Cursor identity). There is no custom password store and no SMS OTP gate — real mobile OTP would need a separate SMS provider.

Locally, Account uses a **simulated** viewer (`dev@example.com`) so the UI works without a live gate.

## Run locally

```bash
npm install
npm run dev
```

Open http://127.0.0.1:3847

```bash
npm run build
npm start
```

## Stack

Next.js · TypeScript · Tailwind · Framer Motion · Postgres (published) / PGlite (local)
