# Privacy data map

What the site keeps about people, for the owner and for anyone reviewing it. The public version is the [Privacy page](../src/components/PrivacyBody.tsx). The times are set in [`housekeeping.ts`](../src/lib/housekeeping.ts) and [`session.ts`](../src/lib/session.ts). Change the page and the code together.

| Data | Why | Where | Kept until |
| --- | --- | --- | --- |
| Practice, mocks, plan, settings | The site itself | The visitor's browser | The visitor clears it |
| Google account id | To know a returning person | D1 | Account deleted, or unused for 3 years |
| Name, email | To show which account is open | D1 | Same |
| Date and version of the agreement | Proof of consent | D1 | Same |
| Run results, key counts | To show progress on every device | D1 | Same, newest 1000 results |
| Session: hash, start, last visit | To stay signed in | D1 | 14 days unused, 30 days at most |
| Feedback text and type | To fix problems | D1 | 1 year after closing |
| Email in feedback | To answer | D1 | 90 days after closing |
| Administrator actions, ids only | To see misuse | D1 | 2 years |
| Internet address | To limit floods of requests | Counted by Cloudflare | Not saved by the site |

Not collected: phone number, address, date of birth, photo, typed sentences, advertising or analytics data.

Old data is removed when someone signs in or sends feedback, not at an exact hour. Deleted data can stay in Cloudflare's restore history for up to 30 days.

## Who else handles it

- **Cloudflare**: hosting, database, request logs, email alerts, and the form check if it is turned on. Data can be stored outside India.
- **Google**: sign-in only. Its script loads after the visitor ticks the box.

## Requests from people

| Request | How |
| --- | --- |
| See or export | Account page, **Download my data** |
| Correct | Account page for the name. Google for the email |
| Delete, or take back consent | Account page, **Delete my account** |
| Delete a report sent without an account | The person gives the report number, and an administrator deletes it |
| Complaint | Feedback page. Answer within 90 days |

## If data gets out

1. Stop it: roll back the Worker, or take the `DB` binding out. Practice keeps working.
2. End every session with `delete from sessions;` in the D1 Console, and replace the secrets.
3. Write down what happened, when, whose data and how you know. Keep the logs.
4. Tell the people affected without delay: what happened, what it can mean, what you did, what they can do, and how to reach you.
5. From the date the rule applies, tell the Data Protection Board without delay, with the details within 72 hours.

## The law in India

Read from the [Act of 2023](https://www.meity.gov.in/) and the [Rules of 2025](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf). The Rules start in steps from their publication in November 2025. The Board's rules came first, consent managers after one year, and the rules on notice, security, breaches, children and people's rights after eighteen months, which is about mid-May 2027. The site already follows the main ideas, but this is not proof that it meets the law.

**For a lawyer to check**

- Is the age box enough, or must under-18s be handled in another way? Consent for a child must come from a parent and be verifiable.
- Must a named person and a direct contact be shown? The site has only a form today.
- Rule 6 asks for certain logs to be kept for one year. Cloudflare's own logs last only days.
- Is the wording of the notice enough, and must it be offered in more languages?
- Do the "No guarantee" and "Changes and law" parts of the Terms hold?
