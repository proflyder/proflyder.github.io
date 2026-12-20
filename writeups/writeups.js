(function () {
  var root = document.documentElement;
  function apply(lang) {
    root.lang = lang;
    try { localStorage.setItem('lang', lang); } catch (e) {}
    document.title = root.getAttribute('data-title-' + lang);
    var d = document.querySelector('meta[name="description"]');
    if (d) d.setAttribute('content', root.getAttribute('data-desc-' + lang));
    document.querySelectorAll('[data-aria-ru]').forEach(function (n) {
      n.setAttribute('aria-label', n.getAttribute('data-aria-' + lang));
    });
    document.querySelectorAll('[data-lang]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === lang));
    });
  }
  document.querySelectorAll('[data-lang]').forEach(function (b) {
    b.addEventListener('click', function () { apply(b.getAttribute('data-lang')); });
  });
  apply(root.lang === 'en' ? 'en' : 'ru');
})();
