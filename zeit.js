/* Lernzeit-Uhr oben: zeigt pro Tag die echte Lernzeit – Üben in der App (Fragen, Karteikarten, Tests, Lerneinheiten, Latein-Training,
   Hausaufgaben bearbeiten) plus Hausaufgaben auf Papier mit dem Timer. Spiele, Einstellungen und das Bauen der App in Claude zählen nicht.
   Geschenke oder Sonderregeln der Serie ändern hier nichts: es zählt nur die echte Zeit. */
(function () {
  'use strict';
  var HK = 'hw-zeit-v1', MAXRUN = 3 * 3600;
  function key(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function hw() { var h = null; try { h = JSON.parse(localStorage.getItem(HK)); } catch (e) {} if (!h || typeof h !== 'object') h = {}; if (!h.d || typeof h.d !== 'object') h.d = {}; return h; }
  function hwSave(h) { try { localStorage.setItem(HK, JSON.stringify(h)); } catch (e) {} }
  function appD() { try { if (window.STREAK && STREAK.data && STREAK.data.d) return STREAK.data.d; var z = JSON.parse(localStorage.getItem('lern-zeit-v1') || '{}'); return (z && z.d) || {}; } catch (e) { return {}; } }
  function running(h) { return h.run ? Math.min(MAXRUN, Math.max(0, Math.round((Date.now() - h.run) / 1000))) : 0; }
  function day(k) { var h = hw(), a = +appD()[k] || 0, b = +h.d[k] || 0; if (k === key(new Date())) b += running(h); return { app: a, hw: b, sum: a + b }; }
  function fm(sec) { var m = Math.floor(sec / 60); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min'; }
  function stop() { var h = hw(); if (!h.run) return; var s = running(h), k = key(new Date(h.run)); h.d[k] = (+h.d[k] || 0) + s; h.run = null; hwSave(h); }

  /* Zeit in den neuen Übungsfenstern (Latein-Training, Hausaufgaben bearbeiten, Schreibwerkstatt) zählt wie Üben in der App */
  var last = Date.now();
  ['pointerdown', 'keydown', 'input', 'scroll', 'touchstart'].forEach(function (t) { document.addEventListener(t, function () { last = Date.now(); }, { passive: true, capture: true }); });
  setInterval(function () {
    if (document.visibilityState !== 'visible' || (document.hasFocus && !document.hasFocus()) || Date.now() - last > 30000) return;
    if (!document.querySelector('#ldDlg .card, #ldDlg form, #hxDlg .it, #swDlg textarea')) return;
    try { var z = window.STREAK && STREAK.data; if (!z) return; z.d = z.d || {}; var k = key(new Date()); z.d[k] = (+z.d[k] || 0) + 5; localStorage.setItem('lern-zeit-v1', JSON.stringify(z)); STREAK.paint(); } catch (e) {}
  }, 5000);

  var css = document.createElement('style');
  css.textContent = '.ztb{all:unset;box-sizing:border-box;cursor:pointer;flex:none;display:inline-flex;align-items:center;gap:5px;font:600 14px/1 Rubik,system-ui,sans-serif;padding:7px 10px;border-radius:99px;border:1.5px solid var(--line);background:var(--card);color:var(--ink);white-space:nowrap}.ztb:focus-visible{outline:3px solid var(--blue);outline-offset:2px}.ztb.run{border-color:var(--blue)}.ztb .zd{width:8px;height:8px;border-radius:50%;background:var(--red);display:none}.ztb.run .zd{display:inline-block;animation:ztP 1.2s ease-in-out infinite}@keyframes ztP{50%{opacity:.3}}' +
    '#ztDlg{position:fixed;inset:0;z-index:70;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center}@media (min-width:700px){#ztDlg{align-items:center}}' +
    '#ztDlg .sh{background:var(--bg);color:var(--ink);width:min(560px,100%);max-height:92vh;overflow:auto;border-radius:20px 20px 0 0;padding:16px 16px calc(18px + env(safe-area-inset-bottom));box-sizing:border-box;font-size:15px;line-height:1.5}@media (min-width:700px){#ztDlg .sh{border-radius:20px}}' +
    '#ztDlg .hd{display:flex;align-items:center;gap:8px}#ztDlg .hd h3{flex:1;margin:0;font-size:19px}#ztDlg .x{all:unset;cursor:pointer;font-size:28px;padding:0 8px}' +
    '#ztDlg .big{font-size:44px;font-weight:700;line-height:1.1;margin:8px 0 2px}#ztDlg .grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0}#ztDlg .grid>div{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:8px 12px}#ztDlg .grid b{display:block;font-size:20px}' +
    '#ztDlg .b{font:inherit;font-weight:600;min-height:46px;padding:8px 16px;border-radius:12px;border:1.5px solid var(--blue);background:var(--blue);color:#fff;cursor:pointer;width:100%}#ztDlg .b.s{background:var(--card);color:var(--blue)}' +
    '#ztDlg .wk{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;align-items:end;height:130px;margin-top:10px}#ztDlg .wk>div{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;font-size:11px;gap:3px}#ztDlg .wk i{display:block;width:100%;border-radius:6px 6px 0 0;background:var(--blue)}#ztDlg .wk i.h{background:color-mix(in srgb,var(--blue) 45%,var(--card))}#ztDlg .wk .t{font-weight:700}' +
    '#ztDlg .leg{display:flex;gap:14px;font-size:12px;color:var(--soft);margin-top:6px}#ztDlg .leg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:4px;vertical-align:-1px;background:var(--blue)}#ztDlg .leg i.h{background:color-mix(in srgb,var(--blue) 45%,var(--card))}#ztDlg .meta{color:var(--soft);font-size:13px}';
  document.head.appendChild(css);

  function btn() {
    var hd = document.querySelector('.hd-r'); if (!hd) return null;
    var b = document.getElementById('ztBtn');
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'ztBtn'; b.className = 'ztb'; b.addEventListener('click', open); var s = document.getElementById('streakBtn'); hd.insertBefore(b, s ? s.nextSibling : hd.firstChild); }
    return b;
  }
  function paint() {
    var b = btn(); if (!b) return; var h = hw(), t = day(key(new Date()));
    var html = '<span class="zd" aria-hidden="true"></span><span aria-hidden="true">⏱</span>' + fm(t.sum);
    if (b.dataset.h !== html) { b.innerHTML = html; b.dataset.h = html; }
    b.classList.toggle('run', !!h.run);
    b.setAttribute('aria-label', 'Echte Lernzeit heute: ' + fm(t.sum) + (h.run ? ', Hausaufgaben-Timer läuft' : ''));
    if (dlg) draw();
  }
  var dlg = null;
  function open() { if (!dlg) { dlg = document.createElement('div'); dlg.id = 'ztDlg'; document.body.appendChild(dlg); } draw(); }
  function close() { if (dlg) { dlg.remove(); dlg = null; } }
  function draw() {
    var h = hw(), k0 = key(new Date()), t = day(k0), days = [], mx = 1;
    for (var i = 6; i >= 0; i--) { var d = new Date(); d.setDate(d.getDate() - i); var k = key(d), v = day(k); v.k = k; v.wd = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][d.getDay()]; days.push(v); mx = Math.max(mx, v.sum); }
    var wsum = days.reduce(function (a, v) { return a + v.sum; }, 0);
    var hh = '<div class="sh" role="dialog" aria-modal="true" aria-labelledby="ztH"><div class="hd"><h3 id="ztH">⏱ Echte Lernzeit</h3><button type="button" class="x" data-ztx aria-label="Schließen">×</button></div>' +
      '<div class="meta">Heute insgesamt</div><div class="big">' + fm(t.sum) + '</div>' +
      '<div class="grid"><div><span class="meta">Üben in der App</span><b>' + fm(t.app) + '</b><span class="meta">Tests, Proben, Vokabeln, Hausaufgaben in der App</span></div><div><span class="meta">Hausaufgaben (Timer)</span><b>' + fm(t.hw) + '</b><span class="meta">auf Papier, im Heft, im Buch</span></div></div>' +
      (h.run ? '<button type="button" class="b" data-ztstop>⏹ Hausaufgaben-Timer stoppen (' + fm(running(h)) + ')</button>' : '<button type="button" class="b" data-ztstart>▶ Hausaufgaben-Timer starten</button>') +
      '<p class="meta">Starte den Timer, wenn du Hausaufgaben außerhalb der App machst, und stoppe ihn danach. Er stoppt spätestens nach 3 Stunden von selbst.</p>' +
      '<h4 style="margin:14px 0 0">Letzte 7 Tage · ' + fm(wsum) + '</h4><div class="wk">' + days.map(function (v) {
        return '<div title="' + esc(v.k + ': ' + fm(v.sum)) + '"><span>' + Math.round(v.sum / 60) + '</span><i class="h" style="height:' + Math.round(v.hw / mx * 90) + 'px"></i><i style="height:' + Math.round(v.app / mx * 90) + 'px;border-radius:0' + (v.hw ? '' : ';border-radius:6px 6px 0 0') + '"></i><span class="' + (v.k === k0 ? 't' : '') + '">' + v.wd + '</span></div>';
      }).join('') + '</div><div class="leg"><span><i></i>App</span><span><i class="h"></i>Hausaufgaben-Timer</span><span>Zahlen = Minuten</span></div>' +
      '<p class="meta">Gezählt wird nur, wenn du wirklich übst: bei Fragen, Karteikarten, Tests, Lerneinheiten und Übungsfenstern, und nur solange du etwas tust (nach 30 Sekunden ohne Eingabe pausiert die Uhr). Spiele, Kalender, Einstellungen und das Programmieren der App in Claude zählen nicht. Sonderregeln der Serie ändern an dieser Zahl nichts.</p></div>';
    dlg.innerHTML = hh; if (window.fixInk) fixInk(dlg);
  }
  document.addEventListener('click', function (ev) {
    if (!dlg || !dlg.contains(ev.target)) return; var t = ev.target;
    if (t === dlg || t.closest('[data-ztx]')) return close();
    if (t.closest('[data-ztstart]')) { var h = hw(); h.run = Date.now(); hwSave(h); paint(); return; }
    if (t.closest('[data-ztstop]')) { stop(); paint(); }
  });
  document.addEventListener('keydown', function (ev) { if (dlg && ev.key === 'Escape') close(); });
  (function chk() { var h = hw(); if (h.run && (Date.now() - h.run) / 1000 >= MAXRUN) stop(); })();
  paint(); setInterval(function () { var h = hw(); if (h.run && (Date.now() - h.run) / 1000 >= MAXRUN) stop(); paint(); }, 5000);
  var rq = 0; new MutationObserver(function () { if (!document.getElementById('ztBtn') && !rq) rq = requestAnimationFrame(function () { rq = 0; paint(); }); }).observe(document.body, { childList: true, subtree: true });
  window.ZEIT = { day: day, open: open };
})();
