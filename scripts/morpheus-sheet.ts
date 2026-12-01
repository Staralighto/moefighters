import { join } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { CELL, COMMON_COLS, COMMON_LABELS, COMMON_ROWS, SPECIAL_COLS, SPECIAL_ROWS } from '../src/render/clips.ts';
import { DIMS, NECK, SHEET_SCALE, torsoPoints, torsoRadii, type Pt } from '../src/render/proportions.ts';
import { assertAllWritable, stampPlaceholder } from './sprite-guard.ts';

/* Colour-block 莫菲丝 (morpheus). Do not import write-sheets.ts.
   Special columns: U 幻梦的纠缠 (the front hand drawn back past the hip, pulling a thread off the wheel on her back /
   the front arm flung straight out, the fling / the hand lowered, chin up), I 美梦的邀请 (both hands cupped at her
   mouth, leaning back for the breath / leaning in, both hands opened forward from the mouth, the blow / hands behind
   her back), O 卡尔顿大合围 (the front hand raised by the shoulder, fingers set / the snap, the front arm out at head
   height / the front hand on her hip), L 安眠护送 (the front arm pointing straight up / the hop up onto the dog, knees
   tucked / both hands on her hips, the dismount). Her 纺锥 (the spindle staff: a spinning wheel on the back end, a
   spindle head with feather blades on the front) is in her hands in every common cell but down / KO and in the U, I
   and O columns; the L column and the ride sheet are empty-handed. The slim build.
   Also the two prop sheets: ride.png (3 × 2 cells of 512: her on the 安眠伴随兽 — start, run 1–3, ram, brake) and
   karlton.png (2 cells of 256: a 卡尔顿 floating, pouncing), as plain silhouettes on a transparent ground (the game
   draws them as they are until the art arrives).
   Colour blocks only: hair, clothes and shoes belong to the img2img prompt.
   `--svg <dir>` writes the reference SVGs. `--png <dir>` writes the stamped game-size sheets. */

type Limb = [number, number];
interface Pose {
  lean: number; crouch: number; armF: Limb; armB: Limb; legF: Limb; legB: Limb;
  lying?: boolean; look?: number; prone?: boolean;
  /** Horizontal shift of the whole figure, so a cycle can travel inside the cell. */
  ox?: number;
  /** Vertical shift (negative lifts the figure off the foot line) for the cells that are in the air. */
  oy?: number;
  /** Head angle. Defaults to the spine, so a crawl can keep the chest low and the face up. */
  neck?: number;
  /** Kept for the shared figure(); unused here. */
  stick?: boolean;
  /** 纺锥: the spindle staff in the front hand, at this screen angle (radians from facing-right, y down; negative tilts the
   *  head up). Unset: empty-handed. The wheel rides the back end, the spindle head with its feather blades the front. */
  sp?: number;
  /** Body build: 莫菲丝 is the slim one. */
  build?: 'slim' | 'tall';
  /** A guitar slung across the hips, body forward of the hip, neck rising forward. */
  guitar?: boolean;
  /** family.png props: a bass (a guitar with a long neck), a keyboard held in both hands. */
  bass?: boolean;
  keys?: boolean;
}

/** Leg limb from absolute thigh / shin angles, undoing the knee bend figure() adds from `crouch`. */
const legAbs = (thigh: number, shin: number, crouch: number): Limb => [thigh - crouch * .03, shin - thigh + crouch * .06];

