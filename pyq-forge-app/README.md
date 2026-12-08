# PYQ Forge

JEE Main Previous Year Question practice, custom tests, exam simulation, and performance analytics.

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS
- PostgreSQL in production (`DATABASE_URL` via Cursor app database)
- Local: persistent PGlite in `.data/pglite`
- KaTeX, Recharts, jsPDF

## Version 1 notes

- No login — anonymous guest ID cookie stores progress on this browser/device
- Authoritative PYQ data imported from `data/extracted/` (AcadXL dataset)
- Diagrams served from `public/assets/`
- Worked solutions are shown only when present in the dataset (`solution_status`)

## Scripts

```bash
npm run dev       # http://localhost:3850 (forces local PGlite)
npm run import    # import/re-import PYQ JSON into local DB
npm run db:reset  # wipe local DB and re-import
npm run build     # production build + migrate + import when DATABASE_URL set
```

## Modules

Dashboard, PYQ by Year, Chapter Practice, Custom Test, Practice/Test modes,
Revision Centre, Bookmarks, Analytics, Test History, Search, Question reports, PDF reports.
