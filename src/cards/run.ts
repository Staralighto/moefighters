/* 卡牌模式 · 一局状态（午夜电台地图、听众数、杂讯槽、藏品、奖励与商店）。 */
import { PLAYABLE, PLAYABLE_BY_ID } from '../data/characters.ts';
import type { CharacterData } from '../data/types.ts';
import { type FoeSpec, type MobKind, shuffle } from './battle.ts';
import {
  EXP_THRESHOLDS, FLOOR_CONFIGS, FOE_HP, LEVEL_MAX, LEVEL_UP_HEAL_RATIO, LEVEL_UP_MAX_HP,
  LISTENERS_START, MAX_FLOOR, MOBS, NOISE_DISTORTED, NOISE_MAX, NOISE_OVERLOAD, NOISE_STATIC,
  PLAYER_HP_DIV, REST_HEAL, SHOP_COMMON_PRICE, SHOP_DRINK_HEAL, SHOP_DRINK_PRICE,
  SHOP_RARE_PRICE, SHOP_RELIC_PRICE, SHOP_REMOVE_PRICE, SHOP_REMOVE_STEP,
} from './constants.ts';
import { type CardDef, guardCard, plusCard, skillCard } from './convert.ts';
import { COMMON_GENERIC_IDS, genericArtSources, genericCard, RARE_GENERIC_IDS, upgradeCard } from './generic.ts';
import { BOSS_GIMMICK_INFO, generateMap, type MapNode, type NodeType, type RadioMap } from './map.ts';
import { relicAssetSources, type RelicDef, type RelicId, rollRelicChoices } from './relics.ts';

/** 全部 75 名可玩角色（含隐藏角色），按名册顺序列出。 */
export const CARD_ROSTER: readonly CharacterData[] = PLAYABLE;
const MOE_WORLD_IDS = new Set(['mizuho', 'viola', 'tensora', 'shiori']);

const TAG_OVERRIDES: Record<string, string> = {
  sakiko: '突进 · 群体 · 易伤',
  kasumi: '远程 · 多段',
  subaru: '架势 · 近身',
};

/** 由角色的 6 个技能推导 2～3 词条的流派标签（全 75 角色通用）。 */
export function heroTagOf(c: CharacterData): string {
  if (TAG_OVERRIDES[c.id]) return TAG_OVERRIDES[c.id];
  const tags: string[] = [];
  const add = (t: string) => { if (!tags.includes(t)) tags.push(t); };
  const cards = [0, 1, 2, 3, 4, 5].map(i => skillCard(c, i));
  if (cards.some(d => d.kind === 'stance')) add('架势');
  if (cards.some(d => d.kind === 'power')) add('能力');
  if (cards.some(d => d.shape === 'dash')) add('突进');
  if (cards.some(d => d.shape === 'ranged')) add('远程');
  if (cards.some(d => d.shape === 'grab')) add('近身');
  if (cards.some(d => d.words.includes('多段'))) add('多段');
  if (cards.some(d => d.words.includes('群体'))) add('群体');
  for (const w of ['眩晕', '沉默', '混乱', '灼烧', '易伤', '虚弱', '夺气', '击退', '格挡', '回复', '强化'] as const) {
    if (cards.some(d => d.words.includes(w))) add(w);
  }
  return tags.slice(0, 3).join(' · ') || '均衡';
}

/** 构造援护牌池：同乐队全部队友（含多乐队如初华的 Ave Mujica + sumimi）；无队友者跨乐队随机援护且萌趣世界角色优先互助。 */
export function assistCardsOf(hero: CharacterData, rng: () => number = Math.random): CardDef[] {
  const bands = hero.bands ?? [];
  const bandMates = bands.length
    ? PLAYABLE.filter(m => m.id !== hero.id && m.bands?.some(b => bands.includes(b)))
    : [];
  let mates = bandMates;
  if (!mates.length) {
    const core = PLAYABLE.filter(m => m.id !== hero.id && MOE_WORLD_IDS.has(m.id));
    const others = shuffle(PLAYABLE.filter(m => m.id !== hero.id && !MOE_WORLD_IDS.has(m.id)), rng).slice(0, 4);
    mates = MOE_WORLD_IDS.has(hero.id) ? [...core, ...others] : [...others, ...core];
  }
  const out: CardDef[] = [];
  for (const m of mates) {
    for (const i of [2, 3, 4]) {
      const d = skillCard(m, i);
      if (d.kind === 'atk') out.push({ ...d, assist: true });
    }
  }
  return out;
}

