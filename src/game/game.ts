import type { CharacterData, FinaleSpec, Skill, StageData } from '../data/types.ts';
import type { Attack, Fighter } from './fighter.ts';
import { holdUlt, inUlt } from './ult.ts';
import { DECAY_TIMERS, dropForm, formTune, gainEnergy, makeFighter, meterCap, skillsOf } from './fighter.ts';
import { AIR_SKILLS } from '../data/skills.ts';
import { bandMembers, ROSTER_BY_ID } from '../data/characters.ts';
import { advanceAnim } from './animState.ts';
import { dreadMul, easeSealSwells, effectSettled, ESCAPE_INVULN, rainbowRoll, stepHeart, stepProjectiles, updateAttack } from './combat.ts';
import { addMod, atkMul, clearMod, has, jumpMul, moveSign, regenPerSec, speedMul, tickMods } from './mods.ts';
import { endFollow, followLeader, settleRootMark, tickStatus } from './status.ts';
import { CAST_WATCHERS, SCRIPTS, STEP_WATCHERS } from './scripts.ts';
import { stepAI, noteCast } from './ai.ts';
import { beginDomain as openDomain, stepDomains, type Domain } from './domains.ts';
import { COMBO_DECAY, COMBO_ESCAPE, CONTROLS, FLOOR, GRAVITY, INPUT_BUFFER, MINION_BAND, PARRY_WHIFF_LOCK, PARRY_WINDOW, SIDE, STEP, ULT_FREEZE, X_MAX, X_MIN, clamp } from './constants.ts';
export { MINION_BAND, ULT_FREEZE } from './constants.ts';
import { clipFor } from '../render/clips.ts';
import type { MusouDirector } from '../musou/director.ts';
import type { CardDirector } from '../cards/director.ts';

/* Fixed-step arcade simulation. This module never touches the DOM or a canvas; it emits effects as data. */

export type Mode = 'cpu' | 'training' | 'team' | 'challenge' | 'musou' | 'card';
export type Phase = 'intro' | 'fight' | 'finale' | 'roundend' | 'finished';

/** 终幕: how long the cut-in holds the match (s), how long a press is ignored after it starts
 *  (players are still mashing at the kill), and how long the 「再点一次跳过」 prompt waits. */
export const FINALE_TIME = 6.2;
/** 终幕 sound cues, seconds into the cut-in. Every lead-in shares this beat: it reveals the
 *  picture at 2.7 s (render/finaleLeads.ts), the picture holds, the slash exit starts at 5.65 s. */
/** 终幕 sound, kept sparse on purpose (2026-11-14): one long organ tone as the moon opens, the glass
 *  breaking at the break, silence everywhere else. sfx.ts still holds the other cues (finale() synth,
 *  FINALE_SAMPLES) and their recordings are archived in 素材/finale-sfx/. */
export const FINALE_SOUND = true;
export const FINALE_CUES: readonly (readonly [number, SfxKind])[] = [
  [0.3, 'finale-rise'],
  [2.35, 'finale-shatter'],
];
/** The cut-in's cues for this character: she may replace or silence a shared cue, and move the break's
 *  cue to her own reveal time (FinaleSpec.sfx). Sorted by time; a null kind plays nothing. */
export function finaleCues(spec?: FinaleSpec): [number, SfxKind | null][] {
  const own = spec?.sfx;
  return FINALE_CUES.map(([at, kind]): [number, SfxKind | null] => {
    if (own && kind === 'finale-rise' && 'rise' in own) return [at, own.rise ?? null];
    if (own && kind === 'finale-shatter') return [own.shatterAt ?? at, 'shatter' in own ? own.shatter ?? null : kind];
    return [at, kind];
  }).concat((own?.extra ?? []).map(([at, kind]): [number, SfxKind | null] => [at, kind])).sort((a, b) => a[0] - b[0]);
}
export const FINALE_DEAF = .8;
export const FINALE_HINT = 2;

const passing = (f: Fighter): boolean => !!f.attack && !!SCRIPTS[f.attack.skill.fx]?.passThrough?.(f.attack);

const DUO_SPAWN = [
  { x: 265, facing: 1 as const, team: 0, controller: 0 as number | null },
  { x: 695, facing: -1 as const, team: 1, controller: null },
];
const TEAM_SPAWN = [
  { x: 210, facing: 1 as const, team: 0, controller: 0 as number | null },
  { x: 120, facing: 1 as const, team: 0, controller: null },
  { x: 750, facing: -1 as const, team: 1, controller: null },
  { x: 840, facing: -1 as const, team: 1, controller: null },
];
/** Challenge is a 2-on-1: the solo human left, the random CPU pair right. */
const CHALLENGE_SPAWN = [
  { x: 210, facing: 1 as const, team: 0, controller: 0 as number | null },
  { x: 750, facing: -1 as const, team: 1, controller: null },
  { x: 840, facing: -1 as const, team: 1, controller: null },
];

/** 跟班: how far behind the leader the follower trots, how fast, and the little hop when she jumps. */
const FOLLOW_GAP = 60;
const FOLLOW_PACE = 620;
const FOLLOW_HOP = 480;
/** Block key released faster than this becomes a back-dodge instead of a block. */
export const DODGE_TAP = .12;
/** A tapped block keeps guarding at least this long after the finger lifts. */
const BLOCK_MIN = .16;
/** True while a press should wait instead of expiring. Hitstun, knockdown, a move, a dodge, or a root. */
function inputLocked(f: Fighter): boolean {
  return f.stun > 0 || f.knocked > 0 || !!f.attack || f.dodge > 0 || f.root > 0 || f.ban > 0;
}
const DODGE_TIME = .28, DODGE_INVULN = .16, DODGE_CD = 1.2;
/** Back-dodge covers 35% of the stage, enough to clear key skills. */
const DODGE_SPEED = (X_MAX - X_MIN) * .35 / DODGE_TIME;
/** 狂化连招: three ground jabs inside the window arm the next press as the heavy, so mashing J keeps looping. */
const FRENZY_CHAIN_JABS = 3;
const FRENZY_CHAIN_WINDOW = .6;
/** 诗超绊: the teammate's health CAP is this slice of the borrowed sheet, hits land at three tenths, for this long. The brain is the master AI (stepAI). */
const MINION_HP_RATIO = .2;
const MINION_LIFE = 12;
/** 舞台装置: no retirement clock (a ceiling the match never reaches) and the gated recast. */
const APPARATUS_FOREVER = 1e9;
const APPARATUS_CD = 10;
/** The I slot. The recast gate follows the skill's own cooldown so balance edits stay in data. */
const APPARATUS_SLOT = 3;
/** The device is frailer than the other summons, which keep MINION_HP_RATIO. */
const APPARATUS_HP_RATIO = .05;
/** 录音: the window the master's actions are captured for, how hard the echo hits, and the fade after the replay. */
export const RECORD_TIME = 3.5;
const ECHO_DMG = .5;
const ECHO_FADE = .4;
export type SfxKind = 'light' | 'heavy' | 'hit' | 'block' | 'parry' | 'super' | 'select' | 'jump' | 'ko' | 'cast' | 'key' | 'whistle' | 'slam'
  /** MASKING's bike: a short kick start and pull-away (死亡银河号), and two revs before the charge (银河流星踢). */
  | 'engine' | 'engine-rev'
  /** 终幕: the cut-in's own cues (sfx.ts finale()). */
  | 'finale-freeze' | 'finale-rise' | 'finale-shimmer' | 'finale-whoosh' | 'finale-beat' | 'finale-crack' | 'finale-shatter' | 'finale-bloom' | 'finale-stamp' | 'finale-slash'
  /** 血月的奏鸣: the organ pedal under the performance, the i-th note of the phrase, and the closing chord.
   *  The index rides in the name, so the online echo and its dedup see each note as its own sound. */
  | 'blood-intro' | `blood-${number}` | 'blood-end';

export interface Effect {
  type: string; x: number; y: number; color: string; life: number; max: number;
  radius?: number; dir?: number; fighter?: number; alpha?: number; tint?: string;
  /** Attack clock for a guitar that has to stay glued to the move. */
  age?: number;
  /** 梦想即力量！: the cell a frenzy ghost was stamped with; ghosts carrying these draw frozen instead of live. */
  sheet?: string; col?: number; row?: number; facing?: number;
  /** Online guest: spawned by local pre-animation and kept alive until its own clock expires. */
  local?: boolean;
  /** Online guest: host-echo duplicate of an effect already rendered locally. */
  dup?: boolean;
  /** Integrated motion for script-driven effects (寿来's return orb). */
  vx?: number; vy?: number;
  /** Swing graphics: the heavier press, and whether the swing connected on its active frame. */
  heavy?: boolean; hit?: boolean; air?: boolean;
  /** Rides on this fighter at the stamped offset instead of staying where it was spawned (狼爪). */
  follow?: number; ox?: number; oy?: number;
  /** A pose-bound effect releases when its fighter's cast or specified mode ends. */
  cast?: { serial: number; mode?: number; tail: number };
  /** A small count the graphic reads (打水漂's die pips, ……来练习吧's strum index). */
  n?: number;
  /** Seconds into the effect's life that its own timeline is measured from (……来练习吧's sea: the first strum). */
  t0?: number;
  /** Offset from the spawn point to where the graphic lands (精准踩雷's heart onto their feet). Data, not motion. */
  tx?: number; ty?: number;
  /** Ghosts: drawn this much bigger about the feet. */
  scale?: number;
  /** Release time on the effect clock. The shadow rig uses -1 while held. */
  until?: number;
}
export interface Particle { x: number; y: number; vx: number; vy: number; life: number; color: string; size: number }
export interface FloatingText { text: string; x: number; y: number; color: string; life: number; max: number; size: number }
export interface Projectile {
  owner: number; x: number; y: number; vx: number; vy: number; life: number; age: number;
  skill: Skill; color: string; radius: number; size: number; fx: string;
  attack: Attack; hit: Set<number>; trail: { x: number; y: number }[];
  /** Cucumber boomerang has already turned around once. */
  returned?: boolean;
  /** 重生之乐音: the note has stopped steering and flies its straight commit line. */
  locked?: boolean;
  /** Chocolate milk has landed and can be picked up. Bags never set this. */
  settled?: boolean;
  /** 奇独点: the last damage tick this well fired. */
  ticked?: number;
  /** 九字真言: hits already landed on each fighter, and the age the next tick may land. */
  marks?: Map<number, { n: number; next: number }>;
  /** 九字真言: displayed grow, eased toward swellTo. 1 is fully grown along the flight. */
  swell?: number;
  /** 九字真言: 1 while the circle is on a body. */
  swellTo?: number;
  /** 抛球杂耍: the launch speed, the baseline the bounces accelerate from. */
  v0?: number;
  /** False when opposing shots should pass through. Unset can be shot down. */
  solid?: boolean;
  /** 幻海: hue-rotate degrees on the blue jellyfish. Visual only. */
  hue?: number;
  /** Overrides Skill.floor for a shot whose picture is not the skill (抹茶熔岩). */
  floor?: 'pop' | 'stick' | 'drop' | 'splash';
  /** 忘却之影: the way the 白祥 left behind faces. The shot never moves, so vx cannot say. */
  face?: 1 | -1;
  /** 血月的奏鸣: phase of the note's gentle bob, rolled once at birth. */
  wave?: number;
  /** 快乐火力模式: the floor x the missile dives onto, locked at the cast. */
  aim?: number;
  /** 请叫我本名: floor bounces so far; after the last one the head rolls. */
  bounces?: number;
}

