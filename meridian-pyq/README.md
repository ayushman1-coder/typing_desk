# Meridian PYQ

Standalone JEE Main previous-year question practice site. Guest mode — no Typing Desk dependency.

## Run locally

```bash
npm install
# Optional: import AcadXL extract
JEE_DATA_ROOT=/path/to/jee-acadxl npm run import:jee
npm run dev
```

App listens on port **3850**.

## Stack

Next.js App Router, PGlite (local) / Postgres (`DATABASE_URL`), KaTeX, Recharts.
