import type { CharacterData, FormTune, RootLevel, Skill } from '../data/types.ts';
import { cheerThief, type Mod } from './mods.ts';
import { COMBO_DECAY, COMBO_ESCAPE, FLOOR, clamp } from './constants.ts';

export type AnimState =
  | 'idle' | 'run' | 'jump' | 'block' | 'dodge' | 'hurt' | 'down' | 'ko'
  | 'light' | 'heavy' | 'skill1' | 'skill2' | 'skill3' | 'super';

export const ATTACK_STATES: AnimState[] = ['light', 'heavy', 'skill1', 'skill2', 'skill3', 'super'];

/** A move's current HUD tint, keyed by its effect. Character scripts register dynamic tints. */
export const SLOT_TINTS: Record<string, (f: Fighter) => string | undefined> = {};

/** 音浪无双杂兵的轻量状态：仍是 Fighter（原版 75 人的技能脚本都能打到它），但 AI / 渲染 / 受击都走轻量分支。 */
export interface MobState {
  kind: 'fan' | 'glow' | 'amp' | 'guard' | 'scalper';
  speed: number;
  /** 保安的盾：还剩几下重击 / 技能才破（破之前轻击只吃两成）。 */
  shield: number;
  /** 黄牛：抢到经验后逃跑的剩余秒数；抢到多少。荧光棒：下一次投掷倒计时。 */
  flee: number;
  stolen: number;
  throwCd: number;
  atkCd: number;
  phase: number;
  /** 围上来时停在离主角多远：每只不同，人群才会散开围成一圈而不是叠成一坨。 */
  gap: number;
  /** 画面纵深（仅绘制）：0 在后排，1 在前排；往下错开几像素并略放大，人群才有厚度。 */
  depth: number;
  /** 空中旋转角（仅绘制）。 */
  spin: number;
  /** 最后一次被打的方向与力度，死亡时按它把尸体抛飞。 */
  lastDir: number;
  lastKnock: number;
  /** 精英：体型更大、带描边和血条；砸地前有预警（windup 倒数，dir 是砸的方向），打倒掉宝箱。 */
  /** move：这次抡的是哪一招（砸地 / 抓投 / 霸体冲刺）；act：冲刺剩余秒数。 */
  elite?: { windup: number; max: number; dir: 1 | -1; cd: number; reach: number; move?: 'slam' | 'grab' | 'dash'; act?: number };
  /** 最后一下是不是不踩拍的轻击（音箱怪据此决定原地炸还是被打飞到人群里炸）。 */
  light?: boolean;
  /** 次数盾：剩几格（每次命中敲掉一格，不管伤害多高）。厚甲：单次伤害低于这个值几乎不掉血。 */
  pips?: number;
  pipMax?: number;
  armor?: number;
  /** 应援团长：躲在后排，隔一会儿给身边的人加次数盾。 */
  captain?: { cd: number };
  /** 编队里一起走的人：同一个速度，不散开。 */
  squad?: boolean;
  /** 围堵圈的人墙：-1 左墙、1 右墙。站得住（不飞），普攻不踩拍只吃一半。 */
  wall?: -1 | 1;
  /** 带电反伤倒计时（秒）：>0 时全身带红电刺，盲目下砸会吃反伤，用横向冲锋 / 远程可破除。 */
  thorns?: number;
  thornsCd?: number;
}

