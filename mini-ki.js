/* Mini-KI der Web-Version: baut ohne Internet-KI Kurztests aus dem Heftstoff der App.
   Sie arbeitet nur mit dem, was in den Stunden-Zusammenfassungen und Lerneinheiten steht:
   Lückentext (Fachbegriff fehlt), Ankreuzen (welcher Begriff passt / welches Wort fehlt) und Wahr/Falsch
   (falsche Aussagen entstehen durch einen vertauschten Begriff oder eine veränderte Zahl).
   Ausgabe im selben Format wie die Fragen von Claude im Kurztest (wdh.js). */
(function () {
  'use strict';
  var DATA = {}; try { DATA = JSON.parse(document.getElementById('app-data').textContent); } catch (e) {}

  /* häufige Wörter, die nie gefragt werden */
  var STOP = ('aber alle allem allen aller alles also andere anderen anderer anderes auch auf aus außer bei beim bereits besonders bestimmte bestimmten bis bzw dabei dadurch dafür daher damit dann darauf daraus darin darum das dass dem den denen der deren des deshalb desto dessen die dies diese diesem diesen dieser dieses doch dort durch eben eher eigene eigenen ein eine einem einen einer eines einige einmal einzelnen empfiehlt entweder etwa etwas falls ganz gegen gibt gleich gleichen große großen größer gut hier hinter immer indem innerhalb jede jedem jeden jeder jedes jedoch jene jetzt kann kein keine keinen können könnte lassen lässt meist meistens mehr mehrere mit muss müssen nach neben nicht noch nunmehr nur oben oder ohne schon sehr seine seinem seinen seiner sich sie sind so solche sollen soll sondern sowie statt über um und unter viel viele vom von vor während wann warum was weil weitere welche welchem welchen welcher wenn werden wird wie wieder wir wo wobei zum zur zwar zwei zwischen beispiel beispiele aufgabe aufgaben übung seite heft hausaufgabe rückblick wiederholung merke hinweis also alternativ insgesamt zusammenfassung allgemeine allgemeinen form formen dabei damals heute leben menschen mensch werte wert teil teile zeit jahr jahre weise frage fragen text texte satz sätze punkt punkte thema themen bild bilder ende anfang mitte gruppe gruppen lückentext lückentexte fachbegriffe fachbegriff begriffe begriff stichpunkte stichpunkten tabelle lösung lösungen notizen skizze abbildung grafik schaubild merktext erklärung erklärungen definition definitionen zuordnung zuordnen kreuzworträtsel rätsel quiz steckbrief mindmap überblick').split(' ');
  var STOPS = {}; STOP.forEach(function (w) { STOPS[w] = 1; });
  var FROM = {};   /* Teilaussage → Quelle (Heft oder Lerneinheit) */

  function rnd(n) { return Math.floor(Math.random() * n); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function low(s) { return String(s || '').toLowerCase(); }
  function clean(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  /* Anteil normaler Buchstaben: Formel-Zeilen eignen sich nicht für Fragen */
  function wordy(s) { var l = (s.match(/[A-Za-zÄÖÜäöüß]/g) || []).length; return s.length && l / s.length > 0.62; }
  function esc(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  /* Nur Prüfungsstoff abfragen: Arbeitsaufträge, Seitenzahlen, Arbeitsblätter, Organisatorisches weglassen */
  var ORGA = /(^|[^A-Za-zÄÖÜäöüß])(Aufgaben?|Teilaufgabe|AB|Arbeitsblatt|Arbeitsblättern|Arbeitsauftrag|Seite|Hausaufgaben?|HA|Hefteintrag|Heftaufschrieb|Station(en)?|Stationenarbeit|Übung(en)?|Mindmap|Tafelbild|Tafelanschrieb|Folie|Buch|Lehrbuch|Referat|Präsentation|Plakat|Gruppenarbeit|Partnerarbeit|Gruppe [A-Z]|Besprechung|Verbesserung|Berichtigung|Schulaufgabe|Stegreifaufgabe|Kurzarbeit|Brainstorming|Neues Thema|Neue Seite|Überschrift|Kapitel|Im Heft|im Heft|Lektion|Abschnitt|Stunde|Lehrer(in)?|Frau [A-Z]|Herr [A-Z])(?=$|[^A-Za-zÄÖÜäöüß])|\b(S\.|Nr\.|Abb\.|Bsp\.)\s?\d|\b(L|AB|WS)\s?\d+|\b\d+\s?[a-e]\)|^[a-h]\)|\b(angeben|ergänzen|abschreiben|lösen|bearbeiten|ordnen|notieren|übersetzen|beschriften|zeichnen|markieren|einkreisen|unterstreichen|durchlesen|lesen|vorlesen|vergleichen|erklären|beschreiben|zusammenfassen|füllen|ausfüllen|verbessern|überlegen|besprechen|vorstellen|recherchieren|ansehen|anschauen|anhören|eintragen|aufschreiben|wiederholen|üben|lernen|mitbringen|abgeben|korrigieren)\b/;
  var LABEL = /^(Rückblick|Wiederholung|Merke|Merksatz|Merktext|Wichtig|Info|Hinweis|Zusammenfassung|Ergebnis|Fazit|Definition|Erklärung|Lückentext|Lückentexte|Fachbegriffe|Begriffe|Stichpunkte|Tabelle|Lösung|Notizen|Skizze|Abbildung|Grafik|Schaubild|Text|Überblick|Steckbrief|Zuordnung|Quiz|Rätsel)\s*:\s*/i;
  function stripLabel(c) { return c.replace(LABEL, ''); }
  function exam(c) { return !ORGA.test(c); }

  /* Sätze bzw. Teilaussagen eines Stichpunkts */
  function clauses(p) {
    p = clean(p); if (!p) return [];
    /* Abkürzungen wie „z. B.“ nicht als Satzende behandeln */
    p = p.replace(/\b(z\. ?B|d\. ?h|u\. ?a|bzw|ca|vgl|usw|etc|evtl|ggf|sog|Jh|Chr|v)\.(?= )/g, function (m) { return m.replace(/\./g, '¤'); });
    var out = [], head = '';
    p.split(/;\s+|\.\s+(?=[A-ZÄÖÜ])/).forEach(function (c, i) {
      c = stripLabel(clean(c).replace(/¤/g, '.').replace(/[.;,]+$/, ''));
      /* „Prokaryoten: kein Zellkern; die Erbinformation …“ – der zweite Teil bekommt den Bezug „Prokaryoten:“ mit */
      var hm = /^([^:]{2,40}):\s/.exec(c);
      if (hm && hm[1].split(' ').length <= 4) head = hm[1]; else if (i && head && /^[a-zäöü]/.test(c)) c = head + ': ' + c;
      if (c.length < 18 || c.length > 230 || !exam(c)) return; out.push(c);
    });
    return out;
  }
  /* Fachbegriffe: großgeschriebene Wörter (Nomen) und Fachwörter mit Bindestrich, nicht am Satzanfang */
  function terms(c) {
    var out = [], seen = {};
    var re = /(^|[\s(„"'\/–-])([A-ZÄÖÜ][A-Za-zÄÖÜäöüß]+(?:-[A-ZÄÖÜa-zäöüß][A-Za-zÄÖÜäöüß]+)*)(?=$|[\s,.;:)!?“"'\/–])/g, m;
    while ((m = re.exec(c))) {
      var w = m[2], i = m.index + m[1].length;
      if (i === 0 || /[:–]\s*[„"']?$/.test(c.slice(0, i))) continue;   /* Satzanfang bzw. direkt nach „Beispiel:“: oft kein Fachbegriff */
      if (w.length < 5 || STOPS[low(w)] || seen[low(w)]) continue;
      if (/^[A-ZÄÖÜ]+$/.test(w) && w.length > 6) continue;   /* lange Abkürzungen weglassen */
      /* Teil eines Namens aus mehreren großgeschriebenen Wörtern („Rosch Haschana“, „Theodor Much“): weglassen */
      if (/[A-ZÄÖÜ][a-zäöüß]+\s+$/.test(c.slice(Math.max(0, i - 30), i)) && !/[:.!?]\s*[A-ZÄÖÜ][a-zäöüß]+\s+$/.test(c.slice(Math.max(0, i - 30), i)) && !/^\S+\s+$/.test(c.slice(0, i))) continue;
      if (/^\s+[A-ZÄÖÜ][a-zäöüß]/.test(c.slice(i + w.length, i + w.length + 4))) continue;
      seen[low(w)] = 1; out.push({ w: w, i: i });
    }
    return out;
  }
  function numbers(c) {
    var out = [], re = /(^|[\s(])(\d{1,4}(?:[.,]\d{1,3})?)(?=\s?(?:%|[a-zA-ZäöüÄÖÜ°€]|\s|$|[,;.)]))/g, m;
    while ((m = re.exec(c))) { out.push({ n: m[2], i: m.index + m[1].length }); }
    return out;
  }
  /* „Begriff: Erklärung“ */
  function definition(c) {
    var m = /^([^:]{2,40}):\s+(.{12,})$/.exec(c); if (!m) return null;
    var t = clean(m[1]), d = clean(m[2]);
    if (t.split(' ').length > 4 || /\d|[^A-Za-zÄÖÜäöüß \-()„“\/]/.test(t) || !/^[A-ZÄÖÜa-zäöü„]/.test(t) || !wordy(d)) return null;
    if (t.split(' ').every(function (w) { return STOPS[low(w)]; })) return null;
    if ((t.match(/\(/g) || []).length !== (t.match(/\)/g) || []).length) return null;
    if (/^(beispiel|bsp|aufgabe|satz|übung|s\.|seite|merke|tipp|hinweis|rückblick|alternativ|achtung)/i.test(t)) return null;
    return { t: t, d: d };
  }

  /* alles Material eines Fachs: für Ablenker (falsche Antworten) */
  var poolCache = {};
  function pool(sub) {
    if (poolCache[sub]) return poolCache[sub];
    var texts = [];
    (DATA.lessons || []).forEach(function (l) { if (l.subject === sub) texts = texts.concat(l.points || []); });
    (DATA.exams || []).forEach(function (e) { if (e.subject !== sub) return; (e.units || []).forEach(function (u) { texts = texts.concat(u.learn || []); }); });
    var tw = {}, defs = [], defSeen = {};
    texts.forEach(function (p) {
      clauses(p).forEach(function (c) {
        terms(c).forEach(function (t) { tw[low(t.w)] = tw[low(t.w)] || t.w; });
        var d = definition(c); if (d && !defSeen[low(d.t)]) { defSeen[low(d.t)] = 1; defs.push(d); }
      });
    });
    return (poolCache[sub] = { words: Object.keys(tw).map(function (k) { return tw[k]; }), defs: defs });
  }
  /* Ablenker: ähnlich lange Wörter, möglichst mit gleicher Endung (wirkt glaubwürdiger) */
  function distractors(right, cands, avoidText, n, near) {
    var r = low(right), at = low(avoidText || ''), suf = r.slice(-3), nr = {}; (near || []).forEach(function (w) { nr[low(w)] = 1; });
    var list = cands.filter(function (w) { var lw = low(w); return lw !== r && lw.indexOf(r) < 0 && r.indexOf(lw) < 0 && at.indexOf(lw) < 0; });
    list = shuffle(list.slice()).sort(function (a, b) {
      var sa = (nr[low(a)] ? -3 : 0) + (low(a).slice(-3) === suf ? -2 : 0) + Math.abs(a.length - right.length) / 4, sb = (nr[low(b)] ? -3 : 0) + (low(b).slice(-3) === suf ? -2 : 0) + Math.abs(b.length - right.length) / 4;
      return sa - sb;
    });
    var out = [], seen = {}; for (var i = 0; i < list.length && out.length < n; i++) { if (seen[low(list[i])]) continue; seen[low(list[i])] = 1; out.push(list[i]); }
    return out;
  }
  function umlautAlt(w) { var a = w.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss'); return a !== w ? [a] : []; }
  function otherNumber(n) {
    var dec = n.indexOf(',') >= 0 ? ',' : n.indexOf('.') >= 0 && /\.\d{1,2}$/.test(n) ? '.' : '', v = parseFloat(n.replace(',', '.'));
    if (!isFinite(v)) return null;
    var opts = [v * 2, v / 2, v + 1, v - 1, v * 10, v + 10].filter(function (x) { return x > 0 && x !== v; });
    var x = opts[rnd(opts.length)]; if (x == null) return null;
    var s = dec ? (Math.round(x * 100) / 100).toString().replace('.', dec) : String(Math.round(x));
    return s === n ? null : s;
  }

  /* eine Frage aus einer Teilaussage – Typ nach Wunsch, sonst was passt */
  function make(sub, c, want, P) {
    var d = definition(c), ts = terms(c), ns = numbers(c);
    var src = FROM[c] === 'Lernstoff' ? 'Im Lernstoff steht' : 'Im Heft steht', why = ' ' + src + ': ' + c + '.', same = FROM[c] === 'Lernstoff' ? ' Genau so steht es im Lernstoff.' : ' Genau so steht es im Heft.';
    var tryType = function (t) {
      if (t === 'def' && d) {
        var o = distractors(d.t, P.defs.map(function (x) { return x.t; }), d.d, 3, P.nearDefs);
        if (o.length < 3) o = o.concat(distractors(d.t, P.words, d.d + ' ' + o.join(' '), 3 - o.length, P.near));
        if (o.length < 3) return null;
        var opts = shuffle([d.t].concat(o));
        return { type: 'mc', subject: sub, q: 'Welcher Begriff passt zu dieser Erklärung? „' + d.d + '“', o: opts, a: opts.indexOf(d.t), why: why };
      }
      if ((t === 'gap' || t === 'mcgap') && ts.length && wordy(c)) {
        var pick = ts.slice().sort(function (a, b) { return b.w.length - a.w.length; })[rnd(Math.min(2, ts.length))];
        var pre = c.slice(0, pick.i), post = c.slice(pick.i + pick.w.length);
        if (low(pre + post).indexOf(low(pick.w)) >= 0) return null;   /* Lösung stünde sonst noch im Satz */
        if (t === 'gap') return { type: 'gap', subject: sub, pre: pre, ans: pick.w, post: post + '.', alt: umlautAlt(pick.w), why: why };
        var od = distractors(pick.w, P.words, c, 3, P.near); if (od.length < 3) return null;
        var oo = shuffle([pick.w].concat(od));
        return { type: 'mc', subject: sub, q: 'Welches Wort fehlt? „' + pre + '___' + post + '“', o: oo, a: oo.indexOf(pick.w), why: why };
      }
      if (t === 'tf' && wordy(c)) {
        if (rnd(2)) return { type: 'tf', subject: sub, s: c + '.', a: true, why: same };
        /* falsche Aussage: Begriff vertauschen oder Zahl ändern */
        if (ns.length && (rnd(2) || !ts.length)) {
          var nn = ns[rnd(ns.length)], nv = otherNumber(nn.n);
          if (nv) return { type: 'tf', subject: sub, s: c.slice(0, nn.i) + nv + c.slice(nn.i + nn.n.length) + '.', a: false, why: ' Richtig ist ' + nn.n + ' statt ' + nv + '.' + why };
        }
        if (ts.length) {
          var tt = ts[rnd(ts.length)], dd = distractors(tt.w, P.words, c, 1, P.near)[0];
          if (dd) return { type: 'tf', subject: sub, s: c.slice(0, tt.i) + dd + c.slice(tt.i + tt.w.length) + '.', a: false, why: ' Richtig ist „' + tt.w + '“, nicht „' + dd + '“.' + why };
        }
        return { type: 'tf', subject: sub, s: c + '.', a: true, why: same };
      }
      return null;
    };
    var order = [want].concat(shuffle(['def', 'gap', 'mcgap', 'tf'].filter(function (x) { return x !== want; })));
    for (var i = 0; i < order.length; i++) { var q = tryType(order[i]); if (q) return q; }
    return null;
  }

  /* Lerneinheiten aus den Prüfungen, die zum Stoff der Stunde passen (das ist der prüfungsrelevante Stoff) */
  function toks(t) { var o = {}; low(t).replace(/[₀-₉⁰-⁹]/g, '').split(/[^a-zäöüß0-9]+/).forEach(function (w) { if (w.length >= 5 && !STOPS[w]) o[w.length > 7 ? w.slice(0, 7) : w] = 1; }); return o; }
  function unitsFor(l) {
    var lt = toks((l.title || '') + ' ' + (l.points || []).join(' ')), t0 = new Date().toISOString().slice(0, 10), out = [];
    (DATA.exams || []).filter(function (e) { return e.subject === l.subject; }).forEach(function (e) {
      (e.units || []).forEach(function (u) {
        var ut = toks((u.title || '') + ' ' + (u.learn || []).join(' ')), tt = toks(u.title), sc = 0;
        Object.keys(lt).forEach(function (w) { if (ut[w]) sc += tt[w] ? 2 : 1; });
        if (sc >= 3) out.push({ u: u, sc: sc + (e.date >= t0 ? 2 : 0) });
      });
    });
    out.sort(function (a, b) { return b.sc - a.sc; });
    return out.filter(function (m) { return m.sc >= out[0].sc * 0.6; }).slice(0, 2).map(function (m) { return m.u; });
  }

  /* Kurztest aus einer oder mehreren Stunden: n Fragen, gemischt, gleichmäßig über die Stunden verteilt */
  function quiz(lessons, n) {
    n = Math.max(3, Math.min(12, n || 6));
    var per = lessons.map(function (l) {
      /* zuerst der Prüfungsstoff aus dem Heft, dann der passende Stoff aus den Lerneinheiten */
      var hc = [], uc = [], seenC = {};
      (l.points || []).forEach(function (p) { clauses(p).forEach(function (c) { if (!seenC[c]) { seenC[c] = 1; hc.push(c); } }); });
      unitsFor(l).forEach(function (u) { (u.learn || []).forEach(function (p) { clauses(p).forEach(function (c) { if (!seenC[c]) { seenC[c] = 1; uc.push(c); FROM[c] = 'Lernstoff'; } }); }); });
      var cs = shuffle(hc).concat(shuffle(uc).slice(0, Math.max(3, n - hc.length)));
      var base = pool(l.subject), near = [], nd = [];
      cs.forEach(function (c) { terms(c).forEach(function (t) { near.push(t.w); }); var d = definition(c); if (d) nd.push(d.t); });
      return { l: l, cs: cs, P: { words: base.words, defs: base.defs, near: near, nearDefs: nd } };
    }).filter(function (x) { return x.cs.length; });
    if (!per.length) return [];
    var types = shuffle(['def', 'gap', 'tf', 'mcgap', 'tf', 'gap', 'def', 'tf', 'mcgap', 'gap', 'tf', 'def']), out = [], used = {}, ansUsed = {}, k = 0, guard = 0;
    while (out.length < n && guard++ < n * 12) {
      var src = per[k++ % per.length];
      var c = src.cs.find(function (x) { return !used[x]; });
      if (!c) { if (per.every(function (x) { return x.cs.every(function (y) { return used[y]; }); })) break; continue; }
      used[c] = 1;
      var q = make(src.l.subject, c, types[out.length % types.length], src.P);
      /* dieselbe richtige Antwort nicht zweimal abfragen */
      var ak = q && (q.type === 'mc' ? low(q.o[q.a]) : q.type === 'gap' ? low(q.ans) : '');
      if (q && ak && ansUsed[ak]) q = make(src.l.subject, c, 'tf', src.P);
      if (q) { if (ak && q.type !== 'tf') ansUsed[ak] = 1; out.push(q); }
    }
    /* zu wenig verschiedene Aussagen: dieselbe Aussage nochmal mit anderem Fragetyp */
    if (out.length < Math.min(n, 4)) per.forEach(function (src) { src.cs.forEach(function (c) { if (out.length >= n) return; var q = make(src.l.subject, c, 'tf', src.P); if (q && !out.some(function (x) { return x.s === q.s && x.type === 'tf'; })) out.push(q); }); });
    return shuffle(out).slice(0, n);
  }

  window.MiniKI = { quiz: quiz, _test: { clauses: clauses, terms: terms, definition: definition, pool: pool } };
})();
