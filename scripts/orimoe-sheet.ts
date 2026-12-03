import { join } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
import { CELL, COMMON_COLS, COMMON_LABELS, COMMON_ROWS, SPECIAL_COLS, SPECIAL_ROWS } from '../src/render/clips.ts';
import { DIMS, NECK, SHEET_SCALE, torsoPoints, torsoRadii, type Pt } from '../src/render/proportions.ts';

/* Colour-block 织萌 (orimoe). Do not import write-sheets.ts.
   Special columns: U 经线·天降 (one hand raised straight overhead, the other open low / the raised arm swept down to
   point at the floor ahead / settled, both hands open low), I 纬线·横贯 (the front arm drawn across the chest to the
   far shoulder / swept out flat and low across the front, palm down / settling), O 收线 (the hand drawn back by the
   shoulder / thrust straight forward, fingers out / the elbow yanked back hard, leaning back, pulling), L 万象停织
   (arms beginning to open and rise / both arms spread wide and high, chin up, weaving / hands lowered and lightly
   joined in front).
   悬浮 (view.hover): like 香农栞 she never stands. Every cell but down / ko floats — toes pointed down, one knee bent,
   legs together — and is dropped so the lowest toe sits on the foot line; the game lifts the body in code (hover.ts).
   Down and ko lie on the floor. Walking is a glide. J flicks a thread off the fingertips (the arm straight out), K is
   a hand slash (the hand raised by the far shoulder, then cut down across the front).
   Every cell is empty-handed. The slim build.
   Colour blocks only: hair, clothes and shoes belong to the img2img prompt.
   `--svg <dir>` writes the colour-block SVGs for reference. */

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
  /** Body build: 织萌 is the slim one. */
  build?: 'slim' | 'tall';
  /** 悬浮: the figure is dropped so its lowest ankle sits on the foot line (the legs carry no weight). */
  hover?: boolean;
}

/** Leg limb from absolute thigh / shin angles, undoing the knee bend figure() adds from `crouch`. */
const legAbs = (thigh: number, shin: number, crouch: number): Limb => [thigh - crouch * .03, shin - thigh + crouch * .06];

/* 悬浮 legs: [thigh, knee] like every limb here. The front knee comes forward and the shin hangs back with the toes
   pointed down; the back leg hangs almost straight and is the lowest point. */
const FLOAT_LEGS = { legF: [.35, -.85] as Limb, legB: [.04, -.2] as Limb };
const TUCK_LEGS = { legF: [.7, -1.25] as Limb, legB: [.25, -.7] as Limb };
const float = (p: Omit<Pose, 'legF' | 'legB'> & Partial<Pick<Pose, 'legF' | 'legB'>>): Pose =>
  ({ ...FLOAT_LEGS, ...p, crouch: 0, hover: true });

/** Floating at rest, as in the reference: arms opened low to both sides, palms open, chin level. */
const IDLE: Pose = float({ lean: .03, crouch: 0, look: .3, armF: [.75, .2], armB: [-.6, -.15] });
/** A warding hand raised forward, the other at the chest; the knees draw up a little. */
const BLOCK: Pose = float({ lean: -.08, crouch: 0, look: .4, armF: [1.35, .9], armB: [.9, 1.6], legF: [.45, -.95], legB: [.15, -.35] });
const HURT: Pose = float({ lean: -.3, crouch: 0, look: -.15, armF: [-.6, -.4], armB: [-.9, -.3], legF: [.5, -.35], legB: [.25, -.2] });
/** Down and ko are the only grounded cells: the fall is where the divinity breaks. */
const LYING: Pose = { lean: -.3, crouch: 0, look: -.15, armF: [-.6, -.4], armB: [-.9, -.3], legF: [.1, 0], legB: [-.1, 0], lying: true };
/** Rising higher: knees drawn up, arms lifted wide. */
const JUMP: Pose = float({ lean: -.05, crouch: 0, look: .35, armF: [1.9, .2], armB: [-1.6, -.2], ...TUCK_LEGS });
/** J 牵丝: the hand drawn back by the shoulder, then the arm flicked straight out, fingers open. */
const PUNCH_WIND: Pose = float({ lean: -.05, crouch: 0, look: .45, armF: [.35, 2.2], armB: [-.5, -.2] });
const PUNCH_HIT: Pose = float({ lean: .12, crouch: 0, look: .58, armF: [1.57, 0], armB: [-.75, -.2] });
/** K 经纬: the hand raised high by the far shoulder, then cut down and across the front. */
const KICK_WIND: Pose = float({ lean: -.06, crouch: 0, look: .45, armF: [2.7, .5], armB: [-.6, -.2] });
const KICK_HIT: Pose = float({ lean: .14, crouch: 0, look: .55, armF: [1.05, .1], armB: [-.9, -.2] });
const AIR_KICK_WIND: Pose = { ...JUMP, armF: [2.7, .5] };
const AIR_KICK_HIT: Pose = { ...JUMP, armF: [1.05, .1], armB: [-.9, -.2] };
/** Drifting back: the body tips away, the legs and the front arm trail forward. */
const DODGE: Pose = float({ lean: -.35, crouch: 0, look: -.1, armF: [.9, .3], armB: [-.5, -.2], legF: [.6, -.6], legB: [.35, -.35] });
/** The walk is a glide: leaning into it, legs together and trailing, arms opened back; the four cells only sway. */
const glide = (k: number): Pose => float({
  lean: .2, crouch: 0, look: .5,
  armF: [-.2 + .1 * k, -.1], armB: [-.6 - .1 * k, -.12],
  legF: [.1 - .08 * k, -.6 + .1 * k], legB: [-.15 + .05 * k, -.35],
});
const RUN: Pose[] = [glide(0), glide(.5), glide(1), glide(.5)];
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
    legF: limb(a.legF, b.legF), legB: limb(a.legB, b.legB), lying: b.lying, hover: b.hover,
  };
}


