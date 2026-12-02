import type { Skill } from '../data/types.ts';
import { isInvulnerable, type Attack, type Fighter } from './fighter.ts';
import type { Effect, FightGame, Projectile } from './game.ts';
import { FLOOR, W, X_MAX, X_MIN, clamp } from './constants.ts';
import { foeAhead, hit, retainEscape, withGuard } from './combat.ts';
import { addMod } from './mods.ts';
import { KNOCKDOWN_WATCHERS, SCRIPTS, STEP_WATCHERS } from './scripts.ts';
import {
  KARLTON, MORPHEUS_DREAM, MORPHEUS_RIDE, MORPHEUS_RIDE_MODE as RIDE, MORPHEUS_SWARM, MORPHEUS_THREAD,
} from '../render/clips.ts';

/* 莫菲丝 — 明日方舟「无忧梦呓」里梦城堡的造梦师（佩洛，银发丸子头，纺车和织刀）。召唤控场型。
   Four moves on SCRIPTS by fx name (combat.ts imports this once):
     morpheus-thread  U 幻梦的纠缠   the spinning wheel flings a glowing thread; a clean hit ties it to the body for a while,
                                    ticking damage, until the body closes in on her or she is hit herself
     morpheus-bubble  I 美梦的邀请   a slow dream bubble; a clean hit roots them asleep (定身, the 'morpheus-dream' look).
                                    Any other hit wakes them at once and the 噩梦 adds a bite of its own
     morpheus-swarm   O 卡尔顿大合围 a snap of the fingers; six 卡尔顿 pop up in a ring at the foe's feet and take turns at
                                    them (slowing each time), then scatter, one of them coming home to stay
     morpheus-ride    L 安眠护送     the 安眠伴随兽 out of a burst of starlight, she hops on; the dog runs the whole screen,
                                    pushes the first body on its nose into the wall, runs out of the screen and comes back
                                    in from the other side
   卡尔顿们 (the watcher on her): one at her side from the start of the round, at most three; each pounces on a foe that
   comes near. A foe's swing or shot pops one, and it rams the foe as it goes. Every knockdown of hers calls one more.
   Every picture is render/morpheusFx.ts; the shared numbers live in render/clips.ts. */

const ID = 'morpheus';
const TEAL = '#3FBFC4';
const GOLD = '#fff3c2';
const DREAM = '#c25cff';

function headOf(f: Fighter): number {
  const v = f.data.view;
  return v.kind === 'sprite' ? v.height : 181;
}
const grounded = (o: Fighter) => o.y >= FLOOR - 40;
function chest(o: Fighter): number {
  return o.y - headOf(o) * .5;
}
function blankAttack(f: Fighter, skill: Skill, index: number): Attack {
  return {
    skill, index, form: f.form, serial: 0, t: 0, emitted: true, shots: 0, burst: 0, hit: new Set(),
    endure: 0, liftAt: 0, tossAt: 0, hold: -1, anchor: f.x,
  };
}
/** The gold-white cross star every hit of hers ends in. `big` 0 small, 1 normal, 2 huge. */
function star(g: FightGame, x: number, y: number, big: number, color = GOLD): void {
  const r = big >= 2 ? 120 : big >= 1 ? 62 : 34;
  g.effect('morpheus-star', x, y, color, big >= 2 ? .75 : big >= 1 ? .5 : .36, { radius: r, n: Math.floor(g.random() * 1000) });
}

/* ---- synthetic hits ---- */

