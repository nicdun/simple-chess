# Schach lernen

Interaktiver Schachkurs auf Deutsch: Lektionen mit animiertem Brett, Pfeilen, Fehlervarianten („Falscher Zug“) und Aufgaben zum Selbstlösen.

Live: https://nicdun.github.io/simple-chess/

## Technik

- [Astro](https://astro.build) erzeugt eine statische Seite pro Lektion.
- [Svelte 5](https://svelte.dev) für das interaktive Brett (`src/components/Board.svelte`) und die Lektionsansicht (`src/components/Lesson.svelte`).
- [chess.js](https://github.com/jhlywa/chess.js) prüft alle Züge.
- Kein Backend: Der Fortschritt liegt im `localStorage` des Browsers.

## Entwickeln

```sh
npm install
npm run dev            # http://localhost:4321/simple-chess/
npm run check:lessons  # prüft alle Züge, Fehlervarianten und Lösungen
npm run build          # statische Seite nach dist/
```

## Lektionen bearbeiten

Jedes Kapitel ist eine JSON-Datei in `src/content/kurs/`; der Dateiname bestimmt die Reihenfolge. Eine Lektion sieht so aus:

```json
{
  "id": "gabel",
  "t": "Die Gabel",
  "d": "Kurzbeschreibung",
  "fen": "q3k3/8/8/1N6/8/8/8/4K3 w - - 0 1",
  "start": { "n": "Text vor dem ersten Zug", "h": ["a8", "e8"] },
  "steps": [
    { "m": "Nc7+", "g": "!", "n": "Erklärung", "a": ["!c7e8", "c7a8"],
      "bad": { "m": ["Nd6+", "Kd7"], "g": "?", "n": "Warum das schlecht ist" } }
  ],
  "puzzle": { "q": "Aufgabe", "sol": ["Nc7+"], "alt": [], "goal": "mate", "hint": "Tipp" }
}
```

- `m`: Züge in englischer Kurznotation (Nf3, O-O, a8=Q); angezeigt wird deutsch (Sf3).
- `g`: Bewertungszeichen wie `!`, `??`.
- `a`: Pfeile, `e2e4` blau, `!e2e4` rot. `h`: hervorgehobene Felder.
- `bad`: Fehlvariante statt dieses Zugs; mit `"ok": 1` wird sie als „Besser wäre“ gezeigt.
- `type`: `"puzzle"` für reine Aufgaben, `"explore"` für die Gangarten-Lektion.

## Deploy

Jeder Push auf `main` baut und veröffentlicht die Seite über GitHub Actions (`.github/workflows/deploy.yml`). Einmalig nötig: In den Repo-Einstellungen unter **Settings → Pages → Source** „GitHub Actions“ wählen.
