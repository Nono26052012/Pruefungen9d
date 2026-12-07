/* Vertretungsplan der 9d (aus dem Eltern-Portal): betroffene Stunden im Stundenplan markieren, Hinweis auf der Startseite */
(function () {
  var DATA = {}; try { DATA = JSON.parse(document.getElementById('app-data').textContent); } catch (e) {}
  var KEY = 'vertretung-v1', V = null;
  try { V = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
  if (!V && DATA.vertretung) V = DATA.vertretung;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  var WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  function niceDay(s) { var d = new Date(s + 'T12:00:00'); return WD[d.getDay()] + ', ' + d.getDate() + '.' + (d.getMonth() + 1) + '.'; }
  function prefs() { try { return JSON.parse(localStorage.getItem('klasse-prefs') || 'null') || {}; } catch (e) { return {}; } }
  var tt = DATA.timetable || {};
  /* Fachkürzel aus dem Plan (z. B. „Sm_1“) in den App-Namen übersetzen */
  function code(f) { return String(f || '').trim().split(/\s+/)[0].replace(/_\d+$/, ''); }
  function subName(f) { var k = code(f); if (k === 'Sm' || k === 'Sw') return 'Sport'; return (tt.names && tt.names[k]) || k || '?'; }
  /* Religion/Ethik: nur Zeilen für die eigene Gruppe */
  var RELK = { Eth: 'eth', E: 'eth', K: 'rk', Kr: 'rk', rk: 'rk', Ev: 'ev', ev: 'ev' };
  function mine(row) { var k = code(row.f), g = RELK[k]; if (!g) return true; var p = prefs(); return !p.rel || p.rel === g; }
  function kind(row) { var i = String(row.info || '').toLowerCase(); return /entf|fällt aus|frei/.test(i) ? 'x' : /raum/.test(i) ? 'r' : 'v'; }
  function label(row) { var k = kind(row); return k === 'x' ? 'entfällt' : k === 'r' ? 'Raum ' + (row.r || '?') : 'Vertretung' + (row.vt ? ' · ' + row.vt : '') + (row.r ? ' · ' + row.r : ''); }
  function rowsFor(date) { if (!V || !V.days) return []; var d = V.days.find(function (x) { return x.date === date; }); return d ? (d.rows || []).filter(mine) : []; }

  var css = document.createElement('style');
  css.textContent =
    '.tc.vt-x,.tc.vt-v,.tc.vt-r{position:relative;font-weight:700}' +
    '.tc.vt-x{text-decoration:line-through;text-decoration-thickness:2px;color:#e03131!important;background:rgba(224,49,49,.12)!important;border-color:#e03131!important}' +
    '.tc.vt-v{background:rgba(240,140,0,.16)!important;border-color:#f08c00!important}' +
    '.tc.vt-r{background:rgba(51,130,220,.14)!important;border-color:#3382dc!important}' +
    '.tc .vtl{display:block;font-size:10.5px;font-weight:600;line-height:1.15;text-decoration:none;opacity:.95;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.tc.vt-x .vtl{color:#e03131}.tc.vt-v .vtl{color:#c06a00}.tc.vt-r .vtl{color:#2468b8}' +
    '#vtbox{background:var(--card);border:1.5px solid #f08c00;border-radius:16px;padding:12px 16px;margin:0 0 14px}' +
    '#vtbox h2{margin:0 0 6px;font-size:18px;display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}#vtbox h2 small{font-size:12px;color:var(--soft);font-weight:500}' +
    '#vtbox .vd{font-weight:700;margin:8px 0 2px;font-size:14px;color:var(--soft)}' +
    '#vtbox .vr{display:flex;align-items:center;gap:10px;padding:6px 0;border-top:1px solid var(--line)}#vtbox .vd+.vr{border-top:0}' +
    '#vtbox .vh{min-width:46px;font-weight:700;font-variant-numeric:tabular-nums}#vtbox .vs{flex:1;font-weight:600}' +
    '#vtbox .vb{font-size:13px;font-weight:700;padding:3px 9px;border-radius:99px;white-space:nowrap}' +
    '#vtbox .vb.x{background:#e03131;color:#fff}#vtbox .vb.v{background:#f08c00;color:#1d1d21}#vtbox .vb.r{background:#3382dc;color:#fff}' +
    '#vtbox .vi{font-size:12.5px;color:var(--soft)}' +
    '#vtbox .vwarn{font-size:13.5px;line-height:1.35;background:rgba(224,49,49,.1);border-radius:10px;padding:8px 10px;margin:0 0 6px}';
  document.head.appendChild(css);

  /* Datum zu einem Wochentag in der angezeigten Woche (am Wochenende: nächste Woche) */
  function dateOfWeekday(wd) { var now = new Date(), t = now.getDay(), base = new Date(now); base.setHours(12, 0, 0, 0); var diff = (t === 0 ? 1 : t === 6 ? 2 : 1 - t); base.setDate(base.getDate() + diff); base.setDate(base.getDate() + (wd - 1)); return iso(base); }
  function markGrids() {
    document.querySelectorAll('.tt').forEach(function (grid) {
      var cells = grid.querySelectorAll('.tc[data-tday]');
      cells.forEach(function (c) {
        var r = +c.dataset.tr, d = +c.dataset.tday; if (isNaN(r)) return;
        var rows = rowsFor(dateOfWeekday(d)).filter(function (x) { return +x.h === r + 1; }), sig = rows.map(function (x) { return x.h + x.f + x.info + x.r + x.vt; }).join('|');
        if (c.dataset.vtSig === sig) return; c.dataset.vtSig = sig;
        c.classList.remove('vt-x', 'vt-v', 'vt-r'); var old = c.querySelector('.vtl'); if (old) old.remove();
        if (!rows.length) { c.removeAttribute('data-vt'); return; }
        var k = kind(rows[0]); c.classList.add('vt-' + k); c.dataset.vt = '1';
        var sp = document.createElement('span'); sp.className = 'vtl'; sp.textContent = label(rows[0]); c.appendChild(sp);
        c.title = (c.dataset.tsub || '') + ': ' + rows.map(function (x) { return (x.info || '') + (x.vt ? ', Vertretung ' + x.vt : '') + (x.r ? ', Raum ' + x.r : ''); }).join(' / ');
      });
    });
  }
  function renderBox() {
    var hero = document.getElementById('hero'); if (!hero || !hero.parentNode) return;
    var tm = new Date(); tm.setDate(tm.getDate() + 1); var tomorrow = iso(tm), today = iso(new Date()), days = (V && V.days || []).filter(function (d) { return d.date >= today; }).slice(0, 2);
    var list = days.map(function (d) { return { d: d.date, rows: rowsFor(d.date) }; }).filter(function (x) { return x.rows.length; });
    var box = document.getElementById('vtbox');
    var warn = !!(V && V.login);
    if (!list.length && !warn) { if (box) box.remove(); return; }
    var n = list.reduce(function (a, x) { return a + x.rows.length; }, 0);
    var h = (warn ? '<div class="vwarn">⚠️ <b>Vertretungsplan gerade nicht aktuell</b> – das Eltern-Portal hat die App abgemeldet' + (V.geprueft ? ' (geprüft ' + esc(V.geprueft) + ')' : '') + '. Bitte selbst im Eltern-Portal nachschauen. Noah muss sich im eingebauten Browser der Claude-App neu anmelden.</div>' : '') + (!list.length ? '' : '<h2>🔁 Vertretungen <small>' + n + (n === 1 ? ' Änderung' : ' Änderungen') + (V.stand ? ' · Stand ' + esc(V.stand) : '') + '</small></h2>' +
      list.map(function (x) {
        return '<div class="vd">' + (x.d === today ? 'Heute, ' : x.d === tomorrow ? 'Morgen, ' : '') + niceDay(x.d) + '</div>' +
          x.rows.map(function (r) { var k = kind(r); return '<div class="vr"><span class="vh">' + esc(r.h) + '. Std.</span><span class="vs">' + esc(subName(r.f)) + '<br><span class="vi">' + esc(r.info || '') + (r.vt ? ' · Lehrkraft ' + esc(r.vt) : '') + (r.r ? ' · Raum ' + esc(r.r) : '') + '</span></span><span class="vb ' + k + '">' + esc(label(r)) + '</span></div>'; }).join('');
      }).join('') + '');
    if (!box) { box = document.createElement('div'); box.id = 'vtbox'; }
    if (box.nextSibling !== hero) hero.parentNode.insertBefore(box, hero);
    if (box.dataset.h !== h) { box.dataset.h = h; box.innerHTML = h; }
  }
  function paint() { try { markGrids(); renderBox(); } catch (e) {} }
  function setV(v) { if (!v || !Array.isArray(v.days)) return; V = v; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} document.querySelectorAll('.tc[data-vt-sig]').forEach(function (c) { delete c.dataset.vtSig; }); paint(); }
  async function fetchV() {
    try {
      if (!window.claude || typeof claude.use !== 'function') return;
      var db = await claude.use('db'); if (!db) return;
      var d = await db.doc('app/vertretung').get(); if (d && typeof d.data === 'function') d = d.data();
      if (d && Array.isArray(d.days)) setV(d);
    } catch (e) {}
  }
  if (DATA.vertretung && (!V || (DATA.vertretung.ts || 0) > (V.ts || 0))) setV(DATA.vertretung);
  fetchV(); setInterval(fetchV, 5 * 60 * 1000);
  var q = 0; new MutationObserver(function () { if (q) return; q = requestAnimationFrame(function () { q = 0; paint(); }); }).observe(document.body, { childList: true, subtree: true });
  paint();
  window.VT = { get: function () { return V; }, set: setV };
})();
