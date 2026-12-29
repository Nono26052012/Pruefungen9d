/* Rounds: 2D-Arena-Spiel (rounds.html) als Vollbild-Fenster im Spiele-Bereich.
   Allein gegen Bots kostet eine Partie 1 Guthaben, mit Freunden (Raumcode) ist es gratis – wie bei den anderen Spielen.
   Das Fenster hat role="dialog" aria-modal="true": Dadurch lädt die App nicht mitten im Spiel neu (busyNow() in app.html). */
(function () {
  var ov = null, back = null;
  var css = document.createElement('style');
  css.textContent = '#rounds{position:fixed;inset:0;z-index:95;display:flex;flex-direction:column;background:#16242b;color:#f6e8cb}' +
    '#rounds .rdt{flex:none;display:flex;align-items:center;gap:12px;padding:max(4px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) 4px max(12px,env(safe-area-inset-left))}' +
    '#rounds .rdt button{all:unset;cursor:pointer;font-weight:600;font-size:15px;min-height:36px;padding:0 12px;border-radius:10px}#rounds .rdt button:hover{background:#ffffff1f}#rounds .rdt button:focus-visible{outline:3px solid #ffd23f}' +
    '#rounds iframe{flex:1;width:100%;min-height:0;border:0;display:block}';
  document.head.appendChild(css);
  /* Rounds braucht Tastatur und Maus (oder Trackpad) */
  function canPlay() { return !window.matchMedia || matchMedia('(any-pointer:fine)').matches; }
  function card() {
    var ok = canPlay();
    return '<div class="gc"><h3>🔫 Rounds</h3><p class="meta">Arena-Kampf für 2–4 Spieler: Wer verliert, sucht sich eine Karte aus und wird stärker. ' + (ok ? 'Mit Freunden über Raumcode oder gegen Bots.' : 'Geht nur mit Tastatur und Maus, also am besten am Computer.') + '</p><div class="gbtns"><button class="btn main" style="margin:0;width:auto" data-rounds' + (ok ? '' : ' disabled') + '>' + (ok ? 'Spielen' : 'Nur am Computer') + '</button></div></div>';
  }
  function open() {
    if (ov) return; back = document.activeElement;
    ov = document.createElement('div'); ov.id = 'rounds'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Rounds');
    ov.innerHTML = '<div class="rdt"><button type="button" data-rdclose>← Zurück zu den Spielen</button></div><iframe title="Rounds" src="rounds.html?v=202612291800" allow="autoplay"></iframe>';
    var f = ov.querySelector('iframe'); f.addEventListener('load', function () { try { f.contentWindow.focus(); } catch (e) {} });
    document.body.appendChild(ov); document.body.style.overflow = 'hidden';
  }
  function close() {
    if (!ov) return; ov.remove(); ov = null; document.body.style.overflow = '';
    var b = document.getElementById('ghBar'); if (b && window.GH) b.innerHTML = GH.html();
    if (back && back.isConnected) back.focus(); back = null;
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    if (e.target.closest('[data-rounds]')) { e.preventDefault(); open(); }
    else if (e.target.closest('[data-rdclose]')) close();
  });
  window.ROUNDS = {
    card: card, open: open, close: close,
    /* vom Spiel aufgerufen: 1 Guthaben abziehen; false = keins mehr da */
    pay: function () { if (!window.GH) return true; if (GH.credits() < 1) return false; GH.spend(); return true; },
    name: function () { try { var p = JSON.parse(localStorage.getItem('klasse-pts')) || {}; return p.name ? String(p.name).slice(0, 14) : ''; } catch (e) { return ''; } }
  };
})();
