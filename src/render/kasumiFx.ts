import type { Effect, Projectile } from '../game/game.ts';
import type { ImageCache } from '../assets/loader.ts';
import { FLOOR, H, W, clamp } from '../game/constants.ts';
import { KASUMI_BEATS, KASUMI_PPP, KASUMI_STAR_SRC, kasumiStar } from './clips.ts';
import { TAU, dot, glow, hash, sparkle } from './fxParticles.ts';

/* 户山香澄 — 星星贴纸、五色圆阵和星之鼓动. Three registers:
   - warm gold for every star of hers (star.png when it is in, a drawn five-point star until then), each falling one
     dragging a soft comet tail — a gradient stroke, never a bundle of lines;
   - the five Poppin'Party colours (KASUMI_PPP: 香澄 多惠 里美 沙绫 有咲) for the circle of PoPiPa！ and the rings of
     the landing, one colour per member;
   - deep night blue for 星之鼓动's sky, with the stickers strung into a constellation by soft glowing lines.
   Nothing written on screen. The stickers on the floor are flat decals (squashed stars on a light pool), the one on a
   head a small tilted star; both breathe slowly. The busiest moment, the landing, is about 70 flat shapes. */

export const KASUMI_BACK: readonly string[] = ['kasumi-sticker', 'kasumi-ring', 'kasumi-mark', 'kasumi-sky', 'kasumi-crater'];
export const KASUMI_SCREEN_BACK: readonly string[] = ['kasumi-night'];

const GOLD = '255,214,90';
const WARM = '255,244,214';
const STAR_FILL = '#ffd257';
const STAR_EDGE = '#c4762a';
const PPP_RGB = ['255,85,34', '0,119,221', '255,85,187', '255,204,17', '170,102,221'];

const count = (full: number, lite: boolean) => lite ? Math.ceil(full / 2) : full;
const ease = (t: number) => 1 - (1 - clamp(t, 0, 1)) ** 3;
const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a), 0, 1);

function image(images: ImageCache | undefined): HTMLImageElement | undefined {
  const im = images?.get(KASUMI_STAR_SRC);
  return im && im.naturalWidth ? im : undefined;
}

function starPath(ctx: CanvasRenderingContext2D, r: number, inner = .45): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const k = i % 2 ? r * inner : r;
    if (i === 0) ctx.moveTo(Math.cos(a) * k, Math.sin(a) * k);
    else ctx.lineTo(Math.cos(a) * k, Math.sin(a) * k);
  }
  ctx.closePath();
}

/** Her star at (x, y), radius r, turned by rot: the prop when loaded, else a drawn one with the same gold and edge. */
function goldStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number, images?: ImageCache): void {
  if (!(r > .5)) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const im = image(images);
  if (im) {
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(im, -r * 1.1, -r * 1.1, r * 2.2, r * 2.2);
  } else {
    ctx.fillStyle = STAR_FILL;
    starPath(ctx, r);
    ctx.fill();
    ctx.strokeStyle = STAR_EDGE;
    ctx.lineWidth = Math.max(1, r * .1);
    ctx.stroke();
    ctx.fillStyle = '#fffbe0';
    dot(ctx, -r * .2, -r * .24, Math.max(1, r * .14));
  }
  ctx.restore();
}

