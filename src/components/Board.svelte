<script lang="ts">
  import { tick } from 'svelte';
  import { PC, NAME, type Pieces } from '../lib/chess';

  interface Props {
    pieces: Pieces;
    flip?: boolean;
    last?: { from: string; to: string } | null;
    bad?: boolean;
    arrows?: string[];
    hl?: string[];
    dots?: string[];
    sel?: string | null;
    ck?: string | null;
    anim?: { from: string; to: string; key: number } | null;
    clickable?: boolean;
    onsquare?: (sq: string) => void;
  }
  let { pieces, flip = false, last = null, bad = false, arrows = [], hl = [], dots = [], sel = null, ck = null, anim = null, clickable = false, onsquare }: Props = $props();

  const FL = 'abcdefgh';
  let board: HTMLDivElement;
  const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const squares = $derived(
    Array.from({ length: 64 }, (_, i) => {
      const r = Math.floor(i / 8), c = i % 8;
      const fc = flip ? 7 - c : c, fr = flip ? r : 7 - r;
      return { s: FL[fc] + (fr + 1), light: (fc + fr) % 2 === 1, rank: c === 0 ? fr + 1 : null, file: r === 7 ? FL[fc] : null };
    })
  );

  function xy(s: string): [number, number] {
    const c = s.charCodeAt(0) - 97, r = 8 - +s[1];
    return flip ? [7 - c, 7 - r] : [c, r];
  }
  function arrowShape(a: string) {
    const red = a[0] === '!', t = red ? a.slice(1) : a;
    const [x1, y1] = xy(t.slice(0, 2)), [x2, y2] = xy(t.slice(2, 4));
    const ax = x1 + 0.5, ay = y1 + 0.5, bx = x2 + 0.5, by = y2 + 0.5;
    const ang = Math.atan2(by - ay, bx - ax), len = Math.hypot(bx - ax, by - ay) - 0.12, ca = Math.cos(ang), sa = Math.sin(ang);
    const ex = ax + ca * (len - 0.34), ey = ay + sa * (len - 0.34), tx = ax + ca * len, ty = ay + sa * len, w = 0.27;
    return { c: red ? '#e5484d' : '#1f6feb', x1: ax + ca * 0.12, y1: ay + sa * 0.12, x2: ex, y2: ey, pts: `${tx},${ty} ${ex - sa * w},${ey + ca * w} ${ex + sa * w},${ey - ca * w}` };
  }

  $effect(() => {
    const a = anim;
    if (!a || reduce) return;
    tick().then(() => {
      const el = board?.querySelector<HTMLElement>(`[data-s="${a.to}"] .pc`);
      if (!el) return;
      const [x1, y1] = xy(a.from), [x2, y2] = xy(a.to);
      el.style.zIndex = '5';
      el.animate([{ transform: `translate(${(x1 - x2) * 100}%,${(y1 - y2) * 100}%)` }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.3,.7,.3,1)' });
    });
  });
</script>

<div class="bw">
  <div class="bd" class:click={clickable} bind:this={board} role="grid" aria-label="Schachbrett">
    {#each squares as q (q.s)}
      {@const p = pieces[q.s]}
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <div
        class="sq {q.light ? 'l' : 'd'}"
        class:lm={last && !bad && (last.from === q.s || last.to === q.s)}
        class:bm={last && bad && (last.from === q.s || last.to === q.s)}
        class:hl={hl?.includes(q.s)}
        class:sel={sel === q.s}
        class:ck={ck === q.s}
        data-s={q.s}
        role="gridcell"
        tabindex="-1"
        aria-label={q.s + (p ? ' ' + NAME[p.type] : '')}
        onclick={() => onsquare?.(q.s)}
      >
        {#if q.rank}<i class="rk">{q.rank}</i>{/if}
        {#if q.file}<i class="fl">{q.file}</i>{/if}
        {#if p}<span class="pc {p.color}">{PC[p.type]}&#xFE0E;</span>{/if}
        {#if dots?.includes(q.s)}<b class={p ? 'cap' : 'dot'}></b>{/if}
      </div>
    {/each}
  </div>
  <svg class="ar" viewBox="0 0 8 8" aria-hidden="true">
    {#each arrows ?? [] as a}
      {@const s = arrowShape(a)}
      <line x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke={s.c} stroke-width=".17" stroke-linecap="round" opacity=".82" />
      <polygon points={s.pts} fill={s.c} opacity=".82" />
    {/each}
  </svg>
</div>

<style>
  .bw{position:relative;width:100%;max-width:min(640px,calc(100svh - 60px));aspect-ratio:1;container-type:inline-size;border-radius:6px;overflow:hidden;box-shadow:0 0 0 6px #2b3a2f,0 14px 30px -14px rgba(0,0,0,.45);margin:6px}
  .bd{position:absolute;inset:0;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);user-select:none;-webkit-user-select:none;touch-action:manipulation}
  .bd.click .sq{cursor:pointer}
  .sq{position:relative;outline:none}
  .sq.l{background:var(--lt)}.sq.d{background:var(--dk)}
  .sq.lm::after,.sq.bm::after,.sq.hl::after,.sq.sel::after,.sq.ck::after{content:"";position:absolute;inset:0;pointer-events:none}
  .sq.lm::after{background:rgba(246,226,90,.55)}
  .sq.bm::after{background:rgba(229,72,77,.5)}
  .sq.hl::after{background:rgba(31,111,235,.30)}
  .sq.sel::after{background:rgba(31,111,235,.45)}
  .sq.ck::after{background:radial-gradient(circle,rgba(229,72,77,.95) 0,rgba(229,72,77,.5) 45%,transparent 72%)}
  i{position:absolute;font:700 2.1cqw/1 "Source Sans 3",sans-serif;font-style:normal;pointer-events:none;z-index:1}
  .l i{color:var(--dk)}.d i{color:var(--lt)}
  .rk{top:3%;left:4%}.fl{bottom:3%;right:5%}
  .pc{position:absolute;inset:0;display:grid;place-items:center;font:9.6cqw/1 "Noto Sans Symbols 2","Segoe UI Symbol","Apple Symbols",serif;z-index:2;pointer-events:none;padding-bottom:.04em}
  .pc.w{color:#fbfbf6;-webkit-text-stroke:.022em #1c1c1c;paint-order:stroke fill;text-shadow:0 .03em 0 rgba(0,0,0,.25)}
  .pc.b{color:#1d1f1d;-webkit-text-stroke:.012em #1d1f1d;text-shadow:0 .03em 0 rgba(255,255,255,.18)}
  .dot,.cap{position:absolute;pointer-events:none;z-index:3}
  .dot{left:36%;top:36%;width:28%;height:28%;border-radius:50%;background:rgba(20,40,25,.28)}
  .cap{inset:4%;border-radius:50%;border:.9cqw solid rgba(20,40,25,.32)}
  .ar{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4}
  @media(max-width:640px){.bw{max-width:100%;margin:6px 6px 0}}
</style>