function tick(name: string, damage: number, extra: Partial<Skill> = {}): Skill {
  return {
    key: '', name, type: 'light', super: false, damage, range: 0, start: 0, duration: 0, cd: 0, fx: 'morpheus-tick',
    brief: '', detail: '', react: { kind: 'none', stun: 0 }, noBlock: true, noSparks: true, gain: 0, knock: 0,
    shake: 0, hitstop: 0, dot: true, ...extra,
  };
}
/** 幻梦的纠缠's tick: a status tick, never a flinch. */
const THREAD_TICK = tick('幻梦的纠缠', MORPHEUS_THREAD.dmg);
/** 噩梦: the wake. A real little hit: it flinches and counts in the combo. */
const WAKE = tick('噩梦', MORPHEUS_DREAM.wake, {
  fx: 'morpheus-wake', dot: false, noBlock: true, react: { kind: 'stand', stun: .3 }, knock: 120, gain: 4, shake: 4, hitstop: .05,
});
/** A 卡尔顿's bite and its last ram. */
const BITE: Skill = {
  key: '', name: '卡尔顿', type: 'light', super: false, damage: 6, range: KARLTON.bite, start: 0, duration: 0, cd: 0,
  fx: 'morpheus-karlton', brief: '', detail: '', react: { kind: 'stand', stun: .14 }, knock: 40, gain: 3, noSparks: true, guardDmg: 4,
};
const RAM: Skill = { ...BITE, name: '卡尔顿冲撞', damage: 12, knock: 160, react: { kind: 'stand', stun: .25 }, fx: 'morpheus-ram' };

/* ---- 卡尔顿们 ---- */

function isKarlton(p: Projectile, f: Fighter): boolean {
  return p.owner === f.id && p.fx === BITE.fx && p.life > 0;
}
function karltonSlot(g: FightGame, f: Fighter, target?: Projectile): number {
  let slot = 0;
  for (const p of g.projectiles) {
    if (p === target) break;
    if (isKarlton(p, f) && ++slot === KARLTON.max) break;
  }
  return slot;
}
/** One more 卡尔顿 at her side, flying in from (x, y). Past the cap, nothing. */
function callKarlton(g: FightGame, f: Fighter, x: number, y: number): void {
  if (karltonSlot(g, f) >= KARLTON.max) return;
  g.projectiles.push({
    owner: f.id, x, y, vx: 0, vy: 0, life: 1e6, age: 0, skill: BITE, color: TEAL, radius: 20, size: 44,
    fx: 'morpheus-karlton', attack: blankAttack(f, BITE, 2), hit: new Set(), trail: [], solid: false, settled: true,
    face: f.facing, wave: g.random() * Math.PI * 2, ticked: .6, locked: false,
  });
  g.effect('morpheus-puff', x, y, '#ffffff', .5, { radius: 30 });
}
/** A 卡尔顿 popped by a foe: it rams the nearest one on its way out. */
function popKarlton(g: FightGame, f: Fighter, p: Projectile, by?: Fighter): void {
  p.life = 0;
  const o = by ?? g.nearestEnemyTo(f, p.x);
  if (o && o.hp > 0 && Math.abs(o.x - p.x) < KARLTON.ram && !isInvulnerable(o)) {
    g.effect('morpheus-ram', p.x, p.y, TEAL, .32, { tx: o.x - p.x, ty: chest(o) - p.y, radius: 24 });
    if (hit(g, f, o, RAM, { hit: new Set() }, p.x)) star(g, o.x, chest(o), 1);
  }
  g.effect('morpheus-puff', p.x, p.y, '#ffffff', .55, { radius: 38, n: 1 });
}
/** Orbit her back, and pounce on a foe that comes near. p.locked while pouncing; p.aim the foe; p.v0 the pounce start;
 *  p.ticked the age the next pounce is allowed. */
