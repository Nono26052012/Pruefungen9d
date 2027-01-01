/* Latein-Tagestraining: jeden Tag 1) neuester Wortschatz, 2) ein alter Block (mind. 10 WS zurück, alle alten WS in höchstens 30 Tagen),
   3) Abschlussprüfung mit 20 Wörtern aus beidem, 4) Ex-Training (aufgebaut wie eine Latein-Ex). Jeder Teil: erst lernen, dann Test mit höchstens 1 Fehler, sonst von vorn.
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
    var raw = clean(ans), sp = function (t) { return t.split(/[,;/?!]|\boder\b/); }, par = (raw.match(/\(([^)]*)\)/g) || []).map(function (x) { return x.slice(1, -1); });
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
    { id: 'pruef', t: 'Abschlussprüfung', secs: [NEW].concat(OLD), exam: true },
    { id: 'ex', t: 'Ex-Training', secs: [NEW], ex: true }
  ].filter(function (s) { return s.secs.length; });
  function words(st) { var w = []; st.secs.forEach(function (s) { w = w.concat(BY[s] || []); }); return w; }
  function unlocked(i, s) { if (STEPS[i].ex) return true; /* Ex-Training geht jederzeit, auch direkt vor einer Ex */ for (var k = 0; k < i; k++) if (!s.ok[STEPS[k].id]) return false; return true; }
  function nDone() { var s = state(); return STEPS.filter(function (x) { return s.ok[x.id]; }).length; }

  /* ---------- Teil „Ex-Training“: aufgebaut wie eine Latein-Ex ----------
     1) Stammformen + Bedeutung, 2) Fremdwort → lateinisches Ursprungswort, 3) kurze Wendungen, 4) Satz übersetzen.
     Stammformen und Wendungen aus den Wortschätzen kommen automatisch aus den Vokabelkarten (wandern also mit dem aktuellen WS mit). */
  var EX_PASS = 0.8;
  /* [Fremdwort, Grundform wie in der Vokabelkarte] – gezeigt wird nur, was im Wortschatz schon dran war */
  var EX_FW = [['Dozent', 'docere'], ['Doktor', 'docere'], ['sukzessiv', 'succedere'], ['Autorität', 'auctoritas'], ['Effekt', 'efficere'], ['effizient', 'efficere'], ['antik', 'antiquus'], ['Utensilien', 'uti'], ['Superiorität', 'superior'],
    ['Perspektive', 'perspicere'], ['Fiktion', 'fingere'], ['fingieren', 'fingere'], ['Konstellation', 'stella'], ['vulgär', 'vulgo'], ['Version', 'vertere'], ['reversibel', 'reverti'], ['Division', 'dividere'], ['Dividende', 'dividere'], ['Requisit', 'requirere'],
    ['Kontroverse', 'controversia'], ['exzeptionell', 'excipere'], ['repetieren', 'repetere'], ['Image', 'imago'], ['Sermon', 'sermo'], ['Kollektion', 'colligere'], ['Kollekte', 'colligere'], ['Universum', 'universus'], ['Literatur', 'littera'], ['Amplitude', 'amplus'],
    ['Kollier', 'collum'], ['Advent', 'adventus'], ['fluktuieren', 'fluctus'], ['Agenda', 'agere'], ['Justiz', 'iustitia'], ['Potenz', 'potentia'], ['Institut', 'instituere'], ['imitieren', 'imitari'], ['Ambition', 'ambitio'], ['Publikum', 'publicus'], ['Instruktion', 'instruere'],
    ['Konfession', 'confiteri'], ['Aktion', 'actio'], ['Subjekt', 'subicere'], ['agitieren', 'agitare'], ['Kultur', 'colere'], ['Fragment', 'frangere'], ['Tangente', 'tangere'], ['addieren', 'addere'], ['Komponist', 'componere'], ['Deponie', 'deponere'], ['Konstitution', 'constituere'],
    ['Patient', 'pati'], ['Sequenz', 'sequi'], ['Veto', 'vetare'], ['Regent', 'regere'], ['Differenz', 'differre'], ['Defensive', 'defendere'], ['korrupt', 'corrumpere'], ['Kredit', 'credere'], ['Position', 'ponere'], ['reduzieren', 'reducere'], ['Tendenz', 'tendere'], ['Mission', 'mittere'], ['Skript', 'scribere']];
  /* Infinitive, die beim Ursprungswort zusätzlich zur Form auf der Karte als richtig zählen: {Karte: Nebenform} */
  var EX_ALT = { reverti: 'revertere' };
  /* [ab WS, Latein, richtige Übersetzungen (mit ; getrennt, die erste wird gezeigt), Tipp] */
  var EX_WE = [
    [96, 'Hoc multō melius est.', 'Das ist viel besser; Dies ist viel besser; Das ist um vieles besser', 'multō + Komparativ = viel …, um vieles … (nicht „mit viel“)'],
    [96, 'Tē multō plūs amō quam illum.', 'Ich liebe dich viel mehr als jenen; Dich liebe ich viel mehr als jenen; Ich liebe dich viel mehr als ihn', 'multō + Komparativ = viel …; quam = als'],
    [96, 'multō māior', 'viel größer; um vieles größer', 'multō + Komparativ = viel …'],
    [96, 'multō post', 'viel später; lange danach', 'multō gibt an, um wie viel'],
    [96, 'Liber mihi ūsuī est.', 'Das Buch ist mir nützlich; Das Buch nützt mir; Das Buch ist mir von Nutzen; Das Buch ist für mich von Nutzen; Das Buch ist für mich nützlich', 'ūsuī esse + Dativ = jemandem nützlich sein. mihi ist Dativ: „mir“'],
    [96, 'Amīcus tibi ūsuī est.', 'Der Freund ist dir nützlich; Der Freund nützt dir; Der Freund ist dir von Nutzen; Der Freund ist für dich von Nutzen; Der Freund ist für dich nützlich', 'ūsuī esse + Dativ. Das Subjekt steht im Nominativ: Wer nützt?'],
    [96, 'Haec verba nōbīs ūsuī sunt.', 'Diese Worte sind uns nützlich; Diese Worte nützen uns; Diese Worte sind für uns von Nutzen; Diese Worte sind uns von Nutzen; Diese Wörter nützen uns', 'ūsuī esse + Dativ: nōbīs = uns'],
    [96, 'auctōritās ēgregia', 'hervorragendes Ansehen; ausgezeichnetes Ansehen; das hervorragende Ansehen; das ausgezeichnete Ansehen; herausragendes Ansehen; hervorragender Einfluss', 'auctōritās ist weiblich, deshalb ēgregia'],
    [96, 'magister ēgregius', 'ein ausgezeichneter Lehrer; ein hervorragender Lehrer; der ausgezeichnete Lehrer; der hervorragende Lehrer; ein herausragender Lehrer', 'ēgregius = ausgezeichnet, hervorragend'],
    [96, 'virtūs antīqua', 'die alte Tapferkeit; die alte Tüchtigkeit; alte Tapferkeit; altertümliche Tapferkeit; alte Leistung', 'virtūs = Tapferkeit, Tüchtigkeit, Leistung'],
    [96, 'virtūte nītī', 'sich auf die Tapferkeit stützen; sich auf die Tüchtigkeit stützen; sich auf Tapferkeit stützen; sich auf die Leistung stützen', 'nītī steht mit Ablativ: sich stützen auf'],
    [96, 'temporibus prīstinīs', 'in früheren Zeiten; zu früheren Zeiten; in früherer Zeit', 'Ablativ der Zeit: in / zu …'],
    [96, 'Quantō plūs discō, tantō plūs sciō.', 'Je mehr ich lerne, desto mehr weiß ich; Je mehr ich lerne umso mehr weiß ich', 'quantō … tantō = je … desto'],
    [96, 'Parentēs colendī sunt.', 'Die Eltern müssen geehrt werden; Man muss die Eltern ehren; Die Eltern müssen verehrt werden; Man muss die Eltern verehren; Eltern müssen geehrt werden', 'Gerundiv + esse = müssen'],
    [96, 'Hoc tibi faciendum est.', 'Du musst das tun; Das musst du tun; Du musst das machen; Du musst dies tun; Dies musst du tun; Das muss von dir getan werden', 'Gerundiv + esse = müssen; der Dativ (tibi) sagt, wer es tun muss'],
    [96, 'Liber legendus est.', 'Das Buch muss gelesen werden; Man muss das Buch lesen; Ein Buch muss gelesen werden', 'Gerundiv + esse = müssen'],
    [96, 'Epistula nōn legenda est.', 'Der Brief darf nicht gelesen werden; Man darf den Brief nicht lesen', 'nōn + Gerundiv + esse = nicht dürfen']
  ];
  /* [ab WS, Latein, Musterübersetzung, Prüfpunkte] */
  var EX_SA = [
    [96, 'Magistrōs nōbīs colendōs esse cēnseō, quod ab eīs docēmur.', 'Ich meine, dass wir die Lehrer ehren müssen, weil wir von ihnen unterrichtet werden.', ['cēnseō + AcI: „Ich meine, dass …“', 'colendōs esse = Gerundiv: „müssen geehrt werden“', 'nōbīs sagt, wer es tun muss: „wir müssen …“', 'docēmur = Passiv: „wir werden unterrichtet“']],
    [96, 'Cum ā parentibus bene īnstitūtī sīmus, eōs semper colere dēbēmus.', 'Weil wir von den Eltern gut unterrichtet worden sind, müssen wir sie immer ehren.', ['cum + Konjunktiv: „weil / da“', 'ā parentibus: „von den Eltern“', 'īnstitūtī sīmus = Perfekt Passiv: „wir sind unterrichtet worden“', 'eōs colere dēbēmus: „wir müssen sie ehren“']],
    [96, 'Quālem auctōritātem philosophī antīquī habent?', 'Was für ein Ansehen haben die alten Philosophen?', ['quālem: „was für ein / welches“', 'auctōritātem ist Objekt (Akkusativ): „Ansehen / Einfluss“', 'philosophī antīquī ist Subjekt (Nominativ Plural): „die alten Philosophen“', 'habent: „haben“, als Frage übersetzt']],
    [96, 'Discipulus ā magistrō ēgregiō doctus multō plūs scit quam anteā.', 'Der Schüler, der von einem ausgezeichneten Lehrer unterrichtet worden ist, weiß viel mehr als vorher.', ['doctus = Partizip Perfekt Passiv: „der unterrichtet worden ist“', 'ā magistrō ēgregiō: „von einem ausgezeichneten Lehrer“', 'multō plūs: „viel mehr“', 'scit quam anteā: „weiß … als vorher“']],
    [96, 'Sciō verba Platōnis nōbīs magnō ūsuī esse.', 'Ich weiß, dass uns die Worte Platons von großem Nutzen sind.', ['sciō + AcI: „Ich weiß, dass …“', 'verba Platōnis: „die Worte Platons“', 'nōbīs = Dativ: „uns / für uns“', 'magnō ūsuī esse: „von großem Nutzen / sehr nützlich sein“']],
    [96, 'Virī ēgregiī nōn dīvitiīs, sed virtūte nītuntur.', 'Hervorragende Männer stützen sich nicht auf Reichtum, sondern auf Tüchtigkeit.', ['virī ēgregiī = Nominativ Plural: „hervorragende Männer“', 'nītuntur ist Deponens, also aktiv: „sie stützen sich“', 'Ablative dīvitiīs und virtūte: „auf …“', 'nōn …, sed …: „nicht …, sondern …“']],
    [96, 'Cum vim verbōrum didicerīmus, sermōne melius ūtimur.', 'Weil wir die Kraft der Worte gelernt haben, gebrauchen wir die Sprache besser.', ['cum + Konjunktiv: „weil / da“', 'vim verbōrum: „die Kraft / Bedeutung der Worte“', 'didicerīmus = Perfekt von discere: „wir haben gelernt“', 'ūtī + Ablativ: „die Sprache gebrauchen“']],
    [96, 'Hic liber tibi legendus est, praesertim cum multa dē temporibus prīstinīs doceat.', 'Dieses Buch musst du lesen, besonders da es vieles über frühere Zeiten lehrt.', ['legendus est = Gerundiv: „muss gelesen werden“', 'tibi sagt, wer es tun muss: „du musst …“', 'praesertim cum: „besonders da / weil“', 'dē temporibus prīstinīs: „über frühere Zeiten“']],
    [96, 'Quantō saepius vocābula repetimus, tantō plūs efficimus.', 'Je öfter wir die Vokabeln wiederholen, desto mehr bewirken wir.', ['quantō … tantō: „je … desto“', 'saepius = Komparativ: „öfter“', 'vocābula repetimus: „wir wiederholen die Vokabeln“', 'plūs efficimus: „wir bewirken mehr“']],
    [96, 'Mīlitēs exemplum ducis sibi sequendum esse putābant.', 'Die Soldaten glaubten, dass sie dem Beispiel des Anführers folgen müssten.', ['putābant + AcI (Imperfekt): „sie glaubten, dass …“', 'sequendum esse = Gerundiv: „müssen“', 'sibi sagt, wer es tun muss: „sie“ (die Soldaten selbst)', 'exemplum ducis: „dem Beispiel des Anführers“']]
  ];
  function laN(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/j/g, 'i').replace(/v/g, 'u').replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function lemma(c) { return laN(c.f.split(',')[0].replace(/\([^)]*\)/g, '').replace(/\s(Adv|Präp|Subj)\..*$/, '')); }
  function verbOf(c) { /* Stammformen aus der Karte: Infinitiv, 1. Person, Perfekt, PPP (Deponentien: Perfekt auf „sum“, kein PPP) */
    var p = c.f.replace(/\s*\([^)]*\)/g, '').replace(/\s+(m\s?\.|ex\s|ad\s|in\s).*$/, '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    if (p.length < 3 || p.length > 4 || !/^\S+(re|rī|ī|sse)$/.test(p[0]) || !/^\S+(ō|o|or|um)$/.test(p[1]) || !/^\S+ī$|^\S+us sum$/.test(p[2]) || (p[3] && !/^\S+um$/.test(p[3]))) return null;
    return { inf: p[0], f: p.slice(1), dep: / sum$/.test(p[2]), b: c.b, n: p.length };
  }
  function secNo(s) { return +String(s).replace(/\D/g, ''); }
  function nearSecs(n) { var o = []; for (var k = CUR; k > CUR - n && k > 0; k--) if (BY['WS ' + k]) o.push('WS ' + k); return o; }
  function exVerbs() { /* zuerst alle Verben des neuesten WS, bei weniger als 6 mit den vorherigen auffüllen */
    var out = [], seen = {};
    nearSecs(12).some(function (s) { BY[s].forEach(function (c) { var v = verbOf(c); if (v && !seen[laN(v.inf)]) { seen[laN(v.inf)] = 1; out.push(v); } }); return out.length >= 6; });
    return out;
  }
  function exFw() { /* Fremdwörter: neueste Wortschätze zuerst */
    var at = {}, vb = {}; Object.keys(BY).forEach(function (s) { var n = secNo(s); if (n > CUR) return; BY[s].forEach(function (c) { var l = lemma(c), v = verbOf(c); if (!at[l] || at[l].n < n) at[l] = { n: n, c: c }; if (v && (!vb[l] || vb[l].n < n)) vb[l] = { n: n, v: v }; }); });
    return EX_FW.filter(function (f) { return at[laN(f[1])]; }).map(function (f) { var a = at[laN(f[1])]; return { q: f[0], la: a.c.f.split(',')[0].replace(/\s*\([^)]*\)/g, '').replace(/\s(Adv|Präp|Subj)\..*$/, ''), all: a.c.f, b: a.c.b, n: a.n, v: vb[laN(f[1])] ? vb[laN(f[1])].v : null }; }).sort(function (x, y) { return y.n - x.n; }).slice(0, 14);
  }
  function exWe() {
    var out = EX_WE.filter(function (w) { return w[0] <= CUR; }).map(function (w) { return { q: w[1], b: w[2], tip: w[3] }; });
    nearSecs(6).forEach(function (s) { BY[s].forEach(function (c) { var t = c.f.replace(/\([^)]*\)/g, '').replace(/\s(Adv|Präp|Subj|Perf|subst)\b.*$/, '').trim(); if (/^[^,\/]+\s[^,\/]+$/.test(t) && !/\b(m|f|n|Gen|Dat|Akk|Abl)\b/.test(t) && !verbOf(c)) out.push({ q: c.f, b: c.b, auto: 1 }); }); });
    return out;
  }
  /* Sätze aus dem aktuellen Lektionstext: LAT.saetze ([{l, la, de}]) und alles, was die tägliche Aktualisierung aus dem Heft
     in „Letzte Stunde“ als „Lateinischer Satz. – Deutsche Übersetzung.“ eingetragen hat. Nur aus den (verschlüsselten) App-Daten, nie hier im Code. */
  var EX_LP = ['Verb: richtige Person und Zeit, aktiv oder passiv', 'Subjekt und Objekt richtig erkannt', 'Satzbau richtig: Nebensätze, AcI, Partizipien', 'Kein Wort vergessen, der Sinn stimmt'];
  function exLt() {
    var out = [], seen = {}, add = function (la, de) { la = la.trim(); de = de.trim(); var k = laN(la); if (k && de && !seen[k]) { seen[k] = 1; out.push([CUR, la, de, EX_LP, 1]); } };
    (LAT.saetze || []).forEach(function (x) { if (x && +x.l >= CUR - 1 && x.la && x.de) add(String(x.la), String(x.de)); });
    (D.lessons || []).filter(function (l) { return l && l.subject === 'Latein'; }).forEach(function (l) { [l, l.prev].forEach(function (u) { ((u && u.points) || []).forEach(function (p) {
      var m = String(p).split(/\s[–—]\s/); if (m.length !== 2) return;
      var la = m[0].replace(/^[^:]{0,60}:\s*/, '').replace(/\s*\((HS|NS)[^)]*\)/g, ''), de = m[1];
      if (!/[.?!]["“”]?$/.test(la.trim()) || !/[.?!]["“”]?$/.test(de.trim()) || la.trim().split(/\s+/).length < 4 || /[äöüß]|\b(der|die|das|und|ist|sind|wir|ein|eine|mit|von|wird|nicht)\b/i.test(la)) return;
      add(la, de);
    }); }); });
    return out;
  }
  function exSa() { return EX_SA.filter(function (s) { return s[0] <= CUR; }); }
  function okLa(v, want) { var a = laN(v); return !!a && a === laN(want); }
  function altOf(inf) { var k = Object.keys(EX_ALT).find(function (x) { return laN(x) === laN(inf); }); return k ? EX_ALT[k] : ''; }
  function isAlt(v, f) { return !!f.alt && okLa(v, f.alt); }
  function okFw(v, t) { return okLa(v, t.la) || t.all.replace(/\([^)]*\)/g, '').split(',').some(function (p) { return p.trim().length > 2 && okLa(v, p); }); }
  function okWe(v, b) { return b.split(';').some(function (x) { return check(v, x.replace(/,/g, ' ')); }) || (b.indexOf(';') < 0 && check(v, b)); }
  function stForms(v) { var F = [{ l: '1. Person Präsens', w: v.f[0] }, { l: '1. Person Perfekt', w: v.f[1] }]; if (v.f[2]) F.push({ l: 'PPP (Form auf -um)', w: v.f[2] }); return F; }
  function exTasks() { /* eine Ex: 4 Verben, 2 Fremdwörter, 4 Wendungen, 1 Satz – jede Runde neu gemischt */
    var T = [], we = exWe(), cu = shuffle(we.filter(function (w) { return !w.auto; })), au = shuffle(we.filter(function (w) { return w.auto; }));
    shuffle(exVerbs()).slice(0, 4).forEach(function (v) {
      var F = stForms(v);
      F.push({ l: 'Deutsche Bedeutung', w: v.b, k: 'de' }); T.push({ k: 'v', t: '1) Stammformen', q: v.inf, F: F, tip: v.dep ? 'Das Perfekt wird mit „sum“ gebildet, eine eigene PPP-Form wird nicht abgefragt (in der Ex: Strich).' : '' });
    });
    var fw = exFw(), used = {}; shuffle(fw.slice(0, 8)).concat(fw.slice(8)).forEach(function (f) { if (Object.keys(used).length < 2 && !used[f.la]) { used[f.la] = 1; var v = f.v, de = { l: 'Deutsche Bedeutung des lateinischen Wortes', w: f.b, k: 'de' };
      if (!v) { T.push({ k: 'f', t: '2) Latein lebt', q: f.q, F: [{ l: 'Lateinisches Ursprungswort (Grundform)', w: f.la, k: 'fw', all: f.all }, de] }); return; }
      /* Ursprungswort ist ein Verb: nur der Infinitiv zählt */
      T.push({ k: 'f', t: '2) Latein lebt', q: f.q, F: [{ l: 'Lateinisches Ursprungswort (Infinitiv)', w: v.inf, alt: altOf(v.inf) }, de],
        tip: /ī$/.test(v.inf) ? 'Dieses Verb hat im Präsens passive Formen, aber aktive Bedeutung. Deshalb endet der Infinitiv auf -ī und nicht auf -re: ' + v.inf + '.' : '' }); } });
    cu.slice(0, 3).concat(au.slice(0, 1), cu.slice(3), au.slice(1)).slice(0, 4).forEach(function (w) { T.push({ k: 'w', t: '3) Wendungen', q: w.q, tip: w.tip, F: [{ l: 'Übersetzung', w: w.b, k: 'we' }] }); });
    shuffle(exLt()).slice(0, 1).concat(shuffle(exSa()).slice(0, 1)).forEach(function (s) { T.push({ k: 's', t: s[4] ? '4) Satz aus dem Lektionstext' : '4) Satz übersetzen', q: s[1], de: s[2], P: s[3] }); });
    return T;
  }
  function exMax(t) { return t.k === 's' ? t.P.length : t.F.length; }
  function exGot(r) { return r ? r.ok.filter(Boolean).length : 0; }
  function exSum() { var g = 0, m = 0; ui.list.forEach(function (t, j) { m += exMax(t); g += exGot(ui.R[j]); }); return { g: g, m: m }; }
  function startEx(i) { ui = { v: 'ext', i: i, list: exTasks(), R: [], k: 0, t0: Date.now() }; draw(); }
  function exShow(f) { return f.k === 'we' ? f.w.split(';')[0] : f.w; }
  function exLearn() {
    var tb = function (hd, rows) { return '<div class="extw"><table class="ext"><tr>' + hd.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr>' + rows.map(function (r) { return '<tr>' + r.map(function (x) { return '<td>' + esc(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></div>'; };
    return '<p class="meta">Schau dir alles an und deck die rechte Seite mit der Hand ab. Danach kommt eine Übungs-Ex.</p>' +
      '<h4>1) Stammformen</h4>' + tb(['Infinitiv', 'Präsens', 'Perfekt', 'PPP'], exVerbs().map(function (v) { return [v.inf + '\n= ' + v.b, v.f[0], v.f[1], v.f[2] || '—']; })) +
      '<h4>2) Latein lebt: Fremdwörter</h4>' + tb(['Fremdwort', 'Ursprungswort', 'Bedeutung'], exFw().map(function (f) { return [f.q, f.v ? f.v.inf : f.la, f.b]; })) +
      '<h4>3) Wendungen</h4>' + tb(['Latein', 'Deutsch'], exWe().map(function (w) { return [w.q, w.auto ? w.b : w.b.split(';')[0]]; })) +
      (exLt().length ? '<h4>4) Sätze aus dem Lektionstext</h4><p class="meta">In der Ex kommt oft ein Satz direkt aus dem aktuellen Text. Diese solltest du ohne Hilfe übersetzen können. Den ganzen Text findest du in deinem Heft.</p>' + tb(['Latein', 'Deutsch'], exLt().map(function (x) { return [x[1], x[2]]; })) : '') +
      (exSa().length ? '<h4>' + (exLt().length ? '5' : '4') + ') Sätze: darauf kommt es an</h4><ul class="exul"><li><b>Gerundiv + esse</b> (colendus est) = muss … werden. Wer es tun muss, steht im Dativ: <i>mihi</i> = ich muss.</li><li><b>AcI</b> nach cēnseō, sciō, putō = „dass …“</li><li><b>cum + Konjunktiv</b> = weil, als oder obwohl. Was passt?</li><li><b>Partizip Perfekt Passiv</b> (doctus) = „unterrichtet (worden)“. Wer es getan hat: ā / ab + Ablativ.</li><li><b>Deponentien</b> (nītor, ūtor) sehen passiv aus, sind aber aktiv.</li><li>Such zuerst das Verb, dann das Subjekt im Nominativ. Schreib für jeden Satz etwas hin, auch für den zweiten.</li></ul>' : '');
  }
  function drawEx() {
    var i = ui.i, h;
    if (ui.v === 'exl') return head('📖 Ex-Training: Lernen') + exLearn() + '<div class="row"><button type="button" class="b" data-ldtest="' + i + '">Übungs-Ex starten</button><button type="button" class="b s" data-ldhome>Zurück</button></div>';
    if (ui.v === 'exr') {
      var s = exSum(), bad = [];
      ui.list.forEach(function (t, j) { var r = ui.R[j]; if (exGot(r) < exMax(t)) bad.push('<div class="exb"><b>' + esc(t.q) + '</b>' + (t.k === 's' ? '<div>' + esc(t.de) + '</div>' + t.P.filter(function (p, n) { return !r.ok[n]; }).map(function (p) { return '<div class="meta">✗ ' + esc(p) + '</div>'; }).join('') : t.F.map(function (f, n) { return r.ok[n] ? '' : '<div>' + esc(f.l) + ': <b>' + esc(exShow(f)) + '</b> <span class="meta">· deine Antwort: ' + esc(r.v[n] || '–') + '</span></div>'; }).join('') + (t.tip ? '<div class="meta">💡 ' + esc(t.tip) + '</div>' : '')) + '</div>'); });
      var mi = Math.floor(ui.sec / 60), se = String(ui.sec % 60).padStart(2, '0');
      return head(ui.pass ? '🎉 Bestanden' : '✗ Noch nicht bestanden') + '<div class="big">' + s.g + ' / ' + s.m + '</div><p>' + (ui.pass ? 'Du bist gut auf eine Ex vorbereitet.' : 'Zum Bestehen brauchst du ' + Math.ceil(s.m * EX_PASS) + ' Punkte. Schau dir die Fehler an und versuch es nochmal, die Aufgaben werden neu gemischt.') + '</p><p class="meta">Zeit: ' + mi + ':' + se + ' Minuten (Ziel: höchstens 10)' + (ui.got ? ' · +' + ui.got + ' Punkte zum Abschluss' : '') + '</p>' + bad.join('') +
        '<div class="row">' + (ui.pass ? '<button type="button" class="b" data-ldhome>Weiter</button><button type="button" class="b s" data-ldtest="' + i + '">Neue Übungs-Ex</button>' : '<button type="button" class="b" data-ldtest="' + i + '">Neue Übungs-Ex</button><button type="button" class="b s" data-ldgo="' + i + '">Nochmal lernen</button>') + '</div>';
    }
    var t = ui.list[ui.k], r = ui.R[ui.k];
    h = head('✏️ Übungs-Ex') + '<div class="prog"><i style="width:' + Math.round(ui.k / ui.list.length * 100) + '%"></i></div><p class="meta">' + esc(t.t) + ' · Aufgabe ' + (ui.k + 1) + ' von ' + ui.list.length + ' · Ziel: 10 Minuten</p><div class="card exq">' + esc(t.q) + '</div><form class="exf" data-ldform autocomplete="off">';
    if (t.k === 's') {
      h += '<label>Deine Übersetzung<textarea id="ldIn" rows="4" spellcheck="false"' + (r ? ' readonly' : '') + '>' + esc(r ? r.v[0] : '') + '</textarea></label>';
      if (r) h += '<div class="fb r"><b>Musterlösung:</b> ' + esc(t.de) + '</div><p class="meta">Vergleich ehrlich und hak an, was du richtig hast. Andere Wörter mit gleicher Bedeutung zählen auch.</p>' + t.P.map(function (p, n) { return '<label class="exc"><input type="checkbox" data-ldpt="' + n + '"' + (r.ok[n] ? ' checked' : '') + '> <span>' + esc(p) + '</span></label>'; }).join('');
    } else h += t.F.map(function (f, n) {
      var ok = r && r.ok[n];
      return '<label>' + esc(f.l) + '<input data-ldf="' + n + '"' + (n ? '' : ' id="ldIn"') + ' autocapitalize="off" autocorrect="off" spellcheck="false"' + (r ? ' readonly class="' + (ok ? 'ok' : 'no') + '" value="' + esc(r.v[n]) + '"' : '') + '></label>' +
        (r && !ok ? '<div class="exs">✗ richtig: <b>' + esc(exShow(f)) + '</b>' + (f.k === 'de' || f.k === 'we' ? ' <button type="button" class="exown" data-ldexown="' + n + '">Ich hatte es richtig</button>' : '') + '</div>' : r && isAlt(r.v[n], f) ? '<div class="exs g">✓ zählt auch. In eurem Wortschatz steht: <b>' + esc(f.w) + '</b></div>' : r && f.k ? '<div class="exs g">✓ ' + esc(f.k === 'fw' ? f.all : exShow(f)) + '</div>' : '');
    }).join('') + (r && t.tip && !t.F.some(function (f, n) { return isAlt(r.v[n], f); }) ? '<p class="meta">💡 ' + esc(t.tip) + '</p>' : '');
    return h + '<button class="b" type="submit">' + (r ? (ui.k + 1 < ui.list.length ? 'Weiter' : 'Ergebnis') : t.k === 's' ? 'Lösung zeigen' : 'Prüfen') + '</button></form>' + (t.k === 's' || r ? '' : '<p class="meta">Längenstriche (ā, ē …) musst du nicht schreiben.</p>');
  }
  /* Ergebnis jeder fertigen Übungs-Ex für die Lernkurve merken: {Startzeit: {d: Tag, p: Prozent}} */
  function exLog(u) {
    try { if (!u || u.v !== 'exr' || !u.t0 || !u.list || !u.list.length) return; var g = 0, m = 0, L = load('latex-v1') || {}; if (L[u.t0]) return;
      u.list.forEach(function (t, j) { m += exMax(t); g += exGot(u.R[j]); }); if (!m) return;
      L[u.t0] = { d: iso(new Date(u.t0)), p: Math.round(g / m * 100) }; var K = Object.keys(L).sort(function (a, b) { return a - b; }); while (K.length > 60) delete L[K.shift()]; store('latex-v1', L);
    } catch (e) {}
  }
  (function () { var p = load('latd-pos'); if (p) exLog(p.ui); })(); /* zuletzt fertige Übungs-Ex von vor diesem Update nachtragen */
  function exSubmit() {
    var t = ui.list[ui.k], r = ui.R[ui.k];
    if (!r) {
      if (t.k === 's') { var s = dlg.querySelector('#ldIn').value; if (!s.trim()) return; ui.R[ui.k] = { v: [s], ok: t.P.map(function () { return false; }) }; }
      else {
        var v = [].map.call(dlg.querySelectorAll('[data-ldf]'), function (x) { return x.value; }); if (!v.some(function (x) { return x.trim(); })) return;
        ui.R[ui.k] = { v: v, ok: t.F.map(function (f, n) { return f.k === 'de' ? check(v[n], f.w) : f.k === 'we' ? okWe(v[n], f.w) : f.k === 'fw' ? okFw(v[n], { la: f.w, all: f.all }) : okLa(v[n], f.w) || isAlt(v[n], f); }) };
      }
      return draw();
    }
    var q = exSum();
    if (ui.k + 1 < ui.list.length) { pts(ui.i, q.g / q.m); ui.k++; return draw(); }
    ui.v = 'exr'; ui.sec = Math.round((Date.now() - ui.t0) / 1000); ui.pass = q.g >= Math.ceil(q.m * EX_PASS); ui.got = 0;
    exLog(ui);
    if (ui.pass) { var S = state(); S.ok[STEPS[ui.i].id] = true; store(KEY, S); ui.got = pts(ui.i, 1, true); }
    draw(); todayRow();
  }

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
    '#ldDlg h4{margin:18px 0 6px;font-size:16px}#ldDlg .extw{overflow-x:auto;border:1px solid var(--line);border-radius:12px;background:var(--card)}#ldDlg .ext{border-collapse:collapse;width:100%;font-size:14px}#ldDlg .ext th,#ldDlg .ext td{text-align:left;padding:7px 9px;border-bottom:1px solid var(--line);vertical-align:top;white-space:pre-line}#ldDlg .ext tr:last-child td{border-bottom:0}#ldDlg .ext th{font-size:12px;color:var(--soft)}#ldDlg .exul{margin:0;padding-left:20px}#ldDlg .exul li{margin:0 0 6px}' +
    '#ldDlg .card.exq{min-height:84px;cursor:default;padding:14px}#ldDlg form.exf{flex-direction:column;gap:8px}#ldDlg form.exf label{font-size:13px;color:var(--soft);display:block}#ldDlg form.exf label>input:not([type=checkbox]),#ldDlg form.exf textarea{display:block;width:100%;box-sizing:border-box;flex:none;margin-top:3px;font:inherit;font-size:17px;min-height:44px;padding:6px 12px;border:1.5px solid var(--line);border-radius:12px;background:var(--bg);color:var(--ink)}#ldDlg form.exf input.ok{border-color:#2b8a3e}#ldDlg form.exf input.no{border-color:var(--red)}' +
    '#ldDlg .exs{font-size:14px;margin:-2px 2px 2px}#ldDlg .exs.g{color:var(--soft)}#ldDlg .exown{font:inherit;font-size:13px;border:1px solid var(--line);border-radius:10px;background:var(--card);color:var(--blue);padding:4px 10px;min-height:32px;cursor:pointer}#ldDlg form.exf label.exc{display:flex;gap:10px;align-items:flex-start;font-size:15px;color:var(--ink);padding:6px 0;cursor:pointer}#ldDlg form.exf .exc input{flex:none;width:22px;height:22px;min-height:0;margin:0;padding:0;accent-color:#2b8a3e}#ldDlg .exb{border:1.5px solid var(--red);border-radius:12px;background:var(--card);padding:8px 12px;margin-top:8px}' +
    '#ldDlg .big{font-size:40px;font-weight:700;margin:6px 0}#ldDlg .meta{color:var(--soft);font-size:13px}';
  document.head.appendChild(css);

  var dlg = null, ui = null;
  var PB = { neu: 15, alt: 20, pruef: 20, ex: 20 };
  function pk(i) { return 'latd:' + today() + ':' + STEPS[i].id; }
  function pts(i, frac, fin) { try { return window.PTS && PTS.live ? PTS.live(pk(i), PB[STEPS[i].id] * Math.max(0, Math.min(1, frac)), 'Latein', fin) : 0; } catch (e) { return 0; } }
  function savePos() { try { if (ui && ui.v !== 'home') { var c = {}; for (var k in ui) if (k !== 'pop' && k !== 'hintMsg') c[k] = ui[k]; store('latd-pos', { d: today(), ui: c }); } else localStorage.removeItem('latd-pos'); } catch (e) {} }
  function open() { var p = load('latd-pos'); ui = p && p.d === today() && p.ui && STEPS[p.ui.i] && Array.isArray(p.ui.list || p.ui.err) ? p.ui : { v: 'home' }; ui.pop = null; if (!dlg) { dlg = document.createElement('div'); dlg.id = 'ldDlg'; document.body.appendChild(dlg); } draw(); }
  function close() { if (dlg) { dlg.remove(); dlg = null; } ui = null; todayRow(); }
  function head(t) { return '<div class="sh" role="dialog" aria-modal="true" aria-labelledby="ldH"><div class="hd"><h3 id="ldH">' + t + '</h3><button type="button" class="x" data-ldx aria-label="Schließen">×</button></div>'; }
  function startLearn(i) { var st = STEPS[i]; if (st.ex) { ui = { v: 'exl', i: i, list: [] }; return draw(); } ui = { v: 'learn', i: i, list: words(st), k: 0, flip: false }; if (st.exam) startTest(i); else draw(); }
  function startTest(i) { if (STEPS[i].ex) return startEx(i); var st = STEPS[i], w = shuffle(words(st)); if (st.exam) w = w.slice(0, PR_N); ui = { v: 'test', i: i, list: w, k: 0, err: [], fb: null }; draw(); }
  function draw() {
    if (!dlg || !ui) return; var s = state(), h;
    if (ui.v === 'home') {
      h = head('🏛️ Latein-Tagestraining') + '<p class="meta">Jeden Tag: erst lernen, dann Test. Höchstens ' + MAXF + ' Fehler, sonst den Test nochmal von vorn. Die alten Wortschätze wechseln täglich, in 30 Tagen kommen alle von WS 1 bis WS ' + (CUR - 10) + ' dran.</p>';
      STEPS.forEach(function (st, i) {
        var ok = !!s.ok[st.id], un = unlocked(i, s), nw = st.exam ? Math.min(PR_N, words(st).length) : words(st).length;
        h += '<div class="stp' + (ok ? ' ok' : un ? '' : ' lk') + '"><span class="n">' + (ok ? '✓' : i + 1) + '</span><div><b>' + esc(st.t) + '</b><div class="meta">' + (st.ex ? 'wie eine Latein-Ex: Stammformen, Fremdwörter, Wendungen, Satz · ' : st.exam ? nw + ' Wörter aus ' : nw + ' Wörter · ') + esc(st.exam ? 'heute gelernten Wortschätzen' : st.secs.join(', ')) + (ok ? ' · bestanden' : ' · bis ' + PB[st.id] + ' Punkte') + '</div></div>' +
          (un ? '<button type="button" class="b' + (ok ? ' s' : '') + '" data-ldgo="' + i + '">' + (ok ? 'Nochmal' : 'Start') + '</button>' : '<span class="meta">🔒</span>') + '</div>';
      });
      if (nDone() === STEPS.length) h += '<p><b>Alles geschafft für heute ✓</b></p>';
    } else if (/^ex/.test(ui.v)) { h = drawEx();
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
    var os = dlg.querySelector('.sh'), sy = os && ui.v === 'ext' && draw.k === ui.k ? os.scrollTop : 0; draw.k = ui.v === 'ext' ? ui.k : null;
    savePos(); dlg.innerHTML = h + '</div>'; if (sy) dlg.querySelector('.sh').scrollTop = sy; if (window.fixInk) fixInk(dlg);
    var inp = dlg.querySelector('#ldIn'); if (inp) setTimeout(function () { var fo = ui && (ui.fb || (ui.v === 'ext' && ui.R[ui.k])) ? (ui.v === 'ext' ? null : dlg.querySelector('form .b')) : inp; if (fo) fo.focus(); }, 0);
  }
  function finish() {
    var st = STEPS[ui.i], pass = ui.err.length <= MAXF, n = ui.err.length >= MAXF + 1 ? ui.k + 1 : ui.list.length;
    var got = 0; if (pass) { var s = state(); s.ok[st.id] = true; store(KEY, s); got = pts(ui.i, 1, true); }
    ui = { v: 'res', i: ui.i, pass: pass, err: ui.err, n: ui.list.length, right: (ui.err.length > MAXF ? ui.k + 1 : ui.list.length) - ui.err.length, pop: null, got: got };
    if (st.exam && ui.n) { /* Abschlussprüfung für die Lernkurve merken (gleicher Speicher wie die Übungs-Exen, k = Art) */
      var L = load('latex-v1') || {}; L[Date.now()] = { d: iso(new Date()), p: Math.round(ui.right / ui.n * 100), k: 'pruef' };
      var K = Object.keys(L).sort(function (a, b) { return a - b; }); while (K.length > 60) delete L[K.shift()]; store('latex-v1', L);
    }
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
    var xo = t.closest('[data-ldexown]'); if (xo) { ui.R[ui.k].ok[+xo.dataset.ldexown] = true; return draw(); }
    if (t.matches('[data-ldpt]')) { ui.R[ui.k].ok[+t.dataset.ldpt] = t.checked; savePos(); return; }
    if (t.closest('[data-ldflip]')) { ui.flip = !ui.flip; return draw(); }
    if (t.closest('[data-ldprev]')) { if (ui.k) { ui.k--; ui.flip = false; } return draw(); }
    if (t.closest('[data-ldnext]')) { if (ui.k + 1 < ui.list.length) { ui.k++; ui.flip = false; draw(); } else startTest(ui.i); return; }
    if (t.closest('[data-ldown]')) { if (ui && ui.fb && !ui.fb.ok) { ui.err.pop(); ui.fb.ok = true; ui.fb.own = true; if (ui.err.length <= MAXF) pts(ui.i, (ui.k + 1 - ui.err.length) / ui.list.length); draw(); } return; }
    var m = t.closest('[data-ldmis]'); if (m) { ui.pop = +m.dataset.ldmis; ui.hintMsg = ''; draw(); hint(ui.err[ui.pop]); return; }
    if (t.matches('[data-ldpopx]') || (t.closest('button[data-ldpopx]'))) { ui.pop = null; return draw(); }
  });
  document.addEventListener('submit', function (ev) {
    if (!dlg || !ev.target.matches('[data-ldform]')) return; ev.preventDefault(); if (ui.v === 'ext') return exSubmit();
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
    var k = nDone(), all = k === STEPS.length, r = td.querySelector('.ldrow'), txt = 'Latein-Tagestraining: ' + esc(NEW) + (OLD.length ? ', ' + esc(OLD.join(', ')) : '') + ', Abschlussprüfung und Ex-Training <span class="min">· ' + k + '/' + STEPS.length + ' geschafft</span>';
    var html = '<span style="flex:none;width:24px;text-align:center" aria-hidden="true">' + (all ? '✅' : '🏛️') + '</span><label style="cursor:pointer" data-ldopen><span class="tag">Latein</span>' + txt + '</label><button type="button" class="go" data-ldopen>' + (all ? 'Ansehen' : (k || (function () { var p = load('latd-pos'); return p && p.d === today() && p.ui && p.ui.v !== 'home'; })()) ? 'Weiter' : 'Starten') + '</button>';
    if (r) { if (r.dataset.h !== html) { r.innerHTML = html; r.dataset.h = html; r.classList.toggle('done', all); } return; }
    r = document.createElement('div'); r.className = 'task ldrow' + (all ? ' done' : ''); r.innerHTML = html; r.dataset.h = html; td.insertBefore(r, td.firstChild);
  }
  todayRow();
  var rq = 0; new MutationObserver(function () { if (!rq) rq = requestAnimationFrame(function () { rq = 0; todayRow(); }); }).observe(document.body, { childList: true, subtree: true });
  window.LATD = { open: open, steps: STEPS, ex: { lt: exLt, verbs: exVerbs, fw: exFw, we: exWe, tasks: exTasks, okWe: okWe, check: check } };
  /* hat der Browser die Seite mitten im Training neu geladen: Fenster wieder öffnen, es geht beim gespeicherten Wort weiter */
  if (window.RL_RESUME === 'ldDlg') { window.RL_RESUME = null; setTimeout(function () { if (!dlg) open(); }, 400); }
})();