export const FIGHT_NAMES = ['频道争夺', '电波干扰', '信号源'];

export const MAX_DIFFICULTY = 10;
export const difficultyHealthBonus = (tier: number): number => tier * 3;

export interface Run {
  hero: CharacterData;
  difficulty: number;
  deck: CardDef[];
  lCard: CardDef;
  hp: number;
  maxHp: number;
  floor: number;
  level: number;
  exp: number;
  fight: number;
  wins: number;
  turns: number;
  dealt: number;
  played: number;
  seen: string[];
  relics: RelicId[];
  listeners: number;
  noise: number;
  overloadDone: boolean;
  overloadBadge: boolean;
  map: RadioMap;
  removeCount: number;
  overclockNext: boolean;
  usedEvents: string[];
}

export function newRun(heroId: string, rng: () => number = Math.random, difficulty = 1): Run {
  const hero = PLAYABLE_BY_ID.get(heroId)!;
  const sig = 2 + Math.floor(rng() * 3);
  const deck = [
    ...Array.from({ length: 4 }, () => skillCard(hero, 0)),
    ...Array.from({ length: 2 }, () => skillCard(hero, 1)),
    ...Array.from({ length: 3 }, () => guardCard()),
    skillCard(hero, sig),
  ];
  const maxHp = Math.round(hero.hp / PLAYER_HP_DIV);
  const seen: string[] = [];
  const map = generateMap(heroId, seen, rng, 1);
  return {
    hero, difficulty, deck, lCard: skillCard(hero, 5), hp: maxHp, maxHp,
    floor: 1, level: 1, exp: 0,
    fight: 0, wins: 0, turns: 0, dealt: 0, played: 0, seen,
    relics: [], listeners: LISTENERS_START, noise: 0,
    overloadDone: false, overloadBadge: false, map,
    removeCount: 0, overclockNext: false, usedEvents: [],
  };
}

export function expForLevelStart(level: number): number {
  return EXP_THRESHOLDS[Math.max(0, Math.min(EXP_THRESHOLDS.length - 1, level - 1))];
}

export function expForNextLevel(level: number): number {
  return EXP_THRESHOLDS[Math.max(1, Math.min(EXP_THRESHOLDS.length - 1, level))];
}

export function expForNode(floor: number, type: NodeType, overclock: boolean): number {
  if (type === 'fight') return 20 + (floor - 1) * 6 + (overclock ? 14 : 0);
  if (type === 'elite') return 34 + (floor - 1) * 9 + (overclock ? 16 : 0);
  if (type === 'tower') return 45 + (floor - 1) * 10;
  return 0;
}

/** 局外统一回复（支持「溢流唱片」把溢出治疗转化为永久最大体力）。 */
export function healRun(run: Run, amount: number): { healed: number; maxHpGain: number } {
  if (amount <= 0) return { healed: 0, maxHpGain: 0 };
  const healed = Math.min(amount, run.maxHp - run.hp);
  const overflow = Math.max(0, amount - healed);
  run.hp += healed;
  let maxHpGain = 0;
  if (overflow > 0 && run.relics.includes('overflow-cap')) {
    run.maxHp += overflow;
    run.hp = run.maxHp;
    maxHpGain = overflow;
  }
  return { healed, maxHpGain };
}

