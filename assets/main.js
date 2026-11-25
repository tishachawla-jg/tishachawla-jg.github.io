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
