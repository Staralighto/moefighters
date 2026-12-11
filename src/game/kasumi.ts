import type { Skill } from '../data/types.ts';
import { isInvulnerable, type Attack, type Fighter } from './fighter.ts';
import type { FightGame, Projectile } from './game.ts';
import { FLOOR, X_MAX, X_MIN, clamp } from './constants.ts';
import { hit } from './combat.ts';
import { addMod, type Mod } from './mods.ts';
import { SCRIPTS, STEP_WATCHERS } from './scripts.ts';
import {
  KASUMI_BEATS, KASUMI_SLANT, KASUMI_STICKER_LIFE, KASUMI_STICKER_MAX, KASUMI_STICKER_PER_CAST, KASUMI_TAG_LIFE,
  KASUMI_WISH_FALL, KASUMI_WISH_TOP, kasumiStar,
} from '../render/clips.ts';

/* 户山香澄（萌娘百科）— Poppin'Party 的吉他主唱。小时候在星空下听见「星之鼓动」，从此追寻闪闪发光、心动不已的
   东西；放学路上跟着一路的星星贴纸走进流星堂的仓库，遇见 Random Star 和有咲，才有了后来的 Poppin'Party。
   Her four specials keep their fx names (the cells in render/clips.ts and the CPU read them) and share one resource:
     star   U 小星星      the diagonal star rain; a star that misses sticks to the floor as a 星星贴纸 (at most
                          KASUMI_STICKER_PER_CAST per cast, KASUMI_STICKER_MAX on the floor, oldest first)
     poppa  I PoPiPa！    the round formation pulls in the stickers near her; each one lights a point of the
                          five-colour circle and adds POPPA_BONUS to the strike
     hug    O 贴贴        six nuzzles; the last one slaps a sticker on their head ('starmark', KASUMI_TAG_LIFE)
     wish   L 星之鼓动    every sticker, the head one too, rises into a constellation; each becomes a lead star
                          that falls ahead of the giant one. With a head sticker the landing follows them
                          through the prayer.
   A sticker on the floor is torn off by any foe who stands on it. Stickers are mods on her (deterministic); the
   effects only show them (render/kasumiFx.ts). */

const ID = 'kasumi';
/** A foe this close to a sticker, feet on the floor, tears it off. A just-landed sticker shows its slap first. */
const TEAR_REACH = 26;
const TEAR_GRACE = .15;
/** A star landing this close to a live sticker renews it. */
const STACK_REACH = 24;
/** U: stars and their lane — the same lane as before the reset. */
const STAR_SPACING = 56;
const STAR_VX = 340, STAR_VY = 520;
/** I: stickers inside this of her are pulled in, POPPA_BONUS each, at most five. */
const POPPA_REACH = 360;
const POPPA_BONUS = 10;
const POPPA_POINTS = 5;
/** L: the burst radius; lead stars land LEAD_FIRST + i * LEAD_GAP after the emit, each LEAD_DAMAGE. */
const WISH_RADIUS = 190;
const LEAD_FIRST = .16;
const LEAD_GAP = .09;
const LEAD_DAMAGE = 12;
const LEAD_MAX = KASUMI_STICKER_MAX + 1;
const LAND_Y = FLOOR - 70;
/** The landing freeze (定格) and how long the crater and the pieces last. */
const IMPACT_HOLD = .12;
const BURST_LIFE = 1.6;

function headOf(f: Fighter): number {
  const v = f.data.view;
  return v.kind === 'sprite' ? v.height : 181;
}

/* ---- 星星贴纸 ---- */

