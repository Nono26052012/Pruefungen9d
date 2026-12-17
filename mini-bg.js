/* Mini-KI für „Eigene Wünsche“ (Hintergründe) in der Web-Version: versteht den Wunschtext ohne Internet-KI anhand von Wörtern
   für Farben, Motive, Muster und Bewegung und liefert dasselbe Format wie die KI in der Claude-App (siehe cleanCbg in app.html).
   Aufruf: CBG_MINI(text, 'dark' | 'light') → Objekt oder null, wenn nichts erkannt wurde. */
(function () {
  'use strict';
  /* Farbe: [Wortanfang, Farbton, Sättigung, Helligkeit] – längere Wörter zuerst */
  var COL = [['himmelblau', 200, 80, 60], ['hellblau', 200, 80, 65], ['dunkelblau', 225, 75, 35], ['nachtblau', 230, 65, 28], ['marineblau', 222, 70, 30], ['neonblau', 195, 100, 55], ['hellgruen', 105, 65, 60], ['dunkelgruen', 145, 60, 30], ['neongruen', 115, 100, 52], ['mint', 160, 55, 60],
    ['dunkelrot', 355, 75, 33], ['weinrot', 345, 65, 32], ['hellrot', 0, 85, 65], ['neonpink', 320, 100, 58], ['hellrosa', 340, 80, 80], ['tuerkis', 175, 70, 45], ['petrol', 188, 70, 32], ['cyan', 185, 85, 50], ['lila', 275, 70, 58], ['violett', 270, 70, 52], ['lavendel', 260, 55, 72], ['flieder', 285, 45, 70], ['indigo', 243, 65, 52],
    ['magenta', 310, 85, 52], ['pink', 330, 85, 60], ['rosa', 340, 75, 75], ['koralle', 12, 85, 64], ['lachs', 10, 75, 70], ['pfirsich', 25, 85, 75], ['orange', 25, 92, 54], ['bernstein', 38, 95, 50], ['gelb', 50, 95, 54], ['golden', 44, 85, 52], ['goldig', 44, 85, 52], ['gold', 44, 85, 52], ['beige', 38, 35, 72], ['creme', 42, 50, 82],
    ['braun', 25, 50, 35], ['bronze', 28, 55, 45], ['silbern', 215, 10, 70], ['silber', 215, 10, 70], ['grau', 220, 6, 52], ['schwarz', 230, 8, 8], ['weiss', 0, 0, 96], ['rot', 358, 80, 52], ['blau', 215, 80, 54], ['gruen', 140, 60, 44]];
  /* Motiv: [Wörter, Name, Grundfarbe bgc, Hauptfarbe main, Schichten [Art, Farbe h,s,l, Deckkraft, Größe, x, y], Bewegung] */
  var TH = [
    [/^(polarlicht|nordlicht|aurora)/, 'Polarlicht', [220, 55, 40], [160, 70, 50], [['glow', 150, 80, 55, .4, 110, 22, 25], ['glow', 275, 75, 60, .36, 100, 78, 35], ['glow', 185, 80, 55, .26, 130, 50, 85]], ['shimmer', 14]],
    [/^(weltraum|weltall|universum|galaxie|galaxy|kosmos|all$|space|milchstrasse|nebula)/, 'Weltraum', [250, 50, 30], [262, 75, 55], [['stars', 220, 40, 88, .6, 70, 30, 40], ['glow', 285, 75, 55, .34, 110, 25, 30], ['glow', 215, 85, 55, .3, 120, 78, 70]], ['drift', 34]],
    [/^(nachthimmel|sternenhimmel|sternennacht|nacht)/, 'Nachthimmel', [228, 60, 35], [225, 75, 55], [['stars', 48, 60, 88, .6, 76, 28, 35], ['glow', 235, 70, 55, .28, 130, 50, 15]], ['drift', 38]],
    [/^(sonnenuntergang|abendrot|sunset|daemmerung|abendhimmel)/, 'Sonnenuntergang', [18, 60, 48], [18, 88, 52], [['glow', 28, 95, 58, .46, 130, 50, 95], ['glow', 340, 80, 60, .36, 120, 20, 60], ['glow', 275, 60, 55, .3, 140, 80, 10]], ['shimmer', 18]],
    [/^(sonnenaufgang|morgenrot|morgen$)/, 'Sonnenaufgang', [35, 65, 55], [35, 90, 52], [['glow', 45, 95, 62, .46, 130, 50, 100], ['glow', 350, 75, 70, .32, 120, 80, 50], ['glow', 205, 70, 65, .24, 130, 20, 10]], ['shimmer', 18]],
    [/^(sonne|sonnig|sommer)/, 'Sonne', [45, 65, 55], [40, 92, 50], [['rings', 45, 90, 55, .22, 46, 82, 8], ['glow', 46, 95, 58, .46, 110, 82, 8]], ['shimmer', 12]],
    [/^(meer|ozean|unterwasser|see$|wasser|strand|tiefsee|aquarium|insel|karibik)/, 'Meer', [200, 65, 45], [195, 80, 45], [['waves', 195, 75, 55, .32, 44, 50, 50], ['glow', 180, 75, 50, .3, 130, 30, 90], ['glow', 215, 80, 50, .26, 130, 75, 20]], ['drift', 16]],
    [/^(wald|dschungel|jungle|urwald|natur|blaetter|blatt|wiese|garten|regenwald)/, 'Wald', [140, 45, 42], [138, 60, 42], [['stripes', 130, 45, 45, .13, 46, 78, 50], ['glow', 110, 60, 48, .32, 130, 25, 90], ['glow', 160, 55, 42, .3, 120, 80, 25]], ['shimmer', 20]],
    [/^(feuer|lava|flamme|vulkan|magma|glut|inferno|hoelle|drache)/, 'Feuer', [12, 60, 40], [14, 92, 52], [['dots', 35, 98, 60, .42, 48, 50, 50], ['glow', 12, 95, 52, .46, 130, 50, 100], ['glow', 38, 98, 55, .32, 110, 25, 90]], ['rise', 12]],
    [/^(schnee|winter|weihnacht|frost|flocke|advent|nikolaus)/, 'Winter', [208, 50, 50], [205, 75, 52], [['dots', 205, 40, 88, .5, 46, 50, 50], ['dots', 205, 50, 82, .34, 78, 50, 50], ['glow', 200, 70, 65, .24, 130, 60, 10]], ['fall', 14]],
    [/^(eis$|eisig|eiskristall|gletscher|arktis|polar$)/, 'Eis', [195, 55, 52], [195, 80, 50], [['stripes', 195, 60, 70, .16, 60, 62, 50], ['stripes', 205, 60, 70, .12, 84, 118, 50], ['glow', 190, 80, 70, .3, 120, 30, 20]], ['shimmer', 16]],
    [/^(regen$|regentag|gewitter|sturm|unwetter)/, 'Regen', [212, 35, 40], [212, 65, 52], [['stripes', 208, 50, 65, .2, 26, 100, 50], ['glow', 215, 45, 50, .3, 130, 50, 5]], ['fall', 8]],
    [/^(regenbogen|rainbow)/, 'Regenbogen', [260, 30, 50], [320, 75, 55], [['glow', 0, 85, 60, .3, 90, 8, 20], ['glow', 48, 90, 55, .28, 90, 35, 75], ['glow', 135, 70, 50, .28, 90, 55, 15], ['glow', 210, 85, 55, .3, 90, 75, 80], ['glow', 285, 75, 60, .3, 90, 95, 25]], ['shimmer', 14]],
    [/^(kirschblueten?|fruehling|blume|bluete|rosen$|rose$|blumen|sakura)/, 'Blüten', [340, 50, 55], [335, 75, 58], [['dots', 340, 80, 74, .46, 56, 50, 50], ['dots', 320, 65, 78, .32, 88, 50, 50], ['glow', 345, 75, 70, .26, 130, 20, 15]], ['fall', 18]],
    [/^(herbst|laub|ahorn|halloween|kuerbis)/, 'Herbst', [28, 50, 45], [24, 85, 50], [['dots', 22, 85, 52, .4, 60, 50, 50], ['dots', 44, 85, 52, .32, 92, 50, 50], ['glow', 15, 75, 48, .28, 130, 80, 90]], ['fall', 18]],
    [/^(wueste|sand|sahara|duene)/, 'Wüste', [38, 55, 52], [32, 80, 48], [['waves', 36, 65, 55, .28, 70, 50, 50], ['glow', 40, 85, 58, .34, 130, 80, 10]], ['none', 10]],
    [/^(neon|cyber|gaming|gamer|synthwave|arcade|disco|party)/, 'Neon', [265, 60, 30], [315, 90, 56], [['grid', 290, 95, 62, .22, 44, 50, 50], ['glow', 315, 95, 58, .36, 110, 20, 85], ['glow', 188, 95, 52, .34, 110, 82, 15]], ['shimmer', 10]],
    [/^(matrix|hacker|computer|code|technik|roboter)/, 'Matrix', [130, 40, 25], [125, 75, 45], [['dots', 125, 90, 55, .4, 22, 50, 50], ['stripes', 125, 80, 50, .1, 22, 90, 50], ['glow', 130, 80, 45, .22, 130, 50, 100]], ['fall', 10]],
    [/^(wolke|himmel$|himmlisch)/, 'Wolken', [205, 60, 58], [208, 80, 52], [['glow', 205, 40, 88, .4, 60, 25, 25], ['glow', 205, 35, 85, .34, 70, 75, 45], ['glow', 205, 60, 70, .3, 90, 45, 85]], ['drift', 36]],
    [/^(fussball|rasen|stadion|sport)/, 'Spielfeld', [130, 50, 42], [135, 65, 42], [['stripes', 120, 45, 50, .18, 130, 90, 50], ['rings', 110, 30, 80, .2, 170, 50, 50]], ['none', 10]],
    [/^(suessigkeit|bonbon|zuckerwatte|candy|einhorn|pastell)/, 'Zuckerwatte', [325, 50, 58], [325, 75, 60], [['glow', 330, 85, 75, .4, 110, 20, 25], ['glow', 195, 80, 72, .36, 110, 80, 50], ['glow', 50, 85, 76, .28, 100, 40, 95]], ['shimmer', 16]],
    [/^(nebel|mystisch|geheimnis|rauch|dunst|magisch|magie|zauber|traum)/, 'Nebel', [255, 30, 42], [265, 60, 56], [['glow', 250, 40, 70, .28, 120, 25, 35], ['glow', 290, 40, 65, .26, 130, 75, 70], ['glow', 200, 40, 68, .2, 110, 50, 5]], ['shimmer', 22]]
  ];
  /* einzelne Muster: [Wörter, Name, Art, Größe, Deckkraft, passende Bewegung] */
  var PT = [[/^(punkt|tupfen|getupft|gepunktet|konfetti|kugel|perlen)/, 'Punkte', 'dots', 38, .36], [/^(stern)/, 'Sterne', 'stars', 72, .6], [/^(streifen|gestreift|linie|diagonal)/, 'Streifen', 'stripes', 34, .2], [/^(karo|kariert|kaestchen|gitter|raster|quadrat)/, 'Karo', 'grid', 30, .28],
    [/^(welle|gewellt|wellig)/, 'Wellen', 'waves', 40, .32], [/^(ring|kreis|spirale)/, 'Ringe', 'rings', 44, .24], [/^(blase|bubble|seifenblase)/, 'Blasen', 'dots', 74, .28, 'rise'], [/^(leucht|glueh|schein|schimmer|licht|farbverlauf|verlauf|glanz|glow)/, 'Leuchten', 'glow', 120, .36, 'shimmer']];
  var MAIN = /^(hauptfarbe|knopf|knoepfe|button|schaltflaeche|akzent)/, GRUND = /^(hintergrund|untergrund|grund$|hintergrundfarbe)/;
  function norm(t) { return String(t || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function colOf(w) { for (var i = 0; i < COL.length; i++) { var k = COL[i][0]; if (w.indexOf(k) === 0 && /^(e|er|es|en|em|ne|ner|nes|nen|nem|farben\w*|lich\w*)?$/.test(w.slice(k.length))) return COL[i].slice(1); } return null; }
  function hex(c) { var s = c[1] / 100, l = c[2] / 100, a = s * Math.min(l, 1 - l), f = function (n) { var k = (n + c[0] / 30) % 12; return ('0' + Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16)).slice(-2); }; return '#' + f(0) + f(8) + f(4); }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  window.CBG_MINI = function (text, mode) {
    var dark = mode === 'dark', W = norm(text).replace(/([.!?;,])/g, ' $1 ').split(/[^a-z0-9.!?;,]+/).filter(Boolean);
    var pend = [], items = [], main = null, ground = null, want = '', after = false, no = false, found = false, ban = {};
    var o = { a: 1, size: 1, speed: 1, anim: '', bunt: false, gl: 0 };
    W.forEach(function (w, i) {
      if (/^[.!?;,]$/.test(w)) { want = ''; after = false; if (w !== ',') no = false; return; }
      if (/^(ohne|kein|keine|keinen|keinem|nicht)$/.test(w)) { no = true; return; }
      if (no && /^(aber|sondern|mit|dafuer)$/.test(w)) { no = false; return; }
      var c = colOf(w);
      if (c) { if (no) { no = false; return; } found = true;
        if (want === 'm') { main = c; want = ''; } else if (want === 'g') { ground = c; want = ''; } else if (after && items.length) items[items.length - 1].c.push(c); else pend.push(c); return; }
      if (MAIN.test(w)) { if (pend.length) main = pend.pop(); else want = 'm'; after = false; return; }
      if (GRUND.test(w)) { if (pend.length) ground = pend.pop(); else want = 'g'; after = false; return; }
      if (/^(in|aus)$/.test(w)) { after = items.length > 0 && !pend.length; return; }
      if (/^(und|oder|ist|sind|soll|sollen|sein|die|der|das|den|dem|ein|eine|einen|einem|einer|als|farbe|farben|bitte)$/.test(w)) return;
      /* Stimmung, Größe, Bewegung */
      if (/^(zart|dezent|leicht|sanft|ruhig|schwach|schlicht)/.test(w)) { o.a = no ? 1 : .65; if (/^(sanft|ruhig)/.test(w)) o.speed = 1.6; no = false; return; }
      if (/^(kraeftig|stark|intensiv|knallig|auffaellig|krass|grell)/.test(w)) { o.a = no ? .7 : 1.4; no = false; return; }
      if (/^(klein|winzig|fein|eng|viele$|dicht)/.test(w)) { o.size = .65; return; }
      if (/^(gross|riesig|breit|weit$|dick)/.test(w)) { o.size = 1.6; return; }
      if (/^(dunkel|dunkle|duester|finster)/.test(w)) { o.gl = -22; found = true; return; }
      if (/^(hell)/.test(w)) { o.gl = 18; found = true; return; }
      if (/^(bunt|farbenfroh|farbig|mehrfarbig)/.test(w)) { if (!no) { o.bunt = true; found = true; } no = false; return; }
      if (/^(schnell|rasend|flott)/.test(w)) { o.speed = .5; o.anim = o.anim || 'drift'; return; }
      if (/^(langsam|gemuetlich)/.test(w)) { o.speed = 1.8; o.anim = o.anim || 'drift'; return; }
      if (/^(beweg|animiert|animation|wander)/.test(w)) { o.anim = no ? 'none' : (o.anim || 'drift'); no = false; return; }
      if (/^(still|stehend|unbewegt|statisch)/.test(w)) { o.anim = 'none'; return; }
      if (/^(steig|aufsteig|hoch$|oben)/.test(w)) { o.anim = 'rise'; return; }
      if (/^(fall|fael|rieseln|herunter|runter|unten|regnet|schneit)/.test(w)) { o.anim = 'fall'; return; }
      if (/^(funkel|flacker|waber|puls|schwebe)/.test(w)) { o.anim = 'shimmer'; return; }
      var t = TH.find(function (x) { return x[0].test(w); }), p = t ? null : PT.find(function (x) { return x[0].test(w); });
      if (!t && !p) return;
      if (no) { if (p) ban[p[2]] = 1; no = false; return; }
      found = true; after = false; if (!items.some(function (x) { return x.t === t && x.p === p; })) items.push({ t: t, p: p, c: pend.splice(0) });
    });
    if (!found) return null;
    /* „Meer mit Wellen“: Muster, das im Motiv schon steckt, nicht doppelt zeichnen */
    items = items.filter(function (x) { return !x.p || x.c.length || !items.some(function (y) { return y.t && y.t[4].some(function (l) { return l[0] === x.p[2]; }); }); });
    var themes = items.filter(function (x) { return x.t; }), T = themes[0] && themes[0].t, layers = [], names = [];
    /* übrige Farben: ohne Motiv die erste als Grundton, sonst für die Schichten ohne eigene Farbe */
    if (!items.length) { items.push({ t: null, p: PT[7], c: pend.slice(0, 3) }); if (pend.length < 2) items.push({ t: null, p: PT[Math.floor(Math.random() * 6)], c: pend.slice(0, 1) }); }
    else if (pend.length) { var free = items.filter(function (x) { return !x.c.length; }); if (free.length) free[0].c = pend.slice(); else if (!ground) ground = pend[0]; }
    var cs = []; items.forEach(function (x) { cs = cs.concat(x.c); });
    var base = cs[0] || main || ground || (T ? null : [Math.floor(rnd(0, 360)), 70, 55]);
    var rb = [0, 45, 135, 205, 285];
    items.forEach(function (x) {
      var put = function (k, c, a, size, X, Y) { var v = [c[0], c[1], dark ? Math.max(56, c[2]) : Math.min(c[1] < 12 ? 62 : 56, c[2])]; layers.push({ k: k, c: hex(v), a: Math.max(.08, Math.min(k === 'stars' ? .85 : .6, a * o.a * rnd(.9, 1.1))), size: size * (k === 'glow' ? 1 : o.size) * rnd(.9, 1.12), angle: k === 'stripes' ? X : 45, x: Math.max(0, Math.min(100, X + (k === 'glow' ? rnd(-8, 8) : 0))), y: Math.max(0, Math.min(100, Y + (k === 'glow' ? rnd(-8, 8) : 0))) }); };
      if (x.t) { names.push(x.t[1]); var gi = 0; x.t[4].forEach(function (l) { var c = [l[1], l[2], l[3]]; if (x.c.length) { c = x.c[gi % x.c.length].slice(); if (gi >= x.c.length) c[0] = (c[0] + 22) % 360; gi++; } else if (o.bunt) c = [rb[layers.length % 5], 80, 58]; put(l[0], c, l[4], l[5], l[6], l[7]); }); }
      else { names.push(x.p[1]); var list = x.c.length ? x.c : o.bunt ? rb.slice(0, 4).map(function (h) { return [h, 80, 58]; }) : [x.p[2] === 'stars' ? [48, 60, 85] : base || [T[3][0], T[3][1], 58]];
        if (x.p[2] === 'glow' && list.length === 1) list = [list[0], [(list[0][0] + 28) % 360, list[0][1], list[0][2]]];
        list.forEach(function (c, n) { put(x.p[2], c, x.p[4], x.p[3] * (1 + n * .37), x.p[2] === 'glow' ? [20, 80, 50, 35][n % 4] : x.p[2] === 'stripes' ? [45, 135, 90, 20][n % 4] : [50, 25, 75, 40][n % 4], x.p[2] === 'glow' ? [25, 75, 95, 50][n % 4] : 50); }); }
    });
    /* „ohne Punkte“: das Muster auch aus den Motiven nehmen */
    var left = layers.filter(function (l) { return !ban[l.k]; }); if (left.length) layers = left;
    /* höchstens 5 Schichten: von jedem Motiv bleibt mindestens eine, feine Muster liegen oben */
    if (layers.length > 5) { var keep = layers.filter(function (l) { return l.k !== 'glow'; }).slice(0, 3); layers = keep.concat(layers.filter(function (l) { return l.k === 'glow'; }).slice(0, 5 - keep.length)); }
    layers.sort(function (a, b) { return (a.k === 'glow') - (b.k === 'glow'); });
    var m = main || (cs.length ? cs[0] : null) || (T ? T[3] : base), g = ground || (T && !themes[0].c.length ? T[2] : null) || base || T[2];
    var pat = items.find(function (x) { return x.p && x.p[5]; }), an = o.anim || (T ? T[5][0] : pat ? pat.p[5] : 'none'), sec = T && T[5][0] === an ? T[5][1] : 16;
    var grey = g[1] < 12;
    return { name: names.filter(function (x, i) { return names.indexOf(x) === i; }).slice(0, 2).join(' + '),
      main: { h: m[0], s: m[1] < 12 ? m[1] : Math.max(55, Math.min(90, m[1])), l: Math.max(35, Math.min(62, m[2])) },
      bgc: { h: g[0], s: grey ? g[1] : Math.min(65, g[1]), l: Math.max(20, Math.min(75, (ground ? (g[2] < 15 ? 25 : g[2] > 85 ? 60 : Math.max(35, Math.min(60, g[2]))) : T && !themes[0].c.length ? g[2] : 48) + o.gl)) },
      layers: layers, anim: { t: an, s: Math.max(4, Math.min(40, sec * o.speed)) } };
  };
})();