export interface Attack {
  skill: Skill;
  index: number;
  serial: number;
  t: number;
  emitted: boolean;
  shots: number;
  /** Shots this cast will fire. 0 means use the skill's count. */
  burst: number;
  /** Fighter ids already hit by this attack instance. */
  hit: Set<number>;
  /** Hits this move can absorb during wind-up without being interrupted. */
  endure: number;
  /** Attack time when 推落 starts the slow lift. 0 means no lift pending. */
  liftAt: number;
  /** Attack time when 推落 releases the held fighter. 0 means no release pending. */
  tossAt: number;
  /** 微笑大回旋: the one mid-flight reversal has been spent. */
  flipped?: boolean;
  /** Fighter id held by 信用 before the slam. -1 means nobody. */
  hold: number;
  /** World x where 高性能作曲AI planted its lane. */
  anchor: number;
  /** This cast cut in (escape or ahead of another input). Its hit ignores timed invuln and armour. */
  pierce?: boolean;
  /** 一人二役: the form the move was cast in, so its cells stay on that form's sheet after a swap. */
  form?: number;
  /** FormTune.whiff: the missed J / K has already been held for its extra recovery. */
  whiffed?: boolean;
  /** Per-move phase. 剑道三连: 0 pending, 1 tap, 2 stance, 3 waves. 请你喝茶: 0 lunge, 1 caught, 2 whiff. */
  mode?: number;
  /** 双月轮舞: where the run stood last step and how long it has made no headway (the stall failsafe). */
  runX?: number;
  stall?: number;
  /** 花园兔王: the eruption clock, rabbits already shown, and the carried body's lift. */
  warren?: { open: number; shown: number; from: number; base: number };
}

export interface QueuedInput { index: number; ttl: number }

/** 录音: one captured action. t is seconds since the tape started rolling. */
export interface RecEvent { t: number; kind: 'move' | 'jump' | 'atk'; v?: number }

/** The tape an echo performs: the master wrote into events while recording, then the echo plays it once. */
export interface RecTape {
  events: RecEvent[];
  /** Playback clock, running only once playing is set. */
  t: number;
  /** Length of the recording window the events were captured in. */
  total: number;
  playing: boolean;
  /** Events before this index are done; the driver resumes here so nothing replays twice. */
  cursor: number;
}

