/* ============ Ink-blot light/dark theme toggle ============
   Enhancement only, fully isolated: if anything here fails, the
   portfolio content and script.js are unaffected. */
(function () {
  'use strict';
  try {
    var root = document.documentElement;
    var toggle = document.getElementById('theme-toggle');
    if (!toggle) return;
    var panelBtn = document.getElementById('ink-panel-btn');
    var panel = document.getElementById('ink-panel');
    var durInput = document.getElementById('ink-duration');
    var blurInput = document.getElementById('ink-blur');
    var durOut = document.getElementById('ink-duration-value');
    var blurOut = document.getElementById('ink-blur-value');
    var metaTheme = document.querySelector('meta[name="theme-color"]');
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    var busy = false;

    function store(key, value) {
      try { window.localStorage.setItem(key, value); } catch (e) {}
    }
    function read(key) {
      try { return window.localStorage.getItem(key); } catch (e) { return null; }
    }
    function clamp(n, lo, hi, fallback) {
      n = parseInt(n, 10);
      return isNaN(n) ? fallback : Math.min(hi, Math.max(lo, n));
    }

    var duration = clamp(read('cma-ink-duration'), 400, 2000, 1000);
    var blur = clamp(read('cma-ink-blur'), 0, 20, 8);

    function applySettings() {
      root.style.setProperty('--ink-duration', duration + 'ms');
      root.style.setProperty('--ink-blur', blur + 'px');
      if (durInput) durInput.value = String(duration);
      if (blurInput) blurInput.value = String(blur);
      if (durOut) durOut.textContent = duration + 'ms';
      if (blurOut) blurOut.textContent = blur + 'px';
    }

    function currentTheme() {
      return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    }
    function reflect() {
      var light = currentTheme() === 'light';
      toggle.setAttribute('aria-pressed', light ? 'true' : 'false');
      toggle.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');
      toggle.title = light ? 'Switch to dark theme' : 'Switch to light theme';
      if (metaTheme) metaTheme.setAttribute('content', light ? '#f5f3ef' : '#0a0a0a');
    }
    function setTheme(theme) {
      root.setAttribute('data-theme', theme);
      store('cma-theme', theme);
      reflect();
    }

    function blobFallback(next, x, y) {
      var blob = document.createElement('div');
      blob.className = 'ink-blob';
      blob.setAttribute('aria-hidden', 'true');
      var r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      var size = Math.ceil(r * 2.3);
      blob.style.width = size + 'px';
      blob.style.height = size + 'px';
      blob.style.left = x + 'px';
      blob.style.top = y + 'px';
      blob.style.background = next === 'dark' ? '#0a0a0a' : '#f5f3ef';
      if (blur > 0) blob.style.filter = 'blur(' + Math.min(blur, 12) + 'px)';
      document.body.appendChild(blob);
      /* Force reflow so the transition runs from scale(0). */
      void blob.offsetWidth;
      blob.classList.add('go');
      blob.classList.add('cover');
      window.setTimeout(function () {
        setTheme(next);
        blob.classList.add('fade');
        window.setTimeout(function () { blob.remove(); busy = false; }, 380);
      }, duration);
    }

    toggle.addEventListener('click', function (event) {
      if (busy) return;
      var next = currentTheme() === 'light' ? 'dark' : 'light';
      var x, y;
      if (event && event.detail > 0 && typeof event.clientX === 'number') {
        x = event.clientX; y = event.clientY;
      } else {
        var rect = toggle.getBoundingClientRect();
        x = rect.left + rect.width / 2; y = rect.top + rect.height / 2;
      }
      if (reduced && reduced.matches) { setTheme(next); return; }

      var r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      root.style.setProperty('--ink-x', x + 'px');
      root.style.setProperty('--ink-y', y + 'px');
      root.style.setProperty('--ink-max', Math.ceil(r + blur + 4) + 'px');

      if (typeof document.startViewTransition === 'function') {
        busy = true;
        root.classList.add(next === 'dark' ? 'ink-expand' : 'ink-retract');
        var transition;
        try {
          transition = document.startViewTransition(function () { setTheme(next); });
        } catch (e) {
          root.classList.remove('ink-expand', 'ink-retract');
          busy = false;
          setTheme(next);
          return;
        }
        var done = function () {
          root.classList.remove('ink-expand', 'ink-retract');
          busy = false;
        };
        if (transition && transition.finished && transition.finished.then) {
          transition.finished.then(done, done);
        } else {
          window.setTimeout(done, duration + 60);
        }
      } else {
        busy = true;
        blobFallback(next, x, y);
      }
    });

    /* Control panel: tap/click to open, Esc or outside tap to close. */
    function setPanel(open) {
      if (!panel || !panelBtn) return;
      panel.classList.toggle('open', open);
      panelBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    if (panelBtn && panel) {
      panelBtn.addEventListener('click', function () {
        setPanel(!panel.classList.contains('open'));
      });
      document.addEventListener('click', function (event) {
        if (panel.classList.contains('open') &&
            !panel.contains(event.target) && !panelBtn.contains(event.target)) {
          setPanel(false);
        }
      });
      document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') setPanel(false);
      });
    }
    if (durInput) durInput.addEventListener('input', function () {
      duration = clamp(durInput.value, 400, 2000, 1000);
      store('cma-ink-duration', String(duration));
      applySettings();
    });
    if (blurInput) blurInput.addEventListener('input', function () {
      blur = clamp(blurInput.value, 0, 20, 8);
      store('cma-ink-blur', String(blur));
      applySettings();
    });

    /* Follow system theme only until the user makes a choice. */
    if (window.matchMedia) {
      var scheme = window.matchMedia('(prefers-color-scheme: light)');
      var onScheme = function (e) {
        if (!read('cma-theme')) {
          root.setAttribute('data-theme', e.matches ? 'light' : 'dark');
          reflect();
        }
      };
      if (scheme.addEventListener) scheme.addEventListener('change', onScheme);
    }

    applySettings();
    reflect();
  } catch (e) { /* theme is an enhancement; never break the page */ }
})();
