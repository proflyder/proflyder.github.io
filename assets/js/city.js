/* Hero backdrop: night skyline low on the screen, text floats in the sky above it. */
(function () {
  'use strict';

  var hero = document.querySelector('.hero');
  var canvas = document.querySelector('.city');
  if (!hero || !canvas || !canvas.getContext) return;

  hero.setAttribute('data-variant', 'sky');

  var ctx = canvas.getContext('2d');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var W = 0, H = 0, DPR = 1, street = 0, water = 0;
  var sky = null, front = [], drops = [], plane = null, tower = null, cars = [], beams = [], blimp = null, lanes = [], walkers = [];
  var running = false, visible = true, raf = 0, last = 0;

  var top0 = 0;
  var NEON = ['#ff3ea5', '#2de2e6', '#ffb347', '#b6ff3b'];
  var WINDOW = ['rgba(255,179,71,', 'rgba(45,226,230,', 'rgba(255,62,165,', 'rgba(236,230,255,'];

  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /* ---------- skyline ---------- */

  function paintSkyline(g, r) {
    var mobile = W < 700;
    street = H * (mobile ? 0.88 : 0.84);
    var top = H * (mobile ? 0.25 : 0.23); // tallest front building height
    top0 = top;

    var grad = g.createLinearGradient(0, 0, 0, street);
    grad.addColorStop(0, '#060418');
    grad.addColorStop(0.45, '#160a36');
    grad.addColorStop(0.8, '#3d1052');
    grad.addColorStop(1, '#6a1a5e');
    g.fillStyle = grad; g.fillRect(0, 0, W, street);

    // Stars, only high up.
    for (var i = 0; i < 90; i++) {
      g.fillStyle = 'rgba(236,230,255,' + (0.15 + r() * 0.45) + ')';
      var s = r() < 0.9 ? 1 : 1.6;
      g.fillRect(r() * W, r() * street * 0.45, s, s);
    }

    // Low clouds lit from below by the city.
    for (var c = 0; c < 9; c++) {
      var cx = r() * W, cy = street - top * (0.9 + r() * 1.3), rw = W * (0.18 + r() * 0.3), rh = 18 + r() * 40;
      g.save();
      g.translate(cx, cy); g.scale(1, rh / rw);
      var cg = g.createRadialGradient(0, 0, 0, 0, 0, rw);
      var col = r() < 0.6 ? '255,62,165' : '120,70,255';
      cg.addColorStop(0, 'rgba(' + col + ',0.16)');
      cg.addColorStop(1, 'rgba(' + col + ',0)');
      g.fillStyle = cg; g.fillRect(-rw, -rw, rw * 2, rw * 2);
      g.restore();
    }

    // Glow band on the horizon.
    var haze = g.createLinearGradient(0, street - top * 1.4, 0, street);
    haze.addColorStop(0, 'rgba(255,62,165,0)');
    haze.addColorStop(1, 'rgba(255,62,165,0.35)');
    g.fillStyle = haze; g.fillRect(0, street - top * 1.4, W, top * 1.4);

    paintFarCity(g, r, top);

    front = [];
    var cx0 = W / 2;
    [0.5, 0.75, 1].forEach(function (depth) {
      // Lay out the row first, then draw from the screen edges toward the centre so
      // nearer-to-centre blocks hide the side faces of their outer neighbours.
      var row = [], x = -30;
      while (x < W + 30) {
        // Mix of silhouettes: slim towers, mid-rise blocks, low wide halls.
        var kind = r(), w, hk;
        if (kind < 0.2) { w = 26 + r() * 30; hk = 0.85 + r() * 0.4; }
        else if (kind < 0.7) { w = 40 + r() * 55; hk = 0.45 + r() * 0.45; }
        else { w = 70 + r() * 70; hk = 0.22 + r() * 0.25; }
        w *= 0.55 + depth * 0.5;
        // Keep the area under the text column low on wide screens.
        if (W >= 700 && x + w / 2 < W * 0.42) hk = Math.min(hk, 0.72);
        row.push({ x: x, w: w, h: top * depth * hk, seed: r() });
        x += w + (r() < 0.55 ? 6 + r() * w * 0.3 : 0);
      }
      row.sort(function (a, b) { return Math.abs(b.x + b.w / 2 - cx0) - Math.abs(a.x + a.w / 2 - cx0); });
      row.forEach(function (b) { drawBlock(g, r, b, depth); });
      if (depth < 1) { g.fillStyle = 'rgba(40,14,70,' + (0.4 * (1 - depth)) + ')'; g.fillRect(0, 0, W, street); }
    });

    // Landmark tower with a holographic billboard, right of the text column.
    var tw = mobile ? 74 : 116, th = top * (mobile ? 1.12 : 1.6);
    var tx = Math.round(W * (mobile ? 0.7 : 0.74)), ty = street - th;
    var tsw = tw * 0.22;
    // Left face (tower sits right of centre).
    g.fillStyle = '#0b0720';
    g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx - tsw, ty + tsw * 0.3); g.lineTo(tx - tsw, street); g.lineTo(tx, street); g.closePath(); g.fill();
    for (var sy = ty + 18; sy < street - 8; sy += 10) {
      if (r() < 0.4) { g.fillStyle = 'rgba(45,226,230,' + (0.12 + r() * 0.2) + ')'; g.fillRect(tx - tsw * 0.7, sy, 2, 4); }
    }
    g.fillStyle = '#150d33';
    g.fillRect(tx, ty, tw, th);
    g.fillRect(tx + tw * 0.2, ty - 14, tw * 0.6, 14);
    g.fillRect(tx + tw / 2 - 1.5, ty - 14 - th * 0.22, 3, th * 0.22);
    shadeFacade(g, tx, ty, tw, th, 1);
    g.fillStyle = 'rgba(45,226,230,0.55)';
    g.fillRect(tx, ty, 1.5, th); g.fillRect(tx + tw - 1.5, ty, 1.5, th);
    var bw = tw - 14, bh = Math.round(bw * 0.62);
    tower = { bx: tx + 7, by: ty + 12, bw: bw, bh: bh, sx: tx + tw / 2, sy: ty - 14 - th * 0.22 };
    for (var ty2 = tower.by + bh + 12; ty2 < street - 10; ty2 += 10) {
      for (var tx2 = tx + 7; tx2 < tx + tw - 8; tx2 += 8) {
        if (r() < 0.45) { g.fillStyle = WINDOW[r() < 0.6 ? 1 : 3] + (0.2 + r() * 0.5) + ')'; g.fillRect(tx2, ty2, 4, 5); }
      }
    }
    // Spill of the billboard onto the tower.
    spill(g, tx, ty, tw, th, tower.bx + bw / 2, tower.by + bh / 2, bw, '45,226,230', 0.16);

    paintQuay(g, r, mobile);

    paintStreet(g);
  }

  // Distant city: taller, thinner, paler blocks dissolving into the horizon haze.
  function paintFarCity(g, r, top) {
    [
      { k: 0, fill: [70, 34, 104], win: 0.18, hMin: 0.7, hMax: 1.55, wMin: 10, wMax: 30 },
      { k: 1, fill: [48, 22, 82], win: 0.28, hMin: 0.5, hMax: 1.25, wMin: 14, wMax: 42 }
    ].forEach(function (L) {
      var x = -10;
      g.fillStyle = 'rgb(' + L.fill.join(',') + ')';
      while (x < W + 10) {
        var w = L.wMin + r() * (L.wMax - L.wMin);
        var h = top * (L.hMin + Math.pow(r(), 1.6) * (L.hMax - L.hMin));
        var y0 = street - h;
        g.fillStyle = 'rgb(' + L.fill.join(',') + ')';
        g.fillRect(x, y0, w, h);
        // Occasional spire or setback crown on the tall ones.
        if (h > top * 1.1 && r() < 0.5) {
          g.fillRect(x + w * 0.3, y0 - 10, w * 0.4, 10);
          g.fillRect(x + w / 2 - 0.5, y0 - 10 - h * 0.15, 1, h * 0.15);
          g.fillStyle = 'rgba(255,60,90,0.8)'; g.fillRect(x + w / 2 - 1, y0 - 11 - h * 0.15, 2, 2);
        }
        // Sparse tiny lights.
        for (var wy = y0 + 4; wy < street - 3; wy += 5) {
          for (var wx = x + 2; wx < x + w - 2; wx += 4) {
            if (r() < L.win * 0.35) {
              g.fillStyle = WINDOW[(r() * 4) | 0] + (0.25 + r() * 0.35) + ')';
              g.fillRect(wx, wy, 1.5, 1.5);
            }
          }
        }
        x += w + (r() < 0.4 ? r() * 8 : 0);
      }
      // Haze between distant layers, stronger near the horizon.
      var fog = g.createLinearGradient(0, street - top * 2, 0, street);
      fog.addColorStop(0, 'rgba(60,18,80,0)');
      fog.addColorStop(0.35, 'rgba(70,20,90,' + (0.22 - L.k * 0.07) + ')');
      fog.addColorStop(1, 'rgba(160,40,120,' + (0.35 - L.k * 0.1) + ')');
      g.fillStyle = fog; g.fillRect(0, street - top * 2, W, top * 2);
    });
  }

  // Roof silhouettes, so the skyline is not a row of boxes.
  function drawRoof(g, r, x, y0, w, h, depth, tint) {
    var rim = 'rgba(255,150,230,' + (0.25 * depth).toFixed(2) + ')';
    var body = wallColor(depth, 1, tint);
    var q = r();
    g.fillStyle = body;
    if (h > top0 * 0.55 * depth && q < 0.25) {
      // Setbacks: two or three narrowing tiers.
      var tiers = 2 + ((r() * 2) | 0), cw = w, yy = y0;
      for (var i = 0; i < tiers; i++) {
        cw *= 0.62 + r() * 0.15; var th = 6 + r() * 12;
        yy -= th;
        g.fillStyle = body; g.fillRect(x + (w - cw) / 2, yy, cw, th);
        g.fillStyle = rim; g.fillRect(x + (w - cw) / 2, yy, cw, 1);
        for (var wx = x + (w - cw) / 2 + 3; wx < x + (w + cw) / 2 - 4; wx += 6) {
          if (r() < 0.35) { g.fillStyle = WINDOW[(r() * 4) | 0] + (0.3 * depth) + ')'; g.fillRect(wx, yy + 3, 2, 3); }
        }
      }
    } else if (h > top0 * 0.6 * depth && q < 0.4) {
      // Pointed crown with a needle.
      var ph = Math.min(w * 0.9, 30);
      g.beginPath(); g.moveTo(x, y0); g.lineTo(x + w / 2, y0 - ph); g.lineTo(x + w, y0); g.closePath(); g.fill();
      g.strokeStyle = rim; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x, y0); g.lineTo(x + w / 2, y0 - ph); g.stroke();
      g.fillStyle = body; g.fillRect(x + w / 2 - 0.75, y0 - ph - 18, 1.5, 18);
      g.fillStyle = 'rgba(255,60,90,0.9)'; g.fillRect(x + w / 2 - 1, y0 - ph - 19, 2, 2);
    } else if (q < 0.52) {
      // Slanted roof, rising to one side.
      var sh = Math.min(w * 0.35, 20), left = r() < 0.5;
      g.beginPath(); g.moveTo(x, y0); g.lineTo(x + w, y0);
      if (left) { g.lineTo(x + w, y0); g.lineTo(x, y0 - sh); } else { g.lineTo(x + w, y0 - sh); }
      g.closePath(); g.fill();
      g.strokeStyle = rim; g.lineWidth = 1;
      g.beginPath(); if (left) { g.moveTo(x, y0 - sh); g.lineTo(x + w, y0); } else { g.moveTo(x, y0); g.lineTo(x + w, y0 - sh); } g.stroke();
    } else if (q < 0.6 && w < 70) {
      // Dome.
      g.beginPath(); g.ellipse(x + w / 2, y0, w * 0.42, Math.min(w * 0.3, 16), 0, Math.PI, 0); g.fill();
      g.strokeStyle = rim; g.lineWidth = 1;
      g.beginPath(); g.ellipse(x + w / 2, y0, w * 0.42, Math.min(w * 0.3, 16), 0, Math.PI * 1.1, Math.PI * 1.6); g.stroke();
    } else if (q < 0.7 && w > 45) {
      // Rooftop billboard on a scaffold.
      var fw = w * (0.5 + r() * 0.3), fh = 9 + r() * 6, fx = x + (w - fw) / 2, fy = y0 - fh - 6;
      g.fillStyle = 'rgba(20,12,44,0.95)';
      g.fillRect(fx + 3, fy + fh, 1, 6); g.fillRect(fx + fw - 4, fy + fh, 1, 6); g.fillRect(fx + fw / 2, fy + fh, 1, 6);
      var c = NEON[(r() * 4) | 0];
      g.fillStyle = '#0c0724'; g.fillRect(fx, fy, fw, fh);
      g.fillStyle = hexA(c, 0.35 * depth); g.fillRect(fx + 1, fy + 1, fw - 2, fh - 2);
      g.fillStyle = hexA(c, 0.9 * depth);
      for (var k = 0; k < 3; k++) g.fillRect(fx + 3 + k * fw * 0.28, fy + fh / 2 - 1, fw * 0.18, 2);
    } else {
      g.fillStyle = rim; g.fillRect(x, y0, w, 1);
    }
  }

  // Facade materials: hue tints applied to the base wall colour.
  var TINTS = [[1, 0.65, 1], [0.78, 0.74, 1.3], [1.2, 0.6, 0.88], [0.68, 0.86, 1.08], [1.05, 0.82, 0.92], [0.9, 0.62, 1.15]];

  function wallColor(depth, k, tint) {
    tint = tint || TINTS[0];
    var base = (12 + depth * 10) * k;
    return 'rgb(' + Math.round(base * tint[0]) + ',' + Math.round(base * tint[1]) + ',' + Math.round((base + 26 * k) * tint[2] * 0.85) + ')';
  }

  // Window systems. Each returns its windows; lit ones get drawn by the caller.
  var STYLES = {
    grid:   { px: 9,  py: 12, ww: 4, wh: 6,  p: 0.42 },
    wide:   { px: 12, py: 13, ww: 7, wh: 7,  p: 0.38 },
    slits:  { px: 6,  py: 15, ww: 2, wh: 10, p: 0.5 },
    small:  { px: 7,  py: 9,  ww: 3, wh: 4,  p: 0.45 },
    sparse: { px: 16, py: 16, ww: 8, wh: 9,  p: 0.3 }
  };

  // Street glow from below and a rim of sky light on the cornice.
  function shadeFacade(g, x, y, w, h, depth) {
    var lg = g.createLinearGradient(0, y, 0, y + h);
    lg.addColorStop(0, 'rgba(255,62,165,0)');
    lg.addColorStop(1, 'rgba(255,62,165,' + (0.1 * depth) + ')');
    g.fillStyle = lg; g.fillRect(x, y, w, h);
    g.fillStyle = 'rgba(255,150,230,' + (0.28 * depth) + ')';
    g.fillRect(x, y, w, 1);
  }

  // Coloured light cast by a sign onto the wall it hangs on, clipped to that wall.
  function spill(g, x, y, w, h, sx, sy, rad, rgb, a) {
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    var rg = g.createRadialGradient(sx, sy, 0, sx, sy, rad);
    rg.addColorStop(0, 'rgba(' + rgb + ',' + a + ')');
    rg.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = rg; g.fillRect(sx - rad, sy - rad, rad * 2, rad * 2);
    g.restore();
  }

  function rgbOf(hex) {
    var n = parseInt(hex.slice(1), 16);
    return (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255);
  }

  function drawBlock(g, r, b, depth) {
    var x = b.x, w = b.w, h = b.h, y0 = street - h;
    var centre = x + w / 2, toRight = centre < W / 2;
    var sw = Math.min(w * 0.22, 6 + Math.abs(centre - W / 2) / W * 40) * depth;

    // Side face toward the vanishing point, darker, receding to the horizon.
    var ex = toRight ? x + w : x, fx = toRight ? ex + sw : ex - sw;
    g.fillStyle = wallColor(depth, 0.62, TINTS[(b.seed * 97 | 0) % TINTS.length]);
    g.beginPath(); g.moveTo(ex, y0); g.lineTo(fx, y0 + sw * 0.35); g.lineTo(fx, street); g.lineTo(ex, street); g.closePath(); g.fill();
    for (var sy = y0 + 10; sy < street - 6; sy += 12) {
      if (r() < 0.25 * depth) { g.fillStyle = WINDOW[(r() * 4) | 0] + (0.12 + r() * 0.2) * depth + ')'; g.fillRect(Math.min(ex, fx) + sw * 0.35, sy, Math.max(1, sw * 0.3), 5); }
    }

    // Facade.
    var tint = TINTS[(b.seed * 97 | 0) % TINTS.length];
    g.fillStyle = wallColor(depth, 1, tint);
    g.fillRect(x, y0, w, h);
    drawRoof(g, r, x, y0, w, h, depth, tint);

    // Rooftop clutter.
    g.fillStyle = wallColor(depth, 0.85, tint);
    if (r() < 0.25) g.fillRect(x + w / 2, y0 - 8 - r() * 22, 2, 30);
    if (depth > 0.6 && r() < 0.4) { var tw2 = 8 + r() * 8, tx2 = x + 4 + r() * (w - tw2 - 8); g.fillRect(tx2, y0 - 12, tw2, 9); g.fillRect(tx2 + 1, y0 - 3, 1, 3); g.fillRect(tx2 + tw2 - 2, y0 - 3, 1, 3); }
    if (depth > 0.6 && r() < 0.4) g.fillRect(x + 4 + r() * (w - 16), y0 - 5, 8 + r() * 6, 5);

    var shop = depth > 0.6 && h > 40;
    var usable = h - 8 - (shop ? 16 : 0);
    var pick = r(), mode;
    if (pick < 0.16) mode = 'ribbon';
    else if (pick < 0.3) mode = 'curtain';
    else mode = ['grid', 'grid', 'wide', 'slits', 'small', 'sparse'][(r() * 6) | 0];
    var warmth = r(); // some buildings lean warm, some cold
    function winColor() {
      var q = r();
      if (q < 0.25 + warmth * 0.5) return WINDOW[0];
      return WINDOW[1 + ((r() * 3) | 0)];
    }
    function lit(wx, wy, ww, wh, chance) {
      if (r() >= chance) return;
      var win = { x: wx, y: wy, w: ww, h: wh, c: winColor(), a: (0.35 + r() * 0.6) * (0.4 + depth * 0.6) };
      if (depth === 1 && r() < 0.08) { win.f = true; front.push(win); return; }
      g.fillStyle = win.c + win.a + ')';
      g.fillRect(wx, wy, ww, wh);
    }

    if (mode === 'ribbon') {
      // Continuous strip windows per floor, split by thin mullions.
      for (var fy = y0 + 7; fy < y0 + usable; fy += 10) {
        var on = r() < 0.55, col = winColor(), a = (0.25 + r() * 0.4) * (0.4 + depth * 0.6);
        g.fillStyle = on ? col + a + ')' : 'rgba(5,3,18,0.5)';
        g.fillRect(x + 3, fy, w - 6, 4);
        g.fillStyle = wallColor(depth, 1, tint);
        for (var mx = x + 3 + 6 + r() * 4; mx < x + w - 4; mx += 8 + r() * 6) g.fillRect(mx, fy, 1, 4);
      }
    } else if (mode === 'curtain') {
      // Glass curtain wall: lighter panel grid, a few big lit bays.
      g.fillStyle = 'rgba(120,140,255,' + (0.07 * depth) + ')'; g.fillRect(x + 2, y0 + 3, w - 4, usable);
      g.fillStyle = 'rgba(180,190,255,' + (0.12 * depth) + ')';
      for (var gx = x + 2; gx < x + w - 2; gx += 6) g.fillRect(gx, y0 + 3, 0.6, usable);
      for (var gy = y0 + 3; gy < y0 + 3 + usable; gy += 8) g.fillRect(x + 2, gy, w - 4, 0.6);
      for (var by = y0 + 4; by < y0 + usable - 6; by += 8) {
        for (var bx = x + 3; bx < x + w - 8; bx += 12) lit(bx, by, 11, 6.5, 0.18);
      }
    } else {
      var st = STYLES[mode];
      var cols = Math.max(1, Math.floor((w - 6) / st.px)), rows = Math.floor(usable / st.py);
      var ox = x + (w - (cols - 1) * st.px - st.ww) / 2;
      var pil = r() < 0.3; // pilasters: darker vertical piers every few columns
      for (var cy2 = 0; cy2 < rows; cy2++) for (var cx2 = 0; cx2 < cols; cx2++) {
        lit(ox + cx2 * st.px, y0 + 8 + cy2 * st.py, st.ww, st.wh, st.p * (0.7 + depth * 0.35));
      }
      if (pil) {
        g.fillStyle = 'rgba(0,0,0,0.25)';
        for (var pc = 3; pc < cols; pc += 3) g.fillRect(ox + pc * st.px - (st.px - st.ww) / 2 - 1, y0 + 4, 2, usable);
      }
    }
    shadeFacade(g, x, y0, w, h, depth);
    if (shop) drawShopfront(g, r, x, w, depth);

    if (depth !== 1 || w < 45 || b.seed > 0.55) return;
    var c = NEON[(r() * 4) | 0], rgb = rgbOf(c);
    if (r() < 0.5) {
      // Blade sign on a bracket, sticking out of the outer edge of the facade.
      var len = Math.min(86, h * 0.55), side = toRight ? x + 3 : x + w - 12, sy0 = y0 + 12 + r() * Math.max(0, h * 0.2);
      spill(g, x, y0, w, h, side + 4, sy0 + len / 2, len * 0.8, rgb, 0.2);
      g.fillStyle = '#06041a';
      g.fillRect(side + (toRight ? 7 : -3), sy0 + 6, 5, 2); g.fillRect(side + (toRight ? 7 : -3), sy0 + len - 8, 5, 2);
      g.fillStyle = '#0a0624'; g.fillRect(side, sy0, 9, len);
      g.strokeStyle = 'rgba(' + rgb + ',0.35)'; g.lineWidth = 1; g.strokeRect(side + 0.5, sy0 + 0.5, 8, len - 1);
      g.shadowColor = c; g.shadowBlur = 12; g.fillStyle = c;
      g.fillRect(side + 3.5, sy0 + 4, 2, len - 8);
      g.shadowBlur = 0;
    } else {
      // Tube along the cornice, lighting the top floors.
      var sx0 = x + 4, sx1 = x + w - 4;
      g.save(); g.beginPath(); g.rect(x, y0, w, h); g.clip();
      var lg = g.createLinearGradient(0, y0, 0, y0 + 36);
      lg.addColorStop(0, 'rgba(' + rgb + ',0.22)'); lg.addColorStop(1, 'rgba(' + rgb + ',0)');
      g.fillStyle = lg; g.fillRect(x, y0, w, 36);
      g.restore();
      g.fillStyle = '#0a0624'; g.fillRect(sx0 - 1, y0 + 2, sx1 - sx0 + 2, 6);
      g.shadowColor = c; g.shadowBlur = 12; g.fillStyle = c;
      g.fillRect(sx0, y0 + 4, sx1 - sx0, 2);
      g.shadowBlur = 0;
    }
  }

  // Embankment between the city and the water: stone edge, railing, lamps.
  function paintQuay(g, r, mobile) {
    var qh = mobile ? 12 : 16;
    water = street + qh;
    // Walkway and the stone face of the quay.
    g.fillStyle = '#1a1036'; g.fillRect(0, street - 3, W, 3);
    var face = g.createLinearGradient(0, street, 0, water);
    face.addColorStop(0, '#1d1240'); face.addColorStop(1, '#0d0826');
    g.fillStyle = face; g.fillRect(0, street, W, qh);
    g.fillStyle = 'rgba(255,150,230,0.35)'; g.fillRect(0, street, W, 1);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    for (var bx = (r() * 30) | 0; bx < W; bx += 30) g.fillRect(bx, street + 2, 1, qh - 2);
    paintPromenade(g, r, mobile);

    // Railing.
    g.fillStyle = 'rgba(170,150,230,0.4)'; g.fillRect(0, street - 9, W, 1);
    g.fillStyle = 'rgba(170,150,230,0.25)';
    for (var px = 4; px < W; px += 12) g.fillRect(px, street - 9, 1, 6);
    // Lamps with warm pools of light.
    var step = mobile ? 90 : 120, lamps = [];
    for (var lx = 30 + r() * 40; lx < W; lx += step) {
      lamps.push(lx);
      g.save(); g.globalCompositeOperation = 'lighter';
      var rg = g.createRadialGradient(lx, street - 22, 0, lx, street - 22, 14);
      rg.addColorStop(0, 'rgba(255,179,71,0.4)'); rg.addColorStop(1, 'rgba(255,179,71,0)');
      g.fillStyle = rg; g.fillRect(lx - 14, street - 36, 28, 28);
      var pool = g.createRadialGradient(lx, street - 2, 0, lx, street - 2, 18);
      pool.addColorStop(0, 'rgba(255,179,71,0.22)'); pool.addColorStop(1, 'rgba(255,179,71,0)');
      g.fillStyle = pool; g.fillRect(lx - 18, street - 8, 36, 10);
      g.restore();
      g.fillStyle = '#2a1d4f'; g.fillRect(lx - 0.75, street - 22, 1.5, 20);
      g.fillStyle = '#ffd08a'; g.shadowColor = '#ffb347'; g.shadowBlur = 8;
      g.fillRect(lx - 2.5, street - 24, 5, 2.5); g.shadowBlur = 0;
    }
    // String lights sagging between some of the lamps.
    for (var li = 0; li + 1 < lamps.length; li++) {
      if (r() < 0.45) continue;
      var a0 = lamps[li], a1 = lamps[li + 1], sag = 7 + r() * 5;
      g.strokeStyle = 'rgba(120,100,170,0.35)'; g.lineWidth = 0.75;
      g.beginPath(); g.moveTo(a0, street - 21); g.quadraticCurveTo((a0 + a1) / 2, street - 21 + sag * 2, a1, street - 21); g.stroke();
      for (var k = 1; k < 12; k++) {
        var t = k / 12, bx2 = a0 + (a1 - a0) * t, by2 = street - 21 + sag * 4 * t * (1 - t);
        g.fillStyle = NEON[k % 4];
        g.fillRect(bx2 - 0.75, by2, 1.5, 1.5);
      }
    }
  }

  // Life on the promenade: kiosks, vending machines, benches, small trees.
  function paintPromenade(g, r, mobile) {
    var x = 10 + r() * 40, base = street - 3;
    while (x < W - 20) {
      var pick = r();
      if (pick < 0.22) {
        // Food kiosk: lit counter, coloured awning, a glow on the pavement.
        var kw = 22 + r() * 10, c = NEON[(r() * 4) | 0];
        g.fillStyle = '#140c30'; g.fillRect(x, base - 14, kw, 14);
        g.fillStyle = 'rgba(255,214,150,0.75)'; g.fillRect(x + 2, base - 11, kw - 4, 5);
        g.fillStyle = c; g.fillRect(x - 2, base - 16, kw + 4, 2);
        g.fillStyle = hexA(c, 0.18); g.fillRect(x - 6, base - 1, kw + 12, 2);
        x += kw + 14 + r() * 30;
      } else if (pick < 0.42) {
        // Vending machines.
        var n = 1 + ((r() * 3) | 0);
        for (var i = 0; i < n; i++) {
          var vc = r() < 0.5 ? '45,226,230' : '236,230,255';
          g.fillStyle = '#0e0828'; g.fillRect(x + i * 6, base - 11, 5, 11);
          g.fillStyle = 'rgba(' + vc + ',0.7)'; g.fillRect(x + i * 6 + 1, base - 10, 3, 6);
        }
        x += n * 6 + 16 + r() * 30;
      } else if (pick < 0.62) {
        // Small tree with a rim of neon light.
        var tr = 5 + r() * 3;
        g.fillStyle = '#0b0620'; g.fillRect(x + tr - 0.5, base - 6, 1.5, 6);
        g.beginPath(); g.arc(x + tr, base - 6 - tr, tr, 0, Math.PI * 2); g.fill();
        g.strokeStyle = 'rgba(255,62,165,0.35)'; g.lineWidth = 1;
        g.beginPath(); g.arc(x + tr, base - 6 - tr, tr, Math.PI * 1.05, Math.PI * 1.75); g.stroke();
        x += tr * 2 + 12 + r() * 26;
      } else if (pick < 0.75) {
        // Bench.
        g.fillStyle = '#20163f'; g.fillRect(x, base - 3, 10, 1.5); g.fillRect(x, base - 6, 10, 1);
        g.fillRect(x + 1, base - 3, 1, 3); g.fillRect(x + 8, base - 3, 1, 3);
        x += 10 + 14 + r() * 30;
      } else {
        x += 20 + r() * 40;
      }
    }
  }

  // Lit shop windows along the ground floor, sometimes under a neon awning.
  function drawShopfront(g, r, x, w, depth) {
    var y = street - 13, hgt = 10, sx = x + 3;
    g.fillStyle = 'rgba(6,4,20,0.6)'; g.fillRect(x, y - 2, w, hgt + 2);
    while (sx < x + w - 6) {
      var seg = Math.min(10 + r() * 16, x + w - 3 - sx);
      if (r() < 0.75) {
        var warm = r() < 0.5;
        var col = warm ? '255,200,140' : rgbOf(NEON[(r() * 4) | 0]);
        g.fillStyle = 'rgba(' + col + ',' + ((0.3 + r() * 0.35) * depth).toFixed(2) + ')';
        g.fillRect(sx, y, seg - 1.5, hgt);
        g.fillStyle = 'rgba(255,255,255,' + (0.18 * depth).toFixed(2) + ')';
        g.fillRect(sx, y, seg - 1.5, 1);
        if (r() < 0.35) {
          var ac = NEON[(r() * 4) | 0];
          g.fillStyle = ac; g.fillRect(sx - 1, y - 3, seg + 0.5, 1.5);
        }
      } else {
        g.fillStyle = 'rgba(30,20,60,0.9)'; g.fillRect(sx + seg / 2 - 2, y + 2, 4, hgt - 2);
      }
      sx += seg;
    }
  }

  function paintStreet(g) {
    g.fillStyle = '#0c0824';
    g.fillRect(0, water, W, H - water);
    if (gl) return; // the live shader draws the reflection
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 0.35;
    var band = 4 * DPR, s0 = Math.round(water * DPR), depth = H * DPR - s0;
    for (var y = 0; y < depth; y += band) {
      var wobble = Math.sin(y * 0.11) * 4 * DPR;
      g.drawImage(g.canvas, 0, s0 - y - band, g.canvas.width, band, wobble, s0 + y, g.canvas.width, band);
    }
    g.restore();
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    var fade = g.createLinearGradient(0, water, 0, H);
    fade.addColorStop(0, 'rgba(12,8,36,0.1)');
    fade.addColorStop(1, 'rgba(12,8,36,0.95)');
    g.fillStyle = fade; g.fillRect(0, water, W, H - water);
  }

  function hexA(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a.toFixed(3) + ')';
  }

  var WORDS = ['Kotlin', 'Rust', 'K8s', 'Bazel', 'Flux', 'Go', 'Linux', 'Terraform', 'Android', 'Proxmox'];
  var WCOL = ['#2de2e6', '#ff3ea5', '#ffb347', '#b6ff3b'];

  function drawBillboard(time) {
    if (!tower) return;
    var b = tower, period = 2.4;
    var idx = Math.floor(time / period), phase = time - idx * period;
    var word = WORDS[idx % WORDS.length], col = WCOL[idx % WCOL.length];
    ctx.fillStyle = 'rgba(10,6,30,0.92)';
    ctx.fillRect(b.bx, b.by, b.bw, b.bh);
    ctx.strokeStyle = hexA(col, 0.7); ctx.lineWidth = 1;
    ctx.strokeRect(b.bx + 0.5, b.by + 0.5, b.bw - 1, b.bh - 1);
    // Scanlines.
    ctx.fillStyle = hexA(col, 0.07);
    for (var y = b.by + 2; y < b.by + b.bh; y += 3) ctx.fillRect(b.bx + 1, y, b.bw - 2, 1);

    // Fit the word inside the screen: measure at full height, scale down to the width.
    var size = b.bh * 0.38;
    ctx.font = '700 ' + size.toFixed(1) + 'px Unbounded, sans-serif';
    var maxW = b.bw * 0.82, tw = ctx.measureText(word).width;
    if (tw > maxW) {
      size *= maxW / tw;
      ctx.font = '700 ' + size.toFixed(1) + 'px Unbounded, sans-serif';
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var cx = b.bx + b.bw / 2, cy = b.by + b.bh / 2;
    if (phase < 0.18) {
      // Glitch on switch: chromatic split and a jittered slice.
      var j = (Math.random() - 0.5) * 6;
      ctx.fillStyle = 'rgba(255,62,165,0.8)'; ctx.fillText(word, cx + j - 2, cy);
      ctx.fillStyle = 'rgba(45,226,230,0.8)'; ctx.fillText(word, cx - j + 2, cy);
    } else {
      ctx.shadowColor = col; ctx.shadowBlur = 10;
      ctx.fillStyle = col; ctx.fillText(word, cx, cy);
      ctx.shadowBlur = 0;
    }
    // Aircraft warning light on the spire.
    if (Math.sin(time * 3) > 0.3) {
      ctx.fillStyle = '#ff3355'; ctx.shadowColor = '#ff3355'; ctx.shadowBlur = 8;
      ctx.fillRect(b.sx - 2, b.sy - 2, 4, 4); ctx.shadowBlur = 0;
    }
  }

  /* ---------- live wet-street reflection (WebGL) ---------- */

  var gl = null, glc = null, src = null, srcCtx = null, glProg = null, uTime = null, tex = null;
  var VS = 'attribute vec2 p; varying vec2 v; void main(){ v = p * 0.5 + 0.5; v.y = 1.0 - v.y; gl_Position = vec4(p, 0.0, 1.0); }';
  var FS = [
    'precision mediump float;',
    'uniform sampler2D t; uniform float time; varying vec2 v;',
    'void main(){',
    '  float d = v.y;',                                  // 0 at the street line, 1 at the bottom
    '  float ripple = sin(d * 70.0 / (0.3 + d) - time * 1.8) * 0.003 * (0.4 + d)',
    '               + sin(v.x * 12.0 + time * 0.9 + d * 18.0) * 0.0015;',
    '  vec3 c = vec3(0.0);',
    '  for (int i = 0; i < 6; i++) {',                   // vertical smear of wet asphalt
    '    float o = float(i) * 0.012 * (0.15 + d);',
    '    c += texture2D(t, vec2(v.x + ripple, clamp(1.0 - d - o, 0.0, 1.0))).rgb;',
    '  }',
    '  c /= 6.0;',
    '  float fade = pow(1.0 - d, 1.2);',
    '  gl_FragColor = vec4(vec3(0.047, 0.031, 0.141) + c * 0.85 * fade, 1.0);',
    '}'
  ].join('\n');

  function initGL() {
    try {
      glc = document.createElement('canvas');
      glc.addEventListener('webglcontextlost', function (e) { e.preventDefault(); gl = null; build(); });
      glc.addEventListener('webglcontextrestored', function () { initGL(); build(); });
      gl = glc.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: true });
      if (!gl) return;
      function sh(type, code) {
        var o = gl.createShader(type); gl.shaderSource(o, code); gl.compileShader(o);
        if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
        return o;
      }
      glProg = gl.createProgram();
      gl.attachShader(glProg, sh(gl.VERTEX_SHADER, VS));
      gl.attachShader(glProg, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(glProg);
      if (!gl.getProgramParameter(glProg, gl.LINK_STATUS)) throw new Error('link');
      gl.useProgram(glProg);
      var buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(glProg, 'p');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      uTime = gl.getUniformLocation(glProg, 'time');
      src = document.createElement('canvas');
      srcCtx = src.getContext('2d');
    } catch (e) {
      gl = null;
    }
  }

  function sizeGL() {
    if (!gl) return;
    var hR = Math.max(1, Math.round(H - water));
    glc.width = Math.round(W); glc.height = hR;
    src.width = Math.max(1, Math.round(W / 2)); src.height = Math.max(1, Math.round(hR / 2));
    gl.viewport(0, 0, glc.width, glc.height);
  }

  function drawReflection(time) {
    if (!gl) return;
    var hR = H - water;
    // Rows just above the waterline, downscaled: the source of the reflection.
    srcCtx.drawImage(canvas, 0, (water - hR) * DPR, canvas.width, hR * DPR, 0, 0, src.width, src.height);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
    gl.uniform1f(uTime, time);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    ctx.drawImage(glc, 0, water, W, hR);
  }

  var TYPES = [
    ['car', 34], ['taxi', 14], ['bus', 10], ['police', 5], ['drone', 20], ['cargo', 7], ['bike', 10]
  ];
  var TYPE_TOTAL = TYPES.reduce(function (t, x) { return t + x[1]; }, 0);

  function spawnVehicle(anywhere) {
    var q = Math.random() * TYPE_TOTAL, type = 'car';
    for (var i = 0; i < TYPES.length; i++) { q -= TYPES[i][1]; if (q < 0) { type = TYPES[i][0]; break; } }
    var lane = lanes[(Math.random() * lanes.length) | 0];
    var v = { type: type, lane: lane, s: lane.s, a: lane.a, dir: lane.dir, y: lane.y + (Math.random() - 0.5) * 5, ph: Math.random() * 6 };
    var speed = { car: [45, 90], taxi: [40, 75], bus: [25, 40], police: [120, 170], drone: [10, 26], cargo: [14, 24], bike: [80, 120] }[type];
    v.v = (speed[0] + Math.random() * (speed[1] - speed[0])) * (0.6 + lane.s * 0.4);
    if (type === 'drone') {
      // Drones ignore lanes: they hover over the right half of the city.
      v.dir = Math.random() < 0.5 ? -1 : 1;
      v.y = street - H * (0.1 + Math.random() * 0.25);
      v.s = 0.7 + Math.random() * 0.5; v.a = 1;
    }
    v.x = anywhere ? Math.random() * W : (v.dir > 0 ? -60 : W + 60);
    v.tint = NEON[(Math.random() * 4) | 0];
    return v;
  }

  function trail(x, y, dir, len, color, a, thick) {
    var tg = ctx.createLinearGradient(x, 0, x - dir * len, 0);
    tg.addColorStop(0, hexA(color, a)); tg.addColorStop(1, hexA(color, 0));
    ctx.fillStyle = tg; ctx.fillRect(Math.min(x, x - dir * len), y, len, thick);
  }

  function drawVehicle(v, time) {
    var s = v.s, x = v.x, y = v.y, d = v.dir, a = v.a;
    ctx.globalAlpha = a;
    if (v.type === 'drone') {
      var by = y + Math.sin(time * 2 + v.ph) * 3;
      ctx.fillStyle = '#120a2c'; ctx.fillRect(x - 3 * s, by, 6 * s, 1.2 * s);
      ctx.fillStyle = Math.sin(time * 5 + v.ph) > 0 ? '#46ff9a' : '#ff3355';
      ctx.fillRect(x - 0.8, by - 1.2, 1.8, 1.8);
      if (Math.sin(time * 9 + v.ph) > 0.92) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, by + 1.5, 2, 2); }
    } else if (v.type === 'bus') {
      var bw = 20 * s, bh = 4.5 * s, bx = x - (d > 0 ? bw : 0);
      trail(x - d * bw, y + bh * 0.6, d, 30 * s, '#ff3355', 0.35, 1.2);
      ctx.fillStyle = '#1b1240'; ctx.fillRect(bx, y, bw, bh);
      ctx.fillStyle = 'rgba(255,214,150,0.75)'; ctx.fillRect(bx + 2 * s, y + 1 * s, bw - 4 * s, 1.3 * s);
      ctx.fillStyle = hexA(v.tint, 0.8); ctx.fillRect(bx, y + bh, bw, 0.8);
      ctx.fillStyle = '#fff3d6'; ctx.fillRect(d > 0 ? x - 1 : x - 1, y + bh * 0.5, 2, 1.5);
    } else if (v.type === 'cargo') {
      var cw = 26 * s, ch = 7 * s, cx = x - (d > 0 ? cw : 0);
      ctx.fillStyle = '#0d0822'; ctx.fillRect(cx, y, cw, ch);
      ctx.fillStyle = 'rgba(45,226,230,0.55)'; ctx.fillRect(cx + 2, y + ch, cw - 4, 1);
      ctx.fillStyle = 'rgba(45,226,230,0.12)'; ctx.fillRect(cx, y + ch + 1, cw, 4 * s);
      ctx.fillStyle = Math.sin(time * 3 + v.ph) > 0 ? '#ffb347' : 'rgba(255,179,71,0.35)';
      ctx.fillRect(cx + 1, y + 1, 1.5, 1.5); ctx.fillRect(cx + cw - 2.5, y + 1, 1.5, 1.5); ctx.fillRect(cx + cw / 2, y - 1, 1.5, 1.5);
    } else if (v.type === 'bike') {
      trail(x, y + 0.5, d, 34 * s, v.tint, 0.7, 1);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 0.75, y, 1.8, 1.5);
    } else {
      // car, taxi, police
      var w = 8 * s, h = 2.6 * s, x0 = x - (d > 0 ? w : 0);
      var tail = v.type === 'taxi' ? '#ffb347' : '#ff3355';
      trail(x - d * w, y + h * 0.4, d, 22 * s, tail, 0.5, 1.3);
      ctx.fillStyle = v.type === 'taxi' ? '#3b2810' : '#1c1440'; ctx.fillRect(x0, y, w, h);
      ctx.fillStyle = '#fff3d6'; ctx.fillRect(x - 1, y + h * 0.3, 2, 1.4);
      if (v.type === 'taxi') { ctx.fillStyle = '#ffd27a'; ctx.fillRect(x0 + w * 0.35, y - 1.2, w * 0.3, 1.2); }
      if (v.type === 'police') {
        var red = Math.sin(time * 14 + v.ph) > 0;
        ctx.fillStyle = red ? '#ff2b55' : '#3d7bff';
        ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 8;
        ctx.fillRect(x0 + w * 0.4, y - 1.6, 2, 1.6);
        ctx.shadowBlur = 0;
      }
    }
    ctx.globalAlpha = 1;
  }

  var TICKER = 'PROFLYDER  ·  PLATFORM ENGINEERING  ·  KOTLIN · RUST · K8S · BAZEL  ·  OPEN 24/7  ·';
  var TICKER_COLORS = ['#ff3ea5', '#2de2e6', '#ffb347', '#b6ff3b'];

  // Towed LED banner: rendered flat offscreen, then drawn in slices that ripple
  // more toward the free end, like cloth in the wind.
  var bannerCanvas = null, bannerCtx = null, blimpAlpha = 1;

  function drawBanner(time, ax, ay, dir, s) {
    var bw = 120 * s, bh = 15 * s, gap = 6 * s;
    var pw = Math.ceil(bw * DPR), ph = Math.ceil(bh * DPR);
    if (!bannerCanvas) { bannerCanvas = document.createElement('canvas'); bannerCtx = bannerCanvas.getContext('2d'); }
    if (bannerCanvas.width !== pw || bannerCanvas.height !== ph) { bannerCanvas.width = pw; bannerCanvas.height = ph; }
    var g = bannerCtx;
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    g.fillStyle = '#0a0620'; g.fillRect(0, 0, bw, bh);
    g.font = '600 ' + (bh * 0.62).toFixed(1) + 'px "JetBrains Mono", monospace';
    g.textBaseline = 'middle'; g.textAlign = 'left';
    var mw = g.measureText(TICKER).width, span = mw + bw;
    var travel = time * 26 * s, pass = Math.floor(travel / span), off = travel - pass * span;
    var col = TICKER_COLORS[pass % TICKER_COLORS.length];
    g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 6;
    g.fillText(TICKER, bw - off, bh / 2 + 0.5);
    g.shadowBlur = 0;
    g.fillStyle = 'rgba(10,6,32,0.45)';
    for (var gx = 0; gx < bw; gx += 2) g.fillRect(gx, 0, 0.6, bh);
    g.strokeStyle = hexA(col, 0.5); g.lineWidth = 1; g.strokeRect(0.5, 0.5, bw - 1, bh - 1);

    // The banner trails behind the blimp: its near edge is the one closest to the tail.
    var nearX = ax - dir * gap, slices = 24, sw = bw / slices;
    var y0 = ay + 16 * s; // hangs below the hull
    function wave(t) { return Math.sin(time * 3.2 - t * 5) * 3 * s * t; }
    // Tow lines from the tail to both corners of the near edge.
    ctx.strokeStyle = 'rgba(160,140,230,0.45)'; ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(ax, ay); ctx.lineTo(nearX, y0);
    ctx.moveTo(ax, ay); ctx.lineTo(nearX, y0 + bh);
    ctx.stroke();
    for (var i = 0; i < slices; i++) {
      var t = (i + 0.5) / slices;               // 0 at the tow edge, 1 at the free end
      var srcX = dir > 0 ? (slices - 1 - i) * sw : i * sw;   // text always reads left to right
      var dx = dir > 0 ? nearX - (i + 1) * sw : nearX + i * sw;
      var dy = y0 + wave(t);
      var shade = 0.86 + 0.14 * Math.cos(time * 3.2 - t * 5);  // folds catch light unevenly
      ctx.globalAlpha = shade * blimpAlpha;
      ctx.drawImage(bannerCanvas, srcX * DPR, 0, Math.ceil(sw * DPR) + 1, ph, dx, dy, sw + 0.5, bh);
    }
    ctx.globalAlpha = blimpAlpha;
  }

  function drawBlimp(time, dt) {
    var b = blimp, s = b.s;
    b.x += 6 * b.dir * dt;
    var reach = 80 + 180 * s; // blimp plus the banner behind it
    if (b.fadeAt != null) {
      if (b.x < b.fadeAt) b.x = W + 120 + Math.random() * 200;
      b.alpha = Math.max(0, Math.min(1, (b.x - b.fadeAt) / (W * 0.08)));
    } else {
      if (b.x > W + reach) b.x = -80; else if (b.x < -reach) b.x = W + 80;
      b.alpha = 1;
    }
    ctx.globalAlpha = b.alpha; blimpAlpha = b.alpha;
    var x = b.x, y = b.y + Math.sin(time * 0.4) * 2, rw = 38 * s, rh = 10 * s;
    var hull = ctx.createLinearGradient(0, y - rh, 0, y + rh);
    hull.addColorStop(0, '#3a2a6e'); hull.addColorStop(0.5, '#1f1545'); hull.addColorStop(1, '#0f0a26');
    ctx.fillStyle = hull;
    ctx.beginPath(); ctx.ellipse(x, y, rw, rh, 0, 0, Math.PI * 2); ctx.fill();
    // Tail fins.
    var tx = x - b.dir * rw * 0.92;
    ctx.fillStyle = '#1a1240';
    ctx.beginPath(); ctx.moveTo(tx, y); ctx.lineTo(tx - b.dir * 9 * s, y - rh * 0.9); ctx.lineTo(tx - b.dir * 9 * s, y + rh * 0.9); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,150,230,0.45)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(x, y, rw, rh, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.fillStyle = '#0e0824'; ctx.fillRect(x - 6 * s, y + rh - 1, 12 * s, 3 * s);
    // Gondola with lit windows and navigation lights.
    ctx.fillStyle = 'rgba(255,214,150,0.8)';
    for (var gw = -4; gw <= 4; gw += 2.5) ctx.fillRect(x + gw * s, y + rh + 0.3 * s, 1.2 * s, 1.2 * s);
    ctx.fillStyle = '#46ff9a'; ctx.fillRect(x + b.dir * rw * 0.7, y + 1, 1.5, 1.5);

    drawBanner(time, x - b.dir * rw * 0.95, y + 2 * s, b.dir, s);
    ctx.fillStyle = Math.sin(time * 3) > 0.5 ? '#ff3355' : 'rgba(255,51,85,0.25)';
    ctx.fillRect(x + (b.dir > 0 ? -rw : rw) - 1, y - 1, 2, 2);
    ctx.globalAlpha = 1;
  }

  /* ---------- lifecycle ---------- */

  function build() {
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    sky = document.createElement('canvas');
    sky.width = canvas.width; sky.height = canvas.height;
    var g = sky.getContext('2d');
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    paintSkyline(g, rng(1337));
    sizeGL();

    drops = []; cars = []; beams = [];
    if (reduced.matches) return;
    {
      var count = Math.round(W / 12);
      for (var j = 0; j < count; j++) drops.push({ x: Math.random() * W, y: Math.random() * H, l: 10 + Math.random() * 16, v: 650 + Math.random() * 450 });
      plane = { x: -20, y: H * (0.12 + Math.random() * 0.12), v: 18 };
      var top = H * (W < 700 ? 0.25 : 0.23);
      // Three lanes: the higher, the farther (smaller, dimmer, slower).
      lanes = [
        { y: street - top * 0.98, s: 1.3, a: 1, dir: 1 },
        { y: street - top * 1.22, s: 1.05, a: 0.85, dir: -1 },
        { y: street - top * 1.5, s: 0.8, a: 0.65, dir: 1 }
      ];
      var n = W < 700 ? 7 : 13;
      for (var k = 0; k < n; k++) cars.push(spawnVehicle(true));
      // Wide screens: the blimp crosses only the open sky right of the text, flying left,
      // and fades out before it reaches the title. Phones: it flies above the title.
      blimp = W >= 700
        ? { x: W * (0.7 + Math.random() * 0.25), y: H * 0.24, dir: -1, s: 2, fadeAt: W * 0.6 }
        : { x: W * Math.random(), y: H * 0.09, dir: Math.random() < 0.5 ? -1 : 1, s: 1.2, fadeAt: null };
      beams = [{ x: W * 0.32, p: 0 }, { x: W * 0.9, p: 2.1 }];
      walkers = [];
      for (var q = 0; q < Math.max(3, Math.round(W / 150)); q++) {
        walkers.push({ x: Math.random() * W, dir: Math.random() < 0.5 ? -1 : 1, v: 6 + Math.random() * 9, c: NEON[(Math.random() * 4) | 0], ph: Math.random() * 6 });
      }
    }
  }

  function frame(ts) {
    if (running && ts - last < 33) { raf = requestAnimationFrame(frame); return; }
    var dt = Math.min(0.05, (ts - last) / 1000 || 0);
    last = ts;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (skyLost()) build();
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.fillStyle = '#0c0824';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(sky, 0, 0);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    var time = ts / 1000;

    {
      // Searchlights sweeping the clouds.
      ctx.globalCompositeOperation = 'lighter';
      beams.forEach(function (b) {
        var ang = -Math.PI / 2 + Math.sin(time * 0.25 + b.p) * 0.45, len = H * 0.9, spread = 0.07;
        var x2 = b.x + Math.cos(ang - spread) * len, y2 = street + Math.sin(ang - spread) * len;
        var x3 = b.x + Math.cos(ang + spread) * len, y3 = street + Math.sin(ang + spread) * len;
        var lg = ctx.createLinearGradient(b.x, street, (x2 + x3) / 2, (y2 + y3) / 2);
        lg.addColorStop(0, 'rgba(180,140,255,0.13)');
        lg.addColorStop(1, 'rgba(180,140,255,0)');
        ctx.fillStyle = lg;
        ctx.beginPath(); ctx.moveTo(b.x, street); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath(); ctx.fill();
      });
      ctx.globalCompositeOperation = 'source-over';

      // Air traffic between the towers.
      if (blimp) drawBlimp(time, dt);
      cars.forEach(function (v, i) {
        v.x += v.v * v.dir * dt;
        if (v.x > W + 70 || v.x < -70) { cars[i] = spawnVehicle(false); return; }
        drawVehicle(v, time);
      });

      drawBillboard(time);
      front.forEach(function (w) {
        if (Math.sin(time * (1.2 + (w.x % 7) * 0.4) + w.x * 7 + w.y) < 0.1) return;
        ctx.fillStyle = w.c + w.a + ')';
        ctx.fillRect(w.x, w.y, w.w, w.h);
      });
      if (plane) {
        plane.x += plane.v * dt;
        if (plane.x > W + 20) plane.x = -20;
        ctx.fillStyle = Math.sin(time * 6) > 0.6 ? '#ff5577' : 'rgba(236,230,255,0.7)';
        ctx.fillRect(plane.x, plane.y, 2, 2);
      }
      walkers.forEach(function (p) {
        p.x += p.v * p.dir * dt;
        if (p.x > W + 10) p.x = -10; else if (p.x < -10) p.x = W + 10;
        var bob = Math.abs(Math.sin(time * 6 + p.ph)) * 0.6, y = street - 3;
        ctx.fillStyle = '#05030f';
        ctx.fillRect(p.x - 1, y - 7 - bob, 2.5, 7);
        ctx.fillRect(p.x - 0.5, y - 9 - bob, 2, 2);
        ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(p.x + 0.25, y - 9 - bob, 4.5, Math.PI, 0); ctx.fill();
      });

      drawReflection(time);

      if (drops.length) {
        ctx.strokeStyle = 'rgba(170,190,255,0.25)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        drops.forEach(function (d) {
          d.y += d.v * dt; d.x -= d.v * dt * 0.12;
          if (d.y > H) { d.y = -d.l; d.x = Math.random() * (W + 60); }
          ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - d.l * 0.12, d.y + d.l);
        });
        ctx.stroke();
      }
    }

    if (running) raf = requestAnimationFrame(frame);
  }

  function setRunning(on) {
    on = on && visible && !document.hidden && !reduced.matches;
    if (on === running) return;
    running = on;
    if (on) {
      // Browsers may drop canvas memory while a tab is hidden or the canvas is offscreen;
      // after a long pause repaint the baked city instead of trusting it.
      if (pausedAt && performance.now() - pausedAt > 20000) build();
      pausedAt = 0;
      last = performance.now(); raf = requestAnimationFrame(frame);
    } else {
      pausedAt = performance.now();
      cancelAnimationFrame(raf);
    }
  }

  function skyLost() {
    if (!sky) return true;
    var g = sky.getContext('2d');
    return (g.isContextLost && g.isContextLost()) || (ctx.isContextLost && ctx.isContextLost());
  }

  var pausedAt = 0, io = null;
  function onLost(e) { e.preventDefault(); setRunning(false); setTimeout(function () { if (ctx.isContextLost && ctx.isContextLost()) freshCanvas(); }, 1000); }
  function onRestored() { build(); frame(performance.now()); setRunning(true); }
  function hook(c) { c.addEventListener('contextlost', onLost); c.addEventListener('contextrestored', onRestored); }
  hook(canvas);

  // After sleep the GPU can drop the canvas without any event and it paints white.
  // Swap in a brand new canvas, which always gets a fresh context.
  function freshCanvas() {
    var c = document.createElement('canvas');
    c.className = canvas.className; c.setAttribute('aria-hidden', 'true');
    canvas.replaceWith(c);
    if (io) { io.disconnect(); io.observe(c); }
    canvas = c; ctx = c.getContext('2d'); hook(c);
    build(); frame(performance.now());
    running = false; setRunning(true);
  }

  // The top-left pixel is always dark sky; anything bright means the canvas is broken.
  function looksBroken() {
    try {
      if (ctx.isContextLost && ctx.isContextLost()) return true;
      var d = ctx.getImageData(0, 0, 1, 1).data;
      return d[3] < 200 || d[0] + d[1] + d[2] > 240;
    } catch (e) { return false; }
  }
  function check() { if (!document.hidden && looksBroken()) freshCanvas(); }
  window.addEventListener('pageshow', check);
  window.addEventListener('focus', check);
  document.addEventListener('visibilitychange', function () { setTimeout(check, 300); });

  initGL();
  build();
  frame(performance.now());
  setRunning(true);

  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(function (e) { visible = e[0].isIntersecting; setRunning(true); });
    io.observe(canvas);
  }
  document.addEventListener('visibilitychange', function () { setRunning(true); });

  var timer = 0, lastW = window.innerWidth;
  window.addEventListener('resize', function () {
    // Ignore mobile toolbar height jitter.
    if (window.innerWidth === lastW && Math.abs(canvas.clientHeight - H) < 120) return;
    lastW = window.innerWidth;
    clearTimeout(timer);
    timer = setTimeout(function () { build(); frame(performance.now()); }, 150);
  });
})();
