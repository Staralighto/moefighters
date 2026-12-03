import type { Effect } from '../game/game.ts';
import type { ImageCache } from '../assets/loader.ts';
import type { Attack, Fighter } from '../game/fighter.ts';
import { FLOOR, H, W, clamp } from '../game/constants.ts';
import { REEL, ORIMOE_WEAVE, ORIMOE_WEFT } from './clips.ts';
import { hoverDescent, hoverFull } from './hover.ts';
import { TAU, cycle, glow, hash, sparkle } from './fxParticles.ts';

/* 织萌 — 萌趣世界的神. Gentle but absolute: sakura pink, white, a touch of lilac and starlight gold.

   The thread is the whole language, so it is drawn with care instead of stacked strokes:
   - silk(): one pre-rendered ribbon of light — a clean gaussian cross-section (white core, pink body, nothing at the
     edge) with tapered ends — stretched and turned onto the line, plus one crisp hairline core. No outlines, no
     round-cap pile-ups, so the edges stay soft and clean at any width.
   - yarn(): two or three hair-fine strands twist round the ribbon's axis like spun silk; their phase runs with time,
     so a thread visibly twists while it lives.
   - beads(): points of light run along a thread (down a warp, back up a reel), so energy reads as flowing.
   - dream(): the dreamy air of every move — soft bokeh discs with a brighter rim (pink, lilac, gold, white), twinkling
     four-point glints and loose curls of floss, drifting up and fading. Pure functions of time and index (hash), no state.
   Every move is big: U's warp brings a whole curtain of warp threads down around it and opens a woven flower on the
   floor; I's weft drags a sheet of silk across the stage; O blooms a flower of threads 150 px wide; L hangs the whole
   world's dust still in the air and tears the tapestry into flying shreds of cloth.
   Lite halves the particles and drops the twisting strands on the busiest frames. Nothing is written on screen. */

/** Screen-space layers: under every body (the stage wash, the floor seam) and over them (the stage-wide threads). */
export const ORIMOE_SCREEN_BACK: readonly string[] = ['orimoe-hush', 'orimoe-weft-tell'];
export const ORIMOE_SCREEN_FRONT: readonly string[] = ['orimoe-warp-tell', 'orimoe-warp', 'orimoe-weft', 'orimoe-reel', 'orimoe-rip'];

const WHITE_RGB = '255,252,250';
const PINK_RGB = '247,168,200';
const GOLD_RGB = '255,214,140';
const LILAC_RGB = '222,196,255';
const LILAC = `rgb(${LILAC_RGB})`;
const PINK = `rgb(${PINK_RGB})`;
/** Bokeh tints: pink, lilac, gold, white, rose. */
const BOKEH: readonly string[] = ['255,186,218', '226,204,255', '255,228,180', '255,246,252', '255,150,200'];
const GLINT: readonly string[] = ['#ffffff', '#ffe8f3', '#fff1cf', '#efe2ff'];

const count = (full: number, lite: boolean) => lite ? Math.ceil(full / 2) : full;
const ease = (t: number) => 1 - (1 - clamp(t, 0, 1)) ** 3;
const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a), 0, 1);
const frac = (x: number) => x - Math.floor(x);

/* ---- cached textures ---- */

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  return g ? [c, g] : null;
}

let silkTex: HTMLCanvasElement | null | undefined;
/** The ribbon of light: a soft cross-section across its height, faded out at both ends. */
function silkSprite(): HTMLCanvasElement | null {
  if (silkTex !== undefined) return silkTex;
  const made = canvas(256, 64);
  if (!made) return (silkTex = null);
  const [c, g] = made;
  const v = g.createLinearGradient(0, 0, 0, 64);
  v.addColorStop(0, `rgba(${PINK_RGB},0)`);
  v.addColorStop(.22, `rgba(${PINK_RGB},.06)`);
  v.addColorStop(.36, `rgba(${PINK_RGB},.28)`);
  v.addColorStop(.44, 'rgba(255,214,234,.7)');
  v.addColorStop(.5, `rgba(${WHITE_RGB},1)`);
  v.addColorStop(.56, 'rgba(255,214,234,.7)');
  v.addColorStop(.64, `rgba(${PINK_RGB},.28)`);
  v.addColorStop(.78, `rgba(${PINK_RGB},.06)`);
  v.addColorStop(1, `rgba(${PINK_RGB},0)`);
  g.fillStyle = v;
  g.fillRect(0, 0, 256, 64);
  g.globalCompositeOperation = 'destination-in';
  const h = g.createLinearGradient(0, 0, 256, 0);
  h.addColorStop(0, 'rgba(0,0,0,0)');
  h.addColorStop(.1, 'rgba(0,0,0,1)');
  h.addColorStop(.9, 'rgba(0,0,0,1)');
  h.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = h;
  g.fillRect(0, 0, 256, 64);
  return (silkTex = c);
}

const bokehTex = new Map<string, HTMLCanvasElement | null>();
/** A soft out-of-focus disc with a slightly brighter rim, the look of a lens bokeh. */
function bokehSprite(rgb: string): HTMLCanvasElement | null {
  if (bokehTex.has(rgb)) return bokehTex.get(rgb)!;
  const made = canvas(64, 64);
  if (!made) { bokehTex.set(rgb, null); return null; }
  const [c, g] = made;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 31);
  r.addColorStop(0, `rgba(${rgb},.5)`);
  r.addColorStop(.62, `rgba(${rgb},.34)`);
  r.addColorStop(.84, `rgba(${rgb},.62)`);
  r.addColorStop(.93, `rgba(${rgb},.25)`);
  r.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  bokehTex.set(rgb, c);
  return c;
}

let weaveTile: HTMLCanvasElement | null | undefined;
/** A small tile of warp and weft, over and under in a checker, so it reads as cloth when tiled. */
function weaveCanvas(): HTMLCanvasElement | null {
  if (weaveTile !== undefined) return weaveTile;
  const made = canvas(24, 24);
  if (!made) return (weaveTile = null);
  const [c, g] = made;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const warp = (x + y) % 2 === 0;
      g.fillStyle = warp ? 'rgba(255,236,246,.55)' : 'rgba(255,214,232,.4)';
      if (warp) g.fillRect(x * 6 + 1.5, y * 6, 3, 6);
      else g.fillRect(x * 6, y * 6 + 1.5, 6, 3);
      g.fillStyle = 'rgba(170,90,130,.18)';
      if (warp) g.fillRect(x * 6 + 1.5, y * 6 + 5.4, 3, .6);
      else g.fillRect(x * 6 + 5.4, y * 6 + 1.5, .6, 3);
    }
  }
  return (weaveTile = c);
}
/* Gradients and patterns belong to the context that made them. The ones whose geometry never changes are made once per
   context and faded with globalAlpha, instead of being rebuilt (with their colour strings) every frame. */
