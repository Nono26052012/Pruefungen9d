/* Latein-Tagestraining: jeden Tag 1) neuester Wortschatz, 2) ein alter Block (mind. 10 WS zurück, alle alten WS in höchstens 30 Tagen),
   3) Abschlussprüfung mit 20 Wörtern aus beidem. Jeder Teil: erst lernen, dann Test mit höchstens 1 Fehler, sonst von vorn.
   Fehler kann man antippen: richtige Antwort + Merkhilfe (vorab erzeugt; in der Claude-App sonst per KI). */
(function () {
  'use strict';
  var D = {}; try { D = JSON.parse(document.getElementById('app-data').textContent); } catch (e) {}
  var LAT = (D.practice || []).find(function (x) { return x.subject === 'Latein'; }); if (!LAT || !LAT.current) return;
  var BY = {}; (LAT.sets || []).forEach(function (s) { (s.cards || []).forEach(function (c) { if (c.sec && c.f && c.b) (BY[c.sec] = BY[c.sec] || []).push(c); }); });
  var CUR = +LAT.current, NEW = 'WS ' + CUR; if (!BY[NEW]) return;
  var POOL = []; for (var n = 1; n <= CUR - 10; n++) if (BY['WS ' + n]) POOL.push('WS ' + n);
  var MERK = (D.merkClaude && typeof D.merkClaude === 'object') ? D.merkClaude : {}; /* vorab erzeugte Merkhilfen (Web-Version) */
  var KEY = 'latd-v1', HK = 'latd-hint', MAXF = 1, PR_N = 20;
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function today() { return iso(new Date()); }
  function oldBlock() { /* Rotation: alle alten Wortschätze in höchstens 30 Tagen */
    if (!POOL.length) return [];
    var per = Math.ceil(POOL.length / 30), t = new Date(today() + 'T12:00:00'), i = Math.floor((t - new Date('2026-12-01T12:00:00')) / 864e5);
    var dayN = ((i % 30) + 30) % 30, out = [];
    for (var k = 0; k < per; k++) { var s = POOL[(dayN * per + k) % POOL.length]; if (out.indexOf(s) < 0) out.push(s); }
    return out;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function load(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function state() { var s = load(KEY); if (!s || s.d !== today()) s = { d: today(), ok: {} }; return s; }
  function vN(t) { return String(t || '').toLowerCase().replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/\b(etw|jmdn|jmdm|jmds|jdn|jdm)\b\.?/g, ' ').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^(der|die|das|ein|eine|sich)\s+/, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function lev(a, b) { if (Math.abs(a.length - b.length) > 2) return 9; var d = []; for (var j = 0; j <= b.length; j++) d[j] = j; for (var i = 1; i <= a.length; i++) { var p = d[0]; d[0] = i; for (var k = 1; k <= b.length; k++) { var t = d[k]; d[k] = Math.min(d[k] + 1, d[k - 1] + 1, p + (a[i - 1] === b[k - 1] ? 0 : 1)); p = t; } } return d[b.length]; }
  var STOP = { sein: 1, an: 1, zu: 1, der: 1, die: 1, das: 1, den: 1, dem: 1, es: 1, von: 1, her: 1, sich: 1, etwas: 1, jemand: 1, jemanden: 1, jemandem: 1, ein: 1, eine: 1, einen: 1, werden: 1, haben: 1, um: 1, mit: 1, auf: 1, fuer: 1 };
  function clean(t) { return String(t || '').replace(/\b(Pl|Sg|Gen|Akk|Abl|Dat|Konj|AcI|Präp|Perf|m|f|n)\.(?=\s|$|,|;|\))/gi, ' ').replace(/…|\.\.\./g, ' '); }
  function core(t) { return vN(clean(t)).split(' ').filter(function (w) { return w && !STOP[w]; }); }
  function wEq(a, b) { return a === b || (a.length >= 5 && b.length >= 5 && lev(a, b) <= 1); }
  function sameCore(a, b) { if (!a.length || a.length !== b.length) return false; return a.every(function (w) { return b.some(function (x) { return wEq(w, x); }); }) && b.every(function (w) { return a.some(function (x) { return wEq(w, x); }); }); }
  function check(inp, ans) {
    var u = vN(clean(inp)); if (!u) return false;
    var raw = clean(ans), sp = function (t) { return t.split(/[,;/]|\boder\b/); }, par = (raw.match(/\(([^)]*)\)/g) || []).map(function (x) { return x.slice(1, -1); });
    var alts = sp(raw).concat(sp(raw.replace(/\([^)]*\)/g, ' ')), sp(raw.replace(/[()]/g, '')), par, [raw]).map(function (a) { return a.trim(); }).filter(Boolean);
    var parts = String(inp).split(/\s*(?:,|;|\/|\bund\b)\s*/).map(function (x) { return vN(clean(x)); }).filter(Boolean); /* mehrere Bedeutungen eingetippt: eine richtige reicht */
    return [u].concat(parts).some(function (x) { var cx = core(x);
      return alts.some(function (a) { var na = vN(a); if (na === x || (na.length >= 4 && lev(x, na) <= (na.length >= 9 ? 2 : 1))) return true; return sameCore(cx, core(a)); }); });
  }
  function checkOld(inp, ans) {
    try { if (typeof vCheck === 'function') return vCheck(inp, ans).ok; } catch (e) {}
    var n = function (t) { return String(t).toLowerCase().replace(/\([^)]*\)/g, '').replace(/[^a-zäöüß ]/g, ' ').replace(/\s+/g, ' ').trim(); };
    var u = n(inp); return !!u && String(ans).split(/[,;/]/).some(function (a) { return n(a) === u; });
  }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var OLD = oldBlock();
  var STEPS = [
    { id: 'neu', t: 'Neuester Wortschatz', secs: [NEW] },
    { id: 'alt', t: 'Alter Wortschatz', secs: OLD },
    { id: 'pruef', t: 'Abschlussprüfung', secs: [NEW].concat(OLD), exam: true }
  ].filter(function (s) { return s.secs.length; });
  function words(st) { var w = []; st.secs.forEach(function (s) { w = w.concat(BY[s] || []); }); return w; }
  function unlocked(i, s) { for (var k = 0; k < i; k++) if (!s.ok[STEPS[k].id]) return false; return true; }
  function nDone() { var s = state(); return STEPS.filter(function (x) { return s.ok[x.id]; }).length; }

  var css = document.createElement('style');
  css.textContent = '#ldDlg{position:fixed;inset:0;z-index:70;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center}@media (min-width:700px){#ldDlg{align-items:center}}' +
    '#ldDlg .sh{background:var(--bg);color:var(--ink);width:min(620px,100%);max-height:94vh;overflow:auto;border-radius:20px 20px 0 0;padding:16px 16px calc(18px + env(safe-area-inset-bottom));box-sizing:border-box;font-size:15px;line-height:1.5;position:relative}@media (min-width:700px){#ldDlg .sh{border-radius:20px}}' +
    '#ldDlg .hd{display:flex;align-items:center;gap:8px}#ldDlg .hd h3{flex:1;margin:0;font-size:19px}#ldDlg .x{all:unset;cursor:pointer;font-size:28px;padding:0 8px}' +
    '#ldDlg .stp{display:flex;align-items:center;gap:12px;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px 12px;margin:10px 0}#ldDlg .stp.ok{border-color:#2b8a3e}#ldDlg .stp.lk{opacity:.55}#ldDlg .stp .n{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-content:center;font-weight:700;background:var(--bg);border:1.5px solid var(--line)}#ldDlg .stp.ok .n{background:#2b8a3e;border-color:#2b8a3e;color:#fff}#ldDlg .stp>div{flex:1;min-width:0}' +
    '#ldDlg .b{font:inherit;font-weight:600;min-height:44px;padding:8px 16px;border-radius:12px;border:1.5px solid var(--blue);background:var(--blue);color:#fff;cursor:pointer}#ldDlg .b.s{background:var(--card);color:var(--blue)}#ldDlg .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}' +
    '#ldDlg .card{background:var(--card);border:1.5px solid var(--line);border-radius:16px;min-height:170px;padding:20px;display:grid;place-content:center;text-align:center;font-size:22px;font-weight:600;cursor:pointer;margin-top:12px}#ldDlg .card small{display:block;font-size:17px;font-weight:400;margin-top:10px;color:var(--soft)}' +
    '#ldDlg .prog{height:6px;background:var(--line);border-radius:9px;margin:10px 0 0;overflow:hidden}#ldDlg .prog i{display:block;height:100%;background:var(--blue)}' +
    '#ldDlg form{display:flex;gap:8px;margin-top:10px}#ldDlg form input{flex:1;font:inherit;font-size:17px;min-height:46px;padding:6px 12px;border:1.5px solid var(--line);border-radius:12px;background:var(--bg);color:inherit}' +
    '#ldDlg .fb{margin-top:10px;border-radius:12px;padding:10px 12px;border:1.5px solid}#ldDlg .fb.r{border-color:#2b8a3e;background:color-mix(in srgb,#2b8a3e 12%,var(--card))}#ldDlg .fb.f{border-color:var(--red);background:color-mix(in srgb,var(--red) 10%,var(--card))}' +
    '#ldDlg .mis{display:flex;flex-direction:column;gap:6px;margin-top:8px}#ldDlg .mis button{all:unset;cursor:pointer;box-sizing:border-box;border:1.5px solid var(--red);border-radius:12px;padding:8px 12px;background:var(--card)}#ldDlg .mis button small{color:var(--soft)}' +
    '#ldDlg .pop{position:fixed;inset:0;z-index:2;background:rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;padding:16px}#ldDlg .pop>div{background:var(--bg);border-radius:16px;padding:16px;width:min(420px,100%);box-shadow:0 10px 30px rgba(0,0,0,.3)}#ldDlg .pop h4{margin:0 0 6px;font-size:20px}#ldDlg .merk{margin-top:10px;padding:10px 12px;border-radius:12px;background:color-mix(in srgb,var(--blue) 10%,var(--card));white-space:pre-line}' +
    '#ldDlg .big{font-size:40px;font-weight:700;margin:6px 0}#ldDlg .meta{color:var(--soft);font-size:13px}';
  document.head.appendChild(css);

  var dlg = null, ui = null;
  var PB = { neu: 15, alt: 20, pruef: 20 };
  function pk(i) { return 'latd:' + today() + ':' + STEPS[i].id; }
  function pts(i, frac, fin) { try { return window.PTS && PTS.live ? PTS.live(pk(i), PB[STEPS[i].id] * Math.max(0, Math.min(1, frac)), 'Latein', fin) : 0; } catch (e) { return 0; } }
  function savePos() { try { if (ui && ui.v !== 'home') { var c = {}; for (var k in ui) if (k !== 'pop' && k !== 'hintMsg') c[k] = ui[k]; store('latd-pos', { d: today(), ui: c }); } else localStorage.removeItem('latd-pos'); } catch (e) {} }
  function open() { var p = load('latd-pos'); ui = p && p.d === today() && p.ui && STEPS[p.ui.i] && Array.isArray(p.ui.list || p.ui.err) ? p.ui : { v: 'home' }; ui.pop = null; if (!dlg) { dlg = document.createElement('div'); dlg.id = 'ldDlg'; document.body.appendChild(dlg); } draw(); }
  function close() { if (dlg) { dlg.remove(); dlg = null; } ui = null; todayRow(); }
  function head(t) { return '<div class="sh" role="dialog" aria-modal="true" aria-labelledby="ldH"><div class="hd"><h3 id="ldH">' + t + '</h3><button type="button" class="x" data-ldx aria-label="Schließen">×</button></div>'; }
  function startLearn(i) { var st = STEPS[i]; ui = { v: 'learn', i: i, list: words(st), k: 0, flip: false }; if (st.exam) startTest(i); else draw(); }
  function startTest(i) { var st = STEPS[i], w = shuffle(words(st)); if (st.exam) w = w.slice(0, PR_N); ui = { v: 'test', i: i, list: w, k: 0, err: [], fb: null }; draw(); }
  function draw() {
    if (!dlg || !ui) return; var s = state(), h;
    if (ui.v === 'home') {
      h = head('🏛️ Latein-Tagestraining') + '<p class="meta">Jeden Tag: erst lernen, dann Test. Höchstens ' + MAXF + ' Fehler, sonst den Test nochmal von vorn. Die alten Wortschätze wechseln täglich, in 30 Tagen kommen alle von WS 1 bis WS ' + (CUR - 10) + ' dran.</p>';
      STEPS.forEach(function (st, i) {
        var ok = !!s.ok[st.id], un = unlocked(i, s), nw = st.exam ? Math.min(PR_N, words(st).length) : words(st).length;
        h += '<div class="stp' + (ok ? ' ok' : un ? '' : ' lk') + '"><span class="n">' + (ok ? '✓' : i + 1) + '</span><div><b>' + esc(st.t) + '</b><div class="meta">' + (st.exam ? nw + ' Wörter aus ' : nw + ' Wörter · ') + esc(st.exam ? 'heute gelernten Wortschätzen' : st.secs.join(', ')) + (ok ? ' · bestanden' : ' · bis ' + PB[st.id] + ' Punkte') + '</div></div>' +
          (un ? '<button type="button" class="b' + (ok ? ' s' : '') + '" data-ldgo="' + i + '">' + (ok ? 'Nochmal' : 'Start') + '</button>' : '<span class="meta">🔒</span>') + '</div>';
      });
      if (nDone() === STEPS.length) h += '<p><b>Alles geschafft für heute ✓</b></p>';
    } else if (ui.v === 'learn') {
      var c = ui.list[ui.k], st = STEPS[ui.i];
      h = head('📖 Lernen: ' + esc(st.secs.join(', '))) + '<div class="prog"><i style="width:' + Math.round(ui.k / ui.list.length * 100) + '%"></i></div><p class="meta">Karte ' + (ui.k + 1) + ' von ' + ui.list.length + ' · antippen zum Umdrehen</p>' +
        '<div class="card" data-ldflip role="button" tabindex="0">' + esc(c.f) + (ui.flip ? '<small>' + esc(c.b) + '</small>' : '') + '</div>' +
        '<div class="row"><button type="button" class="b s" data-ldprev' + (ui.k ? '' : ' disabled') + '>‹ Zurück</button><button type="button" class="b" data-ldnext>' + (ui.k + 1 < ui.list.length ? 'Weiter ›' : 'Zum Test') + '</button><button type="button" class="b s" data-ldtest="' + ui.i + '">Gleich zum Test</button></div>';
    } else if (ui.v === 'test') {
      var c2 = ui.list[ui.k], st2 = STEPS[ui.i];
      h = head('✏️ ' + (st2.exam ? 'Abschlussprüfung' : 'Test: ' + esc(st2.secs.join(', ')))) + '<div class="prog"><i style="width:' + Math.round(ui.k / ui.list.length * 100) + '%"></i></div><p class="meta">Wort ' + (ui.k + 1) + ' von ' + ui.list.length + ' · Fehler: ' + ui.err.length + ' von höchstens ' + MAXF + '</p>' +
        '<div class="card" style="cursor:default">' + esc(c2.f) + '</div>' +
        '<form data-ldform autocomplete="off"><input id="ldIn" placeholder="Deutsche Bedeutung …" autocapitalize="off" spellcheck="false"' + (ui.fb ? ' readonly value="' + esc(ui.fb.v) + '"' : '') + '><button class="b" type="submit">' + (ui.fb ? 'Weiter' : 'Prüfen') + '</button></form>' +
        (ui.fb ? '<div class="fb ' + (ui.fb.ok ? 'r' : 'f') + '">' + (ui.fb.ok ? '✓ richtig' + (ui.fb.own ? ' (selbst korrigiert)' : '') + (ui.fb.v.trim().toLowerCase() !== c2.b.toLowerCase() ? ' – ' + esc(c2.b) : '') : '✗ richtig: <b>' + esc(c2.b) + '</b><div class="row" style="margin-top:8px"><button type="button" class="b s" data-ldown>Ich hatte es richtig</button></div>') + '</div>' : '');
    } else if (ui.v === 'res') {
      var st3 = STEPS[ui.i];
      h = head(ui.pass ? '🎉 Bestanden' : '✗ Nicht bestanden') + '<div class="big">' + ui.right + ' / ' + ui.n + '</div><p>' + (ui.pass ? esc(st3.t) + ' geschafft' + (ui.err.length ? ' mit ' + ui.err.length + ' Fehler' : ' ohne Fehler') + '.' : ui.err.length + ' Fehler – erlaubt ist höchstens ' + MAXF + '. Der ganze Test muss nochmal gemacht werden.') + '</p>' + (ui.pass ? '<p class="meta">' + (ui.got ? '+' + ui.got + ' Punkte zum Abschluss · ' : '') + 'Pro richtigem Wort gibt es sofort Punkte, für den ganzen Teil bis zu ' + PB[st3.id] + ' (einmal pro Tag).</p>' : '') +
        (ui.err.length ? '<p class="meta">Tipp auf einen Fehler für die richtige Antwort und eine Merkhilfe.</p><div class="mis">' + ui.err.map(function (e, j) { return '<button type="button" data-ldmis="' + j + '"><b>' + esc(e.c.f) + '</b> <small>· deine Antwort: ' + esc(e.v || '–') + '</small></button>'; }).join('') + '</div>' : '') +
        '<div class="row">' + (ui.pass ? '<button type="button" class="b" data-ldhome>Weiter</button>' : '<button type="button" class="b" data-ldtest="' + ui.i + '">Test nochmal</button>' + (st3.exam ? '' : '<button type="button" class="b s" data-ldgo="' + ui.i + '">Nochmal lernen</button>')) + '</div>';
      if (ui.pop != null) { var e = ui.err[ui.pop], hint = (load(HK) || {})[e.c.f] || MERK[e.c.f]; h += '<div class="pop" data-ldpopx><div role="dialog" aria-modal="true"><h4>' + esc(e.c.f) + '</h4><div>Richtig: <b>' + esc(e.c.b) + '</b></div><div class="meta">Deine Antwort: ' + esc(e.v || '–') + (e.c.src ? ' · ' + esc(e.c.src) : '') + '</div><div class="merk">💡 ' + (hint ? esc(hint) : ui.hintMsg ? esc(ui.hintMsg) : 'Merkhilfe wird geholt …') + '</div><div class="row"><button type="button" class="b s" data-ldpopx>Schließen</button></div></div></div>'; }
    }
    savePos(); dlg.innerHTML = h + '</div>'; if (window.fixInk) fixInk(dlg);
    var inp = dlg.querySelector('#ldIn'); if (inp) setTimeout(function () { (ui && ui.fb ? dlg.querySelector('form .b') : inp).focus(); }, 0);
  }
  function finish() {
    var st = STEPS[ui.i], pass = ui.err.length <= MAXF, n = ui.err.length >= MAXF + 1 ? ui.k + 1 : ui.list.length;
    var got = 0; if (pass) { var s = state(); s.ok[st.id] = true; store(KEY, s); got = pts(ui.i, 1, true); }
    ui = { v: 'res', i: ui.i, pass: pass, err: ui.err, n: ui.list.length, right: (ui.err.length > MAXF ? ui.k + 1 : ui.list.length) - ui.err.length, pop: null, got: got };
    draw(); todayRow();
  }
  var sample = null;
  async function hint(e) {
    var H = load(HK) || {}; if (H[e.c.f] || MERK[e.c.f]) return;
    if ((window.claude && window.claude.web)) { ui.hintMsg = 'Für dieses Wort gibt es noch keine Merkhilfe.'; draw(); return; }
    try { sample = sample || (window.claude && typeof claude.use === 'function' ? await claude.use('sample') : null); } catch (x) {}
    if (!sample) { ui.hintMsg = 'Für dieses Wort gibt es noch keine Merkhilfe.'; draw(); return; }
    var q = 'Lateinische Vokabel: "' + e.c.f + '" = "' + e.c.b + '". Ein Schüler (9. Klasse, Bayern) hat sie falsch übersetzt' + (e.v ? ' mit "' + e.v + '"' : '') + '.\n' +
      'Gib eine kurze, einprägsame Merkhilfe auf Deutsch (höchstens 2 Sätze): am besten ein echtes deutsches, englisches oder französisches Wort, das von diesem lateinischen Wort abstammt, oder eine bildhafte Eselsbrücke. Nenne nur Ableitungen, die wirklich stimmen. Antworte NUR mit JSON: {"merk":"..."}';
    try { var r = await sample.json(q, { modelTier: 'quick' }); if (r && r.merk) { H = load(HK) || {}; H[e.c.f] = String(r.merk).slice(0, 400); store(HK, H); } else ui.hintMsg = 'Keine Merkhilfe bekommen. Tipp nochmal auf den Fehler.'; }
    catch (x) { ui.hintMsg = x && x.code === 'rate_limited' ? 'Gerade zu viele Anfragen – gleich nochmal versuchen.' : x && x.code === 'not_granted' ? 'Du hast der App die KI nicht erlaubt.' : 'Keine Merkhilfe bekommen. Tipp nochmal auf den Fehler.'; }
    if (ui && ui.v === 'res') draw();
  }
  document.addEventListener('click', function (ev) {
    var t = ev.target; if (!t.closest) return;
    if (t.closest('[data-ldopen]')) { ev.preventDefault(); open(); return; }
    if (!dlg || !dlg.contains(t)) return;
    if (t === dlg || t.closest('[data-ldx]')) return close();
    var g = t.closest('[data-ldgo]'); if (g) return startLearn(+g.dataset.ldgo);
    var tt = t.closest('[data-ldtest]'); if (tt) return startTest(+tt.dataset.ldtest);
    if (t.closest('[data-ldhome]')) { ui = { v: 'home' }; return draw(); }
    if (t.closest('[data-ldflip]')) { ui.flip = !ui.flip; return draw(); }
    if (t.closest('[data-ldprev]')) { if (ui.k) { ui.k--; ui.flip = false; } return draw(); }
    if (t.closest('[data-ldnext]')) { if (ui.k + 1 < ui.list.length) { ui.k++; ui.flip = false; draw(); } else startTest(ui.i); return; }
    if (t.closest('[data-ldown]')) { if (ui && ui.fb && !ui.fb.ok) { ui.err.pop(); ui.fb.ok = true; ui.fb.own = true; if (ui.err.length <= MAXF) pts(ui.i, (ui.k + 1 - ui.err.length) / ui.list.length); draw(); } return; }
    var m = t.closest('[data-ldmis]'); if (m) { ui.pop = +m.dataset.ldmis; ui.hintMsg = ''; draw(); hint(ui.err[ui.pop]); return; }
    if (t.matches('[data-ldpopx]') || (t.closest('button[data-ldpopx]'))) { ui.pop = null; return draw(); }
  });
  document.addEventListener('submit', function (ev) {
    if (!dlg || !ev.target.matches('[data-ldform]')) return; ev.preventDefault();
    if (ui.fb) { ui.fb = null; if (ui.err.length > MAXF || ui.k + 1 >= ui.list.length) return finish(); ui.k++; return draw(); }
    var v = dlg.querySelector('#ldIn').value; if (!v.trim()) return;
    var c = ui.list[ui.k], ok = check(v, c.b); if (!ok) ui.err.push({ c: c, v: v }); else if (ui.err.length <= MAXF) pts(ui.i, (ui.k + 1 - ui.err.length) / ui.list.length);
    ui.fb = { v: v, ok: ok }; draw();
  });
  document.addEventListener('keydown', function (ev) {
    if (!dlg) return;
    if (ev.key === 'Escape') { if (ui && ui.pop != null) { ui.pop = null; draw(); } else close(); }
    else if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches && ev.target.matches('[data-ldflip]')) { ev.preventDefault(); ui.flip = !ui.flip; draw(); }
  });
  /* Latein-Schnitt aus dem Notenrechner (noten-v1), gleiche Rechnung wie dort: Hauptfach 2 × Schulaufgaben : 1 × kleine Leistungsnachweise */
  function latAvg() {
    var N = load('noten-v1'); if (!N || !N.subjects) return null;
    var s = N.subjects.find(function (x) { return /latein/i.test(x.n || ''); }); if (!s || !s.g || !s.g.length) return null;
    var mean = function (a) { var t = 0; a.forEach(function (g) { t += +g.v; }); return a.length ? t / a.length : null; };
    if (!s.haupt) return mean(s.g);
    var G = mean(s.g.filter(function (g) { return g.t === 'gross'; })), K = mean(s.g.filter(function (g) { return g.t === 'klein'; }));
    return G != null && K != null ? (2 * G + K) / 3 : (G != null ? G : K);
  }
  function todayRow() {
    var td = document.getElementById('today'); if (!td) return;
    try { if (document.documentElement.classList.contains('kl-other')) return; } catch (e) {}
    /* Web-Version: das Tagestraining gibt es nur, wenn der eigene Latein-Schnitt schlechter als 3,5 ist (ohne Lateinnoten: keins) */
    var la = latAvg(); if (!(la != null && la > 3.5)) { var old = td.querySelector('.ldrow'); if (old) old.remove(); return; }
    var k = nDone(), all = k === STEPS.length, r = td.querySelector('.ldrow'), txt = 'Latein-Tagestraining: ' + esc(NEW) + (OLD.length ? ', ' + esc(OLD.join(', ')) : '') + ' und Abschlussprüfung <span class="min">· ' + k + '/' + STEPS.length + ' geschafft</span>';
    var html = '<span style="flex:none;width:24px;text-align:center" aria-hidden="true">' + (all ? '✅' : '🏛️') + '</span><label style="cursor:pointer" data-ldopen><span class="tag">Latein</span>' + txt + '</label><button type="button" class="go" data-ldopen>' + (all ? 'Ansehen' : (k || (function () { var p = load('latd-pos'); return p && p.d === today() && p.ui && p.ui.v !== 'home'; })()) ? 'Weiter' : 'Starten') + '</button>';
    if (r) { if (r.dataset.h !== html) { r.innerHTML = html; r.dataset.h = html; r.classList.toggle('done', all); } return; }
    r = document.createElement('div'); r.className = 'task ldrow' + (all ? ' done' : ''); r.innerHTML = html; r.dataset.h = html; td.insertBefore(r, td.firstChild);
  }
  todayRow();
  var rq = 0; new MutationObserver(function () { if (!rq) rq = requestAnimationFrame(function () { rq = 0; todayRow(); }); }).observe(document.body, { childList: true, subtree: true });
  window.LATD = { open: open, steps: STEPS };
  /* hat der Browser die Seite mitten im Training neu geladen: Fenster wieder öffnen, es geht beim gespeicherten Wort weiter */
  if (window.RL_RESUME === 'ldDlg') { window.RL_RESUME = null; setTimeout(function () { if (!dlg) open(); }, 400); }
})();