function shot_karlton(g: FightGame, p: Projectile, dt: number): boolean {
  const f = g.fighterById(p.owner);
  if (!f || f.hp <= 0) { p.life = 0; return true; }
  if (p.locked) {
    const o = p.aim != null ? g.fighterById(p.aim) : undefined;
    if (!o || o.hp <= 0 || p.age - (p.v0 ?? 0) > KARLTON.chase) {
      p.locked = false;
      p.ticked = p.age + KARLTON.rest * .5;
    } else {
      const tx = o.x - Math.sign(o.x - f.x || 1) * 12, ty = chest(o);
      const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1;
      const step = Math.min(d, KARLTON.pounce * dt);
      p.x += dx / d * step;
      p.y += dy / d * step;
      p.face = (dx >= 0 ? 1 : -1);
      if (d < KARLTON.bite) {
        p.hit.clear();
        if (hit(g, f, o, BITE, p, p.x)) star(g, o.x - p.face * 10, ty - 8, 0);
        p.locked = false;
        p.ticked = p.age + KARLTON.rest + karltonSlot(g, f, p) * KARLTON.stagger;
      }
      return true;
    }
  }
  // Home: a loose line behind her shoulder, bobbing out of step with each other.
  const i = karltonSlot(g, f, p);
  const hx = f.x - f.facing * (40 + i * 32);
  const hy = f.y - headOf(f) * .72 - (i % 2) * 24 + Math.sin(p.age * 2.4 + (p.wave ?? 0)) * 7;
  const k = 1 - Math.exp(-KARLTON.ease * dt);
  p.x += (hx - p.x) * k;
  p.y += (hy - p.y) * k;
  p.face = f.facing;
  if (p.age < (p.ticked ?? 0) || f.attack?.skill.fx === 'morpheus-ride') return true;
  for (const o of g.fighters) {
    if (!g.isEnemy(f, o) || o.hp <= 0 || o.echo || isInvulnerable(o)) continue;
    if (Math.abs(o.x - f.x) > KARLTON.sense || Math.abs(o.y - f.y) > 150) continue;
    p.locked = true;
    p.aim = o.id;
    p.v0 = p.age;
    break;
  }
  return true;
}
SCRIPTS['morpheus-karlton'] = { shot: shot_karlton, trail: 0, wide: true };

/** A foe's swing on its active frame, or a foe's shot, pops a 卡尔顿 it touches. */
function threatened(g: FightGame, f: Fighter, p: Projectile, dt: number): Fighter | undefined {
  for (const o of g.fighters) {
    if (!g.isEnemy(f, o) || o.hp <= 0 || o.echo) continue;
    const a = o.attack;
    if (!a) continue;
    const s = a.skill;
    if (s.type === 'projectile' || s.super) continue;
    if (!(a.t >= s.start && a.t - dt < s.start + .02)) continue;
    const ahead = (p.x - o.x) * o.facing;
    if (ahead < -20 || ahead > s.range + 26 || Math.abs(p.y - (o.y - 100)) > 110) continue;
    return o;
  }
  for (const q of g.projectiles) {
    if (q.life <= 0 || q.settled || Math.abs(q.x - p.x) >= 30 || Math.abs(q.y - p.y) >= 40) continue;
    const owner = g.fighterById(q.owner);
    if (!owner || !g.isEnemy(f, owner)) continue;
    q.life = 0;
    return owner;
  }
  return undefined;
}

STEP_WATCHERS.push((g, f, dt) => {
  if (f.data.id !== ID || g.netRole === 'guest') return;
  if (f.hp <= 0) return;
  // The round's first 卡尔顿, out of a puff at her shoulder.
  if (!f.mods.some(m => m.kind === 'karlton' && m.tag === 'seed')) {
    addMod(f, 'karlton', 1e6, { tag: 'seed' });
    callKarlton(g, f, f.x - f.facing * 40, f.y - headOf(f) * .72);
  }
  for (const p of g.projectiles) {
    if (!isKarlton(p, f)) continue;
    const by = threatened(g, f, p, dt);
    if (by) popKarlton(g, f, p, by);
  }
});
KNOCKDOWN_WATCHERS.push((g, f, o) => {
  if (f.data.id === ID && f.hp > 0 && !f.echo) callKarlton(g, f, o.x, o.y - 60);
});

/* ---- U 幻梦的纠缠 ---- */

