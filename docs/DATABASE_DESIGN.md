# Database design

The database is [Cloudflare D1](https://developers.cloudflare.com/d1/), which is SQLite. The tables are in [`migrations/`](../migrations).

**Why D1.** The code had a Postgres connection, but the live site never had a database, so no data had to move. D1 is part of the hosting the site already uses, has a free plan that fits, and needs no password. The Postgres packages were removed.

```
users ─┬─ oauth_accounts     who the person is at Google
       ├─ sessions           signed-in browsers
       ├─ typing_results     one row for each saved run
       ├─ key_stats          one row for each key
       └─ feedback_reports ── report_notes

used_logins                  Google tokens already used
admin_audit                  what administrators did
```

| Table | Key | When the account is deleted |
| --- | --- | --- |
| `users` | random id | Deleted |
| `oauth_accounts` | provider and Google id | Deleted |
| `sessions` | SHA-256 hash of the cookie | Deleted |
| `typing_results` | person and run | Deleted |
| `key_stats` | person and key | Deleted |
| `feedback_reports` | report number | Kept without the person and email |
| `report_notes` | random id | Notes go with their report |
| `admin_audit` | random id | Kept for 2 years, ids only |

## Who may read what

- Every route goes through [`src/lib/route.ts`](../src/lib/route.ts). It finds the person from the session cookie and passes that id to the query. No route reads a user id from the request.
- Personal tables have the person in the primary key, so two people can use the same run id without touching each other's rows.
- Administrators see reports and whether the sender was signed in, but not who it was. No route lists users or their results.
- Accounts are found by Google id, never by email. An email address can pass to another person.

## Limits

The free plan allows 50 queries for each request, so lists are saved with one query each. An account keeps its newest 1000 results. At most 200 reports are accepted in a day. When the free plan's daily limit is used up, saving stops until midnight UTC, and practice still works in the browser.

## Changing the tables

Add a new numbered file to `migrations/`. Never edit a file that has run on the live database. Cloudflare can restore the database to an earlier minute: up to 7 days back on the free plan, 30 on the paid one.