const gradCache = new WeakMap<CanvasRenderingContext2D, Map<string, CanvasGradient>>();
function cachedGrad(ctx: CanvasRenderingContext2D, key: string, make: () => CanvasGradient): CanvasGradient {
  let m = gradCache.get(ctx);
  if (!m) gradCache.set(ctx, m = new Map());
  let g = m.get(key);
  if (!g) m.set(key, g = make());
  return g;
}
const patCache = new WeakMap<CanvasRenderingContext2D, CanvasPattern | null>();
function weavePattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (patCache.has(ctx)) return patCache.get(ctx) ?? null;
  const tile = weaveCanvas();
  const pat = tile ? ctx.createPattern(tile, 'repeat') ?? null : null;
  patCache.set(ctx, pat);
  return pat;
}
function weaveFill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, a: number): void {
  if (a <= .01) return;
  const pat = weavePattern(ctx);
  if (!pat) return;
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = a;
  ctx.fillStyle = pat;
  ctx.fillRect(x, y, w, h);
}

/* ---- the thread ---- */

/** A thread of light from (x0, y0) to (x1, y1), `w` px across its glow (the bright core is about a tenth of it),
 *  plus a crisp hairline on the axis. Leaves the composite on 'lighter'. */
function silk(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, w: number, a: number, core = true): void {
  if (a <= .01 || !(w > 0)) return;
  const len = Math.hypot(x1 - x0, y1 - y0);
  if (len < .5) return;
  ctx.globalCompositeOperation = 'lighter';
  const spr = silkSprite();
  if (spr) {
    ctx.save();
    ctx.translate(x0, y0);
    ctx.rotate(Math.atan2(y1 - y0, x1 - x0));
    ctx.globalAlpha = Math.min(1, a);
    ctx.drawImage(spr, -w * .25, -w / 2, len + w * .5, w);
    ctx.restore();
  }
  if (core) {
    ctx.globalAlpha = Math.min(1, a) * .85;
    ctx.strokeStyle = '#fffafd';
    ctx.lineWidth = Math.max(.7, w * .055);
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
}

/** Spun silk: `n` hair-fine strands twisting `twist` turns round the axis, `amp` px out at the middle, tapering to
 *  the ends; `phase` turns them. */
function yarn(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, amp: number, twist: number, phase: number, a: number, n = 3): void {
  if (a <= .01 || !(amp > 0)) return;
  const len = Math.hypot(x1 - x0, y1 - y0);
  if (len < 4) return;
  const nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
  const segs = Math.max(8, Math.min(64, Math.round(len / 9)));
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineWidth = 1;
  ctx.lineJoin = 'round';
  for (let k = 0; k < n; k++) {
    ctx.globalAlpha = Math.min(1, a) * (k === 0 ? .7 : .45);
    ctx.strokeStyle = k === 1 ? LILAC : k === 2 ? '#ffc4df' : '#fff6fb';
    ctx.beginPath();
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const taper = Math.sqrt(Math.sin(Math.PI * u));
      const off = amp * taper * Math.sin(u * twist * TAU + phase + k * TAU / n);
      const x = x0 + (x1 - x0) * u + nx * off, y = y0 + (y1 - y0) * u + ny * off;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.stroke();
  }
}

/** Points of light running along a thread at `rate` lengths a second (negative runs them back). */
function beads(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, n: number, t: number, rate: number, r: number, a: number): void {
  if (a <= .01) return;
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const u = frac(t * rate + i / n);
    const x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u;
    const k = Math.sin(Math.PI * u);
    ctx.globalAlpha = a * k * .5;
    glow(ctx, x, y, r * 2.2, PINK_RGB);
    ctx.globalAlpha = a * k;
    ctx.fillStyle = GLINT[i % GLINT.length];
    sparkle(ctx, x, y, r);
  }
}

/** One bokeh disc. */
function bokeh(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, a: number): void {
  if (a <= .01 || !(r > 0)) return;
  const spr = bokehSprite(rgb);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = Math.min(1, a * 1.35);
  if (spr) ctx.drawImage(spr, x - r, y - r, r * 2, r * 2);
  else glow(ctx, x, y, r, rgb);
}

/** A loose curl of floss: a short hair-fine curve. */
function floss(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, rot: number, curl: number, a: number): void {
  if (a <= .01) return;
  const c = Math.cos(rot), s = Math.sin(rot);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = Math.min(1, a);
  ctx.strokeStyle = '#ffe4f1';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - c * len / 2, y - s * len / 2);
  ctx.quadraticCurveTo(x - s * curl, y + c * curl, x + c * len / 2, y + s * len / 2);
  ctx.stroke();
}

/**
 * The dreamy air: `n` particles over an ellipse (rx × ry) round (cx, cy) — bokeh discs, twinkling glints and curls of
 * floss — each on its own slow loop, drifting `rise` px up and swaying as it fades in and out. `seed` keeps two fields
 * apart. `a` scales them all.
 */
function dream(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, n: number, t: number, seed: number, a: number, rise = 40, scale = 1): void {
  if (a <= .01) return;
  for (let i = 0; i < n; i++) {
    const u = cycle(t, .3 + .35 * hash(i, seed + 2), i, seed + 3);
    const fade = Math.sin(Math.PI * u) * a;
    if (fade <= .02) continue;
    const x = cx + (hash(i, seed) - .5) * 2 * rx + Math.sin(t * .9 + i * 1.7) * 7;
    const y = cy + (hash(i, seed + 1) - .5) * 2 * ry - u * rise;
    const kind = i % 3;
    if (kind === 0) {
      bokeh(ctx, x, y, (3 + 8 * hash(i, seed + 4)) * scale, BOKEH[i % BOKEH.length], fade * .8);
    } else if (kind === 1) {
      const tw = .45 + .55 * Math.abs(Math.sin(t * 5 + i * 2.3));
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = fade * tw;
      ctx.fillStyle = GLINT[i % GLINT.length];
      sparkle(ctx, x, y, (2.5 + 4 * hash(i, seed + 5)) * scale * tw);
    } else {
      floss(ctx, x, y, (10 + 14 * hash(i, seed + 6)) * scale, t * .8 + i, (4 + 5 * hash(i, seed + 7)) * (i % 2 ? 1 : -1), fade * .5);
    }
  }
}

