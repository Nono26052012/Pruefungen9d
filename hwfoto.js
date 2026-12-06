/* Fotos zu Hausaufgaben: jeder kann Fotos (z. B. vom Arbeitsblatt oder der Tafel) hinzufügen und seine eigenen wieder entfernen.
   Gespeichert in db: hwimg/<id> (kleine Übersicht mit Vorschaubildern) und hwimg/<id>/p/<foto> (das große Bild). */
(function () {
  'use strict';
  var KEEP_DAYS = 21, MAX_OWN = 20, BIG = 190000, THUMB = 150;
  var db = null, me = '', owner = false, idx = {}, ready = false, busy = false, pendKey = '', pendForm = false;

  var css = document.createElement('style');
  css.textContent =
    '.hwph{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:4px}.hwph:empty{display:none}' +
    '.hwph .hwth{all:unset;cursor:pointer;width:52px;height:52px;border-radius:8px;overflow:hidden;border:1.5px solid var(--line);background:var(--card) center/cover no-repeat;flex:none}' +
    '.hwph .hwth:hover,.hwph .hwth:focus-visible{border-color:var(--blue);outline:none}' +
    '.hwph .hwadd{all:unset;cursor:pointer;font-size:13px;font-weight:500;color:var(--blue);border:1.5px dashed var(--blue);border-radius:8px;padding:3px 8px;line-height:1.3;white-space:nowrap}' +
    '.hwph .hwadd:focus-visible{outline:3px solid var(--blue);outline-offset:2px}.hwph .hwadd[disabled]{opacity:.5;cursor:default}' +
    '#hwBox form .hwcam{min-width:46px;font-size:18px;padding:0 10px}' +
    '#hwView{position:fixed;inset:0;z-index:90;background:rgba(0,0,0,.82);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:calc(12px + env(safe-area-inset-top)) 12px calc(12px + env(safe-area-inset-bottom))}' +
    '#hwView .hvt{color:#fff;display:flex;align-items:center;gap:10px;width:min(900px,100%);margin-bottom:8px}#hwView .hvt span{flex:1;font-size:14px;overflow-wrap:anywhere}' +
    '#hwView .hvt button{all:unset;cursor:pointer;color:#fff;font-size:15px;padding:6px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.5)}#hwView .hvt .hvx{font-size:26px;border:0;padding:2px 10px}' +
    '#hwView .hvi{flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;gap:8px}#hwView img{max-width:100%;max-height:100%;object-fit:contain;border-radius:8px;background:#fff;touch-action:pinch-zoom}' +
    '#hwView .hvn{all:unset;cursor:pointer;color:#fff;font-size:34px;padding:8px}#hwView .hvn[hidden]{display:none}#hwView .hvl{color:#fff;opacity:.8}';
  document.head.appendChild(css);

  var inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'image/*'; inp.hidden = true;
  document.body.appendChild(inp);

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(t) { var d = document.createElement('div'); d.textContent = t; d.style.cssText = 'position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);background:var(--ink);color:var(--bg);padding:10px 16px;border-radius:12px;z-index:95;font-size:15px;max-width:90vw;text-align:center'; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 3200); }
  function myName() { try { var p = JSON.parse(localStorage.getItem('klasse-pts')) || {}; if (p.name) return String(p.name).slice(0, 20); } catch (e) {} return ''; }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function okThumb(u) { return typeof u === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u) && u.length < 40000; }
  function okImg(u) { return typeof u === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u); }

  /* alle Fotos zu einem Schlüssel (Fach|Tag), älteste zuerst */
  function photos(k) {
    var out = [];
    Object.keys(idx).forEach(function (uid) { var d = idx[uid]; (d.l || []).forEach(function (x) { if (x.k === k) out.push({ uid: uid, id: x.id, th: x.th, ts: x.ts, by: d.n || '' }); }); });
    return out.sort(function (a, b) { return a.ts - b.ts; });
  }

  function paint() {
    document.querySelectorAll('.hwph[data-hwk]').forEach(function (el) {
      var k = el.dataset.hwk, ps = photos(k);
      var sig = (ready ? 1 : 0) + (busy && pendKey === k ? 'b' : '') + ps.map(function (p) { return p.id; }).join(',');
      if (el.dataset.sig === sig) return; el.dataset.sig = sig;
      var h = ps.map(function (p, i) { return '<button type="button" class="hwth" data-hwview="' + esc(k) + '" data-i="' + i + '" style="background-image:url(' + p.th + ')" aria-label="Foto ansehen' + (p.by ? ' (von ' + esc(p.by) + ')' : '') + '"></button>'; }).join('');
      if (db && me) h += '<button type="button" class="hwadd" data-hwcam="' + esc(k) + '"' + (busy && pendKey === k ? ' disabled>Lädt …' : '>📷 ' + (ps.length ? '+' : 'Foto')) + '</button>';
      el.innerHTML = h;
    });
    document.querySelectorAll('#hwBox [data-hwcam="form"]').forEach(function (b) { b.hidden = !(db && me); });
  }
  var raf = 0;
  new MutationObserver(function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; paint(); }); }).observe(document.body, { childList: true, subtree: true });

  /* Bild verkleinern, bis es in ein Dokument passt */
  function loadImg(file) {
    return new Promise(function (res, rej) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () { res(im); setTimeout(function () { URL.revokeObjectURL(u); }, 1000); };
      im.onerror = function () { URL.revokeObjectURL(u); rej(new Error('img')); };
      im.src = u;
    });
  }
  function shrink(im, max, q) {
    var w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, f = Math.min(1, max / Math.max(w, h));
    var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * f)); c.height = Math.max(1, Math.round(h * f));
    var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', q);
  }
  function bigOf(im) {
    var tries = [[1600, .72], [1400, .65], [1200, .6], [1000, .55], [850, .5], [700, .45]];
    for (var i = 0; i < tries.length; i++) { var u = shrink(im, tries[i][0], tries[i][1]); if (u.length <= BIG) return u; }
    return null;
  }
  function thumbOf(im) {
    var w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, s = Math.min(w, h);
    var c = document.createElement('canvas'); c.width = c.height = THUMB;
    var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, THUMB, THUMB);
    x.drawImage(im, (w - s) / 2, (h - s) / 2, s, s, 0, 0, THUMB, THUMB);
    return c.toDataURL('image/jpeg', .6);
  }

  function myIdx() { var d = idx[me] || {}; return { n: myName() || d.n || '', l: (d.l || []).slice() }; }

  async function upload(file) {
    var k = pendKey; if (!k || !db || !me) return;
    busy = true; paint();
    try {
      if (!/^image\//.test(file.type || '') && !/\.(jpe?g|png|webp|heic|gif)$/i.test(file.name || '')) throw new Error('type');
      var im = await loadImg(file), big = bigOf(im), th = thumbOf(im);
      if (!big) throw new Error('big');
      var id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ts = Date.now();
      await db.doc('hwimg/' + me + '/p/' + id).set({ img: big, k: k, ts: ts });
      var mi = myIdx(); mi.l.push({ id: id, k: k, th: th, ts: ts });
      var drop = [];
      while (mi.l.length > MAX_OWN) drop.push(mi.l.shift());
      await db.doc('hwimg/' + me).set(mi);
      idx[me] = mi;
      drop.forEach(function (x) { db.doc('hwimg/' + me + '/p/' + x.id).delete().catch(function () {}); });
      if (pendForm) {
        /* gibt es heute noch keinen Eintrag in dem Fach, gleich „siehe Foto“ eintragen */
        var has = document.querySelector('#hwBox .hwl .hwph[data-hwk="' + (window.CSS && CSS.escape ? CSS.escape(k) : k) + '"]');
        var t = document.getElementById('hwTxt'), f = document.getElementById('hwForm');
        if (!has && t && f) { if (!t.value.trim()) t.value = 'siehe Foto'; if (f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })); }
      }
      toast('Foto hinzugefügt ✓ Alle aus der Klasse sehen es.');
    } catch (e) {
      toast(e && e.message === 'type' ? 'Das ist kein Bild.' : e && e.message === 'big' ? 'Das Foto ist zu groß.' : 'Das Foto konnte nicht gespeichert werden' + (e && e.code ? ' (' + e.code + ')' : '') + '.');
    } finally { busy = false; pendForm = false; paint(); }
  }
  inp.addEventListener('change', function () { var f = inp.files && inp.files[0]; inp.value = ''; if (f) upload(f); });

  /* Ansicht */
  var view = null;
  function closeView() { if (view) { view.el.remove(); view = null; } }
  async function showView(k, i) {
    var ps = photos(k); if (!ps.length) return closeView();
    i = Math.max(0, Math.min(ps.length - 1, i));
    if (!view) {
      var el = document.createElement('div'); el.id = 'hwView'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
      document.body.appendChild(el); view = { el: el };
    }
    view.k = k; view.i = i;
    var p = ps[i], when = new Date(p.ts), mine = p.uid === me;
    view.el.innerHTML = '<div class="hvt"><span>' + (p.by ? 'Von ' + esc(p.by) + ' · ' : '') + when.getDate() + '.' + (when.getMonth() + 1) + '. ' + String(when.getHours()).padStart(2, '0') + ':' + String(when.getMinutes()).padStart(2, '0') + (ps.length > 1 ? ' · ' + (i + 1) + '/' + ps.length : '') + '</span>' +
      (mine || owner ? '<button type="button" data-hvdel>Entfernen</button>' : '') + '<button type="button" class="hvx" data-hvx aria-label="Schließen">×</button></div>' +
      '<div class="hvi"><button type="button" class="hvn" data-hvgo="-1"' + (i > 0 ? '' : ' hidden') + ' aria-label="Vorheriges Foto">‹</button><span class="hvl">Lädt …</span><button type="button" class="hvn" data-hvgo="1"' + (i < ps.length - 1 ? '' : ' hidden') + ' aria-label="Nächstes Foto">›</button></div>';
    var want = p.id;
    try {
      var snap = await db.doc('hwimg/' + p.uid + '/p/' + p.id).get();
      if (!view || view.k !== k || photos(k)[view.i] && photos(k)[view.i].id !== want) return;
      var d = snap.exists ? snap.data() : null, l = view.el.querySelector('.hvl');
      if (d && okImg(d.img)) { var im = document.createElement('img'); im.alt = 'Foto zur Hausaufgabe'; im.src = d.img; l.replaceWith(im); }
      else l.textContent = 'Das Foto gibt es nicht mehr.';
    } catch (e) { var l2 = view && view.el.querySelector('.hvl'); if (l2) l2.textContent = 'Das Foto konnte nicht geladen werden.'; }
  }
  async function delCur() {
    if (!view) return; var p = photos(view.k)[view.i]; if (!p) return;
    var db0 = view.el.querySelector('[data-hvdel]'); if (db0 && !db0.dataset.sure) { db0.dataset.sure = '1'; db0.textContent = 'Wirklich entfernen?'; setTimeout(function () { if (db0.isConnected) { delete db0.dataset.sure; db0.textContent = 'Entfernen'; } }, 5000); return; }
    try {
      var d = idx[p.uid] || {}, l = (d.l || []).filter(function (x) { return x.id !== p.id; });
      var nd = { n: d.n || '', l: l };
      await db.doc('hwimg/' + p.uid).set(nd); idx[p.uid] = nd;
      db.doc('hwimg/' + p.uid + '/p/' + p.id).delete().catch(function () {});
      toast('Foto entfernt.');
      if (photos(view.k).length) showView(view.k, Math.min(view.i, photos(view.k).length - 1)); else closeView();
      paint();
    } catch (e) { toast('Entfernen hat nicht geklappt' + (e && e.code ? ' (' + e.code + ')' : '') + '.'); }
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target; if (!t.closest) return;
    var cam = t.closest('[data-hwcam]');
    if (cam) {
      ev.preventDefault(); ev.stopPropagation();
      if (busy || !db || !me) return;
      if (cam.dataset.hwcam === 'form') { var s = document.getElementById('hwSub'); if (!s || !s.value) return; pendKey = s.value + '|' + iso(new Date()); pendForm = true; }
      else { pendKey = cam.dataset.hwcam; pendForm = false; }
      inp.click(); return;
    }
    var v = t.closest('[data-hwview]'); if (v) { ev.preventDefault(); ev.stopPropagation(); showView(v.dataset.hwview, +v.dataset.i || 0); return; }
    if (!view || !view.el.contains(t)) return;
    if (t.closest('[data-hvx]') || t === view.el) return closeView();
    var g = t.closest('[data-hvgo]'); if (g) return showView(view.k, view.i + +g.dataset.hvgo);
    if (t.closest('[data-hvdel]')) return delCur();
  }, true);
  document.addEventListener('keydown', function (ev) {
    if (!view) return;
    if (ev.key === 'Escape') closeView(); else if (ev.key === 'ArrowLeft') showView(view.k, view.i - 1); else if (ev.key === 'ArrowRight') showView(view.k, view.i + 1);
  });

  (async function init() {
    try {
      if (!window.claude || typeof claude.use !== 'function') return;
      var r = await Promise.all([claude.use('db'), claude.use('user')]); if (!r[0] || !r[1]) return;
      db = r[0]; me = await r[1].id(); try { owner = !!(await r[1].isOwner()); } catch (e) {}
      if (!me) { db = null; return; }
      paint();
      var lim = Date.now() - KEEP_DAYS * 864e5, pruned = false;
      db.collection('hwimg').onSnapshot(function (snap) {
        var n = {};
        snap.docs.forEach(function (x) {
          var d = x.data() || {}, l = Array.isArray(d.l) ? d.l : [];
          n[x.id] = { n: typeof d.n === 'string' ? d.n.slice(0, 20) : '', l: l.filter(function (p) { return p && typeof p.id === 'string' && /^[a-z0-9]{4,20}$/.test(p.id) && typeof p.k === 'string' && p.k.length < 60 && okThumb(p.th) && +p.ts > lim; }).map(function (p) { return { id: p.id, k: p.k, th: p.th, ts: +p.ts }; }) };
        });
        idx = n; ready = true; paint();
        /* eigene alte Fotos aufräumen */
        if (!pruned && n[me]) {
          pruned = true;
          var raw = snap.docs.find(function (x) { return x.id === me; }), rl = raw && Array.isArray((raw.data() || {}).l) ? raw.data().l : [];
          var old = rl.filter(function (p) { return p && +p.ts <= lim; });
          if (old.length) { db.doc('hwimg/' + me).set(n[me]).catch(function () {}); old.forEach(function (p) { if (p.id) db.doc('hwimg/' + me + '/p/' + p.id).delete().catch(function () {}); }); }
        }
      }, function () {});
    } catch (e) { db = null; }
  })();
})();
