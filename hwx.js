/* Hausaufgaben in der App erledigen: Die tägliche Aktualisierung legt Aufgaben aus OneNote in app-data "hwx" ab.
   Format: {"id","s":"M","match":["s.61/13"],"title","src","writes":[{"id","prompt","keys":[["…","…"]],"model","eq":true}],"quiz":[{"q","o":[4],"a","why"}]}
   Passt eine Hausaufgabe der Klasse dazu, bekommt sie den Knopf „Bearbeiten“. Ab 80 % richtig wird die Hausaufgabe abgehakt. */
(function () {
  'use strict';
  var D = {}; try { D = JSON.parse(document.getElementById('app-data').textContent); } catch (e) {}
  var HX = Array.isArray(D.hwx) ? D.hwx.filter(function (x) { return x && x.id && Array.isArray(x.match) && ((x.writes || []).length || (x.quiz || []).length); }) : [];
  if (!HX.length) return;
  function norm(t) { return String(t || '').toLowerCase().replace(/seite|s\.\s*/g, 's').replace(/nummer|nr\.?|aufgabe|aufg\.?/g, '/').replace(/[\s.,;:]+/g, '').replace(/\/+/g, '/'); }
  function find(s, t) { var n = norm(t); return HX.find(function (x) { return (!x.s || x.s === s) && x.match.some(function (m) { var k = norm(m); return k && n.indexOf(k) >= 0; }); }); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function eqn(t) { return String(t).toLowerCase().replace(/[⁺]/g, '+').replace(/[⁻−]/g, '-').replace(/[₀-₉]/g, function (c) { return String(c.charCodeAt(0) - 8320); }).replace(/\s*(->|→|=>)\s*/g, '>').replace(/,/g, '.').replace(/\s+/g, ''); }
  function ok(w, v) { var a = w.eq ? eqn(v) : String(v).toLowerCase(); return (w.keys || []).every(function (g) { return (Array.isArray(g) ? g : [g]).some(function (k) { return a.indexOf(w.eq ? eqn(k) : String(k).toLowerCase()) >= 0; }); }); }

  var css = document.createElement('style');
  css.textContent = '#hxDlg{position:fixed;inset:0;z-index:70;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center}@media (min-width:700px){#hxDlg{align-items:center}}' +
    '#hxDlg .sh{background:var(--bg);color:var(--ink);width:min(720px,100%);max-height:94vh;overflow:auto;border-radius:20px 20px 0 0;padding:16px 16px calc(18px + env(safe-area-inset-bottom));box-sizing:border-box;font-size:15px;line-height:1.5}@media (min-width:700px){#hxDlg .sh{border-radius:20px}}' +
    '#hxDlg .hd{display:flex;align-items:center;gap:8px}#hxDlg .hd h3{flex:1;margin:0;font-size:19px}#hxDlg .x{all:unset;cursor:pointer;font-size:28px;padding:0 8px}' +
    '#hxDlg .it{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin:10px 0}#hxDlg .it.r{border-color:#2b8a3e}#hxDlg .it.f{border-color:var(--red)}' +
    '#hxDlg input[type=text]{width:100%;box-sizing:border-box;font:inherit;font-size:16px;min-height:42px;padding:6px 10px;border:1.5px solid var(--line);border-radius:10px;background:var(--bg);color:inherit;margin-top:6px}' +
    '#hxDlg .op{display:block;width:100%;text-align:left;font:inherit;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);border-radius:10px;padding:8px 12px;margin:6px 0;cursor:pointer}#hxDlg .op[aria-pressed=true]{border-color:var(--blue);background:color-mix(in srgb,var(--blue) 12%,var(--bg))}' +
    '#hxDlg .fb{font-size:14px;margin-top:6px}#hxDlg .fb.r{color:#2b8a3e}#hxDlg .fb.f{color:var(--red)}#hxDlg .btn2{font:inherit;font-weight:600;min-height:44px;padding:8px 16px;border-radius:12px;border:1.5px solid var(--blue);background:var(--blue);color:#fff;cursor:pointer;margin-top:8px}';
  document.head.appendChild(css);

  var dlg = null, cur = null;
  function open(x, hk) {
    cur = { x: x, hk: hk, ans: {}, done: false };
    if (!dlg) { dlg = document.createElement('div'); dlg.id = 'hxDlg'; document.body.appendChild(dlg); }
    draw();
  }
  function close() { if (dlg) { dlg.remove(); dlg = null; } }
  function draw() {
    var x = cur.x, h = '<div class="sh" role="dialog" aria-modal="true" aria-labelledby="hxH"><div class="hd"><h3 id="hxH">📝 ' + esc(x.title || 'Hausaufgabe') + '</h3><button type="button" class="x" data-hxx aria-label="Schließen">×</button></div>' + (x.src ? '<p class="meta">Aus: ' + esc(x.src) + '</p>' : '');
    (x.writes || []).forEach(function (w, i) {
      var v = cur.ans['w' + i] || '', st = cur.done ? (ok(w, v) ? 'r' : 'f') : '';
      h += '<div class="it ' + st + '"><b>' + (i + 1) + '.</b> ' + esc(w.prompt) + '<input type="text" data-hxw="' + i + '" value="' + esc(v) + '" autocomplete="off" spellcheck="false"' + (cur.done ? ' disabled' : '') + '>' +
        (cur.done ? '<div class="fb ' + st + '">' + (st === 'r' ? '✓ richtig' : '✗ Lösung: ' + esc(w.model || '')) + '</div>' : '') + '</div>';
    });
    (x.quiz || []).forEach(function (q, i) {
      var v = cur.ans['q' + i], st = cur.done ? (v === q.a ? 'r' : 'f') : '';
      h += '<div class="it ' + st + '"><b>' + ((x.writes || []).length + i + 1) + '.</b> ' + esc(q.q) + (q.o || []).map(function (o, j) { return '<button type="button" class="op" data-hxq="' + i + '" data-j="' + j + '" aria-pressed="' + (v === j) + '"' + (cur.done ? ' disabled' : '') + '>' + esc(o) + '</button>'; }).join('') +
        (cur.done ? '<div class="fb ' + st + '">' + (st === 'r' ? '✓ richtig' : '✗ richtig wäre: ' + esc((q.o || [])[q.a])) + (q.why ? ' – ' + esc(q.why) : '') + '</div>' : '') + '</div>';
    });
    if (!cur.done) h += '<button type="button" class="btn2" data-hxcheck>Prüfen</button>';
    else { var r = score(); h += '<p><b>' + r.ok + ' von ' + r.n + ' richtig (' + Math.round(r.ok / r.n * 100) + ' %).</b> ' + (r.ok / r.n >= 0.8 ? 'Hausaufgabe abgehakt ✓' : 'Ab 80 % wird die Hausaufgabe abgehakt.') + '</p><button type="button" class="btn2" data-hxagain>Nochmal</button>'; }
    dlg.innerHTML = h + '</div>'; if (window.fixInk) fixInk(dlg);
  }
  function score() { var x = cur.x, n = 0, k = 0; (x.writes || []).forEach(function (w, i) { n++; if (ok(w, cur.ans['w' + i] || '')) k++; }); (x.quiz || []).forEach(function (q, i) { n++; if (cur.ans['q' + i] === q.a) k++; }); return { n: n || 1, ok: k }; }
  function markDone(hk) {
    var cb = document.querySelector('input[type=checkbox][data-k="' + (window.CSS && CSS.escape ? CSS.escape(hk) : hk) + '"]');
    if (cb && !cb.checked) { cb.checked = true; cb.dispatchEvent(new Event('change', { bubbles: true })); }
  }
  document.addEventListener('click', function (ev) {
    var t = ev.target; if (!t.closest) return;
    var b = t.closest('[data-hxopen]'); if (b) { var x = HX.find(function (y) { return y.id === b.dataset.hxopen; }); if (x) open(x, b.dataset.tk); return; }
    if (!dlg || !dlg.contains(t)) return;
    if (t === dlg || t.closest('[data-hxx]')) return close();
    var q = t.closest('[data-hxq]'); if (q && !cur.done) { cur.ans['q' + q.dataset.hxq] = +q.dataset.j; draw(); return; }
    if (t.closest('[data-hxcheck]')) { dlg.querySelectorAll('[data-hxw]').forEach(function (i) { cur.ans['w' + i.dataset.hxw] = i.value; }); cur.done = true; var r = score(); if (r.ok / r.n >= 0.8 && cur.hk) markDone(cur.hk); draw(); return; }
    if (t.closest('[data-hxagain]')) { cur.ans = {}; cur.done = false; draw(); }
  });
  document.addEventListener('input', function (ev) { if (dlg && ev.target.hasAttribute && ev.target.hasAttribute('data-hxw')) cur.ans['w' + ev.target.dataset.hxw] = ev.target.value; });
  document.addEventListener('keydown', function (ev) { if (dlg && ev.key === 'Escape') close(); });
  window.HWX = { find: find };
})();