/** A burst: `n` particles thrown out from (x, y) over `p` (0..1) to `reach` px, flattened by `squash`. */
function scatter(ctx: CanvasRenderingContext2D, x: number, y: number, n: number, p: number, reach: number, seed: number, a: number, squash = 1, up = 0): void {
  if (a <= .01) return;
  const out = ease(p);
  for (let i = 0; i < n; i++) {
    const ang = hash(i, seed) * TAU;
    const r = reach * out * (.35 + .75 * hash(i, seed + 1));
    const px = x + Math.cos(ang) * r, py = y + Math.sin(ang) * r * squash - up * p;
    const fade = (1 - p) * a;
    if (i % 3 === 0) bokeh(ctx, px, py, 3 + 7 * hash(i, seed + 2) * (1 - p * .5), BOKEH[i % BOKEH.length], fade * .9);
    else if (i % 3 === 1) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = fade;
      ctx.fillStyle = GLINT[i % GLINT.length];
      sparkle(ctx, px, py, 2.5 + 4 * hash(i, seed + 3));
    } else floss(ctx, px, py, 12 + 12 * hash(i, seed + 4), ang + p * 3, 5, fade * .6);
  }
}

/** The gold star-knot where threads cross: a soft glow, a four-point glint and a smaller one turned 45°. */
function knot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, a: number): void {
  if (a <= .01 || !(r > 0)) return;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = Math.min(1, a) * .5;
  glow(ctx, x, y, r * 2.6, GOLD_RGB);
  ctx.globalAlpha = Math.min(1, a);
  ctx.fillStyle = '#fff6dc';
  sparkle(ctx, x, y, r);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.PI / 4);
  ctx.globalAlpha = Math.min(1, a) * .6;
  ctx.fillStyle = '#ffffff';
  sparkle(ctx, 0, 0, r * .55);
  ctx.restore();
}

/** A woven flower laid flat on the floor: `n` threads out from (x, y) to radius r, in perspective (squash). */
function floorRose(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, n: number, rot: number, a: number, squash = .22): void {
  if (a <= .01 || !(r > 1)) return;
  for (let i = 0; i < n; i++) {
    const ang = rot + i * TAU / n;
    const len = r * (i % 2 ? .72 : 1);
    silk(ctx, x, y, x + Math.cos(ang) * len, y + Math.sin(ang) * len * squash, 7, a * (i % 2 ? .55 : .8), false);
  }
}

/* ---- 悬浮 ---- */

export const ORIMOE_HOVER_LIFT = 22;

/** Floating: a soft pink pool on the floor, two threads hanging from her open hands down to it and swaying, and a
 *  little dreamy air round her. Full meter: the pool warms to gold and the air thickens. */
export function drawOrimoeHover(ctx: CanvasRenderingContext2D, f: Fighter, lift: number, level: number, age: number, lite: boolean): void {
  if (level <= .02) return;
  const toe = f.y - lift;
  const rise = Math.max(0, FLOOR - f.y) + Math.max(0, lift - ORIMOE_HOVER_LIFT - 12);
  const near = clamp(1 - rise / 240, 0, 1);
  const full = hoverFull(f), descent = f.attack ? 0 : hoverDescent(f);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  if (near > .02) {
    ctx.save();
    ctx.translate(f.x, FLOOR - 6);
    ctx.scale(1, .2);
    ctx.globalAlpha = level * near * (.38 + .1 * Math.sin(age * 2.2) + descent * .3);
    glow(ctx, 0, 0, 62 + full * 18, full > .5 ? GOLD_RGB : PINK_RGB);
    ctx.globalAlpha = level * near * .26;
    glow(ctx, 0, 0, 26, WHITE_RGB);
    ctx.restore();
  }
  ctx.globalAlpha = level * .3;
  glow(ctx, f.x, toe + 2, 18, PINK_RGB);
  if (near > .02 && !f.attack) {
    for (const side of [-1, 1]) {
      const hx = f.x + side * 44, hy = toe - 74;
      const sway = Math.sin(age * 1.3 + side) * 6;
      silk(ctx, hx, hy, hx + side * 6 + sway, FLOOR - 6, 7, level * near * .42, false);
      beads(ctx, hx, hy, hx + side * 6 + sway, FLOOR - 6, 1, age + side * .37, .45, 2.2, level * near * .7);
    }
  }
  dream(ctx, f.x, toe - 80, 70, 70, count(7 + Math.round(full * 4), lite), age, 11, level * (.55 + full * .3), 50, .8);
  ctx.restore();
}

/* ---- J / K and the guard ---- */

/** J 牵丝: a twisted thread flicks out of the fingertips to the full reach with a burning head, sheds glints, draws
 *  back. K 经纬: the weft cuts across, the warp down through it, a gold knot blooms where they cross. */
function swing(ctx: CanvasRenderingContext2D, e: Effect, el: number, dir: number, lite: boolean): void {
  const p = clamp(el / e.max, 0, 1);
  const reach = (e.radius ?? 110) / .45;
  ctx.translate(e.x, e.y);
  ctx.scale(dir, 1);
  if (!e.heavy) {
    const hand = -reach * .55 + 30;
    const out = ease(p / .35), back = ease((p - .45) / .55);
    const tip = hand + (reach * .45 - hand) * out * (1 - back * .85);
    const tail = hand + (tip - hand) * back;
    const a = 1 - span(p, .7, 1);
    silk(ctx, tail, 4, tip, -2, 16, a);
    if (!lite) yarn(ctx, tail, 4, tip, -2, 4, 3, el * 30, a * .8, 2);
    bokeh(ctx, tip, -2, 12, BOKEH[0], a * .7);
    ctx.globalAlpha = a;
    ctx.fillStyle = '#ffffff';
    sparkle(ctx, tip, -2, 7 + (e.hit ? 5 : 0));
    scatter(ctx, tip, -2, count(6, lite), p, 46, 21, a * .9);
    if (e.hit) knot(ctx, tip, -2, 10 * (1 - p) + 3, 1 - p);
    return;
  }
  const r = reach * .45 * .95;
  const k1 = ease(p / .28), k2 = ease((p - .12) / .28);
  const a = 1 - span(p, .6, 1);
  silk(ctx, -r, 14, -r + 2 * r * k1, 14 - 22 * k1, 18, a);
  if (k2 > 0) silk(ctx, 10, -r * .75, 10 - 12 * k2, -r * .75 + r * 1.5 * k2, 18, a);
  if (!lite) yarn(ctx, -r, 14, -r + 2 * r * k1, 14 - 22 * k1, 4, 3, el * 26, a * .7, 2);
  if (k2 > .6) {
    knot(ctx, 4, 3, 9 + 10 * (1 - p) + (e.hit ? 7 : 0), a);
    scatter(ctx, 4, 3, count(9, lite), p, 70, 31, a);
  }
}

