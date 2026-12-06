/* Tagesphasen: Die Startseite stellt sich nach der Tageszeit um.
   Morgens (7:00 bis zur 1. Stunde): Hausaufgaben für heute und Vorbereitung auf die Stunden zuerst.
   Schulzeit: direkt zur Vorbereitung auf die jetzige und die nächste Stunde.
   Sonst (Nachmittag, Abend, Wochenende, Ferien): Hausaufgaben, Lernen und Schulaufgaben-Vorbereitung.
   Dazu: Fortschrittsring, sanfte Übergänge und eine kleine Belohnung beim Abhaken. */
(function () {
  var DATA = {}; try { DATA = JSON.parse(document.getElementById('app-data').textContent); } catch (e) {}
  var TT = DATA.timetable, card = document.getElementById('phaseCard'), sec = document.querySelector('[data-sec="start"]');
  if (!card || !sec) return;
  function pad(n) { return String(n).padStart(2, '0'); }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function mins(t) { var m = /(\d+):(\d+)/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rel() { try { var p = JSON.parse(localStorage.getItem('klasse-prefs') || '{}'); return { eth: 'Ethik', rk: 'Kath. Religionslehre', ev: 'Evang. Religionslehre' }[p.rel] || 'Ethik'; } catch (e) { return 'Ethik'; } }
  function name(c) { return c === 'Rel' ? rel() : c === 'Sm' ? 'Sport' : (TT && TT.names && TT.names[c]) || c; }
  var SHORT = { 'Mathematik': 'Mathe', 'Geschichte': 'Gesch.', 'Biologie': 'Bio', 'Informatik': 'Info', 'Chemie-/Physik-Übung': 'C/Ph-Üb.', 'Kath. Religionslehre': 'Religion', 'Evang. Religionslehre': 'Religion' };
  var NOPREP = { Sm: 1, Big: 1, Mod: 1 };
  /* heutige Stunden: [{c, n, r, a, b}] (a/b = Beginn/Ende in Minuten) */
  function lessons(d) {
    var wd = d.getDay(), out = [];
    if (!TT || wd < 1 || wd > 5) return out;
    try { if (window.FER_ON && window.FER_ON(iso(d))) return out; } catch (e) {}
    var row = TT.days[wd] || [], H = window.TT_HIDE || {};
    row.forEach(function (c, r) { if (!c || H[wd + '-' + r] || !TT.periods[r]) return; out.push({ c: c, n: name(c), r: r, a: mins(TT.periods[r][0]), b: mins(TT.periods[r][1]) }); });
    return out;
  }
  function phaseNow() {
    var d = new Date(), now = d.getHours() * 60 + d.getMinutes(), L = lessons(d);
    if (!L.length) return { p: 'frei', L: L, now: now };
    var first = L[0].a, last = L[L.length - 1].b;
    if (now >= 7 * 60 && now < first) return { p: 'morgen', L: L, now: now };
    if (now >= first && now < last) return { p: 'schule', L: L, now: now };
    return { p: 'frei', L: L, now: now };
  }
  /* Reihenfolge der Startseite je Phase */
  var ORDER = {
    morgen: ['phaseCard', 'hwBox', 'nextLes', 'hero', 'overdueWrap', 'today', 'lpBox'],
    schule: ['phaseCard', 'nextLes', 'hwBox', 'hero', 'today', 'overdueWrap', 'lpBox'],
    /* der Schulaufgaben-Countdown steht direkt über der Schulaufgaben-Vorbereitung (Fällig + Heute lernen) */
    frei: ['phaseCard', 'hwBox', 'hero', 'overdueWrap', 'today', 'lpBox', 'nextLes']
  };
  function el(k) { return k === 'today' ? sec.querySelector('[data-fold="today"]') : document.getElementById(k); }
  var css = document.createElement('style');
  css.textContent =
    '[data-sec="start"]:not([hidden]){display:flex;flex-direction:column}[data-sec="start"]>*{transition:opacity .35s}' +
    '#phaseCard{margin:16px 0 4px;border-radius:20px;padding:16px 18px;color:#fff;position:relative;overflow:hidden;box-shadow:0 10px 28px color-mix(in srgb,var(--blue) 35%,transparent);animation:phIn .5s cubic-bezier(.2,.8,.3,1)}' +
    '#phaseCard.morgen{background:linear-gradient(135deg,#f59f00,#f76707 55%,var(--blue))}#phaseCard.schule{background:linear-gradient(135deg,var(--blue),color-mix(in srgb,var(--blue) 60%,#1c3d8f))}#phaseCard.frei{background:linear-gradient(135deg,color-mix(in srgb,var(--blue) 75%,#5f3dc4),#5f3dc4 60%,#1864ab)}' +
    '#phaseCard::after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 35%,rgba(255,255,255,.18) 50%,transparent 65%);background-size:250% 100%;animation:phShine 6s linear infinite;pointer-events:none}' +
    '#phaseCard,#phaseCard *{text-shadow:none!important;filter:none}#phaseCard h2{text-shadow:0 1px 3px rgba(0,0,0,.18)!important}#phaseCard .ph1{display:flex;align-items:center;gap:14px}#phaseCard .phg{flex:1;min-width:0}#phaseCard .phk{font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;opacity:.85}#phaseCard h2{margin:2px 0 0;font-size:22px;line-height:1.15;color:#fff}#phaseCard .phs{font-size:14px;opacity:.92;margin-top:2px}' +
    '#phaseCard .ring{width:62px;height:62px;flex:none;position:relative}#phaseCard .ring svg{width:100%;height:100%;transform:rotate(-90deg)}#phaseCard .ring circle{fill:none;stroke-width:7}#phaseCard .ring .bg{stroke:rgba(255,255,255,.25)}#phaseCard .ring .fg{stroke:#fff;stroke-linecap:round;transition:stroke-dashoffset .8s cubic-bezier(.2,.8,.3,1)}#phaseCard .ring b{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.05;font-size:15px}#phaseCard .ring b small{font-size:10px;font-weight:600;opacity:.85}#phaseCard .ring{width:66px;height:66px}' +
    '#phaseCard .phb{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;position:relative;z-index:1}#phaseCard .phb button{all:unset;cursor:pointer;background:rgba(255,255,255,.18);border:1.5px solid rgba(255,255,255,.55);border-radius:12px;padding:8px 12px;font-weight:600;font-size:14px;display:flex;flex-direction:column;line-height:1.2;transition:transform .15s,background .15s}#phaseCard .phb button small{font-weight:500;font-size:11.5px;opacity:.85}' +
    '#phaseCard .phb button:hover{background:rgba(255,255,255,.28)}#phaseCard .phb button:active{transform:scale(.96)}#phaseCard .phb button.big{background:#fff;color:var(--blue);border-color:#fff;font-size:16px;padding:10px 16px}#phaseCard .phb button.big small{color:var(--soft)}#phaseCard .phb button.now{outline:3px solid #fff;outline-offset:2px}#phaseCard .phb button.past{opacity:.55}' +
    '#phaseCard .phb button:focus-visible{outline:3px solid #fff;outline-offset:2px}' +
    '@keyframes phIn{from{opacity:0;transform:translateY(10px) scale(.98)}}@keyframes phShine{from{background-position:120% 0}to{background-position:-120% 0}}' +
    '.phfly{position:fixed;z-index:300;pointer-events:none;font-size:18px;animation:phFly .9s cubic-bezier(.2,.7,.3,1) forwards}@keyframes phFly{0%{transform:translate(-50%,-50%) scale(.3);opacity:1}100%{transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) scale(1);opacity:0}}' +
    '.task.phpop input:checked{animation:phChk .45s cubic-bezier(.3,1.6,.5,1)}@keyframes phChk{0%{transform:scale(.6)}60%{transform:scale(1.25)}100%{transform:scale(1)}}.task.phpop{animation:phRow .6s ease}@keyframes phRow{0%{background:color-mix(in srgb,var(--blue) 18%,transparent)}100%{background:transparent}}' +
    '.phdone{position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);z-index:260;background:var(--card);color:var(--ink);border-radius:20px;padding:18px 26px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.35);animation:phPop .5s cubic-bezier(.3,1.6,.5,1),phOut .5s 2.4s forwards;font-weight:700;font-size:18px}.phdone div{font-size:54px;line-height:1.1}@keyframes phPop{from{transform:translate(-50%,-50%) scale(.5);opacity:0}}@keyframes phOut{to{opacity:0;transform:translate(-50%,-60%)}}' +
    '@media (prefers-reduced-motion:reduce){#phaseCard,#phaseCard::after,.phfly,.task.phpop,.task.phpop input,.phdone{animation:none!important}}';
  document.head.appendChild(css);

  function hwCounts() {
    var all = document.querySelectorAll('#hwBox input[data-k]'), open = document.querySelectorAll('#hwBox input[data-k]:not(:checked)');
    return { all: all.length, open: open.length };
  }
  /* heute Erledigtes merken – auch fällige Aufgaben, die nach dem Abhaken aus der Liste verschwinden */
  function doneLog() { var t = iso(new Date()), v = null; try { v = JSON.parse(localStorage.getItem('ph-done') || 'null'); } catch (e) {} if (!v || v.d !== t || !Array.isArray(v.k)) v = { d: t, k: [] }; return v; }
  function doneMark(k, on) { var v = doneLog(), i = v.k.indexOf(k); if (on && i < 0) v.k.push(k); if (!on && i >= 0) v.k.splice(i, 1); v.k = v.k.slice(-300); try { localStorage.setItem('ph-done', JSON.stringify(v)); } catch (e) {} }
  function taskCounts() {
    var done = {}, open = {};
    doneLog().k.forEach(function (k) { done[k] = 1; });
    document.querySelectorAll('#today input[data-k], #hwBox input[data-k], #overdue input[data-k]').forEach(function (i) { if (i.checked) done[i.dataset.k] = 1; else open[i.dataset.k] = 1; });
    Object.keys(open).forEach(function (k) { delete done[k]; });
    var d = Object.keys(done).length, o = Object.keys(open).length;
    return { all: d + o, done: d };
  }
  function ring(c) {
    var p = c.all ? c.done / c.all : 0, R = 26, L = 2 * Math.PI * R;
    return '<div class="ring" title="' + c.done + ' von ' + c.all + ' Aufgaben erledigt"><svg viewBox="0 0 62 62"><circle class="bg" cx="31" cy="31" r="' + R + '"/><circle class="fg" cx="31" cy="31" r="' + R + '" stroke-dasharray="' + L.toFixed(1) + '" stroke-dashoffset="' + (L * (1 - p)).toFixed(1) + '"/></svg><b>' + (c.all ? '<span>' + Math.round(p * 100) + '%</span><small>' + c.done + '/' + c.all + '</small>' : '✓') + '</b></div>';
  }
  function nextSA() {
    var t = iso(new Date()), best = null;
    (DATA.exams || []).forEach(function (e) { if (/Schulaufgabe/i.test(e.type || '') && e.date >= t && !(window.EXAM_DONE && window.EXAM_DONE(e)) && (!best || e.date < best.date)) best = e; });
    if (!best) return null;
    var n = Math.round((new Date(best.date + 'T12:00:00') - new Date(t + 'T12:00:00')) / 864e5);
    return { e: best, n: n };
  }
  function fmt(m) { return Math.floor(m / 60) + ':' + pad(m % 60); }
  function lbtn(l, cls, label) { return '<button type="button" class="' + cls + '" data-phprep="' + esc(l.n) + '">' + esc(label || (SHORT[l.n] || l.n)) + '<small>' + (l.r + 1) + '. Std · ' + fmt(l.a) + '</small></button>'; }
  var lastKey = '';
  function paint(force) {
    var ph = phaseNow(), c = taskCounts(), hw = hwCounts(), h = '', d = new Date();
    var prep = ph.L.filter(function (l) { return !NOPREP[l.c]; }), seen = {}; prep = prep.filter(function (l) { if (seen[l.n]) return false; seen[l.n] = 1; return true; });
    if (ph.p === 'morgen') {
      h = '<div class="ph1"><div class="phg"><div class="phk">☀️ Guten Morgen · bis ' + fmt(ph.L[0].a) + '</div><h2>' + (hw.open ? hw.open + ' Hausaufgabe' + (hw.open === 1 ? '' : 'n') + ' checken' : 'Bereit für heute?') + '</h2><div class="phs">Schau kurz rein, was in den Stunden heute dran war.</div></div>' + ring(c) + '</div>' +
        '<div class="phb">' + prep.map(function (l, i) { return lbtn(l, i === 0 ? 'big' : ''); }).join('') + '</div>';
    } else if (ph.p === 'schule') {
      var cur = ph.L.find(function (l) { return ph.now >= l.a && ph.now < l.b; }), nxt = ph.L.find(function (l) { return l.a > ph.now && (!cur || l.n !== cur.n || l.r > cur.r + 1); });
      if (nxt && cur && nxt.n === cur.n) nxt = ph.L.find(function (l) { return l.a > ph.now && l.n !== cur.n; });
      var main = cur && !NOPREP[cur.c] ? cur : nxt;
      h = '<div class="ph1"><div class="phg"><div class="phk">📚 Schulzeit' + (cur ? ' · ' + (cur.r + 1) + '. Stunde' : ' · Pause') + '</div><h2>' + (main ? (main === cur ? 'Jetzt: ' : 'Gleich: ') + esc(main.n) : 'Gleich geht’s weiter') + '</h2><div class="phs">' + (nxt && main !== nxt ? 'Danach: ' + esc(nxt.n) + ' um ' + fmt(nxt.a) : cur ? 'bis ' + fmt(cur.b) : '') + '</div></div>' + ring(c) + '</div>' +
        '<div class="phb">' + (main ? lbtn(main, 'big', 'Vorbereiten: ' + (SHORT[main.n] || main.n)) : '') + (nxt && nxt !== main && !NOPREP[nxt.c] ? lbtn(nxt, '', 'Danach: ' + (SHORT[nxt.n] || nxt.n)) : '') + '</div>';
    } else {
      var sa = nextSA(), hr = d.getHours(), gr = hr < 11 ? '☀️ Guten Morgen' : hr < 17 ? '🌤️ Lernzeit' : '🌙 Guten Abend', todo = c.all - c.done;
      h = '<div class="ph1"><div class="phg"><div class="phk">' + gr + '</div><h2>' + (todo ? 'Noch ' + todo + ' Aufgabe' + (todo === 1 ? '' : 'n') + ' für heute' : c.all ? 'Alles erledigt – stark! 🎉' : 'Heute ist nichts geplant') + '</h2><div class="phs">' + (hw.open ? hw.open + ' Hausaufgabe' + (hw.open === 1 ? '' : 'n') + ' offen' + (sa ? ' · ' : '') : '') + (sa ? esc(sa.e.subject) + '-Schulaufgabe ' + (sa.n === 0 ? 'heute' : sa.n === 1 ? 'morgen' : 'in ' + sa.n + ' Tagen') : '') + '</div></div>' + ring(c) + '</div>' +
        (todo ? '<div class="phb"><button type="button" class="big" data-phgo>' + (hw.open ? 'Mit den Hausaufgaben anfangen' : 'Jetzt loslegen') + '<small>' + (hw.open ? 'oben in der Liste' : 'nächste offene Aufgabe') + '</small></button></div>' : '');
    }
    var key = ph.p + '|' + h;
    card.className = ph.p; card.hidden = false;
    if (force || key !== lastKey) { lastKey = key; card.innerHTML = h; }
    /* Reihenfolge */
    (ORDER[ph.p] || ORDER.frei).forEach(function (k, i) { var e = el(k); if (e) e.style.order = i; });
    document.documentElement.dataset.phase = ph.p;
    return ph;
  }
  card.addEventListener('click', function (e) {
    var b = e.target.closest('[data-phprep]');
    if (b) { if (window.LX && LX.show(b.dataset.phprep)) return; var nb = document.querySelector('.mainnav [data-main=last]'); if (nb) nb.click(); return; }
    if (e.target.closest('[data-phgo]')) {
      var t = document.querySelector('#hwBox .task:not(.done)') || document.querySelector('#overdue .task:not(.done)') || document.querySelector('#today .task:not(.done)');
      if (!t) return; t.scrollIntoView({ behavior: 'smooth', block: 'center' }); t.classList.add('phpop'); setTimeout(function () { t.classList.remove('phpop'); }, 700);
      var go = t.querySelector('.go'); if (go && !t.closest('#hwBox')) setTimeout(function () { go.focus(); }, 400);
    }
  });
  /* Schulzeit: einmal pro Stunde (bzw. Pause) direkt zur Vorbereitung weiterleiten, wenn die App auf der Startseite geöffnet wird */
  function autoPrep(ph) {
    if (ph.p !== 'schule' || !window.LX) return;
    var startOn = document.querySelector('.mainnav [data-main=start][aria-selected=true]'); if (!startOn) return;
    if (document.querySelector('#modal:not([hidden]),#pt:not([hidden]),#lsPop:not([hidden]),#exPop:not([hidden]),#chess:not([hidden]),#watchPop,#chatWin')) return;
    var cur = ph.L.find(function (l) { return ph.now >= l.a && ph.now < l.b; }), nxt = ph.L.find(function (l) { return l.a > ph.now; }), t = cur && !NOPREP[cur.c] ? cur : nxt;
    if (!t || NOPREP[t.c]) return;
    var k = iso(new Date()) + '|' + t.r; try { if (localStorage.getItem('phase-auto') === k) return; localStorage.setItem('phase-auto', k); } catch (e) { return; }
    try { LX.show(t.n); } catch (e) {}
  }
  /* Aufgaben, die durch Bearbeiten (Quiz, Karteikarten, Schreiben …) automatisch abgehakt werden, zählen auch – inkl. fälliger, die danach aus der Liste verschwinden */
  window.addEventListener('taskdone', function (e) { var k = e.detail; if (!k) return; var inList = Array.prototype.some.call(document.querySelectorAll('#today input[data-k], #hwBox input[data-k], #overdue input[data-k]'), function (i) { return i.dataset.k === k; }); if (inList) { doneMark(k, true); setTimeout(paint, 80); } });
  /* Belohnung beim Abhaken */
  function burst(x, y) {
    var E = ['✨', '⭐', '✓', '💫', '🎉', '✨'];
    E.forEach(function (s, i) { var d = document.createElement('div'), a = i / E.length * Math.PI * 2 + Math.random() * .5, r = 40 + Math.random() * 30; d.className = 'phfly'; d.textContent = s; d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.setProperty('--dx', Math.cos(a) * r + 'px'); d.style.setProperty('--dy', Math.sin(a) * r - 20 + 'px'); document.body.appendChild(d); setTimeout(function () { d.remove(); }, 1000); });
  }
  document.addEventListener('change', function (e) {
    var i = e.target; if (!i.dataset || !i.dataset.k || !i.closest('#today, #hwBox, #overdue')) return;
    doneMark(i.dataset.k, i.checked);
    if (!i.checked) { setTimeout(paint, 60); return; }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setTimeout(paint, 50); return; }
    var t = i.closest('.task'); if (t) { t.classList.remove('phpop'); void t.offsetWidth; t.classList.add('phpop'); }
    var r = i.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2);
    try { if (navigator.vibrate) navigator.vibrate(15); } catch (er) {}
    setTimeout(function () {
      var c = paint(); var tc = taskCounts();
      if (tc.all && tc.done === tc.all) { var d = document.createElement('div'); d.className = 'phdone'; d.innerHTML = '<div>🏆</div>Alles erledigt für heute!'; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 3000); }
    }, 60);
  }, true);
  /* Lange Listen kürzen: die ersten 6 Aufgaben, Rest hinter „Alle anzeigen“ */
  var MORE = {}; try { MORE = JSON.parse(sessionStorage.getItem('ph-more') || '{}') || {}; } catch (e) {}
  function shorten(id, n) {
    var box = document.getElementById(id); if (!box) return;
    var rows = Array.prototype.filter.call(box.children, function (c) { return c.classList && c.classList.contains('task'); });
    var btn = box.nextElementSibling && box.nextElementSibling.classList.contains('phmore') ? box.nextElementSibling : null;
    if (rows.length <= n + 1) { rows.forEach(function (r) { r.classList.remove('phhide'); }); if (btn) btn.remove(); return; }
    var all = !!MORE[id];
    rows.forEach(function (r, i) { var h = !all && i >= n; if (r.classList.contains('phhide') !== h) r.classList.toggle('phhide', h); });
    var txt = all ? 'Weniger anzeigen ▴' : 'Alle ' + rows.length + ' anzeigen · noch ' + (rows.length - n) + ' ▾';
    if (!btn) { btn = document.createElement('button'); btn.type = 'button'; btn.className = 'phmore'; btn.addEventListener('click', function () { MORE[id] = !MORE[id]; try { sessionStorage.setItem('ph-more', JSON.stringify(MORE)); } catch (e) {} shorten(id, n); if (!MORE[id]) box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }); box.parentNode.insertBefore(btn, box.nextSibling); }
    if (btn.textContent !== txt) btn.textContent = txt;
  }
  var css2 = document.createElement('style');
  css2.textContent =
    '.startsec .task.phhide{display:none}.startsec .phmore{all:unset;box-sizing:border-box;display:block;width:100%;text-align:center;cursor:pointer;margin:8px 0 0;padding:10px;border-radius:12px;font-weight:600;font-size:14px;color:var(--blue);background:color-mix(in srgb,var(--blue) 8%,var(--card));border:1px dashed color-mix(in srgb,var(--blue) 40%,var(--line))}.startsec .phmore:hover{background:color-mix(in srgb,var(--blue) 14%,var(--card))}' +
    /* einheitlichere Karten und Überschriften auf der Startseite */
    '.startsec h2{font-size:19px;margin:22px 2px 10px}.startsec .box{border-radius:16px;box-shadow:0 2px 12px rgba(0,0,0,.05);padding:4px 14px}' +
    '.startsec .fold .fcnt,.startsec .fold[open] .fcnt{display:inline-block;background:color-mix(in srgb,var(--blue) 14%,var(--card));color:var(--blue);font-weight:600;margin-left:auto}.startsec .fold .fcnt[hidden]{display:none}.startsec .fold>summary h2{display:flex;align-items:baseline;gap:8px;flex:1}' +
    '.startsec .task .tag{display:inline-block;background:color-mix(in srgb,var(--blue) 11%,var(--card));border-radius:99px;padding:1px 8px;margin:0 6px 2px 0;font-size:12px;line-height:1.6;vertical-align:1px}' +
    '.startsec .task{padding:11px 0;align-items:center}.startsec .task input{margin:0}.startsec .task .go{padding:4px 12px}' +
    /* Schulaufgaben-Countdown kompakter, damit die Aufgaben schneller sichtbar sind */
    '.startsec #hero .hero{padding:14px 18px;gap:2px 16px}.startsec #hero .hero .n{font-size:clamp(48px,13vw,64px)}.startsec #hero .hero .what{font-size:19px}.startsec #hero .hero .unit{font-size:17px}.startsec #hero{margin:12px 0 4px}';
  document.head.appendChild(css2);
  function tidy() { shorten('today', 6); shorten('overdue', 4); }
  /* aktuell halten */
  var mo = 0;
  new MutationObserver(function () { if (mo) return; mo = setTimeout(function () { mo = 0; paint(); tidy(); }, 120); }).observe(sec, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  setInterval(function () { var ph = paint(); autoPrep(ph); }, 30000);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { var ph = paint(); setTimeout(function () { autoPrep(ph); }, 800); } });
  setTimeout(function () { var ph = paint(true); setTimeout(function () { autoPrep(ph); }, 1500); }, 0);
  window.PHASE = { now: phaseNow, paint: paint };
})();
/* Weiter nach dem Neuladen: Wird die App aktualisiert (oder lädt sie neu), während eine Aufgabe offen ist,
   öffnet sie dieselbe Aufgabe danach wieder. Punkte für schon Gemachtes sind ohnehin gespeichert. */
