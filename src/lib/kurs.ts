// Lädt alle Kapitel aus src/content/kurs/*.json (Dateiname bestimmt die Reihenfolge).
export type Pfeil = string; // "e2e4" blau, "!e2e4" rot
export interface Schritt { m: string; n?: string; g?: string; a?: Pfeil[]; h?: string[]; bad?: { m: string[]; g?: string; n: string; ok?: 1 } }
export interface Aufgabe { fen?: string; q: string; sol: string[]; alt?: string[]; goal?: 'mate'; hint?: string }
export interface Lektion { id: string; t: string; d: string; type?: 'explore' | 'puzzle'; fen?: string; flip?: boolean; start?: { n?: string; a?: Pfeil[]; h?: string[] }; steps?: Schritt[]; puzzle?: Aufgabe }
export interface Kapitel { titel: string; lektionen: Lektion[] }

const dateien = import.meta.glob<{ default: Kapitel }>('../content/kurs/*.json', { eager: true });
export const kapitel: Kapitel[] = Object.keys(dateien).sort().map((k) => dateien[k].default);
export const lektionen = kapitel.flatMap((k) => k.lektionen.map((l) => ({ ...l, kapitel: k.titel })));
export const anzahlAufgaben = lektionen.filter((l) => l.puzzle).length;