/** 增加局内热度经验并自动结算升级加最大体力与回血（前期快后期慢）。 */
export function gainExp(run: Run, amount: number): { levelsGained: number; healed: number; maxHpGain: number } {
  if (amount <= 0) return { levelsGained: 0, healed: 0, maxHpGain: 0 };
  run.exp += amount;
  let levelsGained = 0;
  let healed = 0;
  let maxHpGain = 0;
  while (run.level < LEVEL_MAX && run.exp >= expForNextLevel(run.level)) {
    run.level++;
    levelsGained++;
    run.maxHp += LEVEL_UP_MAX_HP;
    maxHpGain += LEVEL_UP_MAX_HP;
    const h = healRun(run, Math.round(run.maxHp * LEVEL_UP_HEAL_RATIO));
    healed += h.healed;
    maxHpGain += h.maxHpGain;
  }
  return { levelsGained, healed, maxHpGain };
}

/** 地图右侧面板预览：计算此节点将给多少经验，以及若获胜是否刚好升级回血。 */
export function previewExpOutcome(run: Run, node: MapNode, overclock: boolean): { expGain: number; willLevelUp: boolean; healEst: number } {
  const expGain = expForNode(run.floor, node.type, overclock);
  if (expGain <= 0 || run.level >= LEVEL_MAX) return { expGain, willLevelUp: false, healEst: 0 };
  const nextNeed = expForNextLevel(run.level);
  const willLevelUp = run.exp + expGain >= nextNeed;
  const estMax = run.maxHp + LEVEL_UP_MAX_HP;
  const healEst = willLevelUp ? Math.min(estMax - run.hp, Math.round(estMax * LEVEL_UP_HEAL_RATIO)) : 0;
  return { expGain, willLevelUp, healEst };
}

/** 进入下一层电台时段（递增层数、自动注入环境杂讯、生成新地图并预告 Boss）。 */
export function advanceFloor(run: Run, rng: () => number = Math.random): {
  floor: number;
  floorName: string;
  noiseAdded: number;
  triggerOverload: boolean;
  bossName: string;
  bossGimmickName: string;
  bossDesc: string;
} {
  run.floor = Math.min(MAX_FLOOR, run.floor + 1);
  const cfg = FLOOR_CONFIGS[run.floor - 1];
  const triggerOverload = cfg.noiseEnter > 0 ? addNoise(run, cfg.noiseEnter, false) : false;
  run.map = generateMap(run.hero.id, run.seen, rng, run.floor);
  const bossNode = run.map.nodes[run.map.nodes.length - 1];
  return {
    floor: run.floor,
    floorName: cfg.name,
    noiseAdded: cfg.noiseEnter,
    triggerOverload,
    bossName: bossNode.encounterName ?? '信号源头目',
    bossGimmickName: bossNode.bossGimmick ? BOSS_GIMMICK_INFO[bossNode.bossGimmick].name : '',
    bossDesc: bossNode.bossDesc ?? '',
  };
}

export function noiseTier(noise: number): 0 | 1 | 2 | 3 {
  if (noise >= NOISE_OVERLOAD) return 3;
  if (noise >= NOISE_DISTORTED) return 2;
  if (noise >= NOISE_STATIC) return 1;
  return 0;
}

/** 调整杂讯值；active 为 true 表示主动贪婪拉高，可触发违规扩音喇叭与杂讯棉花糖串。 */
export function addNoise(run: Run, delta: number, active = true): boolean {
  run.noise = Math.max(0, Math.min(NOISE_MAX, run.noise + delta));
  if (delta > 0 && active) {
    if (run.relics.includes('illegal-amp')) {
      run.maxHp += 3;
      healRun(run, 3);
    }
    if (run.relics.includes('noise-transfuser')) {
      healRun(run, 6);
    }
  }
  if (run.noise >= NOISE_OVERLOAD) {
    run.overloadBadge = true;
    if (!run.overloadDone) return true;
  }
  return false;
}

export function grantRelic(run: Run, id: RelicId): void {
  if (!run.relics.includes(id)) run.relics.push(id);
}

/** 兼容旧调用的敌人生成。 */
function pickFoe(run: Run, rng: () => number): CharacterData {
  const pool = PLAYABLE.filter(c => c.id !== run.hero.id && !run.seen.includes(c.id));
  const c = pool[Math.floor(rng() * pool.length)] ?? PLAYABLE.find(x => x.id !== run.hero.id) ?? PLAYABLE[0];
  run.seen.push(c.id);
  return c;
}

