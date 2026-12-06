/* Taschenrechner: Knopf „🧮“ oben in Aufgaben mit Zahlen (wie das PSE). Schwebendes Fenster, die Aufgabe bleibt sichtbar. */
(function () {
  /* sicherer Rechner ohne eval: + − × ÷ ^ ( ) √ π, Komma oder Punkt als Dezimalzeichen, "E" für ·10^ */
  function calc(src) {
    var s = String(src).replace(/\s+/g, '').replace(/,/g, '.').replace(/[×·*]/g, '*').replace(/[÷:\/]/g, '/').replace(/[−–]/g, '-').replace(/π/g, 'p').replace(/√/g, 'r');
    var i = 0;
    function peek() { return s[i]; }
    function num() {
      var m = /^(\d+\.?\d*|\.\d+)(E[+-]?\d+)?/.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; return parseFloat(m[0].replace('E', 'e'));
    }
    function atom() {
      var c = peek();
      if (c === '(') { i++; var v = expr(); if (peek() === ')') i++; return v; }
      if (c === 'p') { i++; return Math.PI; }
      if (c === 'a') { if (s.slice(i, i + 3) !== 'ans') throw 0; i += 3; return ANS; }
      if (c === 'r') { i++; var x = unary(); if (x < 0) throw 0; return Math.sqrt(x); }
      return num();
    }
    function implicit(v) { /* 2π, 2(3), 3√4 */ while (peek() === 'p' || peek() === '(' || peek() === 'r') v *= atom(); return v; }
    function power() { var b = implicit(atom()); if (peek() === '^') { i++; return Math.pow(b, unary()); } if (peek() === '²') { i++; return b * b; } if (peek() === '³') { i++; return b * b * b; } return b; }
    function unary() { if (peek() === '-') { i++; return -unary(); } if (peek() === '+') { i++; return unary(); } return power(); }
    function term() { var v = unary(); while (peek() === '*' || peek() === '/') { var o = s[i++], r = unary(); v = o === '*' ? v * r : v / r; } return v; }
    function expr() { var v = term(); while (peek() === '+' || peek() === '-') { var o = s[i++], r = term(); v = o === '+' ? v + r : v - r; } return v; }
    if (!s) return null;
    var v = expr(); if (i < s.length || !isFinite(v)) throw 0; return v;
  }
  function fmt(v) {
    if (v == null) return '';
    var a = Math.abs(v), t;
    if (a !== 0 && (a >= 1e9 || a < 1e-6)) { t = v.toExponential(6).replace(/\.?0+e/, 'e'); var p = t.split('e'); return p[0].replace('.', ',') + ' · 10^' + (+p[1]); }
    t = String(+v.toPrecision(12)); return t.replace('.', ',');
  }
  var ANS = 0, expr0 = '', res = '', hist = [];

  var css = document.createElement('style');
  css.textContent =
    '.calc-btn{all:unset;cursor:pointer;font:600 13px/1 system-ui,sans-serif;letter-spacing:.02em;padding:7px 10px;border:1.5px solid var(--blue,#c42238);color:var(--blue,#c42238);border-radius:999px;margin-left:6px;white-space:nowrap}.calc-btn:hover{background:var(--blue);color:#fff}' +
    '.top .calc-btn:first-of-type,.pt-top .calc-btn:first-of-type{margin-left:auto}.top .pse-btn~.calc-btn,.pt-top .pse-btn~.calc-btn{margin-left:6px}' +
    '#calc{position:fixed;z-index:85;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));width:min(300px,calc(100vw - 24px));background:var(--bg,#fff);color:var(--ink,#111);border:1.5px solid var(--line,#ddd);border-radius:18px;box-shadow:0 12px 40px rgba(0,0,0,.3);padding:10px;touch-action:manipulation;font-family:Rubik,system-ui,sans-serif}#calc[hidden]{display:none}' +
    '#calc .ch{display:flex;align-items:center;gap:8px;margin:0 2px 6px;cursor:move;user-select:none}#calc .ch b{flex:1;font-size:14px}#calc .cx{all:unset;cursor:pointer;font-size:24px;line-height:1;padding:0 6px;color:var(--soft,#777)}' +
    '#calc .cd{background:var(--card,#fff);border:1px solid var(--line,#ddd);border-radius:12px;padding:6px 10px;margin-bottom:8px;text-align:right;min-height:58px;display:flex;flex-direction:column;justify-content:center}' +
    '#calc .ce{font-size:15px;color:var(--soft,#777);overflow-wrap:anywhere;min-height:20px;outline:none}#calc .cr{font-size:24px;font-weight:700;overflow-wrap:anywhere}#calc .cr.err{color:var(--red,#c00);font-size:15px}' +
    '#calc .ck{display:grid;grid-template-columns:repeat(5,1fr);gap:5px}#calc .ck button{all:unset;box-sizing:border-box;text-align:center;cursor:pointer;border-radius:10px;min-height:40px;display:flex;align-items:center;justify-content:center;white-space:nowrap;font-size:17px;font-weight:600;background:var(--card,#fff);border:1px solid var(--line,#ddd)}' +
    '#calc .ck button:active{transform:scale(.95)}#calc .ck .op{color:var(--blue,#c42238)}#calc .ck .eq{background:var(--blue,#c42238);color:#fff;border-color:var(--blue,#c42238)}#calc .ck .cl{color:var(--red,#c00)}' +
    '#calc .hist{font-size:12px;color:var(--soft,#777);margin-top:6px;max-height:60px;overflow:auto}#calc .hist div{cursor:pointer}';
  document.head.appendChild(css);

  var el = document.createElement('div'); el.id = 'calc'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Taschenrechner'); document.body.appendChild(el);
  var KEYS = [['C', 'cl'], ['(', 'op'], [')', 'op'], ['⌫', 'cl'], ['÷', 'op'], ['7'], ['8'], ['9'], ['√', 'op'], ['×', 'op'], ['4'], ['5'], ['6'], ['x²', 'op'], ['−', 'op'], ['1'], ['2'], ['3'], ['^', 'op'], ['+', 'op'], ['0'], [','], ['π', 'op'], ['ANS', 'op'], ['=', 'eq']];
  function paint() {
    el.innerHTML = '<div class="ch"><b>🧮 Taschenrechner</b><button class="cx" data-cx aria-label="Schließen">×</button></div>' +
      '<div class="cd"><div class="ce" aria-live="polite">' + esc(expr0 || ' ') + '</div><div class="cr' + (res === 'Fehler' ? ' err' : '') + '">' + esc(res === 'Fehler' ? 'Fehler – Eingabe prüfen' : res) + '</div></div>' +
      '<div class="ck">' + KEYS.map(function (k) { return '<button type="button" data-ck="' + k[0] + '" class="' + (k[1] || '') + '">' + k[0] + '</button>'; }).join('') + '</div>' +
      (hist.length ? '<div class="hist">' + hist.slice(-3).reverse().map(function (h, i) { return '<div data-ch="' + i + '">' + esc(h[0]) + ' = <b>' + esc(h[1]) + '</b></div>'; }).join('') + '</div>' : '');
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function live() { try { var v = calc(expr0.replace(/ANS/g, 'ans')); res = v == null ? '' : '= ' + fmt(v); } catch (e) { res = ''; } }
  function key(k) {
    if (k === 'C') { expr0 = ''; res = ''; }
    else if (k === '⌫') { expr0 = /ANS$/.test(expr0) ? expr0.slice(0, -3) : expr0.slice(0, -1); live(); }
    else if (k === '=') {
      try { var v = calc(expr0.replace(/ANS/g, 'ans')); if (v == null) return; ANS = v; hist.push([expr0, fmt(v)]); if (hist.length > 10) hist.shift(); res = fmt(v); expr0 = fmt(v).replace(' · 10^', 'E'); }
      catch (e) { res = 'Fehler'; }
    }
    else if (k === 'x²') { expr0 += '²'; live(); }
    else if (k === '√') { expr0 += '√('; live(); }
    else { expr0 += k; live(); }
    paint();
  }
  el.addEventListener('click', function (e) {
    e.stopPropagation();
    if (e.target.closest('[data-cx]')) { el.hidden = true; return; }
    var b = e.target.closest('[data-ck]'); if (b) return key(b.dataset.ck);
    var h = e.target.closest('[data-ch]'); if (h) { var it = hist.slice(-3).reverse()[+h.dataset.ch]; if (it) { expr0 += it[1].replace(' · 10^', 'E'); live(); paint(); } }
  });
  /* Tastatur nur, wenn kein Textfeld aktiv ist (Antworten tippen bleibt normal) */
  document.addEventListener('keydown', function (e) {
    if (el.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    var a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
    var map = { '*': '×', '/': '÷', '-': '−', '+': '+', '(': '(', ')': ')', ',': ',', '.': ',', '^': '^', 'Backspace': '⌫', 'Enter': '=', '=': '=', 'Escape': null };
    if (e.key === 'Escape') { el.hidden = true; e.stopImmediatePropagation(); e.preventDefault(); return; }
    var k = /^[0-9]$/.test(e.key) ? e.key : map[e.key]; if (!k) return;
    e.preventDefault(); e.stopImmediatePropagation(); key(k);
  }, true);
  /* verschieben, falls er etwas verdeckt */
  var drag = null;
  el.addEventListener('pointerdown', function (e) { if (!e.target.closest('.ch') || e.target.closest('[data-cx]')) return; var r = el.getBoundingClientRect(); drag = { dx: e.clientX - r.left, dy: e.clientY - r.top }; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', function (e) { if (!drag) return; var x = Math.max(4, Math.min(innerWidth - el.offsetWidth - 4, e.clientX - drag.dx)), y = Math.max(4, Math.min(innerHeight - el.offsetHeight - 4, e.clientY - drag.dy)); el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.right = 'auto'; el.style.bottom = 'auto'; });
  el.addEventListener('pointerup', function () { drag = null; });

  /* Knopf in Aufgaben-Fenstern mit Zahlen/Einheiten (Physik, Mathe, Chemie …), nicht bei Sprachen */
  var NUM = /\d+([.,]\d+)?\s*(m\/s|km\/h|kg|g\b|t\b|m\b|cm|mm|km|N\b|J\b|kJ|W\b|kW|s\b|h\b|%|°|mol|l\b|ml|V\b|A\b|Ω|Pa|bar|u\b)|\d+\s*[·×*\/:+−-]\s*\d+|=\s*\?|berechne|Rechne|wie (groß|viel|hoch|schnell|lange)/i;
  function addBtn() {
    [['#modal .sheet', '.top', '.x'], ['#pt .pt-s', '.pt-top', '.pt-x']].forEach(function (d) {
      var sheet = document.querySelector(d[0]); if (!sheet || sheet.offsetParent === null && !sheet.getClientRects().length) return;
      var top = sheet.querySelector(d[1]); if (!top) return;
      var head = top.textContent || '', has = top.querySelector('.calc-btn');
      var want = !/Einstellungen|Noten|Englisch|Latein|Deutsch|Religion|Ethik|Geschichte|Kalender|Stundenplan|Lernplan/.test(head) && NUM.test(sheet.textContent || '');
      if (want && !has) { var b = document.createElement('button'); b.className = 'calc-btn'; b.type = 'button'; b.textContent = 'Taschenrechner'; b.title = 'Taschenrechner'; b.setAttribute('aria-label', 'Taschenrechner öffnen'); top.insertBefore(b, top.querySelector(d[2]) || null); }
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.calc-btn'); if (!b) return;
    e.preventDefault(); e.stopPropagation(); el.hidden = !el.hidden; if (!el.hidden) { live(); paint(); }
  }, true);
  /* schließen, wenn die Aufgabe zugeht */
  var q = 0;
  new MutationObserver(function () { if (q) return; q = requestAnimationFrame(function () { q = 0; addBtn(); var m = document.getElementById('modal'), pt = document.getElementById('pt'); if (!el.hidden && (!m || m.hidden) && (!pt || pt.hidden)) el.hidden = true; }); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  addBtn();
  window.CALC = { calc: calc, fmt: fmt };
})();