const IDLE: Pose = { lean: 0, crouch: 0, armF: [.45, 1.9], armB: [.25, 2.0], legF: [.25, 0], legB: [-.25, 0] };
const BLOCK: Pose = { lean: -.05, crouch: 8, armF: [1.1, 1.5], armB: [.9, 1.7], legF: [.35, 0], legB: [-.2, 0] };
const HURT: Pose = { lean: -.3, crouch: 4, look: -.15, armF: [-.6, -.4], armB: [-.9, -.3], legF: [.4, 0], legB: [-.3, 0] };
const LYING: Pose = { ...HURT, crouch: 0, legF: [.1, 0], legB: [-.1, 0], lying: true };
const JUMP: Pose = { lean: .05, crouch: 0, armF: [2.4, -.4], armB: [-1.2, -.6], legF: [.9, -1.4], legB: [.3, -1.0] };
const PUNCH_WIND: Pose = { lean: -.08, crouch: 2, armF: [-.4, -1.9], armB: [.9, -1.6], legF: [.3, 0], legB: [-.3, 0] };
const PUNCH_HIT: Pose = { lean: .15, crouch: 2, look: .58, armF: [1.57, 0], armB: [.5, -1.8], legF: [.5, 0], legB: [-.4, 0] };
const KICK_WIND: Pose = { lean: -.1, crouch: 4, armF: [.5, -1.6], armB: [.8, -1.4], legF: [-.5, .8], legB: [0, 0] };
const KICK_HIT: Pose = { lean: -.25, crouch: 0, look: .5, armF: [-.3, -1.2], armB: [1.0, -1.2], legF: [1.5, .2], legB: [-.1, 0] };
const AIR_KICK_WIND: Pose = { ...JUMP, armF: [1.8, -.6], legF: [-.3, -1.2] };
const AIR_KICK_HIT: Pose = { lean: -.15, crouch: 0, armF: [-.8, -.6], armB: [2.2, -.4], legF: [1.2, .5], legB: [.3, -.9] };
const DODGE: Pose = { lean: -.35, crouch: 8, look: -.12, armF: [-.6, -.6], armB: [-.9, -.4], legF: [.9, -.4], legB: [-.7, .2] };
const RUN: Pose[] = [
  { lean: .1, crouch: 8, look: .55, armF: [-.85, -1.15], armB: [.95, 1.15], legF: [.55, -.4], legB: [-.55, .45] },
  { lean: .06, crouch: 2, look: .55, armF: [.6, 1.05], armB: [-.55, -1.05], legF: [-.35, .15], legB: [.85, -1.35] },
  { lean: .1, crouch: 8, look: .55, armF: [.95, 1.15], armB: [-.85, -1.15], legF: [-.55, .45], legB: [.55, -.4] },
  { lean: .06, crouch: 2, look: .55, armF: [-.55, -1.05], armB: [.6, 1.05], legF: [.85, -1.35], legB: [-.35, .15] },
];
const LOCO: Record<string, Pose> = {
  idle: IDLE, run0: RUN[0], run1: RUN[1], run2: RUN[2], run3: RUN[3],
  jump: JUMP, block: BLOCK, dodge: DODGE, hurt: HURT, down: LYING, ko: LYING,
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
function mix(a: Pose, b: Pose, k: number): Pose {
  const limb = (p: Limb, q: Limb): Limb => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
  return {
    lean: lerp(a.lean, b.lean, k), crouch: lerp(a.crouch, b.crouch, k),
    armF: limb(a.armF, b.armF), armB: limb(a.armB, b.armB),
    legF: limb(a.legF, b.legF), legB: limb(a.legB, b.legB), lying: b.lying,
  };
}


const BG = '#1a1528';
const GRID = '#ff36c8';
const OUTLINE = '#151222';
const FOOT = 12;
const GUITAR_BODY = '#3d6fb8';
const GUITAR_NECK = '#c9a26b';
const COLOR = '#3FBFC4';
/** 纺锥 in the colour blocks: gold, about two thirds of her height. */
const SPINDLE = '#d9a441';
const SPINDLE_LEN = 110;

function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.round(Math.max(0, Math.min(255, k >= 1 ? v + (255 - v) * (k - 1) : v * k)));
  return `rgb(${ch(n >> 16 & 255)},${ch(n >> 8 & 255)},${ch(n & 255)})`;
}

interface Mark { x: number; y: number; r: number }

function stroke(x1: number, y1: number, x2: number, y2: number, w: number, c: string): string {
  return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${c}" stroke-width="${w.toFixed(1)}" stroke-linecap="round"/>`;
}

function poly(pts: Pt[], fill: string): string {
  return `<polygon points="${pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}" fill="${fill}"/>`;
}