export function stickersOf(f: Fighter): Mod[] {
  return f.mods.filter(m => m.kind === 'sticker' && m.left > 0);
}
export function markOn(o: Fighter, from?: Fighter): Mod | undefined {
  return o.mods.find(m => m.kind === 'starmark' && m.left > 0 && (from == null || m.from === from.id));
}
function stickerFx(g: FightGame, f: Fighter, m: Mod) {
  return g.effects.find(e => e.type === 'kasumi-sticker' && e.fighter === f.id && e.n === m.acc);
}
function placeSticker(g: FightGame, f: Fighter, x: number): void {
  const live = stickersOf(f);
  // A star landing on a sticker already there renews it rather than stacking a second one under it.
  const same = live.find(m => Math.abs((m.v ?? 0) - x) < STACK_REACH);
  if (same) {
    same.left = KASUMI_STICKER_LIFE;
    const e = stickerFx(g, f, same);
    if (e) { e.life = e.max = KASUMI_STICKER_LIFE; }
    return;
  }
  if (live.length >= KASUMI_STICKER_MAX) {
    const old = live.reduce((a, b) => (b.left < a.left ? b : a));
    dropSticker(g, f, old, false);
  }
  // acc is the sticker's serial: one past the newest live one. Only the effect pairing reads it.
  const n = live.reduce((v, m) => Math.max(v, m.acc ?? 0), 0) + 1;
  const sx = clamp(x, X_MIN, X_MAX);
  addMod(f, 'sticker', KASUMI_STICKER_LIFE, { tag: 'k' + n, v: sx, acc: n });
  g.effect('kasumi-sticker', sx, FLOOR, f.data.color, KASUMI_STICKER_LIFE, { fighter: f.id, n, age: 0 });
}
/** Off the floor: torn (a pop of paper) or quietly spent by a move that already drew it away. */
function dropSticker(g: FightGame, f: Fighter, m: Mod, torn: boolean): void {
  m.left = 0;
  const e = stickerFx(g, f, m);
  if (e) { e.fighter = -1; e.life = torn ? 0 : Math.min(e.life, .2); }
  if (torn) g.effect('kasumi-tear', m.v ?? 0, FLOOR, f.data.color, .45, { n: m.acc });
}

STEP_WATCHERS.push((g, f) => {
  // The head sticker rides whoever wears it, whoever stuck it there.
  const mark = markOn(f);
  const tag = g.effects.find(e => e.type === 'kasumi-tag' && e.follow === f.id);
  if (mark && f.hp > 0) {
    if (tag) tag.life = Math.max(tag.life, Math.min(mark.left, tag.max));
    else g.effect('kasumi-tag', f.x, f.y - headOf(f) - 4, '#FF5522', KASUMI_TAG_LIFE, { follow: f.id, ox: 0, oy: -headOf(f) - 4, age: 0 });
  } else if (tag) {
    tag.follow = undefined;
    tag.life = Math.min(tag.life, .2);
  }

  if (f.data.id !== ID) return;
  for (const m of stickersOf(f)) {
    const e = stickerFx(g, f, m);
    if (e) e.life = Math.max(e.life, m.left);
    else g.effect('kasumi-sticker', m.v ?? 0, FLOOR, f.data.color, m.left, { fighter: f.id, n: m.acc, age: 1 });
    if (KASUMI_STICKER_LIFE - m.left < TEAR_GRACE) continue;
    for (const o of g.fighters) {
      if (!g.isEnemy(f, o) || o.hp <= 0 || o.echo || o.y < FLOOR - 4) continue;
      if (Math.abs(o.x - (m.v ?? 0)) > TEAR_REACH) continue;
      dropSticker(g, f, m, true);
      break;
    }
  }
  // A sticker whose mod has gone (time) lets its picture fade.
  for (const e of g.effects) {
    if (e.type !== 'kasumi-sticker' || e.fighter !== f.id) continue;
    if (!f.mods.some(m => m.kind === 'sticker' && m.left > 0 && m.acc === e.n)) { e.fighter = -1; e.life = Math.min(e.life, .25); }
  }
});

/* ---- U 小星星 ---- */