(function () {
  var A = ['data-quiz', 'data-cards', 'data-learn', 'data-write', 'data-draw', 'data-duerun', 'data-errquiz', 'data-cp', 'data-tk', 'data-unit', 'data-did', 'data-sec', 'data-max', 'data-set'];
  var START = '[data-quiz],[data-cards],[data-learn],[data-write],[data-draw],[data-duerun],[data-errquiz],[data-cp]';
  var last = null;
  window.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest(START); if (!b || b.closest('#modal .sheet .top')) return;
    var o = {}; A.forEach(function (a) { if (b.hasAttribute(a)) o[a] = b.getAttribute(a); });
    var tab = document.querySelector('.mainnav [aria-selected=true]');
    last = { a: o, tab: tab ? tab.dataset.main : '', ts: Date.now() };
  }, true);
  function taskOpen() {
    var vis = function (id) { var e = document.getElementById(id); return e && !e.hidden && e.childElementCount && getComputedStyle(e).display !== 'none'; };
    return vis('modal') || vis('pt') || vis('lx');
  }
  function save() { try { if (last && taskOpen()) sessionStorage.setItem('task-resume', JSON.stringify({ a: last.a, tab: last.tab, ts: Date.now() })); else sessionStorage.removeItem('task-resume'); } catch (e) {} }
  window.addEventListener('pagehide', save); window.addEventListener('beforeunload', save);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') save(); });
  function sel(a) { return Object.keys(a).filter(function (k) { return /^data-(quiz|cards|learn|write|draw|duerun|errquiz|cp|tk|unit|did)$/.test(k); }).map(function (k) { return '[' + k + '="' + (window.CSS && CSS.escape ? CSS.escape(a[k]) : String(a[k]).replace(/"/g, '\\"')) + '"]'; }).join(''); }
  function resume() {
    var r = null; try { r = JSON.parse(sessionStorage.getItem('task-resume') || 'null'); sessionStorage.removeItem('task-resume'); } catch (e) {}
    if (!r || !r.a || Date.now() - r.ts > 10 * 60000) return;
    var tries = 0;
    (function go() {
      if (taskOpen()) return;
      var s = sel(r.a), b = s ? document.querySelector(s) : null;
      if (!b && tries++ < 8) return setTimeout(go, 500);
      if (!b) return;
      if (r.tab) { var nb = document.querySelector('.mainnav [data-main="' + r.tab + '"]'); if (nb && nb.getAttribute('aria-selected') !== 'true') nb.click(); }
      b.click();
      var t = document.createElement('div'); t.className = 'stoast'; t.textContent = 'Die App wurde aktualisiert – deine Aufgabe ist wieder offen.'; t.style.zIndex = '300'; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 4000);
    })();
  }
  setTimeout(resume, 1200);
})();
