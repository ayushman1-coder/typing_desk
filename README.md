# Typing Desk

Typing practice and mock tests for Indian government exams, in English and Hindi.

**[Open Typing Desk](https://typing-desk.ayushmany845.workers.dev)**. It is free and needs no account.

[![Checks](https://github.com/ayushman1-coder/typing_desk/actions/workflows/checks.yml/badge.svg)](https://github.com/ayushman1-coder/typing_desk/actions/workflows/checks.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-1f3bff)](LICENSE)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/practice-night.png">
  <img src="docs/screenshots/practice.png" alt="A practice round: the train moves along the track as you type" width="800">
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

Progress is saved in the browser. To let people sign in with Google and sync between devices, copy `.env.example` to `.env.local` and set:

| Variable | Purpose |
| --- | --- |
| `GOOGLE_CLIENT_ID` | Web client ID from the [Google Cloud Console](https://console.cloud.google.com/) |
| `AUTH_SECRET` | Signs the login cookie. Use a random value of at least 32 characters, for example from `openssl rand -base64 32` |
| `DATABASE_URL` | Postgres address. Without it, `npm run dev` uses a local database in `.data` |

## Deploy

The site runs on Cloudflare Workers through [OpenNext](https://opennext.js.org/cloudflare). Every push to `main` goes live.

To host your own copy, change the Worker name in `wrangler.jsonc` in both places, then run `npx wrangler login` and `npm run deploy`. Add the variables above as Worker secrets if you want accounts.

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

Bug reports, exam corrections and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). For security problems, see [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)

The fonts are Anek Latin, Anek Devanagari and Spline Sans Mono, under the [SIL Open Font License](https://openfontlicense.org/).