/** 九字真言: a committed six-hit string. It outlives the circle, so a late or wall hit still pays in full. */
export interface SealVolley {
  owner: number;
  target: number;
  n: number;
  wait: number;
  dir: number;
  color: string;
  skill: Skill;
}

export interface GameOptions {
  mode: Mode;
  difficulty: number;
  /** Per fighter. Omitted keeps the old default: slot 0 human, everyone else CPU. */
  controllers?: (number | null)[];
  /** Per fighter slot. Challenge decks only; omitted keeps every fighter neutral. */
  mods?: ChallengeMods[];
  /** Rounds a side needs to win the match. Defaults to the classic best-of-three (first to 2). */
  roundsToWin?: number;
  /** 剧情闯关 team 模式 3 人时我方几人：2 = 二打一（默认），1 = 一打二（站位同无尽激战）。 */
  allies?: number;
  /** 剧情闯关生存关：倒计时从这么多秒开始，我方撑到 0 还站着就算赢。 */
  survive?: number;
  /** 一回合的秒数（默认 60）。剧情闯关单回合决胜给 99，容错更多。 */
  roundTime?: number;
  stage: StageData;
  /** Source is the fighter id when the sound belongs to one; online echo matching uses it. */
  audio: { play(kind: SfxKind, source?: number): void };
  random?: () => number;
  /** Live training switches. The same object is mutated from the settings dialog.
   *  Absent keeps both on, so a training match with no prefs still has no skill cooldown and a full meter. */
  training?: { noCd: boolean; infiniteUlt: boolean; dummyGuard?: boolean; quickHeal?: boolean };
  /** Online role. Guest games are painted from snapshots and do not step. */
  netRole?: 'host' | 'guest' | 'lock';
  /** 终幕门槛：返回 false 的角色用 L 终结时不播终幕。缺省全部放行（联机两端必须一致，联机不传）。 */
  finaleOk?(charId: string): boolean;
  /** 必杀演出「特写」：主角色放 L 时全场冻住 ULT_FREEZE 秒并省掉 L 横幅（画面由 ui/ultCut.ts 演）。
   *  关着就是「报幕」：不停顿，照旧挂横幅。main.ts 按设置传入，联机按双方协商（两端必须一致）；缺省关。 */
  ultFreeze?: boolean;
  /** 音浪无双的导演随开演加载，普通对局不需要它。 */
  createMusou?(game: FightGame): MusouDirector;
  /** 卡牌模式的导演（开发入口加载）：卡牌负责结算，引擎只负责演出。 */
  createCard?(game: FightGame): CardDirector;
  onHUD?(g: FightGame): void;
  onBanner?(title: string, sub: string): void;
  onEnd?(title: string, stats: string): void;
  onPause?(paused: boolean): void;
}

/** One slot's card deck, aggregated from the picked stack counts by challenge.ts aggregatePicks.
    Every field is optional and defaults to neutral, so {} arms nothing. */
export interface ChallengeMods {
  /** Challenge mode's own base damage boost for the player slot, kept apart from deck buffs so they multiply on top. */
  baseDamage?: number;
  /** 焚音打: multiplier on final damage. */
  damage?: number;
  /** 没问题的哦: fraction of max health healed per second. */
  regen?: number;
  /** 最喜欢闪闪发光的东西！: crit chance per unblocked hit. */
  crit?: number;
  /** 碧天伴走: seconds added to the combo window, and the decay per extra combo hit. */
  comboTimeBonus?: number;
  comboDecay?: number;
  /** 来组乐队吧！: multiplier on every energy gain. */
  energyMul?: number;
  /** 就算是迷子也要前进: walk-speed multiplier and back-dodge-cooldown multiplier. */
  moveMul?: number;
  dodgeCdMul?: number;
  /** 再来一次: multiplier on skill cooldowns. */
  cdMul?: number;
  /** 堕天: added damage multiplier while the attacker is below half health. */
  lowHpDmg?: number;
  /** 这是最后通牒: added damage multiplier while the defender is below quarter health. */
  executeDmg?: number;
  /** 潜在表明: fraction of damage dealt healed back. */
  lifesteal?: number;
  /** 竟敢无视灯: fraction of melee damage reflected at the attacker. */
  thorns?: number;
  /** 我会保护小睦: multiplier on hitstun taken, and the combo count that frees the victim. */
  stunMul?: number;
  escapeCombo?: number;
  /** 想成为人类: cheat-death charges for this round. */
  deathSave?: number;
  /** 因为我爱慕虚荣: damage/energy bonus armed by the first kill of the round. */
  vainDamage?: number;
  vainEnergy?: number;
  /** 剧情闯关「闪耀之力未觉醒」：U I O L 全部封住（连解控技也出不来），只剩 J K 和走位。 */
  seal?: boolean;
  /** 剧情闯关：开场的气（超过上限就是满气）。不写是平常的 20。 */
  startEnergy?: number;
  /** 剧情闯关 BOSS：受到伤害的倍率（0.9 = 减伤 10%，替代霸体）。 */
  takenMul?: number;
  /** 剧情闯关的梦魇（复制体）：压暗偏紫 + 紫描边 + 更深的地面影子，血条名字前加「梦魇」。 */
  nightmare?: boolean;
}

export class FightGame {
  readonly characters: CharacterData[];
  readonly options: GameOptions;
  readonly mode: Mode;
  readonly difficulty: number;
  readonly roundsToWin: number;
  readonly audio: GameOptions['audio'];
  readonly random: () => number;

  fighters: Fighter[] = [];
  projectiles: Projectile[] = [];
  sealVolleys: SealVolley[] = [];
  /** 领域: newest live field last. Only the last one applies; see game/domains.ts. */
  domains: Domain[] = [];
  /** The top field's backdrop, or ''. Kept as one string so snapshots never ship the whole list. */
  domainBg = '';
  effects: Effect[] = [];
  particles: Particle[] = [];
  texts: FloatingText[] = [];
  wins = [0, 0];
  round = 1;
  /** Who landed the round's first clean hit (-1 until someone does). 千·樱·梨！ reads it for 「第一个！」. */
  firstHitBy = -1;
  time = 60;
  age = 0;
  phase: Phase = 'intro';
  phaseTime = 0;
  paused = false;
  shake = 0;
  hitstop = 0;
  flash = 0;
  /** 此即世界: the fighter id whose chant holds the world still. Null while time runs. */
  timeStop: number | null = null;
  /** Online: host runs the sim, guest is a painting of the host's snapshots. */
  netRole: 'host' | 'guest' | 'lock' | null = null;
  bannerTitle = '';
  bannerSub = '';
  /** Set when the match ends so a snapshot can carry the result to the guest. */
  netEnd: { title: string; stats: string } | null = null;
  /** Online: the pause menu is up. The match never stops for it, the other side is still playing. */
  netMenu = false;
  /** Online guest: every fresh press, so a tap that ends inside one frame still reaches the host. */
  onKey: ((code: string) => void) | null = null;
  onKeyUp: ((code: string, dodge: boolean) => void) | null = null;
  /** Online guest: local melee contact claim (attack slot, guest x, host x) sent to the host for lenient hit arbitration. */
  onClaimHit: ((slot: number, gx: number, hx: number) => void) | null = null;
  /** Online host: floating texts and spark bursts, which the guest replays as events. */
  onFx: ((fx: [string, ...unknown[]]) => void) | null = null;
  totalHits: number[];
  maxCombo: number[];
  /** Result screen, per team for the whole match: hp taken off the other team, and supers cast. */
  dealt = [0, 0];
  ults = [0, 0];
  /** 每个人（fighter id）这场放了几次 L。剧情「使用 L 必杀获胜」看玩家自己的。 */
  ultsBy: number[] = [];
  /** Result screen: one entry per decided round, in order. `fin` is the finishing move, '' when unknown.
   *  `ult`: that blow came out of the winner's 必杀状态 (ult.ts) — the robust 「L 收尾」 check. */
  roundLog: { winner: number; fin: string; ult: boolean }[] = [];
  /** Move that eliminated each team's last body this round; empty for unattributed deaths. */
  roundFin = ['', ''];
  /** 必杀收尾：上面那一下是不是必杀状态里打出来的。 */
  roundFinUlt = [false, false];
  /** 必杀收尾是谁的 L（fighter id，召唤物已换成本人）；不是必杀收尾为 -1。终幕特写看它。 */
  roundFinBy = [-1, -1];
  winnerTeam = -1;
  /** 终幕: the fighter whose L finished the round while the cut-in plays, and the `age` it began at. */
  finaleBy: number | null = null;
  finaleAt = 0;
  /** 终幕: seconds left on the 「再点一次跳过」 prompt (offline only). */
  finaleHint = 0;
  /** 终幕: the next sound cue to play. */
  private finaleCue = 0;
  /** 终幕: the losers were thrown on the way back, so their fall carries sideways too. */
  private finaleFlight = false;
  keys = new Set<string>();

  /** 音浪无双模式导演实例；非无双模式为 null。 */
  musou: MusouDirector | null = null;
  /** 卡牌模式导演实例；非卡牌模式为 null。 */
  card: CardDirector | null = null;
  private accumulator = 0;
  private lastFrame = 0;
  private uiClock = 0;
  private bannerLeft = 0;
  private lastBanner = '';
  /** Minion ids start past any real slot (team mode has 0-3): every id stays unique, so hit sets and holds never alias. */
  private minionSeq = 100;

  constructor(characters: CharacterData[], options: GameOptions) {
    this.characters = characters;
    this.options = options;
    this.mode = options.mode;
    this.difficulty = clamp(options.difficulty, 0, 2);
    this.roundsToWin = Math.max(1, Math.round(options.roundsToWin ?? 2));
    this.netRole = options.netRole ?? null;
    this.audio = options.audio;
    this.random = options.random ?? Math.random;
    this.totalHits = characters.map(() => 0);
    this.maxCombo = characters.map(() => 0);
    this.resetRound();
  }