function figure(pose: Pose, base: string): { svg: string; marks: Mark[] } {
  const d = DIMS[pose.build ?? 'slim'];
  const s = SHEET_SCALE;
  const dark = shade(base, .6);
  const light = shade(base, 1.35);
  const legLen = (d.thigh + d.shin) * s;
  const hip = { x: 0, y: -legLen + pose.crouch * s };
  const torsoH = d.torsoH * s;
  const shoulder = { x: hip.x + Math.sin(pose.lean) * torsoH, y: hip.y - Math.cos(pose.lean) * torsoH };
  const bend = pose.prone ? 0 : pose.crouch * .03;
  const parts: string[] = [];
  const marks: Mark[] = [];
  const limb = (from: Pt, [a1, a2]: Limb, l1: number, l2: number, col: string) => {
    const mid = { x: from.x + Math.sin(a1) * l1, y: from.y + Math.cos(a1) * l1 };
    const end = { x: mid.x + Math.sin(a1 + a2) * l2, y: mid.y + Math.cos(a1 + a2) * l2 };
    const w = d.limb * s;
    parts.push(stroke(from.x, from.y, mid.x, mid.y, w + 4, OUTLINE));
    parts.push(stroke(mid.x, mid.y, end.x, end.y, w + 4, OUTLINE));
    parts.push(stroke(from.x, from.y, mid.x, mid.y, w, col));
    parts.push(stroke(mid.x, mid.y, end.x, end.y, w, col));
    const rad = (w + 4) / 2;
    marks.push({ x: from.x, y: from.y, r: rad }, { x: mid.x, y: mid.y, r: rad }, { x: end.x, y: end.y, r: rad });
  };
  // A drumstick continues out of the hand along the forearm direction.
  const stickIn = (from: Pt, [a1, a2]: Limb) => {
    const u = d.upperArm * s, f = d.foreArm * s;
    const hx = from.x + Math.sin(a1) * u + Math.sin(a1 + a2) * f;
    const hy = from.y + Math.cos(a1) * u + Math.cos(a1 + a2) * f;
    const len = f * 1.5;
    const tx = hx + Math.sin(a1 + a2) * len, ty = hy + Math.cos(a1 + a2) * len;
    parts.push(stroke(hx, hy, tx, ty, 4, OUTLINE));
    marks.push({ x: tx, y: ty, r: 3 });
  };
  limb(hip, [pose.legB[0] + bend, pose.legB[1] - bend * 2], d.thigh * s, d.shin * s, dark);
  limb(shoulder, pose.armB, d.upperArm * s, d.foreArm * s, dark);
  if (pose.stick) stickIn(shoulder, pose.armB);
  const radii = torsoRadii(d.torsoW).map(n => n * s) as [number, number, number];
  const shell = torsoPoints(hip, shoulder, radii, 2);
  parts.push(poly(shell, OUTLINE));
  parts.push(poly(torsoPoints(hip, shoulder, radii, 0), base));
  for (const p of shell) marks.push({ x: p.x, y: p.y, r: 0 });
  const r = d.headR * s;
  const neck = pose.neck ?? pose.lean;
  const cx = shoulder.x + Math.sin(neck) * (r + NECK * s);
  const cy = shoulder.y - Math.cos(neck) * (r + NECK * s);
  parts.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r + 2).toFixed(1)}" fill="${OUTLINE}"/>`);
  parts.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${light}"/>`);
  const gaze = Math.max(-.2, Math.min(.62, pose.look ?? .28 + pose.lean));
  const ex = cx + r * gaze, ey = cy - r * .08, er = Math.max(2.4, r * .42);
  parts.push(`<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="${er.toFixed(1)}" fill="${OUTLINE}"/>`);
  parts.push(`<circle cx="${(ex + er * .35).toFixed(1)}" cy="${(ey - er * .2).toFixed(1)}" r="${(er * .38).toFixed(1)}" fill="${light}"/>`);
  marks.push({ x: cx, y: cy, r: r + 2 });
  if (pose.guitar || pose.bass) {
    // Body just ahead of the hip, neck rising forward past the chest. A bass has the longer neck.
    const gx = hip.x + 14, gy = hip.y - 2;
    const reach = pose.bass ? 1.45 : 1;
    const nx = gx + 74 * reach, ny = gy - 46 * reach;
    parts.push(stroke(gx, gy, nx, ny, 9, OUTLINE));
    parts.push(stroke(gx, gy, nx, ny, 5, GUITAR_NECK));
    parts.push(`<ellipse cx="${gx.toFixed(1)}" cy="${gy.toFixed(1)}" rx="22" ry="17" transform="rotate(-32 ${gx.toFixed(1)} ${gy.toFixed(1)})" fill="${GUITAR_BODY}" stroke="${OUTLINE}" stroke-width="3"/>`);
    marks.push({ x: gx, y: gy, r: 24 }, { x: nx, y: ny, r: 6 });
  }
  limb(hip, [pose.legF[0] + bend, pose.legF[1] - bend * 2], d.thigh * s, d.shin * s, base);
  limb(shoulder, pose.armF, d.upperArm * s, d.foreArm * s, base);
  if (pose.keys) {
    // A keyboard held across both hands: a long bar with white keys, tilted with the front forearm.
    const u = d.upperArm * s, f = d.foreArm * s;
    const [a1, a2] = pose.armF;
    const hx = shoulder.x + Math.sin(a1) * u + Math.sin(a1 + a2) * f;
    const hy = shoulder.y + Math.cos(a1) * u + Math.cos(a1 + a2) * f;
    const ang = Math.atan2(Math.cos(a1 + a2), Math.sin(a1 + a2)) * 180 / Math.PI;
    parts.push(`<g transform="translate(${hx.toFixed(1)},${hy.toFixed(1)}) rotate(${ang.toFixed(1)})"><rect x="-44" y="-9" width="80" height="18" fill="#2a2440" stroke="${OUTLINE}" stroke-width="3"/><rect x="-40" y="-3" width="72" height="9" fill="#f4f0ff"/></g>`);
    const cs = Math.cos(ang * Math.PI / 180), sn = Math.sin(ang * Math.PI / 180);
    for (const [px, py] of [[-44, -9], [36, -9], [-44, 9], [36, 9]]) marks.push({ x: hx + px * cs - py * sn, y: hy + px * sn + py * cs, r: 2 });
  }
  if (pose.stick) stickIn(shoulder, pose.armF);
  if (pose.sp !== undefined) {
    // 纺锥: the staff through the front hand, the spinning wheel on the back end, the spindle head on the front end.
    const u = d.upperArm * s, f = d.foreArm * s;
    const [a1, a2] = pose.armF;
    const hx = shoulder.x + Math.sin(a1) * u + Math.sin(a1 + a2) * f;
    const hy = shoulder.y + Math.cos(a1) * u + Math.cos(a1 + a2) * f;
    const cs = Math.cos(pose.sp), sn = Math.sin(pose.sp);
    const L = SPINDLE_LEN;
    const bx = hx - cs * L * .42, by = hy - sn * L * .42;
    const fx = hx + cs * L * .58, fy = hy + sn * L * .58;
    parts.push(stroke(bx, by, fx, fy, 7, OUTLINE), stroke(bx, by, fx, fy, 3.5, SPINDLE));
    parts.push(`<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="12" fill="none" stroke="${OUTLINE}" stroke-width="5"/>`);
    parts.push(`<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="12" fill="none" stroke="${SPINDLE}" stroke-width="2.5"/>`);
    const ang = pose.sp * 180 / Math.PI;
    parts.push(`<g transform="translate(${fx.toFixed(1)},${fy.toFixed(1)}) rotate(${ang.toFixed(1)})"><rect x="-14" y="-7" width="20" height="14" fill="${SPINDLE}" stroke="${OUTLINE}" stroke-width="2.5"/><polygon points="6,-4 22,-12 16,0 22,12 6,4" fill="#ffffff" stroke="${OUTLINE}" stroke-width="2"/></g>`);
    marks.push({ x: bx, y: by, r: 14 }, { x: fx + cs * 22, y: fy + sn * 22, r: 4 });
  }
  const ox = pose.ox ?? 0;
  const origin = pose.lying
    ? `translate(${CELL - 16},${CELL / 2}) rotate(-90) scale(0.78)`
    : `translate(${CELL / 2 + ox},${CELL - FOOT + (pose.oy ?? 0)})`;
  return { svg: `<g transform="${origin}">${parts.join('')}</g>`, marks };
}

