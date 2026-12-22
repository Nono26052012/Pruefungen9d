/* Schach gegen Bots (200 bis 3200 Elo) – eigene kleine Schach-Engine, läuft komplett im Gerät */
(function () {
  /* ================= Engine (läuft im Worker oder notfalls im Hauptthread) ================= */
  function ENGINE(api) {
    var N = -10, S = 10, E = 1, W = -1;
    var DIRS = { n: [-21, -19, -12, -8, 8, 12, 19, 21], b: [-11, -9, 9, 11], r: [-10, -1, 1, 10], q: [-11, -10, -9, -1, 1, 9, 10, 11], k: [-11, -10, -9, -1, 1, 9, 10, 11] };
    var VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
    /* Positionstabellen (aus Sicht von Weiß, a8 = Index 0) */
    var PST = {
      p: [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
      n: [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
      b: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10, -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
      r: [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
      q: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
      k: [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20],
      ke: [-50,-40,-30,-20,-20,-30,-40,-50, -30,-20,-10,0,0,-10,-20,-30, -30,-10,20,30,30,20,-10,-30, -30,-10,30,40,40,30,-10,-30, -30,-10,30,40,40,30,-10,-30, -30,-10,20,30,30,20,-10,-30, -30,-30,0,0,0,0,-30,-30, -50,-30,-30,-30,-30,-30,-30,-50]
    };
    function sq64(i) { return ((i / 10 | 0) - 2) * 8 + (i % 10 - 1); }
    var B, turn, cs, ep, half, hist, nodes, stopAt, stopped, i;
    function load(st) { B = st.b.slice(); turn = st.turn; cs = st.cs; ep = st.ep; half = st.half; hist = (st.hist || []).slice(); }
    function isW(p) { return p >= 'A' && p <= 'Z'; }
    function side(p) { return p === '.' || p === 'x' ? 0 : isW(p) ? 'w' : 'b'; }
    function attacked(sq, by) { /* wird Feld sq von Farbe "by" angegriffen? */
      var i, d, t, p;
      var pd = by === 'w' ? [9, 11] : [-9, -11];
      for (i = 0; i < 2; i++) { p = B[sq + pd[i]]; if (p === (by === 'w' ? 'P' : 'p')) return true; }
      for (i = 0; i < 8; i++) { p = B[sq + DIRS.n[i]]; if (p === (by === 'w' ? 'N' : 'n')) return true; }
      for (i = 0; i < 8; i++) { p = B[sq + DIRS.k[i]]; if (p === (by === 'w' ? 'K' : 'k')) return true; }
      for (i = 0; i < 4; i++) { d = DIRS.b[i]; t = sq + d; while (B[t] === '.') t += d; p = B[t]; if (side(p) === by && (p.toLowerCase() === 'b' || p.toLowerCase() === 'q')) return true; }
      for (i = 0; i < 4; i++) { d = DIRS.r[i]; t = sq + d; while (B[t] === '.') t += d; p = B[t]; if (side(p) === by && (p.toLowerCase() === 'r' || p.toLowerCase() === 'q')) return true; }
      return false;
    }
    function kingSq(c) { var k = c === 'w' ? 'K' : 'k'; for (var i = 21; i < 99; i++) if (B[i] === k) return i; return -1; }
    function inCheck(c) { return attacked(kingSq(c), c === 'w' ? 'b' : 'w'); }
    function gen(capsOnly) {
      var mv = [], c = turn, o = c === 'w' ? 'b' : 'w', i, j, d, t, p, q, l;
      for (i = 21; i < 99; i++) {
        p = B[i]; if (side(p) !== c) continue; l = p.toLowerCase();
        if (l === 'p') {
          var fw = c === 'w' ? -10 : 10, start = c === 'w' ? (i >= 81 && i <= 88) : (i >= 31 && i <= 38), last = c === 'w' ? (i >= 31 && i <= 38) : (i >= 81 && i <= 88);
          if (B[i + fw] === '.' && (!capsOnly || last)) {
            if (last) ['q', 'r', 'b', 'n'].forEach(function (pr) { mv.push({ f: i, t: i + fw, p: p, c: '.', pr: c === 'w' ? pr.toUpperCase() : pr }); });
            else { mv.push({ f: i, t: i + fw, p: p, c: '.' }); if (start && B[i + 2 * fw] === '.') mv.push({ f: i, t: i + 2 * fw, p: p, c: '.', dbl: 1 }); }
          }
          [fw - 1, fw + 1].forEach(function (dd) {
            var tt = i + dd, tp = B[tt];
            if (side(tp) === o) { if (last) ['q', 'r', 'b', 'n'].forEach(function (pr) { mv.push({ f: i, t: tt, p: p, c: tp, pr: c === 'w' ? pr.toUpperCase() : pr }); }); else mv.push({ f: i, t: tt, p: p, c: tp }); }
            else if (tt === ep && tp === '.') mv.push({ f: i, t: tt, p: p, c: c === 'w' ? 'p' : 'P', ep: 1 });
          });
          continue;
        }
        var ds = DIRS[l], slide = l === 'b' || l === 'r' || l === 'q';
        for (j = 0; j < ds.length; j++) {
          d = ds[j]; t = i + d;
          while (true) {
            q = B[t]; if (q === 'x' || side(q) === c) break;
            if (q === '.') { if (!capsOnly) mv.push({ f: i, t: t, p: p, c: '.' }); }
            else { mv.push({ f: i, t: t, p: p, c: q }); break; }
            if (!slide) break; t += d;
          }
        }
        if (l === 'k' && !capsOnly) {
          if (c === 'w' && i === 95) {
            if (cs.indexOf('K') >= 0 && B[96] === '.' && B[97] === '.' && B[98] === 'R' && !attacked(95, 'b') && !attacked(96, 'b') && !attacked(97, 'b')) mv.push({ f: 95, t: 97, p: p, c: '.', cas: 1 });
            if (cs.indexOf('Q') >= 0 && B[94] === '.' && B[93] === '.' && B[92] === '.' && B[91] === 'R' && !attacked(95, 'b') && !attacked(94, 'b') && !attacked(93, 'b')) mv.push({ f: 95, t: 93, p: p, c: '.', cas: 1 });
          }
          if (c === 'b' && i === 25) {
            if (cs.indexOf('k') >= 0 && B[26] === '.' && B[27] === '.' && B[28] === 'r' && !attacked(25, 'w') && !attacked(26, 'w') && !attacked(27, 'w')) mv.push({ f: 25, t: 27, p: p, c: '.', cas: 1 });
            if (cs.indexOf('q') >= 0 && B[24] === '.' && B[23] === '.' && B[22] === '.' && B[21] === 'r' && !attacked(25, 'w') && !attacked(24, 'w') && !attacked(23, 'w')) mv.push({ f: 25, t: 23, p: p, c: '.', cas: 1 });
          }
        }
      }
      return mv;
    }
    var undo = [];
    function make(m) {
      undo.push([cs, ep, half, m]);
      B[m.t] = m.pr || m.p; B[m.f] = '.';
      if (m.ep) B[m.t + (turn === 'w' ? 10 : -10)] = '.';
      if (m.cas) { if (m.t === 97) { B[96] = 'R'; B[98] = '.'; } else if (m.t === 93) { B[94] = 'R'; B[91] = '.'; } else if (m.t === 27) { B[26] = 'r'; B[28] = '.'; } else if (m.t === 23) { B[24] = 'r'; B[21] = '.'; } }
      if (m.p === 'K') cs = cs.replace('K', '').replace('Q', ''); if (m.p === 'k') cs = cs.replace('k', '').replace('q', '');
      if (m.f === 98 || m.t === 98) cs = cs.replace('K', ''); if (m.f === 91 || m.t === 91) cs = cs.replace('Q', '');
      if (m.f === 28 || m.t === 28) cs = cs.replace('k', ''); if (m.f === 21 || m.t === 21) cs = cs.replace('q', '');
      ep = m.dbl ? (m.f + m.t) / 2 : -1;
      half = (m.p.toLowerCase() === 'p' || m.c !== '.') ? 0 : half + 1;
      turn = turn === 'w' ? 'b' : 'w';
    }
    function unmake() {
      var u = undo.pop(), m = u[3]; cs = u[0]; ep = u[1]; half = u[2]; turn = turn === 'w' ? 'b' : 'w';
      B[m.f] = m.p; B[m.t] = m.ep ? '.' : m.c;
      if (m.ep) B[m.t + (turn === 'w' ? 10 : -10)] = m.c;
      if (m.cas) { if (m.t === 97) { B[98] = 'R'; B[96] = '.'; } else if (m.t === 93) { B[91] = 'R'; B[94] = '.'; } else if (m.t === 27) { B[28] = 'r'; B[26] = '.'; } else if (m.t === 23) { B[21] = 'r'; B[24] = '.'; } }
    }
    function legal() { var out = [], ms = gen(false), me = turn; for (var i = 0; i < ms.length; i++) { make(ms[i]); if (!inCheck(me)) out.push(ms[i]); unmake(); } return out; }
    function evaluate() {
      var s = 0, mat = 0, i, p, l, v, idx;
      for (i = 21; i < 99; i++) { p = B[i]; if (p === '.' || p === 'x') continue; l = p.toLowerCase(); if (l !== 'k' && l !== 'p') mat += VAL[l]; }
      var endg = mat <= 2600;
      for (i = 21; i < 99; i++) {
        p = B[i]; if (p === '.' || p === 'x') continue; l = p.toLowerCase(); idx = sq64(i);
        var tb = l === 'k' && endg ? PST.ke : PST[l];
        if (isW(p)) s += VAL[l] + tb[idx]; else s -= VAL[l] + tb[(7 - (idx >> 3)) * 8 + (idx & 7)];
      }
      if (mat > 4800) { /* Eröffnung: Leichtfiguren entwickeln, Dame nicht zu früh raus, rochieren */
        var wu = (B[92] === 'N') + (B[97] === 'N') + (B[93] === 'B') + (B[96] === 'B'), bu = (B[22] === 'n') + (B[27] === 'n') + (B[23] === 'b') + (B[26] === 'b');
        s += -20 * wu + 20 * bu;
        /* Randbauern und Türme nicht ohne Grund bewegen */
        [81, 82, 87, 88].forEach(function (x) { if (B[x] !== 'P') s -= 9; }); [31, 32, 37, 38].forEach(function (x) { if (B[x] !== 'p') s += 9; });
        if (B[91] !== 'R' && B[94] !== 'R' && B[93] !== 'K') s -= 15; if (B[98] !== 'R' && B[96] !== 'R' && B[97] !== 'K') s -= 15;
        if (B[21] !== 'r' && B[24] !== 'r' && B[23] !== 'k') s += 15; if (B[28] !== 'r' && B[26] !== 'r' && B[27] !== 'k') s += 15;
        /* Zentrum */
        [64, 65, 54, 55].forEach(function (x) { if (B[x] === 'P') s += 12; else if (B[x] === 'p') s -= 12; });
        if (wu >= 2 && B[94] !== 'Q') s -= 25; if (bu >= 2 && B[24] !== 'q') s += 25;
        if (B[97] === 'K' || B[93] === 'K') s += 15; if (B[27] === 'k' || B[23] === 'k') s -= 15;
        if (B[95] !== 'K' && B[97] !== 'K' && B[93] !== 'K' && B[96] !== 'K' && B[92] !== 'K') s -= 20; if (B[25] !== 'k' && B[27] !== 'k' && B[23] !== 'k' && B[26] !== 'k' && B[22] !== 'k') s += 20;
      }
      return turn === 'w' ? s : -s;
    }
    function order(ms) { ms.forEach(function (m) { m.o = (m.c !== '.' ? 10 * VAL[m.c.toLowerCase()] - VAL[m.p.toLowerCase()] + 1000 : 0) + (m.pr ? 800 : 0); }); ms.sort(function (a, b) { return b.o - a.o; }); return ms; }
    function q(alpha, beta, d) {
      if ((++nodes & 1023) === 0 && Date.now() > stopAt) stopped = true;
      var st = evaluate(); if (st >= beta) return beta; if (st > alpha) alpha = st; if (d > 6) return alpha;
      var ms = order(gen(true)), me = turn;
      for (var i = 0; i < ms.length && !stopped; i++) { make(ms[i]); if (inCheck(me)) { unmake(); continue; } var sc = -q(-beta, -alpha, d + 1); unmake(); if (sc >= beta) return beta; if (sc > alpha) alpha = sc; }
      return alpha;
    }
    function search(depth, alpha, beta, ply) {
      if ((++nodes & 1023) === 0 && Date.now() > stopAt) stopped = true;
      if (stopped) return 0;
      if (ply && half >= 100) return 0;
      var chk = inCheck(turn); if (chk) depth++;
      if (depth <= 0) return q(alpha, beta, 0);
      var ms = order(gen(false)), me = turn, any = false, best = -1e9;
      for (var i = 0; i < ms.length; i++) {
        make(ms[i]); if (inCheck(me)) { unmake(); continue; } any = true;
        var sc = -search(depth - 1, -beta, -alpha, ply + 1); unmake();
        if (stopped) return 0;
        if (sc > best) best = sc; if (sc > alpha) alpha = sc; if (alpha >= beta) break;
      }
      if (!any) return chk ? -100000 + ply : 0;
      return best;
    }
    /* Bot-Zug: depth/Zeit und Fehlerquote je nach Stufe */
    function think(st, lv) {
      load(st); nodes = 0; stopped = false;
      var ms = legal(); if (!ms.length) return null; if (ms.length === 1) return ms[0];
      /* Matt in einem Zug sehen alle ab 600 */
      if (lv.e >= 600) for (i = 0; i < ms.length; i++) { make(ms[i]); var mt = !legal().length && inCheck(turn); unmake(); if (mt) return ms[i]; }
      /* menschlicher Fehler: nur oberflächlich hinschauen (sieht z. B. das Zurückschlagen nicht) */
      if (Math.random() < lv.rnd) { var sh = ms.map(function (m) { make(m); var v = -evaluate(); unmake(); return { m: m, s: v }; }).sort(function (a, b) { return b.s - a.s; }); return soft(sh, Math.max(lv.noise, 20)); }
      stopAt = Date.now() + lv.ms; var d;
      var res = ms.map(function (m) { return { m: m, s: 0 }; });
      for (d = 1; d <= lv.depth; d++) {
        var cur = [];
        for (i = 0; i < res.length; i++) {
          make(res[i].m); var sc = -search(d - 1, -1e9, 1e9, 1); unmake();
          if (stopped) break; cur.push({ m: res[i].m, s: sc });
        }
        if (stopped && cur.length < res.length) { if (cur.length) { /* bereits durchsuchte zuerst übernehmen */ var seen = cur.map(function (x) { return x.m; }); res = cur.concat(res.filter(function (x) { return seen.indexOf(x.m) < 0; })); } break; }
        res = cur.sort(function (a, b) { return b.s - a.s; });
        if (Math.abs(res[0].s) > 90000) break;
        if (Date.now() > stopAt) break;
      }
      if (res[0].s > 90000) return res[0].m; /* gefundenes Matt immer spielen */
      return soft(res, lv.noise);
    }
    /* Auswahl wie ein Mensch: meist der beste Zug, manchmal ein fast gleich guter – nie völlig sinnlose Züge */
    function soft(list, T) {
      if (!T || list.length < 2) return list[0].m;
      var best = list[0].s, cand = list.filter(function (x) { return best - x.s <= T * 2; });
      var w = cand.map(function (x) { return Math.exp(-(best - x.s) / T); }), sum = w.reduce(function (a, b) { return a + b; }, 0), r = Math.random() * sum;
      for (var k = 0; k < cand.length; k++) { r -= w[k]; if (r <= 0) return cand[k].m; }
      return cand[0].m;
    }
    api.think = think;
    /* Analyse: bester Zug und Bewertung (aus Sicht der Seite am Zug, in Centipawns) */
    api.analyse = function (st, ms) {
      load(st); nodes = 0; stopped = false;
      var mv = legal(); if (!mv.length) return { best: null, s: inCheck(turn) ? -100000 : 0 };
      stopAt = Date.now() + ms; var res = mv.map(function (m) { return { m: m, s: 0 }; }), d;
      for (d = 1; d <= 6; d++) {
        var cur = [];
        for (var k = 0; k < res.length; k++) { make(res[k].m); var sc = -search(d - 1, -1e9, 1e9, 1); unmake(); if (stopped) break; cur.push({ m: res[k].m, s: sc }); }
        if (stopped) { if (cur.length && d > 1) { cur.sort(function (a, b) { return b.s - a.s; }); if (cur[0].s > res[0].s) res = [cur[0]].concat(res.filter(function (x) { return x.m !== cur[0].m; })); } break; }
        res = cur.sort(function (a, b) { return b.s - a.s; });
        if (Math.abs(res[0].s) > 90000 || Date.now() > stopAt) break;
      }
      return { best: res[0].m, s: res[0].s, s2: res.length > 1 ? res[1].s : null };
    };
    /* Opfer? Die gezogene Figur (mind. Springer) steht danach ungedeckt oder von einem Bauern angegriffen */
    api.hangs = function (st, m) {
      load(st); var me = turn; make(m); var sq = m.t, p = B[sq], l = p.toLowerCase(), v = VAL[l] || 0, opp = me === 'w' ? 'b' : 'w', r = false;
      if (v >= 300 && attacked(sq, opp)) { var pd = opp === 'w' ? [9, 11] : [-9, -11], byPawn = B[sq + pd[0]] === (opp === 'w' ? 'P' : 'p') || B[sq + pd[1]] === (opp === 'w' ? 'P' : 'p'); r = byPawn || !attacked(sq, me); }
      var given = m.c === '.' ? 0 : VAL[m.c.toLowerCase()]; unmake(); return r && given < v;
    };
    api.legalFrom = function (st) { load(st); return legal(); };
    api.status = function (st) { load(st); var ms = legal(), chk = inCheck(turn); return { moves: ms, check: chk, mate: !ms.length && chk, stale: !ms.length && !chk }; };
    api.apply = function (st, m) { load(st); make(m); return { b: B.slice(), turn: turn, cs: cs, ep: ep, half: half }; };
  }

  /* ================= Oberfläche ================= */
  var LEVELS = [
    { e: 200, depth: 1, ms: 200, noise: 120, rnd: .85, book: 2 }, { e: 400, depth: 1, ms: 250, noise: 80, rnd: .6, book: 2 },
    { e: 600, depth: 2, ms: 300, noise: 55, rnd: .4, book: 4 }, { e: 800, depth: 2, ms: 400, noise: 40, rnd: .27, book: 4 },
    { e: 1000, depth: 3, ms: 500, noise: 30, rnd: .17, book: 6 }, { e: 1200, depth: 3, ms: 600, noise: 22, rnd: .1, book: 6 },
    { e: 1400, depth: 4, ms: 800, noise: 16, rnd: .06, book: 8 }, { e: 1600, depth: 4, ms: 1000, noise: 11, rnd: .035, book: 8 },
    { e: 1800, depth: 5, ms: 1300, noise: 7, rnd: .015, book: 10 }, { e: 2000, depth: 5, ms: 1800, noise: 4, rnd: 0, book: 12 },
    { e: 2500, depth: 6, ms: 3000, noise: 2, rnd: 0, book: 14 }, { e: 3200, depth: 8, ms: 5000, noise: 0, rnd: 0, book: 16 }
  ];
  var NAMES = { 200: 'Kiki Küken', 400: 'Kartoffel-Karl', 600: 'Schildkröte Tilda', 800: 'Fuchs Felix', 1000: 'Bär Bruno', 1200: 'Eule Clara', 1400: 'Kobra Kai', 1600: 'Adler Ada', 1800: 'Königin Kassandra', 2000: 'Magier Merlin', 2500: 'Drache Draco', 3200: 'Titan X' };
  var ICON = { 200: '🐣', 400: '🥔', 600: '🐢', 800: '🦊', 1000: '🐻', 1200: '🦉', 1400: '🐍', 1600: '🦅', 1800: '👑', 2000: '🧙', 2500: '🐉', 3200: '🤖' };
  var eng = {}; ENGINE(eng);
  var worker = null;
  try {
    var src = '(' + ENGINE.toString() + ')(self.E={});onmessage=function(e){var d=e.data;postMessage({id:d.id,m:d.an?self.E.analyse(d.st,d.an):self.E.think(d.st,d.lv)});};';
    worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    var wid = 0, wcb = {}; worker.onmessage = function (e) { var f = wcb[e.data.id]; delete wcb[e.data.id]; if (f) f(e.data.m); };
    worker.onerror = function () { worker = null; };
    var askW = function (st, lv, cb) { var id = ++wid, done = false; wcb[id] = function (m) { done = true; cb(m); }; worker.postMessage({ id: id, st: st, lv: lv }); setTimeout(function () { if (!done && wcb[id]) { delete wcb[id]; worker = null; cb(eng.think(st, lv)); } }, lv.ms + 8000); };
  } catch (e) { worker = null; }
  function analyseAsync(st, ms, cb) {
    if (worker) { try { var id = ++wid, done = false; wcb[id] = function (r) { done = true; cb(r); }; worker.postMessage({ id: id, st: st, an: ms }); setTimeout(function () { if (!done && wcb[id]) { delete wcb[id]; worker = null; cb(eng.analyse(st, ms)); } }, ms + 8000); return; } catch (e) { worker = null; } }
    setTimeout(function () { cb(eng.analyse(st, ms)); }, 10);
  }
  /* Stockfish 17.1 (WebAssembly) für die Partieanalyse – fällt auf die eigene Engine zurück, wenn er nicht startet */
  var SF = null;
  function sfStart() {
    if (SF) return SF;
    SF = { ok: false, failed: false, q: [], cur: null, lis: [] };
    try {
      var w = new Worker('engine/sf.js'); SF.w = w;
      w.onmessage = function (e) { var l = String(e.data); SF.lis.slice().forEach(function (f) { f(l); }); };
      w.onerror = function () { SF.failed = true; if (SF.cur) { var c = SF.cur; SF.cur = null; c.fail(); } };
      var t = setTimeout(function () { if (!SF.ok) SF.failed = true; }, 15000);
      var on = function (l) { if (l.indexOf('uciok') === 0) { w.postMessage('setoption name Hash value 32'); w.postMessage('setoption name MultiPV value 2'); w.postMessage('isready'); } else if (l.indexOf('readyok') === 0 && !SF.ok) { SF.ok = true; clearTimeout(t); SF.lis.splice(SF.lis.indexOf(on), 1); } };
      SF.lis.push(on); w.postMessage('uci');
    } catch (e) { SF.failed = true; }
    return SF;
  }
  function fenOf(st) {
    var rows = []; for (var r = 0; r < 8; r++) { var row = '', n = 0; for (var c = 0; c < 8; c++) { var p = st.b[21 + r * 10 + c]; if (p === '.') n++; else { if (n) { row += n; n = 0; } row += p; } } if (n) row += n; rows.push(row); }
    return rows.join('/') + ' ' + st.turn + ' ' + (st.cs || '-') + ' ' + (st.ep > 0 ? sqName(st.ep) : '-') + ' ' + (st.half | 0) + ' 1';
  }
  function sfAnalyse(st, cb, fallback) {
    var S0 = sfStart();
    var go = function () {
      if (S0.failed) return fallback();
      if (!S0.ok) return setTimeout(go, 150);
      var lines = [], done = false;
      var f = function (l) {
        if (l.indexOf('info ') === 0 && l.indexOf(' pv ') > 0 && !/ (upper|lower)bound /.test(l)) {
          var t = l.split(' '), mp = 1, sc = null, pv = null;
          for (var i = 1; i < t.length; i++) { if (t[i] === 'multipv') mp = +t[++i]; else if (t[i] === 'score') { var k = t[++i], v = +t[++i]; sc = k === 'cp' ? v : (v > 0 ? 100000 - v : -100000 - v); } else if (t[i] === 'pv') { pv = t[i + 1]; break; } }
          if (sc != null && pv) lines[mp - 1] = { s: sc, pv: pv };
        } else if (l.indexOf('bestmove') === 0) {
          done = true; SF.lis.splice(SF.lis.indexOf(f), 1); SF.cur = null;
          var bu = l.split(' ')[1], best = eng.status(st).moves.find(function (x) { return uci(x) === bu; }) || null;
          cb({ best: best, s: lines[0] ? lines[0].s : 0, s2: lines[1] ? lines[1].s : null });
        }
      };
      SF.cur = { fail: function () { if (!done) { done = true; SF.lis.splice(SF.lis.indexOf(f), 1); fallback(); } } };
      SF.lis.push(f); SF.w.postMessage('position fen ' + fenOf(st)); SF.w.postMessage('go depth 18 movetime 1200');
      setTimeout(function () { if (!done) SF.w.postMessage('stop'); }, 4000);
    };
    go();
  }
  function anaPos(st, ms, cb) {
    if (!eng.status(st).moves.length) return analyseAsync(st, ms, cb);
    sfAnalyse(st, cb, function () { analyseAsync(st, ms, cb); });
  }
  function botMove(st, lv, cb) { if (worker) { try { return askW(st, lv, cb); } catch (e) { worker = null; } } setTimeout(function () { cb(eng.think(st, lv)); }, 30); }

  function startPos() {
    var b = []; for (var i = 0; i < 120; i++) b.push('x');
    var rows = ['rnbqkbnr', 'pppppppp', '........', '........', '........', '........', 'PPPPPPPP', 'RNBQKBNR'];
    for (var r = 0; r < 8; r++) for (var c = 0; c < 8; c++) b[21 + r * 10 + c] = rows[r][c];
    return { b: b, turn: 'w', cs: 'KQkq', ep: -1, half: 0 };
  }
/* eigene Figuren-Grafiken (SVG, 45x45) */
  var PCS = {
 p: '<path d="M22.5 9.5a4.6 4.6 0 0 0-3.7 7.4c-2 1.2-3.3 3.3-3.3 5.8 0 2 .9 3.8 2.4 5-3 1.1-7.4 5.6-7.4 13.3h24c0-7.7-4.4-12.2-7.4-13.3a6.5 6.5 0 0 0 2.4-5c0-2.5-1.3-4.6-3.3-5.8a4.6 4.6 0 0 0-3.7-7.4z"/>',
 r: '<path d="M11 39h23v-4H11zM13.5 35l1.5-3h15l1.5 3M15 32V17h15v15M12 13V9h4v2h5V9h3v2h5V9h4v4l-3 4H15z"/><path class="ln" d="M15 17h15M14.5 32h16"/>',
 n: '<path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21"/><path d="M24 18c.4 2.9-5.5 7.4-8 9-3 2-2.8 4.3-5 4-1-.9 1.4-3 0-3-1 0 .2 1.2-1 2-1 0-4 1-4-4 0-2 6-12 6-12s1.9-1.9 2-3.5c-.7-1-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.8-2 2.5-3c1 0 1 3 1 3"/><circle class="ey" cx="12" cy="25.5" r="1"/>',
 b: '<path d="M9 36c3.4-1 10.1.4 13.5-2 3.4 2.4 10.1 1 13.5 2 0 0 1.6.5 3 2-.7 1-1.6 1-3 .5-3.4-1-10.1.5-13.5-1-3.4 1.5-10.1 0-13.5 1-1.4.5-2.3.5-3-.5 1.4-2 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><circle cx="22.5" cy="8.5" r="2.5"/><path class="ln" d="M17.5 26h10M15 30h15M22.5 15.5v5M20 18h5"/>',
 q: '<path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5z"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1 2.5-1 2.5-1.5 1.5 0 2.5 0 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z"/><circle cx="6" cy="12" r="2"/><circle cx="14" cy="9" r="2"/><circle cx="22.5" cy="8" r="2"/><circle cx="31" cy="9" r="2"/><circle cx="39" cy="12" r="2"/><path class="ln" d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0"/>',
 k: '<path class="cr" d="M22.5 11.6V6M20 8h5"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5"/><path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10z"/><path class="ln" d="M11.5 30c5.5-3 15.5-3 21 0M11.5 33.5c5.5-3 15.5-3 21 0M11.5 37c5.5-3 15.5-3 21 0"/>'
};
  function pieceSvg(p){var w=p===p.toUpperCase(),k=p.toLowerCase();return '<svg viewBox="0 0 45 45" class="pc '+(w?'pw':'pb')+'" aria-hidden="true"><g>'+PCS[k]+'</g></svg>';}

  var GL = { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙', k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
  var VS = '︎';
  var FILES = 'abcdefgh';
  function sqName(i) { return FILES[i % 10 - 1] + (10 - (i / 10 | 0)); }
  function san(st, m, all) {
    if (m.cas) return m.t % 10 > 5 ? 'O-O' : 'O-O-O';
    var l = m.p.toLowerCase(), s = '';
    if (l !== 'p') {
      s = m.p.toUpperCase().replace('N', 'S').replace('B', 'L').replace('R', 'T').replace('Q', 'D');
      var amb = all.filter(function (x) { return x.f !== m.f && x.p === m.p && x.t === m.t; });
      if (amb.length) { if (amb.every(function (x) { return x.f % 10 !== m.f % 10; })) s += FILES[m.f % 10 - 1]; else s += sqName(m.f)[1]; }
    } else if (m.c !== '.') s = FILES[m.f % 10 - 1];
    if (m.c !== '.') s += 'x'; s += sqName(m.t); if (m.pr) s += '=' + m.pr.toUpperCase().replace('N', 'S').replace('B', 'L').replace('R', 'T').replace('Q', 'D');
    var ns = eng.apply(st, m), stt = eng.status(ns); if (stt.mate) s += '#'; else if (stt.check) s += '+';
    return s;
  }
  function key(st) { return st.b.join('') + st.turn + st.cs + st.ep; }

  var KEY = 'schach-v1', G = null, sel = null, busy = false, flip = false, lastM = null, promo = null;
  function load() { try { G = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { G = null; } }
  function save() { if (G && G.mode) return; try { localStorage.setItem(KEY, JSON.stringify(G)); } catch (e) {} }
  function stats() { try { return JSON.parse(localStorage.getItem('schach-stats') || '{}') || {}; } catch (e) { return {}; } }
  function addStat(e, r) { var s = stats(); s[e] = s[e] || { w: 0, d: 0, l: 0 }; s[e][r]++; try { localStorage.setItem('schach-stats', JSON.stringify(s)); } catch (er) {} }
  load();

  var css = document.createElement('style');
  css.textContent = '#chess{position:fixed;inset:0;z-index:70;background:var(--bg);overflow:auto;padding:calc(10px + env(safe-area-inset-top)) 12px calc(16px + env(safe-area-inset-bottom))}#chess[hidden]{display:none}' +
    '#chess .ct{display:flex;align-items:center;gap:10px;max-width:560px;margin:0 auto 8px}#chess .ct h2{margin:0;flex:1;font-size:20px}#chess .cx{all:unset;cursor:pointer;font-size:28px;line-height:1;padding:4px 10px;color:var(--soft)}' +
    '#chess .cw{max-width:560px;margin:0 auto}#chess .pl{display:flex;align-items:center;gap:8px;font-weight:600;margin:6px 0}#chess .pl small{font-weight:400;color:var(--soft)}#chess .pl.turn::before{content:"";width:9px;height:9px;border-radius:50%;background:var(--blue)}' +
    '#chess .bd{display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);aspect-ratio:1;border-radius:10px;overflow:hidden;border:2px solid var(--line);touch-action:manipulation;user-select:none;-webkit-user-select:none}' +
    '#chess .sq{position:relative;display:grid;place-content:center;font-size:min(10vw,58px);line-height:1;cursor:pointer;font-family:"DejaVu Sans","Segoe UI Symbol","Apple Symbols",serif}#chess .sq.l{background:#ebecd0}#chess .sq.d{background:#779556}' +
    '#chess .sq .w{color:#fff;-webkit-text-stroke:1.2px #222;text-shadow:0 1px 2px rgba(0,0,0,.35)}#chess .sq .b{color:#1d1d21;text-shadow:0 1px 1px rgba(255,255,255,.25)}' +
    '#chess .sq.sel.l{background:#f5f682}#chess .sq.sel.d{background:#b9ca43}#chess .sq.lm.l{background:#f5f682}#chess .sq.lm.d{background:#bbcb2b}#chess .sq.pre.l{background:#e8a294!important}#chess .sq.pre.d{background:#c96a5c!important}#chess .sq.chk{background:radial-gradient(circle,#ff5a4a 0,#e03131 40%,transparent 75%),#c9614c}' +
    '#chess .pc{width:100%;height:100%;display:block;filter:drop-shadow(0 2px 1px rgba(0,0,0,.3));pointer-events:none}#chess .sq .pc{position:absolute;inset:3%;width:94%;height:94%}#chess .pc g{stroke-linejoin:round;stroke-linecap:round;stroke-width:1.5}' +
    '#chess .pw g{fill:#fff;stroke:#262421}#chess .pw .ln,#chess .pw .cr{fill:none;stroke:#262421}#chess .pb g{fill:#3a3735;stroke:#111}#chess .pb .ln{fill:none;stroke:#d6d6d6;stroke-width:1.2}#chess .pb .cr{fill:none;stroke:#111;stroke-width:2}#chess .pc .ey{fill:#262421;stroke:none}#chess .pb .ey{fill:#d6d6d6}' +
    '#chess .caps{display:inline-flex;align-items:center;flex-wrap:wrap;margin-left:4px;min-height:20px}#chess .caps .pc{width:19px;height:19px;margin-right:-6px;filter:none}#chess .caps .adv{margin-left:10px;font-size:13px;color:var(--soft);font-weight:600}' +
    '#chess .anbar{height:10px;background:var(--line);border-radius:9px;overflow:hidden;max-width:420px;margin:0 auto 8px}#chess .anbar i{display:block;height:100%;background:#81b64c;transition:width .3s}' +
    '#chess .ansum{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px}#chess .ansum>div{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 12px;text-align:center}#chess .ansum .acc{display:block;font-size:30px;font-weight:700;line-height:1.1}#chess .ansum small{color:var(--soft);font-size:12px}' +
    '#chess .ansum .cl{display:flex;align-items:center;gap:6px;font-size:13px;text-align:left;margin-top:4px}#chess .ansum .cl b{margin-left:auto}#chess i[style]{font-style:normal}#chess .ansum .cl i,#chess .aninfo i{display:inline-grid;place-content:center;min-width:20px;height:20px;border-radius:50%;color:#fff;font-size:11px;font-weight:700}' +
    '#chess .graph{display:block;width:100%;height:60px;border-radius:8px;margin-bottom:10px}' +
    '#chess .anb{display:flex;gap:6px}#chess .anb .bd{flex:1}#chess .evbar{width:18px;border-radius:6px;background:#f0f0f0;position:relative;overflow:hidden;flex:none}#chess .evbar i{display:block;background:#403d39;transition:height .3s}#chess .evbar span{position:absolute;left:0;right:0;bottom:2px;text-align:center;font-size:9px;font-weight:700;color:#403d39;writing-mode:vertical-rl;transform:rotate(180deg);margin:auto}' +
    '#chess .sq.hint{box-shadow:inset 0 0 0 4px #5c8bb0}#chess .badge{position:absolute;top:-6px;right:-6px;z-index:2;min-width:20px;height:20px;border-radius:50%;color:#fff;font-size:11px;font-weight:700;display:grid;place-content:center;box-shadow:0 1px 3px rgba(0,0,0,.4)}' +
    '#chess .aninfo{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:10px 0;font-size:15px;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:8px 12px}' +
    '#chess .anml{display:flex;flex-wrap:wrap;gap:2px 4px;margin-top:10px;max-height:150px;overflow:auto;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:8px}#chess .anml .mn{color:var(--soft);font-size:13px;margin-left:6px;align-self:center}#chess .anml button{all:unset;cursor:pointer;padding:2px 6px;border-radius:6px;font-size:14px}#chess .anml button.on{background:var(--blue);color:#fff}#chess .anml button i{margin-left:2px;font-weight:700}' +
    '#chess .bd{position:relative}#chess .sq.mated{background:#e03131!important;animation:mPulse 1s ease-in-out 3}#chess .sq.mated .pc{transform:rotate(90deg);transition:transform .6s}#chess .sq.wink{background:#f7c045!important}' +
    '#chess .mbadge,#chess .wbadge{position:absolute;top:-4px;right:-4px;z-index:3;width:24px;height:24px;border-radius:50%;display:grid;place-content:center;font-weight:800;font-size:14px;box-shadow:0 1px 4px rgba(0,0,0,.45)}#chess .mbadge{background:#fff;color:#e03131}#chess .wbadge{background:#fff;font-size:13px}' +
    '#chess .mateov{position:absolute;inset:0;display:grid;place-content:center;text-align:center;background:rgba(0,0,0,.35);color:#fff;pointer-events:none;animation:mFade 4s ease forwards;z-index:4}#chess .mateov b{font-size:clamp(30px,9vw,52px);text-shadow:0 3px 10px rgba(0,0,0,.6);letter-spacing:.02em}#chess .mateov span{font-size:18px;font-weight:600;text-shadow:0 2px 6px rgba(0,0,0,.6)}' +
    '@keyframes mPulse{50%{box-shadow:inset 0 0 0 6px #fff}}@keyframes mFade{0%{opacity:0;transform:scale(.8)}12%{opacity:1;transform:scale(1)}75%{opacity:1}100%{opacity:0}}' +
    '#chess .sq.mv::after{content:"";position:absolute;inset:0;margin:auto;width:30%;height:30%;border-radius:50%;background:rgba(0,0,0,.22)}#chess .sq.cap::after{content:"";position:absolute;inset:4%;border-radius:50%;border:5px solid rgba(0,0,0,.25)}' +
    '#chess .co{position:absolute;font-size:10px;font-weight:700;font-family:Rubik,sans-serif}#chess .co.f{right:3px;bottom:1px}#chess .co.r{left:3px;top:2px}#chess .sq.l .co{color:#779556}#chess .sq.d .co{color:#ebecd0}' +
    '#chess .st{min-height:26px;margin:8px 0;font-weight:600;text-align:center}#chess .st.end{font-size:19px;color:var(--blue)}' +
    '#chess .cb{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}#chess .cb .btn{width:auto;margin:0;font-size:15px}' +
    '#chess .mvs{font-size:14px;color:var(--soft);margin-top:10px;line-height:1.6;max-height:110px;overflow:auto;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:8px 10px}' +
    '#chess .lvls{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:10px 0}@media (min-width:560px){#chess .lvls{grid-template-columns:repeat(4,minmax(0,1fr))}}' +
    '#chess .lvls button{all:unset;box-sizing:border-box;cursor:pointer;text-align:center;background:var(--card);border:1.5px solid var(--line);border-radius:12px;padding:8px 4px}#chess .lvls button b{display:block;font-size:18px}#chess .lvls button small{font-size:11.5px;color:var(--soft)}#chess .lvls button[aria-pressed=true]{border-color:var(--blue);box-shadow:0 0 0 2px var(--blue) inset}' +
    '#chess .seg2{display:flex;gap:6px;margin:6px 0 12px}#chess .seg2 button{all:unset;cursor:pointer;flex:1;text-align:center;padding:9px;border-radius:10px;border:1.5px solid var(--line);background:var(--card);font-weight:600}#chess .seg2 button[aria-pressed=true]{background:var(--blue);border-color:var(--blue);color:#fff}' +
    '#chess .pp{position:fixed;inset:0;background:rgba(0,0,0,.45);display:grid;place-content:center;z-index:2}#chess .pp div{background:var(--card);border-radius:14px;padding:12px;display:flex;gap:8px}#chess .pp button{all:unset;cursor:pointer;width:64px;height:64px;display:block;border-radius:10px;background:#ebecd0;padding:4px;box-sizing:border-box}' +
    '#games .gc.chess-card .seg2b{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}' +
    '#chess .arw{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3}#chess .anml{position:relative}' +
    '#chess .anmiss{display:flex;flex-direction:column;gap:5px;margin-top:10px;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px}#chess .anmiss button{all:unset;cursor:pointer;display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:8px;background:var(--bg);font-size:14px}#chess .anmiss button i{display:inline-grid;place-content:center;min-width:20px;height:20px;border-radius:50%;color:#fff;font-size:11px;font-weight:700}#chess .anmiss button span{margin-left:auto;color:#5d9a2e;font-weight:600}' +
    '.gh{display:flex;align-items:center;gap:10px;background:var(--card);border:1.5px solid var(--line);border-radius:12px;padding:10px 12px;margin:0 0 12px}.gh .ghn{font-size:26px;font-weight:700;line-height:1}.gh small{display:block;color:var(--soft);font-size:12.5px}.gh.empty{border-color:var(--red)}';
  document.head.appendChild(css);
  var ov = document.createElement('div'); ov.id = 'chess'; ov.hidden = true; document.body.appendChild(ov);
  var setup = { lv: 1200, col: 'w' }; try { Object.assign(setup, JSON.parse(localStorage.getItem('schach-setup') || '{}')); } catch (e) {}
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function lvOf(e) { return LEVELS.find(function (x) { return x.e === e; }) || LEVELS[5]; }

  function openMenu() {
    var st = stats();
    ov.innerHTML = '<div class="ct"><h2>♞' + VS + ' Schach</h2><button class="cx" data-c="close" aria-label="Schließen">×</button></div><div class="cw">' +
      (G && !G.over ? '<div class="row" style="margin:0 0 12px"><button class="btn main" style="margin:0" data-c="resume">Partie fortsetzen (gegen ' + G.lv + ' Elo)</button></div>' : '') +
      ghHtml() + '<b>Gegner wählen</b><div class="lvls">' + LEVELS.map(function (l) { var s = st[l.e]; return '<button data-lv="' + l.e + '" aria-pressed="' + (setup.lv === l.e) + '"><span style="font-size:22px">' + ICON[l.e] + '</span><b>' + l.e + '</b><small>Elo' + (s ? '<br>' + s.w + 'S ' + s.d + 'R ' + s.l + 'N' : '') + '</small></button>'; }).join('') + '</div>' +
      '<b>Deine Farbe</b><div class="seg2"><button data-col="w" aria-pressed="' + (setup.col === 'w') + '">♔' + VS + ' Weiß</button><button data-col="r" aria-pressed="' + (setup.col === 'r') + '">Zufall</button><button data-col="b" aria-pressed="' + (setup.col === 'b') + '">♚' + VS + ' Schwarz</button></div>' +
      '<div class="row"><button class="btn main" data-c="new"' + (credits() < 1 ? ' disabled' : '') + '>' + (credits() < 1 ? 'Kein Guthaben – lerne 10 Minuten' : 'Gegen ' + ICON[setup.lv] + ' Bot (' + setup.lv + ' Elo) spielen · 🪙 1') + '</button></div>' +
      '<h3 style="margin:22px 0 6px;font-size:17px">Gegen Freunde</h3><div class="row" style="margin-top:6px"><button class="btn" data-c="friends">👥 Freund herausfordern</button><button class="btn" data-c="local">📱 Zu zweit an diesem Gerät</button></div>' +
      '<p class="meta" style="margin:6px 0 0">Herausfordern geht mit allen, die gerade die App offen haben: Du spielst Weiß, dein Freund Schwarz.</p>' +
      '<p class="meta" style="margin-top:12px">Die Bots rechnen direkt auf deinem Gerät. Die Elo-Zahlen sind ungefähre Spielstärken: Die unteren Stufen machen absichtlich Fehler wie Anfänger, die oberen rechnen länger und tiefer. 2500 und 3200 sind die stärksten Stufen dieser App – an echte Profi-Engines kommen sie nicht ganz heran.</p></div>';
    ov.hidden = false; document.body.style.overflow = 'hidden';
  }
  /* Guthaben für Solo-Partien: +1 für alle 10 Minuten Lernzeit (ab Einführung), jede neue Partie gegen einen Bot kostet 1 */
  var GH_KEY = 'schach-gh', GH_START = '2026-11-25';
  function ghData() { try { return JSON.parse(localStorage.getItem(GH_KEY) || 'null') || {}; } catch (e) { return {}; } }
  function lernD() { try { if (window.STREAK && STREAK.data && STREAK.data.d) return STREAK.data.d; var z = JSON.parse(localStorage.getItem('lern-zeit-v1') || '{}'); return (z && z.d) || {}; } catch (e) { return {}; } }
  function ghEarned() { var d = lernD(), n = 0; for (var k in d) if (k >= GH_START) n += Math.floor((+d[k] || 0) / 600); return n; }
  /* verdientes Guthaben wird zusätzlich gespeichert, damit es an den nächsten Tagen sicher bleibt (auch wenn Lernzeit-Daten fehlen) */
  function bankEarned() { var g = ghData(), e = ghEarned(); if (e > (g.earn | 0)) { g.earn = e; try { localStorage.setItem(GH_KEY, JSON.stringify(g)); } catch (er) {} } return Math.max(e, g.earn | 0); }
  function credits() { return Math.max(0, bankEarned() - (ghData().spent | 0)); }
  function spend() { var g = ghData(); g.spent = (g.spent | 0) + 1; try { localStorage.setItem(GH_KEY, JSON.stringify(g)); } catch (e) {} }
  function todayMin() { var t = new Date(), k = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); return Math.floor((+lernD()[k] || 0) / 60); }
  function ghHtml() { var n = credits(), m = todayMin(), nx = 10 - m % 10;
    return '<div class="gh' + (n ? '' : ' empty') + '"><span style="font-size:26px">🪙</span><div style="flex:1"><span class="ghn">' + n + '</span> ' + (n === 1 ? 'Spiel' : 'Spiele') + ' Guthaben<small>+1 pro 10 Min. Lernen (bleibt erhalten) · heute ' + m + ' Min., nächstes in ' + nx + ' Min. · Bot/allein kostet 1, Freunde & zu zweit gratis</small></div></div>'; }
  function ghNope() { var b = document.querySelector('.gh'); if (b) { b.scrollIntoView({ block: 'center', behavior: 'smooth' }); if (b.animate) b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.05)' }, { transform: 'scale(1)' }], { duration: 450 }); } }
  window.GH = { credits: credits, spend: spend, html: ghHtml, nope: ghNope };
  function ghFill() { var b = document.getElementById('ghBar'); if (b) { var h = ghHtml(); if (b.innerHTML !== h) b.innerHTML = h; } }
  setInterval(ghFill, 5000);
  var FR = null, saved = null;
  function newGame(mode) {
    if (!mode) { if (credits() < 1) { openMenu(); var gb = ov.querySelector('.gh'); if (gb) { gb.scrollIntoView({ block: 'center' }); gb.animate && gb.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.04)' }, { transform: 'scale(1)' }], { duration: 400 }); } return; } spend(); }
    var col = setup.col === 'r' ? (Math.random() < .5 ? 'w' : 'b') : setup.col;
    if (mode === 'local') col = 'w';
    if (G && !G.mode && !G.over) saved = G;
    G = { st: startPos(), lv: setup.lv, me: col, moves: [], keys: [], hist: [], over: null, mode: mode || null };
    G.keys.push(key(G.st)); flip = col === 'b'; sel = null; lastM = null; if (!G.mode) save(); render(); if (!G.mode && G.st.turn !== G.me) botTurn();
  }
  function result(stt) {
    if (stt.mate && G.mode === 'local') return { r: 'x', t: 'Schachmatt – ' + (G.st.turn === 'w' ? 'Schwarz' : 'Weiß') + ' gewinnt! 🎉' };
    if (stt.mate) return G.st.turn === G.me ? { r: 'l', t: 'Schachmatt – ' + (G.mode === 'friend' ? (G.oppName || 'Dein Freund') : 'der Bot (' + G.lv + ' Elo)') + ' gewinnt.' } : { r: 'w', t: 'Schachmatt – du gewinnst! 🎉' };
    if (stt.stale) return { r: 'd', t: 'Patt – Remis.' };
    if (G.st.half >= 100) return { r: 'd', t: 'Remis (50-Züge-Regel).' };
    var k = key(G.st), n = G.keys.filter(function (x) { return x === k; }).length; if (n >= 3) return { r: 'd', t: 'Remis (dreimalige Stellungswiederholung).' };
    var pcs = G.st.b.filter(function (p) { return p !== 'x' && p !== '.' && p.toLowerCase() !== 'k'; });
    if (!pcs.length || (pcs.length === 1 && /[nbNB]/.test(pcs[0]))) return { r: 'd', t: 'Remis (zu wenig Material).' };
    return null;
  }
  function doMove(m) {
    var all = eng.legalFrom(G.st), s = san(G.st, m, all);
    G.hist.push({ st: G.st, lm: lastM });
    G.st = eng.apply(G.st, m); G.moves.push(s); G.keys.push(key(G.st)); lastM = { f: m.f, t: m.t };
    var stt = eng.status(G.st), res = result(stt);
    if (res) { G.over = res; if (!G.mode) addStat(G.lv, res.r); if (res.r === 'w' && !G.mode && window.PTS && PTS.award) { try { PTS.award('schach:' + G.lv + ':' + new Date().toISOString().slice(0, 10), Math.round(5 + G.lv / 100), 1, 'Schach'); } catch (e) {} } }
    G.uci = G.uci || []; G.uci.push(uci(m));
    if (G.mode === 'friend') { if (FR) FR.send({ mv: G.uci.slice() }); } else save();
    render();
    if (!G.over && !G.mode && G.st.turn !== G.me) botTurn();
    else if (G.pre && G.mode !== 'local') runPre();
  }
  function mine(i) { var p = G.st.b[i]; return p && p !== '.' && p !== ' ' && p !== '\n' && (G.me === 'w' ? p >= 'A' && p <= 'Z' : p >= 'a' && p <= 'z'); }
  function premoveClick(i) {
    if (G.pre && (i === G.pre.f || i === G.pre.t)) { G.pre = null; G.psel = null; return render(); }
    if (G.psel == null) { if (mine(i)) { G.pre = null; G.psel = i; } else { G.pre = null; } return render(); }
    if (i === G.psel) { G.psel = null; return render(); }
    var castle = G.st.b[G.psel] === (G.me === 'w' ? 'K' : 'k') && G.st.b[i] === (G.me === 'w' ? 'R' : 'r');
    if (castle) i = G.psel + (i > G.psel ? 2 : -2); else if (mine(i)) { G.psel = i; return render(); }
    G.pre = { f: G.psel, t: i }; G.psel = null; render();
  }
  function runPre() {
    var g0 = G; if (!G || !G.pre || G.over || busy || G.st.turn !== G.me) return;
    setTimeout(function () {
      if (G !== g0 || !G.pre || G.over || busy || G.st.turn !== G.me) return;
      var p = G.pre; G.pre = null; G.psel = null;
      var ms = eng.status(G.st).moves.filter(function (m) { return m.f === p.f && m.t === p.t; });
      if (!ms.length) return render();
      doMove(ms.find(function (m) { return !m.pr || /q/i.test(m.pr); }) || ms[0]);
    }, 120);
  }
  function uci(m) { return sqName(m.f) + sqName(m.t) + (m.pr ? m.pr.toLowerCase() : ''); }
  /* kleines Eröffnungsbuch, damit die Bots wie Menschen eröffnen */
  var BOOK = ['e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d3 d7d6', 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7', 'e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6 b1c3 f8b4',
    'e2e4 e7e5 g1f3 g8f6 f3e5 d7d6 e5f3 f6e4 d2d4 d6d5', 'e2e4 e7e5 b1c3 g8f6 f1c4 b8c6 d2d3 f8c5', 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6',
    'e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g8f6 b1c3 e7e5', 'e2e4 c7c5 b1c3 b8c6 g1f3 g7g6 d2d4 c5d4', 'e2e4 e7e6 d2d4 d7d5 b1c3 g8f6 c1g5 f8e7 e4e5 f6d7',
    'e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5 e4g3 f5g6', 'e2e4 d7d5 e4d5 d8d5 b1c3 d5a5 d2d4 g8f6 g1f3 c8f5', 'e2e4 g7g6 d2d4 f8g7 b1c3 d7d6 g1f3 g8f6',
    'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7 e2e3 e8g8', 'd2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3 d5c4', 'd2d4 d7d5 c2c4 d5c4 g1f3 g8f6 e2e3 e7e6',
    'd2d4 g8f6 c2c4 e7e6 b1c3 f8b4 e2e3 e8g8', 'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8', 'd2d4 d7d5 c1f4 g8f6 e2e3 c7c5 c2c3 b8c6',
    'd2d4 d7d5 g1f3 g8f6 c2c4 e7e6 b1c3 f8e7', 'c2c4 e7e5 b1c3 g8f6 g1f3 b8c6 g2g3 d7d5', 'c2c4 g8f6 b1c3 e7e6 e2e4 d7d5', 'g1f3 d7d5 g2g3 g8f6 f1g2 c7c6 e1g1 c8g4'];
  function bookMove() {
    var lv = lvOf(G.lv), u = G.uci || []; if (!lv.book || u.length >= lv.book || u.length !== G.moves.length) return null;
    var pre = u.join(' '), opts = BOOK.map(function (l) { return l.split(' '); }).filter(function (l) { return l.length > u.length && l.slice(0, u.length).join(' ') === pre; });
    if (!opts.length) return null; var pick = opts[Math.floor(Math.random() * opts.length)][u.length];
    return eng.status(G.st).moves.find(function (m) { return uci(m) === pick; }) || null;
  }
  function botTurn() {
    busy = true; render(); var lv = lvOf(G.lv), g0 = G;
    var t0 = Date.now(), wait = 500 + Math.random() * (G.moves.length < 6 ? 500 : 1300); /* natürliche Bedenkzeit */
    var done = function (m) {
      setTimeout(function () { if (G !== g0 || G.over) return; busy = false; if (m) { var all = eng.legalFrom(G.st), real = all.find(function (x) { return x.f === m.f && x.t === m.t && (x.pr || '') === (m.pr || ''); }); if (real) return doMove(real); } render(); }, Math.max(0, wait - (Date.now() - t0)));
    };
    var bm = bookMove(); if (bm) return done(bm);
    botMove(G.st, lv, done);
  }
  /* geschlagene Figuren und Materialvorteil (Bauer 1, Springer/Läufer 3, Turm 5, Dame 9) wie bei chess.com */
  var PV = { p: 1, n: 3, b: 3, r: 5, q: 9 }, START = { p: 8, n: 2, b: 2, r: 2, q: 1 };
  function material() { var c = { w: { p: 0, n: 0, b: 0, r: 0, q: 0 }, b: { p: 0, n: 0, b: 0, r: 0, q: 0 } }; G.st.b.forEach(function (p) { if (p === 'x' || p === '.') return; var l = p.toLowerCase(); if (l === 'k') return; c[p === l ? 'b' : 'w'][l]++; }); return c; }
  function capHtml(col) {
    var c = material(), opp = col === 'w' ? 'b' : 'w', h = '', pts = function (x) { return x.p + 3 * x.n + 3 * x.b + 5 * x.r + 9 * x.q; };
    ['q', 'r', 'b', 'n', 'p'].forEach(function (k) { var miss = Math.max(0, START[k] - c[opp][k]); for (var i = 0; i < miss; i++) h += pieceSvg(opp === 'w' ? k.toUpperCase() : k); });
    var d = pts(c[col]) - pts(c[opp]);
    return '<span class="caps">' + h + (d > 0 ? '<b class="adv">+' + d + '</b>' : '') + '</span>';
  }
  function render() {
    if (!G) return openMenu();
    var stt = eng.status(G.st), moves = (!busy && !G.over && (G.mode === 'local' || G.st.turn === G.me)) ? stt.moves : [], tg = {};
    if (sel != null) moves.forEach(function (m) { if (m.f === sel) tg[m.t] = m.c !== '.' ? 'cap' : 'mv'; });
    var kc = stt.check ? G.st.b.indexOf(G.st.turn === 'w' ? 'K' : 'k') : -1, h = '';
    var mated = stt.mate ? kc : -1, winK = stt.mate ? G.st.b.indexOf(G.st.turn === 'w' ? 'k' : 'K') : -1;
    for (var rr = 0; rr < 8; rr++) for (var cc = 0; cc < 8; cc++) {
      var r = flip ? 7 - rr : rr, c = flip ? 7 - cc : cc, i = 21 + r * 10 + c, p = G.st.b[i], light = (r + c) % 2 === 0;
      var cls = 'sq ' + (light ? 'l' : 'd') + (sel === i || G.psel === i ? ' sel' : '') + (G.pre && (G.pre.f === i || G.pre.t === i) ? ' pre' : '') + (lastM && (lastM.f === i || lastM.t === i) ? ' lm' : '') + (i === kc ? ' chk' : '') + (i === mated ? ' mated' : '') + (i === winK ? ' wink' : '') + (tg[i] ? ' ' + tg[i] : '');
      h += '<div class="' + cls + '" data-sq="' + i + '">' + (p !== '.' ? pieceSvg(p) : '') + (i === mated ? '<span class="mbadge">#</span>' : '') + (i === winK ? '<span class="wbadge">👑</span>' : '') +
        (rr === 7 ? '<span class="co f">' + FILES[c] + '</span>' : '') + (cc === 0 ? '<span class="co r">' + (8 - r) + '</span>' : '') + '</div>';
    }
    var oppN = G.mode === 'friend' ? '👤 ' + esc(G.oppName || 'Freund') + ' <small>' + (G.me === 'w' ? 'Schwarz' : 'Weiß') + (FR && !FR.oppHere() ? (FR.left() ? ' · hat verlassen' : ' · verbindet …') : '') + '</small>' : G.mode === 'local' ? '♚' + VS + ' Schwarz' : ICON[G.lv] + ' Bot <small>' + G.lv + ' Elo' + (busy ? ' · denkt nach …' : '') + '</small>';
    var meN = G.mode === 'local' ? '♔' + VS + ' Weiß' : 'Du <small>' + (G.me === 'w' ? 'Weiß' : 'Schwarz') + '</small>';
    var myTurnNow = G.mode === 'local' || G.st.turn === G.me;
    var topCol = G.mode === 'local' ? 'b' : (G.me === 'w' ? 'b' : 'w'), botCol = topCol === 'w' ? 'b' : 'w';
    oppN += capHtml(topCol); meN += capHtml(botCol);
    var botTop = '<div class="pl' + (G.st.turn !== G.me && G.mode !== 'local' && !G.over ? ' turn' : G.mode === 'local' && G.st.turn === 'b' && !G.over ? ' turn' : '') + '">' + oppN + '</div>';
    var meBot = '<div class="pl' + ((G.mode === 'local' ? G.st.turn === 'w' : G.st.turn === G.me) && !G.over ? ' turn' : '') + '">' + meN + '</div>';
    var msg = G.over ? '<div class="st end">' + esc(G.over.t) + '</div>' : '<div class="st">' + (stt.check ? 'Schach! ' : '') + (G.mode === 'local' ? (G.st.turn === 'w' ? 'Weiß' : 'Schwarz') + ' ist am Zug.' : G.st.turn === G.me ? 'Du bist am Zug.' : G.mode === 'friend' ? esc(G.oppName || 'Dein Freund') + ' überlegt …' : '') + '</div>';
    var ml = ''; for (var k = 0; k < G.moves.length; k += 2) ml += '<b>' + (k / 2 + 1) + '.</b> ' + esc(G.moves[k]) + ' ' + esc(G.moves[k + 1] || '') + ' &nbsp;';
    ov.innerHTML = '<div class="ct"><h2>♞' + VS + ' Schach</h2><button class="cx" data-c="close" aria-label="Schließen">×</button></div><div class="cw">' + botTop +
      '<div class="bd">' + h + (stt.mate ? '<div class="mateov"><b>Schachmatt!</b><span>' + esc(G.mode === 'local' ? (G.st.turn === 'w' ? 'Schwarz' : 'Weiß') + ' gewinnt' : G.st.turn === G.me ? (G.mode === 'friend' ? (G.oppName || 'Dein Freund') + ' gewinnt' : 'Der Bot gewinnt') : 'Du gewinnst! 🎉') + '</span></div>' : '') + '</div>' + meBot + msg +
      '<div class="cb">' + (G.over && G.moves.length ? '<button class="btn main" data-c="analyse">📊 Partieanalyse</button>' : '') + (G.over ? (G.mode === 'friend' ? '<button class="btn main" data-c="close">Fertig</button>' : '<button class="btn main" data-c="again">Nochmal</button>') : (G.mode === 'friend' ? '' : '<button class="btn" data-c="undo"' + (G.hist.length && !busy ? '' : ' disabled') + '>↶ Zug zurück</button>') + '<button class="btn" data-c="resign">Aufgeben</button>') + '<button class="btn" data-c="flip">⇅ Drehen</button>' + (G.mode === 'friend' ? '' : '<button class="btn" data-c="menu">Neue Partie</button>') + '</div>' +
      (ml ? '<div class="mvs">' + ml + '</div>' : '') + '</div>' +
      (promo ? '<div class="pp"><div>' + ['q', 'r', 'b', 'n'].map(function (x) { var wh = G.st.turn === 'w', pc = wh ? x.toUpperCase() : x; return '<button data-pr="' + pc + '">' + pieceSvg(pc) + '</button>'; }).join('') + '</div></div>' : '');
    var mv = ov.querySelector('.mvs'); if (mv) mv.scrollTop = mv.scrollHeight;
    ov.hidden = false; document.body.style.overflow = 'hidden';
  }
  ov.addEventListener('click', function (e) {
    var c = e.target.closest('[data-c]'), a = c && c.dataset.c;
    if (a === 'close') { if (G && G.mode === 'friend') { if (!G.over && !c.dataset.sure) { c.dataset.sure = '1'; c.textContent = '?'; c.title = 'Nochmal tippen: Partie verlassen'; return; } var f = FR; FR = null; G = saved; saved = null; if (f) f.end(); } else if (G && G.mode === 'local') { G = saved; saved = null; } ov.hidden = true; ov.innerHTML = ''; document.body.style.overflow = ''; return; }
    if (a === 'friends') { ov.hidden = true; ov.innerHTML = ''; document.body.style.overflow = ''; var gb = document.querySelector('.mainnav [data-main=games]'); if (gb) gb.click(); setTimeout(function () { var o = document.querySelector('#games .online'); if (o) { o.scrollIntoView({ block: 'start', behavior: 'smooth' }); o.style.outline = '3px solid var(--blue)'; setTimeout(function () { o.style.outline = ''; }, 2500); } }, 80); return; }
    if (a === 'local') return newGame('local');
    if (a === 'resume') { if (saved) { G = saved; saved = null; } return render(); }
    if (a === 'new') return newGame();
    if (a === 'menu' || a === 'again') { if (G && G.mode === 'friend') return; if (G && G.mode === 'local') { G = saved; saved = null; return openMenu(); } if (G && !G.over && G.moves.length && a === 'menu' && !c.dataset.sure) { c.dataset.sure = '1'; c.textContent = 'Wirklich? Nochmal tippen'; return; } if (G && !G.over && a === 'menu') { G.over = { r: 'l', t: 'Aufgegeben.' }; addStat(G.lv, 'l'); save(); } return openMenu(); }
    if (a === 'flip') { flip = !flip; return render(); }
    if (a === 'analyse') return startAnalysis();
    if (a === 'resign') { if (!c.dataset.sure) { c.dataset.sure = '1'; c.textContent = 'Wirklich aufgeben?'; return; }
      if (G.mode === 'local') G.over = { r: 'x', t: (G.st.turn === 'w' ? 'Weiß' : 'Schwarz') + ' hat aufgegeben.' }; else { G.over = { r: 'l', t: 'Du hast aufgegeben.' }; if (!G.mode) addStat(G.lv, 'l'); }
      if (G.mode === 'friend' && FR) FR.send({ mv: (G.uci || []).slice(), res: 1 }); save(); return render(); }
    if (a === 'undo') { if (busy) return; var back = G.hist.pop(); if (!back) return; G.moves.pop(); G.keys.pop(); if (back.st.turn !== G.me && G.hist.length) { back = G.hist.pop(); G.moves.pop(); G.keys.pop(); } G.st = back.st; lastM = back.lm; sel = null; save(); return render(); }
    var lv = e.target.closest('[data-lv]'); if (lv) { setup.lv = +lv.dataset.lv; try { localStorage.setItem('schach-setup', JSON.stringify(setup)); } catch (er) {} return openMenu(); }
    var co = e.target.closest('[data-col]'); if (co) { setup.col = co.dataset.col; try { localStorage.setItem('schach-setup', JSON.stringify(setup)); } catch (er) {} return openMenu(); }
    var pr = e.target.closest('[data-pr]'); if (pr && promo) { var m = promo.find(function (x) { return x.pr === pr.dataset.pr; }); promo = null; sel = null; return doMove(m); }
    var sq = e.target.closest('[data-sq]'); if (!sq || !G || G.over) return;
    /* Pre-Moves: während der Gegner am Zug ist, Zug vormerken – er wird sofort gespielt, wenn du dran bist (falls dann erlaubt) */
    if (G.mode !== 'local' && (busy || G.st.turn !== G.me)) { premoveClick(+sq.dataset.sq); return; }
    if (busy) return;
    var i = +sq.dataset.sq, ms = eng.status(G.st).moves;
    if (sel != null) { var cand = ms.filter(function (m) { return m.f === sel && m.t === i; }); if (cand.length) { if (cand.length > 1) { promo = cand; return render(); } sel = null; return doMove(cand[0]); } }
    sel = ms.some(function (m) { return m.f === i; }) ? (sel === i ? null : i) : null; render();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !ov.hidden) { ov.hidden = true; ov.innerHTML = ''; document.body.style.overflow = ''; } });

  /* Karte im Spiele-Bereich */
  function card() {
    var host = document.querySelector('#schachTab .chcards'); if (!host || host.querySelector('.chess-card')) return;
    var d = document.createElement('div'); d.className = 'gc chess-card';
    d.innerHTML = '<h3>♞' + VS + ' Schach</h3><p class="meta">Gegen Bots von 200 bis 3200 Elo – vom Anfänger bis zur Maschine. Siege bringen Punkte für die Rangliste.</p><div class="gbtns"><button class="btn main" style="margin:0;width:auto" data-chess>' + (G && !G.over ? 'Partie fortsetzen' : 'Spielen') + '</button></div>';
    host.appendChild(d);
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-chess]')) { e.preventDefault(); if (G && !G.over) render(); else openMenu(); } });
  var qq = 0; new MutationObserver(function () { if (qq) return; qq = requestAnimationFrame(function () { qq = 0; card(); ghFill(); }); }).observe(document.body, { childList: true, subtree: true });
  card();
  /* Gegen Freunde über den Raum der Spiele-Seite: jede Seite schickt die ganze Zugliste */
  function friend(o) {
    if (G && !G.mode && !G.over) saved = G;
    FR = o; G = { st: startPos(), lv: 0, me: o.side === 1 ? 'w' : 'b', moves: [], keys: [], hist: [], over: null, mode: 'friend', oppName: o.oppName, uci: [] };
    G.keys.push(key(G.st)); flip = G.me === 'b'; sel = null; lastM = null; render();
  }
  function friendSync() {
    if (!FR || !G || G.mode !== 'friend') return;
    var os = FR.opp(), mv = os && Array.isArray(os.mv) ? os.mv.filter(function (x) { return typeof x === 'string' && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(x); }) : null;
    if (mv && !G.over && G.st.turn !== G.me && mv.length === G.uci.length + 1 && mv.slice(0, G.uci.length).join() === G.uci.join()) {
      var u = mv[mv.length - 1], m = eng.status(G.st).moves.find(function (x) { return uci(x) === u; });
      if (m) { doMove(m); G.uci.length = mv.length; G.uci = mv.slice(); }
    }
    if (os && os.res && !G.over) G.over = { r: 'w', t: (G.oppName || 'Dein Freund') + ' hat aufgegeben – du gewinnst! 🎉' };
    if (!ov.hidden) render();
  }
  /* ================= Partieanalyse ================= */
  var AN = null;
  var CLS = { brilliant: ['!!', 'Brillant', '#26c2a3'], great: ['!', 'Großartig', '#5c8bb0'], best: ['★', 'Bester Zug', '#81b64c'], good: ['✓', 'Gut', '#95b776'], inacc: ['?!', 'Ungenauigkeit', '#f7c045'], mistake: ['?', 'Fehler', '#ffa459'], miss: ['✕', 'Verpasst', '#ff7769'], blunder: ['??', 'Patzer', '#fa412d'], book: ['📖', 'Eröffnung', '#a88865'] };
  function cp(sc) { return Math.max(-1500, Math.min(1500, sc)); }
  function winP(c) { return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * c)) - 1); }
  function positions() {
    var arr = [], st = startPos(); arr.push(st);
    if (G.uci && G.uci.length === G.moves.length) { G.uci.forEach(function (u) { var m = eng.status(st).moves.find(function (x) { return uci(x) === u; }); if (!m) return; st = eng.apply(st, m); arr.push(st); }); if (arr.length === G.moves.length + 1) return arr; }
    arr = G.hist.map(function (h) { return h.st; }); arr.push(G.st); return arr.length === G.moves.length + 1 ? arr : null;
  }
  function startAnalysis() {
    var pos = positions(); if (!pos) { alert('Diese Partie kann nicht analysiert werden.'); return; }
    var ms = pos.length > 70 ? 300 : 550;
    AN = { pos: pos, ev: [], s2: [], best: [], i: 0, done: false, ply: pos.length - 1, moves: G.moves.slice(), uci: (G.uci || []).slice(), me: G.mode === 'local' ? null : G.me };
    renderAn();
    (function next(k) {
      if (!AN || AN.pos !== pos) return;
      if (k >= pos.length) { AN.done = true; classify(); return renderAn(); }
      anaPos(pos[k], ms, function (r) { if (!AN || AN.pos !== pos) return; AN.ev[k] = r.s; AN.s2[k] = r.s2; AN.best[k] = r.best ? uci(r.best) : null; AN.i = k + 1; if (k % 3 === 0 || k === pos.length - 1) renderAn(); next(k + 1); });
    })(0);
  }
  function classify() {
    /* Bewertung immer aus Sicht von Weiß */
    AN.w = AN.ev.map(function (s, k) { return cp(AN.pos[k].turn === 'w' ? s : -s); });
    AN.cls = []; var acc = { w: [], b: [] }, cnt = { w: {}, b: {} };
    for (var k = 0; k < AN.moves.length; k++) {
      var col = AN.pos[k].turn, sign = col === 'w' ? 1 : -1, before = AN.w[k] * sign, after = AN.w[k + 1] * sign, loss = Math.max(0, before - after);
      var wl = Math.max(0, winP(before) - winP(after)), c;
      var isBest = AN.uci[k] && AN.uci[k] === AN.best[k] || loss <= 8;
      var mv = isBest || wl < 2 ? eng.status(AN.pos[k]).moves.find(function (x) { return uci(x) === AN.uci[k]; }) : null;
      var alt = AN.s2[k] == null ? null : cp(AN.s2[k]);
      if (k < 8 && isBook(k)) c = 'book';
      else if (mv && (isBest || wl < 2) && eng.hangs(AN.pos[k], mv) && winP(before) <= 92 && winP(after) >= 45) c = 'brilliant';
      else if (isBest && alt != null && winP(before) - winP(alt) >= 15 && winP(after) >= 40) c = 'great';
      else if (AN.uci[k] && AN.uci[k] === AN.best[k] || loss <= 8) c = 'best';
      else if (wl < 4) c = 'good'; else if (wl < 9) c = 'inacc'; else if (wl < 18) c = 'mistake'; else c = 'blunder';
      if ((c === 'inacc' || c === 'mistake' || c === 'blunder') && winP(before) >= 70 && wl >= 9) { var pb0 = k ? AN.w[k - 1] * sign : 0; if (winP(before) - winP(pb0) >= 15 || Math.abs(before) >= 1400) c = 'miss'; }
      AN.cls.push(c); cnt[col][c] = (cnt[col][c] || 0) + 1;
      acc[col].push(Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * wl) - 3.1669)));
    }
    AN.acc = { w: avg(acc.w), b: avg(acc.b) }; AN.cnt = cnt;
  }
  function avg(a) { return a.length ? Math.round(a.reduce(function (x, y) { return x + y; }, 0) / a.length * 10) / 10 : null; }
  function isBook(k) { var pre = AN.uci.slice(0, k + 1).join(' '); return !!pre && BOOK.some(function (l) { return l.indexOf(pre) === 0; }); }
  function fmtEv(c) { if (Math.abs(c) >= 1400) return c > 0 ? 'M' : '-M'; return (c > 0 ? '+' : '') + (c / 100).toFixed(1).replace('.', ','); }
  function renderAn() {
    if (!AN) return;
    var k = AN.ply, st = AN.pos[k], prev = k ? AN.pos[k - 1] : null, h = '';
    /* blau: der bessere Zug statt des gespielten (auf der Startstellung: bester erster Zug) */
    var bestU = k === 0 ? AN.best[0] : (AN.cls && AN.cls[k - 1] !== 'best' && AN.cls[k - 1] !== 'book' && AN.best[k - 1] !== AN.uci[k - 1] ? AN.best[k - 1] : null);
    var lmU = k ? AN.uci[k - 1] : null, from = lmU ? sqIdx(lmU.slice(0, 2)) : -1, to = lmU ? sqIdx(lmU.slice(2, 4)) : -1;
    var bf = bestU ? sqIdx(bestU.slice(0, 2)) : -1, bt = bestU ? sqIdx(bestU.slice(2, 4)) : -1;
    for (var rr = 0; rr < 8; rr++) for (var cc = 0; cc < 8; cc++) {
      var r = flip ? 7 - rr : rr, c = flip ? 7 - cc : cc, i = 21 + r * 10 + c, p = st.b[i], light = (r + c) % 2 === 0;
      h += '<div class="sq ' + (light ? 'l' : 'd') + (i === from || i === to ? ' lm' : '') + '' + '">' + (p !== '.' ? pieceSvg(p) : '') + (rr === 7 ? '<span class="co f">' + FILES[c] + '</span>' : '') + (cc === 0 ? '<span class="co r">' + (8 - r) + '</span>' : '') +
        (i === to && AN.cls && AN.cls[k - 1] ? '<span class="badge" style="background:' + CLS[AN.cls[k - 1]][2] + '">' + CLS[AN.cls[k - 1]][0] + '</span>' : '') + '</div>';
    }
    if (AN.done && bf > 0 && bt > 0) { var xy = function (i) { var r = (i / 10 | 0) - 2, c = i % 10 - 1; return { x: (flip ? 7 - c : c) + .5, y: (flip ? 7 - r : r) + .5 }; }, A = xy(bf), Bp = xy(bt), dx = Bp.x - A.x, dy = Bp.y - A.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, hx = Bp.x - ux * .42, hy = Bp.y - uy * .42, px = -uy, py = ux;
      h += '<svg class="arw" viewBox="0 0 8 8" aria-hidden="true"><g opacity=".9"><line x1="' + (A.x + ux * .15) + '" y1="' + (A.y + uy * .15) + '" x2="' + hx + '" y2="' + hy + '" stroke="#81b64c" stroke-width=".17" stroke-linecap="round"/><polygon points="' + (Bp.x - ux * .08) + ',' + (Bp.y - uy * .08) + ' ' + (hx + px * .24) + ',' + (hy + py * .24) + ' ' + (hx - px * .24) + ',' + (hy - py * .24) + '" fill="#81b64c"/></g></svg>'; }
    var ev = AN.done ? AN.w[k] : 0, wh = AN.done ? Math.round(winP(ev)) : 50;
    var top = '<div class="ct"><h2>📊 Partieanalyse</h2><button class="cx" data-a2="close" aria-label="Schließen">×</button></div><div class="cw">';
    if (!AN.done) { var pct = Math.round(AN.i / AN.pos.length * 100); ov.innerHTML = top + '<p style="margin:30px 0 8px;text-align:center;font-weight:600">Stockfish 17.1 prüft jeden Zug … ' + pct + ' %</p><div class="anbar"><i style="width:' + pct + '%"></i></div><p class="meta" style="text-align:center">Dauert etwa ' + Math.ceil(AN.pos.length * 1.3) + ' Sekunden.</p></div>'; return; }
    var name = function (col) { return AN.me ? (col === AN.me ? 'Du' : G.mode === 'friend' ? esc(G.oppName || 'Freund') : 'Bot (' + G.lv + ')') : (col === 'w' ? 'Weiß' : 'Schwarz'); };
    var sum = '<div class="ansum">' + ['w', 'b'].map(function (col) { return '<div><b>' + name(col) + '</b><span class="acc">' + (AN.acc[col] == null ? '–' : String(AN.acc[col]).replace('.', ',')) + '</span><small>Genauigkeit</small>' +
      Object.keys(CLS).filter(function (c) { return c !== 'book'; }).map(function (c) { return '<div class="cl"><i style="background:' + CLS[c][2] + '">' + CLS[c][0] + '</i>' + CLS[c][1] + '<b>' + (AN.cnt[col][c] || 0) + '</b></div>'; }).join('') + '</div>'; }).join('') + '</div>';
    /* Bewertungskurve */
    var n = AN.w.length, W = 300, H = 60, pts = AN.w.map(function (v, j) { return (j / Math.max(1, n - 1) * W).toFixed(1) + ',' + (H - winP(v) / 100 * H).toFixed(1); }).join(' ');
    var graph = '<svg class="graph" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><rect width="' + W + '" height="' + H + '" fill="#403d39"/><polygon points="0,' + H + ' ' + pts + ' ' + W + ',' + H + '" fill="#f0f0f0"/><line x1="0" x2="' + W + '" y1="' + H / 2 + '" y2="' + H / 2 + '" stroke="#888" stroke-width=".5"/>' +
      AN.cls.map(function (c, j) { return c === 'mistake' || c === 'blunder' || c === 'miss' ? '<circle cx="' + ((j + 1) / Math.max(1, n - 1) * W).toFixed(1) + '" cy="' + (H - winP(AN.w[j + 1]) / 100 * H).toFixed(1) + '" r="2.5" fill="' + CLS[c][2] + '"/>' : ''; }).join('') +
      '<line x1="' + (k / Math.max(1, n - 1) * W).toFixed(1) + '" x2="' + (k / Math.max(1, n - 1) * W).toFixed(1) + '" y1="0" y2="' + H + '" stroke="#5c8bb0" stroke-width="1.5"/></svg>';
    var c0 = k ? AN.cls[k - 1] : null, info = '';
    if (c0) { var bestSan = '', pb = AN.best[k - 1]; if (pb && pb !== AN.uci[k - 1]) { var bm = eng.status(prev).moves.find(function (x) { return uci(x) === pb; }); if (bm) bestSan = san(prev, bm, eng.legalFrom(prev)); }
      info = '<div class="aninfo"><i style="background:' + CLS[c0][2] + '">' + CLS[c0][0] + '</i><b>' + esc(AN.moves[k - 1]) + '</b> ist ' + (c0 === 'brilliant' ? 'brillant – ein starkes Opfer!' : c0 === 'great' ? 'großartig – der einzige wirklich gute Zug!' : c0 === 'best' ? 'der beste Zug' : c0 === 'book' ? 'ein bekannter Eröffnungszug' : c0 === 'good' ? 'ein guter Zug' : c0 === 'inacc' ? 'eine Ungenauigkeit' : c0 === 'mistake' ? 'ein Fehler' : c0 === 'miss' ? 'eine verpasste Chance' : 'ein Patzer') + '.' + (bestSan && ['best', 'book', 'brilliant', 'great'].indexOf(c0) < 0 ? ' Besser war <b>' + esc(bestSan) + '</b> (grüner Pfeil).' : '') + '</div>'; }
    else info = '<div class="aninfo">Startstellung – tippe auf einen Zug oder blättere mit den Pfeilen.' + (bestU ? ' Grüner Pfeil: bester Zug.' : '') + '</div>';
    var ml = ''; for (var j = 0; j < AN.moves.length; j++) { if (j % 2 === 0) ml += '<span class="mn">' + (j / 2 + 1) + '.</span>'; ml += '<button data-ply="' + (j + 1) + '" class="' + (j + 1 === k ? 'on' : '') + '">' + esc(AN.moves[j]) + (AN.cls[j] !== 'best' && AN.cls[j] !== 'good' && AN.cls[j] !== 'book' ? '<i style="color:' + CLS[AN.cls[j]][2] + '">' + CLS[AN.cls[j]][0] + '</i>' : '') + '</button>'; }
    ov.innerHTML = top + sum + graph + '<div class="anb"><div class="evbar"><i style="height:' + (100 - wh) + '%"></i><span>' + fmtEv(ev) + '</span></div><div class="bd">' + h + '</div></div>' + info +
      '<div class="cb"><button class="btn" data-a2="first">⏮</button><button class="btn" data-a2="prev">◀</button><button class="btn" data-a2="next">▶</button><button class="btn" data-a2="last">⏭</button><button class="btn" data-a2="flip">⇅</button></div>' +
      '<div class="anml">' + ml + '</div>' + (function () { var out = []; AN.cls.forEach(function (c, j) { if ((c === 'miss' || c === 'mistake' || c === 'blunder') && AN.best[j] && AN.best[j] !== AN.uci[j]) { var bm = eng.status(AN.pos[j]).moves.find(function (x) { return uci(x) === AN.best[j]; }); out.push('<button data-ply="' + (j + 1) + '"><i style="background:' + CLS[c][2] + '">' + CLS[c][0] + '</i>' + (Math.floor(j / 2) + 1) + (j % 2 ? '…' : '.') + ' <b>' + esc(AN.moves[j]) + '</b><span>besser: ' + (bm ? esc(san(AN.pos[j], bm, eng.legalFrom(AN.pos[j]))) : '') + '</span></button>'); } }); return out.length ? '<div class="anmiss"><b>Verpasste Züge</b>' + out.join('') + '</div>' : ''; })() + '<div class="cb" style="margin-top:12px"><button class="btn" data-a2="back">Zurück zur Partie</button></div></div>';
    var mlist = ov.querySelector('.anml'), on = ov.querySelector('.anml .on'); if (on && mlist) { var oy = on.offsetTop - mlist.offsetTop; if (oy < mlist.scrollTop || oy > mlist.scrollTop + mlist.clientHeight - 24) mlist.scrollTop = oy - mlist.clientHeight / 2; }
    if (AN.lastPly != null && AN.lastPly !== AN.ply) { var bdv = ov.querySelector('.anb'); if (bdv) ov.scrollTop = bdv.offsetTop + bdv.offsetHeight / 2 - ov.clientHeight / 2; }
    AN.lastPly = AN.ply;
  }
  function sqIdx(n) { return 21 + (8 - +n[1]) * 10 + FILES.indexOf(n[0]); }
  ov.addEventListener('click', function (e) {
    if (!AN) return; var b = e.target.closest('[data-a2],[data-ply]'); if (!b) return; e.stopPropagation();
    if (b.dataset.ply) { AN.ply = +b.dataset.ply; return renderAn(); }
    var a = b.dataset.a2, n = AN.pos.length - 1;
    if (a === 'close') { AN = null; ov.hidden = true; ov.innerHTML = ''; document.body.style.overflow = ''; return; }
    if (a === 'back') { AN = null; return render(); }
    if (!AN.done) return;
    if (a === 'first') AN.ply = 0; else if (a === 'prev') AN.ply = Math.max(0, AN.ply - 1); else if (a === 'next') AN.ply = Math.min(n, AN.ply + 1); else if (a === 'last') AN.ply = n; else if (a === 'flip') flip = !flip;
    renderAn();
  }, true);
  document.addEventListener('keydown', function (e) { if (!AN || !AN.done || ov.hidden) return; if (e.key === 'ArrowLeft') { AN.ply = Math.max(0, AN.ply - 1); renderAn(); e.preventDefault(); } if (e.key === 'ArrowRight') { AN.ply = Math.min(AN.pos.length - 1, AN.ply + 1); renderAn(); e.preventDefault(); } });
  /* Zuschauen: kleiner Schnappschuss der laufenden Partie für die Lobby, und ein Mini-Brett dafür */
  function snap() {
    if (!G || !G.st || AN) return null;
    var fr = G.mode === 'friend' && FR;
    if (!fr && (ov.hidden || !ov.querySelector('.bd'))) return null;
    var b = ''; for (var r = 0; r < 8; r++) for (var c = 0; c < 8; c++) { var p = G.st.b[21 + r * 10 + c]; b += /^[prnbqkPRNBQK]$/.test(p) ? p : '.'; }
    var to64 = function (q) { return (Math.floor(q / 10) - 2) * 8 + (q % 10) - 1; };
    return { k: 'ch', m: fr ? 'friend' : G.mode === 'local' ? 'local' : 'bot', lv: G.lv | 0, o: fr ? String(G.oppName || '').slice(0, 20) : '', me: G.me === 'b' ? 'b' : 'w', t: G.st.turn === 'b' ? 'b' : 'w', b: b, n: G.moves.length, lm: lastM ? [to64(lastM.f), to64(lastM.t)] : null, ov: G.over ? String(G.over.r || 'x') : '' };
  }
  function mini(s) {
    var b = typeof s.b === 'string' && s.b.length === 64 ? s.b : '', flip = s.me === 'b', lm = Array.isArray(s.lm) ? s.lm : [], h = '<div class="wbd">';
    for (var i = 0; i < 64; i++) { var j = flip ? 63 - i : i, r = j >> 3, c = j & 7, p = b[j] || '.'; h += '<div class="wsq ' + ((r + c) % 2 ? 'd' : 'l') + (lm.indexOf(j) >= 0 ? ' lm' : '') + '">' + (/^[prnbqkPRNBQK]$/.test(p) ? pieceSvg(p) : '') + '</div>'; }
    return h + '</div>';
  }
  var wcss = document.createElement('style');
  wcss.textContent = '#watchPop .wbd{display:grid;grid-template-columns:repeat(8,1fr);aspect-ratio:1;max-width:360px;margin:0 auto;border-radius:8px;overflow:hidden;border:2px solid var(--line)}#watchPop .wsq{position:relative}#watchPop .wsq.l{background:#ebecd0}#watchPop .wsq.d{background:#779556}#watchPop .wsq.lm.l{background:#f5f682}#watchPop .wsq.lm.d{background:#bbcb2b}' +
    '#watchPop .pc{position:absolute;inset:4%;width:92%;height:92%;display:block;filter:drop-shadow(0 1px 1px rgba(0,0,0,.3))}#watchPop .pc g{stroke-linejoin:round;stroke-linecap:round;stroke-width:1.5}#watchPop .pw g{fill:#fff;stroke:#262421}#watchPop .pw .ln,#watchPop .pw .cr{fill:none;stroke:#262421}#watchPop .pb g{fill:#3a3735;stroke:#111}#watchPop .pb .ln{fill:none;stroke:#d6d6d6;stroke-width:1.2}#watchPop .pb .cr{fill:none;stroke:#111;stroke-width:2}#watchPop .pc .ey{fill:#262421;stroke:none}#watchPop .pb .ey{fill:#d6d6d6}';
  document.head.appendChild(wcss);
  /* nach einem Neuladen die offene Bot-Partie wieder anzeigen (Stellung ist ohnehin gespeichert) */
  var chReady = false;
  setInterval(function () { if (!chReady) return; try { if (!ov.hidden && G && !G.mode && !G.over && ov.querySelector('.bd')) sessionStorage.setItem('chess-open', '1'); else sessionStorage.removeItem('chess-open'); } catch (e) {} }, 1000);
  setTimeout(function () { var o = null; try { o = sessionStorage.getItem('chess-open'); } catch (e) {} if (o && G && !G.mode && !G.over && ov.hidden) { render(); var t = document.createElement('div'); t.className = 'stoast'; t.style.zIndex = '300'; t.textContent = 'Deine Partie ist wieder da – weiter geht’s!'; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 3500); } chReady = true; }, 1300);
  /* Duell nach dem Neuladen: Zugliste merken und wieder einspielen */
  function friendUci() { return G && G.mode === 'friend' && !G.over && FR ? (G.uci || []).slice() : null; }
  function friendLoad(list) {
    if (!G || G.mode !== 'friend') return;
    (list || []).forEach(function (u) { var m = eng.status(G.st).moves.find(function (x) { return uci(x) === u; }); if (m) doMove(m); });
    if (!ov.hidden) render();
  }
  window.SCHACH = { open: openMenu, eng: eng, piece: pieceSvg, sqName: sqName, friend: friend, friendSync: friendSync, show: function () { if (G) render(); }, snap: snap, mini: mini, friendUci: friendUci, friendLoad: friendLoad };
})();
