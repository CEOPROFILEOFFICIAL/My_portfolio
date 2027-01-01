/* Theme init — runs in <head> before CSS paint to avoid a flash of the
   wrong theme. External file so CSP script-src 'self' stays strict. */
(function () {
  'use strict';
  var theme = 'dark';
  try {
    var stored = window.localStorage.getItem('cma-theme');
    if (stored === 'light' || stored === 'dark') {
      theme = stored;
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
      theme = 'light';
    }
  } catch (e) { /* storage unavailable: keep dark brand default */ }
  document.documentElement.setAttribute('data-theme', theme);
})();