function cellPoint(pose: Pose, m: Mark): { x: number; y: number; r: number } {
  if (!pose.lying) return { x: CELL / 2 + (pose.ox ?? 0) + m.x, y: CELL - FOOT + (pose.oy ?? 0) + m.y, r: m.r };
  const sx = m.x * 0.78, sy = m.y * 0.78;
  return { x: CELL - 16 + sy, y: CELL / 2 - sx, r: m.r * 0.78 };
}

function cell(label: string, pose: Pose | null, col: number, row: number, base: string): string {
  const clip = `c${row}${col}`;
  const drawn = pose ? figure(pose, base) : null;
  if (drawn && pose) {
    for (const m of drawn.marks) {
      const p = cellPoint(pose, m);
      const over = Math.max(-p.x + p.r, p.x + p.r - CELL, -p.y + p.r, p.y + p.r - CELL);
      if (over > 1) throw new Error(`${label} leaves the cell by ${over.toFixed(1)}px at ${p.x.toFixed(0)},${p.y.toFixed(0)}`);
    }
  }
  const text = label ? `<text x="4" y="13" fill="${GRID}" font-size="10" font-family="monospace">${label}</text>` : '';
  return `<g transform="translate(${col * CELL},${row * CELL})"><clipPath id="${clip}"><rect width="${CELL}" height="${CELL}"/></clipPath><g clip-path="url(#${clip})"><rect width="${CELL}" height="${CELL}" fill="${BG}"/>${drawn?.svg ?? ''}</g><rect width="${CELL}" height="${CELL}" fill="none" stroke="${GRID}" stroke-width="1"/>${text}</g>`;
}