/** Where the thread leaves her: the spindle head at the end of her 纺锥 (special U column, the fling cell). */
function hand(f: Fighter): { x: number; y: number } {
  return { x: f.x + f.facing * 95, y: f.y - headOf(f) * .6 };
}
function emit_thread(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill, h = hand(f);
  const speed = (s.speed ?? 950) * (f.data.trait === 'focus' ? 1.15 : 1);
  g.projectiles.push({
    owner: f.id, x: h.x, y: h.y, vx: f.facing * speed, vy: 0, life: s.range / speed, age: 0, skill: s, color: TEAL,
    radius: 16, size: s.size ?? 30, fx: 'morpheus-thread', attack: a, hit: new Set(), trail: [], solid: false,
    face: f.facing, aim: h.x,
  });
  g.effect('morpheus-fling', h.x, h.y, TEAL, .35, { dir: f.facing, radius: 46 });
}
function shot_thread(g: FightGame, p: Projectile, dt: number): boolean {
  const f = g.fighterById(p.owner);
  if (!f || f.hp <= 0) { p.life = 0; return true; }
  p.x += p.vx * dt;
  if (p.x < X_MIN - 40 || p.x > X_MAX + 40) { p.life = 0; return true; }
  for (const o of g.fighters) {
    if (!g.isEnemy(f, o) || o.hp <= 0 || o.echo || p.hit.has(o.id)) continue;
    if (Math.abs(o.x - p.x) > 34 || Math.abs(chest(o) - p.y) > 72) continue;
    if (!hit(g, f, o, p.skill, p, p.x - (p.face ?? 1) * 20)) continue;
    p.life = 0;
    star(g, o.x - (p.face ?? 1) * 14, p.y, 1);
    break;
  }
  return true;
}
SCRIPTS['morpheus-thread'] = {
  emit: emit_thread, shot: shot_thread, skipVolley: true, trail: 0,
  contact(g, f, o, _skill, guard) {
    if (guard || o.hp <= 0) return;
    for (const m of o.mods) if (m.kind === 'tether') m.left = 0;
    for (const e of g.effects) if (e.type === 'morpheus-tether' && e.follow === o.id) e.life = 0;
    addMod(o, 'tether', MORPHEUS_THREAD.time, { from: f.id, acc: MORPHEUS_THREAD.tick });
    const h = hand(f), y = chest(o);
    g.effect('morpheus-tether', o.x, y, TEAL, MORPHEUS_THREAD.time, {
      follow: o.id, ox: 0, oy: y - o.y, fighter: f.id, tx: h.x, ty: h.y,
    });
  },
};

/** On the tied body: the ticks, and the snap when they come close to her or she is hit. */
STEP_WATCHERS.push((g, o, dt) => {
  if (!o.mods.length) return;
  const m = o.mods.find(x => x.kind === 'tether' && x.left > 0);
  if (!m) return;
  const f = m.from != null ? g.fighterById(m.from) : undefined;
  const e = g.effects.find(x => x.type === 'morpheus-tether' && x.follow === o.id && x.life > 0);
  if (!f || f.hp <= 0 || o.hp <= 0) {
    m.left = 0;
    if (e) e.life = 0;
    return;
  }
  const h = hand(f);
  const y = chest(o);
  if (Math.abs(o.x - f.x) < MORPHEUS_THREAD.snap || f.stun > 0 || f.knocked > 0) {
    m.left = 0;
    if (e) {
      e.life = 0;
      g.effect('morpheus-snap', (o.x + h.x) / 2, (y + h.y) / 2, TEAL, .45, { radius: 40 });
    }
    return;
  }
  if (e) { e.tx = h.x; e.ty = h.y; e.oy = y - o.y; }
  if (g.netRole === 'guest') return;
  m.acc = (m.acc ?? MORPHEUS_THREAD.tick) - dt;
  while (m.acc <= 1e-6) {
    m.acc += MORPHEUS_THREAD.tick;
    if (hit(g, f, o, THREAD_TICK, { hit: new Set() }, o.x)) {
      g.effect('morpheus-pulse', o.x, y, TEAL, .4, { radius: 26, tx: h.x - o.x, ty: h.y - y });
    }
  }
});

/* ---- I 美梦的邀请 ---- */

