// Prüft alle Lektionen: jeder Zug, jede Fehlervariante und jede Aufgabenlösung muss legal sein.
import { readdirSync, readFileSync } from 'node:fs';
import { Chess } from 'chess.js';

const dir = new URL('../src/content/kurs/', import.meta.url);
let fehler = 0, n = 0;
const play = (fen, moves, wo) => {
  const g = new Chess(fen);
  for (const m of moves) {
    try { g.move(m); } catch { console.error(`✗ ${wo}: ${m} ist nicht legal`); fehler++; return null; }
  }
  return g;
};
for (const f of readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
  const { lektionen } = JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
  for (const l of lektionen) {
    n++;
    if (l.steps) {
      const g = new Chess(l.fen);
      for (const s of l.steps) {
        if (s.bad) play(g.fen(), s.bad.m, `${l.id} Fehlvariante statt ${s.m}`);
        try { g.move(s.m); } catch { console.error(`✗ ${l.id}: ${s.m} ist nicht legal`); fehler++; break; }
      }
    }
    if (l.puzzle) {
      const p = l.puzzle, g = play(p.fen ?? l.fen, p.sol, `${l.id} Aufgabe`);
      if (g && p.goal === 'mate' && !g.isCheckmate()) { console.error(`✗ ${l.id}: Lösung setzt nicht matt`); fehler++; }
    }
  }
}
console.log(fehler ? `${fehler} Fehler in ${n} Lektionen` : `Alle ${n} Lektionen in Ordnung`);
process.exit(fehler ? 1 : 0);
