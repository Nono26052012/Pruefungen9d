/* Anleitung: was die App kann, was jeder selbst tun muss, und wie man sie auf den Home-Bildschirm legt (Safari/Firefox). */
(function () {
  'use strict';
  var KEY = 'tut-v1';
  var css = document.createElement('style');
  css.textContent =
    '#tutDlg{position:fixed;inset:0;z-index:96;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:14px}' +
    '#tutDlg .sh{background:var(--bg);color:var(--ink);width:min(600px,100%);max-height:92vh;display:flex;flex-direction:column;border-radius:18px;border:1px solid var(--line);box-sizing:border-box}' +
    '#tutDlg .hd{display:flex;align-items:center;gap:8px;padding:14px 16px 6px}#tutDlg .hd h3{flex:1;margin:0;font-size:19px}#tutDlg .x{all:unset;cursor:pointer;font-size:26px;padding:0 8px}' +
    '#tutDlg .bd{overflow:auto;padding:4px 16px 8px;font-size:15px;line-height:1.5}#tutDlg .bd ul,#tutDlg .bd ol{padding-left:22px;margin:6px 0}#tutDlg .bd li{margin:5px 0}#tutDlg .bd h4{margin:14px 0 4px}' +
    '#tutDlg .ft{display:flex;align-items:center;gap:8px;padding:10px 16px 14px;border-top:1px solid var(--line)}#tutDlg .dots{flex:1;display:flex;gap:6px;justify-content:center}#tutDlg .dots i{width:8px;height:8px;border-radius:50%;background:var(--line)}#tutDlg .dots i.on{background:var(--blue)}' +
    '#tutDlg .nb{font:inherit;font-weight:600;min-height:44px;padding:6px 16px;border-radius:12px;border:1.5px solid var(--blue);background:transparent;color:var(--blue);cursor:pointer}#tutDlg .nb.main{background:var(--blue);color:#fff}#tutDlg .nb[hidden]{display:none}#tutDlg .nb:focus-visible,#tutDlg .tab:focus-visible{outline:3px solid var(--red);outline-offset:2px}' +
    '#tutDlg .tabs{display:flex;gap:6px;margin:8px 0}#tutDlg .tab{font:inherit;flex:1;min-height:42px;border-radius:10px;border:1.5px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer;font-weight:600}#tutDlg .tab[aria-selected=true]{background:var(--blue);border-color:var(--blue);color:#fff}' +
    '#tutDlg .tip{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:8px 12px;margin:10px 0;font-size:14px}';
  document.head.appendChild(css);

  var HOME_SAFARI = '<ol><li>Öffne die App in <b>Safari</b> (den Link zu Prüfungen 9d) und melde dich bei Claude an, falls du gefragt wirst.</li><li>Tippe oben rechts (iPad) bzw. unten in der Mitte (iPhone) auf <b>Teilen</b> – das Quadrat mit dem Pfeil nach oben ⬆️.</li><li>Scrolle im Menü nach unten und tippe auf <b>„Zum Home-Bildschirm“</b>.</li><li>Gib als Namen z. B. <b>Prüfungen 9d</b> ein und tippe oben rechts auf <b>„Hinzufügen“</b>.</li><li>Fertig: Das Symbol liegt jetzt auf deinem Home-Bildschirm und öffnet die App direkt.</li></ol>';
  var HOME_FIREFOX = '<ol><li>Öffne die App in <b>Firefox</b> (den Link zu Prüfungen 9d) und melde dich bei Claude an, falls du gefragt wirst.</li><li>Tippe auf das <b>Menü</b> ☰ (drei Striche, je nach Version oben rechts oder unten rechts).</li><li>Tippe auf <b>„Teilen“</b> und dann im iPad-Teilen-Menü auf <b>„Zum Home-Bildschirm“</b>. In manchen Firefox-Versionen steht <b>„Zum Home-Bildschirm hinzufügen“</b> direkt im Menü.</li><li>Namen eingeben (z. B. <b>Prüfungen 9d</b>) und auf <b>„Hinzufügen“</b> tippen.</li><li>Fertig: Das Symbol liegt auf deinem Home-Bildschirm.</li></ol><p class="tip">Klappt es in Firefox nicht, nimm Safari – dort geht es auf jedem iPad.</p>';

  var PAGES = [
    { t: '👋 Willkommen bei Prüfungen 9d', h: '<p>Die App hilft dir, dich auf <b>Schulaufgaben, Exen und Tests</b> vorzubereiten – mit fertigem Lernplan, Übungen und allem, was die Klasse weiß.</p><p>In 2 Minuten zeigt dir diese Anleitung, was die App kann und was <b>du selbst</b> tun musst, damit sie gut funktioniert.</p><p class="tip">Du findest die Anleitung jederzeit wieder unter ⚙️ Einstellungen → Hilfe.</p>' },
    { t: '📅 Was die App für dich macht', h: '<ul><li><b>Start:</b> was du heute lernen solltest, was überfällig ist, die nächste Stunde, Vertretungen und die Hausaufgaben der Klasse.</li><li><b>Kalender:</b> alle Prüfungen mit Stoff und einem Lernplan, der sich nach deinen freien Tagen richtet.</li><li><b>Stunden:</b> Stundenplan mit Vertretungen und was in der letzten Stunde dran war.</li><li><b>Üben:</b> Lerneinheiten, Quiz, Karteikarten, Schreibaufgaben und Probetests mit Note.</li><li><b>Noten:</b> Notenrechner mit Schnitt pro Fach und Gesamtschnitt.</li></ul>' },
    { t: '🏆 Punkte, Ranglisten und Spiele', h: '<ul><li>Für jede Übung bekommst du <b>Punkte</b>. Es gibt eine Wochen-Rangliste, eine fürs ganze Schuljahr und eine <b>Notenrangliste</b> mit Klassenschnitt.</li><li>Die 🔥 zählt, an wie vielen Tagen hintereinander du gelernt hast.</li><li><b>Lernpartner:</b> Wenn du willst, sehen deine Freunde, ob du gerade lernst, und können dich anspornen.</li><li><b>Spiele</b> (z. B. Schach): Je 10 Minuten echtes Lernen gibt dir 1 Guthaben für ein Spiel allein oder gegen den Computer. Zusammen spielen ist gratis.</li><li>⚑ <b>Melden:</b> Fehler, falscher Stoff oder Probleme? Oben auf die Fahne tippen.</li></ul>' },
    { t: '✋ Was du selbst tun musst', h: '<p>Damit die App gut für dich funktioniert:</p><ol><li><b>Angaben richtig setzen:</b> deine Klasse und Religion/Ethik (⚙️ → Deine Angaben) – sonst siehst du falsche Prüfungen.</li><li><b>Nutzernamen wählen</b> (⚙️ → Profil), damit du Punkte sammelst und in den Ranglisten stehst.</li><li><b>Jeden Tag die Aufgaben von „Heute lernen“ machen</b> und abhaken – der Lernplan baut darauf auf.</li><li><b>Noten eintragen</b> (oben „Noten“), dann stimmen dein Schnitt und die Notenrangliste.</li><li><b>Hausaufgaben eintragen</b>, gern mit Foto vom Arbeitsblatt – das hilft der ganzen Klasse.</li><li><b>Stoff einreichen</b> (Kalender → 📥), wenn bei einer Prüfung der Stoff fehlt. Daraus entstehen Übungen für alle.</li></ol>' },
    { t: '📲 App auf den Home-Bildschirm', home: true },
    { t: '💶 Kosten', cost: true, h: '<ul><li>Wer schon vor dem 2.12.2026 dabei war, nutzt die App <b>kostenlos</b>.</li><li>Neu dabei? Du hast <b>7 Tage Probezeit</b>. Danach kostet die App <b>1 € pro Woche</b> (4 € für 4 Wochen) oder als <b>Jahresabo 50 € statt 52 €</b> (2 Wochen geschenkt).</li><li>Für jede Person, die mit <b>deinem Einladungscode</b> neu dazukommt, bekommst du <b>14 Tage gratis</b>. Den Code siehst du auf der Startseite.</li><li>Zum Bezahlen schreib <b>Sebastian Steinberger auf Teams</b> an.</li></ul><p class="tip">Viel Erfolg beim Lernen! 🍀</p>' }
  ];

  var dlg = null, page = 0, browser = 'safari', onlyHome = false;
  /* Kosten nur so zeigen, wie sie für die Person gelten: Kostenlose sehen nur „kostenlos“, Zahlende nur Probezeit und Preise */
  function costHtml(p) {
    var st = null; try { st = window.ABO_STATE ? window.ABO_STATE() : null; } catch (e) {}
    if (st === 'free') return '<p>Du warst schon vor dem 2.12.2026 dabei – für dich ist die App <b>kostenlos</b>. 🎉</p><p class="tip">Viel Erfolg beim Lernen! 🍀</p>';
    var md = null; try { md = window.ABO_MODE ? window.ABO_MODE() : null; } catch (e) {}
    if (md !== 'monat' && st !== 'owner') return '<ul><li>Du hast <b>7 Tage Probezeit</b>.</li><li>Danach zahlst du den <b>Gründer-Preis: einmal 10 €</b>.</li><li>Das gilt, bis wir auf Wochenpreise umstellen (frühestens ab 20 Zahlenden). Dann werden deine 10 € zu <b>20 € Guthaben</b> – das sind 20 Wochen gratis. Danach kostet die App 1 € pro Woche.</li><li>Zahlt jemand mit <b>deinem Einladungscode</b> ebenfalls 10 €, bekommst du <b>3 € bar</b>. Den Code siehst du auf der Startseite.</li><li>Zum Bezahlen schreib <b>Sebastian Steinberger auf Teams</b> an.</li></ul><p class="tip">Viel Erfolg beim Lernen! 🍀</p>';
    if (st === 'pay') return p.h.replace(/<li>Wer schon vor dem 2\.12\.2026 dabei war[^]*?<\/li>/, '').replace('Neu dabei? Du hast', 'Du hast');
    return p.h;
  }
  function homeHtml() { return '<p>So öffnest du die App wie eine echte App mit einem Tipp:</p><div class="tabs" role="tablist"><button type="button" class="tab" role="tab" data-tutb="safari" aria-selected="' + (browser === 'safari') + '">Safari</button><button type="button" class="tab" role="tab" data-tutb="firefox" aria-selected="' + (browser === 'firefox') + '">Firefox</button></div>' + (browser === 'safari' ? HOME_SAFARI : HOME_FIREFOX); }
  function draw() {
    if (!dlg) return;
    var list = onlyHome ? [PAGES[4]] : PAGES, p = list[page], last = page === list.length - 1;
    dlg.innerHTML = '<div class="sh" role="dialog" aria-modal="true" aria-labelledby="tutH"><div class="hd"><h3 id="tutH">' + p.t + '</h3><button type="button" class="x" data-tutx aria-label="Anleitung schließen">×</button></div><div class="bd">' + (p.home ? homeHtml() : p.cost ? costHtml(p) : p.h) + '</div>' +
      '<div class="ft"><button type="button" class="nb" data-tutgo="-1"' + (page ? '' : ' hidden') + '>Zurück</button><div class="dots" aria-hidden="true">' + (list.length > 1 ? list.map(function (x, i) { return '<i class="' + (i === page ? 'on' : '') + '"></i>'; }).join('') : '') + '</div><button type="button" class="nb main" data-tutgo="1">' + (last ? 'Fertig' : 'Weiter') + '</button></div></div>';
    var b = dlg.querySelector('[data-tutgo="1"]'); if (b) b.focus();
  }
  function open(home) { onlyHome = !!home; page = 0; try { localStorage.setItem(KEY, '1'); } catch (e) {} /* gilt als gesehen, sobald sie einmal offen war – wird über das Konto auf alle Geräte übertragen */ if (!dlg) { dlg = document.createElement('div'); dlg.id = 'tutDlg'; document.body.appendChild(dlg); } draw(); }
  function close() { if (dlg) { dlg.remove(); dlg = null; } try { localStorage.setItem(KEY, '1'); } catch (e) {} }
  window.TUT = { open: open };

  document.addEventListener('click', function (ev) {
    var t = ev.target; if (!t.closest) return;
    var o = t.closest('[data-tut]'); if (o) { ev.preventDefault(); ev.stopPropagation(); open(o.dataset.tut === 'home'); return; }
    if (!dlg || !dlg.contains(t)) return;
    if (t === dlg || t.closest('[data-tutx]')) return close();
    var b = t.closest('[data-tutb]'); if (b) { browser = b.dataset.tutb; draw(); return; }
    var g = t.closest('[data-tutgo]'); if (g) { var n = onlyHome ? 1 : PAGES.length; page += +g.dataset.tutgo; if (page >= n) return close(); if (page < 0) page = 0; draw(); }
  }, true);
  document.addEventListener('keydown', function (ev) { if (dlg && ev.key === 'Escape') close(); });

  /* einmal automatisch zeigen, sobald die Startfragen beantwortet sind */
  function seen() { try { return !!localStorage.getItem(KEY); } catch (e) { return true; } }
  function ready() { try { return !!JSON.parse(localStorage.getItem('klasse-prefs') || 'null'); } catch (e) { return false; } }
  var tries = 0, iv = setInterval(function () {
    if (seen() || ++tries > 600) return clearInterval(iv);
    if (ready() && !document.body.classList.contains('setup') && !document.getElementById('aboLock')) { clearInterval(iv); setTimeout(function () { if (!seen()) open(false); }, 7000); } /* erst warten, bis der Konto-Abgleich da ist */
  }, 1000);
})();