export interface Fighter {
  data: CharacterData;
  id: number;
  team: number;
  /** Index into CONTROLS, or null for CPU. */
  controller: number | null;
  x: number; y: number; vx: number; vy: number;
  facing: 1 | -1;
  hp: number; energy: number; guard: number;
  /** Meter cap: the super's own cost, never below the arcade 100. */
  energyMax: number;
  blocking: boolean;
  stun: number; invuln: number; comboTime: number; hitFlash: number; landing: number; guardBroken: number;
  knocked: number; downTime: number;
  /** The last hit that connected was a super. Lets 恐湖 break that combo. */
  hitBySuper: boolean;
  /** 必杀状态（ult.ts）：L 带来的效果还剩多少秒；这期间造成的伤害都算必杀攻击。 */
  ultLeft: number;
  /** 必杀状态：L 期间召出来的队友，存在期间打出的伤害都算必杀攻击。 */
  ultSpawn?: boolean;
  /** 超恢复: seconds of hp regen and a lock on J/K. The brace timer is separate. */
  feast: number;
  /** 无敌仓库大王: seconds left of the box form. Halves damage taken (grabs and supers
   *  excepted) and drips hp back; the king flag rides the same clock for the sheet swap. */
  box: number;
  /** 直接无限大: seconds left on the bill window. Damage taken is stored in debtDmg, not subtracted yet. */
  debt: number;
  debtDmg: number;
  /** Seconds 多夸夸我嘛 keeps the fighter from walking, jumping, dodging, or dashing. */
  root: number;
  /** Clean hits taken during the current root. Cleared when the root ends. */
  rootHits: number;
  /** Clean hits the current root can absorb before it breaks early. 0 holds until the clock lifts it. */
  rootBreak: number;
  /** The fx that applied the current root: its own follow-up hits do not count toward the break. */
  rootFx: string;
  /** 异常·冻住: the visual the status that laid this 定身 asked for (statusMarks.ts). '' falls back to the
   *  defender's own data.rootFx. Cleared, with its expire graphic, the step the root lifts. */
  rootMark: string;
  /** Tier of the current root. Only read while root > 0; 'move' is the arcade default. */
  rootLevel: RootLevel;
  /** 我要拉黑他: seconds of total lock. Hits during it deal half damage and nothing shortens it. */
  ban: number;
  /** 鼓点: beat stacks from landing hits; spent on cooldown speed and walk speed, lost on taking hits. */
  beatStacks: number;
  /** Seconds left of 就由我来结束一切: faster J/K, the frenzy sheet, brown afterimages. */
  frenzy: number;
  /** 就由我来结束一切: ground lights chained during the frenzy, and seconds before the chain cools off. */
  jabChain: number;
  jabChainClock: number;
  /** 绊创膏: seconds of no-flinch left. Hits still land, but nothing stops the move in progress. */
  braced: number;
  /** 梦想即力量！: throttle on the golden absorb feedback so a volley pops one ring, not seven. */
  braceFx: number;
  /** 禁回: seconds of energy-gain lock. Every gain funnels through gainEnergy, so one check
   *  here blocks hit gains, defender gains, block taps and idle regen; drains stay raw. */
  noGain: number;
  /** 高肌肉！: seconds of +30% damage left while the flex holds. */
  muscle: number;
  /** 秋叶原马拉松: seconds of faster walking left. Stacks on top of moveMul. */
  sprint: number;
  /** 花道·缠: seconds of 减速 left. Walk and jump both run through it (mods.speedMul / jumpMul). */
  slow: number;
  /** 秋叶原马拉松: seconds of no-flinch. Damage and knockback stay full; grabs and supers ignore it. */
  poise: number;
  /** 九字真言: seconds the fighter cannot block or back-dodge. Walking and jumping stay open. */
  purge: number;
  /** 脆弱: seconds of extra damage taken. 0 is neutral. */
  frail: number;
  /** Added fraction of damage taken while frail is up. 0.2 is +20%. */
  frailBonus: number;
  /** Remaining back-dodge time and its cooldown. */
  dodge: number; dodgeCd: number;
  dodgeRequest: boolean;
  /** Seconds a dodge press is kept. The clock pauses while the fighter cannot act. */
  dodgeBuffer: number;
  /** Seconds the block key has been held; -1 when released. A tap shorter than DODGE_TAP becomes a dodge. */
  blockTap: number;
  /** A block press kept until it can happen. The clock pauses while a move or stun is on. */
  blockBuffer: number;
  /** A released tap keeps guarding this long, so the block is actually there. */
  blockLeft: number;
  /** 完美格挡: seconds left on the open timing window; 0 when shut. A window that runs out arms parryLock. */
  parry: number;
  /** 完美格挡: after a whiffed window, presses do not open a new one until this runs out. */
  parryLock: number;
  /** 完美格挡: the counter orb's own cooldown, so a blocked barrage does not answer shot for shot. */
  parryOrbCd: number;
  /** 完美格挡: stagger owed by a melee swing that was perfect-blocked; applied before the next attack step. */
  parried: number;
  attack: Attack | null;
  attackSerial: number;
  cooldowns: number[];
  queue: QueuedInput[];
  jumpRequest: boolean;
  jumpBuffer: number;
  combo: number; hitCount: number;
  walk: number;
  animState: AnimState; animTime: number; animSerial: number;
  /** clock/wall/wallCd/jabs: 铁壁 — master CPU's hidden answer to a J mash (see ai.ts). */
  ai: { wait: number; move: number; block: number; facing: 1 | -1; press: number; clock: number; wall: number; wallCd: number; jabs: number[] };
  /** 诗超绊 teammate: a real Fighter on loan. Never counts toward the round, never gets the CPU brain. */
  minion?: boolean;
  /** Seconds before a summoned teammate bows out. Only minions carry it; kept out of DECAY_TIMERS on purpose. */
  life?: number;
  /** 召唤队友的大招: who called this minion, so their 禁回气 drops when it leaves. */
  summoner?: number;
  /** 对半分: J/K only. ponytail: also the translucent veil — a second basic fighter would fade too. */
  basic?: boolean;
  /** 舞台装置: a basic-only copy on no retirement clock; the owner's veil and gated cooldown
   *  ride on it and are handed back the moment it leaves. */
  apparatus?: boolean;
  /** 舞台装置: runs the easy brain whatever the match difficulty is. */
  easyAI?: boolean;
  /** 舞台装置: enemy CPUs prefer this body over anyone else while it stands. */
  taunt?: boolean;
  /** 彩虹色: internal cooldown between two blessing procs. */
  rainbowCd: number;
  /** 麦子越踩越坚强: game time the damage window counts from; every roll starts it over. */
  wheatFrom: number;
  /** Nono国王: the king common sheet stays up through the last staff swing after the timer. */
  king?: boolean;
  /** Challenge buff: multiplier on this fighter's final damage. 1 is neutral. */
  dmgMul: number;
  /** Challenge mode's own base damage boost, its own factor so deck buffs multiply on top of it. 1 is neutral. */
  baseDmgMul: number;
  /** Challenge buff: fraction of max health healed per second during the fight. 0 is neutral. */
  regen: number;
  /** 没问题的哦…: crit chance rolled per unblocked hit. 0 is neutral. */
  critChance: number;
  /** 碧天伴走: seconds added to the combo window, and the decay per extra combo hit. */
  comboTimeBonus: number;
  comboDecay: number;
  /** 来组乐队吧！: multiplier on every energy gain. 1 is neutral. */
  energyMul: number;
  /** 就算是迷子也要前进: walk-speed multiplier and back-dodge-cooldown multiplier. 1 is neutral. */
  moveMul: number;
  dodgeCdMul: number;
  /** 再来一次: multiplier on skill cooldowns. 1 is neutral. */
  cdMul: number;
  /** 堕天: added damage multiplier while this fighter is below half health. 0 is neutral. */
  lowHpDmg: number;
  /** 这是最后通牒: added damage multiplier taken while below quarter health. 0 is neutral. */
  executeDmg: number;
  /** 潜在表明: fraction of damage dealt healed back. 0 is neutral. */
  lifesteal: number;
  /** 竟敢无视灯: fraction of melee damage reflected at the attacker. 0 is neutral. */
  thorns: number;
  /** 荆棘的蓝蔷薇: seconds left on the thorn window; hitting zero hands thorns back to roseBase. */
  rose: number;
  /** The thorns value the rose window arms over, so a challenge deck's own thorns survives the bloom. */
  roseBase: number;
  /** 漆黑呐喊: seconds of the unsealed damage buff left; the price lands the moment it dies. */
  shout: number;
  /** 我会保护小睦: multiplier on hitstun taken, and the combo count that frees the victim. */
  stunMul: number;
  escapeCombo: number;
  /** 剧情闯关 BOSS 的减伤：受到伤害的倍率，1 是不减。 */
  takenMul: number;
  /** 想成为人类: cheat-death charges left this round. 0 is neutral. */
  deathSave: number;
  /** 因为我爱慕虚荣: damage/energy bonus armed by the next kill; cleared once it fires. 0 is neutral. */
  vainDmg: number;
  vainEnergy: number;
  /** 剧情闯关：U I O L 封住（ChallengeMods.seal）。 */
  sealed: boolean;
  /** 剧情闯关：梦魇（复制体），只影响画面和血条名字。 */
  nightmare: boolean;
  /** 录音: seconds of tape left on the master. Drives the input capture; dies with DECAY_TIMERS. */
  recLeft: number;
  /** 录音: the events captured so far. The echo holds the same array by reference. */
  recTape: RecEvent[];
  /** 录音: the last move direction written to the tape, so only changes are recorded. */
  recMove: number;
  /** 打气 (GaugeSpec): the second meter. Charged through gainGauge, spent by moves directly. */
  gauge: number;
  /** 心跳计 (HeartSpec): phase of the current beat (0 → 1), beats so far, and the seconds left of the rest after a burst. */
  heartPhase: number;
  heartBeats: number;
  heartRest: number;
  /** 想象吧，变强的我: how many of her shadow rig effects are still up (combat.ts tendRig ages and removes them). */
  shadowRig: number;
  /** 录音: this fighter is a recorded echo — unhittable, bodyless, and it replays its tape once. */
  echo?: boolean;
  /** 录音: the master this echo answers to. Echoes only. */
  master?: number;
  /** 录音: the tape an echo performs. Echoes only. */
  tape?: RecTape;
  /** 一人二役 (CharacterData.forms): 0 is the base form, 1 the alt. Always 0 without forms. */
  form: number;
  /** 一人二役: the cooldowns of the form that is not up. They keep ticking; a swap trades the two arrays. */
  formCds: number[];
  /** Scalar buffs. The same-named timers below are a projection of this list. */
  mods: Mod[];
  /** 这次不算: hp actually lost to hit(), stamped with the game clock. Only hit() writes it; entries
   *  older than the refund window are dropped on the next write. */
  dmgLog: { t: number; dmg: number }[];
  /** 音浪无双 Q版杂兵轻量化标记：跳过完整 AI 决策树与 hardRim 描边，直接走图集 blit。 */
  mob?: MobState;
  /** 音浪无双「扩音」：近战范围倍率。非无双模式保持 undefined。 */
  musouRangeMul?: number;
}

