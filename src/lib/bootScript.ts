/**
 * Runs in the page's <head>, before anything is painted: theme, language and
 * whether this browser has saved runs. Inline, because a separate file arrives
 * too late on a slow phone and the light page flashes first.
 */
export const BOOT_SCRIPT = `try {
  var t =
    localStorage.getItem('typing-desk-theme') ||
    localStorage.getItem('meridian-theme')
  var d = window.matchMedia('(prefers-color-scheme: dark)').matches
  var c = document.documentElement.classList
  if (t === 'dark' || (!t && d)) c.add('dark')
  // Saved runs: show the short Learn header from the first paint.
  var h =
    localStorage.getItem('typing-desk-history-v1') ||
    localStorage.getItem('meridian-history-v1')
  if (h && h.length > 2) c.add('returning')
  // Exam pages have their language in the address.
  if (
    !/\\/exam\\/./.test(location.pathname) &&
    (localStorage.getItem('typing-desk-ui-lang') ||
      localStorage.getItem('meridian-ui-lang')) === 'hi'
  )
    document.documentElement.lang = 'hi'
} catch {}`