export function foesFor(run: Run, rng: () => number = Math.random): FoeSpec[] {
  const mob = (k: MobKind): FoeSpec => ({ mob: k, hp: MOBS[k].hp });
  if (run.fight === 0) {
    return rng() < .5 ? [{ char: pickFoe(run, rng), hp: FOE_HP.solo }] : [mob('fan'), mob('glow')];
  }
  if (run.fight === 1) {
    const mobs = shuffle<MobKind>(['fan', 'glow', 'amp', 'guard'], rng).slice(0, rng() < .5 ? 2 : 3);
    return [{ char: pickFoe(run, rng), hp: FOE_HP.pack }, ...mobs.map(mob)];
  }
  return [{ char: pickFoe(run, rng), hp: FOE_HP.boss, boss: true }];
}

/** 根据地图节点、杂讯档位与是否超频生成敌人列表。 */
export function foesForNode(run: Run, node: MapNode, overclock = false): FoeSpec[] {
  const base = node.foes ?? foesFor(run);
  const hpMul = (1 + difficultyHealthBonus(run.difficulty) / 100) *
    (run.noise >= NOISE_STATIC ? 1.1 : 1) * (overclock ? 1.2 : 1);
  const out: FoeSpec[] = base.map(f => ({
    ...f,
    hp: Math.max(1, Math.round(f.hp * hpMul)),
    elite: f.elite || (overclock && f.char ? true : undefined),
  }));
  const cfg = FLOOR_CONFIGS[Math.max(0, Math.min(MAX_FLOOR - 1, run.floor - 1))];
  if (overclock && out.length < 4 && node.type === 'fight') {
    out.push({ mob: 'amp', hp: Math.round(MOBS.amp.hp * cfg.hpScale * hpMul), dmgMul: cfg.dmgScale });
  }
  return out;
}

/** 战后 3 选 1 牌池：混合角色牌/升级、同乐队援护牌与 25 张通用牌；受杂讯提升稀有度。 */
export function rewardsFor(run: Run, rng: () => number = Math.random): CardDef[] {
  const h = run.hero;
  const tier = noiseTier(run.noise);
  const heroPool: CardDef[] = [];
  for (const i of [2, 3, 4]) {
    heroPool.push(skillCard(h, i));
    if (tier >= 1 || rng() < 0.45) heroPool.push(plusCard(skillCard(h, i)));
  }
  if (!run.lCard.plus) heroPool.push(plusCard(run.lCard));

  const assists = assistCardsOf(h, rng);

  const genCommons = shuffle(COMMON_GENERIC_IDS, rng).map(id => genericCard(id, tier >= 2 && rng() < 0.4));
  const genRares = shuffle(RARE_GENERIC_IDS, rng).map(id => genericCard(id, tier >= 2 && rng() < 0.3));

  const out: CardDef[] = [];
  const pushUnique = (d: CardDef | undefined) => {
    if (!d || out.length >= 3) return;
    if (!out.some(o => o.base === d.base)) out.push(d);
  };

  // 第 1 张：接力拨片必定有援护牌，否则优先主角招牌或援护
  const shAssists = shuffle(assists, rng);
  if (shAssists.length && (run.relics.includes('relay-pick') || rng() < 0.55)) {
    pushUnique(shAssists[0]);
  } else {
    pushUnique(shuffle(heroPool, rng)[0]);
  }

  // 第 2 张：通用牌（高杂讯倾向稀有通用牌）
  const rareRate = tier >= 2 ? 0.72 : tier === 1 ? 0.48 : 0.25;
  pushUnique(rng() < rareRate ? genRares[0] : genCommons[0]);

  // 第 3 张：混抽角色/稀有通用补齐 3 张
  const mix = shuffle([...heroPool, ...genRares.slice(1, 4), ...genCommons.slice(1, 4), ...shAssists.slice(1, 3)], rng);
  for (const d of mix) {
    if (out.length >= 3) break;
    pushUnique(d);
  }
  return out;
}

