# Security

Only the latest version, the one running on the live site, gets security fixes.

## Report a problem

Please do not put the details in a public issue. [Open an issue](https://github.com/ayushman1-coder/typing_desk/issues) that says only that you have found a security problem, and the maintainer will arrange a private way to share the rest.

Please test on a [local copy](README.md#run-it-on-your-computer), not on other people's accounts.

## How the site protects people

- Practice works without an account, and the progress stays in the browser.
- The login cookie is a random value that scripts cannot read. The database holds only its hash, and signing out ends it there too.
- Requests that change anything must come from the site itself. Their size and number are limited.
- The signed-in person is always taken from the session, never from the request, so nobody can ask for another person's data.
- Database queries use parameters. A content security policy blocks scripts that the site did not write.

[SECURITY_AUDIT](docs/SECURITY_AUDIT.md) has the details and the known limits.
