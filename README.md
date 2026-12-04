# Typing Desk — SSC, CPCT and High Court typing practice

Open the site and type immediately — no login. Progress stays in this browser (Export / Import to move devices). Install it as a PWA; after the first visit it works offline.

Built for Indian government exam aspirants: SSC CGL DEST, SSC CHSL, CPCT (MP), High Court / state clerk, and railway (RRB / RRC) typing tests.

## What’s included

- **Practice** — 10 chapters × 3 levels by **typing difficulty** (reach, same-hand digraphs, uncommon letters). Ch 10 is ~5–6× harder than Ch 1. Stems stay lowercase; capitals/punctuation ramp by chapter. Includes a 30s home-row warm-up and mistake replay after a run.
- **Learn** — English finger-map drills; caret advances only on the correct key. First visit shows a mandatory finger-map intro.
- **Exam → Real exam** — Passage on top, empty box below (SSC/CPCT style). Countdown + Submit / auto-stop. Backspace off — every keystroke is final. Word-level alignment (skip/extra does not wreck the rest). Full/half mistake table in `src/data/examRules.ts`. Presets in `src/data/examPresets.ts`.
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

## Google Sign-In (cloud sync)

Practice works without an account. To sync progress across devices:

1. In [Google Cloud Console](https://console.cloud.google.com/) create an OAuth **Web** client ID.
2. Add your live origin (and `http://localhost:3847` for local) under Authorized JavaScript origins.
3. Set app secrets (never commit them):
   - `GOOGLE_CLIENT_ID` — the Web client ID
   - `AUTH_SECRET` — a long random string used to sign the session cookie
4. Publish/redeploy so the host receives those secrets.

After sign-in, the header shows your Google account; **Sync now** uploads local sessions and key stats to Postgres under `google:<id>`.

## Deploy on Cloudflare Workers

This app uses [`@opennextjs/cloudflare`](https://opennext.js.org/cloudflare). The Worker name in `wrangler.jsonc` is **`typing-website`** — it must stay identical to the Cloudflare project name and to the `WORKER_SELF_REFERENCE` service binding (a mismatch fails deploy with API code `10143`).

In the Cloudflare dashboard → Workers → your project → Settings → Build:

- **Deploy command:** `npm run deploy`  
  (do **not** leave it as bare `npx wrangler deploy` — that skips the OpenNext bundle step, or re-runs interactive migrate and can recreate the name mismatch)

Set production secrets (`GOOGLE_CLIENT_ID`, `AUTH_SECRET`, `DATABASE_URL`, etc.) in the Worker settings, not in git.

Local preview in the Workers runtime:

```bash
npm run preview
```

## Stack

Next.js · TypeScript · Tailwind · Postgres (signed-in sync) · localStorage (offline / guest) · Cloudflare Workers (OpenNext)
