/* 卡牌模式 · 卡面（v0 出卡 + 25 张织萌 Q 版通用牌）。样式照 docs/mockups/card-face.html。 */
import { BANDS } from '../data/bands.ts';
import { PLAYABLE_BY_ID } from '../data/characters.ts';
import { avatarPath, resolvePortrait, viewOf } from '../data/skins.ts';
import type { CharacterData } from '../data/types.ts';
import { ATTACK_STATES, makeFighter } from '../game/fighter.ts';
import { staticUrl, loadInto, type ImageCache } from '../assets/loader.ts';
import type { FighterView } from '../render/view.ts';
import { dressCharacter } from '../shop/state.ts';
import { type CardDef, KIND_NAME } from './convert.ts';
import { genericArtSources, genericDesc } from './generic.ts';

const W = 232, H = 222, DPR = 2, FLOOR = H - 12;
const KCOLOR: Record<CardDef['kind'], string> = {
  atk: 'var(--k-atk)', skill: 'var(--k-skill)', power: 'var(--k-power)', stance: 'var(--k-stance)', status: 'var(--k-status)',
};
const GEN_PAL: Record<CardDef['kind'], [string, string, string]> = {
  atk: ['#3b1628', '#ff3b7f', '#ff96b8'],
  skill: ['#142847', '#3d8bff', '#9fd0ff'],
  power: ['#382810', '#e0a526', '#ffe49e'],
  stance: ['#291a4a', '#8b5cf6', '#cdb4ff'],
  status: ['#20212b', '#565866', '#9da1b4'],
};
const RARITY_LABEL = { basic: '基础', common: '普通', rare: '稀有', status: '状态' } as const;
const RARITY_PIPS = { basic: 1, common: 2, rare: 3, status: 0 } as const;

/** 罗马音对照表：角色 id 转大写不合适的写在这里。 */
const ROMAJI: Record<string, string> = {};

let IMAGES: ImageCache | null = null;
let VIEWS: Map<string, FighterView> | null = null;
export function setFaceContext(images: ImageCache, views: Map<string, FighterView>): void { IMAGES = images; VIEWS = views; }

/** 这些牌的画要用到的图（L 立绘 + 通用牌姿势与配景）。 */
export function artSources(ds: CardDef[]): string[] {
  const out = new Set<string>(genericArtSources(ds));
  for (const d of ds) if (d.slot === 5 && d.charId) {
    const base = PLAYABLE_BY_ID.get(d.charId);
    const p = resolvePortrait(base ? dressCharacter(base) : d.charId);
    if (p) out.add(p.src);
  }
  return [...out];
}

export const romajiOf = (id: string) => ROMAJI[id] ?? (id ? id.toUpperCase() : 'GUARD');