/** The guard: a small upright panel of warp and weft seen edge-on between her and the blow; held, it breathes. */
function guard(ctx: CanvasRenderingContext2D, e: Effect, el: number, dir: number, lite: boolean): void {
  const held = e.n === 1;
  const t = held ? e.age ?? 0 : el;
  const open = held ? 1 : ease(el / .07);
  const fade = held ? .7 + .15 * Math.sin(t * 4) : 1 - span(el / e.max, .35, 1);
  const ry = 52 * (.6 + .4 * open), rx = ry * .32;
  ctx.translate(e.x, e.y);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = fade * .3;
  ctx.save(); ctx.scale(.3, 1); glow(ctx, 0, 0, ry * 1.15, PINK_RGB); ctx.restore();
  for (let i = -1; i <= 1; i++) {
    const vy = ry * Math.sqrt(1 - (i * .5) ** 2), hx = rx * Math.sqrt(1 - (i * .45) ** 2);
    silk(ctx, i * rx * .5, -vy, i * rx * .5, vy, 9, fade * .75, i === 0);
    silk(ctx, -hx, i * ry * .45, hx, i * ry * .45, 9, fade * .75, i === 0);
  }
  if (held) {
    dream(ctx, 0, 0, rx * 1.6, ry * .8, count(4, lite), t, 41, fade * .7, 24, .7);
    return;
  }
  const flash = 1 - clamp(el / .12, 0, 1);
  if (flash > 0) { ctx.globalAlpha = flash; ctx.fillStyle = '#ffffff'; sparkle(ctx, dir * 4, -6, 16 * flash + 3); }
  scatter(ctx, dir * 4, -6, count(8, lite), el / e.max, 60, 51, fade);
}

/* ---- U 经线·天降 ---- */

/** The tell: a hair-thin warp from the top of the screen to the floor over the foe, flickering and tightening, with
 *  glints sliding down it; two fainter sister threads appear beside it; a ring of small bokeh turns on the floor
 *  where it will land. */
function warpTell(ctx: CanvasRenderingContext2D, e: Effect, el: number, lite: boolean): void {
  const k = clamp(el / e.max, 0, 1);
  const flick = .6 + .4 * Math.sin(el * 70 + (e.n ?? 0));
  const a = (.35 + .55 * k) * flick;
  silk(ctx, e.x, 0, e.x, e.y, 6 + 8 * k, a);
  beads(ctx, e.x, 0, e.x, e.y, 3, el, 2.4, 3, a);
  if (k > .4) for (const s of [-1, 1]) silk(ctx, e.x + s * 34, 0, e.x + s * 34, e.y, 5, (k - .4) * .6 * flick, false);
  ctx.save();
  ctx.translate(e.x, e.y - 3);
  ctx.globalCompositeOperation = 'lighter';
  ctx.save();
  ctx.scale(1, .22);
  ctx.globalAlpha = .3 + .5 * k;
  glow(ctx, 0, 0, 30 + 34 * k, PINK_RGB);
  ctx.restore();
  const n = count(6, lite);
  for (let i = 0; i < n; i++) {
    const ang = i * TAU / n + el * 3;
    const r = 52 - 22 * k;
    bokeh(ctx, Math.cos(ang) * r, Math.sin(ang) * r * .22, 4, BOKEH[i % BOKEH.length], .5 + .5 * k);
  }
  ctx.globalAlpha = .6 + .4 * k;
  ctx.fillStyle = '#ffffff';
  sparkle(ctx, 0, 0, 4 + 7 * k);
  ctx.restore();
}

/** The crash. For an instant one clean beam, narrow at the top and wide at the floor, brightest on its axis; a whole
 *  curtain of warp threads drops in beside it, the nearest first; the main warp stays as a twisted silk thread with
 *  light running down it. On the floor a gold knot, a woven flower opening flat and a wide pool, and a column of
 *  dreamy air rising. Each pillar of the three is a size up. */
function warp(ctx: CanvasRenderingContext2D, e: Effect, el: number, lite: boolean): void {
  const i = e.n ?? 0;
  const size = 1 + i * .22;
  const strike = 1 - span(el, 0, .22);
  const fade = 1 - span(el, .35, e.max);
  const x = e.x, foot = e.y;
  // The beam: one gradient fill, no outlines.
  if (strike > 0) {
    // One unit-wide gradient, scaled to the beam's floor width; the strike fades it through globalAlpha.
    const top = 8 * size, bottom = 80 * size * (.75 + .25 * strike);
    const g = cachedGrad(ctx, 'beam', () => {
      const b = ctx.createLinearGradient(-1, 0, 1, 0);
      b.addColorStop(0, `rgba(${PINK_RGB},0)`);
      b.addColorStop(.3, `rgba(${PINK_RGB},.32)`);
      b.addColorStop(.46, 'rgba(255,214,234,.72)');
      b.addColorStop(.5, `rgba(${WHITE_RGB},.95)`);
      b.addColorStop(.54, 'rgba(255,214,234,.72)');
      b.addColorStop(.7, `rgba(${PINK_RGB},.32)`);
      b.addColorStop(1, `rgba(${PINK_RGB},0)`);
      return b;
    });
    ctx.save();
    ctx.translate(x, 0);
    ctx.scale(bottom, 1);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = strike;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-top / bottom, 0); ctx.lineTo(top / bottom, 0);
    ctx.lineTo(1, foot); ctx.lineTo(-1, foot);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // The curtain of warp threads around it.
  const offs = [-118, -74, -38, 38, 74, 118];
  for (let j = 0; j < offs.length; j++) {
    const o = offs[j] * size;
    const drop = ease((el - .025 * Math.abs(j - 2.5)) / .16);
    if (drop <= 0) continue;
    const a = fade * (.62 - Math.abs(o) / (300 * size)) * (.7 + .3 * Math.sin(el * 9 + j));
    silk(ctx, x + o, 0, x + o, foot * drop, 9, a, false);
    if (drop < 1) { ctx.globalAlpha = a; ctx.fillStyle = '#ffffff'; sparkle(ctx, x + o, foot * drop, 5); }
  }
  // The main warp: silk with twisted strands and light running down.
  silk(ctx, x, 0, x, foot, (16 + 30 * strike) * size, fade * (.6 + .4 * strike));
  if (!lite) yarn(ctx, x, 0, x, foot, (5 + 10 * strike) * size, 7, el * 14, fade, 3);
  beads(ctx, x, 0, x, foot, 4, el, 1.6, 4 * size, fade);
  // The floor.
  ctx.save();
  ctx.translate(x, foot - 3);
  ctx.save();
  ctx.scale(1, .2);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = fade * .6;
  glow(ctx, 0, 0, 120 * size, PINK_RGB);
  ctx.globalAlpha = fade * .45;
  glow(ctx, 0, 0, 46 * size, WHITE_RGB);
  ctx.restore();
  const bloomR = (40 + 150 * ease(el / .5)) * size;
  floorRose(ctx, 0, 0, bloomR, count(12, lite), el * .5 + i, fade * (1 - span(el, .2, e.max) * .6));
  ctx.restore();
  knot(ctx, x, foot - 4, (12 + 12 * strike) * size, fade);
  dream(ctx, x, foot - 130 * size, 150 * size, 120 * size, count(28, lite), el + i * 3, 61 + i, fade, 140, 1.25 * size);
  scatter(ctx, x, foot - 10, count(14, lite), span(el, 0, .7), 170 * size, 71 + i, fade, .5, 60);
}