function emit_bubble(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill, h = headOf(f);
  const speed = (s.speed ?? 300) * (f.data.trait === 'focus' ? 1.15 : 1);
  const x = f.x + f.facing * 58, y = f.y - h * .66;
  g.projectiles.push({
    owner: f.id, x, y, vx: f.facing * speed, vy: 0, life: s.range / speed, age: 0, skill: s, color: TEAL,
    radius: (s.size ?? 70) / 2, size: s.size ?? 70, fx: 'morpheus-bubble', attack: a, hit: new Set(), trail: [],
    face: f.facing, wave: g.random() * Math.PI * 2,
  });
  g.effect('morpheus-blow', f.x + f.facing * 30, y, '#dff8ff', .45, { dir: f.facing, radius: 40 });
}
function shot_bubble(g: FightGame, p: Projectile, dt: number): boolean {
  const f = g.fighterById(p.owner);
  if (!f || f.hp <= 0) { p.life = 0; return true; }
  p.x += p.vx * dt;
  // A slow float: a gentle bob around the line it was blown along.
  p.y += Math.cos(p.age * 3.2 + (p.wave ?? 0)) * 22 * dt;
  for (const o of g.fighters) {
    if (!g.isEnemy(f, o) || o.hp <= 0 || o.echo || p.hit.has(o.id)) continue;
    if (Math.abs(o.x - p.x) > p.size * .5 + 18 || Math.abs(chest(o) - p.y) > p.size * .5 + 52) continue;
    const asleep = o.root > 0;
    if (!hit(g, f, o, p.skill, p, p.x - (p.face ?? 1) * 20)) continue;
    p.life = 0;
    if (asleep || o.root <= 0) g.effect('morpheus-pop', p.x, p.y, '#bfefff', .45, { radius: p.size * .8, n: 1 });
    return true;
  }
  if (p.life <= 0) g.effect('morpheus-pop', p.x, p.y, '#bfefff', .45, { radius: p.size * .7, n: 1 });
  return true;
}
SCRIPTS['morpheus-bubble'] = {
  emit: emit_bubble, shot: shot_bubble, skipVolley: true, trail: 0,
  contact(g, f, o, s, guard) {
    if (o.hp <= 0 || guard === 'parry' || (o.root > 0 && o.rootMark === 'morpheus-dream')) return;
    // A regular guard absorbs the damage but still lets the sleep through, even on a guard break.
    if (guard === 'block' && o.root <= 0 && s.root) {
      o.root = s.root;
      o.rootLevel = s.rootLevel ?? 'move';
      o.rootBreak = s.rootBreak ?? 1;
      o.rootHits = 0;
      o.rootFx = s.fx;
      o.rootMark = '';
      o.blocking = false;
      o.vx = 0;
    }
    if (o.root > 0 && o.rootFx === s.fx) {
      // Asleep: the purple-red spiral. 丰川祥子 wakes early — her waking was only ever an accident, after all.
      if (o.data.id === 'sakiko') o.root *= MORPHEUS_DREAM.sakiko;
      o.rootMark = 'morpheus-dream';
      for (const m of o.mods) if (m.kind === 'dream') m.left = 0;
      addMod(o, 'dream', o.root + .5, { from: f.id });
      g.effect('morpheus-pop', o.x, chest(o), '#bfefff', .7, { radius: 110 });
      star(g, o.x, chest(o), 1);
      g.effect('morpheus-dream@apply', o.x, o.y, DREAM, .7, { follow: o.id, ox: 0, oy: 0 });
    }
  },
  rootBroken(g, o) {
    const m = o.mods.find(x => x.kind === 'dream' && x.left > 0);
    if (!m) return;
    m.left = 0;
    const f = m.from != null ? g.fighterById(m.from) : undefined;
    if (!f || f.hp <= 0 || o.hp <= 0) return;
    g.effect('morpheus-wake', o.x, chest(o), DREAM, .7, { radius: 90 });
    hit(g, f, o, WAKE, { hit: new Set() }, o.x - o.facing * 10);
  },
};

/* ---- O 卡尔顿大合围 ---- */

