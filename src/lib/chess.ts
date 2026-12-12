import { Chess, type Move } from 'chess.js';

export type Piece = { type: string; color: 'w' | 'b' };
export type Pieces = Record<string, Piece>;

export const PC: Record<string, string> = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
export const NAME: Record<string, string> = { k: 'König', q: 'Dame', r: 'Turm', b: 'Läufer', n: 'Springer', p: 'Bauer' };
const DE: Record<string, string> = { Q: 'D', R: 'T', B: 'L', N: 'S' };

/** Englische Kurznotation (Nf3) in deutsche (Sf3). */
export const de = (san: string) => san.replace(/[QRBN]/g, (c) => DE[c]);

export function pieces(g: Chess): Pieces {
  const o: Pieces = {};
  for (const row of g.board()) for (const p of row) if (p) o[p.square] = { type: p.type, color: p.color };
  return o;
}

/** Feld des Königs, der im Schach steht, sonst null. */
export function checkSquare(g: Chess): string | null {
  if (!g.inCheck()) return null;
  return g.findPiece({ type: 'k', color: g.turn() })[0] ?? null;
}

/** Zug in Kurznotation ausführen; null statt Exception bei ungültigem Zug. */
export function tryMove(g: Chess, m: string | { from: string; to: string; promotion?: string }): Move | null {
  try { return g.move(m); } catch { return null; }
}

/** Zugnummer-Etikett für den k-ten Halbzug ab einer Stellung: "3." oder "3…". */
export function labeler(fen?: string) {
  const parts = (fen ?? new Chess().fen()).split(' ');
  const fm = +parts[5] || 1, bl = parts[1] === 'b';
  return (k: number) => {
    const n = fm + Math.floor((k + (bl ? 1 : 0)) / 2);
    return (k + (bl ? 1 : 0)) % 2 === 0 ? n + '.' : n + '…';
  };
}

/* Erkunden-Modus: Gangarten einer einzelnen Figur auf leerem Brett (ohne Könige, daher eigene Logik). */
const DIRS: Record<string, number[][]> = {
  r: [[1, 0], [-1, 0], [0, 1], [0, -1]],
  b: [[1, 1], [1, -1], [-1, 1], [-1, -1]],
  n: [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]],
};
DIRS.q = [...DIRS.r, ...DIRS.b];
DIRS.k = DIRS.q;

export function exploreMoves(type: string, from: string, enemies: string[]): string[] {
  const f = from.charCodeAt(0) - 97, r = +from[1] - 1, out: string[] = [];
  const name = (x: number, y: number) => String.fromCharCode(97 + x) + (y + 1);
  const ok = (x: number, y: number) => x >= 0 && x < 8 && y >= 0 && y < 8;
  if (type === 'p') {
    if (ok(f, r + 1) && !enemies.includes(name(f, r + 1))) {
      out.push(name(f, r + 1));
      if (r === 1 && !enemies.includes(name(f, 3))) out.push(name(f, 3));
    }
    for (const d of [-1, 1]) if (ok(f + d, r + 1) && enemies.includes(name(f + d, r + 1))) out.push(name(f + d, r + 1));
    return out;
  }
  const slide = 'qrb'.includes(type);
  for (const [dx, dy] of DIRS[type]) {
    let x = f + dx, y = r + dy;
    while (ok(x, y)) {
      out.push(name(x, y));
      if (!slide || enemies.includes(name(x, y))) break;
      x += dx; y += dy;
    }
  }
  return out;
}

/* Fortschritt im Browser (localStorage). */
const KEY = 'schachkurs1';
export type Progress = { seen: Record<string, 1>; solved: Record<string, 1> };
export function loadProgress(): Progress {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { seen: p.seen || {}, solved: p.solved || {} };
  } catch { return { seen: {}, solved: {} }; }
}
export function mark(kind: 'seen' | 'solved', id: string) {
  const p = loadProgress();
  p[kind][id] = 1;
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* privat-Modus */ }
  window.dispatchEvent(new CustomEvent('kurs-progress'));
}

export { Chess };
