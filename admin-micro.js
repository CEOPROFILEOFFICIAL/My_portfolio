/* Admin micro-interactions: hold-to-confirm deletes (2) and
   directional tab slide (15). Original code; see
   workspace/design/micro-interactions-checklist.md.
   Hold fills over 900ms and drains if released early; keyboard users
   press Enter once to arm, Enter again to confirm. The existing
   confirm dialog in admin.js still runs afterwards as a second guard. */
(function () {
  'use strict';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Directional tab slide */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));
  var order = tabs.map(function (t) { return t.dataset.tab; });
  var current = 'overview';
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var next = tab.dataset.tab;
      var dir = order.indexOf(next) >= order.indexOf(current)
        ? 'slide-from-right' : 'slide-from-left';
      current = next;
      var panel = document.getElementById('panel-' + next);
      if (panel && !reduced) {
        panel.classList.remove('slide-from-right', 'slide-from-left');
        void panel.offsetWidth;
        panel.classList.add(dir);
      }
    });
  });

  /* Hold to confirm */
  var HOLD_MS = 900;
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-del]');
    if (!btn || btn.dataset.holdDone === '1') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    arm(btn);
  }, true);

  function arm(btn) {
    if (btn.dataset.armed === '1') return;
    btn.dataset.armed = '1';
    btn.classList.add('hold-btn');
    if (!btn.querySelector('.hold-fill')) {
      var fill = document.createElement('span');
      fill.className = 'hold-fill';
      fill.setAttribute('aria-hidden', 'true');
      btn.appendChild(fill);
    }
    var original = btn.textContent;
    btn.textContent = 'Hold to delete';
    btn.appendChild(btn.querySelector('.hold-fill'));
    btn.title = 'Press and hold to delete. Keyboard: press Enter again to confirm.';
    btn.focus();

    var timer = null;
    function fire() {
      cleanup();
      btn.dataset.holdDone = '1';
      btn.click();
      setTimeout(function () { delete btn.dataset.holdDone; }, 50);
    }
    function cleanup() {
      if (timer) clearTimeout(timer);
      btn.removeEventListener('pointerdown', down);
      btn.removeEventListener('pointerup', up);
      btn.removeEventListener('pointerleave', up);
      btn.removeEventListener('keydown', key);
      btn.classList.remove('holding', 'draining');
      delete btn.dataset.armed;
      btn.textContent = original;
    }
    function down() {
      btn.classList.remove('draining');
      btn.classList.add('holding');
      timer = setTimeout(fire, HOLD_MS);
    }
    function up() {
      if (timer) clearTimeout(timer);
      btn.classList.remove('holding');
      btn.classList.add('draining');
    }
    function key(ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); fire(); }
      if (ev.key === 'Escape') cleanup();
    }
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointerleave', up);
    btn.addEventListener('keydown', key);
    /* Disarm if ignored */
    setTimeout(function () { if (btn.dataset.armed === '1') cleanup(); }, 6000);
  }
})();