const swarmParts = new WeakMap<Skill, Skill[]>();
function swarmPart(s: Skill, i: number): Skill {
  let list = swarmParts.get(s);
  if (!list) swarmParts.set(s, list = []);
  return list[i] ??= withGuard({ ...s, finale: undefined }, i);
}
function emit_swarm(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill, h = headOf(f);
  const o = g.nearestEnemyTo(f, f.x);
  const x = o && Math.abs(o.x - f.x) <= s.range ? o.x : f.x + f.facing * 300;
  g.projectiles.push({
    owner: f.id, x: clamp(x, X_MIN, X_MAX), y: FLOOR, vx: 0, vy: 0, life: MORPHEUS_SWARM.life, age: 0, skill: s, color: TEAL,
    radius: MORPHEUS_SWARM.r, size: MORPHEUS_SWARM.r, fx: 'morpheus-swarm', attack: a, hit: new Set(), trail: [],
    solid: false, settled: true, face: f.facing, ticked: 0, wave: g.random() * Math.PI * 2,
  });
  g.effect('morpheus-click', f.x + f.facing * 46, f.y - h * .74, GOLD, .45, { dir: f.facing, radius: 30 });
}
function shot_swarm(g: FightGame, p: Projectile, dt: number): boolean {
  const f = g.fighterById(p.owner);
  if (!f || f.hp <= 0) { p.life = 0; return true; }
  const S = MORPHEUS_SWARM, count = p.skill.count ?? 6;
  // They pop up one by one around the spot.
  const shown = Math.min(count, Math.floor((p.age + 1e-9) / .045));
  const previous = Math.max(0, Math.floor((p.age - dt + 1e-9) / .045));
  for (let i = previous; i < shown; i++) {
    const ang = (i / count) * Math.PI * 2 + (p.wave ?? 0);
    g.effect('morpheus-puff', p.x + Math.cos(ang) * S.r, FLOOR - 40 + Math.sin(ang) * 22, '#ffffff', .4, { radius: 22 });
  }
  const bites = p.ticked ?? 0;
  if (bites < count && p.age >= S.open + bites * S.gap) {
    p.ticked = bites + 1;
    p.hit.clear();
    const part = swarmPart(p.skill, bites);
    const source = { hit: p.hit };
    for (const o of g.fighters) {
      if (Math.abs(o.x - p.x) > S.r + 16 || o.y < FLOOR - S.air) continue;
      if (hit(g, f, o, part, source, p.x + (bites % 2 ? 30 : -30))) {
        const ang = (bites / count) * Math.PI * 2 + (p.wave ?? 0);
        star(g, o.x + Math.cos(ang) * 22, chest(o) + Math.sin(ang) * 30, 0);
      }
    }
  }
  if (p.age >= S.scatter && !p.returned) {
    p.returned = true;
    g.effect('morpheus-scatter', p.x, FLOOR - 40, '#ffffff', .6, { radius: S.r * 1.4 });
    callKarlton(g, f, p.x, FLOOR - 60);
  }
  return true;
}
SCRIPTS['morpheus-swarm'] = { emit: emit_swarm, shot: shot_swarm, skipVolley: true, skipCount: true, trail: 0, wide: true };

/* ---- L 安眠护送 ---- */

