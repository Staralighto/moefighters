import type { Skill } from '../data/types.ts';
import type { Attack, Fighter } from './fighter.ts';
import type { Effect, FightGame } from './game.ts';
import { FLOOR, X_MAX, X_MIN, clamp } from './constants.ts';
import { hit, withFinale } from './combat.ts';
import { SCRIPTS } from './scripts.ts';
import { bodyLift } from './hoverBody.ts';
import { REEL, ORIMOE_REEL, ORIMOE_WARP, ORIMOE_WEAVE, ORIMOE_WEFT } from '../render/clips.ts';

/* 织萌 — 萌趣世界的神、创造者。天灾型: every move fills a big piece of the stage, the numbers stay low.
   Four scripts on SCRIPTS by fx name (combat.ts imports this module once):
     orimoe-warp   U 经线·天降  霸体. Three warp threads light over the foe's x of the moment and crash floor-to-sky,
                                 each sooner than the last; the third knocks down
     orimoe-weft   I 纬线·横贯  the shuttle leaves the stage edge behind her and crosses to the far edge; the weft it
                                 trails sweeps the floor: jump it or eat it (blockable, heavy chip)
     orimoe-reel   O 收线       a thread flies the whole stage at chest height; who it catches is reeled in to her and
                                 the thread blooms; a guard snaps it, a jump clears it
     orimoe-weave  L 万象停织   (180 气) arms open; at `stop` time stops for everyone but her (g.timeStop), the world is a
                                 tapestry and she sews eight stitches on the foe; at `rip` it tears and settles at once
   Everything that shines is render/orimoeFx.ts; the stopped-time look is drawn by the renderer from the attack state. */

const ID = 'orimoe';
const PINK = '#F7A8C8';

/** A live foe of hers. The per-frame scans walk g.fighters in place with this, so no array is built each tick. */
const isFoe = (g: FightGame, f: Fighter, o: Fighter) => g.isEnemy(f, o) && o.hp > 0 && !o.echo;

/* ---- U 经线·天降 ---- */

const warpParts = new WeakMap<Skill, Skill[]>();
function warpOf(s: Skill): Skill[] {
  let p = warpParts.get(s);
  if (!p) {
    const W = ORIMOE_WARP;
    const last = W.damage.length - 1;
    p = W.damage.map((d, i) => ({
      // The first two pin them where they stand (no knockback), so the next thread still finds them.
      ...s, damage: d, guardDmg: W.guard[i], knock: 0,
      ...(i === last ? { knock: 200, react: { kind: 'knockdown' as const, vy: -280, knocked: .7 } } : {}),
    }));
    warpParts.set(s, p);
  }
  return p;
}
/** Where each warp thread was aimed, in order. */
const warpAim = new WeakMap<Attack, number[]>();
/** a.shots: threads lit so far; a.liftAt: threads crashed so far. */
function step_warp(g: FightGame, f: Fighter, a: Attack): void {
  const W = ORIMOE_WARP;
  f.vx = 0;
  if (!a.emitted) {
    a.emitted = true;
    a.shots = 0;
    a.liftAt = 0;
    warpAim.set(a, []);
    g.effect(`${ID}-hush`, f.x, FLOOR, PINK, a.skill.duration, { fighter: f.id });
  }
  const aims = warpAim.get(a)!;
  while (a.shots < W.tell.length && a.t >= W.tell[a.shots]) {
    const i = a.shots++;
    const o = g.nearestEnemyTo(f, f.x);
    const x = clamp(o ? o.x : f.x + f.facing * 260, X_MIN, X_MAX);
    aims.push(x);
    g.effect(`${ID}-warp-tell`, x, FLOOR, PINK, W.fall[i], { n: i });
    g.effect(`${ID}-cast-glow`, f.x + f.facing * 20, f.y - bodyLift(f) - 168, PINK, W.fall[i], { follow: f.id, ox: f.facing * 20, oy: -bodyLift(f) - 168 });
  }
  const parts = warpOf(a.skill);
  while (a.liftAt < a.shots && a.t >= W.tell[a.liftAt] + W.fall[a.liftAt]) {
    const i = a.liftAt++;
    const x = aims[i];
    a.hit.clear();
    let any = false;
    for (const o of g.fighters) {
      if (!isFoe(g, f, o) || Math.abs(o.x - x) > W.radius) continue;
      if (hit(g, f, o, parts[i], a, x)) any = true;
    }
    g.effect(`${ID}-warp`, x, FLOOR, PINK, .95, { n: i, hit: any });
    g.shake = Math.max(g.shake, 4 + i * 2);
    if (any) g.hitstop = Math.max(g.hitstop, .04 + i * .01);
  }
}
SCRIPTS[`${ID}-warp`] = { update: step_warp, noMelee: true, poise: true };

