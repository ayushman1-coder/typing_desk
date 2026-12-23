/**
 * Public site links shown on Contact and related pages.
 * Set contactEmail when the maintainer publishes a support address.
 */
export const SITE = {
  brand: 'Typing Desk',
  /** Set SITE_URL on the host if the address changes. */
  url: (process.env.SITE_URL || 'https://typing-desk.ayushmany845.workers.dev').replace(/\/$/, ''),
  repoUrl: 'https://github.com/ayushman1-coder/typing_desk',
  issuesUrl: 'https://github.com/ayushman1-coder/typing_desk/issues',
  /** Leave empty until the owner provides a public contact address. */
  contactEmail: '',
}