function sheet(cols: number, rows: number, poseAt: (c: number, r: number) => Pose | null, labelAt: (c: number, r: number) => string, base = COLOR): string {
  const cells: string[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) cells.push(cell(labelAt(c, r), poseAt(c, r), c, r, base));
  }
  const w = cols * CELL, h = rows * CELL;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${cells.join('')}</svg>\n`;
}



/* ---- U 幻梦的纠缠 ---- */
const PULL: Pose = { lean: -.1, crouch: 4, look: .35, armF: [-.2, .9], armB: [.4, .6], legF: [.35, 0], legB: [-.3, 0], sp: 2.4 };
const FLING: Pose = { lean: .18, crouch: 8, look: .55, armF: [1.62, .05], armB: [-.5, -.6], legF: [.55, 0], legB: [-.45, 0], sp: -.1, ox: -30 };
const SMUG: Pose = { lean: -.06, crouch: 0, look: .45, neck: -.2, armF: [2.6, 2.3], armB: [.25, .4], legF: [.25, 0], legB: [-.25, 0], sp: -2.75 };
/* ---- I 美梦的邀请 ---- */
const INHALE: Pose = { lean: -.15, crouch: 2, look: .4, neck: -.25, armF: [2.2, 1.9], armB: [.2, .2], legF: [.3, 0], legB: [-.3, 0] };
const BLOW: Pose = { lean: .14, crouch: 6, look: .5, neck: .1, armF: [1.75, .55], armB: [.2, .3], legF: [.45, 0], legB: [-.4, 0] };
const BEHIND: Pose = { lean: .02, crouch: 0, look: .5, armF: [1.0, 1.2], armB: [.8, 1.3], legF: [.25, 0], legB: [-.25, 0], sp: -.2, ox: -12 };
/* ---- O 卡尔顿大合围 ---- */
const SNAP_READY: Pose = { lean: -.04, crouch: 2, look: .4, armF: [2.3, 1.6], armB: [.3, .4], legF: [.3, 0], legB: [-.25, 0] };
const SNAP: Pose = { lean: .1, crouch: 4, look: .55, armF: [2.0, -.3], armB: [.4, .5], legF: [.4, 0], legB: [-.35, 0] };
const HIP: Pose = { lean: -.04, crouch: 0, look: .45, armF: [.75, .2], armB: [.3, .4], legF: [.28, 0], legB: [-.28, 0], sp: -1.45 };
/* ---- L 安眠护送 ---- */
const POINT_UP: Pose = { lean: -.08, crouch: 0, look: .5, neck: -.25, armF: [3.0, .05], armB: [.35, .5], legF: [.3, 0], legB: [-.25, 0] };
const HOP: Pose = { lean: .1, crouch: 0, look: .5, armF: [2.4, -.4], armB: [-1.0, -.6], legF: [1.1, -1.6], legB: [.5, -1.4], oy: -36 };
const HANDS_HIPS: Pose = { lean: -.05, crouch: 0, look: .5, neck: -.15, armF: [.5, -1.5], armB: [-.5, 1.5], legF: [.3, 0], legB: [-.3, 0] };

const SPECIAL: Pose[][] = [
  [PULL, FLING, SMUG],
  [INHALE, BLOW, BEHIND],
  [SNAP_READY, SNAP, HIP],
  [POINT_UP, HOP, HANDS_HIPS],
];

/* ---- ride.png: her on the 安眠伴随兽, side view facing right, 512 cells, paws on a foot line 24 px over the floor ---- */
const RIDE_CELL = 512;
const RIDE_FOOT = 24;
/** One cell: a long-haired dog body (white block, blue tail), her seated on its back. `gait` swings the legs; `ram`
 *  lowers the head; `brake` sits the hind legs down and leans back. */
function rideCell(col: number, row: number, gait: number, ram = false, brake = false, label = ''): string {
  const ox = col * RIDE_CELL, oy = row * RIDE_CELL, base = RIDE_CELL - RIDE_FOOT;
  const parts: string[] = [];
  const dogBody = '#f4f4f8', dogDark = '#c9cbd6', tail = '#6aa8ff';
  const cx = 256, bodyY = base - 150 + (brake ? 16 : 0);
  const leg = (x: number, swing: number, back: boolean) => {
    const top = bodyY + 40;
    const kx = x + Math.sin(swing) * 26, ky = base - 40;
    const fx = x + Math.sin(swing) * 46, fy = base;
    const c = back ? dogDark : dogBody;
    parts.push(stroke(x, top, kx, ky, 34, OUTLINE), stroke(kx, ky, fx, fy, 30, OUTLINE));
    parts.push(stroke(x, top, kx, ky, 28, c), stroke(kx, ky, fx, fy, 24, c));
  };
  const g = gait * Math.PI / 2;
  leg(cx - 110, brake ? -.8 : Math.sin(g + Math.PI) * .7, true);
  leg(cx + 90, brake ? .6 : Math.sin(g) * .7, true);
  parts.push(`<path d="M ${cx - 150} ${bodyY - 10} Q ${cx - 230} ${bodyY - 70 - gait * 6} ${cx - 250} ${bodyY - 10} Q ${cx - 220} ${bodyY + 30} ${cx - 150} ${bodyY + 20} Z" fill="${tail}" stroke="${OUTLINE}" stroke-width="3"/>`);
  parts.push(`<ellipse cx="${cx}" cy="${bodyY}" rx="165" ry="74" fill="${dogBody}" stroke="${OUTLINE}" stroke-width="3" transform="rotate(${brake ? -6 : 0} ${cx} ${bodyY})"/>`);
  const hx = cx + 165, hy = bodyY - (ram ? 10 : 60);
  parts.push(`<circle cx="${hx}" cy="${hy}" r="58" fill="${dogBody}" stroke="${OUTLINE}" stroke-width="3"/>`);
  parts.push(`<ellipse cx="${hx + 52}" cy="${hy + 14}" rx="30" ry="20" fill="${dogBody}" stroke="${OUTLINE}" stroke-width="3"/>`);
  parts.push(`<polygon points="${hx - 34},${hy - 40} ${hx - 52},${hy - 92} ${hx - 6},${hy - 56}" fill="${dogBody}" stroke="${OUTLINE}" stroke-width="3"/>`);
  parts.push(`<circle cx="${hx + 16}" cy="${hy - 10}" r="7" fill="#b9e05a"/>`);
  leg(cx - 90, brake ? -.6 : Math.sin(g) * .7, false);
  leg(cx + 110, brake ? .9 : Math.sin(g + Math.PI) * .7, false);
  // Her, seated: torso up from the back, one leg down the flank, the front arm pointing ahead.
  const sx = cx + 10, sy = bodyY - 62;
  const rider = '#3FBFC4';
  parts.push(stroke(sx, sy, sx + 10, sy + 70, 20, OUTLINE), stroke(sx, sy, sx + 10, sy + 70, 14, shade(rider, .6)));
  parts.push(`<ellipse cx="${sx}" cy="${sy - 50}" rx="26" ry="50" fill="${rider}" stroke="${OUTLINE}" stroke-width="3" transform="rotate(${brake ? -14 : 8} ${sx} ${sy})"/>`);
  parts.push(`<circle cx="${sx + 6}" cy="${sy - 122}" r="30" fill="${shade(rider, 1.35)}" stroke="${OUTLINE}" stroke-width="3"/>`);
  parts.push(stroke(sx + 8, sy - 80, sx + 70, sy - (brake ? 70 : 100), 14, OUTLINE), stroke(sx + 8, sy - 80, sx + 70, sy - (brake ? 70 : 100), 9, rider));
  // Transparent, no grid or label: the game draws this placeholder as it is until the art arrives.
  void label;
  return `<g transform="translate(${ox},${oy})"><g transform="translate(256 ${base}) scale(.86) translate(-256 ${-base})">${parts.join('')}</g></g>`;
}
function rideSheet(): string {
  const cells = [
    rideCell(0, 0, 0, false, false, 'start'), rideCell(1, 0, 1, false, false, 'run1'), rideCell(2, 0, 2, false, false, 'run2'),
    rideCell(0, 1, 3, false, false, 'run3'), rideCell(1, 1, 1, true, false, 'ram'), rideCell(2, 1, 0, false, true, 'brake'),
  ];
  const w = 3 * RIDE_CELL, h = 2 * RIDE_CELL;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${cells.join('')}</svg>\n`;
}
/* ---- karlton.png: a white sheet ghost with two pointed ears; 256 cells, floating and pouncing ---- */
function karltonCell(col: number, pounce: boolean): string {
  const ox = col * CELL, m = CELL / 2, s = pounce ? 150 : 130;
  const d = `M ${m - s * .5} ${m + s * .45} Q ${m - s * .62} ${m - s * .15} ${m - s * .38} ${m - s * .4} L ${m - s * .32} ${m - s * .78} L ${m - s * .12} ${m - s * .48} Q ${m + s * .05} ${m - s * .56} ${m + s * .18} ${m - s * .5} L ${m + s * .38} ${m - s * .8} L ${m + s * .44} ${m - s * .36} Q ${m + s * .62} ${m - s * .1} ${m + s * .5} ${m + s * .45} Q ${m + s * .25} ${m + s * .6} ${m} ${m + s * .45} Q ${m - s * .25} ${m + s * .6} ${m - s * .5} ${m + s * .45} Z`;
  return `<g transform="translate(${ox},0)"><path d="${d}" fill="#ffffff" stroke="${OUTLINE}" stroke-width="3"/><circle cx="${m + s * .08}" cy="${m - s * .08}" r="${s * .05}" fill="${OUTLINE}"/><circle cx="${m + s * .3}" cy="${m - s * .08}" r="${s * .05}" fill="${OUTLINE}"/></g>`;
}
function karltonSheet(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CELL * 2}" height="${CELL}" viewBox="0 0 ${CELL * 2} ${CELL}">${karltonCell(0, false)}${karltonCell(1, true)}</svg>\n`;
}

