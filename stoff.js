/* Stoff einreichen: Wer Stoff zu einer Prüfung hat (Übersicht abgetippt oder Fotos von Heft/Arbeitsblatt), schickt ihn hier ein.
   Gespeichert in db: stoff/<id> (Liste der eigenen Einreichungen) und stoff/<id>/p/<foto> (die Bilder).
   Lesen können das nur der Besitzer und Bearbeiter; die tägliche Aktualisierung baut daraus Lerneinheiten und Quiz. */
(function () {
  'use strict';
  var MAX_OWN = 15, MAX_PH = 8, BIG = 190000;
  var db = null, me = '', mine = { l: [] }, ready = false;
  var TYPES = ['Schulaufgabe', 'Kleiner Leistungsnachweis', 'Stegreifaufgabe', 'Kurzarbeit', 'Test'];
  var SUBJ = ['Deutsch', 'Mathematik', 'Englisch', 'Latein', 'Französisch', 'Physik', 'Chemie', 'Biologie', 'Geschichte', 'Geographie', 'Wirtschaft und Recht', 'Informatik', 'Musik', 'Kunst', 'Sport', 'Ethik', 'Evang. Religionslehre', 'Kath. Religionslehre'];

  var css = document.createElement('style');
  css.textContent =
    '.stfbar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;margin:0 0 12px;padding:10px 12px;border:1.5px dashed var(--line);border-radius:14px;background:var(--card)}.stfbar p{margin:0;flex:1 1 220px;font-size:14px}' +
    '.stfgo{font:inherit;font-size:14px;font-weight:600;min-height:40px;padding:6px 12px;border-radius:10px;border:1.5px solid var(--blue);background:transparent;color:var(--blue);cursor:pointer}.stfgo:focus-visible{outline:3px solid var(--red);outline-offset:2px}' +
    '#stfDlg{position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center}' +
    '#stfDlg .sh{background:var(--bg);color:var(--ink);width:min(640px,100%);max-height:92vh;overflow:auto;border-radius:18px 18px 0 0;padding:16px 16px calc(18px + env(safe-area-inset-bottom));box-sizing:border-box}' +
    '@media(min-width:700px){#stfDlg{align-items:center}#stfDlg .sh{border-radius:18px}}' +
    '#stfDlg .tp{display:flex;align-items:center;gap:8px}#stfDlg .tp h3{flex:1;margin:0}#stfDlg .x{all:unset;cursor:pointer;font-size:26px;padding:2px 10px}' +
    '#stfDlg label.f{display:block;font-size:14px;font-weight:600;margin:14px 0 6px}#stfDlg select,#stfDlg input[type=date],#stfDlg input[type=text],#stfDlg textarea{width:100%;box-sizing:border-box;font:inherit;min-height:44px;padding:8px 10px;border:1.5px solid var(--line);border-radius:12px;background:var(--card);color:inherit}' +
    '#stfDlg .two{display:grid;grid-template-columns:1fr 1fr;gap:10px}#stfDlg .hint{font-size:13px;opacity:.8;margin:6px 0 0}' +
    '#stfDlg .phs{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}#stfDlg .ph{position:relative;width:72px;height:72px;border-radius:10px;background:var(--card) center/cover no-repeat;border:1px solid var(--line)}#stfDlg .ph button{all:unset;cursor:pointer;position:absolute;top:-8px;right:-8px;width:24px;height:24px;border-radius:50%;background:var(--ink);color:var(--bg);display:grid;place-content:center;font-size:15px}' +
    '#stfDlg .add{font:inherit;min-height:72px;width:72px;border-radius:10px;border:1.5px dashed var(--blue);background:transparent;color:var(--blue);cursor:pointer;font-size:13px}' +
    '#stfDlg .send{font:inherit;font-weight:700;min-height:48px;width:100%;margin-top:16px;border:0;border-radius:12px;background:var(--blue);color:#fff;cursor:pointer}#stfDlg .send[disabled]{opacity:.6}' +
    '#stfDlg .ml{list-style:none;padding:0;margin:8px 0 0;display:grid;gap:8px}#stfDlg .ml li{border:1px solid var(--line);border-radius:12px;padding:8px 12px;background:var(--card);font-size:14px}#stfDlg .ml .st{font-weight:600}#stfDlg .ml button{font:inherit;font-size:13px;margin-left:8px;border:0;background:none;color:var(--red);cursor:pointer;text-decoration:underline}';
  document.head.appendChild(css);

  var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = true; inp.hidden = true; document.body.appendChild(inp);

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(t) { var d = document.createElement('div'); d.textContent = t; d.style.cssText = 'position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);background:var(--ink);color:var(--bg);padding:10px 16px;border-radius:12px;z-index:95;font-size:15px;max-width:90vw;text-align:center'; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 3500); }
  function prefs() { try { return JSON.parse(localStorage.getItem('klasse-prefs') || 'null') || {}; } catch (e) { return {}; } }
  function myKl() { return prefs().kl || '9d'; }
  function myName() { try { var p = JSON.parse(localStorage.getItem('klasse-pts')) || {}; return String(p.name || '').slice(0, 20); } catch (e) { return ''; } }
  function today() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function fmtD(s) { var p = String(s || '').split('-'); return p.length === 3 ? (+p[2]) + '.' + (+p[1]) + '.' : ''; }
  var EX = null;
  function exams() { if (EX) return EX; try { EX = (JSON.parse(document.getElementById('app-data').textContent).exams || []); } catch (e) { EX = []; } return EX; }
  /* Prüfungen, die zu meiner Klasse passen (wie in der App) */
  function myExams() {
    var p = prefs(), kl = myKl(), other = kl !== '9d', t = today();
    return exams().filter(function (e) {
      if (!e || e.date < t) return false;
      if (other) return e.kl ? e.kl === kl && (!e.group || e.group === p.rel) : (!!e.group && (e.group === 'eth' || e.group === 'ev') && e.group === p.rel);
      return (!e.kl || e.kl === '9d') && (!e.group || e.group === p.rel);
    }).sort(function (a, b) { return a.date.localeCompare(b.date); });
  }

  /* Bilder verkleinern (wie bei den Hausaufgaben-Fotos) */
  function loadImg(file) { return new Promise(function (res, rej) { var u = URL.createObjectURL(file), im = new Image(); im.onload = function () { res(im); setTimeout(function () { URL.revokeObjectURL(u); }, 1000); }; im.onerror = function () { URL.revokeObjectURL(u); rej(new Error('img')); }; im.src = u; }); }
  function shrink(im, max, q) { var w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, f = Math.min(1, max / Math.max(w, h)); var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * f)); c.height = Math.max(1, Math.round(h * f)); var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q); }
  function bigOf(im) { var tr = [[1800, .75], [1600, .7], [1400, .65], [1200, .6], [1000, .55], [850, .5]]; for (var i = 0; i < tr.length; i++) { var u = shrink(im, tr[i][0], tr[i][1]); if (u.length <= BIG) return u; } return null; }

  /* Leiste im Kalender und Knopf in jeder Prüfung */
  function paint() {
    var cal = document.getElementById('calInline');
    if (cal && !document.getElementById('stfBar')) {
      var b = document.createElement('div'); b.id = 'stfBar'; b.className = 'stfbar';
      b.innerHTML = '<p><b>Stoff fehlt?</b> Tipp die Übersicht ab oder fotografier Heft und Arbeitsblätter. Daraus werden Lerneinheiten und Quiz für alle.</p><button type="button" class="stfgo" data-stf="">📥 Stoff einreichen</button>';
      cal.parentNode.insertBefore(b, cal);
    }
    document.querySelectorAll('.exam[data-exid] > .body').forEach(function (bd) {
      if (bd.querySelector(':scope > .stfrow')) return;
      var ex = bd.parentNode.dataset.exid, e = exams().find(function (x) { return x.id === ex; });
      if (!e || e.date < today()) return;
      var r = document.createElement('div'); r.className = 'stfrow'; r.style.margin = '10px 0 4px';
      r.innerHTML = '<button type="button" class="stfgo" data-stf="' + esc(ex) + '">📥 Stoff zu dieser Prüfung einreichen</button>';
      bd.appendChild(r);
    });
  }
  var raf = 0;
  new MutationObserver(function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; paint(); }); }).observe(document.body, { childList: true, subtree: true });

  var dlg = null, ph = [], sending = false;
  function close() { if (dlg) { dlg.remove(); dlg = null; ph = []; } }
  function stName(s) { return s === 'drin' ? '✓ eingebaut' : s === 'nein' ? '✕ nicht verwendet' : '⏳ wartet auf die nächste Aktualisierung'; }
  function listHtml() {
    var l = (mine.l || []).slice().reverse();
    if (!l.length) return '';
    return '<h3 style="margin:22px 0 0;font-size:16px">Deine Einreichungen</h3><ul class="ml">' + l.map(function (x) {
      return '<li><div><b>' + esc(x.s) + '</b> · ' + esc(x.typ || '') + (x.date ? ' am ' + fmtD(x.date) : '') + ' · ' + (x.ph ? x.ph.length : 0) + ' Foto(s)</div><div class="st">' + stName(x.st) + (x.st === 'nein' && x.r ? ': ' + esc(x.r) : '') + (x.st !== 'drin' ? '<button type="button" data-stfdel="' + esc(x.id) + '">zurückziehen</button>' : '') + '</div></li>';
    }).join('') + '</ul>';
  }
  function open(exId) {
    close();
    if (!db || !me) { toast('Stoff einreichen geht nur in der Claude-App mit Anmeldung.'); return; }
    var ex = myExams();
    dlg = document.createElement('div'); dlg.id = 'stfDlg'; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-label', 'Stoff einreichen');
    dlg.innerHTML = '<div class="sh"><div class="tp"><h3>📥 Stoff einreichen</h3><button type="button" class="x" data-stfx aria-label="Schließen">×</button></div>' +
      '<p class="hint" style="margin-top:4px">Klasse ' + esc(myKl()) + '. Nur eigene Mitschriften, Hefteinträge, Arbeitsblätter oder die Stoffübersicht der Lehrkraft – keine Schulbuchseiten. Lesen können das nur die Betreiber der App; die Lerneinheiten entstehen bei der nächsten Aktualisierung (Mo–Fr mittags) nur aus dem, was du schickst.</p>' +
      '<label class="f" for="stfEx">Zu welcher Prüfung?</label><select id="stfEx">' + ex.map(function (e) { return '<option value="' + esc(e.id) + '"' + (e.id === exId ? ' selected' : '') + '>' + esc(e.subject) + ' · ' + esc(e.type) + ' · ' + fmtD(e.date) + '</option>'; }).join('') + '<option value=""' + (!exId && !ex.length ? ' selected' : '') + '>Andere Prüfung (steht noch nicht in der App)</option></select>' +
      '<div id="stfNew"><div class="two"><div><label class="f" for="stfS">Fach</label><select id="stfS">' + SUBJ.map(function (s) { return '<option>' + esc(s) + '</option>'; }).join('') + '</select></div><div><label class="f" for="stfD">Datum</label><input type="date" id="stfD" min="' + today() + '"></div></div>' +
      '<label class="f" for="stfT">Art</label><select id="stfT">' + TYPES.map(function (s) { return '<option>' + esc(s) + '</option>'; }).join('') + '</select></div>' +
      '<label class="f" for="stfTx">Stoff (abtippen oder Stichpunkte)</label><textarea id="stfTx" rows="6" maxlength="6000" placeholder="z. B. Themen laut Übersicht, Merksätze, Vokabeln …"></textarea>' +
      '<label class="f">Fotos <small style="font-weight:400">(bis zu ' + MAX_PH + ')</small></label><div class="phs" id="stfPh"></div>' +
      '<button type="button" class="send" data-stfsend>Abschicken</button><p class="hint" id="stfMsg" aria-live="polite"></p>' + listHtml() + '</div>';
    document.body.appendChild(dlg);
    syncNew(); drawPh();
    var s = dlg.querySelector('#stfEx'); if (s) s.focus();
  }
  function syncNew() { if (!dlg) return; var v = dlg.querySelector('#stfEx').value; dlg.querySelector('#stfNew').hidden = !!v; }
  function drawPh() {
    if (!dlg) return; var el = dlg.querySelector('#stfPh');
    el.innerHTML = ph.map(function (p, i) { return '<div class="ph" style="background-image:url(' + p + ')"><button type="button" data-stfrm="' + i + '" aria-label="Foto ' + (i + 1) + ' entfernen">×</button></div>'; }).join('') + (ph.length < MAX_PH ? '<button type="button" class="add" data-stfadd>📷 Foto</button>' : '');
  }
  inp.addEventListener('change', async function () {
    var fs = Array.prototype.slice.call(inp.files || []); inp.value = '';
    for (var i = 0; i < fs.length && ph.length < MAX_PH; i++) {
      try { if (!/^image\//.test(fs[i].type || '') && !/\.(jpe?g|png|webp|heic|gif)$/i.test(fs[i].name || '')) continue; var u = bigOf(await loadImg(fs[i])); if (u) ph.push(u); else toast('Ein Foto ist zu groß.'); } catch (e) { toast('Ein Foto konnte nicht gelesen werden.'); }
    }
    drawPh();
  });

  async function send() {
    if (sending || !dlg) return;
    var msg = dlg.querySelector('#stfMsg'), exId = dlg.querySelector('#stfEx').value, tx = dlg.querySelector('#stfTx').value.trim();
    var e = exId ? exams().find(function (x) { return x.id === exId; }) : null;
    var item = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), kl: myKl(), ex: exId || '', t: tx.slice(0, 6000), ts: Date.now(), st: 'neu', ph: [] };
    if (e) { item.s = e.subject; item.typ = e.type; item.date = e.date; }
    else {
      item.s = dlg.querySelector('#stfS').value; item.typ = dlg.querySelector('#stfT').value; item.date = dlg.querySelector('#stfD').value;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(item.date)) { msg.textContent = 'Bitte das Datum der Prüfung angeben.'; return; }
    }
    if (tx.length < 20 && !ph.length) { msg.textContent = 'Bitte etwas mehr Stoff abtippen oder mindestens ein Foto hinzufügen.'; return; }
    sending = true; var b = dlg.querySelector('[data-stfsend]'); b.disabled = true; msg.textContent = 'Wird geschickt …';
    try {
      for (var i = 0; i < ph.length; i++) {
        var pid = item.id + i;
        await db.doc('stoff/' + me + '/p/' + pid).set({ img: ph[i], ts: item.ts });
        item.ph.push(pid);
        msg.textContent = 'Wird geschickt … (Foto ' + (i + 1) + '/' + ph.length + ')';
      }
      var l = (mine.l || []).concat([item]), drop = [];
      while (l.length > MAX_OWN) drop.push(l.shift());
      var nd = { n: myName(), kl: myKl(), l: l, ts: Date.now() };
      await db.doc('stoff/' + me).set(nd); mine = nd;
      drop.forEach(function (x) { (x.ph || []).forEach(function (p) { db.doc('stoff/' + me + '/p/' + p).delete().catch(function () {}); }); });
      close(); toast('Danke! Dein Stoff ist angekommen und wird bei der nächsten Aktualisierung eingebaut.');
    } catch (err) {
      msg.textContent = 'Das hat nicht geklappt' + (err && err.code ? ' (' + err.code + ')' : '') + '. Versuch es noch einmal.'; b.disabled = false;
    } finally { sending = false; }
  }
  async function del(id) {
    var x = (mine.l || []).find(function (y) { return y.id === id; }); if (!x) return;
    if (!confirm('Diese Einreichung zurückziehen?')) return;
    try {
      var nd = { n: mine.n || myName(), kl: myKl(), l: mine.l.filter(function (y) { return y.id !== id; }), ts: Date.now() };
      await db.doc('stoff/' + me).set(nd); mine = nd;
      (x.ph || []).forEach(function (p) { db.doc('stoff/' + me + '/p/' + p).delete().catch(function () {}); });
      var ex = dlg && dlg.querySelector('#stfEx'); open(ex ? ex.value : '');
      toast('Zurückgezogen.');
    } catch (e) { toast('Das hat nicht geklappt.'); }
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target; if (!t.closest) return;
    var go = t.closest('[data-stf]'); if (go) { ev.preventDefault(); ev.stopPropagation(); open(go.dataset.stf); return; }
    if (!dlg || !dlg.contains(t)) return;
    if (t === dlg || t.closest('[data-stfx]')) return close();
    if (t.closest('[data-stfadd]')) return inp.click();
    var rm = t.closest('[data-stfrm]'); if (rm) { ph.splice(+rm.dataset.stfrm, 1); drawPh(); return; }
    if (t.closest('[data-stfsend]')) return send();
    var d = t.closest('[data-stfdel]'); if (d) return del(d.dataset.stfdel);
  }, true);
  document.addEventListener('change', function (ev) { if (dlg && ev.target && ev.target.id === 'stfEx') syncNew(); });
  document.addEventListener('keydown', function (ev) { if (dlg && ev.key === 'Escape') close(); });

  (async function init() {
    try {
      if (!window.claude || typeof claude.use !== 'function') return;
      var r = await Promise.all([claude.use('db'), claude.use('user')]); if (!r[0] || !r[1]) return;
      db = r[0]; me = await r[1].id(); if (!me) { db = null; return; }
      try { var s = await db.doc('stoff/' + me).get(); if (s && s.exists) { var d = s.data() || {}; mine = { n: d.n || '', kl: d.kl || '', l: Array.isArray(d.l) ? d.l : [] }; } } catch (e) {}
      ready = true;
    } catch (e) { db = null; }
  })();
})();
