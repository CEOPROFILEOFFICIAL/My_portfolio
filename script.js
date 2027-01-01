/* ============ Portfolio interactions + content ============
   Content strategy (important):
   1. Built-in content below renders instantly, so the site is always
      complete — even if the database is not configured yet.
   2. If the Supabase-backed /api/content returns data (managed from
      the admin panel), it is merged in: non-empty settings win, and
      extra skills/projects from the admin panel are added.
   This keeps the admin panel useful without ever showing an
   empty or broken page. */
(function () {
  'use strict';

  // Photo fallback without inline handlers (keeps CSP script-src strict).
  document.querySelectorAll('img[data-fallback]').forEach(function (img) {
    img.addEventListener('error', function handler() {
      img.removeEventListener('error', handler);
      if (img.getAttribute('src') !== img.dataset.fallback) {
        img.addEventListener('error', function () { img.remove(); }, { once: true });
        img.src = img.dataset.fallback;
      } else {
        img.remove();
      }
    });
  });

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
  // Only http(s) URLs from the database may become links/images.
  // Anything else (javascript:, data:, vbscript:) is dropped.
  function safeUrl(u) {
    var v = String(u == null ? '' : u).trim();
    if (v === '/') return v;
    return /^https?:\/\/[^\s"'<>]+$/i.test(v) ? v : '';
  }
  function safeEmail(e) {
    var v = String(e == null ? '' : e).trim();
    return /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(v) ? v : '';
  }
  function setText(id, value, fallback) {
    var el = document.getElementById(id);
    if (el && (value || fallback)) el.textContent = value || fallback;
  }
  function lines(value) {
    if (Array.isArray(value)) return value.filter(Boolean);
    return String(value || '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
  }

  /* ---------- Built-in content (always shown) ---------- */
  var FALLBACK = {
    settings: {
      hero_badge: 'BCS Student · COMSATS University Abbottabad',
      hero_title: 'Chaudhary Muhammad',
      hero_title_accent: 'Ahmad',
      hero_roles: 'Systems Programming\nCybersecurity\nC / C++ · Java · Python\nBuilding useful software',
      hero_bio: 'I build secure, efficient software from the ground up — from C and systems programming to Java, Python and modern web apps deployed live on Vercel.',
      about_p1: 'I am Chaudhary Muhammad Ahmad, a BCS student at COMSATS University Abbottabad on the Campus Honor Roll with an SGPA of 3.89/4.00. I enjoy understanding how software works under the hood — memory, pointers, algorithms and secure design.',
      about_p2: 'My projects range from a C programming library and a Java DSA simulator to live web apps like the Smart Exam Revision Planner and Musk Presents. Every project below is real, working, and linked to its GitHub repository or live site.',
      fact_degree: 'BCS (BS Computer Science)',
      fact_university: 'COMSATS University Abbottabad',
      fact_focus: 'Systems programming & cybersecurity',
      fact_location: 'Pakistan · Open to remote',
      contact_email: 'muhammadahmad.93152@gmail.com',
      contact_github_url: 'https://github.com/CEOPROFILEOFFICIAL',
      contact_github_label: 'github.com/CEOPROFILEOFFICIAL',
      contact_linkedin_url: 'https://www.linkedin.com/in/ch-m-ahmad-98756a383',
      contact_instagram_url: 'https://www.instagram.com/ceoprofileofficial',
      contact_whatsapp_number: '+92 327 1309696',
      contact_whatsapp_url: 'https://wa.me/923271309696',
      contact_location: 'Pakistan · Open to remote',
      tools: 'Git\nGitHub\nVercel\nSupabase\nMaven\nSQLite\nGCC'
    },
    skills: [
      { name: 'C / C++', group: 'Programming Languages', level: 'Core strength', percent: 85, description: 'Systems programming, pointers, memory management and data structures — built from the ground up.' },
      { name: 'Java', group: 'Programming Languages', level: 'Coursework + projects', percent: 80, description: 'Studied Java and object-oriented design; built the DSA Concept Simulator desktop app with Java Swing.' },
      { name: 'Python', group: 'Programming Languages', level: 'Coursework', percent: 75, description: 'Studied Python for problem solving, scripting and automation of everyday tasks.' },
      { name: 'JavaScript', group: 'Programming Languages', level: 'Project-proven', percent: 75, description: 'Interactive web apps with clean, dependency-free code and localStorage.' },
      { name: 'Data Structures & Algorithms (DSA)', group: 'Core Computer Science', level: 'Core strength', percent: 85, description: 'Sorting, searching, trees, graphs and hashing — visualised step by step in my simulator.' },
      { name: 'Programming Fundamentals (PF)', group: 'Core Computer Science', level: 'Coursework', percent: 90, description: 'Logic building, control flow, functions and breaking problems into clear steps — the foundation of my coding.' },
      { name: 'Software Engineering (SE)', group: 'Core Computer Science', level: 'Coursework', percent: 80, description: 'Software development life cycle, requirements, design and testing — building software that is organised and maintainable.' },
      { name: 'DBMS / SQL', group: 'Core Computer Science', level: 'Coursework', percent: 80, description: 'Database Management Systems: relational tables, SQL queries and designing clean, well-structured data.' },
      { name: 'ICT', group: 'Core Computer Science', level: 'Coursework', percent: 85, description: 'Information & Communication Technology: computer systems, networks and the digital tools behind modern software.' },
      { name: 'HTML & CSS', group: 'Web & Tools', level: 'Project-proven', percent: 85, description: 'Responsive, mobile-first pages that look professional on every screen size.' },
      { name: 'Git & GitHub', group: 'Web & Tools', level: 'Project-proven', percent: 80, description: 'Version control and well-documented repositories, with clear READMEs for every project.' },
      { name: 'Vercel & Supabase', group: 'Web & Tools', level: 'Project-proven', percent: 75, description: 'Deploying live websites on Vercel with Supabase-backed contact forms and stored messages.' },
      { name: 'React', group: 'Web & Tools', level: 'Building with it', percent: 70, description: 'Component-based interfaces with hooks, state and reusable UI pieces for modern web apps.' },
      { name: 'UI/UX Design', group: 'Web & Tools', level: 'Design eye', percent: 75, description: 'Clean layouts, clear hierarchy and mobile-first interfaces that are easy and pleasant to use.' }
    ],
    projects: [
      {
        title: 'Smart Exam Revision Planner',
        language: 'JavaScript',
        status: 'Live',
        description: 'A free web app that tells students what to revise first. Add topics with marks weightage and difficulty, and it ranks them by priority — like a priority queue from Data Structures.',
        tags: ['HTML', 'CSS', 'JavaScript', 'localStorage'],
        github: 'https://github.com/CEOPROFILEOFFICIAL/smart_exam_revision_planner',
        live: 'https://smart-exam-revision-planner.vercel.app'
      },
      {
        title: 'DSA Concept Simulator',
        language: 'Java',
        status: 'Live',
        description: 'An interactive Java desktop studio that brings Data Structures & Algorithms to life — step-by-step visualisations, algorithm races, graph explorers and a challenge arena. Now with a live web sorting visualiser you can try in your browser.',
        tags: ['Java', 'Swing', 'Maven', 'SQLite', 'JavaScript'],
        github: 'https://github.com/CEOPROFILEOFFICIAL/DSA_CONCEPT_SIMULATOR',
        live: 'https://dsa-concept-simulator.vercel.app'
      },
      {
        title: 'Musk Presents',
        language: 'Web',
        status: 'Live',
        description: 'A live business website with a working contact form, so customers can reach out easily and messages are stored safely.',
        tags: ['Website', 'Vercel', 'Contact form'],
        live: 'https://muskpresents.vercel.app'
      },
      {
        title: 'My Portfolio',
        language: 'JavaScript',
        status: 'Live',
        description: 'This portfolio website — a dark, modern one-pager with skills, projects, journey timeline, a contact form and a full admin panel. Campus Honor Roll (SGPA 3.89), COMSATS University Abbottabad.',
        tags: ['HTML', 'CSS', 'JavaScript', 'Vercel', 'Supabase'],
        github: 'https://github.com/CEOPROFILEOFFICIAL/My_portfolio',
        live: 'https://cmaworld.vercel.app'
      },
      {
        title: 'C Language — Basics to Advanced',
        language: 'C',
        status: 'GitHub',
        description: 'A beginner-friendly collection of 15 standalone C programs — from hello world and loops to pointers, structures, file handling and dynamic memory, each with clear comments.',
        tags: ['C', 'GCC', 'Pointers', 'Memory'],
        github: 'https://github.com/CEOPROFILEOFFICIAL/c_language'
      },
      {
        title: 'School Management System',
        language: 'JavaScript',
        status: 'Live',
        description: 'A complete school dashboard — students, teachers, classes, daily attendance, fee collection with balances, and exam results with automatic grades. Tested logic, data saved in the browser.',
        tags: ['HTML', 'CSS', 'JavaScript', 'Dashboard', 'localStorage'],
        github: 'https://github.com/CEOPROFILEOFFICIAL/School-Management-System',
        live: 'https://school-management-system-cma.vercel.app'
      }
    ]
  };

  /* ---------- Typing roles ---------- */
  var roles = lines(FALLBACK.settings.hero_roles);
  var rolesStarted = false;
  function startTyping() {
    if (rolesStarted) return;
    rolesStarted = true;
    var typedEl = document.getElementById('typed');
    if (!typedEl) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      typedEl.textContent = roles[0] || '';
      return;
    }
    var ri = 0, ci = 0, deleting = false;
    (function tick() {
      if (document.hidden || window.scrollY > window.innerHeight * 1.2) {
        return void setTimeout(tick, 900);
      }
      var word = roles[ri] || '';
      if (!deleting) {
        ci++;
        if (ci >= word.length) {
          ci = word.length; deleting = true;
          typedEl.textContent = word.slice(0, ci);
          return void setTimeout(tick, 2200);
        }
      } else {
        ci--;
        if (ci <= 0) { ci = 0; deleting = false; ri = (ri + 1) % roles.length; }
      }
      typedEl.textContent = word.slice(0, ci);
      setTimeout(tick, deleting ? 45 : 85);
    })();
  }

  /* ---------- Rendering ---------- */
  function renderSkills(skills) {
    var grid = document.getElementById('skills-grid');
    /* Group skills (Programming Languages / Core Computer Science /
       Web & Tools); skills added from the admin panel without a group
       fall under "More skills". Order follows first appearance. */
    var groups = [];
    var byGroup = {};
    skills.forEach(function (s) {
      var g = s.group || 'More skills';
      if (!byGroup[g]) { byGroup[g] = []; groups.push(g); }
      byGroup[g].push(s);
    });
    grid.innerHTML = groups.map(function (g) {
      var cards = byGroup[g].map(function (s) {
        var pct = (typeof s.percent === 'number') ? Math.max(0, Math.min(100, s.percent)) : null;
        var bar = pct === null ? '' :
          '<div class="skill-bar" role="progressbar" aria-label="' + esc(s.name) + ' proficiency" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><span data-w="' + pct + '%"></span></div>';
        var label = pct === null ? esc(s.level || '') :
          '<span>' + pct + '</span>%';
        return '<div class="skill-card reveal visible">' +
          '<div class="skill-head"><span class="skill-name">' + esc(s.name) +
          (s.level ? '<small class="skill-level">' + esc(s.level) + '</small>' : '') + '</span>' +
          '<span class="skill-pct">' + label + '</span></div>' + bar +
          '<p class="skill-desc">' + esc(s.description) + '</p></div>';
      }).join('');
      return '<div class="skill-group"><h3 class="skill-group-title">' + esc(g) + '</h3>' +
        '<div class="skills-grid">' + cards + '</div></div>';
    }).join('');
    grid.querySelectorAll('.skill-bar span').forEach(function (b) {
      b.style.width = b.getAttribute('data-w');
    });
  }

  function renderTools(tools) {
    document.getElementById('tools-row').innerHTML = tools.map(function (t) {
      return '<span class="tool-chip">' + esc(t) + '</span>';
    }).join('');
  }

  function projectButtons(p) {
    var out = '';
    var live = safeUrl(p.live), github = safeUrl(p.github), link = safeUrl(p.link);
    if (live) {
      out += '<a class="project-btn project-btn-live" href="' + esc(live) + '"' +
        (live === '/' ? '' : ' target="_blank" rel="noopener noreferrer"') + '>Live site ↗</a>';
    }
    if (github) {
      out += '<a class="project-btn" href="' + esc(github) + '" target="_blank" rel="noopener noreferrer">GitHub ↗</a>';
    }
    if (!live && !github && link) {
      out += '<a class="project-btn" href="' + esc(link) + '" target="_blank" rel="noopener noreferrer">Open ↗</a>';
    }
    if (p.privateRepo || /private/i.test(p.status || '')) {
      out += '<span class="project-btn project-btn-private" aria-label="Private repository">🔒 Private repository</span>';
    }
    return out ? '<div class="project-actions">' + out + '</div>' : '';
  }

  function renderProjects(projects) {
    var grid = document.getElementById('projects-grid');
    grid.innerHTML = projects.map(function (p) {
      var tags = Array.isArray(p.tags) ? p.tags : lines(p.tags);
      var imgUrl = safeUrl(p.image_url);
      var img = imgUrl
        ? '<img class="project-img" src="' + esc(imgUrl) + '" alt="' + esc(p.title) + '" loading="lazy" referrerpolicy="no-referrer">'
        : '';
      var status = p.status
        ? '<span class="project-status' + (p.status === 'Live' ? ' is-live' : '') + '">' +
          (p.status === 'Live' ? '● ' : '') + esc(p.status) + '</span>'
        : '';
      return '<article class="project-card reveal visible">' + img +
        '<div class="project-top"><span class="project-lang">' + esc(p.language || 'Web') + '</span>' + status + '</div>' +
        '<h3>' + esc(p.title) + '</h3><p>' + esc(p.description) + '</p>' +
        '<div class="project-tags">' + tags.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' +
        projectButtons(p) +
        '</article>';
    }).join('');
  }

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* Counters show final values immediately. Dozens of simultaneous
     requestAnimationFrame text updates (and running them twice: once
     for built-in content, once after the DB merge) kept the main
     thread busy on phones for no real benefit. */
  function animateCounter(el, target) {
    if (el) el.textContent = target + '+';
  }
  function animateDataCounters() {
    document.querySelectorAll('[data-count]').forEach(function (el) {
      var target = parseFloat(el.getAttribute('data-count'));
      var decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
      if (isFinite(target)) el.textContent = target.toFixed(decimals);
    });
  }

  var currentData = FALLBACK;
  function applyContent(data) {
    currentData = data;
    var s = data.settings || {};
    setText('hero-badge', s.hero_badge);
    setText('hero-title', s.hero_title);
    setText('hero-title-accent', s.hero_title_accent);
    setText('hero-bio', s.hero_bio);
    setText('about-p1', s.about_p1);
    setText('about-p2', s.about_p2);
    setText('fact-degree', s.fact_degree);
    setText('fact-university', s.fact_university);
    setText('fact-focus', s.fact_focus);
    setText('fact-location', s.fact_location);
    setText('contact-email', s.contact_email);
    setText('contact-github-label', s.contact_github_label);
    setText('contact-location', s.contact_location);
    setText('contact-whatsapp', s.contact_whatsapp_number);
    var fullName = ((s.hero_title || '') + ' ' + (s.hero_title_accent || '')).trim();
    if (fullName) {
      setText('footer-name', fullName);
      document.title = fullName + ' — BCS Student, COMSATS Abbottabad (Campus Honor Roll, SGPA 3.89)';
    }
    var email = safeEmail(s.contact_email);
    if (email) {
      document.getElementById('social-email').href = 'mailto:' + email;
      document.getElementById('info-email').href = 'mailto:' + email;
    }
    var ghUrl = safeUrl(s.contact_github_url);
    if (ghUrl) {
      document.getElementById('social-github').href = ghUrl;
      document.getElementById('info-github').href = ghUrl;
    }
    var liUrl = safeUrl(s.contact_linkedin_url);
    if (liUrl) {
      var li1 = document.getElementById('social-linkedin');
      var li2 = document.getElementById('info-linkedin');
      if (li1) li1.href = liUrl;
      if (li2) li2.href = liUrl;
    }
    var igUrl = safeUrl(s.contact_instagram_url);
    if (igUrl) {
      var ig1 = document.getElementById('social-instagram');
      var ig2 = document.getElementById('info-instagram');
      if (ig1) ig1.href = igUrl;
      if (ig2) ig2.href = igUrl;
    }
    var waUrl = safeUrl(s.contact_whatsapp_url);
    if (waUrl) {
      var wa1 = document.getElementById('social-whatsapp');
      var wa2 = document.getElementById('info-whatsapp');
      if (wa1) wa1.href = waUrl;
      if (wa2) wa2.href = waUrl;
    }
    var r = lines(s.hero_roles);
    if (r.length) roles = r;

    renderSkills(data.skills || []);
    renderTools(lines(s.tools));
    renderProjects(data.projects || []);

    animateCounter(document.getElementById('count-skills'), (data.skills || []).length);
    animateCounter(document.getElementById('count-projects'), (data.projects || []).length);
    animateCounter(document.getElementById('count-live'), (data.projects || []).filter(function (p) { return p.live; }).length || 3);
    startTyping();
    animateDataCounters();
  }

  /* Merge admin-panel (database) content over the built-in content.
     Built-in projects/skills always stay, so the page can never
     end up empty; extra items added in the admin panel appear too. */
  function mergeContent(db) {
    var settings = {};
    Object.keys(FALLBACK.settings).forEach(function (k) { settings[k] = FALLBACK.settings[k]; });
    Object.keys(db.settings || {}).forEach(function (k) {
      if (db.settings[k]) settings[k] = db.settings[k];
    });
    /* Database rows with the same name/title REPLACE the built-in item
       (so admin-panel edits go live), keeping built-in fields the
       database does not store (group, level, links, private flag).
       Extra database items are appended. Built-in content is the
       safety net if the database is empty or unreachable. */
    function mergeByTitle(base, extra, key) {
      var out = base.map(function (item) { return Object.assign({}, item); });
      var index = {};
      out.forEach(function (item, i) { index[String(item[key] || '').toLowerCase()] = i; });
      (extra || []).forEach(function (item) {
        if (!item || !item[key]) return;
        var k = String(item[key]).toLowerCase();
        if (k in index) {
          var merged = Object.assign({}, out[index[k]]);
          Object.keys(item).forEach(function (field) {
            var v = item[field];
            if (v !== '' && v != null && !(Array.isArray(v) && !v.length)) merged[field] = v;
          });
          out[index[k]] = merged;
        } else {
          index[k] = out.length;
          out.push(item);
        }
      });
      return out;
    }
    return {
      settings: settings,
      skills: mergeByTitle(FALLBACK.skills, db.skills, 'name'),
      projects: mergeByTitle(FALLBACK.projects, db.projects, 'title')
    };
  }

  /* Show complete content immediately, then merge database content
     in idle time with a hard timeout. If the merged content is the
     same as what is already on screen, skip the re-render entirely
     (rebuilding every grid twice caused visible jank and flicker). */
  applyContent(FALLBACK);
  function loadDbContent() {
    var ctrl = ('AbortController' in window) ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 3000) : null;
    fetch('/api/content', ctrl ? { signal: ctrl.signal } : undefined)
      .then(function (res) { return res.json().then(function (d) { return { ok: res.ok, d: d }; }); })
      .then(function (r) {
        if (timer) clearTimeout(timer);
        if (!r.ok || !r.d) return;
        var merged = mergeContent(r.d);
        /* Compare only what visitors can see; DB bookkeeping fields
           (id, sort_order, *_url duplicates) must not force a rebuild. */
        function visible(d) {
          function pick(list, fields) {
            return (list || []).map(function (item) {
              var o = {};
              fields.forEach(function (f) { o[f] = item[f] || ''; });
              return o;
            });
          }
          return JSON.stringify({
            settings: d.settings,
            skills: pick(d.skills, ['name', 'group', 'level', 'percent', 'description']),
            projects: pick(d.projects, ['title', 'language', 'status', 'description', 'tags', 'github', 'live', 'link', 'image_url'])
          });
        }
        try {
          if (visible(merged) === visible(currentData)) return;
        } catch (e) { /* fall through and apply */ }
        applyContent(merged);
      })
      .catch(function () { /* built-in content already on screen */ });
  }
  if ('requestIdleCallback' in window) requestIdleCallback(loadDbContent, { timeout: 2500 });
  else setTimeout(loadDbContent, 600);

  /* ---------- Navbar ---------- */
  var navbar = document.getElementById('navbar');
  var toggle = document.getElementById('menu-toggle');
  var navLinks = document.getElementById('nav-links');
  var navScrolled = null, scrollTicking = false;
  function onScroll() {
    var next = window.scrollY > 24;
    if (next !== navScrolled) {
      navScrolled = next;
      navbar.classList.toggle('scrolled', next);
    }
  }
  window.addEventListener('scroll', function () {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(function () { scrollTicking = false; onScroll(); });
  }, { passive: true });
  onScroll();
  toggle.addEventListener('click', function () {
    var open = navLinks.classList.toggle('open');
    toggle.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open);
  });
  navLinks.addEventListener('click', function (e) {
    if (e.target.classList.contains('nav-link')) {
      navLinks.classList.remove('open');
      toggle.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    }
  });

  /* ---------- Active nav link ---------- */
  var sections = Array.prototype.slice.call(document.querySelectorAll('main section[id]'));
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav-link'));
  if ('IntersectionObserver' in window) {
    var navObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          links.forEach(function (l) {
            l.classList.toggle('active', l.getAttribute('href') === '#' + entry.target.id);
          });
        }
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    sections.forEach(function (s) { navObserver.observe(s); });

  }
  /* Reveal sections are visible by default in CSS. No observer, no
     timers, no getBoundingClientRect sweeps: nothing can blank them. */

  /* ---------- Contact form ---------- */
  var form = document.getElementById('contact-form');
  var status = document.getElementById('cf-status');
  var submitBtn = document.getElementById('cf-submit');
  function setSubmitLabel(text) {
    var label = submitBtn.querySelector('.magnetic-label');
    if (label) label.textContent = text;
    else if (!submitBtn.querySelector('.btn-fill')) submitBtn.textContent = text;
    else submitBtn.childNodes[0].textContent = text;
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = document.getElementById('cf-name').value.trim();
    var email = document.getElementById('cf-email').value.trim();
    var message = document.getElementById('cf-message').value.trim();
    status.className = '';
    if (!name || !email || !message) {
      status.textContent = 'Please fill in every field.';
      status.classList.add('err');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      status.textContent = 'That email address doesn’t look right.';
      status.classList.add('err');
      return;
    }
    submitBtn.disabled = true;
    setSubmitLabel('Sending…');
    status.textContent = '';
    var contactCtrl = ('AbortController' in window) ? new AbortController() : null;
    var contactTimer = contactCtrl ? setTimeout(function () { contactCtrl.abort(); }, 12000) : null;
    fetch('/api/contact', {
      method: 'POST',
      signal: contactCtrl ? contactCtrl.signal : undefined,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name, email: email, message: message, website: (document.getElementById('cf-website') || {}).value || '' })
    })
      .then(function (res) { return res.json().then(function (d) { return { ok: res.ok, d: d }; }); })
      .then(function (r) {
        if (r.ok) {
          status.textContent = 'Message sent — I’ll get back to you soon.';
          status.classList.add('ok');
          form.reset();
        } else {
          status.innerHTML = 'The form could not send right now. Please email me directly at ' +
            '<a href="mailto:' + esc(FALLBACK.settings.contact_email) + '">' +
            esc(FALLBACK.settings.contact_email) + '</a> or reach me on GitHub.';
          status.classList.add('err');
        }
      })
      .catch(function () {
        status.innerHTML = 'The form could not send right now. Please email me directly at ' +
          '<a href="mailto:' + esc(FALLBACK.settings.contact_email) + '">' +
          esc(FALLBACK.settings.contact_email) + '</a> or reach me on GitHub.';
        status.classList.add('err');
      })
      .finally(function () {
        if (contactTimer) clearTimeout(contactTimer);
        submitBtn.disabled = false;
        setSubmitLabel('Send Message');
      });
  });


  /* ---------- Signature card: flip + drag tilt ---------- */
  var sigCard = document.getElementById('sig-card');
  if (sigCard) {
    var sigInner = sigCard.querySelector('.sig-inner');
    var drag = null;
    function flipCard() {
      var flipped = sigCard.classList.toggle('flipped');
      sigCard.setAttribute('aria-pressed', flipped ? 'true' : 'false');
      sigInner.style.transform = '';
    }
    sigCard.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flipCard(); }
    });
    sigCard.addEventListener('pointerdown', function (e) {
      drag = { x: e.clientX, y: e.clientY, moved: false };
      sigCard.setPointerCapture && e.pointerId !== undefined && sigCard.setPointerCapture(e.pointerId);
    });
    var sigRaf = null, sigLastEvent = null;
    sigCard.addEventListener('pointermove', function (e) {
      if (!drag || reducedMotion) return;
      sigLastEvent = e;
      if (sigRaf) return;
      sigRaf = requestAnimationFrame(function () {
        sigRaf = null;
        if (!drag || !sigLastEvent) return;
        var dx = sigLastEvent.clientX - drag.x, dy = sigLastEvent.clientY - drag.y;
        if (Math.abs(dx) + Math.abs(dy) > 8) drag.moved = true;
        if (drag.moved) {
          var base = sigCard.classList.contains('flipped') ? 180 : 0;
          var ry = base + Math.max(-22, Math.min(22, dx / 6));
          var rx = Math.max(-14, Math.min(14, -dy / 8));
          sigInner.style.transform = 'rotateY(' + ry + 'deg) rotateX(' + rx + 'deg)';
        }
      });
    }, { passive: true });
    function endDrag() {
      if (!drag) return;
      var wasDrag = drag.moved;
      drag = null;
      sigInner.style.transform = '';
      if (!wasDrag) flipCard();
    }
    sigCard.addEventListener('pointerup', endDrag);
    sigCard.addEventListener('pointercancel', function () { drag = null; sigInner.style.transform = ''; });
  }

  /* ---------- Downloadable CV, generated from portfolio data ---------- */
  function buildCvHtml(data) {
    var s = data.settings || {};
    var skillGroups = [];
    var skillsByGroup = {};
    (data.skills || []).forEach(function (sk) {
      var g = sk.group || 'More skills';
      if (!skillsByGroup[g]) { skillsByGroup[g] = []; skillGroups.push(g); }
      skillsByGroup[g].push(sk);
    });
    var skills = skillGroups.map(function (g) {
      return '<h3>' + esc(g) + '</h3><ul>' + skillsByGroup[g].map(function (sk) {
        return '<li><strong>' + esc(sk.name) + '</strong>' + (typeof sk.percent === 'number' ? ' — <strong>' + sk.percent + '%</strong>' : '') + ' — ' + esc(sk.description || sk.level || '') + '</li>';
      }).join('') + '</ul>';
    }).join('');
    var projects = (data.projects || []).map(function (pr) {
      var links = [];
      var cvLive = safeUrl(pr.live), cvGithub = safeUrl(pr.github);
      if (cvLive) links.push('<a href="' + esc(cvLive === '/' ? 'https://cmaworld.vercel.app' : cvLive) + '">Live</a>');
      if (cvGithub) links.push('<a href="' + esc(cvGithub) + '">GitHub</a>');
      if (pr.privateRepo) links.push('Private repository');
      return '<li><strong>' + esc(pr.title) + '</strong> (' + esc(pr.language || 'Web') + ') — ' +
        esc(pr.description) + (links.length ? ' [' + links.join(' · ') + ']' : '') + '</li>';
    }).join('');
    return '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">' +
      '<title>CV — Chaudhary Muhammad Ahmad</title><style>' +
      'body{font-family:Georgia,serif;color:#111;max-width:760px;margin:40px auto;padding:0 24px;line-height:1.55}' +
      'h1{margin:0;font-size:28px}h2{border-bottom:2px solid #0a7a5c;padding-bottom:4px;margin-top:28px;font-size:18px}' +
      '.sub{color:#444}.cgpa{font-size:20px;font-weight:bold;color:#0a7a5c}li{margin-bottom:8px}' +
      'a{color:#0a5c8a}@media print{body{margin:12px auto}.no-print{display:none}}' +
      '</style></head><body>' +
      '<p class="no-print" style="background:#eef7f3;padding:10px 14px;border-radius:8px">Use your browser\'s Print → Save as PDF to download this CV.</p>' +
      '<h1>Chaudhary Muhammad Ahmad</h1>' +
      '<p class="sub">BCS Student · COMSATS University Abbottabad · Systems Programming &amp; Cybersecurity</p>' +
      '<p class="cgpa">Campus Honor Roll · SGPA 3.89/4.00</p>' +
      '<p>Portfolio: <a href="https://cmaworld.vercel.app">cmaworld.vercel.app</a> · ' +
      'GitHub: <a href="https://github.com/CEOPROFILEOFFICIAL">github.com/CEOPROFILEOFFICIAL</a> · ' +
      'LinkedIn: <a href="https://www.linkedin.com/in/ch-m-ahmad-98756a383">linkedin.com/in/ch-m-ahmad-98756a383</a> · ' +
      'Instagram: <a href="https://www.instagram.com/ceoprofileofficial">@ceoprofileofficial</a> · ' +
      'WhatsApp: <a href="https://wa.me/923271309696">+92 327 1309696</a> · ' +
      'Email: ' + esc(s.contact_email || '') + ' · Pakistan, open to remote</p>' +
      '<h2>About</h2><p>' + esc(s.about_p1 || '') + '</p><p>' + esc(s.about_p2 || '') + '</p>' +
      '<h2>Education &amp; Honours</h2><ul>' +
      '<li><strong>Campus Honor Roll</strong> — COMSATS University Islamabad, Abbottabad Campus · SGPA <strong>3.89/4.00 (97.3%)</strong>, 2nd Semester (Spring 2026)</li>' +
      '<li><strong>BCS (BS Computer Science)</strong> — COMSATS University Abbottabad · Focus: systems programming &amp; cybersecurity</li>' +
      '<li><strong>Intermediate (Pre-Engineering), 2025</strong> — BISE Faisalabad · <strong>989/1200, Grade A+ (82.4%)</strong> · The New City Higher Secondary School (Boys), Chak Jhumra, Faisalabad</li>' +
      '<li><strong>Matric (Science Group), 2022</strong> — BISE Faisalabad · <strong>1027/1100, Grade A+ (93.4%)</strong> · Workers Welfare High School (Boys), Sahianwala</li>' +
      '<li><strong>Spoken English Certificate, 2023</strong> — University of Agriculture, Faisalabad (Professional Training &amp; Skill Development Centre), Aug–Oct 2023</li></ul>' +
      '<h2>Experience</h2><ul>' +
      '<li><strong>BCS Student, COMSATS University Abbottabad</strong> — Campus Honor Roll, SGPA 3.89/4.00 (97.3%); coursework in Python, Java, DSA, Software Engineering, DBMS, Programming Fundamentals and ICT.</li>' +
      '<li><strong>Musk Presents</strong> — live business website with a Supabase-backed contact system (<a href="https://muskpresents.vercel.app">muskpresents.vercel.app</a>).</li>' +
      '<li><strong>CMAWORLD Portfolio</strong> — this portfolio: CV generator, contact form with monitoring, admin dashboard (<a href="https://cmaworld.vercel.app">cmaworld.vercel.app</a>).</li>' +
      '<li><strong>Smart Exam Revision Planner</strong> — live study tool ranking revision topics by priority (<a href="https://smart-exam-revision-planner.vercel.app">smart-exam-revision-planner.vercel.app</a>).</li>' +
      '<li><strong>DSA Concept Simulator</strong> (Java + live web sorting visualiser at dsa-concept-simulator.vercel.app), <strong>School Management System</strong> (live dashboard: attendance, fees, results — school-management-system-cma.vercel.app), <strong>C Language</strong> learning library (15 programs).</li></ul>' +
      '<p><strong>Languages:</strong> Urdu · English (Spoken English course completed, University of Agriculture Faisalabad, 2023).</p>' +
      '<p><strong>Currently focused on:</strong> systems programming, cybersecurity, DSA problem solving and full-stack web basics.</p>' +
      '<h2>Skills</h2><p class="sub">Percentages show proficiency based on coursework and projects.</p>' + skills +
      '<p><strong>Tools:</strong> ' + esc(lines(s.tools).join(', ')) + '</p>' +
      '<h2>Projects</h2><ul>' + projects + '</ul>' +
      '<h2>Services</h2><p>Website development, software in C / C++, Java and Python, DSA &amp; problem solving, student and business tools, GitHub &amp; Vercel deployment.</p>' +
      '<p class="sub">Available for projects and internships.</p>' +
      '</body></html>';
  }
  var cvBtn = document.getElementById('download-cv');
  if (cvBtn) {
    cvBtn.addEventListener('click', function () {
      var html = buildCvHtml(currentData || FALLBACK);
      var win = window.open('', '_blank');
      if (win) {
        win.document.open();
        win.document.write(html);
        win.document.close();
        win.focus();
        setTimeout(function () { try { win.print(); } catch (e) {} }, 400);
      } else {
        var blob = new Blob([html], { type: 'text/html' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'Chaudhary-Muhammad-Ahmad-CV.html';
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
    });
  }

  document.getElementById('year').textContent = new Date().getFullYear();
})();