/** A soft comet tail from (x, y) back along the angle: a wide warm stroke under a thin white core, both fading out. */
function tail(ctx: CanvasRenderingContext2D, x: number, y: number, ang: number, len: number, width: number, rgb = GOLD, alpha = 1): void {
  if (!(len > 1) || !(width > .5)) return;
  const bx = x - Math.cos(ang) * len, by = y - Math.sin(ang) * len;
  const g = ctx.createLinearGradient(x, y, bx, by);
  g.addColorStop(0, `rgba(${WARM},${.9 * alpha})`);
  g.addColorStop(.25, `rgba(${rgb},${.55 * alpha})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = g;
  ctx.lineWidth = width;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(bx, by); ctx.stroke();
  ctx.strokeStyle = `rgba(255,255,255,${.75 * alpha})`;
  ctx.lineWidth = width * .3;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.cos(ang) * len * .42, y - Math.sin(ang) * len * .42); ctx.stroke();
  ctx.restore();
}

/** A soft glowing line between two points (constellation): a wide faint band and a bright thin core. */
function softLine(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, alpha: number): void {
  if (!(alpha > .02)) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = `rgba(${GOLD},${.22 * alpha})`;
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.strokeStyle = `rgba(255,248,226,${.8 * alpha})`;
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.restore();
}

/** A sky star of the constellation: halo, sparkle body and a white core. */
function skyStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, tw: number, alpha: number): void {
  if (!(alpha > .02) || !(r > .3)) return;
  ctx.globalAlpha = alpha * (.4 + .2 * tw);
  glow(ctx, x, y, r * 3.6, GOLD);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#ffe9a6';
  sparkle(ctx, x, y, r * (1.7 + .3 * tw));
  ctx.fillStyle = '#ffffff';
  dot(ctx, x, y, r * .5);
  ctx.globalAlpha = 1;
}

/** A flat star decal lying on the floor at (x, FLOOR): squashed for the floor's perspective. */
function decal(ctx: CanvasRenderingContext2D, x: number, r: number, rot: number, alpha: number, images?: ImageCache): void {
  if (!(alpha > .02) || !(r > .5)) return;
  ctx.save();
  ctx.translate(x, FLOOR - 2);
  ctx.scale(1, .36);
  ctx.globalAlpha = alpha;
  goldStar(ctx, 0, 0, r, rot, images);
  ctx.restore();
}

/** Light comes from the upper left; faces turned toward it are pale gold, the far ones burnt amber. */
const LIGHT = -2.3;
function facetColor(l: number): string {
  const k = clamp(l, 0, 1);
  return `rgb(${(176 + 79 * k) | 0},${(92 + 150 * k) | 0},${(26 + 146 * k) | 0})`;
}
/** The giant star as a cut solid: ten facets (two per point) shaded by the light, the ridges catching it, a
 *  white-hot core and a bright rim. Ten flat fills and one gradient: no picture, so it never reads as a sticker. */
function facetStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number, alpha = 1): void {
  if (!(r > 1) || !(alpha > .02)) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha = alpha;
  const ox: number[] = [], oy: number[] = [], ix: number[] = [], iy: number[] = [];
  for (let k = 0; k < 5; k++) {
    const a = -Math.PI / 2 + (k * TAU) / 5, b = a + Math.PI / 5;
    ox.push(Math.cos(a) * r); oy.push(Math.sin(a) * r);
    ix.push(Math.cos(b) * r * .46); iy.push(Math.sin(b) * r * .46);
  }
  for (let k = 0; k < 5; k++) {
    for (const side of [-1, 1]) {
      const j = side < 0 ? (k + 4) % 5 : k;
      const ang = Math.atan2(oy[k] + iy[j], ox[k] + ix[j]) + rot + side * .45;
      ctx.fillStyle = facetColor(.5 + .5 * Math.cos(ang - LIGHT));
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(ox[k], oy[k]); ctx.lineTo(ix[j], iy[j]); ctx.closePath(); ctx.fill();
    }
  }
  // The ridges from the heart to each point catch the light.
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,248,215,.55)';
  ctx.lineWidth = Math.max(1, r * .025);
  ctx.beginPath();
  for (let k = 0; k < 5; k++) { ctx.moveTo(0, 0); ctx.lineTo(ox[k], oy[k]); }
  ctx.stroke();
  const core = ctx.createRadialGradient(0, 0, 0, 0, 0, r * .6);
  core.addColorStop(0, 'rgba(255,255,250,.95)');
  core.addColorStop(.35, 'rgba(255,236,170,.55)');
  core.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = core;
  ctx.beginPath(); ctx.arc(0, 0, r * .6, 0, TAU); ctx.fill();
  // Rim light.
  ctx.strokeStyle = 'rgba(255,246,210,.9)';
  ctx.lineWidth = Math.max(1.5, r * .035);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let k = 0; k < 5; k++) {
    if (k === 0) ctx.moveTo(ox[0], oy[0]); else ctx.lineTo(ox[k], oy[k]);
    ctx.lineTo(ix[k], iy[k]);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

export function drawKasumiShot(ctx: CanvasRenderingContext2D, p: Projectile, liteFx: boolean, images?: ImageCache): boolean {
  if (p.fx !== 'star' && p.fx !== 'kasumi-lead' && p.fx !== 'kasumi-fall') return false;
  const ang = Math.atan2(p.vy, p.vx);
  ctx.save();
  if (p.fx === 'star') {
    // 小星星: the star tumbling down its diagonal on a short comet tail.
    const r = Math.max(9, p.size * .48);
    tail(ctx, p.x, p.y, ang, 70 + Math.min(1, p.age * 6) * 30, r * .9, GOLD, .85);
    ctx.globalAlpha = .45;
    glow(ctx, p.x, p.y, r * 2.2, GOLD);
    ctx.globalAlpha = 1;
    goldStar(ctx, p.x, p.y, r, p.age * 5 * (Math.sign(p.vx) || 1), images);
  } else if (p.fx === 'kasumi-lead') {
    // A constellation star let go: white-hot, small, a long thin tail back to where it hung.
    tail(ctx, p.x, p.y, ang, 120, 10, GOLD, 1);
    ctx.globalAlpha = .7;
    glow(ctx, p.x, p.y, 34, GOLD);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff6d6';
    sparkle(ctx, p.x, p.y, 16);
    goldStar(ctx, p.x, p.y, 10, p.age * 9, images);
  } else {
    // 星之鼓动: the giant star coming in hot. A wide burning tail shedding embers, a white bow shock pressed onto its
    // leading face, the cut body itself; it swells on each of the two heart beats.
    const r = p.size * .5;
    const cx = p.x, cy = p.y - r * .32;
    const rem = (FLOOR - 70 - p.y) / Math.max(1, p.vy);
    let beat = 0;
    for (const b of KASUMI_BEATS) beat = Math.max(beat, 1 - Math.abs(rem - b) / .08);
    beat = clamp(beat, 0, 1);
    const s = 1 + .1 * beat;
    tail(ctx, cx, cy, ang, r * 3.4, r * 1.25, '255,140,50', .7);
    tail(ctx, cx, cy, ang, r * 2.1, r * .6, GOLD, .9);
    // Embers: where the star was a moment ago, drifting and dropping as they cool.
    const n = count(16, liteFx);
    for (let i = 0; i < n; i++) {
      const tau = hash(i, 1) * .45;
      if (tau > p.age) continue;
      const ex = cx - p.vx * tau + (hash(i, 2) - .5) * r * .9 + (hash(i, 3) - .5) * 90 * tau;
      const ey = cy - p.vy * tau + (hash(i, 4) - .5) * r * .6 + 160 * tau * tau;
      ctx.globalAlpha = 1 - tau / .45;
      ctx.fillStyle = i % 3 ? '#ffb347' : '#fff1c0';
      if (i % 4 === 0) sparkle(ctx, ex, ey, 7); else dot(ctx, ex, ey, 2.5 + hash(i, 5) * 2.5);
    }
    ctx.globalAlpha = .5 + .35 * beat;
    glow(ctx, cx, cy, r * 2 * s, '255,190,90');
    // Bow shock on the leading face.
    const fx = cx + Math.cos(ang) * r * .85, fy = cy + Math.sin(ang) * r * .85;
    ctx.globalAlpha = .6;
    glow(ctx, fx, fy, r * .9, WARM);
    ctx.globalAlpha = 1;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,250,230,.45)';
    ctx.lineWidth = r * .22;
    ctx.beginPath(); ctx.arc(cx, cy, r * 1.1 * s, ang - 1, ang + 1); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.9)';
    ctx.lineWidth = r * .06;
    ctx.beginPath(); ctx.arc(cx, cy, r * 1.06 * s, ang - .8, ang + .8); ctx.stroke();
    facetStar(ctx, cx, cy, r * 1.06 * s, -.25 + p.age * .15);
  }
  ctx.restore();
  return true;
}

export function drawKasumiFx(ctx: CanvasRenderingContext2D, e: Effect, liteFx = false, images?: ImageCache): boolean {
  const own = e.type.startsWith('kasumi-');
  if (!own && e.type !== 'star-pop' && e.type !== 'hug') return false;
  // 贴贴's generic per-beat stamp: her own 'kasumi-hug' draws the beat instead.
  if (e.type === 'hug') return true;
  const life = e.max > 0 ? clamp(e.life / e.max, 0, 1) : 0;
  const t = 1 - life;
  const el = e.max - e.life;
  const dir = e.dir ?? 1;
  ctx.save();
  switch (e.type) {
    case 'star-pop': {
      // A star meets the floor: a flat flash and a small ring of dust.
      const k = ease(t);
      ctx.globalAlpha = (1 - k) * .8;
      glow(ctx, e.x, FLOOR - 4, 40 * (1 - k * .4), GOLD);
      ctx.strokeStyle = `rgba(${WARM},${1 - k})`;
      ctx.lineWidth = 3 * (1 - k) + .5;
      ctx.beginPath(); ctx.ellipse(e.x, FLOOR - 2, 8 + 30 * k, 3 + 9 * k, 0, 0, TAU); ctx.stroke();
      break;
    }
    case 'kasumi-sticker': {
      // A 星星贴纸 on the floor: slapped down (a squash and a flash), then lying flat and breathing.
      const slap = span(el, 0, .22);
      const out = e.fighter === -1 || e.life < .3 ? clamp(e.life / .3, 0, 1) : 1;
      const breathe = .5 + .5 * Math.sin(el * 3.2 + (e.n ?? 0));
      const pop = slap < 1 ? 1 + .45 * Math.sin(slap * Math.PI) : 1;
      ctx.globalAlpha = out * (.3 + .18 * breathe);
      ctx.save();
      ctx.translate(e.x, FLOOR - 2);
      ctx.scale(1, .32);
      glow(ctx, 0, 0, 46, GOLD);
      ctx.restore();
      decal(ctx, e.x, 17 * pop, (e.n ?? 0) * .7, out, images);
      if (slap < 1) {
        ctx.globalAlpha = 1 - slap;
        ctx.strokeStyle = `rgba(${WARM},1)`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(e.x, FLOOR - 2, 12 + 26 * slap, 4 + 8 * slap, 0, 0, TAU); ctx.stroke();
      }
      // One glint now and then, so the floor reads as "there is still something there".
      const gl = (el * .45 + hash(e.n ?? 0, 3)) % 1;
      if (gl < .12) {
        ctx.globalAlpha = out * Math.sin((gl / .12) * Math.PI);
        ctx.fillStyle = '#ffffff';
        sparkle(ctx, e.x + 8, FLOOR - 9, 7);
      }
      break;
    }
    case 'kasumi-tear': {
      // Torn off: the two halves of the paper star flip away and fall, three motes behind.
      const k = ease(t);
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(e.x + side * (6 + 34 * k), FLOOR - 10 - 30 * Math.sin(k * Math.PI) + 10 * k);
        ctx.rotate(side * k * 3);
        ctx.scale(1, .6);
        ctx.globalAlpha = 1 - t;
        ctx.beginPath();
        ctx.rect(side < 0 ? -14 : 0, -14, 14, 28);
        ctx.clip();
        goldStar(ctx, 0, 0, 13, 0, images);
        ctx.restore();
      }
      ctx.fillStyle = '#fff3c4';
      for (let i = 0; i < count(4, liteFx); i++) {
        const a = -Math.PI / 2 + (hash(i, (e.n ?? 0) + 2) - .5) * 2.4;
        ctx.globalAlpha = 1 - t;
        dot(ctx, e.x + Math.cos(a) * 40 * k, FLOOR - 8 + Math.sin(a) * 40 * k + 26 * k * k, 2.2);
      }
      break;
    }
    case 'kasumi-fly': {
      // PoPiPa！: a sticker peels off the floor and hops into its point of the circle.
      const k = ease(t);
      const x = e.x + (e.tx ?? 0) * k, y = e.y + (e.ty ?? 0) * k - Math.sin(k * Math.PI) * 60;
      const c = PPP_RGB[(e.n ?? 0) % 5];
      ctx.globalAlpha = .6;
      glow(ctx, x, y, 26, c);
      ctx.globalAlpha = 1;
      goldStar(ctx, x, y, 11 - k * 3, k * 6, images);
      break;
    }
    case 'kasumi-ring': {
      // PoPiPa！'s round formation round her feet: a soft ring, five points in the members' colours (the ones a
      // sticker came into burn bright), and on the strike a five-point star drawn in one stroke across them.
      const n = e.n ?? 0;
      const fade = Math.min(1, el / .12, e.life / .25);
      const rx = 74, ry = 22;
      const open = ease(el / .2);
      ctx.translate(e.x, e.y - 4);
      ctx.globalAlpha = fade * .35;
      ctx.save(); ctx.scale(1, ry / rx); glow(ctx, 0, 0, rx * 1.35 * open, GOLD); ctx.restore();
      ctx.globalAlpha = fade;
      ctx.strokeStyle = `rgba(${WARM},.85)`;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 0, Math.max(1, rx * open), Math.max(1, ry * open), 0, 0, TAU); ctx.stroke();
      const pts: { x: number; y: number }[] = [];
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i / 5) * TAU;
        pts.push({ x: Math.cos(a) * rx * open, y: Math.sin(a) * ry * open });
      }
      // The star, once the strike comes (t0 is the active frame): the stroke runs point to point (0 2 4 1 3).
      const draw = span(el, (e.t0 ?? .24) - .1, (e.t0 ?? .24) + .06);
      if (draw > 0) {
        const order = [0, 2, 4, 1, 3, 0];
        const segs = draw * 5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (const pass of [{ w: 10, a: .25 }, { w: 3, a: .95 }]) {
          ctx.strokeStyle = `rgba(${pass.w > 5 ? GOLD : WARM},${pass.a * fade})`;
          ctx.lineWidth = pass.w;
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let s = 0; s < 5; s++) {
            const q = clamp(segs - s, 0, 1);
            if (q <= 0) break;
            const A = pts[order[s]], B = pts[order[s + 1]];
            ctx.lineTo(A.x + (B.x - A.x) * q, A.y + (B.y - A.y) * q);
          }
          ctx.stroke();
        }
      }
      for (let i = 0; i < 5; i++) {
        const lit = i < n;
        const on = lit ? 1 : .35 + .3 * draw;
        ctx.globalAlpha = fade * on * .8;
        glow(ctx, pts[i].x, pts[i].y, lit ? 26 : 14, PPP_RGB[i]);
        ctx.globalAlpha = fade * on;
        ctx.fillStyle = lit ? KASUMI_PPP[i] : '#fff4dc';
        sparkle(ctx, pts[i].x, pts[i].y, lit ? 11 : 6);
      }
      break;
    }
    case 'kasumi-poppa': {
      // The strike: five crescent shock bands, one per member, fan out ahead of her; more lit points, more punch.
      const n = e.n ?? 0;
      const k = ease(t);
      const R = (e.radius ?? 135) * (.5 + .8 * k) * (1 + n * .05);
      ctx.translate(e.x, e.y);
      ctx.scale(dir, 1);
      ctx.globalAlpha = (1 - k) * .7;
      glow(ctx, 0, 0, 70 * (1 - k * .3), WARM);
      ctx.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const off = (i - 2) * .16;
        const r = R * (1 - i * .07);
        ctx.globalAlpha = (1 - k) * (i < Math.max(1, n) ? .9 : .45);
        ctx.strokeStyle = KASUMI_PPP[i];
        ctx.lineWidth = (9 - i) * (1 - k) + 1.5;
        ctx.beginPath(); ctx.arc(-R * .55, 0, Math.max(1, r), off - .7, off + .7); ctx.stroke();
      }
      ctx.fillStyle = '#fff6d6';
      for (let i = 0; i < count(6 + n, liteFx); i++) {
        const a = (hash(i, 4) - .5) * 1.8;
        const d = R * (.3 + .7 * k) * (.6 + .4 * hash(i, 5));
        ctx.globalAlpha = 1 - k;
        sparkle(ctx, Math.cos(a) * d, Math.sin(a) * d, 7 * (1 - k * .5));
      }
      break;
    }
    case 'kasumi-hug': {
      // 贴贴: hearts and little stars pop round the nuzzle, more each beat (キラキラドキドキ).
      const beat = e.n ?? 0;
      const k = ease(t);
      const m = count(2 + beat, liteFx);
      for (let i = 0; i < m; i++) {
        const a = -Math.PI / 2 + (hash(i, beat + 1) - .5) * 2.4;
        const d = 22 + 46 * k * (.6 + .4 * hash(i, beat + 6));
        const x = e.x + Math.cos(a) * d, y = e.y + Math.sin(a) * d - 14 * k;
        ctx.globalAlpha = (1 - t) * .95;
        if ((i + beat) % 2) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate((hash(i, 9) - .5) * .8);
          const s = 7 + 5 * Math.sin(k * Math.PI);
          ctx.fillStyle = '#ff8fb8';
          ctx.beginPath();
          ctx.moveTo(0, s * .62);
          ctx.bezierCurveTo(-s * .55, s * .38, -s, 0, -s, -s * .35);
          ctx.bezierCurveTo(-s, -s * .9, -s * .2, -s, 0, -s * .45);
          ctx.bezierCurveTo(s * .2, -s, s, -s * .9, s, -s * .35);
          ctx.bezierCurveTo(s, 0, s * .55, s * .38, 0, s * .62);
          ctx.fill();
          ctx.restore();
        } else {
          ctx.fillStyle = '#ffe58a';
          sparkle(ctx, x, y, 8 + 3 * Math.sin(k * Math.PI));
        }
      }
      ctx.globalAlpha = (1 - k) * .4;
      glow(ctx, e.x, e.y, 40, '255,170,200');
      break;
    }
    case 'kasumi-slap': {
      // 「啪」: the sticker comes down onto the head from above and lands with a flash ring.
      const k = ease(el / .14);
      const y = e.y - 50 * (1 - k);
      const s = 1 + .5 * Math.sin(span(el, .1, .3) * Math.PI);
      ctx.globalAlpha = Math.min(1, e.life / .2);
      goldStar(ctx, e.x, y, 11 * s, -.3 * dir, images);
      if (k >= 1) {
        const q = span(el, .14, .45);
        ctx.globalAlpha = 1 - q;
        ctx.strokeStyle = `rgba(${WARM},1)`;
        ctx.lineWidth = 3 * (1 - q) + .5;
        ctx.beginPath(); ctx.arc(e.x, e.y, 10 + 34 * q, 0, TAU); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < count(5, liteFx); i++) {
          const a = (i / 5) * TAU + .3;
          sparkle(ctx, e.x + Math.cos(a) * (14 + 30 * q), e.y + Math.sin(a) * (14 + 30 * q), 5 * (1 - q));
        }
      }
      break;
    }
    case 'kasumi-tag': {
      // The sticker on their head: small, tilted, bobbing a little; it glints, and blinks out in its last second.
      const out = Math.min(1, e.life / .2);
      const late = e.life < 1.2 && Math.floor(e.life * 8) % 2 === 0 ? .45 : 1;
      const bob = Math.sin(el * 4) * 2;
      ctx.globalAlpha = out * late * .5;
      glow(ctx, e.x, e.y + bob, 24, GOLD);
      ctx.globalAlpha = out * late;
      goldStar(ctx, e.x, e.y + bob, 10, -.35 + Math.sin(el * 2.2) * .12, images);
      const gl = (el * .6) % 1;
      if (gl < .15) {
        ctx.globalAlpha = out * Math.sin((gl / .15) * Math.PI);
        ctx.fillStyle = '#ffffff';
        sparkle(ctx, e.x + 7, e.y - 6 + bob, 6);
      }
      break;
    }
    case 'kasumi-night': {
      // 星之鼓动: the sky over the stage turns deep night, a warm glow low on the horizon, a dusting of far stars —
      // a few of them in the members' colours. The fighters stay clear below.
      const fade = Math.min(1, el / .35, e.life / .4);
      const g = ctx.createLinearGradient(0, 0, 0, H * .7);
      g.addColorStop(0, 'rgba(8,12,44,.9)');
      g.addColorStop(.5, 'rgba(22,26,78,.6)');
      g.addColorStop(.85, 'rgba(90,50,110,.18)');
      g.addColorStop(1, 'rgba(120,60,90,0)');
      ctx.globalAlpha = fade;
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H * .7);
      for (let i = 0; i < count(34, liteFx); i++) {
        const tw = .5 + .5 * Math.sin(el * 3.1 + i * 2.3);
        ctx.globalAlpha = fade * (.25 + .55 * tw) * (1 - hash(i, 2) * .4);
        ctx.fillStyle = i % 7 === 0 ? KASUMI_PPP[(i / 7) % 5 | 0] : '#e6ebff';
        dot(ctx, hash(i, 0) * W, hash(i, 1) * H * .45, 1 + hash(i, 3) * 1.3);
      }
      break;
    }
    case 'kasumi-sky': {
      // The constellation: n stars strung from over her to over the landing. They light one after another through
      // the prayer, joined by soft lines; at t0 the whole figure flares once and lets go (the leads fall from it).
      const n = Math.max(3, e.n ?? 3);
      const t0 = e.t0 ?? 1;
      const x1 = e.x + (e.tx ?? 0);
      const after = el - t0;
      const fade = after > 0 ? 1 - span(after, .05, .42) : Math.min(1, el / .15);
      const flare = after > 0 ? Math.max(0, 1 - after / .25) : 0;
      const pts = [];
      for (let i = 0; i < n; i++) pts.push(kasumiStar(e.x, x1, i, n));
      const shown = (i: number) => span(el, .1 + (i / n) * t0 * .55, .25 + (i / n) * t0 * .55);
      for (let i = 0; i + 1 < n; i++) {
        const a = pts[i], b = pts[i + 1];
        const q = shown(i + 1);
        if (q <= 0) continue;
        softLine(ctx, a.x, a.y, a.x + (b.x - a.x) * q, a.y + (b.y - a.y) * q, fade * (.7 + .3 * flare));
      }
      for (let i = 0; i < n; i++) {
        const q = shown(i);
        if (q <= 0) continue;
        const end = i === n - 1;
        const r = (end ? 6.5 : 4.5) * (.6 + .4 * q) * (1 + flare * .6);
        skyStar(ctx, pts[i].x, pts[i].y, r, .5 + .5 * Math.sin(el * 6 + i), fade * q);
      }
      break;
    }
    case 'kasumi-rise': {
      // A sticker lifts off and flies up into its place in the sky, a thin gold trail behind it.
      const k = ease(t);
      const x = e.x + (e.tx ?? 0) * k, y = e.y + (e.ty ?? 0) * k;
      const ang = Math.atan2(e.ty ?? -1, e.tx ?? 0);
      tail(ctx, x, y, ang, 40 + 50 * Math.sin(k * Math.PI), 7, GOLD, 1 - k * .5);
      goldStar(ctx, x, y, 10 * (1 - k * .55), k * 5, images);
      break;
    }
    case 'kasumi-mark': {
      // The landing tell: a gold ring on the floor closing in as the prayer runs out, a faint shaft of light
      // over it. Following a sticker-marked target, the ring is pink and the shaft stays on them.
      const k = clamp(e.life / Math.max(.01, e.max), 0, 1);
      const blink = k < .3 && Math.floor(e.life * 10) % 2 === 0 ? .4 : 1;
      const rgb = e.hit ? '255,140,190' : GOLD;
      const R = 120 * (.5 + k * .5);
      ctx.globalAlpha = .35 * blink;
      const g = ctx.createLinearGradient(0, 0, 0, FLOOR);
      g.addColorStop(0, `rgba(${rgb},0)`);
      g.addColorStop(1, `rgba(${rgb},.6)`);
      ctx.fillStyle = g;
      ctx.fillRect(e.x - 26, 0, 52, FLOOR);
      ctx.globalAlpha = .9 * blink;
      ctx.strokeStyle = `rgba(${rgb},1)`;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(e.x, FLOOR - 2, R, R * .18, 0, 0, TAU); ctx.stroke();
      ctx.globalAlpha = .4 * blink;
      ctx.beginPath(); ctx.ellipse(e.x, FLOOR - 2, 120, 22, 0, 0, TAU); ctx.stroke();
      break;
    }
    case 'kasumi-beat': {
      // 「咚——咚」: two heart beats before the landing — the screen's edge pulses warm, a ring thumps out on the floor.
      const T = e.t0 ?? e.max;
      // The landing spot lights up as the star closes in, and the air it pushes ahead blows the dust outward.
      const k = clamp(el / T, 0, 1), kk = k * k;
      ctx.save();
      ctx.translate(e.x, FLOOR);
      ctx.scale(1, .24);
      ctx.globalAlpha = kk * .85;
      glow(ctx, 0, 0, 80 + 260 * kk, '255,226,160');
      ctx.restore();
      ctx.globalAlpha = kk * .55;
      glow(ctx, e.x, FLOOR - 10, 40 + 70 * kk, WARM);
      const d = span(k, .5, 1);
      if (d > 0) {
        for (let i = 0; i < count(12, liteFx); i++) {
          const side = i % 2 ? 1 : -1;
          const q = (d * 1.7 + hash(i, 1)) % 1;
          ctx.globalAlpha = d * (1 - q) * .55;
          ctx.fillStyle = '#e8d6bc';
          dot(ctx, e.x + side * (40 + q * 280), FLOOR - 4 - q * 34 * hash(i, 2), 2.5 + 4 * q);
        }
      }
      for (const b of KASUMI_BEATS) {
        const q = (el - (T - b)) / .3;
        if (q < 0 || q > 1) continue;
        const a = (1 - q) * (b === KASUMI_BEATS[KASUMI_BEATS.length - 1] ? 1 : .7);
        const v = ctx.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, W * .62);
        v.addColorStop(0, 'rgba(255,90,60,0)');
        v.addColorStop(1, `rgba(255,90,60,${.38 * a})`);
        ctx.globalAlpha = 1;
        ctx.fillStyle = v;
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = a;
        ctx.strokeStyle = 'rgba(255,214,140,1)';
        ctx.lineWidth = 5 * (1 - q) + 1;
        ctx.beginPath(); ctx.ellipse(e.x, FLOOR - 2, 40 + 150 * ease(q), 8 + 28 * ease(q), 0, 0, TAU); ctx.stroke();
      }
      break;
    }
    case 'kasumi-lead-pop': {
      // A lead star lands: a bright four-point flare and a few motes.
      const k = ease(t);
      ctx.globalAlpha = 1 - k;
      glow(ctx, e.x, FLOOR - 14, 50 * (1 - k * .4), GOLD);
      ctx.fillStyle = '#fff6d6';
      sparkle(ctx, e.x, FLOOR - 16, 24 * (1 - k * .5));
      for (let i = 0; i < count(4, liteFx); i++) {
        const a = -Math.PI / 2 + (hash(i, (e.n ?? 0) + 5) - .5) * 2.2;
        dot(ctx, e.x + Math.cos(a) * 46 * k, FLOOR - 16 + Math.sin(a) * 46 * k + 24 * k * k, 2.2);
      }
      break;
    }
    case 'kasumi-lit': {
      // Everyone on the stage is lit from above as the star comes down (the warm light pools on head and shoulders).
      const T = e.t0 ?? e.max;
      const k = clamp(el / T, 0, 1) ** 2 * Math.min(1, e.life / .08);
      const h = e.radius ?? 181;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = k * .38;
      glow(ctx, e.x, e.y - h * .82, h * .42, '255,214,150');
      ctx.globalAlpha = k * .2;
      glow(ctx, e.x, e.y - h * .45, h * .55, '255,196,128');
      break;
    }
    case 'kasumi-impact': {
      // The hit: the picture holds (the game is in hitstop) drained of colour, then a white flash fades it back.
      const HOLD = .12;
      if (el < HOLD) {
        ctx.globalCompositeOperation = 'saturation';
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#808080';
        ctx.fillRect(-W, -H, W * 3, H * 3);
        ctx.globalCompositeOperation = 'source-over';
      }
      const w = span(el, HOLD - .02, HOLD + .03) * (1 - span(el, HOLD + .03, e.max));
      if (w > 0) {
        ctx.globalAlpha = w * .85;
        ctx.fillStyle = '#fffaf0';
        ctx.fillRect(-W, -H, W * 3, H * 3);
      }
      break;
    }
    case 'kasumi-crater': {
      // What the star leaves in the floor: a dark crater with a glowing rim and fissures running out along the floor,
      // all cooling from white-gold through orange to nothing in about a second and a half.
      const R = e.radius ?? 190;
      const fade = 1 - span(el, .9, e.max);
      const open = ease(el / .12);
      const heat = 1 - span(el, .1, 1.2);
      const n = count(6, liteFx);
      const cracks: { x: number; y: number }[][] = [];
      for (let i = 0; i < n; i++) {
        const side = i % 2 ? 1 : -1;
        const len = (160 + hash(i, 1) * 200) * ease(el / .25);
        const fan = (hash(i, 5) - .5) * .22;
        const pts = [{ x: e.x + side * R * .55, y: FLOOR + (hash(i, 6) - .5) * 10 }];
        for (let sgm = 1; sgm <= 5; sgm++) {
          const dx = side * (R * .55 + len * sgm / 5);
          pts.push({ x: e.x + dx, y: FLOOR + fan * Math.abs(dx) * .3 + (hash(i * 7 + sgm, 3) - .5) * 12 });
        }
        cracks.push(pts);
      }
      const line = (pts: { x: number; y: number }[]) => {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let j = 1; j < pts.length; j++) ctx.lineTo(pts[j].x, pts[j].y);
        ctx.stroke();
      };
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = `rgba(30,16,12,${.55 * fade})`;
      ctx.lineWidth = 4;
      for (const c of cracks) line(c);
      ctx.globalAlpha = fade * .65;
      ctx.fillStyle = 'rgb(26,14,12)';
      ctx.beginPath(); ctx.ellipse(e.x, FLOOR + 3, Math.max(1, R * .8 * open), Math.max(1, R * .15 * open), 0, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
      if (heat > 0) {
        ctx.strokeStyle = `rgba(255,140,50,${.35 * heat * fade})`;
        ctx.lineWidth = 10;
        for (const c of cracks) line(c);
        ctx.strokeStyle = `rgba(255,${(200 + 45 * heat) | 0},${(120 + 100 * heat) | 0},${.9 * heat * fade})`;
        ctx.lineWidth = 2.5;
        for (const c of cracks) line(c);
      }
      ctx.strokeStyle = `rgba(255,${(150 + 100 * heat) | 0},${(60 + 140 * heat) | 0},${(.3 + .6 * heat) * fade})`;
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.ellipse(e.x, FLOOR + 2, Math.max(1, R * .82 * open), Math.max(1, R * .16 * open), 0, 0, TAU); ctx.stroke();
      break;
    }
    case 'kasumi-burst': {
      // The giant star lands. It drives half into the floor, cracks of light open across it and rays burst out of
      // them; then it breaks into big glowing pieces that tumble away. A thick shock wave and the members' five rings
      // run along the floor, dust walls roll out both ways, a column of light narrows into the sky and star dust
      // drifts down while it all settles (about 1.5 s).
      const R = e.radius ?? 190;
      const S = (e.tx ?? 480) * .5 * 1.06;
      const SPLIT = .16;
      const cy0 = FLOOR - S * .42;
      const end = 1 - span(el, 1.2, e.max);
      // Light rays out of the cracks.
      const rq = span(el, .06, .2), rf = 1 - span(el, .2, .65);
      if (rq * rf > 0) {
        const n = count(7, liteFx);
        for (let i = 0; i < n; i++) {
          const a = -Math.PI / 2 + (hash(i, 6) - .5) * Math.PI * 1.3;
          const len = 700 * rq, wid = .06 + .05 * hash(i, 7);
          const g = ctx.createLinearGradient(e.x, cy0, e.x + Math.cos(a) * len, cy0 + Math.sin(a) * len);
          g.addColorStop(0, `rgba(255,248,220,${.7 * rf})`);
          g.addColorStop(1, 'rgba(255,230,160,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(e.x, cy0);
          ctx.lineTo(e.x + Math.cos(a - wid) * len, cy0 + Math.sin(a - wid) * len);
          ctx.lineTo(e.x + Math.cos(a + wid) * len, cy0 + Math.sin(a + wid) * len);
          ctx.closePath();
          ctx.fill();
        }
      }
      // The column of light, narrowing as it fades.
      const pq = span(el, .12, 1.3);
      if (el > .12 && pq < 1) {
        const cw = 160 * (1 - pq) + 6;
        const col = ctx.createLinearGradient(0, 0, 0, FLOOR);
        col.addColorStop(0, `rgba(${GOLD},0)`);
        col.addColorStop(1, `rgba(${WARM},.8)`);
        ctx.globalAlpha = (1 - pq) * .7;
        ctx.fillStyle = col;
        ctx.fillRect(e.x - cw / 2, 0, cw, FLOOR);
        ctx.globalAlpha = 1;
      }
      // Driven into the floor, cracking.
      if (el < SPLIT + .05) {
        const q = clamp(el / SPLIT, 0, 1);
        const cy = cy0 + S * .12 * ease(q);
        ctx.save();
        ctx.beginPath(); ctx.rect(e.x - S * 1.6, -H, S * 3.2, H + FLOOR + 6); ctx.clip();
        const a = 1 - span(el, SPLIT, SPLIT + .05);
        facetStar(ctx, e.x, cy, S, -.14, a);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const n = count(7, liteFx);
        for (let i = 0; i < n; i++) {
          const ang = (i / n) * TAU + hash(i, 1) * .6;
          const len = S * .95 * ease(q * 1.3);
          const pts: number[] = [e.x, cy];
          for (let sgm = 1; sgm <= 4; sgm++) {
            const d = len * sgm / 4;
            const jit = (hash(i * 5 + sgm, 2) - .5) * .5;
            pts.push(e.x + Math.cos(ang + jit) * d, cy + Math.sin(ang + jit) * d);
          }
          for (const pass of [{ w: 12, c: `rgba(255,220,140,${.4 * a})` }, { w: 3.5, c: `rgba(255,255,245,${a})` }]) {
            ctx.strokeStyle = pass.c;
            ctx.lineWidth = pass.w;
            ctx.beginPath();
            ctx.moveTo(pts[0], pts[1]);
            for (let j = 2; j < pts.length; j += 2) ctx.lineTo(pts[j], pts[j + 1]);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
      // A thick shock wave along the floor, the five member rings riding behind it.
      const wq = ease(span(el, .14, .7));
      if (wq > 0 && wq < 1) {
        ctx.globalAlpha = 1 - wq;
        ctx.strokeStyle = 'rgba(255,236,190,.5)';
        ctx.lineWidth = 30 * (1 - wq) + 4;
        ctx.beginPath(); ctx.ellipse(e.x, FLOOR - 2, Math.max(1, 520 * wq), Math.max(1, 70 * wq), 0, 0, TAU); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.9)';
        ctx.lineWidth = 5 * (1 - wq) + 1;
        ctx.stroke();
      }
      for (let i = 0; i < 5; i++) {
        const q = ease((el - .18 - i * .05) / .55);
        if (q <= 0 || q >= 1) continue;
        ctx.globalAlpha = 1 - q;
        ctx.strokeStyle = KASUMI_PPP[i];
        ctx.lineWidth = 7 * (1 - q) + 1.5;
        ctx.beginPath(); ctx.ellipse(e.x, FLOOR - 2, Math.max(1, R * 1.4 * q), Math.max(1, R * .25 * q), 0, 0, TAU); ctx.stroke();
      }
      // Dust walls rolling out both ways.
      for (const side of [-1, 1]) {
        for (let j = 0; j < count(3, liteFx); j++) {
          const q = span(el, .16 + j * .04, 1.3);
          if (q <= 0 || q >= 1) continue;
          ctx.globalAlpha = .34 * (1 - q) * end;
          glow(ctx, e.x + side * (R * .4 + 420 * ease(q) * (1 - j * .15)), FLOOR - 26 - 50 * q - j * 14, 50 + 90 * q, '205,185,165');
        }
      }
      // The pieces.
      if (el >= SPLIT) {
        const t = el - SPLIT;
        const G = 1500;
        const n = count(10, liteFx);
        for (let i = 0; i < n; i++) {
          const side = i % 2 ? 1 : -1;
          const vx = side * (220 + hash(i, 11) * 520), vy = -(380 + hash(i, 12) * 620);
          const x0 = e.x + side * hash(i, 13) * S * .5, y0 = cy0 - hash(i, 14) * S * .4;
          const floorY = FLOOR - 6;
          const tl = (-vy + Math.sqrt(vy * vy + 2 * G * (floorY - y0))) / G;
          const tc = Math.min(t, tl);
          const x = x0 + vx * tc, y = y0 + vy * tc + .5 * G * tc * tc;
          const a = (t < tl ? 1 : 1 - span(t - tl, 0, .35)) * end;
          if (a <= .02) continue;
          const size = S * (.12 + hash(i, 15) * .14);
          const rot = hash(i, 16) * 6 + tc * (hash(i, 17) - .5) * 14;
          if (t < tl) {
            ctx.globalAlpha = a * .45 * (1 - span(t, 0, .6));
            glow(ctx, x, y, size * 1.6, '255,190,90');
          }
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(rot);
          ctx.globalAlpha = a;
          ctx.fillStyle = facetColor(.5 + .5 * Math.cos(rot - LIGHT));
          ctx.beginPath();
          for (let k = 0; k < 4; k++) {
            const pa = k * Math.PI / 2 + (hash(i * 4 + k, 18) - .5) * .9;
            const pr = size * (.6 + .5 * hash(i * 4 + k, 19));
            if (k === 0) ctx.moveTo(Math.cos(pa) * pr, Math.sin(pa) * pr); else ctx.lineTo(Math.cos(pa) * pr, Math.sin(pa) * pr);
          }
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,245,210,.9)';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.restore();
        }
      }
      // Star dust drifting down while it settles.
      for (let i = 0; i < count(18, liteFx); i++) {
        const q = span(el, .35 + hash(i, 7) * .3, e.max);
        if (q <= 0 || q >= 1) continue;
        ctx.globalAlpha = Math.sin(q * Math.PI) * .8;
        ctx.fillStyle = i % 3 ? '#ffe08a' : '#ffffff';
        sparkle(ctx, e.x + (hash(i, 8) - .5) * 560 + Math.sin(q * 6 + i) * 12, 40 + hash(i, 9) * 120 + q * (FLOOR - 120), 4 + hash(i, 10) * 3);
      }
      break;
    }
    default:
      ctx.restore();
      return false;
  }
  ctx.restore();
  return true;
}