/** U / I: the stage behind the bodies loses its colour for the length of the move and takes a faint pink-lilac
 *  wash from above, so the threads stand out anywhere. */
function hush(ctx: CanvasRenderingContext2D, e: Effect, el: number, lite: boolean): void {
  const env = Math.min(1, el / .12, e.life / .22);
  if (env <= .01) return;
  if (!lite) {
    ctx.globalCompositeOperation = 'saturation';
    ctx.globalAlpha = env * .6;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, W, H);
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = env;
  ctx.fillStyle = cachedGrad(ctx, 'hush', () => {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, `rgba(${LILAC_RGB},.14)`);
    g.addColorStop(.6, `rgba(${PINK_RGB},.05)`);
    g.addColorStop(1, `rgba(${PINK_RGB},.1)`);
    return g;
  });
  ctx.fillRect(0, 0, W, H);
}

/* ---- I 纬线·横贯 ---- */

/** The floor tightens: a seam of light along the whole floor, shivering; glints pop on it and bokeh lift off it. */
function weftTell(ctx: CanvasRenderingContext2D, e: Effect, el: number, lite: boolean): void {
  const k = clamp(el / e.max, 0, 1);
  const dir = e.dir ?? 1, len = e.radius ?? W;
  const x0 = e.x, x1 = e.x + dir * len, y = e.y - 3;
  const shiver = .7 + .3 * Math.sin(el * 55);
  silk(ctx, x0, y, x1, y, 6 + 10 * k, (.3 + .6 * k) * shiver);
  beads(ctx, x0, y, x1, y, 5, el, .9, 3, k);
  const n = count(16, lite);
  for (let i = 0; i < n; i++) {
    const at = (i + .5) / n;
    const born = hash(i, 81) * .7;
    const q = span(k, born, born + .3);
    if (q <= 0 || q >= 1) continue;
    const x = x0 + dir * len * at + (hash(i, 82) - .5) * 30;
    if (i % 2) bokeh(ctx, x, y - q * 26, 3 + 4 * hash(i, 83), BOKEH[i % BOKEH.length], Math.sin(Math.PI * q) * .9);
    else { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.sin(Math.PI * q); ctx.fillStyle = GLINT[i % GLINT.length]; sparkle(ctx, x, y - q * 14, 3 + 3 * Math.sin(Math.PI * q)); }
  }
}

/** The sweep. The shuttle — a white-gold point with a comet tail — crosses the stage; behind it the weft unspools at
 *  ankle height as twisted silk, and a sheet of silk snaps up to waist height and ripples: a soft gradient body with
 *  fine weft strands running through it like woven cloth, highest just behind the shuttle. Bokeh and glints are
 *  thrown up in its wake. Once across it all settles and a seam stays on the floor. */