const BG = '#1a1528';
const GRID = '#ff36c8';
const OUTLINE = '#151222';
const FOOT = 12;
const COLOR = '#F7A8C8';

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
  limb(hip, [pose.legF[0] + bend, pose.legF[1] - bend * 2], d.thigh * s, d.shin * s, base);
  limb(shoulder, pose.armF, d.upperArm * s, d.foreArm * s, base);
  if (pose.stick) stickIn(shoulder, pose.armF);
  // 悬浮: drop the figure until the lower ankle touches the foot line.
  if (pose.hover && !pose.lying) {
    const ankle = ([a1, a2]: Limb) => hip.y + Math.cos(a1 + bend) * d.thigh * s + Math.cos(a1 + bend + a2 - bend * 2) * d.shin * s;
    const drop = -Math.max(ankle(pose.legF), ankle(pose.legB));
    if (drop > .5) {
      for (const m of marks) m.y += drop;
      parts.unshift(`<g transform="translate(0,${drop.toFixed(1)})">`);
      parts.push('</g>');
    }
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



/* ---- U 经线·天降 ---- */
const WARP_UP: Pose = float({ lean: -.04, crouch: 0, look: .5, neck: -.25, armF: [3.0, .05], armB: [-.55, -.15] });
const WARP_DOWN: Pose = float({ lean: .16, crouch: 0, look: .62, neck: .25, armF: [1.0, .1], armB: [-.7, -.2] });
const OPEN_LOW: Pose = float({ lean: .02, crouch: 0, look: .3, armF: [.7, .2], armB: [-.6, -.15] });
/* ---- I 纬线·横贯 ---- */
const WEFT_ACROSS: Pose = float({ lean: -.05, crouch: 0, look: .45, armF: [.9, 2.3], armB: [-.5, -.2] });
const WEFT_SWEEP: Pose = float({ lean: .12, crouch: 0, look: .55, armF: [1.3, 0], armB: [-1.2, -.1] });
/* ---- O 收线 ---- */
const REEL_BACK: Pose = float({ lean: -.08, crouch: 0, look: .45, armF: [.2, 2.4], armB: [-.5, -.2] });
const REEL_OUT: Pose = float({ lean: .14, crouch: 0, look: .6, armF: [1.62, 0], armB: [-.8, -.2] });
const REEL_YANK: Pose = float({ lean: -.22, crouch: 0, look: .45, armF: [.4, 1.9], armB: [-1.0, -.3] });
/* ---- L 万象停织 ---- */
const WEAVE_OPEN: Pose = float({ lean: 0, crouch: 0, look: .4, armF: [1.3, .4], armB: [-1.3, -.4] });
const WEAVE_WIDE: Pose = float({ lean: -.06, crouch: 0, look: .4, neck: -.35, armF: [2.3, .1], armB: [-2.3, -.1], ...TUCK_LEGS });
const WEAVE_REST: Pose = float({ lean: .03, crouch: 0, look: .25, neck: .2, armF: [.45, 1.1], armB: [.35, 1.2] });

const SPECIAL: Pose[][] = [
  [WARP_UP, WARP_DOWN, OPEN_LOW],
  [WEFT_ACROSS, WEFT_SWEEP, mix(WEFT_SWEEP, IDLE, .55)],
  [REEL_BACK, REEL_OUT, REEL_YANK],
  [WEAVE_OPEN, WEAVE_WIDE, WEAVE_REST],
];

function commonPose(label: string): Pose | null {
  if (!label) return null;
  if (label in LOCO) return LOCO[label];
  const [name, phase] = label.split('-');
  const air = name.startsWith('air');
  const heavy = name.endsWith('Heavy') || name === 'heavy';
  const wind = heavy ? (air ? AIR_KICK_WIND : KICK_WIND) : (air ? JUMP : PUNCH_WIND);
  const hit = heavy ? (air ? AIR_KICK_HIT : KICK_HIT) : PUNCH_HIT;
  const rest = air ? JUMP : IDLE;
  return phase === 'windup' ? wind : phase === 'active' ? hit : mix(hit, rest, .55);
}

const svgAt = process.argv.indexOf('--svg');
if (svgAt >= 0) {
  const out = process.argv[svgAt + 1];
  mkdirSync(out, { recursive: true });
  const common = sheet(COMMON_COLS, COMMON_ROWS, (c, r) => commonPose(COMMON_LABELS[r][c]), (c, r) => COMMON_LABELS[r][c]);
  const special = sheet(SPECIAL_COLS, SPECIAL_ROWS, (c, r) => SPECIAL[c][r], (c, r) => 'UIOL'[c] + '-' + ['wind', 'hit', 'back'][r]);
  writeFileSync(join(out, 'common.svg'), common);
  writeFileSync(join(out, 'special.svg'), special);
  console.log('wrote orimoe svgs to ' + out);
} else {
  console.log('usage: orimoe-sheet.ts --svg <dir>');
}
