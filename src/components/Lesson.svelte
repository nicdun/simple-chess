<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import Board from './Board.svelte';
  import { Chess, de, pieces, checkSquare, tryMove, labeler, exploreMoves, mark, PC, NAME, type Pieces } from '../lib/chess';
  import RefTable from './RefTable.svelte';
  import type { Lektion } from '../lib/kurs';

  let { lesson, kapitel, next = null }: { lesson: Lektion; kapitel: string; next?: { url: string; t: string } | null } = $props();

  type Pos = { pcs: Pieces; last?: { from: string; to: string }; san?: string; lab?: string; num?: string; ck: string | null; bad?: Pos[] };
  type Mode = 'line' | 'puzzle' | 'explore';

  // ---------- Zugfolge vorberechnen ----------
  function build(): Pos[] {
    if (!lesson.steps) return [];
    const g = new Chess(lesson.fen), lab = labeler(lesson.fen), bl = g.turn() === 'b';
    const out: Pos[] = [{ pcs: pieces(g), ck: checkSquare(g) }];
    lesson.steps.forEach((s, k) => {
      const before = g.fen(), mv = tryMove(g, s.m);
      if (!mv) { console.error('Ungültiger Zug', lesson.id, s.m); return; }
      const p: Pos = { pcs: pieces(g), last: mv, san: de(mv.san) + (s.g ?? ''), lab: lab(k), num: (k + (bl ? 1 : 0)) % 2 === 0 || k === 0 ? lab(k) : '', ck: checkSquare(g) };
      if (s.bad) {
        const b = new Chess(before);
        p.bad = [];
        s.bad.m.forEach((x, j) => {
          const r = tryMove(b, x);
          if (!r) { console.error('Ungültige Fehlvariante', lesson.id, x); return; }
          p.bad!.push({ pcs: pieces(b), last: r, san: de(r.san) + (j === 0 ? (s.bad!.g ?? '?') : ''), lab: lab(k + j), ck: checkSquare(b) });
        });
      }
      out.push(p);
    });
    return out;
  }
  const pos = build();
  const badText = (l: Pos[]) => l.map((m, j) => (j === 0 || m.lab!.endsWith('.') ? m.lab : '') + m.san!).join(' ');

  // ---------- Zustand ----------
  let mode = $state<Mode>(lesson.type === 'explore' ? 'explore' : lesson.type === 'puzzle' ? 'puzzle' : 'line');
  let flip = $state(!!lesson.flip);
  let ply = $state(0);
  let playing = $state(false);
  let badView = $state<{ k: number; j: number } | null>(null);
  let anim = $state<{ from: string; to: string; key: number } | null>(null);
  let animKey = 0;
  const animate = (m?: { from: string; to: string }) => { anim = m ? { from: m.from, to: m.to, key: ++animKey } : null; };
  let timer: ReturnType<typeof setInterval> | undefined, badTimer: ReturnType<typeof setTimeout> | undefined;

  // Aufgaben
  let pg = $state<Chess | null>(null);
  let pzFen = $state('');
  let pzI = $state(0), pzSel = $state<string | null>(null), pzDone = $state(false), pzBusy = $state(false), pzHint = $state<string[]>([]);
  let pzLast = $state<{ from: string; to: string } | null>(null);
  let msg = $state(''), msgCls = $state('');

  // Erkunden
  let exT = $state('q'), exS = $state('d4'), exEn = $state<string[]>([]), exPromo = $state(false);

  // ---------- Zugfolge ----------
  function go(n: number, withAnim = false) {
    clearTimeout(badTimer); badView = null;
    ply = Math.max(0, Math.min(pos.length - 1, n));
    animate(withAnim ? pos[ply].last : undefined);
  }
  function stop() { if (timer) clearInterval(timer); timer = undefined; playing = false; }
  function play() {
    if (playing) return stop();
    if (ply >= pos.length - 1) go(0);
    playing = true;
    go(ply + 1, true);
    timer = setInterval(() => { if (ply >= pos.length - 1) stop(); else go(ply + 1, true); }, 1500);
  }
  function showBad(k: number) {
    stop(); clearTimeout(badTimer);
    badView = { k, j: -1 }; animate();
    const l = pos[k].bad!;
    const next = () => {
      if (!badView) return;
      badView = { k, j: badView.j + 1 };
      animate(l[badView.j].last);
      if (badView.j < l.length - 1) badTimer = setTimeout(next, 1100);
    };
    badTimer = setTimeout(next, 450);
  }

  // ---------- Aufgaben ----------
  function initPuzzle() {
    const p = lesson.puzzle!;
    stop(); clearTimeout(badTimer); badView = null;
    mode = 'puzzle';
    const g = new Chess(p.fen ?? lesson.fen);
    pg = g; pzFen = g.fen(); flip = g.turn() === 'b';
    pzI = 0; pzSel = null; pzDone = false; pzBusy = false; pzHint = []; pzLast = null; animate();
    msg = `<span class="mv">${g.turn() === 'w' ? 'Du spielst Weiß' : 'Du spielst Schwarz'}</span>${p.q} Klicke eine Figur an, dann das Zielfeld.`; msgCls = '';
  }
  const sync = () => { pzFen = pg!.fen(); };
  function finish(san: string, shown = false) {
    pzDone = true;
    if (!shown) mark('solved', lesson.id);
    msgCls = shown ? '' : 'good';
    msg = `<span class="mv">${de(san)}${shown ? '' : '!'}</span>${shown ? 'So geht es. Probier es mit „Neu starten“ selbst.' : 'Gelöst! ' + (pg!.isCheckmate() ? 'Matt.' : 'Damit gewinnst du Material.')}`;
  }
  function puzzleClick(s: string) {
    if (!pg || pzDone || pzBusy) return;
    const ms = pg.moves({ verbose: true });
    if (pzSel) {
      const cand = ms.filter((m) => m.from === pzSel && m.to === s);
      if (cand.length) return userMove(cand.find((m) => m.promotion === 'q') ?? cand[0]);
    }
    pzSel = ms.some((m) => m.from === s) && pzSel !== s ? s : null;
    pzHint = [];
  }
  function userMove(m: { from: string; to: string; promotion?: string }) {
    const g = pg!, p = lesson.puzzle!;
    const mv = tryMove(g, { from: m.from, to: m.to, promotion: m.promotion })!;
    pzSel = null; pzHint = []; pzLast = mv; animate(mv); sync();
    const ok = mv.san === p.sol[pzI] || (pzI === 0 && (p.alt ?? []).includes(mv.san)) || (p.goal === 'mate' && g.isCheckmate());
    if (!ok) {
      pzBusy = true; msgCls = 'bad';
      msg = `<span class="mv">${de(mv.san)}?</span>Das ist nicht der stärkste Zug. Versuch es noch einmal.`;
      setTimeout(() => { g.undo(); pzLast = null; pzBusy = false; animate(); sync(); }, 1100);
      return;
    }
    pzI++;
    if (pzI >= p.sol.length || g.isCheckmate()) return finish(mv.san);
    pzBusy = true; msgCls = 'good';
    msg = `<span class="mv">${de(mv.san)}!</span>Richtig. Der Gegner antwortet …`;
    setTimeout(() => {
      const r = tryMove(g, p.sol[pzI])!;
      pzI++; pzLast = r; pzBusy = false; animate(r); sync();
      msg = `<span class="mv">${de(r.san)}</span>Und jetzt? Finde den nächsten Zug.`;
    }, 900);
  }
  function hint() {
    if (!pg || pzDone || pzBusy) return;
    const t = tryMove(new Chess(pg.fen()), lesson.puzzle!.sol[pzI]);
    if (!t) return;
    pzSel = null; pzHint = [t.from];
    msgCls = ''; msg = `<span class="mv">Tipp</span>${lesson.puzzle!.hint ?? ''} Die markierte Figur zieht.`;
  }
  function solve() {
    if (!pg || pzDone || pzBusy) return;
    pzBusy = true;
    const step = () => {
      const r = tryMove(pg!, lesson.puzzle!.sol[pzI])!;
      pzI++; pzLast = r; animate(r); sync();
      if (pzI >= lesson.puzzle!.sol.length) { pzBusy = false; finish(r.san, true); } else setTimeout(step, 900);
    };
    step();
  }

  // ---------- Erkunden ----------
  function initExplore(t: string) {
    exT = t; exS = t === 'p' ? 'e2' : 'd4'; exEn = t === 'p' ? ['d3'] : []; exPromo = false; animate();
  }
  function exploreClick(s: string) {
    if (!exploreMoves(exT, exS, exEn).includes(s)) return;
    const from = exS;
    exEn = exEn.filter((e) => e !== s); exS = s; exPromo = false;
    if (exT === 'p' && s[1] === '8') { exT = 'q'; exPromo = true; }
    animate({ from, to: s });
  }
  const INFO: Record<string, [string, string]> = {
    k: ['unbezahlbar', 'Ein Feld in jede Richtung. Er darf nie auf ein angegriffenes Feld ziehen.'],
    q: ['9 Bauern', 'Beliebig weit gerade und schräg. Die stärkste Figur.'],
    r: ['5 Bauern', 'Beliebig weit gerade, entlang Reihen und Linien. Stark auf offenen Linien.'],
    b: ['3 Bauern', 'Beliebig weit schräg. Er bleibt immer auf seiner Feldfarbe.'],
    n: ['3 Bauern', 'Im L: zwei Felder gerade, eins zur Seite. Als einzige Figur springt er über andere.'],
    p: ['1 Bauer', 'Ein Feld vorwärts, aus der Grundstellung auch zwei. Er schlägt schräg nach vorn, hier den schwarzen Bauern d3.'],
  };

  // ---------- Ansicht ----------
  const cur = $derived(pos[ply]);
  const step = $derived(ply && lesson.steps ? lesson.steps[ply - 1] : lesson.start ?? {});
  const bk = $derived(mode === 'line' && pos.length ? (cur?.bad ? ply : pos[ply + 1]?.bad ? ply + 1 : null) : null);
  const bs = $derived(bk != null ? lesson.steps![bk - 1] : null);

  const view = $derived.by(() => {
    if (mode === 'explore') {
      const pcs: Pieces = { [exS]: { type: exT, color: 'w' } };
      for (const e of exEn) pcs[e] = { type: 'p', color: 'b' };
      return { pieces: pcs, dots: exploreMoves(exT, exS, exEn), sel: exS };
    }
    if (mode === 'puzzle' && pg) {
      void pzFen;
      return { pieces: pieces(pg), last: pzLast, ck: checkSquare(pg), sel: pzSel, hl: pzHint, dots: pzSel ? pg.moves({ verbose: true }).filter((m) => m.from === pzSel).map((m) => m.to) : [] };
    }
    if (badView) {
      const b = badView.j < 0 ? pos[badView.k - 1] : pos[badView.k].bad![badView.j];
      return { pieces: b.pcs, last: b.last ?? null, ck: b.ck, bad: badView.j >= 0 && !lesson.steps![badView.k - 1].bad!.ok };
    }
    if (!cur) return { pieces: {} };
    return { pieces: cur.pcs, last: cur.last ?? null, ck: cur.ck, arrows: step.a, hl: step.h };
  });

  function onsquare(s: string) {
    if (mode === 'explore') exploreClick(s);
    else if (mode === 'puzzle') puzzleClick(s);
  }
  function onkey(e: KeyboardEvent) {
    if (mode !== 'line' || (e.target as HTMLElement).closest('input,textarea')) return;
    if (e.key === 'ArrowRight') { stop(); go(ply + 1, true); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { stop(); go(ply - 1); e.preventDefault(); }
  }

  onMount(() => {
    mark('seen', lesson.id);
    if (location.hash === '#aufgabe' && lesson.puzzle) initPuzzle();
  });
  if (mode === 'puzzle') initPuzzle();
  onDestroy(() => { stop(); clearTimeout(badTimer); });
</script>

<svelte:window onkeydown={onkey} />

<div class="lesson">
  <section class="stage">
    <Board {...view} {flip} {anim} clickable={mode !== 'line'} {onsquare} />
  </section>

  <aside class="panel">
    <p class="chap">{kapitel}</p>
    <h1>{lesson.t}</h1>
    <p class="intro">{lesson.d}</p>
    {#if lesson.steps && lesson.puzzle}
      <div class="tabs">
        <button class:on={mode === 'line'} onclick={() => { mode = 'line'; flip = !!lesson.flip; go(0); }}>Ansehen</button>
        <button class:on={mode === 'puzzle'} onclick={initPuzzle}>Selbst lösen</button>
      </div>
    {/if}

    {#if mode === 'explore'}
      <div class="note"><span class="mv">{exPromo ? 'Umwandlung!' : `${NAME[exT]} · Wert ${INFO[exT][0]}`}</span>{exPromo ? 'Der Bauer hat die letzte Reihe erreicht und wird zur Dame.' : INFO[exT][1]}</div>
      <div class="pieces">
        {#each ['k', 'q', 'r', 'b', 'n', 'p'] as t}
          <button class:on={t === exT} onclick={() => initExplore(t)}><b>{PC[t]}&#xFE0E;</b>{NAME[t]}</button>
        {/each}
      </div>
    {:else if mode === 'puzzle'}
      <div class="note {msgCls}" aria-live="polite">{@html msg}</div>
      <div class="ctl">
        <button onclick={hint} disabled={pzDone}>Tipp</button>
        <button onclick={solve} disabled={pzDone}>Lösung zeigen</button>
        <button onclick={initPuzzle}>Neu starten</button>
      </div>
    {:else if badView}
      {@const s = lesson.steps![badView.k - 1]}
      <div class="note {s.bad!.ok ? 'good' : 'bad'}" aria-live="polite"><span class="mv">{s.bad!.ok ? 'Besser' : 'Falsch'}: {badText(pos[badView.k].bad!)}</span>{@html s.bad!.n}</div>
      <div class="ctl">
        <button onclick={() => showBad(badView!.k)}>Nochmal zeigen</button>
        <button class="pri" onclick={() => go(ply)}>Zurück zur Zugfolge</button>
      </div>
    {:else}
      <div class="note" aria-live="polite">
        {#if ply}<span class="mv">{cur.lab}{cur.san}</span>{/if}{@html step.n || (ply === pos.length - 1 ? 'Ende der Zugfolge.' : 'Weiter mit →.')}
        {#if bk != null && bs}<span class="hint">{bk === ply + 1 ? 'Achtung: Im nächsten Zug lauert ein Fehler. ' : ''}{bs.bad!.ok ? 'Wie geht es besser? Drück auf „Besser wäre“.' : 'Und wenn man anders zieht? Drück auf „Falscher Zug“.'}</span>{/if}
      </div>
      <div class="ctl">
        {#if bk != null && bs}
          <button class="warn" class:okb={bs.bad!.ok} onclick={() => showBad(bk!)}>{bs.bad!.ok ? 'Besser wäre' : 'Falscher Zug'}: {pos[bk].bad![0].lab}{pos[bk].bad![0].san}</button>
        {/if}
        <button aria-label="Zum Anfang" disabled={!ply} onclick={() => { stop(); go(0); }}>⏮</button>
        <button aria-label="Zurück" disabled={!ply} onclick={() => { stop(); go(ply - 1); }}>◀</button>
        <button class="pri" onclick={play}>{playing ? 'Pause' : 'Abspielen'}</button>
        <button aria-label="Weiter" disabled={ply >= pos.length - 1} onclick={() => { stop(); go(ply + 1, true); }}>▶</button>
        <button aria-label="Zum Ende" disabled={ply >= pos.length - 1} onclick={() => { stop(); go(pos.length - 1); }}>⏭</button>
        <button onclick={() => (flip = !flip)}>Brett drehen</button>
      </div>
      <div class="moves">
        {#each pos.slice(1) as p, k}
          {#if p.num}<span>{p.num}</span>{/if}
          <button class:on={ply === k + 1} class:hb={!!p.bad} title={p.bad ? 'Mit Fehlervariante' : undefined} onclick={() => { stop(); go(k + 1, k + 1 === ply + 1); }}>{p.san}</button>
        {/each}
      </div>
      <p class="legend">Blaue Pfeile zeigen Pläne, rote Pfeile Drohungen. Rot markierte Felder zeigen einen falschen Zug, rot unterstrichene Züge haben eine Fehlervariante.</p>
    {/if}
    <RefTable open={lesson.id === 'notation'} />
    {#if next}<a class="next" href={next.url}>Nächste Lektion: {next.t} →</a>{/if}
  </aside>
</div>

<style>
  .lesson{display:contents}
  .panel h1{font:800 clamp(26px,3vw,34px)/1.08 Archivo,sans-serif;letter-spacing:-.02em;margin:2px 0 10px;text-wrap:balance}
  .chap{margin:0;color:var(--gr2);font-weight:700;font-size:14px}
  .intro{margin:0 0 14px}
  .next{display:inline-flex;align-items:center;margin-top:18px;color:var(--gr2);font-weight:700;min-height:44px;text-decoration:none}
  .next:hover{text-decoration:underline}
  .stage{display:flex;justify-content:center}
  .tabs{display:flex;gap:6px;margin:0 0 14px;flex-wrap:wrap}
  .tabs button{border:1px solid var(--line);background:var(--bg);border-radius:999px;padding:8px 16px;min-height:44px;font-weight:600}
  .tabs button.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}
  .note{background:var(--panel);border-left:4px solid var(--gr2);border-radius:4px 10px 10px 4px;padding:14px 16px;min-height:96px;font-size:17px}
  .note.good{border-left-color:#2fa35a}.note.bad{border-left-color:var(--red)}
  .note :global(.mv){font:700 15px Archivo,sans-serif;color:var(--gr2);display:block;margin-bottom:2px}
  .note :global(b){font-weight:700}
  .hint{display:block;margin-top:8px;font-size:15px;color:var(--mut)}
  .ctl{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}
  .ctl button{min-width:48px;min-height:44px;border:1px solid var(--line);background:var(--bg);border-radius:10px;padding:0 14px;font-weight:600}
  .ctl button:hover{border-color:var(--gr2)}
  .ctl button.pri{background:var(--green);color:#fff;border-color:var(--green)}
  .ctl button.warn{border-color:var(--red);color:var(--red);flex-basis:100%;background:color-mix(in srgb,var(--red) 8%,var(--bg))}
  .ctl button.okb{border-color:#2fa35a;color:var(--gr2);background:color-mix(in srgb,#2fa35a 8%,var(--bg))}
  .ctl button[disabled]{opacity:.4;cursor:default}
  .moves{display:flex;flex-wrap:wrap;gap:2px 4px;font-size:15px;line-height:1.9;margin-top:4px}
  .moves span{color:var(--mut);margin-left:4px}
  .moves button{border:0;background:none;padding:0 5px;border-radius:5px;font-weight:600}
  .moves button.hb{box-shadow:inset 0 -2px 0 var(--red)}
  .moves button.on{background:var(--green);color:#fff}
  .pieces{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:14px 0}
  .pieces button{border:1px solid var(--line);background:var(--bg);border-radius:10px;padding:6px 4px;min-height:58px;display:grid;justify-items:center;font-size:14px;font-weight:600;line-height:1.2}
  .pieces button b{font:30px/1 "Noto Sans Symbols 2","Segoe UI Symbol",serif}
  .pieces button.on{border-color:var(--green);box-shadow:inset 0 0 0 2px var(--green)}
  .legend{font-size:14px;color:var(--mut);margin:10px 0 0}
  @media(max-width:640px){.note{min-height:0}}
</style>
