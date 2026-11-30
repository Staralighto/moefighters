/* 卡牌模式 · 技能 → 卡牌换算（运行时）。
   规则搬自 local/cards/scan.ts 里「只看数据字段」的部分：牌种、基础形状、词表、降级、砍词。
   对木桩试打（动态测伤害）不搬：卡面数值一律由数据字段 ÷ DMG_DIV 算出。 */
import type { CharacterData, Skill } from '../data/types.ts';
import { SCRIPTS } from '../game/scripts.ts';
import { BLOCK_BASE, BLOCK_PER_COST, CD_ONE_COST, DMG_CAP, DMG_DIV, DMG_FLOOR, GUARD_BLOCK, MAX_SEGS, MAX_WORDS, PLUS_MUL, QI_DEFAULT, ULT_MAX, ULT_MIN, WORD_AMT } from './constants.ts';

export type Kind = 'atk' | 'skill' | 'power' | 'stance' | 'status';
export type Shape = 'melee' | 'ranged' | 'dash' | 'grab' | 'none';
export type Word = '多段' | '群体' | '破防' | '格挡' | '眩晕' | '解控' | '虚弱' | '混乱' | '易伤' | '击退' | '强化' | '沉默' | '灼烧' | '夺气' | '回复' | '反击' | '持续';
export const KIND_NAME: Record<Kind, string> = { atk: '攻击', skill: '技能', power: '能力', stance: '架势', status: '状态' };

export type Rarity = 'basic' | 'common' | 'rare' | 'status';

export interface CardDef {
  /** 牌的种类 id：同一张牌的复制共用（`角色:槽位` / `gen:id` / 小怪招）。 */
  base: string;
  charId: string;
  /** 技能槽 0..5 = J K U I O L；-1 = 通用牌 / 小怪招。 */
  slot: number;
  name: string;
  kind: Kind;
  shape: Shape;
  /** 费用（L 是 0，另需气满）。 */
  cost: number;
  /** L 的气门槛；非 L 为 0。 */
  qi: number;
  /** 每段伤害、段数。 */
  dmg: number;
  hits: number;
  /** 牌面上的词（不含「伤害」本身）。 */
  words: Word[];
  /** 词的数值。 */
  amt: Partial<Record<Word, number>>;
  /** 升级过（奖励里的「+」版）。 */
  plus?: boolean;
  /** 同乐队队友的援护牌。 */
  assist?: boolean;
  /** L 的临时牌：打出或回合结束后移除。 */
  temp?: boolean;
  /** 档次：0 基础（J K）、1 招牌（U I O）、2 必杀（L）。 */
  tier: 0 | 1 | 2;
  /** 通用牌扩展字段。 */
  rarity?: Rarity;
  exhaust?: boolean;
  unplayable?: boolean;
  xCost?: boolean;
  genericId?: string;
  pose?: number;
  enWord?: string;
  scene?: string;
  fnTag?: string;
  /** 本回合临时 0 费（如谢幕鞠躬降费），回合结束清除。 */
  tempCost0?: boolean;
}

/* ---------- 词表（同 scan.ts） ---------- */
const KNOCK_TYPES = new Set(['heavy', 'upper', 'sweep', 'launch']);

