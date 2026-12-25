# Launch checklist

[DEPLOYMENT_GUIDE](DEPLOYMENT_GUIDE.md) explains each step.

## Before sharing the link

- [ ] Choose the final name, and check that no other typing product uses it
- [ ] Buy the domain and connect it
- [ ] Create the D1 database, add its id and make the tables
- [ ] Set `SITE_URL` to the new address
- [ ] Turn on 2-step verification for Cloudflare, GitHub and Google
- [ ] On GitHub, turn on secret scanning and push protection, and protect `main`
- [ ] Try the site on a real phone and a real computer, in English and Hindi

## Before opening sign-in

- [ ] Google client id for the final address, consent screen published
- [ ] Sign in with two accounts and check that each sees only its own results
- [ ] Sign out, download your data, delete a test account
- [ ] Make yourself administrator, and check that the other account gets "not found" on `/admin`
- [ ] Have a lawyer read the Privacy and Terms pages, above all the points in [PRIVACY_DATA_MAP](PRIVACY_DATA_MAP.md)
- [ ] Decide on a contact email that people can see

## Feedback

- [ ] Send a test report and find it on `/admin`
- [ ] Set up the email alert and see one arrive
- [ ] Add Turnstile if spam comes

## Every month

- [ ] Read new reports and close old ones, so that their emails are removed on time
- [ ] Run `npm audit`
- [ ] Look at D1 usage in Cloudflare
- [ ] Compare exam rules with the latest official notices