function weft(ctx: CanvasRenderingContext2D, e: Effect, el: number, lite: boolean): void {
  const dir = e.dir ?? 1, len = e.radius ?? W;
  const cross = e.t0 ?? .35;
  const run = clamp(el / cross, 0, 1);
  const after = span(el, cross, e.max);
  const fade = 1 - after;
  const x0 = e.x, head = x0 + dir * len * run;
  const y = e.y - 22;
  const veil = ORIMOE_WEFT.veil;
  const step = 20;
  const n = Math.min(weftXs.length - 1, Math.max(2, Math.ceil(Math.abs(head - x0) / step)));
  /** The cloth's height over x: 0..1 of the veil. */
  const lift = (x: number) => {
    const behind = Math.abs(head - x);
    const up = clamp(1 - behind / 560, 0, 1) * (1 - after * .65);
    const wave = .74 + .26 * Math.sin(x * .03 - el * 20);
    return up * wave * Math.min(1, behind / 36 + .2);
  };
  // The hem's height at each step, worked out once for the body, the strands and the hem line.
  const xs = weftXs, tops = weftTops;
  for (let i = 0; i <= n; i++) { const x = x0 + (head - x0) * i / n; xs[i] = x; tops[i] = y - (veil - 22) * lift(x); }
  // The body of the cloth: one gradient per floor height, faded through globalAlpha.
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = fade;
  ctx.fillStyle = cachedGrad(ctx, 'weft' + y, () => {
    const g = ctx.createLinearGradient(0, y - veil, 0, y + 6);
    g.addColorStop(0, `rgba(${LILAC_RGB},0)`);
    g.addColorStop(.45, `rgba(${PINK_RGB},.2)`);
    g.addColorStop(1, `rgba(${WHITE_RGB},.5)`);
    return g;
  });
  ctx.beginPath();
  ctx.moveTo(x0, y + 6);
  for (let i = 0; i <= n; i++) ctx.lineTo(xs[i], tops[i]);
  ctx.lineTo(head, y + 6);
  ctx.closePath();
  ctx.fill();
  // Its weave: fine strands through the cloth following the ripple, brightest near the hem, and the hem itself.
  const strands = lite ? 3 : 6;
  ctx.lineWidth = 1;
  for (let s = 1; s <= strands; s++) {
    const f = s / (strands + 1);
    ctx.globalAlpha = fade * (.5 - f * .35);
    ctx.strokeStyle = s % 2 ? '#fff0f7' : LILAC;
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const x = xs[i];
      const yy = y - (y - tops[i]) * f + Math.sin(x * .05 + s * 1.3 - el * 14) * 2 * f;
      if (i) ctx.lineTo(x, yy); else ctx.moveTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = fade * .8;
  ctx.strokeStyle = '#fff6fb';
  ctx.beginPath();
  for (let i = 0; i <= n; i++) { if (i) ctx.lineTo(xs[i], tops[i]); else ctx.moveTo(xs[i], tops[i]); }
  ctx.stroke();
  // The weft, and the seam on the floor.
  silk(ctx, x0, y, head, y, 26 * (1 - after * .5), fade);
  if (!lite) yarn(ctx, x0, y, head, y, 5, Math.abs(head - x0) / 70, el * 24, fade, 3);
  silk(ctx, x0, e.y - 3, head, e.y - 3, 8, fade * .5, false);
  if (run < 1) {
    // The shuttle: a comet of light.
    silk(ctx, head - dir * 240, y, head, y, 34, .9, false);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = .8;
    glow(ctx, head, y, 56, GOLD_RGB);
    ctx.globalAlpha = 1;
    glow(ctx, head, y, 18, WHITE_RGB);
    ctx.fillStyle = '#ffffff';
    sparkle(ctx, head, y, 16);
    // Spray off the shuttle.
    const sp = count(10, lite);
    for (let i = 0; i < sp; i++) {
      const u = cycle(el, 6, i, 91);
      const sx = head - dir * u * 120, sy = y - u * (20 + 40 * hash(i, 92)) + (hash(i, 93) - .5) * 16;
      ctx.globalAlpha = 1 - u;
      ctx.fillStyle = GLINT[i % GLINT.length];
      sparkle(ctx, sx, sy, 3.5 * (1 - u) + 1);
    }
  }
  // Dreamy air thrown up in the wake.
  const mid = (x0 + head) / 2, half = Math.abs(head - x0) / 2;
  if (half > 10) dream(ctx, mid, y - 60, half, 60, count(34, lite), el, 95, fade, 100, 1.2);
}

/** Scratch for weft(): the stage is at most W + 2 edges wide, at one point per 20 px. */
const weftXs = new Float32Array(64);
const weftTops = new Float32Array(64);

/** Who the weft catches: a knot at the ankles and a fountain of floss and glints. */
function trip(ctx: CanvasRenderingContext2D, e: Effect, el: number, lite: boolean): void {
  const p = clamp(el / e.max, 0, 1);
  knot(ctx, e.x, e.y - 22, 16 * (1 - p) + 4, 1 - p);
  scatter(ctx, e.x, e.y - 22, count(14, lite), p, 90, 101, 1, .7, 70);
}

/* ---- O 收线 ---- */

/** The thread from her hand to the tip (e.x, e.y → + tx, ty). Flying, the silk twists hard, glints race out to a
 *  burning tip; caught, it pulls taut and the light runs back toward her; spent or snapped, it slackens and fades. */
function reel(ctx: CanvasRenderingContext2D, e: Effect, el: number, lite: boolean): void {
  const mode = e.n ?? REEL.fly;
  const x0 = e.x, y0 = e.y, x1 = e.x + (e.tx ?? 0), y1 = e.y + (e.ty ?? 0);
  const a = Math.min(1, e.life / .14);
  const taut = mode === REEL.pull;
  if (mode === REEL.fly || taut) {
    const len = Math.hypot(x1 - x0, y1 - y0);
    silk(ctx, x0, y0, x1, y1, taut ? 22 : 16, a);
    if (!lite || !taut) yarn(ctx, x0, y0, x1, y1, taut ? 3 : 7, len / 55, el * (taut ? 50 : 30), a, 3);
    beads(ctx, x0, y0, x1, y1, 5, el, taut ? -3 : 2.6, 3.5, a);
    bokeh(ctx, x1, y1, taut ? 18 : 24, taut ? '255,228,180' : BOKEH[3], a * .8);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = a;
    ctx.fillStyle = '#ffffff';
    sparkle(ctx, x1, y1, taut ? 9 : 13);
    ctx.globalAlpha = a * .6;
    glow(ctx, x0, y0, 18, PINK_RGB);
    dream(ctx, (x0 + x1) / 2, (y0 + y1) / 2 - 10, len / 2, 26, count(10, lite), el, 111, a * .8, 30, .8);
    return;
  }
  // Spent: the slack thread sags and fades back toward the hand.
  const back = 1 - a;
  const tx = x1 + (x0 - x1) * back * .6, ty = y1 + (y0 - y1) * back * .6;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = a * .6;
  ctx.strokeStyle = '#ffd6ea';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo((x0 + tx) / 2, Math.max(y0, ty) + 40, tx, ty);
  ctx.stroke();
}

/** The catch: a knot tightening on them, a ring of bokeh closing in. */
function latch(ctx: CanvasRenderingContext2D, e: Effect, el: number, lite: boolean): void {
  const p = clamp(el / e.max, 0, 1);
  knot(ctx, e.x, e.y, 18 * (1 - p) + 5, 1 - p);
  const n = count(8, lite);
  for (let i = 0; i < n; i++) {
    const ang = i * TAU / n + p * 2;
    const r = 60 * (1 - ease(p)) + 8;
    bokeh(ctx, e.x + Math.cos(ang) * r, e.y + Math.sin(ang) * r * .5, 5, BOKEH[i % BOKEH.length], (1 - p) * .9);
  }
}

/** A guard snaps the thread: a white flash, the two ends whipping away and a puff of floss. */
function snap(ctx: CanvasRenderingContext2D, e: Effect, el: number, lite: boolean): void {
  const p = clamp(el / e.max, 0, 1);
  const dir = e.dir ?? 1;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 1 - ease(p / .3);
  ctx.fillStyle = '#ffffff';
  sparkle(ctx, e.x, e.y, 16);
  for (const s of [-1, 1]) {
    const x = e.x + s * dir * 10 * ease(p), y = e.y + 30 * p * p;
    silk(ctx, x, y, x + s * dir * 40, y - 10 + 30 * p, 8, (1 - p) * .9, false);
  }
  scatter(ctx, e.x, e.y, count(10, lite), p, 60, 121, 1, .8, 20);
}

/** The bloom: the thread bursts into a flower of silk round them — two rings of curved petal-threads open out, turn,
 *  hold a beat and draw back — with a gold heart and a spray of bokeh. Her cutest moment, and a big one. */
function bloom(ctx: CanvasRenderingContext2D, e: Effect, el: number, lite: boolean): void {
  const p = clamp(el / e.max, 0, 1);
  const open = ease(p / .28) * (1 - ease((p - .58) / .42));
  const fade = 1 - span(p, .72, 1);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = (1 - ease(p / .18)) * .9;
  glow(ctx, e.x, e.y, 130, WHITE_RGB);
  ctx.lineCap = 'round';
  for (const [ring, R, n, turn] of [[0, 150, lite ? 8 : 12, .5], [1, 92, lite ? 6 : 9, -.8]] as const) {
    const r = R * open;
    for (let i = 0; i < n; i++) {
      const ang = i * TAU / n + p * turn + ring * .3;
      const tipX = e.x + Math.cos(ang) * r, tipY = e.y + Math.sin(ang) * r * .85;
      const bend = ang + (ring ? -.75 : .75);
      const cx = e.x + Math.cos(bend) * r * .55, cy = e.y + Math.sin(bend) * r * .55 * .85;
      ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.quadraticCurveTo(cx, cy, tipX, tipY);
      ctx.globalAlpha = fade * .16;
      ctx.strokeStyle = ring ? LILAC : PINK;
      ctx.lineWidth = 9;
      ctx.stroke();
      ctx.globalAlpha = fade * .9;
      ctx.strokeStyle = '#fff6fb';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      bokeh(ctx, tipX, tipY, (ring ? 5 : 7) * open + 1, BOKEH[(i + ring) % BOKEH.length], fade);
    }
  }
  knot(ctx, e.x, e.y, 14 + 12 * open, fade);
  scatter(ctx, e.x, e.y, count(22, lite), p, 200, 131, fade, .85, 30);
}

/* ---- L 万象停织 ---- */

/** Opening: threads converge on her from all round the stage and the dreamy air gathers in. */
function weaveCast(ctx: CanvasRenderingContext2D, e: Effect, el: number, lite: boolean): void {
  const k = clamp(el / Math.max(.05, e.max - .1), 0, 1);
  const cx = e.x, cy = e.y - 120;
  const n = count(10, lite);
  for (let i = 0; i < n; i++) {
    const ang = i * TAU / n + hash(i, 121) * .5;
    const far = 460 * (1 - ease(k)) + 50;
    const x0 = cx + Math.cos(ang) * far, y0 = cy + Math.sin(ang) * far * .6;
    const near = far - 130 * (1 - k * .5);
    silk(ctx, x0, y0, cx + Math.cos(ang) * near, cy + Math.sin(ang) * near * .6, 10, .35 + .6 * k, false);
  }
  const m = count(14, lite);
  for (let i = 0; i < m; i++) {
    const ang = hash(i, 125) * TAU;
    const r = (1 - frac(el * 1.6 + hash(i, 126))) * 260;
    bokeh(ctx, cx + Math.cos(ang) * r, cy + Math.sin(ang) * r * .6, 3 + 5 * hash(i, 127), BOKEH[i % BOKEH.length], (1 - r / 260) * .9);
  }
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = .3 + .5 * k;
  glow(ctx, cx, cy, 50 + 70 * k, PINK_RGB);
}

/** Stitch i on the foe: angle and half-length. Warp and weft first, then the diagonals, the last ones crossing all. */
const STITCH: readonly (readonly [number, number])[] = [
  [Math.PI / 2, 130], [0, 140], [.62, 126], [-.62, 126], [Math.PI / 2 + .24, 134], [.16, 146], [-1.02, 120], [1.12, 120],
];
const STITCH_DRAW = .08;

/**
 * 万象停织's stopped world, drawn over everything by the renderer while her L holds the time stop: the colour drains
 * out, a woven grain settles over the stage and every body but hers, the world's dust hangs still in the air as
 * glints and bokeh, she is stamped back on top in full colour, and the stitches she has sewn on the foe glow on the
 * cloth — each one shot from her hand, laid down in a blink, then held and slowly twisting.
 * `stampHer` redraws her body on the given context.
 */
export function drawOrimoeStop(ctx: CanvasRenderingContext2D, her: Fighter, a: Attack, foe: Fighter | undefined,
  stampHer: (c: CanvasRenderingContext2D) => void, lite: boolean): void {
  const S = ORIMOE_WEAVE;
  const t = a.t - S.stop;
  const k = ease(t / .18);
  ctx.save();
  if (!lite) {
    ctx.globalCompositeOperation = 'saturation';
    ctx.globalAlpha = .85 * k;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, W, H);
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = .26 * k;
  ctx.fillStyle = 'rgb(252,236,244)';
  ctx.fillRect(0, 0, W, H);
  weaveFill(ctx, 0, 0, W, H, .55 * k);
  ctx.globalAlpha = k;
  ctx.fillStyle = cachedGrad(ctx, 'stop-edge', () => {
    const edge = ctx.createLinearGradient(0, 0, 0, H);
    edge.addColorStop(0, `rgba(${LILAC_RGB},.26)`);
    edge.addColorStop(.2, `rgba(${PINK_RGB},0)`);
    edge.addColorStop(.8, `rgba(${PINK_RGB},0)`);
    edge.addColorStop(1, `rgba(${PINK_RGB},.24)`);
    return edge;
  });
  ctx.fillRect(0, 0, W, H);
  // The world's dust, hung still: fixed places, only twinkling.
  const n = count(64, lite);
  for (let i = 0; i < n; i++) {
    const x = hash(i, 201) * W, y = hash(i, 202) * FLOOR;
    const tw = .5 + .5 * Math.sin(a.t * (2 + 3 * hash(i, 203)) + i);
    if (i % 2) bokeh(ctx, x, y, 3 + 10 * hash(i, 204), BOKEH[i % BOKEH.length], k * (.3 + .5 * tw));
    else { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k * tw * .9; ctx.fillStyle = GLINT[i % GLINT.length]; sparkle(ctx, x, y, 2 + 3.5 * hash(i, 205) * tw); }
  }
  ctx.restore();
  ctx.save();
  stampHer(ctx);
  ctx.restore();
  if (!foe) return;
  ctx.save();
  const cx = foe.x, cy = foe.y - 96;
  const handX = her.x + her.facing * 40, handY = her.y - 130;
  let sewn = 0;
  for (let i = 0; i < Math.min(a.shots, S.stitches.length); i++) {
    const age = a.t - S.stitches[i];
    if (age < 0) continue;
    sewn++;
    const [ang, half] = STITCH[i];
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const x0 = cx - ca * half, y0 = cy - sa * half, x1 = cx + ca * half, y1 = cy + sa * half;
    const draw = ease(age / STITCH_DRAW);
    const born = 1 - span(age, 0, .3);
    const ex = x0 + (x1 - x0) * draw, ey = y0 + (y1 - y0) * draw;
    // The needle: a fine thread from her hand to where the stitch starts, for a blink.
    if (age < .16) silk(ctx, handX, handY, x0, y0, 8, (1 - age / .16) * .85, true);
    silk(ctx, x0, y0, ex, ey, 18 + 10 * born, .65 + .35 * born);
    if (!lite) yarn(ctx, x0, y0, ex, ey, 3, 3, a.t * 6 + i, .55, 2);
    if (born > 0) {
      knot(ctx, ex, ey, 9 * born + 2, born);
      scatter(ctx, ex, ey, count(6, lite), 1 - born, 40, 211 + i, 1);
    }
  }
  if (sewn) {
    // The heart of the embroidery brightens with every stitch, kept small so the foe still reads under it.
    const pulse = .85 + .15 * Math.sin(a.t * 9);
    knot(ctx, cx, cy, (5 + sewn * .9) * pulse, Math.min(.75, .4 + sewn * .045));
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = .05 + sewn * .012;
    glow(ctx, cx, cy, 50 + sewn * 6, PINK_RGB);
  }
  ctx.restore();
}

/** The tear: the tapestry splits down a ragged seam from top to floor; the halves slide apart and fade, shreds of the
 *  cloth spin away, the stitches' threads burst out of the foe and a storm of bokeh and glints fills the stage. */
function rip(ctx: CanvasRenderingContext2D, e: Effect, el: number, lite: boolean): void {
  const p = clamp(el / e.max, 0, 1);
  const slide = ease(p / .6) * 260;
  const fade = 1 - ease(p / .55);
  const x = e.x;
  if (fade > .01) {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.beginPath();
      const off = side * slide;
      ctx.moveTo(x + off, 0);
      for (let y = 0; y <= H; y += 30) ctx.lineTo(x + off + (hash(y, 141) - .5) * 26, y);
      ctx.lineTo(side < 0 ? -10 : W + 10, H);
      ctx.lineTo(side < 0 ? -10 : W + 10, 0);
      ctx.closePath();
      ctx.clip();
      ctx.globalAlpha = .22 * fade;
      ctx.fillStyle = 'rgb(252,236,244)';
      ctx.fillRect(0, 0, W, H);
      weaveFill(ctx, 0, 0, W, H, .5 * fade);
      ctx.restore();
      // The torn edge glows.
      for (let y = 0; y < H; y += 30) {
        const xa = x + off + (hash(y, 141) - .5) * 26, xb = x + off + (hash(y + 30, 141) - .5) * 26;
        silk(ctx, xa, y, xb, y + 30, 10, fade * .7, false);
      }
    }
  }
  // Shreds of cloth.
  const pat = weavePattern(ctx);
  const shreds = count(14, lite);
  for (let i = 0; i < shreds; i++) {
    const ang = hash(i, 151) * TAU;
    const r = 40 + 320 * ease(p) * (.4 + .7 * hash(i, 152));
    const sx = x + Math.cos(ang) * r, sy = e.y + Math.sin(ang) * r * .7 + 120 * p * p;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ang + p * (4 + 6 * hash(i, 153)));
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = (1 - p) * .8;
    ctx.fillStyle = pat ?? 'rgb(255,226,240)';
    const w = 14 + 22 * hash(i, 154), h = 10 + 14 * hash(i, 155);
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = (1 - p) * .5;
    ctx.strokeStyle = '#fff0f7';
    ctx.lineWidth = 1;
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.restore();
  }
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 1 - ease(p / .2);
  glow(ctx, x, e.y, 200, WHITE_RGB);
  const n = count(16, lite);
  for (let i = 0; i < n; i++) {
    const ang = i * TAU / n + hash(i, 142) * .4;
    const r0 = 20 + 300 * ease(p) * (.5 + .6 * hash(i, 143));
    const x0 = x + Math.cos(ang) * r0, y0 = e.y + Math.sin(ang) * r0 * .8;
    const len = 46 * (1 - p) + 10;
    silk(ctx, x0, y0, x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len * .8, 12, (1 - p) * .95, false);
  }
  scatter(ctx, x, e.y, count(40, lite), p, 420, 161, 1, .75, 40);
  knot(ctx, x, e.y, 34 * (1 - p) + 6, 1 - p);
}