/* ---------- 颜色 ---------- */
function hex(c: string): [number, number, number] {
  const m = c.replace('#', '');
  const n = parseInt(m.length === 3 ? m.split('').map(x => x + x).join('') : m.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a: string, b: string, k: number): string {
  const x = hex(a), y = hex(b);
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',')})`;
}
function rgba(c: string, a: number): string { const [r, g, b] = hex(c); return `rgba(${r},${g},${b},${a})`; }
function mk(w: number, h: number): HTMLCanvasElement { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

/* ---------- 底：角色色夜场，脚下最亮；按类型一种硬几何 ---------- */
type Geo = 'band' | 'wedge' | 'arc' | 'disc' | 'none';
function geoOf(d: CardDef, c?: CharacterData): Geo {
  if (!c) return 'none';
  const t = c.skills[d.slot]?.type;
  if (d.slot === 5 || t === 'projectile') return 'disc';
  if (t === 'dash' || t === 'grab') return 'wedge';
  if (t === 'launch' || t === 'sweep' || t === 'upper' || t === 'endure') return 'arc';
  return 'band';
}
function ground(ctx: CanvasRenderingContext2D, geo: Geo, color: string): void {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mix(color, '#0b0c14', .82)); g.addColorStop(.55, mix(color, '#10121c', .45)); g.addColorStop(1, mix(color, '#ffffff', .22));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.fillStyle = rgba(color, .22);
  if (geo === 'band') { ctx.beginPath(); ctx.moveTo(-10, H * .78); ctx.lineTo(W + 10, H * .18); ctx.lineTo(W + 10, H * .42); ctx.lineTo(-10, H * 1.02); ctx.fill(); }
  if (geo === 'wedge') for (const [o, a] of [[0, .9], [44, .5]]) { ctx.globalAlpha = a; ctx.beginPath(); ctx.moveTo(-20 + o, 0); ctx.lineTo(60 + o, 0); ctx.lineTo(150 + o, H); ctx.lineTo(70 + o, H); ctx.fill(); }
  if (geo === 'arc') { ctx.beginPath(); ctx.arc(W * .45, H + 30, 170, Math.PI, 0); ctx.arc(W * .45, H + 30, 120, 0, Math.PI, true); ctx.fill(); }
  if (geo === 'disc') { ctx.beginPath(); ctx.arc(W * .7, H * .3, 92, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  const fl = ctx.createLinearGradient(0, 0, W, 0);
  fl.addColorStop(0, 'rgba(232,238,252,0)'); fl.addColorStop(.5, 'rgba(232,238,252,.35)'); fl.addColorStop(1, 'rgba(232,238,252,0)');
  ctx.fillStyle = fl; ctx.fillRect(0, FLOOR, W, 1.2);
}

function soft(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, a: number): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}

function beam(ctx: CanvasRenderingContext2D, x: number, top: number, bottom: number, wTop: number, wBot: number, color: string, a: number): void {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const steps = 20;
  for (let i = 0; i < steps; i++) {
    const t0 = i / steps, t1 = (i + 1) / steps, y0 = top + (bottom - top) * t0, y1 = top + (bottom - top) * t1;
    const w = wTop + (wBot - wTop) * t0;
    const g = ctx.createLinearGradient(x - w, 0, x + w, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = a * (.35 + .65 * t0); ctx.fillStyle = g; ctx.fillRect(x - w, y0, w * 2, y1 - y0 + .5);
  }
  ctx.restore();
  soft(ctx, x, bottom, wBot * 1.35, color, a * .78);
}

function motes(ctx: CanvasRenderingContext2D, n: number, x0: number, x1: number, y0: number, y1: number, color: string, seed: number): void {
  let s = seed;
  const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = color;
  for (let i = 0; i < n; i++) { const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0), r = .8 + rnd() * 1.8; ctx.globalAlpha = .35 + rnd() * .5; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
  ctx.restore();
}

/* 罗马音大字 */
function romaji(ctx: CanvasRenderingContext2D, text: string, dark: boolean): void {
  ctx.save();
  const X0 = -6, base = 104;
  const font = (k: number) => `900 ${base * k}px "MF Poster", "Arial Black", sans-serif`;
  ctx.font = font(1);
  const full = ctx.measureText(text).width, last = ctx.measureText(text.slice(-1)).width;
  let k: number, x = X0;
  if (text.length <= 7) {
    k = Math.min(1, (W - X0) / (full - last / 2));
    x = Math.max(X0, W + last * k / 2 - full * k);
  } else {
    k = Math.min(1, (W - 8 - X0) / ctx.measureText(text.slice(0, 7)).width);
  }
  ctx.font = font(k);
  const g = ctx.createLinearGradient(0, FLOOR - base * k * .75, 0, FLOOR);
  g.addColorStop(0, dark ? 'rgba(255,200,210,.06)' : 'rgba(238,243,255,.05)'); g.addColorStop(1, dark ? 'rgba(255,200,210,.38)' : 'rgba(238,243,255,.46)');
  ctx.fillStyle = g; ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, FLOOR + base * k * .1);
  ctx.restore();
}

/* ---------- 剪影：技能生效时刻那一格 ---------- */
const S = 400;
function poseMask(c: CharacterData, slot: number): HTMLCanvasElement | null {
  const view = VIEWS ? viewOf(VIEWS, c) : undefined;
  if (!view || (view.sheetReady && !view.sheetReady())) return null;
  const f = makeFighter(c, 0, { x: 0, facing: 1, controller: null, energy: 999, team: 0 });
  const skill = c.skills[slot];
  const t = Math.min(skill.duration - .02, skill.start + .03);
  f.attack = { skill, index: slot, form: 0, serial: 1, t, emitted: true, shots: 0, burst: 0, hit: new Set(), endure: 0, liftAt: 0, tossAt: 0, hold: -1, anchor: 0 };
  f.animState = ATTACK_STATES[slot]; f.animTime = t; f.animSerial = 1;
  const m = mk(S, S), x = m.getContext('2d')!;
  view.draw(x, f, S / 2, S - 40, 1, '#ffffff');
  return m;
}
function bbox(c: HTMLCanvasElement): [number, number, number, number] | null {
  const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
  let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) {
    if (d[(y * c.width + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  return x1 < 0 ? null : [x0, y0, x1 + 2, y1 + 2];
}
function silhouette(ctx: CanvasRenderingContext2D, mask: HTMLCanvasElement, color: string, cx: number, height: number): void {
  const box = bbox(mask);
  if (!box) return;
  const [x0, y0, x1, y1] = box;
  const s = height / Math.max(1, y1 - y0);
  const dx = cx - (x0 + x1) / 2 * s, dy = FLOOR - y1 * s;
  const body = mk(S, S), b = body.getContext('2d')!;
  b.drawImage(mask, 0, 0);
  b.globalCompositeOperation = 'source-in';
  const g = b.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, mix(color, '#232a44', .75)); g.addColorStop(1, '#0b0c12');
  b.fillStyle = g; b.fillRect(0, 0, S, S);
  const rim = mk(S, S), r = rim.getContext('2d')!;
  r.drawImage(mask, -3 / s, -2 / s); r.globalCompositeOperation = 'source-in'; r.fillStyle = '#eef3ff'; r.fillRect(0, 0, S, S);
  r.globalCompositeOperation = 'destination-out'; r.drawImage(mask, 0, 0);
  const glow = mk(S, S), gl = glow.getContext('2d')!;
  gl.filter = 'blur(9px)'; gl.drawImage(mask, 0, 0); gl.filter = 'none'; gl.globalCompositeOperation = 'source-in'; gl.fillStyle = color; gl.fillRect(0, 0, S, S);
  ctx.save(); ctx.translate(dx, dy); ctx.scale(s, s);
  ctx.globalAlpha = .6; ctx.drawImage(glow, 0, 0); ctx.globalAlpha = 1;
  ctx.drawImage(body, 0, 0);
  ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(rim, 0, 0);
  ctx.restore();
}

/* ---------- 通用牌：Q 版小人 + 场景光 + 现成道具 ---------- */
const FACE_CACHE_MAX = 64;
function lruGet<V>(map: Map<string, V>, key: string): V | undefined {
  const hit = map.get(key);
  if (hit !== undefined) { map.delete(key); map.set(key, hit); }
  return hit;
}
function lruSet<V>(map: Map<string, V>, key: string, val: V): void {
  if (map.has(key)) map.delete(key);
  else if (map.size >= FACE_CACHE_MAX) {
    const first = map.keys().next().value;
    if (first !== undefined) map.delete(first);
  }
  map.set(key, val);
}

const litCache = new Map<string, HTMLCanvasElement>();
function litPose(img: HTMLImageElement, tint: string, light: string): HTMLCanvasElement {
  const key = img.src + '|' + tint;
  const hit = lruGet(litCache, key);
  if (hit) return hit;
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  const c = mk(w, h), x = c.getContext('2d')!;
  x.drawImage(img, 0, 0);
  x.globalCompositeOperation = 'source-atop'; x.globalAlpha = .07; x.fillStyle = tint; x.fillRect(0, 0, w, h);
  const top = mk(w, h), t = top.getContext('2d')!;
  t.drawImage(img, 0, 0); t.globalCompositeOperation = 'destination-out'; t.drawImage(img, 0, 4);
  t.globalCompositeOperation = 'source-in'; t.fillStyle = light; t.fillRect(0, 0, w, h);
  x.globalAlpha = .45; x.globalCompositeOperation = 'lighter'; x.drawImage(top, 0, 0);
  lruSet(litCache, key, c);
  return c;
}

function imgOf(src: string): HTMLImageElement | null {
  if (!IMAGES) return null;
  const hit = IMAGES.get(src);
  if (hit?.naturalWidth) return hit;
  void loadInto(IMAGES, src, 1);
  return null;
}

function drawCrowd(ctx: CanvasRenderingContext2D, fan: HTMLImageElement): void {
  const fanSil = mk(512, 256), fs = fanSil.getContext('2d')!;
  fs.drawImage(fan, 0, 0, 512, 256, 0, 0, 512, 256);
  fs.globalCompositeOperation = 'source-in'; fs.fillStyle = '#0d1424'; fs.fillRect(0, 0, 512, 256);
  for (const [y, sc, a, dx] of [[FLOOR - 14, .34, .55, 0], [FLOOR - 2, .44, .95, 34]]) {
    for (let i = -1; i < 6; i++) {
      const w = 256 * sc, x = i * 52 + dx - 24, yy = y - w + 6;
      ctx.save(); ctx.globalAlpha = a; if (a < .7) ctx.filter = 'blur(1px)';
      ctx.drawImage(fanSil, (i & 1) * 256, 0, 256, 256, x, yy, w, w);
      ctx.restore();
      for (const ox of [.3, .72]) {
        const gx = x + w * ox, gy = yy + w * (.42 + (i & 1) * .05);
        soft(ctx, gx, gy, 9 * sc / .44, '#9fd0ff', a * .9);
        ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#e8f4ff';
        ctx.fillRect(gx - 1.1, gy - 6 * sc / .44, 2.2, 10 * sc / .44);
        ctx.restore();
      }
    }
  }
}

function renderGenericArt(ctx: CanvasRenderingContext2D, d: CardDef): boolean {
  const pal = GEN_PAL[d.kind];
  const [, mid, accent] = pal;
  ground(ctx, 'none', mid);
  romaji(ctx, d.enWord ?? 'CARD', false);

  const cx = W * .44;
  const sc = d.scene ?? 'plain';
  let ok = true;

  if (sc === 'crowd' || sc === 'chorus') {
    const fan = imgOf('/musou/mobs/fan.png');
    if (fan) drawCrowd(ctx, fan); else ok = false;
    if (sc === 'chorus') beam(ctx, cx, -10, FLOOR, 26, 84, '#9fd0ff', .48);
  } else if (sc === 'session') {
    const fan = imgOf('/musou/mobs/fan.png');
    if (fan) {
      const w = 104, x = W * .62, y = FLOOR - w + 10;
      ctx.save(); ctx.globalAlpha = .88; ctx.translate(x + w, y); ctx.scale(-1, 1);
      ctx.drawImage(fan, 0, 0, 256, 256, 0, 0, w, w);
      ctx.restore();
    } else ok = false;
  } else if (sc === 'spot' || sc === 'drill') {
    beam(ctx, cx + 4, -10, FLOOR, 10, 58, sc === 'drill' ? '#ffe09a' : '#fff1c8', .52);
  } else if (sc === 'pillar' || sc === 'encore') {
    beam(ctx, cx, -10, FLOOR, 28, 82, '#ffb3d1', .5);
    motes(ctx, 20, 30, W - 30, 20, FLOOR - 20, '#ffd6e6', 8);
  } else if (sc === 'speaker') {
    const sp = imgOf('/musou/objects/prop-speaker.png');
    if (sp) { const s = 92 / sp.naturalWidth; ctx.drawImage(sp, cx - 18, FLOOR - sp.naturalHeight * s + 4, sp.naturalWidth * s, sp.naturalHeight * s); } else ok = false;
  } else if (sc === 'rig') {
    const rig = imgOf('/musou/objects/prop-rig.png');
    if (rig) { const s = 150 / rig.naturalWidth; ctx.save(); ctx.globalAlpha = .72; ctx.drawImage(rig, W * .48, 8, rig.naturalWidth * s, rig.naturalHeight * s); ctx.restore(); } else ok = false;
    beam(ctx, W * .66, 30, FLOOR, 8, 48, '#a6eeff', .42);
  } else if (sc === 'drink') {
    const dr = imgOf('/musou/objects/supply-drink.png');
    if (dr) { const s = 54 / dr.naturalWidth; ctx.drawImage(dr, cx + 46, FLOOR - dr.naturalHeight * s, dr.naturalWidth * s, dr.naturalHeight * s); } else ok = false;
  } else if (sc === 'crate') {
    const cr = imgOf('/musou/objects/prop-crate.png');
    if (cr) { const s = 120 / cr.naturalWidth; ctx.save(); ctx.filter = 'brightness(.8)'; ctx.drawImage(cr, cx + 28, FLOOR - cr.naturalHeight * s + 4, cr.naturalWidth * s, cr.naturalHeight * s); ctx.restore(); } else ok = false;
  } else if (sc === 'speed' || sc === 'speed-rev') {
    ctx.save(); ctx.strokeStyle = 'rgba(200,235,255,.45)'; ctx.lineWidth = 2;
    const dir = sc === 'speed' ? 1 : -1;
    for (let i = 0; i < 6; i++) {
      const y = 50 + i * 24, x0 = 28 + (i % 2) * 26;
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + 95 * dir, y - 8); ctx.stroke();
    }
    ctx.restore();
  } else if (sc === 'wave' || sc === 'arc' || sc === 'hit' || sc === 'pick' || sc === 'tempo') {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = rgba(accent, .6); ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.arc(cx + 24, FLOOR - 78, 34 + i * 24, -0.8, 0.8); ctx.stroke();
    }
    ctx.restore();
  } else if (sc === 'confetti' || sc === 'sparkle' || sc === 'notes') {
    motes(ctx, 18, 30, W - 20, 30, FLOOR - 20, accent, (d.pose ?? 1) * 13);
  } else if (sc === 'curtain') {
    const g = ctx.createLinearGradient(0, 0, W * .45, 0);
    g.addColorStop(0, 'rgba(255,140,185,.28)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W * .45, FLOOR);
  } else {
    soft(ctx, cx, FLOOR - 70, 90, accent, .35);
  }

  const posePath = `/cards/poses/P${String(d.pose ?? 1).padStart(2, '0')}.png`;
  const fig = imgOf(posePath);
  if (fig) {
    const s = (d.pose === 16 ? 172 : 178) / fig.naturalHeight;
    const w = fig.naturalWidth * s, h = fig.naturalHeight * s;
    soft(ctx, cx, FLOOR - h * .45, w * .68, accent, .35);
    ctx.save(); ctx.translate(cx, FLOOR); ctx.scale(1, .18);
    const sh = ctx.createRadialGradient(0, 0, 0, 0, 0, w * .4);
    sh.addColorStop(0, 'rgba(0,0,0,.45)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(0, 0, w * .4, 0, 7); ctx.fill();
    ctx.restore();
    ctx.drawImage(litPose(fig, mid, accent), cx - w / 2, FLOOR - h + 6, w, h);
  } else {
    ok = false;
  }

  if (sc === 'crate' || sc === 'crack') {
    ctx.save(); ctx.strokeStyle = 'rgba(230,230,240,.7)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    for (const [x, y, r] of [[cx - 52, 70, -1], [cx + 50, 64, 1], [cx - 58, 92, -1], [cx + 56, 88, 1]]) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + r * 8, y - 4); ctx.stroke();
    }
    ctx.restore();
  }
  return ok;
}

/* ---------- 一张牌的画 ---------- */
const artCache = new Map<string, HTMLCanvasElement>();
const pending = new Set<string>();

function portraitImg(c: CharacterData): HTMLImageElement | null {
  const p = resolvePortrait(c);
  if (!p || !IMAGES) return null;
  const hit = IMAGES.get(p.src);
  if (hit?.naturalWidth) return hit;
  void loadInto(IMAGES, p.src, 1);
  return null;
}

export function renderArt(d: CardDef): HTMLCanvasElement {
  const base = d.charId ? PLAYABLE_BY_ID.get(d.charId) : undefined;
  const c = base ? dressCharacter(base) : undefined;
  const key = d.base.replace(/\+$/, '') + (c?.skin ? '@' + c.skin : '');
  const hit = lruGet(artCache, key);
  if (hit) return hit;
  const cv = mk(W * DPR, H * DPR), ctx = cv.getContext('2d')!;
  ctx.scale(DPR, DPR);
  const color = c?.color ?? '#7d8aa8';
  let ok = true;
  if (!c || d.genericId) {
    ok = renderGenericArt(ctx, d);
  } else if (d.slot === 5) {
    ground(ctx, 'disc', color);
    soft(ctx, W * .7, H * .3, 110, color, .55);
    romaji(ctx, romajiOf(c.id), true);
    const p = portraitImg(c);
    if (p) { const s = (H * 2.1) / p.naturalHeight; ctx.drawImage(p, W * .42 - p.naturalWidth * s / 2, 8, p.naturalWidth * s, p.naturalHeight * s); } else ok = false;
    const v = ctx.createLinearGradient(0, H * .6, 0, H); v.addColorStop(0, 'rgba(20,10,20,0)'); v.addColorStop(1, 'rgba(20,10,20,.55)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  } else {
    ground(ctx, geoOf(d, c), color);
    romaji(ctx, romajiOf(c.id), false);
    soft(ctx, W * .7, H * .48, 70, mix(color, '#ffffff', .45), .45);
    const mask = poseMask(c, d.slot);
    if (mask) silhouette(ctx, mask, color, W * .42, d.slot <= 1 ? 160 : 168); else ok = false;
    soft(ctx, W * .72, H * .46, 34, '#ffffff', .25);
    motes(ctx, 9, 130, 220, 50, 170, mix(color, '#ffffff', .6), d.slot * 7 + 3);
  }
  if (ok) lruSet(artCache, key, cv); else pending.add(key);
  return cv;
}

/** 素材到齐后重画还缺图的牌。 */
export function artPending(): boolean { return pending.size > 0; }
export function refreshArt(): void { for (const k of pending) artCache.delete(k); pending.clear(); }

/* ---------- 牌面文字 ---------- */
const N = (n: number) => `<span class="n">${n}</span>`;
const B = (w: string) => `<b>${w}</b>`;

export function descOf(d: CardDef, buff = 0): string {
  if (d.genericId) return genericDesc(d, buff);
  const out: string[] = [];
  const dmg = d.dmg + (d.dmg > 0 ? buff : 0);
  const mass = d.words.includes('群体');
  if (d.kind === 'stance') {
    const tot = dmg * d.hits;
    out.push(`${B('架势')}：本轮敌人出手前先${B('反击')} ${N(tot)}；没触发则下回合 ${N(Math.floor(tot / 2))} ${B('格挡')}。`);
  } else if (dmg > 0) {
    out.push(`${mass ? `对${B('全体')}` : ''}造成 ${N(dmg)}${d.hits > 1 ? `×${N(d.hits)}` : ''} 伤害。`);
  }
  for (const w of d.words) {
    const n = d.amt[w] ?? 0;
    switch (w) {
      case '易伤': out.push(`施加 ${N(n)} 层${B('易伤')}。`); break;
      case '虚弱': out.push(`施加 ${N(n)} 层${B('虚弱')}。`); break;
      case '灼烧': out.push(`${B('灼烧')} ${N(n)}。`); break;
      case '眩晕': out.push(`${B('眩晕')}。`); break;
      case '混乱': out.push(`${B('混乱')}。`); break;
      case '沉默': out.push(`${B('沉默')}。`); break;
      case '夺气': out.push(`${B('夺气')} ${N(n)}。`); break;
      case '击退': out.push(`${B('击退')}。`); break;
      case '破防': out.push(`${B('破防')}。`); break;
      case '格挡': out.push(`获得 ${N(n)} ${B('格挡')}。`); break;
      case '回复': out.push(`${B('回复')} ${N(n)}。`); break;
      case '强化': out.push(`${B('强化')} ${N(n)}。`); break;
      case '解控': out.push(`${B('解控')}。`); break;
      case '持续': out.push(`${B('持续')} ${N(n)} 回合。`); break;
    }
  }
  if (d.shape === 'grab') out.push(`只能打「近」，无视格挡。`);
  return out.join('');
}

function distOf(d: CardDef): string {
  if (d.fnTag) return d.fnTag;
  if (d.kind === 'stance' || d.shape === 'none') return '自身';
  if (d.shape === 'ranged') return '远';
  if (d.shape === 'dash') return '突进 → 近';
  if (d.shape === 'grab') return '近身';
  return d.words.includes('击退') ? '近 → 远' : '近';
}

function ticks(d: CardDef): string {
  if (d.genericId) {
    const r = RARITY_PIPS[d.rarity ?? 'common'];
    return `<div class="pips r${r}">${[1, 2, 3].map(i => `<i class="${i <= r ? 'on' : ''}"></i>`).join('')}</div>`;
  }
  const tier = (i: number) => i === 5 ? 2 : i <= 1 ? 0 : 1;
  return '<div class="ticks">' + [0, 1, 2, 3, 4, 5].map(i => `<i class="t${tier(i)}${i === d.slot ? ' on' : ''}"></i>`).join('') + '</div>';
}

function barcode(seed: string): string {
  let h = 0; for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  let x = 0, bars = '';
  for (let i = 0; i < 26; i++) { h = (h * 1103515245 + 12345) >>> 0; const w = 1 + (h >>> 16) % 3; if (i % 2 === 0) bars += `<rect x="${x}" y="0" width="${w * .8}" height="14"/>`; x += w; }
  return `<svg viewBox="0 0 ${x} 14" width="${x * 1.2}" fill="#8a8496" aria-hidden="true">${bars}</svg>`;
}

function sideOf(d: CardDef, c?: CharacterData): string {
  if (d.genericId || !c) return `ORIMOE · ${d.enWord ?? 'CARD'}`;
  const band = BANDS.find(b => b.id === c.bands?.[0])?.name.toUpperCase() ?? 'SOLO';
  return `${band} · ${d.slot === 5 ? 'SP' : '0' + (d.slot + 1)}/06`;
}

const esc = (s: string) => s.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]!));

/** 一张卡（DOM）。buff：当前强化层数；costOverride：动态降费后显示的费用。 */
export function cardEl(d: CardDef, buff = 0, costOverride?: number): HTMLElement {
  const base = d.charId ? PLAYABLE_BY_ID.get(d.charId) : undefined;
  const c = base ? dressCharacter(base) : undefined;
  const el = document.createElement('div');
  el.className = 'cf-card' + (d.slot === 5 ? ' holo' : '') + (d.plus ? ' plus' : '');
  el.style.setProperty('--k', KCOLOR[d.kind]);
  const avatar = c ? staticUrl(avatarPath(c)) : '';
  const shownCost = d.unplayable ? '—' : d.xCost ? 'X' : d.qi ? String(d.qi) : String(costOverride ?? d.cost);
  const disc = !d.qi && !d.xCost && !d.unplayable && costOverride !== undefined && costOverride < d.cost;
  const footLeft = d.genericId || !c
    ? `${RARITY_LABEL[d.rarity ?? 'common']}`
    : `${avatar ? `<img src="${avatar}" alt="">` : '<span class="cf-dot"></span>'}${esc(romajiOf(d.charId))}`;
  el.innerHTML = `
    <div class="cf-art"><div class="cf-cost${d.qi ? ' qi' : ''}${disc ? ' disc' : ''}">${shownCost}</div><div class="cf-side">${esc(sideOf(d, c))}</div></div>
    <div class="cf-perf"></div><div class="cf-stripe"></div>
    <div class="cf-lock">${ticks(d)}<div class="cf-nm"><div class="cf-name">${esc(d.name)}</div><div class="cf-sub">${d.assist ? '援护 · ' : ''}${KIND_NAME[d.kind]} <i>/ ${distOf(d)}</i></div></div></div>
    <div class="cf-desc">${descOf(d, buff)}</div>
    <div class="cf-foot">${footLeft}${barcode(d.name + d.slot)}</div>`;
  const art = renderArt(d);
  const cv = mk(art.width, art.height);
  cv.getContext('2d')!.drawImage(art, 0, 0);
  el.querySelector('.cf-art')!.prepend(cv);
  return el;
}
