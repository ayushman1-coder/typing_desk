# Meridian — Honest Typing Practice

Open the site and type immediately — no login. Progress is stored in this browser; use Export / Import in the sidebar to move it between devices.

Typing practice with word sets that fill the box, a 45s idle auto-end (with countdown warning), live keyboard, weak-key analysis, dark theme, and fullscreen focus.

## What’s included

- **Practice** — Real English, common words, or quotes; optional punctuation
- **Learn** — Short focused drills that keep rolling until you stop
- **Analysis** — Keyboard heatmap and per-key detail (`/analysis`)
- **Results** — Net WPM, accuracy, coaching tip, vs your best/avg, discard run
- **Local progress** — History, export/import JSON (no cloud account)

## Words

Practice words and quotes live in `src/data/texts.ts`. Word count is based on the typing-box width (~3 lines), not a fixed 4–6 words. Quotes use full multi-line passages.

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