function volley_star(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  const volley = a.burst || s.count || 1;
  // The stars pour in from the upper left and fall down-right into the lane — each spawn is backed off up-left by
  // its own flight drift so the landing spots cover the lane, two staggered sweeps near to far.
  while (a.shots < volley && a.t >= s.start + a.shots * (s.interval ?? .12)) {
    const i = a.shots;
    const land = 70 + (i % 5) * STAR_SPACING + (i >= 5 ? STAR_SPACING / 2 : 0);
    const rise = 250 + (i % 3) * 55;
    g.projectiles.push({
      owner: f.id,
      x: clamp(f.x + f.facing * (land - (STAR_VX / STAR_VY) * rise), X_MIN - 80, X_MAX + 80),
      y: FLOOR - rise,
      vx: f.facing * STAR_VX,
      vy: STAR_VY,
      life: s.life ?? 1.2,
      skill: s, color: f.data.color, radius: 11, size: s.size ?? 46, fx: 'star',
      attack: a, hit: new Set(), trail: [], age: 0,
    });
    a.shots++;
  }
}
SCRIPTS['star'] = {
  volley: volley_star,
  after(g, p) {
    // A star that reaches the floor without finding anyone sticks there (a.mode counts this cast's stickers).
    if (p.life <= 0 || p.y < FLOOR - 6) return false;
    const a = p.attack;
    const f = g.fighterById(p.owner);
    if (!f || f.hp <= 0 || (a.mode ?? 0) >= KASUMI_STICKER_PER_CAST) return false;
    if (p.x < X_MIN || p.x > X_MAX) return false;
    a.mode = (a.mode ?? 0) + 1;
    placeSticker(g, f, p.x);
    return false;
  },
};

/* ---- I PoPiPa！ ---- */

/** Point i of the five-point circle round her feet (the effect draws the same ellipse). */
export function poppaPoint(x: number, i: number): { x: number; y: number } {
  const ang = -Math.PI / 2 + (i / POPPA_POINTS) * Math.PI * 2;
  return { x: x + Math.cos(ang) * 74, y: FLOOR - 4 + Math.sin(ang) * 22 };
}
SCRIPTS['poppa'] = {
  update(g, f, a) {
    if (a.mode != null) return;
    let n = 0;
    const near = stickersOf(f)
      .filter(m => Math.abs((m.v ?? 0) - f.x) <= POPPA_REACH)
      .sort((p, q) => Math.abs((p.v ?? 0) - f.x) - Math.abs((q.v ?? 0) - f.x));
    for (const m of near) {
      if (n >= POPPA_POINTS) break;
      const to = poppaPoint(f.x, n);
      g.effect('kasumi-fly', m.v ?? 0, FLOOR - 6, f.data.color, .26, { n, tx: to.x - (m.v ?? 0), ty: to.y - (FLOOR - 6) });
      dropSticker(g, f, m, false);
      n++;
    }
    a.mode = n;
    if (n) a.skill = { ...a.skill, damage: a.skill.damage + n * POPPA_BONUS };
    g.effect('kasumi-ring', f.x, FLOOR, f.data.color, a.skill.duration + .2, { n, fighter: f.id, follow: f.id, ox: 0, oy: 0, t0: a.skill.start });
  },
  flash(g, f, a) {
    const n = a.mode ?? 0;
    g.effect('kasumi-poppa', f.x + f.facing * 78, f.y - 86, f.data.color, .5, { dir: f.facing, n, radius: a.skill.range, hit: a.hit.size > 0 });
    g.shake = Math.max(g.shake, 4 + n);
  },
};

/* ---- O 贴贴 ---- */

SCRIPTS['hug'] = {
  hit(g, f, o, source) {
    const a = f.attack;
    if (!a || a.skill.fx !== 'hug' || source !== a) return false;
    const beats = a.skill.hold?.beats ?? 6;
    g.effect('kasumi-hug', o.x, o.y - headOf(o) * .55, f.data.color, .55, { n: a.shots, dir: f.facing });
    if (a.shots >= beats - 1) {
      // 「啪」: the sticker goes on the head. The pose is the grab's own.
      addMod(o, 'starmark', KASUMI_TAG_LIFE, { from: f.id });
      g.effect('kasumi-slap', o.x, o.y - headOf(o) - 4, f.data.color, .5, { dir: f.facing });
      g.shake = Math.max(g.shake, 4);
    }
    return false;
  },
};

