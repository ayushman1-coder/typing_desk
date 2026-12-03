try {
  var t = localStorage.getItem('meridian-theme')
  var d = window.matchMedia('(prefers-color-scheme: dark)').matches
  if (t === 'dark' || (!t && d)) document.documentElement.classList.add('dark')
} catch (e) {}
