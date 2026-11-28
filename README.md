# Meridian — Honest Typing Practice

Open the site and type immediately — no login.

Typing practice with word sets that fill the box, idle auto-end, live keyboard, analysis, dark theme, and fullscreen focus.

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