function rawWords(s: Skill): Word[] {
  const w = new Set<Word>();
  if ((s.count ?? 1) > 1 || s.hold || (s.guardPlan && s.guardPlan.length > 1)) w.add('多段');
  if (s.hitAll || s.hitbox === 'radial' || s.hitbox === 'disc' || s.range >= 220 && s.type !== 'projectile' && s.type !== 'dash') w.add('群体');
  if (s.frail || s.curse?.kind === 'incoming') w.add('易伤');
  if (s.curse?.kind === 'dmgDealt' || s.slow) w.add('虚弱');
  if (s.root || s.rootPin) w.add('眩晕');
  if (s.drain) w.add('夺气');
  // 霸体（收紧）：防打断的霸体只留在演出里；真正挡伤害的（护身 mod，或不打人的纯防御 endure 招）才叫「格挡」。
  const hasSummon = [...(s.onActive ?? []), ...(s.onFinish ?? [])].some(o => o.op === 'summon');
  if (s.type === 'endure' && s.damage <= 0 && !s.counterStatus && !hasSummon) w.add('格挡');
  if (s.invuln && (s.invuln === 'cast' || s.invuln > 0) && s.damage <= 0 && !s.counterStatus) w.add('格挡');
  if (s.noBlock || s.type === 'grab' || s.hold) w.add('破防');
  const ST: Record<string, Word> = { burn: '灼烧', chill: '虚弱', freeze: '眩晕', confuse: '混乱', follow: '混乱', silence: '沉默' };
  for (const st of [...(s.status ?? []), ...(s.counterStatus ?? [])]) { const x = ST[st.kind]; if (x) w.add(x); }
  if (s.counterStatus) w.add('反击');
  for (const op of [...(s.onActive ?? []), ...(s.onFinish ?? [])]) {
    if (op.op === 'heal') w.add('回复');
    if (op.op === 'repel') w.add('击退');
    if (op.op === 'mod') {
      const k = op.kind;
      if (['muscle', 'shout', 'feast', 'encore', 'sprint', 'rose'].includes(k)) w.add('强化');
      else if (['brace', 'poise', 'guard', 'undying', 'box'].includes(k)) w.add('格挡');
      else if (k === 'lifesteal') w.add('回复');
      else if (k === 'reflect') w.add('反击');
    }
  }
  if (s.domain) {
    w.add('持续');
    for (const b of s.domain.buffs ?? []) {
      if (b.kind === 'regen' || b.kind === 'lifesteal') w.add('回复');
      else if (b.kind === 'speed' || b.kind === 'dmgDealt') w.add('强化');
      else if (b.kind === 'dmgTaken' || b.kind === 'thorns') w.add('格挡');
      else if (b.kind === 'slow') w.add('虚弱');
      else if (b.kind === 'incoming') w.add('易伤');
    }
  }
  if (s.fx === 'fuga') { w.add('群体'); w.add('破防'); }
  if (s.fx === 'pareo-wig') { w.add('强化'); w.add('格挡'); }
  if (s.breakout) w.add('解控');
  // 基础形状里的击退：heavy / upper / sweep / launch。
  if (KNOCK_TYPES.has(s.type)) w.add('击退');
  // 降级（scan.ts folds）：词表外的效果折成最近的词，其余丢弃。
  if (s.curse?.up) w.add('易伤');
  if (s.noBlockSlow) w.add('破防');
  for (const op of [...(s.onActive ?? []), ...(s.onFinish ?? [])]) {
    if (op.op === 'form' || op.op === 'swap') w.add('强化');
    if (op.op === 'summon') {
      w.add('多段');
      if (op.kind === 'apparatus') w.add('格挡');
    }
    if (op.op === 'shot') w.add('多段');
  }
  return [...w];
}

function hooks(s: Skill): string[] {
  const sc = SCRIPTS[s.fx] as Record<string, unknown> | undefined;
  return sc ? Object.keys(sc) : [];
}

/* ---------- 牌种（同 scan.ts） ---------- */
const STANCE_BY_NAME = new Set(['不用说我也懂', '一肩扛下', '铁壁微笑']);
function isStance(s: Skill, hk: string[]): boolean {
  return hk.includes('counter') || hk.includes('parryShot') || !!s.counterStatus || STANCE_BY_NAME.has(s.name)
    || [...(s.onActive ?? []), ...(s.onFinish ?? [])].some(o => o.op === 'mod' && o.kind === 'reflect');
}
function isPower(s: Skill, hk: string[]): boolean {
  return !!s.domain || hk.includes('timeStop') || [...(s.onActive ?? []), ...(s.onFinish ?? [])].some(o => o.op === 'form' || o.op === 'swap' || (o.op === 'mod' && (o.time ?? 0) >= 5));
}

function shapeOf(s: Skill): Shape {
  if (s.type === 'projectile') return 'ranged';
  if (s.type === 'dash') return 'dash';
  if (s.type === 'grab') return 'grab';
  if (s.type === 'endure' && s.damage <= 0) return 'none';
  return 'melee';
}

/* ---------- 砍词：每张最多 MAX_WORDS 个，控制 > 增伤 > 其他 ---------- */
const TIER: Partial<Record<Word, number>> = { 眩晕: 3, 沉默: 3, 混乱: 3, 夺气: 3, 虚弱: 3, 击退: 3, 易伤: 2, 破防: 2, 多段: 2, 群体: 2, 强化: 2, 灼烧: 2 };
const POWER_TIER: Partial<Record<Word, number>> = { ...TIER, 强化: 4, 回复: 3, 格挡: 3 };
/** 牌种自带、不占词位的词。 */
const KIND_WORD = new Set<Word>(['反击', '持续']);
function cut(ws: Word[], kind: Kind): Word[] {
  const rest = ws.filter(w => !KIND_WORD.has(w));
  const table = kind === 'power' ? POWER_TIER : TIER;
  rest.sort((a, b) => (table[b] ?? 1) - (table[a] ?? 1));
  const kept = rest.slice(0, MAX_WORDS);
  if (kind === 'stance') kept.push('反击');
  if (kind === 'power') kept.push('持续');
  return kept;
}

/* ---------- 主换算 ---------- */
const TIERS = [0, 0, 1, 1, 1, 2] as const;

