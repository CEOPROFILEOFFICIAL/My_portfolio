/* Micro-interactions layer — original code, no libraries.
   Checklist: workspace/design/micro-interactions-checklist.md
   Every effect honours prefers-reduced-motion and the footer motion toggle,
   keeps keyboard/touch paths, and never fakes progress, undo or counts. */
(function () {
  'use strict';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  function motionOK() { return !reduced && !document.documentElement.classList.contains('motion-off'); }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* ---------- Toast swipe & stack (16) + undo ring (20) ---------- */
  var stack = document.createElement('div');
  stack.className = 'toast-stack';
  stack.setAttribute('aria-live', 'polite');
  document.body.appendChild(stack);

  function toast(message, opts) {
    opts = opts || {};
    var el = document.createElement('div');
    el.className = 'toast';
    var text = document.createElement('span');
    text.textContent = message;
    el.appendChild(text);
    var timer = null, raf = null;
    function dismiss() {
      if (timer) clearTimeout(timer);
      if (raf) cancelAnimationFrame(raf);
      el.classList.add('leaving');
      setTimeout(function () { el.remove(); }, motionOK() ? 300 : 0);
    }
    if (opts.undo && opts.seconds) {
      var C = 2 * Math.PI * 10;
      var ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      ring.setAttribute('class', 'undo-ring');
      ring.setAttribute('viewBox', '0 0 26 26');
      ring.innerHTML = '<circle class="ring-bg" cx="13" cy="13" r="10"></circle>' +
        '<circle class="ring-fg" cx="13" cy="13" r="10" stroke-dasharray="' + C + '"></circle>';
      el.insertBefore(ring, text);
      var fg = ring.querySelector('.ring-fg');
      var start = performance.now(), total = opts.seconds * 1000;
      (function tick(now) {
        var p = Math.min((now - start) / total, 1);
        fg.style.strokeDashoffset = String(C * p);
        if (p < 1 && el.isConnected) raf = requestAnimationFrame(tick);
      })(start);
      var undoBtn = document.createElement('button');
      undoBtn.type = 'button';
      undoBtn.textContent = 'Undo';
      undoBtn.addEventListener('click', function () { opts.undo(); dismiss(); });
      el.appendChild(undoBtn);
      timer = setTimeout(dismiss, total);
    } else {
      timer = setTimeout(dismiss, opts.ms || 3600);
    }
    /* Swipe to dismiss with velocity */
    var sx = null, lx = 0, lt = 0, vel = 0;
    el.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button')) return;
      sx = e.clientX; lx = e.clientX; lt = performance.now(); vel = 0;
      el.setPointerCapture && el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', function (e) {
      if (sx === null) return;
      var now = performance.now();
      if (now > lt) vel = (e.clientX - lx) / (now - lt);
      lx = e.clientX; lt = now;
      el.style.transform = 'translateX(' + (e.clientX - sx) + 'px)';
      el.style.opacity = String(Math.max(0.25, 1 - Math.abs(e.clientX - sx) / 220));
    });
    function endSwipe(e) {
      if (sx === null) return;
      var dx = e.clientX - sx; sx = null;
      if (Math.abs(dx) > 70 || Math.abs(vel) > 0.55) {
        el.style.transform = 'translateX(' + (dx + vel * 260) + 'px)';
        dismiss();
      } else { el.style.transform = ''; el.style.opacity = ''; }
    }
    el.addEventListener('pointerup', endSwipe);
    el.addEventListener('pointercancel', endSwipe);
    stack.appendChild(el);
    while (stack.children.length > 3) stack.firstChild.remove();
    return el;
  }

  /* ---------- 1 Toggle squash: motion on/off in footer ---------- */
  var footerInner = $('.footer-inner');
  if (footerInner) {
    var saved = null;
    try { saved = localStorage.getItem('cma-motion'); } catch (e) {}
    if (saved === 'off') document.documentElement.classList.add('motion-off');
    var tgl = document.createElement('button');
    tgl.type = 'button';
    tgl.className = 'squash-toggle';
    tgl.setAttribute('role', 'switch');
    tgl.innerHTML = '<span class="squash-track"><span class="squash-knob"></span></span><span>Motion effects</span>';
    function syncToggle() {
      tgl.setAttribute('aria-checked', document.documentElement.classList.contains('motion-off') ? 'false' : 'true');
    }
    syncToggle();
    tgl.addEventListener('click', function () {
      tgl.classList.add('squashing');
      setTimeout(function () { tgl.classList.remove('squashing'); }, 200);
      var off = document.documentElement.classList.toggle('motion-off');
      syncToggle();
      try { localStorage.setItem('cma-motion', off ? 'off' : 'on'); } catch (e) {}
      toast(off ? 'Motion effects off.' : 'Motion effects on.');
    });
    footerInner.appendChild(tgl);
  }

  /* ---------- 3 Magnetic button ---------- */
  if (finePointer) {
    $$('.hire-me-btn, .btn-primary').forEach(function (btn) {
      var label = document.createElement('span');
      label.className = 'magnetic-label';
      label.textContent = btn.textContent.trim();
      btn.textContent = '';
      btn.appendChild(label);
      btn.classList.add('magnetic');
      var raf = null;
      btn.addEventListener('pointermove', function (e) {
        if (!motionOK() || raf) return;
        raf = requestAnimationFrame(function () {
          raf = null;
          var r = btn.getBoundingClientRect();
          var dx = (e.clientX - (r.left + r.width / 2)) / r.width;
          var dy = (e.clientY - (r.top + r.height / 2)) / r.height;
          btn.style.transform = 'translate(' + dx * 7 + 'px,' + dy * 5 + 'px)';
          label.style.transform = 'translate(' + dx * 4 + 'px,' + dy * 3 + 'px)';
        });
      });
      btn.addEventListener('pointerleave', function () {
        btn.style.transform = ''; label.style.transform = '';
      });
    });
  }

  /* ---------- 4 Tap pill glide (nav indicator) ---------- */
  var navLinks = $('#nav-links');
  if (navLinks) {
    var glide = document.createElement('span');
    glide.className = 'nav-glide';
    glide.setAttribute('aria-hidden', 'true');
    navLinks.insertBefore(glide, navLinks.firstChild);
    function moveGlide(link) {
      if (!link || window.innerWidth <= 820) { glide.classList.remove('on'); return; }
      var nr = navLinks.getBoundingClientRect(), lr = link.getBoundingClientRect();
      glide.style.left = (lr.left - nr.left) + 'px';
      glide.style.width = lr.width + 'px';
      glide.classList.add('on');
    }
    $$('.nav-link', navLinks).forEach(function (link) {
      link.addEventListener('pointerenter', function () { moveGlide(link); });
      link.addEventListener('focus', function () { moveGlide(link); });
      link.addEventListener('click', function () { moveGlide(link); });
    });
    navLinks.addEventListener('pointerleave', function () {
      moveGlide($('.nav-link.active', navLinks));
    });
    new MutationObserver(function () {
      if (!navLinks.matches(':hover')) moveGlide($('.nav-link.active', navLinks));
    }).observe(navLinks, { attributes: true, subtree: true, attributeFilter: ['class'] });
    window.addEventListener('resize', function () { moveGlide($('.nav-link.active', navLinks)); });
  }

  /* ---------- 13 Staggered cascade ---------- */
  $$('.services-grid, .edu-grid, .repo-grid, .process-steps, .contact-info').forEach(function (grid) {
    grid.classList.add('cascade');
    Array.prototype.forEach.call(grid.children, function (child, i) {
      child.style.setProperty('--i', i);
    });
    if ('IntersectionObserver' in window && motionOK()) {
      new IntersectionObserver(function (entries, obs) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { grid.classList.add('in'); obs.disconnect(); }
        });
      }, { threshold: 0, rootMargin: '0px 0px 12% 0px' }).observe(grid);
      setTimeout(function () { grid.classList.add('in'); }, 5000);
    } else { grid.classList.add('in'); }
  });

  /* ---------- 8 Search expand + 15 directional filter slide ---------- */
  var projectsSection = $('#projects .container');
  var projectsGrid = $('#projects-grid');
  var filterOrder = ['all', 'live', 'github'];
  var currentFilter = 'all', currentQuery = '';
  function cardMatches(card) {
    var text = card.textContent.toLowerCase();
    if (currentQuery && text.indexOf(currentQuery) === -1) return false;
    if (currentFilter === 'live') return !!card.querySelector('.project-btn-live, .is-live');
    if (currentFilter === 'github') return /github\.com/.test(card.innerHTML);
    return true;
  }
  function applyFilter(direction) {
    if (!projectsGrid) return;
    var visible = 0;
    $$('.project-card', projectsGrid).forEach(function (card) {
      var show = cardMatches(card) && !card.dataset.hiddenByUser;
      card.style.display = show ? '' : 'none';
      if (show) {
        visible++;
        card.classList.remove('slide-from-right', 'slide-from-left');
        if (motionOK() && direction) { void card.offsetWidth; card.classList.add(direction); }
      }
    });
    var repoGrid = $('.repo-grid');
    if (repoGrid) {
      $$('.repo-card', repoGrid).forEach(function (card) {
        card.style.display = (!currentQuery || card.textContent.toLowerCase().indexOf(currentQuery) !== -1) ? '' : 'none';
      });
    }
    var empty = $('#projects-empty');
    if (empty) empty.hidden = visible !== 0;
  }
  if (projectsSection && projectsGrid) {
    var tools = document.createElement('div');
    tools.className = 'project-tools';
    tools.innerHTML =
      '<span class="search-box">' +
      '<button type="button" class="search-toggle" aria-label="Search projects" aria-expanded="false">' +
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg></button>' +
      '<input class="search-input" type="search" placeholder="Search projects…" aria-label="Search projects"></span>' +
      '<span class="filter-pills" role="group" aria-label="Filter projects">' +
      '<button type="button" class="filter-pill active" data-filter="all">All</button>' +
      '<button type="button" class="filter-pill" data-filter="live">Live</button>' +
      '<button type="button" class="filter-pill" data-filter="github">GitHub</button></span>';
    projectsGrid.parentNode.insertBefore(tools, projectsGrid);
    var emptyMsg = document.createElement('p');
    emptyMsg.className = 'no-results';
    emptyMsg.id = 'projects-empty';
    emptyMsg.hidden = true;
    emptyMsg.textContent = 'No project matches that search yet.';
    projectsGrid.parentNode.insertBefore(emptyMsg, projectsGrid.nextSibling);

    var searchBox = $('.search-box', tools), searchBtn = $('.search-toggle', tools),
        searchInput = $('.search-input', tools);
    searchBtn.addEventListener('click', function () {
      var open = searchBox.classList.toggle('open');
      searchBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) searchInput.focus();
      else { searchInput.value = ''; currentQuery = ''; applyFilter(null); }
    });
    searchInput.addEventListener('input', function () {
      currentQuery = searchInput.value.trim().toLowerCase();
      applyFilter(null);
    });
    searchInput.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { searchBox.classList.remove('open'); searchBtn.focus(); }
    });
    $$('.filter-pill', tools).forEach(function (pill) {
      pill.addEventListener('click', function () {
        var next = pill.dataset.filter;
        var dir = filterOrder.indexOf(next) >= filterOrder.indexOf(currentFilter)
          ? 'slide-from-right' : 'slide-from-left';
        currentFilter = next;
        $$('.filter-pill', tools).forEach(function (p) {
          p.classList.toggle('active', p === pill);
        });
        applyFilter(dir);
      });
    });
    /* Re-apply after database content re-renders the grid (5 skeleton handoff) */
    new MutationObserver(function () {
      projectsGrid.classList.remove('handoff-in');
      void projectsGrid.offsetWidth;
      projectsGrid.classList.add('handoff-in');
      if (currentQuery || currentFilter !== 'all') applyFilter(null);
    }).observe(projectsGrid, { childList: true });
  }

  /* ---------- 11 Shared-element morph: project detail modal ---------- */
  var lastOpener = null;
  function openProject(card) {
    lastOpener = card;
    var r = card.getBoundingClientRect();
    var backdrop = document.createElement('div');
    backdrop.className = 'morph-backdrop';
    var modal = document.createElement('div');
    modal.className = 'morph-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    var title = card.querySelector('h3');
    modal.setAttribute('aria-label', title ? title.textContent : 'Project details');
    var clone = card.cloneNode(true);
    clone.classList.remove('reveal', 'visible', 'slide-from-right', 'slide-from-left');
    clone.removeAttribute('style');
    var close = document.createElement('button');
    close.type = 'button'; close.className = 'morph-close';
    close.setAttribute('aria-label', 'Close project details');
    close.textContent = '✕';
    var hide = document.createElement('button');
    hide.type = 'button'; hide.className = 'copy-btn';
    hide.textContent = 'Hide this card';
    modal.appendChild(close);
    modal.appendChild(clone);
    modal.appendChild(hide);
    document.body.appendChild(backdrop);
    document.body.appendChild(modal);
    var w = Math.min(640, window.innerWidth * 0.92);
    var h = Math.min(window.innerHeight * 0.84, Math.max(r.height, 380));
    modal.style.left = r.left + 'px'; modal.style.top = r.top + 'px';
    modal.style.width = r.width + 'px'; modal.style.height = r.height + 'px';
    modal.style.opacity = '0.6';
    requestAnimationFrame(function () {
      backdrop.classList.add('on');
      modal.style.left = ((window.innerWidth - w) / 2) + 'px';
      modal.style.top = ((window.innerHeight - h) / 2) + 'px';
      modal.style.width = w + 'px'; modal.style.height = h + 'px';
      modal.style.opacity = '1';
    });
    function shut() {
      document.removeEventListener('keydown', onKey);
      var back = card.getBoundingClientRect();
      modal.style.left = back.left + 'px'; modal.style.top = back.top + 'px';
      modal.style.width = back.width + 'px'; modal.style.height = back.height + 'px';
      modal.style.opacity = '0';
      backdrop.classList.remove('on');
      setTimeout(function () { modal.remove(); backdrop.remove(); }, motionOK() ? 430 : 0);
      if (lastOpener) lastOpener.focus && lastOpener.focus();
    }
    function onKey(e) { if (e.key === 'Escape') shut(); }
    document.addEventListener('keydown', onKey);
    close.addEventListener('click', shut);
    backdrop.addEventListener('click', shut);
    hide.addEventListener('click', function () {
      card.dataset.hiddenByUser = '1';
      card.style.display = 'none';
      shut();
      toast('Card hidden.', {
        seconds: 6,
        undo: function () {
          delete card.dataset.hiddenByUser;
          applyFilter(null);
          toast('Card restored.');
        }
      });
    });
    close.focus();
  }
  if (projectsGrid) {
    projectsGrid.addEventListener('click', function (e) {
      if (e.target.closest('a, button')) return;
      var card = e.target.closest('.project-card');
      if (card) openProject(card);
    });
    projectsGrid.addEventListener('keydown', function (e) {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('project-card')) {
        e.preventDefault(); openProject(e.target);
      }
    });
    new MutationObserver(function () {
      $$('.project-card', projectsGrid).forEach(function (card) {
        card.setAttribute('tabindex', '0');
        card.setAttribute('role', 'button');
        var t = card.querySelector('h3');
        card.setAttribute('aria-label', 'Open details: ' + (t ? t.textContent : 'project'));
      });
    }).observe(projectsGrid, { childList: true });
  }

  /* ---------- 6 Button to progress (contact submit) ---------- */
  var submitBtn = $('#cf-submit'), cfStatus = $('#cf-status'), form = $('#contact-form');
  if (submitBtn && form) {
    var fill = document.createElement('span');
    fill.className = 'btn-fill'; fill.setAttribute('aria-hidden', 'true');
    submitBtn.classList.add('btn-progress');
    submitBtn.appendChild(fill);
    form.addEventListener('submit', function () {
      setTimeout(function () {
        if (submitBtn.disabled) {
          submitBtn.classList.add('sending');
          submitBtn.setAttribute('aria-busy', 'true');
        }
      }, 30);
    });
    if (cfStatus) {
      new MutationObserver(function () {
        var txt = cfStatus.textContent || '';
        if (!txt) return;
        submitBtn.classList.remove('sending');
        submitBtn.removeAttribute('aria-busy');
        if (cfStatus.classList.contains('ok')) {
          submitBtn.classList.add('done');
          toast('Message sent — thank you!');
          setTimeout(function () { submitBtn.classList.remove('done'); }, 2400);
        } else if (cfStatus.classList.contains('err')) {
          toast('Message could not send. Please try email or WhatsApp.');
        }
      }).observe(cfStatus, { childList: true, characterData: true, subtree: true, attributes: true });
    }
  }

  /* ---------- 18 Copy-to-check + 10 liquid heart ---------- */
  var contactInfo = $('.contact-info');
  if (contactInfo) {
    var actions = document.createElement('div');
    actions.className = 'contact-actions';
    function copyBtn(label, valueFn) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'copy-btn';
      b.innerHTML = '<span class="copy-icon">' +
        '<svg class="icon-copy" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>' +
        '<svg class="icon-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M4 12.5 9.5 18 20 6.5"/></svg></span>' +
        '<span>' + label + '</span>';
      b.addEventListener('click', function () {
        var value = valueFn();
        function done() {
          b.classList.add('copied');
          toast(label.replace('Copy ', '') + ' copied.');
          setTimeout(function () { b.classList.remove('copied'); }, 2000);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(value).then(done, function () { toast(value); });
        } else { toast(value); }
      });
      return b;
    }
    actions.appendChild(copyBtn('Copy email', function () {
      var el = $('#contact-email'); return el ? el.textContent.trim() : '';
    }));
    actions.appendChild(copyBtn('Copy WhatsApp', function () { return '+92 327 1309696'; }));
    actions.appendChild(copyBtn('Copy portfolio link', function () { return 'https://cmaworld.vercel.app'; }));

    var heart = document.createElement('button');
    heart.type = 'button'; heart.className = 'heart-btn';
    heart.setAttribute('aria-pressed', 'false');
    heart.innerHTML =
      '<svg class="heart-svg" viewBox="0 0 24 24" aria-hidden="true">' +
      '<defs><clipPath id="heart-clip"><path d="M12 21s-7.5-4.9-10-9.3C.4 8.6 2.3 5 5.7 5c2 0 3.4 1.1 4.3 2.4h4C15 6.1 16.4 5 18.3 5c3.4 0 5.3 3.6 3.7 6.7C19.5 16.1 12 21 12 21z" transform="scale(.92) translate(1 0)"/></clipPath></defs>' +
      '<path d="M12 20.3S4.7 15.5 2.7 11.6C1.4 8.9 3 5.6 6 5.6c1.8 0 3.1 1 3.9 2.2l2.1 3 2.1-3c.8-1.2 2.1-2.2 3.9-2.2 3 0 4.6 3.3 3.3 6-2 3.9-9.3 8.7-9.3 8.7z" fill="none" stroke="currentColor" stroke-width="1.8"/>' +
      '<g clip-path="url(#heart-clip)"><path class="heart-liquid" d="M0 12 Q6 8 12 12 T24 12 V24 H0 Z" fill="#f472b6"/></g></svg>' +
      '<span>Appreciate</span>';
    var liked = false;
    try { liked = localStorage.getItem('cma-liked') === '1'; } catch (e) {}
    function syncHeart() {
      heart.classList.toggle('liked', liked);
      heart.setAttribute('aria-pressed', liked ? 'true' : 'false');
      heart.querySelector('span').textContent = liked ? 'Appreciated' : 'Appreciate';
    }
    syncHeart();
    heart.addEventListener('click', function () {
      liked = !liked;
      try { localStorage.setItem('cma-liked', liked ? '1' : '0'); } catch (e) {}
      syncHeart();
      if (liked) toast('Thank you for the appreciation!');
    });
    actions.appendChild(heart);
    contactInfo.appendChild(actions);
  }

  /* ---------- 17 Accordion reveal (FAQ) ---------- */
  $$('.faq-item').forEach(function (item) {
    var body = item.querySelector('p');
    if (!body) return;
    var wrap = document.createElement('div');
    wrap.className = 'faq-body';
    body.parentNode.insertBefore(wrap, body);
    wrap.appendChild(body);
    item.querySelector('summary').addEventListener('click', function (e) {
      if (!motionOK()) return;
      e.preventDefault();
      if (item.open) {
        wrap.style.height = wrap.scrollHeight + 'px';
        requestAnimationFrame(function () {
          wrap.style.transition = 'height .32s ease';
          wrap.style.height = '0px';
          setTimeout(function () {
            item.open = false;
            wrap.style.height = ''; wrap.style.transition = '';
          }, 330);
        });
      } else {
        item.open = true;
        var target = wrap.scrollHeight;
        wrap.style.height = '0px';
        requestAnimationFrame(function () {
          wrap.style.transition = 'height .36s cubic-bezier(.22,1,.36,1)';
          wrap.style.height = target + 'px';
          setTimeout(function () { wrap.style.height = ''; wrap.style.transition = ''; }, 380);
        });
      }
    });
  });

  /* ---------- 19 Parallax header + 9 velocity tilt + 12 rubber band ---------- */
  var heroBg = $('.hero-bg'), photo = $('.photo-img'), sigWrap = $('.sig-wrap');
  var scrollRaf = null;
  window.addEventListener('scroll', function () {
    if (!motionOK() || scrollRaf) return;
    scrollRaf = requestAnimationFrame(function () {
      scrollRaf = null;
      var y = window.scrollY;
      if (heroBg && y < window.innerHeight) {
        heroBg.style.transform = 'translateY(' + y * 0.32 + 'px) scale(' + (1 + y / 6000) + ')';
        heroBg.style.opacity = String(Math.max(0.35, 1 - y / 1400));
      }
      if (photo) {
        var r = photo.getBoundingClientRect();
        if (r.bottom > 0 && r.top < window.innerHeight) {
          photo.style.transform = 'translateY(' + (r.top - window.innerHeight / 2) * -0.045 + 'px) scale(1.08)';
        }
      }
    });
  }, { passive: true });

  var sigCard = $('#sig-card');
  if (sigCard && sigWrap) {
    var lastX = null, lastT = 0;
    sigCard.addEventListener('pointermove', function (e) {
      if (!motionOK() || e.buttons === 0) return;
      var now = performance.now();
      if (lastX !== null && now > lastT) {
        var v = (e.clientX - lastX) / (now - lastT); /* px per ms */
        var tilt = Math.max(-7, Math.min(7, v * 5));
        sigWrap.style.transform = 'rotate(' + tilt + 'deg)';
      }
      lastX = e.clientX; lastT = now;
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
      sigCard.addEventListener(ev, function () {
        lastX = null;
        sigWrap.style.transition = 'transform .5s cubic-bezier(.34,1.8,.4,1)';
        sigWrap.style.transform = '';
        setTimeout(function () { sigWrap.style.transition = ''; }, 520);
      });
    });
  }

  $$('.tools-row, .focus-strip').forEach(function (strip) {
    var startX = null;
    strip.addEventListener('pointerdown', function (e) { startX = e.clientX; });
    strip.addEventListener('pointermove', function (e) {
      if (startX === null || !motionOK()) return;
      var dx = e.clientX - startX;
      var atEdge = strip.scrollLeft <= 0 && dx > 0 ||
        strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 1 && dx < 0;
      if (atEdge) {
        strip.classList.remove('rubber');
        strip.style.transform = 'translateX(' + Math.sign(dx) * Math.min(26, Math.abs(dx) * 0.32) + 'px)';
      }
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
      strip.addEventListener(ev, function () {
        startX = null;
        strip.classList.add('rubber');
        strip.style.transform = '';
      });
    });
  });

  /* ---------- 14 Spring detent scrubber (journey timeline) ---------- */
  var timeline = $('.timeline');
  if (timeline) {
    var items = $$('.timeline-item', timeline);
    var scrub = document.createElement('div');
    scrub.className = 'journey-scrub';
    scrub.innerHTML = '<label for="journey-range">Journey</label>' +
      '<input id="journey-range" type="range" min="0" max="' + (items.length - 1) + '" step="1" value="0">' +
      '<output id="journey-out"></output>';
    timeline.parentNode.insertBefore(scrub, timeline);
    var range = $('#journey-range', scrub), out = $('#journey-out', scrub);
    var lastIdx = -1;
    function showIdx(i, scroll) {
      var item = items[i];
      if (!item) return;
      var h = item.querySelector('h3');
      out.textContent = h ? h.textContent.split('—')[0].trim() : '';
      if (i !== lastIdx) {
        lastIdx = i;
        item.classList.remove('detent-hit');
        void item.offsetWidth;
        item.classList.add('detent-hit');
        if (navigator.vibrate && motionOK()) navigator.vibrate(8);
      }
      if (scroll) item.scrollIntoView({ behavior: motionOK() ? 'smooth' : 'auto', block: 'center' });
    }
    range.addEventListener('input', function () { showIdx(parseInt(range.value, 10), false); });
    range.addEventListener('change', function () { showIdx(parseInt(range.value, 10), true); });
    showIdx(0, false);
  }
})();