const rideParts = new WeakMap<Skill, { push: Skill[]; slam: Skill }>();
function rideOf(s: Skill): { push: Skill[]; slam: Skill } {
  let v = rideParts.get(s);
  if (!v) {
    rideParts.set(s, v = {
      push: [0, 1, 2].map(i => withGuard({ ...s, finale: undefined }, i)),
      slam: withGuard({ ...s, ...s.finale, finale: undefined }, 3),
    });
  }
  return v;
}
const rideEffects = new WeakMap<Attack, Effect>();
function dust(g: FightGame, x: number, dir: number, dt: number, t: number): void {
  if (Math.floor(t * 30) === Math.floor((t - dt) * 30)) return;
  g.effect('morpheus-dust', x - dir * 120, FLOOR - 6, '#bfefff', .55, { dir, radius: 18 + g.random() * 14 });
}
function wallOf(dir: number): number {
  return dir > 0 ? X_MAX : X_MIN;
}
function rideTarget(o: Fighter): boolean {
  return grounded(o) && !isInvulnerable(o);
}
function step_ride(g: FightGame, f: Fighter, a: Attack, dt: number): boolean {
  const s = a.skill, R = MORPHEUS_RIDE;
  a.emitted = true;
  f.vx = 0;
  const mode = a.mode ?? RIDE.call;
  if (a.mode === undefined) {
    const h = headOf(f);
    a.mode = RIDE.call;
    g.effect('morpheus-beckon', f.x + f.facing * 20, f.y - h * 1.05, GOLD, s.start, { follow: f.id, ox: f.facing * 20, oy: -h * 1.05, fighter: f.id });
  }
  if (mode === RIDE.call) {
    if (a.t < s.start - R.mount) return true;
    a.mode = RIDE.mount;
    a.tossAt = a.t;
    g.effect('morpheus-call', f.x, FLOOR, TEAL, 1.1, { dir: f.facing, radius: 150 });
    g.effect('morpheus-call-floor', f.x, FLOOR, TEAL, 1.1, { radius: 150 });
    g.shake = Math.max(g.shake, 6);
    g.flash = Math.max(g.flash, .08);
    return true;
  }
  if (mode === RIDE.mount) {
    // The hop: up and onto the dog that is still forming under her.
    const k = clamp((a.t - a.tossAt) / R.mount, 0, 1);
    f.y = FLOOR - Math.sin(k * Math.PI) * 60;
    f.vy = 0;
    if (k < 1) return true;
    f.y = FLOOR;
    a.mode = RIDE.ride;
    a.tossAt = a.t;
    a.runX = f.x;
    a.hold = -1;
    a.shots = 0;
    a.hit.clear();
    rideEffects.set(a, g.effect('morpheus-ride', f.x, FLOOR, TEAL, s.duration + 2, { fighter: f.id, dir: f.facing, n: 0, cast: { serial: a.serial, tail: .05 } }));
    return true;
  }
  if (mode === RIDE.done) return true;
  // Lockstep resync rebuilds the attack and its effects from the match state.
  let e = rideEffects.get(a);
  if (!e) {
    e = g.effects.find(x => x.type === 'morpheus-ride' && x.fighter === f.id && x.cast?.serial === a.serial && x.life > 0);
    if (!e) return true;
    rideEffects.set(a, e);
  }
  e.dir = f.facing;
  const dir = f.facing;
  if (mode === RIDE.ride) {
    const parts = rideOf(s);
    const startX = f.x;
    const target = a.hold < 0 ? foeAhead(g, f, R.nose + 20 + R.speed * dt, rideTarget) : undefined;
    f.x = clamp(f.x + dir * R.speed * dt, X_MIN, X_MAX);
    e.x = f.x;
    e.n = a.hold >= 0 ? 1 : 0;
    dust(g, f.x, dir, dt, a.t);
    if (target && hit(g, f, target, parts.push[0], a, startX)) {
      a.hold = target.id;
      a.shots = 1;
      a.liftAt = a.t;
      target.attack = null;
      retainEscape(target, true);
      g.hitstop = Math.max(g.hitstop, .07);
      g.shake = Math.max(g.shake, 8);
      star(g, target.x - dir * 20, chest(target), 1);
    }
    const o = a.hold >= 0 ? g.fighterById(a.hold) : undefined;
    if (o && o.hp > 0) {
      o.x = clamp(f.x + dir * R.nose, X_MIN, X_MAX);
      o.y = FLOOR;
      o.vx = 0;
      o.vy = 0;
      o.knocked = 0;
      o.facing = (-dir) as 1 | -1;
      f.x = clamp(o.x - dir * R.nose, X_MIN, X_MAX);
      e.x = f.x;
      while (a.shots < parts.push.length && a.t >= a.liftAt + a.shots * R.tick) {
        a.hit.clear();
        hit(g, f, o, parts.push[a.shots], a);
        star(g, o.x - dir * 16, chest(o) - 30 + a.shots * 26, 0);
        a.shots++;
      }
      if (a.shots >= parts.push.length && Math.abs(o.x - wallOf(dir)) < 1) {
        // The wall: the whole dream bursts against it.
        a.hit.clear();
        const landed = hit(g, f, o, parts.slam, a);
        g.effect('morpheus-wall', wallOf(dir), chest(o), '#bfefff', 1.1, { dir, radius: 190 });
        star(g, o.x, chest(o), 2);
        g.shake = Math.max(g.shake, 15);
        g.flash = Math.max(g.flash, .16);
        g.hitstop = Math.max(g.hitstop, .1);
        g.audio.play('slam', f.id);
        if (landed && o.knocked > 0) {
          o.knocked = Math.max(o.knocked, R.sleep);
          addMod(o, 'look', R.sleep, { mark: 'morpheus-dream', from: f.id });
        }
        a.hold = -1;
        a.mode = RIDE.exit;
        a.tossAt = a.t;
        a.runX = f.x;
      }
      return true;
    }
    if (a.hold >= 0) a.hold = -1;
    if (Math.abs(f.x - wallOf(dir)) < 1) {
      a.mode = RIDE.exit;
      a.tossAt = a.t;
      a.runX = f.x;
    }
    return true;
  }
  if (mode === RIDE.exit) {
    // On through the wall and off the screen; her body waits at the edge, unseen and untouchable.
    f.invuln = Math.max(f.invuln, .06);
    a.runX = (a.runX ?? f.x) + dir * R.speed * dt;
    e.x = a.runX;
    e.n = 0;
    dust(g, Math.min(Math.max(a.runX, 0), W), dir, dt, a.t);
    const past = dir > 0 ? a.runX - W : -a.runX;
    if (past < R.off) return true;
    // In again from the other side.
    a.mode = RIDE.enter;
    a.runX = dir > 0 ? -R.off : W + R.off;
    f.x = wallOf(-dir);
    e.x = a.runX;
    return true;
  }
  if (mode === RIDE.enter) {
    f.invuln = Math.max(f.invuln, .06);
    const stopX = wallOf(-dir) + dir * R.stop;
    a.runX = (a.runX ?? f.x) + dir * R.speed * .85 * dt;
    e.x = a.runX;
    e.n = 0;
    dust(g, a.runX, dir, dt, a.t);
    f.x = clamp(a.runX, X_MIN, X_MAX);
    if ((stopX - a.runX) * dir > 0) return true;
    a.runX = stopX;
    f.x = stopX;
    e.x = stopX;
    a.mode = RIDE.brake;
    a.tossAt = a.t;
    g.effect('morpheus-skid', stopX, FLOOR, '#dff8ff', .6, { dir, radius: 90 });
    return true;
  }
  if (mode === RIDE.brake) {
    e.x = f.x;
    e.n = 2;
    if (a.t < a.tossAt + R.brake) return true;
    a.mode = RIDE.done;
    a.tossAt = a.t;
    e.life = 0;
    g.effect('morpheus-call', f.x, FLOOR, TEAL, .7, { dir, radius: 110, n: 1 });
    g.effect('morpheus-call-floor', f.x, FLOOR, TEAL, .7, { radius: 110, n: 1 });
    // At most a step of armour more; the pose is a short bow, not a free window.
    a.t = Math.max(a.t, s.duration - R.dismount);
    return true;
  }
  return true;
}
SCRIPTS['morpheus-ride'] = {
  update: step_ride, customDash: true, noMelee: true, commit: true,
  placesHold: [RIDE.ride],
  passThrough: (a: Attack) => (a.mode ?? 0) >= RIDE.ride,
  hideWhile: (a: Attack) => (a.mode ?? 0) >= RIDE.ride && (a.mode ?? 0) < RIDE.done,
};