  /* ---- queries ---- */
  isEnemy(a: Fighter | undefined, b: Fighter | undefined): boolean { return !!a && !!b && a.team !== b.team; }
  /** By id, never by array slot: a summoned teammate's id has nothing to do with its position. */
  fighterById(id: number): Fighter | undefined {
    for (const f of this.fighters) if (f.id === id) return f;
    return undefined;
  }
  /** Echoes are nobody's target: not melee, not shots, not the AI, not a well's pull. */
  opponents(f: Fighter): Fighter[] { return this.fighters.filter(o => this.isEnemy(f, o) && o.hp > 0 && !o.echo); }
  /** Nearest living enemy to a point, one pass, no allocation. Per-step callers (homing shots,
   *  the CPU facing check) run this 120 times a second; the filter+sort it replaced did not. */
  nearestEnemyTo(f: Fighter, x: number): Fighter | undefined {
    let best: Fighter | undefined;
    let bestDist = Infinity;
    for (const o of this.fighters) {
      if (!this.isEnemy(f, o) || o.hp <= 0 || o.echo) continue;
      const d = Math.abs(o.x - x);
      if (d < bestDist) { bestDist = d; best = o; }
    }
    return best;
  }
  targetFor(f: Fighter): Fighter | undefined {
    return this.nearestEnemyTo(f, f.x);
  }
  teamHealth(team: number): number {
    const members = this.fighters.filter(f => f.team === team && !f.minion && !f.echo);
    return members.reduce((n, f) => n + f.hp, 0) / members.reduce((n, f) => n + f.data.hp, 0);
  }
  teamAlive(team: number): boolean { return this.fighters.some(f => f.team === team && f.hp > 0 && !f.minion && !f.echo); }
  /** 领域: open the field declared on `s`. A later field covers the current one. */
  beginDomain(f: Fighter, s: Skill): void { openDomain(this, f, s); }
  /** Online, this device only drives the 1P keys; the 2P keys belong to the wire. */
  isLocalControl(code: string): boolean {
    if (!this.netRole) return this.isControl(code);
    const c = CONTROLS[0];
    return code === 'Escape' || c.left === code || c.right === code || c.block === code || c.jump.includes(code) || c.attacks.includes(code);
  }
  isControl(code: string): boolean {
    return code === 'Escape' || CONTROLS.some(c => c.left === code || c.right === code || c.block === code || c.jump.includes(code) || c.attacks.includes(code));
  }

  /** Allocate a unique fighter id for summons, mobs, and bosses. */
  nextFighterId(): number { return this.minionSeq++; }
  /** Ensure totalHits / maxCombo arrays cover the given fighter id. */
  ensureStats(id: number): void {
    while (this.totalHits.length <= id) { this.totalHits.push(0); this.maxCombo.push(0); }
  }

  /* ---- round lifecycle ---- */
  resetRound(): void {
    this.roundFin = ['', ''];
    this.roundFinUlt = [false, false];
    this.roundFinBy = [-1, -1];
    this.finaleBy = null;
    this.finaleHint = 0;
    this.finaleFlight = false;
    // 剧情闯关的二打一也走 team：我方两人照 2V2 站位，对面一人站在 2V2 的前排。
    // 一打二（allies 1）照无尽激战站位：我方一人在左，对面两人在右。
    const spawn = this.mode === 'musou' ? [{ x: 240, facing: 1 as const, team: 0, controller: 0 as number | null }]
      // 卡牌模式：只放我方一人（敌人由导演按阵位摆），谁都不接键盘。
      : this.mode === 'card' ? [{ x: 210, facing: 1 as const, team: 0, controller: null as number | null }]
      : this.mode === 'team' ? (this.characters.length === 3 ? (this.options.allies === 1 ? CHALLENGE_SPAWN : TEAM_SPAWN.slice(0, 3)) : TEAM_SPAWN)
      : this.mode === 'challenge' ? (this.characters.length === 2 ? DUO_SPAWN : CHALLENGE_SPAWN)
      : DUO_SPAWN;
    const controls = this.options.controllers;
    const cast = this.mode === 'musou' || this.mode === 'card' ? this.characters.slice(0, 1) : this.characters;
    this.fighters = cast.map((d, i) => {
      const f = makeFighter(d, i, {
        ...spawn[i],
        controller: controls ? (controls[i] ?? null) : spawn[i].controller,
        energy: this.trainOn('infiniteUlt') ? meterCap(d) : this.options.mods?.[i]?.startEnergy ?? 20,
      });
      const m = this.options.mods?.[i];
      f.dmgMul = m?.damage ?? 1;
      f.baseDmgMul = m?.baseDamage ?? 1;
      f.regen = m?.regen ?? 0;
      f.critChance = m?.crit ?? 0;
      f.comboTimeBonus = m?.comboTimeBonus ?? 0;
      f.comboDecay = m?.comboDecay ?? COMBO_DECAY;
      f.energyMul = m?.energyMul ?? 1;
      f.moveMul = m?.moveMul ?? 1;
      f.dodgeCdMul = m?.dodgeCdMul ?? 1;
      f.cdMul = m?.cdMul ?? 1;
      f.lowHpDmg = m?.lowHpDmg ?? 0;
      f.executeDmg = m?.executeDmg ?? 0;
      f.lifesteal = m?.lifesteal ?? 0;
      f.thorns = m?.thorns ?? 0;
      f.stunMul = m?.stunMul ?? 1;
      f.escapeCombo = m?.escapeCombo ?? COMBO_ESCAPE;
      f.deathSave = m?.deathSave ?? 0;
      // vain re-arms every round from the deck; the kill itself spends it until the next reset.
      f.vainDmg = m?.vainDamage ?? 0;
      f.vainEnergy = m?.vainEnergy ?? 0;
      f.sealed = !!m?.seal;
      f.nightmare = !!m?.nightmare;
      f.takenMul = m?.takenMul ?? 1;
      return f;
    });
    this.projectiles = [];
    this.sealVolleys = [];
    this.domains = [];
    this.domainBg = '';
    this.effects = [];
    this.particles = [];
    this.texts = [];
    this.time = this.options.survive ?? this.options.roundTime ?? 60;
    this.firstHitBy = -1;
    this.phase = 'intro';
    this.phaseTime = 2.25;
    this.hitstop = 0;
    this.timeStop = null;
    this.keys.clear();
    this.card = null;
    if (this.mode === 'card') {
      this.phase = 'fight';
      this.phaseTime = 0;
      this.musou = null;
      if (!this.options.createCard) throw new Error('Card mode needs a director');
      this.card = this.options.createCard(this);
    } else if (this.mode === 'musou') {
      this.phase = 'fight';
      this.phaseTime = 0;
      if (!this.options.createMusou) throw new Error('Musou needs a director');
      this.musou = this.options.createMusou(this);
    } else {
      this.musou = null;
      this.setBanner('ROUND ' + this.round, this.roundsToWin === 1 ? '单回合决胜 · READY' : '先赢两回合 · READY');
    }
    this.options.onHUD?.(this);
  }

  /** Feed a requestAnimationFrame timestamp; runs as many fixed steps as elapsed time allows.
   *  At most 6 per frame: below 20fps the match slows down instead of spending the next frame
   *  catching up, which on a slow phone only makes that frame late too. */
  advance(nowMs: number): void {
    if (this.netRole === 'guest') return;
    if (!this.lastFrame) this.lastFrame = nowMs;
    const delta = Math.min((nowMs - this.lastFrame) / 1000, .05);
    this.lastFrame = nowMs;
    // 音浪无双的慢动作收尾：模拟时间按导演给的倍率走（画面、音乐照常）。
    this.accumulator += delta * (this.musou?.timeScale ?? this.card?.timeScale ?? 1);
    while (this.accumulator >= STEP) {
      this.step(STEP);
      this.accumulator -= STEP;
    }
  }

  /** 训练场「连段回满」：每个人脱离受击多久了。 */
  private readonly trainCalm = new WeakMap<Fighter, number>();

  /** 训练场的「重置位置」：双方回到开局站位、满血满状态，跳过回合开场直接开打。 */
  trainingReset(): void {
    if (this.mode !== 'training' || this.phase === 'finished') return;
    this.resetRound();
    this.phase = 'fight';
    this.phaseTime = 0;
    this.setBanner('');
  }

  togglePause(force?: boolean): void {
    if (this.phase === 'finished') return;
    if (this.netRole) {
      this.netMenu = force ?? !this.netMenu;
      this.options.onPause?.(this.netMenu);
      return;
    }
    this.paused = force ?? !this.paused;
    this.keys.clear();
    for (const f of this.fighters) { f.queue = []; f.jumpRequest = false; f.jumpBuffer = 0; f.dodgeRequest = false; f.dodgeBuffer = 0; f.blockTap = -1; f.blockBuffer = 0; f.blockLeft = 0; }
    this.options.onBanner?.(this.paused ? 'PAUSED' : '', '');
    this.options.onPause?.(this.paused);
  }

  /* ---- input ---- */
  keyDown(code: string): void {
    if (code === 'Escape') { this.togglePause(); return; }
    if (this.keys.has(code)) return;
    this.keys.add(code);
    this.onKey?.(code);
    if (this.paused || this.phase !== 'fight') return;
    for (const f of this.fighters) {
      if (f.controller === null || f.hp <= 0) continue;
      const c = CONTROLS[f.controller];
      if (!c) continue;
      if (c.jump.includes(code)) f.jumpRequest = true;
      if (code === c.block) { f.blockTap = 0; f.blockBuffer = INPUT_BUFFER; }
      const index = c.attacks.indexOf(code);
      if (index >= 0) {
        // 完美格挡: while guarding, an attack press also opens the timing window. It still queues as
        // before, so letting go of the guard right after a perfect block swings into the stagger.
        if (f.blocking && f.parry <= 0 && f.parryLock <= 0) f.parry = PARRY_WINDOW;
        const last = f.queue[f.queue.length - 1];
        if (last?.index === index) last.ttl = INPUT_BUFFER;
        else f.queue.push({ index, ttl: INPUT_BUFFER });
      }
    }
  }
  keyUp(code: string, dodge = true): void {
    if (this.keys.delete(code)) this.onKeyUp?.(code, dodge);
    for (const f of this.fighters) {
      const c = f.controller !== null ? CONTROLS[f.controller] : undefined;
      if (!c || code !== c.block) continue;
      // A clean short tap (no hit absorbed while holding) is a dodge; a hold was a block.
      // Touch passes dodge=false: a tap on the phone block button stays a block, and is remembered.
      const tap = f.blockTap >= 0 && f.blockTap < DODGE_TAP;
      if (dodge && tap) { f.dodgeRequest = true; f.blockBuffer = 0; }
      else if (!dodge && tap) f.blockBuffer = INPUT_BUFFER;
      else f.blockBuffer = 0;
      f.blockTap = -1;
    }
  }

