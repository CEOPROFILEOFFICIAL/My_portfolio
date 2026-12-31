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

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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
      about_p1: 'I am Chaudhary Muhammad Ahmad, a BCS student at COMSATS University Abbottabad with a CGPA of 3.89. I enjoy understanding how software works under the hood — memory, pointers, algorithms and secure design.',
      about_p2: 'My projects range from a C programming library and a Java DSA simulator to live web apps like the Smart Exam Revision Planner and Musk Presents. Every project below is real, working, and linked to its GitHub repository or live site.',
      fact_degree: 'BCS (BS Computer Science)',
      fact_university: 'COMSATS University Abbottabad',
      fact_focus: 'Systems programming & cybersecurity',
      fact_location: 'Pakistan · Open to remote',
      contact_email: 'muhammadahmad.93152@gmail.com',
      contact_github_url: 'https://github.com/CEOPROFILEOFFICIAL',
      contact_github_label: 'github.com/CEOPROFILEOFFICIAL',
      contact_location: 'Pakistan · Open to remote',
      tools: 'Git\nGitHub\nVercel\nSupabase\nMaven\nSQLite\nGCC'
    },
    skills: [
      { name: 'C / C++', level: 'Core strength', description: 'Systems programming, pointers, memory management and data structures — built from the ground up.' },
      { name: 'Java', level: 'Project-proven', description: 'Object-oriented design and desktop apps, including the DSA Concept Simulator with Java Swing.' },
      { name: 'Python', level: 'Working knowledge', description: 'Scripting, problem solving and automation for everyday tasks.' },
      { name: 'JavaScript', level: 'Project-proven', description: 'Interactive web apps with clean, dependency-free code and localStorage.' },
      { name: 'HTML & CSS', level: 'Project-proven', description: 'Responsive, mobile-first pages that look professional on every screen size.' },
      { name: 'Data Structures & Algorithms', level: 'Core strength', description: 'Sorting, searching, trees, graphs and hashing — visualised step by step in my simulator.' }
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
        status: 'GitHub',
        description: 'An interactive Java desktop studio that brings Data Structures & Algorithms to life — step-by-step visualisations, algorithm races, graph explorers and a challenge arena.',
        tags: ['Java', 'Swing', 'Maven', 'SQLite'],
        github: 'https://github.com/CEOPROFILEOFFICIAL/DSA_CONCEPT_SIMULATOR'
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
        description: 'This portfolio website — a dark, modern one-pager with skills, projects, journey timeline, a contact form and a full admin panel. CGPA 3.89, COMSATS University Abbottabad.',
        tags: ['HTML', 'CSS', 'JavaScript', 'Vercel', 'Supabase'],
        github: 'https://github.com/CEOPROFILEOFFICIAL/My_portfolio',
        live: '/'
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
        language: 'OOP Project',
        status: 'Private repository',
        description: 'A school management system project applying object-oriented design to a real-world problem. The repository is private, so the code is not public.',
        tags: ['Object-Oriented Design', 'Private'],
        privateRepo: true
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
    var ri = 0, ci = 0, deleting = false;
    (function tick() {
      var word = roles[ri] || '';
      if (!deleting) {
        ci++;
        if (ci >= word.length) {
          ci = word.length; deleting = true;
          typedEl.textContent = word.slice(0, ci);
          return void setTimeout(tick, 1700);
        }
      } else {
        ci--;
        if (ci <= 0) { ci = 0; deleting = false; ri = (ri + 1) % roles.length; }
      }
      typedEl.textContent = word.slice(0, ci);
      setTimeout(tick, deleting ? 34 : 62);
    })();
  }

  /* ---------- Rendering ---------- */
  function renderSkills(skills) {
    var grid = document.getElementById('skills-grid');
    grid.innerHTML = skills.map(function (s) {
      var pct = (typeof s.percent === 'number') ? Math.max(0, Math.min(100, s.percent)) : null;
      var bar = pct === null ? '' :
        '<div class="skill-bar"><span data-w="' + pct + '%"></span></div>';
      var label = s.level || (pct === null ? '' : pct + '%');
      return '<div class="skill-card reveal visible">' +
        '<div class="skill-head"><span class="skill-name">' + esc(s.name) + '</span>' +
        '<span class="skill-pct">' + esc(label) + '</span></div>' + bar +
        '<p class="skill-desc">' + esc(s.description) + '</p></div>';
    }).join('');
    requestAnimationFrame(function () {
      grid.querySelectorAll('.skill-bar span').forEach(function (b) {
        b.style.width = b.getAttribute('data-w');
      });
    });
  }

  function renderTools(tools) {
    document.getElementById('tools-row').innerHTML = tools.map(function (t) {
      return '<span class="tool-chip">' + esc(t) + '</span>';
    }).join('');
  }

  function projectButtons(p) {
    var out = '';
    if (p.live) {
      out += '<a class="project-btn project-btn-live" href="' + esc(p.live) + '"' +
        (p.live === '/' ? '' : ' target="_blank" rel="noopener"') + '>Live site ↗</a>';
    }
    if (p.github) {
      out += '<a class="project-btn" href="' + esc(p.github) + '" target="_blank" rel="noopener">GitHub ↗</a>';
    }
    if (!p.live && !p.github && p.link) {
      out += '<a class="project-btn" href="' + esc(p.link) + '" target="_blank" rel="noopener">Open ↗</a>';
    }
    if (p.privateRepo) {
      out += '<span class="project-btn project-btn-private" aria-label="Private repository">🔒 Private repository</span>';
    }
    return out ? '<div class="project-actions">' + out + '</div>' : '';
  }

  function renderProjects(projects) {
    var grid = document.getElementById('projects-grid');
    grid.innerHTML = projects.map(function (p) {
      var tags = Array.isArray(p.tags) ? p.tags : lines(p.tags);
      var img = p.image_url
        ? '<img class="project-img" src="' + esc(p.image_url) + '" alt="' + esc(p.title) + '" loading="lazy">'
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

  function animateCounter(el, target) {
    if (!el) return;
    var start = null;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / 1200, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + '+';
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function applyContent(data) {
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
    var fullName = ((s.hero_title || '') + ' ' + (s.hero_title_accent || '')).trim();
    if (fullName) {
      setText('footer-name', fullName);
      document.title = fullName + ' — BCS Student, COMSATS Abbottabad (CGPA 3.89)';
    }
    if (s.contact_email) {
      document.getElementById('social-email').href = 'mailto:' + s.contact_email;
      document.getElementById('info-email').href = 'mailto:' + s.contact_email;
    }
    if (s.contact_github_url) {
      document.getElementById('social-github').href = s.contact_github_url;
      document.getElementById('info-github').href = s.contact_github_url;
    }
    var r = lines(s.hero_roles);
    if (r.length) roles = r;

    renderSkills(data.skills || []);
    renderTools(lines(s.tools));
    renderProjects(data.projects || []);

    animateCounter(document.getElementById('count-skills'), (data.skills || []).length);
    animateCounter(document.getElementById('count-projects'), (data.projects || []).length);
    animateCounter(document.getElementById('count-tools'), lines(s.tools).length);
    startTyping();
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
    function mergeByTitle(base, extra, key) {
      var seen = {};
      base.forEach(function (item) { seen[String(item[key] || '').toLowerCase()] = true; });
      var out = base.slice();
      (extra || []).forEach(function (item) {
        if (item && item[key] && !seen[String(item[key]).toLowerCase()]) out.push(item);
      });
      return out;
    }
    return {
      settings: settings,
      skills: mergeByTitle(FALLBACK.skills, db.skills, 'name'),
      projects: mergeByTitle(FALLBACK.projects, db.projects, 'title')
    };
  }

  /* Show complete content immediately, then merge database content. */
  applyContent(FALLBACK);
  fetch('/api/content')
    .then(function (res) { return res.json().then(function (d) { return { ok: res.ok, d: d }; }); })
    .then(function (r) { if (r.ok && r.d) applyContent(mergeContent(r.d)); })
    .catch(function () { /* built-in content already on screen */ });

  /* ---------- Navbar ---------- */
  var navbar = document.getElementById('navbar');
  var toggle = document.getElementById('menu-toggle');
  var navLinks = document.getElementById('nav-links');
  function onScroll() { navbar.classList.toggle('scrolled', window.scrollY > 24); }
  window.addEventListener('scroll', onScroll, { passive: true });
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

    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('.reveal').forEach(function (el) { revealObserver.observe(el); });
  } else {
    document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('visible'); });
  }

  /* ---------- Contact form ---------- */
  var form = document.getElementById('contact-form');
  var status = document.getElementById('cf-status');
  var submitBtn = document.getElementById('cf-submit');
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
    submitBtn.textContent = 'Sending…';
    status.textContent = '';
    fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name, email: email, message: message })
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
        submitBtn.disabled = false;
        submitBtn.textContent = 'Send Message';
      });
  });

  document.getElementById('year').textContent = new Date().getFullYear();
})();
