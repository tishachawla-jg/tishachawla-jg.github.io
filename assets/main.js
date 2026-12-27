/* Theme toggle. The initial theme is set by an inline script in <head>
   so there is no flash of the wrong colours before this file loads. */
(function () {
  var root = document.documentElement;
  var btn = document.querySelector('.tog');
  if (!btn) return;

  function paint() {
    var dark = root.getAttribute('data-theme') === 'dark';
    btn.textContent = dark ? '☼' : '☽';
    btn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  }
  paint();

  btn.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
    paint();
  });
})();

/* Live GitHub star counts.
   Every [data-repo] element ships with a hardcoded number as its text, so the
   page is correct with JS off and merely goes stale. This refreshes it. */
(function () {
  var nodes = document.querySelectorAll('[data-repo]');
  if (!nodes.length || !window.fetch) return;

  nodes.forEach(function (el) {
    fetch('https://api.github.com/repos/' + el.getAttribute('data-repo'))
      .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
      .then(function (d) {
        if (typeof d.stargazers_count === 'number') {
          el.textContent = d.stargazers_count + ' ★';
        }
      })
      .catch(function () { /* rate-limited or offline: keep the static number */ });
  });
})();

/* Live PR status on the Open Source page.
   Each [data-pr="owner/repo#123"] tag ships with a hardcoded status, so the
   page is correct with JS off and merely goes stale. This refreshes it. */
(function () {
  var nodes = document.querySelectorAll('[data-pr]');
  if (!nodes.length || !window.fetch) return;

  nodes.forEach(function (el) {
    var ref = el.getAttribute('data-pr').split('#');
    fetch('https://api.github.com/repos/' + ref[0] + '/pulls/' + ref[1])
      .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
      .then(function (d) {
        el.textContent = d.merged_at ? 'Merged' : (d.state === 'open' ? (d.draft ? 'Draft' : 'Open') : 'Closed');
      })
      .catch(function () { /* rate-limited or offline: keep the static status */ });
  });
})();

/* Live issue status, same idea as PRs: [data-issue="owner/repo#123"]. */
(function () {
  var nodes = document.querySelectorAll('[data-issue]');
  if (!nodes.length || !window.fetch) return;

  nodes.forEach(function (el) {
    var ref = el.getAttribute('data-issue').split('#');
    fetch('https://api.github.com/repos/' + ref[0] + '/issues/' + ref[1])
      .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
      .then(function (d) {
        el.textContent = d.state === 'open' ? 'Open' : (d.state_reason === 'completed' ? 'Resolved' : 'Closed');
      })
      .catch(function () { /* rate-limited or offline: keep the static status */ });
  });
})();

