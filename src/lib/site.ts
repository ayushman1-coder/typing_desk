/**
 * Public links shown on Contact and related pages.
 */
export const SITE = {
  brand: 'Typing Desk',
  /** Set SITE_URL in wrangler.jsonc when the address changes. The browser sees only the default. */
  url: (process.env.SITE_URL || 'https://typing-desk.ayushmany845.workers.dev').replace(/\/$/, ''),
  repoUrl: 'https://github.com/ayushman1-coder/typing_desk',
  issuesUrl: 'https://github.com/ayushman1-coder/typing_desk/issues',
  /** Shown on Contact when set. */
  contactEmail: '',
}