/* ---- I 纬线·横贯 ---- */

/** a.mode 0 the tell, 1 the shuttle is running. a.tossAt: where it left; a.anchor: its head last frame;
 *  a.liftAt: its direction. */
function step_weft(g: FightGame, f: Fighter, a: Attack): void {
  const W = ORIMOE_WEFT;
  const s = a.skill;
  f.vx = 0;
  const span = X_MAX - X_MIN + W.edge * 2;
  if (!a.emitted) {
    a.emitted = true;
    a.mode = 0;
    const dir = f.facing;
    a.liftAt = dir;
    a.tossAt = dir > 0 ? X_MIN - W.edge : X_MAX + W.edge;
    a.anchor = a.tossAt;
    g.effect(`${ID}-weft-tell`, a.tossAt, FLOOR, PINK, W.run - W.tell + .06, { dir, radius: span });
    g.effect(`${ID}-hush`, f.x, FLOOR, PINK, s.duration, { fighter: f.id });
  }
  if (a.t < W.run) return;
  const dir = a.liftAt;
  if (a.mode === 0) {
    a.mode = 1;
    const cross = span / W.speed;
    g.effect(`${ID}-weft`, a.tossAt, FLOOR, PINK, cross + 1.1, { dir, radius: span, t0: cross });
    g.shake = Math.max(g.shake, 3);
  }
  const prev = a.anchor;
  const head = a.tossAt + dir * W.speed * (a.t - W.run);
  a.anchor = head;
  const lo = Math.min(prev, head), hi = Math.max(prev, head);
  for (const o of g.fighters) {
    // Only the frame the shuttle passes them: a body that jumped it and lands behind the head is clear.
    if (!isFoe(g, f, o) || o.x < lo || o.x > hi || FLOOR - o.y > W.tall) continue;
    if (hit(g, f, o, s, a, o.x - dir * 30)) {
      g.effect(`${ID}-trip`, o.x, FLOOR, PINK, .5, { dir });
      g.shake = Math.max(g.shake, 6);
      g.hitstop = Math.max(g.hitstop, .05);
    }
  }
}
SCRIPTS[`${ID}-weft`] = { update: step_weft, noMelee: true };

/* ---- O 收线 ---- */

const reelParts = new WeakMap<Skill, { latch: Skill }>();
function reelOf(s: Skill): { latch: Skill } {
  let p = reelParts.get(s);
  if (!p) {
    p = { latch: { ...s, damage: ORIMOE_REEL.latch, knock: 0, react: { kind: 'pin', stun: .6, holdStill: true } } };
    reelParts.set(s, p);
  }
  return p;
}
const reelFx = new WeakMap<Attack, Effect>();
const smooth = (k: number) => k * k * (3 - 2 * k);
/** a.anchor: the thread's tip x; a.hold: who it caught; a.burst: seconds reeled so far (the pose clock waits while
 *  the thread is out, so the reel keeps its own); a.liftAt: where they stood when caught. */