/* ---- effects ---- */

export function drawOrimoeFx(ctx: CanvasRenderingContext2D, e: Effect, liteFx = false, _images?: ImageCache): boolean {
  if (!e.type.startsWith('orimoe-')) return false;
  const el = e.max - e.life;
  const dir = e.dir ?? 1;
  ctx.save();
  switch (e.type) {
    case 'orimoe-swing': swing(ctx, e, el, dir, liteFx); break;
    case 'orimoe-guard': guard(ctx, e, el, dir, liteFx); break;
    // 悬浮: she settles out of a jump in light — one soft ring on the floor and a few bokeh.
    case 'orimoe-hover-land': {
      const k = ease(el / e.max);
      ctx.save();
      ctx.translate(e.x, e.y - 6);
      ctx.scale(1, .2);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = (1 - k) * .5;
      glow(ctx, 0, 0, 30 + 50 * k, PINK_RGB);
      ctx.restore();
      scatter(ctx, e.x, e.y - 8, count(8, liteFx), k, 70, 171, 1, .25, 30);
      break;
    }
    case 'orimoe-cast-glow': {
      // U's raised hand: a point of light that swells while the thread above is lit, and glints gathering into it.
      const k = Math.min(1, el / Math.max(.05, e.max));
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = .35 + .45 * k;
      glow(ctx, e.x, e.y, 18 + 18 * k, PINK_RGB);
      bokeh(ctx, e.x, e.y, 10 + 6 * k, BOKEH[3], .8);
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = .9;
      sparkle(ctx, e.x, e.y, 6 + 7 * k);
      break;
    }
    case 'orimoe-hush': hush(ctx, e, el, liteFx); break;
    case 'orimoe-warp-tell': warpTell(ctx, e, el, liteFx); break;
    case 'orimoe-warp': warp(ctx, e, el, liteFx); break;
    case 'orimoe-weft-tell': weftTell(ctx, e, el, liteFx); break;
    case 'orimoe-weft': weft(ctx, e, el, liteFx); break;
    case 'orimoe-trip': trip(ctx, e, el, liteFx); break;
    case 'orimoe-reel': reel(ctx, e, el, liteFx); break;
    case 'orimoe-latch': latch(ctx, e, el, liteFx); break;
    case 'orimoe-snap': snap(ctx, e, el, liteFx); break;
    case 'orimoe-bloom': bloom(ctx, e, el, liteFx); break;
    case 'orimoe-weave-cast': weaveCast(ctx, e, el, liteFx); break;
    case 'orimoe-rip': rip(ctx, e, el, liteFx); break;
    default: ctx.restore(); return false;
  }
  ctx.restore();
  return true;
}
