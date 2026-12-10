import { hoverLift } from './hover.ts';
import type { FighterView, FrozenPose } from './view.ts';
import { isInvulnerable, type Fighter } from '../game/fighter.ts';
import { LITE_SCALE, liteSrc, missingImages, portraitSrc, type ImageCache } from '../assets/loader.ts';
import { CELL, bodySquash, clipFor, type Clip } from './clips.ts';
import { PAREO_HAIR_MASKS, wigCell, wigOf } from './pareoWig.ts';
import { drawPareoSwap } from './pareoFx.ts';

const rimCache = new Map<string, HTMLCanvasElement>();
const cellCache = new Map<string, HTMLCanvasElement>();
const tintCache = new Map<string, HTMLCanvasElement>();

/** Phones bake and blit at low smoothing. `body.touch` is the capability class from device.ts. */
function phoneRaster(): boolean {
  return typeof document !== 'undefined' && !!document.body?.classList.contains('touch');
}

function bakeQuality(): 'low' | 'high' {
  return phoneRaster() ? 'low' : 'high';
}

/** ponytail: LRU cap per baked-cell cache. A cell is h×h (181px ≈ 130KB on a dpr-1 canvas,
 *  ~240KB at the arena's usual device scale), the working set is the fielded cast's cells,
 *  and 256 keeps the worst case bounded at ~60MB; eviction rebuilds on demand, so the worst
 *  case is a one-frame bake. Raise only with a memory reason.
 *  Rims match the cell cap: a 2v2 with summons fields up to 8 rimmed bodies, and 128 thrashed
 *  there, re-baking mid-fight. A phone rim is ~106KB at dpr 1, so 256 tops out near 27MB. */
const CELL_CACHE_MAX = 256;
const RIM_CACHE_MAX = 256;

/** LRU get-or-bake. Refreshing on hit keeps the hot cells of the current match alive. */
function cacheCell(cache: Map<string, HTMLCanvasElement>, max: number, key: string, bake: () => HTMLCanvasElement): HTMLCanvasElement {
  const hit = cache.get(key);
  if (hit) {
    cache.delete(key);
    cache.set(key, hit);
    return hit;
  }
  const made = bake();
  if (cache.size >= max) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, made);
  return made;
}

/** The 256px cell pre-scaled to the raster size it is blitted at, so the per-draw cost is a
 *  1:1 blit instead of a high-quality resample of the whole sheet. */
function prescaledCell(im: HTMLImageElement, sx: number, sy: number, cs: number, h: number): HTMLCanvasElement {
  const quality = bakeQuality();
  return cacheCell(cellCache, CELL_CACHE_MAX, im.src + '|' + sx + '|' + sy + '|' + h + '|' + quality, () => {
    const c = document.createElement('canvas');
    c.width = h;
    c.height = h;
    const g = c.getContext('2d');
    if (!g) return c;
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = quality;
    g.drawImage(im, sx, sy, cs, cs, 0, 0, h, h);
    return c;
  });
}

/** Extra brightness on top of the plain cell: the hit flash is ×2.1, the invuln glow ×1.25.
 *  Added with 'lighter' instead of a baked brightness() copy, so flashes take no cache slots
 *  and still show where canvas `filter` is unsupported (Safari before 18). */
function spriteBoost(f: Fighter): number {
  if (f.hitFlash > 0) return 1.1;
  if (isInvulnerable(f, .1)) return .25;
  return 0;
}

const RIM = 3;
const RIM_PAD = 4;
/** 无敌仓库大王: the box art's bottom face is a perspective parallelogram, so the picture sinks
 *  until its LEFT/RIGHT bottom vertices straddle the shared foot line — the front tip (the
 *  lowest point) deliberately hangs below. Measured on the current sheet: vertices y=191/167,
 *  average 179 → 46px at h=181, backed off to 40 after eyeballing. Re-measure if the art is replaced. */
const BOX_SINK = 40;
/** Special-sheet scale pivots here: the shared foot line, 12px above the cell bottom. */
const FOOT_MARGIN = 12;

/** ~3px stroke from the smoothed silhouette, then a 1px blur so the edge isn't stepped. Cached per cell.
 *  Phones stamp 8 times and skip the blur: 40 draws plus a filter bake hitch a 2v2 round start. */
