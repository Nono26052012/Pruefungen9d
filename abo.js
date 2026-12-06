/* Zugang: Wer schon vor dem 2.12.2026 dabei war, nutzt die App kostenlos (Liste in app/abo).
   Neue: 7 Tage Probezeit, +14 Tage für jede Person, die mit ihrem Einladungscode dazukommt, danach 1 € pro Woche (4 € für 4 Wochen).
   Zahlungen trägt der Besitzer in abo/<id> ein (bis = bezahlt/frei bis). Warnung 3 Tage und 1 Tag vor Ablauf. */
(function () {
  'use strict';
  var ONCE_EUR = 10, ONCE_GOAL = 20, REF_CASH = 3;
  var DAY = 864e5, TRIAL = 7, BONUS = 14, PRICE = '1 € pro Woche (4 € für 4 Wochen)', YEAR = '50 € statt 52 €', YEAR_EUR = 50, WEEK_EUR = 1, CREDIT_EUR = 20, PAYTO = 'Zum Bezahlen schreib <b>Sebastian Steinberger auf Teams</b> an, dann wirst du freigeschaltet.';
  var db = null, me = '', owner = false, cfg = null, ref = null, abo = null, refs = [], names = {};

  var css = document.createElement('style');
  css.textContent =
    '#aboBar{margin:0 0 12px;padding:10px 12px;border-radius:14px;border:1.5px solid var(--line);background:var(--card);font-size:14px;display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center}#aboBar p{margin:0;flex:1 1 220px}#aboBar.warn{border-color:#d97706;background:color-mix(in srgb,#f59e0b 14%,var(--card))}' +
    '.abobtn{font:inherit;font-size:14px;font-weight:600;min-height:40px;padding:6px 12px;border-radius:10px;border:1.5px solid var(--blue);background:transparent;color:var(--blue);cursor:pointer}.abobtn.main{background:var(--blue);color:#fff}.abobtn:focus-visible{outline:3px solid var(--red);outline-offset:2px}' +
    '.abocode{font-family:ui-monospace,Menlo,monospace;font-weight:700;letter-spacing:.08em;padding:2px 8px;border-radius:8px;background:var(--bg);border:1px solid var(--line)}' +
    '#aboDlg,#aboLock{position:fixed;inset:0;z-index:85;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:16px}#aboLock{z-index:99;background:color-mix(in srgb,var(--bg) 94%,#000)}' +
    '#aboDlg .sh,#aboLock .sh{background:var(--bg);color:var(--ink);width:min(560px,100%);max-height:90vh;overflow:auto;border-radius:18px;padding:18px;box-sizing:border-box;border:1px solid var(--line)}' +
    '#aboDlg h3,#aboLock h3{margin:0 0 8px}#aboDlg .x{float:right;all:unset;cursor:pointer;font-size:26px;padding:0 8px}#aboDlg input[type=text]{font:inherit;min-height:44px;padding:6px 10px;border:1.5px solid var(--line);border-radius:10px;background:var(--card);color:inherit;text-transform:uppercase;width:9em}' +
    '#aboDlg .row,#aboLock .row{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}#aboDlg .meta,#aboLock .meta{font-size:13px;opacity:.85}' +
    '.abol{list-style:none;padding:0;margin:8px 0;display:grid;gap:8px}.abol li{border:1px solid var(--line);border-radius:12px;padding:8px 10px;background:var(--card);font-size:14px}.abol li.due{border-color:#d97706}.abol li.off{border-color:var(--red)}.abol .acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.abol .acts button{font:inherit;font-size:13px;min-height:34px;padding:2px 10px;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:var(--ink);cursor:pointer}';
  document.head.appendChild(css);

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(t) { var d = document.createElement('div'); d.textContent = t; d.style.cssText = 'position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);background:var(--ink);color:var(--bg);padding:10px 16px;border-radius:12px;z-index:100;font-size:15px;max-width:90vw;text-align:center'; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 3500); }
  function iso(t) { var d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function endOf(s) { return s ? new Date(s + 'T23:59:59').getTime() : 0; }
  function fmt(t) { var d = new Date(t); return d.getDate() + '.' + (d.getMonth() + 1) + '.'; }
  function codeOf(uid) { var s = String(uid || '').replace(/^u_/, '').replace(/[^A-Za-z0-9]/g, '').toUpperCase(); return s.slice(0, 6); }
  function isFree(uid) { return !!(cfg && Array.isArray(cfg.frei) && cfg.frei.indexOf(uid) >= 0); }

  /* Zugang eines Nutzers berechnen */
  /* Bezahlmodell: vorerst „Gründer-Preis einmal 10 €“ (gilt bis zur Umstellung, dann 20 € Guthaben); ab 20 Einmalzahlern stellt Noah auf Monatszahlung um (cfg.modell = 'monat', cfg.switch = Zeitpunkt) */
  function onceMode() { return !(cfg && cfg.modell === 'monat'); }
  function calc(uid, r, a, allRefs) {
    if (isFree(uid)) return { free: true };
    var start = r && +r.start || Date.now();
    if (onceMode()) {
      if (a && a.einmal) return { free: false, once: true, start: start, end: Infinity, refs: 0, left: 1e9, paid: 'einmal' };
      var e1 = Math.max(start + TRIAL * DAY, endOf(a && a.bis));
      return { free: false, start: start, end: e1, refs: 0, left: Math.ceil((e1 - Date.now()) / DAY), paid: a && a.bis || '' };
    }
    /* nach der Umstellung: alle bekommen die 7 Tage Probezeit neu, wer 10 € gezahlt hat, hat 20 € Guthaben = 20 Wochen */
    var sw = +(cfg && cfg.switch) || 0; if (sw > start) start = sw;
    if (a && a.einmal) a = Object.assign({}, a, { bis: iso(Math.max(endOf(a.bis), start + TRIAL * DAY + (CREDIT_EUR / WEEK_EUR) * 7 * DAY)) });
    var n = allRefs.filter(function (x) { return x.by && x.by === codeOf(uid) && x.id !== uid && !isFree(x.id); }).length;
    var base = Math.max(start + TRIAL * DAY, endOf(a && a.bis));
    var end = base + n * BONUS * DAY;
    return { free: false, start: start, end: end, refs: n, left: Math.ceil((end - Date.now()) / DAY), paid: a && a.bis || '' };
  }
  function mine() { return calc(me, ref, abo, refs); }
  /* für die Anleitung: 'owner', 'free', 'pay' oder null (noch unbekannt / ohne Anmeldung) */
  window.ABO_MODE = function () { return cfg ? (onceMode() ? 'einmal' : 'monat') : null; };
  window.ABO_STATE = function () { if (!db || !me || !cfg) return null; if (owner) return 'owner'; return isFree(me) ? 'free' : 'pay'; };

  /* Startseite: Hinweis mit Restzeit und eigenem Code */
  /* eigener Anteil an den Einnahmen (nur wenn Noah dein Konto beim Aufteilen verknüpft hat) */
  function paintShare() {
    var a = abo && abo.anteil, el = document.getElementById('shareBar'), hero = document.getElementById('hero');
    if (!a || owner) { if (el) el.remove(); return; }
    if (!hero) return;
    if (!el) { el = document.createElement('div'); el.id = 'shareBar'; el.style.cssText = 'margin:0 0 12px;padding:10px 12px;border-radius:14px;border:1.5px solid #2b8a3e;background:color-mix(in srgb,#2b8a3e 10%,var(--card));font-size:14px'; }
    if (el.parentNode !== hero.parentNode || el.nextSibling !== (document.getElementById('aboBar') || hero)) hero.parentNode.insertBefore(el, document.getElementById('aboBar') || hero);
    var d = new Date(+a.ts || Date.now()), html = '💶 <b>Deine Einnahmen</b>' + (a.n ? ' als ' + esc(a.n) : '') + ' (' + (+a.pct || 0) + ' %): <b>' + eur(+a.monat || 0) + '</b> diesen Monat · <b>' + eur(+a.gesamt || 0) + '</b> insgesamt' + (a.last ? ' · zuletzt ausgezahlt am ' + fmt(+a.last.ts) + ' (' + eur(+a.last.e || 0) + ')' : '') + ' · <b>noch offen ' + eur(Math.max(0, (+a.gesamt || 0) - (+a.aus || 0))) + '</b> <span class="meta">· Stand ' + d.getDate() + '.' + (d.getMonth() + 1) + '.</span>';
    if (el.dataset.h !== html) { el.innerHTML = html; el.dataset.h = html; }
  }
  function paint() {
    try { paintShare(); } catch (e) {}
    if (!db || !me || !cfg || owner) return;
    var s = mine(), hero = document.getElementById('hero'), bar = document.getElementById('aboBar');
    if (s.free || s.once) { if (bar) bar.remove(); lock(false); return; }
    if (s.left <= 0) { lock(true, s); return; }
    lock(false);
    if (!hero) return;
    if (!bar) { bar = document.createElement('div'); bar.id = 'aboBar'; hero.parentNode.insertBefore(bar, hero); }
    var trial = !s.paid || endOf(s.paid) < s.start + TRIAL * DAY;
    var html = onceMode() ? '<p>' + (s.left <= 3 ? '⚠️ ' : '') + '<b>Probezeit: noch ' + s.left + (s.left === 1 ? ' Tag' : ' Tage') + '</b> (bis ' + fmt(s.end) + '). Danach <b>einmal ' + ONCE_EUR + ' € Gründer-Preis</b>. Gilt bis zur Umstellung auf Wochenpreise, dann werden daraus ' + CREDIT_EUR + ' € Guthaben. Bezahlen bei Sebastian Steinberger (Teams). Zahlt jemand mit deinem Code ' + ONCE_EUR + ' €, bekommst du ' + REF_CASH + ' € bar. Dein Code: <span class="abocode">' + esc(codeOf(me)) + '</span></p>' :
      '<p>' + (s.left <= 3 ? '⚠️ ' : '') + '<b>' + (trial && !s.refs ? 'Probezeit' : 'Zugang') + ': noch ' + s.left + (s.left === 1 ? ' Tag' : ' Tage') + '</b> (bis ' + fmt(s.end) + '). Danach ' + PRICE + ' oder Jahresabo (' + YEAR + ') – bezahlen über Sebastian Steinberger auf Teams. Oder lade jemanden ein: +' + BONUS + ' Tage. Dein Code: <span class="abocode">' + esc(codeOf(me)) + '</span></p>' +
      (!(ref && ref.by) && Date.now() - s.start < TRIAL * DAY ? '<button type="button" class="abobtn" data-abocode>Code eingeben</button>' : '');
    if (bar.dataset.h !== html) { bar.innerHTML = html; bar.dataset.h = html; }
    bar.classList.toggle('warn', s.left <= 3);
    /* Warnung 3 Tage und 1 Tag vorher, je einmal */
    [3, 1].forEach(function (d) {
      if (s.left !== d) return;
      var k = 'abo-warn-' + iso(s.end) + '-' + d;
      try { if (localStorage.getItem(k)) return; localStorage.setItem(k, '1'); } catch (e) {}
      if (onceMode()) { dlg('<h3>⚠️ Deine Probezeit endet ' + (d === 1 ? 'morgen' : 'in 3 Tagen') + '</h3><p>Am ' + fmt(s.end) + ' endet deine Probezeit bei Prüfungen 9d. Danach zahlst du <b>einmal ' + ONCE_EUR + ' € (Gründer-Preis)</b>. Das gilt, bis wir auf Wochenpreise umstellen (frühestens ab ' + ONCE_GOAL + ' Zahlenden) – dann werden deine ' + ONCE_EUR + ' € zu ' + CREDIT_EUR + ' € Guthaben (' + CREDIT_EUR + ' Wochen gratis). ' + PAYTO + '</p><p>Zahlt jemand mit deinem Code <span class="abocode">' + esc(codeOf(me)) + '</span> ebenfalls ' + ONCE_EUR + ' €, bekommst du ' + REF_CASH + ' € bar.</p><div class="row"><button type="button" class="abobtn main" data-abox>Verstanden</button></div>'); return; }
      dlg('<h3>⚠️ Dein Zugang läuft ' + (d === 1 ? 'morgen' : 'in 3 Tagen') + ' ab</h3><p>Am ' + fmt(s.end) + ' endet dein Zugang zu Prüfungen 9d. Danach kostet die App ' + PRICE + ' oder als Jahresabo ' + YEAR + ' (52 Wochen, 2 Wochen geschenkt). ' + PAYTO + '</p><p>Oder lade jemanden ein: Für jede Person, die mit deinem Code <span class="abocode">' + esc(codeOf(me)) + '</span> dazukommt, bekommst du ' + BONUS + ' Tage gratis.</p><div class="row"><button type="button" class="abobtn main" data-abox>Verstanden</button></div>');
    });
  }
  function lock(on, s) {
    var el = document.getElementById('aboLock');
    if (!on) { if (el) el.remove(); return; }
    if (onceMode()) { var h1 = '<div class="sh" role="dialog" aria-modal="true" aria-labelledby="aboLockH"><h3 id="aboLockH">Deine Probezeit ist vorbei</h3><p>Deine 7 Tage bei Prüfungen 9d sind am ' + fmt(s.end) + ' abgelaufen. Für <b>einmal ' + ONCE_EUR + ' € (Gründer-Preis)</b> geht es weiter. Das gilt, bis wir auf Wochenpreise umstellen (frühestens ab ' + ONCE_GOAL + ' Zahlenden) – dann werden deine ' + ONCE_EUR + ' € zu ' + CREDIT_EUR + ' € Guthaben (' + CREDIT_EUR + ' Wochen gratis). ' + PAYTO + '</p><p>Zahlt jemand mit deinem Code <span class="abocode">' + esc(codeOf(me)) + '</span> ebenfalls ' + ONCE_EUR + ' €, bekommst du ' + REF_CASH + ' € bar.</p><div class="row"><button type="button" class="abobtn main" data-aboreload>Nochmal prüfen</button></div></div>'; if (!el) { el = document.createElement('div'); el.id = 'aboLock'; document.body.appendChild(el); } if (el.dataset.h !== h1) { el.innerHTML = h1; el.dataset.h = h1; } return; }
    var html = '<div class="sh" role="dialog" aria-modal="true" aria-labelledby="aboLockH"><h3 id="aboLockH">Dein Zugang ist abgelaufen</h3><p>Deine Zeit bei Prüfungen 9d ist am ' + fmt(s.end) + ' zu Ende gegangen. Weiter geht es für ' + PRICE + ' oder mit dem Jahresabo für ' + YEAR + ' (52 Wochen, 2 Wochen geschenkt). ' + PAYTO + '</p><p>Oder lade jemanden ein: Für jede Person, die mit deinem Code <span class="abocode">' + esc(codeOf(me)) + '</span> neu dazukommt, bekommst du ' + BONUS + ' Tage gratis – sofort, sobald sie den Code eingegeben hat.</p><div class="row"><button type="button" class="abobtn main" data-aboreload>Nochmal prüfen</button></div></div>';
    if (!el) { el = document.createElement('div'); el.id = 'aboLock'; document.body.appendChild(el); }
    if (el.dataset.h !== html) { el.innerHTML = html; el.dataset.h = html; }
  }
  function dlg(html) { closeDlg(); var d = document.createElement('div'); d.id = 'aboDlg'; d.innerHTML = '<div class="sh" role="dialog" aria-modal="true"><button type="button" class="x" data-abox aria-label="Schließen">×</button>' + html + '</div>'; document.body.appendChild(d); }
  function closeDlg() { var d = document.getElementById('aboDlg'); if (d) d.remove(); }

  async function saveRef(extra) {
    var o = { start: ref && +ref.start || Date.now(), code: codeOf(me), by: ref && ref.by || '', n: '', ts: Date.now() };
    try { var p = JSON.parse(localStorage.getItem('klasse-pts')) || {}; o.n = String(p.name || '').slice(0, 20); } catch (e) {}
    Object.assign(o, extra || {});
    await db.doc('ref/' + me).set(o); ref = o;
  }
  async function enterCode(c) {
    c = String(c || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (c.length !== 6) return 'Der Code hat 6 Zeichen.';
    if (c === codeOf(me)) return 'Das ist dein eigener Code.';
    if (!refs.some(function (x) { return x.code === c; }) && !(cfg.frei || []).some(function (u) { return codeOf(u) === c; })) return 'Diesen Code gibt es nicht.';
    await saveRef({ by: c });
    return '';
  }

  /* Besitzer: Übersicht über Zugänge und Zahlungen */
  async function loadAll() {
    var r = await db.collection('ref').get(), a = {}, all = [];
    (r.docs || []).forEach(function (d) { var v = d.data() || {}; all.push({ id: d.id, start: +v.start || 0, by: String(v.by || ''), code: String(v.code || codeOf(d.id)), n: String(v.n || '') }); });
    try { var s = await db.collection('abo').get(); (s.docs || []).forEach(function (d) { a[d.id] = d.data() || {}; }); } catch (e) {}
    try { var l = await db.collection('lb').get(); (l.docs || []).forEach(function (d) { var v = d.data() || {}; if (v.name) names[d.id] = String(v.name); }); } catch (e) {}
    return { refs: all, abo: a };
  }
  /* Monate von Hand: 12 = Jahresabo (40 €), sonst 4 € pro Monat; negativ zieht Monate und Euro wieder ab */
  function manHtml(uid) { return '<div class="acts" style="align-items:center"><label>Wochen <input type="number" step="1" min="-104" max="104" data-manm="' + esc(uid) + '" placeholder="z. B. 4 oder -4" style="width:7em;font:inherit;min-height:34px;padding:2px 6px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:inherit"></label><button type="button" data-manadd="' + esc(uid) + '">Eintragen</button></div>'; }
  function monthsFn(n, src) {
    return function (c) {
      /* n = Wochen (1 € pro Woche); 52 = Jahresabo */
      var jahr = Math.abs(n) === 52, e = jahr ? YEAR_EUR * Math.sign(n) : WEEK_EUR * n;
      var from = new Date(n > 0 ? Math.max(Date.now(), endOf(c.bis)) : (endOf(c.bis) || Date.now()));
      if (jahr) from.setFullYear(from.getFullYear() + Math.sign(n)); else from.setDate(from.getDate() + 7 * n);
      var o = Object.assign({}, c, { bis: iso(from.getTime()), sum: Math.max(0, (+c.sum || 0) + e), log: (c.log || []).concat([{ w: n, e: e, ts: Date.now(), by: src || '' }]).slice(-50) });
      if (jahr && n > 0) o.jahr = true; if (jahr && n < 0) delete o.jahr;
      return o;
    };
  }
  function onceFn(src) { return function (c) { return Object.assign({}, c, { einmal: Date.now(), sum: (+c.sum || 0) + ONCE_EUR, log: (c.log || []).concat([{ einmal: 1, e: ONCE_EUR, ts: Date.now(), by: src || '' }]).slice(-50) }); }; }
  function freeFn(src) { return function (c) { var from = Math.max(Date.now(), endOf(c.bis)); return Object.assign({}, c, { bis: iso(from + 30 * DAY), log: (c.log || []).concat([{ frei: 30, ts: Date.now(), by: src || '' }]).slice(-50) }); }; }

  /* Kassierer (DerStein sammelt das Geld ein): darf alle Geld-Knöpfe benutzen. Seine Einträge landen in kasse/<seine id> und Noahs App übernimmt sie automatisch. */
  var KASSE = ['u_yExrxgtiqDA6fudOqylHRQ'];
  async function applyKasse() {
    if (!owner) return;
    try {
      var snap = await db.collection('kasse').get(), done = 0;
      for (var d of (snap.docs || [])) {
        if (KASSE.indexOf(d.id) < 0) continue;
        var v = d.data() || {}, q = Array.isArray(v.q) ? v.q.map(function (x) { return Object.assign({}, x); }) : [], ch = false;
        for (var x of q) {
          if (x.ok || x.err || !x.uid || isFree(x.uid) && !x.force) { if (!x.ok && !x.err && x.uid && isFree(x.uid)) { x.err = 'ist kostenlos'; ch = true; } continue; }
          try {
            var who = 'Kasse ' + (names[d.id] || 'DerStein');
            if (x.t === 'frei') await setAbo(x.uid, freeFn(who));
            else if (x.t === 'einmal') await setAbo(x.uid, onceFn(who));
            else { var n = Math.max(-104, Math.min(104, Math.round(+(x.w != null ? x.w : (+x.m || 0) * 4) || 0))); if (!n) { x.err = 'keine Wochen'; ch = true; continue; } await setAbo(x.uid, monthsFn(n, who)); }
            x.ok = Date.now(); ch = true; done++;
          } catch (e) { x.err = 'Fehler'; ch = true; }
        }
        if (ch) await db.doc('kasse/' + d.id).set(Object.assign({}, v, { q: q }));
      }
      if (done) toast('💶 ' + done + (done === 1 ? ' Eintrag' : ' Einträge') + ' von der Kasse übernommen.');
    } catch (e) {}
  }
  var kq = null;
  async function kassePanel() {
    dlg('<h3>💶 Kasse</h3><p class="meta">Lädt …</p>');
    try { var l = await db.collection('lb').get(); (l.docs || []).forEach(function (d) { var v = d.data() || {}; if (v.name) names[d.id] = String(v.name); }); } catch (e) {}
    try { await refresh(); } catch (e) {}
    try { var k = await db.doc('kasse/' + me).get(); kq = k && k.exists && Array.isArray((k.data() || {}).q) ? k.data().q : []; } catch (e) { kq = []; }
    var ids = {}; refs.forEach(function (r) { ids[r.id] = 1; }); Object.keys(names).forEach(function (u) { ids[u] = 1; });
    var list = Object.keys(ids).filter(function (u) { return !isFree(u) && u !== me; }).map(function (u) { var r = refs.find(function (x) { return x.id === u; }); return { id: u, name: names[u] || (r && r.n) || ('ohne Namen ' + u.slice(2, 7)) }; }).sort(function (a, b) { return a.name.localeCompare(b.name, 'de'); });
    var nm = function (u) { return names[u] || u.slice(2, 8); };
    var h = '<h3>💶 Kasse</h3><p class="meta">Hier trägst du ein, wer bei dir bezahlt hat. Noahs App übernimmt es automatisch, sobald er sie das nächste Mal öffnet. Bis dahin steht „wartet“ daneben. Bei „Wochen“: 1 Woche = 1 €, 52 = Jahresabo (' + YEAR_EUR + ' €), negativ zieht wieder ab (z. B. -4 = 4 Wochen und 4 € weniger).</p>' +
      '<ul class="abol">' + list.map(function (p) { return '<li><b>' + esc(p.name) + '</b><div class="acts">' + (onceMode() ? '<button type="button" data-konce="' + esc(p.id) + '"><b>' + ONCE_EUR + ' € bezahlt (Gründer-Preis)</b></button>' : '') + '<button type="button" data-kpay="' + esc(p.id) + '" data-w="4">+4 Wochen (4 €)</button><button type="button" data-kpay="' + esc(p.id) + '" data-w="12">+12 Wochen (12 €)</button><button type="button" data-kpay="' + esc(p.id) + '" data-w="52">Jahresabo (' + YEAR_EUR + ' €)</button><button type="button" data-kfree="' + esc(p.id) + '">1 Monat gratis</button></div><div class="acts" style="align-items:center"><label>Wochen <input type="number" step="1" min="-104" max="104" data-kmanm="' + esc(p.id) + '" placeholder="z. B. 4 oder -4" style="width:7em;font:inherit;min-height:34px;padding:2px 6px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:inherit"></label><button type="button" data-kman="' + esc(p.id) + '">Eintragen</button></div></li>'; }).join('') + '</ul>' +
      '<h4>Deine letzten Einträge</h4>' + (kq.length ? '<ul class="abol">' + kq.slice().reverse().slice(0, 20).map(function (x) { return '<li>' + esc(nm(x.uid)) + ' · ' + (x.t === 'frei' ? '1 Monat gratis' : x.t === 'einmal' ? ONCE_EUR + ' € (Gründer-Preis)' : (function (w) { return w === 52 ? 'Jahresabo' : (w > 0 ? '+' : '') + w + ' Woche' + (Math.abs(w) === 1 ? '' : 'n'); })(x.w != null ? +x.w : (+x.m || 0) * 4)) + ' · ' + fmt(+x.ts) + ' <span class="meta">' + (x.ok ? '✓ übernommen' : x.err ? '✗ ' + esc(x.err) : '⏳ wartet auf Noah') + '</span></li>'; }).join('') + '</ul>' : '<p class="meta">Noch nichts eingetragen.</p>');
    dlg(h);
  }
  async function kasseAdd(entry) {
    var r = await db.doc('kasse/' + me).get(), v = r && r.exists ? r.data() || {} : {}, q = Array.isArray(v.q) ? v.q.slice() : [];
    q.push(Object.assign({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), ts: Date.now() }, entry));
    await db.doc('kasse/' + me).set({ q: q.slice(-200), n: names[me] || '', ts: Date.now() });
  }
  /* wer hat die Person geworben (für die 3-€-Prämie) – kann Noah hier von Hand setzen */
  function refSel(uid, allRefs) {
    var r = allRefs.find(function (x) { return x.id === uid; }), by = r && r.by || '';
    var ids = Object.keys(names).filter(function (u) { return u !== uid && !ALIAS[u]; }).sort(function (a, b) { return names[a].localeCompare(names[b], 'de'); });
    return '<div class="acts" style="align-items:center"><label class="meta" style="display:flex;align-items:center;gap:6px">Geworben von <select data-aboref="' + esc(uid) + '" style="font:inherit;min-height:34px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:inherit"><option value="">– niemand –</option>' + ids.map(function (u) { return '<option value="' + esc(codeOf(u)) + '"' + (by && by === codeOf(u) ? ' selected' : '') + '>' + esc(NAMEFIX[names[u]] || names[u]) + '</option>'; }).join('') + '</select></label></div>';
  }
  document.addEventListener('change', async function (ev) {
    var t = ev.target; if (!owner || !t.hasAttribute || !t.hasAttribute('data-aboref')) return;
    var uid = t.getAttribute('data-aboref');
    try { var r = await db.doc('ref/' + uid).get(), cur = r && r.exists ? r.data() || {} : { start: Date.now(), code: codeOf(uid), n: names[uid] || '' }; cur.by = t.value; cur.ts = Date.now(); await db.doc('ref/' + uid).set(cur); toast(t.value ? 'Gespeichert: geworben von ' + t.options[t.selectedIndex].text + '.' : 'Werber entfernt.'); } catch (e) { toast('Speichern hat nicht geklappt.'); }
  });
  async function panel() {
    dlg('<h3>💶 Zugänge und Zahlungen</h3><p class="meta">Lädt …</p>');
    var D; try { D = await loadAll(); } catch (e) { dlg('<h3>💶 Zugänge und Zahlungen</h3><p>Konnte nicht geladen werden.</p>'); return; }
    var ids = {}; D.refs.forEach(function (r) { ids[r.id] = 1; }); Object.keys(D.abo).forEach(function (k) { if (k.charAt(0) !== '_') ids[k] = 1; });
    var payers = Object.keys(ids).filter(function (u) { return !isFree(u); }).map(function (u) {
      var r = D.refs.find(function (x) { return x.id === u; }) || null, s = calc(u, r, D.abo[u], D.refs);
      return { id: u, name: names[u] || (r && r.n) || ('ohne Namen ' + u.slice(2, 7)), s: s, a: D.abo[u] || {} };
    }).sort(function (x, y) { return x.s.end - y.s.end; });
    var free = (cfg.frei || []).map(function (u) { return { id: u, name: names[u] || u.slice(2, 8) }; }).sort(function (x, y) { return x.name.localeCompare(y.name, 'de'); });
    var nOnce = Object.keys(D.abo).filter(function (k) { return k.charAt(0) !== '_' && D.abo[k].einmal; }).length;
    var modeHtml = onceMode() ? '<div class="abol" style="display:block;border:1.5px solid var(--blue);border-radius:12px;padding:10px 12px;margin:0 0 10px;background:var(--card)"><b>Gerade: einmal ' + ONCE_EUR + ' € Gründer-Preis</b> (gilt bis zur Umstellung)<div class="meta">Einmalzahler: <b>' + nOnce + ' / ' + ONCE_GOAL + '</b>' + (nOnce >= ONCE_GOAL ? ' – Ziel erreicht!' : '') + '. Wirbt jemand einen Einmalzahler, bekommt er ' + REF_CASH + ' € bar (steht bei der Aufteilung).</div><div class="row" style="margin-top:8px"><button type="button" class="abobtn" data-aboswitch>Auf Monatszahlung umstellen</button></div><div class="meta">Beim Umstellen bekommen alle die 7 Tage Probezeit neu, und wer ' + ONCE_EUR + ' € gezahlt hat, hat dann 20 € Guthaben (= 20 Wochen).</div></div>' : '<div class="meta" style="margin:0 0 8px">Modell: Monatszahlung (umgestellt am ' + fmt(+cfg.switch || Date.now()) + '). <button type="button" class="lnk" data-abounswitch style="all:unset;cursor:pointer;color:var(--blue);text-decoration:underline">zurück auf Einmalzahlung</button></div>';
    var h = '<h3>💶 Zugänge und Zahlungen</h3>' + modeHtml + '<p class="meta">Neue haben ' + TRIAL + ' Tage Probezeit' + (onceMode() ? ', danach einmal ' + ONCE_EUR + ' €' : ', +' + BONUS + ' Tage je eingeladener Person, danach ' + PRICE + ' oder Jahresabo ' + YEAR) + '. Hier trägst du ein, wer bezahlt hat – Doppelklick auf einen Knopf macht den letzten Eintrag der Person rückgängig. Nur du siehst das.</p><div class="row" style="margin:0 0 6px"><button type="button" class="abobtn" data-spopen>🧮 Einnahmen aufteilen</button></div>' +
      '<h4>Zahlende und Probezeit (' + payers.length + ')</h4>' + (payers.length ? '<ul class="abol">' + payers.map(function (p) {
        var st = p.s.once ? '✓ ' + ONCE_EUR + ' € Gründer-Preis bezahlt' : p.s.left <= 0 ? 'abgelaufen seit ' + fmt(p.s.end) : 'noch ' + p.s.left + ' T. (bis ' + fmt(p.s.end) + ')';
        return '<li class="' + (p.s.left <= 0 ? 'off' : p.s.left <= 3 ? 'due' : '') + '"><b>' + esc(p.name) + '</b> · ' + st + '<div class="meta">seit ' + fmt(p.s.start) + ' · ' + p.s.refs + ' eingeladen · bezahlt/frei bis ' + (p.a.bis ? esc(fmtIso(p.a.bis)) : '–') + (p.a.sum ? ' · ' + p.a.sum + ' € bezahlt' : '') + '</div>' +
          '<div class="acts">' + (onceMode() && !p.a.einmal ? '<button type="button" data-aboonce="' + esc(p.id) + '"><b>' + ONCE_EUR + ' € bezahlt (Gründer-Preis)</b></button>' : '') + '<button type="button" data-abopay="' + esc(p.id) + '" data-w="4">+4 Wochen (4 €)</button><button type="button" data-abopay="' + esc(p.id) + '" data-w="12">+12 Wochen (12 €)</button><button type="button" data-aboyear="' + esc(p.id) + '">Jahresabo (' + YEAR_EUR + ' €)</button><button type="button" data-abomon="' + esc(p.id) + '">1 Monat gratis</button><button type="button" data-abofree="' + esc(p.id) + '">dauerhaft frei</button></div>' + manHtml(p.id) + refSel(p.id, D.refs) + '</li>';
      }).join('') + '</ul>' : '<p class="meta">Noch niemand Neues.</p>') +
      '<details><summary><b>Kostenlos (' + free.length + ')</b> – waren vor der Idee dabei</summary><ul class="abol">' + free.map(function (f) { return '<li><b>' + esc(f.name) + '</b><div class="acts"><button type="button" data-abounfree="' + esc(f.id) + '">muss zahlen</button></div></li>'; }).join('') + '</ul></details>';
    dlg(h);
  }
  /* Rechner: Einnahmen fair aufteilen. Erst bekommt Noah die Kosten für Claude Pro zurück, der Rest wird nach Anteilen verteilt. */
  var SPLIT_DEF = { kosten: 0, zr: 'monat', p: [{ n: 'Noah – Entwicklung, zahlt Claude Pro', a: 70 }, { n: 'DerStein – nimmt das Geld an', a: 20 }, { n: 'Paul – Beta-Tester', a: 10 }] };
  var SP = null, SPD = null;
  function eur(x) { return (Math.round(x * 100) / 100).toFixed(2).replace('.', ',') + ' €'; }
  function monthsSince(since) { var a = new Date((since || '2026-12-02') + 'T00:00:00'), b = new Date(); return Math.max(1, (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() + 1); }
  function income(aboDocs, zr) {
    var now = new Date(), y = now.getFullYear(), m = now.getMonth(), sum = 0;
    Object.keys(aboDocs).forEach(function (k) { if (k.charAt(0) === '_') return; (aboDocs[k].log || []).forEach(function (l) { var e = +l.e || +l.eur || 0; if (!e) return; var d = new Date(+l.ts || 0); if (zr === 'monat' && (d.getFullYear() !== y || d.getMonth() !== m)) return; sum += e; }); });
    return sum;
  }
  /* Werbe-Prämie: 3 € bar an den, mit dessen Code jemand 10 € gezahlt hat (wird vor dem Aufteilen abgezogen) */
  var SPR = [];
  function praemien(zr) {
    var now = new Date(), y = now.getFullYear(), m = now.getMonth(), out = {}, sum = 0;
    Object.keys(SPD || {}).forEach(function (k) { if (k.charAt(0) === '_') return; (SPD[k].log || []).forEach(function (l) { if (!l.einmal) return; var d = new Date(+l.ts || 0); if (zr === 'monat' && (d.getFullYear() !== y || d.getMonth() !== m)) return;
      var r = SPR.find(function (x) { return x.id === k; }); if (!r || !r.by) return; var who = SPR.find(function (x) { return x.code === r.by; }); var wid = who ? who.id : ((cfg && cfg.frei) || []).find(function (u) { return codeOf(u) === r.by; }); if (!wid || wid === k) return;
      out[wid] = (out[wid] || 0) + REF_CASH; sum += REF_CASH; }); });
    return { sum: sum, by: out };
  }
  function splitCalc() {
    var pr = praemien(SP.zr), ein = income(SPD, SP.zr) - pr.sum, n = SP.zr === 'monat' ? 1 : monthsSince(cfg && cfg.since), kosten = Math.max(0, +SP.kosten || 0) * n;
    var zurueck = Math.min(ein, kosten), rest = Math.max(0, ein - kosten), tot = SP.p.reduce(function (s, p) { return s + Math.max(0, +p.a || 0); }, 0) || 1;
    var out = SP.p.map(function (p, i) { return { n: p.n, v: Math.floor(rest * Math.max(0, +p.a || 0) / tot * 100) / 100 + (i === 0 ? zurueck : 0) }; });
    var diff = Math.round((ein - out.reduce(function (s, o) { return s + o.v; }, 0)) * 100) / 100; out[0].v += diff; /* Rundungsrest an Noah */
    return { ein: ein, n: n, kosten: kosten, zurueck: zurueck, rest: rest, out: out, pr: pr };
  }
  /* Konto der Person verknüpfen: dann sieht sie ihren Anteil in ihrer eigenen App */
  /* Zweitkonten derselben Person (wie in der Rangliste zusammengelegt): Pneu = Paul, real Sebbo = Sebbo */
  var ALIAS = { 'u_doRkgAtyhuVgyMFyyLEESQ': 'u_33a4yEoJtCg97Ey1Oyxh1w', 'u_9R8EPRzG6HgcoJIBVZDTtQ': 'u_9gzPak0NNwMC2D5vfdNYsg' };
  function mainId(u) { return ALIAS[u] || u; }
  function allIds(u) { var m = mainId(u), out = [m]; for (var k in ALIAS) if (ALIAS[k] === m) out.push(k); return out; }
  var NAMEFIX = { 'Pneu': 'Paul', 'real Sebbo': 'Sebbo', 'Disela': 'Gisela' };
  function spSel(p, i) {
    var ids = Object.keys(names).filter(function (u) { return !ALIAS[u]; }).sort(function (a, b) { return names[a].localeCompare(names[b], 'de'); });
    return '<label class="meta" style="display:flex;align-items:center;gap:6px;margin:4px 0 2px">Konto: <select data-spu="' + i + '" style="font:inherit;min-height:34px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:inherit;max-width:60%"><option value="">– keins –</option>' + ids.map(function (u) { return '<option value="' + esc(u) + '"' + (mainId(p.u) === u ? ' selected' : '') + '>' + esc(NAMEFIX[names[u]] || names[u]) + (allIds(u).length > 1 ? ' (beide Konten)' : '') + '</option>'; }).join('') + '</select></label>';
  }
  /* Anteile in die Konten der verknüpften Personen schreiben (abo/<id> kann jede Person selbst lesen) */
  async function pushShares() {
    if (!owner) return;
    try {
      var D = await loadAll(), t = D.abo._teilen; if (!t || !Array.isArray(t.p)) return;
      var keep = SP, keepD = SPD; SPD = D.abo; SPR = D.refs;
      var base = { kosten: +t.kosten || 0, p: t.p.map(function (q) { return { n: String(q.n || ''), a: +q.a || 0, u: String(q.u || ''), aus: Array.isArray(q.aus) ? q.aus : [] }; }) };
      SP = Object.assign({}, base, { zr: 'monat' }); var rm = splitCalc();
      SP = Object.assign({}, base, { zr: 'gesamt' }); var rg = splitCalc();
      SP = keep; SPD = keepD;
      var tot = base.p.reduce(function (s0, q) { return s0 + Math.max(0, q.a); }, 0) || 1;
      for (var i = 0; i < base.p.length; i++) { var q = base.p[i]; if (!q.u) continue;
        var tgt = allIds(q.u);
        for (var j = 0; j < tgt.length; j++) {
        var r0 = await db.doc('abo/' + tgt[j]).get(), cur = r0 && r0.exists ? r0.data() || {} : {};
        await db.doc('abo/' + tgt[j]).set(Object.assign({}, cur, { anteil: { n: q.n, pct: Math.round(q.a / tot * 100), monat: Math.round(rm.out[i].v * 100) / 100, gesamt: Math.round(rg.out[i].v * 100) / 100, aus: Math.round(ausSum(q) * 100) / 100, last: ausLast(q), ts: Date.now() } })); } }
      /* nicht mehr verknüpfte Konten aufräumen */
      var linked = []; base.p.forEach(function (q) { if (q.u) linked = linked.concat(allIds(q.u)); });
      for (var k in D.abo) { if (k.charAt(0) === '_' || linked.indexOf(k) >= 0 || !D.abo[k].anteil) continue; var c2 = Object.assign({}, D.abo[k]); delete c2.anteil; await db.doc('abo/' + k).set(c2); }
    } catch (e) {}
  }
  /* Auszahlungen (DerStein hat das Geld und zahlt aus): Liste je Person, offen = Anteil insgesamt − ausgezahlt */
  function ausSum(p) { return (p.aus || []).reduce(function (s0, x) { return s0 + (+x.e || 0); }, 0); }
  function ausLast(p) { var l = (p.aus || []).slice().sort(function (a, b) { return (+b.ts || 0) - (+a.ts || 0); }); return l[0] || null; }
  function ausHtml(p, i, tot) {
    var paid = ausSum(p), last = ausLast(p), open = Math.max(0, Math.round((tot - paid) * 100) / 100);
    return '<div class="meta" style="margin-top:6px">' + (last ? 'Zuletzt ausgezahlt: <b>' + fmt(+last.ts) + new Date(+last.ts).getFullYear() + '</b> (' + eur(+last.e || 0) + ') · ' : 'Noch nichts ausgezahlt · ') + 'insgesamt ausgezahlt ' + eur(paid) + ' · <b>offen ' + eur(open) + '</b></div>' +
      '<div class="acts" style="align-items:center"><label>Auszahlung <input type="number" min="0" step="0.01" inputmode="decimal" data-ause="' + i + '" value="' + (open ? open.toFixed(2) : '') + '" style="width:5.5em;font:inherit;min-height:34px;padding:2px 6px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:inherit"> €</label><input type="date" data-ausd="' + i + '" value="' + iso(Date.now()) + '" aria-label="Datum der Auszahlung" style="font:inherit;min-height:34px;padding:2px 6px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:inherit"><button type="button" data-ausadd="' + i + '">Ausgezahlt eintragen</button>' + ((p.aus || []).length ? '<button type="button" data-ausdel="' + i + '">Letzte löschen</button>' : '') + '</div>';
  }
  function splitHtml() {
    var r = splitCalc(), keepZr = SP.zr; SP.zr = 'gesamt'; var gOut = splitCalc().out; SP.zr = keepZr;
    return '<h3>🧮 Einnahmen aufteilen</h3><p class="meta">Zuerst bekommst du die Kosten für dein Claude-Pro-Abo zurück. Was dann übrig ist, wird nach den Anteilen verteilt. Anteile und Namen kannst du ändern.</p>' +
      '<div class="row"><button type="button" class="abobtn' + (SP.zr === 'monat' ? ' main' : '') + '" data-spzr="monat">Dieser Monat</button><button type="button" class="abobtn' + (SP.zr === 'gesamt' ? ' main' : '') + '" data-spzr="gesamt">Gesamt</button></div>' +
      '<p style="margin:12px 0 4px"><label>Claude Pro pro Monat (€): <input type="number" min="0" step="0.01" inputmode="decimal" data-spk value="' + esc(SP.kosten || '') + '" placeholder="z. B. 18" style="width:6em;font:inherit;min-height:40px;padding:4px 8px;border:1.5px solid var(--line);border-radius:10px;background:var(--card);color:inherit"></label></p>' +
      (SP.kosten ? '' : '<p class="meta">Trag ein, was dich dein Abo im Monat kostet (steht in deinen Claude-Einstellungen bzw. der Abbuchung).</p>') +
      '<ul class="abol">' + SP.p.map(function (p, i) { return '<li><input type="text" data-spn="' + i + '" value="' + esc(p.n) + '" aria-label="Name" style="width:100%;box-sizing:border-box;font:inherit;font-weight:600;border:0;background:transparent;color:inherit">' + spSel(p, i) + '<div class="acts" style="align-items:center"><label>Anteil <input type="number" min="0" max="100" data-spa="' + i + '" value="' + esc(p.a) + '" style="width:4.5em;font:inherit;min-height:34px;padding:2px 6px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:inherit"> %</label><b style="margin-left:auto">' + eur(r.out[i].v) + '</b></div>' + ausHtml(p, i, gOut[i] ? gOut[i].v : 0) + '</li>'; }).join('') + '</ul>' +
      (r.pr.sum ? '<p class="meta">Werbe-Prämien bar (' + REF_CASH + ' € je geworbenem Einmalzahler), schon abgezogen: <b>' + eur(r.pr.sum) + '</b> – ' + Object.keys(r.pr.by).map(function (u) { return esc(names[u] || u.slice(2, 8)) + ' ' + eur(r.pr.by[u]); }).join(', ') + '</p>' : '') +
      '<p>Einnahmen ' + (SP.zr === 'monat' ? 'diesen Monat' : 'insgesamt') + (r.pr.sum ? ' nach Prämien' : '') + ': <b>' + eur(r.ein) + '</b><br>Kosten Claude Pro' + (r.n > 1 ? ' (' + r.n + ' Monate)' : '') + ': ' + eur(r.kosten) + ' → davon zurück an dich: <b>' + eur(r.zurueck) + '</b><br>Übrig zum Verteilen: <b>' + eur(r.rest) + '</b></p>' +
      (r.ein < r.kosten ? '<p class="meta">Die Einnahmen decken die Abo-Kosten noch nicht – deshalb geht alles an dich.</p>' : '') +
      '<p class="meta">DerStein sammelt das Geld ein und gibt es so weiter. Nur bezahlte Beträge aus der 💶-Liste zählen (gratis Monate nicht).</p>' +
      '<div class="row"><button type="button" class="abobtn main" data-spsave>Einstellungen speichern</button><span class="meta" id="spSaved" aria-live="polite"></span><button type="button" class="abobtn" data-abotop>Zurück</button></div>';
  }
  async function splitOpen() {
    dlg('<h3>🧮 Einnahmen aufteilen</h3><p class="meta">Lädt …</p>');
    try { var D = await loadAll(); SPD = D.abo; SPR = D.refs; } catch (e) { SPD = {}; }
    var s = SPD._teilen; SP = s && Array.isArray(s.p) ? { kosten: +s.kosten || 0, zr: s.zr === 'gesamt' ? 'gesamt' : 'monat', p: s.p.slice(0, 6).map(function (p) { return { n: String(p.n || ''), a: +p.a || 0, u: String(p.u || ''), aus: Array.isArray(p.aus) ? p.aus.slice(-100) : [] }; }) } : JSON.parse(JSON.stringify(SPLIT_DEF));
    splitDraw();
  }
  function splitDraw() { var a = document.activeElement, k = a && a.getAttribute && (a.getAttribute('data-spa') != null ? 'a' + a.getAttribute('data-spa') : a.getAttribute('data-spn') != null ? 'n' + a.getAttribute('data-spn') : a.hasAttribute('data-spk') ? 'k' : ''), pos = a && a.selectionStart; dlg(splitHtml()); if (k) { var el = document.querySelector(k === 'k' ? '[data-spk]' : k[0] === 'a' ? '[data-spa="' + k.slice(1) + '"]' : '[data-spn="' + k.slice(1) + '"]'); if (el) { el.focus(); try { if (pos != null && el.type === 'text') el.setSelectionRange(pos, pos); } catch (e) {} } } }
  document.addEventListener('change', function (ev) {
    var t = ev.target; if (!SP || !t.closest || !t.closest('#aboDlg')) return;
    if (t.hasAttribute('data-spk')) SP.kosten = Math.max(0, +String(t.value).replace(',', '.') || 0);
    else if (t.getAttribute('data-spa') != null) SP.p[+t.getAttribute('data-spa')].a = Math.max(0, Math.min(100, +t.value || 0));
    else if (t.getAttribute('data-spn') != null) SP.p[+t.getAttribute('data-spn')].n = String(t.value).slice(0, 60);
    else if (t.getAttribute('data-spu') != null) SP.p[+t.getAttribute('data-spu')].u = String(t.value);
    else return;
    splitDraw(); spAutoSave();
  });
  document.addEventListener('input', function (ev) {
    var t = ev.target; if (!SP || !t.closest || !t.closest('#aboDlg')) return;
    if (t.hasAttribute('data-spk')) SP.kosten = Math.max(0, +String(t.value).replace(',', '.') || 0);
    else if (t.getAttribute('data-spa') != null) SP.p[+t.getAttribute('data-spa')].a = Math.max(0, Math.min(100, +t.value || 0));
    else if (t.getAttribute('data-spn') != null) SP.p[+t.getAttribute('data-spn')].n = String(t.value).slice(0, 60);
    else return;
    spAutoSave();
  });
  /* Änderungen bei der Aufteilung sofort speichern (kein extra Knopf nötig) */
  var spT = 0;
  function spAutoSave() { clearTimeout(spT); spT = setTimeout(async function () { if (!SP || !owner) return; try { await db.doc('abo/_teilen').set({ kosten: +SP.kosten || 0, zr: SP.zr, p: SP.p, ts: Date.now() }); var m = document.getElementById('spSaved'); if (m) { m.textContent = '✓ gespeichert'; setTimeout(function () { if (m.isConnected) m.textContent = ''; }, 2000); } pushShares(); } catch (e) { toast('Speichern hat nicht geklappt.'); } }, 400); }
  /* Rückfrage ohne confirm() (das ist in der Claude-App blockiert): erster Tipp ändert den Knopf, zweiter Tipp innerhalb von 5 s führt aus */
  function sure(b, txt) { if (b.dataset.sure) return true; b.dataset.sure = '1'; b.dataset.txt = b.textContent; b.textContent = txt; b.style.borderColor = 'var(--red)'; b.style.color = 'var(--red)'; setTimeout(function () { if (b.isConnected && b.dataset.sure) { delete b.dataset.sure; b.textContent = b.dataset.txt; b.style.borderColor = ''; b.style.color = ''; } }, 5000); return false; }
  function fmtIso(s) { var p = String(s).split('-'); return p.length === 3 ? (+p[2]) + '.' + (+p[1]) + '.' + p[0] : s; }
  async function setAbo(uid, fn) { var r = await db.doc('abo/' + uid).get(), cur = r && r.exists ? r.data() || {} : {}; var n = fn(cur);
    /* alten Stand im neuen Eintrag merken, damit man ihn per Doppelklick rückgängig machen kann */
    if (Array.isArray(n.log) && n.log.length && n.log.length >= (cur.log || []).length && n.log !== cur.log) { var le = n.log[n.log.length - 1]; if (le && !le.prev && !le.undo) le.prev = { bis: cur.bis || '', sum: +cur.sum || 0, jahr: !!cur.jahr, einmal: +cur.einmal || 0 }; }
    await db.doc('abo/' + uid).set(n); pushShares(); }
  async function undoAbo(uid) {
    var r = await db.doc('abo/' + uid).get(), cur = r && r.exists ? r.data() || {} : {}, log = (cur.log || []).slice();
    for (var i = log.length - 1; i >= 0; i--) if (log[i] && log[i].prev) break;
    if (i < 0) return false;
    var e = log[i], n = Object.assign({}, cur, { bis: e.prev.bis, sum: e.prev.sum }); if (e.prev.jahr) n.jahr = true; else delete n.jahr; if (e.prev.einmal) n.einmal = e.prev.einmal; else delete n.einmal;
    log.splice(i, 1); n.log = log; await db.doc('abo/' + uid).set(n); pushShares(); return true;
  }
  /* Bezahl-Knöpfe: einfacher Klick trägt ein (nach kurzer Wartezeit), Doppelklick macht den letzten Eintrag der Person rückgängig */
  var pend = null;
  window.addEventListener('click', function (ev) {
    var t = ev.target, b = t.closest && t.closest('#aboDlg [data-abopay],#aboDlg [data-aboyear],#aboDlg [data-abomon],#aboDlg [data-aboonce]'); if (!b) return;
    if (b.dataset.go) { delete b.dataset.go; return; }
    ev.stopImmediatePropagation(); ev.preventDefault();
    var uid = b.dataset.abopay || b.dataset.aboyear || b.dataset.abomon || b.dataset.aboonce;
    if (pend && pend.uid === uid) { clearTimeout(pend.t); var hadRun = pend.ran; pend = null;
      (async function () { try { var ok = await undoAbo(uid); if (hadRun) await undoAbo(uid); toast(ok ? '↶ Rückgängig gemacht' : 'Da gibt es nichts rückgängig zu machen.'); panel(); } catch (e) { toast('Rückgängig hat nicht geklappt.'); } })();
      return; }
    var p0 = { uid: uid, ran: false };
    p0.t = setTimeout(function () { if (pend === p0) pend = null; b.dataset.go = '1'; b.click(); }, 350);
    pend = p0;
  }, true);
  async function setFree(uid, on) {
    var r = await db.doc('app/abo').get(), c = r && r.exists ? r.data() || {} : { frei: [] }, l = Array.isArray(c.frei) ? c.frei.slice() : [];
    l = l.filter(function (x) { return x !== uid; }); if (on) l.push(uid);
    c.frei = l; await db.doc('app/abo').set(c); cfg = c;
  }

  document.addEventListener('click', async function (ev) {
    var t = ev.target; if (!t.closest) return;
    if (t.closest('[data-abox]')) { closeDlg(); return; }
    if (t.closest('[data-aboreload]')) { await refresh(); paint(); return; }
    if (t.closest('[data-abotop]')) { panel(); return; }
    if (t.closest('[data-abocode]')) { dlg('<h3>Einladungscode</h3><p>Hat dich jemand eingeladen? Gib seinen Code ein, dann bekommt er ' + BONUS + ' Tage gratis.</p><input type="text" id="aboIn" maxlength="6" autocomplete="off" aria-label="Einladungscode"><p class="meta" id="aboMsg" aria-live="polite"></p><div class="row"><button type="button" class="abobtn main" data-abosend>Einlösen</button></div>'); var i = document.getElementById('aboIn'); if (i) i.focus(); return; }
    if (t.closest('[data-abosend]')) { var m = document.getElementById('aboMsg'); try { var err = await enterCode((document.getElementById('aboIn') || {}).value); if (err) { m.textContent = err; return; } closeDlg(); toast('Danke! Der Code ist eingelöst.'); paint(); } catch (e) { m.textContent = 'Das hat nicht geklappt.'; } return; }
    if (t.closest('[data-spopen]')) { splitOpen(); return; }
    if (t.closest('[data-kassetop]')) { kassePanel(); return; }
    var kp = t.closest('[data-kpay]'), kf = t.closest('[data-kfree]'), km = t.closest('[data-kman]'), ko = t.closest('[data-konce]');
    if (kp || kf || km || ko) {
      try {
        if (ko) await kasseAdd({ uid: ko.dataset.konce, t: 'einmal' });
        else if (kp) await kasseAdd({ uid: kp.dataset.kpay, w: +kp.dataset.w });
        else if (kf) await kasseAdd({ uid: kf.dataset.kfree, t: 'frei' });
        else { var inp = document.querySelector('[data-kmanm="' + km.dataset.kman + '"]'), n = Math.round(+String(inp && inp.value || '').replace(',', '.') || 0); if (!n || Math.abs(n) > 104) { toast('Bitte eine Zahl von -104 bis 104 eingeben.'); return; } await kasseAdd({ uid: km.dataset.kman, w: n }); }
        toast('Eingetragen – wird übernommen, sobald Noah die App öffnet.'); kassePanel();
      } catch (e) { toast('Das hat nicht geklappt' + (e && e.code ? ' (' + e.code + ')' : '') + '.'); }
      return;
    }
    var ma = t.closest('[data-manadd]');
    if (ma && owner) { var mi = document.querySelector('[data-manm="' + ma.dataset.manadd + '"]'), mn = Math.round(+String(mi && mi.value || '').replace(',', '.') || 0); if (!mn || Math.abs(mn) > 104) { toast('Bitte eine Zahl von -104 bis 104 eingeben.'); return; } try { await setAbo(ma.dataset.manadd, monthsFn(mn, 'Noah')); toast(mn === 52 ? 'Jahresabo eingetragen.' : mn === -52 ? 'Jahresabo abgezogen.' : (mn > 0 ? '+' : '') + mn + ' Wochen eingetragen.'); panel(); } catch (e) { toast('Das hat nicht geklappt.'); } return; }
    var aa = t.closest('[data-ausadd]'), ad = t.closest('[data-ausdel]');
    if ((aa || ad) && SP) {
      var ix = +(aa || ad).getAttribute(aa ? 'data-ausadd' : 'data-ausdel'), pp = SP.p[ix]; if (!pp) return; pp.aus = pp.aus || [];
      if (aa) { var ev0 = document.querySelector('[data-ause="' + ix + '"]'), dv = document.querySelector('[data-ausd="' + ix + '"]'), amt = Math.round((+String(ev0 && ev0.value || '').replace(',', '.') || 0) * 100) / 100; if (!(amt > 0)) { toast('Bitte einen Betrag eingeben.'); return; } var when = dv && dv.value ? new Date(dv.value + 'T12:00:00').getTime() : Date.now(); pp.aus.push({ e: amt, ts: when }); }
      else { var lst = ausLast(pp); if (!sure(ad, 'Letzte Auszahlung löschen? Nochmal tippen')) return; pp.aus = pp.aus.filter(function (x) { return x !== lst; }); }
      try { await db.doc('abo/_teilen').set({ kosten: +SP.kosten || 0, zr: SP.zr, p: SP.p, ts: Date.now() }); toast(aa ? 'Auszahlung eingetragen.' : 'Gelöscht.'); pushShares(); } catch (e) { toast('Speichern hat nicht geklappt.'); }
      splitDraw(); return;
    }
    var zb = t.closest('[data-spzr]'); if (zb && SP) { SP.zr = zb.dataset.spzr; splitDraw(); spAutoSave(); return; }
    if (t.closest('[data-spsave]') && SP) { try { await db.doc('abo/_teilen').set({ kosten: +SP.kosten || 0, zr: SP.zr, p: SP.p, ts: Date.now() }); toast('Gespeichert.'); pushShares(); } catch (e) { toast('Speichern hat nicht geklappt (' + String(e && (e.code || e.message) || '').slice(0, 60) + ').'); } return; }
    var b;
    try {
      if ((b = t.closest('[data-aboonce]'))) { await setAbo(b.dataset.aboonce, onceFn('Noah')); toast(ONCE_EUR + ' € Gründer-Preis eingetragen.'); panel(); }
      else if ((b = t.closest('[data-aboswitch]'))) { if (!sure(b, 'Wirklich auf Monatszahlung umstellen? Nochmal tippen')) return; var r1 = await db.doc('app/abo').get(), c1 = r1 && r1.exists ? r1.data() || {} : { frei: [] }; c1.modell = 'monat'; c1.switch = Date.now(); await db.doc('app/abo').set(c1); cfg = c1; toast('Umgestellt auf Monatszahlung.'); panel(); }
      else if ((b = t.closest('[data-abounswitch]'))) { if (!sure(b, 'Zurück auf Einmalzahlung? Nochmal tippen')) return; var r2 = await db.doc('app/abo').get(), c2 = r2 && r2.exists ? r2.data() || {} : { frei: [] }; c2.modell = 'einmal'; await db.doc('app/abo').set(c2); cfg = c2; toast('Zurück auf Einmalzahlung.'); panel(); }
      else if ((b = t.closest('[data-abopay]'))) { var wk = +b.dataset.w || 4; await setAbo(b.dataset.abopay, monthsFn(wk, 'Noah')); toast('Eingetragen: +' + wk + ' Wochen (' + wk * WEEK_EUR + ' €)'); panel(); }
      else if ((b = t.closest('[data-aboyear]'))) { await setAbo(b.dataset.aboyear, function (c) { var from = new Date(Math.max(Date.now(), endOf(c.bis))); from.setFullYear(from.getFullYear() + 1); return Object.assign({}, c, { bis: iso(from.getTime()), sum: (+c.sum || 0) + YEAR_EUR, jahr: true, log: (c.log || []).concat([{ jahr: 1, e: YEAR_EUR, ts: Date.now() }]).slice(-50) }); }); toast('Jahresabo eingetragen (' + YEAR_EUR + ' €).'); panel(); }
      else if ((b = t.closest('[data-abomon]'))) { await setAbo(b.dataset.abomon, function (c) { var from = Math.max(Date.now(), endOf(c.bis)); return Object.assign({}, c, { bis: iso(from + 30 * DAY), log: (c.log || []).concat([{ frei: 30, ts: Date.now() }]).slice(-50) }); }); toast('1 Monat gratis eingetragen.'); panel(); }
      else if ((b = t.closest('[data-abofree]'))) { if (!sure(b, 'Wirklich dauerhaft frei? Nochmal tippen')) return; await setFree(b.dataset.abofree, true); panel(); }
      else if ((b = t.closest('[data-abounfree]'))) { if (!sure(b, 'Wirklich? Erst ' + TRIAL + ' Tage Probezeit, dann zahlen. Nochmal tippen')) return; var u = b.dataset.abounfree; await setFree(u, false); try { await db.doc('ref/' + u).get().then(function (s) { if (!(s && s.exists)) return db.doc('abo/' + u).set({ bis: '', note: 'muss zahlen seit ' + iso(Date.now()) }); }); } catch (e) {} panel(); }
    } catch (e) { toast('Das hat nicht geklappt' + (e && (e.code || e.message) ? ' (' + String(e.code || e.message).slice(0, 80) + ')' : '') + '.'); }
  }, true);
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') closeDlg(); });

  async function refresh() {
    try { var c = await db.doc('app/abo').get(); cfg = c && c.exists ? c.data() || { frei: [] } : null; } catch (e) { cfg = null; }
    if (!cfg) return;
    try { var a = await db.doc('abo/' + me).get(); abo = a && a.exists ? a.data() || {} : null; } catch (e) { abo = null; }
    try { var r = await db.collection('ref').get(); refs = []; (r.docs || []).forEach(function (d) { var v = d.data() || {}; refs.push({ id: d.id, by: String(v.by || ''), code: String(v.code || codeOf(d.id)), start: +v.start || 0 }); if (d.id === me) ref = v; }); } catch (e) {}
  }

  (async function init() {
    try {
      if (!window.claude || typeof claude.use !== 'function') return;
      var u = await Promise.all([claude.use('db'), claude.use('user')]); if (!u[0] || !u[1]) return;
      db = u[0]; me = await u[1].id(); if (!me) { db = null; return; }
      try { owner = !!(await u[1].isOwner()); } catch (e) {}
      await refresh(); if (!cfg) return;
      if (owner) {
        var g = document.getElementById('gear');
        if (g && !document.getElementById('aboTop')) { var b = document.createElement('button'); b.type = 'button'; b.id = 'aboTop'; b.className = 'gear'; b.title = 'Zugänge und Zahlungen'; b.setAttribute('aria-label', 'Zugänge und Zahlungen'); b.setAttribute('data-abotop', ''); b.innerHTML = '<span aria-hidden="true" style="font-size:19px">💶</span>'; g.parentNode.insertBefore(b, g); }
        try { var l0 = await db.collection('lb').get(); (l0.docs || []).forEach(function (d) { var v = d.data() || {}; if (v.name) names[d.id] = String(v.name); }); } catch (e) {}
        applyKasse(); setInterval(applyKasse, 2 * 60 * 1000);
        return;
      }
      if (KASSE.indexOf(me) >= 0) {
        var g2 = document.getElementById('gear');
        if (g2 && !document.getElementById('kasseTop')) { var kb = document.createElement('button'); kb.type = 'button'; kb.id = 'kasseTop'; kb.className = 'gear'; kb.title = 'Kasse'; kb.setAttribute('aria-label', 'Kasse: Zahlungen eintragen'); kb.setAttribute('data-kassetop', ''); kb.innerHTML = '<span aria-hidden="true" style="font-size:19px">💶</span>'; g2.parentNode.insertBefore(kb, g2); }
      }
      /* Neue bekommen beim ersten Öffnen ihren Startzeitpunkt und Code */
      if (!isFree(me) && !ref) { try { await saveRef(); refs.push({ id: me, by: '', code: codeOf(me), start: ref.start }); } catch (e) {} }
      paint();
      var raf = 0; new MutationObserver(function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; if (!document.getElementById('aboBar') || !document.getElementById('aboBar').isConnected) paint(); }); }).observe(document.body, { childList: true, subtree: true });
      setInterval(async function () { await refresh(); paint(); }, 10 * 60 * 1000);
    } catch (e) {}
  })();
})();
