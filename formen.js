/* „Formenwandler“: Hintergrund für alle, die in der Notenrangliste auf Platz 1 sind UND deren Klasse in der Klassen-Rangliste vorne liegt.
   Dreiecke, Quadrate, Fünfecke, Sechsecke, Sterne und Kreise schweben über den Bildschirm und verwandeln sich fließend ineinander.
   paintTheme() in app.html setzt dafür :is(:root[data-geo],:root[data-geoc]) (zusätzlich zu data-grank="1"). Freigeschaltete Konten (FORMEN_FREE in app.html)
   können ihn auch als Muster wählen, dann setzt applyTheme() :root[data-geoc].
   Seite: Canvas #geoCv. Vollbild-Fenster (.fsbg) und die Vorschau in den Einstellungen: dieselben Formen als animierte SVG-Kachel (--geo). */
(function () {
  'use strict';
  var root = document.documentElement, body = document.body, N = 60, T = 420;
  var calm = false; try { calm = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  /* jede Form als N Abstände vom Mittelpunkt (alle 6 Grad) – so lässt sich jede Form Punkt für Punkt in jede andere überblenden */
  function poly(n) { var a = [], s = 2 * Math.PI / n; for (var i = 0; i < N; i++) { var t = (i * 2 * Math.PI / N) % s; a.push(Math.cos(s / 2) / Math.cos(t - s / 2)); } return a; }
  function star(n, inner) { var a = [], h = Math.PI / n; for (var i = 0; i < N; i++) { var t = (i * 2 * Math.PI / N) % (2 * h); if (t > h) t = 2 * h - t; /* Gerade von der Spitze (1, 0) zur Innenecke */ var x = inner * Math.cos(h), y = inner * Math.sin(h); a.push(y / (y * Math.cos(t) + (1 - x) * Math.sin(t))); } return a; }
  function area(a) { var s = 0; for (var i = 0; i < N; i++) s += a[i] * a[(i + 1) % N]; return s * Math.sin(2 * Math.PI / N) / 2; }
  var circle = []; for (var c = 0; c < N; c++) circle.push(1);
  /* auf gleiche Fläche bringen, damit die Formen beim Verwandeln nicht wachsen oder schrumpfen */
  var F = [poly(3), poly(4), poly(5), poly(6), star(5, .45), circle].map(function (a) { var k = Math.sqrt(2.2 / area(a)); return a.map(function (r) { return r * k; }); });
  var HUE = [265, 195, 325, 160, 45, 12];
  function R(a, b) { return a + Math.random() * (b - a); }
  var RUND = [2, 3, 5]; /* Fünfeck, Sechseck und Kreis sehen sich zu ähnlich – zwischen ihnen sähe die Verwandlung wie Stillstand aus */
  function gut(a, b) { return a !== b && !(RUND.indexOf(a) >= 0 && RUND.indexOf(b) >= 0); }
  function next(k, dann) { var l = F.map(function (x, i) { return i; }).filter(function (i) { return gut(k, i) && (dann == null || gut(i, dann)); }); return l[Math.floor(Math.random() * l.length)]; }
  function isDark() { try { var m = getComputedStyle(body).backgroundColor.match(/[\d.]+/g); return !m || (+m[0] + +m[1] + +m[2]) < 384; } catch (e) { return true; } }

  /* ---------- SVG-Kachel für Fenster und Vorschau ---------- */
  function tile(dark) {
    var o = '', spots = []; for (var y = 0; y < 7; y++) for (var x = 0; x < 7; x++) if ((x + y) % 2 === 0 || Math.random() < .5) spots.push([30 + x * 60 + R(-9, 9), 30 + y * 60 + R(-9, 9)]);
    spots.forEach(function (p, i) {
      var r = R(6, 14), k = i % F.length, seq = [k]; while (seq.length < 3) seq.push(next(seq[seq.length - 1])); seq.push(next(seq[2], seq[0]));
      var pts = function (q) { return F[q].map(function (v, j) { var a = j * 2 * Math.PI / N - Math.PI / 2; return Math.round(Math.cos(a) * v * r * 10) / 10 + ',' + Math.round(Math.sin(a) * v * r * 10) / 10; }).join(' '); };
      var vals = [], times = [], sp = [], n = seq.length; seq.concat(seq[0]).forEach(function (q, j) { vals.push(pts(q)); times.push((j / n).toFixed(3)); if (j < n) sp.push('.4 .25 .6 .75'); });
      var col = 'hsl(' + HUE[i % HUE.length] + ',' + (dark ? '85%,68%' : '70%,50%') + ')', dur = R(10, 16).toFixed(1), begin = -R(0, 14);
      o += "<g transform='translate(" + p[0].toFixed(0) + ' ' + p[1].toFixed(0) + ")'><polygon points='" + pts(k) + "' fill='" + col + "' fill-opacity='.15' stroke='" + col + "' stroke-opacity='.65' stroke-width='1.5' stroke-linejoin='round'>" +
        (calm ? '' : "<animate attributeName='points' dur='" + dur + "s' begin='" + begin.toFixed(1) + "s' repeatCount='indefinite' calcMode='spline' keyTimes='" + times.join(';') + "' keySplines='" + sp.join(';') + "' values='" + vals.join(';') + "'/>" +
          "<animateTransform attributeName='transform' type='rotate' from='0' to='" + (i % 2 ? 360 : -360) + "' dur='" + R(40, 70).toFixed(0) + "s' repeatCount='indefinite'/>") + '</polygon></g>';
    });
    return 'url("data:image/svg+xml,' + ("<svg xmlns='http://www.w3.org/2000/svg' width='" + T + "' height='" + T + "'>" + o + '</svg>').replace(/%/g, '%25').replace(/</g, '%3C').replace(/>/g, '%3E').replace(/#/g, '%23') + '")';
  }
  var css = document.createElement('style'); css.id = 'geoCss';
  css.textContent = '#geoCv{position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;display:none}:is(:root[data-geo],:root[data-geoc]) #geoCv{display:block}' +
    ':is(:root[data-geo],:root[data-geoc]) body::after{display:none!important}' + /* Glitzer aus, die Formen sollen wirken */
    ':is(:root[data-geo],:root[data-geoc]):not(#_) body::before{opacity:.24!important}' + /* Regenbogen dahinter nur noch als Hauch */
    ':root[data-geoc]:not(#_) body{background-image:none!important;animation:none!important}:root[data-geoc] #aurCv{display:none!important}' +
    ':is(:root[data-geo],:root[data-geoc]) .fsbg.fsbg,.abgprev.abgprev[data-bg=formen]{background-image:var(--geo)!important;background-size:' + T + 'px ' + T + 'px!important;background-position:0 0!important;animation:none!important}' +
    '.abgprev.abgprev[data-bg=formen]{min-height:210px;background-size:' + T + 'px ' + T + 'px!important}';
  document.head.appendChild(css);
  var tKey = '';
  function setTile() { var d = isDark(), k = d ? 'd' : 'l'; if (k === tKey) return; tKey = k; root.style.setProperty('--geo', tile(d)); }
  window.GEO_TILE = setTile; /* Einstellungen rufen das vor der Vorschau auf */

  /* ---------- Canvas für die Seite ---------- */
  var cv = document.createElement('canvas'); cv.id = 'geoCv'; cv.setAttribute('aria-hidden', 'true'); body.insertBefore(cv, body.firstChild);
  var ctx = cv.getContext('2d'), W = 0, H = 0, S = [], last = 0, t0 = 0, dark = true, still = false, chk = 0, covered = false;
  function make() { var k = Math.floor(Math.random() * F.length); return { x: Math.random(), y: Math.random(), r: R(6, 17), vx: R(-9, 9), vy: R(-9, 9), a: R(0, 6.28), va: R(-.22, .22), h: HUE[Math.floor(Math.random() * HUE.length)], k: k, n: next(k), t: R(0, 2), dur: R(2, 3.6) }; }
  function size() {
    var dpr = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); still = false;
    var want = Math.max(50, Math.min(260, Math.round(W * H / 3600)));
    while (S.length < want) { var b = null, bd = -1; for (var i = 0; i < 12; i++) { var s = make(), d = S.reduce(function (m, q) { return Math.min(m, Math.hypot((q.x - s.x) * W, (q.y - s.y) * H)); }, 1e9); if (d > bd) { bd = d; b = s; } } S.push(b); } /* gut verteilt starten */
    S.length = want;
  }
  function draw(dt) {
    ctx.clearRect(0, 0, W, H); ctx.lineJoin = 'round'; ctx.lineWidth = 1.5;
    S.forEach(function (s) {
      s.t += dt; if (s.t >= s.dur) { s.a += .5; /* Drehung aus der Verwandlung übernehmen, sonst springt die Form */ s.k = s.n; s.n = next(s.k); s.t = 0; s.dur = R(2, 3.6); }
      s.x += s.vx * dt / W; s.y += s.vy * dt / H; s.a += s.va * dt; s.h = (s.h + dt * 4) % 360;
      var m = s.r * 1.8, mx = m / W, my = m / H; if (s.x < -mx) s.x = 1 + mx; else if (s.x > 1 + mx) s.x = -mx; if (s.y < -my) s.y = 1 + my; else if (s.y > 1 + my) s.y = -my;
      var p = Math.max(0, Math.min(1, s.t / s.dur)); p = .6 * p + .4 * p * p * (3 - 2 * p); /* ohne Pause: auch am Anfang und Ende in Bewegung */
      var A = F[s.k], B = F[s.n], r = s.r * (1 + .12 * Math.sin(p * Math.PI)), ang = s.a + p * .5;
      ctx.beginPath();
      for (var i = 0; i < N; i++) { var v = (A[i] + (B[i] - A[i]) * p) * r, w = ang + i * 2 * Math.PI / N - Math.PI / 2, X = s.x * W + Math.cos(w) * v, Y = s.y * H + Math.sin(w) * v; if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); }
      ctx.closePath();
      var c = 'hsla(' + s.h.toFixed(0) + ',' + (dark ? '85%,70%,' : '70%,48%,');
      ctx.fillStyle = c + (.18 + .12 * Math.sin(p * Math.PI)).toFixed(3) + ')'; ctx.fill(); ctx.strokeStyle = c + '.85)'; ctx.stroke();
    });
  }
  addEventListener('resize', function () { if (on()) size(); });
  function tick(t) {
    if (!on()) { running = false; return; }
    requestAnimationFrame(tick);
    if (document.hidden) { last = t; return; }
    if (t - last < 30) return; var dt = Math.min(.1, (t - last) / 1000); last = t;
    if (t - chk > 400) { chk = t; var d = isDark(); if (d !== dark) { dark = d; still = false; } setTile(); covered = [].some.call(document.querySelectorAll('.fsbg'), function (e) { return e.getClientRects().length; }); }
    if (covered || (calm && still)) return; /* Fenster verdeckt alles bzw. Bewegung reduziert: nicht weiterzeichnen */
    draw(calm ? 0 : dt); still = true;
  }
  function on() { return !!(root.dataset.geo || root.dataset.geoc); }
  var running = false;
  function start() { if (!on() || running) return; running = true; dark = isDark(); setTile(); size(); last = performance.now(); requestAnimationFrame(tick); }
  new MutationObserver(start).observe(root, { attributes: true, attributeFilter: ['data-geo', 'data-geoc'] }); start();
})();
