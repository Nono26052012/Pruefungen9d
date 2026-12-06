/* Aussprache: 🔊-Knopf an englischen Vokabeln (Karteikarten, 5-Min-Runde, Listen, Suche).
   Nutzt die Sprachausgabe des Geräts (britisches Englisch, wenn vorhanden). */
(function () {
  if (!('speechSynthesis' in window)) return;
  var DATA = {}; try { DATA = JSON.parse(document.getElementById('app-data').textContent); } catch (e) {}
  var EN = {};
  (DATA.practice || []).forEach(function (p) { if (/englisch/i.test(p.subject)) (p.sets || []).forEach(function (s) { (s.cards || []).forEach(function (c) { if (c.b) EN[c.b.trim()] = 1; }); }); });
  (DATA.exams || []).forEach(function (e) { if (/englisch/i.test(e.subject)) (e.cards || []).forEach(function (c) { if (c.b) EN[c.b.trim()] = 1; if (c.f && /^[\x20-\x7E’'…–-]+$/.test(c.f)) EN[c.f.trim()] = 1; }); });
  var st = document.createElement('style');
  st.textContent = '.say{all:unset;cursor:pointer;display:inline-grid;place-content:center;width:34px;height:34px;margin-left:8px;border-radius:50%;border:1.5px solid var(--line);font-size:16px;vertical-align:middle;line-height:1}' +
    '.say:active,.say.on{background:var(--red);border-color:var(--red)}.flash .say{width:44px;height:44px;font-size:20px;margin:10px auto 0;display:grid}';
  document.head.appendChild(st);
  var voice = null;
  function pick() { var v = speechSynthesis.getVoices() || []; voice = v.find(function (x) { return /en-GB/i.test(x.lang); }) || v.find(function (x) { return /^en/i.test(x.lang); }) || null; }
  pick(); try { speechSynthesis.onvoiceschanged = pick; } catch (e) {}
  function clean(t) {
    return String(t).replace(/\(([^)]*)\)/g, ' $1 ').replace(/\bsb\b\.?/g, 'somebody').replace(/\bsth\b\.?/g, 'something').replace(/\bAE\b|\bBE\b|\bpl\b\.?|\binfml\b\.?/g, '').replace(/[;/]/g, ', ').replace(/\s+/g, ' ').trim();
  }
  function say(t, btn) {
    try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(clean(t)); u.lang = voice ? voice.lang : 'en-GB'; if (voice) u.voice = voice; u.rate = 0.9;
      if (btn) { btn.classList.add('on'); u.onend = u.onerror = function () { btn.classList.remove('on'); }; }
      speechSynthesis.speak(u); } catch (e) {}
  }
  function btn(t) { var b = document.createElement('button'); b.type = 'button'; b.className = 'say'; b.textContent = '🔊'; b.setAttribute('aria-label', 'Aussprache anhören'); b.dataset.say = t; return b; }
  function isEn(t) { return !!EN[String(t || '').trim()]; }
  function scan() {
    /* Karteikarte / 5-Min-Runde: erster Textteil der Karte */
    document.querySelectorAll('#modal .flash').forEach(function (f) {
      if (f.querySelector('.say')) return;
      var t = f.firstChild && f.firstChild.nodeType === 3 ? f.firstChild.nodeValue : '';
      if (isEn(t)) f.insertBefore(btn(t.trim()), f.querySelector('small'));
    });
    /* Vokabellisten und Suche */
    document.querySelectorAll('.vlist td').forEach(function (td) {
      if (td.querySelector('.say')) return;
      var t = td.textContent; if (isEn(t)) td.appendChild(btn(t.trim()));
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.say'); if (!b) return;
    e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    say(b.dataset.say, b);
  }, true);
  var q = 0; new MutationObserver(function () { if (q) return; q = requestAnimationFrame(function () { q = 0; scan(); }); }).observe(document.body, { childList: true, subtree: true });
  scan();
})();
