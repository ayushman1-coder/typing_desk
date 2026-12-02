# Typing Desk — SSC, CPCT and High Court typing practice

Open the site and type immediately — no login. Progress stays in this browser (Export / Import to move devices). Install it as a PWA; after the first visit it works offline.

Built for Indian government exam aspirants: SSC CGL DEST, SSC CHSL, CPCT (MP), High Court / state clerk, and railway (RRB / RRC) typing tests.

## What’s included

- **Practice** — 10 chapters × 3 levels by **difficulty** (frequency + light length), **~230 unique words per chapter**, no repeats. Stems stay lowercase; capitals and punctuation stay off in early chapters, then appear randomly as difficulty rises.
- **Learn** — English finger-map drills; caret advances only on the correct key.
- **Exam → Real exam** — Passage on top, empty box below (SSC/CPCT style). No live red/green, free cursor, countdown, Submit. Backspace off — every keystroke is final. Word-level alignment (skip/extra does not wreck the rest). Full/half mistake table in `src/data/examRules.ts`. Presets in `src/data/examPresets.ts`.
- **Exam → Live practice** — The original coloured, auto-advancing timed passage.
- **30 English + 30 Hindi** exam-style passages (notices, schemes, numbers, dates, proper nouns), tagged with word count and key depressions.
- **Remington Gail** IME that outputs Unicode (Mangal-style Noto Sans Devanagari). `योजना` = `;kstuk`, `कौन` = `dkSu`. Next-key hints follow Remington order: `ि` before the consonant (`कि` = `f` then `d`), `ो`/`ौ` as `ks`/`kS`, half letters with Shift, conjuncts such as `क्ष`.
- **Hindi UI** toggle on every button, label, live stat, result, guide, and analysis card.
- **Guide** — Target exam onboarding, gap to qualifying, mistake-type coaching, daily plan, streak. Weak keys only after 30 hits.
- **Analysis** — 7/30/90 day exam net WPM + error % chart (English and Hindi lines), mock history table, minute-by-minute speed, mistake bars, mistyped words. Practice net WPM is labelled separately from exam net WPM.
- **Phone notice** — OTG keyboard warning; phone mocks tagged `phone`.
- **Shareable scorecard** PNG after a qualified mock.
- **Local progress** — History, mocks (including typed text), onboarding, key stats in one export file.

## Run locally

```bash
npm install
npm run dev
```

Open the app on port 3847.

```bash
npm run build
npm start
```

```bash
npx tsx scripts/selftest.ts
```

Checks the 2 full + 2 half alignment fixture, UR vs SC pass/fail at 24% error, Remington `योजना` / `कौन` / `कि` / `को` / `क्ष`, chapter uniqueness, railway preset, and passage counts.

## Words and passages

- Practice banks: `src/data/practiceWords.ts` (regenerate with `python3 scripts/gen-practice-words.py`)
- Exam passages: `src/data/examPassages.ts` (regenerate with `python3 scripts/gen-exam-passages.py`)
- Mistake rules: `src/data/examRules.ts`
- Presets: `src/data/examPresets.ts` — always **check the official notification** for the year.

## Stack

Next.js · TypeScript · Tailwind · localStorage (no account required for scoring)