function step_reel(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const R = ORIMOE_REEL;
  const s = a.skill;
  f.vx = 0;
  if (a.t < s.start) return;
  const handX = f.x + f.facing * 36, handY = f.y - bodyLift(f) - 104;
  const tipY = FLOOR - R.height;
  if (!a.emitted) {
    a.emitted = true;
    a.mode = REEL.fly;
    a.anchor = handX;
    a.hold = -1;
    reelFx.set(a, g.effect(`${ID}-reel`, handX, handY, PINK, s.duration, {
      fighter: f.id, cast: { serial: a.serial, tail: .14 }, tx: 0, ty: tipY - handY, n: REEL.fly, dir: f.facing,
    }));
  }
  if (a.mode === REEL.fly) {
    const prev = a.anchor;
    const next = prev + f.facing * R.speed * dt;
    a.anchor = next;
    const lo = Math.min(prev, next), hi = Math.max(prev, next);
    for (const o of g.fighters) {
      if (!isFoe(g, f, o) || o.x < lo - 20 || o.x > hi + 20 || FLOOR - o.y > R.height || a.hit.has(o.id)) continue;
      const side = o.x >= f.x ? 1 : -1;
      const blocked = o.blocking && o.facing === -side && o.guard > 0;
      if (!hit(g, f, o, blocked ? s : reelOf(s).latch, a)) continue;
      a.anchor = o.x;
      if (blocked) {
        a.mode = REEL.snap;
        g.effect(`${ID}-snap`, o.x - side * 20, tipY, PINK, .45, { dir: -side });
        a.t = Math.max(a.t, s.duration - R.tail);
      } else {
        a.mode = REEL.pull;
        a.hold = o.id;
        a.burst = 0;
        a.liftAt = o.x;
        g.effect(`${ID}-latch`, o.x, tipY, PINK, .4, { dir: -side, follow: o.id, ox: 0, oy: -R.height });
      }
      break;
    }
    if (a.mode === REEL.fly && (Math.abs(next - f.x) > R.reach || next < X_MIN - 60 || next > X_MAX + 60)) {
      a.mode = REEL.done;
      a.t = Math.max(a.t, s.duration - R.tail);
    }
  }
  if (a.mode === REEL.pull) {
    const o = g.fighterById(a.hold);
    if (!o || o.hp <= 0) {
      a.mode = REEL.done;
      a.t = Math.max(a.t, s.duration - R.tail);
    } else {
      a.burst += dt;
      const k = clamp(a.burst / R.pull, 0, 1);
      const to = clamp(f.x + f.facing * R.close, X_MIN, X_MAX);
      o.x = a.liftAt + (to - a.liftAt) * smooth(k);
      o.vx = 0;
      o.vy = 0;
      o.stun = Math.max(o.stun, .12);
      a.anchor = o.x;
      if (k >= 1) {
        a.mode = REEL.done;
        a.hit.clear();
        hit(g, f, o, s, a);
        g.effect(`${ID}-bloom`, o.x, o.y - 96, PINK, .7, { dir: f.facing });
        g.shake = Math.max(g.shake, 7);
        g.hitstop = Math.max(g.hitstop, .06);
        a.t = Math.max(a.t, s.duration - R.tail);
      }
    }
  }
  // While the thread is out the pose waits for it.
  if (a.mode === REEL.fly || a.mode === REEL.pull) a.t = Math.min(a.t, s.duration - R.tail - .01);
  const e = reelFx.get(a);
  if (e) {
    e.x = handX;
    e.y = handY;
    e.tx = a.anchor - handX;
    e.ty = tipY - handY;
    e.n = a.mode;
  }
}
SCRIPTS[`${ID}-reel`] = { update: step_reel, noMelee: true };

/* ---- L 万象停织 ---- */

const weaveParts = new WeakMap<Skill, Skill>();
/** The tear settles every stitch at once: eight times the skill's damage plus the finale's. */
function weaveOf(s: Skill): Skill {
  let p = weaveParts.get(s);
  if (!p) {
    p = { ...withFinale(s, true), damage: s.damage * ORIMOE_WEAVE.stitches.length + (s.finale?.damage ?? 0) };
    weaveParts.set(s, p);
  }
  return p;
}
/** The settled total, for the movelist and the self-check. */
export function weaveTotal(s: Skill): number { return weaveOf(s).damage; }
/** a.mode 0 opening (she can still be hit out of it), 1 time is stopped, 2 torn. a.hold: whom she sews (the nearest
 *  foe when time stops); a.shots: stitches sewn. */
function step_weave(g: FightGame, f: Fighter, a: Attack): void {
  const W = ORIMOE_WEAVE;
  f.vx = 0;
  if (!a.emitted) {
    a.emitted = true;
    a.mode = 0;
    a.shots = 0;
    a.hold = -1;
    g.effect(`${ID}-weave-cast`, f.x, f.y, PINK, W.stop + .12, { follow: f.id, ox: 0, oy: 0, fighter: f.id, cast: { serial: a.serial, tail: .1 } });
  }
  if (a.mode === 0 && a.t >= W.stop) {
    a.mode = 1;
    g.timeStop = f.id;
    const o = g.nearestEnemyTo(f, f.x);
    a.hold = o ? o.id : -1;
    g.flash = Math.max(g.flash, .16);
  }
  if (a.mode !== 1) return;
  while (a.shots < W.stitches.length && a.t >= W.stitches[a.shots]) a.shots++;
  if (a.t < W.rip) return;
  a.mode = 2;
  g.timeStop = null;
  const settle = weaveOf(a.skill);
  const o = a.hold >= 0 ? g.fighterById(a.hold) : undefined;
  const at = o ? o : f;
  a.hit.clear();
  for (const v of g.fighters) if (isFoe(g, f, v)) hit(g, f, v, settle, a);
  g.effect(`${ID}-rip`, at.x, at.y - 96, PINK, .8, { dir: f.facing });
  g.flash = Math.max(g.flash, .22);
  g.shake = Math.max(g.shake, 14);
  g.hitstop = Math.max(g.hitstop, .1);
}
SCRIPTS[`${ID}-weave`] = { update: step_weave, noMelee: true, timeStop: true };
