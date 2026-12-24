/**
 * Runs in the page's <head>, before anything is painted: theme, language and
 * whether this browser has saved runs. Inline, because a separate file arrives
 * too late on a slow phone and the light page flashes first.
 */
export const BOOT_SCRIPT = `try {
  var t =
    localStorage.getItem('typing-desk-theme') ||
    localStorage.getItem('meridian-theme')
  var c = document.documentElement.classList
  // The page arrives dark. Light is a choice.
  if (t === 'light') c.remove('dark')
  // Saved runs: show the short Learn heading from the first paint.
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