  /* ---- fx as data ---- */
  setBanner(title: string, sub = '', duration = 0): void {
    this.bannerTitle = title;
    this.bannerSub = sub;
    this.lastBanner = title;
    this.options.onBanner?.(title, sub);
    this.bannerLeft = duration;
  }
  effect(type: string, x: number, y: number, color: string, life = .4, extra: Partial<Effect> = {}): Effect {
    const e: Effect = { type, x, y, color, life, max: life, ...extra };
    this.effects.push(e);
    return e;
  }
  text(text: string, x: number, y: number, color = '#fff', life = .65, size = 22): void {
    // 卡牌模式：飘字只显示卡牌结算的结果，引擎自己的伤害数字、状态字一律不出（导演说话时放行）。
    if (this.card && !this.card.speaking) return;
    this.texts.push({ text, x, y, color, life, max: life, size });
    this.onFx?.(['t', text, x, y, color, life, size]);
  }
  sparks(x: number, y: number, color: string, count = 16, power = 1): void {
    this.onFx?.(['p', x, y, color, count, power]);
    for (let i = 0; i < count; i++) {
      const a = this.random() * Math.PI * 2, v = (75 + this.random() * 200) * power;
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: .15 + this.random() * .4, color, size: 2 + Math.floor(this.random() * 5) });
    }
  }

  /* ---- attacks ---- */
  airborne(f: Fighter): boolean { return f.y < FLOOR - .5 || f.vy < 0; }

  /** The move a key would produce right now: shared air normals off the ground, the character's list on it. */
  skillFor(f: Fighter, index: number): Skill {
    return this.airborne(f) && index <= 1 ? AIR_SKILLS[index] : skillsOf(f)[index];
  }

  /** Hitstun, knockdown, or a super that still has them. A breakout may cut out of this. */
  private suppressed(f: Fighter): boolean {
    return f.hitBySuper || f.stun > 0 || f.knocked > 0;
  }

  canAttack(f: Fighter, index: number): boolean {
    if (this.paused || this.phase !== 'fight') return false;
    if (f.hp <= 0 || f.blocking || f.dodge > 0 || (f.cooldowns[index] > 0 && !has(f, 'nocd'))) return false;
    if (f.feast > 0 && index <= 1) return false;
    const breakout = !!skillsOf(f)[index]?.breakout;
    const escape = breakout && this.suppressed(f);
    if (!escape && (f.ban > 0 || f.stun > 0 || f.knocked > 0)) return false;
    // 跟班: no moves of their own while they walk behind someone; a breakout still cuts out.
    if (!escape && has(f, 'follow')) return false;
    if (index >= 2 && this.airborne(f) && !escape) return false;
    if (!escape && f.root > 0) {
      // 'move' pins only the dash; the freeze tier pins everything.
      if (f.rootLevel === 'freeze' || this.skillFor(f, index).type === 'dash') return false;
    }
    if (f.basic && index >= 2) return false;
    if (f.king && index >= 2 && !f.data.frenzy?.skills) return false;
    // 剧情闯关「未觉醒」：U I O L 全封，解控技也不例外。
    if (index >= 2 && f.sealed) return false;
    // 沉默: no U I O L; J, K and a breakout still come out.
    if (index >= 2 && !breakout && has(f, 'silence')) return false;
    // 帐篷出行: nothing comes out of the tent until it is flung; a breakout still does.
    if (!breakout && has(f, 'tent')) return false;
    // 带骨肉之人: one chunk on the field. A second press does nothing until she touches it.
    const skillNow = this.skillFor(f, index);
    // 舞台装置: the I slot is shut while her device stands, whatever shortens cooldowns.
    if (skillNow.fx === 'apparatus' && this.fighters.some(m => m.apparatus && m.summoner === f.id)) return false;
    if (index === 5 && f.energy < (skillNow.cost ?? 100)) return false;
    if (SCRIPTS[skillNow.fx]?.oneShot && this.projectiles.some(p => p.fx === skillNow.fx && p.owner === f.id && p.life > 0)) return false;
    const a = f.attack;
    if (a?.skill.super) return false;
    if (a && a.index === index) return false;
    // Grounded light attacks that connected can cancel into light or heavy.
    // A counted melee flurry is not a chainable jab; it plays out.
    // A breakout cuts the swing off: that is the insert.
    const flurry = !!a && (a.skill.count ?? 0) > 1 && a.skill.type !== 'projectile';
    const chain = !!a && a.skill.type === 'light' && !a.skill.air && !flurry && a.hit.size > 0 && a.t > .12 && index <= 1;
    if (a && !breakout && !chain) return false;
    return true;
  }

  /** 狂化连招: while the chain is warm, the ground press after the third jab resolves as the kick.
   *  Characters can turn the auto-heavy off in data; the rest of the frenzy still applies. */
  private frenzyChain(f: Fighter, index: number): number {
    if (index !== 0 || f.frenzy <= 0 || this.airborne(f) || !(f.data.frenzy?.chain ?? true)) return index;
    if (f.jabChainClock <= 0) f.jabChain = 0;
    return f.jabChain >= FRENZY_CHAIN_JABS ? 1 : 0;
  }

  attack(f: Fighter, index: number): boolean {
    // 音浪无双：主角空中按 K = 下砸（导演接管）；下砸、冲锋途中不出别的招。
    if (this.musou && f === this.fighters[0]) {
      if (this.musou.busy()) return false;
      if (index === 1 && this.airborne(f) && this.musou.startSlam(f)) return true;
    }
    const slot = this.frenzyChain(f, index);
    if (!this.canAttack(f, slot)) return false;
    const skill = this.skillFor(f, slot);
    // Only a lock skips startup. A queued jab makes the escape start now; it does not become a 0-frame.
    const escaping = !!skill.breakout && this.suppressed(f);
    f.attack = {
      skill, index: slot, form: f.form, serial: ++f.attackSerial, t: escaping ? skill.start : 0, emitted: false, shots: 0, hit: new Set(),
      burst: SCRIPTS[skill.fx]?.burst?.(f) ?? 0,
      // holdEndure is a promise of armour through the cast, so any move that asks for it (a projectile
      // super, 须贺蕾叶's dash and hug) gets the same one-strike shield the endure template arms.
      endure: skill.type === 'endure' || skill.holdEndure ? 1 : 0,
      liftAt: 0,
      tossAt: 0,
      hold: -1,
      anchor: f.x,
      pierce: escaping,
    };
    // 狂化 J/K. Soyo and Arale stay on the ground; a form with frenzy.air (国王) covers the air normals too.
    // The clone keeps the shared skill data untouched.
    const cfg = f.data.frenzy;
    const boosted = f.frenzy > 0 && slot <= 1 && (!skill.air || !!cfg?.air);
    const rangeMul = boosted ? (cfg?.rangeMul ?? 1) : 1;
    const damageMul = boosted ? (cfg?.damageMul ?? 1) : 1;
    if (rangeMul !== 1 || damageMul !== 1) {
      f.attack.skill = {
        ...skill,
        range: Math.round(skill.range * rangeMul),
        damage: Math.round(skill.damage * damageMul),
      };
    }
    if (escaping) {
      endFollow(this, f);
      f.stun = 0;
      f.knocked = 0;
      f.downTime = 0;
      f.vx = 0;
      f.vy = 0;
      f.y = FLOOR;
      f.root = 0;
      f.rootHits = 0;
      f.rootLevel = 'move';
      f.ban = 0;
      f.hitBySuper = false;
    }
    // 解控 always pays a short invuln, escape or not; a longer one on the skill is the extra.
    if (skill.breakout) f.invuln = Math.max(f.invuln, typeof skill.invuln === 'number' ? skill.invuln : ESCAPE_INVULN);
    // Frenzy shortens the recast wait of the ground jab and kick to match the faster clock.
    const cdBoost = boosted ? (cfg?.cdMul ?? .6) : 1;
    f.cooldowns[slot] = skill.cd * f.cdMul * cdBoost;
    if (slot === 5) {
      if (!f.minion && !f.echo) this.ults[f.team]++;
      this.ultsBy[f.id] = (this.ultsBy[f.id] ?? 0) + 1;
      // 必杀状态：至少覆盖这一招本身；L 带来的状态、变身、异常、召唤再往后延（ult.ts）。
      holdUlt(f, skill.duration);
      // The bar covers the cost. Only 山田凉's is bigger (meterMax); her super's cast hook spends the rest.
      f.energy = clamp(f.energy - (skill.cost ?? 100), 0, f.energyMax);
      f.invuln = .64;
      // 直接无限大: the cast already spent the bar. Lock gains through the windup and the bill window
      // so a hit-string cannot pay for a second cast. 4.4s covers the 0.4s pose plus 4s of debt.
      SCRIPTS[skill.fx]?.cast?.(this, f);
      this.flash = .15;
      this.shake = 5;
      this.audio.play('super', f.id);
      // 特写：主角色的 L 定格并由快切演招式名，不挂横幅；报幕、召唤物、残响照旧挂横幅。
      if (this.options.ultFreeze && !f.minion && !f.echo && this.phase === 'fight') this.hitstop = Math.max(this.hitstop, ULT_FREEZE);
      else this.setBanner(skill.name, f.data.name + ' · SUPER', 1.0);
      if (!SCRIPTS[skill.fx]?.noSuperFx) this.effect('super', f.x, f.y - 80, f.data.color, .8, { radius: 160 });
    } else {
      this.audio.play(slot === 0 ? 'light' : slot === 1 ? 'heavy' : 'cast', f.id);
    }
    if (skill.type === 'dash' && skill.invuln !== 'cast') f.invuln = skill.super ? .42 : (skill.invuln ?? 0);
    if (skill.type === 'upper') { f.vy = -580; f.invuln = Math.max(f.invuln, .2); }
    // A rising jump keeps its upward speed. The dive kick only adds to a fall.
    if (skill.air && skill.type === 'heavy' && f.vy >= 0) f.vy = Math.max(f.vy, 180);
    // 狂化连招: ground jabs stack the chain; any heavy out of it spends the chain.
    if (f.frenzy > 0 && slot <= 1 && !this.airborne(f) && (f.data.frenzy?.chain ?? true)) {
      if (slot === 0) { f.jabChain++; f.jabChainClock = FRENZY_CHAIN_WINDOW; }
      else f.jabChain = 0;
    }
    // 录音: the tape captures what actually came out, wherever it started from; the super stays off the record.
    if (f.recLeft > 0 && slot < 5) f.recTape.push({ t: RECORD_TIME - f.recLeft, kind: 'atk', v: slot });
    // 铁壁: anything but J breaks the master's jab count.
    noteCast(this, f, skill);
    for (const watch of CAST_WATCHERS) watch(this, f, slot, skill);
    return true;
  }

  /** A long cooldown or an empty super meter should not sit in front of a move that can happen now. */
  private staleIntent(f: Fighter, index: number): boolean {
    if (f.cooldowns[index] > INPUT_BUFFER) return true;
    return index === 5 && f.energy < (this.skillFor(f, 5).cost ?? 100) && !this.trainOn('infiniteUlt');
  }

  /** Keep a press that is only waiting on a lock, landing, or a cooldown about to end. */
  private bufferHolds(f: Fighter, index: number): boolean {
    if (f.stun > 0 || f.knocked > 0 || !!f.attack || f.dodge > 0 || f.root > 0 || f.ban > 0) return true;
    if (this.airborne(f) && index >= 2) return true;
    if (this.staleIntent(f, index)) return false;
    return f.cooldowns[index] > 0;
  }

  /** Newest breakout first. A press only sticks for the next action, same as a one-deep buffer. */
  private tryBreakout(f: Fighter): boolean {
    for (let i = f.queue.length - 1; i >= 0; i--) {
      if (!skillsOf(f)[f.queue[i].index]?.breakout) continue;
      if (this.attack(f, f.queue[i].index)) return true;
    }
    return false;
  }

  /** Fire the first legal attack. Breakouts jump the queue and replace whatever else was waiting.
   *  ponytail: compacts f.queue in place — this runs per fighter per fixed step, so the
   *  skipped/later/filter copies it replaced were ~2400 short-lived arrays a second. */
  private releaseQueue(f: Fighter, dt: number): boolean {
    if (!f.queue.length) return false;
    if (this.tryBreakout(f)) { f.queue.length = 0; return true; }
    let firedAt = -1;
    for (let i = 0; i < f.queue.length && firedAt < 0; i++) {
      if (skillsOf(f)[f.queue[i].index]?.breakout) continue;
      if (this.attack(f, f.queue[i].index)) firedAt = i;
    }
    if (firedAt < 0) {
      for (const q of f.queue) if (!this.bufferHolds(f, q.index)) q.ttl -= dt;
      this.compactQueue(f);
      return false;
    }
    f.queue.splice(firedAt, 1);
    // A press fired: earlier failures survive only when they can still happen; later presses keep waiting.
    let w = 0;
    for (let i = 0; i < f.queue.length; i++) {
      const q = f.queue[i];
      if (i < firedAt && this.staleIntent(f, q.index)) continue;
      f.queue[w++] = q;
    }
    f.queue.length = w;
    for (const q of f.queue) if (!this.bufferHolds(f, q.index)) q.ttl -= dt;
    this.compactQueue(f);
    return true;
  }

  /** Keep the newest 4 presses and drop expired ones, in place. */
  private compactQueue(f: Fighter): void {
    const q = f.queue;
    let w = 0;
    for (let i = Math.max(0, q.length - 4); i < q.length; i++) {
      const item = q[i];
      if (item.ttl > 0) q[w++] = item;
    }
    q.length = w;
  }

  /* ---- simulation ---- */
  step(dt: number): void {
    if (this.paused) return;
    this.age += dt;
    if (this.hitstop > 0) {
      this.hitstop = Math.max(0, this.hitstop - dt);
      easeSealSwells(this, dt);
      return;
    }
    this.shake = Math.max(0, this.shake - dt * 22);
    this.flash = Math.max(0, this.flash - dt);
    if (this.bannerLeft > 0) { this.bannerLeft -= dt; if (this.bannerLeft <= 0) this.setBanner(''); }
    this.updateVisuals(dt);

    // 终幕: the arena holds on the killing frame under the cut-in.
    if (this.phase !== 'fight' && this.phase !== 'finale') {
      for (const f of this.fighters) {
        if (this.phase === 'roundend' && f.hp <= 0) this.fall(f, dt);
        advanceAnim(f, dt);
      }
    }
    if (this.phase === 'intro') {
      this.phaseTime -= dt;
      if (this.phaseTime < .75 && this.lastBanner !== 'FIGHT!') { this.setBanner('FIGHT!', '开打！'); this.audio.play('super'); }
      if (this.phaseTime <= 0) { this.phase = 'fight'; this.setBanner(''); }
      return;
    }
    if (this.phase === 'finale') {
      this.phaseTime -= dt;
      this.finaleHint = Math.max(0, this.finaleHint - dt);
      const s = this.age - this.finaleAt;
      const cues = finaleCues(this.finaleBy === null ? undefined : this.fighterById(this.finaleBy)?.data.finale);
      while (FINALE_SOUND && this.finaleCue < cues.length && cues[this.finaleCue][0] <= s) {
        const cue = cues[this.finaleCue++][1];
        if (cue) this.audio.play(cue);
      }
      if (this.phaseTime <= 0) this.endFinale();
      return;
    }
    if (this.phase === 'roundend') {
      this.phaseTime -= dt;
      if (this.phaseTime <= 0) {
        if (this.wins.some(n => n >= this.roundsToWin)) {
          this.phase = 'finished';
          const team = this.wins[0] >= this.roundsToWin ? 0 : 1;
          this.winnerTeam = team;
          const lead = this.fighters[0];
          this.options.onEnd?.(this.teamNames(team) + ' 获胜', `${this.wins[0]} : ${this.wins[1]} · ${lead.data.name} 最高 ${this.maxCombo[0]} 连击 · ${this.totalHits[lead.id]} 次命中`);
        } else {
          this.round++;
          this.resetRound();
        }
      }
      return;
    }
    if (this.phase !== 'fight') return;

    // 此即世界: the chant freezes the world. Only the caster steps; the round clock, the AI,
    // other fighters, summons and projectiles all hold. Effects keep animating above.
    if (this.timeStop !== null) {
      const holder = this.fighterById(this.timeStop);
      if (!holder || holder.hp <= 0 || !holder.attack || !SCRIPTS[holder.attack.skill.fx]?.timeStop) this.timeStop = null;
      else { this.stepFighter(holder, dt); advanceAnim(holder, dt); }
      return;
    }

    if (this.mode !== 'training' && this.mode !== 'musou' && this.mode !== 'card') this.time -= dt;
    // 卡牌模式：谁出手由导演决定，人机大脑不跑。
    if (this.mode !== 'card') stepAI(this, dt);
    this.stepEchos(dt);
    stepDomains(this, dt);
    for (const f of this.fighters) this.stepFighter(f, dt);
    this.stepMinions(dt);
    if (this.mode === 'team' || this.mode === 'challenge') this.separate();
    for (const f of this.fighters) advanceAnim(f, dt);
    this.snapFollowers();
    stepProjectiles(this, dt);
    if (this.mode === 'musou' && this.musou) {
      this.musou.step(this, dt);
      if (!this.teamAlive(0)) {
        this.phase = 'finished';
        this.winnerTeam = 1;
        const lead = this.fighters[0];
        const sec = Math.floor(this.musou.elapsed);
        const stats = `坚持 ${Math.floor(sec / 60)}分${sec % 60}秒 · ${this.musou.halfLabel} · 击破 ${this.musou.kills} · 打倒梦魇 ${this.musou.bossesDefeated}`;
        this.audio.play('ko');
        this.options.onHUD?.(this);
        this.options.onEnd?.(`${lead.data.name} · 演出谢幕`, stats);
        return;
      }
    } else if (this.mode === 'training') {
      // Empty bar refills. Damage in between just sticks; stopping the combo does not heal.
      const heal = this.options.training?.quickHeal === true;
      for (const f of this.fighters) {
        if (f.hp <= 0) { f.hp = f.data.hp; f.stun = .5; this.text('训练恢复', f.x, f.y - 185, SIDE[1]); continue; }
        if (!heal) continue;
        // 连段回满：脱离受击满 1 秒就回满血，下一套连段从满血算。
        const hit = f.stun > 0 || f.knocked > 0;
        const calm = hit ? 0 : (this.trainCalm.get(f) ?? 0) + dt;
        this.trainCalm.set(f, calm);
        if (calm >= 1 && f.hp < f.data.hp) f.hp = f.data.hp;
      }
    } else if (this.mode === 'card' && this.card) {
      // 卡牌模式：胜负由卡牌结算决定，引擎不判回合。
      this.card.step(this, dt);
    } else if (!this.teamAlive(0) || !this.teamAlive(1) || this.time <= 0) {
      this.endRound();
    }

    this.uiClock += dt;
    if (this.uiClock > .07) { this.options.onHUD?.(this); this.uiClock = 0; }
  }

  private endRound(): void {
    const health = [this.teamHealth(0), this.teamHealth(1)];
    // 生存关：时间到我方还站着就是赢，不比血量。
    const survived = !!this.options.survive && this.time <= 0 && this.teamAlive(0);
    const winner = survived || health[0] > health[1] ? 0 : 1;
    const draw = !survived && Math.abs(health[0] - health[1]) < .00001;
    if (!draw) this.wins[winner]++;
    if (!draw) this.roundLog.push({ winner, fin: this.time <= 0 ? '' : this.roundFin[1 - winner], ult: this.time > 0 && this.roundFinUlt[1 - winner] });
    this.phase = 'roundend';
    // The deciding round hands over to the result screen sooner: the K.O. still reads, the wait does not drag.
    this.phaseTime = this.wins.some(n => n >= this.roundsToWin) ? 1.5 : 2.4;
    this.projectiles = [];
    this.sealVolleys = [];
    for (const f of this.fighters) { f.queue = []; f.attack = null; }
    const finale = draw || this.time <= 0 ? undefined : this.finaleFinisher(winner);
    if (finale) {
      this.phase = 'finale';
      this.phaseTime = FINALE_TIME;
      this.finaleBy = finale.id;
      this.finaleAt = this.age;
      this.finaleHint = 0;
      this.finaleCue = 0;
      this.setBanner('');
      this.options.onHUD?.(this);
      return;
    }
    this.koBanner(draw, winner);
  }

  /** 终幕: a winner whose L made the kill, when that character has a cut-in. 「L 打的」按必杀状态判（ult.ts），
   *  和剧情星标、任务是同一套：变身后的 J / K、L 召唤的队友、L 挂的异常、领域里的击败都算。 */
  private finaleFinisher(winner: number): Fighter | undefined {
    if (!this.roundFinUlt[1 - winner]) return undefined;
    const f = this.fighterById(this.roundFinBy[1 - winner]);
    if (!f || f.team !== winner || f.minion || f.echo || !f.data.finale) return undefined;
    return (this.options.finaleOk?.(f.data.id) ?? true) ? f : undefined;
  }

  /** 终幕 over (played out or skipped): back on the arena, the losers are thrown, then the normal K.O. */
  endFinale(): void {
    if (this.phase !== 'finale') return;
    const by = this.finaleBy === null ? undefined : this.fighterById(this.finaleBy);
    const winner = by?.team ?? (this.teamHealth(0) > this.teamHealth(1) ? 0 : 1);
    this.finaleBy = null;
    this.finaleHint = 0;
    this.phase = 'roundend';
    this.phaseTime = this.wins.some(n => n >= this.roundsToWin) ? 1.8 : 2.6;
    for (const f of this.fighters) {
      if (f.team === winner || f.hp > 0) continue;
      const away = by ? Math.sign(f.x - by.x) || -by.facing : (f.team === 0 ? -1 : 1);
      f.vx = away * 420;
      f.vy = -560;
      f.y = Math.min(f.y, FLOOR - 1);
    }
    this.finaleFlight = true;
    this.shake = 14;
    this.flash = .25;
    this.audio.play('heavy');
    this.koBanner(false, winner);
  }

  /** 终幕 skip, offline only: presses in the first moment are ignored, the first later press only
   *  raises the prompt, a second one inside it skips. */
  finalePress(): void {
    if (this.phase !== 'finale' || this.netRole) return;
    if (this.age - this.finaleAt < FINALE_DEAF) return;
    if (this.finaleHint > 0) this.endFinale();
    else this.finaleHint = FINALE_HINT;
  }

  private koBanner(draw: boolean, winner: number): void {
    const title = draw ? 'DRAW' : this.time <= 0 ? (this.options.survive && winner === 0 ? 'SURVIVED' : 'TIME UP') : 'K.O.';
    this.setBanner(title, draw ? '平局 · 再战一回合' : this.teamNames(winner) + ' 赢下本回合');
    this.audio.play('ko');
    this.options.onHUD?.(this);
  }

  private teamNames(team: number): string {
    return this.fighters.filter(f => f.team === team).map(f => f.data.name).join(' & ');
  }

  /** ponytail: 36px gap only between teams. Teammates have no body and pass through. */
  private separate(): void {
    const GAP = 36;
    const all = this.fighters;
    for (let i = 0; i < all.length; i++) {
      const a = all[i];
      if (a.hp <= 0 || a.echo) continue;
      for (let j = i + 1; j < all.length; j++) {
        const b = all[j];
        if (b.hp <= 0 || b.echo || a.team === b.team) continue;
        if (Math.abs(a.y - b.y) >= 40) continue;
        // A run that only ends on distance (双月轮舞) goes through bodies: two foes side by side would otherwise pin it.
        if (passing(a) || passing(b)) continue;
        const dx = b.x - a.x;
        const adx = Math.abs(dx);
        if (adx >= GAP) continue;
        const push = (GAP - adx) / 2;
        const sign = dx === 0 ? 1 : Math.sign(dx);
        a.x = clamp(a.x - sign * push, X_MIN, X_MAX);
        b.x = clamp(b.x + sign * push, X_MIN, X_MAX);
      }
    }
  }

  /** 诗超绊: a MyGO teammate answers the call — health cap 20% of the borrowed sheet, hits at 30%. */
  summonAlly(owner: Fighter): void {
    const old = this.fighters.find(f => f.minion && f.team === owner.team);
    if (old) this.dismissMinion(old, false);
    const pool = bandMembers(MINION_BAND, owner.data.id);
    const data = pool[Math.floor(this.random() * pool.length)];
    if (!data) return;
    const m = makeFighter({ ...data, hp: Math.round(data.hp * MINION_HP_RATIO) }, this.minionSeq++, {
      x: clamp(owner.x - owner.facing * 46, X_MIN, X_MAX),
      facing: owner.facing,
      controller: null,
      energy: 0,
      team: owner.team,
    });
    m.hp = m.data.hp;
    m.minion = true;
    m.dmgMul = .3;
    m.life = MINION_LIFE;
    this.lockUltSummon(owner, m);
    while (this.totalHits.length <= m.id) { this.totalHits.push(0); this.maxCombo.push(0); }
    this.fighters.push(m);
    this.sparks(m.x, m.y - 80, m.data.color, 16);
    this.effect('super', m.x, m.y - 80, m.data.color, .5, { radius: 60 });
    this.text(m.data.name + '！', m.x, m.y - 210, m.data.color, .8, 20);
  }

  /** 和姐姐在一起: one named roster member, same cap as 诗超绊. */
  summonNamed(owner: Fighter, id: string): void {
    const data = ROSTER_BY_ID.get(id);
    if (!data) return;
    const old = this.fighters.find(f => f.minion && f.team === owner.team);
    if (old) this.dismissMinion(old, false);
    const m = makeFighter({ ...data, hp: Math.round(data.hp * MINION_HP_RATIO) }, this.minionSeq++, {
      x: clamp(owner.x - owner.facing * 46, X_MIN, X_MAX),
      facing: owner.facing,
      controller: null,
      energy: 0,
      team: owner.team,
    });
    m.hp = m.data.hp;
    m.minion = true;
    m.dmgMul = .3;
    m.life = MINION_LIFE;
    this.lockUltSummon(owner, m);
    while (this.totalHits.length <= m.id) { this.totalHits.push(0); this.maxCombo.push(0); }
    this.fighters.push(m);
    this.sparks(m.x, m.y - 80, m.data.color, 16);
    this.effect('super', m.x, m.y - 80, m.data.color, .5, { radius: 60 });
    this.text(m.data.name + '！', m.x, m.y - 210, m.data.color, .8, 20);
  }

  /** 召唤队友的大招: the bar stays shut until this minion leaves, so the ult cannot chain. */
  private lockUltSummon(owner: Fighter, m: Fighter): void {
    if (!owner.attack?.skill.super) return;
    m.summoner = owner.id;
    m.ultSpawn = true;
    // ponytail: not a real duration. dismissMinion clears the tag. Ceiling: a minion that
    // leaves without dismissMinion holds the lock for about twelve days.
    addMod(owner, 'noGain', 1e6, { tag: 'summon' });
  }

  /** 对半分: another Nonoka steps out just behind the foe. Short life, soft hits, normals only. */
  summonHalf(owner: Fighter): void {
    const old = this.fighters.find(f => f.minion && f.team === owner.team);
    if (old) this.dismissMinion(old, false);
    const foe = this.targetFor(owner);
    const face = foe ? foe.facing : owner.facing;
    const anchor = foe ? foe.x : owner.x;
    const m = makeFighter({ ...owner.data, hp: Math.round(owner.data.hp * MINION_HP_RATIO) }, this.minionSeq++, {
      x: clamp(anchor - face * 80, X_MIN, X_MAX),
      facing: face,
      controller: null,
      energy: 0,
      team: owner.team,
    });
    m.hp = m.data.hp;
    m.minion = true;
    m.basic = true;
    m.dmgMul = .3;
    m.life = 6;
    if (inUlt(owner)) m.ultSpawn = true;
    addMod(m, 'noGain', 6);
    while (this.totalHits.length <= m.id) { this.totalHits.push(0); this.maxCombo.push(0); }
    this.fighters.push(m);
    this.sparks(m.x, m.y - 80, m.data.color, 14);
    this.effect('half', m.x, m.y - 80, m.data.color, .45, { radius: 56 });
    this.text('对半分！', m.x, m.y - 210, m.data.color, .8, 20);
  }

  /** 舞台装置: a basic-only copy of Hotaru with no retirement clock. While it stands she wears
   *  the veil and her I slot stays pinned; both lift the moment the device leaves. */
  summonApparatus(owner: Fighter): void {
    // The guest predicts its own 2P presses; summons are host-authoritative.
    if (this.netRole === 'guest') return;
    // One device per owner. Another teammate's minion is not hers to replace.
    if (this.fighters.some(f => f.apparatus && f.summoner === owner.id)) return;
    const m = makeFighter({ ...owner.data, hp: Math.round(owner.data.hp * APPARATUS_HP_RATIO) }, this.minionSeq++, {
      x: clamp(owner.x + owner.facing * 120, X_MIN, X_MAX),
      facing: owner.facing,
      controller: null,
      energy: 0,
      team: owner.team,
    });
    m.hp = m.data.hp;
    m.minion = true;
    m.basic = true;
    m.apparatus = true;
    m.easyAI = true;
    m.taunt = true;
    m.summoner = owner.id;
    m.dmgMul = .3;
    m.life = APPARATUS_FOREVER;
    if (inUlt(owner)) m.ultSpawn = true;
    addMod(owner, 'veil', 1e6, { tag: 'apparatus' });
    while (this.totalHits.length <= m.id) { this.totalHits.push(0); this.maxCombo.push(0); }
    this.fighters.push(m);
    this.sparks(m.x, m.y - 80, m.data.color, 16);
    this.effect('apparatus', m.x, m.y - 80, m.data.color, 1);
    this.text('舞台装置', m.x, m.y - 210, m.data.color, .8, 20);
  }

  /** The I-slot wait after the device leaves: the skill's own cooldown, scaled by her cd mul. */
  private apparatusCd(owner: Fighter): number {
    return (skillsOf(owner)[APPARATUS_SLOT]?.cd ?? APPARATUS_CD) * owner.cdMul;
  }

  private dismissMinion(m: Fighter, expired: boolean): void {
    const i = this.fighters.indexOf(m);
    if (i < 0) return;
    this.fighters.splice(i, 1);
    if (m.summoner != null) {
      const owner = this.fighterById(m.summoner);
      if (owner) clearMod(owner, 'noGain', 'summon');
    }
    // 舞台装置: the veil dies with the device, and only now does the 10s cooldown start counting.
    if (m.apparatus && m.summoner != null) {
      const owner = this.fighterById(m.summoner);
      if (owner) {
        clearMod(owner, 'veil', 'apparatus');
        owner.cooldowns[APPARATUS_SLOT] = Math.max(owner.cooldowns[APPARATUS_SLOT], this.apparatusCd(owner));
      }
    }
    this.sparks(m.x, m.y - 80, m.data.color, 18);
    this.effect('burst', m.x, m.y - 80, m.data.color, .35, { radius: 60 });
    if (expired) this.text('谢幕', m.x, m.y - 200, m.data.color, .8, 18);
  }

  /** 诗超绊: the teammate's brain is stepAI on the master tier; this pass only ages and retires them. */
  private stepMinions(dt: number): void {
    if (!this.fighters.some(f => f.minion)) return;
    const gone: Fighter[] = [];
    for (const m of this.fighters) {
      if (!m.minion) continue;
      m.life = (m.life ?? 0) - dt;
      if (m.hp <= 0 || m.life <= 0) gone.push(m);
      // 舞台装置: the I slot stays shut while the device stands, whatever hastens cooldowns.
      if (m.apparatus && m.summoner != null) {
        const owner = this.fighterById(m.summoner);
        if (owner) owner.cooldowns[APPARATUS_SLOT] = Math.max(owner.cooldowns[APPARATUS_SLOT], this.apparatusCd(owner));
      }
    }
    for (const m of gone) this.dismissMinion(m, m.hp > 0);
  }

  /** 录音: the master's double. It spawns where she stood, holds the tape by reference, and waits
   *  out the recording as a translucent stand-in. Unhittable by the opponents() filter, and hit()
   *  turns it away as a second lock. */
  spawnEcho(owner: Fighter): void {
    const old = this.fighters.find(f => f.echo && f.master === owner.id);
    if (old) this.dismissMinion(old, false);
    const m = makeFighter({ ...owner.data }, this.minionSeq++, {
      x: owner.x,
      facing: owner.facing,
      controller: null,
      energy: 0,
      team: owner.team,
    });
    m.hp = m.data.hp;
    m.echo = true;
    m.master = owner.id;
    m.dmgMul = ECHO_DMG;
    addMod(m, 'noGain', RECORD_TIME * 2 + ECHO_FADE + 1);
    m.tape = { events: owner.recTape, t: 0, total: RECORD_TIME, playing: false, cursor: 0 };
    owner.recLeft = RECORD_TIME;
    owner.recMove = 0;
    while (this.totalHits.length <= m.id) { this.totalHits.push(0); this.maxCombo.push(0); }
    this.fighters.push(m);
    this.sparks(m.x, m.y - 80, m.data.color, 12);
    this.text('REC', owner.x, owner.y - 230, m.data.color, .9, 16);
  }

  /** 录音: the tape ends and the stand-in comes alive. A short grace covers a cast started on the last beat. */
  private startEchoPlayback(master: Fighter): void {
    const m = this.fighters.find(f => f.echo && f.master === master.id);
    if (!m || !m.tape) return;
    m.tape.playing = true;
    m.tape.t = 0;
    m.tape.cursor = 0;
    this.effect('burst', m.x, m.y - 80, m.data.color, .4, { radius: 70 });
  }

  /** 录音: the echo's brain is its tape. Runs before stepFighter so a replayed input lands the same step
   *  the master's did: move sets the stick, jump leaves the ground, atk goes through the normal attack(). */
  private stepEchos(dt: number): void {
    if (!this.fighters.some(f => f.echo)) return;
    const gone: Fighter[] = [];
    for (const m of this.fighters) {
      if (!m.echo) continue;
      const master = this.fighterById(m.master ?? -1);
      if (!master || master.hp <= 0) { gone.push(m); continue; }
      const tape = m.tape;
      if (!tape?.playing) continue;
      tape.t += dt;
      // The cursor lives on the tape: each event performs exactly once, never re-fires on a later step.
      while (tape.cursor < tape.events.length && tape.events[tape.cursor].t <= tape.t) {
        const ev = tape.events[tape.cursor++];
        if (ev.kind === 'move') m.ai.move = ev.v ?? 0;
        else if (ev.kind === 'jump') {
          if (m.y >= FLOOR - .1) {
            m.vy = -600;
            this.audio.play('jump', m.id);
            this.effect('dust', m.x, FLOOR, '#afa1c1', .3, { radius: 25 });
          }
        } else if (ev.kind === 'atk') this.attack(m, ev.v ?? 0);
      }
      if (tape.t >= tape.total + ECHO_FADE) gone.push(m);
    }
    for (const m of gone) {
      this.effect('violet', m.x, m.y - 85, m.data.color, .5, { radius: 60 });
      this.dismissMinion(m, false);
    }
  }

  private fall(f: Fighter, dt: number): void {
    if (this.finaleFlight && f.vx) {
      f.x = clamp(f.x + f.vx * dt, X_MIN, X_MAX);
      if (f.y >= FLOOR) f.vx *= Math.max(0, 1 - dt * 6);
    }
    f.vy += GRAVITY * dt;
    f.y = Math.min(FLOOR, f.y + f.vy * dt);
    if (f.y === FLOOR) f.vy = 0;
  }

  private retire(f: Fighter): void {
    f.hp = 0; f.attack = null; f.queue = []; f.jumpRequest = false; f.jumpBuffer = 0; f.dodgeRequest = false; f.dodgeBuffer = 0; f.blockBuffer = 0; f.blockLeft = 0; f.dodge = 0; f.blocking = false; f.ai.move = 0; f.ai.block = 0;
  }

  private startDodge(f: Fighter): void {
    if (f.purge > 0) return;
    // 音浪无双：主角的闪避换成往前冲锋穿人（导演接管，没格子了就退回原版闪避）。
    if (this.musou && f === this.fighters[0] && this.musou.startDash(this, f)) return;
    f.dodge = DODGE_TIME;
    f.dodgeCd = DODGE_CD * f.dodgeCdMul * (formTune(f)?.dodgeCd ?? 1);
    f.invuln = Math.max(f.invuln, DODGE_INVULN);
    f.blocking = false;
    f.walk = 0;
    this.audio.play('jump', f.id);
    this.effect('dust', f.x, FLOOR, '#afa1c1', .3, { radius: 25 });
    this.effect('ghost', f.x, f.y, f.data.color, .2, { fighter: f.id, alpha: .35 });
  }

  private stepFighter(f: Fighter, dt: number): void {
    if (f.hp <= 0) { this.retire(f); this.fall(f, dt); return; }
    const c = f.controller !== null ? CONTROLS[f.controller] : undefined;
    const human = f.controller !== null;

    // ponytail: in-place decay. The .map() this replaced handed GC a fresh 6-slot array per
    // fighter per fixed step (~500-700/s across a match) for no semantic gain.
    const cdRate = f.data.trait === 'beat' ? 1 + f.beatStacks * .06 : 1;
    const atk = atkMul(f);
    for (let i = 0; i < f.cooldowns.length; i++) {
      const rate = cdRate * (i <= 1 ? atk : 1);
      f.cooldowns[i] = Math.max(0, f.cooldowns[i] - dt * rate);
      // 一人二役: the form that is not up keeps cooling at the same rate.
      if (f.formCds[i] > 0) f.formCds[i] = Math.max(0, f.formCds[i] - dt * rate);
    }
    const recWas = f.recLeft;
    const comboWas = f.comboTime;
    const parryWas = f.parry;
    for (const key of DECAY_TIMERS) f[key] = Math.max(0, f[key] - dt);
    // 完美格挡: a window that ran out on nothing is a whiff. A success zeroes parry in hit(), so it never gets here.
    if (parryWas > 0 && f.parry === 0) f.parryLock = PARRY_WHIFF_LOCK;
    // 彩虹色: a finished 4-hit string is a happy moment — the window just closed on a live combo.
    if (comboWas > 0 && f.comboTime === 0 && f.combo >= 4) rainbowRoll(this, f);
    tickStatus(this, f, dt);
    tickMods(this, f, dt);
    for (const watch of STEP_WATCHERS) watch(this, f, dt);
    // 心跳计: declared per character (CharacterData.heart), so no id branch here.
    if (f.data.heart) stepHeart(this, f, dt);
    if (recWas > 0 && f.recLeft === 0) this.startEchoPlayback(f);
    if (f.hp <= 0) { this.retire(f); this.fall(f, dt); return; }
    // ponytail: the 7s timer can die mid-swing. Hold a sliver so the king sheet lasts that one staff hit, then drop it.
    if (f.king && f.frenzy <= 0) {
      // A form with its own U I O (frenzy.skills) also finishes those in costume; L draws from the special sheet.
      const open = !!f.data.frenzy?.skills;
      const swinging = !!f.attack && (f.attack.index <= 1 || (open && f.attack.index <= 4));
      if (swinging) f.frenzy = .05;
      else dropForm(f);
    }
    if (f.root > 0) {
      f.root = Math.max(0, f.root - dt);
      if (f.root === 0) { f.rootHits = 0; f.rootBreak = 0; f.rootLevel = 'move'; }
      f.vx = 0;
      if (f.rootLevel === 'freeze') f.vy = 0;
    }
    settleRootMark(this, f);
    // 我要拉黑他: frozen solid — knockback from follow-up hits never moves the body.
    if (f.ban > 0) f.vx = 0;
    if (f.knocked > 0 && f.y >= FLOOR - .1 && f.vy >= 0) { f.knocked = Math.max(0, f.knocked - dt); f.downTime += dt; }
    if (f.stun <= 0 && f.knocked <= 0) f.hitBySuper = false;
    if (!f.comboTime) f.combo = 0;
    gainEnergy(f, dt * 2);
    if (f.regen > 0) f.hp = Math.min(f.data.hp, f.hp + f.data.hp * f.regen * dt);
    const drip = regenPerSec(f);
    if (drip) f.hp = Math.min(f.data.hp, f.hp + drip * dt);

    const grounded = f.y >= FLOOR - .1;
    if (f.blockTap >= 0) f.blockTap += dt;
    // 混乱: one swap at the stick covers humans, the CPU and the online guest (its keys land here too).
    // Facing follows the swapped walk, and the back-step dodge runs off facing, so both turn with it.
    // 跟班: the stick, the guard, the dodge and the jump are all theirs to lose; stepFollow walks the body.
    const following = has(f, 'follow');
    const move = following ? 0 : (human
      ? (c && this.keys.has(c.right) ? 1 : 0) - (c && this.keys.has(c.left) ? 1 : 0)
      : this.mode !== 'training' || f.echo || f.minion ? f.ai.move : 0) * moveSign(f) || 0;
    // 录音: the tape records the stick, not the body — changes only, so the echo reads a clean script.
    if (f.recLeft > 0 && move !== f.recMove) {
      f.recTape.push({ t: RECORD_TIME - f.recLeft, kind: 'move', v: move });
      f.recMove = move;
    }
    const blockHeld = !following && (human ? !!c && this.keys.has(c.block)
      : this.mode !== 'training' || f.minion ? f.ai.block > 0
      // 训练场的木桩：设置里打开「木桩格挡」就一直按住格挡。
      : !f.echo && this.options.training?.dummyGuard === true);

    if (f.dodgeRequest) { f.dodgeBuffer = INPUT_BUFFER; f.dodgeRequest = false; }
    // Humans can cut recovery into a block or a dodge once the move has already hit. CPU stays committed.
    if (human && f.attack && effectSettled(f.attack)) {
      const wantDodge = f.dodgeBuffer > 0 && grounded && f.dodgeCd <= 0 && f.root <= 0 && f.ban <= 0 && f.purge <= 0;
      const wantBlock = (blockHeld || f.blockBuffer > 0) && grounded && f.guardBroken <= 0 && f.guard > 0 && f.purge <= 0;
      if (wantDodge) {
        f.attack = null;
        f.dodgeBuffer = 0;
        f.blockBuffer = 0;
        this.startDodge(f);
      } else if (wantBlock) {
        f.attack = null;
        if (!blockHeld) f.blockLeft = Math.max(f.blockLeft, BLOCK_MIN);
        f.blockBuffer = 0;
      } else if (move && grounded && SCRIPTS[f.attack.skill.fx]?.walkCancel) {
        f.attack = null;
      }
    }

    let free = !f.attack && f.stun <= 0 && !f.knocked && f.dodge <= 0;
    if (f.purge > 0) { f.dodgeBuffer = 0; f.dodgeRequest = false; f.blockBuffer = 0; f.blockLeft = 0; }
    if (f.dodgeBuffer > 0) {
      if (grounded && free && f.dodgeCd <= 0 && f.root <= 0 && f.ban <= 0 && f.purge <= 0 && !following) { f.dodgeBuffer = 0; this.startDodge(f); free = false; }
      else if (grounded && !inputLocked(f)) f.dodgeBuffer = Math.max(0, f.dodgeBuffer - dt);
    }

    const canGuard = grounded && free && f.guardBroken <= 0 && f.guard > 0 && f.purge <= 0 && f.debt <= 0
      && !(f.root > 0 && f.rootLevel === 'freeze');
    if (canGuard && (blockHeld || f.blockLeft > 0 || f.blockBuffer > 0)) {
      if (!blockHeld && f.blockBuffer > 0) f.blockLeft = Math.max(f.blockLeft, BLOCK_MIN);
      if (!blockHeld) f.blockBuffer = 0;
      f.blocking = blockHeld || f.blockLeft > 0;
    } else f.blocking = false;
    if (f.blockLeft > 0) f.blockLeft = Math.max(0, f.blockLeft - dt);
    if (f.blockBuffer > 0 && !inputLocked(f) && !this.airborne(f)) f.blockBuffer = Math.max(0, f.blockBuffer - dt);
    if (!f.blocking) f.guard = clamp(f.guard + dt * 15, 0, 100);

    if (free) {
      if (move && (human || !f.blocking)) f.facing = Math.sign(move) as 1 | -1;
      // Only the CPU reads a target here; humans skip the search entirely.
      if (!human && (f.ai.block > 0 || f.queue.length)) {
        const o = this.nearestEnemyTo(f, f.x);
        if (o) f.facing = f.ai.block > 0 ? f.ai.facing : (o.x >= f.x ? 1 : -1);
      }
    }

    if (f.jumpRequest) { f.jumpBuffer = INPUT_BUFFER; f.jumpRequest = false; }
    // 音浪无双：主角空中再按一次跳 = 二段跳。
    if (this.musou && f === this.fighters[0] && f.jumpBuffer > 0 && !grounded && this.musou.airJump(this, f)) f.jumpBuffer = 0;
    const jumpHeld = human && !!c && c.jump.some(code => this.keys.has(code));
    const canHop = grounded && f.stun <= 0 && f.knocked <= 0 && f.dodge <= 0 && !f.blocking && f.root <= 0 && f.ban <= 0 && !following;
    // 跳取消: a skill can name the second a jump press drops the move and hops. No cooldown refund —
    // the cast was paid. The cancel binds to that one attack instance, so a move queued on the same
    // frame is not eaten by the buffered hop. Jabs keep their own convert path below.
    // Snapshot the swing. `skillHold` is only a boolean, so it does not keep `f.attack` narrowed.
    const attack = f.attack;
    const skillHold = !!attack && attack.index > 1;
    const cancelAt = attack && attack.index > 1 ? attack.skill.jumpCancel : null;
    const cancelTarget = attack && attack.index > 1 && cancelAt != null && attack.t >= cancelAt ? attack : null;
    // A held jump leaves the ground during a jab and comes back out on landing. Skills stay put unless they say otherwise.
    if (jumpHeld && canHop && f.vy >= 0 && (!skillHold || cancelTarget)) {
      const convert = f.attack && !f.attack.skill.air && f.attack.index <= 1 ? f.attack.index : -1;
      if (convert >= 0) { f.cooldowns[convert] = 0; f.attack = null; }
      else if (cancelTarget) f.attack = null;
      f.vy = -600 * jumpMul(f);
      f.jumpBuffer = 0;
      if (f.recLeft > 0) f.recTape.push({ t: RECORD_TIME - f.recLeft, kind: 'jump' });
      this.audio.play('jump', f.id);
      this.effect('dust', f.x, FLOOR, '#afa1c1', .3, { radius: 25 });
      if (convert >= 0) this.attack(f, convert);
    }
    const fired = this.releaseQueue(f, dt);
    if (fired && !jumpHeld) { f.jumpBuffer = 0; f.jumpRequest = false; }
    else if (f.jumpBuffer > 0) {
      if (canHop && (!f.attack || f.attack === cancelTarget)) {
        f.jumpBuffer = 0;
        f.attack = null;
        f.vy = -600 * jumpMul(f);
        if (f.recLeft > 0) f.recTape.push({ t: RECORD_TIME - f.recLeft, kind: 'jump' });
        this.audio.play('jump', f.id);
        this.effect('dust', f.x, FLOOR, '#afa1c1', .3, { radius: 25 });
      } else if (grounded && !inputLocked(f)) f.jumpBuffer = Math.max(0, f.jumpBuffer - dt);
    }
    if (human && c && this.airborne(f) && !f.attack) {
      const index = this.keys.has(c.attacks[1]) ? 1 : this.keys.has(c.attacks[0]) ? 0 : -1;
      if (index >= 0) {
        if (f.vy < 0 && f.y >= FLOOR - 2) f.cooldowns[index] = 0;
        this.attack(f, index);
      }
    }
    // 音浪无双地面按住 J 自动连挥普攻，减负防手酸；重击和踩拍点按照常手动。
    if (this.mode === 'musou' && human && c && f === this.fighters[0] && !this.airborne(f) && !f.attack && !f.queue.length && !this.musou?.busy() && this.keys.has(c.attacks[0])) {
      this.attack(f, 0);
    }

    if (f.dodge > 0) {
      f.x -= f.facing * DODGE_SPEED * dt;
      f.walk = 0;
    } else if (f.stun <= 0 && !f.blocking && !f.knocked && f.root <= 0 && f.ban <= 0) {
      // Air normals keep drift so a jump-in can still be steered. A melee flurry stays planted.
      const flurry = !!f.attack && (f.attack.skill.count ?? 0) > 1 && f.attack.skill.type !== 'projectile';
      const factor = !f.attack ? 1 : f.attack.skill.air ? .6 : f.attack.skill.type === 'light' && !flurry ? .25 : 0;
      const beatMove = f.data.trait === 'beat' ? 1 + f.beatStacks * .02 : 1;
      const sprint = speedMul(f);
      // 帝王引擎式误会: walking at a 矢仓蓬咲 whose heart is out of control, the legs go.
      f.x += move * f.data.speed * f.moveMul * beatMove * sprint * dreadMul(this, f, move) * factor * dt;
      if (move && factor && grounded) f.walk += dt * 12; else f.walk = 0;
      // Every footfall (two per 0.5s stride, as clips.ts plays the walk) leaves the character's step mark.
      const step = f.data.aura?.step;
      if (step && f.walk > dt * 12 && Math.floor(f.walk / 3) !== Math.floor((f.walk - dt * 12) / 3)) {
        this.effect(step, f.x + f.facing * 10, FLOOR, f.data.color, .55, { dir: f.facing });
      }
    }

    // 梦想即力量！: walking and airborne movement trail the tinted afterimage too — attacks
    // already ghost in updateAttack, dashes stamp their own, so this covers the rest.
    // Nono国王 uses the same clock and does not trail.
    if (f.frenzy > 0 && !f.king && (f.walk > 0 || f.y < FLOOR - .5) && Math.floor(f.frenzy * 16) !== Math.floor((f.frenzy + dt) * 16)) {
      const clip = clipFor(f);
      this.effect('ghost', f.x, f.y, f.data.color, .28, { fighter: f.id, alpha: .5, tint: f.data.frenzy?.tint ?? '#a5714f', sheet: clip.sheet, col: clip.col, row: clip.row, facing: f.facing });
    }

    f.x += f.vx * dt;
    f.vx *= Math.exp(-9 * dt);
    // A juggled float falls slower, so launch into a jump attack has time to connect.
    const juggled = !grounded && f.stun > 0 && f.knocked <= 0;
    // 时停级定身: the body hangs where the pulse caught it, gravity included.
    if (!(f.root > 0 && f.rootLevel === 'freeze')) f.vy += GRAVITY * (juggled ? .6 : 1) * dt;
    f.y += f.vy * dt;
    if (f.y > FLOOR) {
      if (f.vy > 350) {
        f.landing = .12;
        // 悬浮: a floating body settles in light instead of kicking up dust — unless it was knocked down onto the floor.
        const hover = f.data.view.kind === 'sprite' ? f.data.view.hover : undefined;
        if (hover?.aura && f.knocked <= 0 && f.hp > 0) this.effect(`${hover.aura}-land`, f.x, FLOOR, f.data.color, .45);
        else this.effect('dust', f.x, FLOOR, '#afa1c1', .3, { radius: 25 });
      }
      f.y = FLOOR;
      f.vy = 0;
      if (f.attack?.skill.air) f.attack = null;
    }
    f.x = clamp(f.x, X_MIN, X_MAX);
    if (following) this.stepFollow(f, dt);
    // 完美格挡: the swing that got perfect-blocked stops here and the body staggers, like a hit without the damage.
    if (f.parried > 0) { f.stun = Math.max(f.stun, f.parried); f.attack = null; f.parried = 0; }
    updateAttack(this, f, dt);
    f.x = clamp(f.x, X_MIN, X_MAX);
    // After the cast and any channel that just lengthened a cooldown, so the same step cannot leave a skill on the clock.
    if (this.trainOn('noCd')) { f.cooldowns[2] = 0; f.cooldowns[3] = 0; f.cooldowns[4] = 0; }
    if (this.trainOn('infiniteUlt')) f.energy = f.energyMax;
  }

  /** 跟班: the body trots after its leader and stays FOLLOW_GAP behind her back, turns when she turns and hops
   *  when she jumps. Being knocked down shakes it off. Knockback still lands; the trot pulls them back.
   *  A move that is placing this body (千樱梨联盟集合's pull and drums) owns x until that phase ends —
   *  the trot would walk them straight back off the spot, and who steps first would decide which write won. */
  private stepFollow(f: Fighter, dt: number): void {
    const o = followLeader(this, f);
    if (!o || f.knocked > 0) { endFollow(this, f); return; }
    const a = o.attack;
    if (a && a.hold === f.id && SCRIPTS[a.skill.fx]?.placesHold?.includes(a.mode ?? -1)) return;
    const tx = clamp(o.x - o.facing * FOLLOW_GAP, X_MIN, X_MAX);
    const gap = tx - f.x;
    const step = Math.sign(gap) * Math.min(Math.abs(gap), FOLLOW_PACE * dt);
    f.x = clamp(f.x + step, X_MIN, X_MAX);
    const grounded = f.y >= FLOOR - .1;
    if (Math.abs(step) > .4 && grounded && f.stun <= 0) f.walk += dt * 12;
    if (f.stun <= 0) f.facing = o.facing;
    if (o.vy < -300 && o.y >= FLOOR - 40 && grounded && f.stun <= 0) f.vy = -FOLLOW_HOP;
  }

  /** Training-only. Missing prefs stay on; other modes never read them. */
  private trainOn(flag: 'noCd' | 'infiniteUlt'): boolean {
    return this.mode === 'training' && this.options.training?.[flag] !== false;
  }

  /** ponytail: compacts the three visual lists in place — the per-step filter chains here
   *  allocated a fresh array apiece even when nothing expired. */
  /** Online guest: step the local fighter (2P) immediately on 1P keys so movement, jumps, dodges
   *  and attack startups respond at 0ms; projectiles and opponent damage wait for the host snapshot. */
  stepGuestLocal(dt: number): void {
    if (this.netRole !== 'guest' || this.paused) return;
    const p1 = this.fighters[0];
    const p2 = this.fighters[1];
    if (p1) p1.controller = null;
    if (p2) p2.controller = 0;
    this.accumulator = Math.min(this.accumulator + dt, STEP * 6);
    while (this.accumulator >= STEP) {
      this.accumulator -= STEP;
      if (this.hitstop > 0) {
        this.hitstop = Math.max(0, this.hitstop - STEP);
        continue;
      }
      if (this.phase !== 'fight' || this.timeStop !== null) continue;
      if (p2) {
        const projLen = this.projectiles.length;
        const effLen = this.effects.length;
        this.stepFighter(p2, STEP);
        advanceAnim(p2, STEP);
        this.projectiles.length = projLen;
        for (let i = effLen; i < this.effects.length; i++) this.effects[i].local = true;
      }
      if (p1) advanceAnim(p1, STEP);
    }
  }

  /** Effects that ride a fighter take its post-step position, so a lunging swing never trails the body. */
  private snapFollowers(): void {
    for (const e of this.effects) {
      if (e.follow == null) continue;
      const o = this.fighterById(e.follow);
      if (o) { e.x = o.x + (e.ox ?? 0); e.y = o.y + (e.oy ?? 0); }
    }
  }

  /** Online guest: the host owns which effects exist, the guest only runs their clocks. */
  netVisuals(dt: number): void { this.updateVisuals(dt, true); }

  private updateVisuals(dt: number, holdEffects = false): void {
    let w = 0;
    for (let i = 0; i < this.effects.length; i++) {
      const e = this.effects[i];
      if (e.cast && (e.life > e.cast.tail || e.follow !== undefined)) {
        const owner = e.fighter != null ? this.fighterById(e.fighter) : undefined;
        const attack = owner && owner.hp > 0 ? owner.attack : null;
        if (e.until !== undefined || attack?.serial !== e.cast.serial || (e.cast.mode != null && attack.mode !== e.cast.mode)) {
          if (e.life > e.cast.tail) {
            e.until ??= e.max - e.life;
            e.life = e.cast.tail;
          }
          e.follow = undefined;
        }
      }
      e.life = holdEffects && !e.local ? Math.max(.001, e.life - dt) : e.life - dt;
      if (e.life > 0) this.effects[w++] = e;
    }
    this.effects.length = w;
    w = 0;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt;
      if (p.life > 0) this.particles[w++] = p;
    }
    this.particles.length = w;
    // Same hard cap as before (keep the newest 320); copyWithin drops the oldest without allocating.
    const over = this.particles.length - 320;
    if (over > 0) { this.particles.copyWithin(0, over); this.particles.length -= over; }
    w = 0;
    for (let i = 0; i < this.texts.length; i++) {
      const t = this.texts[i];
      t.life -= dt; t.y -= 28 * dt;
      if (t.life > 0) this.texts[w++] = t;
    }
    this.texts.length = w;
  }
}
