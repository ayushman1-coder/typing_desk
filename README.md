# Meridian — Honest Typing Practice

Open the site and type immediately — no login. Progress is stored in this browser; use Export / Import in the sidebar to move it between devices.

## What’s included

- **Practice** — Real English or common words; optional punctuation
- **Learn** — Both-hand drills that keep rolling until you stop
- **Exam** (`/exam`) — Timed bilingual passages (English / Hindi / Mixed), typed minutes, dense book-like scrollable paragraphs, exam scoring
- **Guide** (`/guide`) — Personal coaching from this device’s mistakes and weak keys
- **Analysis** — Keyboard heatmap and per-key detail (`/analysis`)
- **Finger map** — Compact color legend per finger on every typing section (light & dark)
- **Results** — Net WPM, accuracy, coaching tip, vs your best/avg, discard run
- **Local progress** — History, export/import JSON (no cloud account)

## Words

Practice words live in `src/data/texts.ts`. Exam passages live in `src/data/exams.ts`. Practice word count fills the box (~3 lines). Exam passages are long continuous prose and scroll with the caret.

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