function hardRim(im: HTMLImageElement, sx: number, sy: number, cs: number, h: number, color: string): HTMLCanvasElement {
  const phone = phoneRaster();
  const key = im.src + '|' + sx + '|' + sy + '|' + h + '|' + color + (phone ? '|p' : '');
  return cacheCell(rimCache, RIM_CACHE_MAX, key, () => {
    const quality = phone ? 'low' : 'high';
    const tinted = document.createElement('canvas');
    tinted.width = h;
    tinted.height = h;
    const tg = tinted.getContext('2d');
    if (!tg) return tinted;
    tg.imageSmoothingEnabled = true;
    tg.imageSmoothingQuality = quality;
    tg.drawImage(im, sx, sy, cs, cs, 0, 0, h, h);
    tg.globalCompositeOperation = 'source-in';
    tg.fillStyle = color;
    tg.fillRect(0, 0, h, h);

    const size = h + RIM_PAD * 2;
    const raw = document.createElement('canvas');
    raw.width = size;
    raw.height = size;
    const rg = raw.getContext('2d');
    if (!rg) return tinted;
    rg.imageSmoothingEnabled = true;
    rg.imageSmoothingQuality = quality;
    const steps = phone ? 8 : 20;
    for (const radius of [RIM, RIM * 0.5]) {
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        rg.drawImage(tinted, RIM_PAD + Math.cos(a) * radius, RIM_PAD + Math.sin(a) * radius);
      }
    }
    if (phone) return raw;

    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    if (!g) return raw;
    g.imageSmoothingEnabled = true;
    g.filter = 'blur(0.8px)';
    g.drawImage(raw, 0, 0);
    return c;
  });
}

/** Flat colour wash over the opaque pixels, baked per (sheet, cell, raster size, tint).
 *  Same trick as the 墨缇丝 afterimage. `h` is the logical draw size, `hs` the raster size. */
function drawTint(ctx: CanvasRenderingContext2D, im: HTMLImageElement, sx: number, sy: number, cs: number, h: number, hs: number, tint: string): void {
  if (typeof document === 'undefined') {
    ctx.drawImage(im, sx, sy, cs, cs, -Math.round(h / 2), -h, h, h);
    return;
  }
  const quality = bakeQuality();
  const baked = cacheCell(tintCache, CELL_CACHE_MAX, im.src + '|' + sx + '|' + sy + '|' + hs + '|' + tint + '|' + quality, () => {
    const c = document.createElement('canvas');
    c.width = hs;
    c.height = hs;
    const g = c.getContext('2d');
    if (!g) return c;
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = quality;
    g.drawImage(im, sx, sy, cs, cs, 0, 0, hs, hs);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = tint;
    g.fillRect(0, 0, hs, hs);
    return c;
  });
  ctx.drawImage(baked, -Math.round(h / 2), -h, h, h);
}

/* 换表闪: a character whose special cells are drawn to other proportions than her common ones hides the jump
   between the two sheets under a quick pop — a stretch about the feet, a white flash of the new cell, then her own
   look on top (SWAP_LOOKS, local body space: feet at 0, forward +x). One tinted blit and a few stamps, only for the
   ~0.16 s after a swap. Wall clock: the pop is cosmetic and too short for pauses to matter. */
type SwapLook = (ctx: CanvasRenderingContext2D, h: number, p: number, toSpecial: boolean) => void;
const SWAP_LOOKS: Record<string, SwapLook> = { pareo: drawPareoSwap };
const SWAP_T = .16;
const swaps = new WeakMap<Fighter, { sheet: string; at: number }>();
function swapOf(f: Fighter, sheet: string): { p: number; look: SwapLook; toSpecial: boolean } | undefined {
  const look = SWAP_LOOKS[f.data.id];
  if (!look || typeof performance === 'undefined') return undefined;
  const now = performance.now() / 1000;
  const s = swaps.get(f);
  if (!s) { swaps.set(f, { sheet, at: -1e9 }); return undefined; }
  if (s.sheet !== sheet) {
    if (sheet === 'special' || s.sheet === 'special') s.at = now;
    s.sheet = sheet;
  }
  const p = (now - s.at) / SWAP_T;
  return p < 1 ? { p: Math.max(0, p), look, toSpecial: sheet === 'special' } : undefined;
}

