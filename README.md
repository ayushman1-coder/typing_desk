# Meridian — Honest Typing Practice

Open the site and type immediately — no login. Progress is stored in this browser; use Export / Import to move it between devices.

## What’s included

- **Practice** — 10 chapters × 5 levels with unique word pools (difficulty rises within and across chapters), minutes timer, larger typed paragraph, no finger keyboard; Your lane sits horizontally under the typing box
- **Learn** — Both-hand drills that keep rolling until you stop
- **Exam** (`/exam`) — Timed bilingual passages (English / Hindi / Mixed), typed minutes, dense book-like scrollable paragraphs, exam scoring
- **Guide** (`/guide`) — Personal coaching from this device’s mistakes and weak keys
- **Analysis** — Correct/incorrect word totals, accuracy, keyboard heatmap (`/analysis`)
- **Finger map** — Shown on Learn and Exam (hidden on Practice)
- **Results** — Net WPM, accuracy, correct/incorrect words, coaching tip, vs your best/avg
- **Local progress** — History, export/import JSON (no cloud account)

## Words

Practice chapters live in `src/data/chapters.ts` (no repeated stems across the curriculum). Exam passages live in `src/data/exams.ts`. Practice fills an expanded sentence box; Exam passages are long continuous prose and scroll with the caret.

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
