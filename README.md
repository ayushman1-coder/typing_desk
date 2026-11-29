# Meridian — Honest Typing Practice

Open the site and type immediately — no login. Progress is stored in this browser; use Export / Import in the sidebar to move it between devices.

Typing practice with word sets that fill the box, a 6-second idle lock (WPM freezes at the last keystroke), live keyboard, exam passages, weak-key analysis, dark theme, and fullscreen focus.

## What’s included

- **Practice** — Real English or common words, optional punctuation
- **Learn** — Both-hand drills (reach up, reach down, mixed rows, capitals, punctuation)
- **Exam** — Timed passages in English, Hindi, or Mixed (`/exam`), 1–10 minutes, scrolling text, finger map
- **Analysis** — Keyboard heatmap and per-key detail (`/analysis`)
- **Results** — Net WPM, accuracy, coaching tip, vs your best/avg, discard run
- **Local progress** — History, export/import JSON (no cloud account)

## Words

Practice words live in `src/data/texts.ts`. Exam passages live in `src/data/exams.ts`. Word count for practice is based on the typing-box width (~3 lines), not a fixed 4–6 words. Exam passages are long and scroll.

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
