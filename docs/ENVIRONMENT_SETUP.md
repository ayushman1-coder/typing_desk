# Settings and secrets

The site works with none of these. Each group turns on one part.

| Name | What it is for | Secret | Where it goes on the live site |
| --- | --- | --- | --- |
| `SITE_URL` | The site's main address. Accounts and feedback work only there | No | `vars` in `wrangler.jsonc` |
| `DB` (binding) | The Cloudflare D1 database | No | `d1_databases` in `wrangler.jsonc` |
| `GOOGLE_CLIENT_ID` | Google sign-in | No | `vars` in `wrangler.jsonc` |
| `TURNSTILE_SITE_KEY` | Security check on the feedback form | No | `vars` in `wrangler.jsonc` |
| `TURNSTILE_SECRET_KEY` | The server's side of that check | **Yes** | Cloudflare secret |
| `EMAIL` (binding) | Lets the Worker send the alert email | No | `send_email` in `wrangler.jsonc` |
| `EMAIL_FROM` | The address the alert comes from | No | `vars` in `wrangler.jsonc` |
| `ADMIN_EMAIL` | The inbox that gets the alert | Keep private | Cloudflare secret |

There is no database password, no session key and no email key. Cloudflare connects the database and email by itself, and sessions are random values. Google's "client secret" is not used, so do not copy it anywhere.

## Adding a secret

1. Open the [Cloudflare dashboard](https://dash.cloudflare.com/), then **Workers & Pages** and **typing-desk**.
2. Open **Settings**, then **Variables and Secrets**, and choose **Add**.
3. Choose the type **Secret**, write the name exactly as above, paste the value and choose **Deploy**.

Do not add the public values there. A plain variable from the dashboard is lost at the next deployment, and a `vars` entry with the same name replaces a secret.

If a secret gets out, make a new one at once. Deleting it from a file is not enough, because Git keeps old versions.

## On your computer

`npm run migrate` makes the local database. Copy `.env.example` to `.env.local` for `npm run dev`, or to `.dev.vars` for `npm run preview`. Git ignores both. Your computer never touches the live database.