export function skillCard(c: CharacterData, slot: number): CardDef {
  const s = c.skills[slot];
  const hk = hooks(s);
  const stance = isStance(s, hk);
  const isL = slot === 5;
  const summonOp = [...(s.onActive ?? []), ...(s.onFinish ?? [])].find(o => o.op === 'summon');
  const rawDmg = s.damage > 0 ? s.damage : s.finale?.damage ? s.finale.damage : s.fx === 'fuga' ? 170 : summonOp ? (isL ? (summonOp.kind === 'ally' ? 40 : 70) : 35) : 0;
  const hitsData = Math.max(1, s.count ?? 1, s.hold?.beats ?? 1, s.guardPlan?.length ?? 1, summonOp && s.damage <= 0 ? (isL && summonOp.kind === 'ally' ? 4 : 2) : 1);
  const kind: Kind = stance ? 'stance' : rawDmg > 0 ? 'atk' : isPower(s, hk) ? 'power' : 'skill';
  const cost = isL ? 0 : slot <= 1 ? 1 : s.cd <= CD_ONE_COST ? 1 : 2;
  let words = rawWords(s);
  if (stance && !words.includes('反击')) words.push('反击');
  if (kind === 'power' && !words.includes('持续')) words.push('持续');
  // 抓投 = 近身 + 破防，「破防」由形状表达，不再占词位。
  const shape = shapeOf(s);
  if (shape === 'grab') words = words.filter(w => w !== '破防');
  words = cut(words, kind);
  // 伤害：数据伤害 × 段数 ÷ DMG_DIV，按费用夹住；L 单独夹。
  let total = Math.round(rawDmg * hitsData / DMG_DIV);
  if (kind === 'atk' || kind === 'stance') total = isL ? Math.min(ULT_MAX, Math.max(ULT_MIN, total)) : Math.min(DMG_CAP[cost] ?? 99, Math.max(DMG_FLOOR[cost] ?? 0, total));
  let hits = words.includes('多段') ? Math.min(hitsData, MAX_SEGS) : 1;
  if (!words.includes('多段') && hitsData > 1 && kind === 'atk') hits = 1;
  const dmg = total > 0 ? Math.max(1, Math.round(total / hits)) : 0;
  if (dmg === 0) hits = 0;
  const amt: CardDef['amt'] = {};
  for (const w of words) {
    if (w === '格挡') amt[w] = BLOCK_BASE + cost * BLOCK_PER_COST;
    else if (w in WORD_AMT) amt[w] = WORD_AMT[w as keyof typeof WORD_AMT];
  }
  return {
    base: `${c.id}:${slot}`, charId: c.id, slot, name: s.name, kind, shape, cost,
    qi: isL ? (s.cost ?? QI_DEFAULT) : 0, dmg, hits, words, amt, tier: TIERS[slot],
  };
}

let genericUpgrader: ((id: string) => CardDef) | null = null;
/** 由 generic.ts 注册通用牌升级构造器，避免循环依赖。 */
export function registerGenericUpgrader(fn: (id: string) => CardDef): void {
  genericUpgrader = fn;
}

/** 通用「防御」。 */
export function guardCard(plus = false): CardDef {
  if (plus && genericUpgrader) return genericUpgrader('guard');
  return {
    base: plus ? 'gen:guard+' : 'gen:guard', charId: '', slot: -1,
    name: plus ? '防御+' : '防御', kind: 'skill', shape: 'none', cost: 1, qi: 0, dmg: 0, hits: 0,
    words: ['格挡'], amt: { 格挡: plus ? 8 : GUARD_BLOCK }, tier: 0, plus,
    genericId: 'guard', rarity: 'basic', pose: 1, enWord: 'GUARD', scene: 'plain', fnTag: '格挡',
  };
}

/** 升级版：通用牌走专属升级表，角色牌伤害、格挡 ×1.3（至少 +1），层数类 +1。 */
export function plusCard(d: CardDef): CardDef {
  if (d.plus) return d;
  if (d.genericId && genericUpgrader) return genericUpgrader(d.genericId);
  const up = (n: number) => Math.max(n + 1, Math.round(n * PLUS_MUL));
  const amt: CardDef['amt'] = {};
  for (const [w, v] of Object.entries(d.amt) as [Word, number][]) amt[w] = w === '格挡' || w === '回复' || w === '夺气' ? up(v) : v + 1;
  return { ...d, base: d.base + '+', name: d.name + '+', dmg: d.dmg > 0 ? up(d.dmg) : 0, amt, plus: true };
}

/** 一张牌总伤害（显示用）。 */
export const totalDmg = (d: CardDef) => d.dmg * d.hits;
