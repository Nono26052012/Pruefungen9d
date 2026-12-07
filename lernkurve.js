/* Lernkurve: Verlauf der Probetest-Ergebnisse pro Fach (aus 'tests-v1') als kleines Diagramm im Üben-Bereich. */
(function () {
  'use strict';
  var css = document.createElement('style');
  css.textContent = '#lkBox{margin:18px 0 8px;padding:12px 14px;border:1px solid var(--line);border-radius:14px;background:var(--card)}#lkBox h3{margin:0 0 8px;font-size:16px}' +
    '#lkBox .lkr{display:grid;grid-template-columns:minmax(90px,1fr) 2fr auto;gap:10px;align-items:center;padding:6px 0;border-top:1px solid var(--line)}#lkBox .lkr:first-of-type{border-top:0}' +
    '#lkBox .lkn{font-weight:600;font-size:14px}#lkBox .lkm{font-size:12px;opacity:.75}#lkBox svg{width:100%;height:46px;display:block}#lkBox .lkv{font-weight:700;font-size:15px;text-align:right;min-width:3.5em}#lkBox .lkv small{display:block;font-weight:400;font-size:12px;opacity:.75}';
  document.head.appendChild(css);
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var SUBJ = null;
  function subjects() {
    if (SUBJ) return SUBJ; SUBJ = {};
    try { var D = JSON.parse(document.getElementById('app-data').textContent);
      (D.exams || []).forEach(function (e) { SUBJ[e.id] = e.subject; });
      (D.practice || []).forEach(function (p) { SUBJ[p.id] = p.subject; SUBJ[p.id + '-probe'] = p.subject; (p.sets || []).forEach(function (s) { SUBJ[s.id] = p.subject; }); });
    } catch (e) {}
    return SUBJ;
  }
  function data() {
    var h = {}; try { h = JSON.parse(localStorage.getItem('tests-v1') || '{}') || {}; } catch (e) {}
    var by = {}, S = subjects();
    Object.keys(h).forEach(function (id) {
      var nm = S[id] || S[id.replace(/-probe$/, '')] || id;
      (Array.isArray(h[id]) ? h[id] : []).forEach(function (r) { var p = +r.p; if (!isFinite(p)) return; if (p <= 1.5) p *= 100; (by[nm] = by[nm] || []).push({ d: String(r.d || ''), p: Math.max(0, Math.min(100, p)) }); });
    });
    Object.keys(by).forEach(function (k) { by[k].sort(function (a, b) { return a.d.localeCompare(b.d); }); by[k] = by[k].slice(-12); });
    return by;
  }
  function spark(a) {
    var W = 200, H = 46, n = a.length, x = function (i) { return n === 1 ? W / 2 : 6 + i * (W - 12) / (n - 1); }, y = function (p) { return H - 5 - p / 100 * (H - 10); };
    var pts = a.map(function (r, i) { return x(i).toFixed(1) + ',' + y(r.p).toFixed(1); }).join(' ');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="Verlauf: ' + a.map(function (r) { return Math.round(r.p) + ' %'; }).join(', ') + '">' +
      '<line x1="0" x2="' + W + '" y1="' + y(80).toFixed(1) + '" y2="' + y(80).toFixed(1) + '" stroke="currentColor" stroke-opacity=".25" stroke-dasharray="3 3"/>' +
      (n > 1 ? '<polyline points="' + pts + '" fill="none" stroke="var(--blue)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>' : '') +
      a.map(function (r, i) { return '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(r.p).toFixed(1) + '" r="3" fill="var(--blue)"/>'; }).join('') + '</svg>';
  }
  function fmt(d) { var p = d.split('-'); return p.length === 3 ? (+p[2]) + '.' + (+p[1]) + '.' : d; }
  var last = '';
  function paint() {
    var sec = document.querySelector('[data-sec="learn"]'); if (!sec || sec.hidden) return;
    var by = data(), keys = Object.keys(by).sort(function (a, b) { return a.localeCompare(b, 'de'); });
    var html = '<h3>📈 Lernkurve <small style="font-weight:400;opacity:.75">deine Probetests</small></h3>' + (keys.length ? keys.map(function (k) {
      var a = by[k], l = a[a.length - 1], f = a[0], dif = Math.round(l.p - f.p);
      return '<div class="lkr"><div><div class="lkn">' + esc(k) + '</div><div class="lkm">' + a.length + (a.length === 1 ? ' Test' : ' Tests') + ' · zuletzt ' + esc(fmt(l.d)) + '</div></div>' + spark(a) + '<div class="lkv">' + Math.round(l.p) + ' %' + (a.length > 1 ? '<small>' + (dif > 0 ? '+' : '') + dif + ' seit Start</small>' : '') + '</div></div>';
    }).join('') + '<p class="lkm" style="margin:8px 0 0">Gestrichelt: 80 % – ab da gilt ein Test als bestanden.</p>' : '<p class="lkm" style="margin:0">Mach einen Probetest (bei einer Prüfung oder unter Üben), dann siehst du hier, wie du dich entwickelst.</p>');
    if (html === last && document.getElementById('lkBox')) return; last = html;
    var box = document.getElementById('lkBox');
    if (!box) { box = document.createElement('section'); box.id = 'lkBox'; sec.appendChild(box); }
    box.innerHTML = html;
  }
  var raf = 0;
  new MutationObserver(function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; paint(); }); }).observe(document.body, { attributes: true, subtree: true, attributeFilter: ['hidden'], childList: true });
  window.addEventListener('storage', paint);
  setInterval(paint, 30000);
  paint();
})();
