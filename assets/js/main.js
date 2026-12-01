(function () {
  'use strict';

  var USER = 'proflyder';
  var FEATURED = 'monorepo';
  var HIDDEN = [USER + '.github.io'];
  var CACHE_MS = 60 * 60 * 1000;
  var root = document.documentElement;
  var lang = root.lang === 'en' ? 'en' : 'ru';
  var data = { repos: null, mono: null, contrib: [], failed: false };

  function t(key) { return window.I18N[lang][key]; }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ---------- language ---------- */

  function splitSign(node, text) {
    node.textContent = '';
    node.setAttribute('aria-label', text);
    Array.prototype.forEach.call(text, function (ch, i) {
      var s = el('span', 'tube', ch);
      s.setAttribute('aria-hidden', 'true');
      s.style.setProperty('--i', i);
      node.appendChild(s);
    });
  }

  function applyLang(next, first) {
    lang = next;
    root.lang = lang;
    try { localStorage.setItem('lang', lang); } catch (e) {}
    document.title = t('title');
    document.querySelector('meta[name="description"]').setAttribute('content', t('desc'));
    document.querySelectorAll('[data-i18n]').forEach(function (n) {
      var v = t(n.getAttribute('data-i18n'));
      if (v != null) n.textContent = v;
    });
    document.querySelectorAll('[data-i18n-aria]').forEach(function (n) {
      var v = t(n.getAttribute('data-i18n-aria'));
      if (v != null) n.setAttribute('aria-label', v);
    });
    document.querySelectorAll('[data-i18n-split]').forEach(function (n) {
      splitSign(n, t(n.getAttribute('data-i18n-split')));
      if (!first) n.classList.add('lit');
    });
    document.querySelectorAll('[data-lang]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === lang));
    });
    renderStack();
    renderWork();
    renderRepos();
  }

  document.querySelectorAll('[data-lang]').forEach(function (b) {
    b.addEventListener('click', function () {
      var next = b.getAttribute('data-lang');
      if (next !== lang) applyLang(next, false);
    });
  });

  /* ---------- stack ---------- */

  function renderStack() {
    var box = document.getElementById('district');
    box.textContent = '';
    window.STACK.forEach(function (row) {
      var line = el('div', 'street c-' + row.c);
      line.appendChild(el('h3', null, t('groups')[row.g]));
      var ul = el('ul', 'tags');
      (row.tags || t('netTags')).forEach(function (name) { ul.appendChild(el('li', null, name)); });
      line.appendChild(ul);
      box.appendChild(line);
    });
  }

  /* ---------- commercial projects ---------- */

  function renderWork() {
    var apps = document.getElementById('apps'), closed = document.getElementById('closed');
    if (!apps) return;
    apps.textContent = ''; closed.textContent = '';
    window.APPS.forEach(function (a) {
      var li = el('li', 'app');
      var head = el('div', 'app-head');
      head.appendChild(el('h3', null, lang === 'en' && a.nameEn ? a.nameEn : a.name));
      head.appendChild(el('span', 'app-where', a.where));
      li.appendChild(head);
      li.appendChild(el('p', null, a[lang]));
      var links = el('p', 'app-links');
      a.links.forEach(function (l) {
        var link = el('a', null, l[0]);
        link.href = l[1]; link.target = '_blank'; link.rel = 'noopener';
        links.appendChild(link);
      });
      li.appendChild(links);
      apps.appendChild(li);
    });
    window.CLOSED.forEach(function (c) {
      var li = el('li');
      li.appendChild(el('b', null, lang === 'en' && c.nameEn ? c.nameEn : c.name));
      li.appendChild(document.createTextNode(' — ' + c[lang]));
      closed.appendChild(li);
    });
  }

  /* ---------- github ---------- */

  function fmtDate(iso) {
    return new Date(iso).toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function cached(url) {
    var key = 'gh:' + url;
    try {
      var hit = JSON.parse(localStorage.getItem(key) || 'null');
      if (hit && Date.now() - hit.at < CACHE_MS) return Promise.resolve(hit.body);
    } catch (e) {}
    return fetch(url, { headers: { Accept: 'application/vnd.github+json' } }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    }).then(function (body) {
      try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), body: body })); } catch (e) {}
      return body;
    });
  }

  function repoRow(r, extra) {
    var li = el('li', 'shop');
    var a = el('a', 'shop-name', r.name);
    a.href = r.html_url; a.target = '_blank'; a.rel = 'noopener';
    var head = el('div', 'shop-head');
    head.appendChild(a);
    if (r.fork) head.appendChild(el('span', 'badge', t('repos.fork')));
    li.appendChild(head);
    if (r.description) li.appendChild(el('p', null, r.description));
    var meta = el('p', 'shop-meta');
    if (r.language) meta.appendChild(el('span', 'lang-dot', r.language));
    if (r.stargazers_count) meta.appendChild(el('span', null, '★ ' + r.stargazers_count));
    if (extra) meta.appendChild(el('span', null, extra));
    else meta.appendChild(el('span', null, t('repos.updated') + ' ' + fmtDate(r.pushed_at)));
    li.appendChild(meta);
    return li;
  }

  function renderRepos() {
    var list = document.getElementById('repo-list');
    var stats = document.getElementById('mono-stats');
    list.textContent = '';
    if (data.mono) {
      stats.textContent = [data.mono.language, data.mono.stargazers_count ? '★ ' + data.mono.stargazers_count + ' ' + t('mono.stars') : '',
        t('mono.updated') + ' ' + fmtDate(data.mono.pushed_at)].filter(Boolean).join('  ·  ');
    }
    if (data.failed) {
      var err = el('li', 'state');
      var link = el('a', null, t('repos.error'));
      link.href = 'https://github.com/' + USER; link.target = '_blank'; link.rel = 'noopener';
      err.appendChild(link);
      list.appendChild(err);
    } else if (!data.repos) {
      list.appendChild(el('li', 'state loading', t('repos.loading')));
    } else if (!data.repos.length) {
      list.appendChild(el('li', 'state', t('repos.empty')));
    } else {
      data.repos.forEach(function (r) { list.appendChild(repoRow(r)); });
    }
    var box = document.getElementById('contrib');
    var cl = document.getElementById('contrib-list');
    cl.textContent = '';
    box.hidden = !data.contrib.length;
    data.contrib.forEach(function (c) {
      cl.appendChild(repoRow({ name: c.repo, html_url: c.url, description: c.title }, fmtDate(c.at)));
    });
  }

  function loadGitHub() {
    cached('https://api.github.com/users/' + USER + '/repos?per_page=100&sort=pushed').then(function (repos) {
      data.mono = repos.filter(function (r) { return r.name === FEATURED; })[0] || null;
      data.repos = repos.filter(function (r) {
        return r.name !== FEATURED && HIDDEN.indexOf(r.name) < 0 && !r.archived;
      });
      renderRepos();
    }).catch(function () { data.failed = true; renderRepos(); });

    // Contributions: merged or opened PRs into repositories owned by someone else.
    cached('https://api.github.com/users/' + USER + '/events/public?per_page=100').then(function (events) {
      var seen = {};
      data.contrib = events.filter(function (e) {
        return e.type === 'PullRequestEvent' && e.repo.name.split('/')[0].toLowerCase() !== USER;
      }).map(function (e) {
        var pr = e.payload.pull_request || {};
        return { repo: e.repo.name, url: pr.html_url || 'https://github.com/' + e.repo.name, title: pr.title || '', at: e.created_at };
      }).filter(function (c) {
        if (seen[c.url]) return false;
        seen[c.url] = true;
        return true;
      }).slice(0, 8);
      renderRepos();
    }).catch(function () {});
  }

  /* ---------- misc ---------- */

  var mail = document.getElementById('mail');
  var addr = mail.getAttribute('data-u') + '@' + mail.getAttribute('data-d');
  mail.href = 'mailto:' + addr;
  mail.querySelector('span').textContent = addr;

  document.getElementById('year').textContent = new Date().getFullYear();

  applyLang(lang, true);
  requestAnimationFrame(function () {
    document.querySelectorAll('.sign').forEach(function (n) { n.classList.add('lit'); });
  });
  loadGitHub();

  var bar = document.querySelector('.bar');
  function onScroll() { bar.classList.toggle('solid', window.scrollY > window.innerHeight * 0.6); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // The contact sign switches on when it scrolls into view.
  var contactSign = document.getElementById('contact-h');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e, obs) {
      if (e[0].isIntersecting) { contactSign.classList.add('on'); obs.disconnect(); }
    }, { threshold: 0.6 }).observe(contactSign);
  } else {
    contactSign.classList.add('on');
  }
})();
