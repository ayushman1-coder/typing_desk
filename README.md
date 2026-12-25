# Typing Desk

Typing practice and mock tests for Indian government exams, in English and Hindi.

**[Open Typing Desk](https://typing-desk.ayushmany845.workers.dev)**. It is free and needs no account.

[![Checks](https://github.com/ayushman1-coder/typing_desk/actions/workflows/checks.yml/badge.svg)](https://github.com/ayushman1-coder/typing_desk/actions/workflows/checks.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-555)](LICENSE)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/practice-night.png">
  <img src="docs/screenshots/practice.png" alt="A practice round: speed and accuracy above the text, and the next key in yellow on the keyboard" width="800">
</picture>

## What it does

- **Learn** starts with six keys and adds a new one when you type the old ones fast and accurately enough.
- **Practice** has mixed words and ten chapters that go from easy to hard.
- **Exam** has 18 mock tests, for SSC CGL and CHSL, CPCT, railways, High Courts and more. Each one uses that exam's time limit and marking rules.
- **My Plan** counts down to your exam date and gives you three tasks a day, based on your own mistakes.
- **Analysis** shows your speed, your accuracy and the keys you miss most.

Hindi works from a normal English keyboard, in InScript or Remington Gail. The site can be installed as an app and works offline after the first visit.

| Exam | My Plan |
| --- | --- |
| ![Choosing an exam](docs/screenshots/exam.png) | ![Countdown and daily tasks](docs/screenshots/plan.png) |

Typing Desk is an independent project. It is not connected with SSC, CPCT, any court or any other exam body. The passages in the mocks were written for this site.

Exam rules change. Always check the official notice for your exam. If a mock is out of date, please [open an issue](https://github.com/ayushman1-coder/typing_desk/issues).

## Run it on your computer

You need Node.js 22.19 or newer.

```bash
git clone https://github.com/ayushman1-coder/typing_desk.git
cd typing_desk
npm install
npm run dev
```

Then open <http://localhost:3847>. No settings or keys are needed.

| Command | What it does |
| --- | --- |
| `npm test` | Checks exam scoring, Hindi typing, sync and request safety |
| `npm run typecheck` | Checks types |
| `npm run lint` | Checks code style |
| `npm run build` | Makes a production build |

## Accounts (optional)

Progress is saved in the browser. To let people sign in with Google and sync between devices, copy `.env.example` to `.env.local` and fill in the copy. Git ignores `.env.local`. Never put a real value in `.env.example`, because that file is public.

| Variable | Purpose | Secret |
| --- | --- | --- |
| `GOOGLE_CLIENT_ID` | Web client ID from the [Google Cloud Console](https://console.cloud.google.com/) | No, browsers can see it |
| `AUTH_SECRET` | Signs the login cookie. Use a random value of at least 32 characters, for example from `openssl rand -base64 32` | **Yes** |
| `DATABASE_URL` | Postgres address. Without it, `npm run dev` uses a local database in `.data`. On Cloudflare it is required | **Yes** |

## Deploy

The site runs on Cloudflare Workers through [OpenNext](https://opennext.js.org/cloudflare). Every push to `main` goes live.

To host your own copy, change the Worker name in `wrangler.jsonc` in both places, then run `npx wrangler login` and `npm run deploy`. If you want accounts, add the three variables above to the Worker as secrets, and run `npm run migrate` once with `DATABASE_URL` set to create the tables.

## Project structure

```
src/app          Pages and API routes
src/components   Interface
src/data         Words, passages and exam rules
src/lib          Scoring, lessons, storage and sign-in
migrations       Database tables
tests            Checks run by npm test
```

It is built with Next.js, React, TypeScript and Tailwind CSS.

## Contributing

Students are welcome to fix things here, and a first pull request is fine. [CONTRIBUTING.md](CONTRIBUTING.md) explains each step and shows which file to change.

For security problems, see [SECURITY.md](SECURITY.md). Everyone taking part follows the [code of conduct](CODE_OF_CONDUCT.md).

## License

[MIT](LICENSE)

The fonts are Geist, Geist Mono and IBM Plex Sans Devanagari, under the [SIL Open Font License](https://openfontlicense.org/).