/* ---- L 星之鼓动 ---- */

/** a.tossAt is the followed foe's id + 1 (0: nobody, the spot is fixed); a.mode the lead stars; a.runX where the
 *  constellation starts (over her, at the cast). */
function step_wish(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  if (a.t >= s.start) return;
  if (a.shots === 0) {
    a.shots = 1;
    a.runX = f.x;
    const foes = g.opponents(f).sort((p, q) => Math.abs(p.x - f.x) - Math.abs(q.x - f.x));
    const marked = foes.find(o => markOn(o, f));
    const foe = marked ?? foes[0];
    a.tossAt = marked ? marked.id + 1 : 0;
    a.anchor = foe ? clamp(foe.x, X_MIN, X_MAX) : clamp(f.x + f.facing * 240, X_MIN, X_MAX);
    // Everything she stuck anywhere goes up.
    const from: { x: number; y: number }[] = [];
    for (const m of stickersOf(f)) { from.push({ x: m.v ?? 0, y: FLOOR - 6 }); dropSticker(g, f, m, false); }
    for (const o of g.fighters) {
      const m = markOn(o, f);
      if (!m) continue;
      from.push({ x: o.x, y: o.y - headOf(o) - 4 });
      m.left = 0;
    }
    const n = Math.min(from.length, LEAD_MAX);
    a.mode = n;
    const total = n + 2;
    for (let i = 0; i < n; i++) {
      const to = kasumiStar(f.x, a.anchor, i + 1, total);
      g.effect('kasumi-rise', from[i].x, from[i].y, f.data.color, .5, { n: i, tx: to.x - from[i].x, ty: to.y - from[i].y });
    }
    g.effect('kasumi-night', 480, 0, '#0b1030', s.start + fallTime() + .75);
    g.effect('kasumi-sky', f.x, 0, f.data.color, s.start + .45, { fighter: f.id, n: total, tx: a.anchor - f.x, t0: s.start });
  }
  const id = a.tossAt - 1;
  if (id >= 0) {
    const o = g.fighterById(id);
    if (o && o.hp > 0) a.anchor = clamp(o.x, X_MIN, X_MAX);
  }
  const sky = g.effects.find(e => e.type === 'kasumi-sky' && e.fighter === f.id);
  if (sky) sky.tx = a.anchor - (a.runX ?? f.x);
  let mark = g.effects.find(e => e.type === 'kasumi-mark' && e.fighter === f.id);
  if (!mark) mark = g.effect('kasumi-mark', a.anchor, FLOOR, f.data.color, s.start, { fighter: f.id, hit: id >= 0 });
  mark.x = a.anchor;
  mark.life = Math.max(.04, s.start - a.t);
}

/** Seconds from the emit to the giant star's landing. */
function fallTime(): number {
  return (LAND_Y - KASUMI_WISH_TOP) / KASUMI_WISH_FALL;
}