export function takeReward(run: Run, d: CardDef | null): void {
  if (!d) return;
  if (d.slot === 5) run.lCard = d;
  else run.deck.push(d);
}

export function restHeal(run: Run, ratio = REST_HEAL): number {
  const res = healRun(run, Math.round(run.maxHp * ratio));
  return res.healed;
}

export function upgradeRandomCards(run: Run, count: number, rng: () => number = Math.random): CardDef[] {
  const pool = shuffle(run.deck.map((c, idx) => ({ c, idx })).filter(x => !x.c.plus && x.c.rarity !== 'status'), rng);
  const upgraded: CardDef[] = [];
  for (const item of pool.slice(0, count)) {
    const up = upgradeCard(item.c);
    run.deck[item.idx] = up;
    upgraded.push(up);
  }
  return upgraded;
}

export interface ShopCardItem { card: CardDef; price: number; sold: boolean }
export interface ShopRelicItem { relic: RelicDef; price: number; sold: boolean }
export interface ShopDrinkItem { price: number; healRatio: number; sold: boolean }
export interface ShopState {
  cards: ShopCardItem[];
  relics: ShopRelicItem[];
  drink: ShopDrinkItem;
  removePrice: number;
  removed: boolean;
}

export function buildShop(run: Run, rng: () => number = Math.random): ShopState {
  const commons = shuffle(COMMON_GENERIC_IDS, rng);
  const rares = shuffle(RARE_GENERIC_IDS, rng);
  const c1 = genericCard(commons[0], run.noise >= NOISE_DISTORTED && rng() < 0.35);
  const c2 = genericCard(rares[0], false);

  // 第 3 格：若带接力拨片必出援护牌，否则随机援护或稀有牌
  let c3: CardDef = genericCard(commons[1], false);
  const assistPool = assistCardsOf(run.hero, rng);
  if (assistPool.length && (run.relics.includes('relay-pick') || rng() < 0.65)) {
    c3 = shuffle(assistPool, rng)[0];
  } else {
    c3 = genericCard(rares[1], false);
  }

  const priceOf = (c: CardDef) => (c.rarity === 'rare' || c.assist || c.tier >= 2 ? SHOP_RARE_PRICE : SHOP_COMMON_PRICE);
  const rList = rollRelicChoices(run.relics, run.hero, run.deck, run.noise, 2, rng, {
    legendaryOnly: run.noise >= NOISE_DISTORTED && rng() < 0.5,
  });

  return {
    cards: [c1, c2, c3].map(card => ({ card, price: priceOf(card), sold: false })),
    relics: rList.map(relic => ({ relic, price: relic.rarity === 'legendary' ? SHOP_RELIC_PRICE + 30 : SHOP_RELIC_PRICE, sold: false })),
    drink: { price: SHOP_DRINK_PRICE, healRatio: SHOP_DRINK_HEAL, sold: false },
    removePrice: SHOP_REMOVE_PRICE + run.removeCount * SHOP_REMOVE_STEP,
    removed: false,
  };
}

/** 这一场要用到的角色与静态贴图（自己、援护队友、敌人角色、通用牌、藏品）。 */
export function castOf(run: Run, foes: FoeSpec[]): CharacterData[] {
  const ids = new Set<string>([run.hero.id]);
  for (const d of run.deck) if (d.assist) ids.add(d.charId);
  for (const f of foes) if (f.char) ids.add(f.char.id);
  return [...ids].map(id => PLAYABLE_BY_ID.get(id)!).filter(Boolean);
}

export function extraAssetsOf(run: Run): string[] {
  const out = new Set<string>([
    ...genericArtSources([...run.deck, run.lCard]),
    ...relicAssetSources(run.relics),
    '/musou/slam-shockwave.webp',
    '/musou/objects/prop-crate.png',
  ]);
  if (run.noise >= NOISE_DISTORTED) out.add('/musou/objects/giant-tower.png');
  return [...out];
}
