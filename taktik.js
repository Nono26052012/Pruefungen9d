/* Schach-Reiter: Bot-Partien, Taktik-Aufgaben passend zur eigenen Elo, Pfad in 50-Elo-Stufen, Elo von Chess.com holen.
   Aufgaben kommen live von Lichess (öffentliche Puzzle-Schnittstelle, ohne Anmeldung), die Elo von Chess.com (öffentliche Schnittstelle, nur Benutzername). */
(function () {
  'use strict';
  var nav = document.querySelector('.mainnav'); if (!nav || !window.SCHACH) return;
  var S = window.SCHACH, eng = S.eng, FILES = 'abcdefgh', KEY = 'taktik-v1', STEP = 50;

  /* ---------- Reiter und Bereich ---------- */
  var nb = document.createElement('button'); nb.setAttribute('role', 'tab'); nb.dataset.main = 'chess'; nb.setAttribute('aria-selected', 'false'); nb.textContent = 'Schach';
  var gbtn = nav.querySelector('[data-main="games"]'); if (gbtn && gbtn.nextSibling) nav.insertBefore(nb, gbtn.nextSibling); else nav.appendChild(nb);
  var sec = document.createElement('section'); sec.dataset.sec = 'chess'; sec.hidden = true; sec.innerHTML = '<div id="schachTab"></div>';
  var anchor = document.querySelector('[data-sec="games"]') || document.querySelector('[data-sec="learn"]');
  if (anchor) anchor.parentNode.insertBefore(sec, anchor.nextSibling); else document.querySelector('main').appendChild(sec);
  var T = document.getElementById('schachTab');
  try { if (localStorage.getItem('main-sec') === 'chess') setTimeout(function () { nb.click(); }, 0); } catch (e) {}

  var css = document.createElement('style');
  css.textContent =
    '#schachTab{padding:14px 0 30px}#schachTab h2{margin:4px 0 10px}#schachTab .chcards{display:grid;gap:12px;margin-top:12px}@media (min-width:760px){#schachTab .chcards{grid-template-columns:repeat(2,minmax(0,1fr))}}' +
    '#schachTab .gc{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px 16px}#schachTab .gc h3{margin:0 0 4px;font-size:19px}#schachTab .gc .meta{margin:0 0 10px}#schachTab .gbtns{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}' +
    '#schachTab .tkbox{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px 16px;margin-bottom:12px}#schachTab .tkbox h3{margin:0 0 6px;font-size:19px}' +
    '#schachTab .elo{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}#schachTab .elo input{font:inherit;font-size:16px;padding:8px 10px;border-radius:10px;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);min-width:0}#schachTab .elo input[type=number]{width:96px}#schachTab .elo input[type=text]{flex:1;min-width:140px}' +
    '#schachTab .elo .sm,#schachTab .ccr .sm{margin:0}#schachTab .ccr{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 0}#schachTab .big{font-size:34px;font-weight:700;line-height:1}#schachTab .row2{display:flex;gap:16px;flex-wrap:wrap;align-items:flex-end;margin:4px 0 10px}#schachTab .row2 small{display:block;color:var(--soft);font-size:12.5px}' +
    '#schachTab .path{display:flex;align-items:center;gap:0;overflow-x:auto;padding:12px 2px 6px;scrollbar-width:thin}#schachTab .node{flex:none;display:grid;place-content:center;text-align:center;width:62px;height:62px;border-radius:50%;border:3px solid var(--line);background:var(--bg);font-weight:700;font-size:15px;line-height:1.05}#schachTab .node small{font-size:10.5px;font-weight:500;color:var(--soft)}' +
    '#schachTab .node.done{background:#81b64c;border-color:#81b64c;color:#fff}#schachTab .node.done small{color:#fff}#schachTab .node.cur{border-color:var(--blue);box-shadow:0 0 0 4px color-mix(in srgb,var(--blue) 25%,transparent)}#schachTab .link{flex:none;width:22px;height:4px;background:var(--line)}#schachTab .link.done{background:#81b64c}' +
    '#schachTab .prog2{height:10px;background:var(--line);border-radius:9px;overflow:hidden;margin:6px 0 2px}#schachTab .prog2 i{display:block;height:100%;background:var(--blue);transition:width .4s}' +
    '#taktik{position:fixed;inset:0;z-index:70;background:var(--bg)}#taktik[hidden]{display:none}#taktik .tw{max-width:560px;margin:0 auto}#taktik .ct{display:flex;align-items:center;gap:10px;margin-bottom:8px}#taktik .ct h2{margin:0;flex:1;font-size:20px}#taktik .cx{all:unset;cursor:pointer;font-size:28px;line-height:1;padding:4px 10px;color:var(--soft)}' +
    '#taktik .bd{display:grid;grid-template-columns:repeat(8,1fr);aspect-ratio:1;border-radius:10px;overflow:hidden;border:2px solid var(--line);touch-action:manipulation;user-select:none;-webkit-user-select:none;max-width:min(560px,calc(100dvh - 260px));margin:0 auto}' +
    '#taktik .sq{position:relative;cursor:pointer}#taktik .sq.l{background:#ebecd0}#taktik .sq.d{background:#779556}#taktik .sq.sel.l,#taktik .sq.lm.l{background:#f5f682}#taktik .sq.sel.d,#taktik .sq.lm.d{background:#bbcb2b}#taktik .sq.ok{background:#81b64c!important}#taktik .sq.bad{background:#e06456!important}#taktik .sq.hint{box-shadow:inset 0 0 0 4px #5c8bb0}' +
    '#taktik .sq .pc{position:absolute;inset:3%;width:94%;height:94%;filter:drop-shadow(0 2px 1px rgba(0,0,0,.3));pointer-events:none}#taktik .pc g{stroke-linejoin:round;stroke-linecap:round;stroke-width:1.5}#taktik .pw g{fill:#fff;stroke:#262421}#taktik .pw .ln,#taktik .pw .cr{fill:none;stroke:#262421}#taktik .pb g{fill:#3a3735;stroke:#111}#taktik .pb .ln{fill:none;stroke:#d6d6d6;stroke-width:1.2}#taktik .pb .cr{fill:none;stroke:#111;stroke-width:2}#taktik .pc .ey{fill:#262421;stroke:none}#taktik .pb .ey{fill:#d6d6d6}' +
    '#taktik .sq.mv::after{content:"";position:absolute;inset:0;margin:auto;width:30%;height:30%;border-radius:50%;background:rgba(0,0,0,.22)}#taktik .sq.cap::after{content:"";position:absolute;inset:4%;border-radius:50%;border:5px solid rgba(0,0,0,.25)}' +
    '#taktik .co{position:absolute;font-size:10px;font-weight:700}#taktik .co.f{right:3px;bottom:1px}#taktik .co.r{left:3px;top:2px}#taktik .sq.l .co{color:#779556}#taktik .sq.d .co{color:#ebecd0}' +
    '#taktik .info{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 8px;font-size:15px}#taktik .info b{font-size:17px}#taktik .msg{min-height:26px;margin:10px 0;font-weight:600;text-align:center}#taktik .msg.ok{color:#5d9a2e}#taktik .msg.bad{color:var(--red)}' +
    '#taktik .cb{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}#taktik .cb .btn{width:auto;margin:0;font-size:15px}#taktik .pp{position:fixed;inset:0;background:rgba(0,0,0,.45);display:grid;place-content:center;z-index:2}#taktik .pp div{background:var(--card);border-radius:14px;padding:12px;display:flex;gap:8px}#taktik .pp button{all:unset;cursor:pointer;width:64px;height:64px;position:relative;border-radius:10px;background:#ebecd0}#taktik .pp .pc{position:absolute;inset:4%;width:92%;height:92%}';
  document.head.appendChild(css);

  /* ---------- Speicher ---------- */
  function load() { var d = null; try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {} return d && typeof d === 'object' ? d : {}; }
  var D = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(t) { var el = document.createElement('div'); el.textContent = t; el.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:var(--ink);color:var(--bg);padding:10px 16px;border-radius:12px;z-index:200;font-weight:600;max-width:90vw;text-align:center'; document.body.appendChild(el); setTimeout(function () { el.remove(); }, 3000); }
  function clampElo(n) { n = Math.round(+n); return isFinite(n) ? Math.max(100, Math.min(3000, n)) : null; }
  function stepOf(n) { return Math.floor(n / STEP) * STEP; }
  /* Elo eintragen: legt Taktik-Elo und den Start des Pfads fest (Pfad beginnt bei der nächsten 50er-Stufe darunter) */
  function setElo(n, src) {
    n = clampElo(n); if (n == null) return false;
    var fresh = D.tr == null || D.elo == null;
    D.elo = n; D.src = src || 'hand';
    if (fresh || D.reset) { D.tr = n; D.best = n; D.start = stepOf(n); D.n = D.n | 0; D.reset = false; }
    save(); return true;
  }
  function restartPath() { if (D.elo == null) return; D.tr = D.elo; D.best = D.elo; D.start = stepOf(D.elo); D.hist = []; save(); }

  /* ---------- Chess.com: öffentliche Wertungen per Benutzername ---------- */
  var CC = null, ccBusy = false;
  function ccFetch(name) {
    name = String(name || '').trim();
    if (!/^[A-Za-z0-9_-]{2,30}$/.test(name)) { CC = { err: 'Bitte einen gültigen Chess.com-Benutzernamen eingeben.' }; return paint(); }
    D.cc = name; save(); ccBusy = true; CC = null; paint();
    fetch('https://api.chess.com/pub/player/' + encodeURIComponent(name.toLowerCase()) + '/stats').then(function (r) {
      if (r.status === 404) throw new Error('nf'); if (!r.ok) throw new Error('http'); return r.json();
    }).then(function (j) {
      var g = function (k) { return j && j[k] && j[k].last && +j[k].last.rating || null; };
      CC = { name: name, rapid: g('chess_rapid'), blitz: g('chess_blitz'), bullet: g('chess_bullet'), daily: g('chess_daily'), tactics: j && j.tactics && j.tactics.highest && +j.tactics.highest.rating || null };
      D.cc = name; save();
    }).catch(function (e) { CC = { err: e && e.message === 'nf' ? 'Diesen Namen gibt es auf Chess.com nicht.' : 'Chess.com ist von diesem Gerät oder Netz aus nicht erreichbar (zum Beispiel wegen eines Schul-Filters). Trag deine Elo einfach oben von Hand ein.' }; })
      .then(function () { ccBusy = false; paint(); });
  }
  var CCN = { rapid: 'Rapid', blitz: 'Blitz', bullet: 'Bullet', daily: 'Täglich', tactics: 'Taktik (Bestwert)' };

  /* ---------- Reiter zeichnen ---------- */
  function pathHtml() {
    var start = D.start, best = Math.max(D.best || 0, D.tr || 0), done = Math.max(0, Math.floor((best - start) / STEP));
    var first = Math.max(0, done - 2), h = '';
    for (var k = first; k < first + 8; k++) {
      var v = start + (k + 1) * STEP, cls = k < done ? 'done' : k === done ? 'cur' : '';
      if (k > first) h += '<span class="link' + (k <= done ? ' done' : '') + '"></span>';
      h += '<span class="node ' + cls + '">' + (k < done ? '✓<small>' + v + '</small>' : v + '<small>' + (k === done ? 'nächstes Ziel' : 'Elo') + '</small>') + '</span>';
    }
    var nxt = start + (done + 1) * STEP, prev = nxt - STEP, pc = Math.max(0, Math.min(100, ((D.tr || 0) - prev) / STEP * 100));
    return '<div class="path" aria-label="Pfad in 50-Elo-Stufen">' + h + '</div>' +
      '<div class="prog2" aria-hidden="true"><i style="width:' + pc.toFixed(0) + '%"></i></div><p class="meta" style="margin:2px 0 0">Noch <b>' + Math.max(0, nxt - Math.round(D.tr)) + '</b> Elo bis zur Stufe ' + nxt + ' · ' + done + (done === 1 ? ' Stufe' : ' Stufen') + ' geschafft seit ' + start + '</p>';
  }
  function paint() {
    if (!T) return;
    var has = D.tr != null, hist = D.hist || [], last = hist.slice(-20), ok = last.filter(function (x) { return x.ok; }).length;
    var gh = window.GH ? GH.html() : '';
    var elo = '<div class="tkbox"><h3>♟︎ Deine Elo</h3>' +
      '<div class="elo"><label for="tkElo" class="meta" style="margin:0">Elo</label><input id="tkElo" type="number" inputmode="numeric" min="100" max="3000" step="1" value="' + (D.elo != null ? D.elo : '') + '" placeholder="z. B. 900"><button class="sm main" data-tk="setelo">Übernehmen</button></div>' +
      '<div class="elo"><input id="tkCC" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Chess.com-Benutzername" value="' + esc(D.cc || '') + '"><button class="sm" data-tk="cc"' + (ccBusy ? ' disabled' : '') + '>' + (ccBusy ? 'Lädt …' : 'Von Chess.com holen') + '</button></div>' +
      (CC && CC.err ? '<p class="meta" style="color:var(--red);margin:4px 0 0">' + esc(CC.err) + '</p>' : '') +
      (CC && !CC.err ? '<p class="meta" style="margin:4px 0 0">Wertungen von <b>' + esc(CC.name) + '</b> – tippe eine an, um sie zu übernehmen:</p><div class="ccr">' + Object.keys(CCN).filter(function (k) { return CC[k]; }).map(function (k) { return '<button class="sm" data-ccv="' + CC[k] + '" data-ccs="' + k + '">' + CCN[k] + ' ' + CC[k] + '</button>'; }).join('') + (Object.keys(CCN).some(function (k) { return CC[k]; }) ? '' : '<span class="meta">Noch keine Wertungen vorhanden.</span>') + '</div>' : '') +
      '<p class="meta" style="margin:8px 0 0">Nur der Benutzername wird gebraucht, kein Passwort. Die Wertung kommt aus der öffentlichen Chess.com-Schnittstelle.</p></div>';
    var tk = has ? '<div class="tkbox"><h3>🧩 Taktik-Pfad</h3><div class="row2"><div><span class="big">' + Math.round(D.tr) + '</span><small>Taktik-Elo</small></div><div><b>' + Math.round(Math.max(D.best || 0, D.tr)) + '</b><small>Bestwert</small></div><div><b>' + (D.n | 0) + '</b><small>Aufgaben</small></div>' + (last.length ? '<div><b>' + ok + '/' + last.length + '</b><small>zuletzt richtig</small></div>' : '') + '</div>' +
      pathHtml() + '<div class="gbtns"><button class="btn main" style="margin:0;width:auto" data-tk="go">Taktik-Aufgaben lösen</button><button class="sm" data-tk="restart">Pfad neu ab ' + D.elo + ' starten</button></div>' +
      '<p class="meta" style="margin:10px 0 0">Die Aufgaben sind etwas schwerer als deine Taktik-Elo. Richtig gelöst: Elo steigt, falsch oder Lösung angeschaut: Elo sinkt. Alle 50 Elo erreichst du eine neue Stufe. Taktik zählt als Lernzeit: jede gelöste Aufgabe bringt Punkte, jede neue Stufe 10 Extra-Punkte. Aufgaben stammen aus der freien Lichess-Sammlung.</p></div>'
      : '<div class="tkbox"><h3>🧩 Taktik-Pfad</h3><p class="meta" style="margin:0">Trag oben deine Elo ein oder hol sie von Chess.com, dann bekommst du Taktik-Aufgaben passend zu deiner Stärke und einen Pfad in 50-Elo-Schritten.</p></div>';
    var keep = document.activeElement && T.contains(document.activeElement) ? document.activeElement.id : null;
    T.innerHTML = '<h2>Schach</h2>' + (gh ? '<div id="ghBar">' + gh + '</div>' : '') + elo + tk + '<div class="chcards"></div>';
    if (keep) { var f = document.getElementById(keep); if (f) f.focus(); }
  }
  nb.addEventListener('click', function () { setTimeout(paint, 0); });
  T.addEventListener('click', function (e) {
    var b = e.target.closest('[data-tk],[data-ccv]'); if (!b) return;
    if (b.dataset.ccv) { if (setElo(b.dataset.ccv, 'cc:' + b.dataset.ccs)) { if (D.tr != null && Math.abs(D.tr - D.elo) > 0 && D.start !== stepOf(D.elo)) toast('Elo ' + D.elo + ' gespeichert. Mit „Pfad neu starten“ beginnt der Pfad bei dieser Elo.'); else toast('Elo ' + D.elo + ' übernommen.'); } return paint(); }
    var a = b.dataset.tk;
    if (a === 'setelo') { var v = document.getElementById('tkElo'); if (!setElo(v && v.value, 'hand')) toast('Bitte eine Elo zwischen 100 und 3000 eintragen.'); else toast('Elo ' + D.elo + ' gespeichert.'); return paint(); }
    if (a === 'cc') { var n = document.getElementById('tkCC'); return ccFetch(n && n.value); }
    if (a === 'restart') { if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Wirklich? Nochmal tippen'; return; } restartPath(); toast('Pfad startet neu bei ' + D.elo + '.'); return paint(); }
    if (a === 'go') return openTk();
  });
  T.addEventListener('keydown', function (e) { if (e.key !== 'Enter') return; if (e.target.id === 'tkElo') { e.preventDefault(); T.querySelector('[data-tk=setelo]').click(); } if (e.target.id === 'tkCC') { e.preventDefault(); T.querySelector('[data-tk=cc]').click(); } });
  setInterval(function () { if (!sec.hidden && !T.contains(document.activeElement)) { var g = document.getElementById('ghBar'), h = window.GH ? GH.html() : ''; if (g && g.innerHTML !== h) g.innerHTML = h; } }, 5000);
  paint();

  /* ---------- Stellung aus Lichess-Partie aufbauen ---------- */
  function emptyPos() { var b = []; for (var i = 0; i < 120; i++) b.push('x'); for (var r = 0; r < 8; r++) for (var c = 0; c < 8; c++) b[21 + r * 10 + c] = '.'; return b; }
  function startPos() {
    var b = emptyPos(), rows = ['rnbqkbnr', 'pppppppp', '........', '........', '........', '........', 'PPPPPPPP', 'RNBQKBNR'];
    for (var r = 0; r < 8; r++) for (var c = 0; c < 8; c++) b[21 + r * 10 + c] = rows[r][c];
    return { b: b, turn: 'w', cs: 'KQkq', ep: -1, half: 0 };
  }
  function sqIdx(n) { return 21 + (8 - +n[1]) * 10 + FILES.indexOf(n[0]); }
  function uci(m) { return S.sqName(m.f) + S.sqName(m.t) + (m.pr ? m.pr.toLowerCase() : ''); }
  /* einen SAN-Zug (englische Buchstaben wie bei Lichess) in einen Zug der Engine umwandeln */
  function sanMove(st, san) {
    var t = String(san).replace(/[+#!?]/g, ''), ms = eng.status(st).moves;
    if (/^(O-O-O|0-0-0)$/.test(t)) return ms.find(function (m) { return m.p.toLowerCase() === 'k' && m.t - m.f === -2; }) || null;
    if (/^(O-O|0-0)$/.test(t)) return ms.find(function (m) { return m.p.toLowerCase() === 'k' && m.t - m.f === 2; }) || null;
    var x = /^([KQRBN])?([a-h])?([1-8])?x?([a-h][1-8])(?:=?([QRBN]))?$/.exec(t); if (!x) return null;
    var pc = (x[1] || 'P').toLowerCase(), to = sqIdx(x[4]);
    var c = ms.filter(function (m) { return m.p.toLowerCase() === pc && m.t === to && (!x[2] || S.sqName(m.f)[0] === x[2]) && (!x[3] || S.sqName(m.f)[1] === x[3]) && (!x[5] ? !m.pr : m.pr && m.pr.toLowerCase() === x[5].toLowerCase()); });
    return c[0] || null;
  }
  function fenPos(fen) {
    var f = String(fen).split(' '), b = emptyPos(), rows = (f[0] || '').split('/'); if (rows.length !== 8) return null;
    for (var r = 0; r < 8; r++) { var c = 0; for (var k = 0; k < rows[r].length; k++) { var ch = rows[r][k]; if (/\d/.test(ch)) c += +ch; else { if (c > 7) return null; b[21 + r * 10 + c] = ch; c++; } } }
    return { b: b, turn: f[1] === 'b' ? 'b' : 'w', cs: f[2] && f[2] !== '-' ? f[2] : '', ep: f[3] && f[3] !== '-' ? sqIdx(f[3]) : -1, half: +f[4] || 0 };
  }
  /* Aufgabe aus der mitgelieferten Sammlung: [id, FEN vor dem Gegnerzug, Züge (erster = Gegnerzug), Rating] */
  function buildLocal(a) {
    var st = fenPos(a[1]), mv = String(a[2]).split(' '); if (!st || mv.length < 2) return null;
    var m0 = uciMove(st, mv[0]); if (!m0) return null; var st2 = eng.apply(st, m0); if (!uciMove(st2, mv[1])) return null;
    return { id: String(a[0]), r: +a[3] || 1500, sol: mv.slice(1), st: st2, prev: st, lm: m0, me: st2.turn, themes: [] };
  }
  var LOCAL = null, localTried = false;
  function loadLocal(cb) {
    if (localTried) return cb(); localTried = true;
    fetch('taktik-aufgaben.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { if (Array.isArray(j) && j.length) LOCAL = j; }).catch(function () {}).then(cb);
  }
  function pickLocal(tg) {
    var c = LOCAL.filter(function (a) { return Math.abs(a[3] - tg) <= 75 && !seen(String(a[0])) && !Q.some(function (q) { return q.id === String(a[0]); }); });
    if (!c.length) c = LOCAL.filter(function (a) { return !Q.some(function (q) { return q.id === String(a[0]); }); }).sort(function (x, y) { return Math.abs(x[3] - tg) - Math.abs(y[3] - tg); }).slice(0, 30);
    for (var t = 0; t < 10 && c.length; t++) { var i = Math.floor(Math.random() * c.length), pz = buildLocal(c[i]); if (pz) return pz; c.splice(i, 1); }
    return null;
  }
  function uciMove(st, u) { return eng.status(st).moves.find(function (m) { return uci(m) === u; }) || null; }
  function build(j) {
    var g = j && j.game, p = j && j.puzzle; if (!g || !p || typeof g.pgn !== 'string' || !Array.isArray(p.solution) || !p.solution.length) return null;
    var toks = g.pgn.trim().split(/\s+/).filter(function (x) { return x && !/^\d+\.+$/.test(x) && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(x); }).map(function (x) { return x.replace(/^\d+\.+/, ''); });
    var st = startPos(), prev = null, lm = null;
    for (var i = 0; i < toks.length; i++) { var m = sanMove(st, toks[i]); if (!m) return null; prev = st; lm = m; st = eng.apply(st, m); }
    if (!uciMove(st, p.solution[0])) return null;
    return { id: String(p.id || ''), r: +p.rating || 1500, sol: p.solution.slice(), st: st, prev: prev, lm: lm, me: st.turn, themes: p.themes || [] };
  }

  /* ---------- Aufgaben von Lichess holen (zielnah zur eigenen Taktik-Elo) ---------- */
  var DIFF = [['easiest', -600], ['easier', -300], ['normal', 0], ['harder', 300], ['hardest', 600]];
  function target() { return Math.round((D.tr || 1200) + 30); }
  function fetchOne(tg) {
    var d = DIFF.reduce(function (a, x) { return Math.abs(1500 + x[1] - tg) < Math.abs(1500 + a[1] - tg) ? x : a; });
    var url = 'https://lichess.org/api/puzzle/next?difficulty=' + d[0] + (tg < 900 ? '&angle=' + (Math.random() < .5 ? 'mateIn1' : 'oneMove') : '');
    return fetch(url, { headers: { Accept: 'application/json' }, cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); }).then(build);
  }
  var Q = [], filling = false;
  function seen(id) { return (D.seen || []).indexOf(id) >= 0; }
  function fill(cb) {
    if (filling) return;
    if (!localTried) { filling = true; return loadLocal(function () { filling = false; fill(cb); }); }
    if (LOCAL) { var lp = pickLocal(target()); if (lp) { Q.push(lp); return cb && cb(); } }
    filling = true;
    var tg = target(), tries = 0, bestOff = null;
    (function next() {
      tries++;
      fetchOne(tg).then(function (pz) {
        if (pz && !seen(pz.id) && !Q.some(function (q) { return q.id === pz.id; })) {
          if (Math.abs(pz.r - tg) <= 200) { Q.push(pz); filling = false; return cb && cb(); }
          if (!bestOff || Math.abs(pz.r - tg) < Math.abs(bestOff.r - tg)) bestOff = pz;
        }
        if (tries < 5) return setTimeout(next, 350);
        filling = false; if (bestOff) Q.push(bestOff); cb && cb(bestOff ? null : 'none');
      }).catch(function () { filling = false; cb && cb('net'); });
    })();
  }

  /* ---------- Aufgaben-Fenster ---------- */
  var ov = document.createElement('div'); ov.id = 'taktik'; ov.hidden = true;
  var win = document.createElement('div'); win.setAttribute('role', 'dialog'); win.setAttribute('aria-modal', 'true'); win.setAttribute('aria-label', 'Taktik-Aufgaben');
  ov.appendChild(win); document.body.appendChild(ov);
  var P = null; /* aktuelle Aufgabe: {pz, st, k (Index in der Lösung), sel, lm, state:'play'|'ok'|'fail', flip, hint, promo, msg} */
  function close() { ov.hidden = true; win.innerHTML = ''; P = null; document.body.style.overflow = ''; paint(); }
  function openTk() {
    if (D.tr == null) return toast('Trag zuerst deine Elo ein.');
    ov.hidden = false; document.body.style.overflow = 'hidden'; nextPuzzle();
  }
  function nextPuzzle() {
    if (Q.length) { var pz = Q.shift(); start(pz); if (Q.length < 1) fill(); return; }
    win.innerHTML = head() + '<div class="tw"><p class="msg">Aufgabe wird geladen …</p></div>';
    fill(function (err) {
      if (ov.hidden) return;
      if (Q.length) return nextPuzzle();
      win.innerHTML = head() + '<div class="tw"><p class="msg bad">' + (err === 'net' ? 'Lichess ist gerade nicht erreichbar. Prüf die Internetverbindung und versuch es nochmal.' : 'Gerade keine passende Aufgabe gefunden.') + '</p><div class="cb"><button class="btn main" data-x="retry">Nochmal versuchen</button><button class="btn" data-x="close">Schließen</button></div></div>';
    });
  }
  function start(pz) {
    D.seen = (D.seen || []).concat(pz.id).slice(-400); save();
    P = { pz: pz, st: pz.st, k: 0, sel: null, lm: pz.lm, state: 'play', flip: pz.me === 'b', hint: false, msg: (pz.me === 'w' ? 'Weiß' : 'Schwarz') + ' am Zug – finde den besten Zug!' };
    render();
  }
  function head() { return '<div class="tw"><div class="ct"><h2>🧩 Taktik</h2><button class="cx" data-x="close" aria-label="Schließen">×</button></div></div>'; }
  function render() {
    if (!P) return;
    var st = P.st, moves = P.state === 'play' && st.turn === P.pz.me ? eng.status(st).moves : [], tg = {}, h = '';
    if (P.sel != null) moves.forEach(function (m) { if (m.f === P.sel) tg[m.t] = m.c !== '.' ? 'cap' : 'mv'; });
    var hf = P.hint && P.state === 'play' ? sqIdx(P.pz.sol[P.k].slice(0, 2)) : -1;
    for (var rr = 0; rr < 8; rr++) for (var cc = 0; cc < 8; cc++) {
      var r = P.flip ? 7 - rr : rr, c = P.flip ? 7 - cc : cc, i = 21 + r * 10 + c, p = st.b[i], light = (r + c) % 2 === 0;
      var cls = 'sq ' + (light ? 'l' : 'd') + (P.sel === i ? ' sel' : '') + (P.lm && (P.lm.f === i || P.lm.t === i) ? ' lm' : '') + (P.mark && P.mark.i === i ? ' ' + P.mark.c : '') + (i === hf ? ' hint' : '') + (tg[i] ? ' ' + tg[i] : '');
      h += '<div class="' + cls + '" data-sq="' + i + '">' + (p !== '.' ? S.piece(p) : '') + (rr === 7 ? '<span class="co f">' + FILES[c] + '</span>' : '') + (cc === 0 ? '<span class="co r">' + (8 - r) + '</span>' : '') + '</div>';
    }
    var btns = P.state === 'play' ? '<button class="btn" data-x="hint"' + (P.hint ? ' disabled' : '') + '>💡 Tipp</button><button class="btn" data-x="show">Lösung zeigen</button>' : '<button class="btn main" data-x="next">Nächste Aufgabe →</button><a class="btn" style="text-decoration:none" href="https://lichess.org/training/' + encodeURIComponent(P.pz.id) + '" target="_blank" rel="noopener">Auf Lichess ansehen</a>';
    win.innerHTML = head() + '<div class="tw"><div class="info"><span>Aufgabe <b>' + P.pz.r + '</b></span><span>·</span><span>Deine Taktik-Elo <b>' + Math.round(D.tr) + '</b></span></div>' +
      '<div class="bd">' + h + '</div><p class="msg' + (P.state === 'ok' ? ' ok' : P.state === 'fail' ? ' bad' : '') + '">' + esc(P.msg) + '</p><div class="cb">' + btns + '<button class="btn" data-x="flip">⇅ Drehen</button></div></div>' +
      (P.promo ? '<div class="pp"><div>' + P.promo.map(function (m) { return '<button data-pr="' + m.pr + '" aria-label="' + m.pr + '">' + S.piece(m.pr) + '</button>'; }).join('') + '</div></div>' : '');
  }
  /* Elo-Rechnung wie im Turnierschach, am Anfang etwas schneller */
  function rate(ok) {
    var exp = 1 / (1 + Math.pow(10, (P.pz.r - D.tr) / 400)), K = (D.n | 0) < 20 ? 32 : 20, before = D.tr, beforeDone = Math.floor((Math.max(D.best || 0, D.tr) - D.start) / STEP);
    D.tr = Math.max(100, Math.min(3200, D.tr + K * ((ok ? 1 : 0) - exp))); D.best = Math.max(D.best || 0, D.tr); D.n = (D.n | 0) + 1;
    D.hist = (D.hist || []).concat({ id: P.pz.id, r: P.pz.r, ok: ok ? 1 : 0, d: Date.now() }).slice(-100); save();
    var diff = Math.round(D.tr - before), nowDone = Math.floor((D.best - D.start) / STEP);
    /* Punkte wie bei anderen Übungen: gelöste Aufgabe 2 (deutlich schwerere 3), neue Stufe einmalig 10 – jede Aufgabe/Stufe nur einmal */
    if (ok && window.PTS && PTS.award) { try { PTS.award('taktik:' + P.pz.id, P.pz.r >= before + 100 ? 3 : 2, 1, 'Schach'); } catch (e) {} }
    if (nowDone > beforeDone) setTimeout(function () { var v = D.start + nowDone * STEP; if (window.PTS && PTS.award) { try { PTS.award('taktik-stufe:' + v, 10, 1, 'Schach'); } catch (e) {} } toast('🎉 Stufe ' + v + ' geschafft! Nächstes Ziel: ' + (v + STEP)); }, 400);
    return (diff >= 0 ? '+' : '') + diff;
  }
  function play(m) {
    var want = P.pz.sol[P.k], ns = eng.apply(P.st, m), mate = eng.status(ns).mate;
    if (uci(m) !== want && !mate) {
      P.mark = { i: m.t, c: 'bad' }; P.state = 'fail'; P.sel = null;
      var d = rate(false); P.msg = 'Leider falsch (' + d + ' Elo). Richtig wäre ' + want.slice(0, 2) + '–' + want.slice(2, 4) + ' gewesen.';
      P.lm = uciMove(P.st, want); return render();
    }
    P.st = ns; P.lm = m; P.sel = null; P.k++; P.mark = { i: m.t, c: 'ok' }; P.hint = false;
    if (mate || P.k >= P.pz.sol.length) { P.state = 'ok'; P.msg = (mate ? 'Schachmatt! ' : 'Richtig gelöst! ') + '🎉 (' + rate(true) + ' Elo)'; return render(); }
    P.msg = 'Gut! Weiter …'; render();
    setTimeout(function () {
      if (!P || P.state !== 'play') return; var r = uciMove(P.st, P.pz.sol[P.k]); if (!r) { P.state = 'ok'; P.msg = 'Richtig gelöst! 🎉 (' + rate(true) + ' Elo)'; return render(); }
      P.st = eng.apply(P.st, r); P.lm = r; P.k++; P.mark = null; P.msg = 'Und jetzt?';
      if (P.k >= P.pz.sol.length) { P.state = 'ok'; P.msg = 'Richtig gelöst! 🎉 (' + rate(true) + ' Elo)'; } render();
    }, 550);
  }
  win.addEventListener('click', function (e) {
    var x = e.target.closest('[data-x]'), a = x && x.dataset.x;
    if (a === 'close') return close();
    if (a === 'retry' || a === 'next') return nextPuzzle();
    if (a === 'flip' && P) { P.flip = !P.flip; return render(); }
    if (a === 'hint' && P && P.state === 'play') { P.hint = true; P.msg = 'Tipp: Diese Figur ist dran.'; return render(); }
    if (a === 'show' && P && P.state === 'play') {
      if (!x.dataset.sure) { x.dataset.sure = '1'; x.textContent = 'Zählt als falsch – sicher?'; return; }
      var w = P.pz.sol[P.k]; P.state = 'fail'; P.msg = 'Lösung: ' + w.slice(0, 2) + '–' + w.slice(2, 4) + ' (' + rate(false) + ' Elo)'; P.lm = uciMove(P.st, w); P.mark = null; return render();
    }
    var pr = e.target.closest('[data-pr]'); if (pr && P && P.promo) { var pm = P.promo.find(function (m) { return m.pr === pr.dataset.pr; }); P.promo = null; return play(pm); }
    var sq = e.target.closest('[data-sq]'); if (!sq || !P || P.state !== 'play' || P.st.turn !== P.pz.me) return;
    var i = +sq.dataset.sq, ms = eng.status(P.st).moves;
    if (P.sel != null) { var cand = ms.filter(function (m) { return m.f === P.sel && m.t === i; }); if (cand.length) { if (cand.length > 1) { P.promo = cand; return render(); } return play(cand[0]); } }
    P.sel = ms.some(function (m) { return m.f === i; }) ? (P.sel === i ? null : i) : null; render();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !ov.hidden) close(); });
  window.TAKTIK = { open: openTk, build: build, paint: paint };
})();