export const DECAY_TIMERS = ['stun', 'invuln', 'comboTime', 'hitFlash', 'landing', 'guardBroken', 'dodge', 'dodgeCd', 'frenzy', 'jabChainClock', 'braceFx', 'ban', 'frail', 'recLeft', 'rainbowCd', 'parry', 'parryLock', 'parryOrbCd', 'ultLeft'] as const;

/** Full-cast protection follows the live attack and ends with it. */
export function isInvulnerable(f: Fighter, minTime = 0): boolean {
  return f.invuln > minTime || f.attack?.skill.invuln === 'cast';
}

/** Meter cap for a character: the super's cost, but never below the arcade 100. Two forms: the dearer one. */
export function meterCap(data: CharacterData): number {
  return Math.max(100, data.meterMax ?? 0, data.skills[5]?.cost ?? 100, data.forms?.alt.skills[5]?.cost ?? 100);
}

/** 一人二役: the six moves of the form that is up. Every kernel read of a character's list goes through here. */
export function skillsOf(f: Fighter): Skill[] {
  if (f.king && f.data.frenzy?.skills) return f.data.frenzy.skills;
  return f.form && f.data.forms ? f.data.forms.alt.skills : f.data.skills;
}

/** The king form ends now: the clock, the sheet, and the recast wait its data asks for. */
export function dropForm(f: Fighter): void {
  f.frenzy = 0;
  if (!f.king) return;
  f.king = false;
  const rc = f.data.frenzy?.recast;
  if (rc) f.cooldowns[rc.slot] = Math.max(f.cooldowns[rc.slot], rc.time * f.cdMul);
}