/* ---- 纺锥 in the common cells: J a thrust of the spindle head, K an overhead swing down ---- */
const HOLD_SP = -.35;
const THRUST_WIND: Pose = { lean: -.08, crouch: 4, look: .45, armF: [.9, 1.6], armB: [.6, 1.4], legF: [.35, 0], legB: [-.3, 0], sp: -.05 };
const THRUST_HIT: Pose = { lean: .14, crouch: 6, look: .58, armF: [1.5, .15], armB: [1.3, .35], legF: [.55, 0], legB: [-.45, 0], sp: 0, ox: -34 };
const SWING_WIND: Pose = { lean: -.15, crouch: 8, look: .4, armF: [2.5, .7], armB: [2.3, .8], legF: [.4, 0], legB: [-.35, 0], sp: -2.75, ox: 18 };
const SWING_HIT: Pose = { lean: .28, crouch: 12, look: .45, armF: [1.2, .25], armB: [1.0, .4], legF: [.6, 0], legB: [-.5, 0], sp: .55, ox: -22 };
const AIR_THRUST_WIND: Pose = { ...JUMP, armF: [.9, 1.6], armB: [.6, 1.4], sp: -.05 };
const AIR_THRUST_HIT: Pose = { ...JUMP, armF: [1.5, .15], armB: [1.3, .35], sp: 0, ox: -34 };
const AIR_SWING_WIND: Pose = { ...JUMP, armF: [2.5, .7], armB: [2.3, .8], sp: -2.75, ox: 18 };
const AIR_SWING_HIT: Pose = { ...JUMP, lean: .2, armF: [1.2, .25], armB: [1.0, .4], sp: .7, ox: -22 };
function commonPose(label: string): Pose | null {
  if (!label) return null;
  if (label in LOCO) {
    const p = LOCO[label];
    // Down and KO: the spindle has fallen out of her hands. Block: held upright across the front.
    if (p.lying) return p;
    return { ...p, sp: label === 'block' ? -1.35 : label === 'hurt' ? -1.0 : label.startsWith('run') ? -.8 : HOLD_SP };
  }
  const [name, phase] = label.split('-');
  const air = name.startsWith('air');
  const heavy = name.endsWith('Heavy') || name === 'heavy';
  const wind = heavy ? (air ? AIR_SWING_WIND : SWING_WIND) : (air ? AIR_THRUST_WIND : THRUST_WIND);
  const hit = heavy ? (air ? AIR_SWING_HIT : SWING_HIT) : (air ? AIR_THRUST_HIT : THRUST_HIT);
  const rest = air ? JUMP : IDLE;
  return phase === 'windup' ? wind : phase === 'active' ? hit : { ...mix(hit, rest, .55), sp: (hit.sp ?? 0) * .45 + HOLD_SP * .55, ox: (hit.ox ?? 0) * .6 };
}

