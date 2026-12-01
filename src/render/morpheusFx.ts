import type { Effect, Projectile } from '../game/game.ts';
import type { Fighter } from '../game/fighter.ts';
import { liteSrc, type ImageCache } from '../assets/loader.ts';
import { FLOOR, W, clamp } from '../game/constants.ts';
import { KARLTON, MORPHEUS_SWARM, RIDE_SHEET } from './clips.ts';
import { TAU, burst, dot, glow, hash, petal, sparkle, streak } from './fxParticles.ts';

/* 莫菲丝 — 梦城堡的造梦师。One visual language, taken from her own skill showcase:
   - white: the 卡尔顿 (sheet ghosts with two pointed ears) and the 安眠伴随兽 (a huge white long-haired dog);
   - teal / ice blue: the comet streaks of her spinning wheel, the dream bubbles, the dog's blue-flame tail;
   - gold-white: every hit ends in a cross star — two long beams, a white core, a spray of five-point stars;
   - purple-red: the spiral over a sleeper's head (噩梦).
   Exaggerated on purpose: the hits flare across a body width and the wall slam fills the side of the screen.
   Only cached stamps (glow, sparkle, petal) and short paths; nothing blurs. Lite mode halves the counts. */

export const MORPHEUS_BACK: readonly string[] = ['morpheus-dust', 'morpheus-skid', 'morpheus-call-floor'];

const KARLTON_SRC = '/sprites/morpheus/karlton.png';
const RIDE_SRC = '/sprites/morpheus/ride.png';
/** A body cell (256) draws at the body height (181); ride.png and karlton.png share that scale. */
const BODY_H = 181;
const PX = BODY_H / 256;

const TEAL = '#3FBFC4';
const TEAL_RGB = '63,191,196';
const ICE_RGB = '170,232,255';
const WHITE_RGB = '255,255,255';
const GOLD = '#ffe9a6';
const GOLD_RGB = '255,226,150';
const DREAM = '#c25cff';
const DREAM_RGB = '194,92,255';
const ROSE = '#ff4f8b';

let lite = false;
const n = (full: number) => (lite ? Math.ceil(full / 2) : full);
const ease = (t: number) => 1 - (1 - clamp(t, 0, 1)) ** 3;
const fadeIO = (el: number, life: number, a: number, b: number) => clamp(el / a, 0, 1) * clamp((life - el) / b, 0, 1);

function image(images: ImageCache | undefined, src: string): HTMLImageElement | undefined {
  const im = images?.get(src);
  if (im?.naturalWidth) return im;
  const lite = images?.get(liteSrc(src, import.meta.env?.PROD ?? false));
  return lite?.naturalWidth ? lite : undefined;
}

/* ---- the shared shapes ---- */

/** A five-point star of outer radius r, filled with the current fillStyle. */
function star5(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number): void {
  if (!(r > .5) || ctx.globalAlpha < .02) return;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot - Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}
/** One beam of the cross: a long thin lozenge, white inside a wider gold one. */
function beam(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, wid: number, rot: number, a: number): void {
  if (!(len > 1) || !(wid > .3)) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  for (const [w, col, k] of [[wid * 2.4, `rgba(${GOLD_RGB},`, .55], [wid, 'rgba(255,255,255,', 1]] as const) {
    ctx.fillStyle = col + (a * k).toFixed(3) + ')';
    ctx.beginPath();
    ctx.moveTo(-len, 0);
    ctx.quadraticCurveTo(0, -w, len, 0);
    ctx.quadraticCurveTo(0, w, -len, 0);
    ctx.fill();
  }
  ctx.restore();
}
/** The signature hit: a cross star of radius r at strength a (0–1), turned slightly by `tilt`. */
function crossStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, a: number, tilt = 0): void {
  if (!(r > 1) || !(a > .02)) return;
  ctx.globalAlpha = a * .55;
  glow(ctx, x, y, r * .9, GOLD_RGB);
  ctx.globalAlpha = a;
  glow(ctx, x, y, r * .38, WHITE_RGB);
  ctx.globalAlpha = 1;
  beam(ctx, x, y, r * 1.55, r * .07 + 1.2, tilt, a);
  beam(ctx, x, y, r * 1.05, r * .06 + 1, tilt + Math.PI / 2, a);
  beam(ctx, x, y, r * .42, r * .04 + .8, tilt + Math.PI / 4, a * .7);
  beam(ctx, x, y, r * .42, r * .04 + .8, tilt - Math.PI / 4, a * .7);
}

/* ---- U 幻梦的纠缠 ---- */

/** The spinning wheel as light: a rim, six spokes, turning fast. */
function wheel(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, spin: number, a: number): void {
  ctx.globalAlpha = a * .5;
  glow(ctx, x, y, r * 1.6, TEAL_RGB);
  ctx.globalAlpha = a;
  ctx.strokeStyle = '#e8fdff';
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = TEAL;
  for (let i = 0; i < 6; i++) {
    const ang = spin + i * TAU / 6;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ang) * r, y + Math.sin(ang) * r); ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  dot(ctx, x, y, 2.6);
}
function drawFling(ctx: CanvasRenderingContext2D, e: Effect, el: number): void {
  const k = el / e.max, dir = e.dir ?? 1, r = e.radius ?? 46;
  wheel(ctx, e.x - dir * 8, e.y, 20 + k * 6, el * 30 * dir, 1 - k);
  // A teal crescent swept forward from the wheel.
  ctx.globalAlpha = (1 - k) * .9;
  ctx.strokeStyle = TEAL;
  ctx.lineCap = 'round';
  ctx.lineWidth = 8 * (1 - k) + 1;
  ctx.beginPath();
  const a0 = dir > 0 ? -1.3 : Math.PI + 1.3;
  ctx.arc(e.x, e.y, r * (.7 + ease(k) * .5), a0, a0 + dir * 2.2 * ease(k * 1.6), dir < 0);
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5 * (1 - k);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  burst(el, 7, { n: n(8), speed: [90, 260], life: .35, angle: dir > 0 ? 0 : Math.PI, spread: 1.6, drag: .1 }, (x, y, q) => {
    ctx.globalAlpha = 1 - q;
    sparkle(ctx, x, y, 5 * (1 - q) + 1);
  }, e.x, e.y);
}
function drawThreadShot(ctx: CanvasRenderingContext2D, p: Projectile): void {
  const from = p.aim ?? p.x, dir = p.face ?? 1;
  // The thread unspooling behind the comet: a soft teal line with a white core and dust along it.
  ctx.save();
  ctx.lineCap = 'round';
  const g = ctx.createLinearGradient(from, p.y, p.x, p.y);
  g.addColorStop(0, `rgba(${TEAL_RGB},0)`);
  g.addColorStop(1, `rgba(${TEAL_RGB},.85)`);
  ctx.strokeStyle = g;
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(from, p.y); ctx.lineTo(p.x, p.y); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.9)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo((from + p.x) / 2, p.y); ctx.lineTo(p.x, p.y); ctx.stroke();
  ctx.fillStyle = '#e8fdff';
  const len = Math.abs(p.x - from);
  for (let i = 0; i < n(10); i++) {
    const u = (hash(i, 3) + p.age * 2) % 1;
    ctx.globalAlpha = (1 - u) * .9;
    sparkle(ctx, p.x - dir * u * len, p.y + (hash(i, 4) - .5) * 14 * u, 3 + hash(i, 5) * 3);
  }
  // The comet head.
  ctx.globalAlpha = .7;
  glow(ctx, p.x, p.y, 34, TEAL_RGB);
  ctx.globalAlpha = 1;
  glow(ctx, p.x, p.y, 13, WHITE_RGB);
  ctx.fillStyle = '#ffffff';
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.age * 14);
  sparkle(ctx, 0, 0, 15);
  ctx.restore();
  ctx.restore();
}
/** The tied thread: from her wheel (tx, ty, absolute) to their chest, sagging and shivering, beads of light travelling
 *  down it on every tick. */
