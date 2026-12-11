# Prüfungen 9d – Regeln für Änderungen

## Fenster (Dialoge)
- Jedes neue Fenster ist ein Overlay direkt in `body` (position:fixed; inset:0), dessen Kind das eigentliche Fenster mit `role="dialog" aria-modal="true"` ist (oder das Overlay hat diese Attribute selbst).
- Dann ist es automatisch **im Vollbild** (CSS-Regel „Alle Fenster im Vollbild“ in `app.html`) und zählt beim Neuladen als „Aufgabe läuft“ (`busyNow()` in `app.html`).
- Neue Fenster nicht mit eigener Maximalbreite/-höhe gegen den Vollbild-Modus arbeiten lassen.

## Neuladen
- Die App lädt nie mitten in einer Übung oder einem Spiel neu. Neu laden nur über `window.APP_RELOAD()` – das wartet, bis kein Fenster mehr offen ist und kein Spiel läuft (`window.GAME_BUSY`).
- Wer selbst `location.reload()` aufruft, setzt vorher `sessionStorage['rl-why']` (Grund). Sonst wird es als „vom Browser neu geladen“ gemeldet und in `localStorage['rl-log']` protokolliert.
