# Security

Only the latest version, the one running on the live site, gets security fixes.

## Report a problem

Please do not put the details in a public issue. [Open an issue](https://github.com/ayushman1-coder/typing_desk/issues) that says only that you have found a security problem, and the maintainer will arrange a private way to share the rest.

Please test on a [local copy](README.md#run-it-on-your-computer), not on other people's accounts.

## How the site protects people

- Practice works without an account, and the progress stays in the browser.
- Login cookies are signed, sent only over HTTPS and hidden from scripts.
- Requests that change an account must come from the site itself. Their size and number are limited.
- Database queries use parameters, and each query is limited to the signed-in person's own rows.
- A content security policy blocks scripts that the site did not write.
