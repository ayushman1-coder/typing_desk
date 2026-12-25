# Deployment guide

A push to `main` goes live by itself through Cloudflare's Workers Builds. Do the parts below in order. The site keeps working if you stop after any of them.

## 1. Database

1. In the [Cloudflare dashboard](https://dash.cloudflare.com/), open **Storage & Databases**, then **D1**, and create a database named `typing-desk`.
2. Copy its **Database ID** into `wrangler.jsonc`. It is not a secret.

   ```jsonc
   { "binding": "DB", "database_name": "typing-desk", "database_id": "PASTE-IT-HERE", "migrations_dir": "migrations" }
   ```

3. Make the tables **before** the new code goes live:

   ```bash
   npx wrangler login
   npm run migrate:live
   ```

   Without a terminal, open the database's **Console** and run the contents of `migrations/0001_accounts.sql`. Then always use the Console for later migration files.
4. Push. The feedback form is now open.

If a deployment fails, the previous version stays live. To go back, open the Worker's **Deployments** and choose **Rollback**. A rollback does not change the database.

## 2. Your own domain

1. Buy the domain, add it to Cloudflare, and set the two nameservers Cloudflare gives you at the shop where you bought it.
2. When Cloudflare shows it as active, open **Workers & Pages**, **typing-desk**, **Settings**, **Domains & Routes**, **Add**, **Custom Domain**. Cloudflare makes the DNS record and the certificate.
3. Change the address in `SITE_URL` (`wrangler.jsonc`), in `src/lib/site.ts`, and in `package.json` and the README.
4. Send visitors from the old address to the new one. Practice saved in a browser does not move, so do this before you share the link.
5. After a few weeks without problems, you can make HSTS stricter in `next.config.ts`.

## 3. Google sign-in

1. In the [Google Cloud Console](https://console.cloud.google.com/), make a project and fill in the consent screen: name, support email, and links to `/privacy` and `/terms`. Ask only for the basic profile and email.
2. Make an **OAuth client ID** of the type **Web application**.
3. Under **Authorised JavaScript origins**, add the exact address, for example `https://example.in`. For testing, add `http://localhost` and `http://localhost:3847`.
4. Leave **Authorised redirect URIs** empty. The site uses Google's pop-up, which has no redirect.
5. Put the client ID in `vars` as `GOOGLE_CLIENT_ID` and push. Do not use the client secret.
6. Publish the consent screen. In testing mode only the listed test users can sign in.

## 4. The first administrator

Nobody becomes an administrator by signing up. You choose one by hand, once.

1. Sign in on the site with your Google account.
2. In the database's **Console**, find your account and check the date:

   ```sql
   select id, email, created_at from users where email = 'you@example.com';
   ```

3. Use the id from the result:

   ```sql
   update users set role = 'admin' where id = 'THE-ID';
   delete from sessions where user_id = 'THE-ID';
   ```

4. Sign in again and open `/admin`. Turn on 2-step verification for that Google account.

To take the role away, set `role = 'user'`. It works at once.

## 5. Email alerts

This needs your own domain on Cloudflare.

1. In Cloudflare, open **Email Service**, **Email Sending**, **Onboard Domain** and choose the domain. Cloudflare adds the DNS records: SPF, DKIM, DMARC, and MX records for returned mail on a subdomain. Do not remove them.
2. Add your inbox as a **destination address** and press the link in the email that arrives.
3. In `wrangler.jsonc`, add `"send_email": [{ "name": "EMAIL" }]` and set `EMAIL_FROM` in `vars`, for example `alerts@example.in`.
4. Add your inbox as the secret `ADMIN_EMAIL`, then push.
5. Send a test from the Feedback page. If no email comes, the report is still on `/admin`, with a note that the alert failed.

Cloudflare was chosen over Resend and Postmark because sending to your own verified address is free there, and there is no key that could leak.

## 6. Security check on the form

If spam arrives, make a **Turnstile** widget in Cloudflare for your domain. Put the site key in `vars` as `TURNSTILE_SITE_KEY` and the secret key in a secret named `TURNSTILE_SECRET_KEY`.

## Names that must match

`name` and the `WORKER_SELF_REFERENCE` service in `wrangler.jsonc` must both be the Worker's name in Cloudflare. A build that fails with a message about `WORKER_SELF_REFERENCE` usually means that they differ. If you host your own copy, change both.