/* Looks up the cache every frame so a late-loaded sheet replaces the geometry fallback without rebuilding views. */
export class SpriteView implements FighterView {
  constructor(
    private readonly images: ImageCache,
    private readonly common: string,
    private readonly special: string,
    private readonly height: number,
    private readonly fallback: FighterView,
    private readonly frenzy?: string,
    private readonly king?: string,
    private readonly kingScale = 1,
    private readonly world?: string,
    private readonly box?: string,
    private readonly specialScale?: number,
    private readonly worldScale?: number,
    private readonly lift = 0,
    /** 一人二役: the alt form's common and special sheets. */
    private readonly alt?: { common: string; special: string; height?: number; lift?: number; specialScale?: number },
  ) {}

  /** The select screen only needs the idle cell. A missing crop or sheet is "ready" so the block figure can stand in. */
  idleReady(): boolean {
    const stand = portraitSrc(this.common);
    if (stand !== this.common && this.images.get(stand)?.naturalWidth) return true;
    if (missingImages.has(stand) || missingImages.has(this.common)) return true;
    return !!this.images.get(this.common)?.naturalWidth;
  }

  sheetReady(): boolean {
    return !!this.images.get(this.common)?.naturalWidth;
  }

  draw(ctx: CanvasRenderingContext2D, f: Fighter, x: number, y: number, alpha: number, tint?: string, outline?: string, pose?: FrozenPose): void {
    const clip = pose
      ? { sheet: pose.sheet as Clip['sheet'], col: pose.col, row: pose.row, sx: pose.col * CELL, sy: pose.row * CELL }
      : clipFor(f);
    // 无敌仓库大王: one 256×256 picture stands in for the whole body while the form runs.
    // The picture is a single cell, so the clip reads (0,0) and no grid math applies.
    const boxed = f.king && !!this.box && clip.sheet === 'common';
    // 一人二役: a move keeps the sheet of the form it was cast in; otherwise the form that is up.
    const alt = this.alt && (f.attack?.form ?? f.form) === 1 ? this.alt : undefined;
    const src = boxed ? this.box
      : alt && clip.sheet === 'common' ? alt.common
      : alt && clip.sheet === 'special' ? alt.special
      : f.king && clip.sheet === 'common' && this.king
      ? this.king
      : clip.sheet === 'common' ? this.common
      : clip.sheet === 'special' ? this.special
      : clip.sheet === 'world' && this.world ? this.world
      : this.frenzy;
    // Until the full sheet arrives: the 256px crop for the standing pose, else the half-size
    // lite sheet a slow link started on. Fight cells then share one encode.
    const standSrc = portraitSrc(this.common);
    const sheetIm = src ? this.images.get(src) : undefined;
    const stand = src === this.common && standSrc !== this.common && clip.sx === 0 && clip.sy === 0 && !sheetIm?.naturalWidth
      ? this.images.get(standSrc)
      : undefined;
    const lite = src && !sheetIm?.naturalWidth && !stand?.naturalWidth ? this.images.get(liteSrc(src)) : undefined;
    const im = stand?.naturalWidth ? stand : lite?.naturalWidth ? lite : sheetIm;
    if (!im || !im.naturalWidth) { this.fallback.draw(ctx, f, x, y, alpha, undefined, outline); return; }
    const k = im === lite ? LITE_SCALE : 1;
    const h = src === this.king ? this.height * this.kingScale : alt?.height ?? this.height;
    // 悬浮 (hover.ts): floating bodies draw higher; the fighter itself stays on the floor.
    const lift = (alt?.lift ?? this.lift) + hoverLift(f);
    // Bake the cell at the resolution this canvas rasterises at (device pixels in the arena,
    // the portrait's own scale on the select screen), so the blit below is 1:1 instead of a
    // resample. hypot of the x basis is the scale under any entry rotation or skew; the entry
    // transform only — the facing flip and the cartwheel rotate after this. The cap bounds
    // bake memory on huge canvases.
    const m = ctx.getTransform();
    const rawHs = h * Math.hypot(m.a, m.b);
    // Quantize raster bake height to 16px buckets so continuous camera zoom does not thrash cellCache / tintCache.
    const hs = Math.min(512, Math.max(16, Math.round(rawHs / 16) * 16));
    const ax = -Math.round(h / 2);
    const cell = boxed ? { sx: 0, sy: 0 } : { sx: clip.sx * k, sy: clip.sy * k };
    const cs = CELL * k;
    ctx.save();
    try {
      ctx.translate(Math.round(x), Math.round(y) - lift);
      // 微笑大回旋: the cell is a front-facing 大字. Don't mirror it; spin that pose three turns on the screen.
      // Frozen ghosts keep their stamped cell; only the live fighter spins.
      const cartwheel = !pose && f.attack?.skill.fx === 'cartwheel';
      ctx.scale(cartwheel ? 1 : (pose ? pose.facing : f.facing), 1);
      // 有必要说教一下呢: 正坐 — the standing cell pressed flat and low about the feet, smaller with every bubble.
      // 山吹烘焙坊: the same squash, kneaded and rolled flat.
      const squash = pose ? undefined : bodySquash(f);
      if (squash) ctx.scale(squash.x, squash.y);
      if (cartwheel && f.attack) {
        const s = f.attack.skill, end = s.duration - .08;
        if (f.attack.t >= s.start && f.attack.t < end && end > s.start) {
          const p = Math.min(1, Math.max(0, (f.attack.t - s.start) / (end - s.start)));
          const wy = -h * .5;
          ctx.translate(0, wy);
          ctx.rotate(p * Math.PI * 6);
          ctx.translate(0, -wy);
        }
      }
      // 无敌仓库大王: sink the one-picture box onto the floor line (see BOX_SINK).
      if (boxed) ctx.translate(0, BOX_SINK);
      // Undo the body offset baked into the cell so only the prop hangs off the fighter origin.
      if (!boxed && clip.ox) ctx.translate(-Math.round(clip.ox * h / CELL), 0);
      // 必杀表、超必杀表单独缩放时绕脚线，脚不动。一列自己的 scale 优先于整表。
      const sheetScale = boxed ? undefined
        : clip.sheet === 'special' ? (clip.scale ?? alt?.specialScale ?? this.specialScale)
        : clip.sheet === 'world' ? (clip.scale ?? this.worldScale)
        : undefined;
      if (sheetScale) {
        const pivot = -h * FOOT_MARGIN / CELL;
        ctx.translate(0, pivot);
        ctx.scale(sheetScale, sheetScale);
        ctx.translate(0, -pivot);
      }
      const swap = pose || tint || boxed ? undefined : swapOf(f, clip.sheet);
      if (swap) {
        const pivot = -h * FOOT_MARGIN / CELL;
        const e = (1 - swap.p) * (1 - swap.p);
        ctx.translate(0, pivot);
        ctx.scale(1 - .05 * e, 1 + .07 * e);
        ctx.translate(0, -pivot);
      }
      ctx.globalAlpha = alpha;
      if (outline && typeof document !== 'undefined') {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = bakeQuality();
        ctx.drawImage(hardRim(im, cell.sx, cell.sy, cs, h, outline), ax - RIM_PAD, -h - RIM_PAD);
      }
      // The cached size is rounded, but the final transform can still land between device
      // pixels. Filter that last blit too, so mirrored portraits do not jump at landing.
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = bakeQuality();
      if (tint) drawTint(ctx, im, cell.sx, cell.sy, cs, h, hs, tint);
      else {
        // 百变假发: PAREO's hair in another wig's colours (pareoWig.ts). Frozen ghosts and skins keep the art as drawn.
        const wig = pose || f.data.skin ? undefined : wigOf(f);
        const mask = wig != null && (clip.sheet === 'common' || clip.sheet === 'special')
          ? this.images.get(PAREO_HAIR_MASKS[clip.sheet]) : undefined;
        const baked = (wig != null ? wigCell(im, cell.sx, cell.sy, cs, hs, wig, mask) : undefined) ?? prescaledCell(im, cell.sx, cell.sy, cs, hs);
        ctx.drawImage(baked, ax, -h, h, h);
        // Only over a normal paint: the time-stop veil stamps her with destination-out.
        const boost = ctx.globalCompositeOperation === 'source-over' ? spriteBoost(f) : 0;
        if (boost > 0) {
          ctx.globalCompositeOperation = 'lighter';
          for (let k = boost; k > 0; k -= 1) {
            ctx.globalAlpha = alpha * Math.min(1, k);
            ctx.drawImage(baked, ax, -h, h, h);
          }
        }
        if (swap && ctx.globalCompositeOperation === 'source-over') {
          ctx.globalAlpha = alpha * Math.pow(1 - swap.p, 1.6) * .92;
          drawTint(ctx, im, cell.sx, cell.sy, cs, h, hs, '#ffffff');
          ctx.globalAlpha = alpha;
          swap.look(ctx, h, swap.p, swap.toSpecial);
          ctx.globalCompositeOperation = 'source-over';
        }
      }
    } finally {
      ctx.restore();
    }
  }
}
