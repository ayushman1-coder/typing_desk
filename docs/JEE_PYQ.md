# JEE Main PYQ Practice Platform

Guest-first practice, custom tests, exam simulation, analytics, and revision — built on top of Typing Desk without replacing it.

## Routes

| Path | Module |
|------|--------|
| `/pyq` | Dashboard |
| `/pyq/years` | PYQ by Year |
| `/pyq/chapters` | Chapter-wise practice |
| `/pyq/custom` | Custom test generator |
| `/pyq/revision` | Revision centre |
| `/pyq/bookmarks` | Bookmarks |
| `/pyq/analytics` | Performance analytics |
| `/pyq/history` | My test history |
| `/pyq/search` | Question search |
| `/pyq/practice/[attemptId]` | Practice mode (instant feedback) |
| `/pyq/test/[attemptId]` | Exam simulator |

Typing Desk remains at `/`.

## Database

Schema: `migrations/003_jee_pyq.sql`

Content + guest activity tables: subjects, chapters, topics, exam_papers, questions, options, assets, marking_schemes, guest_users, test_attempts, attempt_questions, bookmarks, question_reports, saved_custom_tests, daily_activity.

Local development uses persistent PGlite at `.data/pglite` (gitignored). Production uses `DATABASE_URL` Postgres (`cursor-app.json` already declares `"database": "postgres"`).

## Import

```bash
env -u DATABASE_URL \
  PGLITE_DATA_DIR=.data/pglite \
  JEE_DATA_ROOT=/opt/cursor/artifacts/jee-acadxl \
  npm run import:jee
```

Idempotent upsert. Writes `data/jee-import-report.json`.

Assets stay on disk under `JEE_DATA_ROOT/assets` and are streamed by `GET /api/pyq/assets/...` (path-traversal safe).

## Guest users (V1)

No login. A guest ID is created in `localStorage` (`jee-pyq-guest-id`) and sent as `X-Guest-Id`. Progress is device/browser local until future account migration.

## Marking

Paper-specific rows in `marking_schemes` when available; otherwise question `marks` / `negative_marks`. Numerical answers compare with optional tolerance. Solutions display only when `solution_status` is ready and mode allows it.

## Stack reuse

Next.js App Router, Tailwind tokens from `globals.css`, KaTeX, Recharts, jsPDF, `src/lib/db.ts`.
