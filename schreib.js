/* Schreibwerkstatt: Übungstexte in Englisch und Deutsch schreiben und von der KI korrigieren lassen (Fehler markiert, erklärt, Notenschätzung, verbesserte Fassung). */
(function () {
  'use strict';
  var KEY = 'schreib-v1';
  var TASKS = {
    Englisch: [
      { id: 'mail', t: 'E-Mail an einen Freund', p: 'Write an e-mail (about 120 words) to your English friend Sam about your last holiday: where you went, what you did and what you liked best.' },
      { id: 'opinion', t: 'Opinion essay', p: 'Write an opinion essay (about 150 words): "Should mobile phones be allowed at school?" Give at least two arguments and a conclusion.' },
      { id: 'diagram', t: 'Diagramm beschreiben', p: 'Describe a line graph (about 100 words): The number of teenagers who use social media every day rose from 40 % in 2015 to 85 % in 2025. Use phrases like "rose sharply", "reached a peak", "in comparison".' },
      { id: 'char', t: 'Characterisation', p: 'Write a short characterisation (about 120 words) of a character from a book or film you know. Describe appearance, behaviour and personality and give examples.' },
      { id: 'mediation', t: 'Mediation', p: 'Mediation: Your English pen friend wants to visit your school. Explain in English (about 100 words) how a normal school day at a German Gymnasium works.' },
      { id: 'future', t: 'Future forms', p: 'Write a text (about 100 words) about your plans for next summer. Use will, going to, present progressive and simple present for the future correctly.' }
    ],
    Deutsch: [
      { id: 'eroert', t: 'Erörterung (Einleitung + 1 Argument)', p: 'Schreibe die Einleitung und ein ausgeführtes Argument (These – Begründung – Beispiel) zur Frage: „Sollte die Schule erst um 9 Uhr beginnen?“ (ca. 200 Wörter)' },
      { id: 'inhalt', t: 'Inhaltsangabe', p: 'Schreibe eine Inhaltsangabe (ca. 150 Wörter) zu einem Buch, Film oder einer Kurzgeschichte, die du kennst. Einleitungssatz mit Autor, Titel, Textsorte und Thema; Präsens; keine wörtliche Rede.' },
      { id: 'bericht', t: 'Bericht', p: 'Schreibe einen sachlichen Bericht (ca. 150 Wörter) über einen Unfall auf dem Schulhof. Beantworte die W-Fragen, schreibe im Präteritum und ohne eigene Meinung.' },
      { id: 'charak', t: 'Charakterisierung', p: 'Charakterisiere (ca. 150 Wörter) eine Figur aus einem Buch oder Film, das du kennst: äußere Merkmale, Verhalten, Eigenschaften, Beziehungen – mit Belegen.' },
      { id: 'brief', t: 'Leserbrief', p: 'Schreibe einen Leserbrief (ca. 150 Wörter) an die Schülerzeitung zum Thema „Handyverbot in den Pausen“. Achte auf Anrede, klare Meinung, Begründungen und Gruß.' },
      { id: 'eroert2', t: 'Erörterung (Schluss)', p: 'Schreibe einen Schluss für eine Erörterung zum Thema „Sollten Hausaufgaben abgeschafft werden?“ mit Zusammenfassung, eigener Meinung und Ausblick (ca. 100 Wörter).' }
    ]
  };
  var st = { subj: 'Englisch', task: null, own: '', text: '', res: null, busy: false };
  try { var sv = JSON.parse(localStorage.getItem(KEY) || 'null'); if (sv) { st.subj = sv.subj || st.subj; st.task = sv.task || null; st.own = sv.own || ''; st.text = sv.text || ''; st.res = sv.res || null; } } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ subj: st.subj, task: st.task, own: st.own, text: st.text, res: st.res })); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function words(t) { return (String(t).trim().match(/\S+/g) || []).length; }
  function taskObj() { var l = TASKS[st.subj] || []; return l.find(function (x) { return x.id === st.task; }) || null; }
  function prompt() { var t = taskObj(); return st.task === 'own' ? st.own : t ? t.p : ''; }

  var css = document.createElement('style');
  css.textContent =
    '#swCard{display:flex;align-items:center;gap:12px;background:var(--card);border:1.5px solid var(--blue);border-radius:16px;padding:12px 14px;margin:0 0 14px;cursor:pointer;box-shadow:0 2px 12px rgba(0,0,0,.06)}#swCard b{display:block;font-size:17px}#swCard .meta{font-size:13px}#swCard .ic{font-size:30px}#swCard:focus-visible{outline:3px solid var(--red);outline-offset:2px}' +
    '#swDlg{position:fixed;inset:0;z-index:70;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center}@media (min-width:700px){#swDlg{align-items:center}}' +
    '#swDlg .sh{background:var(--bg);color:var(--ink);width:min(760px,100%);max-height:94vh;overflow:auto;border-radius:20px 20px 0 0;padding:16px 16px calc(18px + env(safe-area-inset-bottom));box-sizing:border-box}@media (min-width:700px){#swDlg .sh{border-radius:20px}}' +
    '#swDlg .hd{display:flex;align-items:center;gap:8px}#swDlg .hd h3{flex:1;margin:0;font-size:20px}#swDlg .x{all:unset;cursor:pointer;font-size:28px;padding:0 8px}' +
    '#swDlg .sw2{display:flex;gap:6px;margin:10px 0}#swDlg .sw2 button,#swDlg .tl button{font:inherit;border:1.5px solid var(--line);background:var(--card);color:var(--ink);border-radius:10px;padding:8px 12px;cursor:pointer;min-height:40px}#swDlg .sw2 button[aria-pressed=true],#swDlg .tl button[aria-pressed=true]{background:var(--blue);border-color:var(--blue);color:#fff}' +
    '#swDlg .tl{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px}#swDlg .tl button{font-size:14px}' +
    '#swDlg .pr{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin:8px 0;font-size:15px}' +
    '#swDlg textarea{width:100%;box-sizing:border-box;min-height:220px;font:inherit;font-size:16px;line-height:1.5;padding:12px;border:1.5px solid var(--line);border-radius:12px;background:var(--card);color:inherit;resize:vertical}#swDlg textarea:focus{outline:3px solid var(--blue);outline-offset:1px}' +
    '#swDlg .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px}#swDlg .btn2{font:inherit;font-weight:600;min-height:44px;padding:8px 16px;border-radius:12px;border:1.5px solid var(--blue);background:transparent;color:var(--blue);cursor:pointer}#swDlg .btn2.main{background:var(--blue);color:#fff}#swDlg .btn2[disabled]{opacity:.6;cursor:default}' +
    '#swDlg .swres{margin-top:14px}#swDlg .swgrade{display:flex;align-items:center;gap:14px;background:var(--card);border:1.5px solid var(--blue);border-radius:14px;padding:12px 14px}#swDlg .swgrade .swn{font-size:44px;font-weight:800;color:var(--blue);line-height:1}' +
    '#swDlg .marked{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px;margin:10px 0;line-height:1.7;white-space:pre-wrap}#swDlg mark{background:color-mix(in srgb,var(--red) 18%,transparent);color:inherit;border-bottom:2px solid var(--red);border-radius:3px;padding:0 1px;cursor:help}' +
    '#swDlg .fl{list-style:none;padding:0;margin:8px 0;display:grid;gap:8px}#swDlg .fl li{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:8px 12px}#swDlg .fl .k{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.03em;color:var(--soft)}#swDlg .fl s{color:var(--red)}#swDlg .fl ins{color:#2b8a3e;text-decoration:none;font-weight:600}' +
    '#swDlg .swres{font-size:15px;line-height:1.5;font-weight:400;color:var(--ink)}#swDlg .swres h4{font-size:16px;margin:16px 0 6px;color:var(--ink)}#swDlg .swres ul{margin:4px 0;padding-left:20px}#swDlg .swgrade b{font-size:16px;color:var(--ink)}#swDlg .swgrade .meta{font-size:14px;color:var(--soft)}#swDlg details{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:8px 12px;margin:8px 0}#swDlg summary{cursor:pointer;font-weight:600}';
  document.head.appendChild(css);

  var dlg = null;
  function open() { if (!dlg) { dlg = document.createElement('div'); dlg.id = 'swDlg'; document.body.appendChild(dlg); } draw(); }
  function close() { if (dlg) { var ta = dlg.querySelector('textarea[data-swtext]'); if (ta) { st.text = ta.value; save(); } dlg.remove(); dlg = null; } }
  function draw() {
    if (!dlg) return;
    var l = TASKS[st.subj] || [], pr = prompt(), wc = words(st.text);
    var h = '<div class="sh" role="dialog" aria-modal="true" aria-labelledby="swH"><div class="hd"><h3 id="swH">✍️ Schreibwerkstatt</h3><button type="button" class="x" data-swx aria-label="Schließen">×</button></div>' +
      '<div class="sw2" role="group" aria-label="Fach">' + ['Englisch', 'Deutsch'].map(function (s) { return '<button type="button" data-swsubj="' + s + '" aria-pressed="' + (st.subj === s) + '">' + s + '</button>'; }).join('') + '</div>' +
      '<div class="tl" role="group" aria-label="Aufgabe">' + l.map(function (t) { return '<button type="button" data-swtask="' + t.id + '" aria-pressed="' + (st.task === t.id) + '">' + esc(t.t) + '</button>'; }).join('') + '<button type="button" data-swtask="own" aria-pressed="' + (st.task === 'own') + '">Eigene Aufgabe</button></div>';
    if (st.task === 'own') h += '<label class="meta" for="swOwn">Deine Aufgabe (z. B. aus dem Buch oder vom Lehrer)</label><textarea id="swOwn" data-swown style="min-height:70px" maxlength="600">' + esc(st.own) + '</textarea>';
    else if (pr) h += '<div class="pr"><b>Aufgabe:</b> ' + esc(pr) + '</div>';
    else h += '<p class="meta">Wähle oben eine Aufgabe oder „Eigene Aufgabe“.</p>';
    h += '<label class="meta" for="swText" style="display:block;margin-top:8px">Dein Text</label><textarea id="swText" data-swtext spellcheck="false" autocapitalize="sentences" placeholder="' + (st.subj === 'Englisch' ? 'Write your text here …' : 'Schreib hier deinen Text …') + '">' + esc(st.text) + '</textarea>' +
      '<div class="row"><button type="button" class="btn2 main" data-swcheck' + (st.busy ? ' disabled' : '') + '>' + (st.busy ? 'KI korrigiert …' : '🤖 Von der KI korrigieren lassen') + '</button><span class="meta" id="swWc">' + wc + ' Wörter</span>' + (st.text ? '<button type="button" class="btn2" data-swnew>Neuer Text</button>' : '') + '</div><p class="meta" id="swMsg" aria-live="polite"></p>';
    if (st.res) h += resHtml(st.res);
    h += '</div>';
    var y = dlg.querySelector('.sh') ? dlg.querySelector('.sh').scrollTop : 0;
    dlg.innerHTML = h;
    var sh = dlg.querySelector('.sh'); if (sh) sh.scrollTop = y;
  }
  function resHtml(r) {
    var marked = esc(r.text || '');
    (r.fehler || []).forEach(function (f, i) { var o = esc(f.original || ''); if (!o || o.length < 2) return; var ix = marked.indexOf(o); if (ix < 0) return; marked = marked.slice(0, ix) + '<mark title="' + esc((f.korrektur ? '→ ' + f.korrektur + ' · ' : '') + (f.erklaerung || '')) + '">' + o + '<sup>' + (i + 1) + '</sup></mark>' + marked.slice(ix + o.length); });
    return '<div class="swres"><div class="swgrade"><div class="swn">' + esc(r.note || '–') + '</div><div><b>Geschätzte Note</b>' + (r.punkte ? ' · ' + esc(r.punkte) : '') + '<div class="meta">' + esc(r.zusammenfassung || '') + '</div></div></div>' +
      (r.staerken && r.staerken.length ? '<h4>👍 Das ist gut</h4><ul>' + r.staerken.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
      '<h4>🖍️ Dein Text mit Markierungen</h4><div class="marked">' + marked + '</div>' +
      (r.fehler && r.fehler.length ? '<h4>Fehler (' + r.fehler.length + ')</h4><ol class="fl">' + r.fehler.map(function (f, i) { return '<li><div class="k">' + (i + 1) + ' · ' + esc(f.art || 'Fehler') + '</div><s>' + esc(f.original || '') + '</s> → <ins>' + esc(f.korrektur || '') + '</ins><div class="meta">' + esc(f.erklaerung || '') + '</div></li>'; }).join('') + '</ol>' : '<p>Keine Fehler gefunden – stark! 🎉</p>') +
      (r.tipps && r.tipps.length ? '<h4>💡 So wird dein Text besser</h4><ul>' + r.tipps.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
      (r.verbessert ? '<details><summary>Verbesserte Fassung ansehen</summary><div style="white-space:pre-wrap;margin-top:8px">' + esc(r.verbessert) + '</div></details>' : '') +
      '<p class="meta">Die KI kann sich irren – die Note ist nur eine Schätzung.</p></div>';
  }
  async function check() {
    var msg = document.getElementById('swMsg'), pr = prompt(), t = st.text.trim();
    if (!pr) { msg.textContent = 'Wähle zuerst eine Aufgabe.'; return; }
    if (words(t) < 15) { msg.textContent = 'Schreib bitte mindestens ein paar Sätze (15 Wörter).'; return; }
    var sample = null; try { sample = window.claude && typeof claude.use === 'function' ? await claude.use('sample') : null; } catch (e) {}
    if (!sample) { msg.textContent = 'Die KI geht nur in der Claude-App mit Anmeldung.'; return; }
    st.busy = true; draw();
    var en = st.subj === 'Englisch';
    var q = 'Du bist eine freundliche, genaue Lehrkraft für ' + st.subj + ' an einem bayerischen Gymnasium (9. Klasse). Korrigiere den Schülertext wie eine Lehrkraft bei einer Schulaufgabe.\n' +
      'Aufgabe: ' + pr + '\n\nSchülertext:\n"""\n' + t.slice(0, 6000) + '\n"""\n\n' +
      'Antworte NUR mit JSON in genau diesem Format (alle Erklärungen auf Deutsch, kindgerecht und kurz):\n' +
      '{"note":"Note 1-6, auch mit + oder - (z. B. 2-)","punkte":"kurze Begründung der Note in einem Satz","zusammenfassung":"1-2 Sätze Gesamteindruck","staerken":["2-3 Stärken"],' +
      '"fehler":[{"original":"die fehlerhafte Stelle GENAU wie im Schülertext (kurz, 1-6 Wörter)","korrektur":"richtige Fassung","art":"' + (en ? 'Grammatik|Rechtschreibung|Wortschatz|Ausdruck|Zeitform' : 'Rechtschreibung|Grammatik|Zeichensetzung|Ausdruck|Inhalt|Aufbau') + '","erklaerung":"warum, in einem Satz"}],' +
      '"tipps":["2-4 konkrete Tipps zu Inhalt, Aufbau und Stil passend zur Textsorte"],"verbessert":"der komplette Text in verbesserter Fassung (gleicher Inhalt, korrekt' + (en ? ', in Englisch' : '') + ')"}\n' +
      'Liste höchstens 15 Fehler, die wichtigsten zuerst. Bewerte auch, ob die Aufgabe und die Textsorte erfüllt sind und ob die Länge passt.';
    var res = null, err = '';
    for (var tr = 0; tr < 2 && !res; tr++) {
      try { var v = await sample.json(q, { modelTier: 'default' }); if (v && (v.note || v.fehler)) res = v; } catch (e) { err = e && (e.code || e.message) || 'Fehler'; if (e && (e.code === 'not_granted' || e.code === 'rate_limited')) break; }
    }
    st.busy = false;
    if (!res) { draw(); var m2 = document.getElementById('swMsg'); if (m2) m2.textContent = err === 'not_granted' ? 'Du hast der App die KI nicht erlaubt. Erlaube es beim nächsten Fragen.' : err === 'rate_limited' ? 'Gerade zu viele Anfragen – versuch es in einer Minute nochmal.' : 'Die KI hat nicht geantwortet' + (err ? ' (' + String(err).slice(0, 40) + ')' : '') + '. Versuch es nochmal.'; return; }
    res.text = t; res.fehler = Array.isArray(res.fehler) ? res.fehler.slice(0, 20) : []; st.res = res; save(); draw();
    var r0 = dlg && dlg.querySelector('.swres'); if (r0) r0.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target; if (!t.closest) return;
    if (t.closest('[data-swopen]')) { ev.preventDefault(); open(); return; }
    if (!dlg || !dlg.contains(t)) return;
    if (t === dlg || t.closest('[data-swx]')) return close();
    var s = t.closest('[data-swsubj]'); if (s) { st.subj = s.dataset.swsubj; st.task = null; st.res = null; save(); draw(); return; }
    var k = t.closest('[data-swtask]'); if (k) { st.task = k.dataset.swtask; st.res = null; save(); draw(); return; }
    if (t.closest('[data-swnew]')) { st.text = ''; st.res = null; save(); draw(); return; }
    if (t.closest('[data-swcheck]') && !st.busy) { check(); return; }
  });
  document.addEventListener('input', function (ev) {
    if (!dlg || !dlg.contains(ev.target)) return;
    if (ev.target.hasAttribute('data-swtext')) { st.text = ev.target.value; var w = document.getElementById('swWc'); if (w) w.textContent = words(st.text) + ' Wörter'; save(); }
    else if (ev.target.hasAttribute('data-swown')) { st.own = ev.target.value; save(); }
  });
  document.addEventListener('keydown', function (ev) { if (dlg && ev.key === 'Escape') close(); });

  /* Einstieg: Karte im Tab „Üben“ */
  function card() {
    var sec = document.querySelector('[data-sec="learn"]'); if (!sec || document.getElementById('swCard')) return;
    var c = document.createElement('div'); c.id = 'swCard'; c.setAttribute('role', 'button'); c.tabIndex = 0; c.setAttribute('data-swopen', '');
    c.innerHTML = '<span class="ic" aria-hidden="true">✍️</span><span><b>Schreibwerkstatt</b><span class="meta">Übungstexte in Englisch und Deutsch schreiben – die KI korrigiert, erklärt deine Fehler und schätzt die Note.</span></span>';
    c.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    sec.insertBefore(c, sec.firstChild);
  }
  /* und unter „Heute lernen“, wenn bald eine Englisch- oder Deutsch-Schulaufgabe ansteht */
  function todayRow() {
    var td = document.getElementById('today'); if (!td || td.querySelector('.swrow')) return;
    var D = {}; try { D = JSON.parse(document.getElementById('app-data').textContent); } catch (e) {}
    var now = new Date(), t0 = now.toISOString().slice(0, 10), lim = new Date(now.getTime() + 21 * 864e5).toISOString().slice(0, 10);
    var ex = (D.exams || []).filter(function (e) { return /^(Englisch|Deutsch)$/.test(e.subject) && /Schulaufgabe/i.test(e.type || '') && e.date >= t0 && e.date <= lim; }).sort(function (a, b) { return a.date.localeCompare(b.date); })[0];
    if (!ex) return;
    var r = document.createElement('div'); r.className = 'task swrow';
    r.innerHTML = '<span style="flex:none;width:24px;text-align:center" aria-hidden="true">✍️</span><label style="cursor:pointer" data-swopen><span class="tag">' + esc(ex.subject) + '</span>Übungstext schreiben und von der KI korrigieren lassen <span class="min">· freiwillig · ~15 min</span></label><button type="button" class="go" data-swopen>Starten</button>';
    td.appendChild(r);
    r.querySelectorAll('[data-swopen]').forEach(function (b) { b.addEventListener('click', function () { st.subj = ex.subject; save(); }, true); });
  }
  card(); todayRow();
  var rq = 0; new MutationObserver(function () { if (!rq) rq = requestAnimationFrame(function () { rq = 0; card(); todayRow(); }); }).observe(document.body, { childList: true, subtree: true });
  window.SCHREIB = { open: open };
})();
