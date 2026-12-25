# Security audit

25 December 2026. A review of the code with automated tests, guided by OWASP ASVS 5.0 and the OWASP Top 10. It is not a penetration test, and no website is completely secure.

## What was there

A Next.js 16 app on Cloudflare Workers through OpenNext. Everything worked without an account. The code for Google sign-in, sync and a Postgres database existed but was never turned on: the live site had no client id and no database. So no user data was at risk, and none had to move.

**Already good:** Google's signature, issuer, audience and expiry were checked. Queries used parameters and only the signed-in person's rows. Changes had to come from the site itself. There was a strict content security policy. No real secret was found in the code or its history, and `npm audit` found nothing.

`WORKER_SELF_REFERENCE` and the Worker name were compared, and both are `typing-desk`.

## What was found

| Risk | Problem | Now |
| --- | --- | --- |
| High | One database connection was shared between requests, which Workers do not allow. Half of the account requests failed | Fixed. D1 has no connection to share |
| High | Signing out only removed the cookie. A copied cookie worked for 30 more days | Sessions are in the database and end there |
| Medium | A Google token was not tied to the browser that asked for it, and could be sent twice | A nonce ties it, and each token works once |
| Medium | Test copies of the Worker would have used the live database. The check for them did not match Cloudflare's addresses | Accounts work only at `SITE_URL`, and test addresses are off |
| Medium | Limits were counted separately in each server instance | Cloudflare's own counter |
| Medium | Deleting an account needed no new sign-in | A sign-in in the last 10 minutes |
| Low | A phone number could be saved, and Google photos were loaded | Removed |
| Low | HSTS covered subdomains and preload before the final domain was known | One year, this address only |
| Low | Google's script loaded on every page for guests once sign-in was on | Only on the Account page, after the visitor agrees |
| Missing | Feedback, administration, data download, record of consent, Terms | Added |

## How it works now

**Signing in.** Google Identity Services gives the browser a signed ID token. The server checks the signature, issuer, audience, `azp`, expiry, age (10 minutes), nonce and verified email. There is no redirect and no authorisation code, so OAuth `state`, PKCE and redirect checks do not apply. The nonce and the same-site check do their work. No Google token is stored.

**Sessions.** 256 random bits in a `__Host-` cookie with `Secure`, `HttpOnly` and `SameSite=Lax`. Only the SHA-256 hash is stored. They end after 14 days unused, 30 days in any case, at sign-out, or on all devices at once. A new sign-in always makes a new one.

**Administrators.** The role is set by hand in the database and read again on every request. Admin work needs a sign-in in the last 12 hours. Every change is recorded.

**Feedback.** Saved before any email. Checked for type and length, shown as plain text, limited by address and by day. The email goes only to the configured inbox, with a fixed subject.

## What was tested

`npm test` runs more than 130 checks on accounts and feedback against a local copy of D1. They include forged, expired, replayed and unsigned tokens, another person's data, a normal user on admin routes, reused and expired sessions, cross-site requests, SQL and script text, oversized and repeated requests, a failing email service and missing settings. The pages were also used in a browser with the built Worker.

**Not tested:** a real Google sign-in, a real email, a real Turnstile widget and the live D1 database. They need the owner's accounts.

## Known limits

- Request limits are counted for each Cloudflare location, so a spread-out attack can pass more than the number set.
- `style-src` allows inline styles, which the design needs. Scripts are strict.
- Whoever controls the Cloudflare, GitHub or administrator's Google account controls the site. Use 2-step verification on all three.
- `main` is not a protected branch, so any push goes live.
- If the connection drops right after the server saves a sync, key counts from that sync can be added twice. Results cannot.
- OpenNext calls its support for this kind of `proxy.ts` experimental. Check it when updating Next.js.
- Exam mocks stay in the browser and are not in the account.