function emit_wish(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  const mark = g.effects.find(e => e.type === 'kasumi-mark' && e.fighter === f.id);
  if (mark) mark.life = 0;
  const drop = LAND_Y - KASUMI_WISH_TOP;
  g.projectiles.push({
    owner: f.id, x: a.anchor - KASUMI_SLANT * drop, y: KASUMI_WISH_TOP,
    vx: KASUMI_SLANT * KASUMI_WISH_FALL, vy: KASUMI_WISH_FALL,
    life: 3, skill: s, color: f.data.color,
    radius: 54, size: s.size ?? 480, fx: 'kasumi-fall',
    attack: a, hit: new Set(), trail: [], age: 0, solid: s.solid,
  });
  // The constellation fires first: each of its inner stars comes down ahead of the giant one.
  const n = a.mode ?? 0;
  const total = n + 2;
  const x0 = a.runX ?? f.x;
  const lead: Skill = {
    ...s, damage: LEAD_DAMAGE, root: 0, rootPin: false, knock: 0,
    // Quiet ticks: no stagger and no combo count, so the giant star after them lands at full weight.
    react: { kind: 'none' }, size: 44, fx: 'kasumi-lead',
  };
  for (let i = 0; i < n; i++) {
    const from = kasumiStar(x0, a.anchor, i + 1, total);
    const t = LEAD_FIRST + i * LEAD_GAP;
    const lx = clamp(a.anchor + (i % 2 ? 1 : -1) * (18 + (i * 29) % 64), X_MIN, X_MAX);
    const ly = FLOOR - 40;
    g.projectiles.push({
      owner: f.id, x: from.x, y: from.y, vx: (lx - from.x) / t, vy: (ly - from.y) / t,
      life: t + .1, skill: lead, color: f.data.color, radius: 16, size: 44, fx: 'kasumi-lead',
      attack: a, hit: new Set(), trail: [], age: 0, solid: false,
    });
  }
  g.effect('kasumi-beat', a.anchor, FLOOR, f.data.color, fallTime() + .12, { t0: fallTime() });
  // Everyone is lit from above as it comes down.
  for (const o of g.fighters) {
    if (o.hp <= 0 || o.echo) continue;
    g.effect('kasumi-lit', o.x, o.y, '#ffd8a0', fallTime(), { follow: o.id, ox: 0, oy: 0, t0: fallTime(), radius: headOf(o) });
  }
  g.shake = Math.max(g.shake, 6);
  a.t = Math.max(a.t, s.duration - .4);
}

SCRIPTS['wish'] = { update: step_wish, emit: emit_wish, skipVolley: true, skipCount: true };

SCRIPTS['kasumi-lead'] = {
  trail: 0,
  after(g, p) {
    if (p.y < FLOOR - 40) return false;
    p.life = 0;
    g.effect('kasumi-lead-pop', p.x, FLOOR, p.color, .4, { n: Math.round(p.x) });
    g.shake = Math.max(g.shake, 3);
    return true;
  },
};

/** The landing is the one damage event. It roots what it catches; the direct hit while falling shares the
 *  projectile's hit set, so nobody pays twice. */
function wishBurst(g: FightGame, p: Projectile, owner: Fighter | undefined): void {
  // The picture holds drained of colour, flashes white, then the star breaks; the crater cools over ~1.5 s.
  g.effect('kasumi-crater', p.x, FLOOR, p.color, BURST_LIFE, { radius: WISH_RADIUS });
  g.effect('kasumi-burst', p.x, FLOOR, p.color, BURST_LIFE, { radius: WISH_RADIUS, tx: p.size });
  g.effect('kasumi-impact', 480, 0, '#ffffff', .45);
  g.shake = 18;
  g.sparks(p.x, FLOOR - 60, '#ffd257', 16, 1.8);
  if (owner && owner.hp > 0) {
    const sk = { ...p.skill, knock: 0 };
    for (const o of g.opponents(owner)) {
      if (o.hp <= 0 || isInvulnerable(o)) continue;
      if (Math.abs(o.x - p.x) < WISH_RADIUS && Math.abs((o.y - 83) - (FLOOR - 60)) < 150) hit(g, owner, o, sk, { hit: p.hit }, p.x);
    }
  }
  g.hitstop = Math.max(g.hitstop, IMPACT_HOLD);
}
SCRIPTS['kasumi-fall'] = {
  wide: true,
  after(g, p, dt) {
    // 「咚——咚」: the two heart beats before it lands shake the stage a little (the picture swells with them).
    const rem = (LAND_Y - p.y) / p.vy;
    for (const b of KASUMI_BEATS) if (rem <= b && rem + dt > b) g.shake = Math.max(g.shake, 5);
    if (p.y < LAND_Y) return false;
    p.life = 0;
    wishBurst(g, p, g.fighterById(p.owner));
    return true;
  },
};
