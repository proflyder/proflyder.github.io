(function () {
  var holders = document.querySelectorAll('.bulb-orb');
  if (!holders.length) return;
  var base = document.currentScript.src.replace(/[^/]*$/, '');
  var still = matchMedia('(prefers-reduced-motion: reduce)');
  var assets = null;

  function text(name) {
    return fetch(base + name).then(function (r) {
      if (!r.ok) throw Error(name);
      return r.text();
    });
  }

  function load() {
    if (assets) return assets;
    assets = new Promise(function (done, fail) {
      var s = document.createElement('script');
      s.src = base + 'engine.js';
      s.onload = done;
      s.onerror = fail;
      document.head.appendChild(s);
    }).then(function () {
      return Promise.all([
        WebAssembly.compileStreaming
          ? WebAssembly.compileStreaming(fetch(base + 'bulb.wasm'))
          : fetch(base + 'bulb.wasm').then(function (r) { return r.arrayBuffer(); }).then(WebAssembly.compile),
        text('tide.vert'),
        text('tide.frag')
      ]);
    });
    return assets;
  }

  function start(holder) {
    var canvas = holder.querySelector('canvas');
    var view = null, frame = 0, visible = false, nextStep = 0, lastStep = 0;

    function fallback() {
      holder.classList.remove('live');
      cancelAnimationFrame(frame);
    }

    function size() {
      var px = Math.max(1, Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 2)));
      view.resize(px, px);
    }

    function paint(now) {
      frame = 0;
      if (!view || !visible || document.hidden) return;
      if (view.gl.isContextLost()) return fallback();
      if (!nextStep || now - nextStep > 250) nextStep = now;
      for (var n = 0; nextStep <= now && n < 25; n++) {
        view.step();
        lastStep = now;
        nextStep += 10;
      }
      view.renderLive(Math.max(0, Math.min(1, (now - lastStep) / 10)));
      if (!still.matches) frame = requestAnimationFrame(paint);
    }

    function run() {
      if (!frame && view && visible && !document.hidden) frame = requestAnimationFrame(paint);
    }

    load().then(function (a) {
      view = new Bulb(canvas, a[0], a[1], a[2]);
      Object.assign(view.settings, { glow: 1.08, clarity: 0.43, reflections: 1 });
      size();
      if (still.matches) {
        for (var i = 0; i < 300; i++) view.step();
      }
      holder.classList.add('live');
      run();
    }).catch(fallback);

    new IntersectionObserver(function (entries) {
      visible = entries[entries.length - 1].isIntersecting;
      if (visible) run();
      else { cancelAnimationFrame(frame); frame = 0; }
    }).observe(holder);
    document.addEventListener('visibilitychange', run);
    still.addEventListener('change', run);
    addEventListener('resize', function () { if (view) { size(); run(); } });
  }

  if (!('IntersectionObserver' in window) || !('WebAssembly' in window) || !window.WebGL2RenderingContext) return;
  var watch = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      watch.unobserve(e.target);
      start(e.target);
    });
  }, { rootMargin: '0px' });
  holders.forEach(function (h) { watch.observe(h); });
})();
