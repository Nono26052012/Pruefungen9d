/* Umzug: eigene Daten aus der Claude-Version in die Web-Version mitnehmen.
   Claude-Version: Einstellungen → „In die Web-Version umziehen“ erzeugt einen Umzugs-Code.
   Web-Version: Einstellungen → „Daten aus der Claude-Version holen“ übernimmt ihn (überschreibt den Web-Stand).
   Übernommen werden Fortschritt (Noten, Lernstand, Hausaufgaben, Einstellungen, Punkte), der Ranglisten-Eintrag und die Wiederholungs-Markierungen.
   Abo/Bezahlung und Meldungen werden bewusst nicht übernommen. */
(function () {
  var KEYS = ["klasse-done", "klasse-sched", "klasse-best", "klasse-boxes", "klasse-prefs", "theme-v1", "noten-v1", "tests-v1", "pt-stats", "klasse-pts", "lern-zeit-v1", "schach-gh", "hausi-v1", "tut-v1", "latd-v1", "latd-pos", "hw-zeit-v1", "latex-v1", "voc-kurve-v1"];
  var DOC = 'fortschritt-9d', PRE = 'P9D-UMZUG-1:', PRE2 = 'P9D-UMZUG-2:';
  var isWeb = function () { return !!(window.claude && window.claude.web); };
  var lsGet = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var lsPut = function (k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch (e) { return false; } };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  async function api() {
    if (!window.claude || typeof claude.use !== 'function') throw new Error('Kein Konto verfügbar.');
    var db = await claude.use('db'), user = await claude.use('user'), id = user && await user.id();
    if (!db || !id) throw new Error('Du bist nicht angemeldet.');
    return { db: db, id: id };
  }
  async function rd(db, path) {
    var r = await db.doc(path).get();
    if (r && typeof r.data === 'function') { if (r.exists === false) return null; r = r.data(); }
    if (r && r.data && typeof r.data === 'object' && !Array.isArray(r.data) && (r.data.vals || r.id)) r = r.data;
    return r && typeof r === 'object' ? r : null;
  }

  /* Text <-> Code (gzip + Base64, falls der Browser das kann) */
  function b64(bytes) { var s = ''; for (var i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); }
  function unb64(t) { var s = atob(t); var u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  /* Neuer Code (Version 2): Base32 – Groß-/Kleinschreibung ist egal, verwechselbare Zeichen (O/0, I/L/1) werden erkannt */
  var B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  function b32(bytes) { var out = '', v = 0, n = 0; for (var i = 0; i < bytes.length; i++) { v = (v << 8) | bytes[i]; n += 8; while (n >= 5) { out += B32[(v >>> (n - 5)) & 31]; n -= 5; } v &= 255; } if (n > 0) out += B32[(v << (5 - n)) & 31]; return out; }
  function unb32(t) { t = t.toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, ''); var out = [], v = 0, n = 0; for (var i = 0; i < t.length; i++) { var x = B32.indexOf(t[i]); if (x < 0) throw new Error('Der Code ist beschädigt.'); v = ((v << 5) | x) & 0xffff; n += 5; if (n >= 8) { out.push((v >>> (n - 8)) & 255); n -= 8; } } return new Uint8Array(out); }
  var J = function (v) { try { return typeof v === 'string' ? JSON.parse(v) : null; } catch (e) { return null; } };
  /* Punkte: nie den kleineren Stand nehmen (jedes Feld einzeln das Maximum) */
  function mergePts(list) { var best = null; list.forEach(function (o) { if (o && typeof o === 'object' && (!best || (+o.total || 0) > (+best.total || 0))) best = o; }); if (!best) return null; var m = {}; for (var k in best) m[k] = best[k]; ['ytot', 'total', 'lv'].forEach(function (f) { list.forEach(function (o) { if (o && +o[f] > (+m[f] || 0)) m[f] = +o[f]; }); }); return m; }
  /* Lernzeit (daraus kommt die Serie): pro Tag das Maximum */
  function mergeZeit(list) { var m = null; list.forEach(function (o) { if (!o || typeof o !== 'object') return; if (!m) { m = {}; for (var k in o) m[k] = o[k]; m.d = {}; } var d = o.d || {}; for (var day in d) if ((+d[day] || 0) > (+m.d[day] || 0)) m.d[day] = +d[day]; }); return m; }
  async function pipe(bytes, stream) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer()); }
  async function pack(obj) {
    var raw = new TextEncoder().encode(JSON.stringify(obj));
    if (typeof CompressionStream === 'function') { try { return PRE2 + 'Z' + b32(await pipe(raw, new CompressionStream('gzip'))); } catch (e) {} }
    return PRE2 + 'P' + b32(raw);
  }
  async function unpack(text) {
    /* Anfang „P9D-UMZUG-…:“ egal ob groß/klein, mit Tippfehlern bei Zahl oder Doppelpunkt */
    var t = String(text || '').replace(/\s+/g, ''), m = /p9d-?umzug-?\d*:*/i.exec(t);
    if (!m) throw new Error('Das ist kein Umzugs-Code. Er beginnt mit „' + PRE2 + '“.');
    var rest = t.slice(m.index + m[0].length), tries = [];
    if (/^[zp][0-9a-z]+$/i.test(rest)) tries.push(['b32', rest]);
    tries.push(['b64', rest]);
    var last = null;
    for (var q = 0; q < tries.length; q++) {
      try { return await decode(tries[q][0], tries[q][1]); } catch (e) { last = e; }
    }
    throw (last && /Browser/.test(last.message || '') ? last : new Error('Der Code ist beschädigt. Kopiere ihn bitte nochmal ganz.'));
  }
  async function decode(how, rest) {
    var kind = rest.charAt(0).toLowerCase(), bytes = how === 'b32' ? unb32(rest.slice(1)) : unb64(rest.slice(1));
    if (kind === 'z') { if (typeof DecompressionStream !== 'function') throw new Error('Dieser Browser kann den Code nicht lesen. Nimm einen aktuellen Browser.'); bytes = await pipe(bytes, new DecompressionStream('gzip')); }
    else if (kind !== 'p') throw new Error('Der Code ist beschädigt.');
    var o = JSON.parse(new TextDecoder().decode(bytes));
    if (!o || o.v !== 1 || !o.vals || typeof o.vals !== 'object') throw new Error('Der Code ist beschädigt.');
    return o;
  }

  /* Claude-Version: Code erzeugen */
  async function makeCode() {
    var a = await api(), vals = {}, remote = null;
    try { remote = await rd(a.db, 'data/users/' + a.id + '/' + DOC); } catch (e) {}
    var rv = remote && remote.vals && typeof remote.vals === 'object' ? remote.vals : {};
    Object.keys(rv).concat(KEYS).forEach(function (k) { var v = lsGet(k); if (v == null) v = rv[k]; if (typeof v === 'string') vals[k] = v; });
    var lb = null, ex = null;
    try { lb = await rd(a.db, 'lb/' + a.id); } catch (e) {}
    try { ex = await rd(a.db, 'ex/' + a.id); } catch (e) {}
    /* Punkte und Lernzeit aus diesem Gerät, dem Konto und der Rangliste zusammenführen – sonst fehlt, was auf anderen Geräten gesammelt wurde */
    var pts = mergePts([J(lsGet('klasse-pts')), J(rv['klasse-pts']), lb && { total: +lb.total || 0, ytot: +lb.ytot || 0 }]);
    if (pts) vals['klasse-pts'] = JSON.stringify(pts);
    var zt = mergeZeit([J(lsGet('lern-zeit-v1')), J(rv['lern-zeit-v1'])]);
    if (zt) vals['lern-zeit-v1'] = JSON.stringify(zt);
    var name = lb && lb.name ? String(lb.name) : '';
    return { code: await pack({ v: 1, at: Date.now(), name: name, cuid: a.id, vals: vals, lb: lb, ex: ex }), name: name, n: Object.keys(vals).length };
  }

  /* Web-Version: Code übernehmen */
  async function useCode(o) {
    var a = await api(), ts = Date.now();
    /* was in der Web-Version schon gesammelt wurde, nicht verlieren */
    var pts = mergePts([J(o.vals['klasse-pts']), J(lsGet('klasse-pts'))]); if (pts) o.vals['klasse-pts'] = JSON.stringify(pts);
    var zt = mergeZeit([J(o.vals['lern-zeit-v1']), J(lsGet('lern-zeit-v1'))]); if (zt) o.vals['lern-zeit-v1'] = JSON.stringify(zt);
    if (o.lb && pts && 'total' in o.lb) { o.lb.total = Math.max(+o.lb.total || 0, +pts.total || 0); }
    if (typeof o.cuid === 'string') lsPut('claude-uid', o.cuid);
    var p = a.db.collection('data/users/' + a.id).doc(DOC);
    await p.set({ ts: ts, vals: o.vals });
    if (o.lb && typeof o.lb === 'object') await a.db.doc('lb/' + a.id).set(o.lb);
    if (o.ex && typeof o.ex === 'object') await a.db.doc('ex/' + a.id).set(o.ex);
    var ok = true;
    KEYS.concat(Object.keys(o.vals)).forEach(function (k) { var v = o.vals[k]; ok = lsPut(k, typeof v === 'string' ? v : null) && ok; });
    ok = lsPut('sync-ts', String(ts)) && ok;
    return ok;
  }

  /* Fenster */
  var box = null;
  function css() {
    if (document.getElementById('umzugCss')) return;
    var st = document.createElement('style'); st.id = 'umzugCss';
    st.textContent = '#umzug{position:fixed;inset:0;z-index:400;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center;padding:12px}' +
      '@media(min-width:640px){#umzug{align-items:center}}' +
      '#umzug .uz{background:var(--card,#fff);color:inherit;border:1px solid var(--line,#ccc);border-radius:16px;max-width:520px;width:100%;max-height:90vh;overflow:auto;padding:16px 16px 12px;box-shadow:0 10px 40px rgba(0,0,0,.3)}' +
      '#umzug h3{margin:0 0 8px;font-size:1.15em}#umzug p{margin:8px 0;line-height:1.45}#umzug .soft{color:var(--soft,#777);font-size:.92em}' +
      '#umzug textarea{width:100%;box-sizing:border-box;min-height:120px;font:12px/1.3 ui-monospace,monospace;border:1px solid var(--line,#ccc);border-radius:10px;padding:8px;background:transparent;color:inherit;resize:vertical;word-break:break-all}' +
      '#umzug .row{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}#umzug button{font:inherit;padding:9px 14px;border-radius:10px;border:1px solid var(--line,#ccc);background:transparent;color:inherit;cursor:pointer}' +
      '#umzug button.main{background:var(--blue,#2563eb);border-color:var(--blue,#2563eb);color:#fff;font-weight:600}#umzug button.warn{background:#c0392b;border-color:#c0392b;color:#fff;font-weight:600}' +
      '#umzug .msg{min-height:1.3em;font-weight:600}';
    document.head.appendChild(st);
  }
  function show(html) {
    css(); if (!box) { box = document.createElement('div'); box.id = 'umzug'; box.addEventListener('click', function (e) { if (e.target === box || e.target.closest('[data-uzclose]')) hide(); }); }
    box.innerHTML = '<div class="uz" role="dialog" aria-modal="true">' + html + '</div>'; document.body.appendChild(box);
  }
  function hide() { if (box && box.parentNode) box.parentNode.removeChild(box); }
  function msg(t) { var m = box && box.querySelector('.msg'); if (m) m.textContent = t || ''; }

  async function openExport() {
    show('<h3>📤 In die Web-Version umziehen</h3><p class="msg">Umzugs-Code wird erstellt …</p>');
    try {
      var r = await makeCode();
      show('<h3>📤 In die Web-Version umziehen</h3>' +
        '<p>Das ist dein <b>Umzugs-Code</b>' + (r.name ? ' für <b>' + esc(r.name) + '</b>' : '') + '. Er enthält deine Noten, deinen Lernstand, deine Hausaufgaben, deine Einstellungen und deine Punkte.</p>' +
        '<textarea readonly id="uzCode">' + esc(r.code) + '</textarea>' +
        '<div class="row"><button class="main" type="button" id="uzCopy">Code kopieren</button><button type="button" data-uzclose>Schließen</button></div><p class="msg" aria-live="polite"></p>' +
        '<p class="soft"><b>So geht es weiter:</b> Öffne die Web-Version, melde dich an, geh auf ⚙️ Einstellungen → „📥 Daten aus der Claude-Version holen“ und füge den Code dort ein. Danach laufen beide Versionen getrennt weiter.</p>' +
        '<p class="soft">Gib den Code niemandem: Wer ihn hat, sieht deine Noten.</p>');
      var ta = box.querySelector('#uzCode');
      box.querySelector('#uzCopy').onclick = async function () {
        ta.focus(); ta.select(); try { ta.setSelectionRange(0, ta.value.length); } catch (e) {}
        var ok = false; try { await navigator.clipboard.writeText(ta.value); ok = true; } catch (e) { try { ok = document.execCommand('copy'); } catch (e2) {} }
        msg(ok ? '✓ Kopiert.' : 'Kopieren ging nicht automatisch – der Code ist markiert, kopiere ihn von Hand.');
      };
    } catch (e) { show('<h3>📤 In die Web-Version umziehen</h3><p class="msg">Das hat nicht geklappt: ' + esc(e && e.message || e) + '</p><div class="row"><button type="button" data-uzclose>Schließen</button></div>'); }
  }

  function openImport() {
    show('<h3>📥 Daten aus der Claude-Version holen</h3>' +
      '<p>In der Claude-Version: ⚙️ Einstellungen → „📤 In die Web-Version umziehen“ → <b>Code kopieren</b>. Dann hier einfügen:</p>' +
      '<textarea id="uzIn" placeholder="' + PRE + '…" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>' +
      '<p class="soft"><b>Achtung:</b> Dein bisheriger Stand in der Web-Version (Noten, Lernstand, Hausaufgaben, Einstellungen, Punkte) wird durch den aus der Claude-Version <b>ersetzt</b>.</p>' +
      '<div class="row"><button class="main" type="button" id="uzGo">Übernehmen</button><button type="button" data-uzclose>Abbrechen</button></div><p class="msg" aria-live="polite"></p>');
    var go = box.querySelector('#uzGo'), data = null;
    go.onclick = async function () {
      try {
        if (!data) {
          msg('Prüfe den Code …'); data = await unpack(box.querySelector('#uzIn').value);
          var when = data.at ? new Date(data.at).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) : '';
          msg('Code von ' + (data.name || 'deinem Claude-Konto') + (when ? ' (' + when + ')' : '') + '. Wirklich ersetzen? Nochmal tippen.');
          go.textContent = 'Ja, ersetzen'; go.className = 'warn'; return;
        }
        go.disabled = true; msg('Übernehme …');
        var ok = await useCode(data);
        msg(ok ? '✓ Fertig! Die App lädt neu …' : 'Gespeichert, aber dieses Gerät konnte nicht alles ablegen. Die App lädt neu …');
        setTimeout(function () { try { sessionStorage.setItem('rl-why', 'umzug'); } catch (e) {} location.reload(); }, 1200);
      } catch (e) { data = null; go.disabled = false; go.textContent = 'Übernehmen'; go.className = 'main'; msg('Das hat nicht geklappt: ' + (e && (e.message || e.code) || e)); }
    };
  }

  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-umzug]'); if (!b) return;
    e.preventDefault(); if (isWeb()) openImport(); else openExport();
  }, true);
  window.UMZUG = { label: function () { return isWeb() ? '📥 Daten aus der Claude-Version holen' : '📤 In die Web-Version umziehen'; } };
})();
