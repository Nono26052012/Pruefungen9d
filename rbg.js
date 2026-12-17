/* Zufällige Hintergründe: Punkte, Kreise, Wellen, Streifen, Rauten, Blasen, Konfetti … werden bei jedem Öffnen neu
   und unregelmäßig verteilt (große Kacheln mit zufälligen Größen, Abständen und Helligkeiten – kein sichtbares Raster).
   Karopapier, Linien und Millimeterpapier bleiben bewusst gleichmäßig. Animierte Muster bewegen sich nahtlos um genau eine Kachel.
   Vollbild-Fenster (.fsbg, siehe app.html) zeigen dieselbe Kachel: --rbg wird vom body geerbt. */
(function () {
  'use strict';
  var SEED = (Math.random() * 2147483646 | 0) + 1;
  function rnd(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function f(n) { return Math.round(n * 10) / 10; }
  function url(svg, T) { return 'url("data:image/svg+xml,' + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='" + T + "' height='" + T + "'>" + svg + "</svg>") + '")'; }
  /* ein Element an allen Kanten wiederholen, damit die Kachel nahtlos ist */
  function wrap(T, x, y, r, mk) { var o = ''; [-T, 0, T].forEach(function (dx) { [-T, 0, T].forEach(function (dy) { var X = x + dx, Y = y + dy; if (X + r < 0 || X - r > T || Y + r < 0 || Y - r > T) return; o += mk(f(X), f(Y)); }); }); return o; }
  function dots(R, T, n, rMin, rMax, cols, opMin) { var o = ''; for (var i = 0; i < n; i++) { var r = f(rMin + R() * (rMax - rMin)), c = cols[Math.floor(R() * cols.length)], op = (opMin + R() * (1 - opMin)).toFixed(2); o += wrap(T, R() * T, R() * T, r, function (x, y) { return "<circle cx='" + x + "' cy='" + y + "' r='" + r + "' fill='" + c + "' fill-opacity='" + op + "'/>"; }); } return o; }
  function rings(R, T, n, rMin, rMax, col, w, opMin) { var o = ''; for (var i = 0; i < n; i++) { var r = f(rMin + R() * (rMax - rMin)), op = (opMin + R() * (1 - opMin)).toFixed(2); o += wrap(T, R() * T, R() * T, r + w, function (x, y) { return "<circle cx='" + x + "' cy='" + y + "' r='" + r + "' fill='none' stroke='" + col + "' stroke-width='" + w + "' stroke-opacity='" + op + "'/>"; }); } return o; }
  function arcs(R, T, n, col, w) { var o = ''; for (var i = 0; i < n; i++) { var r = f(6 + R() * 7), op = (0.5 + R() * 0.5).toFixed(2); o += wrap(T, R() * T, R() * T, r + w, function (x, y) { return "<path d='M" + f(x - r) + ' ' + y + ' A' + r + ' ' + r + ' 0 0 1 ' + f(x + r) + ' ' + y + "' fill='none' stroke='" + col + "' stroke-width='" + w + "' stroke-opacity='" + op + "'/>"; }); } return o; }
  /* diagonale Linien x − y = c (bzw. x + y = c), auf der Kachel umlaufend */
  function diag(R, T, gMin, gMax, wMin, wMax, col, dir) { var o = '', c = R() * gMax; while (c < T) { var w = f(wMin + R() * (wMax - wMin)), op = (0.6 + R() * 0.4).toFixed(2); [c - T, c, c + T].forEach(function (k) { o += dir > 0 ? "<line x1='" + f(k - w) + "' y1='" + f(-w) + "' x2='" + f(k + T + w) + "' y2='" + f(T + w) + "'" : "<line x1='" + f(k + w) + "' y1='" + f(-w) + "' x2='" + f(k - T - w) + "' y2='" + f(T + w) + "'"; o += " stroke='" + col + "' stroke-width='" + w + "' stroke-opacity='" + op + "'/>"; }); c += gMin + R() * (gMax - gMin); } return o; }
  function grid(R, T, gMin, gMax, col) { var o = '', p = R() * gMin; while (p < T) { var op = (0.6 + R() * 0.4).toFixed(2); o += "<rect x='" + f(p) + "' y='0' width='1' height='" + T + "' fill='" + col + "' fill-opacity='" + op + "'/>"; p += gMin + R() * (gMax - gMin); } p = R() * gMin; while (p < T) { var op2 = (0.6 + R() * 0.4).toFixed(2); o += "<rect x='0' y='" + f(p) + "' width='" + T + "' height='1' fill='" + col + "' fill-opacity='" + op2 + "'/>"; p += gMin + R() * (gMax - gMin); } return o; }
  function confetti(R, T, n, cols) { var o = ''; for (var i = 0; i < n; i++) { var c = cols[Math.floor(R() * cols.length)], op = (0.45 + R() * 0.4).toFixed(2), kind = R(), s = f(2 + R() * 2.5), a = Math.round(R() * 180); o += wrap(T, R() * T, R() * T, s * 2, function (x, y) { return kind < 0.5 ? "<circle cx='" + x + "' cy='" + y + "' r='" + s + "' fill='" + c + "' fill-opacity='" + op + "'/>" : "<rect x='" + f(x - s) + "' y='" + f(y - s / 2) + "' width='" + f(s * 2) + "' height='" + s + "' fill='" + c + "' fill-opacity='" + op + "' transform='rotate(" + a + ' ' + x + ' ' + y + ")'/>"; }); } return o; }

  /* Muster: Kachelgröße T, Bewegung pro Kachel (dx, dy) und Dauer – so schnell wie die alten Muster */
  var P = {
    'punkte': { T: 613, mk: function (R, T, C) { return dots(R, T, 560, 0.9, 2.1, [C.grid], 0.6); } },
    'kreise': { T: 619, mk: function (R, T, C) { return dots(R, T, 250, 2.2, 6.2, [C.grid], 0.7); } },
    'wellen': { T: 607, mk: function (R, T, C) { return arcs(R, T, 620, C.grid, 1.2); } },
    'diagonal': { T: 601, mk: function (R, T, C) { return diag(R, T, 8, 26, 0.8, 1.4, C.grid, 1); } },
    'rauten': { T: 599, mk: function (R, T, C) { return diag(R, T, 12, 32, 0.8, 1.3, C.grid, 1) + diag(R, T, 12, 32, 0.8, 1.3, C.grid, -1); } },
    'a-punkte': { T: 613, mx: 1, my: 1, s: 100, mk: function (R, T, C) { return dots(R, T, 520, 1.4, 3, [C.blueGrid], 0.5); } },
    'a-streifen': { T: 601, mx: 1, my: 0, s: 50, mk: function (R, T, C) { return diag(R, T, 12, 34, 3, 9, C.grid, 1); } },
    'a-wellen': { T: 607, mx: 1, my: 0, s: 40, mk: function (R, T, C) { return arcs(R, T, 560, C.blueGrid, 1.6); } },
    'a-karo': { T: 617, mx: 1, my: 1, s: 85, mk: function (R, T, C) { return grid(R, T, 12, 34, C.grid); } },
    'a-blasen': { T: 631, mx: 0, my: -1, s: 32, mk: function (R, T, C) { return rings(R, T, 90, 3, 11, C.blue30, 1.6, 0.4); } },
    'a-konfetti': { T: 641, mx: 0, my: 1, s: 22, mk: function (R, T, C) { return confetti(R, T, 220, C.conf); } }
  };
  var css = Object.keys(P).map(function (k) {
    var p = P[k], sel = ':is(body,.abgprev,.fsbg)[data-bg=' + k + ']';
    return sel + '{background-image:var(--rbg)!important;background-size:' + p.T + 'px ' + p.T + 'px!important;background-position:0 0' + (p.s ? ';--rbx:' + (p.mx * p.T) + 'px;--rby:' + (p.my * p.T) + 'px;animation:rbgMove ' + p.s + 's linear infinite!important' : '') + '}';
  }).join('') +
    '@keyframes rbgMove{to{background-position:var(--rbx) var(--rby)}}' +
    /* Wasserringe: Mittelpunkt zufällig; Regenbogen: zufälliger Winkel und Startpunkt */
    ':is(body,.abgprev,.fsbg)[data-bg=a-puls]{background-image:repeating-radial-gradient(circle at var(--pcx,50%) var(--pcy,35%),transparent 0 var(--rr),color-mix(in srgb,var(--blue) 25%,var(--grid)) var(--rr) calc(var(--rr) + 2px),transparent calc(var(--rr) + 2px) 30px)!important}' +
    ':is(body,.abgprev,.fsbg)[data-bg=a-regenbogen]{background-image:linear-gradient(var(--rga,120deg),hsl(calc(var(--rgh,0) + 0) 90% 60% / .14),hsl(calc(var(--rgh,0) + 50) 90% 55% / .14),hsl(calc(var(--rgh,0) + 120) 80% 50% / .14),hsl(calc(var(--rgh,0) + 200) 90% 55% / .14),hsl(calc(var(--rgh,0) + 280) 85% 60% / .14),hsl(calc(var(--rgh,0) + 360) 90% 60% / .14))!important;animation-delay:var(--rgd,0s)!important}' +
    '@media (prefers-reduced-motion:reduce){:is(body,.abgprev,.fsbg)[data-bg^=a-]{animation:none!important}}';
  var st = document.createElement('style'); st.id = 'rbgCss'; st.textContent = css; document.head.appendChild(st);
  var R0 = rnd(SEED), root = document.documentElement.style;
  root.setProperty('--pcx', Math.round(15 + R0() * 70) + '%'); root.setProperty('--pcy', Math.round(15 + R0() * 60) + '%');
  root.setProperty('--rga', Math.round(R0() * 360) + 'deg'); root.setProperty('--rgh', String(Math.round(R0() * 360))); root.setProperty('--rgd', '-' + Math.round(R0() * 14) + 's');

  function colors() {
    var t = document.createElement('i'); t.style.cssText = 'position:absolute;visibility:hidden'; document.body.appendChild(t);
    var g = function (v) { t.style.color = v; return getComputedStyle(t).color; };
    var C = { grid: g('var(--grid)'), blueGrid: g('color-mix(in srgb,var(--blue) 35%,var(--grid))'), blue30: g('color-mix(in srgb,var(--blue) 45%,var(--grid))'), conf: [g('hsl(40 95% 55%)'), g('hsl(150 70% 45%)'), g('var(--blue)'), g('hsl(320 80% 60%)'), g('hsl(200 85% 55%)')] };
    t.remove(); return C;
  }
  var cache = {}, ckey = '';
  function tile(k, C) {
    var key = k + '|' + JSON.stringify(C); if (cache[key]) return cache[key];
    var p = P[k], R = rnd((SEED + k.length * 7919 + k.charCodeAt(k.length - 1) * 104729) % 2147483647 || 1);
    return (cache[key] = url(p.mk(R, p.T, C), p.T));
  }
  function apply() {
    try {
      var els = [document.body].concat([].slice.call(document.querySelectorAll('.abgprev[data-bg]'))), C = null;
      els.forEach(function (el) {
        var k = el && el.dataset && el.dataset.bg; if (!k || !P[k]) { if (el && el.style && el.style.getPropertyValue('--rbg')) el.style.removeProperty('--rbg'); return; }
        C = C || colors(); var v = tile(k, C); if (el.style.getPropertyValue('--rbg') !== v) el.style.setProperty('--rbg', v);
      });
      if (C) { var nk = JSON.stringify(C); if (nk !== ckey) { ckey = nk; Object.keys(cache).forEach(function (x) { if (x.indexOf(nk) < 0) delete cache[x]; }); } }
    } catch (e) {}
  }
  var q = 0; function later() { if (!q) q = requestAnimationFrame(function () { q = 0; apply(); }); }
  apply(); setTimeout(apply, 800);
  new MutationObserver(function (ms) { for (var i = 0; i < ms.length; i++) { var m = ms[i]; if (m.type === 'childList') { for (var j = 0; j < m.addedNodes.length; j++) { var n = m.addedNodes[j]; if (n.nodeType === 1 && (n.matches('.abgprev') || n.querySelector('.abgprev'))) { later(); return; } } continue; } if (m.attributeName === 'data-bg' || m.target === document.documentElement) { later(); return; } } })
    .observe(document.documentElement, { attributes: true, subtree: true, childList: true, attributeFilter: ['data-bg', 'data-theme', 'class', 'style', 'data-rank', 'data-grank'] });
  try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', later); } catch (e) {}
})();