function drawTether(ctx: CanvasRenderingContext2D, e: Effect, el: number): void {
  const hx = e.tx ?? e.x, hy = e.ty ?? e.y;
  const a = fadeIO(el, e.max, .08, .2);
  const mx = (hx + e.x) / 2, my = (hy + e.y) / 2 + 22 + Math.sin(el * 9) * 6;
  ctx.lineCap = 'round';
  for (const [w, col] of [[10, `rgba(${TEAL_RGB},.28)`], [4, `rgba(${TEAL_RGB},.9)`], [1.5, 'rgba(255,255,255,.95)']] as const) {
    ctx.globalAlpha = a;
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo(mx, my, e.x, e.y); ctx.stroke();
  }
  // Beads riding the thread toward them.
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < n(4); i++) {
    const u = (el * 1.6 + i / 4) % 1;
    const bx = (1 - u) * (1 - u) * hx + 2 * (1 - u) * u * mx + u * u * e.x;
    const by = (1 - u) * (1 - u) * hy + 2 * (1 - u) * u * my + u * u * e.y;
    ctx.globalAlpha = a * Math.sin(u * Math.PI);
    glow(ctx, bx, by, 9, TEAL_RGB);
    sparkle(ctx, bx, by, 5);
  }
  // The knot on them, and the wheel at her hand.
  ctx.globalAlpha = a * (.6 + .4 * Math.sin(el * 12));
  glow(ctx, e.x, e.y, 26, TEAL_RGB);
  ctx.globalAlpha = a;
  ctx.strokeStyle = '#e8fdff';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(e.x, e.y, 22, 9, .3, 0, TAU); ctx.stroke();
  wheel(ctx, hx, hy, 14, el * 22, a);
}
function drawPulse(ctx: CanvasRenderingContext2D, e: Effect, el: number): void {
  const k = el / e.max, r = e.radius ?? 26;
  crossStar(ctx, e.x, e.y, r * (.6 + k * .6), 1 - k, .4);
  ctx.globalAlpha = (1 - k) * .8;
  ctx.strokeStyle = TEAL;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(e.x, e.y, r * (.4 + k * 1.2), 0, TAU); ctx.stroke();
}
function drawSnap(ctx: CanvasRenderingContext2D, e: Effect, el: number): void {
  const k = el / e.max, r = e.radius ?? 40;
  ctx.strokeStyle = TEAL;
  ctx.lineCap = 'round';
  ctx.lineWidth = 3 * (1 - k) + .5;
  for (const s of [-1, 1]) {
    ctx.globalAlpha = 1 - k;
    ctx.beginPath();
    ctx.arc(e.x + s * (8 + k * r), e.y + k * 20, 10 + k * 14, s > 0 ? -1 : Math.PI - 2, s > 0 ? 2 : Math.PI + 1);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  burst(el, 11, { n: n(10), speed: [80, 220], life: .45, gravity: 300, drag: .2 }, (x, y, q) => {
    ctx.globalAlpha = 1 - q;
    sparkle(ctx, x, y, 4 * (1 - q) + 1);
  }, e.x, e.y);
}

/* ---- I 美梦的邀请 ---- */

/** A dream bubble of radius r: clear in the middle, an ice-blue rim, an iridescent sheen, gold stars turning inside. */
function bubble(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t: number, a: number): void {
  ctx.globalAlpha = a * .45;
  glow(ctx, x, y, r * 1.5, ICE_RGB);
  ctx.globalAlpha = a;
  const g = ctx.createRadialGradient(x, y, r * .2, x, y, r);
  g.addColorStop(0, 'rgba(220,248,255,.06)');
  g.addColorStop(.72, 'rgba(170,232,255,.22)');
  g.addColorStop(.95, 'rgba(210,246,255,.85)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.lineWidth = r * .1;
  ctx.strokeStyle = 'rgba(255,170,230,.55)';
  ctx.beginPath(); ctx.arc(x, y, r * .84, .4 + t, 1.7 + t); ctx.stroke();
  ctx.strokeStyle = 'rgba(140,240,255,.6)';
  ctx.beginPath(); ctx.arc(x, y, r * .84, 2.6 + t, 3.8 + t); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.ellipse(x - r * .36, y - r * .42, r * .16, r * .09, -.6, 0, TAU); ctx.fill();
  // Three gold stars orbiting inside.
  ctx.fillStyle = GOLD;
  for (let i = 0; i < 3; i++) {
    const ang = t * 1.6 + i * TAU / 3;
    const sx = x + Math.cos(ang) * r * .42, sy = y + Math.sin(ang) * r * .3;
    ctx.globalAlpha = a * (.75 + .25 * Math.sin(t * 5 + i));
    star5(ctx, sx, sy, r * (.13 + .04 * Math.sin(t * 3 + i * 2)), t * 2 + i);
  }
}
function drawBubbleShot(ctx: CanvasRenderingContext2D, p: Projectile): void {
  const r = p.size / 2 * Math.min(1, .4 + p.age * 4);
  ctx.save();
  // A wake of tiny bubbles and star dust behind it.
  const dir = p.face ?? 1;
  ctx.fillStyle = '#e8fbff';
  for (let i = 0; i < n(7); i++) {
    const u = (hash(i, 9) + p.age * 1.4) % 1;
    ctx.globalAlpha = (1 - u) * .7;
    const bx = p.x - dir * (r + u * 90), by = p.y + (hash(i, 10) - .5) * r * 1.2 - u * 16;
    if (i % 2) sparkle(ctx, bx, by, 4 * (1 - u) + 1);
    else { ctx.strokeStyle = 'rgba(220,248,255,.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(bx, by, 3 + 4 * hash(i, 11), 0, TAU); ctx.stroke(); }
  }
  bubble(ctx, p.x, p.y, r, p.age, 1);
  ctx.restore();
}
function drawBlow(ctx: CanvasRenderingContext2D, e: Effect, el: number): void {
  const k = el / e.max, dir = e.dir ?? 1;
  ctx.globalAlpha = (1 - k) * .5;
  glow(ctx, e.x + dir * 20 * k, e.y, 30 + k * 20, ICE_RGB);
  ctx.strokeStyle = 'rgba(230,250,255,.9)';
  ctx.lineWidth = 1.3;
  for (let i = 0; i < n(6); i++) {
    const u = clamp(k * 1.3 - hash(i, 2) * .3, 0, 1);
    ctx.globalAlpha = (1 - u) * .9;
    ctx.beginPath();
    ctx.arc(e.x + dir * u * 60, e.y + (hash(i, 3) - .5) * 30 * u - u * 10, 3 + hash(i, 4) * 5, 0, TAU);
    ctx.stroke();
  }
}
/** Image 3 of her showcase: a whole ball of blue-white light bursting, a star at its heart, stars thrown out. */
function drawPop(ctx: CanvasRenderingContext2D, e: Effect, el: number): void {
  const k = el / e.max, r = e.radius ?? 100, small = e.n === 1;
  const grow = ease(k * 2.2);
  ctx.globalAlpha = (1 - k) * (small ? .5 : .75);
  const g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, r * (.5 + grow * .6));
  g.addColorStop(0, 'rgba(255,255,255,.95)');
  g.addColorStop(.45, 'rgba(180,236,255,.55)');
  g.addColorStop(.85, 'rgba(110,200,255,.35)');
  g.addColorStop(1, 'rgba(110,200,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(e.x, e.y, r * (.5 + grow * .6), 0, TAU); ctx.fill();
  // Ripples off the surface.
  ctx.strokeStyle = 'rgba(220,248,255,.9)';
  for (let i = 0; i < (small ? 1 : 2); i++) {
    const u = clamp(k * 1.4 - i * .18, 0, 1);
    ctx.globalAlpha = (1 - u) * .9;
    ctx.lineWidth = 4 * (1 - u) + .5;
    ctx.beginPath(); ctx.arc(e.x, e.y, r * (.3 + u * .95), 0, TAU); ctx.stroke();
  }
  if (!small) crossStar(ctx, e.x, e.y, r * .55 * (1 - k * .6), clamp((1 - k) * 1.4, 0, 1), .15);
  ctx.fillStyle = GOLD;
  burst(el, small ? 3 : 5, { n: n(small ? 6 : 14), speed: [r * 1.2, r * 3], life: e.max, drag: .12, gravity: 60 }, (x, y, q, i) => {
    ctx.globalAlpha = 1 - q;
    if (i % 3) star5(ctx, x, y, (small ? 5 : 8) * (1 - q * .6), q * 5 + i);
    else { ctx.fillStyle = '#ffffff'; sparkle(ctx, x, y, 6 * (1 - q)); ctx.fillStyle = GOLD; }
  }, e.x, e.y);
}

/* ---- the sleep: 'morpheus-dream' (statusMarks.ts) ---- */

/** The purple-red spiral, three turns, coloured from rose on the rim to violet in the eye. */
function spiral(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number, a: number, cracked = 0): void {
  if (!(r > 1) || !(a > .02)) return;
  ctx.globalAlpha = a * .45;
  glow(ctx, x, y, r * 1.6, DREAM_RGB);
  ctx.globalAlpha = a;
  ctx.lineCap = 'round';
  const steps = 36;
  for (let i = 0; i < steps; i++) {
    const u0 = i / steps, u1 = (i + 1) / steps;
    const a0 = rot + u0 * TAU * 2.6, a1 = rot + u1 * TAU * 2.6;
    const r0 = r * (1 - u0 * .9), r1 = r * (1 - u1 * .9);
    ctx.strokeStyle = u0 < .5 ? ROSE : DREAM;
    ctx.lineWidth = 3.2 * (1 - u0 * .5);
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a0) * r0, y + Math.sin(a0) * r0 * .82);
    ctx.lineTo(x + Math.cos(a1) * r1, y + Math.sin(a1) * r1 * .82);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffe6ff';
  dot(ctx, x, y, 2.4);
  if (cracked > 0) {
    // 丰川祥子 shaking it off: white cracks through the spiral.
    ctx.strokeStyle = `rgba(255,255,255,${(.9 * cracked).toFixed(3)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - r, y - r * .2); ctx.lineTo(x - r * .2, y + r * .1); ctx.lineTo(x + r * .3, y - r * .3); ctx.lineTo(x + r, y + r * .1);
    ctx.moveTo(x - r * .2, y + r * .1); ctx.lineTo(x - r * .1, y + r * .8);
    ctx.stroke();
  }
}
function headY(f: Fighter, bodyH: number): number {
  // Lying down after 安眠护送 the spiral sits low over the body.
  return f.knocked > 0 ? f.y - 70 : f.y - bodyH - 26;
}
export function auraMorpheusDream(ctx: CanvasRenderingContext2D, f: Fighter, bodyH: number, left: number, t: number): void {
  ctx.save();
  const fade = Math.min(1, left / .2);
  // A faint purple dream mist around the sleeper.
  ctx.globalAlpha = fade * .22;
  glow(ctx, f.x, f.y - bodyH * .5, bodyH * .55, DREAM_RGB);
  const hy = headY(f, bodyH) + Math.sin(t * 2) * 3;
  const sakiko = f.data.id === 'sakiko' ? clamp(1 - left / .7, 0, 1) : 0;
  spiral(ctx, f.x, hy, 24, -t * 5, fade, sakiko);
  // A few small stars circling the head.
  ctx.fillStyle = GOLD;
  for (let i = 0; i < 3; i++) {
    const ang = t * 2.2 + i * TAU / 3;
    ctx.globalAlpha = fade * (.6 + .4 * Math.sin(ang * 2));
    star5(ctx, f.x + Math.cos(ang) * 30, hy + 6 + Math.sin(ang) * 8, 4.5, ang);
  }
  ctx.restore();
}
export function applyMorpheusDream(ctx: CanvasRenderingContext2D, e: Effect, age: number, bodyH = BODY_H): void {
  ctx.save();
  const k = clamp(age / .45, 0, 1);
  const hy = e.y - bodyH - 26;
  // The spiral winds in from a wide ring to its little size.
  spiral(ctx, e.x, hy, 24 + (1 - ease(k)) * 50, -age * 14, 1 - k * .3);
  ctx.globalAlpha = (1 - k) * .8;
  ctx.strokeStyle = DREAM;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(e.x, hy, 20 + k * 60, 0, TAU); ctx.stroke();
  ctx.restore();
}
export function expireMorpheusDream(ctx: CanvasRenderingContext2D, e: Effect, age: number, bodyH = BODY_H): void {
  ctx.save();
  const k = clamp(age / .4, 0, 1);
  spiral(ctx, e.x, e.y - bodyH - 26 - k * 30, 24 * (1 - k * .5), age * 8, 1 - k);
  ctx.restore();
}
/** 噩梦惊醒: the spiral shatters into purple shards and the wake lands as a purple-rimmed star. */
function drawWake(ctx: CanvasRenderingContext2D, e: Effect, el: number): void {
  const k = el / e.max, r = e.radius ?? 90;
  ctx.globalAlpha = (1 - k) * .6;
  glow(ctx, e.x, e.y, r * (.6 + k), DREAM_RGB);
  crossStar(ctx, e.x, e.y, r * .6 * (1 - k * .5), 1 - k, -.3);
  ctx.globalAlpha = (1 - k);
  ctx.strokeStyle = ROSE;
  ctx.lineWidth = 3 * (1 - k) + .5;
  ctx.beginPath(); ctx.arc(e.x, e.y, r * (.3 + ease(k) * .8), 0, TAU); ctx.stroke();
  burst(el, 21, { n: n(12), speed: [140, 360], life: e.max, drag: .15, gravity: 200 }, (x, y, q, i) => {
    ctx.globalAlpha = 1 - q;
    ctx.fillStyle = i % 2 ? DREAM : ROSE;
    ctx.beginPath();
    const s = 7 * (1 - q * .5), rot = q * 8 + i;
    ctx.moveTo(x + Math.cos(rot) * s, y + Math.sin(rot) * s);
    ctx.lineTo(x + Math.cos(rot + 2.4) * s * .5, y + Math.sin(rot + 2.4) * s * .5);
    ctx.lineTo(x + Math.cos(rot + 3.9) * s * .6, y + Math.sin(rot + 3.9) * s * .6);
    ctx.fill();
  }, e.x, e.y - 60);
}

/* ---- 卡尔顿 ---- */

/** A 卡尔顿 in code: a white sheet ghost with two pointed ears and a wavy hem. Facing right; origin at its middle. */
function karltonShape(ctx: CanvasRenderingContext2D, s: number, t: number): void {
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(120,160,200,.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-s * .5, s * .45);
  ctx.quadraticCurveTo(-s * .62, -s * .15, -s * .38, -s * .4);
  ctx.lineTo(-s * .32, -s * .78);
  ctx.lineTo(-s * .12, -s * .48);
  ctx.quadraticCurveTo(s * .05, -s * .56, s * .18, -s * .5);
  ctx.lineTo(s * .38, -s * .8);
  ctx.lineTo(s * .44, -s * .36);
  ctx.quadraticCurveTo(s * .62, -s * .1, s * .5, s * .45);
  for (let i = 0; i < 4; i++) {
    const x0 = s * .5 - (i + .5) * s * .25;
    ctx.quadraticCurveTo(x0, s * (.62 + .06 * Math.sin(t * 8 + i)), s * .5 - (i + 1) * s * .25, s * .45);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#2a3346';
  dot(ctx, s * .08, -s * .08, s * .06);
  dot(ctx, s * .3, -s * .08, s * .06);
  ctx.fillStyle = 'rgba(255,170,200,.6)';
  dot(ctx, s * .02, s * .06, s * .06);
  dot(ctx, s * .38, s * .06, s * .06);
}
/** One 卡尔顿 at (x, y), size s, facing dir; `pounce` uses the second cell of karlton.png. */
function drawKarlton(ctx: CanvasRenderingContext2D, images: ImageCache | undefined, x: number, y: number, s: number, dir: number, t: number, pounce: boolean, a = 1): void {
  if (!(a > .02)) return;
  const size = s * .75;
  ctx.save();
  ctx.globalAlpha = a * .4;
  glow(ctx, x, y, size * .9, ICE_RGB);
  ctx.globalAlpha = a;
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if (pounce) ctx.scale(1.12, .9);
  const im = image(images, KARLTON_SRC);
  if (im) {
    const cw = im.naturalWidth / 2, ch = im.naturalHeight;
    const d = size * 1.5;
    ctx.drawImage(im, pounce ? cw : 0, 0, cw, ch, -d / 2, -d / 2, d, d * ch / cw);
  } else {
    karltonShape(ctx, size, t);
  }
  ctx.restore();
}
function drawKarltonShot(ctx: CanvasRenderingContext2D, p: Projectile, images: ImageCache | undefined): void {
  const s = KARLTON.bite + 14;
  const enter = clamp(p.age / .25, 0, 1);
  ctx.save();
  if (p.locked) {
    // A white streak behind the pounce.
    ctx.globalAlpha = .5;
    glow(ctx, p.x - (p.face ?? 1) * 18, p.y, 22, ICE_RGB);
  }
  drawKarlton(ctx, images, p.x, p.y, s * (.4 + .6 * ease(enter)), p.face ?? 1, p.age, !!p.locked);
  ctx.restore();
}
function drawPuff(ctx: CanvasRenderingContext2D, e: Effect, el: number): void {
  const k = el / e.max, r = e.radius ?? 30;
  ctx.globalAlpha = (1 - k) * .8;
  glow(ctx, e.x, e.y, r * (.6 + ease(k) * .8), WHITE_RGB);
  ctx.fillStyle = e.n === 1 ? '#dff8ff' : GOLD;
  for (let i = 0; i < n(6); i++) {
    const ang = i * TAU / 6 + hash(i, e.n ?? 0) * .5;
    const d = r * (.3 + ease(k) * 1.1);
    ctx.globalAlpha = 1 - k;
    if (i % 2) star5(ctx, e.x + Math.cos(ang) * d, e.y + Math.sin(ang) * d, 5 * (1 - k * .5), k * 4 + i);
    else sparkle(ctx, e.x + Math.cos(ang) * d, e.y + Math.sin(ang) * d, 6 * (1 - k));
  }
}
function drawRam(ctx: CanvasRenderingContext2D, e: Effect, el: number, images: ImageCache | undefined): void {
  const k = ease(el / e.max * 1.6), q = el / e.max;
  const x = e.x + (e.tx ?? 0) * k, y = e.y + (e.ty ?? 0) * k;
  ctx.strokeStyle = `rgba(${ICE_RGB},.8)`;
  ctx.lineCap = 'round';
  ctx.globalAlpha = 1 - q;
  streak(ctx, e.x + (e.tx ?? 0) * k * .3, e.y + (e.ty ?? 0) * k * .3, x, y, 10 * (1 - q) + 1);
  drawKarlton(ctx, images, x, y, 40, (e.tx ?? 0) >= 0 ? 1 : -1, el, true, 1 - q);
}
function drawScatter(ctx: CanvasRenderingContext2D, e: Effect, el: number, images: ImageCache | undefined): void {
  const k = el / e.max, r = e.radius ?? 120;
  for (let i = 0; i < 5; i++) {
    const ang = -Math.PI / 2 + (i - 2) * .55;
    const d = r * ease(k);
    drawKarlton(ctx, images, e.x + Math.cos(ang) * d, e.y + Math.sin(ang) * d * .7 - k * 30, 30, Math.cos(ang) >= 0 ? 1 : -1, el + i, false, 1 - k);
  }
  ctx.fillStyle = '#ffffff';
  burst(el, 31, { n: n(12), speed: [120, 300], life: e.max, drag: .2, gravity: -40 }, (x, y, q) => {
    ctx.globalAlpha = 1 - q;
    sparkle(ctx, x, y, 5 * (1 - q) + 1);
  }, e.x, e.y);
}
function drawClick(ctx: CanvasRenderingContext2D, e: Effect, el: number): void {
  const k = el / e.max;
  crossStar(ctx, e.x, e.y, 26 * (1 - k * .4), 1 - k, .25);
  ctx.globalAlpha = 1 - k;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(e.x, e.y, 8 + ease(k) * 30, 0, TAU); ctx.stroke();
  ctx.fillStyle = GOLD;
  for (let i = 0; i < 3; i++) star5(ctx, e.x + (i - 1) * 18 * ease(k), e.y - 10 - ease(k) * 26, 5 * (1 - k), i);
}

/* ---- O: the circle ---- */

function drawSwarmShot(ctx: CanvasRenderingContext2D, p: Projectile, images: ImageCache | undefined): void {
  const S = MORPHEUS_SWARM, count = p.skill.count ?? 6;
  const t = p.age, out = clamp((t - S.scatter) / (S.life - S.scatter), 0, 1);
  ctx.save();
  // A soft ring of starlight on the floor.
  const ring = clamp(t / .2, 0, 1) * (1 - out);
  ctx.globalAlpha = ring * .45;
  glow(ctx, p.x, FLOOR - 4, S.r * 1.3, ICE_RGB);
  ctx.globalAlpha = ring;
  ctx.strokeStyle = 'rgba(220,250,255,.85)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(p.x, FLOOR - 2, S.r * 1.05, 14, 0, 0, TAU); ctx.stroke();
  ctx.fillStyle = GOLD;
  for (let i = 0; i < n(8); i++) {
    const ang = t * 1.5 + i * TAU / 8;
    ctx.globalAlpha = ring * (.5 + .5 * Math.sin(t * 6 + i));
    star5(ctx, p.x + Math.cos(ang) * S.r * 1.05, FLOOR - 2 + Math.sin(ang) * 14, 4, ang);
  }
  // The six, bobbing in a ring; each one darts in on its own bite and back.
  const shown = Math.min(count, Math.floor(t / .045));
  const back: { x: number; y: number; i: number; z: number }[] = [];
  for (let i = 0; i < shown; i++) {
    const ang = (i / count) * TAU + (p.wave ?? 0) + t * .9;
    const biteAt = S.open + i * S.gap;
    const dart = clamp(1 - Math.abs(t - biteAt) / .1, 0, 1);
    const rr = S.r * (1 - dart * .55) * (1 + out * 1.6);
    const x = p.x + Math.cos(ang) * rr;
    const y = FLOOR - 64 + Math.sin(ang) * 26 + Math.sin(t * 9 + i) * 6 - dart * 14 - out * 60;
    back.push({ x, y, i, z: Math.sin(ang) });
  }
  back.sort((a, b) => a.z - b.z);
  for (const k of back) {
    const biteAt = S.open + k.i * S.gap;
    const dart = Math.abs(t - biteAt) < .1;
    drawKarlton(ctx, images, k.x, k.y, 34 + k.z * 4, k.x < p.x ? 1 : -1, t + k.i, dart, (1 - out) * clamp((t - k.i * .045) / .15, 0, 1));
  }
  ctx.restore();
}

/* ---- L 安眠护送 ---- */

function drawBeckon(ctx: CanvasRenderingContext2D, e: Effect, el: number): void {
  const a = fadeIO(el, e.max, .1, .08);
  ctx.globalAlpha = a * .6;
  glow(ctx, e.x, e.y, 30 + Math.sin(el * 10) * 4, GOLD_RGB);
  crossStar(ctx, e.x, e.y, 22 + el * 20, a, el * 2);
  // Stars rising from the raised finger.
  ctx.fillStyle = GOLD;
  for (let i = 0; i < n(8); i++) {
    const u = (el * 1.2 + hash(i, 41)) % 1;
    ctx.globalAlpha = a * (1 - u);
    star5(ctx, e.x + (hash(i, 42) - .5) * 40 * u, e.y - u * 150, 5 + hash(i, 43) * 4, u * 6 + i);
  }
}
/** The dog comes: light falls from above onto her spot (the beam and its pool are 'morpheus-call-floor', behind the
 *  bodies); in front only a faint wash of the beam, the flash where it lands, white petals of the flower crown and stars.
 *  `n` 1 is the smaller farewell. */
function drawCall(ctx: CanvasRenderingContext2D, e: Effect, el: number): void {
  const k = el / e.max, r = e.radius ?? 150, small = e.n === 1;
  const a = clamp(el / .1, 0, 1) * clamp((e.max - el) / .35, 0, 1);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  // A faint front wash of the beam over the body standing in it.
  beamShape(ctx, e.x, r * .2, r * .62, a * (small ? .07 : .1), drop(el));
  ctx.restore();
  // The flash where the light lands: low over the floor, as the dog forms out of it.
  if (!small) crossStar(ctx, e.x, FLOOR - 50, r * .55 * (1 - k * .5), clamp((1 - k) * 1.3, 0, 1) * clamp((el - .08) / .08, 0, 1), .1);
  burst(Math.max(0, el - .08), small ? 51 : 52, { n: n(small ? 10 : 22), speed: [r * .8, r * 2.6], life: e.max, angle: -Math.PI / 2, spread: 2.6, gravity: 160, drag: .3 }, (x, y, q, i) => {
    ctx.globalAlpha = 1 - q;
    if (i % 3 === 0) { ctx.fillStyle = GOLD; star5(ctx, x, y, 7 * (1 - q * .5), q * 6 + i); }
    else petal(ctx, x, y, 7 * (1 - q * .3), q * 9 + i, i % 2 ? '#ffffff' : '#eaf6ff');
  }, e.x, FLOOR - 40);
}
/** How far down the screen the falling light has reached (0 at the top, 1 on the floor). */
function drop(el: number): number {
  return ease(el / .16);
}
/** The beam: narrow at the top of the screen, opening toward the floor, brightest on its axis and fading to nothing at both
 *  edges; it reaches down as far as `reach` (0–1) of the way. Fill with the current composite. */
function beamShape(ctx: CanvasRenderingContext2D, x: number, top: number, bottom: number, alpha: number, reach: number): void {
  if (!(alpha > .005) || !(reach > 0)) return;
  const foot = FLOOR * reach, wide = top + (bottom - top) * reach;
  const g = ctx.createLinearGradient(x - wide, 0, x + wide, 0);
  g.addColorStop(0, 'rgba(150,215,255,0)');
  g.addColorStop(.32, `rgba(170,228,255,${(alpha * .45).toFixed(3)})`);
  g.addColorStop(.5, `rgba(235,250,255,${alpha.toFixed(3)})`);
  g.addColorStop(.68, `rgba(170,228,255,${(alpha * .45).toFixed(3)})`);
  g.addColorStop(1, 'rgba(150,215,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - top, 0); ctx.lineTo(x + top, 0);
  ctx.lineTo(x + wide, foot); ctx.lineTo(x - wide, foot);
  ctx.closePath();
  ctx.fill();
}
/** Behind the bodies: the beam itself, falling from the top of the screen, and the round pool of light it lands in —
 *  a lit disc on the floor with a brighter front rim and a low glowing wall rising off its edge, so it reads as a
 *  volume of light, not a flat ring. Motes drift down the beam. */
function drawCallFloor(ctx: CanvasRenderingContext2D, e: Effect, el: number): void {
  const r = e.radius ?? 150, small = e.n === 1;
  const a = clamp(el / .1, 0, 1) * clamp((e.max - el) / .4, 0, 1);
  const reach = drop(el), landed = clamp((el - .12) / .12, 0, 1);
  const x = e.x, top = r * .2, bottom = r * .62;
  const flick = 1 + Math.sin(el * 23) * .05;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  beamShape(ctx, x, top, bottom, a * (small ? .3 : .42) * flick, reach);
  // The core: a thin brighter shaft down the middle.
  beamShape(ctx, x, top * .3, bottom * .28, a * (small ? .25 : .38) * flick, reach);
  if (landed > 0) {
    const rx = bottom * 1.25 * (.7 + .3 * ease(landed)), ry = rx * .24;
    // The lit disc on the floor.
    const pool = ctx.createRadialGradient(x, FLOOR, 2, x, FLOOR, rx);
    pool.addColorStop(0, `rgba(240,252,255,${(.7 * a * landed).toFixed(3)})`);
    pool.addColorStop(.55, `rgba(170,228,255,${(.35 * a * landed).toFixed(3)})`);
    pool.addColorStop(1, 'rgba(150,215,255,0)');
    ctx.fillStyle = pool;
    ctx.save();
    ctx.translate(x, FLOOR);
    ctx.scale(1, ry / rx);
    ctx.beginPath(); ctx.arc(0, 0, rx, 0, TAU); ctx.fill();
    ctx.restore();
    // A low wall of light standing on the rim, fading upward: the cylinder's volume.
    const wallH = (small ? 34 : 56) * landed;
    const wall = ctx.createLinearGradient(0, FLOOR - wallH, 0, FLOOR);
    wall.addColorStop(0, 'rgba(170,228,255,0)');
    wall.addColorStop(1, `rgba(200,240,255,${(.32 * a * landed).toFixed(3)})`);
    ctx.fillStyle = wall;
    ctx.beginPath();
    ctx.ellipse(x, FLOOR, rx * .92, ry * .92, 0, Math.PI, 0, true);
    ctx.lineTo(x + rx * .92, FLOOR - wallH);
    ctx.ellipse(x, FLOOR - wallH, rx * .92, ry * .92, 0, 0, Math.PI, true);
    ctx.closePath();
    ctx.fill();
    // The rim: brighter on the near (lower) edge than the far one.
    ctx.lineWidth = 2;
    ctx.strokeStyle = `rgba(235,250,255,${(.75 * a * landed).toFixed(3)})`;
    ctx.beginPath(); ctx.ellipse(x, FLOOR, rx * .92, ry * .92, 0, 0, Math.PI); ctx.stroke();
    ctx.strokeStyle = `rgba(200,240,255,${(.3 * a * landed).toFixed(3)})`;
    ctx.beginPath(); ctx.ellipse(x, FLOOR, rx * .92, ry * .92, 0, Math.PI, TAU); ctx.stroke();
  }
  // Motes drifting down the beam.
  ctx.fillStyle = '#eafaff';
  for (let i = 0; i < n(small ? 6 : 12); i++) {
    const u = (hash(i, 91) + el * (.5 + hash(i, 92) * .4)) % 1;
    if (u > reach) continue;
    const half = top + (bottom - top) * u;
    ctx.globalAlpha = a * Math.sin(u * Math.PI) * .9;
    const mx = x + Math.sin(i * 2.3 + el * 1.7) * half * .55;
    if (i % 3) dot(ctx, mx, u * FLOOR, 1.4 + (i % 2));
    else sparkle(ctx, mx, u * FLOOR, 4);
  }
  ctx.restore();
}
/** One tapered flame ribbon from (x0, y0) streaming back against `dir`: a wavy centre line, thick at the root and thin to
 *  nothing at the tip, its colour fading along the length. */
const RIB_N = 16;
const ribTop = new Float32Array(RIB_N * 2 + 2);
const ribBot = new Float32Array(RIB_N * 2 + 2);
function ribbon(ctx: CanvasRenderingContext2D, x0: number, y0: number, dir: number, len: number, w: number, phase: number, amp: number, rgb: string, alpha: number): void {
  if (!(len > 1) || !(w > .3)) return;
  for (let i = 0; i <= RIB_N; i++) {
    const u = i / RIB_N;
    const cx = x0 - dir * len * u;
    const cy = y0 + Math.sin(u * 5.5 - phase) * amp * u - u * u * 14;
    // Rounded at the root (no flat cut where it leaves the fur), thin to nothing at the tip.
    const half = w * Math.min(1, .35 + u * 6) * (1 - u) ** 1.3 * (.75 + .25 * Math.sin(u * 9 - phase * 1.3));
    ribTop[i * 2] = cx; ribTop[i * 2 + 1] = cy - half;
    ribBot[i * 2] = cx; ribBot[i * 2 + 1] = cy + half;
  }
  const g = ctx.createLinearGradient(x0, 0, x0 - dir * len, 0);
  g.addColorStop(0, `rgba(${rgb},0)`);
  g.addColorStop(.12, `rgba(${rgb},${alpha.toFixed(3)})`);
  g.addColorStop(.55, `rgba(${rgb},${(alpha * .5).toFixed(3)})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(ribTop[0], ribTop[1]);
  for (let i = 1; i <= RIB_N; i++) ctx.lineTo(ribTop[i * 2], ribTop[i * 2 + 1]);
  for (let i = RIB_N; i >= 0; i--) ctx.lineTo(ribBot[i * 2], ribBot[i * 2 + 1]);
  ctx.closePath();
  ctx.fill();
}

/** The dog and her on it. `n`: 0 running, 1 pushing (nose down, ram cell), 2 braking. */
function drawRide(ctx: CanvasRenderingContext2D, e: Effect, el: number, images: ImageCache | undefined): void {
  const dir = e.dir ?? 1, mode = e.n ?? 0;
  const D = RIDE_SHEET.cell * PX;
  const x = e.x;
  ctx.save();
  // The blue-flame tail streaming behind into a long afterglow: a few tapered flame ribbons over a soft glow, embers
  // torn off the tips, and faint speed lines.
  if (mode !== 2) {
    const bx = x - dir * D * .3, by = FLOOR - D * .33;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = .35;
    glow(ctx, bx - dir * 30, by, 46, '110,170,255');
    ctx.globalAlpha = 1;
    for (let i = 0; i < n(4); i++) {
      const len = 170 + i * 45 + Math.sin(el * 9 + i) * 18;
      const w = 15 - i * 2.5;
      ribbon(ctx, bx, by - 6 + i * 5, dir, len, w, el * (8 + i * 1.7) + i * 1.9, 10 + i * 4, i === 0 ? '200,235,255' : i === 1 ? '120,190,255' : '90,140,255', .55 - i * .08);
    }
    // A white-hot thread down the middle of the main flame.
    ribbon(ctx, bx, by - 4, dir, 120, 4, el * 8, 8, '255,255,255', .7);
    ctx.fillStyle = '#bfe4ff';
    for (let i = 0; i < n(8); i++) {
      const u = (el * 1.8 + hash(i, 65)) % 1;
      ctx.globalAlpha = (1 - u) * .85;
      const ex = bx - dir * (40 + u * 240), ey = by - 4 + (hash(i, 66) - .5) * 40 - u * 26;
      if (i % 3) dot(ctx, ex, ey, 2.2 * (1 - u) + .6);
      else sparkle(ctx, ex, ey, 5 * (1 - u) + 1);
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(230,250,255,.35)';
    ctx.lineCap = 'round';
    for (let i = 0; i < n(5); i++) {
      const u = (el * 3 + hash(i, 61)) % 1;
      const ly = FLOOR - 24 - hash(i, 62) * D * .55;
      ctx.globalAlpha = (1 - u) * .6;
      streak(ctx, x - dir * (D * .25 + u * 220), ly, x - dir * (D * .25 + u * 220 + 50), ly, 1.4);
    }
    ctx.fillStyle = GOLD;
    for (let i = 0; i < n(5); i++) {
      const u = (el * 2.2 + hash(i, 63)) % 1;
      ctx.globalAlpha = 1 - u;
      star5(ctx, x - dir * (D * .25 + u * 180), FLOOR - D * .5 - hash(i, 64) * 40 + u * 30, 5 * (1 - u) + 2, u * 6 + i);
    }
  }
  ctx.globalAlpha = .25;
  ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.ellipse(x, FLOOR - 2, D * .34, 9, 0, 0, TAU); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.translate(x, FLOOR);
  ctx.scale(dir, 1);
  const im = image(images, RIDE_SRC);
  const frame = mode === 1 ? RIDE_SHEET.ram : mode === 2 ? RIDE_SHEET.brake
    : el < .06 ? RIDE_SHEET.start : RIDE_SHEET.run[Math.floor(el * 14) % RIDE_SHEET.run.length];
  // A gallop: a small bounce on the run cells.
  const bob = mode === 0 ? -Math.abs(Math.sin(el * 22)) * 6 : 0;
  if (im) {
    const c = RIDE_SHEET.cell, col = frame % RIDE_SHEET.cols, row = Math.floor(frame / RIDE_SHEET.cols);
    const sc = im.naturalWidth / (RIDE_SHEET.cols * c);
    ctx.drawImage(im, col * c * sc, row * c * sc, c * sc, c * sc, -D / 2, -D + RIDE_SHEET.foot * PX + bob, D, D);
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(0, -D * .3 + bob, D * .36, D * .2, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(D * .32, -D * .42 + bob, D * .13, 0, TAU); ctx.fill();
  }
  ctx.restore();
  // The nose glow while pushing.
  if (mode === 1) {
    ctx.globalAlpha = .7 + .3 * Math.sin(el * 30);
    glow(ctx, x + dir * D * .42, FLOOR - D * .32, 50, ICE_RGB);
  }
}
function drawDust(ctx: CanvasRenderingContext2D, e: Effect, el: number): void {
  const k = el / e.max, r = e.radius ?? 24;
  ctx.globalAlpha = (1 - k) * .5;
  glow(ctx, e.x, e.y - k * 12, r * (1 + k), ICE_RGB);
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 3; i++) {
    ctx.globalAlpha = (1 - k) * .9;
    sparkle(ctx, e.x + (hash(i, Math.round(e.x)) - .5) * r * 2, e.y - k * (20 + i * 12), 4 * (1 - k) + 1);
  }
}
function drawSkid(ctx: CanvasRenderingContext2D, e: Effect, el: number): void {
  const k = el / e.max, dir = e.dir ?? 1, r = e.radius ?? 90;
  ctx.globalAlpha = (1 - k) * .55;
  glow(ctx, e.x + dir * 40, FLOOR - 10, r * (.6 + k * .6), ICE_RGB);
  ctx.fillStyle = '#ffffff';
  burst(el, 71, { n: n(10), speed: [120, 300], life: e.max, angle: dir > 0 ? -2.8 : -.34, spread: .9, gravity: 500, drag: .3 }, (x, y, q) => {
    ctx.globalAlpha = 1 - q;
    sparkle(ctx, x, y, 5 * (1 - q) + 1);
  }, e.x + dir * 120, FLOOR - 6);
}
/** The wall: half a giant dream bubble bursting against the side of the screen, a pillar of light up the wall, stars
 *  thrown back across the stage. */
function drawWall(ctx: CanvasRenderingContext2D, e: Effect, el: number): void {
  const k = el / e.max, dir = e.dir ?? 1, r = e.radius ?? 190;
  const wx = dir > 0 ? W : 0;
  const grow = ease(k * 2);
  // The pillar up the wall.
  const g = ctx.createLinearGradient(wx, 0, wx - dir * 120, 0);
  g.addColorStop(0, `rgba(255,255,255,${(.75 * (1 - k)).toFixed(3)})`);
  g.addColorStop(.35, `rgba(${ICE_RGB},${(.4 * (1 - k)).toFixed(3)})`);
  g.addColorStop(1, `rgba(${ICE_RGB},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(dir > 0 ? wx - 120 : 0, 0, 120, FLOOR + 40);
  // The half bubble.
  ctx.globalAlpha = (1 - k) * .8;
  const rg = ctx.createRadialGradient(wx, e.y, 0, wx, e.y, r * (.5 + grow * .8));
  rg.addColorStop(0, 'rgba(255,255,255,.95)');
  rg.addColorStop(.4, 'rgba(180,236,255,.6)');
  rg.addColorStop(.85, 'rgba(110,190,255,.3)');
  rg.addColorStop(1, 'rgba(110,190,255,0)');
  ctx.fillStyle = rg;
  ctx.beginPath(); ctx.arc(wx, e.y, r * (.5 + grow * .8), 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(230,250,255,.95)';
  for (let i = 0; i < 3; i++) {
    const u = clamp(k * 1.5 - i * .15, 0, 1);
    ctx.globalAlpha = (1 - u) * .9;
    ctx.lineWidth = 6 * (1 - u) + .5;
    ctx.beginPath(); ctx.arc(wx, e.y, r * (.2 + u * 1.5), 0, TAU); ctx.stroke();
  }
  ctx.fillStyle = GOLD;
  burst(el, 81, { n: n(26), speed: [r * 1.2, r * 4], life: e.max, angle: dir > 0 ? Math.PI : 0, spread: 2.8, drag: .18, gravity: 120 }, (x, y, q, i) => {
    ctx.globalAlpha = 1 - q;
    if (i % 4 === 0) { ctx.fillStyle = '#ffffff'; sparkle(ctx, x, y, 9 * (1 - q) + 1); ctx.fillStyle = GOLD; }
    else star5(ctx, x, y, (6 + hash(i, 82) * 7) * (1 - q * .5), q * 7 + i);
  }, wx, e.y);
}

/* ---- dispatch ---- */

export function drawMorpheusFx(ctx: CanvasRenderingContext2D, e: Effect, liteFx = false, images?: ImageCache): boolean {
  if (!e.type.startsWith('morpheus-') || e.type.includes('@')) return false;
  if (e.life <= 0 || !(e.max > 0)) return true;
  lite = liteFx;
  const el = Math.max(0, e.max - e.life);
  ctx.save();
  switch (e.type) {
    case 'morpheus-star': {
      const k = el / e.max, r = e.radius ?? 60;
      const flare = k < .18 ? ease(k / .18) : 1 - (k - .18) / .82;
      crossStar(ctx, e.x, e.y, r * (.75 + ease(k) * .35), clamp(flare, 0, 1), (hash(e.n ?? 0, 1) - .5) * .5);
      ctx.fillStyle = GOLD;
      burst(el, (e.n ?? 0) % 97, { n: n(r > 100 ? 18 : r > 50 ? 10 : 5), speed: [r * 1.4, r * 3.4], life: e.max, drag: .1, gravity: 80 }, (x, y, q, i) => {
        ctx.globalAlpha = 1 - q;
        if (i % 3 === 0) { ctx.fillStyle = '#ffffff'; sparkle(ctx, x, y, r * .12 * (1 - q) + 1); ctx.fillStyle = GOLD; }
        else star5(ctx, x, y, (r * .08 + 2) * (1 - q * .5), q * 6 + i);
      }, e.x, e.y);
      if (r > 50) {
        // A teal comet arc through the bigger stars, like the wheel's swing in her showcase.
        ctx.globalAlpha = clamp(1 - k * 1.6, 0, 1) * .8;
        ctx.strokeStyle = TEAL;
        ctx.lineCap = 'round';
        ctx.lineWidth = r * .06 + 1;
        ctx.beginPath(); ctx.arc(e.x, e.y, r * (.7 + k * .5), -2.2 + k, -.6 + k * 1.4); ctx.stroke();
      }
      break;
    }
    case 'morpheus-fling': drawFling(ctx, e, el); break;
    case 'morpheus-tether': drawTether(ctx, e, el); break;
    case 'morpheus-pulse': drawPulse(ctx, e, el); break;
    case 'morpheus-snap': drawSnap(ctx, e, el); break;
    case 'morpheus-blow': drawBlow(ctx, e, el); break;
    case 'morpheus-pop': drawPop(ctx, e, el); break;
    case 'morpheus-wake': drawWake(ctx, e, el); break;
    case 'morpheus-puff': drawPuff(ctx, e, el); break;
    case 'morpheus-ram': drawRam(ctx, e, el, images); break;
    case 'morpheus-scatter': drawScatter(ctx, e, el, images); break;
    case 'morpheus-click': drawClick(ctx, e, el); break;
    case 'morpheus-beckon': drawBeckon(ctx, e, el); break;
    case 'morpheus-call': drawCall(ctx, e, el); break;
    case 'morpheus-call-floor': drawCallFloor(ctx, e, el); break;
    case 'morpheus-ride': drawRide(ctx, e, el, images); break;
    case 'morpheus-dust': drawDust(ctx, e, el); break;
    case 'morpheus-skid': drawSkid(ctx, e, el); break;
    case 'morpheus-wall': drawWall(ctx, e, el); break;
  }
  ctx.restore();
  return true;
}

export function drawMorpheusShot(ctx: CanvasRenderingContext2D, p: Projectile, liteFx: boolean, images?: ImageCache): boolean {
  if (!p.fx.startsWith('morpheus-')) return false;
  lite = liteFx;
  ctx.save();
  if (p.fx === 'morpheus-thread') drawThreadShot(ctx, p);
  else if (p.fx === 'morpheus-bubble') drawBubbleShot(ctx, p);
  else if (p.fx === 'morpheus-karlton') drawKarltonShot(ctx, p, images);
  else if (p.fx === 'morpheus-swarm') drawSwarmShot(ctx, p, images);
  ctx.restore();
  return true;
}
