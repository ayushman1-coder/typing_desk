try {
  var t =
    localStorage.getItem('typing-desk-theme') ||
    localStorage.getItem('meridian-theme')
  var d = window.matchMedia('(prefers-color-scheme: dark)').matches
  if (t === 'dark' || (!t && d)) document.documentElement.classList.add('dark')
} catch (e) {}