/** The half-width hits test against: 38 for everyone, wider for a big form (FormTune.girth). */
export function girth(f: Fighter): number {
  return formTune(f)?.girth ?? 0;
}

/** 一人二役: the tune of the form that is up, or undefined for a one-form character. */
export function formTune(f: Fighter): FormTune | undefined {
  const p = f.data.forms;
  return p ? (f.form ? p.alt : p.base) : undefined;
}

export function makeFighter(
  data: CharacterData,
  id: number,
  init: { x: number; facing: 1 | -1; controller: number | null; energy: number; team: number },
): Fighter {
  const cap = meterCap(data);
  return {
    data, id, team: init.team, controller: init.controller,
    x: init.x, y: FLOOR, vx: 0, vy: 0, facing: init.facing,
    hp: data.hp, energy: Math.min(init.energy, cap), energyMax: cap, guard: 100, blocking: false,
    stun: 0, invuln: 0, comboTime: 0, hitFlash: 0, landing: 0, guardBroken: 0,
    knocked: 0, downTime: 0, hitBySuper: false, ultLeft: 0, root: 0, rootHits: 0, rootBreak: 0, rootFx: '', rootMark: '', rootLevel: 'move', ban: 0, beatStacks: 0, frenzy: 0,
    jabChain: 0, jabChainClock: 0, braced: 0, braceFx: 0, noGain: 0, muscle: 0, sprint: 0, slow: 0, poise: 0, purge: 0, frail: 0, frailBonus: 0, feast: 0, box: 0,
    dodge: 0, dodgeCd: 0, dodgeRequest: false, dodgeBuffer: 0, blockTap: -1, blockBuffer: 0, blockLeft: 0, parry: 0, parryLock: 0, parryOrbCd: 0, parried: 0,
    debt: 0, debtDmg: 0, rainbowCd: 0, wheatFrom: 0,
    attack: null, attackSerial: 0, cooldowns: [0, 0, 0, 0, 0, 0], queue: [],
    jumpRequest: false, jumpBuffer: 0,
    combo: 0, hitCount: 0, walk: 0,
    animState: 'idle', animTime: 0, animSerial: 0,
    ai: { wait: .5, move: 0, block: 0, facing: init.facing, press: 0, clock: 0, wall: 0, wallCd: 0, jabs: [] },
    dmgMul: 1, baseDmgMul: 1, regen: 0,
    critChance: 0, comboTimeBonus: 0, comboDecay: COMBO_DECAY, energyMul: 1,
    moveMul: 1, dodgeCdMul: 1, cdMul: 1,
    lowHpDmg: 0, executeDmg: 0, lifesteal: 0, thorns: 0, rose: 0, roseBase: 0, shout: 0,
    stunMul: 1, escapeCombo: COMBO_ESCAPE, takenMul: 1, deathSave: 0, vainDmg: 0, vainEnergy: 0, sealed: false, nightmare: false,
    recLeft: 0, recTape: [], recMove: 0,
    gauge: 0,
    heartPhase: 0, heartBeats: 0, heartRest: 0, shadowRig: 0,
    form: 0, formCds: [0, 0, 0, 0, 0, 0],
    mods: [],
    dmgLog: [],
  };
}

