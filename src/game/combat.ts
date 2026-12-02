import type { HeartSpec, HitReact, Op, Skill } from '../data/types.ts';
import { formTune, gainEnergy, gainGauge, girth, isInvulnerable, skillsOf, type Attack, type Fighter } from './fighter.ts';
import { addDebt, addMod, cheerThief, clearMod, dmgDealtMul, dmgTakenMul, has, incomingMul, lifestealOf, moveSign, reflectAmount, type Mod } from './mods.ts';
import type { Effect, FightGame, Projectile, SealVolley } from './game.ts';
import { CONTROLS, FLOOR, GRAVITY, H, SIDE, W, X_MAX, X_MIN, clamp } from './constants.ts';
import { attackPhase } from './animState.ts';
import { BUSHIDO_TAIL, clipFor, DRUM_SLUMP, drumRow, PAW, PAW_FAIL, PAW_HITS, pawRow, pawTime, ROLL, ROLL_BEATS, ROLL_MAX, ROLL_MIN, ROLL_SLUMP, ROLL_THROW, rollGap, SELFIE, SELFIE_HOLD, SELFIE_LUNGE, SELFIE_SNAP, SELFIE_TAIL, IAIDO_DECIDE, IAIDO_GAP, IAIDO_HITS, IAIDO_PHASE, IAIDO_RECOVER, IAIDO_WAVE_GAP, iaidoCharge, RIOT_GAP, RIOT_HITS, ROOFTOP_DIVE, TEA_PHASE, TEA_RECOVER, FEIGN_TAIL, COFFIN_OUT, COFFIN_TIP, RING_BIG, RING_FIRST, RING_GAP, RING_SMALL, RING_SMALLS, PRACTICE_HITS, practiceBeat, SKIP_HOP, SKIP_MAX, SKIP_MIN, SKIP_TAIL, MINE_FUSE, ENCORE, ENCORE_FACE, ENCORE_GONE, BURDEN_Y, UNBOWED_STEP, UNBOWED_MAX, PIGGY, PIGGY_DASH, PIGGY_CARRY, PIGGY_TAIL, PIGGY_BACK_X, PIGGY_BACK_Y, HUG, HUG_LUNGE, HUG_FIRST, HUG_GAP, HUG_TAIL, MEAL_GRACE, FAMILY, FAMILY_MEMBERS, FAMILY_LUNGE, FAMILY_FINALE, FAMILY_ZONE_AHEAD, FAMILY_ZONE_R, FAMILY_TAIL, familyLife, BLOOD, OBLIVION, TWIN_MOON, TWIN_PHASE, PUFF, PUFF_BLINK, PUFF_ARRIVE, PUFF_REACH, PUFF_STOP, PUFF_HOP, PUFF_BEAT, PUFF_CUT, PUFF_TAIL, EAR, EAR_DECIDE, EAR_PALM_HITS, EAR_PALM_GAP, EAR_PALM, EAR_KNEE, EAR_TAIL, EAR_GLINT, MIKU_EYE, PLAY, PLAY_DASH, PLAY_PASS, PLAY_THROUGH, PLAY_SLASHES, PLAY_BYE, PLAY_THOUGHT, PLAY_EAR_AT, PLAY_EAR_HOLD, PLAY_FIGURES, PLAY_CURTAIN, WIDE, WIDE_DASH, WIDE_DROPS, WIDE_BLAST, WIDE_POP, WIDE_TAIL, WIDE_APPLIANCE_LIFE, WIDE_SLOT, WIDE_ZONE_AHEAD, WIDE_ZONE_R, ENTRANCE, ENTRANCE_VY, ENTRANCE_REACH, ENTRANCE_HOP, ENTRANCE_TAIL, ENTRANCE_CHEER, CHERRY_MAX, CHERRY_R0, CHERRY_R_STEP, CHERRY_HOLD_MAX, CHERRY_TAIL, CHIERI_BUN, ASSEMBLE, ASSEMBLE_PULL, ASSEMBLE_BEAT, ASSEMBLE_FINALE, ASSEMBLE_STOP, ASSEMBLE_TAIL, ASSEMBLE_WHIFF, LEAGUE_BOARD_Y, HEART_TIERS, HEART_GAP, heartTier, YOMOGI_CHEST, YOMOGI_EYE, HIDE, HIDE_REACH, HIDE_GAP, HIDE_HOP, HIDE_TRAVEL, HIDE_WAIT, HIDE_PUNCH, HIDE_TAIL, PALM_FIST, RADAR, RADAR_WAIT, RADAR_BURST, RADAR_TAIL, SHADOW, SHADOW_SCARE, SHADOW_DASH, SHADOW_BEATS, SHADOW_PAUSE, SHADOW_TAIL, SHADOW_SCALE, SHADOW_OFF, SHADOW_GAP, SHADOW_LET, SHADOW_POSE, FLIGHT, FLIGHT_CARRY, FLIGHT_WHIFF, FLIGHT_TAIL, FLIGHT_RISE, FLIGHT_TRAVEL, FLIGHT_HOP, WITHDRAW, WITHDRAW_LUNGE, WITHDRAW_FIRST, WITHDRAW_GAP, WITHDRAW_YANKS, WITHDRAW_TAIL, SUITS_REVEAL } from '../render/clips.ts';
import { KNOCKDOWN_WATCHERS, SCRIPTS } from './scripts.ts';
import { holdUlt, ultSource } from './ult.ts';
import { noteJab, walled } from './ai.ts';
// MASKING's four moves register themselves on SCRIPTS (after scripts.ts, which this line follows).
import './masking.ts';
// 花园多惠 too.
import './tae.ts';
import './saaya.ts';
// 今井莉莎 too.
import './lisa.ts';
import './himari.ts';
import './tomoe.ts';
import './tsugumi.ts';
import './nijika.ts';
import './kita.ts';
import './shiori.ts';
import './ryo.ts';
import './nina.ts';
import './subaru.ts';
import './tomo.ts';
import './rupa.ts';
import './tensora.ts';
import './morpheus.ts';
import { swayOff } from './momoka.ts';
import './kaoru.ts';
import './hagumi.ts';
import './toko.ts';
import './rui.ts';
import './nanami.ts';
import './pareo.ts';
import './chisato.ts';
import './maya.ts';
import './mizuho.ts';
import './bocchi.ts';
import './lock.ts';
import './kanon.ts';
import './anon.ts';
import './ako.ts';
import './rinko.ts';
import './rimi.ts';
import './umiri.ts';
import { RINKO_TENT } from './rinkoPath.ts';
import { applyStatus, applyStatusBlocked, extendStatus, isRecruit, statusMask } from './status.ts';
import { bodyLift } from './hoverBody.ts';

/* Every damage source (melee swing, projectile) funnels through hit(). Guard, combo and energy rules live here once. */

/** Blocking a projectile siphons the attacker's energy, proportional to the shot's full damage. */
const GUARD_DRAIN = .3;

/** 完美格挡 (see PARRY_WINDOW): what a perfect block pays out instead of the normal guard. */
const PARRY_SIPHON = .6;          // projectile meter drain, × the shot's full damage
const PARRY_DRAIN = 9;            // flat meter drain on a perfect-blocked melee hit
const PARRY_GAIN = 10;            // the blocker's own meter (a normal block gives 5)
const PARRY_STAGGER = .15;        // the melee swinger's stagger: room for a jab back
const PARRY_STAGGER_REACH = 260;  // past this the swing came from afar and nobody staggers
const PARRY_SUPER_CHIP = .12;     // supers still chip a little; normals chip nothing
const PARRY_HITSTOP = .07;
const PARRY_ORB_CD = 1.5;
/** CPU chance to perfect-block a hit it chose to guard, by AI tier (easy, standard, master). */
const PARRY_CPU = [0, .12, .3];

const PARRY_ORB: Skill = {
  key: '', name: '反击光球', type: 'projectile', damage: 6, range: 0, start: 0, duration: 0, cd: 0, super: false,
  fx: 'parry-orb', brief: '', detail: '', knock: 90, gain: 3, speed: 640, size: 40, life: 1.3,
  react: { stun: .14 }, noSiphon: true, parryOrb: true,
};

function cpuParries(g: FightGame, f: Fighter): boolean {
  if (f.controller !== null || f.ai.block <= 0 || f.parryLock > 0) return false;
  if (g.mode === 'training' && !f.minion) return false;
  const chance = PARRY_CPU[f.minion ? (f.easyAI ? 0 : 2) : g.difficulty] ?? 0;
  return chance > 0 && g.random() < chance;
}

/** 完美格挡's counter: a small blue orb fired straight ahead of the blocker. */
function counterOrb(g: FightGame, f: Fighter): void {
  const skill = PARRY_ORB;
  g.projectiles.push({
    owner: f.id, x: f.x + f.facing * 53, y: f.y - 85, vx: f.facing * (skill.speed ?? 640), vy: 0,
    life: skill.life ?? 1.3, skill, color: '#7fd8ff', radius: 12, size: skill.size ?? 40, fx: skill.fx,
    attack: { skill, index: 0, serial: 0, t: 0, emitted: true, shots: 1, burst: 0, hit: new Set(), endure: 0, liftAt: 0, tossAt: 0, hold: -1, anchor: f.x },
    // Never trades with enemy shots: a blocked barrage's next shot must still reach the guard.
    hit: new Set(), trail: [], age: 0, solid: false,
  });
}

/** 就由我来结束一切: the arcade frenzy. Rate, J/K cooldown cut and the jab-chain live in
 *  CharacterData.frenzy now; these stay as the defaults when a character leaves it unset. */
const FRENZY_TIME = 8;
const FRENZY_RATE = 1.55;
/** The brown of her hair, used for the frenzy afterimages. */
const FRENZY_TINT = '#a5714f';
/** 秋叶原马拉松: the pose has to finish. Then walking is faster and ordinary hits don't flinch her. */
export const MARATHON_TIME = 4.5;
export const MARATHON_SPEED = 1.45;
/** 九字真言: a clean hit seals block and back-dodge for this long, refreshed by later clean hits. */
const PURGE_TIME = 3;
const SEAL_HITS = 6;
const SEAL_FINALE_KNOCK = 280;
/** 高肌肉！: seconds the flex holds, the damage bonus while it does, and the shove the pose gives the crowd. */
const MUSCLE_TIME = 7;
const MUSCLE_BONUS = .3;
const MUSCLE_REPEL_PUSH = 500;
/** 梦想即力量！: the transformation shoves like the sing, then the frenzy and the brace run together. */
const DREAM_REPEL_PUSH = 420;
/** 高音量！: anyone inside a wave gets carried along at this speed until it passes them. */
const MEGA_PUSH = 300;
/** 微笑号出航: twelve segments per body, one per interval window — the first SHIP_FULL at full
 *  damage, the rest at a fifth strength. The picture is the truth: the hull waits SHIP_HOLD,
 *  then takes SHIP_SWEEP to go fully off one side to fully off the other, and the strike point
 *  rides the visible bow, pulled back SHIP_BLANK of the picture width because the sprite's
 *  right edge is blank. Bodies in the waterline are carried at the hull's own speed. */
const SHIP_SEGMENTS = 12;
const SHIP_FULL = 6;
const SHIP_TAIL_MUL = .2;
const SHIP_BLANK = .2;
export const SHIP_HOLD = .45;
export const SHIP_SWEEP = 2;
const SHIP_PUSH = 2 * W / SHIP_SWEEP;
/** 抛球杂耍: the ball bounces between the walls, the ceiling and the floor. Every bounce
 *  re-angles the flight by up to JUGGLE_JITTER, speeds it up 20% to at most double the launch
 *  speed, and the angle is kept out of the flat and the vertical so the ball neither stalls
 *  sideways nor gets stuck bouncing in place. */
const JUGGLE_TOP = 36;
const JUGGLE_JITTER = .5;
const JUGGLE_MIN_CROSS = .35;
const JUGGLE_MIN_RISE = .25;
const JUGGLE_ACCEL = 1.2;
const JUGGLE_MAX_MUL = 2;
/** 就由我来结束一切: the cast shoves everyone inside this radius away, no damage. */
const RESOLVE_REPEL_RANGE = 190;
const RESOLVE_REPEL_PUSH = 540;
/** 求你了: the kneel holds this long after the catch, so the pause reads before the headbutt. */
const ONEGAI_PAUSE = .5;
/** 大份牛排: one bite, then the same brace as the plaster. A hit before the bite cancels both. */
const STEAK_HEAL = 40;
const STEAK_BRACE = 4;
/** 超恢复: the brace, this much hp each second, and J/K stay locked. The three end together. */
export const FEAST_TIME = 6;
export const FEAST_REGEN = 18;
/** 无敌仓库大王: damage taken while boxed — grabs and supers punch through — and hp dripped per second. */
const BOX_CUT = .5;
export const BOX_REGEN = 15;
/** 绊创膏: seconds of no-flinch and the damage cut while the brace holds. */
const BRACED_TIME = 6;
const BRACED_DAMAGE = .67;
/** 解控: every breakout cast buys one shared shockwave — no damage, no meter. The reach, the
 *  shove and the stun are identical for everyone; damage, brace, veil and a longer invuln
 *  stay on the skill as extras. Fired at the active frame, so it rides the cast's own pose. */
export const ESCAPE_RANGE = 110;
export const ESCAPE_PUSH = 560;
export const ESCAPE_STUN = .3;
export const ESCAPE_INVULN = .8;
/** 火鸟: two pillars this far ahead and two this far behind, each burning a body twice on this clock. */
const FIREBIRD_OFFSETS = [85, 170];
const FIREBIRD_TICK = .18;
/** 荆棘的蓝蔷薇: the bloom shoves like the muscle flex, then the thorns hold for the petal window. */
export const ROSE_TIME = 6;
export const ROSE_THORNS = .3;
const ROSE_REPEL_PUSH = 520;
/** 顶点: the shout carries the whole stage and flings like the shove toss, minus a notch. */
const SUMMIT_VX = 2800;
const SUMMIT_VY = -520;
/** 漆黑呐喊: the unsealed buff clock, the damage it adds, and the price when it burns out. */
export const SHOUT_TIME = 8;
export const SHOUT_BONUS = 1.2;
export const SHOUT_PRICE = .1;
/** 奇独点: the well spawns this far ahead and drags bodies toward its centre. Airborne bodies feel a fraction of it. */
const BLACKHOLE_DIST = 320;
const BLACKHOLE_RADIUS = 150;
const BLACKHOLE_PULL = 200;
/** 诗超绊: the first note clears this radius, so the one-second sing is not free to walk into. */
const POEM_REPEL_RANGE = 220;
const POEM_REPEL_PUSH = 420;
/** 我要拉黑他: seconds of total lock, and the damage cut while it holds. Only the clock lifts it. */
const BAN_TIME = 3;
const BAN_DAMAGE = .5;
/** 鼓点: beat stacks cap; each one speeds cooldowns 6% and walking 2%. */
const BEAT_MAX = 8;
/** 吉他激奏: ten waves while the key stays down; each one reaches further, hits harder, shoves harder. */
const RIFF_WAVES = 10;
const RIFF_R0 = 144, RIFF_R1 = 240;
const RIFF_D0 = 24, RIFF_D1 = 44;
const RIFF_K0 = 240, RIFF_K1 = 380;
/** 吉他激奏: the tap cools from 2s; every extra wave adds its share of the rest, so a full
 *  10-wave channel sits at 7s from cast — about 2.5s left once the strum plays out. */
const RIFF_CD_TAP = 2, RIFF_CD_MAX = 7;
/** 这次是真的在唱！: fixed-radius waves; the gauge spent on the first swing sets the tempo
 *  between the empty-bar and full-bar intervals. */
const SING_I_EMPTY = .30, SING_I_FULL = .13;
/** 韵律直觉: tap is one ring at the base cooldown; a full six-pulse channel sits at 7.5s. */
const GROOVE_WAVES = 6;
const GROOVE_CD_TAP = 3, GROOVE_CD_MAX = 7.5;
/** 韵律直觉 notes steer this many radians per second, and only on the horizontal. */
const GROOVE_TURN = 1.4;
/** 抹茶芭菲: the parfait stands this far ahead and lobs blobs on its own clock. */
const PARFAIT_DIST = 120;
/** 剪: the locked field catches this wide and this tall around the marked spot. */
const SNIP_BAND_X = 96;
const SNIP_BAND_Y = 72;
/** 寿来: the circle's default x radius, how far above the floor it still catches, and the orb clock. */
const LIFEDRAW_R = 110;
const LIFEDRAW_BAND_Y = 88;
const SOUL_ORB_TIME = 1.1;
const SOUL_ORB_POP = .18;
const SOUL_ORB_HEAL = 42;
/** Every HP recovery popup uses this light green, so the colour means healing everywhere. */
const HEAL_TEXT = '#9dffc0';
/** 哭泣的紫罗兰: the vanish holds this long between the two bursts; she is gone the whole way. */
export const VIOLET_WARP = .5;
/** 状态不好，这次不算！: hp lost within this window is on the books, and this share of it comes back. */
const EXCUSE_WINDOW = 2;
const EXCUSE_REFUND = .5;
/** 专业工种: the dash out stops this far past the body, or after this long, and she turns round. */
const SANDWICH_PASS = 80;
const SANDWICH_OUT = .3;
const SANDWICH_TURN = .06;
/** 天台是我的: the mark locks this far into the move; she is gone (above the frame) from the
 *  leap until the stomp. ROOFTOP_DIVE (clips.ts) is the second she drops back in. */
const ROOFTOP_CROUCH = .1;
const ROOFTOP_LOCK = .15;
const ROOFTOP_RISE = .3;
const ROOFTOP_TOP = 320;
/** 火的故事: the arrow is only the fuse — the blast is the one damage event. A quarter of the stage. */
const FUGA_RADIUS = 240;
const FUGA_DAMAGE = 170;
const FUGA_KNOCK = 520;
const FUGA_BURST_TIME = .6;
/** Seconds of flight before the arrow may detonate: it visibly leaves the bow, and a
    point-blank blast lands just after her cast invuln ends, so hugging the foe still burns her. */
const FUGA_FUSE = .12;
/** 甜甜圈: strawberry roots for this long; chocolate frails at this bonus for that long. */
const DONUT_ROOT = 2;
const DONUT_FRAIL = 3.5;
const DONUT_FRAIL_BONUS = .25;
const DONUT_KNOCK = 150;
/** 五冠王的威压: five waves, each wider, harder and shove-ier than the last. */
const CROWN_WAVES = 5;
const CROWN_R0 = 230, CROWN_R1 = 330;
const CROWN_D0 = 14, CROWN_D1 = 20;
const CROWN_K0 = 420, CROWN_K1 = 600;
/** 小星星: the rain lane runs ahead of her; every star rides the same down-right diagonal
    (steeper than wide, so the drift back toward the lane stays readable). Lanes overlap on
    purpose: the second sweep sits half a spacing off the first, so anyone standing inside
    the lane eats most of the rain. */
const STAR_SPACING = 56;
const STAR_VX = 340, STAR_VY = 520;
/** 星之鼓动: the star lands where the wish pinned it; the blast radius is the stun radius. */
const WISH_RADIUS = 190;
const WISH_FALL = 620;
/** The giant star rides the rain's own diagonal: it enters up-left of the mark and slides
    down-right onto it, so the smash reads as the 小星星 rain's big sister. */
const WISH_SLANT = STAR_VX / STAR_VY;
/** Multi-swing melee stamp offsets, cycled per swing. Constant: rebuilding it per step was pure churn. */
const SWING_RING = [
  { x: 76, y: -74, dir: 1 },
  { x: 6, y: -128, dir: 1 },
  { x: -42, y: -76, dir: -1 },
];

/** 哭泣的紫罗兰: she does not exist between the vanish and the reappear — no body is drawn. */
export function violetHidden(f: Fighter): boolean {
  // 帐篷出行: once the tent has dropped over her she is inside it; the tent draws in her place.
  for (const m of f.mods) if (m.kind === 'tent' && m.left > 0 && (m.acc ?? 0) < RINKO_TENT.time - RINKO_TENT.cover) return true;
  const a = f.attack;
  const hide = a ? SCRIPTS[a.skill.fx]?.hideWhile : undefined;
  if (a && hide) return hide(a);
  return !!a && !!SCRIPTS[a.skill.fx]?.hidden && a.t >= a.skill.start && a.t < a.skill.start + VIOLET_WARP;
}

/** 悲鸣: more cries as she breaks. Resolved once per cast so the shared skill stays put. */
/** Last swing wears `finale`. The caller decides when; hit() only reads the skill it was given. */
export function withFinale(s: Skill, last: boolean): Skill {
  return last && s.finale ? { ...s, ...s.finale } : s;
}

/** 削防: stamp the i-th segment's guard damage from `guardPlan`. The last entry repeats, so a
 *  longer-than-planned barrage or a late re-block never runs past the table. Delivery points call
 *  this; hit() only ever reads the resolved `guardDmg`. */
export function withGuard(s: Skill, i: number): Skill {
  if (!s.guardPlan?.length) return s;
  const v = s.guardPlan[Math.min(Math.max(0, i), s.guardPlan.length - 1)];
  return s.guardDmg === v ? s : { ...s, guardDmg: v };
}

/** Type default when the skill does not name a pose. A stun-only react is not a pose. */
function poseOf(skill: Skill): HitReact | null {
  if (skill.react?.kind) return skill.react;
  if (skill.type === 'launch') return { kind: 'float', vy: -600, stun: 1.1 };
  if (skill.type === 'grab' || skill.super || skill.type === 'upper' || skill.type === 'sweep') {
    return {
      kind: 'knockdown',
      vy: skill.type === 'upper' ? -430 : skill.type === 'sweep' ? -140 : -240,
      knocked: .72,
    };
  }
  return null;
}

/** C和弦 and 吉他激奏 keep firing past the first shots only while the attack key is still down. CPU taps. */
export function attackHeld(g: FightGame, f: Fighter): boolean {
  if (f.controller === null || !f.attack) return false;
  const code = CONTROLS[f.controller]?.attacks[f.attack.index];
  return !!code && g.keys.has(code);
}

/** 微笑大回旋: the direction held right now, for the mid-flight reversal. CPUs read 0 and dash straight. */
function heldDir(g: FightGame, f: Fighter): number {
  if (f.controller === null) return 0;
  const c = CONTROLS[f.controller];
  if (!c) return 0;
  // 混乱 swaps the stick here too, so a mid-flight steer goes the wrong way as well.
  return ((g.keys.has(c.right) ? 1 : 0) - (g.keys.has(c.left) ? 1 : 0)) * moveSign(f);
}

function syncGuitar(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  const kind = SCRIPTS[s.fx]?.guitar;
  if (!kind) return;
  let live = g.effects.find(e => e.type === kind && e.fighter === f.id);
  if (!live) {
    g.effect(kind, f.x, f.y, f.data.color, s.duration, { dir: f.facing, fighter: f.id });
    live = g.effects[g.effects.length - 1];
  }
  live.x = f.x;
  live.y = f.y;
  live.dir = f.facing;
  live.age = a.t;
  live.max = s.duration;
  live.life = Math.max(.04, s.duration - a.t);
  const phase = attackPhase(a).phase;
  live.col = phase === 'windup' ? 0 : phase === 'recover' ? 2 : 1;
}

export function wailShots(hp: number, max: number): number {
  const ratio = max > 0 ? hp / max : 1;
  if (ratio > .75) return 1;
  if (ratio > .5) return 2;
  if (ratio > .25) return 3;
  return 4;
}

/** 吉他激奏: the wave fired at index i, with its own reach, damage and shove. */
export function riffShot(s: Skill, i: number): Skill {
  const k = i / (RIFF_WAVES - 1);
  const lerp = (a: number, b: number) => a + (b - a) * k;
  return {
    ...s,
    range: Math.round(lerp(RIFF_R0, RIFF_R1)),
    damage: Math.round(lerp(RIFF_D0, RIFF_D1)),
    knock: Math.round(lerp(RIFF_K0, RIFF_K1)),
  };
}

/** 五冠王的威压: the wave fired at index i, with its own reach, damage and shove. */
export function crownShot(s: Skill, i: number): Skill {
  const k = i / (CROWN_WAVES - 1);
  const lerp = (a: number, b: number) => a + (b - a) * k;
  return {
    ...s,
    range: Math.round(lerp(CROWN_R0, CROWN_R1)),
    damage: Math.round(lerp(CROWN_D0, CROWN_D1)),
    knock: Math.round(lerp(CROWN_K0, CROWN_K1)),
  };
}

/** 甜甜圈: the flavour is rolled at the cast into a per-shot copy, so the shared skill stays put. */
function donutVariant(g: FightGame, s: Skill): Skill {
  return g.random() < .5
    ? { ...s, fx: 'donut-straw', knock: 0, knockOnBlock: true, control: true, root: DONUT_ROOT, rootBreak: 0, rootPin: true }
    : { ...s, fx: 'donut-choc', frail: DONUT_FRAIL, frailBonus: DONUT_FRAIL_BONUS, knock: DONUT_KNOCK };
}

export interface HitSource { hit: Set<number>; pierce?: boolean }

/** A hit or a grab eats the buffer. A breakout press stays, so the escape can still come out. */
export function retainEscape(f: Fighter, superHit = false): void {
  if (superHit) f.hitBySuper = true;
  if (!f.queue.length) return;
  if (!skillsOf(f).some(s => s.breakout)) { f.queue.length = 0; return; }
  const skills = skillsOf(f);
  let w = 0;
  for (let i = 0; i < f.queue.length; i++) if (skills[f.queue[i].index]?.breakout) f.queue[w++] = f.queue[i];
  f.queue.length = w;
}

/** A reversal cuts into ordinary attacks, even ones with timed invuln. */
function cuts(blow: { pierce?: boolean } | undefined, defender: Fighter): boolean {
  return !!blow?.pierce && !!defender.attack && !defender.attack.pierce && defender.attack.skill.invuln !== 'cast';
}

/** 减速: one writer, so a block and a clean hit cannot drift apart. */
function applySlow(defender: Fighter, skill: Skill): void {
  if (!skill.slow) return;
  addMod(defender, 'slow', skill.slow, {
    v: skill.slowMul ?? .6,
    jump: skill.slowJump ?? .75,
    atk: skill.slowAtk ?? 1,
    mark: skill.slowMark,
  });
}

/** 忍法·隐身术. Grabs, supers and anything that applies 定身 always connect.
 *  J / K miss at VEIL_NORMAL, projectiles at VEIL_SHOT. */
function veilMiss(g: FightGame, defender: Fighter, skill: Skill): boolean {
  const m = defender.mods.find(x => x.kind === 'veil' && x.left > 0);
  if (!m) return false;
  if (skill.type === 'grab' || skill.super || (skill.root ?? 0) > 0) return false;
  const chance = skill.type === 'projectile' ? VEIL_SHOT : skill.key === 'J' || skill.key === 'K' ? VEIL_NORMAL : 0;
  if (chance <= 0) return false;
  return g.random() < chance;
}

/** 舞台装置: this share of damage taken by the device is borne by its summoner. */
const APPARATUS_SHARE = .8;

/** Result-screen ledger: actual enemy hp loss, and the hit that eliminated the team. */
function noteBlow(g: FightGame, attacker: Fighter, defender: Fighter, move: string, lost: number, skill?: Skill): void {
  if (lost <= 0 || !g.isEnemy(attacker, defender)) return;
  g.dealt[attacker.team] = (g.dealt[attacker.team] ?? 0) + lost;
  if (defender.hp <= 0 && !defender.minion && !defender.echo && !defender.mob && !g.teamAlive(defender.team)) {
    g.roundFin[defender.team] = move;
    // 必杀收尾：不看招式名，看这一下是不是必杀状态里打出来的（ult.ts）。
    const by = ultSource(g, attacker, skill);
    g.roundFinUlt[defender.team] = !!by;
    g.roundFinBy[defender.team] = by?.id ?? -1;
  }
}

/** 状态不好，这次不算！: one line in the ledger. Only hit() calls it, so the refund sees every source once. */
function noteDamage(g: FightGame, f: Fighter, lost: number): void {
  if (lost <= 0) return;
  const log = f.dmgLog;
  let drop = 0;
  while (drop < log.length && log[drop].t < g.age - EXCUSE_WINDOW) drop++;
  if (drop) log.splice(0, drop);
  log.push({ t: g.age, dmg: lost });
}

/** 麦子越踩越坚强 (data: CharacterData.wheat): a heavy burst of damage may stand her back up. The window can
 *  only look back as far as the ledger keeps (EXCUSE_WINDOW). A dead body never rolls. */
function wheatRoll(g: FightGame, f: Fighter): void {
  const spec = f.data.wheat;
  if (!spec || f.hp <= 0) return;
  const from = Math.max(g.age - Math.min(spec.window, EXCUSE_WINDOW), f.wheatFrom);
  let sum = 0;
  for (const e of f.dmgLog) if (e.t >= from) sum += e.dmg;
  if (sum < spec.share * f.data.hp) return;
  f.wheatFrom = g.age + 1e-6;
  if (g.random() >= spec.chance) return;
  const heal = Math.round(spec.heal * f.data.hp);
  f.hp = Math.min(f.data.hp, f.hp + heal);
  addMod(f, 'incoming', spec.time, { v: 1 - spec.cut, tag: 'wheat', mark: 'wheat' });
  g.effect('wheat-rise', f.x, FLOOR, '#ffd36a', 1.4, { radius: 64 });
  g.text('+' + heal, f.x, f.y - 150, '#9dff9a', .8, 20);
  g.text('麦子越踩越坚强', f.x, f.y - 214, '#ffd36a', 1.2, 18);
}

/** hp lost to hit() inside the refund window. */
export function recentDamage(g: FightGame, f: Fighter): number {
  let sum = 0;
  for (const e of f.dmgLog) if (e.t >= g.age - EXCUSE_WINDOW) sum += e.dmg;
  return sum;
}

/** The keys of the four specials (U I O L), whose clean hits can upgrade a curse declared with upBy. */
const SPECIAL_HIT_KEYS = new Set(['U', 'I', 'O', 'L']);
/** 珍稀动物认证: one of her specials lands on a body wearing her base tag — it becomes the upgrade, fresh
 *  clock. Data-driven: the spec is whichever of the attacker's moves declares `curse.upBy`. */
function upgradeOwnCurse(defender: Fighter, attacker: Fighter): void {
  const c = skillsOf(attacker).find(s => s.curse?.upBy === 'specials')?.curse;
  if (!c?.up) return;
  const from = c.own ? attacker.id : undefined;
  const base = defender.mods.find(m => m.kind === c.kind && m.tag === 'curse:' + (c.mark ?? '') && m.left > 0 && m.from === from);
  if (!base) return;
  base.left = 0;
  addMod(defender, c.kind, c.time, { v: c.kind === 'dmgDealt' ? c.up.v - 1 : c.up.v, tag: 'curse:' + c.up.mark, mark: c.up.mark, from });
}

export function hit(g: FightGame, attacker: Fighter, defender: Fighter, skill: Skill, source: HitSource, originX = attacker.x): boolean {
  // friendly is the one blast that reads everyone on the field (火的故事).
  const blast = !!skill.friendly;
  if ((!g.isEnemy(attacker, defender) && !blast) || defender.echo || defender.hp <= 0 || source.hit.has(defender.id)) return false;
  if (isInvulnerable(defender) && !cuts(source, defender)) return false;
  if (g.netRole === 'guest') {
    // Guest local pre-animation: play contact feel and send a hit claim, while the host arbitrates hp and knockback.
    source.hit.add(defender.id);
    const dir = defender.x >= originX ? 1 : -1;
    const effLen = g.effects.length;
    g.audio.play(skill.super ? 'super' : 'hit', attacker.id);
    if (!skill.noSparks) {
      g.sparks(defender.x - dir * 20, defender.y - bodyLift(defender) - 85, attacker.data.color, 8, .65);
      g.effect('hit', defender.x - dir * 20, defender.y - bodyLift(defender) - 85, attacker.data.color, .18, { radius: 36 });
    }
    for (let i = effLen; i < g.effects.length; i++) g.effects[i].local = true;
    g.hitstop = skill.react?.kind === 'none' ? 0 : .025;
    g.onClaimHit?.(attacker.attack?.index ?? 0, attacker.x, defender.x);
    return true;
  }
  // 忍法·隐身术: normals and shots roll once per swing. Marking the hit set is what keeps a
  // multi-frame dash from rolling every tick until the miss chance becomes always or never.
  if (veilMiss(g, defender, skill)) {
    source.hit.add(defender.id);
    g.text('打空', defender.x, defender.y - 170, '#efe8ff', .4, 16);
    return false;
  }
  // 微醺醉拳: a ready sway leans the whole hit off her — no damage, no flinch. Grabs, supers and ticks still land.
  if (g.isEnemy(attacker, defender) && skill.type !== 'grab' && !skill.super && !skill.dot && swayOff(g, defender, attacker)) {
    source.hit.add(defender.id);
    return false;
  }
  source.hit.add(defender.id);
  // 音浪无双杂兵：一招里第一只照常给顿帧和反馈，其余走轻量分支（见下方 crowd 的几处）。
  const crowd = !!defender.mob && !!g.musou;
  const crowdFirst = crowd && g.musou!.firstCrowdHit(source.hit);
  // 铁壁 (ai.ts): a mashed jab meets a guard that should not be up yet. Out of hitstun, turned
  // to face it, guard topped so it cannot break; mid-counter it is a silent armour instead (below).
  const wall = walled(g, defender, attacker, skill) && defender.knocked <= 0 && defender.y >= FLOOR - .1;
  const wallGuard = wall && !defender.attack;
  const wallArmour = wall && !!defender.attack;
  // Counted after the wall check, so the contact that arms it still lands as it would have.
  noteJab(g, defender, attacker, skill);
  if (wallGuard) {
    defender.stun = 0;
    defender.facing = originX > defender.x ? 1 : -1;
    defender.blocking = true;
    defender.ai.block = Math.max(defender.ai.block, .12);
    defender.guard = Math.max(defender.guard, 40);
  }
  // 我会保护小睦: every hitstun this defender takes runs through the stack multiplier.
  const hitStun = (v: number) => v * defender.stunMul;
  const wasRooted = defender.root > 0;
  const wasDown = defender.knocked > 0;
  const attackingMove = SCRIPTS[skill.fx];
  let brokenRoot: string | undefined;
  const wasSlow = defender.slow > 0;
  let holdStill = wasRooted;
  const dir = defender.x >= originX ? 1 : -1;
  const inFront = defender.facing === -dir;
  const isGrab = skill.type === 'grab';
  const blocked = defender.blocking && inFront && defender.guard > 0 && !isGrab && !skill.noBlock
    && !(skill.noBlockSlow && defender.slow > 0);
  // Super armour: an endure move in wind-up eats one strike. 恐湖 and 哈？ keep it through the hit. Grabs and supers still go through.
  const armour = defender.attack;
  const defendingMove = armour ? SCRIPTS[armour.skill.fx] : undefined;
  // 好痛……♡: a melee swing that finds her lying in the act springs the trap — no damage, no flinch,
  // the script takes the swing over. A counter may return false to let this hit land (the tap already
  // left the act). A shot catches her for real: the act is dropped and it lands.
  const feint = armour && armour.t < armour.skill.start && (armour.mode ?? 0) === 0 ? defendingMove?.counter : undefined;
  if (feint && g.isEnemy(attacker, defender) && !isGrab && !skill.super && !skill.dot && !blocked && !cuts(source, defender)) {
    if (skill.type === 'projectile' && defendingMove?.parryShot) {
      defendingMove.parryShot(g, defender, attacker, armour!);
      if ('life' in source) (source as { life: number }).life = 0;
      return false;
    }
    if (skill.type === 'projectile') armour!.endure = 0;
    else if (feint(g, defender, attacker, armour!) !== false) return false;
  }
  // 一肩扛下: each live charge eats one whole hit — no damage, no flinch. Grabs and supers go
  // through. The last charge to break drops her where she stands (the voice that gave out).
  if (!blocked && !isGrab && !skill.super && !skill.dot && !cuts(source, defender) && g.isEnemy(attacker, defender)) {
    const load = defender.mods.find(m => m.kind === 'burden' && m.left > 0 && (m.v ?? 0) > 0);
    if (load) {
      load.v = (load.v ?? 1) - 1;
      g.effect('burden-break', defender.x, defender.y - BURDEN_Y, defender.data.color, .45, { n: load.v, follow: defender.id, ox: 0, oy: -BURDEN_Y });
      g.hitstop = Math.max(g.hitstop, .04);
      g.audio.play('block', attacker.id);
      if (load.v <= 0) {
        load.left = 0;
        defender.stun = BURDEN_COLLAPSE * defender.stunMul;
        defender.attack = null;
        retainEscape(defender);
        g.effect('burden-collapse', defender.x, defender.y - 150, '#c9cfe0', BURDEN_COLLAPSE, { follow: defender.id, ox: 0, oy: -150 });
        g.text('……唱不出来了', defender.x, defender.y - 205, '#c9cfe0', 1, 17);
      } else {
        g.text('扛住', defender.x, defender.y - 190, defender.data.color, .4, 16);
      }
      return true;
    }
  }
  const rippleLive = !!armour && !!armour.skill.holdEndure && armour.t < armour.skill.duration - .22;
  const endured = !cuts(source, defender) && !blocked && !!armour && armour.endure > 0 && (rippleLive || armour.t < armour.skill.start) && !isGrab && !skill.super;
  // 绊创膏: the buffed fighter eats the damage without the flinch. Grabs and supers ignore the plaster.
  const braceMod = defender.mods.find(m => m.kind === 'brace' && m.left > 0);
  const brace = braceMod ? braceMod.v ?? BRACED_DAMAGE : armour ? defendingMove?.brace?.(armour) : undefined;
  const braced = !blocked && brace != null && !isGrab && !skill.super;
  // 秋叶原马拉松: same no-flinch as the plaster, without the damage cut or the halved knockback.
  // 全力碰撞 wears that for the pose itself, not as a buff that outlives the move.
  const poised = !blocked && (wallArmour || has(defender, 'poise') || !!defendingMove?.poise) && !isGrab && !skill.super;
  // 梦想即力量！: the frenzy brace is true super armour — only the control set (grabs, the
  // roots, the ban) staggers her. Supers lose their pierce and the combo escape never fires.
  // 满月嚎叫 wears the same brace for the howl itself, and it ends when the howl does.
  const howling = !!defender.attack?.skill.superArmor;
  const superBrace = !blocked && !isGrab && !skill.control
    && ((brace != null && defender.frenzy > 0) || howling);
  let damage = skill.damage * attacker.data.power * (defender.data.trait === 'armor' ? .95 : 1)
    * dmgTakenMul(defender, { grab: isGrab, superHit: !!skill.super, superBrace, brace, fallback: BRACED_DAMAGE })
    * incomingMul(defender, attacker.id) * defender.takenMul
    * (defender.ban > 0 ? BAN_DAMAGE : 1) * attacker.baseDmgMul * attacker.dmgMul * dmgDealtMul(attacker)
    * (defender.frail > 0 ? 1 + defender.frailBonus : 1)
    // 一人二役: the form that is up on either side.
    * (formTune(attacker)?.dmgDealt ?? 1) * (formTune(defender)?.dmgTaken ?? 1);
  // 堕天: below half health the attacker swings harder; 这是最后通牒: a defender under a quarter takes more.
  if (attacker.lowHpDmg > 0 && attacker.hp < attacker.data.hp * .5) damage *= 1 + attacker.lowHpDmg;
  if (defender.executeDmg > 0 && defender.hp < defender.data.hp * .25) damage *= 1 + defender.executeDmg;

  // 直接无限大: ordinary hits are written on the bill and do not flinch. Grabs and the
  // control set (root, ban) still land now, so they are not also billed.
  const control = isGrab || !!skill.control;
  const quiet = skill.react?.kind === 'none';
  let crit = false;
  if (!blocked && has(defender, 'debt') && !control) {
    if (!quiet) {
      attacker.combo = attacker.comboTime > 0 ? attacker.combo + 1 : 1;
      attacker.comboTime = 1.3 + attacker.comboTimeBonus;
      attacker.hitCount++;
      g.totalHits[attacker.id]++;
      if (g.firstHitBy < 0) g.firstHitBy = attacker.id;
      g.maxCombo[attacker.id] = Math.max(g.maxCombo[attacker.id], attacker.combo);
      damage *= Math.max(.4, 1 - (attacker.combo - 1) * attacker.comboDecay);
    }
    const rounded = Math.round(damage);
    addDebt(defender, rounded);
    defender.hitFlash = .08;
    if (!quiet) {
      const rushBonus = attacker.data.trait === 'rush' && attacker.hitCount % 3 === 0 ? 14 : 0;
      gainEnergy(attacker, (skill.gain ?? (skill.super ? 2 : 9)) + rushBonus);
    }
    g.audio.play(quiet ? 'key' : 'hit', attacker.id);
    g.text('-' + rounded, defender.x, defender.y - 160, '#f4b4c8', .45, 18);
    return true;
  }

  let perfect = false;
  if (blocked) {
    const fullHit = damage;
    // 完美格挡: the hit landed inside the blocker's timing window. No guard spent, no blockstun,
    // meter swings toward the blocker, a close swinger staggers, a blocked shot answers with an orb.
    perfect = defender.parry > 0 || cpuParries(g, defender);
    const chip = skill.blockMul ?? (skill.super ? .24 : .13);
    damage *= perfect ? (skill.super ? Math.min(chip, PARRY_SUPER_CHIP) : 0) : chip;
    if (!perfect) defender.guard -= skill.guardDmg ?? (skill.super ? 42 : skill.type === 'heavy' ? 26 : 15);
    if (!quiet && !perfect) defender.stun = hitStun(.075);
    defender.blockTap = 1;
    gainEnergy(defender, perfect ? PARRY_GAIN : 5);
    if (!perfect) gainEnergy(attacker, 4);
    // 打气: blocking taps the gauge per the defender's own spec.
    if (defender.data.gauge?.onBlock) gainGauge(defender, defender.data.gauge.onBlock);
    // 远程反制：挡下投掷物按其伤害削减对方的气，静默结算，不跳字。
    // 剪 is a trap and 火的故事 is her own blast: neither siphons meter for being blocked.
    if (skill.type === 'projectile' && !skill.noSiphon) attacker.energy = clamp(attacker.energy - fullHit * (perfect ? PARRY_SIPHON : GUARD_DRAIN), 0, attacker.energyMax);
    if (wallGuard) { defender.ai.block = 0; defender.ai.wait = 0; defender.stun = Math.min(defender.stun, .03); }
    if (perfect) {
      defender.parry = 0;
      defender.parryLock = 0;
      if (skill.type === 'projectile') {
        if (!skill.parryOrb && defender.parryOrbCd <= 0) { defender.parryOrbCd = PARRY_ORB_CD; counterOrb(g, defender); }
      } else {
        attacker.energy = clamp(attacker.energy - PARRY_DRAIN, 0, attacker.energyMax);
        if (!skill.super && attacker !== defender && Math.abs(attacker.x - defender.x) < PARRY_STAGGER_REACH) {
          attacker.parried = Math.max(attacker.parried, PARRY_STAGGER * attacker.stunMul);
        }
      }
      g.effect('parry', defender.x + defender.facing * 28, defender.y - bodyLift(defender) - 80, '#8fe6ff', .3, { radius: 58 });
      g.sparks(defender.x + defender.facing * 34, defender.y - bodyLift(defender) - 85, '#bff4ff', 10, .8);
      g.audio.play('parry', attacker.id);
      g.text('完美格挡', defender.x, defender.y - 175, '#bff4ff', .5, 20);
    } else {
      guardFlash(g, defender, defender.x - dir * 30, -dir);
      // 蝶变: the slow sticks through a block. 花道·缠 leaves the flag unset.
      if (skill.slowOnBlock) applySlow(defender, skill);
      // 异常 a guard only shortens (StatusApply.onBlock). A perfect block never reaches this branch.
      applyStatusBlocked(g, attacker, defender, skill);
      g.audio.play('block', attacker.id);
      g.text('格挡', defender.x, defender.y - 170, '#91eaff', .35, 16);
    }
    // 彩虹色: steering a hit into the guard is a happy moment for the blocker.
    rainbowRoll(g, defender);
    if (defender.guard <= 0) {
      defender.guard = 0;
      defender.stun = hitStun(.9);
      defender.guardBroken = 1.2;
      defender.blocking = false;
      retainEscape(defender);
      defender.jumpRequest = false;
      defender.jumpBuffer = 0;
      defender.dodgeRequest = false;
      defender.dodgeBuffer = 0;
      defender.blockBuffer = 0;
      defender.blockLeft = 0;
      g.text('破防!', defender.x, defender.y - 200, SIDE[0], .8, 30);
      // 彩虹色: cracking the guard open is a happy moment for the swinger.
      rainbowRoll(g, attacker);
    }
  } else if (!quiet) {
    attacker.combo = attacker.comboTime > 0 ? attacker.combo + 1 : 1;
    attacker.comboTime = 1.3 + attacker.comboTimeBonus;
    attacker.hitCount++;
    g.totalHits[attacker.id]++;
    if (g.firstHitBy < 0) g.firstHitBy = attacker.id;
    g.maxCombo[attacker.id] = Math.max(g.maxCombo[attacker.id], attacker.combo);
    // 彩虹色: the tenth clean hit of a string always pays, sharing the same cooldown.
    if (attacker.combo === 10) rainbowRoll(g, attacker, true);
    damage *= Math.max(.4, 1 - (attacker.combo - 1) * attacker.comboDecay);
    // 最喜欢闪闪发光的东西！: unblocked hits only, and the damage number prints one size up.
    crit = attacker.critChance > 0 && g.random() < attacker.critChance;
    if (crit) damage *= 1.5;
    // 小摩卡要上了: one flat extra chunk when the body was already slowed. This hit's own slow does not count.
    if (wasSlow && skill.slowBonus) damage += skill.slowBonus;
    // 一肩扛下, carried through: the charges she never had to spend land as aftershocks on this hit.
    const quake = attacker.mods.find(m => m.kind === 'quake' && m.left > 0);
    if (quake) {
      const n = quake.acc ?? 0;
      quake.left = 0;
      damage += QUAKE_DAMAGE * n;
      g.effect('quake', defender.x, defender.y - 85, attacker.data.color, .55, { n, radius: 46 });
      g.shake = Math.max(g.shake, 6);
    }
    // 鼓点: a clean hit adds a beat; taking one shakes two off.
    if (attacker.data.trait === 'beat') attacker.beatStacks = Math.min(BEAT_MAX, attacker.beatStacks + 1);
    if (defender.data.trait === 'beat') defender.beatStacks = Math.max(0, defender.beatStacks - 2);
    defender.hitFlash = .13;
    if (endured && armour) {
      if (!armour.skill.holdEndure) armour.endure--;
      g.text('霸体', defender.x, defender.y - 195, '#ffd27a', .5, 18);
    } else if (braced || superBrace || poised) {
      // 绊创膏: the hit lands, nothing flinches, and the combo escape below still applies.
      // The dream brace is stronger: no escape either, just the throttled golden absorb.
      if (superBrace) {
        if (defender.braceFx <= 0) g.text('霸体', defender.x, defender.y - 195, '#ffd27a', .5, 18);
        defender.braceFx = .3;
      } else if (!wallArmour && attacker.combo >= defender.escapeCombo) {
        defender.invuln = .48;
        defender.vx = dir * 470;
        defender.stun = hitStun(.24);
        g.text('脱离连段', defender.x, defender.y - 195, SIDE[1], .7, 16);
      }
    } else {
      if (wasRooted && defender.rootBreak > 0 && skill.fx !== defender.rootFx) {
        // The root's own follow-up segments (微笑号 waves and friends) do not break it;
        // only outside hits count toward the early shake-off.
        defender.rootHits++;
        if (defender.rootHits >= defender.rootBreak) {
          brokenRoot = defender.rootFx;
          defender.root = 0;
          defender.rootHits = 0;
          holdStill = false;
        }
      }
      // 音浪无双：已经抡起来的杂兵挨一下不踩拍的轻击不会被打断（导演判定），照样砸下来。
      if (crowd && g.musou!.keepSwing(defender, attacker, skill)) { /* 照常掉血，不打断 */ }
      else {
        defender.stun = hitStun(skill.react?.stun ?? (skill.type === 'light' ? .28 : skill.super ? .42 : .37));
        defender.attack = null;
      }
      // Follow-ups keep the escape armed. Only a super raises the flag; it drops when the lock ends.
      retainEscape(defender, !!skill.super);
      defender.jumpRequest = false;
      defender.jumpBuffer = 0;
      defender.dodgeRequest = false;
      defender.dodgeBuffer = 0;
      defender.blockBuffer = 0;
      defender.blockLeft = 0;
      defender.blocking = false;
      // 花道·缠: a soft control that rides the same clean-hit gate as the root — braced and
      // poised bodies never reach this branch, so they shrug it off too.
      applySlow(defender, skill);
      // 异常: data on the skill, the same clean-hit gate as 减速 and 定身. A freeze holds the body
      // still and takes the place of the hit's own pose.
      const status = skill.status;
      const froze = status?.length && applyStatus(g, attacker, defender, skill, attackingMove?.hitStatus?.(g, defender, status, attacker) ?? status);
      if (froze) {
        defender.stun = hitStun(.25);
        holdStill = true;
      } else if (skill.root && !wasRooted) {
        // 定身: the parameterized control. root seconds and the tier come from the skill,
        // rootBreak clean hits shake it off early (default 2, 0 holds to the clock),
        // rootPin freezes the body in place.
        defender.root = skill.root;
        defender.rootLevel = skill.rootLevel ?? 'move';
        defender.rootBreak = skill.rootBreak ?? 2;
        defender.rootHits = 0;
        defender.rootFx = skill.fx;
        defender.rootMark = '';
        defender.dodge = 0;
        defender.stun = hitStun(.25);
        if (skill.rootPin) {
          defender.vy = 0;
          defender.knocked = 0;
          holdStill = true;
        }
        g.text('定身!', defender.x, defender.y - 195, '#ffd27a', .6, 20);
      } else {
        const posed = attackingMove?.hit?.(g, attacker, defender, source, dir);
        if (posed === 'still') holdStill = true;
        if (!posed) {
        const pose = poseOf(skill);
        if (pose?.clearRoot) {
          defender.root = 0;
          defender.rootHits = 0;
          defender.rootLevel = 'move';
          holdStill = false;
        }
        if (pose?.kind === 'stand' || pose?.kind === 'pin') {
          defender.vy = pose.vy ?? 0;
          defender.knocked = pose.knocked ?? 0;
          if (pose.stun != null) defender.stun = hitStun(pose.stun);
          if (pose.holdStill) holdStill = true;
        } else if (pose?.kind === 'float') {
          // Float, not knockdown: the defender stays hittable until they land.
          defender.vy = pose.vy ?? -600;
          defender.stun = hitStun(pose.stun ?? 1.1);
          g.text('浮空!', defender.x, defender.y - 200, '#ffd27a', .6, 20);
        } else if (pose?.kind === 'knockdown' || pose?.kind === 'launch') {
          if (pose.snapFloor) defender.y = FLOOR;
          defender.vy = pose.vy ?? 0;
          defender.knocked = pose.knocked ?? .72;
          defender.downTime = 0;
          if (pose.stun != null) defender.stun = hitStun(pose.stun);
          if (pose.holdStill) holdStill = true;
          // 彩虹色: putting the opponent on the floor is a happy moment.
          rainbowRoll(g, attacker);
        }
        }
      }
      if (!blocked && skill.air && defender.y < FLOOR - .5) {
        // Juggle: an air normal pops a floating victim slightly upward and locks them briefly.
        // Small enough that the attacker still has to land; combo escapes past the threshold still break out.
        defender.vy = Math.min(defender.vy, -80);
        defender.stun = Math.max(defender.stun, hitStun(.4));
      }
      // 音浪无双：主角的连击数被一整片杂兵和武器刷得很高，Boss 的脱离连段只数打在她自己身上的连段。
      if (!defender.mob && (g.musou?.boss === defender ? g.musou.bossCombo(defender) : attacker.combo) >= defender.escapeCombo) {
        defender.invuln = .48;
        defender.vx = dir * 470;
        defender.stun = hitStun(.24);
        g.text('脱离连段', defender.x, defender.y - 195, SIDE[1], .7, 16);
      }
    }
    const rushBonus = attacker.data.trait === 'rush' && attacker.hitCount % 3 === 0 ? 14 : 0;
    // 音浪无双：一招打中一片时回气按人头会瞬间灌满，杂兵只给三成。
    gainEnergy(attacker, ((skill.gain ?? (skill.super ? 2 : 9)) + rushBonus) * (crowd ? .3 : 1));
    gainEnergy(defender, 7);
    // 打气: clean hits charge both sides per the gauge spec. The composer's quiet ticks skip it,
    // and a move can opt itself out (the song must not refill the bar it spent).
    if (attacker.data.gauge?.onHitDealt && !skill.noGauge) gainGauge(attacker, attacker.data.gauge.onHitDealt);
    if (defender.data.gauge?.onHitTaken) gainGauge(defender, defender.data.gauge.onHitTaken);
    if (skill.drain) {
      defender.energy = clamp(defender.energy - skill.drain, 0, defender.energyMax);
      g.text(`-${skill.drain} 气`, defender.x, defender.y - 135, '#ffd27a', .6, 16);
    }
    // 音浪无双：同一招打中第二只起不再逐只出声、飘伤害数字、放大火花，否则一片杂兵会把画面糊满。
    // 音浪无双的人群命中声由导演按「一招一声、限频、分轻重」排（musou/director.ts cue），这里不再叠方波。
    if (!crowd) g.audio.play('hit', attacker.id);
    if (!g.musou) g.text('-' + Math.round(damage), defender.x + dir * 15, defender.y - 160, skill.super ? SIDE[attacker.team] : '#fff', .65, (skill.super ? 30 : 23) + (crit ? 6 : 0));
    if (!skill.noSparks) {
      g.sparks(defender.x - dir * 23, defender.y - bodyLift(defender) - (crowd ? 45 : 85), attacker.data.color, crowd ? (crowdFirst ? 12 : 5) : skill.super ? 36 : 18, skill.super ? 1.6 : 1);
      if (!crowd || source.hit.size <= 3) g.effect('hit', defender.x - dir * 23, defender.y - bodyLift(defender) - (crowd ? 45 : 85), attacker.data.color, .25, { radius: crowd ? 40 : skill.super ? 90 : 48 });
    }
    if (skill.frail) {
      const fresh = defender.frail <= 0;
      const bonus = skill.frailBonus ?? 0;
      if (fresh || bonus >= defender.frailBonus) defender.frailBonus = bonus;
      const calm = skill.laugh ? defender.data.unfazed?.laughFrail ?? 1 : 1;
      defender.frail = Math.max(defender.frail, skill.frail * calm);
      if (fresh) g.text('脆弱', defender.x, defender.y - 195, '#ffb4c8', .6, 18);
    }
    // 飘了 / 主角: the clean hit lays a mod on the defender. Data only; the mark picks the graphic.
    if (skill.curse) {
      const c = skill.curse;
      const from = c.own ? attacker.id : undefined;
      const live = (mark: string | undefined) => defender.mods.find(m => m.kind === c.kind && m.tag === 'curse:' + (mark ?? '') && m.left > 0 && m.from === from);
      // 珍稀动物认证: a second clean hit while the tag is up turns it into the upgrade (and the upgrade only refreshes).
      const base = live(c.mark);
      const step = c.up && (base || live(c.up.mark)) ? c.up : undefined;
      const mark = step ? step.mark : c.mark;
      const v = step ? step.v : c.v;
      if (step && base) base.left = 0;
      const fresh = !step && !base;
      addMod(defender, c.kind, c.time, { v: c.kind === 'dmgDealt' ? v - 1 : v, tag: 'curse:' + (mark ?? ''), mark, from });
      if (fresh && c.text) g.text(c.text, defender.x, defender.y - 212, attacker.data.color, .8, 20);
    } else if (!skill.air && SPECIAL_HIT_KEYS.has(skill.key)) {
      upgradeOwnCurse(defender, attacker);
    }
  } else {
    crit = attacker.critChance > 0 && g.random() < attacker.critChance;
    if (crit) damage *= 1.5;
    if (wasSlow && skill.slowBonus) damage += skill.slowBonus;
    g.audio.play('key', attacker.id);
    if (Math.round(damage) > 0) g.text('-' + Math.round(damage), defender.x + dir * 8, defender.y - 148, '#fff', .35, 16);
  }

  // 舞台装置: most of a hit on the device is borne by the body that summoned it. The share is
  // pure hp loss on the owner — no stagger, no hit reactions — and the total damage is unchanged.
  let deviceHpLoss = damage;
  if (defender.apparatus && defender.summoner != null) {
    const owner = g.fighterById(defender.summoner);
    if (owner && owner.hp > 0) {
      const before = owner.hp;
      owner.hp = clamp(owner.hp - damage * APPARATUS_SHARE, 0, owner.data.hp);
      noteBlow(g, attacker, owner, skill.name, before - owner.hp, skill);
      deviceHpLoss = damage * (1 - APPARATUS_SHARE);
    }
  }
  const hpBefore = defender.hp;
  defender.hp = clamp(defender.hp - deviceHpLoss, 0, defender.data.hp);
  // 狼王来了: while it holds, a hit cannot take the last point. The relapse is not a hit, so it still can.
  if (has(defender, 'undying')) defender.hp = Math.max(Math.min(1, hpBefore), defender.hp);
  if (!defender.mob) noteDamage(g, defender, hpBefore - defender.hp);
  if (hpBefore > defender.hp) for (const m of defender.mods) if (m.left > 0) m.hurt?.(g, defender, attacker, blocked);
  if (hpBefore > defender.hp && !defender.mob) wheatRoll(g, defender);
  if (defender.hp <= 0 && defender.deathSave > 0) {
    // 想成为人类: lethal damage stops at 1 hp, spends a charge, and clears the hit's locks. One sparks, no text.
    defender.deathSave--;
    defender.hp = 1;
    defender.invuln = 1.5;
    defender.stun = 0;
    defender.knocked = 0;
    defender.downTime = 0;
    g.sparks(defender.x, defender.y - 80, defender.data.color);
  } else if (defender.hp <= 0 && g.musou && defender === g.fighters[0] && g.musou.guardLethal(g, defender)) {
    // 音浪无双 · 一线生机窗口防猝死闸门：锁在 1 HP + 震退 + 短无敌，不回血。
  } else if (defender.hp <= 0 && attacker.vainDmg > 0) {
    // 因为我爱慕虚荣: the first kill of the round arms the bonus until resetRound rebuilds the fighters.
    attacker.dmgMul *= 1 + attacker.vainDmg;
    attacker.energyMul *= 1 + attacker.vainEnergy;
    attacker.vainDmg = 0;
    attacker.vainEnergy = 0;
  }
  noteBlow(g, attacker, defender, skill.name, hpBefore - defender.hp, skill);
  // 潜在表明: a quiet cut of the damage dealt comes back as healing, capped at max health.
  // 起死开战: the window's lifesteal mod rides on top of the challenge-deck field.
  // 音浪无双里打杂兵的吸血只算一成半：一招打一片，照原样吸血会回满，血量就不再累积。
  const steal = (attacker.lifesteal + lifestealOf(attacker)) * (defender.mob ? .15 : 1);
  if (steal > 0 && damage > 0) attacker.hp = Math.min(attacker.data.hp, attacker.hp + damage * steal);
  // 竟敢无视灯: melee hits pain the attacker back — pure hp loss, no stagger, no fx, it can kill.
  const attackerFloor = has(attacker, 'undying') ? 1 : 0;
  const beforeReflect = attacker.hp;
  if (defender.thorns > 0 && skill.type !== 'projectile' && damage > 0) attacker.hp = Math.max(attackerFloor, attacker.hp - damage * defender.thorns);
  // 我可是很脆弱的哦: every source pays back a share, projectiles and grabs included.
  const reflect = reflectAmount(defender);
  if (reflect > 0 && damage > 0) attacker.hp = Math.max(attackerFloor, attacker.hp - damage * reflect);
  noteBlow(g, defender, attacker, '', beforeReflect - attacker.hp);
  const rawKnock = skill.knock ?? (skill.type === 'light' ? 95 : skill.super ? 340 : 235);
  const knock = blocked && !skill.knockOnBlock ? 75 : rawKnock;
  if (!quiet && !attackingMove?.noKnock && defender.invuln <= 0 && !endured) defender.vx = dir * knock * (braced || superBrace ? .5 : 1);
  else if (skill.react?.forceKnock) defender.vx = dir * knock;
  if (holdStill) { defender.vx = 0; defender.vy = 0; }
  if (!crowd || crowdFirst) g.shake = quiet ? 0 : blocked ? (perfect ? 3 : 2) : skill.shake ?? (skill.super ? 12 : skill.type === 'heavy' ? 7 : 4);
  const juggleHit = !blocked && !!skill.air && defender.y < FLOOR - .5;
  if (crowd && !quiet) g.musou!.onMobHit(g, defender, attacker, skill, dir, rawKnock, source.hit.size, Math.max(0, hpBefore - defender.hp), source.hit);
  if (g.musou?.boss === defender && attacker === g.fighters[0] && !quiet) g.musou.onBossHit(defender.x, defender.y - 140, hpBefore - defender.hp, crit);
  // 音浪无双：主角挨杂兵的轻击只掉血、闪一下、蹭退一点，不被硬直锁死——压迫感来自数量和包围，不来自控制。
  // 精英砸地、机关这类重击照常吃硬直。
  if (g.musou && attacker.mob && skill.type !== 'heavy' && !defender.mob) {
    defender.stun = Math.min(defender.stun, .1);
    defender.knocked = 0;
    defender.vx *= .4;
  }
  if (!crowd || crowdFirst) {
    g.hitstop = quiet ? 0 : blocked ? (perfect ? PARRY_HITSTOP : .018) : juggleHit ? .085 : skill.hitstop ?? (skill.super ? .065 : skill.type === 'heavy' ? .065 : .032);
  }
  attackingMove?.contact?.(g, attacker, defender, skill, blocked ? (perfect ? 'parry' : 'block') : undefined);
  if (!wasDown && defender.knocked > 0 && defender.hp > 0) {
    for (const watch of KNOCKDOWN_WATCHERS) watch(g, attacker, defender);
  }
  if (brokenRoot) SCRIPTS[brokenRoot]?.rootBroken?.(g, defender);
  return true;
}

/** ponytail: shared scratch so the per-step melee sweeps do not allocate. Not reentrant —
 *  hit() never calls back into melee code. */
const meleeSweep: Fighter[] = [];

// Snapshot hosts can reconcile a guest's contact only after the host sim has attempted that melee swing.
const hostMelee = new WeakMap<Attack, { t: number; skill: Skill; hit: Set<number> }>();
export function claimableMelee(a: Attack): Skill | undefined {
  const attempt = hostMelee.get(a);
  return attempt && attempt.hit === a.hit && a.t >= attempt.t && a.t - attempt.t <= .10 ? attempt.skill : undefined;
}

/** A blocked hit: the generic cyan shield, or the defender's own guard look (aura.guard). `toward` points at the
 *  attacker. Sits on her drawn body, so a floating defender's guard is not drawn at her knees. */
function guardFlash(g: FightGame, d: Fighter, x: number, toward: number): void {
  const own = d.data.aura?.guard;
  if (own) g.effect(own, x, d.y - bodyLift(d) - 82, d.data.color, .42, { radius: 65, dir: toward });
  else g.effect('shield', x, d.y - bodyLift(d) - 78, '#8df0ff', .22, { radius: 65 });
}

export function applyMelee(g: FightGame, f: Fighter, a: Attack): void {
  if (f.hp <= 0 || f.stun > 0) return;
  const s = a.skill;
  if (g.netRole === 'host' && f.id === 1) {
    const attempt = hostMelee.get(a);
    if (attempt) { attempt.t = a.t; attempt.skill = s; attempt.hit = a.hit; }
    else hostMelee.set(a, { t: a.t, skill: s, hit: a.hit });
  }
  meleeSweep.length = 0;
  const reach = s.range * (f.musouRangeMul ?? 1);
  for (const o of g.fighters) {
    if (g.isEnemy(f, o) && o.hp > 0 && !o.echo && Math.abs(o.x - f.x) < reach + girth(o)) meleeSweep.push(o);
  }
  if (!meleeSweep.length) return;
  // Insertion sort keeps the fighters' original order on ties.
  for (let i = 1; i < meleeSweep.length; i++) {
    const t = meleeSweep[i];
    const d = Math.abs(t.x - f.x);
    let j = i - 1;
    while (j >= 0 && Math.abs(meleeSweep[j].x - f.x) > d) { meleeSweep[j + 1] = meleeSweep[j]; j--; }
    meleeSweep[j + 1] = t;
  }
  for (const o of meleeSweep) {
    const dist = Math.abs(o.x - f.x);
    const dy = Math.abs(o.y - f.y);
    if (s.hitbox === 'disc') {
      // 吉他激奏: a screen-facing disc centred on her — every direction, any height. A jump no longer dodges it.
      if (Math.hypot(o.x - f.x, o.y - f.y) < reach + girth(o)) {
        hit(g, f, o, s, a);
        if (f.hp <= 0) break;
      }
      continue;
    }
    const radial = s.hitbox === 'radial' || (s.hitbox !== 'front' && s.type === 'grab');
    const front = (o.x - f.x) * f.facing >= -20;
    // Sweeps only touch grounded targets; air normals and uppers reach further vertically.
    // A low reach only meets a standing chest, so a real jump clears it.
    const height = s.reach === 'ground' || s.type === 'sweep' ? o.y > FLOOR - 40
      : s.reach === 'low' ? dy < 48
      : dy < (s.super ? 170 : s.air || s.type === 'upper' ? 150 : 112);
    if (dist < reach + girth(o) && (radial || front) && height) {
      hit(g, f, o, s, a);
      if (f.hp <= 0 || f.stun > 0 || f.attack !== a || (radial && !s.hitAll && a.hit.size)) break;
    }
  }
}

/* Thrown arcs. vx/vy are the release, then GRAVITY. Low arcs keep the milk
   and the two bag groups within standing-body height at close and middle range.
   ponytail: fixed table, not a physics solver. Retune the pairs if the zones drift. */
const MILK_ARC = { vx: 560, vy: -220 };
const BAG_ARCS = [
  { vx: 420, vy: -180 },
  { vx: 560, vy: -220 },
];

export function spawnShot(g: FightGame, f: Fighter, a: Attack, offsetY = 0, arc = 0): Projectile {
  const s = a.skill;
  const place = SCRIPTS[s.fx]?.spawn;
  const lob = place === 'milk' ? MILK_ARC : place === 'bag' ? BAG_ARCS[arc % BAG_ARCS.length] : null;
  if (place === 'milk') g.projectiles = g.projectiles.filter(p => !(p.fx === s.fx && p.owner === f.id));
  // 奇独点: the well takes a fixed spot ahead and never travels. 抹茶芭菲 stands on the floor the same way.
  const hole = place === 'well';
  const parfait = place === 'zone';
  const juggle = place === 'juggle';
  const speed = lob ? lob.vx : (s.speed ?? (s.super ? 650 : 480)) * (f.data.trait === 'focus' ? 1.15 : 1);
  // 抛球杂耍: the toss leaves at a small random climb or drop, so two balls never fly the same lane.
  const juggleAng = juggle ? (g.random() * 2 - 1) * .3 : 0;
  const p: Projectile = {
    owner: f.id,
    x: parfait ? clamp(f.x + f.facing * PARFAIT_DIST, X_MIN, X_MAX) : hole ? clamp(f.x + f.facing * BLACKHOLE_DIST, X_MIN, X_MAX) : f.x + f.facing * 53,
    y: parfait ? FLOOR : hole ? FLOOR - 95 : f.y - 85 + offsetY,
    vx: hole || parfait ? 0 : f.facing * speed * (juggle ? Math.cos(juggleAng) : 1),
    vy: juggle ? Math.sin(juggleAng) * speed : lob ? lob.vy : 0,
    life: s.life ?? 2.7,
    skill: withGuard(s, arc),
    color: f.data.color,
    radius: s.size ? Math.min(54, s.size * .23) : 17,
    size: s.size ?? 62,
    fx: s.fx,
    attack: a,
    hit: new Set(),
    trail: [],
    age: 0,
    v0: juggle ? speed : undefined,
    solid: s.solid,
  };
  const hue = SCRIPTS[s.fx]?.hue?.(g);
  if (hue != null) p.hue = hue;
  g.projectiles.push(p);
  // 微笑号出航: a horn blast the moment the hull is called, so the sweep has a warning.
  if (SCRIPTS[s.fx]?.whistle) g.audio.play('whistle', f.id);
  return p;
}

/** 韵律直觉: a slow note that only steers left and right, so a jump clears it. */
function spawnGrooveNote(g: FightGame, f: Fighter, a: Attack): void {
  const speed = 250 * (f.data.trait === 'focus' ? 1.15 : 1);
  const skill: Skill = { ...a.skill, type: 'projectile', damage: 12, knock: 90, gain: 2, fx: 'groove-note', speed: 250, size: 32, life: 2, react: { stun: .16 } };
  g.projectiles.push({
    owner: f.id,
    x: f.x + f.facing * 40,
    y: f.y - 85,
    vx: f.facing * speed,
    vy: 0,
    life: 2,
    skill,
    color: f.data.color,
    radius: 8,
    size: 32,
    fx: 'groove-note',
    attack: a,
    hit: new Set(),
    trail: [],
    age: 0,
  });
}

/** 高性能作曲AI: one tick of the lane. No stun, no combo, no hitstop — leaving is the way out.
 *  Damage still goes through hit(), so brace, ban, thorns and the rest apply. */
function composeTick(g: FightGame, attacker: Fighter, defender: Fighter, skill: Skill): void {
  hit(g, attacker, defender, {
    ...skill,
    react: { kind: 'none', stun: 0 },
    shake: 0,
    hitstop: 0,
    noSparks: true,
    gain: 0,
    knock: 0,
  }, { hit: new Set() });
}

/** 双踩地狱: four waves of note rain, eight a wave, each wave spread across the whole stage. The first
 *  three are moderate and do not interrupt — no hitstun, no knockback, no combo — so there is time to
 *  move; the fourth is big notes that hit hard and knock down. */
const DRUM_PER_WAVE = 8;
const DRUM_WAVES = 4;
/** Pause between two waves, on top of the regular interval. */
const DRUM_GAP = .15;
/** Each wave slides sideways by up to this share of a slot, rolled per wave, so the gaps between
 *  notes move and a spot that was safe for one wave is not safe for the whole super. */
const DRUM_JITTER = .42;
/** Fall speed of the three light waves, and of the big last one. */
const DRUM_FALL = 360;
const DRUM_BIG_FALL = 420;
/** The big last wave: radius of each note (the light ones derive theirs from size). */
const DRUM_BIG_RADIUS = 17;
/** Repel pulse while the super is up: anyone closing in gets bounced, again and again. */
const DRUM_REPEL_EVERY = .3;
const DRUM_REPEL_RANGE = 180;
const DRUM_REPEL_PUSH = 520;

export function drumShotTime(s: Skill, i: number): number {
  const interval = s.interval ?? .1;
  return s.start + i * interval + Math.floor(i / DRUM_PER_WAVE) * DRUM_GAP;
}

/** The light wave and the big wave, cut once per skill. The skill's own damage is the light note; the
 *  finale is the big one. Guard is read per wave (guardPlan[wave]) — a body under the rain meets about
 *  one note a wave, so the wave is the real segment. */
const rainParts = new WeakMap<Skill, Skill[]>();
function rainSkill(s: Skill, wave: number): Skill {
  let parts = rainParts.get(s);
  if (!parts) {
    const light: Skill = { ...s, finale: undefined, knock: 0, react: { kind: 'none', stun: 0 }, shake: 0, hitstop: 0 };
    const big: Skill = { ...s, ...s.finale, finale: undefined };
    parts = Array.from({ length: DRUM_WAVES }, (_, w) => withGuard(w === DRUM_WAVES - 1 ? big : light, w));
    rainParts.set(s, parts);
  }
  return parts[Math.min(wave, DRUM_WAVES - 1)];
}
/** Per cast: the sideways slide of each wave, rolled when the wave's first note is born. */
const rainShift = new WeakMap<Attack, number[]>();

/** Notes dropped across the whole stage. vx stays 0; stepProjectiles applies vy. */
function spawnRain(g: FightGame, f: Fighter, a: Attack, index: number): void {
  const s = a.skill;
  const pos = index % DRUM_PER_WAVE;
  const wave = Math.floor(index / DRUM_PER_WAVE);
  const big = wave >= DRUM_WAVES - 1;
  let shift = rainShift.get(a);
  if (!shift) { shift = []; rainShift.set(a, shift); }
  if (shift[wave] == null) shift[wave] = (g.random() * 2 - 1) * DRUM_JITTER;
  const slot = (W - 140) / DRUM_PER_WAVE;
  const p: Projectile = {
    owner: f.id,
    x: clamp(70 + (pos + .5 + shift[wave]) * slot, 30, W - 30),
    y: -24 - (pos % 3) * 40,
    vx: 0,
    vy: big ? DRUM_BIG_FALL : DRUM_FALL,
    life: s.life ?? 2.4,
    skill: rainSkill(s, wave),
    color: f.data.color,
    radius: big ? DRUM_BIG_RADIUS : s.size ? Math.min(54, s.size * .23) : 14,
    size: big ? (s.size ?? 36) * 1.7 : s.size ?? 36,
    fx: 'rain-note',
    attack: a,
    hit: new Set(),
    trail: [],
    age: 0,
  };
  g.projectiles.push(p);
}

/** 双踩地狱 rain: a note that reaches the floor splashes there instead of sinking through it. The stock
 *  dot trail is off — the renderer draws a falling streak instead. */
function after_rain(g: FightGame, p: Projectile): boolean {
  if (p.y < FLOOR - 4) return false;
  p.life = 0;
  g.effect('rain-splash', p.x, FLOOR, p.color, p.radius > 12 ? .45 : .32, { radius: p.radius, heavy: p.radius > 12 });
  return true;
}
SCRIPTS['rain-note'] = Object.assign(SCRIPTS['rain-note'] ?? {}, { after: after_rain, trail: 0 });

/** 抹茶芭菲: fixed lob table, sides alternate through near-to-far pairs. Retune the pairs if the spread drifts. */
const PARFAIT_ARCS = [
  { vx: 90, vy: -720 },
  { vx: 160, vy: -660 },
  { vx: 230, vy: -700 },
  { vx: 300, vy: -620 },
  { vx: 330, vy: -680 },
];

function spawnMatchaBlob(g: FightGame, owner: Fighter, zone: Projectile, index: number): void {
  const arc = PARFAIT_ARCS[index % PARFAIT_ARCS.length];
  const s = zone.skill;
  g.projectiles.push({
    owner: owner.id,
    x: zone.x,
    y: FLOOR - 175,
    vx: (index % 2 ? 1 : -1) * arc.vx,
    vy: arc.vy,
    life: 2.4,
    skill: withGuard(s, index),
    color: owner.data.color,
    radius: 13,
    size: s.size ?? 56,
    fx: 'matcha',
    attack: zone.attack,
    hit: new Set(),
    trail: [],
    age: 0,
    floor: 'splash',
  });
}

/** True once this move will not produce more hits. Supers and the throw cinematics stay committed. */
export function effectSettled(a: Attack): boolean {
  const s = a.skill;
  const sc = SCRIPTS[s.fx];
  if (s.super || s.hold || sc?.commit) return false;
  // 剪 and 火的故事 hand their pay-off to a zone or an arrow; once that is away she may act.
  if (sc?.freeWhenEmitted) return a.emitted;
  if (s.type === 'dash') return a.t >= s.duration - .08;
  if (s.type === 'upper') return a.t >= s.start + .25;
  const volley = a.burst || s.count || 1;
  if (volley > 1) return a.shots >= volley || (sc?.settle != null && a.t >= s.duration - sc.settle);
  return a.emitted;
}

/** 哭泣的紫罗兰: one petal burst — mid damage in a wide ring, the vanish and the reappear each throw one. */
function violetBurst(g: FightGame, f: Fighter, s: Skill): void {
  g.effect('violet', f.x, f.y - 85, f.data.color, .55, { radius: s.range });
  for (const o of g.opponents(f)) {
    if (o.hp <= 0 || isInvulnerable(o)) continue;
    if (Math.abs(o.x - f.x) < s.range && Math.abs((o.y - 83) - (f.y - 85)) < 90) {
      hit(g, f, o, s, { hit: new Set() });
    }
  }
}

/** 火的故事: the blast is the one damage event, and it reads friend and foe alike —
    she has to open the distance before firing. Super rules on guard, a quarter of the stage. */
function fugaBurst(g: FightGame, p: Projectile, owner: Fighter | undefined): void {
  g.effect('fuga-burst', p.x, p.y, p.color, FUGA_BURST_TIME, { radius: FUGA_RADIUS });
  g.shake = 14;
  g.flash = Math.max(g.flash, .22);
  g.sparks(p.x, p.y, '#ffb46a', 40, 1.6);
  if (!owner || owner.hp <= 0) return;
  const sk = { ...p.skill, damage: FUGA_DAMAGE, knock: FUGA_KNOCK, gain: 0 };
  const hitSet = new Set<number>();
  for (const o of g.fighters) {
    if (o.hp <= 0 || o.echo) continue;
    if (Math.hypot(o.x - p.x, (o.y - 83) - p.y) < FUGA_RADIUS) hit(g, owner, o, sk, { hit: hitSet }, p.x);
  }
}

/** 星之鼓动: the landing is the one damage event. The blast roots what it catches; the direct
    hit while falling shares the projectile's hit set, so nobody pays twice. */
function wishBurst(g: FightGame, p: Projectile, owner: Fighter | undefined): void {
  g.effect('star-burst', p.x, FLOOR - 60, p.color, .55, { radius: WISH_RADIUS });
  // The landing stamps a ghost of the star itself, swelling once like kokoro's smile pulse.
  g.effect('star-pulse', p.x, FLOOR - 60, p.color, .32, { radius: p.size * .7 });
  g.shake = 16;
  g.flash = Math.max(g.flash, .3);
  g.sparks(p.x, FLOOR - 60, '#ffd257', 44, 1.8);
  if (!owner || owner.hp <= 0) return;
  const sk = { ...p.skill, knock: 0 };
  for (const o of g.opponents(owner)) {
    if (o.hp <= 0 || isInvulnerable(o)) continue;
    if (Math.abs(o.x - p.x) < WISH_RADIUS && Math.abs((o.y - 83) - (FLOOR - 60)) < 150) {
      hit(g, owner, o, sk, { hit: p.hit }, p.x);
    }
  }
}

/** Shove everyone inside `range`. Invulnerable bodies stay. */
function repel(g: FightGame, f: Fighter, range: number, push: number, stun = .2): void {
  for (const o of g.opponents(f)) {
    const open = cuts(f.attack ?? undefined, o);
    if (o.hp <= 0 || (isInvulnerable(o) && !open)) continue;
    const dx = o.x - f.x;
    if (Math.abs(dx) < range) {
      o.vx = (Math.sign(dx) || f.facing) * push;
      o.stun = Math.max(o.stun, stun);
      if (open) o.attack = null;
    }
  }
}

/** 解控冲击: the shared half of a breakout cast — shove and interrupt the ring, no damage.
 *  Called once at the active frame of any `breakout` skill. No effect of its own: the cast's
 *  own visual carries it. */
export function escapePulse(g: FightGame, f: Fighter): void {
  repel(g, f, ESCAPE_RANGE, ESCAPE_PUSH, ESCAPE_STUN);
}

/** 一人二役: flip to the other form. The two cooldown arrays trade places (the one put away keeps
 *  cooling in game.ts), and the new form's swap key — the same slot as the move that swapped — starts
 *  its own cooldown, so the pair shares one wait and cannot be flicked back and forth. */
export function swapForm(g: FightGame, f: Fighter, s: Skill): void {
  const pair = f.data.forms;
  if (!pair) return;
  const parked = f.formCds;
  f.formCds = f.cooldowns;
  f.cooldowns = parked;
  f.form = f.form ? 0 : 1;
  const slot = f.attack?.skill === s ? f.attack.index : skillsOf(f).findIndex(x => x.fx === s.fx);
  const next = slot >= 0 ? skillsOf(f)[slot] : undefined;
  if (next) f.cooldowns[slot] = Math.max(f.cooldowns[slot], next.cd * f.cdMul);
  g.text((f.form ? pair.alt : pair.base).name, f.x, f.y - 215, f.data.color, .8, 18);
}

/** Active-frame and finish ops. A missing mod time uses the form this list just armed. */
function runOps(g: FightGame, f: Fighter, s: Skill, ops: Op[]): void {
  let formTime = 0;
  for (const op of ops) {
    if (op.op === 'form') {
      formTime = f.data.frenzy?.time ?? FRENZY_TIME;
      if (s.super) holdUlt(f, formTime);
      f.frenzy = formTime;
      if (op.king) f.king = true;
    } else if (op.op === 'mod') {
      const time = op.time ?? formTime;
      if (s.super) holdUlt(f, time);
      // v: the damage multiplier while braced; 1 is pure armour with no damage cut (狼王来了).
      if (op.kind === 'brace') addMod(f, 'brace', time, { v: op.v ?? BRACED_DAMAGE, max: !op.set });
      else if (op.kind === 'noGain') addMod(f, 'noGain', time, { max: !!op.max });
      else if (op.kind === 'poise') addMod(f, 'poise', time);
      else if (op.kind === 'muscle') addMod(f, 'dmgDealt', time, {
        v: MUSCLE_BONUS, tag: 'muscle', pulseEvery: 1,
        pulse: (game, who) => game.effect('burst', who.x, who.y - 95, who.data.color, .45, { radius: 55 }),
      });
      else if (op.kind === 'shout') addMod(f, 'dmgDealt', time, {
        v: SHOUT_BONUS, tag: 'shout', pulseEvery: 12,
        pulse: (game, who) => game.effect('eye-flame', who.x, who.y - 150, '#5fd0ff', .55, { dir: who.facing }),
        onExpire: (game, who) => {
          const price = Math.round(who.data.hp * SHOUT_PRICE);
          who.hp = Math.max(0, who.hp - price);
          game.text('-' + price, who.x, who.y - 170, '#8fd8ff', .8, 26);
          game.shake = Math.max(game.shake, 7);
          game.effect('burst', who.x, who.y - 85, '#3f6fd8', .5, { radius: 90 });
        },
      });
      else if (op.kind === 'feast') {
        addMod(f, 'lockNormals', time, { tag: 'feast', max: true });
        addMod(f, 'regen', time, { v: FEAST_REGEN, tag: 'feast', max: true });
      } else if (op.kind === 'box') {
        addMod(f, 'dmgTaken', time, { v: BOX_CUT, tag: 'box' });
        addMod(f, 'regen', time, { v: BOX_REGEN, tag: 'box' });
      } else if (op.kind === 'sprint') addMod(f, 'speed', time, {
        v: MARATHON_SPEED, pulseEvery: 2,
        pulse: (game, who) => game.effect('dust', who.x - who.facing * 18, FLOOR, who.data.color, .22, { radius: 16 }),
      });
      else if (op.kind === 'encore') addMod(f, 'nocd', time, {
        pulseEvery: 2,
        pulse: (game, who) => game.effect('burst', who.x, who.y - 130, '#ffb0d8', .45, { radius: 70 }),
        // 安可结束: every skill starts its full cooldown, as if all of them were just cast.
        onExpire: (game, who) => {
          skillsOf(who).forEach((sk, i) => { who.cooldowns[i] = sk.cd * who.cdMul; });
          game.text('冷却开始', who.x, who.y - 215, '#ffb0d8', .8, 16);
        },
      });
      else if (op.kind === 'rose') {
        f.roseBase = f.thorns;
        f.thorns = Math.max(f.thorns, op.v ?? 0);
        addMod(f, 'thorns', time, {
          tag: 'rose', pulseEvery: 6,
          pulse: (game, who) => game.effect('rose-petal', who.x + (game.random() * 2 - 1) * 62, who.y - 168 - game.random() * 54, '#6fa8ff', 1.1),
          onExpire: (_game, who) => { who.thorns = who.roseBase; who.roseBase = 0; },
        });
      } else if (op.kind === 'debt') addMod(f, 'debt', time, {
        acc: 0,
        onExpire: (game, who) => {
          const acc = who.mods.find(m => m.kind === 'debt')?.acc ?? 0;
          if (acc <= 0) return;
          const bill = Math.round(acc * 0.8);
          who.hp = Math.max(0, who.hp - bill);
          who.stun = Math.max(who.stun, .35);
          game.text('-' + bill, who.x, who.y - 170, '#ff4d6a', .8, 28);
          game.shake = 10;
        },
      });
      // 我可是很脆弱的哦: the lily window. Vulnerable ignores the grab/super gate.
      else if (op.kind === 'vulnerable') {
        addMod(f, 'incoming', time, { v: op.v ?? 2, tag: 'vulnerable' });
        g.text('脆弱', f.x, f.y - 195, '#ffb4c8', .6, 18);
      }
      // 完全复活: the cut also covers grabs and supers.
      else if (op.kind === 'guard') addMod(f, 'incoming', time, { v: op.v ?? .5, tag: 'guard' });
      // 狼王来了: a share of the damage dealt comes back as hp (lifestealOf reads it), and hits stop at 1 hp.
      else if (op.kind === 'lifesteal') addMod(f, 'lifesteal', time, { v: op.v ?? 0, max: !!op.max });
      else if (op.kind === 'undying') addMod(f, 'undying', time, { max: !!op.max });
      // 我可是很脆弱的哦: every damage source is paid back while the petals hold.
      else if (op.kind === 'reflect') addMod(f, 'reflect', time, { v: op.v ?? .5, tag: 'lily', mark: 'lily' });
      // 完全复活: a fixed bill comes due when the window closes. Unlike 负债 it is not incoming
      // damage — it is a flat self-hit that can reach 0 and kill.
      else if (op.kind === 'relapse') {
        const amount = Math.round(op.v ?? 0);
        addMod(f, 'relapse', time, {
          v: amount,
          mark: op.mark,
          onExpire: (game, who) => {
            if (amount <= 0) return;
            who.hp = Math.max(0, who.hp - amount);
            who.stun = Math.max(who.stun, .3);
            game.text('-' + amount, who.x, who.y - 175, '#8a8496', .9, 28);
            game.shake = Math.max(game.shake, 9);
            game.effect('burst', who.x, who.y - 90, '#9a94a8', .5, { radius: 120 });
          },
        });
      }
    } else if (op.op === 'swap') {
      swapForm(g, f, s);
    } else if (op.op === 'repel') {
      repel(g, f, op.range ?? s.range, op.push, op.stun);
    } else if (op.op === 'heal') {
      f.hp = Math.min(f.data.hp, f.hp + op.hp);
      g.text(`+${op.hp}`, f.x, f.y - 160, HEAL_TEXT, .6, 18);
    } else if (op.op === 'fx') {
      if (op.flash) g.flash = Math.max(g.flash, op.flash);
      const y = op.floor ? FLOOR : f.y + (op.y ?? -80);
      g.effect(op.type ?? s.fx, f.x, y, op.color ?? f.data.color, op.life, {
        ...(op.dir ? { dir: f.facing } : {}),
        ...(op.radius != null ? { radius: op.radius } : {}),
      });
      if (op.announce) g.text(s.name, f.x, f.y + op.announce.y, op.announce.color, op.announce.life, op.announce.size);
    } else if (op.op === 'summon') {
      if (op.kind === 'ally') g.summonAlly(f);
      else if (op.kind === 'named') g.summonNamed(f, op.id);
      else if (op.kind === 'apparatus') g.summonApparatus(f);
      else g.summonHalf(f);
    }
  }
}

/** rabbit / kiss / hug. The catch is a short lunge, then a pin, then `beats` hits on a fixed gap. */
function stepHold(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  const h = s.hold;
  if (!h) return;
  a.emitted = true;
  if (a.hold < 0 && a.t >= s.start && a.t < s.start + h.lunge) {
    let caught: Fighter | undefined;
    for (const o of g.opponents(f)) {
      if (o.hp <= 0 || isInvulnerable(o)) continue;
      const front = (o.x - f.x) * f.facing >= -20;
      if (!front || Math.abs(o.y - f.y) >= 112) continue;
      if ((o.x - f.x) * f.facing < 70) { caught = o; break; }
    }
    if (caught) {
      a.hold = caught.id;
      a.tossAt = a.t;
      f.x = clamp(caught.x - f.facing * h.reach, X_MIN, X_MAX);
      g.hitstop = Math.max(g.hitstop, .06);
      g.effect('grab', caught.x, caught.y - 80, f.data.color, .25, { radius: 48 });
      caught.stun = Math.max(caught.stun, .35);
      caught.vx = 0;
      caught.vy = 0;
      caught.knocked = 0;
      caught.attack = null;
      retainEscape(caught, !!s.super);
    } else {
      f.x = clamp(f.x + f.facing * (s.speed ?? 520) * dt, X_MIN, X_MAX);
      if (f.x === X_MIN || f.x === X_MAX) a.t = Math.max(a.t, s.duration - .2);
    }
  }
  if (a.hold < 0 && a.tossAt === 0 && a.t >= s.start + h.lunge && a.t < s.duration - .2) a.t = s.duration - .2;
  if (a.hold < 0) return;
  const o = g.fighters.find(p => p.id === a.hold);
  if (!o || o.hp <= 0) { a.t = s.duration; return; }
  o.x = clamp(f.x + f.facing * h.reach, X_MIN, X_MAX);
  o.y = FLOOR;
  o.vx = 0;
  o.vy = 0;
  o.knocked = 0;
  o.stun = Math.max(o.stun, .3);
  o.facing = (-f.facing) as 1 | -1;
  if (a.shots >= h.beats || a.t < a.tossAt + a.shots * h.gap) return;
  a.hit = new Set();
  hit(g, f, o, withFinale(s, a.shots >= h.beats - 1), a);
  g.effect(s.fx, o.x, o.y - 90, f.data.color, .3, { radius: 32 });
  a.shots++;
  if (a.shots >= h.beats) {
    a.hold = -1;
    a.t = Math.max(a.t, s.duration - .22);
  }
}

/** The pounce keeps sliding this long past the active frame, so the strike lands mid-leap. */
const LUNGE_TAIL = .06;

export function updateAttack(g: FightGame, f: Fighter, dt: number): void {
  const a = f.attack;
  if (!a) return;
  // 时停级定身: their move clock stops with the pose and resumes when the freeze lifts.
  if (f.root > 0 && f.rootLevel === 'freeze') return;
  const s = a.skill;
  // Frenzy only hurries the ground jab and kick; specials and air normals keep their own clock.
  const frenzyRate = f.frenzy > 0 && a.index <= 1 && !s.air ? (f.data.frenzy?.rate ?? FRENZY_RATE) : 1;
  // 一人二役: a form can swing J / K slower or faster (米歇尔's paws are heavy).
  const rate = frenzyRate * (a.index <= 1 ? formTune(f)?.atk ?? 1 : 1);
  a.t += dt * rate;
  // 狂化: every attack trails an afterimage frozen on the frame it stamped, one behind her live pose.
  // Nono国王 keeps the frenzy clock for the staff buffs, but the cape form has no ghosts.
  if (f.frenzy > 0 && !f.king && Math.floor(a.t * 16) !== Math.floor((a.t - dt * rate) * 16)) {
    const clip = clipFor(f);
    g.effect('ghost', f.x - f.facing * 20, f.y, f.data.color, .28, { fighter: f.id, alpha: .5, tint: f.data.frenzy?.tint ?? FRENZY_TINT, sheet: clip.sheet, col: clip.col, row: clip.row, facing: f.facing });
  }
  if (s.hold) stepHold(g, f, a, dt);
  else SCRIPTS[s.fx]?.update?.(g, f, a, dt);

  // 狂化 pounce: the ground K slides forward from the first frame through the strike.
  const lunge = f.frenzy > 0 && a.index === 1 && !s.air ? f.data.frenzy?.heavyLunge : undefined;
  if (lunge) {
    const span = s.start + LUNGE_TAIL;
    const prev = Math.min(span, a.t - dt * rate), now = Math.min(span, a.t);
    if (now > prev) f.x += f.facing * lunge * (now - Math.max(0, prev)) / span;
  }

  if (s.type === 'dash' && !SCRIPTS[s.fx]?.customDash && a.t >= s.start && a.t < s.duration - .08) {
    const dash = SCRIPTS[s.fx];
    if (dash?.flip && !a.flipped) {
      const held = heldDir(g, f);
      if (held !== 0 && held !== f.facing) {
        f.facing = held > 0 ? 1 : -1;
        a.flipped = true;
      }
    }
    f.x += f.facing * (s.speed ?? (s.super ? 820 : 580)) * dt;
    applyMelee(g, f, a);
    if (dash?.sparseGhost) {
      if (Math.floor(a.t * 8) !== Math.floor((a.t - dt) * 8)) g.effect('ghost', f.x - f.facing * 18, f.y, f.data.color, .18, { fighter: f.id, alpha: .3 });
    } else {
      // At 120Hz a bucket stays true for ~4 steps and would stamp four sprites on one spot.
      const bucket = Math.floor(a.t * 30);
      if (bucket % 3 === 0 && bucket !== Math.floor((a.t - dt) * 30)) g.effect('ghost', f.x - f.facing * 18, f.y, f.data.color, .18, { fighter: f.id, alpha: .3 });
    }
  }

  // The rising fist stays live for a while so it catches jumpers at any height.
  if (s.type === 'upper' && a.t >= s.start && a.t < s.start + .25) applyMelee(g, f, a);

  const volley = a.burst || s.count || 1;
  const sc = SCRIPTS[s.fx];
  // wish keeps count=3 from the projectile template but fires as one star: its emit handles everything.
  if (s.type === 'projectile' && volley > 1 && !sc?.skipVolley) {
    if (sc?.volley) sc.volley(g, f, a);
    else {
      while (a.shots < volley && a.t >= s.start + a.shots * (s.interval ?? .14)) {
        if (sc?.holdFrom != null && a.shots >= sc.holdFrom && !attackHeld(g, f)) break;
        const off = sc?.noteOff ? sc.noteOff[Math.min(a.shots, sc.noteOff.length - 1)] : (a.shots % 3 - 1) * 15;
        spawnShot(g, f, a, off, a.shots);
        a.shots++;
      }
    }
    if (sc?.holdFrom != null && sc.release != null && a.shots >= sc.holdFrom && !attackHeld(g, f) && a.t < s.duration - sc.release) a.t = s.duration - sc.release;
    if (sc?.freeOnLast && a.shots >= volley) a.t = s.duration;
  } else if ((s.count ?? 1) > 1 && !sc?.skipCount) {
    while (a.shots < (s.count ?? 1) && a.t >= s.start + a.shots * (s.interval ?? .11)) {
      if (sc?.holdFrom != null && a.shots >= sc.holdFrom && !attackHeld(g, f)) break;
      const swing = SWING_RING[a.shots % SWING_RING.length];
      if (a.shots === 0 && a.index >= 2) g.text(s.name, f.x, f.y - 190, f.data.color, .65, 17);
      a.hit = new Set();
      if (sc?.swing) sc.swing(g, f, a, s);
      else {
        const prev = a.skill;
        a.skill = withGuard(withFinale(s, a.shots >= (s.count ?? 1) - 1), a.shots);
        applyMelee(g, f, a);
        a.skill = prev;
        if (sc?.ghostSwing) g.effect('ghost', f.x - f.facing * 14, f.y, f.data.color, .22, { fighter: f.id, alpha: .4 });
        else if (!sc?.noStamp) g.effect(s.fx, f.x + f.facing * swing.x, f.y + swing.y, f.data.color, .18, { dir: f.facing * swing.dir, radius: s.range * .34 });
      }
      a.shots++;
      if (sc?.cd && a.shots > 1) f.cooldowns[a.index] = Math.min(sc.cd.max, f.cooldowns[a.index] + f.cdMul * (sc.cd.max - sc.cd.tap) / (sc.cd.waves - 1));
    }
    if (sc?.holdFrom != null && sc.release != null && a.shots >= sc.holdFrom && !attackHeld(g, f) && a.t < s.duration - sc.release) a.t = s.duration - sc.release;
  } else if (!a.emitted && a.t >= s.start) {
    a.emitted = true;
    const swingFx = f.frenzy > 0 && a.index <= 1 ? f.data.frenzy?.swingFx : undefined;
    // A character's own flourish on every J / K (aura.swing) replaces the generic slash.
    const flourish = a.index <= 1 ? f.data.aura?.swing : undefined;
    if (sc?.emit) sc.emit(g, f, a);
    else if (s.onActive) runOps(g, f, s, s.onActive);
    else if (s.type === 'projectile') {
      if (sc?.variant) a.skill = sc.variant(g, s);
      spawnShot(g, f, a);
    } else if (s.type !== 'dash' && !sc?.noMelee) {
      if (s.type !== 'upper') applyMelee(g, f, a);
      if (sc?.flash) sc.flash(g, f, a);
      // A form's swing graphic, or the character's own flourish, replaces the generic slash, so the two never stack.
      else if (!swingFx && !flourish) g.effect(s.fx, f.x + f.facing * 65, f.y - bodyLift(f) - (s.type === 'sweep' ? 22 : 83), f.data.color, .22, { dir: f.facing, radius: s.range * .5 });
    }
    // 狂化 J / K: a form may stamp a graphic on every swing, hit or whiff (swingFx is data).
    if (swingFx) {
      g.effect(swingFx, f.x + f.facing * s.range * .55, f.y - 105, f.data.frenzy?.tint ?? f.data.color, .33, {
        dir: f.facing, radius: s.range, heavy: a.index === 1, hit: a.hit.size > 0, air: !!s.air,
        follow: f.id, ox: f.facing * s.range * .55, oy: -105,
      });
    }
    // The flourish itself, hit or whiff.
    if (flourish) {
      g.effect(flourish, f.x + f.facing * s.range * .55, f.y - bodyLift(f) - (s.air ? 100 : a.index === 1 ? 72 : 104), f.data.color, a.index === 1 ? .32 : .24, {
        dir: f.facing, heavy: a.index === 1, air: !!s.air, hit: a.hit.size > 0, radius: s.range * .45,
      });
    }
    // 领域: any move that declares one opens it on its active frame. Later fields cover it.
    if (a.skill.domain) g.beginDomain(f, a.skill);
    // 解控 rides after the cast's own frame: the move lands first, the shared shockwave cleans up after.
    if (s.breakout) escapePulse(g, f);
    if (a.index >= 2 && !s.super) g.text(s.name, f.x, f.y - 190, f.data.color, .65, 17);
  }

  syncGuitar(g, f, a);
  // A big form's missed J / K: the swing does not stop on time (FormTune.whiff). Hits end as usual.
  const whiff = a.index <= 1 ? formTune(f)?.whiff : undefined;
  if (whiff && a.t >= s.duration && !a.hit.size && !a.whiffed && f.attack === a) {
    a.whiffed = true;
    a.t = s.duration - whiff;
  }
  if (a.t >= s.duration) {
    if (s.onFinish && f.attack === a && f.hp > 0 && f.stun <= 0) runOps(g, f, s, s.onFinish);
    if (sc?.echo && f.attack === a && f.hp > 0 && f.stun <= 0) g.spawnEcho(f);
    if (f.attack === a) f.attack = null;
  }
}

/** 九字真言: the first overlap commits six hits. Later ticks ignore the body, so a wall or a short tail cannot drop them. */
function stepSeal(g: FightGame, p: Projectile, owner: Fighter): void {
  if (!p.marks) p.marks = new Map();
  let touching = false;
  for (const target of g.opponents(owner)) {
    if (target.hp <= 0 || p.life <= 0) continue;
    const near = Math.abs(p.x - target.x) < 38 + girth(target) + p.radius && Math.abs(p.y - (target.y - 83)) < 72;
    if (near) touching = true;
    if (p.marks.has(target.id) || !near) continue;
    const dir = Math.sign(p.vx || 1);
    const sk = { ...p.skill, knock: 0 };
    if (!hit(g, owner, target, sk, { hit: new Set() }, p.x - dir * 40)) continue;
    p.marks.set(target.id, { n: 1, next: 0 });
    g.effect('burst', p.x, p.y, p.color, .2, { radius: p.size * .4 });
    g.sealVolleys.push({
      owner: owner.id, target: target.id, n: 1, wait: p.skill.interval ?? .07, dir, color: p.color, skill: p.skill,
    });
  }
  p.swellTo = touching ? 1 : 0;
}

const SEAL_SWELL_TIME = .1;

/** Linear approach. One add per circle; hitstop keeps ticking it so the grow reads on the frozen hit. */
export function easeSealSwells(g: FightGame, dt: number): void {
  const step = dt / SEAL_SWELL_TIME;
  for (const p of g.projectiles) {
    if (!SCRIPTS[p.fx]?.swell) continue;
    const cur = p.swell ?? 0;
    const to = p.swellTo ?? 0;
    if (cur === to) continue;
    p.swell = cur < to ? Math.min(to, cur + step) : Math.max(to, cur - step);
  }
}

function stepSealVolleys(g: FightGame, dt: number): void {
  // 剪: the field's string runs its own count with the skill's own finale knock; the seal stays six.
  const cap = (v: SealVolley) => SCRIPTS[v.skill.fx]?.ownCount ? (v.skill.count ?? 4) : SEAL_HITS;
  for (const v of g.sealVolleys) {
    if (v.n >= cap(v)) continue;
    v.wait -= dt;
    if (v.wait > 0) continue;
    const owner = g.fighterById(v.owner);
    const target = g.fighterById(v.target);
    v.n += 1;
    v.wait = v.skill.interval ?? .07;
    if (!owner || !target || target.hp <= 0) { v.n = cap(v); continue; }
    const sk = withGuard({ ...v.skill, knock: v.n >= cap(v) ? (v.skill.knock ?? SEAL_FINALE_KNOCK) : 0 }, v.n - 1);
    if (hit(g, owner, target, sk, { hit: new Set() }, target.x - v.dir * 40)) {
      const mark = SCRIPTS[v.skill.fx]?.mark;
      if (mark) g.effect(mark, target.x, target.y - 85, v.color, .22, { dir: v.dir, radius: 56 });
      else g.effect('burst', target.x, target.y - 80, v.color, .2, { radius: (v.skill.size ?? 140) * .4 });
    }
  }
  // ponytail: in-place cull, same reason as the projectile list — this runs every step.
  let w = 0;
  for (let i = 0; i < g.sealVolleys.length; i++) {
    const v = g.sealVolleys[i];
    if (v.n < cap(v)) g.sealVolleys[w++] = v;
  }
  g.sealVolleys.length = w;
}

/** Append to a capped trail. ponytail: the evicted point object is recycled as the newest head —
 *  a full-screen barrage would otherwise hand GC ~2000 short-lived points a second. */
function pushTrail(p: Projectile, cap: number): void {
  if (p.trail.length >= cap) {
    const head = p.trail.shift();
    if (head) { head.x = p.x; head.y = p.y; p.trail.push(head); }
    return;
  }
  p.trail.push({ x: p.x, y: p.y });
}

/** One clean hit. `pass` leaves the shot up; otherwise it pops. */
function touchProjectile(g: FightGame, p: Projectile, owner: Fighter | undefined = g.fighterById(p.owner)): void {
  if (!owner || p.settled || p.life <= 0) return;
  // Same filter as opponents(), without the per-shot array.
  for (const target of g.fighters) {
    if (!g.isEnemy(owner, target) || target.hp <= 0 || target.echo) continue;
    const bandY = SCRIPTS[p.fx]?.hitY ?? 72;
    if (Math.abs(p.x - target.x) >= 38 + girth(target) + p.radius || Math.abs(p.y - (target.y - 83)) >= bandY) continue;
    if (!hit(g, owner, target, p.skill, { hit: p.hit }, p.x - Math.sign(p.vx) * 40)) continue;
    g.effect('burst', p.x, p.y, p.color, .3, { radius: p.size * .8 });
    SCRIPTS[p.fx]?.pulse?.(g, p, target);
    const pass = p.skill.contact === 'pass' || (SCRIPTS[p.fx]?.boomerang && !p.returned);
    if (!pass) p.life = 0;
    break;
  }
}

function landProjectile(g: FightGame, p: Projectile): void {
  const floor = p.floor ?? p.skill.floor;
  if (!floor || p.settled) return;
  if (floor === 'pop') {
    if (p.y < FLOOR - 6) return;
    p.life = 0;
    g.effect('star-pop', p.x, FLOOR - 8, p.color, .25, { radius: 34 });
    return;
  }
  if (p.y < FLOOR) return;
  p.y = FLOOR;
  const landFx = SCRIPTS[p.fx]?.landFx;
  if (landFx) g.effect(landFx, p.x, FLOOR, p.color, .5);
  if (floor === 'splash') {
    p.life = 0;
    g.effect('burst', p.x, FLOOR - 8, p.color, .3, { radius: 44 });
  } else if (floor === 'drop') p.life = 0;
  else {
    p.vx = 0;
    p.vy = 0;
    p.settled = true;
    p.life = 3;
    p.hit.clear();
  }
}

/** 微笑号出航. Owns motion and hits. */
function stepSmileShip(g: FightGame, p: Projectile): boolean {
  const dir = Math.sign(p.vx) || 1;
  const u = Math.min(1, Math.max(0, (p.age - SHIP_HOLD) / SHIP_SWEEP));
  const front = dir > 0 ? u * 2 * W - SHIP_BLANK * W : W - u * 2 * W + SHIP_BLANK * W;
  const stern = front - dir * (1 - SHIP_BLANK) * W;
  p.x = front;
  pushTrail(p, 12);
  if (p.age >= SHIP_HOLD + SHIP_SWEEP) { p.life = 0; return true; }
  if (p.age < SHIP_HOLD) return true;
  const lo = Math.min(front, stern), hi = Math.max(front, stern);
  const owner = g.fighterById(p.owner);
  if (owner) {
    for (const o of g.opponents(owner)) {
      if (o.hp <= 0 || isInvulnerable(o)) continue;
      if (o.x > hi + 38 || o.x < lo - 38 || Math.abs(p.y - (o.y - 83)) >= 72) continue;
      if (!o.blocking) o.vx = dir * SHIP_PUSH;
      const mark = p.marks?.get(o.id);
      let n = 1;
      if (mark) {
        if (mark.n >= SHIP_SEGMENTS || p.age < mark.next) continue;
        mark.n++;
        mark.next = p.age + (p.skill.interval ?? .12);
        n = mark.n;
      } else {
        if (!p.marks) p.marks = new Map();
        p.marks.set(o.id, { n: 1, next: p.age + (p.skill.interval ?? .12) });
      }
      const seg = n > SHIP_FULL ? { ...p.skill, damage: p.skill.damage * SHIP_TAIL_MUL } : p.skill;
      if (hit(g, owner, o, seg, { hit: new Set() }, o.x - dir * 40)) {
        g.effect('burst', o.x, p.y, p.color, .3, { radius: p.size * .45 });
      }
    }
  }
  return true;
}

/** 火的故事. Owns motion and the blast. */
function stepFuga(g: FightGame, p: Projectile, dt: number): boolean {
  p.x += p.vx * dt;
  pushTrail(p, 48);
  const owner = g.fighterById(p.owner);
  let boom = false;
  if (p.age >= FUGA_FUSE) {
    if (owner) {
      for (const o of g.opponents(owner)) {
        if (o.hp <= 0 || isInvulnerable(o)) continue;
        if (Math.abs(p.x - o.x) < 38 + p.radius && Math.abs(p.y - (o.y - 83)) < 72) { boom = true; break; }
      }
    }
    if (!boom && ((p.vx < 0 && p.x <= X_MIN + 6) || (p.vx > 0 && p.x >= X_MAX - 6))) boom = true;
  }
  if (boom) {
    fugaBurst(g, p, owner);
    p.life = 0;
  }
  return true;
}

/** 带骨肉之人: the chunk bounces until she picks it up. Hits still pass through. */
function stepMeat(g: FightGame, p: Projectile, dt: number): boolean {
  p.life += dt;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (p.x <= X_MIN && p.vx < 0) { p.x = X_MIN; p.vx = -p.vx; p.hit.clear(); }
  else if (p.x >= X_MAX && p.vx > 0) { p.x = X_MAX; p.vx = -p.vx; p.hit.clear(); }
  const owner = g.fighterById(p.owner);
  if (!owner || owner.hp <= 0) p.life = 0;
  else if (Math.abs(p.x - owner.x) < 38 + p.radius && Math.abs(p.y - (owner.y - 83)) < 72) p.life = 0;
  pushTrail(p, 7);
  touchProjectile(g, p);
  return true;
}

function stepParfait(g: FightGame, p: Projectile): boolean {
  const owner = g.fighterById(p.owner);
  if (!owner) return true;
  const tick = Math.floor(p.age / (p.skill.interval ?? .28));
  if (tick !== p.ticked && tick < (p.skill.count ?? 22)) {
    p.ticked = tick;
    spawnMatchaBlob(g, owner, p, tick);
  }
  return true;
}

function stepFirebird(g: FightGame, p: Projectile): boolean {
  const owner = g.fighterById(p.owner);
  if (!owner) return true;
  if (!p.marks) p.marks = new Map();
  for (const o of g.opponents(owner)) {
    if (o.hp <= 0 || isInvulnerable(o)) continue;
    const mark = p.marks.get(o.id);
    if (mark && (mark.n >= 2 || p.age < mark.next)) continue;
    if (Math.abs(o.x - p.x) >= 30 + p.radius || o.y < FLOOR - 250) continue;
    if (!hit(g, owner, o, p.skill, { hit: new Set() }, p.x)) continue;
    if (mark) { mark.n++; mark.next = p.age + FIREBIRD_TICK; }
    else p.marks.set(o.id, { n: 1, next: p.age + FIREBIRD_TICK });
  }
  return true;
}

function stepBlackhole(g: FightGame, p: Projectile): boolean {
  const owner = g.fighterById(p.owner);
  if (!owner) return true;
  for (const o of g.opponents(owner)) {
    if (o.hp <= 0 || isInvulnerable(o)) continue;
    const dx = p.x - o.x;
    if (Math.abs(dx) < BLACKHOLE_RADIUS) o.vx = Math.sign(dx) * BLACKHOLE_PULL * (o.y < FLOOR - .5 ? .4 : 1);
  }
  const tick = Math.floor(p.age / (p.skill.interval ?? .2));
  if (tick !== p.ticked) {
    p.ticked = tick;
    p.hit.clear();
    for (const o of g.opponents(owner)) {
      if (Math.abs(o.x - p.x) < BLACKHOLE_RADIUS && Math.abs(o.y - 83 - p.y) < 72) hit(g, owner, o, p.skill, { hit: p.hit }, p.x);
    }
  }
  return true;
}

function stepMega(g: FightGame, p: Projectile): boolean {
  const owner = g.fighterById(p.owner);
  if (!owner) return false;
  for (const o of g.opponents(owner)) {
    if (o.hp <= 0 || isInvulnerable(o) || o.blocking) continue;
    if (Math.abs(o.x - p.x) < 38 + p.radius && Math.abs(p.y - (o.y - 83)) < 72) o.vx = Math.sign(p.vx || 1) * MEGA_PUSH;
  }
  return false;
}

function stepSnip(g: FightGame, p: Projectile): boolean {
  const owner = g.fighterById(p.owner);
  if (!owner) return true;
  if (!p.marks) p.marks = new Map();
  for (const o of g.opponents(owner)) {
    if (o.hp <= 0 || p.life <= 0) continue;
    if (p.marks.has(o.id)) continue;
    if (Math.abs(p.x - o.x) >= SNIP_BAND_X || Math.abs(p.y - (o.y - 83)) >= SNIP_BAND_Y) continue;
    const dir = Math.sign(o.x - p.x) || 1;
    if (!hit(g, owner, o, { ...p.skill, knock: 0 }, { hit: new Set() }, p.x)) continue;
    p.marks.set(o.id, { n: 1, next: 0 });
    g.effect('snip', p.x, p.y, p.color, .22, { dir, radius: 56 });
    g.sealVolleys.push({ owner: owner.id, target: o.id, n: 1, wait: p.skill.interval ?? .15, dir, color: p.color, skill: p.skill });
  }
  return true;
}

SCRIPTS['smile-ship'] = { shot: (g, p) => stepSmileShip(g, p) };
SCRIPTS['fuga'] = { shot: (g, p, dt) => stepFuga(g, p, dt) };
SCRIPTS['meat'] = { shot: (g, p, dt) => stepMeat(g, p, dt), oneShot: true };
SCRIPTS['parfait'] = { shot: (g, p) => stepParfait(g, p) };
SCRIPTS['firebird'] = { shot: (g, p) => stepFirebird(g, p) };
SCRIPTS['blackhole'] = { shot: (g, p) => stepBlackhole(g, p) };
SCRIPTS['mega'] = { shot: (g, p) => stepMega(g, p) };
SCRIPTS['snip'] = { shot: (g, p) => stepSnip(g, p) };
SCRIPTS['shove'] = {
  noKnock: true,
  hit(g, attacker, defender, source, dir) {
    defender.stun = .5 * defender.stunMul;
    defender.knocked = 0;
    defender.vx = 0;
    defender.vy = 0;
    defender.x -= dir * 28;
    const face = Math.sign(attacker.x - defender.x) || (dir > 0 ? -1 : 1);
    defender.facing = face < 0 ? -1 : 1;
    if ('tossAt' in source) {
      const atk = source as Attack;
      atk.liftAt = atk.t + .1;
      atk.tossAt = atk.t + .22;
    }
    return true;
  },
};
SCRIPTS['seal'] = {
  hit(g, _attacker, defender) {
    defender.vy = 0;
    defender.knocked = 0;
    if (!has(defender, 'lockGuard')) g.text('驱邪', defender.x, defender.y - 195, '#e6d4ff', .6, 20);
    addMod(defender, 'lockGuard', PURGE_TIME);
    return true;
  },
};
SCRIPTS['ban'] = {
  hit(g, _attacker, defender) {
    defender.ban = BAN_TIME;
    defender.root = 0;
    defender.rootHits = 0;
    defender.rootLevel = 'move';
    defender.vy = Math.min(defender.vy, 0);
    defender.knocked = 0;
    defender.dodge = 0;
    defender.stun = BAN_TIME * defender.stunMul;
    g.text('拉黑!', defender.x, defender.y - 195, '#ff5a5a', .7, 22);
    return 'still';
  },
};
SCRIPTS['infinite'] = {
  cast(_g, f) { addMod(f, 'noGain', 4.4, { max: true }); },
};
SCRIPTS['world'] = {
  timeStop: true,
  cast(g, f) {
    g.timeStop = f.id;
    // 此即世界: gains stay locked through the chant and the freeze, so the punish window
    // cannot pay toward the next cast. One clock covers the cast plus the 3s root.
    const s = f.attack?.skill;
    if (s) addMod(f, 'noGain', s.duration + (s.root ?? 0), { max: true });
  },
};
/** Repel pulse while a seated super is up: anyone closing in gets bounced. Returns whether anyone
 *  was pushed. `ahead` widens the reach on the facing side, for a hitbox that sits in front. */
function repelPulse(g: FightGame, f: Fighter, power: number, range = DRUM_REPEL_RANGE, ahead = range): boolean {
  let pushed = false;
  // In-place scan: this runs every 0.1s through the war pose, so no opponents() array per tick.
  for (const o of g.fighters) {
    if (!g.isEnemy(f, o) || o.hp <= 0 || o.echo || isInvulnerable(o)) continue;
    const dx = o.x - f.x;
    const reach = dx * f.facing >= 0 ? ahead : range;
    if (Math.abs(dx) < reach) {
      const dir = Math.sign(dx) || f.facing;
      o.vx = dir * power;
      o.stun = Math.max(o.stun, .22);
      pushed = true;
    }
  }
  return pushed;
}

function step_shove(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  if (a.tossAt > 0) {
    const release = a.t >= a.tossAt;
    for (const id of a.hit) {
      const o = g.fighters.find(p => p.id === id);
      if (!o || o.hp <= 0) continue;
      const face = Math.sign(f.x - o.x) || -f.facing;
      o.facing = face < 0 ? -1 : 1;
      if (release) {
        const dir = Math.sign(o.x - f.x) || f.facing;
        o.vx = dir * 3200;
        o.vy = -560;
        o.knocked = .9;
        o.downTime = 0;
        o.stun = Math.max(o.stun, .4);
      } else {
        o.vx = 0;
        o.vy = a.t < a.liftAt ? -20 : -120;
        o.knocked = 0;
        o.stun = Math.max(o.stun, .3);
      }
    }
    if (release) {
      a.liftAt = 0;
      a.tossAt = 0;
      a.t = Math.max(a.t, s.duration - .22);
    }
  }
  if (a.hit.size === 0 && a.t >= s.start && a.t < s.start + .72) {
    f.x += f.facing * (s.speed ?? 700) * dt;
    applyMelee(g, f, a);
    // Pale gold silhouette, same source-atop wash as 墨缇丝. One stamp per 1/16s along the lunge.
    if (Math.floor(a.t * 16) !== Math.floor((a.t - dt) * 16)) {
      g.effect('ghost', f.x - f.facing * 24, f.y, '#ffe7a8', .3, { fighter: f.id, alpha: .55, tint: '#ffe7a8' });
    }
  }
  if (a.hit.size === 0 && a.t >= s.start + .72) a.t = s.duration;
}

/** 双踩地狱: the stage beams of this cast, so the last wave can turn them red. */
const drumLights = new WeakMap<Attack, Effect>();

function step_drums(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  if (!a.emitted) {
    a.emitted = true;
    repelPulse(g, f, DRUM_REPEL_PUSH);
    g.effect('drums', f.x, f.y, f.data.color, s.duration, { dir: f.facing });
    // Budokan: the first thing off is her own mask, and two stage beams cross on her.
    g.effect('mask-off', f.x, f.y - 168, '#f4ecff', .9, { dir: f.facing });
    drumLights.set(a, g.effect('stage-lights', f.x, FLOOR, f.data.color, s.duration, {}));
    g.effect('kick-wave', f.x, FLOOR, f.data.color, .45, { radius: DRUM_REPEL_RANGE });
  }
  const prevT = Math.max(0, a.t - dt);
  if (a.t < s.duration - DRUM_SLUMP) {
    const prev = Math.floor(prevT / DRUM_REPEL_EVERY);
    const cur = Math.floor(a.t / DRUM_REPEL_EVERY);
    // Every pulse is a double-kick on the bass drums: a wave along the floor and fire under her feet.
    if (cur > prev) {
      repelPulse(g, f, DRUM_REPEL_PUSH);
      g.effect('kick-wave', f.x, FLOOR, f.data.color, .45, { radius: DRUM_REPEL_RANGE });
    }
  }
  const row = drumRow(a.t, s.duration), was = drumRow(prevT, s.duration);
  if (row === 1 && was !== 1) {
    const y = f.y - 78;
    g.effect('drum-wave', f.x - 110, y, '#f4ecff', .32, { radius: 24 });
    g.effect('drum-wave', f.x + 110, y, '#f4ecff', .32, { radius: 24 });
  }
  if (a.shots === DRUM_PER_WAVE * (DRUM_WAVES - 1) && a.liftAt === 0) {
    // The big last wave opens on a crash, and the beams go red.
    a.liftAt = a.t;
    const lights = drumLights.get(a);
    if (lights) lights.n = 1;
    g.shake = Math.max(g.shake, 5);
    g.effect('crash-cymbal', f.x, f.y - 210, '#ffe9a8', .4, { radius: 70 });
  }
  if (row === 2 && was !== 2) {
    // 打鼓打似了: the sticks fly, she goes face down on the kit and her soul slips out.
    g.effect('stick-fly', f.x - 34, f.y - 150, '#c4a574', .9, { dir: -1 });
    g.effect('stick-fly', f.x + 34, f.y - 150, '#c4a574', .9, { dir: 1 });
    g.effect('hug-soul', f.x, f.y - 190, '#f4ecff', 1, { follow: f.id, ox: 0, oy: -190 });
  }
}

/** 让大家幸福的音乐: seated at the piano, bouncing anyone who closes in on a fixed beat. */
const MUSIC_REPEL_EVERY = .3;
const MUSIC_REPEL_RANGE = 180;
const MUSIC_REPEL_PUSH = 520;

function step_music(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  if (!a.emitted) {
    a.emitted = true;
    repelPulse(g, f, MUSIC_REPEL_PUSH, MUSIC_REPEL_RANGE);
    g.effect('happymusic', f.x, f.y, f.data.color, s.duration, { dir: f.facing });
  }
  if (a.t < s.duration) {
    const prev = Math.floor(Math.max(0, a.t - dt) / MUSIC_REPEL_EVERY);
    const cur = Math.floor(a.t / MUSIC_REPEL_EVERY);
    if (cur > prev && repelPulse(g, f, MUSIC_REPEL_PUSH, MUSIC_REPEL_RANGE)) {
      g.effect('burst', f.x, f.y - 80, f.data.color, .25, { radius: MUSIC_REPEL_RANGE });
    }
  }
}

function step_mortis(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  if (!a.emitted) {
    a.emitted = true;
    const foe = g.opponents(f)
      .filter(o => o.hp > 0 && (o.x - f.x) * f.facing >= -20 && Math.abs(o.x - f.x) < s.range)
      .sort((p, q) => Math.abs(p.x - f.x) - Math.abs(q.x - f.x))[0];
    const dist = foe ? Math.max(48, Math.abs(foe.x - f.x)) : s.range;
    g.effect('mortis', f.x, f.y, f.data.color, s.duration, { dir: f.facing, radius: dist });
  }
}

function step_poem(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  if (a.shots === 0) {
    a.shots = 1;
    for (const o of g.opponents(f)) {
      if (o.hp <= 0 || isInvulnerable(o)) continue;
      const dx = o.x - f.x;
      if (Math.abs(dx) < POEM_REPEL_RANGE) {
        o.vx = (Math.sign(dx) || f.facing) * POEM_REPEL_PUSH;
        o.stun = Math.max(o.stun, .2);
      }
    }
    g.effect('poem', f.x, f.y - 80, f.data.color, s.start, { radius: POEM_REPEL_RANGE });
  }
}

function step_wind(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  if (!a.emitted && a.t >= s.start) {
    a.emitted = true;
    g.effect('wind', f.x, f.y - 85, f.data.color, .45, { dir: f.facing });
    f.x = clamp(f.x + f.facing * s.range, X_MIN, X_MAX);
    g.effect('wind', f.x, f.y - 85, f.data.color, .45, { dir: -f.facing });
    g.effect('dust', f.x, FLOOR, '#afa1c1', .3, { radius: 25 });
  }
}

function step_violet(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  if (!a.emitted && a.t >= s.start) {
    a.emitted = true;
    violetBurst(g, f, s);
  }
  if (a.emitted && a.shots === 0 && a.t >= s.start + VIOLET_WARP) {
    a.shots = 1;
    f.x = f.x < W / 2 ? X_MAX : X_MIN;
    const foe = g.targetFor(f);
    if (foe) f.facing = foe.x >= f.x ? 1 : -1;
    g.effect('dust', f.x, FLOOR, '#afa1c1', .3, { radius: 25 });
    violetBurst(g, f, s);
  }
}

function step_snip(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  if (a.t < s.start) {
    if (a.shots === 0) {
      a.shots = 1;
      const mark = g.opponents(f)
        .filter(o => Math.abs(o.x - f.x) <= s.range)
        .sort((p, q) => Math.abs(p.x - f.x) - Math.abs(q.x - f.x))[0];
      a.anchor = mark ? mark.x : f.x;
    }
    let live = g.effects.find(e => e.type === 'snip-mark' && e.fighter === f.id);
    if (!live) {
      g.effect('snip-mark', a.anchor, FLOOR - 85, f.data.color, s.start, { fighter: f.id });
      live = g.effects[g.effects.length - 1];
    }
    live.x = a.anchor;
    live.y = FLOOR - 85;
    live.max = s.start;
    live.life = Math.max(.04, s.start - a.t);
  }
}

/** 寿来: the mark locks the nearest body in range, then the burst pays out from that spot. */
function step_lifedraw(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  if (a.t >= s.start) return;
  if (a.shots === 0) {
    a.shots = 1;
    const mark = g.opponents(f)
      .filter(o => Math.abs(o.x - f.x) <= s.range)
      .sort((p, q) => Math.abs(p.x - f.x) - Math.abs(q.x - f.x))[0];
    a.anchor = mark ? mark.x : f.x;
  }
  const live = g.effects.find(e => e.type === 'lifedraw-mark' && e.fighter === f.id)
    ?? g.effect('lifedraw-mark', a.anchor, FLOOR - 6, '#d9ffe8', s.start, { fighter: f.id, radius: s.size ?? LIFEDRAW_R });
  live.x = a.anchor;
  live.y = FLOOR - 6;
  live.max = s.start;
  live.life = Math.max(.04, s.start - a.t);
}

/** 寿来: the burst lands once on the locked spot; each clean hit leaves an orb that flies home. */
function emit_lifedraw(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  const r = s.size ?? LIFEDRAW_R;
  const mark = g.effects.find(e => e.type === 'lifedraw-mark' && e.fighter === f.id);
  if (mark) mark.life = 0;
  const x = a.anchor;
  g.effect('lifedraw-burst', x, FLOOR - 82, '#eafff2', .5, { radius: r });
  g.shake = Math.max(g.shake, 7);
  for (const o of g.opponents(f)) {
    if (isInvulnerable(o)) continue;
    // The drawn circle is the hitbox: r across, and 88px of air above the floor.
    if (Math.abs(o.x - x) >= r) continue;
    if (Math.abs(o.y - FLOOR) >= LIFEDRAW_BAND_Y) continue;
    hit(g, f, o, s, { hit: new Set() }, x);
  }
}

/** 寿来: one white orb per clean hit. It pops up at a random angle, then the pull bends and speeds it home. */
function hit_lifedraw(g: FightGame, attacker: Fighter, defender: Fighter): void {
  const tag = 'orb' + defender.id + '-' + g.age.toFixed(3);
  // Upward pop: mostly vertical, with a sideways lean that varies per hit.
  const ang = -Math.PI / 2 + Math.sin(defender.id * 12.9898 + g.age * 7.13) * Math.PI * .45;
  const orb = g.effect('soul-orb', defender.x, defender.y - 92, '#ffffff', SOUL_ORB_TIME, {
    vx: Math.cos(ang) * 210, vy: Math.sin(ang) * 210,
  });
  addMod(attacker, 'soulorb', SOUL_ORB_TIME, {
    tag, pulseEvery: 60,
    pulse: (_game, who) => {
      // The mod is the clock; the effect is the body. Only their tag ties the pair together.
      const m = who.mods.find(x => x.kind === 'soulorb' && x.tag === tag);
      if (!m) return;
      const elapsed = SOUL_ORB_TIME - m.left;
      const tx = who.x, ty = who.y - 150;
      if (elapsed < SOUL_ORB_POP) {
        // The pop keeps its launch velocity and bleeds a little speed.
        orb.vx = (orb.vx ?? 0) * .99;
        orb.vy = (orb.vy ?? 0) * .995;
      } else {
        // Attraction: turn toward her, with the pull tightening and the target speed climbing.
        const t = Math.min(1, (elapsed - SOUL_ORB_POP) / (SOUL_ORB_TIME - SOUL_ORB_POP));
        const dx = tx - orb.x, dy = ty - orb.y;
        const d = Math.hypot(dx, dy) || 1;
        const spd = 120 + t * 1100;
        const turn = .12 + t * .3;
        orb.vx = (orb.vx ?? 0) + (dx / d * spd - (orb.vx ?? 0)) * turn;
        orb.vy = (orb.vy ?? 0) + (dy / d * spd - (orb.vy ?? 0)) * turn;
      }
      const sx = (orb.vx ?? 0) / 60, sy = (orb.vy ?? 0) / 60;
      const d = Math.hypot(tx - orb.x, ty - orb.y);
      if (elapsed >= SOUL_ORB_POP && Math.hypot(sx, sy) >= d - 6) {
        orb.x = tx;
        orb.y = ty;
        orb.life = 0;
        m.left = 0;
      } else {
        orb.x += sx;
        orb.y += sy;
      }
    },
    onExpire: (_game, who) => {
      orb.life = 0;
      if (who.hp <= 0) return;
      who.hp = Math.min(who.data.hp, who.hp + SOUL_ORB_HEAL);
      _game.text('+' + SOUL_ORB_HEAL, who.x, who.y - 160, HEAL_TEXT, .6, 18);
    },
  });
}

function step_fuga(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  if (a.t < s.start) {
    let live = g.effects.find(e => e.type === 'fuga-bow' && e.fighter === f.id);
    if (!live) {
      g.effect('fuga-bow', f.x, f.y - 85, f.data.color, s.start, { fighter: f.id, dir: f.facing });
      live = g.effects[g.effects.length - 1];
    }
    live.x = f.x;
    live.y = f.y - 85;
    live.dir = f.facing;
    live.max = s.start;
    live.life = Math.max(.04, s.start - a.t);
  }
}

/** 大闹一场: each strike slides forward across its gap (skill.speed over RIOT_GAP), then hits.
 *  A hit reels them onto the fist; later strikes carry them. A miss still walks the route.
 *  anchor / liftAt are this stride's start and end. liftAt 0 means the first stride is unplanned. */
function step_riot(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  // Each new cell leaves the previous one behind as a flat copy of her color.
  const now = clipFor(f);
  const t = a.t;
  a.t = Math.max(0, t - dt);
  const prev = clipFor(f);
  a.t = t;
  if (prev.sheet !== now.sheet || prev.col !== now.col || prev.row !== now.row) {
    const cell = now.sheet === 'world' ? now.row * 4 + now.col : 0;
    const life = now.sheet === 'world' && cell >= RIOT_HITS ? .11 : RIOT_GAP;
    g.effect('ghost', f.x, f.y, f.data.color, life, { fighter: f.id, alpha: .55, tint: f.data.color, sheet: prev.sheet, col: prev.col, row: prev.row, facing: f.facing });
  }
  if (a.t < s.start) return;
  const stepMax = s.speed ?? 55;
  const reach = (o: Fighter) => {
    if (o.hp <= 0 || isInvulnerable(o)) return false;
    const gap = (o.x - f.x) * f.facing;
    return gap >= -20 && gap < s.range && Math.abs(o.y - f.y) < 112;
  };
  const plan = () => {
    let step = stepMax;
    if (a.hold < 0) {
      let gap = Infinity;
      for (const o of g.opponents(f)) {
        const d = (o.x - f.x) * f.facing;
        if (o.hp > 0 && d >= -20 && Math.abs(o.y - f.y) < 112 && d < gap) gap = d;
      }
      if (gap < Infinity) step = Math.min(stepMax, Math.max(0, gap - s.range * .5));
    }
    a.anchor = f.x;
    a.liftAt = clamp(f.x + f.facing * step, X_MIN, X_MAX);
  };
  if (a.liftAt === 0) plan();
  while (a.shots < RIOT_HITS && a.t >= s.start + (a.shots + 1) * RIOT_GAP) {
    f.x = a.liftAt;
    if (a.hold < 0) {
      for (const o of g.opponents(f)) {
        if (!reach(o)) continue;
        a.hold = o.id;
        o.attack = null;
        retainEscape(o, !!s.super);
        break;
      }
    }
    const last = a.shots >= RIOT_HITS - 1;
    const o = a.hold >= 0 ? g.fighters.find(p => p.id === a.hold) : undefined;
    if (o && o.hp > 0) hit(g, f, o, withFinale(s, last), { hit: new Set() });
    a.shots++;
    if (a.shots < RIOT_HITS) plan();
  }
  if (a.shots < RIOT_HITS) {
    const u = clamp((a.t - s.start - a.shots * RIOT_GAP) / RIOT_GAP, 0, 1);
    f.x = a.anchor + (a.liftAt - a.anchor) * u;
  }
  if (a.hold >= 0 && a.shots < RIOT_HITS) {
    const o = g.fighters.find(p => p.id === a.hold);
    if (o && o.hp > 0) {
      o.y = FLOOR;
      o.vx = 0;
      o.vy = 0;
      o.knocked = 0;
      o.stun = Math.max(o.stun, .3);
      o.facing = (f.facing < 0 ? 1 : -1);
      const goal = clamp(f.x + f.facing * 58, X_MIN, X_MAX);
      const pull = stepMax / RIOT_GAP * dt;
      const dx = goal - o.x;
      o.x += Math.abs(dx) <= pull ? dx : Math.sign(dx) * pull;
    }
  }
}

/** 入侵秀: slide until a hit, then hold the recover pose. Knockback is 40px at contact
 *  and 200px after a full run; past 160px a clean hit also knocks down.
 *  vx decays at 9, so the impulse is the distance times that curve. */
function step_invade(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  if (a.t < s.start || a.shots > 0 || a.t >= s.duration - .08) return;
  f.x += f.facing * (s.speed ?? 640) * dt;
  const maxRun = (s.speed ?? 640) * Math.max(.05, s.duration - s.start - .08);
  const run = Math.abs(f.x - a.anchor);
  const px = 40 + 160 * Math.min(1, run / maxRun);
  const prev = a.skill;
  a.skill = {
    ...prev,
    knock: px * (1 - Math.exp(-9 * dt)) / dt,
    ...(run >= maxRun * .5 ? { react: { kind: 'knockdown' as const, vy: -240, knocked: .72 } } : {}),
  };
  const before = a.hit.size;
  applyMelee(g, f, a);
  a.skill = prev;
  const bucket = Math.floor(a.t * 30);
  if (bucket % 3 === 0 && bucket !== Math.floor((a.t - dt) * 30)) g.effect('ghost', f.x - f.facing * 18, f.y, f.data.color, .18, { fighter: f.id, alpha: .3 });
  if (a.hit.size === before) return;
  a.shots = 1;
  const recoverAt = s.start + Math.min(.1, (s.duration - s.start) * .4);
  if (a.t < recoverAt) a.t = recoverAt;
}

/** 全力碰撞: one grab, then five floor slams. Damage is the skill's per hit.
 *  A miss snaps to a short recover so the slam string does not play out. */
function step_crash(g: FightGame, f: Fighter, a: Attack, _dt: number): void {
  const s = a.skill;
  const hits = s.count ?? 5;
  const gap = s.interval ?? .22;
  const catchEnd = s.start + .12;
  if (a.hold < 0 && a.tossAt === 0 && a.t >= s.start && a.t < catchEnd) {
    for (const o of g.opponents(f)) {
      if (o.hp <= 0 || isInvulnerable(o)) continue;
      const radial = s.hitbox !== 'front';
      const front = (o.x - f.x) * f.facing >= -20;
      if ((radial || front) && Math.abs(o.x - f.x) < s.range && Math.abs(o.y - f.y) < 112) {
        a.hold = o.id;
        a.tossAt = a.t;
        g.hitstop = Math.max(g.hitstop, .06);
        g.effect('grab', o.x, o.y - 80, f.data.color, .25, { radius: 48 });
        o.stun = Math.max(o.stun, .35);
        o.vx = 0;
        o.vy = 0;
        o.knocked = 0;
        o.attack = null;
        retainEscape(o, !!s.super);
        break;
      }
    }
  }
  if (a.hold < 0 && a.tossAt === 0 && a.t >= catchEnd) {
    a.tossAt = -1;
    a.t = Math.max(a.t, s.duration - .55);
    return;
  }
  if (a.hold < 0) return;
  const o = g.fighters.find(p => p.id === a.hold);
  if (!o || o.hp <= 0) { a.hold = -1; a.t = s.duration; return; }
  const u = clamp((a.t - a.tossAt - a.shots * gap) / gap, 0, 1);
  o.x = clamp(f.x + f.facing * 54, X_MIN, X_MAX);
  o.y = FLOOR - Math.sin(u * Math.PI) * 86;
  o.vx = 0;
  o.vy = 0;
  o.knocked = 0;
  o.stun = Math.max(o.stun, .3);
  o.facing = (f.facing < 0 ? 1 : -1);
  if (a.shots >= hits || a.t < a.tossAt + (a.shots + 1) * gap) return;
  o.y = FLOOR;
  a.hit = new Set();
  const last = a.shots >= hits - 1;
  hit(g, f, o, last
    ? { ...s, knock: 140, react: { kind: 'knockdown', vy: -140, knocked: .72 } }
    : { ...s, knock: 0, react: { kind: 'pin', stun: .25, holdStill: true } }, a);
  g.effect('slam', o.x, FLOOR, f.data.color, .28, { radius: 78 });
  a.shots++;
  if (a.shots >= hits) {
    a.hold = -1;
    a.t = Math.max(a.t, s.duration - .3);
  }
}

function step_slam(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  if (a.hold < 0 && a.t >= s.start && a.t < s.start + .45) {
    f.x += f.facing * (s.speed ?? 220) * dt;
    for (const o of g.opponents(f)) {
      if (o.hp <= 0 || isInvulnerable(o)) continue;
      const front = (o.x - f.x) * f.facing >= -20;
      if (Math.abs(o.x - f.x) < s.range && front && Math.abs(o.y - f.y) < 112) {
        a.hold = o.id;
        a.tossAt = a.t + .18;
        g.effect('umiri-grip', o.x - f.facing * 28, o.y - 90, f.data.color, .55);
        g.effect('umiri-veil', o.x, o.y - 90, f.data.color, .95);
        o.stun = .6;
        o.vx = 0;
        o.vy = 0;
        o.knocked = 0;
        o.attack = null;
        retainEscape(o, !!s.super);
        break;
      }
    }
  }
  if (a.hold >= 0 && a.tossAt > 0) {
    const o = g.fighters.find(p => p.id === a.hold);
    if (o && o.hp > 0) {
      if (a.t < a.tossAt) {
        o.x = f.x + f.facing * 48;
        o.y = FLOOR;
        o.vx = 0;
        o.vy = 0;
        o.stun = Math.max(o.stun, .3);
        const face = Math.sign(f.x - o.x) || -f.facing;
        o.facing = face < 0 ? -1 : 1;
      } else {
        o.x = f.x - f.facing * 80;
        o.y = FLOOR;
        const quote = o.mods.find(m => m.kind === 'look' && m.mark === 'umiri-quote' && m.from === f.id && m.left > 0);
        const kept = hit(g, f, o, quote ? { ...s, damage: s.damage * 1.2 } : s, a) && !!quote;
        if (kept && quote) {
          quote.left = 0;
          g.text('履约', o.x, o.y - 212, f.data.color, .8, 20);
        }
        g.effect('umiri-arc', f.x, FLOOR, f.data.color, .38, { dir: f.facing });
        g.effect('umiri-crash', o.x, FLOOR, f.data.color, .85, { n: kept ? 1 : 0 });
        a.tossAt = 0;
        a.t = Math.max(a.t, s.duration - .35);
      }
    }
  }
  if (a.hold < 0 && a.t > s.start + .5) a.t = s.duration;
}

function step_onegai(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  if (a.hold < 0 && a.t >= s.start && a.t < s.start + .42) {
    f.x += f.facing * (s.speed ?? 520) * dt;
    if (Math.floor(a.t * 16) !== Math.floor((a.t - dt) * 16)) {
      g.effect('ghost', f.x - f.facing * 24, f.y, f.data.color, .3, { fighter: f.id, alpha: .35 });
    }
    for (const o of g.opponents(f)) {
      if (o.hp <= 0 || isInvulnerable(o)) continue;
      const front = (o.x - f.x) * f.facing >= -20;
      if (Math.abs(o.x - f.x) < s.range && front && Math.abs(o.y - f.y) < 112) {
        a.hold = o.id;
        a.tossAt = a.t + ONEGAI_PAUSE;
        // The catch lands with a freeze-frame and a flash, so the pause reads as power, not lag.
        g.hitstop = Math.max(g.hitstop, .09);
        g.effect('grab', o.x, o.y - 80, f.data.color, .3, { radius: 55 });
        o.stun = Math.max(o.stun, .35);
        o.vx = 0;
        o.vy = 0;
        o.knocked = 0;
        o.attack = null;
        retainEscape(o, !!s.super);
        break;
      }
    }
  }
  if (a.hold >= 0 && a.tossAt > 0) {
    const o = g.fighters.find(p => p.id === a.hold);
    if (o && o.hp > 0) {
      if (a.t < a.tossAt) {
        // Held by the wrist in front of the kneel, turned to face her.
        o.x = f.x + f.facing * 58;
        o.y = FLOOR;
        o.vx = 0;
        o.vy = 0;
        o.knocked = 0;
        o.stun = Math.max(o.stun, .3);
        o.facing = (-f.facing) as 1 | -1;
      } else {
        hit(g, f, o, s, a);
        g.effect('hit', o.x, o.y - 90, f.data.color, .25, { radius: 60 });
        a.tossAt = 0;
        a.t = Math.max(a.t, s.duration - .3);
      }
    }
  }
  if (a.hold < 0 && a.t >= s.start + .42) a.t = s.duration;
}

function step_compose(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  if (a.t >= s.start) {
    if (!a.emitted) {
      a.emitted = true;
      g.effect('compose', a.anchor + f.facing * 148, FLOOR, f.data.color, Math.max(.2, s.duration - s.start), { dir: f.facing, radius: 100, fighter: f.id });
      g.text(s.name, f.x, f.y - 190, f.data.color, .65, 17);
    }
    const near = a.anchor + f.facing * 48;
    const far = a.anchor + f.facing * 248;
    const lo = Math.min(near, far), hi = Math.max(near, far);
    while (a.shots < (s.count ?? 1) && a.t >= s.start + a.shots * (s.interval ?? .12)) {
      for (const o of g.opponents(f)) {
        if (o.x >= lo && o.x <= hi) composeTick(g, f, o, s);
      }
      a.shots++;
    }
  }
}

function step_wish(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  if (a.t < s.start) {
    if (a.shots === 0) {
      a.shots = 1;
      const foe = g.opponents(f)
        .filter(o => o.hp > 0)
        .sort((p, q) => Math.abs(p.x - f.x) - Math.abs(q.x - f.x))[0];
      a.anchor = foe ? foe.x : clamp(f.x + f.facing * 240, X_MIN, X_MAX);
    }
    let live = g.effects.find(e => e.type === 'wish-mark' && e.fighter === f.id);
    if (!live) {
      g.effect('wish-mark', a.anchor, FLOOR - 85, f.data.color, s.start, { fighter: f.id });
      live = g.effects[g.effects.length - 1];
    }
    live.x = a.anchor;
    live.y = FLOOR - 85;
    live.max = s.start;
    live.life = Math.max(.04, s.start - a.t);
  }
}

function volley_drums(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  const volley = a.burst || s.count || 1;
  {
      while (a.shots < volley && a.t >= drumShotTime(s, a.shots)) {
        spawnRain(g, f, a, a.shots);
        a.shots++;
      }
    }
}

/** 让大家幸福的音乐: one note per bar, born at the keyboard. Homes, but a short `life` lets it
 *  fade before it can circle back, so running and jumping stay a real answer. */
function spawnHappyNote(g: FightGame, f: Fighter, a: Attack, index: number): void {
  const s = a.skill;
  const speed = 360 * (f.data.trait === 'focus' ? 1.15 : 1);
  const life = s.life ?? .9;
  const skill: Skill = withGuard({ ...s, type: 'projectile', fx: 'music-note', speed, size: 34, life, count: 1, duration: life, start: 0, knock: 150, gain: 2 }, index);
  g.projectiles.push({
    owner: f.id, x: f.x + f.facing * 40, y: f.y - 120,
    vx: f.facing * speed, vy: 0, life, skill, color: f.data.color,
    radius: 10, size: 34, fx: 'music-note', attack: a, hit: new Set(), trail: [], age: 0,
  });
}

function volley_music(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  const volley = a.burst || s.count || 1;
  while (a.shots < volley && a.t >= s.start + a.shots * (s.interval ?? .42)) {
    spawnHappyNote(g, f, a, a.shots);
    a.shots++;
  }
}

function volley_parfait(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  const volley = a.burst || s.count || 1;
  {
      // 抹茶芭菲: one standing zone; the blobs erupt from it on the zone's own clock in stepProjectiles.
      if (!a.emitted && a.t >= s.start) {
        a.emitted = true;
        spawnShot(g, f, a);
        g.effect('parfait', clamp(f.x + f.facing * PARFAIT_DIST, X_MIN, X_MAX), FLOOR, f.data.color, s.life ?? 6.5);
      }
    }
}

function volley_star(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  const volley = a.burst || s.count || 1;
  {
      // 小星星: the stars pour in from the upper left and fall down-right into the lane —
      // each spawn is backed off up-left by its own flight drift so the landing spots cover
      // the lane, two staggered sweeps near to far. A missed read chains into the next star.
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
          skill: s,
          color: f.data.color,
          radius: 11,
          size: s.size ?? 46,
          fx: 'star',
          attack: a,
          hit: new Set(),
          trail: [],
          age: 0,
        });
        a.shots++;
      }
    }
}

function swing_riff(g: FightGame, f: Fighter, a: Attack, s: Skill): void {
  {
        a.skill = riffShot(s, a.shots);
        applyMelee(g, f, a);
        g.effect('riff', f.x, f.y - 85, f.data.color, .4, { radius: a.skill.range });
      }
}

/** 这次是真的在唱！: every wave is the same copy — fixed reach; the whole gauge spent on the
 *  first swing buys a faster tempo for this cast, and the move ends with the last wave plus a
 *  short settle tail instead of sitting out the data duration. */
function swing_sing(g: FightGame, f: Fighter, a: Attack, s: Skill): void {
  if (a.shots === 0 && f.data.gauge) {
    const k = clamp(f.gauge / f.data.gauge.max, 0, 1);
    f.gauge = 0;
    const interval = SING_I_EMPTY + (SING_I_FULL - SING_I_EMPTY) * k;
    a.skill = { ...s, interval, duration: s.start + ((s.count ?? 1) - 1) * interval + .4 };
  }
  applyMelee(g, f, a);
  g.effect('sing', f.x, f.y - 85, f.data.color, .4, { radius: a.skill.range });
}

function swing_crown(g: FightGame, f: Fighter, a: Attack, s: Skill): void {
  {
        // 五冠王的威压: every wave is its own copy — wider, harder, shove-ier.
        a.skill = crownShot(s, a.shots);
        applyMelee(g, f, a);
        g.effect('crown', f.x, f.y - 85, f.data.color, .45, { radius: a.skill.range });
      }
}

function swing_groove(g: FightGame, f: Fighter, a: Attack, s: Skill): void {
  {
        applyMelee(g, f, a);
        g.effect('burst', f.x, f.y - 80, f.data.color, .22, { radius: s.range });
        // The tap is the ring only. Notes start on the second pulse.
        if (a.shots >= 1) spawnGrooveNote(g, f, a);
      }
}

/** 改变世界: the head crosses slowly enough to block on sight, then stops on the first body
 *  instead of flying through. The tail stays on her deck, then lets go for the last NOTE_LET
 *  and sweeps up to the head. A block only counts if it starts once the head is within
 *  NOTE_WINDOW — already holding while it is far away is an early miss. The window is loose
 *  so a point-blank cast is inside it on the first frame. */
export const NOTE_FROM = 24;
const NOTE_SHOOT = 1.2;
const NOTE_LET = .3;
const NOTE_WINDOW = 220;
/** A full block of the note spends half the guard bar, spread across the emission. */
const NOTE_GUARD = 50;

/** [tail, head] of the hold note as distance in front of her; null before it is out.
 *  Pass the bodies in front and the head stops on the nearest center. */
export function holdNoteSpan(a: Attack, f?: Fighter, foes?: readonly Fighter[]): [number, number] | null {
  const s = a.skill;
  if (a.t < s.start) return null;
  const len = s.range - NOTE_FROM;
  const out = Math.min(1, (a.t - s.start) / NOTE_SHOOT);
  let head = NOTE_FROM + len * out;
  if (f && foes) {
    for (const o of foes) {
      if (o.hp <= 0) continue;
      const along = (o.x - f.x) * f.facing;
      if (along < 0 || along >= head) continue;
      head = along;
    }
  }
  const let_ = clamp((a.t - s.duration + NOTE_LET) / NOTE_LET, 0, 1) ** 2;
  return [Math.min(NOTE_FROM + len * let_, head), head];
}

export function holdsNote(o: Fighter, f: Fighter): boolean {
  return o.blocking && o.guard > 0 && o.facing === -f.facing;
}

/** The block started while the head was already close, so the hold glow may play. */
export function noteCaught(a: Attack, id: number): boolean {
  return noteTicks.get(a)?.get(id)?.good === true;
}

/** Per cast: gap hits, and whether this block started close enough to the head. */
const noteTicks = new WeakMap<Attack, Map<number, { n: number; next: number; snd: number; early: boolean; good: boolean; bad: boolean; wasBlocking: boolean }>>();

function noteTick(a: Attack, id: number): { n: number; next: number; snd: number; early: boolean; good: boolean; bad: boolean; wasBlocking: boolean } {
  let marks = noteTicks.get(a);
  if (!marks) noteTicks.set(a, marks = new Map());
  let mark = marks.get(id);
  if (!mark) marks.set(id, mark = { n: 0, next: 0, snd: 0, early: false, good: false, bad: false, wasBlocking: false });
  return mark;
}

function step_change(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const span = holdNoteSpan(a, f, g.opponents(f));
  if (!span) return;
  const [tail, head] = span;
  const ending = a.t >= a.skill.duration;
  const cap = a.skill.count ?? 10;
  const gap = a.skill.interval ?? .1;
  const emit = a.skill.duration - a.skill.start;
  for (const o of g.opponents(f)) {
    const along = (o.x - f.x) * f.facing;
    if (along < 0 || along > a.skill.range + 20) continue;
    const mark = noteTick(a, o.id);
    const blocking = holdsNote(o, f);
    // A press counts when the head is already close. Holding from before that is too early.
    if (!mark.good && !mark.early && blocking && !mark.wasBlocking) {
      if (along - head <= NOTE_WINDOW) mark.good = true;
      else {
        mark.early = true;
        g.text('miss', o.x, o.y - 190, '#ffb0c0', .8, 22);
      }
    }
    mark.wasBlocking = blocking;
    // The hold spends guard on its own clock. A block that lasts the whole note loses half the bar.
    if (mark.good && blocking && !a.hit.has(o.id)) {
      o.guard -= NOTE_GUARD / emit * dt;
      if (o.guard <= 0) {
        o.guard = 0;
        o.blocking = false;
        o.guardBroken = Math.max(o.guardBroken, 1.2);
        mark.bad = true;
        mark.good = false;
        // Same lock as an early miss: a later press does not catch this note again.
        mark.early = true;
      }
    }
    if (along > head + 20) continue;
    const guarded = mark.good && holdsNote(o, f);
    if ((along < tail || ending) && mark.n === 0 && guarded && !a.hit.has(o.id)) {
      a.hit.add(o.id);
      g.text('Good', o.x, o.y - 170, '#9ee7ff', .7, 22);
      g.effect('burst', o.x, f.y - 80, '#9ee7ff', .3, { radius: 46 });
      continue;
    }
    if (guarded && Math.abs(along - head) < 8 && !a.hit.has(o.id) && a.t >= mark.snd) {
      g.audio.play('hit', f.id);
      mark.snd = a.t + gap;
    }
    if (guarded || isInvulnerable(o) || mark.n >= cap || a.t < mark.next) continue;
    // An early press is still held, but it does not count: drop the pose so the hit goes through.
    const cover = o.blocking;
    if (mark.early) o.blocking = false;
    if (!hit(g, f, o, a.skill, { hit: new Set() }, f.x)) {
      if (mark.early) o.blocking = cover;
      continue;
    }
    if (mark.bad) {
      g.text('Bad', o.x, o.y - 190, '#ff8aa0', .8, 22);
      mark.bad = false;
    }
    mark.n++;
    mark.next = a.t + gap;
  }
}

function emit_wish(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  {
      // 星之鼓动: the tell dies with the prayer and the star drops in from the upper left,
      // aimed so its diagonal lands exactly on the pinned spot.
      const mark = g.effects.find(e => e.type === 'wish-mark' && e.fighter === f.id);
      if (mark) mark.life = 0;
      const drop = (FLOOR - 70) - -90;
      g.projectiles.push({
        owner: f.id, x: a.anchor - WISH_SLANT * drop, y: -90,
        vx: WISH_SLANT * WISH_FALL, vy: WISH_FALL,
        life: 3, skill: s, color: f.data.color,
        radius: 54, size: s.size ?? 480,         fx: 'star-fall',
        attack: a, hit: new Set(), trail: [], age: 0, solid: s.solid,
      });
      g.shake = 6;
      a.t = Math.max(a.t, s.duration - .4);
    }
}

function emit_world(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  {
      // 此即世界: the chant ends the freeze. The pulse roots every opponent outright — no
      // damage, nothing to block or dodge; seconds, tier and break rule all come from the skill.
      for (const o of g.opponents(f)) {
        if (o.hp <= 0) continue;
        o.root = s.root ?? 0;
        o.rootLevel = s.rootLevel ?? 'move';
        o.rootBreak = s.rootBreak ?? 0;
        o.rootHits = 0;
        o.rootFx = s.fx;
        o.dodge = 0;
        o.vy = 0;
        o.knocked = 0;
        o.stun = Math.max(o.stun, .25);
        g.effect('world-heart', o.x, o.y - 85, f.data.color, 1.6, { radius: 92 });
        g.text('定身!', o.x, o.y - 195, '#ffd27a', .6, 20);
      }
      g.flash = Math.max(g.flash, .25);
      g.timeStop = null;
      a.t = Math.max(a.t, s.duration);
    }
}

function emit_snip(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  {
      // 剪: the tell dies with the lock. The void field plants on the frozen spot, not on the runner.
      const mark = g.effects.find(e => e.type === 'snip-mark' && e.fighter === f.id);
      if (mark) mark.life = 0;
      if (!a.shots) {
        a.shots = 1;
        const caught = g.opponents(f)
          .filter(o => Math.abs(o.x - f.x) <= s.range)
          .sort((p, q) => Math.abs(p.x - f.x) - Math.abs(q.x - f.x))[0];
        a.anchor = caught ? caught.x : f.x;
      }
      g.projectiles.push({
        owner: f.id, x: a.anchor, y: FLOOR - 85, vx: 0, vy: 0,
        life: s.life ?? .8, skill: s, color: f.data.color,
        radius: 24, size: s.size ?? 105,         fx: 'snip',
        attack: a, hit: new Set(), trail: [], age: 0, solid: s.solid,
      });
    }
}

function emit_fuga(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  {
      // 火的故事: the bow dissolves with the release. The arrow flies level until something ends it,
      // and she is free the moment it leaves — the flight is the recover.
      const bow = g.effects.find(e => e.type === 'fuga-bow' && e.fighter === f.id);
      if (bow) bow.life = 0;
      g.projectiles.push({
        owner: f.id, x: f.x + f.facing * 53, y: FLOOR - 85,
        vx: f.facing * (s.speed ?? 200), vy: 0,
        life: s.life ?? 6, skill: s, color: f.data.color,
        radius: 30, size: s.size ?? 160,         fx: 'fuga',
        attack: a, hit: new Set(), trail: [], age: 0, solid: s.solid,
      });
      // The draw is protected; the flight is not. Her own blast can catch her the moment it leaves.
      f.invuln = Math.min(f.invuln, s.start);
      a.t = Math.max(a.t, s.duration);
    }
}

/** 秋时雨: five drops in a line ahead. Gap is wider than one body's hit, so standing under one misses the rest. */
const SHIGURE_X0 = 130;
const SHIGURE_GAP = 110;
const SHIGURE_RISE = 320;
/** The cell sits entirely behind the head, so the tail is one cell back. */
const JEWEL_TAIL = 256;

function swing_metronome(g: FightGame, f: Fighter, a: Attack, s: Skill): void {
  const prev = a.skill;
  a.skill = withFinale(s, a.shots >= (s.count ?? 1) - 1);
  applyMelee(g, f, a);
  a.skill = prev;
  const swing = SWING_RING[a.shots % SWING_RING.length];
  // Long enough that the next note's ring starts while this one is still traveling.
  g.effect('metronome', f.x + f.facing * swing.x, f.y + swing.y, '#7ec8ff', .42, { dir: f.facing * swing.dir, radius: 52 });
}

function volley_shigure(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  const volley = a.burst || s.count || 1;
  const size = s.size ?? 36;
  while (a.shots < volley && a.t >= s.start + a.shots * (s.interval ?? .18)) {
    const i = a.shots;
    const x = clamp(f.x + f.facing * (SHIGURE_X0 + i * SHIGURE_GAP), X_MIN, X_MAX);
    const y = FLOOR - SHIGURE_RISE;
    g.effect('shigure-ring', x, y, '#7ec8ff', .32, { radius: 88 });
    g.projectiles.push({
      owner: f.id,
      x,
      y,
      vx: 0,
      vy: 0,
      life: s.life ?? 1.1,
      skill: s,
      color: f.data.color,
      radius: Math.min(54, size * .23),
      size,
      fx: 'shigure',
      attack: a,
      hit: new Set(),
      trail: [],
      age: 0,
      solid: false,
    });
    a.shots++;
  }
}

function emit_jewel(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  const speed = (s.speed ?? 720) * (f.data.trait === 'focus' ? 1.15 : 1);
  const x = f.x + f.facing * 48;
  // 寿命算到尾巴出屏。火头先离开场地，整条火还在画面里，不能在这时候灭。
  const exitX = f.facing > 0 ? W + JEWEL_TAIL : -JEWEL_TAIL;
  g.projectiles.push({
    owner: f.id,
    x,
    y: FLOOR,
    vx: f.facing * speed,
    vy: 0,
    life: Math.abs(exitX - x) / speed + 1 / 60,
    skill: s,
    color: f.data.color,
    radius: 22,
    size: s.size ?? 220,
    fx: 'jewel',
    attack: a,
    hit: new Set(),
    trail: [],
    age: 0,
    solid: false,
  });
  // 出手时一团我的世界式蓝火粒子从身上冒出，往上飘。
  g.effect('jewel-ring', f.x, f.y - 64, '#5fd0ff', .62, { radius: 70 });
  g.shake = Math.max(g.shake, 6);
}

function emit_firebird(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  {
      // 火鸟: four pillars erupt from the stage floor, two ahead and two behind; each burns
      // a body twice on its own clock in stepProjectiles.
      for (const off of [FIREBIRD_OFFSETS[0], FIREBIRD_OFFSETS[1], -FIREBIRD_OFFSETS[0], -FIREBIRD_OFFSETS[1]]) {
        g.projectiles.push({
          owner: f.id, x: clamp(f.x + f.facing * off, X_MIN, X_MAX), y: FLOOR, vx: 0, vy: 0,
          life: s.life ?? .75, skill: s, color: f.data.color,
          radius: 26, size: s.size ?? 110, fx: 'firebird',
          attack: a, hit: new Set(), trail: [], age: 0,
        });
      }
      g.shake = Math.max(g.shake, 4);
    }
}

function emit_summit(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  {
      // 顶点: the shout carries through the whole stage. No damage — the wave only hurls
      // everyone away as hard as the shove toss, and jumping does not clear it. The wave is
      // a screen-facing ring centred on her body, not a floor ellipse.
      g.effect('summit', f.x, f.y - 80, f.data.color, .6, { radius: 560 });
      g.shake = Math.max(g.shake, 8);
      for (const o of g.opponents(f)) {
        if (o.hp <= 0 || isInvulnerable(o)) continue;
        const dir = Math.sign(o.x - f.x) || f.facing;
        o.vx = dir * SUMMIT_VX;
        o.vy = SUMMIT_VY;
        o.knocked = .9;
        o.downTime = 0;
        o.stun = Math.max(o.stun, .4);
      }
    }
}

function after_star_fall(g: FightGame, p: Projectile, _dt: number): boolean {
  if (p.y < FLOOR - 70) return false;
  p.life = 0;
  wishBurst(g, p, g.fighterById(p.owner));
  return true;
}

function pulse_smile_wave(g: FightGame, p: Projectile, target: Fighter): void {
  const h = target.data.view.kind === 'sprite' ? target.data.view.height : 181;
  g.effect('smile-pulse', target.x, target.y - 83, p.color, .28, { radius: h * 1.5, dir: Math.sign(p.vx) || 1 });
}
SCRIPTS['wail'] = { burst: f => wailShots(f.hp, f.data.hp) };
SCRIPTS['shove'] = Object.assign(SCRIPTS['shove'] ?? {}, { update: step_shove, commit: true });
SCRIPTS['drums'] = Object.assign(SCRIPTS['drums'] ?? {}, { update: step_drums });
SCRIPTS['happymusic'] = Object.assign(SCRIPTS['happymusic'] ?? {}, { update: step_music });
SCRIPTS['mortis'] = Object.assign(SCRIPTS['mortis'] ?? {}, { update: step_mortis, noStamp: true });
SCRIPTS['poem'] = Object.assign(SCRIPTS['poem'] ?? {}, { update: step_poem });
SCRIPTS['wind'] = Object.assign(SCRIPTS['wind'] ?? {}, { update: step_wind, customDash: true });
SCRIPTS['violet'] = Object.assign(SCRIPTS['violet'] ?? {}, { update: step_violet, customDash: true, hidden: true });
SCRIPTS['snip'] = Object.assign(SCRIPTS['snip'] ?? {}, { update: step_snip, freeWhenEmitted: true, skipVolley: true, skipCount: true, ownCount: true, mark: 'snip' });
SCRIPTS['fuga'] = Object.assign(SCRIPTS['fuga'] ?? {}, { update: step_fuga, freeWhenEmitted: true });
SCRIPTS['slam'] = Object.assign(SCRIPTS['slam'] ?? {}, { update: step_slam, commit: true, noMelee: true });
SCRIPTS['crash'] = Object.assign(SCRIPTS['crash'] ?? {}, { update: step_crash, commit: true, noMelee: true, skipCount: true, poise: true });
SCRIPTS['riot'] = Object.assign(SCRIPTS['riot'] ?? {}, {
  update: step_riot, skipCount: true, noMelee: true, noStamp: true,
  // 大闹一场: the string must not pay the bar back. The lock is the pose, then it drops.
  cast(_g: FightGame, f: Fighter) {
    const s = f.attack?.skill;
    if (s) addMod(f, 'noGain', s.duration, { max: true });
  },
});

/** 剑道三连: a tap is three wooden cuts. Holding past IAIDO_DECIDE is the stance;
 *  release or a full charge fires three waves. A hit cancels the attack, so the waves never leave.
 *  ponytail: CPU never holds a key, so it always takes the tap. */
const IAIDO_WAVE = { damage: 16, speed: 680, size: 40, life: .58, knock: 70, solid: false as const };

function step_iaido(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  const mode = a.mode ?? IAIDO_PHASE.pending;
  if (mode === IAIDO_PHASE.pending && a.t >= IAIDO_DECIDE) a.mode = attackHeld(g, f) ? IAIDO_PHASE.stance : IAIDO_PHASE.tap;
  if (a.mode === IAIDO_PHASE.tap) {
    while (a.shots < IAIDO_HITS && a.t >= IAIDO_DECIDE + a.shots * IAIDO_GAP) {
      a.hit = new Set();
      applyMelee(g, f, a);
      g.effect('iaido', f.x + f.facing * 72, f.y - 88, '#f7f4ff', .16, { dir: f.facing, radius: 80 });
      a.shots++;
    }
    if (a.shots >= IAIDO_HITS && a.t < s.duration - IAIDO_RECOVER) a.t = s.duration - IAIDO_RECOVER;
    return;
  }
  if (a.mode === IAIDO_PHASE.stance) {
    if (iaidoCharge(a.t) >= 1 || !attackHeld(g, f)) {
      a.mode = IAIDO_PHASE.waves;
      a.shots = 0;
      a.tossAt = a.t;
    }
    return;
  }
  if (a.mode !== IAIDO_PHASE.waves) return;
  const prev = a.skill;
  while (a.shots < IAIDO_HITS && a.t >= a.tossAt + a.shots * IAIDO_WAVE_GAP) {
    a.skill = { ...s, type: 'projectile', ...IAIDO_WAVE, count: 1 };
    spawnShot(g, f, a, (a.shots - 1) * 12);
    a.shots++;
  }
  a.skill = prev;
  if (a.shots >= IAIDO_HITS && a.t < s.duration - IAIDO_RECOVER) a.t = s.duration - IAIDO_RECOVER;
}

/** 请你喝茶: dash, catch a standing body, sip meter three times. A miss keeps the long tail. */
const TEA_SPEED = 780;
const TEA_REACH = 90;
const TEA_BEATS = 3;
const TEA_GAP = .22;

function teaTarget(g: FightGame, f: Fighter): Fighter | undefined {
  let best: Fighter | undefined;
  let bestD = TEA_REACH;
  for (const o of g.opponents(f)) {
    if (o.hp <= 0 || o.y < FLOOR - 48) continue;
    if ((o.x - f.x) * f.facing < -16) continue;
    const d = Math.hypot(o.x - f.x, o.y - f.y);
    if (d < bestD) { best = o; bestD = d; }
  }
  return best;
}

function step_tea(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  if ((a.mode ?? TEA_PHASE.lunge) === TEA_PHASE.lunge) {
    const lunging = a.t < s.start;
    if (lunging) f.x = clamp(f.x + f.facing * TEA_SPEED * dt, X_MIN, X_MAX);
    const o = teaTarget(g, f);
    if (o) { a.mode = TEA_PHASE.caught; a.hold = o.id; a.tossAt = a.t; }
    else if (!lunging) a.mode = TEA_PHASE.whiff;
    if ((a.mode ?? TEA_PHASE.lunge) === TEA_PHASE.lunge) return;
  }
  if (a.mode === TEA_PHASE.whiff) return;
  const o = g.fighters.find(p => p.id === a.hold);
  if (!o || o.hp <= 0) { a.t = s.duration; return; }
  o.x = clamp(f.x + f.facing * 72, X_MIN, X_MAX);
  o.y = FLOOR;
  o.vx = 0;
  o.vy = 0;
  o.knocked = 0;
  o.stun = Math.max(o.stun, .3);
  o.facing = (-f.facing) as 1 | -1;
  if (a.shots >= TEA_BEATS || a.t < a.tossAt + a.shots * TEA_GAP) return;
  a.hit = new Set();
  hit(g, f, o, s, a);
  g.effect('tea', o.x, o.y - 96, '#f4e2b8', .3, { radius: 24 });
  a.shots++;
  if (a.shots >= TEA_BEATS) a.t = Math.max(a.t, s.duration - TEA_RECOVER);
}

const CLOAK_TIME = 5;
export const VEIL_NORMAL = .2;
export const VEIL_SHOT = .9;

function emit_cloak(g: FightGame, f: Fighter): void {
  addMod(f, 'brace', CLOAK_TIME, { v: BRACED_DAMAGE });
  addMod(f, 'veil', CLOAK_TIME);
  g.effect('cloak', f.x, f.y - 90, '#efe8ff', .5, { radius: 78 });
}

SCRIPTS['iaido'] = { update: step_iaido, noMelee: true, hitY: 56 };
SCRIPTS['tea'] = { update: step_tea, skipCount: true, noMelee: true };
SCRIPTS['cloak'] = { emit: emit_cloak, noMelee: true };

/* ---- 汐见萤 ---- */

/** 彩虹色: happy moments (guard crack, own block, a knockdown, a finished combo) roll for a
 *  small random blessing; the tenth clean hit of a string always pays. `guaranteed` skips the
 *  roll only — the cooldown gate is shared with every other path. Declared on
 *  CharacterData.rainbow so this stays a data check, not an id branch; the internal cooldown
 *  lives on Fighter.rainbowCd via DECAY_TIMERS. */
export function rainbowRoll(g: FightGame, f: Fighter, guaranteed = false): void {
  // The guest predicts its own 2P presses; blessings are host-authoritative.
  if (g.netRole === 'guest') return;
  const spec = f.data.rainbow;
  if (!spec || f.hp <= 0 || f.rainbowCd > 0 || g.phase !== 'fight') return;
  if (!guaranteed && g.random() >= spec.chance) return;
  f.rainbowCd = spec.cooldown;
  g.effect('rainbow-pop', f.x, f.y - 108, f.data.color, 1.5, { fighter: f.id });
  g.audio.play('key', f.id);
  const pick = Math.floor(g.random() * 4);
  if (pick === 0) {
    f.hp = Math.min(f.data.hp, f.hp + 60);
    g.text('+60', f.x, f.y - 168, HEAL_TEXT, .7, 20);
  } else if (pick === 1) {
    gainEnergy(f, 25);
    g.text('+25 气', f.x, f.y - 168, '#ffe08a', .7, 20);
  } else if (pick === 2) {
    for (let i = 0; i < f.cooldowns.length; i++) f.cooldowns[i] = Math.max(0, f.cooldowns[i] - 2);
    g.text('冷却 -2 秒', f.x, f.y - 168, '#8ad8ff', .7, 20);
  } else {
    addMod(f, 'speed', 3, { v: 1.15 });
    g.text('+15% 移速', f.x, f.y - 168, '#c0a8ff', .7, 20);
  }
  g.text('彩虹色！', f.x, f.y - 205, '#ffffff', .8, 17);
}

/** 小馒头投喂: three short lobs, one arc pair per cookie. */
const MANJU_ARCS = [
  { vx: 380, vy: -620 },
  { vx: 500, vy: -560 },
  { vx: 620, vy: -500 },
];

function spawnManju(g: FightGame, f: Fighter, a: Attack, index: number): void {
  const s = a.skill;
  const arc = MANJU_ARCS[index % MANJU_ARCS.length];
  g.projectiles.push({
    owner: f.id,
    x: f.x + f.facing * 42,
    y: f.y - 118,
    vx: f.facing * arc.vx * (f.data.trait === 'focus' ? 1.15 : 1),
    vy: arc.vy,
    life: s.life ?? 1.2,
    skill: withGuard(s, index),
    color: f.data.color,
    radius: 10,
    size: s.size ?? 34,
    fx: 'manju',
    attack: a,
    hit: new Set(),
    trail: [],
    age: 0,
  });
}

function volley_manju(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  const volley = a.burst || s.count || 1;
  while (a.shots < volley && a.t >= s.start + a.shots * (s.interval ?? .18)) {
    spawnManju(g, f, a, a.shots);
    a.shots++;
  }
}

/** 重生之乐音: eight notes fan out spinning, then one turn and they seek — far and for as
 *  long as it takes. Only the last stretch goes straight (REBIRTH_LOCK), so the foe can slip
 *  the line; a missed note then flies off stage and the boundary cull takes it. */
const REBIRTH_NOTES = 8;
const REBIRTH_SPEED = 270;
const REBIRTH_CURL = 2.6;
const REBIRTH_TURN = 1.0;
const REBIRTH_LOCK = 120;
const REBIRTH_HEAL = 5;

function volley_rebirth(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  const volley = a.burst || s.count || REBIRTH_NOTES;
  while (a.shots < volley && a.t >= s.start) {
    const ang = a.shots * Math.PI * 2 / REBIRTH_NOTES + Math.PI / 8;
    const speed = REBIRTH_SPEED * (f.data.trait === 'focus' ? 1.15 : 1);
    g.projectiles.push({
      owner: f.id,
      x: f.x,
      y: f.y - 96,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed * .55,
      life: s.life ?? 2.4,
      skill: withGuard(s, a.shots),
      color: f.data.color,
      radius: 9,
      size: s.size ?? 34,
      fx: 'rebirth',
      attack: a,
      hit: new Set(),
      trail: [],
      age: 0,
    });
    a.shots++;
  }
}

function shot_rebirth(g: FightGame, p: Projectile, dt: number): boolean {
  const owner = g.fighterById(p.owner);
  if (!p.returned) {
    if (p.age >= REBIRTH_TURN) {
      // The turn: heading flips to a seek, and the hit list empties so the way home can connect.
      p.returned = true;
      p.hit.clear();
      p.skill = withGuard(p.skill, 1);
    } else {
      // The spiral: every note keeps curving the same way, so the fan winds itself out.
      const w = REBIRTH_CURL * dt;
      const c = Math.cos(w), sn = Math.sin(w);
      const vx = p.vx * c - p.vy * sn;
      p.vy = p.vx * sn + p.vy * c;
      p.vx = vx;
    }
  }
  if (p.returned && !p.locked && owner && owner.hp > 0) {
    const foe = g.nearestEnemyTo(owner, p.x);
    if (foe) {
      const dx = foe.x - p.x, dy = (foe.y - 83) - p.y;
      if (Math.hypot(dx, dy) < REBIRTH_LOCK) {
        // Close enough to commit: the note stops steering and flies its line, so a sidestep
        // or a jump slips it. A miss carries it off stage, where the cull drops it.
        p.locked = true;
      } else {
        const spd = Math.hypot(p.vx, p.vy) || 420;
        const ang = Math.atan2(p.vy, p.vx);
        let diff = Math.atan2(dy, dx) - ang;
        if (diff > Math.PI) diff -= Math.PI * 2;
        if (diff < -Math.PI) diff += Math.PI * 2;
        const turn = Math.max(-2.6 * dt, Math.min(2.6 * dt, diff));
        p.vx = Math.cos(ang + turn) * spd;
        p.vy = Math.sin(ang + turn) * spd;
      }
    }
  }
  return false;
}

function hit_rebirth(g: FightGame, attacker: Fighter, defender: Fighter): boolean {
  // Every clean connection sings a little health back to her, blocked hits do not.
  if (defender.hp > 0 && attacker.hp > 0 && attacker.hp < attacker.data.hp) {
    attacker.hp = Math.min(attacker.data.hp, attacker.hp + REBIRTH_HEAL);
    g.text('+' + REBIRTH_HEAL, attacker.x, attacker.y - 158, HEAL_TEXT, .5, 15);
  }
  return false;
}

/** 起死开战: the grand piano lands in front of her, so the shove reaches far past it and only a
 *  short way behind — enemies in front read as pushed out by the piano itself. The opening
 *  playing loop keeps pressing the shove, so standing in the piano is not survivable. */
const WAR_REPEL_PUSH = 650;
const WAR_REPEL_BEHIND = 170;
const WAR_REPEL_AHEAD = 650;
const WAR_REPEL_EVERY = .1;

function repelWar(g: FightGame, f: Fighter): void {
  repelPulse(g, f, WAR_REPEL_PUSH, WAR_REPEL_BEHIND, WAR_REPEL_AHEAD);
}

function emit_war(g: FightGame, f: Fighter): void {
  repelWar(g, f);
  g.flash = Math.max(g.flash, .18);
  g.shake = Math.max(g.shake, 6);
}

/** The playing pose keeps shoving on a fast clock until the move ends. */
function step_war(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  if (a.t < s.start || a.t >= s.duration) return;
  if (Math.floor(a.t / WAR_REPEL_EVERY) > Math.floor(Math.max(0, a.t - dt) / WAR_REPEL_EVERY)) repelWar(g, f);
}

SCRIPTS['manju'] = { volley: volley_manju, trail: 5 };
SCRIPTS['apparatus'] = { noMelee: true };
// trail stays under the net packet budget: eight comets fly at once, and each one's
// trail serializes as a single change (112 points is a one-comet cast, see music-note).
SCRIPTS['rebirth'] = { volley: volley_rebirth, shot: shot_rebirth, hit: hit_rebirth, trail: 32 };
SCRIPTS['war'] = {
  emit: emit_war,
  update: step_war,
  noMelee: true,
  // The piano and the petal rain belong to the cast pose, not the active frame: both are on
  // screen from frame 1. The field itself (backdrop + buffs) opens at the active frame.
  cast(g, f) {
    const s = f.attack?.skill;
    if (!s) return;
    g.effect('war-piano', f.x, f.y, f.data.color, s.duration + .15, { dir: f.facing });
    g.effect('petal-rain', f.x, f.y, '#ffffff', 1.5);
  },
};
/** 武士道: the lunge is over before the first cut. The cuts then creep forward. */
export const BUSHIDO_LUNGE = .14;
export const BUSHIDO_SPAN = W * .15;
export const BUSHIDO_CREEP = 70;

function step_bushido(_g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  const t0 = a.t - dt;
  if (t0 < BUSHIDO_LUNGE) {
    const span = Math.min(dt, BUSHIDO_LUNGE - t0);
    f.x = clamp(f.x + f.facing * (BUSHIDO_SPAN / BUSHIDO_LUNGE) * span, X_MIN, X_MAX);
  }
  const cut0 = s.start;
  const cut1 = s.duration - BUSHIDO_TAIL;
  const lo = Math.max(t0, cut0);
  const hi = Math.min(a.t, cut1);
  if (hi <= lo || cut1 <= cut0) return;
  f.x = clamp(f.x + f.facing * (BUSHIDO_CREEP / (cut1 - cut0)) * (hi - lo), X_MIN, X_MAX);
}

SCRIPTS['bushido'] = {
  // 武士道: the seven cuts must not pay the bar back. The lock is the pose, then it drops.
  cast(_g: FightGame, f: Fighter) {
    const s = f.attack?.skill;
    if (s) addMod(f, 'noGain', s.duration, { max: true });
  },
  update: step_bushido,
};
SCRIPTS['invade'] = Object.assign(SCRIPTS['invade'] ?? {}, { update: step_invade, customDash: true });
SCRIPTS['onegai'] = Object.assign(SCRIPTS['onegai'] ?? {}, { update: step_onegai, noMelee: true });
SCRIPTS['compose'] = Object.assign(SCRIPTS['compose'] ?? {}, { update: step_compose, skipCount: true, noMelee: true });
SCRIPTS['wish'] = Object.assign(SCRIPTS['wish'] ?? {}, { update: step_wish, skipVolley: true, skipCount: true });
SCRIPTS['drums'] = Object.assign(SCRIPTS['drums'] ?? {}, { volley: volley_drums });
SCRIPTS['happymusic'] = Object.assign(SCRIPTS['happymusic'] ?? {}, { volley: volley_music });
// 108 samples at the 120 Hz step cover the 0.9s life; 112 leaves a little headroom.
SCRIPTS['music-note'] = Object.assign(SCRIPTS['music-note'] ?? {}, { home: 'seek', trail: 112 });
SCRIPTS['parfait'] = Object.assign(SCRIPTS['parfait'] ?? {}, { volley: volley_parfait, spawn: 'zone' });
SCRIPTS['star'] = Object.assign(SCRIPTS['star'] ?? {}, { volley: volley_star });
SCRIPTS['riff'] = Object.assign(SCRIPTS['riff'] ?? {}, { swing: swing_riff, holdFrom: 1, release: .3, settle: .3, cd: { tap: RIFF_CD_TAP, max: RIFF_CD_MAX, waves: RIFF_WAVES } });
SCRIPTS['sing'] = Object.assign(SCRIPTS['sing'] ?? {}, { swing: swing_sing });
SCRIPTS['crown'] = Object.assign(SCRIPTS['crown'] ?? {}, { swing: swing_crown });
SCRIPTS['groove'] = Object.assign(SCRIPTS['groove'] ?? {}, { swing: swing_groove, holdFrom: 1, release: .3, cd: { tap: GROOVE_CD_TAP, max: GROOVE_CD_MAX, waves: GROOVE_WAVES } });
SCRIPTS['change'] = Object.assign(SCRIPTS['change'] ?? {}, { update: step_change, noMelee: true, skipCount: true });
/** 垃圾桶: four paper wads leave the same spot in front, one after another. */
const TRASH_X0 = 40;

function volley_trash(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  const volley = a.burst || s.count || 1;
  const size = s.size ?? 32;
  const speed = (s.speed ?? 160) * (f.data.trait === 'focus' ? 1.15 : 1);
  while (a.shots < volley && a.t >= s.start + a.shots * (s.interval ?? .22)) {
    g.projectiles.push({
      owner: f.id,
      x: clamp(f.x + f.facing * TRASH_X0, X_MIN, X_MAX),
      y: FLOOR,
      vx: f.facing * speed,
      vy: 0,
      life: s.life ?? 2.4,
      skill: s,
      color: f.data.color,
      radius: Math.min(54, size * .23),
      size,
      fx: s.fx,
      attack: a,
      hit: new Set(),
      trail: [],
      age: 0,
    });
    a.shots++;
  }
}

SCRIPTS['trash'] = Object.assign(SCRIPTS['trash'] ?? {}, { volley: volley_trash, hitY: 100, trail: 0 });
SCRIPTS['wish'] = Object.assign(SCRIPTS['wish'] ?? {}, { emit: emit_wish, skipVolley: true, skipCount: true });
SCRIPTS['world'] = Object.assign(SCRIPTS['world'] ?? {}, { emit: emit_world });
SCRIPTS['snip'] = Object.assign(SCRIPTS['snip'] ?? {}, { emit: emit_snip, freeWhenEmitted: true, skipVolley: true, skipCount: true, ownCount: true, mark: 'snip' });
SCRIPTS['lifedraw'] = Object.assign(SCRIPTS['lifedraw'] ?? {}, {
  update: step_lifedraw, emit: emit_lifedraw, hit: hit_lifedraw, freeWhenEmitted: true,
});
SCRIPTS['fuga'] = Object.assign(SCRIPTS['fuga'] ?? {}, { emit: emit_fuga, freeWhenEmitted: true });
SCRIPTS['firebird'] = Object.assign(SCRIPTS['firebird'] ?? {}, { emit: emit_firebird });
SCRIPTS['arrow'] = Object.assign(SCRIPTS['arrow'] ?? {}, { trail: 8 });
SCRIPTS['metronome'] = Object.assign(SCRIPTS['metronome'] ?? {}, { swing: swing_metronome });
/** 土笔: four shoots pop up in a row and creep forward along the floor. */
const SPROUT_X0 = 72;
const SPROUT_GAP = 58;

function volley_sprout(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  const volley = a.burst || s.count || 1;
  const size = s.size ?? 44;
  while (a.shots < volley && a.t >= s.start + a.shots * (s.interval ?? .12)) {
    const i = a.shots;
    const x = clamp(f.x + f.facing * (SPROUT_X0 + i * SPROUT_GAP), X_MIN, X_MAX);
    g.effect('sprout-break', x, FLOOR, '#8B6914', .28, { radius: 18 });
    g.projectiles.push({
      owner: f.id,
      x,
      y: FLOOR,
      vx: f.facing * (s.speed ?? 150),
      vy: 0,
      life: s.life ?? 1.5,
      skill: s,
      color: f.data.color,
      radius: Math.min(54, size * .23),
      size,
      fx: 'sprout',
      attack: a,
      hit: new Set(),
      trail: [],
      age: 0,
      solid: false,
    });
    a.shots++;
  }
}

/** 五个闹钟: five landing spots. A low roll tips that clock over and it never rings.
    After they land, everyone waits. Silent ones vanish. The rest chirp three times. */
const CLOCK_X0 = 130;
const CLOCK_GAP = 110;
const CLOCK_RISE = 300;
const CLOCK_WAIT = 1.5;
const CLOCK_RING = 1.5;
const CLOCK_PULSES = 3;
/** Wider than half the gap, so a body between two clocks eats both. */
const CLOCK_HIT = 80;
/** Fall from CLOCK_RISE, plus slack so one long frame cannot expire a clock in the air. */
const CLOCK_FALL = Math.sqrt(2 * CLOCK_RISE / GRAVITY) + .6;
export const CLOCK_DUD = .34;

export function clockRings(roll: number): boolean {
  return roll >= CLOCK_DUD;
}

function volley_clock(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  const volley = a.burst || s.count || 1;
  const size = s.size ?? 48;
  while (a.shots < volley && a.t >= s.start + a.shots * (s.interval ?? 0)) {
    const i = a.shots;
    const rings = clockRings(g.random());
    const skill = rings ? s : { ...s, damage: 0, gain: 0, knock: 0 };
    g.projectiles.push({
      owner: f.id,
      x: clamp(f.x + f.facing * (CLOCK_X0 + i * CLOCK_GAP), X_MIN, X_MAX),
      y: FLOOR - CLOCK_RISE,
      vx: 0,
      vy: 0,
      life: Math.max(s.life ?? 0, CLOCK_WAIT + CLOCK_RING + CLOCK_FALL),
      skill,
      color: f.data.color,
      radius: Math.min(54, size * .23),
      size,
      fx: 'clock',
      attack: a,
      hit: new Set(),
      trail: [],
      age: 0,
      solid: false,
      hue: rings ? 0 : 1,
    });
    a.shots++;
  }
}

/** Land, wait, then three screen-facing rings. Silent clocks vanish when the wait ends. */
function after_clock(g: FightGame, p: Projectile, dt: number): boolean {
  if (p.y < FLOOR) return true;
  p.y = FLOOR;
  p.vy = 0;
  p.vx = 0;
  if (!p.settled) {
    p.settled = true;
    p.ticked = p.age;
  }
  const since = p.age - (p.ticked ?? 0);
  const prev = since - dt;
  if (p.skill.damage <= 0) {
    if (since >= CLOCK_WAIT) p.life = 0;
    return true;
  }
  const step = CLOCK_RING / CLOCK_PULSES;
  const owner = g.fighterById(p.owner);
  for (let i = 0; i < CLOCK_PULSES; i++) {
    const at = CLOCK_WAIT + i * step;
    if (prev >= at || since < at) continue;
    p.hit.clear();
    g.effect('clock-ring', p.x, p.y, '#ffffff', .42, { radius: CLOCK_HIT });
    if (!owner) continue;
    for (const o of g.opponents(owner)) {
      if (Math.abs(o.x - p.x) >= CLOCK_HIT) continue;
      hit(g, owner, o, p.skill, { hit: p.hit }, p.x);
    }
  }
  if (since >= CLOCK_WAIT + CLOCK_RING) p.life = 0;
  return true;
}

/** 仓鼠队长: the stock dash swing is one hit. She keeps running and the count loop strikes.
    No speed means she stays; the old 520 fallback ran her past the target. */
function step_wheel(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  if (!s.speed || a.t < s.start || a.t >= s.duration - .08) return;
  f.x += f.facing * s.speed * dt;
}

SCRIPTS['shigure'] = Object.assign(SCRIPTS['shigure'] ?? {}, { volley: volley_shigure, trail: 0 });
SCRIPTS['sprout'] = Object.assign(SCRIPTS['sprout'] ?? {}, { volley: volley_sprout, hitY: 100, trail: 0 });
SCRIPTS['clock'] = Object.assign(SCRIPTS['clock'] ?? {}, { volley: volley_clock, after: after_clock, trail: 0 });
SCRIPTS['wheel'] = Object.assign(SCRIPTS['wheel'] ?? {}, { update: step_wheel, customDash: true });
/** 二叶三姐妹: two copies run to the edge she faces, turn once, then leave past the far edge.
    The string only lands while a sister overlaps someone. Both share one hit schedule. */
const SISTER_SPEED = 280;
const SISTER_REACH = 64;
// Same band as a low reach (dy < 48). A real jump peaks near 109, so it clears.
const SISTER_HIGH = 48;
/** Backstop if a sister never reaches an edge. The walk itself leaves well before this. */
const SISTER_LIFE = 12;

function step_sisters(g: FightGame, f: Fighter, a: Attack): void {
  if (a.emitted || a.t < a.skill.start) return;
  a.emitted = true;
  const marks = new Map<number, { n: number; next: number }>();
  for (let i = 0; i < 2; i++) {
    g.projectiles.push({
      owner: f.id,
      x: clamp(f.x - f.facing * (16 + i * 32), X_MIN, X_MAX),
      y: FLOOR,
      vx: f.facing * SISTER_SPEED,
      vy: 0,
      life: SISTER_LIFE,
      skill: a.skill,
      color: f.data.color,
      radius: 18,
      size: 48,
      fx: 'sister',
      attack: a,
      hit: new Set(),
      trail: [],
      age: 0,
      solid: false,
      hue: i,
      marks,
    });
  }
}

function step_sister(g: FightGame, p: Projectile, dt: number): boolean {
  p.x += p.vx * dt;
  const dir = Math.sign(p.vx) || 1;
  const edge = dir > 0 ? X_MAX : X_MIN;
  const atEdge = dir > 0 ? p.x >= edge : p.x <= edge;
  // One turn, then they walk off. `returned` is that turn; the swell animator cannot rewind it.
  if (atEdge && !p.returned) {
    p.x = edge;
    p.vx = -p.vx;
    p.returned = true;
  }
  if (p.x < -8 || p.x > W + 8) p.life = 0;
  const owner = g.fighterById(p.owner);
  const a = p.attack;
  const marks = p.marks;
  const count = p.skill.count ?? 1;
  if (!owner || !a || !marks || a.shots >= count) return true;
  for (const o of g.opponents(owner)) {
    if (o.hp <= 0 || Math.abs(o.x - p.x) > SISTER_REACH || Math.abs(o.y - p.y) >= SISTER_HIGH) continue;
    if (g.age < (marks.get(o.id)?.next ?? 0)) continue;
    p.hit.clear();
    const skill = withGuard(withFinale(p.skill, a.shots >= count - 1), a.shots);
    if (!hit(g, owner, o, skill, p, p.x)) continue;
    a.shots++;
    marks.set(o.id, { n: a.shots, next: g.age + (p.skill.interval ?? .11) });
    if (a.shots >= count) break;
  }
  return true;
}

SCRIPTS['sisters'] = Object.assign(SCRIPTS['sisters'] ?? {}, { noStamp: true, update: step_sisters, skipCount: true, noMelee: true });
SCRIPTS['sister'] = Object.assign(SCRIPTS['sister'] ?? {}, { shot: step_sister, trail: 0 });
SCRIPTS['jewel'] = Object.assign(SCRIPTS['jewel'] ?? {}, { emit: emit_jewel, hitY: 100, trail: 0, wide: true });
SCRIPTS['summit'] = Object.assign(SCRIPTS['summit'] ?? {}, { emit: emit_summit });
SCRIPTS['chord'] = Object.assign(SCRIPTS['chord'] ?? {}, { guitar: 'strum', holdFrom: 3, release: .22, settle: .22, home: 'seek', trail: 14 });
SCRIPTS['guitar-smash'] = Object.assign(SCRIPTS['guitar-smash'] ?? {}, {
  guitar: 'mitake-guitar',
  // Default sweep stamp sits at facing*65, y-22. This ripple is 60 ahead and 30 lower.
  flash(g: FightGame, f: Fighter, a: Attack) {
    g.effect('guitar-smash', f.x + f.facing * 125, f.y + 8, f.data.color, .22, { dir: f.facing, radius: a.skill.range * .5 });
  },
});
SCRIPTS['spin'] = Object.assign(SCRIPTS['spin'] ?? {}, { guitar: 'spin', noStamp: true });
SCRIPTS['sob'] = Object.assign(SCRIPTS['sob'] ?? {}, { noteOff: [45, 70], trail: 14 });
SCRIPTS['shout'] = Object.assign(SCRIPTS['shout'] ?? {}, { freeOnLast: true });
SCRIPTS['flurry'] = Object.assign(SCRIPTS['flurry'] ?? {}, { ghostSwing: true });
SCRIPTS['record'] = Object.assign(SCRIPTS['record'] ?? {}, { noMelee: true, echo: true });
SCRIPTS['cartwheel'] = Object.assign(SCRIPTS['cartwheel'] ?? {}, { flip: true, sparseGhost: true });

/** 专业工种: run through the body (the first slice of bread), stop short of nothing, turn on the spot,
 *  run back through it (the second). The return hit lands from behind: hit() reads the defender's
 *  facing against the attacker's side, and the defender never turned. No flag; the kernel's own rule. */
function step_sandwich(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  if (a.t < s.start || a.t >= s.duration - .08) return;
  const speed = s.speed ?? 900;
  const mode = a.mode ?? 0;
  if (Math.floor(a.t * 12) !== Math.floor((a.t - dt) * 12)) g.effect('ghost', f.x - f.facing * 18, f.y, f.data.color, .18, { fighter: f.id, alpha: .3 });
  if (mode === 1) {
    if (a.t >= a.tossAt + SANDWICH_TURN) a.mode = 2;
    return;
  }
  f.x = clamp(f.x + f.facing * speed * dt, X_MIN, X_MAX);
  const before = a.hit.size;
  const prev = a.skill;
  if (mode === 2) a.skill = withFinale(s, true);
  applyMelee(g, f, a);
  a.skill = prev;
  if (a.hit.size > before) {
    // Sets keep insertion order: the last id is the body this step just caught.
    let last = -1;
    for (const id of a.hit) last = id;
    const foe = g.fighterById(last);
    // The first pass lays one slice on her side; the return closes the second and presses it shut.
    if (foe) g.effect('sandwich', foe.x, foe.y - 85, f.data.color, mode === 2 ? .62 : .45, { dir: f.facing, heavy: mode === 2, follow: foe.id, ox: 0, oy: -85 });
  }
  if (mode !== 0) return;
  let nearest: Fighter | undefined;
  for (const o of g.opponents(f)) if (!nearest || Math.abs(o.x - f.x) < Math.abs(nearest.x - f.x)) nearest = o;
  const past = !!nearest && (nearest.x - f.x) * f.facing <= -SANDWICH_PASS;
  const spent = Math.abs(f.x - a.anchor) >= speed * SANDWICH_OUT || f.x <= X_MIN || f.x >= X_MAX;
  if (past || spent) {
    a.mode = 1;
    a.tossAt = a.t;
    f.facing = (-f.facing) as 1 | -1;
    a.hit = new Set();
    g.effect('dust', f.x, FLOOR, '#afa1c1', .3, { radius: 25 });
  }
}
SCRIPTS['sandwich'] = Object.assign(SCRIPTS['sandwich'] ?? {}, { update: step_sandwich, customDash: true });

/** 状态不好，这次不算！: at the active frame, half of what the last two seconds cost comes back. */
function emit_excuse(g: FightGame, f: Fighter): void {
  const back = Math.round(recentDamage(g, f) * EXCUSE_REFUND);
  f.dmgLog.length = 0;
  g.effect('excuse', f.x, f.y - 90, f.data.color, .8, { radius: 130, dir: f.facing, follow: f.id, ox: 0, oy: -90 });
  if (back > 0) {
    f.hp = Math.min(f.data.hp, f.hp + back);
    g.text(`+${back}`, f.x, f.y - 160, HEAL_TEXT, .8, 22);
  }
}
SCRIPTS['excuse'] = Object.assign(SCRIPTS['excuse'] ?? {}, { emit: emit_excuse });

/** 狼王来了: howl rings every this many seconds while the howl cell holds. */
const HOWL_EVERY = .15;
const HOWL_PUSH = 380;
/** The howl cell ends this long before the move does (clips.ts holds row 2 for the last .22s). */
const HOWL_TAIL = .22;

/** 狼王来了: the press drops the moonlight at once; through the howl a white ring rolls out every
 *  0.15s and shoves the field back. The form itself is the onActive ops at the howl's first frame. */
function step_wolf(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  if (a.shots === 0) {
    a.shots = 1;
    g.effect('moonlight', f.x, f.y, '#8FB8FF', s.duration + .25, { follow: f.id, ox: 0, oy: 0 });
  }
  const end = s.duration - HOWL_TAIL;
  if (a.t < s.start || a.t - dt > end) return;
  const prev = Math.floor(Math.max(0, a.t - dt - s.start) / HOWL_EVERY);
  const cur = Math.floor(Math.min(end - s.start, a.t - s.start) / HOWL_EVERY);
  if (cur > prev) {
    repelPulse(g, f, HOWL_PUSH, s.range);
    g.effect('howl-ring', f.x + f.facing * 18, f.y - 120, '#ffffff', .5, { radius: s.range, dir: f.facing });
  }
}
SCRIPTS['wolf'] = Object.assign(SCRIPTS['wolf'] ?? {}, { update: step_wolf, noSuperFx: true });

/** 天台是我的: crouch, leap out of the frame (untouchable), pin the mark under the nearest body,
 *  drop back in on the mark. The stock upper window then runs the disc hit on the landing; this
 *  script only owns where she is. */
function step_rooftop(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill, t = a.t;
  if (t >= s.start) {
    if (f.y !== FLOOR) { f.y = FLOOR; }
    f.vy = 0;
    return;
  }
  f.vy = 0;
  if (t < ROOFTOP_CROUCH) { f.y = FLOOR; return; }
  f.invuln = Math.max(f.invuln, .05);
  if (a.shots === 0 && t >= ROOFTOP_LOCK) {
    a.shots = 1;
    const foe = g.opponents(f).sort((p, q) => Math.abs(p.x - f.x) - Math.abs(q.x - f.x))[0];
    a.anchor = foe ? foe.x : clamp(f.x + f.facing * 240, X_MIN, X_MAX);
    g.effect('rooftop-mark', a.anchor, FLOOR, f.data.color, s.start - ROOFTOP_LOCK, { fighter: f.id, radius: s.range });
  }
  const top = FLOOR + ROOFTOP_TOP;
  if (t < ROOFTOP_RISE) {
    const k = (t - ROOFTOP_CROUCH) / (ROOFTOP_RISE - ROOFTOP_CROUCH);
    f.y = FLOOR - top * (1 - (1 - k) * (1 - k));
  } else if (t < ROOFTOP_DIVE) {
    f.y = FLOOR - top;
  } else {
    // The mark is the only place she can come down: the body is off the frame, so the x snap is unseen.
    f.x = clamp(a.anchor, X_MIN, X_MAX);
    if (a.shots === 1) {
      a.shots = 2;
      g.effect('rooftop-dive', f.x, f.y, f.data.color, s.start - ROOFTOP_DIVE + .06, { follow: f.id, ox: 0, oy: 0 });
    }
    const k = (t - ROOFTOP_DIVE) / (s.start - ROOFTOP_DIVE);
    f.y = FLOOR - top * (1 - k * k);
  }
}
SCRIPTS['rooftop'] = Object.assign(SCRIPTS['rooftop'] ?? {}, {
  update: step_rooftop,
  flash(g: FightGame, f: Fighter, a: Attack) {
    g.effect('rooftop', f.x, FLOOR, f.data.color, .5, { radius: a.skill.range });
    g.shake = Math.max(g.shake, 9);
    g.sparks(f.x, FLOOR - 10, '#ffd0d0', 20, 1.2);
  },
});
/* ---- 和泉朋花 ---- */

/** 天才♡: the foe shines brighter than she does — a larger share of their health left — or someone
 *  the official profile writes as a genius stands on their side (CharacterData.genius). */
export function outshines(g: FightGame, f: Fighter, foe: Fighter): boolean {
  for (const o of g.fighters) if (g.isEnemy(f, o) && !o.echo && o.data.genius) return true;
  return foe.hp / foe.data.hp > f.hp / f.data.hp;
}

/** 您真是天才呢♡: meter on top of the 飘了 the hit lays, when the one she praised really is a genius. */
const PRAISE_GAIN = 20;
/** 好痛……♡: she comes back up this far behind the one who fell for it, untouchable this long. */
const FEIGN_BEHIND = 64;
const FEIGN_INVULN = .3;
/** 好痛……♡: a genius stays pinned longer. */
const FEIGN_GENIUS_ROOT = 2.2;
/** 请成为主角吧♡: she fades this long. The beam lands this far ahead of her. */
const FADE_TIME = 4;
const SPOT_AHEAD = 120;
/** 康乃馨盛开之日: the ring locks on the nearest foe within the skill's range; with nobody there it
 *  closes this far ahead of her. Its centre is at chest height above the floor. */
const COFFIN_RING_Y = 90;
/** 康乃馨盛开之日: each small ring's chip. Quiet: no stagger, no combo, so one never strings into the next. */
const RING_CHIP = 10;
/** The small rings' skill, derived once per super so every cast shares one object. */
const chipSkills = new WeakMap<Skill, Skill>();
function chipOf(s: Skill): Skill {
  let c = chipSkills.get(s);
  if (!c) chipSkills.set(s, c = { ...s, damage: RING_CHIP, knock: 0, react: { kind: 'none' } });
  return c;
}
const COFFIN_MISS_AHEAD = 240;

function heartEyes(g: FightGame, f: Fighter): void {
  g.effect('heart-eyes', f.x, f.y - 150, '#ff7fd8', .9, { follow: f.id, ox: 0, oy: -150 });
}

/** 您真是天才呢♡: the curse rides on the skill; a genius also pays her meter and gets the heart eyes. */
function hit_praise(g: FightGame, attacker: Fighter, defender: Fighter): boolean {
  g.effect('praise-pop', defender.x, defender.y - 150, '#ff9de6', .55, { dir: attacker.facing });
  if (outshines(g, attacker, defender)) {
    gainEnergy(attacker, PRAISE_GAIN);
    g.text('天才♡', attacker.x, attacker.y - 212, '#ff9de6', .8, 20);
    heartEyes(g, attacker);
  }
  return false;
}
/** 您真是天才呢♡: the dash scatters a few petals in her wake, like flowers thrown at a star. */
const PRAISE_PETAL_RATE = 14;
function step_praise(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  if (a.t < s.start || a.t >= s.duration - .08) return;
  if (Math.floor(a.t * PRAISE_PETAL_RATE) === Math.floor((a.t - dt) * PRAISE_PETAL_RATE)) return;
  g.effect('praise-petal', f.x - f.facing * 22, f.y - 70 - g.random() * 60, f.data.color, .7, { dir: f.facing, radius: 6 + g.random() * 3 });
}
SCRIPTS['praise'] = Object.assign(SCRIPTS['praise'] ?? {}, { hit: hit_praise, update: step_praise });

/** 好痛……♡: she lies down in the act. The kernel's endure gate hands a melee swing to counter_feign;
 *  this tick only lands the strike once she is behind them. An act nobody fell for just gets up. */
function step_feign(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  if (!a.emitted) {
    // The act owns its frames: no stock swing at the end of the windup, and the name is called now.
    a.emitted = true;
    g.text(s.name, f.x, f.y - 190, f.data.color, .65, 17);
    g.effect('feign-tears', f.x, f.y, f.data.color, s.start, { follow: f.id, ox: 0, oy: 0, dir: f.facing });
  }
  if (a.mode !== 1 || a.shots > 0) return;
  a.shots = 1;
  const o = g.fighterById(a.hold);
  if (!o || o.hp <= 0 || Math.abs(o.x - f.x) > s.range + 60) return;
  const strike = outshines(g, f, o) ? { ...s, root: FEIGN_GENIUS_ROOT } : s;
  a.hit = new Set();
  if (hit(g, f, o, strike, a)) g.effect('slash', o.x - f.facing * 12, o.y - 88, f.data.color, .22, { dir: f.facing, radius: 52 });
}

function counter_feign(g: FightGame, f: Fighter, attacker: Fighter, a: Attack): void {
  const s = a.skill;
  a.mode = 1;
  a.hold = attacker.id;
  a.t = Math.max(a.t, s.duration - FEIGN_TAIL);
  a.tossAt = a.t;
  g.effect('feign-pop', f.x, f.y - 70, f.data.color, .45, { radius: 52 });
  // The act she left behind: her lying pose stays a moment as a fading decoy where they swung.
  g.effect('ghost', f.x, f.y, f.data.color, .5, { fighter: f.id, alpha: .5, sheet: 'special', col: a.index - 2, row: 0, facing: f.facing });
  f.x = clamp(attacker.x - attacker.facing * FEIGN_BEHIND, X_MIN, X_MAX);
  f.y = FLOOR;
  f.vx = 0;
  f.vy = 0;
  f.facing = (Math.sign(attacker.x - f.x) || attacker.facing) as 1 | -1;
  f.invuln = Math.max(f.invuln, FEIGN_INVULN);
  g.text('骗你的♡', f.x, f.y - 205, '#ff9de6', .8, 22);
  if (outshines(g, f, attacker)) heartEyes(g, f);
  g.hitstop = Math.max(g.hitstop, .05);
}
SCRIPTS['feign'] = Object.assign(SCRIPTS['feign'] ?? {}, { update: step_feign, counter: counter_feign, noMelee: true });

/** 请成为主角吧♡: the beam does the stock sweep (root and the 主角 curse are data); she steps out of the light. */
SCRIPTS['spotlight'] = Object.assign(SCRIPTS['spotlight'] ?? {}, {
  flash(g: FightGame, f: Fighter) {
    addMod(f, 'veil', FADE_TIME, { tag: 'fade' });
    // Stepping out of the light: a few pale petals peel off her and drift back into the dark.
    g.effect('fade-petals', f.x, f.y - 95, '#ffe1f4', .9, { dir: f.facing });
    g.effect('spotlight', clamp(f.x + f.facing * SPOT_AHEAD, X_MIN, X_MAX), FLOOR, '#fff2fb', .55, { radius: 80 });
  },
});

/** 康乃馨盛开之日: the coffin snaps in behind her and she tips into it — untouchable, out of sight.
 *  Meanwhile eight pink rings land one after another wherever the nearest foe stands right then:
 *  seven small ones that only chip (no stagger, so one never strings into the next), and last the
 *  big one. Each ring is a parked shot (shot_coffin_ring); this tick only places them. */
function step_coffin(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  if (!a.emitted) {
    a.emitted = true;
    g.effect('coffin', f.x, FLOOR, f.data.color, s.duration, { fighter: f.id });
  }
  f.vx = 0;
  if (a.t >= s.start && a.t < s.duration - COFFIN_OUT + .05) f.invuln = Math.max(f.invuln, .05);
  while (a.shots <= RING_SMALLS && a.t >= RING_FIRST + a.shots * RING_GAP) {
    const big = a.shots === RING_SMALLS;
    a.shots++;
    const near = g.nearestEnemyTo(f, f.x);
    const foe = near && Math.abs(near.x - f.x) <= s.range ? near : undefined;
    const x = foe ? foe.x : clamp(f.x + f.facing * COFFIN_MISS_AHEAD, X_MIN, X_MAX);
    const y = foe ? Math.min(foe.y, FLOOR) - COFFIN_RING_Y : FLOOR - COFFIN_RING_Y;
    const spec = big ? RING_BIG : RING_SMALL;
    g.projectiles.push({
      owner: f.id, x, y, vx: 0, vy: 0, life: spec.shrink + spec.burst + .25,
      skill: big ? s : chipOf(s),
      color: '#ff8fd8', radius: spec.r0, size: spec.rmax, fx: big ? 'coffin-ring-big' : 'coffin-ring',
      attack: a, hit: new Set(), trail: [], age: 0, solid: false,
    });
  }
  if (a.mode !== 1 && a.t >= s.duration - COFFIN_OUT) {
    a.mode = 1;
    g.text('……还是没能死成呢♡', f.x, f.y - 215, f.data.color, 1.3, 18);
  }
}

/** One ring: parked while it closes, then the burst front hits each foe it passes once. */
function shot_coffin_ring(g: FightGame, p: Projectile): boolean {
  const big = p.fx === 'coffin-ring-big';
  const spec = big ? RING_BIG : RING_SMALL;
  const owner = g.fighterById(p.owner);
  if (!owner || p.age < spec.shrink || p.age > spec.shrink + spec.burst + .02) return true;
  const k = Math.min(1, (p.age - spec.shrink) / spec.burst);
  const front = spec.rmin + (spec.rmax - spec.rmin) * k;
  if (big && k < .2) g.shake = Math.max(g.shake, 8);
  for (const o of g.opponents(owner)) {
    if (o.hp <= 0 || o.echo || p.hit.has(o.id)) continue;
    if (Math.hypot(o.x - p.x, (o.y - 83) - p.y) > front + 24) continue;
    if (hit(g, owner, o, p.skill, p, p.x) && big) g.text('主角是你哦♡', o.x, o.y - 228, '#ff9de6', 1.3, 22);
  }
  return true;
}
SCRIPTS['coffin-ring'] = { shot: shot_coffin_ring };
SCRIPTS['coffin-ring-big'] = { shot: shot_coffin_ring };

SCRIPTS['coffin'] = Object.assign(SCRIPTS['coffin'] ?? {}, {
  update: step_coffin,
  noMelee: true,
  noSuperFx: true,
  hideWhile: (a: Attack) => a.t >= a.skill.start + COFFIN_TIP && a.t < a.skill.duration - COFFIN_OUT,
});

/* ---- 琴平凪 ---- */

/** Nearest living foe in front of her, closer than `reach`. One pass and no allocation: 打水漂 asks
 *  every step, where g.opponents() would build a fresh array 120 times a second. */
export function foeAhead(g: FightGame, f: Fighter, reach = Infinity, accept?: (o: Fighter) => boolean): Fighter | undefined {
  let best: Fighter | undefined;
  let bestGap = reach;
  for (const o of g.fighters) {
    if (!g.isEnemy(f, o) || o.hp <= 0 || o.echo) continue;
    const gap = (o.x - f.x) * f.facing;
    if (gap > 0 && gap < bestGap && (!accept || accept(o))) { bestGap = gap; best = o; }
  }
  return best;
}

/** 打水漂: each hop rises this high off the floor. */
const SKIP_LIFT = 24;
/** 打水漂: she skims up to the body she is touching and no further. */
const SKIP_HOLD = 70;
/** 打水漂: a landing this close to a grounded foe ends the run and the die is read. */
const SKIP_TOUCH = 90;
/** 打水漂: a foe higher than this off the floor is in the air — the stone skims under them. */
const SKIP_GROUNDED = 40;
/** 打水漂 奇数: the cooldown left after an odd face lands (the rethrow). */
const SKIP_ODD_CD = 1;
/** 打水漂: the die rides beside her head, on the side she came from, clear of the move-name text. */
const SKIP_DIE_X = -34;
const SKIP_DIE_Y = -196;
/** 打水漂: a.mode once the strike is out; she only lands from then on. */
const SKIP_DONE = 1;
/** 打水漂: the strike per face, derived once per skill so every cast shares the objects. Odd is the
 *  skill itself; even doubles the damage and holds them standing; the top face (SKIP_MAX) also knocks down. */
const skipFaces = new WeakMap<Skill, { even: Skill; top: Skill }>();
function skipFace(s: Skill, n: number): Skill {
  let faces = skipFaces.get(s);
  if (!faces) {
    faces = {
      even: { ...s, damage: s.damage * 2, knock: 60, react: { kind: 'stand', stun: .45 } },
      top: { ...s, knock: 320, react: { kind: 'knockdown', vy: -260, knocked: .8 } },
    };
    skipFaces.set(s, faces);
  }
  return n === SKIP_MAX ? faces.top : n % 2 ? s : faces.even;
}

/** 打水漂: she skims along the floor like a thrown stone. How far it can skip is rolled per cast
 *  (SKIP_MIN～SKIP_MAX hops) and a small die beside her head counts the hops. The run ends at the first
 *  landing that finds a grounded foe close by, or when the roll runs out; only then does she strike,
 *  and the face decides the strike. Odd: the cooldown drops to a second (throw again). Even: double
 *  damage. The top face: a knockdown on top. A strike that touches nobody leaves the cooldown alone.
 *  a.burst is the rolled hop count, a.shots the hops landed, a.anchor the x of the last touch. */
function step_skip(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  if (a.t < s.start) return;
  if (a.mode === SKIP_DONE) { f.y = FLOOR; f.vy = 0; return; }
  if (!a.burst) a.burst = SKIP_MIN + Math.floor(g.random() * (SKIP_MAX - SKIP_MIN + 1));
  // Only a grounded foe stops the stone; one in the air is skimmed under.
  const foe = foeAhead(g, f);
  const target = foe && foe.y > FLOOR - SKIP_GROUNDED ? foe : undefined;
  if (!target || (target.x - f.x) * f.facing >= SKIP_HOLD) f.x = clamp(f.x + f.facing * (s.speed ?? 760) * dt, X_MIN, X_MAX);
  const local = a.t - s.start;
  f.y = FLOOR - Math.sin(((local % SKIP_HOP) / SKIP_HOP) * Math.PI) * SKIP_LIFT;
  f.vy = 0;
  if (Math.floor(a.t * 8) !== Math.floor((a.t - dt) * 8)) g.effect('ghost', f.x - f.facing * 18, f.y, f.data.color, .16, { fighter: f.id, alpha: .2 });
  while (a.shots < a.burst && local >= (a.shots + 1) * SKIP_HOP) {
    const n = ++a.shots;
    const last = n === a.burst || (!!target && (target.x - f.x) * f.facing < SKIP_TOUCH);
    // The wake between two touches, the splash right under her feet, the die's new face.
    g.effect('skip-wake', (a.anchor + f.x) / 2, FLOOR, '#cfe8ff', .45, { radius: Math.abs(f.x - a.anchor) / 2, dir: f.facing });
    g.effect('skip-splash', f.x, FLOOR, '#a8dcff', last ? .6 : .45, { radius: last ? 76 : 50 + n * 4, heavy: last });
    g.effect('skip-die', f.x + f.facing * SKIP_DIE_X, f.y + SKIP_DIE_Y, f.data.color, last ? .8 : SKIP_HOP + .04, {
      follow: f.id, ox: f.facing * SKIP_DIE_X, oy: SKIP_DIE_Y, n, hit: last, heavy: last && n % 2 === 1,
    });
    a.anchor = f.x;
    if (!last) continue;
    a.hit = new Set();
    a.skill = skipFace(s, n);
    applyMelee(g, f, a);
    a.skill = s;
    if (a.hit.size) {
      if (n % 2) f.cooldowns[a.index] = Math.min(f.cooldowns[a.index], SKIP_ODD_CD);
      if (n === SKIP_MAX && target) g.effect('skip-spout', target.x, FLOOR, '#cfe8ff', .55, { radius: 40 });
    }
    a.mode = SKIP_DONE;
    f.y = FLOOR;
    a.t = Math.max(a.t, s.duration - SKIP_TAIL);
    return;
  }
}
SCRIPTS['skip'] = Object.assign(SCRIPTS['skip'] ?? {}, { update: step_skip, customDash: true });

/** 把月亮扣下来: a body in the air is caught and dunked into the floor; one on the floor goes up instead. */
const DUNK_SLAM = 1150;
const DUNK_FLOAT_VY = -620;
const DUNK_FLOAT_STUN = 1;
/** She rides the dunk down at least this fast. */
const DUNK_RIDE = 520;
/** Above this height off the floor the body counts as in the air. */
const DUNK_AIR = 30;
function hit_dunk(g: FightGame, attacker: Fighter, defender: Fighter): boolean {
  if (defender.y < FLOOR - DUNK_AIR) {
    defender.vy = DUNK_SLAM;
    defender.knocked = .9;
    defender.downTime = 0;
    attacker.vy = Math.max(attacker.vy, DUNK_RIDE);
    g.shake = Math.max(g.shake, 9);
    const top = defender.y - 80;
    g.effect('dunk-streak', defender.x, top, '#eef3ff', .22, { radius: FLOOR - top });
    g.effect('dunk', defender.x, FLOOR, '#ff9a4d', .6, { radius: 84 });
    return true;
  }
  defender.vy = DUNK_FLOAT_VY;
  defender.stun = DUNK_FLOAT_STUN * defender.stunMul;
  g.effect('dunk-lift', defender.x, defender.y - 70, '#eef3ff', .35, { dir: attacker.facing, radius: 40 });
  g.text('浮空!', defender.x, defender.y - 200, '#ffd27a', .6, 20);
  return true;
}
SCRIPTS['dunk'] = Object.assign(SCRIPTS['dunk'] ?? {}, {
  hit: hit_dunk,
  flash(g: FightGame, f: Fighter) {
    // The reach: a thin crescent over the raised hand, there and gone within the rise.
    g.effect('moon-reach', f.x + f.facing * 18, f.y - 236, '#fff4c8', .42, { dir: f.facing, follow: f.id, ox: f.facing * 18, oy: -236 });
  },
});

/** 稍好一些的地狱: the shoulder rides forward this fast, from a beat before the strike to just after it. */
const NUMB_LUNGE = 300;
const NUMB_LUNGE_FROM = .08;
const NUMB_LUNGE_TO = .1;
/** 稍好一些的地狱: the bill runs this long (the stock 直接无限大 debt, paid at 80% when it runs out). */
const NUMB_OPS: Op[] = [{ op: 'mod', kind: 'debt', time: 4 }];
/** 稍好一些的地狱: she bites through a lollipop (a steak one), leans into the shoulder, and from then on what
 *  she takes goes on the bill. a.shots is 1 once the lollipop is out. */
function step_numb(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  if (!a.shots) {
    a.shots = 1;
    g.effect('candy-crunch', f.x + f.facing * 13, f.y - 147, '#c9785a', .55, { dir: f.facing, follow: f.id, ox: f.facing * 13, oy: -147 });
  }
  if (a.t > s.start - NUMB_LUNGE_FROM && a.t < s.start + NUMB_LUNGE_TO) f.x = clamp(f.x + f.facing * NUMB_LUNGE * dt, X_MIN, X_MAX);
}
SCRIPTS['numb'] = Object.assign(SCRIPTS['numb'] ?? {}, {
  update: step_numb,
  flash(g: FightGame, f: Fighter, a: Attack) {
    runOps(g, f, a.skill, NUMB_OPS);
    g.effect('numb', f.x + f.facing * 46, f.y - 110, f.data.color, .32, { dir: f.facing, radius: 44, hit: a.hit.size > 0 });
  },
});

/** ……来练习吧: each strum leans her this far into them. */
const PRACTICE_CREEP = 8;
/** ……来练习吧: the sea stays this long after the move to settle into the calm. */
const SEA_CALM = 1.1;
/** ……来练习吧: half the width the sea spreads to from where the tear lands. */
const SEA_REACH = 520;
/** ……来练习吧: the big wave breaks on the nearest foe this far past her reach, else this far ahead of her. */
const CRASH_REACH = 80;
const CRASH_AHEAD = 130;
/** ……来练习吧: the tear leaves from her eye, this high and this far forward. */
const TEAR_Y = -158;
const TEAR_X = 12;
/** ……来练习吧 (凪, the sea gone still): the light leaves her eyes as one tear — the crybaby she was —
 *  and where it lands the floor turns to water. Each strum lifts a wave that rolls at them, taller
 *  and quicker each time; the seventh rises over them and breaks. Then the water goes flat as a
 *  mirror and settles: that stillness is her name. Segment i rides guardPlan[i]; the seventh is the finale.
 *  The tear and the sea both time themselves from t0 (the first strum), so they always meet. */
function step_practice(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  if (!a.mode) {
    a.mode = 1;
    g.effect('nagi-tear', f.x + f.facing * TEAR_X, f.y + TEAR_Y, '#dff1ff', s.start + .08, { dir: f.facing, radius: -TEAR_Y, t0: s.start });
    g.effect('nagi-sea', f.x, FLOOR, f.data.color, s.duration + SEA_CALM, { dir: f.facing, radius: SEA_REACH, t0: s.start });
  }
  while (a.shots < PRACTICE_HITS && a.t >= s.start + practiceBeat(a.shots)) {
    const i = a.shots++;
    const last = i === PRACTICE_HITS - 1;
    a.hit = new Set();
    a.skill = withGuard(withFinale(s, last), i);
    applyMelee(g, f, a);
    a.skill = s;
    f.x = clamp(f.x + f.facing * PRACTICE_CREEP, X_MIN, X_MAX);
    if (!last) {
      g.effect('nagi-wave', f.x + f.facing * 40, FLOOR, f.data.color, .55, { dir: f.facing, n: i });
      continue;
    }
    const foe = foeAhead(g, f, s.range + CRASH_REACH);
    g.effect('nagi-crash', foe ? foe.x : clamp(f.x + f.facing * CRASH_AHEAD, X_MIN, X_MAX), FLOOR, f.data.color, .75, { dir: f.facing, radius: 120 });
    g.text('啊哈。', f.x, f.y - 222, '#cfd8ff', 1.2, 16);
  }
}
SCRIPTS['practice'] = Object.assign(SCRIPTS['practice'] ?? {}, { update: step_practice, skipCount: true, noMelee: true });

/* ---- 滨崎茉幌 ---- */

const BURDEN_CHARGES = 3;
const BURDEN_TIME = 6;
/** 一肩扛下: the last charge to break drops her for this long. */
const BURDEN_COLLAPSE = .8;
/** 一肩扛下, carried through: each charge left at the end is one aftershock on her next clean hit. */
const QUAKE_DAMAGE = 20;
const QUAKE_TIME = 5;
/** 一肩扛下: she pats her chest and the three come up. */
function emit_burden(g: FightGame, f: Fighter): void {
  const m = addMod(f, 'burden', BURDEN_TIME, {
    v: BURDEN_CHARGES,
    onExpire: (game, who) => {
      const left = Math.round(m.v ?? 0);
      if (left <= 0) return;
      addMod(who, 'quake', QUAKE_TIME, { acc: left });
      game.effect('quake-ready', who.x, who.y - BURDEN_Y, '#ffd54a', .6, { follow: who.id, ox: 0, oy: -BURDEN_Y });
      game.text('扛住了！', who.x, who.y - 222, who.data.color, .8, 18);
    },
  });
  g.effect('burden-rise', f.x, f.y - BURDEN_Y, f.data.color, .5, { follow: f.id, ox: 0, oy: -BURDEN_Y });
}
SCRIPTS['burden'] = Object.assign(SCRIPTS['burden'] ?? {}, { emit: emit_burden, noMelee: true });

/** 绝不退场: the slap costs this much, the window runs this long, cuts damage taken to this,
 *  and every clean hit she takes inside it adds this much to her damage, up to the cap. */
const SLAP_COST = 30;
const UNBOWED_TIME = 6;
const UNBOWED_CUT = .8;
/** 绝不退场: both hands on her own cheeks — the red prints stay for the window — then the shout
 *  at the sea, and a gust off the water behind her. The breakout's own shove rides after this. */
function emit_slap(g: FightGame, f: Fighter): void {
  const cost = Math.min(SLAP_COST, Math.max(0, Math.ceil(f.hp) - 1));
  if (cost > 0) {
    f.hp -= cost;
    g.text('-' + cost, f.x - f.facing * 26, f.y - 168, '#ff8a9a', .6, 16);
  }
  g.effect('slap', f.x + f.facing * 8, f.y - 150, '#ff5a6e', .5, { dir: f.facing, follow: f.id, ox: f.facing * 8, oy: -150 });
  g.effect('slap-flash', W / 2, H / 2, '#ff2846', .28);
  g.effect('unbowed-wind', f.x, f.y - 96, '#e8f6ff', .9, { dir: f.facing, radius: 230 });
  g.effect('unbowed-shout', f.x + f.facing * 10, f.y - 245, '#ff8a9a', 1.3, { dir: f.facing, follow: f.id, ox: f.facing * 10, oy: -245 });
  g.shake = Math.max(g.shake, 6);
  g.hitstop = Math.max(g.hitstop, .05);
  addMod(f, 'dmgTaken', UNBOWED_TIME, { v: UNBOWED_CUT, tag: 'unbowed' });
  const rage = addMod(f, 'dmgDealt', UNBOWED_TIME, {
    v: 0, tag: 'unbowed',
    hurt: (game, who, _attacker, blocked) => {
      if (blocked || (rage.v ?? 0) >= UNBOWED_MAX - 1e-9) return;
      rage.v = Math.min(UNBOWED_MAX, (rage.v ?? 0) + UNBOWED_STEP);
      game.effect('unbowed-stack', who.x, who.y - 176, '#ff8a9a', .4, { follow: who.id, ox: 0, oy: -176 });
    },
  });
}
SCRIPTS['slap'] = Object.assign(SCRIPTS['slap'] ?? {}, { emit: emit_slap, noMelee: true });
/** 绝不退场: the window's damage bonus while it holds. The renderer reads the stacks off it. */
export function unbowedRage(f: Fighter): Mod | undefined {
  for (const m of f.mods) if (m.kind === 'dmgDealt' && m.tag === 'unbowed' && m.left > 0) return m;
  return undefined;
}

/** 精准踩雷: she steps in this fast through the windup. */
const PAT_STEP = 300;
const PAT_DAMAGE = 8;
/** 精准踩雷: each buff the blast sets off adds this much, up to MINE_MAX of them. */
const MINE_BONUS = 15;
const MINE_MAX = 3;
/** 精准踩雷: after the blast (or a pat that found nobody) the move winds down over this. */
const MINE_TAIL = .22;
/** 精准踩雷: what she says with her hand on their shoulder. The kindest line she has for each of them,
 *  and the one that hurt most (millsage band story, the 拜托了，倾心一掷 event, the 萌百 trivia). */
const PAT_LINES: Record<string, string> = {
  nagi: '如果很痛苦的话……退出乐队也没关系的',
  kanata: '感觉我的人生就要开始了！',
  houka: '你可是今天的主角啊！',
  hotaru: '这就像是上天的礼物呢！',
};
const PAT_LINE = '没关系的哦～';
/** A live mod the blast sets off: what is propping them up right now. Bills, death saves, forms,
 *  debuffs and curses are not hers to touch. */
function propping(m: Mod): boolean {
  if (m.left <= 0 || (m.tag ?? '').startsWith('curse:')) return false;
  switch (m.kind) {
    case 'brace': case 'poise': case 'speed': case 'regen': case 'lifesteal': case 'reflect':
    case 'thorns': case 'nocd': case 'burden': case 'quake':
      return true;
    case 'veil': return m.tag !== 'apparatus';
    case 'dmgDealt': return (m.v ?? 0) > 0;
    case 'dmgTaken': return (m.v ?? 1) < 1 && m.tag !== 'box';
    case 'incoming': return (m.v ?? 1) < 1;
    default: return false;
  }
}
/** Sets off up to MINE_MAX of them. Each ends on the next tick, so its own expiry still runs
 *  (荆棘's thorns go back down, 安可's cooldowns start); 一肩扛下 just ends, it never paid out. */
function setOff(o: Fighter): number {
  let n = 0;
  for (const m of o.mods) {
    if (n >= MINE_MAX) break;
    if (!propping(m)) continue;
    if (m.kind === 'burden') m.onExpire = undefined;
    m.left = 1e-6;
    n++;
  }
  return n;
}
const patOf = new WeakMap<Skill, Skill>();
const boomOf = new WeakMap<Skill, Skill[]>();
function patSkill(s: Skill): Skill {
  let p = patOf.get(s);
  if (!p) {
    p = { ...s, damage: PAT_DAMAGE, knock: 0, gain: 4, react: { kind: 'stand', stun: MINE_FUSE + .3, holdStill: true } };
    patOf.set(s, p);
  }
  return p;
}
function boomSkill(s: Skill, n: number): Skill {
  let b = boomOf.get(s);
  if (!b) {
    b = Array.from({ length: MINE_MAX + 1 }, (_, i) => ({ ...s, damage: s.damage + MINE_BONUS * i, react: { kind: 'float' as const, vy: -620, stun: 1 } }));
    boomOf.set(s, b);
  }
  return b[Math.min(n, MINE_MAX)];
}
/** 精准踩雷: a few kind little steps, a hand on their shoulder and the kindest thing she can think of —
 *  and a mine clicks up under their feet. MINE_FUSE later it goes off and lifts them, setting off
 *  whatever was propping them up. She never meant any of it. a.mode: 0 stepping in, 1 the fuse,
 *  2 after the blast, 3 a pat that found nobody. */
function step_landmine(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  const mode = a.mode ?? 0;
  if (mode === 0) {
    if (a.t < s.start) { f.x = clamp(f.x + f.facing * PAT_STEP * dt, X_MIN, X_MAX); return; }
    let o: Fighter | undefined;
    for (const p of g.fighters) {
      if (!g.isEnemy(f, p) || p.hp <= 0 || p.echo) continue;
      const gap = (p.x - f.x) * f.facing;
      if (gap < -20 || gap > s.range || Math.abs(p.y - f.y) >= 112) continue;
      if (!o || Math.abs(p.x - f.x) < Math.abs(o.x - f.x)) o = p;
    }
    a.hit = new Set();
    if (!o || !hit(g, f, o, patSkill(s), a)) {
      a.mode = 3;
      a.t = Math.max(a.t, s.duration - MINE_TAIL);
      return;
    }
    a.mode = 1;
    a.hold = o.id;
    a.tossAt = a.t;
    o.vx = 0;
    g.text(PAT_LINES[o.data.id] ?? PAT_LINE, f.x, f.y - 214, '#d8fbff', MINE_FUSE + .9, 15);
    g.effect('pat', o.x - f.facing * 12, o.y - 138, '#ffffff', .45, { dir: f.facing });
    const mouthX = f.x + f.facing * 14, mouthY = f.y - 150;
    g.effect('kind-bubble', mouthX, mouthY, '#ffffff', .26, { tx: o.x - mouthX, ty: FLOOR - mouthY });
    g.effect('mine', o.x, FLOOR, '#ff5a5a', MINE_FUSE + .04, { tint: f.data.color });
    return;
  }
  if (mode !== 1 || a.t < a.tossAt + MINE_FUSE) return;
  a.mode = 2;
  const o = g.fighterById(a.hold);
  if (!o || o.hp <= 0) return;
  const n = setOff(o);
  a.hit = new Set();
  hit(g, f, o, boomSkill(s, n), a);
  g.effect('mine-boom', o.x, FLOOR, '#ffb14a', .7, { n, radius: 64 + n * 14 });
  g.shake = Math.max(g.shake, 8 + n * 2);
  g.flash = Math.max(g.flash, .06);
  g.effect('oops', f.x - f.facing * 6, f.y - 214, '#ffffff', 1, { follow: f.id, ox: -f.facing * 6, oy: -214 });
  if (n) g.text('诶……我说错什么了吗？', f.x, f.y - 246, f.data.color, 1, 15);
  a.t = Math.max(a.t, s.duration - MINE_TAIL - .08);
}
SCRIPTS['landmine'] = Object.assign(SCRIPTS['landmine'] ?? {}, { update: step_landmine, noMelee: true });

/** 安可是主唱的: the two calls from the floor before the light, and the third that darkens her face. */
const ENCORE_CALLS = [.06, .3];
/** 安可是主唱的: the light finds the nearest foe this far away; a body this high in the air, or mid-dodge, slips it. */
const ENCORE_AIR = 40;
const ENCORE_MISS_AHEAD = 200;
const ENCORE_ROOT = 1.2;
const ENCORE_SPOT_DAMAGE = 10;
/** 安可是主唱的: the run. Contact this close starts the three blows, ENCORE_GAP apart; a blow reaches this far. */
const ENCORE_SPEED = 1350;
const ENCORE_CONTACT = 70;
const ENCORE_REACH = 260;
const ENCORE_HITS = 3;
const ENCORE_GAP = .07;
/** 安可是主唱的: the run home, in from the far edge to where she stood. */
const ENCORE_RETURN = 1000;
const encoreParts = new WeakMap<Skill, { spot: Skill; blow: Skill; last: Skill }>();
function encoreOf(s: Skill): { spot: Skill; blow: Skill; last: Skill } {
  let e = encoreParts.get(s);
  if (!e) {
    const blow: Skill = { ...s, finale: undefined, knock: 40, react: { kind: 'stand', stun: .35 } };
    e = {
      spot: { ...s, finale: undefined, damage: ENCORE_SPOT_DAMAGE, root: ENCORE_ROOT, rootPin: true, rootBreak: 0, knock: 0, gain: 2, react: { kind: 'stand' } },
      blow,
      last: { ...blow, ...s.finale },
    };
    encoreParts.set(s, e);
  }
  return e;
}
function encoreCall(g: FightGame, i: number): void {
  const x = W * (.2 + .3 * i + g.random() * .1);
  g.effect('encore-call', x, H - 150 - g.random() * 30, '#99FF99', 1, { radius: i === 2 ? 40 : 30, dir: i % 2 ? 1 : -1 });
}
/** 安可是主唱的: a blank lyric page torn off behind her this often through the run. */
const PAGE_EVERY = .05;
/** 安可是主唱的 (millsage band story 17, the encore after the first live): the floor calls for an encore
 *  and cheers the new vocalist. She lights the foe up as the one they are calling for, her face goes
 *  dark on the third call, and she runs — through them, off the stage, and a second later in again
 *  from the other side, still running, all the way back to where she stood. Off the frame she is untouchable. a.mode walks ENCORE; a.tossAt is when the phase began,
 *  a.liftAt when the run met the body, a.shots the blows landed. */
function step_encore(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  const parts = encoreOf(s);
  f.vx = 0;
  if (!a.emitted) {
    a.emitted = true;
    g.effect('encore-stage', W / 2, H / 2, '#ffffff', 2.8);
    g.effect('encore-crowd', W / 2, H, '#99FF99', 2.6);
  }
  const mode = a.mode ?? ENCORE.crowd;
  if (mode === ENCORE.crowd) {
    while (a.shots < ENCORE_CALLS.length && a.t >= ENCORE_CALLS[a.shots]) encoreCall(g, a.shots++);
    if (a.t < s.start) return;
    a.mode = ENCORE.face;
    a.tossAt = a.t;
    a.shots = 0;
    a.anchor = f.x;
    const o = g.nearestEnemyTo(f, f.x);
    const near = o && Math.abs(o.x - f.x) <= s.range ? o : undefined;
    if (near) f.facing = (Math.sign(near.x - f.x) || f.facing) as 1 | -1;
    a.hit = new Set();
    const lit = !!near && near.y > FLOOR - ENCORE_AIR && near.dodge <= 0 && hit(g, f, near, parts.spot, a);
    a.hold = lit && near ? near.id : -1;
    const spotX = lit && near ? near.x : clamp(f.x + f.facing * ENCORE_MISS_AHEAD, X_MIN, X_MAX);
    g.effect('encore-spot', spotX, FLOOR, '#fff6d8', ENCORE_FACE + .6, { radius: 78, dir: -f.facing });
    g.effect('encore-rain', W / 2, H / 2, '#b8d6ff', 2.2);
    if (near) g.text(near.data.id === 'hotaru' ? '大家在喊你呢，主唱小姐。' : '大家在喊你呢。', f.x, f.y - 222, '#e8e6f2', ENCORE_FACE + .6, 16);
    encoreCall(g, 2);
    return;
  }
  if (mode === ENCORE.face) {
    if (a.t >= a.tossAt + ENCORE_FACE) { a.mode = ENCORE.dash; a.tossAt = a.t; a.liftAt = 0; }
    return;
  }
  if (mode === ENCORE.dash) {
    f.x = clamp(f.x + f.facing * ENCORE_SPEED * dt, X_MIN, X_MAX);
    if (Math.floor(a.t * 30) !== Math.floor((a.t - dt) * 30)) g.effect('ghost', f.x - f.facing * 22, f.y, '#0a0b14', .25, { fighter: f.id, alpha: .45, tint: '#0a0b14' });
    if (Math.floor(a.t / PAGE_EVERY) !== Math.floor((a.t - dt) / PAGE_EVERY)) {
      g.effect('lyric-page', f.x - f.facing * 10, f.y - 70 - g.random() * 70, '#f4efe6', 1.1, { dir: f.facing, n: Math.floor(g.random() * 9) });
    }
    if (a.hold < 0) {
      const o = foeAhead(g, f, ENCORE_CONTACT);
      if (o && Math.abs(o.y - f.y) < 112) a.hold = o.id;
    }
    const o = a.hold >= 0 ? g.fighterById(a.hold) : undefined;
    if (o && !a.liftAt && Math.abs(o.x - f.x) < ENCORE_CONTACT) a.liftAt = a.t;
    const edge = f.x <= X_MIN || f.x >= X_MAX;
    while (o && a.liftAt && a.shots < ENCORE_HITS && (edge || a.t >= a.liftAt + a.shots * ENCORE_GAP)) {
      const last = a.shots === ENCORE_HITS - 1;
      a.shots++;
      if (o.hp <= 0 || Math.abs(o.x - f.x) > ENCORE_REACH) continue;
      a.hit = new Set();
      if (hit(g, f, o, last ? parts.last : parts.blow, a)) {
        g.effect('encore-cut', o.x, o.y - 90, '#e8e6f2', .3, { dir: f.facing, radius: 44 + a.shots * 10, n: a.shots - 1 });
        if (last) g.effect('encore-shatter', o.x, FLOOR, '#fff6d8', .75);
      }
    }
    if (!edge) return;
    a.mode = ENCORE.gone;
    a.tossAt = a.t;
    g.effect('encore-exit', f.x, FLOOR, '#c9cfe0', .55, { dir: f.facing });
    // While she is gone, one last page drifts down in the middle of the empty stage.
    g.effect('lyric-page', W / 2, FLOOR - 300, '#f4efe6', ENCORE_GONE + .3, { dir: -f.facing, n: 4 });
    return;
  }
  if (mode === ENCORE.gone) {
    f.invuln = Math.max(f.invuln, .05);
    if (a.t < a.tossAt + ENCORE_GONE) return;
    // Round the world and in again from the other side, still running the same way.
    a.mode = ENCORE.back;
    a.tossAt = a.t;
    f.x = f.facing > 0 ? X_MIN : X_MAX;
    g.effect('encore-exit', f.x, FLOOR, '#c9cfe0', .4, { dir: -f.facing });
    return;
  }
  f.x += f.facing * ENCORE_RETURN * dt;
  if (Math.floor(a.t * 30) !== Math.floor((a.t - dt) * 30)) g.effect('ghost', f.x - f.facing * 22, f.y, f.data.color, .18, { fighter: f.id, alpha: .3 });
  if ((f.x - a.anchor) * f.facing >= 0) {
    f.x = clamp(a.anchor, X_MIN, X_MAX);
    a.t = s.duration;
  }
}
SCRIPTS['encore'] = Object.assign(SCRIPTS['encore'] ?? {}, {
  update: step_encore,
  noMelee: true,
  skipCount: true,
  noSuperFx: true,
  hideWhile: (a: Attack) => a.mode === ENCORE.gone,
});

/* ---- 须贺蕾叶 ---- */

/** 恶鬼退散 (band story 2): 「恶鬼～滚出去！福气～进门来！」 at the suit who keeps coming back for the
 *  Live House. The palm shove, and a fistful of beans thrown past it, setsubun-style. */
SCRIPTS['oni-out'] = Object.assign(SCRIPTS['oni-out'] ?? {}, {
  flash(g: FightGame, f: Fighter, a: Attack) {
    g.effect('slash', f.x + f.facing * 65, f.y - 83, f.data.color, .22, { dir: f.facing, radius: a.skill.range * .5 });
    g.effect('oni-beans', f.x + f.facing * 56, f.y - 116, '#e9c46a', .6, { dir: f.facing, hit: a.hit.size > 0 });
  },
});

/** 我背你！: the catch is light; the throw at the end of the run is the skill's own damage. */
const PIGGY_PICK = 8;
const PIGGY_RUN = 560;
const PIGGY_STUMBLE = .5;
/** 我背你！: the throw puts them down this far ahead of her, a little off the floor. */
const PIGGY_DROP_X = 44;
const PIGGY_DROP_Y = 30;
const piggyPicks = new WeakMap<Skill, Skill>();
function piggyPick(s: Skill): Skill {
  let p = piggyPicks.get(s);
  if (!p) {
    p = { ...s, damage: PIGGY_PICK, knock: 0, gain: 4, react: { kind: 'pin', stun: PIGGY_CARRY + .3, holdStill: true } };
    piggyPicks.set(s, p);
  }
  return p;
}
/** The rider: on her back, facing the way she runs, held up off the floor. */
function rideOn(f: Fighter, o: Fighter): void {
  o.x = clamp(f.x - f.facing * PIGGY_BACK_X, X_MIN, X_MAX);
  o.y = FLOOR - PIGGY_BACK_Y;
  o.vx = 0;
  o.vy = 0;
  o.knocked = 0;
  o.stun = Math.max(o.stun, .3);
  o.facing = f.facing;
}
/** 我背你！ (band story 1, 5 and 8): 「来，快到我背上来！我背你！」 — whoever looks hurt, scared or
 *  asleep goes on her back, wanted or not. The dash; a body it meets goes on her back and she runs
 *  with them, flailing, until a wall or PIGGY_CARRY, then puts them down hard. A guarded dash trips
 *  her up instead. a.mode walks PIGGY; a.tossAt is the pick-up. */
function step_piggyback(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  const mode = a.mode ?? PIGGY.dash;
  if (mode === PIGGY.dash) {
    if (a.t < s.start) return;
    f.x = clamp(f.x + f.facing * (s.speed ?? 820) * dt, X_MIN, X_MAX);
    const bucket = Math.floor(a.t * 30);
    if (bucket % 3 === 0 && bucket !== Math.floor((a.t - dt) * 30)) g.effect('ghost', f.x - f.facing * 18, f.y, f.data.color, .18, { fighter: f.id, alpha: .3 });
    const o = foeAhead(g, f, s.range);
    if (o && Math.abs(o.y - f.y) < 112 && !isInvulnerable(o)) {
      const before = g.totalHits[f.id];
      a.hit = new Set();
      hit(g, f, o, piggyPick(s), a);
      if (g.totalHits[f.id] > before) {
        a.mode = PIGGY.carry;
        a.hold = o.id;
        a.tossAt = a.t;
        o.attack = null;
        retainEscape(o);
        rideOn(f, o);
        // Band story 1: 「心、心脏……！？糟了，必须马上去医院！来，快到我背上来！」 — a siren on her head the
        // whole run, and their heart thumping out of their chest, faster and faster.
        g.text('必须马上去医院！', f.x, f.y - 236, '#ff6a6a', .9, 17);
        g.effect('piggy-siren', f.x, f.y - 196, '#ff3b3b', PIGGY_CARRY + .08, { follow: f.id, ox: 0, oy: -196 });
        g.effect('piggy-sweat', o.x, o.y - 150, '#8fd0ff', PIGGY_CARRY + .1, { follow: o.id, ox: 0, oy: -150 });
        g.effect('piggy-heart', o.x + f.facing * 10, o.y - 108, '#ff4f7a', PIGGY_CARRY + .1, { follow: o.id, ox: f.facing * 10, oy: -108, dir: f.facing });
        return;
      }
      if (a.hit.has(o.id)) {
        // Guarded: she runs into the arm and goes over.
        a.mode = PIGGY.blocked;
        a.t = s.duration;
        f.stun = Math.max(f.stun, PIGGY_STUMBLE);
        g.effect('dust', f.x, FLOOR, '#d8c8b0', .35, { radius: 26 });
        g.text('哎呀！', f.x, f.y - 205, '#ffb46a', .6, 16);
        return;
      }
    }
    if (a.t >= s.start + PIGGY_DASH || f.x <= X_MIN || f.x >= X_MAX) {
      a.mode = PIGGY.done;
      a.t = Math.max(a.t, s.duration - PIGGY_TAIL);
    }
    return;
  }
  if (mode !== PIGGY.carry) return;
  const o = g.fighterById(a.hold);
  if (!o || o.hp <= 0) {
    a.mode = PIGGY.done;
    a.hold = -1;
    a.t = Math.max(a.t, s.duration - PIGGY_TAIL);
    return;
  }
  f.x = clamp(f.x + f.facing * PIGGY_RUN * dt, X_MIN, X_MAX);
  rideOn(f, o);
  if (Math.floor(a.t * 10) !== Math.floor((a.t - dt) * 10)) g.effect('dust', f.x - f.facing * 16, FLOOR, '#d8c8b0', .3, { radius: 18 });
  const wall = f.x <= X_MIN || f.x >= X_MAX;
  if (!wall && a.t < a.tossAt + PIGGY_CARRY) return;
  o.x = clamp(f.x + f.facing * PIGGY_DROP_X, X_MIN, X_MAX);
  o.y = FLOOR - PIGGY_DROP_Y;
  a.hit = new Set();
  hit(g, f, o, s, a);
  g.effect('piggy-toss', o.x, FLOOR, '#ffd9a8', .45, { dir: f.facing, radius: 60 });
  a.mode = PIGGY.done;
  a.hold = -1;
  a.t = Math.max(a.t, s.duration - PIGGY_TAIL);
}
SCRIPTS['piggyback'] = Object.assign(SCRIPTS['piggyback'] ?? {}, { update: step_piggyback, customDash: true, noMelee: true });

/** 爱之拥抱: she holds them this close. */
const HUG_REACH = 44;
const hugParts = new WeakMap<Skill, { squeeze: Skill; last: Skill }>();
function hugOf(s: Skill): { squeeze: Skill; last: Skill } {
  let h = hugParts.get(s);
  if (!h) {
    h = {
      squeeze: { ...s, finale: undefined, knock: 0, react: { kind: 'pin', stun: .35, holdStill: true } },
      last: { ...s, ...s.finale, finale: undefined },
    };
    hugParts.set(s, h);
  }
  return h;
}
/** 爱之拥抱 (band story 8, 9, 10, 18): her hugs are the 120% kind her grandmother gives — 千樱梨
 *  「快、放开！」, 心玖「勒得我喘不过气了……力气真大！」. A lunge, the catch, then four squeezes on a
 *  fixed beat, each one tighter, the hearts over them bigger each time; the last lets go with them
 *  reeling. a.mode walks HUG; a.tossAt is the catch, a.liftAt the latest squeeze. */
function step_bear_hug(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  const mode = a.mode ?? HUG.lunge;
  if (mode === HUG.lunge) {
    if (a.t < s.start) return;
    const o = foeAhead(g, f, s.range);
    if (o && Math.abs(o.y - f.y) < 112 && !isInvulnerable(o)) {
      a.mode = HUG.held;
      a.hold = o.id;
      a.tossAt = a.t;
      f.x = clamp(o.x - f.facing * HUG_REACH, X_MIN, X_MAX);
      o.vx = 0;
      o.vy = 0;
      o.knocked = 0;
      o.attack = null;
      o.stun = Math.max(o.stun, .35);
      retainEscape(o);
      g.hitstop = Math.max(g.hitstop, .05);
      g.text('最喜欢你了！', f.x, f.y - 214, '#ffb48a', .9, 16);
      return;
    }
    f.x = clamp(f.x + f.facing * (s.speed ?? 520) * dt, X_MIN, X_MAX);
    if (a.t >= s.start + HUG_LUNGE || f.x <= X_MIN || f.x >= X_MAX) {
      a.mode = HUG.done;
      a.t = Math.max(a.t, s.duration - .25);
    }
    return;
  }
  if (mode !== HUG.held) return;
  const o = g.fighterById(a.hold);
  if (!o || o.hp <= 0) {
    a.mode = HUG.done;
    a.hold = -1;
    a.t = Math.max(a.t, s.duration - HUG_TAIL);
    return;
  }
  o.x = clamp(f.x + f.facing * HUG_REACH, X_MIN, X_MAX);
  o.y = FLOOR;
  o.vx = 0;
  o.vy = 0;
  o.knocked = 0;
  o.stun = Math.max(o.stun, .3);
  o.facing = (-f.facing) as 1 | -1;
  const parts = hugOf(s);
  const count = s.count ?? 4;
  while (a.shots < count && a.t >= a.tossAt + HUG_FIRST + a.shots * HUG_GAP) {
    const i = a.shots++;
    const last = i === count - 1;
    a.hit = new Set();
    hit(g, f, o, last ? parts.last : parts.squeeze, a);
    a.liftAt = a.t;
    const mx = (f.x + o.x) / 2;
    g.effect('hug-heart', mx, f.y - 150, '#ff6f9e', .5, { n: i, hit: last });
    g.effect('hug-squeeze', mx, f.y - 92, '#ffd0e0', .22, { n: i, radius: 40 + i * 6 });
    if (!last) continue;
    g.effect('hug-soul', o.x, o.y - 168, '#eef3ff', .9, { follow: o.id, ox: 0, oy: -168 });
    g.text('快、放开……！', o.x, o.y - 205, '#d8e0ff', .9, 15);
    a.mode = HUG.done;
    a.hold = -1;
    a.t = Math.max(a.t, s.duration - HUG_TAIL);
  }
}
SCRIPTS['bear-hug'] = Object.assign(SCRIPTS['bear-hug'] ?? {}, { update: step_bear_hug, noMelee: true, skipCount: true });

/** 我开动了！: what the bowl buys, and for how long. */
const MEAL_TIME = 6;
const MEAL_SPEED = 1.15;
const MEAL_ATK = 1.25;
/** 我开动了！: one cast in ten the rice cooker blows (家团最能炸的就是电饭锅). Looks only; she eats anyway. */
const MEAL_BOOM = .1;
/** The cooker stands this far behind her, on the floor. */
const MEAL_COOKER_X = 50;
/** 我开动了！ (band story 5, 7, 13): 「一日之计在于和 Family 一起吃早饭！」 — palms together, a heaped bowl of
 *  white rice, three big mouthfuls; 「美味加倍，也就是会比平时更有干劲」. a.shots is 1 once the bowl is up. */
function step_meal(g: FightGame, f: Fighter, a: Attack): void {
  if (a.shots) return;
  a.shots = 1;
  // The rice cooker pops up beside her first: 「叮♪」, lid up, steam — or, one time in ten, 嘭.
  const boom = g.random() < MEAL_BOOM;
  g.effect('meal-cooker', f.x - f.facing * MEAL_COOKER_X, FLOOR, '#f2efe8', a.skill.start + .25, { dir: f.facing, hit: boom });
  if (boom) {
    g.text('嘭！', f.x - f.facing * MEAL_COOKER_X, f.y - 120, '#ffb15a', .6, 20);
    g.effect('meal-soot', f.x + f.facing * 8, f.y - 150, '#2b2522', a.skill.duration + 1.2, { follow: f.id, ox: f.facing * 8, oy: -150, dir: f.facing });
  } else {
    g.text('叮♪', f.x - f.facing * MEAL_COOKER_X, f.y - 120, '#fff4c8', .55, 18);
  }
  // 「这是心玖来了以后的第一顿早饭，所以我大方地煮了五碗米！」 — the heap is taller than her head.
  g.effect('meal-bowl', f.x + f.facing * 22, f.y - 128, '#ffffff', a.skill.start + .12, {
    dir: f.facing, follow: f.id, ox: f.facing * 22, oy: -128, t0: MEAL_GRACE,
  });
}
function emit_meal(g: FightGame, f: Fighter): void {
  addMod(f, 'speed', MEAL_TIME, {
    v: MEAL_SPEED, atk: MEAL_ATK, tag: 'meal', pulseEvery: 3,
    pulse: (game, who) => game.effect('meal-steam', who.x - who.facing * 6, who.y - 150, '#fff1dc', .7, { follow: who.id, ox: -who.facing * 6, oy: -150 }),
    // The bowl over her head goes with the buff, even when something cuts it short.
    onExpire: (game, who) => { for (const e of game.effects) if (e.type === 'meal-timer' && e.follow === who.id) e.life = 0; },
  });
  g.effect('meal-done', f.x, f.y - 96, '#ffb15a', .5, { radius: 70 });
  g.text('美味加倍！', f.x, f.y - 222, '#ffb15a', .9, 16);
  // One grain stuck at the corner of her mouth, and a little bowl over her head that empties with the buff.
  g.effect('meal-grain', f.x + f.facing * 14, f.y - 142, '#fffdf6', 1.4, { follow: f.id, ox: f.facing * 14, oy: -142 });
  for (const e of g.effects) if (e.type === 'meal-timer' && e.follow === f.id) e.life = 0;
  g.effect('meal-timer', f.x, f.y - 206, '#ffb15a', MEAL_TIME, { follow: f.id, ox: 0, oy: -206 });
}
SCRIPTS['itadakimasu'] = Object.assign(SCRIPTS['itadakimasu'] ?? {}, { update: step_meal, emit: emit_meal, noMelee: true });

/** 上吧，My Family！: she holds them this close while the family comes in. */
const FAMILY_REACH = 56;
/** Every strike of every member, in order, then her own strum (the skill's finale). */
const FAMILY_STRIKES = FAMILY_MEMBERS.flatMap((m, n) => m.strikes.map(at => ({ at, n }))).sort((p, q) => p.at - q.at);
/** 上吧，My Family！ zone (nobody caught): lighter, blockable blows on the ground ahead of her. */
const ZONE_STRIKE = 18;
const ZONE_FINALE = 50;
const ZONE_GUARD = 10;
const ZONE_FINALE_GUARD = 20;
/** A body higher than this off the floor is clear of the zone. */
const ZONE_AIR = 120;
const familyParts = new WeakMap<Skill, { strike: Skill; last: Skill; zone: Skill; zoneLast: Skill }>();
function familyOf(s: Skill): { strike: Skill; last: Skill; zone: Skill; zoneLast: Skill } {
  let p = familyParts.get(s);
  if (!p) {
    const last: Skill = { ...s, ...s.finale, finale: undefined };
    // Zone blows are not grabs, so a guard catches them; each carries its own small guard chip.
    const zone: Skill = { ...s, type: 'heavy', finale: undefined, damage: ZONE_STRIKE, guardDmg: ZONE_GUARD, knock: 60, react: { kind: 'stand', stun: .35 } };
    p = {
      strike: { ...s, finale: undefined, knock: 0, react: { kind: 'pin', stun: .45, holdStill: true } },
      last,
      zone,
      zoneLast: { ...last, type: 'heavy', damage: ZONE_FINALE, guardDmg: ZONE_FINALE_GUARD, knock: 320 },
    };
    familyParts.set(s, p);
  }
  return p;
}
/** Every living foe on the ground near the zone point takes the blow. */
function familyZoneHit(g: FightGame, f: Fighter, a: Attack, x: number, skill: Skill): void {
  a.hit = new Set();
  for (const o of g.fighters) {
    if (!g.isEnemy(f, o) || o.hp <= 0 || o.echo) continue;
    if (Math.abs(o.x - x) > FAMILY_ZONE_R || o.y < FLOOR - ZONE_AIR) continue;
    hit(g, f, o, skill, a, f.x);
  }
}
/** 上吧，My Family！: the door of light stands this far behind her; the family come out of it. */
const FAMILY_DOOR_BACK = 84;
/** Spawn the four silhouettes on a point `x` (where they strike). The house lights go down and a door
 *  of warm light swings open behind her — their Home — and each of them comes out of it in turn. */
function familyCall(g: FightGame, f: Fighter, x: number): void {
  g.text('来，上吧，My Family！', f.x, f.y - 226, f.data.color, 1.5, 20);
  const door = clamp(f.x - f.facing * FAMILY_DOOR_BACK, X_MIN, X_MAX);
  g.effect('family-dim', W / 2, H / 2, '#0b0814', FAMILY_FINALE + FAMILY_TAIL + .15);
  g.effect('family-door', door, FLOOR, f.data.color, FAMILY_FINALE + .3, { dir: f.facing });
  FAMILY_MEMBERS.forEach((m, n) => {
    const t0 = m.strikes[0] - m.enter;
    g.effect('family-member', x, FLOOR, m.color, t0 + familyLife(m), { n, dir: f.facing, radius: Math.abs(x - door), t0 });
  });
}
/** 上吧，My Family！: each strike flashes the screen a little; the strum and the photo, a lot. */
const FAMILY_HIT_FLASH = .05;
const FAMILY_FINALE_FLASH = .16;
/** The strum, wherever it lands: the burst, the line-up behind her, and the family photo snapping round it. */
function familyFinale(g: FightGame, f: Fighter, x: number, y: number): void {
  g.effect('family-finale', x, y - 96, f.data.color, .6, { dir: f.facing, radius: 130 });
  g.effect('family-lineup', f.x, FLOOR, f.data.color, FAMILY_TAIL + .35, { dir: f.facing });
  g.effect('family-photo', f.x, FLOOR, '#ffffff', FAMILY_TAIL + .35, { dir: f.facing });
  g.flash = Math.max(g.flash, FAMILY_FINALE_FLASH);
}
/** 上吧，My Family！ (band story 1, 9, 14, 18, 20: 「来，上吧，My Family！」): she grabs them and turns
 *  to shout, and the family come in behind her one at a time as glowing silhouettes in their own
 *  colours — 千樱梨 leaps in with the sticks, 蓬咲 peeks out from behind her and swings the bass,
 *  宁月 drops the keys from above, 心玖 cuts straight through — and 蕾叶's own strum ends it.
 *  The four silhouettes are one effect each, all spawned at the catch with their entrance delayed
 *  (t0), so they never need a clock of their own. A lunge that catches nobody still calls them: they
 *  pound a patch of ground ahead of where she stopped (lighter and blockable), so a missed super still
 *  leaves a space nobody wants to walk into. a.mode walks FAMILY; a.tossAt is the catch (or the stop),
 *  a.liftAt the strum, a.anchor the zone point. */
function step_family(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  const mode = a.mode ?? FAMILY.lunge;
  if (mode === FAMILY.lunge) {
    if (a.t < s.start) return;
    const o = foeAhead(g, f, s.range);
    if (o && Math.abs(o.y - f.y) < 170 && !isInvulnerable(o)) {
      a.mode = FAMILY.held;
      a.hold = o.id;
      a.tossAt = a.t;
      f.x = clamp(o.x - f.facing * FAMILY_REACH, X_MIN, X_MAX);
      o.x = clamp(f.x + f.facing * FAMILY_REACH, X_MIN, X_MAX);
      o.attack = null;
      retainEscape(o, true);
      g.hitstop = Math.max(g.hitstop, .06);
      g.effect('grab', o.x, o.y - 80, f.data.color, .25, { radius: 48 });
      familyCall(g, f, o.x);
      return;
    }
    f.x = clamp(f.x + f.facing * (s.speed ?? 520) * dt, X_MIN, X_MAX);
    if (a.t >= s.start + FAMILY_LUNGE || f.x <= X_MIN || f.x >= X_MAX) {
      // Nobody caught: the family still come, and pound the ground ahead of where she stopped.
      a.mode = FAMILY.zone;
      a.tossAt = a.t;
      a.anchor = clamp(f.x + f.facing * FAMILY_ZONE_AHEAD, X_MIN, X_MAX);
      familyCall(g, f, a.anchor);
      g.effect('family-zone', a.anchor, FLOOR, f.data.color, FAMILY_FINALE + .1, { radius: FAMILY_ZONE_R });
    }
    return;
  }
  if (mode === FAMILY.zone) {
    const parts = familyOf(s);
    while (a.shots < FAMILY_STRIKES.length && a.t >= a.tossAt + FAMILY_STRIKES[a.shots].at) {
      const { n } = FAMILY_STRIKES[a.shots++];
      familyZoneHit(g, f, a, a.anchor, parts.zone);
      g.effect('family-hit', a.anchor, FLOOR - 92, FAMILY_MEMBERS[n].color, .6, { n, dir: f.facing, radius: 52 });
      g.flash = Math.max(g.flash, FAMILY_HIT_FLASH);
    }
    if (a.shots < FAMILY_STRIKES.length || a.t < a.tossAt + FAMILY_FINALE) return;
    a.shots++;
    familyZoneHit(g, f, a, a.anchor, parts.zoneLast);
    a.mode = FAMILY.done;
    a.liftAt = a.t;
    familyFinale(g, f, a.anchor, FLOOR);
    g.shake = Math.max(g.shake, 10);
    a.t = Math.max(a.t, s.duration - FAMILY_TAIL);
    return;
  }
  if (mode !== FAMILY.held) return;
  const o = g.fighterById(a.hold);
  if (!o || o.hp <= 0) {
    a.mode = FAMILY.whiff;
    a.hold = -1;
    a.t = Math.max(a.t, s.duration - .3);
    return;
  }
  o.x = clamp(f.x + f.facing * FAMILY_REACH, X_MIN, X_MAX);
  o.y = FLOOR;
  o.vx = 0;
  o.vy = 0;
  o.knocked = 0;
  o.stun = Math.max(o.stun, .3);
  o.facing = (-f.facing) as 1 | -1;
  const parts = familyOf(s);
  while (a.shots < FAMILY_STRIKES.length && a.t >= a.tossAt + FAMILY_STRIKES[a.shots].at) {
    const { n } = FAMILY_STRIKES[a.shots++];
    a.hit = new Set();
    hit(g, f, o, parts.strike, a);
    g.effect('family-hit', o.x, o.y - 92, FAMILY_MEMBERS[n].color, .6, { n, dir: f.facing, radius: 52 });
    g.flash = Math.max(g.flash, FAMILY_HIT_FLASH);
  }
  if (a.shots < FAMILY_STRIKES.length || a.t < a.tossAt + FAMILY_FINALE) return;
  a.shots++;
  a.hit = new Set();
  hit(g, f, o, parts.last, a);
  a.mode = FAMILY.done;
  a.liftAt = a.t;
  a.hold = -1;
  familyFinale(g, f, o.x, o.y);
  g.shake = Math.max(g.shake, 12);
  a.t = Math.max(a.t, s.duration - FAMILY_TAIL);
}
SCRIPTS['my-family'] = Object.assign(SCRIPTS['my-family'] ?? {}, { update: step_family, noMelee: true, skipCount: true });

/* ---- 马桥心玖 ---- */

/* Her visual language is 表 / 里 — the polite surface (pastel, soft, sparkling) and what is under it (ink,
   cold, sharp). The moves are plain on purpose; the turn of the face is carried by fx: the smile's glow
   splits along the cut, the stamp lands like an official seal, the manga gloom lines drop when she is
   caught out, and in the super a life-size crayon playhouse is drawn round them and taken apart. */

/** 好啦好啦: she says it once a round, on the first jab that lands. Display only. */
const haiSaid = new WeakSet<Fighter>();
SCRIPTS['hai-hai'] = Object.assign(SCRIPTS['hai-hai'] ?? {}, {
  flash(g: FightGame, f: Fighter, a: Attack) {
    g.effect('slash', f.x + f.facing * 65, f.y - 83, f.data.color, .22, { dir: f.facing, radius: a.skill.range * .5 });
    if (a.hit.size && !haiSaid.has(f)) {
      haiSaid.add(f);
      g.text('好啦好啦。', f.x, f.y - 200, f.data.color, .8, 16);
    }
  },
});

/** 先敲门！ (视角 2: 「都说了进门先敲门啊！」): the push kick, and two small knocks where it lands. */
SCRIPTS['knock-knock'] = Object.assign(SCRIPTS['knock-knock'] ?? {}, {
  flash(g: FightGame, f: Fighter, a: Attack) {
    g.effect('slash', f.x + f.facing * 65, f.y - 70, f.data.color, .22, { dir: f.facing, radius: a.skill.range * .5 });
    if (a.hit.size) g.effect('knock-knock', f.x + f.facing * a.skill.range * .78, f.y - 96, '#ffffff', .42, { dir: f.facing });
  },
});

/** The thought bubble rides this high over her feet, the smile's glow this high (round her head). */
const MIKU_BUBBLE_Y = 240;
const MIKU_HEAD_Y = 150;
/** Every effect of hers that follows her, cut short at once (the smile ends the moment she turns). */
function dropFx(g: FightGame, f: Fighter, type: string): void {
  for (const e of g.effects) if (e.type === type && e.follow === f.id) e.life = 0;
}
function mikuBubble(g: FightGame, f: Fighter, n: number, life: number): void {
  g.effect('miku-bubble', f.x, f.y - MIKU_BUBBLE_Y, f.data.color, life, { follow: f.id, ox: 0, oy: -MIKU_BUBBLE_Y, n, dir: f.facing });
}

/** 表面烤得很漂亮: the pat chips this much guard; a guarded pat leaves her standing there this long. */
const PUFF_PAT_GUARD = 5;
const PUFF_BLOCKED = .35;
/** a.burst flags: the smile is up; she has vanished; she has landed. */
const PUFF_SMILE = 1;
const PUFF_GONE = 2;
const PUFF_LANDED = 4;
const puffParts = new WeakMap<Skill, { pat: Skill; cut: Skill }>();
function puffOf(s: Skill): { pat: Skill; cut: Skill } {
  let p = puffParts.get(s);
  if (!p) {
    p = {
      pat: { ...s, finale: undefined, guardDmg: PUFF_PAT_GUARD, knock: 30, react: { kind: 'stand', stun: .3 } },
      cut: { ...s, ...s.finale, finale: undefined },
    };
    puffParts.set(s, p);
  }
  return p;
}
/** 表面烤得很漂亮 (视角 2: 「表面明明烤出了很漂亮的颜色，切开一看才发现里面还是生的」): the smile she shows
 *  everyone, then what is underneath. She leans in with the polite smile in a shoujo-manga glow, comes
 *  apart into pastel sparkles and is suddenly right in front of them, still smiling, and pats them with the
 *  back of her hand; if the pat lands clean, a beat later the glow is cut in two along with them — the top
 *  half slides away, a cold glint crosses her eye. A guarded pat and she takes the hand back — no cut.
 *  a.mode walks PUFF; a.anchor is where she lands, a.tossAt the pat, a.liftAt the cut. */
function step_puff(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  const mode = a.mode ?? PUFF.glide;
  if (!(a.burst & PUFF_SMILE)) {
    a.burst |= PUFF_SMILE;
    g.effect('puff-smile', f.x, f.y - MIKU_HEAD_Y, '#e9f8ff', s.start + PUFF_BLINK + PUFF_ARRIVE + PUFF_BEAT + .1, { follow: f.id, ox: 0, oy: -MIKU_HEAD_Y, dir: f.facing });
  }
  if (a.t < s.start) return;
  if (mode === PUFF.glide) {
    if (!(a.burst & PUFF_GONE)) {
      // She comes apart into sparkles; where she will be is decided now.
      a.burst |= PUFF_GONE;
      const o = foeAhead(g, f, PUFF_REACH);
      const near = o && Math.abs(o.y - f.y) < 112 ? o : undefined;
      a.anchor = clamp(near ? near.x - f.facing * PUFF_STOP : f.x + f.facing * PUFF_HOP, X_MIN, X_MAX);
      if (near && (a.anchor - f.x) * f.facing < 0) a.anchor = f.x;
      g.effect('puff-poof', f.x, f.y - 92, '#e9f8ff', .35, { dir: f.facing });
    }
    if (a.t < s.start + PUFF_BLINK) return;
    if (!(a.burst & PUFF_LANDED)) {
      a.burst |= PUFF_LANDED;
      f.x = a.anchor;
      g.effect('puff-poof', f.x, f.y - 92, '#e9f8ff', .4, { dir: f.facing, heavy: true });
    }
    if (a.t < s.start + PUFF_BLINK + PUFF_ARRIVE) return;
    const o = foeAhead(g, f, s.range);
    if (o && Math.abs(o.y - f.y) < 112 && !isInvulnerable(o)) {
      const before = g.totalHits[f.id];
      a.hit = new Set();
      hit(g, f, o, puffOf(s).pat, a);
      if (g.totalHits[f.id] > before) {
        a.mode = PUFF.beat;
        a.hold = o.id;
        a.tossAt = a.t;
        g.effect('puff-pat', o.x - f.facing * 16, o.y - 120, '#ffffff', .32, { dir: f.facing });
        return;
      }
      if (a.hit.has(o.id)) {
        // Guarded: the smile stays, the hand comes back, and nothing follows.
        a.mode = PUFF.done;
        a.t = s.duration;
        f.stun = Math.max(f.stun, PUFF_BLOCKED);
        return;
      }
    }
    a.mode = PUFF.done;
    a.t = Math.max(a.t, s.duration - PUFF_TAIL);
    return;
  }
  if (mode !== PUFF.beat || a.liftAt > 0 || a.t < a.tossAt + PUFF_BEAT) return;
  a.liftAt = a.t;
  const o = g.fighterById(a.hold);
  a.hit = new Set();
  if (o && o.hp > 0 && Math.abs(o.x - f.x) < s.range + 40) hit(g, f, o, puffOf(s).cut, a);
  // The turn: the glow splits, the eye goes cold, the cut runs through them, the inner voice.
  dropFx(g, f, 'puff-smile');
  g.effect('puff-split', f.x, f.y - MIKU_HEAD_Y, '#e9f8ff', .55, { dir: f.facing });
  g.effect('cold-glint', f.x + f.facing * MIKU_EYE.x, f.y - MIKU_EYE.y, '#e8fbff', .34, { follow: f.id, ox: f.facing * MIKU_EYE.x, oy: -MIKU_EYE.y, dir: f.facing });
  const cx = o ? o.x - f.facing * 6 : f.x + f.facing * 80;
  g.effect('puff-cut', cx, f.y - 118, '#ffffff', .5, { dir: f.facing, radius: 84, hit: a.hit.size > 0 });
  mikuBubble(g, f, 0, .9);
  g.hitstop = Math.max(g.hitstop, .05);
  a.hold = -1;
  a.t = Math.max(a.t, s.duration - PUFF_CUT - PUFF_TAIL);
}
SCRIPTS['puff-cut'] = Object.assign(SCRIPTS['puff-cut'] ?? {}, {
  update: step_puff, customDash: true, noMelee: true, poise: true,
  // Out of sight between the two sparkle bursts.
  hideWhile: (a: Attack) => (a.mode ?? PUFF.glide) === PUFF.glide && a.t >= a.skill.start && a.t < a.skill.start + PUFF_BLINK,
});

/** 珍稀动物认证: the tag itself is the skill's curse (data); the chop brings a seal down on them like an
 *  official certificate — red 珍稀 the first time, gold 神兽 once it has been upgraded. */
SCRIPTS['rare-tag'] = Object.assign(SCRIPTS['rare-tag'] ?? {}, {
  flash(g: FightGame, f: Fighter, a: Attack) {
    g.effect('tag-chop', f.x + f.facing * 62, f.y - 108, f.data.color, .26, { dir: f.facing, radius: 54 });
    for (const id of a.hit) {
      const o = g.fighterById(id);
      if (!o) continue;
      const beast = o.mods.some(m => m.kind === 'incoming' && m.mark === 'beast' && m.left > 0 && m.from === f.id);
      g.effect('rare-stamp', o.x, o.y - 104, beast ? '#e8b64a' : '#d8343a', .6, { follow: o.id, ox: 0, oy: -104, n: beast ? 1 : 0, dir: f.facing });
    }
  },
});

/** 才没有在撒谎: the two blows of the counter, and how long she is untouchable after she steps in.
 *  a.burst: EAR_HELD once the ear-touch is locked, EAR_FAR on the tap. */
const EAR_PALM_DMG = 60;
const EAR_KNEE_DMG = 64;
/** Freeze on each counter hit, longer on the knee, so the two blows read apart from a normal swing. */
const EAR_PALM_STOP = .08;
const EAR_KNEE_STOP = .12;
const EAR_STEP = 62;
const EAR_INVULN = .25;
const EAR_HELD = 1;
const EAR_FAR = 2;
/** Recovery left after the fourth palm, so a tap does not stand through the counter's clock. */
const EAR_PUSH_TAIL = .22;
const earParts = new WeakMap<Skill, { palm: Skill; knee: Skill }>();
function earOf(s: Skill): { palm: Skill; knee: Skill } {
  let p = earParts.get(s);
  if (!p) {
    p = {
      palm: { ...s, damage: EAR_PALM_DMG, knock: 40, hitstop: EAR_PALM_STOP, react: { kind: 'stand', stun: .35 } },
      knee: { ...s, damage: EAR_KNEE_DMG, knock: 300, hitstop: EAR_KNEE_STOP, react: { kind: 'knockdown', vy: -240, knocked: .8 } },
    };
    earParts.set(s, p);
  }
  return p;
}
function earGlint(g: FightGame, f: Fighter, life: number): void {
  g.effect('earlobe-glint', f.x + f.facing * EAR_GLINT.x, f.y - EAR_GLINT.y, '#ffffff', life, {
    follow: f.id, ox: f.facing * EAR_GLINT.x, oy: -EAR_GLINT.y, dir: f.facing,
  });
}
/** The tap reaches forty percent past the ear-touch palm. The skill keeps the shorter range. */
function earReach(s: Skill, far: boolean): number {
  return far ? Math.round(s.range * 1.4) : s.range;
}
/** Leave the ear-touch. far is the tap. Closing start drops the one-hit endure: the palms are the move. */
function beginPalm(a: Attack, s: Skill, far: boolean): void {
  a.mode = EAR.palm;
  a.tossAt = a.t;
  a.shots = 0;
  a.hit = new Set();
  if (far) a.burst |= EAR_FAR;
  if (a.t < s.start) a.skill = { ...s, start: a.t };
}
function stepPalms(g: FightGame, f: Fighter, a: Attack, s: Skill): void {
  const far = (a.burst & EAR_FAR) !== 0;
  const range = earReach(s, far);
  while (a.shots < EAR_PALM_HITS && a.t >= a.tossAt + a.shots * EAR_PALM_GAP) {
    const last = a.shots === EAR_PALM_HITS - 1;
    const prev = a.skill;
    a.skill = {
      ...s, range, finale: undefined, count: undefined,
      knock: last ? s.knock : 0,
      react: last ? s.react : { kind: 'stand', stun: .2 },
    };
    a.hit = new Set();
    applyMelee(g, f, a);
    a.skill = prev;
    const i = a.shots;
    g.effect('palm-burst', f.x + f.facing * (58 + i * 22), f.y - (128 - i * 8), f.data.color, .32, {
      dir: f.facing, radius: (far ? 34 : 28) + (last ? 6 : 0), hit: a.hit.size > 0, n: i,
    });
    a.shots++;
  }
  if (a.shots >= EAR_PALM_HITS && a.t < s.duration - EAR_PUSH_TAIL) a.t = s.duration - EAR_PUSH_TAIL;
}
/** 才没有在撒谎 (萌百: 撒谎的时候会下意识摸耳垂; 第 20 话「你刚才在摸耳垂哦～？」): a tap is four palms,
 *  farther than the old push. Holding past EAR_DECIDE locks the ear-touch: a melee swing in the window
 *  is the counter (palm then knee, each with its own hitstop). The hold lasts until s.start and then
 *  the short palms are forced — it does not wait any longer. ponytail: CPU never holds a key, so it
 *  always takes the tap. a.mode walks EAR; a.tossAt is the catch, or the first palm. */
function step_earlobe(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  if (!a.emitted) {
    a.emitted = true;
    g.text(s.name, f.x, f.y - 190, f.data.color, .65, 17);
  }
  if ((a.mode ?? EAR.act) === EAR.act) {
    if (!(a.burst & EAR_HELD)) {
      if (!attackHeld(g, f)) beginPalm(a, s, true);
      else if (a.t >= EAR_DECIDE) {
        a.burst |= EAR_HELD;
        const left = Math.max(.05, s.start - a.t);
        earGlint(g, f, left);
        g.effect('innocent-aura', f.x, f.y - MIKU_HEAD_Y, '#ffe3f1', left + .05, { follow: f.id, ox: 0, oy: -MIKU_HEAD_Y, dir: f.facing });
      }
    }
    if ((a.mode ?? EAR.act) === EAR.act) {
      if (a.t < s.start) return;
      beginPalm(a, s, false);
    }
  }
  if (a.mode === EAR.palm) {
    stepPalms(g, f, a, s);
    return;
  }
  const o = g.fighterById(a.hold);
  const parts = earOf(s);
  const strike = (skill: Skill, type: string, y: number, r: number) => {
    a.hit = new Set();
    if (o && o.hp > 0 && Math.abs(o.x - f.x) < s.range + 30) hit(g, f, o, skill, a);
    g.effect(type, f.x + f.facing * 70, f.y - y, f.data.color, .36, { dir: f.facing, radius: r, hit: a.hit.size > 0 });
  };
  if (a.shots === 0 && a.t >= a.tossAt + EAR_PALM) { a.shots = 1; strike(parts.palm, 'palm-burst', 124, 46); }
  if (a.shots === 1 && a.t >= a.tossAt + EAR_KNEE) { a.shots = 2; strike(parts.knee, 'knee-star', 76, 34); g.shake = Math.max(g.shake, 6); }
}
function counter_earlobe(g: FightGame, f: Fighter, attacker: Fighter, a: Attack): void | false {
  const s = a.skill;
  // A tap is already the palms. Refuse so this swing lands, and leave the act so the next one does too.
  if (!(a.burst & EAR_HELD) && !attackHeld(g, f)) {
    beginPalm(a, s, true);
    return false;
  }
  a.mode = EAR.caught;
  a.hold = attacker.id;
  a.shots = 0;
  a.t = Math.max(a.t, s.duration - EAR_TAIL);
  a.tossAt = a.t;
  dropFx(g, f, 'earlobe-glint');
  dropFx(g, f, 'innocent-aura');
  f.facing = (Math.sign(attacker.x - f.x) || f.facing) as 1 | -1;
  f.x = clamp(attacker.x - f.facing * EAR_STEP, X_MIN, X_MAX);
  f.vx = 0;
  f.invuln = Math.max(f.invuln, EAR_INVULN);
  g.text('哈啊？！', f.x, f.y - 218, '#bff4ff', .75, 24);
  g.effect('caught-shock', f.x, FLOOR, f.data.color, .45, { follow: f.id, ox: 0, oy: FLOOR - f.y, dir: f.facing });
  g.hitstop = Math.max(g.hitstop, .06);
}
SCRIPTS['earlobe'] = Object.assign(SCRIPTS['earlobe'] ?? {}, {
  update: step_earlobe, counter: counter_earlobe, noMelee: true, skipCount: true,
});

/** 过家家到此为止: each late slash, and how long the cut holds them where they stand. */
const PLAY_SLASH_DMG = 28;
const PLAY_HOLD = 1.8;
/** a.burst flags on the goodbye: the second thought is out. */
const PLAY_THOUGHT_OUT = 1;
/** Where the house stood (their x at the cut): the goodbye knocks them away, the scraps come back here. */
const playHouseX = new WeakMap<Attack, number>();
/** Where the crayon figures' chests are, for the slash that tears each. */
const PLAY_FIGURE_CHEST = 62;
const playParts = new WeakMap<Skill, { cut: Skill; slash: Skill; last: Skill }>();
function playOf(s: Skill): { cut: Skill; slash: Skill; last: Skill } {
  let p = playParts.get(s);
  if (!p) {
    p = {
      cut: { ...s, finale: undefined, knock: 0, react: { kind: 'pin', stun: PLAY_HOLD, holdStill: true } },
      slash: { ...s, finale: undefined, damage: PLAY_SLASH_DMG, knock: 0, react: { kind: 'pin', stun: 1, holdStill: true } },
      last: { ...s, ...s.finale, finale: undefined },
    };
    playParts.set(s, p);
  }
  return p;
}
/** 过家家到此为止 (第 15 话): 「一直以来，多谢大家照顾了♪」 — the bow; then one cut that runs straight through them
 *  and out the other side, and she stops there with her back to them, head bowed. Behind her the stage goes
 *  grey and a crayon playhouse draws itself round them, life size: a crooked house, and the four of them
 *  holding hands with them in the middle — the family she was playing at. The late slashes tear the figures
 *  out one by one; at 「再见」 the house splits down the middle, the two halves fall over like stage flats and
 *  blow away as scraps, and they go down. If they are still standing, a few scraps drift back and she
 *  touches her earlobe — the goodbye was the lie (第 19 话). A dash that meets nobody still bows, stops and
 *  says goodbye, for nothing. a.mode walks PLAY; a.tossAt is the cut, a.anchor where it started, a.liftAt
 *  the goodbye. The house is one effect on its own clock from the cut (mikuFx.ts reads the same schedule). */
function step_playhouse(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  const mode = a.mode ?? PLAY.bow;
  if (mode === PLAY.bow) {
    if (!a.emitted) {
      a.emitted = true;
      // The polite smile one last time: the same glow as 表面烤得很漂亮, and a note over the bow.
      g.effect('puff-smile', f.x, f.y - MIKU_HEAD_Y + 26, '#e9f8ff', s.start + .05, { follow: f.id, ox: f.facing * 16, oy: -MIKU_HEAD_Y + 26, dir: f.facing });
      g.effect('bow-note', f.x, f.y - 196, f.data.color, s.start, { follow: f.id, ox: 0, oy: -196 });
      g.text('一直以来，多谢大家照顾了♪', f.x, f.y - 228, f.data.color, 1, 15);
    }
    f.vx = 0;
    if (a.t >= s.start) a.mode = PLAY.dash;
    return;
  }
  if (mode === PLAY.dash) {
    f.x = clamp(f.x + f.facing * (s.speed ?? 900) * dt, X_MIN, X_MAX);
    const bucket = Math.floor(a.t * 30);
    if (bucket % 3 === 0 && bucket !== Math.floor((a.t - dt) * 30)) g.effect('ghost', f.x - f.facing * 18, f.y, f.data.color, .2, { fighter: f.id, alpha: .3 });
    const o = foeAhead(g, f, s.range);
    if (o && Math.abs(o.y - f.y) < 170 && !isInvulnerable(o)) {
      const before = g.totalHits[f.id];
      a.hit = new Set();
      hit(g, f, o, playOf(s).cut, a);
      if (g.totalHits[f.id] > before) {
        a.mode = PLAY.away;
        a.hold = o.id;
        a.tossAt = a.t;
        a.anchor = f.x;
        o.attack = null;
        retainEscape(o, true);
        g.hitstop = Math.max(g.hitstop, .1);
        g.flash = Math.max(g.flash, .1);
        g.effect('play-cut', o.x + f.facing * 40, o.y - 104, '#ffffff', .6, { dir: f.facing, radius: 150 });
        g.effect('play-cold', W / 2, H / 2, '#9fb8d8', PLAY_BYE + PLAY_EAR_AT + PLAY_EAR_HOLD + .25);
        g.effect('playhouse', o.x, FLOOR, '#fffaf0', PLAY_BYE + 1.25, { dir: f.facing });
        g.effect('play-lights', o.x, FLOOR, '#ffe7b0', PLAY_BYE + .12, { dir: f.facing });
        playHouseX.set(a, o.x);
        return;
      }
    }
    if (a.t >= s.start + PLAY_DASH || f.x <= X_MIN || f.x >= X_MAX) {
      a.mode = PLAY.away;
      a.hold = -1;
      a.tossAt = a.t;
      a.anchor = f.x;
    }
    return;
  }
  const o = a.hold >= 0 ? g.fighterById(a.hold) : undefined;
  const standing = !!o && o.hp > 0;
  f.vx = 0;
  if (mode === PLAY.away) {
    const lt = a.t - a.tossAt;
    if (o && lt < PLAY_THROUGH) {
      // The cut carries her through them and out past the wall; then she stops and stays.
      const pass = clamp(o.x + f.facing * PLAY_PASS, X_MIN, X_MAX);
      const k = Math.min(1, lt / PLAY_THROUGH);
      f.x = a.anchor + (pass - a.anchor) * (1 - (1 - k) * (1 - k));
    }
    if (o && standing) {
      o.vx = 0;
      o.vy = 0;
      o.knocked = 0;
      o.stun = Math.max(o.stun, .3);
      const parts = playOf(s);
      while (a.shots < PLAY_SLASHES.length && lt >= PLAY_SLASHES[a.shots]) {
        const fig = PLAY_FIGURES.find(m => m.tear === a.shots);
        a.hit = new Set();
        hit(g, f, o, parts.slash, a);
        if (fig) g.effect('play-slash', o.x + f.facing * fig.x, FLOOR - PLAY_FIGURE_CHEST, '#ffffff', .4, { n: a.shots, dir: f.facing, radius: 46 });
        a.shots++;
      }
    }
    if (lt < PLAY_BYE) return;
    a.mode = PLAY.bye;
    a.liftAt = a.t;
    mikuBubble(g, f, 3, .9);
    if (o && standing) {
      a.hit = new Set();
      hit(g, f, o, playOf(s).last, a);
      g.effect('play-slash', o.x, FLOOR - 118, '#ffffff', .38, { n: 3, dir: f.facing, radius: 150, heavy: true });
      g.shake = Math.max(g.shake, 12);
    }
    // The curtain call: wherever the house stood, the curtains close on it — and she is outside them.
    // Spawned after the slash so the curtain closes over it.
    if (o) g.effect('play-curtain', playHouseX.get(a) ?? o.x, FLOOR, '#b3122e', PLAY_CURTAIN.gone, { dir: f.facing });
    return;
  }
  if (mode !== PLAY.bye) return;
  const bt = a.t - a.liftAt;
  if (bt >= PLAY_THOUGHT && !(a.burst & PLAY_THOUGHT_OUT)) {
    a.burst |= PLAY_THOUGHT_OUT;
    mikuBubble(g, f, 2, PLAY_EAR_AT + PLAY_EAR_HOLD - PLAY_THOUGHT);
  }
  if (bt < PLAY_EAR_AT) return;
  if (o && standing) {
    // They are still standing: a few scraps drift back together, and her finger goes to her earlobe.
    a.mode = PLAY.ear;
    earGlint(g, f, PLAY_EAR_HOLD);
    g.effect('playhouse-mend', playHouseX.get(a) ?? o.x, FLOOR, '#fffaf0', PLAY_EAR_HOLD + .35, { dir: f.facing });
    a.t = Math.max(a.t, s.duration - PLAY_EAR_HOLD);
  } else {
    a.t = s.duration;
  }
}
SCRIPTS['playhouse'] = Object.assign(SCRIPTS['playhouse'] ?? {}, { update: step_playhouse, noMelee: true, skipCount: true, noSuperFx: true });

/* ---- 梅里千樱梨 ---- */

/* 出风头: everything she does wants the whole room looking at her — the name she makes you say one syllable
   at a time, the cymbal on her entrance and the cheers she takes, the 部下 trotting behind her, the tantrum
   that goes off like a cherry bomb, and the league she calls in from anywhere. The look is in chieriFx.ts. */

/** 第一个！ (视角 4: 春哥和秋姐总是第一; 第 5 话「第一个字母绝对不让！」): the round's first clean hit is hers. */
const FIRST_GAIN = 10;
const firstSaid = new WeakMap<FightGame, number>();
function chieriFirst(g: FightGame, f: Fighter): void {
  if (g.firstHitBy !== f.id || firstSaid.get(g) === g.round) return;
  firstSaid.set(g, g.round);
  gainEnergy(f, FIRST_GAIN);
  g.effect('chieri-first', f.x, f.y - 222, '#ffd34d', 1.1, { follow: f.id, ox: 0, oy: -222 });
}

/** 千·樱·梨！: one syllable a landed jab, 千 → 樱 → 梨; a pause longer than this starts the name over. */
const NAME_RESET = 1.2;
const nameChain = new WeakMap<Fighter, { i: number; at: number }>();
SCRIPTS['chieri-name'] = Object.assign(SCRIPTS['chieri-name'] ?? {}, {
  flash(g: FightGame, f: Fighter, a: Attack) {
    g.effect('slash', f.x + f.facing * 65, f.y - 83, f.data.color, .22, { dir: f.facing, radius: a.skill.range * .5 });
    if (!a.hit.size) return;
    const last = nameChain.get(f);
    const i = last && g.age - last.at < NAME_RESET ? (last.i + 1) % 3 : 0;
    nameChain.set(f, { i, at: g.age });
    const o = g.fighterById([...a.hit][0]);
    g.effect('chieri-syllable', o ? o.x : f.x + f.facing * 80, f.y - 178, f.data.color, .7, { n: i, dir: f.facing });
    chieriFirst(g, f);
  },
});

/** 惊叹号 (萌百题头: 「什么……！！」): the heavy lands a giant「！！」 and the voice rolls on past it. */
SCRIPTS['chieri-bang'] = Object.assign(SCRIPTS['chieri-bang'] ?? {}, {
  flash(g: FightGame, f: Fighter, a: Attack) {
    g.effect('slash', f.x + f.facing * 65, f.y - 70, f.data.color, .22, { dir: f.facing, radius: a.skill.range * .5 });
    if (!a.hit.size) return;
    g.effect('chieri-bang', f.x + f.facing * a.skill.range * .8, f.y - 120, f.data.color, .5, { dir: f.facing });
    chieriFirst(g, f);
  },
});

/** 独占欢呼: every pulse turns what was taken since the last into notes flying from them into her light. */
const CHEER_PULSE = 5;
function cheerPulse(g: FightGame, who: Fighter): void {
  const m = who.mods.find(x => x.kind === 'cheer' && x.left > 0);
  const thief = m && cheerThief.get(m);
  if (!m || !thief || (m.acc ?? 0) < 1) return;
  const n = Math.min(5, Math.ceil((m.acc ?? 0) / 3));
  m.acc = 0;
  g.effect('cheer-steal', who.x, who.y - 120, thief.data.color, .6, { tx: thief.x - who.x, ty: (thief.y - 150) - (who.y - 120), n });
}
const entranceTo = new WeakMap<Attack, number>();
/** 千樱梨登场 (第 2 话: 「锵——！！千樱梨联盟头号人物·梅里千樱梨登场！！」「舞台灯光千樱梨要一个人独占！」;
 *  第 10 话: 「沐浴在最热烈欢呼中的必须是千樱梨！」): a crouch, a high leap onto the nearest foe ahead, and
 *  the landing — a quake both ways on the floor, a cymbal over her head, and a spotlight that follows her.
 *  For ENTRANCE_CHEER seconds every foe's energy gain is hers (fighter.ts gainEnergy, the 'cheer' mod);
 *  nothing they do to her ends it. a.mode walks ENTRANCE; a.anchor is the take-off, a.tossAt the leap,
 *  a.liftAt the landing. */
function step_entrance(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  const mode = a.mode ?? ENTRANCE.crouch;
  if (mode === ENTRANCE.crouch) {
    f.vx = 0;
    if (a.t < s.start) return;
    const o = foeAhead(g, f, ENTRANCE_REACH);
    entranceTo.set(a, clamp(o ? o.x : f.x + f.facing * ENTRANCE_HOP, X_MIN, X_MAX));
    a.anchor = f.x;
    a.tossAt = a.t;
    a.mode = ENTRANCE.air;
    f.vy = -ENTRANCE_VY;
    g.effect('entrance-dust', f.x, FLOOR, f.data.color, .45, { dir: f.facing });
    return;
  }
  if (mode === ENTRANCE.air) {
    const lt = a.t - a.tossAt;
    const flight = 2 * ENTRANCE_VY / GRAVITY;
    const to = entranceTo.get(a) ?? f.x;
    f.x = a.anchor + (to - a.anchor) * Math.min(1, lt / flight);
    f.vx = 0;
    // Hold the clock while she is still up there, so a long hitstop cannot end the move in the air.
    if (a.t > s.duration - ENTRANCE_TAIL) a.t = s.duration - ENTRANCE_TAIL;
    if (lt < flight * .5 || f.y < FLOOR - .5) return;
    a.mode = ENTRANCE.land;
    a.liftAt = a.t;
    a.hit = new Set();
    g.shake = Math.max(g.shake, 7);
    const quake = g.effect('entrance-quake', f.x, FLOOR, f.data.color, .5, { radius: s.range });
    g.effect('entrance-cymbal', f.x, f.y - 212, '#ffd34d', .75, { follow: f.id, ox: 0, oy: -212, dir: f.facing });
    g.effect('chieri-spot', f.x, FLOOR, '#ffe4f1', ENTRANCE_CHEER, { follow: f.id, ox: 0, oy: 0 });
    // One pass: the quake only reaches a body on the floor in range; the cheers go to every living foe.
    for (const o of g.fighters) {
      if (!g.isEnemy(f, o) || o.hp <= 0 || o.echo) continue;
      if (Math.abs(o.x - f.x) < s.range && o.y >= FLOOR - 30) hit(g, f, o, s, a);
      addMod(o, 'cheer', ENTRANCE_CHEER, { thief: f, acc: 0, pulseEvery: CHEER_PULSE, pulse: cheerPulse });
    }
    quake.hit = a.hit.size > 0;
    if (a.hit.size) chieriFirst(g, f);
  }
}
SCRIPTS['chieri-entrance'] = Object.assign(SCRIPTS['chieri-entrance'] ?? {}, {
  update: step_entrance, customDash: true, noMelee: true, poise: true,
});

/** 千樱梨收编令: the grab is plain data (its status is 跟班); this is the handshake and the flag. */
SCRIPTS['chieri-recruit'] = Object.assign(SCRIPTS['chieri-recruit'] ?? {}, {
  flash(g: FightGame, f: Fighter, a: Attack) {
    g.effect('recruit-shake', f.x + f.facing * 58, f.y - 104, f.data.color, .45, { dir: f.facing, hit: a.hit.size > 0 });
    for (const id of a.hit) {
      const o = g.fighterById(id);
      if (!o || !isRecruit(o, f.id)) continue;
      const m = o.mods.find(x => x.kind === 'follow' && x.left > 0);
      g.effect('recruit-join', o.x, o.y - 196, f.data.color, .8, { follow: o.id, ox: 0, oy: -196, n: m?.v ?? 4 });
    }
    if (a.hit.size) chieriFirst(g, f);
  },
});

/** 千樱梨樱桃炸弹: a.shots counts the stacks; the fuse effect reads them live off this map. */
const CHERRY_FUSED = 1;
const CHERRY_BOOMED = 2;
const CHERRY_EAGER = 4;
const cherryFuse = new WeakMap<Attack, Effect>();
/** The half-damage mod for this cast. Held onto so a long press does not search the mod list every step. */
const cherryArmour = new WeakMap<Attack, Mod>();
/** Seconds held past the fuse so far; and the eager-to-go-off graphic while she holds. */
const cherryHeld = new WeakMap<Attack, number>();
const cherryEager = new WeakMap<Attack, Effect>();
/** The blast at each stack, built once per skill. Four objects, shared by every cast. */
const cherryBlasts = new WeakMap<Skill, Skill[]>();
function cherryBlast(s: Skill, n: number): Skill {
  let list = cherryBlasts.get(s);
  if (!list) cherryBlasts.set(s, list = []);
  let b = list[n];
  if (!b) {
    const top = s.finale?.damage ?? s.damage * 2;
    b = n >= CHERRY_MAX
      ? { ...s, ...s.finale, finale: undefined, noBlock: true }
      : { ...s, finale: undefined, noBlock: true, damage: Math.round(s.damage + (top - s.damage) * n / CHERRY_MAX), knock: (s.knock ?? 0) + n * 30 };
    list[n] = b;
  }
  return b;
}
/** 千樱梨樱桃炸弹 (樱桃炸弹; her name's 樱 is Cherry and her twin buns are the pair): when nobody looks at
 *  her she goes off. Through the fuse (the skill's start) she stamps and shakes, poised, taking half damage;
 *  her body flushes cherry red from the feet up and the buns swell into two cherries on one burning stem.
 *  Every clean hit that costs her health adds a stack (至多 CHERRY_MAX) and the cherries swell again. Then
 *  she blows up round herself: the radius and the damage grow with the stacks, and at full stacks it knocks
 *  them down. 「千樱梨绝不答应！！」 */
function step_cherry(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  if (!(a.burst & CHERRY_FUSED)) {
    a.burst |= CHERRY_FUSED;
    a.shots = 0;
    cherryArmour.set(a, addMod(f, 'dmgTaken', s.start + .02, {
      tag: 'cherry', v: .5,
      hurt: (game, who, _attacker, blocked) => {
        if (blocked || who.attack !== a || a.t >= s.start || a.shots >= CHERRY_MAX) return;
        a.shots++;
        game.effect('cherry-swell', who.x, who.y, '#ff3b5c', .35, { follow: who.id, ox: 0, oy: 0, dir: who.facing, n: a.shots });
      },
    }));
    cherryFuse.set(a, g.effect('cherry-fuse', f.x, f.y, '#ff3b5c', s.start + .04, { follow: f.id, ox: 0, oy: 0, dir: f.facing, n: 0 }));
  }
  f.vx = 0;
  const fuse = cherryFuse.get(a);
  if (fuse) fuse.n = a.shots;
  if (a.t < s.start || (a.burst & CHERRY_BOOMED)) return;
  // 长按: the cherries are ripe but she holds on — the clock stays pinned under the start (the fuse cell, the
  // half damage and the stacks all carry on) until the key comes up or CHERRY_HOLD_MAX since the cast.
  const held = cherryHeld.get(a) ?? 0;
  if (attackHeld(g, f) && s.start + held < CHERRY_HOLD_MAX) {
    const step = a.t - (s.start - 1e-4);
    cherryHeld.set(a, held + step);
    a.t = s.start - 1e-4;
    const armour = cherryArmour.get(a);
    if (armour) armour.left = Math.max(armour.left, .05);
    // Keep the cherries up on their own clock: still counting, never running out, and marked as held.
    if (fuse) { fuse.life = .05; fuse.max = s.start + held + step + .05; fuse.heavy = true; }
    if (!(a.burst & CHERRY_EAGER)) {
      a.burst |= CHERRY_EAGER;
      cherryEager.set(a, g.effect('cherry-eager', f.x, f.y, '#ff3b5c', CHERRY_HOLD_MAX - s.start + .1, { follow: f.id, ox: 0, oy: 0, dir: f.facing, n: a.shots }));
    }
    const eager = cherryEager.get(a);
    if (eager) eager.n = a.shots;
    return;
  }
  a.burst |= CHERRY_BOOMED;
  // Held all the way to the cap: one bonus stack for the patience, still never past CHERRY_MAX (1→2, 3→3).
  if (s.start + held >= CHERRY_HOLD_MAX - 1e-3) {
    a.shots = Math.min(CHERRY_MAX, a.shots + 1);
    g.effect('cherry-swell', f.x, f.y, '#ff3b5c', .35, { follow: f.id, ox: 0, oy: 0, dir: f.facing, n: a.shots });
  }
  a.liftAt = Math.max(a.t, s.start);
  a.t = a.liftAt;
  const eager = cherryEager.get(a);
  if (eager) eager.life = 0;
  if (fuse) fuse.life = 0;
  clearMod(f, 'dmgTaken', 'cherry');
  const n = Math.min(a.shots, CHERRY_MAX);
  const r = CHERRY_R0 + n * CHERRY_R_STEP;
  // A guard does not stop it: she goes off round herself, front and back alike.
  const blast = cherryBlast(s, n);
  const cy = f.y - 90;
  a.hit = new Set();
  for (const o of g.fighters) {
    if (!g.isEnemy(f, o) || o.hp <= 0 || o.echo) continue;
    const dx = o.x - f.x, dy = (o.y - 90) - cy;
    if (dx * dx + dy * dy < r * r) hit(g, f, o, blast, a);
  }
  g.shake = Math.max(g.shake, 8 + n * 3);
  g.flash = Math.max(g.flash, .05 + n * .02);
  g.hitstop = Math.max(g.hitstop, .04 + n * .015);
  g.effect('cherry-boom', f.x, cy, '#ff3b5c', .9, { radius: r, n, dir: f.facing });
  g.effect('cherry-shout', f.x, f.y - 236, f.data.color, .9, { n });
  g.effect('cherry-smoke', f.x + f.facing * CHIERI_BUN.x, f.y - CHIERI_BUN.y, '#cfc6d6', .8, { follow: f.id, ox: f.facing * CHIERI_BUN.x, oy: -CHIERI_BUN.y });
  if (a.hit.size) chieriFirst(g, f);
  // The settle after the blast is the same length however long she held.
  a.t = Math.max(a.t, s.duration - CHERRY_TAIL);
}
SCRIPTS['cherry-bomb'] = Object.assign(SCRIPTS['cherry-bomb'] ?? {}, {
  update: step_cherry, noMelee: true, poise: true,
});

/** 千樱梨联盟集合: the chance a dodging or invulnerable foe slips the call. */
const ASSEMBLE_SLIP = .5;
/** 千樱梨联盟集合: a 部下 takes this much more from the whole super. */
const ASSEMBLE_RECRUIT_MUL = 1.15;
/** a.burst: the call is out; the hauled body was a 部下 when the call connected. */
const ASSEMBLE_CALLED = 1;
const ASSEMBLE_RECRUITED = 2;
/** The board and the crowd read the same n: beats landed so far, or -1 for a call nobody answered. */
const leagueBoard = new WeakMap<Attack, Effect[]>();
function setBoard(a: Attack, n: number): void { for (const e of leagueBoard.get(a) ?? []) e.n = n; }
/** Drum and cymbal, plain and at the 部下 rate. Built once per skill so a super does not allocate on the hits. */
const assembleParts = new WeakMap<Skill, { beat: Skill; last: Skill; beatR: Skill; lastR: Skill }>();
function assembleOf(s: Skill): { beat: Skill; last: Skill; beatR: Skill; lastR: Skill } {
  let p = assembleParts.get(s);
  if (!p) {
    const beat: Skill = { ...s, finale: undefined, count: undefined, knock: 0, react: { kind: 'pin', stun: .5, holdStill: true } };
    const last: Skill = { ...s, ...s.finale, finale: undefined, count: undefined };
    const up = (skill: Skill): Skill => ({ ...skill, damage: Math.round(skill.damage * ASSEMBLE_RECRUIT_MUL) });
    p = { beat, last, beatR: up(beat), lastR: up(last) };
    assembleParts.set(s, p);
  }
  return p;
}
/** 千樱梨联盟集合 (第 20 话家规: 「千樱梨联盟一旦发出集结令，无论何时何地都必须全员到齐！」; 第 3 话「总有一天
 *  要召集一亿个部下」; 第 19 话「大家准备！跟上千樱梨的节奏！」): hands round her mouth, the call sweeps the
 *  screen and the nearest foe is hauled in from wherever they are. A foe who is invulnerable or mid-dodge
 *  is not — unless they are her 部下 (跟班 now, or the badge), who must come. Five drum heads, a breath,
 *  the cymbal. Along the bottom a crowd of penlights rises and the board over the stage counts the league
 *  from 3 to 100,000,000; a call nobody answers leaves it at 3 and the crowd falls over — cardboard.
 *  a.mode walks ASSEMBLE; a.tossAt starts each phase, a.anchor is where they were hauled from. */
function step_assemble(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  const mode = a.mode ?? ASSEMBLE.call;
  f.vx = 0;
  if (mode === ASSEMBLE.call) {
    if (!(a.burst & ASSEMBLE_CALLED)) {
      a.burst |= ASSEMBLE_CALLED;
      g.effect('assemble-call', f.x + f.facing * 30, f.y - 140, f.data.color, s.start + .35, { follow: f.id, ox: f.facing * 30, oy: -140, dir: f.facing });
      g.text('千樱梨联盟，集合——！！', f.x, f.y - 232, f.data.color, 1, 18);
      leagueBoard.set(a, [
        g.effect('league-crowd', W / 2, H, f.data.color, s.duration + .5, { n: 0 }),
        // The board rides over her head, in the world: wherever the screen is cropped or the HUD sits, it is
        // as visible as she is.
        g.effect('league-count', f.x, f.y - LEAGUE_BOARD_Y, f.data.color, s.duration + .7, { n: 0, follow: f.id, ox: 0, oy: -LEAGUE_BOARD_Y }),
      ]);
    }
    if (a.t < s.start) return;
    const o = g.nearestEnemyTo(f, f.x);
    const recruit = !!o && isRecruit(o, f.id);
    // Dodge and timed invuln have a chance to slip, except for a 部下.
    // The rate is fixed here: a badge that runs out between drum hits does not change the rest of the super.
    if (recruit) a.burst |= ASSEMBLE_RECRUITED;
    if (!o || o.attack?.skill.invuln === 'cast' || (!recruit && (isInvulnerable(o) || o.dodge > 0) && g.random() < ASSEMBLE_SLIP)) {
      a.mode = ASSEMBLE.whiff;
      a.tossAt = a.t;
      setBoard(a, -1);
      return;
    }
    o.invuln = 0;
    o.dodge = 0;
    a.mode = ASSEMBLE.pull;
    a.hold = o.id;
    a.tossAt = a.t;
    a.anchor = o.x;
    a.shots = 0;
    o.attack = null;
    o.blocking = false;
    o.dodge = 0;
    o.vx = 0;
    o.stun = Math.max(o.stun, 1);
    retainEscape(o, true);
    g.effect('assemble-rope', f.x, f.y - 120, f.data.color, ASSEMBLE_PULL + .12, { tx: o.x - f.x, ty: (o.y - 110) - (f.y - 120), dir: f.facing });
    return;
  }
  if (mode === ASSEMBLE.whiff) {
    if (a.t - a.tossAt >= ASSEMBLE_WHIFF) a.t = s.duration;
    return;
  }
  const o = g.fighterById(a.hold);
  if (!o || o.hp <= 0) {
    if (mode !== ASSEMBLE.done) { a.mode = ASSEMBLE.done; a.t = Math.max(a.t, s.duration - ASSEMBLE_TAIL); }
    return;
  }
  const spot = clamp(f.x + f.facing * ASSEMBLE_STOP, X_MIN, X_MAX);
  const lt = a.t - a.tossAt;
  if (mode === ASSEMBLE.pull) {
    const k = Math.min(1, lt / ASSEMBLE_PULL);
    o.x = a.anchor + (spot - a.anchor) * (1 - (1 - k) * (1 - k));
    o.vx = 0;
    o.stun = Math.max(o.stun, .5);
    if (k < 1) return;
    a.mode = ASSEMBLE.drum;
    a.tossAt = a.t;
    o.facing = (-f.facing) as 1 | -1;
    return;
  }
  if (mode !== ASSEMBLE.drum) return;
  const parts = assembleOf(s);
  const beat = a.burst & ASSEMBLE_RECRUITED ? parts.beatR : parts.beat;
  const beats = s.count ?? 5;
  o.x = spot;
  o.vx = 0;
  while (a.shots < beats && lt >= a.shots * ASSEMBLE_BEAT) {
    a.hit = new Set();
    hit(g, f, o, beat, a);
    g.effect('chieri-drumhead', o.x - f.facing * 6, o.y - 104, f.data.color, .42, { n: a.shots, dir: f.facing, hit: a.hit.size > 0 });
    g.shake = Math.max(g.shake, 4);
    a.shots++;
    setBoard(a, a.shots);
    if (a.shots === 1) chieriFirst(g, f);
  }
  if (lt < beats * ASSEMBLE_BEAT + ASSEMBLE_FINALE) return;
  a.hit = new Set();
  hit(g, f, o, a.burst & ASSEMBLE_RECRUITED ? parts.lastR : parts.last, a);
  g.effect('assemble-cymbal', o.x, o.y - 120, '#ffd34d', .8, { dir: f.facing });
  g.shake = Math.max(g.shake, 12);
  g.flash = Math.max(g.flash, .12);
  g.hitstop = Math.max(g.hitstop, .08);
  setBoard(a, beats + 1);
  a.mode = ASSEMBLE.done;
  a.t = Math.max(a.t, s.duration - ASSEMBLE_TAIL);
}
SCRIPTS['chieri-assemble'] = Object.assign(SCRIPTS['chieri-assemble'] ?? {}, {
  update: step_assemble, noMelee: true, skipCount: true, noSuperFx: true,
  placesHold: [ASSEMBLE.pull, ASSEMBLE.drum],
});

/* ---- 矢仓蓬咲 ---- */

/* 脑子里是番长，身体是底层人类. Her gauge is her heart (CharacterData.heart): a foe near her, a foe facing her and
   every hit make it race; being alone calms it. It beats on its own clock (HEART_GAP by tier), and from 失控 up it
   puts dread on whoever walks at her — she is terrified, they read it as killing intent. When it tops out it bursts.
   The look (the heart on her chest, the rings, ゴゴゴ, the halftone) is in yomogiFx.ts. */

/** The burst at a given damage: round her chest, no guard, a knockdown. Rare enough to build per burst. */
function heartBlastOf(damage: number, r: number): Skill {
  return {
    key: '', name: '心脏炸开', type: 'heavy', super: false, damage, range: r, start: 0, duration: 0, cd: 0, fx: 'yomogi-burst',
    brief: '', detail: '', knock: 360, noBlock: true, noSparks: true, react: { kind: 'knockdown', vy: -280, knocked: .8 },
  };
}

/** 「心脏快要炸开了」: the heart goes off round her chest. Every foe in `r` takes it; then the rate falls to the
 *  spec's reset and rests there. The burst shakes her free of a hit she was still reeling from — 惊人的爆发力. */
export function heartBurst(g: FightGame, f: Fighter, damage: number, r: number): void {
  const spec = f.data.heart;
  const cy = f.y - YOMOGI_CHEST.y;
  const src = { hit: new Set<number>() };
  const blast = heartBlastOf(Math.round(damage), r);
  for (const o of g.fighters) {
    if (!g.isEnemy(f, o) || o.hp <= 0 || o.echo) continue;
    const dx = o.x - f.x, dy = (o.y - 90) - cy;
    if (dx * dx + dy * dy < r * r) hit(g, f, o, blast, src);
  }
  f.gauge = spec?.reset ?? 0;
  f.heartRest = spec?.rest ?? 0;
  f.heartPhase = 0;
  f.heartBeats++;
  if (!f.attack) f.stun = 0;
  addMod(f, 'poise', .3);
  g.shake = Math.max(g.shake, 9);
  g.flash = Math.max(g.flash, .06);
  g.hitstop = Math.max(g.hitstop, .05);
  g.effect('yomogi-burst', f.x + f.facing * YOMOGI_CHEST.x, cy, '#ff5a78', .8, { radius: r, dir: f.facing, hit: src.hit.size > 0 });
}

/** One beat: a low ring along the floor from 紧张 up; from 失控 up, every other beat a drop of cold sweat on each foe
 *  close enough to feel it. */
function heartBeat(g: FightGame, f: Fighter, tier: number, spec: HeartSpec): void {
  if (tier >= 1) g.effect('yomogi-thump', f.x, FLOOR, '#448888', .55, { n: tier });
  if (tier < 2 || f.heartBeats % 2) return;
  for (const o of g.fighters) {
    if (!g.isEnemy(f, o) || o.hp <= 0 || o.echo || Math.abs(o.x - f.x) > spec.dread) continue;
    g.effect('yomogi-sweat', o.x, o.y - 172, '#bfe8ff', .5, { follow: o.id, ox: o.facing * 14, oy: -172, n: tier });
  }
}

/** 心跳计, every step of a fighter that has a heart (game.ts stepFighter). */
export function stepHeart(g: FightGame, f: Fighter, dt: number): void {
  if (f.shadowRig > 0) tendRig(g, f, dt);
  const spec = f.data.heart;
  if (!spec || f.hp <= 0 || f.echo) return;
  const max = f.data.gauge?.max ?? 100;
  let near = false, gaze = false, crowd = false;
  for (const o of g.fighters) {
    if (!g.isEnemy(f, o) || o.hp <= 0 || o.echo) continue;
    const d = Math.abs(o.x - f.x);
    if (d < spec.near) near = true;
    if (d < spec.gaze && Math.sign(f.x - o.x) === o.facing) gaze = true;
    if (d < spec.calm) crowd = true;
  }
  const holds = !!f.attack && !!SCRIPTS[f.attack.skill.fx]?.holdsHeart;
  if (f.heartRest > 0) {
    f.heartRest = Math.max(0, f.heartRest - dt);
    f.gauge = Math.min(f.gauge, spec.reset);
  } else if (!holds) {
    const rate = (near ? spec.nearRate : 0) + (gaze ? spec.gazeRate : 0) - (crowd ? 0 : spec.calmRate);
    if (rate > 0) gainGauge(f, rate * dt);
    else f.gauge = Math.max(0, f.gauge + rate * dt);
  }
  const tier = heartTier(f.gauge);
  f.heartPhase += dt / HEART_GAP[tier];
  if (f.heartPhase >= 1) {
    f.heartPhase -= Math.floor(f.heartPhase);
    f.heartBeats++;
    heartBeat(g, f, tier, spec);
  }
  // A knocked-down body waits until it is up; a move that spends the heart keeps it.
  if (!holds && f.gauge >= max - 1e-6 && f.knocked <= 0) heartBurst(g, f, spec.burstDamage, spec.burstR);
}

/** 帝王引擎式误会: from 失控 up, a foe walking toward her inside the spec's dread walks at dreadMul. game.ts folds it
 *  into the stick. 1 for everyone else. */
export function dreadMul(g: FightGame, f: Fighter, move: number, hosts: readonly Fighter[] = g.fighters): number {
  if (!move) return 1;
  let mul = 1;
  for (const o of hosts) {
    const spec = o.data.heart;
    if (!spec || !g.isEnemy(f, o) || o.hp <= 0 || o.gauge < HEART_TIERS[1]) continue;
    const dx = o.x - f.x;
    if (Math.abs(dx) < spec.dread && Math.sign(dx) === Math.sign(move)) mul = Math.min(mul, spec.dreadMul);
  }
  return mul;
}

/** True when this instant sits on a heartbeat (within ON_BEAT of the pump either side). 拳化为掌 pays for it. */
const ON_BEAT = .08;
export function heartOnBeat(f: Fighter): boolean {
  const gap = HEART_GAP[heartTier(f.gauge)];
  const t = f.heartPhase * gap;
  return t < ON_BEAT || gap - t < ON_BEAT;
}

/** 请不要看我: hands over her face; cold sweat flies off whoever she hits. */
SCRIPTS['yomogi-shy'] = Object.assign(SCRIPTS['yomogi-shy'] ?? {}, {
  flash(g: FightGame, f: Fighter, a: Attack) {
    g.effect('slash', f.x + f.facing * 60, f.y - 100, f.data.color, .2, { dir: f.facing, radius: a.skill.range * .5 });
    for (const id of a.hit) {
      const o = g.fighterById(id);
      if (o) g.effect('yomogi-shy', o.x - f.facing * 8, o.y - 132, '#9fe3e0', .5, { dir: f.facing });
    }
  },
});

/** 怪叫: each tier past 平静 reaches this much further; the scream itself adds to the heart. */
const SHRIEK_REACH = .1;
const SHRIEK_HEART = 6;
const shriekReach = new WeakMap<Skill, Skill[]>();
SCRIPTS['yomogi-shriek'] = Object.assign(SCRIPTS['yomogi-shriek'] ?? {}, {
  emit(g: FightGame, f: Fighter, a: Attack) {
    const s = a.skill;
    const tier = heartTier(f.gauge);
    let list = shriekReach.get(s);
    if (!list) shriekReach.set(s, list = []);
    const wide = list[tier] ??= tier ? { ...s, range: Math.round(s.range * (1 + SHRIEK_REACH * tier)) } : s;
    a.skill = wide;
    applyMelee(g, f, a);
    a.skill = s;
    gainGauge(f, SHRIEK_HEART);
    g.effect('yomogi-shriek', f.x + f.facing * 30, f.y - 150, '#c9fff4', .5, { dir: f.facing, radius: wide.range, n: tier, hit: a.hit.size > 0, follow: f.id, ox: f.facing * 30, oy: -150 });
  },
});

/** 躲到你身后: the heart the slip costs her, the damage per tier past 平静, and what the punch keeps if they turn first. */
const HIDE_HEART = 15;
const HIDE_TIER_MUL = .1;
const HIDE_SPOTTED = .6;
const HIDE_SPOT = 1;
const HIDE_GO = 2;
const hidePunches = new WeakMap<Skill, Skill[]>();
function hidePunch(s: Skill, tier: number, spotted: boolean): Skill {
  let list = hidePunches.get(s);
  if (!list) hidePunches.set(s, list = []);
  const k = tier * 2 + (spotted ? 1 : 0);
  return list[k] ??= { ...s, damage: Math.round(s.damage * (1 + HIDE_TIER_MUL * tier) * (spotted ? HIDE_SPOTTED : 1)) };
}
/** 躲到你身后 (第 3、11、17、20 话: always behind somebody — 宁月「大半个身子都露出来了哦」): hunched, she slips through
 *  the foe ahead (invulnerable, the dash's own invuln) and crouches at their back, which costs her heart. If they
 *  have not turned round within HIDE_WAIT her own heartbeat scares her into a backhand; if they turn first she is
 *  caught and swings at once, lighter. Nobody ahead: a short scuttle, the crouch, a swing at the air.
 *  a.mode walks HIDE; a.hold is the foe (-1: nobody), a.anchor where she set off, a.tossAt starts each phase, a.liftAt is
 *  the punch. All of it lives on the Attack, so a lockstep resync (which rebuilds the Attack) loses nothing. */
function step_hide(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  const mode = a.mode ?? HIDE.sneak;
  f.vx = 0;
  const end = s.duration - HIDE_PUNCH - HIDE_TAIL;
  if (mode === HIDE.sneak) {
    if (a.t < s.start) return;
    if (!(a.burst & HIDE_GO)) {
      a.burst |= HIDE_GO;
      const o = foeAhead(g, f, HIDE_REACH);
      a.hold = o && Math.abs(o.y - f.y) < 112 ? o.id : -1;
      a.anchor = f.x;
      a.tossAt = a.t;
    }
    // The spot behind them follows them while she slips through (nobody: a short hop ahead).
    const foe = g.fighterById(a.hold);
    const to = clamp(foe ? foe.x + f.facing * HIDE_GAP : a.anchor + f.facing * HIDE_HOP, X_MIN, X_MAX);
    const k = Math.min(1, (a.t - a.tossAt) / HIDE_TRAVEL);
    f.x = a.anchor + (to - a.anchor) * (1 - (1 - k) * (1 - k));
    // One ghost per 1/10 s bucket: a bucket stays true for several 1/120 s steps, so stamp only when it changes.
    const bucket = Math.floor(a.t * 30);
    if (bucket % 3 === 0 && bucket !== Math.floor((a.t - dt) * 30)) g.effect('ghost', f.x - f.facing * 16, f.y, f.data.color, .16, { fighter: f.id, alpha: .25 });
    if (k < 1) return;
    const o = foe;
    if (o) f.facing = (Math.sign(o.x - f.x) || -f.facing) as 1 | -1;
    a.mode = HIDE.hide;
    a.tossAt = a.t;
    gainGauge(f, HIDE_HEART);
    g.effect('yomogi-hide', f.x, f.y - 200, '#e8fffb', HIDE_WAIT + .05, { follow: f.id, ox: 0, oy: -200, dir: f.facing });
    return;
  }
  if (mode === HIDE.hide) {
    if (a.t > end - 1e-3) a.t = end - 1e-3;
    const o = g.fighterById(a.hold);
    const turned = !!o && o.hp > 0 && Math.sign(f.x - o.x) === o.facing;
    if (!turned && a.t - a.tossAt < HIDE_WAIT && !!o && o.hp > 0 && Math.abs(o.x - f.x) < s.range + 60) return;
    if (turned) a.burst |= HIDE_SPOT;
    a.mode = HIDE.punch;
    a.liftAt = a.t = end;
    a.hit = new Set();
    const punch = hidePunch(s, heartTier(f.gauge), turned);
    if (o && o.hp > 0 && Math.abs(o.x - f.x) < s.range && (o.x - f.x) * f.facing >= -20 && Math.abs(o.y - f.y) < 112) hit(g, f, o, punch, a);
    g.effect('yomogi-reflex', f.x + f.facing * 64, f.y - 112, '#ffffff', .4, { dir: f.facing, hit: a.hit.size > 0, heavy: turned });
    g.hitstop = Math.max(g.hitstop, a.hit.size ? .05 : 0);
    return;
  }
}
SCRIPTS['yomogi-hide'] = Object.assign(SCRIPTS['yomogi-hide'] ?? {}, {
  // No foe ahead: she still scuttles, crouches and swings — the hide phase finds nobody and swings at once.
  update: step_hide, customDash: true, noMelee: true,
});

/** 拳化为掌: the beat bonus, and the four strikes (slap / fist, off / on the beat), built once per skill. */
const PALM_BEAT_MUL = 1.3;
const palmParts = new WeakMap<Skill, Skill[]>();
function palmOf(s: Skill, fist: boolean, beat: boolean): Skill {
  let list = palmParts.get(s);
  if (!list) palmParts.set(s, list = []);
  const k = (fist ? 2 : 0) + (beat ? 1 : 0);
  if (!list[k]) {
    const base: Skill = fist ? { ...s, ...s.finale, finale: undefined } : { ...s, finale: undefined };
    list[k] = beat ? { ...base, damage: Math.round(base.damage * PALM_BEAT_MUL) } : base;
  }
  return list[k];
}
/** 拳化为掌 (第 11 话; 视角 3「拳头张开便化为掌！！」): the fist is drawn back; at the active frame a key still held keeps
 *  it a fist (the heavy strike, a long shove), a tap opens it into a slap that leaves them reeling and wears a red
 *  handprint. Landed on the pump of her heart, either one hits harder. a.mode is PALM_FIST for the fist. */
SCRIPTS['yomogi-palm'] = Object.assign(SCRIPTS['yomogi-palm'] ?? {}, {
  update(g: FightGame, f: Fighter, a: Attack) {
    const s = a.skill;
    if (a.emitted || a.t < s.start) return;
    a.emitted = true;
    const fist = attackHeld(g, f);
    const beat = heartOnBeat(f);
    a.mode = fist ? PALM_FIST : 0;
    a.skill = palmOf(s, fist, beat);
    applyMelee(g, f, a);
    a.skill = s;
    g.text(s.name, f.x, f.y - 190, f.data.color, .65, 17);
    // At cheek height: the slap lands on the face, the fist in the chest.
    g.effect('yomogi-palm', f.x + f.facing * 74, f.y - (fist ? 118 : 140), '#7ff0dd', .36, { dir: f.facing, heavy: fist, hit: a.hit.size > 0, n: beat ? 1 : 0 });
    if (beat) g.effect('yomogi-thump', f.x, FLOOR, '#ff5a78', .5, { n: 3 });
    if (!a.hit.size) return;
    g.flash = Math.max(g.flash, .04);
    g.effect('yomogi-tone', W / 2, H / 2, '#ffffff', .14, { n: beat ? 1 : 0 });
    for (const id of a.hit) {
      const o = g.fighterById(id);
      if (!o) continue;
      if (fist) { g.shake = Math.max(g.shake, 7); continue; }
      g.effect('yomogi-handprint', o.x, o.y - 160, '#ff3b4f', 3, { follow: o.id, ox: o.facing * 10, oy: -160, dir: o.facing, heavy: beat });
      g.effect('yomogi-dizzy', o.x, o.y - 198, '#ffe27a', s.react?.stun ?? .7, { follow: o.id, ox: 0, oy: -198, n: beat ? 1 : 0 });
    }
  },
  noMelee: true,
});

/** 人体感应雷达: how fast the heart climbs while she is curled up; what sets it off early. */
const RADAR_HEART = 60;
const RADAR_ARMED = 1;
/** Her own radar ring, if it is still up. Found by owner, not kept on the side, so a resync cannot lose it. */
function radarRingOf(g: FightGame, f: Fighter): Effect | undefined {
  for (const e of g.effects) if (e.type === 'yomogi-radar' && e.fighter === f.id) return e;
  return undefined;
}
/** 人体感应雷达 (第 1 话): curled up on the floor, poised, her heart racing. Anyone who comes inside the skill's range or
 *  lands a hit — or the heart simply topping out — sets it off early: the heart bursts round her, harder the faster it
 *  was beating (damage → finale.damage), and falls back. Nobody within RADAR_WAIT: she gets up, heart still high.
 *  a.mode walks RADAR; a.liftAt is the burst; a.anchor is her hp when she curled up. */
function step_radar(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  const mode = a.mode ?? RADAR.crouch;
  f.vx = 0;
  if (mode !== RADAR.crouch) return;
  if (!(a.burst & RADAR_ARMED)) {
    a.burst |= RADAR_ARMED;
    a.anchor = f.hp;
    g.effect('yomogi-radar', f.x, FLOOR, '#448888', RADAR_WAIT + .1, { follow: f.id, ox: 0, oy: 0, radius: s.range, fighter: f.id });
  }
  gainGauge(f, RADAR_HEART * dt);
  const max = f.data.gauge?.max ?? 100;
  let near = false;
  for (const o of g.fighters) {
    if (!g.isEnemy(f, o) || o.hp <= 0 || o.echo) continue;
    if (Math.abs(o.x - f.x) < s.range && Math.abs(o.y - f.y) < 140) { near = true; break; }
  }
  const struck = f.hp < a.anchor;
  if (near || struck || f.gauge >= max - 1e-6) {
    const k = clamp(f.gauge / max, 0, 1);
    const top = s.finale?.damage ?? s.damage * 2;
    const ring = radarRingOf(g, f);
    if (ring) ring.life = 0;
    heartBurst(g, f, s.damage + (top - s.damage) * k, s.range);
    a.mode = RADAR.burst;
    a.liftAt = a.t;
    a.t = Math.max(a.t, s.duration - RADAR_TAIL - RADAR_BURST);
    a.liftAt = a.t;
    return;
  }
  if (a.t >= RADAR_WAIT) {
    const ring = radarRingOf(g, f);
    if (ring) ring.life = 0;
    a.mode = RADAR.idle;
    a.t = Math.max(a.t, s.duration - RADAR_TAIL);
    return;
  }
  // Hold the clock inside the crouch until the wait is over.
  if (a.t > s.duration - RADAR_TAIL - RADAR_BURST - 1e-3) a.t = s.duration - RADAR_TAIL - RADAR_BURST - 1e-3;
}
SCRIPTS['yomogi-radar'] = Object.assign(SCRIPTS['yomogi-radar'] ?? {}, {
  update: step_radar, noMelee: true, poise: true, holdsHeart: true,
});

/** 想象吧，变强的我: the heal at the end; how far the shadow rushes when nobody is ahead. */
const SHADOW_HEAL = 20;
const SHADOW_RUSH = 260;
/** The rig never expires on its own clock while the move runs (tendRig removes it); this is only the backstop for a
 *  body that stops being stepped (a KO in a team match), so nothing can hang on screen. */
const RIG_BACKSTOP = 6;
const RIG_END: Record<string, number> = {
  'yomogi-banchou': SHADOW_LET.hold + SHADOW_LET.sink, 'yomogi-cord': SHADOW_LET.cord, 'yomogi-focus': SHADOW_LET.focus,
};
/** One of her rig effects by type. Found by owner, never kept on the side: a lockstep resync rebuilds the Attack, so
 *  anything keyed by it would be lost, while the effects themselves are part of the synced state. */
function rigOf(g: FightGame, f: Fighter, type: string): Effect | undefined {
  for (const e of g.effects) if (e.type === type && e.fighter === f.id) return e;
  return undefined;
}
/** Every step from stepHeart: age her rig on its own clock, mark the moment the move lets go of it, and remove each
 *  piece once its let-go time is over. */
function tendRig(g: FightGame, f: Fighter, dt: number): void {
  const a = f.attack;
  const held = f.hp > 0 && !!a && a.skill.fx === 'yomogi-shadow' && (a.mode ?? SHADOW.rise) !== SHADOW.done;
  let live = 0;
  for (const e of g.effects) {
    if (e.fighter !== f.id || e.life <= 0) continue;
    const end = RIG_END[e.type];
    if (end === undefined) continue;
    e.age = (e.age ?? 0) + dt;
    if (!held && (e.until ?? -1) < 0) e.until = e.age;
    if ((e.until ?? -1) >= 0 && e.age - (e.until ?? 0) >= end) { e.life = 0; continue; }
    live++;
  }
  f.shadowRig = live;
}
function spawnRig(g: FightGame, f: Fighter, type: string, x: number, y: number, color: string, extra: Partial<Effect>): Effect {
  f.shadowRig++;
  return g.effect(type, x, y, color, RIG_BACKSTOP, { ...extra, fighter: f.id, age: 0, until: -1 });
}
const shadowParts = new WeakMap<Skill, { punch: Skill[]; slap: Skill }>();
function shadowPartsOf(s: Skill): { punch: Skill[]; slap: Skill } {
  let p = shadowParts.get(s);
  if (!p) {
    const beats = s.count ?? 5;
    const punch: Skill[] = [];
    for (let i = 0; i < beats; i++) punch.push(withGuard({ ...s, finale: undefined, count: undefined }, i));
    p = { punch, slap: withGuard({ ...s, ...s.finale, finale: undefined, count: undefined }, beats) };
    shadowParts.set(s, p);
  }
  return p;
}
function shadowPose(e: Effect, [sheet, col, row]: readonly ['common' | 'special', number, number]): void {
  e.sheet = sheet; e.col = col; e.row = row;
}
/** Put the shadow at x, joined to her feet, and keep the cord strung from her heart to its chest. */
function shadowAt(g: FightGame, f: Fighter, body: Effect, x: number): void {
  body.x = x;
  body.tx = f.x - x;
  const cord = rigOf(g, f, 'yomogi-cord');
  if (cord) {
    cord.tx = x - cord.x;
    cord.ty = (FLOOR - YOMOGI_CHEST.y * SHADOW_SCALE) - cord.y;
  }
}
/** 想象吧，变强的我 (第 3 话意象训练; 第 18 话「想象……变强的我……！」「等着吧，兄弟。老子马上就把他们收拾干净」、氧气罐、
 *  「矢仓蓬咲，奇迹生还！！！」; B 站「看到自己影子的蓬咲」): eyes shut and fists tight, her heart climbs to the top and
 *  her shadow stands up off the floor — her own figure, bigger and inked, still joined to her feet, with white eyes and
 *  a headband: the 番长 in her head. A red cord runs from her heart to its chest. It scares her (she screams and backs
 *  off behind it); then it rushes the foe ahead and punches on her heartbeat, faster and faster (SHADOW_BEATS) — every
 *  beat runs down the cord into its fist — a breath, and the fist opens into the slap. It sinks back into the floor;
 *  she takes a pull on the oxygen can, heals and her heart drops to nothing.
 *  State lives on the Attack and the rig effects only (a.mode walks SHADOW, a.tossAt starts each phase, a.shots counts
 *  the punches, a.hold is the foe, a.anchor where the shadow stood up); tendRig ages the rig. The look is yomogiFx.ts. */
function step_shadow(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  const mode = a.mode ?? SHADOW.rise;
  const max = f.data.gauge?.max ?? 100;
  f.vx = 0;
  const end = s.duration - SHADOW_TAIL;
  if (mode === SHADOW.rise) {
    if (!(a.burst & 1)) {
      a.burst |= 1;
      g.effect('yomogi-rise', f.x + f.facing * SHADOW_OFF, FLOOR, '#0d2427', s.start + .1, { dir: f.facing });
    }
    f.gauge = Math.max(f.gauge, max * Math.min(1, a.t / s.start));
    if (a.t < s.start) return;
    const x = clamp(f.x + f.facing * SHADOW_OFF, X_MIN, X_MAX);
    const body = spawnRig(g, f, 'yomogi-banchou', x, FLOOR, '#0d2427', { dir: f.facing, sheet: SHADOW_POSE.stand[0], col: SHADOW_POSE.stand[1], row: SHADOW_POSE.stand[2], n: 0, t0: -1, vx: 0 });
    spawnRig(g, f, 'yomogi-cord', f.x + f.facing * YOMOGI_CHEST.x, f.y - YOMOGI_CHEST.y, '#ff4d6d', { dir: f.facing, t0: -1, follow: f.id, ox: f.facing * YOMOGI_CHEST.x, oy: -YOMOGI_CHEST.y });
    a.anchor = x;
    a.hold = -1;
    shadowAt(g, f, body, x);
    a.mode = SHADOW.scare;
    a.tossAt = a.t;
    g.effect('yomogi-scare', f.x, f.y - 214, '#e8fffb', SHADOW_SCARE + .2, { follow: f.id, ox: 0, oy: -214, dir: f.facing });
    return;
  }
  if (mode === SHADOW.done) {
    if (!(a.burst & 2) && a.t - a.tossAt >= .3) {
      a.burst |= 2;
      f.gauge = 0;
      f.heartRest = 0;
      f.hp = Math.min(f.data.hp, f.hp + SHADOW_HEAL);
      g.effect('yomogi-oxygen', f.x + f.facing * YOMOGI_EYE.x, f.y - YOMOGI_EYE.y + 22, '#ffffff', .9, { follow: f.id, ox: f.facing * (YOMOGI_EYE.x + 18), oy: -YOMOGI_EYE.y + 22, dir: f.facing });
      g.text('矢仓蓬咲，奇迹生还！！', f.x, f.y - 236, '#9fe3e0', 1.1, 17);
      g.text('+' + SHADOW_HEAL, f.x, f.y - 206, '#7dffa8', .7, 15);
    }
    return;
  }
  // The clock waits inside the fight until the slap; the tail is the oxygen can.
  if (a.t > end - 1e-3) a.t = end - 1e-3;
  const body = rigOf(g, f, 'yomogi-banchou');
  // The shadow is gone (removed under it): finish rather than wait forever.
  if (!body) { a.mode = SHADOW.done; a.tossAt = a.t = end; return; }
  const lt = a.t - a.tossAt;
  const foe = g.fighterById(a.hold);
  const alive = !!foe && foe.hp > 0;
  if (mode === SHADOW.scare) {
    f.x = clamp(f.x - f.facing * 120 * dt, X_MIN, X_MAX);
    shadowAt(g, f, body, a.anchor);
    if (lt < SHADOW_SCARE) return;
    const o = foeAhead(g, f, s.range);
    a.hold = o && Math.abs(o.y - f.y) < 170 ? o.id : -1;
    spawnRig(g, f, 'yomogi-focus', W / 2, H / 2, '#ffffff', { tx: o ? o.x : a.anchor + f.facing * SHADOW_RUSH, ty: FLOOR - 110 });
    a.mode = SHADOW.rush;
    a.tossAt = a.t;
    shadowPose(body, SHADOW_POSE.leap);
    return;
  }
  if (mode === SHADOW.rush) {
    // The spot short of them follows them while it rushes (nobody: a run ahead).
    const to = clamp(alive ? foe!.x - f.facing * SHADOW_GAP : a.anchor + f.facing * SHADOW_RUSH, X_MIN, X_MAX);
    const k = Math.min(1, lt / SHADOW_DASH);
    shadowAt(g, f, body, a.anchor + (to - a.anchor) * k);
    body.vx = k < 1 ? (to - a.anchor) / SHADOW_DASH : 0;
    if (k < 1) return;
    a.mode = SHADOW.beat;
    a.tossAt = a.t;
    a.shots = 0;
    return;
  }
  // SHADOW.beat
  const parts = shadowPartsOf(s);
  const beats = parts.punch.length;
  if (alive) shadowAt(g, f, body, clamp(foe!.x - f.facing * SHADOW_GAP, X_MIN, X_MAX));
  const focus = rigOf(g, f, 'yomogi-focus');
  if (focus && alive) focus.tx = foe!.x;
  const cord = rigOf(g, f, 'yomogi-cord');
  while (a.shots < beats && lt >= SHADOW_BEATS[Math.min(a.shots, SHADOW_BEATS.length - 1)]) {
    const i = a.shots++;
    // Her heart and its fist land together: the beat runs down the cord.
    f.heartPhase = 0;
    f.heartBeats++;
    body.t0 = body.age ?? 0;
    if (cord) cord.t0 = cord.age ?? 0;
    body.n = i + 1;
    shadowPose(body, i % 2 ? SHADOW_POSE.jab : SHADOW_POSE.kick);
    a.hit = new Set();
    if (alive && Math.abs(foe!.x - body.x) < SHADOW_GAP + 70 && Math.abs(foe!.y - f.y) < 170) hit(g, f, foe!, parts.punch[i], a);
    // Every punch that lands bursts on them too — a small cousin of the slap's, so the five read as one string.
    if (a.hit.size) g.effect('yomogi-impact', foe!.x - f.facing * 16, foe!.y - 112 - (i % 2 ? 18 : 0), '#8ff5e4', .3, { dir: f.facing, n: i });
    const px = alive ? foe!.x : body.x + f.facing * 80;
    // Panels take turns either side of them, so the last one has cleared before the next lands on its spot.
    g.effect('yomogi-panel', px + (i % 2 ? -1 : 1) * 62, f.y - (i % 2 ? 238 : 262), '#ffffff', .4, { n: i, dir: f.facing, hit: a.hit.size > 0 });
    g.shake = Math.max(g.shake, 3 + i);
  }
  const last = SHADOW_BEATS[SHADOW_BEATS.length - 1];
  if (a.shots >= beats && lt >= last + .12 && lt < last + SHADOW_PAUSE) shadowPose(body, SHADOW_POSE.wind);
  if (a.shots < beats || lt < last + SHADOW_PAUSE) return;
  // The slap: the fist opens (the I strike cell) — every beat of her heart in one.
  shadowPose(body, SHADOW_POSE.slap);
  body.heavy = true;
  body.t0 = body.age ?? 0;
  if (cord) cord.t0 = cord.age ?? 0;
  a.hit = new Set();
  if (alive && Math.abs(foe!.x - body.x) < SHADOW_GAP + 80 && Math.abs(foe!.y - f.y) < 170) hit(g, f, foe!, parts.slap, a);
  const hx = alive ? foe!.x : body.x + f.facing * 90;
  g.effect('yomogi-bighand', hx, f.y - 120, '#0d2427', .7, { dir: f.facing, hit: a.hit.size > 0 });
  g.effect('yomogi-panel', hx, f.y - 270, '#ffffff', .8, { n: beats, dir: f.facing, hit: a.hit.size > 0, heavy: true });
  for (const id of a.hit) { const v = g.fighterById(id); if (v) g.effect('yomogi-handprint', v.x, v.y - 160, '#ff3b4f', 3, { follow: v.id, ox: v.facing * 10, oy: -160, dir: v.facing, heavy: true }); }
  g.effect('yomogi-tone', W / 2, H / 2, '#ffffff', .12, { n: 0 });
  g.shake = Math.max(g.shake, 12);
  g.flash = Math.max(g.flash, .1);
  g.hitstop = Math.max(g.hitstop, .08);
  // From here the move lets go: tendRig marks the rig, the shadow holds the slap a moment and sinks.
  a.mode = SHADOW.done;
  a.tossAt = a.t = end;
}
SCRIPTS['yomogi-shadow'] = Object.assign(SCRIPTS['yomogi-shadow'] ?? {}, {
  update: step_shadow, noMelee: true, skipCount: true, poise: true, holdsHeart: true,
});

/* ---- 奥泽美咲 / 米歇尔 (一人二役) ---- */

/** 快乐飞行模式 (「不会飞的熊，就只是普通的熊！」, 动画 2 季第 4 集): jets lit through the start, then the
 *  nearest body in reach is scooped up in a princess carry and flown up and over through three fireworks, set
 *  down at the far end of the arc and knocked down. Nobody in reach: the same jets carry her a short hop
 *  forward. a.mode walks FLIGHT; a.tossAt is the catch or the take-off, a.anchor the x she left from. */
function step_flight(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  a.emitted = true;
  const mode = a.mode ?? FLIGHT.lift;
  if (mode === FLIGHT.lift) {
    if (a.shots === 0) {
      a.shots = 1;
      g.effect('misaki-jet', f.x, f.y, '#ffd0ec', s.start + .1, { follow: f.id, ox: 0, oy: 0, dir: f.facing, n: 0 });
    }
    if (a.t < s.start) return;
    a.tossAt = a.t;
    a.anchor = f.x;
    const o = foeAhead(g, f, s.range);
    if (o && Math.abs(o.y - f.y) < 140 && !isInvulnerable(o)) {
      a.mode = FLIGHT.carry;
      a.hold = o.id;
      o.vx = 0;
      o.vy = 0;
      o.knocked = 0;
      o.attack = null;
      o.stun = Math.max(o.stun, .35);
      retainEscape(o);
      g.hitstop = Math.max(g.hitstop, .05);
      g.text('快乐飞行模式！', f.x, f.y - 222, '#ffd0ec', .9, 16);
      g.effect('misaki-jet', f.x, f.y, '#ffd0ec', FLIGHT_CARRY, { follow: f.id, ox: 0, oy: 0, dir: f.facing, n: 1 });
    } else {
      a.mode = FLIGHT.whiff;
      g.effect('misaki-jet', f.x, f.y, '#ffd0ec', FLIGHT_WHIFF, { follow: f.id, ox: 0, oy: 0, dir: f.facing, n: 1 });
    }
    return;
  }
  if (mode === FLIGHT.done) { f.y = FLOOR; f.vy = 0; return; }
  const span = mode === FLIGHT.carry ? FLIGHT_CARRY : FLIGHT_WHIFF;
  const u = clamp((a.t - a.tossAt) / span, 0, 1);
  const travel = mode === FLIGHT.carry ? FLIGHT_TRAVEL : FLIGHT_HOP;
  const rise = mode === FLIGHT.carry ? FLIGHT_RISE : FLIGHT_RISE * .45;
  f.x = clamp(a.anchor + f.facing * travel * u, X_MIN, X_MAX);
  f.y = FLOOR - Math.sin(Math.PI * u) * rise;
  f.vx = 0;
  f.vy = 0;
  f.invuln = Math.max(f.invuln, .03);
  const o = mode === FLIGHT.carry ? g.fighterById(a.hold) : undefined;
  if (o && o.hp > 0) {
    // In her arms: a little ahead and lifted, facing back at her.
    o.x = clamp(f.x + f.facing * 40, X_MIN, X_MAX);
    o.y = f.y - 26;
    o.vx = 0;
    o.vy = 0;
    o.knocked = 0;
    o.stun = Math.max(o.stun, .3);
    o.facing = (-f.facing) as 1 | -1;
    // Three fireworks bloom along the arc, in the band's colours.
    const bloom = Math.floor(u * 4);
    while (a.shots - 1 < Math.min(3, bloom)) {
      const i = a.shots - 1;
      a.shots++;
      g.effect('misaki-firework', f.x + f.facing * (30 + i * 40) + (i - 1) * 30, f.y - 140 - (i % 2) * 50, HHW_FIREWORK[i % HHW_FIREWORK.length], .9, { n: i, radius: 70 + i * 12 });
      g.shake = Math.max(g.shake, 2);
    }
  }
  if (u < 1) return;
  f.y = FLOOR;
  a.mode = FLIGHT.done;
  a.t = Math.max(a.t, s.duration - FLIGHT_TAIL);
  g.effect('misaki-pop', f.x, FLOOR - 14, '#ffe3f2', .35, { radius: 30 });
  if (mode === FLIGHT.whiff) {
    // Nobody in her arms: the bear comes down on whoever is standing where she lands.
    const slam = flightSlam(s);
    a.hit = new Set();
    for (const v of g.fighters) {
      if (!g.isEnemy(f, v) || v.hp <= 0 || v.echo) continue;
      if (Math.abs(v.x - f.x) < FLIGHT_SLAM_REACH && v.y > FLOOR - 120) hit(g, f, v, slam, a);
    }
    g.effect('misaki-pop', f.x - f.facing * 30, FLOOR - 8, '#ffe3f2', .35, { radius: 26 });
    g.effect('misaki-pop', f.x + f.facing * 30, FLOOR - 8, '#ffe3f2', .35, { radius: 26 });
    g.shake = Math.max(g.shake, a.hit.size ? 6 : 3);
  }
  if (o && o.hp > 0) {
    o.y = FLOOR;
    a.hit = new Set();
    hit(g, f, o, s, a);
    g.effect('misaki-firework', o.x, o.y - 90, HHW_FIREWORK[3], .7, { n: 3, radius: 90 });
  }
  a.hold = -1;
}
/** 快乐飞行模式, missed: the landing squashes whoever is under her. A blockable body slam, not the grab. */
const FLIGHT_SLAM_REACH = 70;
const flightSlams = new WeakMap<Skill, Skill>();
function flightSlam(s: Skill): Skill {
  let k = flightSlams.get(s);
  if (!k) {
    k = { ...s, type: 'heavy', damage: 33, knock: 220, react: { kind: 'stand', stun: .3 } };
    flightSlams.set(s, k);
  }
  return k;
}
/** 快乐飞行模式: Hello, Happy World! in fireworks — 心's gold, 薰's violet, 育美's orange, 花音's sky, 米歇尔's pink. */
const HHW_FIREWORK = ['#ffe14a', '#b48cff', '#ff9a3c', '#7fd0ff', '#ff6fc8'] as const;
SCRIPTS['happy-flight'] = Object.assign(SCRIPTS['happy-flight'] ?? {}, { update: step_flight, noMelee: true, skipCount: true });

/** 快乐火力模式 (黑衣人's exoskeleton suit, the one that flies): the cast locks the floor under the nearest foe,
 *  a pale crosshair marks it, and four missiles climb off her shoulders out of the top of the frame, then dive
 *  one after another round the mark. Walking off the mark is the answer; a guard catches each one. */
const MISSILE_RISE = .3;
const MISSILE_CLIMB = 1100;
const MISSILE_DROP = 1250;
/** Where each of the four lands round the mark. */
const MISSILE_SPREAD = [-36, 22, -12, 42] as const;
/** The blast on the floor: half-width, and how high off the floor a body still gets caught. */
const MISSILE_BLAST = 54;
const MISSILE_BLAST_H = 130;
function step_missiles(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  a.emitted = true;
  if (a.t < s.start) return;
  const count = s.count ?? 4;
  if (a.shots === 0) {
    const foe = g.nearestEnemyTo(f, f.x);
    a.anchor = clamp(foe ? foe.x : f.x + f.facing * 260, X_MIN, X_MAX);
    // The mark stays until the last missile is down.
    g.effect('misaki-reticle', a.anchor, FLOOR, '#ff6fc8', MISSILE_RISE + (count - 1) * (s.interval ?? .12) + .5, { radius: 62 });
  }
  while (a.shots < count && a.t >= s.start + a.shots * (s.interval ?? .12)) {
    const i = a.shots++;
    const sx = f.x - f.facing * 30 + (i % 2 ? 10 : -10), sy = f.y - 128;
    g.effect('misaki-launch', sx, sy, '#ff6fc8', .4, { dir: f.facing, n: i });
    g.projectiles.push({
      owner: f.id, x: sx, y: sy,
      vx: -f.facing * 40, vy: -MISSILE_CLIMB, life: 2, skill: s, color: '#ff6fc8',
      radius: 14, size: s.size ?? 48, fx: 'happy-missile', attack: a, hit: new Set(), trail: [], age: 0, solid: false,
      aim: clamp(a.anchor + MISSILE_SPREAD[i % MISSILE_SPREAD.length] * f.facing, X_MIN, X_MAX), face: f.facing,
    });
  }
}
function shot_missile(g: FightGame, p: Projectile, dt: number): boolean {
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.trail.push({ x: p.x, y: p.y });
  if (p.trail.length > 9) p.trail.shift();
  if (p.age < MISSILE_RISE) return true;
  if (!p.locked) {
    // Out of the top of the frame: the dive starts straight over its spot.
    p.locked = true;
    p.x = p.aim ?? p.x;
    p.y = -40;
    p.vx = 0;
    p.vy = MISSILE_DROP;
    p.trail.length = 0;
    // The shadow on the floor grows as it comes down: the last read before it lands.
    g.effect('misaki-fallshadow', p.x, FLOOR, '#2a0f24', (FLOOR + 26) / MISSILE_DROP, { radius: 34 });
    return true;
  }
  const owner = g.fighterById(p.owner);
  let boom = p.y >= FLOOR - 14;
  if (!boom && owner) {
    for (const o of g.fighters) {
      if (!g.isEnemy(owner, o) || o.hp <= 0 || o.echo) continue;
      if (Math.abs(p.x - o.x) < 34 + girth(o) + p.radius && Math.abs(p.y - (o.y - 83)) < 72) { boom = true; break; }
    }
  }
  if (!boom) return true;
  const y = Math.min(p.y, FLOOR - 14);
  p.life = 0;
  g.effect('misaki-boom', p.x, y, '#ff6fc8', .55, { radius: 54, n: Math.round(p.x) });
  g.shake = Math.max(g.shake, 3);
  if (!owner) return true;
  for (const o of g.fighters) {
    if (!g.isEnemy(owner, o) || o.hp <= 0 || o.echo) continue;
    const near = Math.abs(o.x - p.x) < MISSILE_BLAST + 20 && (o.y - 83) > y - MISSILE_BLAST_H && (o.y - 83) < y + MISSILE_BLAST_H * .6;
    if (near) hit(g, owner, o, p.skill, p, p.x);
  }
  return true;
}
SCRIPTS['happy-missile'] = Object.assign(SCRIPTS['happy-missile'] ?? {}, {
  update: step_missiles, shot: shot_missile, noMelee: true, skipVolley: true, skipCount: true, trail: 0,
});

/** 请叫我本名 (「叫我本名」): she grabs the bear's head, a big costume-change cloud bursts over her, and the head
 *  flies out of the top of it; when the cloud thins she is 美咲. The pull itself and the change are never drawn
 *  on the sheet: the body is hidden from the burst to the end of the move (the O cells after the windup stay
 *  plain bear poses). The head flies on an arc, bounces twice off the floor and rolls out; it catches each body
 *  once on the way. */
const HEAD_CLOUD = .75;
const HEAD_LOFT = 460;
const HEAD_REST = 34;
const HEAD_BOUNCES = 2;
function emit_bear_head(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  g.projectiles.push({
    owner: f.id, x: f.x + f.facing * 20, y: f.y - 190,
    vx: f.facing * (s.speed ?? 520), vy: -HEAD_LOFT, life: s.life ?? 2, skill: s, color: '#ff8fd4',
    radius: 30, size: s.size ?? 90, fx: 'bear-head', attack: a, hit: new Set(), trail: [], age: 0, solid: false, bounces: 0,
  });
  g.effect('misaki-cloud', f.x, f.y, '#ffe3f2', HEAD_CLOUD, { follow: f.id, ox: 0, oy: 0, radius: 92 });
  swapForm(g, f, s);
}
function shot_bear_head(_g: FightGame, p: Projectile, dt: number): boolean {
  p.vy += GRAVITY * .8 * dt;
  // Rolling: the floor slows it down.
  if ((p.bounces ?? 0) >= HEAD_BOUNCES) p.vx *= Math.max(0, 1 - 2.2 * dt);
  return false;
}
function after_bear_head(g: FightGame, p: Projectile): boolean {
  if (p.y < FLOOR - HEAD_REST || p.vy <= 0) return false;
  p.y = FLOOR - HEAD_REST;
  const n = p.bounces ?? 0;
  if (n < HEAD_BOUNCES) {
    p.bounces = n + 1;
    p.vy = -p.vy * .42;
    p.vx *= .82;
    g.effect('misaki-pop', p.x, FLOOR - 10, '#ffe3f2', .3, { radius: 20 });
  } else p.vy = 0;
  return false;
}
SCRIPTS['bear-head'] = Object.assign(SCRIPTS['bear-head'] ?? {}, {
  emit: emit_bear_head, shot: shot_bear_head, after: after_bear_head, trail: 0, hitY: 90,
  hideWhile: (a: Attack) => a.t >= a.skill.start - .02 && a.t < a.skill.duration,
});

/** 米歇尔乐园 (「米歇尔住在米歇尔乐园里，里面还住着好多米歇尔」): a parade of little 米歇尔 with balloons runs in
 *  from behind her and right across the stage, then one giant one. The little ones are quiet ticks that never
 *  stop anyone (a hop clears them); the giant one is too tall to hop and knocks down. */
const LAND_SMALL_Y = 38;
const LAND_BIG_Y = 120;
/** The giant waits a beat after the last little one. */
const LAND_BIG_GAP = .32;
const landParts = new WeakMap<Skill, Skill[]>();
function landPart(s: Skill, i: number, big: boolean): Skill {
  let list = landParts.get(s);
  if (!list) landParts.set(s, list = []);
  let k = list[i];
  if (!k) {
    k = big
      ? withGuard({ ...s, ...s.finale, finale: undefined }, i)
      : withGuard({ ...s, finale: undefined, react: { kind: 'none', stun: 0 }, shake: 0, hitstop: 0, noSparks: true }, i);
    list[i] = k;
  }
  return k;
}
function step_land(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  a.emitted = true;
  if (a.t < s.start) return;
  const count = s.count ?? 11;
  const gap = s.interval ?? .1;
  while (a.shots < count) {
    const i = a.shots;
    const big = i === count - 1;
    const at = s.start + i * gap + (big ? LAND_BIG_GAP : 0);
    if (a.t < at) break;
    a.shots++;
    const k = landPart(s, i, big);
    // In from the edge behind her, so the whole parade crosses the stage.
    const from = f.facing > 0 ? -60 : W + 60;
    g.projectiles.push({
      owner: f.id, x: from, y: FLOOR - (big ? LAND_BIG_Y : LAND_SMALL_Y),
      vx: f.facing * (s.speed ?? 560) * (big ? .82 : 1 + (i % 3) * .06), vy: 0, life: s.life ?? 2.6, skill: k, color: '#ff8fd4',
      radius: big ? 92 : 22, size: big ? 300 : s.size ?? 70, fx: big ? 'michelle-land-big' : 'michelle-land',
      attack: a, hit: new Set(), trail: [], age: 0, solid: false, hue: big ? 0 : (i * 37) % 60 - 30, wave: i,
    });
  }
}
/** The parade spawns off the near edge, so it is kept as 'wide'; once a bear is past the far edge it is done. */
function landGone(p: Projectile, margin: number): boolean {
  if ((p.vx > 0 && p.x > W + margin) || (p.vx < 0 && p.x < -margin)) p.life = 0;
  return p.life <= 0;
}
SCRIPTS['michelle-land'] = Object.assign(SCRIPTS['michelle-land'] ?? {}, {
  update: step_land, noMelee: true, skipVolley: true, skipCount: true, trail: 0, wide: true, hitY: 64,
  shot: (_g: FightGame, p: Projectile) => landGone(p, 70),
});
SCRIPTS['michelle-land-big'] = Object.assign(SCRIPTS['michelle-land-big'] ?? {}, {
  trail: 0, wide: true, hitY: 210,
  shot(g: FightGame, p: Projectile): boolean {
    if (landGone(p, 220)) return true;
    // Every stride shakes the floor a little.
    if (Math.floor(p.age * 4) !== Math.floor((p.age - 1 / 120) * 4)) {
      g.shake = Math.max(g.shake, 3);
      g.effect('misaki-pop', p.x - Math.sign(p.vx) * 70, FLOOR - 14, '#ffe3f2', .35, { radius: 28 });
    }
    return false;
  },
});

/** 不要跳过我的问题 (心: 「对不起……你是哪位？」 美咲: 「喂，不要跳过我的问题啊！」): the dash snapshots every
 *  foe's move before it swings, so the clean-hit pose can tell whether they were still winding up. If so, that
 *  move is cut: its cooldown fills back up and they hold still a moment under a 「喂！」. */
const TSUKKOMI_STUN = .5;
const tsukkomiSeen = new WeakMap<Fighter, { skill: Skill; index: number; t: number } | null>();
function step_tsukkomi(g: FightGame, f: Fighter, a: Attack): void {
  if (a.shots === 0) {
    a.shots = 1;
    g.effect('misaki-rainbow', f.x, f.y, '#ffffff', a.skill.duration + .25, { follow: f.id, ox: 0, oy: 0, dir: f.facing });
  }
  for (const o of g.fighters) {
    if (!g.isEnemy(f, o)) continue;
    const at = o.attack;
    tsukkomiSeen.set(o, at ? { skill: at.skill, index: at.index, t: at.t } : null);
  }
}
function hit_tsukkomi(g: FightGame, attacker: Fighter, defender: Fighter): boolean {
  // Every clean hit is the paper fan coming down: 「啪！」.
  g.effect('misaki-harisen', defender.x - attacker.facing * 6, defender.y - 120, '#ffffff', .5, { dir: attacker.facing });
  g.shake = Math.max(g.shake, 4);
  const was = tsukkomiSeen.get(defender);
  tsukkomiSeen.delete(defender);
  if (!was || was.skill.super || was.t >= was.skill.start || was.index <= 1) return false;
  defender.cooldowns[was.index] = Math.max(defender.cooldowns[was.index], was.skill.cd * defender.cdMul);
  defender.stun = Math.max(defender.stun, TSUKKOMI_STUN * defender.stunMul);
  defender.vy = 0;
  g.effect('misaki-tsukkomi', defender.x, defender.y - 210, attacker.data.color, .8, { follow: defender.id, ox: 0, oy: -210, dir: attacker.facing });
  g.hitstop = Math.max(g.hitstop, .07);
  return true;
}
SCRIPTS['tsukkomi'] = Object.assign(SCRIPTS['tsukkomi'] ?? {}, { update: step_tsukkomi, hit: hit_tsukkomi });

/** 会长猜拳 (she won the rock-paper-scissors with 有咲 and became 花女's student-council president): the hand is
 *  rolled on the first frame and shown over her head through the windup, so the foe can read it; then the
 *  punch lands as rock (knockdown), scissors (root) or paper (a big shove). a.mode is the hand. */
const JANKEN = { rock: 0, scissors: 1, paper: 2 } as const;
const jankenParts = new WeakMap<Skill, Skill[]>();
function jankenOf(s: Skill, hand: number): Skill {
  let list = jankenParts.get(s);
  if (!list) {
    list = [
      { ...s, damage: 55, knock: 260, react: { kind: 'knockdown', vy: -200, knocked: .7, stun: .4 } },
      { ...s, damage: 30, knock: 0, root: 1.2, rootBreak: 2 },
      { ...s, damage: 25, knock: 640, react: { kind: 'stand', stun: .32 } },
    ];
    jankenParts.set(s, list);
  }
  return list[hand];
}
function step_janken(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  if (a.mode == null) {
    a.mode = Math.min(2, Math.floor(g.random() * 3));
    g.effect('misaki-janken', f.x, f.y - 210, f.data.color, s.start + .35, { follow: f.id, ox: 0, oy: -210, n: a.mode });
  }
  if (a.emitted || a.t < s.start) return;
  a.emitted = true;
  const prev = a.skill;
  a.skill = jankenOf(s, a.mode);
  applyMelee(g, f, a);
  a.skill = prev;
  g.effect('misaki-jankenhit', f.x + f.facing * 92, f.y - 98, f.data.color, .55, { dir: f.facing, n: a.mode, hit: a.hit.size > 0 });
  g.shake = Math.max(g.shake, a.hit.size ? 4 : 1);
}
SCRIPTS['janken'] = Object.assign(SCRIPTS['janken'] ?? {}, { update: step_janken, noMelee: true });
void JANKEN;

/** 黑衣人，拜托了 (弦卷家's men in black keep a suit for every occasion): they rush in from both sides, circle her
 *  as a curtain and shove the ring back; when the curtain opens she is 米歇尔. She cannot be touched while she
 *  changes, and she is not drawn behind the curtain. */
function step_suits(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  if (a.shots === 0) {
    a.shots = 1;
    g.effect('misaki-suits', f.x, f.y, '#141418', s.duration + .05, { follow: f.id, ox: 0, oy: 0, dir: f.facing, t0: s.start });
  }
  f.invuln = Math.max(f.invuln, .05);
  f.vx = 0;
  // As the curtain opens, a short puff of the same costume cloud: 米歇尔 steps out of it.
  if (a.shots === 1 && a.t >= s.duration - SUITS_REVEAL - .06) {
    a.shots = 2;
    g.effect('misaki-cloud', f.x, f.y, '#ffe3f2', .45, { follow: f.id, ox: 0, oy: 0, radius: 70, t0: .08 });
  }
}
function flash_suits(g: FightGame, f: Fighter, a: Attack): void {
  swapForm(g, f, a.skill);
}
SCRIPTS['black-suits'] = Object.assign(SCRIPTS['black-suits'] ?? {}, {
  update: step_suits, flash: flash_suits,
  hideWhile: (a: Attack) => a.t >= a.skill.start - .04 && a.t < a.skill.duration - SUITS_REVEAL,
});

/** 明明我才是米歇尔！ (美咲戒断症, PICO 2-6: a bag over her head, she sees every bear as 米歇尔 and goes for its
 *  head — 「你为什么会在这啊！明明我才是米歇尔啊！」): a bagged lunge, then the foe wears 米歇尔's ears in her eyes
 *  while she yanks at their "head" three times; the fourth tug tears off a bear's head and knocks them down. */
const withdrawParts = new WeakMap<Skill, { yank: Skill; tear: Skill }>();
function withdrawOf(s: Skill): { yank: Skill; tear: Skill } {
  let w = withdrawParts.get(s);
  if (!w) {
    w = {
      yank: { ...s, finale: undefined, knock: 0, react: { kind: 'pin', stun: .35, holdStill: true } },
      tear: { ...s, ...s.finale, finale: undefined },
    };
    withdrawParts.set(s, w);
  }
  return w;
}
function step_withdrawal(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  a.emitted = true;
  const mode = a.mode ?? WITHDRAW.lunge;
  if (mode === WITHDRAW.lunge) {
    if (a.t < s.start) return;
    if (a.shots === 0) {
      a.shots = -1;
      g.effect('misaki-bagdash', f.x, f.y, '#ffffff', WITHDRAW_LUNGE + .15, { follow: f.id, ox: 0, oy: 0, dir: f.facing });
    }
    const o = foeAhead(g, f, s.range);
    if (o && Math.abs(o.y - f.y) < 112 && !isInvulnerable(o)) {
      a.mode = WITHDRAW.held;
      a.hold = o.id;
      a.tossAt = a.t;
      a.shots = 0;
      f.x = clamp(o.x - f.facing * 50, X_MIN, X_MAX);
      o.vx = 0;
      o.vy = 0;
      o.knocked = 0;
      o.attack = null;
      o.stun = Math.max(o.stun, .4);
      retainEscape(o, true);
      g.hitstop = Math.max(g.hitstop, .06);
      g.text('你为什么会在这啊！', f.x, f.y - 222, '#ffd0ec', 1, 17);
      g.effect('misaki-bearify', o.x, o.y, '#ff8fd4', WITHDRAW_FIRST + WITHDRAW_YANKS * WITHDRAW_GAP + .25, { follow: o.id, ox: 0, oy: 0 });
      return;
    }
    f.x = clamp(f.x + f.facing * (s.speed ?? 760) * dt, X_MIN, X_MAX);
    if (a.t >= s.start + WITHDRAW_LUNGE || f.x <= X_MIN || f.x >= X_MAX) {
      a.mode = WITHDRAW.done;
      a.t = Math.max(a.t, s.duration - WITHDRAW_TAIL);
    }
    return;
  }
  if (mode !== WITHDRAW.held) return;
  const o = g.fighterById(a.hold);
  if (!o || o.hp <= 0) {
    a.mode = WITHDRAW.done;
    a.hold = -1;
    a.t = Math.max(a.t, s.duration - WITHDRAW_TAIL);
    return;
  }
  o.x = clamp(f.x + f.facing * 50, X_MIN, X_MAX);
  o.y = FLOOR;
  o.vx = 0;
  o.vy = 0;
  o.knocked = 0;
  o.stun = Math.max(o.stun, .3);
  o.facing = (-f.facing) as 1 | -1;
  const parts = withdrawOf(s);
  while (a.shots <= WITHDRAW_YANKS && a.t >= a.tossAt + WITHDRAW_FIRST + a.shots * WITHDRAW_GAP) {
    const i = a.shots++;
    const last = i === WITHDRAW_YANKS;
    a.hit = new Set();
    hit(g, f, o, last ? parts.tear : parts.yank, a);
    a.liftAt = a.t;
    g.effect('misaki-yank', o.x, o.y - 168, '#ffd0ec', .3, { n: i, dir: f.facing });
    g.shake = Math.max(g.shake, last ? 9 : 3);
    if (!last) continue;
    // The head she tore off sails away over her shoulder.
    g.effect('misaki-headfly', o.x, o.y - 170, '#ff8fd4', 1.1, { dir: -f.facing });
    g.effect('misaki-tear', o.x + f.facing * 20, o.y - 245, '#ff6fc8', .75, { dir: f.facing });
    g.flash = Math.max(g.flash, .08);
    g.text('……我在干什么', f.x - f.facing * 40, f.y - 150, '#d8e0ff', 1.1, 16);
    a.mode = WITHDRAW.done;
    a.hold = -1;
    a.t = Math.max(a.t, s.duration - WITHDRAW_TAIL);
  }
}
SCRIPTS['withdrawal'] = Object.assign(SCRIPTS['withdrawal'] ?? {}, { update: step_withdrawal, noMelee: true, skipCount: true });


SCRIPTS['milk'] = Object.assign(SCRIPTS['milk'] ?? {}, {
  spawn: 'milk',
  pulse(g: FightGame, p: Projectile, target: Fighter) {
    g.effect('umiri-milk-splash', p.x, p.y, p.color, .55);
    if (target.blocking) { p.life = 0; return; }
    p.x = target.x;
    p.y = FLOOR;
    p.vx = p.vy = 0;
    p.settled = true;
    p.life = 3;
  },
});
SCRIPTS['bag'] = Object.assign(SCRIPTS['bag'] ?? {}, { spawn: 'bag' });
SCRIPTS['juggle-ball'] = Object.assign(SCRIPTS['juggle-ball'] ?? {}, { spawn: 'juggle', trail: 'speed', bounce: true });
SCRIPTS['cucumber'] = Object.assign(SCRIPTS['cucumber'] ?? {}, { boomerang: true });
SCRIPTS['groove-note'] = Object.assign(SCRIPTS['groove-note'] ?? {}, { home: 'flat' });
SCRIPTS['mutsumi-note'] = Object.assign(SCRIPTS['mutsumi-note'] ?? {}, { trail: 14 });
SCRIPTS['wink'] = Object.assign(SCRIPTS['wink'] ?? {}, { trail: 10 });
SCRIPTS['seal'] = Object.assign(SCRIPTS['seal'] ?? {}, { seal: true, swell: true });
SCRIPTS['smile-ship'] = Object.assign(SCRIPTS['smile-ship'] ?? {}, { skipVolley: true, skipCount: true, whistle: true, wide: true });
SCRIPTS['jelly'] = { hue: g => [0, 204, 130, 280][Math.floor(g.random() * 4)] };
SCRIPTS['whale'] = { after: (g, p) => afterWhale(g, p), emit: emitWhale, skipVolley: true, skipCount: true, wide: true };
SCRIPTS['butterfly'] = { boomerang: true, hitY: 130, trail: 0, wide: true };
SCRIPTS['shade'] = { flash(g, f, a) { g.effect('shade', f.x, f.y - 20, f.data.color, .4, { radius: a.skill.range }); } };
SCRIPTS['star-fall'] = Object.assign(SCRIPTS['star-fall'] ?? {}, { wide: true, after: after_star_fall });
SCRIPTS['blackhole'] = Object.assign(SCRIPTS['blackhole'] ?? {}, { spawn: 'well' });
SCRIPTS['donut'] = Object.assign(SCRIPTS['donut'] ?? {}, { variant: donutVariant });
SCRIPTS['smile-wave'] = Object.assign(SCRIPTS['smile-wave'] ?? {}, { pulse: pulse_smile_wave });
// 恐湖: the lake opens at her feet; cold air holds round her legs while the armour lasts; water leaps under each foe thrown.
SCRIPTS['ripple'] = Object.assign(SCRIPTS['ripple'] ?? {}, {
  flash(g: FightGame, f: Fighter, a: Attack) {
    g.effect('umiri-lake', f.x, FLOOR, f.data.color, .75, { radius: a.skill.range });
    g.effect('umiri-mist', f.x, FLOOR, f.data.color, .5, { follow: f.id });
    for (const id of a.hit) { const o = g.fighterById(id); if (o) g.effect('umiri-geyser', o.x, FLOOR, f.data.color, .55); }
  },
});
SCRIPTS['huh'] = Object.assign(SCRIPTS['huh'] ?? {}, { flash(g: FightGame, f: Fighter, a: Attack) { g.effect('huh', f.x, FLOOR, f.data.color, .5, { radius: a.skill.range }); } });
SCRIPTS['tsun'] = Object.assign(SCRIPTS['tsun'] ?? {}, { flash(g: FightGame, f: Fighter, a: Attack) { g.effect('tsun', f.x, FLOOR, f.data.color, .5, { radius: a.skill.range }); } });
SCRIPTS['howl'] = Object.assign(SCRIPTS['howl'] ?? {}, { flash(g: FightGame, f: Fighter, a: Attack) { g.effect('howl', f.x, f.y - 80, f.data.color, .4, { radius: a.skill.range }); } });
// 像以前一样: onActive arms the brace, which skips the generic swing. The damage shares the
// breakout ring, so the shove and the hit land on the same bodies.
SCRIPTS['as-usual'] = {
  emit(g: FightGame, f: Fighter, a: Attack) {
    const s = a.skill;
    if (s.onActive) runOps(g, f, s, s.onActive);
    const prev = a.skill;
    a.skill = { ...s, hitbox: 'radial', range: ESCAPE_RANGE, hitAll: true };
    applyMelee(g, f, a);
    a.skill = prev;
  },
};
SCRIPTS['yokan'] = Object.assign(SCRIPTS['yokan'] ?? {}, { flash(g: FightGame, f: Fighter, a: Attack) { g.effect('yokan', f.x + f.facing * 70, FLOOR, f.data.color, .28, { dir: f.facing, radius: 80 }); } });
SCRIPTS['rib'] = Object.assign(SCRIPTS['rib'] ?? {}, { flash(g: FightGame, f: Fighter, a: Attack) { g.effect('slash', f.x + f.facing * 65, f.y - 83, f.data.color, .22, { dir: f.facing, radius: a.skill.range * .5 }); } });
SCRIPTS['burnout'] = Object.assign(SCRIPTS['burnout'] ?? {}, { flash(g: FightGame, f: Fighter, a: Attack) {
  g.effect('slash', f.x + f.facing * 65, f.y - 83, f.data.color, .22, { dir: f.facing, radius: a.skill.range * .5 });
  // The bass body's low point on the hit pose. Blocks burst out of that spot.
  g.effect('bass-burst', f.x + f.facing * 199, f.y - 22, f.data.color, .32, { radius: 96 });
  g.audio.play('slam', f.id);
} });


/** 巨鲸: breach 180px ahead at 45°, then the stock gravity. One body, four ticks. */
const WHALE_AHEAD = 180;
const WHALE_SPEED = 560;
const WHALE_ALONG = 150;
const WHALE_ACROSS = 55;

function emitWhale(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  const dir = f.facing;
  const x = clamp(f.x + dir * WHALE_AHEAD, X_MIN, X_MAX);
  // Closed flight back to the floor. The discrete step lands about 2px short; the pool covers it.
  const landX = x + dir * WHALE_SPEED * (2 * WHALE_SPEED / GRAVITY);
  g.effect('whale-pool', x, FLOOR, '#4EDFF9', 1.05, { radius: 120 });
  g.effect('whale-pool', landX, FLOOR, '#4EDFF9', 1.05, { radius: 120 });
  g.projectiles.push({
    owner: f.id,
    x,
    y: FLOOR,
    vx: dir * WHALE_SPEED,
    vy: -WHALE_SPEED,
    life: s.life ?? 1.2,
    skill: s,
    color: f.data.color,
    radius: 54,
    size: s.size ?? 512,
    fx: s.fx,
    attack: a,
    hit: new Set(),
    trail: [],
    age: 0,
    solid: false,
  });
}

/** Hits only. Gravity and the step are the stock fall; returning true keeps the circle hitbox off this body. */
function afterWhale(g: FightGame, p: Projectile): boolean {
  if (p.y >= FLOOR && p.vy > 0) {
    p.life = 0;
    return true;
  }
  const owner = g.fighterById(p.owner);
  if (!owner) return true;
  if (!p.marks) p.marks = new Map();
  const ang = Math.atan2(p.vy, p.vx || 1);
  const c = Math.cos(ang), sn = Math.sin(ang);
  const cap = p.skill.count ?? 4;
  const gap = p.skill.interval ?? .14;
  for (const o of g.opponents(owner)) {
    if (o.hp <= 0 || isInvulnerable(o)) continue;
    const mark = p.marks.get(o.id);
    if (mark && (mark.n >= cap || p.age < mark.next)) continue;
    const dx = o.x - p.x;
    const dy = (o.y - 83) - p.y;
    const along = dx * c + dy * sn;
    const across = -dx * sn + dy * c;
    if (Math.abs(along) >= WHALE_ALONG || Math.abs(across) >= WHALE_ACROSS) continue;
    const n = (mark?.n ?? 0) + 1;
    if (!hit(g, owner, o, withFinale(p.skill, n >= cap), { hit: new Set() }, p.x)) continue;
    if (mark) { mark.n = n; mark.next = p.age + gap; }
    else p.marks.set(o.id, { n, next: p.age + gap });
    g.effect('burst', o.x, p.y, p.color, .2, { radius: 36 });
  }
  return true;
}

export function stepProjectiles(g: FightGame, dt: number): void {
  for (const p of g.projectiles) {
    if (p.life <= 0) continue;
    p.life -= dt;
    p.age += dt;
    if (SCRIPTS[p.fx]?.shot?.(g, p, dt)) continue;
    // Outbound half, then one turn. The hit list clears so the way back can connect again.
    if (SCRIPTS[p.fx]?.boomerang && !p.returned && p.age >= (p.skill.life ?? 2.4) / 2) {
      p.vx = -p.vx;
      p.hit.clear();
      p.returned = true;
      // 削防: a boomerang's second pass wears the plan's second entry (蝶变: light out, hard back).
      p.skill = withGuard(p.skill, 1);
    }
    if ((p.skill.motion === 'fall' || p.floor === 'splash') && !p.settled) p.vy += GRAVITY * dt;
    const owner = g.fighterById(p.owner);
    if (SCRIPTS[p.fx]?.home === 'flat' && owner && owner.hp > 0) {
      const foe = g.nearestEnemyTo(owner, p.x);
      if (foe) {
        const dx = foe.x - p.x;
        const spd = Math.abs(p.vx) || 250;
        const ang = Math.atan2(0, p.vx || 1);
        let diff = Math.atan2(0, dx || 1) - ang;
        if (diff > Math.PI) diff -= Math.PI * 2;
        if (diff < -Math.PI) diff += Math.PI * 2;
        const turn = Math.max(-GROOVE_TURN * dt, Math.min(GROOVE_TURN * dt, diff));
        p.vx = Math.cos(ang + turn) * spd;
        p.vy = 0;
      }
    }
    if (SCRIPTS[p.fx]?.home === 'seek' && owner && owner.hp > 0) {
      const foe = g.nearestEnemyTo(owner, p.x);
      if (foe) {
        const dx = foe.x - p.x, dy = (foe.y - 83) - p.y;
        const spd = Math.hypot(p.vx, p.vy) || 420;
        const ang = Math.atan2(p.vy, p.vx);
        let diff = Math.atan2(dy, dx) - ang;
        if (diff > Math.PI) diff -= Math.PI * 2;
        if (diff < -Math.PI) diff += Math.PI * 2;
        const turn = Math.max(-2.2 * dt, Math.min(2.2 * dt, diff));
        p.vx = Math.cos(ang + turn) * spd;
        p.vy = Math.sin(ang + turn) * spd;
      }
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (SCRIPTS[p.fx]?.bounce) {
      // 抛球杂耍: a pinball off three walls. Each bounce reflects the flight, tilts it by up to
      // JUGGLE_JITTER, and speeds it up 20% to at most double the launch speed, and clears the
      // hit list so the next pass can connect. The component floors
      // keep the ball crossing the stage and climbing or dropping — never stalled on either axis.
      let reflectX = false;
      let reflectY = false;
      if (p.x <= X_MIN && p.vx < 0) { p.x = X_MIN; reflectX = true; }
      else if (p.x >= X_MAX && p.vx > 0) { p.x = X_MAX; reflectX = true; }
      if (p.y <= JUGGLE_TOP && p.vy < 0) { p.y = JUGGLE_TOP; reflectY = true; }
      else if (p.y >= FLOOR && p.vy > 0) { p.y = FLOOR; reflectY = true; }
      if (reflectX || reflectY) {
        const outX = reflectX ? -p.vx : p.vx;
        const outY = reflectY ? -p.vy : p.vy;
        const speed = Math.min(Math.hypot(outX, outY) * JUGGLE_ACCEL, (p.v0 ?? Math.hypot(outX, outY)) * JUGGLE_MAX_MUL);
        const ang = Math.atan2(outY, outX) + (g.random() * 2 - 1) * JUGGLE_JITTER;
        let cs = Math.cos(ang);
        let sn = Math.sin(ang);
        if (Math.abs(cs) < JUGGLE_MIN_CROSS) cs = Math.sign(outX || 1) * JUGGLE_MIN_CROSS;
        if (Math.abs(sn) < JUGGLE_MIN_RISE) sn = Math.sign(outY || 1) * JUGGLE_MIN_RISE;
        const m = Math.hypot(cs, sn);
        p.vx = cs / m * speed;
        p.vy = sn / m * speed;
        p.hit.clear();
      }
    }
    if (SCRIPTS[p.fx]?.after?.(g, p, dt)) continue;
    landProjectile(g, p);
    // 抛球杂耍: the gold trail stretches with the ball — the cap rides the speed from the
    // launch baseline (10 points) up to the 2× speed ceiling (20), so every bounce leaves
    // a longer ribbon behind.
    const tr = SCRIPTS[p.fx]?.trail;
    const trailCap = tr === 'speed' ? Math.round(10 * clamp(Math.hypot(p.vx, p.vy) / (p.v0 ?? 1), 1, 2)) : tr ?? 7;
    pushTrail(p, trailCap);
    if (p.settled && (p.floor ?? p.skill.floor) === 'stick' && owner && owner.hp > 0 && Math.abs(owner.x - p.x) < 40 && owner.y >= FLOOR - 1) {
      gainEnergy(owner, 26);
      p.life = 0;
      g.text('+26', owner.x, owner.y - 170, owner.data.color, .6, 18);
      g.effect('umiri-sip', owner.x, FLOOR, owner.data.color, .55);
    }
    if (owner && SCRIPTS[p.fx]?.seal) stepSeal(g, p, owner);
    else touchProjectile(g, p, owner);
  }
  // Opposing shots cancel each other. Owner lookups are hoisted: the pair loop ran two linear
  // scans per pair (~10k element visits a second during barrage supers) for the same answer.
  if (g.projectiles.length > 1) {
    const owners: (Fighter | undefined)[] = new Array(g.projectiles.length);
    for (let i = 0; i < g.projectiles.length; i++) owners[i] = g.fighterById(g.projectiles[i].owner);
    for (let i = 0; i < g.projectiles.length; i++) {
      for (let j = i + 1; j < g.projectiles.length; j++) {
        const p = g.projectiles[i], q = g.projectiles[j];
        // Shots die on each other; the well is a zone, so shots pass through it.
        // 剪 is the same kind of zone, the fuga arrow is a super nobody pecks down, the
        // cruise shrugs pebbles off — but the juggle ball is mortal like any shot — and
        // the falling wish star is the super's own body.
        if (!p.settled && !q.settled && p.solid !== false && q.solid !== false && g.isEnemy(owners[i], owners[j]) && p.life > 0 && q.life > 0 && Math.abs(p.x - q.x) < 25 && Math.abs(p.y - q.y) < 27) {
          p.life = q.life = 0;
          g.sparks(p.x, p.y, '#fff', 12);
        }
      }
    }
  }
  // ponytail: in-place cull — this ran every step and the filter allocated even when nothing died.
  let w = 0;
  for (let i = 0; i < g.projectiles.length; i++) {
    const p = g.projectiles[i];
    // 微笑号的画面比弹丸中心宽一整屏，中心出界时船尾还在画面里。
    // star-fall spawns off the left edge on purpose — its diagonal always carries it back in.
    const onStage = !!SCRIPTS[p.fx]?.wide || (p.x > -60 && p.x < W + 60);
    if (p.life > 0 && onStage && p.y < FLOOR + 60) g.projectiles[w++] = p;
  }
  g.projectiles.length = w;
  stepSealVolleys(g, dt);
  easeSealSwells(g, dt);
}

/* ---- 祐天寺喵梦 ---- */

/** 左右开弓: the first beat to land is a real hit and latches the body; after that every beat on them is a
 *  quiet tick (no stun of its own, no combo), and the script keeps them pinned between beats. */
const ROLL_TICK = 10;
const ROLL_HOLD = .3;
/** How far past the stick's reach a latched body can slip before the roll lets go of it. */
const ROLL_SLIP = 40;
const rollParts = new WeakMap<Skill, { tick: Skill; stick: Skill }>();
function rollOf(s: Skill): { tick: Skill; stick: Skill } {
  let r = rollParts.get(s);
  if (!r) {
    r = {
      tick: { ...s, damage: ROLL_TICK, react: { kind: 'none', stun: 0 }, shake: 0, hitstop: 0, noSparks: true, gain: 1, knock: 0 },
      stick: {
        ...s, type: 'projectile', fx: 'stick', damage: 48, knock: 320, gain: 4, guardDmg: 12, size: 46, speed: 720, life: .5,
        react: { kind: 'knockdown', vy: -220, knocked: .7, stun: .4 },
      },
    };
    rollParts.set(s, r);
  }
  return r;
}
/** BPM shown over her head: 120 on the first beat, 240 on the last. */
function rollBpm(i: number): number { return Math.round(120 + 120 * Math.min(1, i / (ROLL_MAX - 1))); }

function rollThrow(g: FightGame, f: Fighter, a: Attack, tired: boolean): void {
  const s = a.skill;
  const stick = rollOf(s).stick;
  a.mode = tired ? ROLL.tired : ROLL.throw;
  a.tossAt = a.t;
  a.hold = -1;
  g.projectiles.push({
    owner: f.id, x: f.x + f.facing * 36, y: f.y - 128,
    vx: f.facing * (stick.speed ?? 720), vy: 0, life: stick.life ?? .5, skill: stick, color: f.data.color,
    radius: 16, size: stick.size ?? 46, fx: 'stick', attack: a, hit: new Set(), trail: [], age: 0, solid: false,
  });
}

/** 左右开弓 (「祥子和鼓手有仇」「大喵老师又要把鼓棒敲飞了」): ambidextrous, she drums on the body in front of
 *  her, left and right, faster every beat while the key is down. A tap still plays ROLL_MIN beats. Letting go
 *  throws the front stick on the next beat, so the last strike gets its full cell and the throw lands in time;
 *  holding to the last beat throws it too, and then she drops where she stands. CPUs have no key: a.burst is
 *  the beat count rolled for them at the first beat. a.hold is the latched body. */
function step_stick_roll(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  const mode = a.mode ?? ROLL.roll;
  if (mode === ROLL.throw || mode === ROLL.tired) {
    if (a.t < a.tossAt + ROLL_THROW) return;
    if (mode === ROLL.throw) { a.t = s.duration; return; }
    a.mode = ROLL.slump;
    a.liftAt = a.t;
    g.text('似了……', f.x, f.y - 120, '#e8dcff', 1, 16);
    g.effect('hug-soul', f.x, f.y - 70, '#f4ecff', ROLL_SLUMP + .3, { follow: f.id, ox: 0, oy: -70 });
    return;
  }
  if (mode === ROLL.slump) {
    if (a.t >= a.liftAt + ROLL_SLUMP) a.t = s.duration;
    return;
  }
  if (a.t < s.start) return;
  if (f.controller === null && !a.burst) a.burst = ROLL_MIN + Math.floor(g.random() * (ROLL_MAX - ROLL_MIN + 1));
  const local = a.t - s.start;
  // The next beat is due: past the last one she is spent; past the minimum, a released key throws instead.
  const due = a.shots >= ROLL_MAX ? ROLL_BEATS[ROLL_MAX - 1] + rollGap(ROLL_MAX - 1) : ROLL_BEATS[a.shots];
  if (local < due) return;
  if (a.shots >= ROLL_MAX) { rollThrow(g, f, a, true); return; }
  if (a.shots >= ROLL_MIN && !(f.controller === null ? a.shots < a.burst : attackHeld(g, f))) { rollThrow(g, f, a, false); return; }
  const parts = rollOf(s);
  const i = a.shots++;
  const side = i % 2 ? -1 : 1;
  let o = a.hold >= 0 ? g.fighterById(a.hold) : undefined;
  if (o && (o.hp <= 0 || isInvulnerable(o) || Math.abs(o.x - f.x) > s.range + ROLL_SLIP || Math.abs(o.y - f.y) >= 112)) {
    a.hold = -1;
    o = undefined;
  }
  if (o) {
    hit(g, f, o, parts.tick, { hit: new Set() });
  } else {
    a.hit = new Set();
    applyMelee(g, f, a);
    for (const id of a.hit) {
      const c = g.fighterById(id);
      // A clean first beat latches; a blocked one keeps the next beat a real swing.
      if (c && c.hp > 0 && !c.blocking && c.stun > 0) { a.hold = c.id; o = c; break; }
    }
  }
  if (o) {
    o.vx = 0;
    o.stun = Math.max(o.stun, ROLL_HOLD);
    o.attack = null;
  }
  // The swing comes down from over her shoulder onto their head; the impact star says 咚 or 哒.
  const ix = o ? o.x - f.facing * 14 : f.x + f.facing * (s.range - 20);
  const iy = (o ? o.y : f.y) - 138 + side * 8;
  const sx = f.x - f.facing * (side > 0 ? 4 : 18), sy = f.y - 150;
  g.effect('roll-swoosh', sx, sy, f.data.color, .18, { dir: f.facing, n: i, tx: (ix - sx) * f.facing, ty: iy - sy });
  g.effect('stick-tap', ix, iy, f.data.color, o ? .24 : .16, { n: i, hit: !!o });
  g.effect('stick-bpm', f.x, f.y - 214, f.data.color, rollGap(i) + .06, { follow: f.id, ox: 0, oy: -214, n: rollBpm(i), hit: i === ROLL_MAX - 1 });
}
SCRIPTS['stick-roll'] = Object.assign(SCRIPTS['stick-roll'] ?? {}, { update: step_stick_roll, noMelee: true });

/** 蹭热度: each photo borrows a random 10～40 气 (whole numbers), never more than they have. */
const SELFIE_STEAL_MIN = 10;
const SELFIE_STEAL_MAX = 40;
const SELFIE_EMPTY = 5;
/** 「蹭上睦头人流量也才 8 万播放」: next to 若叶睦 the counter will not go past this. Display only. */
const SELFIE_MUTSUMI_CAP = 8;
const SELFIE_REACH = 46;
/** 蹭热度: the live window sits just over her head. */
const SELFIE_LIVE_Y = 226;
/** Who the counter stalls on. A roster id, not a move name. */
const SELFIE_CAPPED = 'mutsumi';

/** 蹭热度: the phone sits at the top of the stick in her peace-sign cell. Offsets from the fighter origin. */
const SELFIE_PHONE_X = 50;
const SELFIE_PHONE_Y = 168;
/** 蹭热度: the bar they had at the catch, before the hit paid them their own little bit of meter. */
const selfieHad = new WeakMap<Attack, number>();

/** 蹭热度 (「喵梦怎么一点热度都没有」): the selfie-stick lunge and an arm round their shoulder; then the peace
 *  sign, the phone up high looking down at the two of them through a viewfinder, the flash. The photo pops
 *  out and flies up into her live window. Their 气 is the 热度 she borrows — read at the catch, taken at the
 *  shot, a random SELFIE_STEAL_MIN～SELFIE_STEAL_MAX, straight onto her bar, and the counter rolls up a 万 per 气. A foe who had less
 *  than SELFIE_EMPTY gives nothing: grey photo, the counter on 0. Next to 睦 it sticks at 8万. a.mode walks
 *  SELFIE; a.tossAt is the catch; a.shots flips to 1 at the shot. */
function step_selfie(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  const mode = a.mode ?? SELFIE.lunge;
  if (mode === SELFIE.lunge) {
    if (a.t < s.start) return;
    const o = foeAhead(g, f, s.range);
    if (o && Math.abs(o.y - f.y) < 112 && !isInvulnerable(o)) {
      a.hit = new Set();
      // Read the bar before the hit pays them their own little bit of meter.
      const had = o.energy;
      if (hit(g, f, o, s, a)) {
        a.mode = SELFIE.held;
        a.hold = o.id;
        a.tossAt = a.t;
        selfieHad.set(a, had);
        f.x = clamp(o.x - f.facing * SELFIE_REACH, X_MIN, X_MAX);
        const mid = f.x + f.facing * SELFIE_REACH / 2;
        g.effect('selfie-frame', mid, f.y, f.data.color, SELFIE_SNAP + .04, {
          radius: SELFIE_REACH / 2 + 46, tx: f.x + f.facing * SELFIE_PHONE_X - mid, ty: -SELFIE_PHONE_Y,
        });
        return;
      }
    }
    f.x = clamp(f.x + f.facing * (s.speed ?? 640) * dt, X_MIN, X_MAX);
    if (a.t >= s.start + SELFIE_LUNGE || f.x <= X_MIN || f.x >= X_MAX) {
      // A photo of nobody: the counter comes up anyway and stays on 0.
      a.mode = SELFIE.whiff;
      g.effect('selfie-flash', f.x + f.facing * SELFIE_PHONE_X, f.y - SELFIE_PHONE_Y, '#ffffff', .3, { radius: 50 });
      g.effect('selfie-live', f.x, f.y - SELFIE_LIVE_Y, f.data.color, 1.2, { follow: f.id, ox: 0, oy: -SELFIE_LIVE_Y, n: 0, hit: false });
      a.t = Math.max(a.t, s.duration - SELFIE_TAIL);
    }
    return;
  }
  if (mode !== SELFIE.held) return;
  const o = g.fighterById(a.hold);
  if (!o || o.hp <= 0 || a.t >= a.tossAt + SELFIE_HOLD) {
    a.mode = SELFIE.done;
    a.hold = -1;
    a.t = Math.max(a.t, s.duration - SELFIE_TAIL);
    return;
  }
  o.x = clamp(f.x + f.facing * SELFIE_REACH, X_MIN, X_MAX);
  o.y = FLOOR;
  o.vx = 0;
  o.vy = 0;
  o.knocked = 0;
  o.stun = Math.max(o.stun, .2);
  if (a.shots > 0 || a.t < a.tossAt + SELFIE_SNAP) return;
  // The shot.
  a.shots = 1;
  const had = selfieHad.get(a) ?? 0;
  const roll = SELFIE_STEAL_MIN + Math.floor(g.random() * (SELFIE_STEAL_MAX - SELFIE_STEAL_MIN + 1));
  const take = had >= SELFIE_EMPTY ? Math.min(roll, Math.floor(o.energy)) : 0;
  if (take > 0) {
    o.energy = clamp(o.energy - take, 0, o.energyMax);
    gainEnergy(f, take);
    g.text(`-${take} 气`, o.x, o.y - 135, '#ffd27a', .7, 16);
  }
  const views = o.data.id === SELFIE_CAPPED ? Math.min(take, SELFIE_MUTSUMI_CAP) : take;
  const px = f.x + f.facing * SELFIE_PHONE_X, py = f.y - SELFIE_PHONE_Y;
  const mid = (f.x + o.x) / 2;
  g.effect('selfie-flash', px, py, '#ffffff', .32, { radius: 70 });
  g.flash = Math.max(g.flash, .06);
  g.hitstop = Math.max(g.hitstop, .05);
  g.effect('selfie-photo', mid, f.y - 92, f.data.color, .7, { dir: f.facing, tx: f.x - mid, ty: -SELFIE_LIVE_Y + 92, hit: take > 0 });
  g.effect('selfie-live', f.x, f.y - SELFIE_LIVE_Y, f.data.color, 1.8, { follow: f.id, ox: 0, oy: -SELFIE_LIVE_Y, n: views, hit: take > 0, t0: SELFIE_HOLD - SELFIE_SNAP });
  if (!take) g.text('热度 0', f.x, f.y - SELFIE_LIVE_Y - 44, '#c9c4d8', 1.2, 16);
}
SCRIPTS['selfie'] = Object.assign(SCRIPTS['selfie'] ?? {}, { update: step_selfie, noMelee: true });

/** 喵姆喵姆: the heart's reach and how long it holds them; the four syllables, one per paw. */
const PAW_CHARM_STUN = .75;
const PAW_SYLLABLES = ['喵', '姆', '喵', '姆'];
const PAW_REACH = 170;
/** 「因为名字太像猫叫被乐奈当成猫逗了」: 要乐奈 gets a teaser over her head instead of the heart. A roster id. */
const PAW_TEASED = 'rana';
const pawParts = new WeakMap<Skill, { charm: Skill; paw: Skill; last: Skill }>();
function pawOf(s: Skill): { charm: Skill; paw: Skill; last: Skill } {
  let p = pawParts.get(s);
  if (!p) {
    p = {
      charm: { ...s, finale: undefined, damage: 6, gain: 3, react: { kind: 'pin', stun: PAW_CHARM_STUN, holdStill: true } },
      paw: { ...s, finale: undefined },
      last: { ...s, ...s.finale, finale: undefined },
    };
    pawParts.set(s, p);
  }
  return p;
}

/** 喵姆喵姆: where her head and hip sit in each O cell, from the fighter origin (x facing-local). */
const PAW_HEAD = [[-8, -162], [-10, -158], [14, -136]] as const;
const PAW_HIP = [[-12, -84], [-14, -84], [-6, -70]] as const;
/** 喵姆喵姆: the big last swing holds this long before the settle (or before the stranded pose, on a miss). */
const PAW_GAP_TAIL = .12;
const pawEars = new WeakMap<Attack, Effect>();

/** 喵姆喵姆 (「扣你几喵姆喵姆～」): paws at her cheeks, head tilted, and a little burst of hearts comes off her.
 *  The nearest foe in front it reaches cleanly is charmed and pinned; four paws then land on the four
 *  syllables, the last one shoving them off. Blocked or missed, the four paws swipe the air and she is
 *  left holding the cute pose. a.mode walks PAW; a.hold is the charmed body. */
function step_nyamu_paw(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  // The cat ears and tail ride the cell that is up; the script tops their life up every frame.
  let ears = pawEars.get(a);
  if (!ears) {
    ears = g.effect('cat-ears', f.x, f.y, f.data.color, .1, { follow: f.id, dir: f.facing, t0: 0 });
    ears.max = 10;
    pawEars.set(a, ears);
  }
  const row = pawRow(a.t, s.start, a.mode ?? PAW.pose);
  const [hx, hy] = PAW_HEAD[row], [kx, ky] = PAW_HIP[row];
  const lift = f.data.view.kind === 'sprite' ? f.data.view.lift ?? 0 : 0;
  ears.ox = f.facing * hx; ears.oy = hy - lift;
  ears.tx = kx - hx; ears.ty = ky - hy;
  ears.life = .1;
  ears.t0 = a.t;
  if (a.t < s.start) return;
  const parts = pawOf(s);
  if (!a.emitted) {
    a.emitted = true;
    g.text(s.name, f.x, f.y - 190, f.data.color, .65, 17);
    g.effect('paw-charm', f.x + f.facing * 30, f.y - 150, '#c86bd6', .5, { dir: f.facing, radius: s.range });
    a.mode = PAW.failed;
    const o = foeAhead(g, f, s.range);
    if (o && Math.abs(o.y - f.y) < 112) {
      a.hit = new Set();
      if (hit(g, f, o, parts.charm, a) && !o.blocking && o.stun > 0) {
        a.mode = PAW.charmed;
        a.hold = o.id;
        const teased = o.data.id === PAW_TEASED;
        g.effect(teased ? 'cat-teaser' : 'paw-heart', o.x, o.y - 196, teased ? '#ffcf5a' : '#c86bd6', PAW_CHARM_STUN + .2, { follow: o.id, ox: 0, oy: -196 });
        if (teased) g.text('猫……', o.x, o.y - 236, '#77DD77', .9, 16);
      }
    }
  }
  const local = a.t - s.start;
  while (a.shots < PAW_HITS && local >= pawTime(a.shots)) {
    const i = a.shots++;
    const last = i === PAW_HITS - 1;
    const side = i % 2 ? -1 : 1;
    const o = a.mode === PAW.charmed ? g.fighterById(a.hold) : undefined;
    const live = !!o && o.hp > 0 && Math.abs(o.x - f.x) < PAW_REACH && Math.abs(o.y - f.y) < 112;
    if (live) {
      a.hit = new Set();
      hit(g, f, o!, last ? parts.last : parts.paw, a);
      g.effect('paw-print', o!.x - f.facing * 6 + side * 8, o!.y - 110 - i * 10, '#c86bd6', last ? .55 : .4, { dir: side, heavy: last });
    }
    const cx = live ? o!.x - f.facing * 10 : f.x + f.facing * 86;
    g.effect('paw-claw', cx, f.y - 110 + side * 10, '#c86bd6', .26, { dir: f.facing * side, n: i, hit: live, heavy: last });
    g.text(PAW_SYLLABLES[i], cx + f.facing * (side * 14), f.y - 196 - i * 6, '#f3c6ff', .4, 20 + (last ? 8 : 0));
  }
  if (a.shots < PAW_HITS) return;
  const end = pawTime(PAW_HITS - 1) + (a.mode === PAW.failed ? PAW_GAP_TAIL + PAW_FAIL : PAW_GAP_TAIL);
  if (local >= end) a.t = s.duration;
}
SCRIPTS['nyamu-paw'] = Object.assign(SCRIPTS['nyamu-paw'] ?? {}, { update: step_nyamu_paw, noMelee: true, skipCount: true });

/* ---- 丰川祥子 ---- */
/* The pictures live in src/render/sakikoFx.ts; here is only when and where they are stamped. */

const SAKI_GOLD = '#e8c873';
const SAKI_ICE = '#bcd4ff';

/** 白祥's blast: the same move, scaled up into the knockdown. Cached per skill so the shot never allocates. */
const shiroOf = new WeakMap<Skill, Skill>();
function shiroSkill(s: Skill): Skill {
  let b = shiroOf.get(s);
  if (!b) {
    b = { ...s, damage: 60, knock: 420, react: { kind: 'knockdown', vy: -320, knocked: .7 }, shake: 10, hitstop: .1 };
    shiroOf.set(s, b);
  }
  return b;
}

/** 忘却之影: one shove ring around `x`, everyone in it hit once by the move itself. */
function oblivionPulse(g: FightGame, f: Fighter, a: Attack, x: number): void {
  a.hit = new Set();
  for (const o of g.opponents(f)) {
    if (Math.abs(o.x - x) < OBLIVION.pulse && Math.abs(o.y - f.y) < 140) hit(g, f, o, a.skill, a, x);
  }
  g.effect('saki-moon-ring', x, FLOOR, SAKI_ICE, .55, { radius: OBLIVION.pulse });
}

/** 忘却之影 (Oblivionis, 「软弱的我已经死了」): she blinks ahead and the gentle 白祥 of the CRYCHIC days
 *  stays where she stood. Both ends shove; the phantom goes off OBLIVION.fuse later. The pose wears
 *  `poise` (霸体) for the whole cast. a.mode: 0 the flourish, 1 after the blink. */
function step_oblivion(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  if ((a.mode ?? 0) !== 0 || a.t < s.start) return;
  a.mode = 1;
  const from = f.x;
  oblivionPulse(g, f, a, from);
  // The 白祥 stands on her own foot line: same height and the same lift as her sprite.
  const view = f.data.view.kind === 'sprite' ? f.data.view : undefined;
  g.projectiles.push({
    owner: f.id, x: from, y: FLOOR - (view?.lift ?? 0), vx: 0, vy: 0, life: OBLIVION.fuse + .05, age: 0,
    skill: shiroSkill(s), color: '#cfe0ff', radius: 0, size: view?.height ?? 181,
    fx: 'shiro', attack: a, hit: new Set(), trail: [], solid: false, face: f.facing,
  });
  // Two frozen pale copies of her along the line she cuts — enough to read the blink, no more.
  const clip = clipFor(f);
  const to = clamp(from + f.facing * OBLIVION.blink, X_MIN, X_MAX);
  for (let i = 1; i <= 2; i++) {
    const u = i / 3;
    g.effect('ghost', from + (to - from) * u, f.y, f.data.color, .18 + u * .22,
      { fighter: f.id, alpha: .55 - u * .2, tint: SAKI_ICE, sheet: clip.sheet, col: clip.col, row: clip.row, facing: f.facing });
  }
  f.x = to;
  g.effect('saki-blink', from, f.y - 92, SAKI_ICE, .45, { tx: to - from, dir: f.facing });
  oblivionPulse(g, f, a, f.x);
  g.shake = Math.max(g.shake, 4);
}

/** The 白祥 stands still and unhittable until the fuse, then one blast over a wide disc. */
function shot_shiro(g: FightGame, p: Projectile): boolean {
  if (p.returned || p.age < OBLIVION.fuse) return true;
  p.returned = true;
  p.life = 0;
  const owner = g.fighterById(p.owner);
  if (owner && owner.hp > 0) {
    for (const o of g.opponents(owner)) {
      if (Math.hypot(o.x - p.x, o.y - p.y) < OBLIVION.blast) hit(g, owner, o, p.skill, p, p.x);
    }
  }
  g.effect('saki-shiro-blast', p.x, FLOOR, SAKI_ICE, .95, { radius: OBLIVION.blast });
  g.sparks(p.x, p.y - 90, '#e8eefc', 12, 1.4);
  g.shake = Math.max(g.shake, 10);
  g.flash = Math.max(g.flash, .07);
  return true;
}
SCRIPTS['oblivion'] = Object.assign(SCRIPTS['oblivion'] ?? {}, { update: step_oblivion, customDash: true, poise: true });
SCRIPTS['shiro'] = Object.assign(SCRIPTS['shiro'] ?? {}, { shot: shot_shiro, trail: 0 });

/** 神威 (「我来成为神明」, 怪力少女): light falls on her and a seal gathers under her through the windup;
 *  one ladylike stomp and the floor all round her heaves. The generic radial stamp does the hit. */
SCRIPTS['divine'] = Object.assign(SCRIPTS['divine'] ?? {}, {
  poise: true,
  // First frame of the move (a.mode unset): the seal and the cylinder of light. Never owns the frame.
  update(g: FightGame, f: Fighter, a: Attack) {
    if (a.mode !== undefined) return;
    a.mode = 0;
    const s = a.skill;
    g.effect('saki-octagram', f.x, FLOOR, SAKI_GOLD, s.start + .45, { radius: s.range, t0: s.start });
    // The cylinder of light round her, in two layers so she stands inside it.
    for (const type of ['saki-rise', 'saki-rise-front']) {
      g.effect(type, f.x, FLOOR, SAKI_GOLD, s.start + .2, { radius: 62, follow: f.id, ox: 0, oy: FLOOR - f.y });
    }
  },
  // The force is unseen: no sparks, no flash. The air bends, the floor trembles, and whoever it found
  // is lifted with a ripple round them (a.hit already holds them — the stamp ran first).
  flash(g: FightGame, f: Fighter, a: Attack) {
    g.effect('divine-quake', f.x, FLOOR, f.data.color, .6, { radius: a.skill.range });
    g.effect('saki-pressure', f.x, f.y - 90, '#000000', .4);
    for (const id of a.hit) {
      const o = g.fighterById(id);
      if (o) g.effect('saki-lift', o.x, o.y - 90, '#ffffff', .4, { follow: o.id, ox: 0, oy: -90 });
    }
    g.shake = Math.max(g.shake, 7);
  },
});

/** 双月轮舞 (《ふたつの月》): out a fixed run, turn, and back past where she started before the brake.
 *  The hit list clears at the turn, so the way home can land again. a.anchor is the start, a.liftAt the turn.
 *  Blue moons out, silver home; an eclipse at the turn and two crossed moons where she stops. */
function step_twin_moon(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  if (a.t < s.start) return;
  const mode = a.mode ?? TWIN_PHASE.out;
  const speed = s.speed ?? 950;
  if (mode === TWIN_PHASE.brake) {
    const left = Math.max(0, s.duration - a.t) / TWIN_MOON.brake;
    f.x = clamp(f.x + f.facing * speed * .35 * left * dt, X_MIN, X_MAX);
    return;
  }
  const moon = mode === TWIN_PHASE.out ? f.data.color : '#dfe6f5';
  // Never let the clock run out mid-run: the brake owns the last TWIN_MOON.brake seconds.
  a.t = Math.min(a.t, s.duration - TWIN_MOON.brake - .01);
  // That frozen clock means the run ends only on distance. Anything that holds her in place (a body she
  // could not pass, a push, a pin) would leave her stuck forever: no headway for a moment counts as a wall.
  // runX is where she stood at the start of the last step: the gap to now is her real headway after every push.
  if (a.runX !== undefined && dt > 0) a.stall = Math.abs(f.x - a.runX) < speed * dt * .3 ? (a.stall ?? 0) + dt : 0;
  a.runX = f.x;
  f.x = clamp(f.x + f.facing * speed * dt, X_MIN, X_MAX);
  // A Set keeps insertion order, so the ids past `before` are exactly the ones this step hit.
  const before = a.hit.size;
  applyMelee(g, f, a);
  if (a.hit.size > before) {
    let i = 0;
    for (const id of a.hit) {
      if (i++ < before) continue;
      const o = g.fighterById(id);
      if (o) g.effect('saki-moon-cut', o.x, o.y - 96, moon, .32, { dir: f.facing, radius: 54 });
    }
  }
  if (Math.floor(a.t * 16) !== Math.floor((a.t - dt) * 16)) {
    g.effect('twin-moon', f.x - f.facing * 30, f.y - 96, moon, .36, { dir: f.facing, radius: 70 });
  }
  if (Math.floor(a.t * 14) !== Math.floor((a.t - dt) * 14)) {
    g.effect('ghost', f.x - f.facing * 22, f.y, f.data.color, .26, { fighter: f.id, alpha: .4, tint: moon });
  }
  const wall = f.x <= X_MIN || f.x >= X_MAX || (a.stall ?? 0) > TWIN_STALL;
  if (mode === TWIN_PHASE.out) {
    if (Math.abs(f.x - a.anchor) < TWIN_MOON.out && !wall) return;
    a.mode = TWIN_PHASE.back;
    a.liftAt = f.x;
    f.facing = (-f.facing) as 1 | -1;
    a.hit = new Set();
    a.stall = 0;
    g.effect('saki-eclipse', f.x, f.y - 96, '#ffffff', .6, { radius: 52 });
    g.shake = Math.max(g.shake, 4);
    return;
  }
  const home = Math.abs(a.liftAt - a.anchor) + TWIN_MOON.over;
  if (Math.abs(f.x - a.liftAt) < home && !wall) return;
  a.mode = TWIN_PHASE.brake;
  a.t = Math.max(a.t, s.duration - TWIN_MOON.brake);
  g.effect('saki-crossmoon', f.x + f.facing * 20, f.y - 96, '#ffffff', .5, { radius: 62 });
}
/** Seconds without headway before the run turns (out) or brakes (home). */
const TWIN_STALL = .2;
SCRIPTS['twin-moon'] = Object.assign(SCRIPTS['twin-moon'] ?? {}, {
  update: step_twin_moon, customDash: true,
  passThrough: (a: Attack) => a.t >= a.skill.start && (a.mode ?? TWIN_PHASE.out) !== TWIN_PHASE.brake,
});

/** 血月的奏鸣: the house goes black under a rising blood moon, a red light falls on her and the music
 *  pours out of her hands as a staff across the stage. Her own super entrance replaces the stock square. */
function cast_blood(g: FightGame, f: Fighter): void {
  const s = f.attack?.skill;
  const dur = s?.duration ?? 2.8;
  // Notes outlive the pose. Lock gains until the last one expires, so a hit, a block
  // or the rush bonus cannot feed the bar while any note is still in the air.
  if (s) {
    const count = s.count ?? 1;
    const flight = s.start + Math.max(0, count - 1) * (s.interval ?? 0) + (s.life ?? 0);
    addMod(f, 'noGain', flight, { max: true });
  }
  g.effect('blood-moon', W / 2, H / 2, '#e5243b', dur + .4);
  g.effect('blood-spot', f.x, FLOOR, '#e5243b', dur + .1, { follow: f.id, ox: 0, oy: FLOOR - f.y });
  g.effect('blood-staff', f.x + f.facing * 34, f.y - 100, '#e5243b', dur - (s?.start ?? .4) + .2,
    { follow: f.id, ox: f.facing * 34, oy: -100, dir: f.facing });
  g.flash = Math.max(g.flash, .06);
  g.shake = Math.max(g.shake, 6);
  // The classic super cut-in: the camera snaps a little closer on her and eases back out.
  g.effect('super-zoom', f.x, f.y - 90, '#000000', .75, { radius: 1.14 });
  g.audio.play('blood-intro', f.id);
}

/** Slow red notes off the two keyboards, each at its own random climb, so the volley fans out.
 *  The rolls go through g.random so both ends of an online match draw the same fan. */
function volley_blood(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  const count = s.count ?? 1;
  while (a.shots < count && a.t >= s.start + a.shots * (s.interval ?? .13)) {
    if (a.shots === 0) {
      repel(g, f, BLOOD.repel, 420, .3);
      g.effect('saki-moon-ring', f.x, FLOOR, '#ff6a7d', .55, { radius: BLOOD.repel });
    }
    const last = a.shots >= count - 1;
    const prev = a.skill;
    a.skill = withFinale(s, last);
    const p = spawnShot(g, f, a, -20 + g.random() * 24, a.shots);
    a.skill = prev;
    const ang = (BLOOD.low + g.random() * (BLOOD.high - BLOOD.low)) * Math.PI / 180;
    const speed = s.speed ?? 300;
    p.x += f.facing * 24;
    p.vx = f.facing * Math.cos(ang) * speed;
    p.vy = -Math.sin(ang) * speed;
    p.color = '#e5243b';
    p.wave = g.random() * Math.PI * 2;
    g.effect('blood-flash', p.x, p.y, '#e5243b', .22);
    g.audio.play(`blood-${a.shots}`, f.id);
    a.shots++;
    if (last) {
      g.audio.play('blood-end', f.id);
      g.effect('blood-finale', f.x, FLOOR, '#e5243b', 1, { radius: 520 });
      g.shake = Math.max(g.shake, 10);
      g.flash = Math.max(g.flash, .06);
    }
  }
}

/** The bob rides on top of the straight line; touch and landing stay the kernel's. */
function after_blood(_g: FightGame, p: Projectile, dt: number): boolean {
  p.y += Math.cos(p.age * BLOOD.bobRate + (p.wave ?? 0)) * BLOOD.bob * dt;
  return false;
}
SCRIPTS['blood-note'] = Object.assign(SCRIPTS['blood-note'] ?? {}, {
  cast: cast_blood, volley: volley_blood, after: after_blood, trail: 48, noSuperFx: true,
  pulse(g: FightGame, p: Projectile, target: Fighter) { g.effect('blood-hit', p.x, Math.min(p.y, target.y - 40), '#e5243b', .45); },
});


/* ---- 四宫宁月 (一家Dumb Rock!, Key.) — 状态异常. Every move is a household accident in her hands, and each
   accident lays a different status (烧焦 / 冻僵 → 冻住 / 混乱); the super lets all three happen at once and pays
   out on the statuses they already carried. The statuses themselves are data (Skill.status) and their looks
   are marks (src/render/statusMarks.ts); these scripts only stage the accidents. ---- */

/** 锡纸加热实验: the crumpled foil crackles as it flies; where it lands, a small fire pops. */
SCRIPTS['foil-spark'] = Object.assign(SCRIPTS['foil-spark'] ?? {}, {
  trail: 5,
  pulse(g: FightGame, p: Projectile, target: Fighter) {
    g.effect('foil-pop', p.x, Math.min(p.y, target.y - 60), '#ff9a3c', .42, { radius: 40 });
  },
});

/** 一人一半: she bites her half the moment she throws; the other half sinks a little as it flies. */
const POPSICLE_HEAL = 30;
const POPSICLE_SINK = 190;
/** Her face and mouth, as shares of the drawn body height (150 for her), so the glint, the stars and the
 *  bite stay on her face if the height is retuned. */
const shizukuFaceY = (f: Fighter) => (f.data.view.kind === 'sprite' ? f.data.view.height : 181) * .88;
const shizukuMouthY = (f: Fighter) => (f.data.view.kind === 'sprite' ? f.data.view.height : 181) * .83;
SCRIPTS['popsicle'] = Object.assign(SCRIPTS['popsicle'] ?? {}, {
  trail: 6,
  emit(g: FightGame, f: Fighter, a: Attack) {
    spawnShot(g, f, a);
    const before = f.hp;
    f.hp = Math.min(f.data.hp, f.hp + POPSICLE_HEAL);
    if (f.hp > before) g.text('+' + Math.round(f.hp - before), f.x, f.y - 160, '#9dff9a', .7, 18);
    const my = shizukuMouthY(f);
    g.effect('popsicle-bite', f.x + f.facing * 14, f.y - my, '#e9f6ff', .5, { follow: f.id, ox: f.facing * 14, oy: -my, dir: f.facing });
  },
  shot(_g: FightGame, p: Projectile, dt: number) {
    p.vy += POPSICLE_SINK * dt;
    return false;
  },
  after(g: FightGame, p: Projectile) {
    if (p.y >= FLOOR - 4) {
      p.life = 0;
      g.effect('popsicle-hit', p.x, FLOOR - 10, '#d9f1ff', .35, { radius: 26 });
      return true;
    }
    return false;
  },
  pulse(g: FightGame, p: Projectile, target: Fighter) {
    g.effect('popsicle-hit', p.x, Math.min(p.y, target.y - 60), '#d9f1ff', .4, { radius: 38 });
  },
});

/** 社交派对的微笑 (第 12 话: 「遇到不好回答的问题，妈妈就教我摆出这个表情」). She stands with the party smile.
 *  A melee swing into it does nothing to her: whoever swung is left 混乱 for long (Skill.counterStatus) and she
 *  keeps smiling — no strike back. Nobody swings: at the end of the window she curtsies, and the small flat
 *  push at her feet leaves anyone close 混乱 for a moment (Skill.status), with no damage. a.mode 1 is caught. */
const SMILE_TAIL = .3;
const SMILE_INVULN = .25;
function step_smile(g: FightGame, f: Fighter, a: Attack): void {
  const s = a.skill;
  if (!a.emitted) {
    a.emitted = true;
    g.text(s.name, f.x, f.y - 190, f.data.color, .65, 17);
    const fy = shizukuFaceY(f);
    g.effect('smile-glint', f.x + f.facing * 10, f.y - fy, '#ffffff', s.start, { follow: f.id, ox: f.facing * 10, oy: -fy, dir: f.facing });
  }
  if ((a.mode ?? 0) !== 0 || a.shots > 0 || a.t < s.start) return;
  a.shots = 1;
  g.effect('curtsy-ring', f.x + f.facing * s.range * .5, FLOOR, f.data.color, .4, { dir: f.facing, radius: s.range * .6 });
  for (const o of g.opponents(f)) {
    if (o.hp <= 0 || isInvulnerable(o) || o.echo) continue;
    const gap = (o.x - f.x) * f.facing;
    if (gap < -20 || gap > s.range || Math.abs(o.y - f.y) > 110) continue;
    o.vx = f.facing * (s.knock ?? 220);
    const guarded = o.blocking && o.facing === -f.facing && o.guard > 0;
    if (guarded) {
      guardFlash(g, o, o.x - f.facing * 30, -f.facing);
      g.text('格挡', o.x, o.y - 170, '#91eaff', .35, 16);
      continue;
    }
    extendStatus(g, f, o, s.statusExtend ?? 0);
    applyStatus(g, f, o, s);
  }
}
function counter_smile(g: FightGame, f: Fighter, attacker: Fighter, a: Attack): void {
  const s = a.skill;
  a.mode = 1;
  a.hold = attacker.id;
  a.t = Math.max(a.t, s.duration - SMILE_TAIL);
  dropFx(g, f, 'smile-glint');
  f.invuln = Math.max(f.invuln, SMILE_INVULN);
  extendStatus(g, f, attacker, s.statusExtend ?? 0);
  applyStatus(g, f, attacker, s, s.counterStatus);
  const fy = shizukuFaceY(f);
  g.effect('smile-flash', f.x + f.facing * 10, f.y - fy, '#ffffff', .5, { follow: f.id, ox: f.facing * 10, oy: -fy, dir: f.facing });
  g.hitstop = Math.max(g.hitstop, .05);
}
SCRIPTS['princess-smile'] = Object.assign(SCRIPTS['princess-smile'] ?? {}, {
  update: step_smile, counter: counter_smile, noMelee: true,
});

/** 世界如此广阔 (「世界真是广阔啊」, and B 站: 「家团最危险、最不稳定、最容易爆炸的成员」). Hands together, stars in her
 *  eyes; a short dash to find someone. Then three accidents go off beside them, one at a time, while she stares:
 *  the microwave (烧焦), the fridge (冻僵), the washing machine (混乱) — each segment lays the status of the same
 *  index in Skill.status. The suds from the washer burst and throw them: the finale pays statusBonus.per for every
 *  status kind they carried when she caught them, so the accidents she just caused never count.
 *  A dash that catches nobody sets the kitchen off anyway, WIDE_ZONE_AHEAD in front of where it stopped: nobody is
 *  pinned, and each blast and the burst reach whoever stands within WIDE_ZONE_R then; each target's bonus reads
 *  what they carried the first time the kitchen reached them. a.mode walks WIDE; a.liftAt is when the dash
 *  started (anchor stays a world x — it used to hold that timestamp); a.tossAt is the catch or the dash's end;
 *  a.anchor is where the kitchen stands; a.hold is the caught body, or -1 for the open kitchen. */
const bits = (m: number) => { let n = 0; for (; m; m &= m - 1) n++; return n; };
interface WideRun {
  /** Which way the appliances stand, ±1. */
  side: number;
  /** Status mask at the catch. The open kitchen stores per-body masks in seen instead. */
  mask: number;
  seen: Map<number, number> | null;
}
const wideRun = new WeakMap<Attack, WideRun>();
function placeWide(a: Attack, x: number, facing: number, mask = 0): void {
  const room = facing > 0 ? X_MAX - x : x - X_MIN;
  wideRun.set(a, { side: room >= WIDE_SLOT + 40 ? facing : -facing, mask, seen: null });
}
/** ponytail: one scratch list for the open kitchen. hit() does not re-enter step_wideWorld.
 *  Ceiling is a handful of bodies; a second kitchen in the same call would need its own list. */
const wideHits: Fighter[] = [];
function fillWide(g: FightGame, f: Fighter, a: Attack, run: WideRun): void {
  let seen = run.seen;
  if (!seen) run.seen = seen = new Map();
  wideHits.length = 0;
  for (const o of g.opponents(f)) {
    if (o.hp <= 0 || o.echo || isInvulnerable(o)) continue;
    if (Math.abs(o.x - a.anchor) > WIDE_ZONE_R || Math.abs(o.y - FLOOR) > 170) continue;
    if (!seen.has(o.id)) seen.set(o.id, statusMask(o));
    wideHits.push(o);
  }
}
/** Per segment: the caught version pins them for the next accident; the open kitchen only staggers, so
 *  whoever walked in can still walk back out between blasts. finale.damage is written per target;
 *  hit() reads it before returning. */
const wideParts = new WeakMap<Skill, { held: Skill[]; open: Skill[]; finale: Skill }>();
function wideKit(s: Skill): { held: Skill[]; open: Skill[]; finale: Skill } {
  let parts = wideParts.get(s);
  if (!parts) {
    const cut = (react: Skill['react']) => [0, 1, 2].map(k => ({
      ...s, finale: undefined, knock: 0, status: s.status?.[k] ? [s.status[k]] : undefined, react,
    }) as Skill);
    parts = {
      held: cut({ kind: 'pin', stun: .7, holdStill: true }),
      open: cut({ kind: 'stand', stun: .3 }),
      finale: { ...s, ...s.finale, finale: undefined, status: undefined, damage: s.finale?.damage ?? s.damage },
    };
    wideParts.set(s, parts);
  }
  return parts;
}
function step_wideWorld(g: FightGame, f: Fighter, a: Attack, dt: number): void {
  const s = a.skill;
  const mode = a.mode ?? WIDE.pray;
  if (mode === WIDE.pray) {
    if (!a.emitted) {
      a.emitted = true;
      const fy = shizukuFaceY(f);
      g.effect('wide-eyes', f.x + f.facing * 8, f.y - fy, '#fff3a8', s.start + WIDE_DASH, { follow: f.id, ox: f.facing * 8, oy: -fy, dir: f.facing });
    }
    f.vx = 0;
    if (a.t >= s.start) { a.mode = WIDE.dash; a.liftAt = a.t; }
    return;
  }
  if (mode === WIDE.dash) {
    f.x = clamp(f.x + f.facing * (s.speed ?? 820) * dt, X_MIN, X_MAX);
    const o = foeAhead(g, f, s.range);
    if (o && Math.abs(o.y - f.y) < 170 && !isInvulnerable(o)) {
      a.mode = WIDE.held;
      a.hold = o.id;
      a.tossAt = a.t;
      a.anchor = o.x;
      // The bonus reads what they carried before any of her accidents.
      placeWide(a, o.x, f.facing, statusMask(o));
      o.attack = null;
      o.vx = 0;
      o.vy = 0;
      o.knocked = 0;
      o.stun = Math.max(o.stun, .4);
      retainEscape(o, true);
      g.hitstop = Math.max(g.hitstop, .06);
      return;
    }
    if (a.t >= a.liftAt + WIDE_DASH || f.x <= X_MIN || f.x >= X_MAX) {
      // Nobody caught: the kitchen goes off in front of her anyway, for whoever walks into it.
      a.mode = WIDE.held;
      a.hold = -1;
      a.tossAt = a.t;
      a.anchor = clamp(f.x + f.facing * WIDE_ZONE_AHEAD, X_MIN, X_MAX);
      placeWide(a, a.anchor, f.facing);
      g.effect('wide-zone', a.anchor, FLOOR, f.data.color, WIDE_POP + .2, { radius: WIDE_ZONE_R });
    }
    return;
  }
  if (mode !== WIDE.held) return;
  f.vx = 0;
  const open = a.hold < 0;
  const o = open ? undefined : g.fighterById(a.hold);
  const lt = a.t - a.tossAt;
  const run = wideRun.get(a);
  const side = run?.side ?? f.facing;
  if (!open && (!o || o.hp <= 0)) {
    a.mode = WIDE.tail;
    a.t = Math.max(a.t, s.duration - WIDE_TAIL);
    return;
  }
  if (o) {
    // Pinned where she caught them, facing her, while the kitchen goes off round them.
    // This runs before the finale, so the launch's velocity is not wiped on the same frame.
    o.x = a.anchor;
    o.vx = 0;
    if (o.y >= FLOOR - .5) o.vy = 0;
    o.knocked = 0;
    o.stun = Math.max(o.stun, .3);
    o.attack = null;
  }
  const kit = wideKit(s);
  const slot = clamp(a.anchor + side * WIDE_SLOT, X_MIN - 40, X_MAX + 40);
  while (a.shots < WIDE_DROPS.length * 2) {
    const i = a.shots >> 1;
    const blast = (a.shots & 1) === 1;
    const at = WIDE_DROPS[i] + (blast ? WIDE_BLAST : 0);
    if (lt < at) break;
    if (!blast) {
      g.effect('wide-appliance', slot, FLOOR, f.data.color, WIDE_APPLIANCE_LIFE, { n: i, dir: -side });
      if (i === 2) g.effect('wide-foam', a.anchor, FLOOR, '#ffffff', WIDE_POP - WIDE_DROPS[2] + .1, { dir: -side, t0: WIDE_BLAST });
    } else {
      const skill = (open ? kit.open : kit.held)[i];
      if (o) { a.hit.clear(); hit(g, f, o, skill, a); }
      else if (run) {
        fillWide(g, f, a, run);
        for (let n = 0; n < wideHits.length; n++) { a.hit.clear(); hit(g, f, wideHits[n], skill, a); }
      }
      g.effect(i === 0 ? 'wide-sparks' : i === 1 ? 'wide-cold' : 'wide-bubbles', slot, FLOOR, f.data.color, .5, { dir: -side, tx: a.anchor - slot });
      g.shake = Math.max(g.shake, 5);
    }
    a.shots++;
  }
  if (lt < WIDE_POP) return;
  const per = s.statusBonus?.per ?? 0;
  const base = s.finale?.damage ?? s.damage;
  let shown = 0;
  if (o) {
    shown = run?.mask ?? 0;
    kit.finale.damage = base + per * bits(shown);
    a.hit.clear();
    hit(g, f, o, kit.finale, a);
  } else if (run) {
    fillWide(g, f, a, run);
    for (let n = 0; n < wideHits.length; n++) {
      const t = wideHits[n];
      const mask = run.seen?.get(t.id) ?? 0;
      shown |= mask;
      kit.finale.damage = base + per * bits(mask);
      a.hit.clear();
      hit(g, f, t, kit.finale, a);
    }
  }
  g.effect('wide-pop', a.anchor, FLOOR - 70, '#ffffff', .7, { n: shown, radius: 90 });
  g.shake = Math.max(g.shake, 12);
  g.flash = Math.max(g.flash, .08);
  a.mode = WIDE.tail;
  a.t = Math.max(a.t, s.duration - WIDE_TAIL);
}
SCRIPTS['wide-world'] = Object.assign(SCRIPTS['wide-world'] ?? {}, {
  update: step_wideWorld, noMelee: true, skipCount: true, poise: true,
});

/* ---- MASKING（佐藤益木）: src/game/masking.ts ---- */

/* ---- 花园多惠: src/game/tae.ts ---- */

/* ---- 今井莉莎: src/game/lisa.ts ---- */