const mode = process.argv[2];
const out = process.argv[3];
if ((mode === '--svg' || mode === '--png') && out) {
  mkdirSync(out, { recursive: true });
  const sheets = [
    { name: 'common', width: COMMON_COLS * CELL, svg: sheet(COMMON_COLS, COMMON_ROWS, (c, r) => commonPose(COMMON_LABELS[r][c]), (c, r) => COMMON_LABELS[r][c]) },
    { name: 'special', width: SPECIAL_COLS * CELL, svg: sheet(SPECIAL_COLS, SPECIAL_ROWS, (c, r) => SPECIAL[c][r], (c, r) => 'UIOL'[c] + '-' + ['wind', 'hit', 'back'][r]) },
    { name: 'ride', width: 3 * CELL, svg: rideSheet() },
    { name: 'karlton', width: 2 * CELL, svg: karltonSheet() },
  ];
  const ext = mode.slice(2);
  const paths = sheets.map(({ name }) => join(out, `${name}.${ext}`));
  if (mode === '--png') assertAllWritable(paths);
  for (const [i, { svg, width }] of sheets.entries()) {
    const body = mode === '--png' ? stampPlaceholder(await sharp(Buffer.from(svg)).resize({ width }).png().toBuffer()) : svg;
    writeFileSync(paths[i], body);
  }
  console.log(`wrote morpheus ${ext} sheets to ${out}`);
} else {
  console.error('usage: morpheus-sheet.ts --svg|--png <dir>');
  process.exitCode = 1;
}