/** Every energy gain funnels through here so card multipliers apply once; drains stay raw.
 *  禁回: while the lock holds the fighter cannot gain energy at all. */
export function gainEnergy(f: Fighter, amount: number, stolen = false): void {
  // 禁回 stops it. 独占欢呼 (千樱梨登场) sends the whole gain to the thief (with the thief's own multiplier).
  // Stolen energy is never stolen again: two 千樱梨 who took each other's cheers would otherwise hand the same
  // point back and forth forever (a stack overflow in the mirror match).
  let cheer: Mod | undefined;
  for (const m of f.mods) {
    if (m.left <= 0) continue;
    if (m.kind === 'noGain') return;
    if (m.kind === 'cheer') cheer = m;
  }
  const thief = cheer && amount > 0 && !stolen ? cheerThief.get(cheer) : undefined;
  if (thief && thief !== f && thief.hp > 0) {
    cheer!.acc = (cheer!.acc ?? 0) + amount;
    gainEnergy(thief, amount, true);
    return;
  }
  // 下次一定还 (山田凉): every live IOU skims its share of this gain. Two notes split the original amount;
  // a lender who is already down is skipped and the rest stays with the body that earned it.
  if (amount > 0 && !stolen) {
    let left = amount;
    for (const m of f.mods) {
      if (left <= 0) break;
      if (m.left <= 0 || m.kind !== 'skim') continue;
      const skimmer = cheerThief.get(m);
      if (!skimmer || skimmer === f || skimmer.hp <= 0) continue;
      const cut = Math.min(left, amount * (m.v ?? .5));
      if (!(cut > 0)) continue;
      m.acc = (m.acc ?? 0) + cut;
      gainEnergy(skimmer, cut, true);
      left -= cut;
    }
    amount = left;
  }
  f.energy = clamp(f.energy + amount * f.energyMul, 0, f.energyMax);
}

/** The second meter. No multipliers yet — the spec carries flat amounts; clamp at the declared cap. */
export function gainGauge(f: Fighter, amount: number): void {
  const max = f.data.gauge?.max;
  if (!max) return;
  f.gauge = clamp(f.gauge + amount, 0, max);
}

/** Idle stand-in for select-screen portraits. */
export function previewFighter(data: CharacterData, time: number, facing: 1 | -1 = 1): Fighter {
  const f = makeFighter(data, 0, { x: 0, facing, controller: null, energy: 0, team: 0 });
  f.animTime = time;
  return f;
}