/* Footer year. */
(function () {
  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();

/* Summed star count, e.g. [data-stars="owner/a,owner/b"]. Ships with a static
   number so the page is right with JS off, and merely goes stale. */
(function () {
  var nodes = document.querySelectorAll('[data-stars]');
  if (!nodes.length || !window.fetch) return;

  nodes.forEach(function (el) {
    var repos = el.getAttribute('data-stars').split(',');
    Promise.all(repos.map(function (r) {
      return fetch('https://api.github.com/repos/' + r.trim())
        .then(function (res) { return res.ok ? res.json() : Promise.reject(res.status); })
        .then(function (d) { return d.stargazers_count; });
    })).then(function (counts) {
      var total = counts.reduce(function (a, b) { return a + b; }, 0);
      if (total > 0) el.textContent = String(total);
    }).catch(function () { /* rate-limited or offline: keep the static number */ });
  });
})();

/* Command palette. Keyboard-first navigation, opened with cmd/ctrl-K or "/".
   Every destination here is also a plain link elsewhere on the page, so this
   is an accelerator and never the only way to reach something. */
(function () {
  var wrap = document.getElementById('pal');
  var input = document.getElementById('pal-q');
  var list = document.getElementById('pal-list');
  if (!wrap || !input || !list) return;

  var items = [
    { t: 'Home',                     k: 'Page',    u: '/' },
    { t: 'Talks',                    k: 'Page',    u: '/talks/' },
    { t: 'Research and publications', k: 'Page',   u: '/research/' },
    { t: 'Writing',                  k: 'Page',    u: '/writing/' },
    { t: 'Life',                     k: 'Page',    u: '/life/' },
    { t: 'TokenOps',                 k: 'Project', u: 'https://github.com/theagentplane/tokenops' },
    { t: 'Chronicle',                k: 'Project', u: 'https://github.com/theagentplane/chronicle' },
    { t: 'The Agent Plane',          k: 'Project', u: 'https://github.com/theagentplane' },
    { t: 'Google Scholar',           k: 'Profile', u: 'https://scholar.google.com/citations?user=1RlfxgwAAAAJ&hl=en' },
    { t: 'GitHub',                   k: 'Profile', u: 'https://github.com/tishachawla-jg' },
    { t: 'LinkedIn',                 k: 'Profile', u: 'https://www.linkedin.com/in/tisha-chawla/' },
    { t: 'DEV Community',            k: 'Profile', u: 'https://dev.to/tisha' },
    { t: 'Substack, Off Script',     k: 'Profile', u: 'https://tishachawla.substack.com/' },
    { t: 'YouTube',                  k: 'Profile', u: 'https://www.youtube.com/@tisha_talks_tech' },
    { t: 'Book a time',              k: 'Contact', u: 'https://calendly.com/tishachawla5/tisha-chawla' },
    { t: 'Email me',                 k: 'Contact', u: 'mailto:tishachawla5@gmail.com' },
    { t: 'Toggle theme',             k: 'Action',  a: 'theme' }
  ];

  var shown = items.slice();
  var cur = 0;

  function render() {
    list.innerHTML = '';
    if (!shown.length) {
      var e = document.createElement('li');
      e.className = 'empty';
      e.textContent = 'Nothing matches that.';
      list.appendChild(e);
      return;
    }
    shown.forEach(function (it, i) {
      var li = document.createElement('li');
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', i === cur ? 'true' : 'false');
      li.innerHTML = '<span></span><span class="k"></span>';
      li.firstChild.textContent = it.t;
      li.lastChild.textContent = it.k;
      li.addEventListener('mouseenter', function () { cur = i; paint(); });
      li.addEventListener('click', function () { go(it); });
      list.appendChild(li);
    });
  }

  function paint() {
    var kids = list.querySelectorAll('li[role="option"]');
    for (var i = 0; i < kids.length; i++) {
      kids[i].setAttribute('aria-selected', i === cur ? 'true' : 'false');
    }
    if (kids[cur]) kids[cur].scrollIntoView({ block: 'nearest' });
  }

  function filter(q) {
    q = q.trim().toLowerCase();
    shown = q ? items.filter(function (it) {
      return (it.t + ' ' + it.k).toLowerCase().indexOf(q) > -1;
    }) : items.slice();
    cur = 0;
    render();
  }

  function go(it) {
    close();
    if (it.a === 'theme') {
      var btn = document.querySelector('.tog');
      if (btn) btn.click();
      return;
    }
    window.location.href = it.u;
  }

  function open() {
    wrap.classList.add('open');
    input.value = '';
    filter('');
    input.focus();
  }
  function close() { wrap.classList.remove('open'); }

  document.querySelectorAll('[data-pal]').forEach(function (b) {
    b.addEventListener('click', open);
  });

  document.addEventListener('keydown', function (e) {
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      wrap.classList.contains('open') ? close() : open();
      return;
    }
    if (e.key === '/' && !typing && !wrap.classList.contains('open')) {
      e.preventDefault();
      open();
      return;
    }
    if (!wrap.classList.contains('open')) return;
    if (e.key === 'Escape') { close(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); if (shown.length) { cur = (cur + 1) % shown.length; paint(); } }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (shown.length) { cur = (cur - 1 + shown.length) % shown.length; paint(); } }
    else if (e.key === 'Enter') { e.preventDefault(); if (shown[cur]) go(shown[cur]); }
  });

  input.addEventListener('input', function () { filter(input.value); });
  wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
})();
