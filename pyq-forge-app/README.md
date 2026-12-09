# PYQ Forge

JEE Main Previous Year Question practice, custom tests, exam simulation, and performance analytics.

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS
- PostgreSQL in production (`DATABASE_URL` via Cursor app database)
- Local: persistent PGlite in `.data/pglite`
- KaTeX, Recharts, jsPDF

## Version 1 notes

- No login — anonymous guest ID cookie stores progress on this browser/device (created only when starting practice/test or other writes; never on read-only page loads)
- Authoritative PYQ data seeded at deploy from trusted `seed/bank.json.gz` via `scripts/seed.mjs` (not via public HTTP)
- `seed/` is outside `public/` and is not statically served; archive extract validates image-only paths under `assets/`
- Diagrams served from `public/assets/`
- Worked solutions are shown only when present in the dataset (`solution_status`) and only after practice feedback or a submitted/expired attempt

## Scripts

```bash
npm run dev       # http://localhost:3850 (forces local PGlite)
npm run import    # import/re-import PYQ JSON into local DB
npm run db:reset  # wipe local DB and re-import
npm run migrate   # apply SQL migrations (deploy-time)
npm run seed      # load seed/bank.json.gz into Postgres (deploy-time only)
npm run build     # production build + migrate + seed when DATABASE_URL set
```

## Modules

Dashboard, PYQ by Year, Chapter Practice, Custom Test, Practice/Test modes,
Revision Centre, Bookmarks, Analytics, Test History, Search, Question reports, PDF reports.
