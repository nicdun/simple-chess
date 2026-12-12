<script lang="ts">
  let { open = false }: { open?: boolean } = $props();
  const rows: [string, string][] = [["1.", "Zugnummer: Weiß macht seinen 1. Zug, z. B. 1.e4. „3.“ ist der dritte Zug von Weiß."], ["1…", "Drei Punkte: Schwarz antwortet im selben Zug, z. B. 1…e5. „3…“ ist der dritte Zug von Schwarz."], ["e4", "Bauernzug: nur das Zielfeld, ohne Buchstaben."], ["K D T L S", "König, Dame, Turm, Läufer, Springer. Englisch: K Q R B N."], ["Sf3", "Figur und Zielfeld: Springer zieht nach f3."], ["x", "schlägt: Lxc6 heißt „Läufer schlägt auf c6“."], ["dxc6", "Ein Bauer schlägt: Linie, von der er kommt, dann x und Zielfeld."], ["Sbd7", "Können zwei gleiche Figuren hin, steht die Ausgangslinie (oder Reihe) dabei: der Springer von der b-Linie."], ["+", "Schach."], ["#", "Schachmatt."], ["O-O", "Kurze Rochade (Königsseite). O-O-O: lange Rochade. Oft auch 0-0 geschrieben."], ["e8=D", "Bauernumwandlung, hier in eine Dame."], ["e.p.", "en passant: Bauer schlägt im Vorbeigehen."], ["!", "guter Zug"], ["!!", "brillanter Zug"], ["?", "Fehler"], ["??", "grober Fehler, ein Patzer"], ["!?", "interessanter Zug, riskant"], ["?!", "zweifelhafter Zug"], ["1–0", "Ergebnis: Weiß gewinnt. 0–1: Schwarz gewinnt. ½–½: remis."]];
</script>

<details class="ref" {open}>
  <summary>Alle Zeichen der Notation</summary>
  <table>
    <tbody>
      {#each rows as [z, t]}<tr><td>{z}</td><td>{t}</td></tr>{/each}
    </tbody>
  </table>
</details>

<style>
  .ref{margin-top:18px;border-top:1px solid var(--line);padding-top:10px}
  summary{font-weight:700;cursor:pointer;min-height:44px;display:flex;align-items:center}
  table{border-collapse:collapse;width:100%;font-size:15px}
  td{padding:6px 8px 6px 0;border-bottom:1px solid var(--line);vertical-align:top}
  td:first-child{font:700 15px Archivo,sans-serif;white-space:nowrap;color:var(--gr2);width:6.5em}
</style>
