/* 卡牌模式 · 收藏品与标签加权池。 */
import type { CharacterData } from '../data/types.ts';
import { NOISE_DISTORTED, NOISE_STATIC } from './constants.ts';
import { type CardDef, skillCard } from './convert.ts';

export type RelicId =
  | 'speaker-wall' | 'tele-cannon' | 'wireless-iem' | 'fold-rail'
  | 'gold-mic' | 'note-storm' | 'drop-rig' | 'spare-battery'
  | 'wall-matrix' | 'shield-speaker' | 'shock-stand' | 'iron-outfit'
  | 'burn-furnace' | 'echo-spread' | 'overdrive-judge' | 'jam-antenna'
  | 'all-stage-pass' | 'harmony-box' | 'relay-pick'
  | 'broken-tower' | 'static-radio' | 'illegal-amp'
  | 'warm-thermos' | 'iron-reserve' | 'blood-encore' | 'overflow-cap' | 'subwoofer-heart' | 'noise-transfuser';

export type RelicArchetype = 'dist' | 'multi' | 'stance' | 'status' | 'band' | 'noise' | 'sustain';
export type RelicRarity = 'starter' | 'common' | 'rare' | 'legendary';

export interface RelicDef {
  id: RelicId;
  name: string;
  archetype: RelicArchetype;
  archetypeName: string;
  rarity: RelicRarity;
  icon: string;
  desc: string;
  hasFx?: boolean;
  starter?: boolean;
}

export const RELICS: RelicDef[] = [
  // 流派 1：距离弹球流
  {
    id: 'speaker-wall', name: '超载返听墙', archetype: 'dist', archetypeName: '距离弹球',
    rarity: 'legendary', icon: '/musou/objects/prop-speaker.png', hasFx: true,
    desc: '场边浮现双侧音箱；每当敌人改变距离，全体受 8 伤并易伤 1，且 50% 概率再弹射一次（单牌最多 3 次）。',
  },
  {
    id: 'tele-cannon', name: '长焦追光炮', archetype: 'dist', archetypeName: '距离弹球',
    rarity: 'legendary', icon: '/musou/objects/supply-spot.png', hasFx: true,
    desc: '远距离打出远程牌时，天降全屏追光炮额外结算 1 次 100% 伤害并向其余敌人溅射 50%。',
  },
  {
    id: 'wireless-iem', name: '无线监听耳机', archetype: 'dist', archetypeName: '距离弹球',
    rarity: 'common', icon: '/musou/items/n-echo.png',
    desc: '每回合首次改变敌人距离时，回复 1 费并抽 1 张牌。',
  },
  {
    id: 'fold-rail', name: '舞台延长线', archetype: 'dist', archetypeName: '距离弹球',
    rarity: 'starter', icon: '/musou/items/n-pierce.png', starter: true,
    desc: '近战牌在「远」不再减伤；远程与突进牌在任意距离享受 ×1.25 增伤。',
  },

  // 流派 2：多段刷气 / 必杀连发流
  {
    id: 'gold-mic', name: '主唱麦克风', archetype: 'multi', archetypeName: '多段必杀',
    rarity: 'legendary', icon: '/musou/items/w-cone.png', hasFx: true,
    desc: 'L 必杀气门槛 −35%；打出 L 后保留 40% 气量，且本回合下一张角色攻击牌变为 0 费、段数 ×2。',
  },
  {
    id: 'note-storm', name: '音符风暴八音盒', archetype: 'multi', archetypeName: '多段必杀',
    rarity: 'legendary', icon: '/musou/items/w-notes.png', hasFx: true,
    desc: '每打出 1 张「多段」牌，八音盒追加 2 段追踪音符弹幕（继承强化），每段额外 +4 气。',
  },
  {
    id: 'drop-rig', name: '天降灯架', archetype: 'multi', archetypeName: '多段必杀',
    rarity: 'rare', icon: '/musou/objects/prop-rig.png', hasFx: true,
    desc: '本场累计命中每满 12 段，灯架砸落全体造成 18 点破防伤害并回复 25 气。',
  },
  {
    id: 'spare-battery', name: '开场能量饮', archetype: 'multi', archetypeName: '多段必杀',
    rarity: 'starter', icon: '/musou/items/t-amp.png', starter: true,
    desc: '战斗开始自带 50 气；溢出的气每满 25 点自动转为 +1 强化。',
  },

  // 流派 3：架势铁壁反击流
  {
    id: 'wall-matrix', name: '铁壁军鼓', archetype: 'stance', archetypeName: '架势铁壁',
    rarity: 'legendary', icon: '/musou/items/w-ring.png', hasFx: true,
    desc: '架势整场不消失（每回合最多反击 2 次），且反击伤害额外附加当前格挡值的 100%。',
  },
  {
    id: 'shield-speaker', name: '共振护盾音箱', archetype: 'stance', archetypeName: '架势铁壁',
    rarity: 'legendary', icon: '/musou/items/n-reach.png', hasFx: true,
    desc: '回合开始保留 70% 格挡；每次获得格挡时向最近敌人轰出等于本次格挡 60% 的破防声波。',
  },
  {
    id: 'shock-stand', name: '护场金镲', archetype: 'stance', archetypeName: '架势铁壁',
    rarity: 'starter', icon: '/musou/items/n-after.png', starter: true,
    desc: '所有「架势」牌费用 −1（最低 0）；所有「格挡」效果额外 +4。',
  },
  {
    id: 'iron-outfit', name: '铁壁蔷薇徽章', archetype: 'stance', archetypeName: '架势铁壁',
    rarity: 'common', icon: '/musou/items/b-roselia.png',
    desc: '若回合结束时仍保有格挡，下回合开始额外 +1 费。',
  },

  // 流派 4：异常引爆控制流
  {
    id: 'burn-furnace', name: '午夜引爆烟花', archetype: 'status', archetypeName: '异常引爆',
    rarity: 'legendary', icon: '/musou/objects/rare-fire.png', hasFx: true,
    desc: '每次施加负面状态额外 +3 层灼烧；目标眩晕或灼烧 ≥12 层时引爆烟花，对全体造成灼烧 ×2.5 破防伤害。',
  },
  {
    id: 'echo-spread', name: '失真变调夹', archetype: 'status', archetypeName: '异常引爆',
    rarity: 'legendary', icon: '/musou/items/n-chain.png', hasFx: true,
    desc: '对单体施加负面状态时向其余敌人传染一半层数；敌人因混乱打空或眩晕跳过回合时，回复 1 费并抽 1 牌。',
  },
  {
    id: 'overdrive-judge', name: '破音吉他', archetype: 'status', archetypeName: '异常引爆',
    rarity: 'rare', icon: '/musou/items/w-fan.png', hasFx: true,
    desc: '目标每有 1 种负面状态，受击伤害额外 ×1.25；满 3 种时每次受击追加 6 点破防斩击。',
  },
  {
    id: 'jam-antenna', name: '干扰荧光棒', archetype: 'status', archetypeName: '异常引爆',
    rarity: 'starter', icon: '/musou/items/w-aura.png', hasFx: true, starter: true,
    desc: '开场全体敌人易伤 2、灼烧 4；精英或 Boss 触发眩晕时额外失去 15% 最大体力。',
  },

  // 流派 5：乐队合奏 / 援护流
  {
    id: 'all-stage-pass', name: '全员登台徽章', archetype: 'band', archetypeName: '乐队合奏',
    rarity: 'legendary', icon: '/musou/items/b-afterglow.png', hasFx: true,
    desc: '打出援护牌时免费连锁打出另一位队友的援护牌（每回合最多 2 次），并使主角本回合牌伤害 +50%。',
  },
  {
    id: 'harmony-box', name: '合奏器材箱', archetype: 'band', archetypeName: '乐队合奏',
    rarity: 'rare', icon: '/musou/objects/prop-crate.png', hasFx: true,
    desc: '牌组每有 1 名不同队友，每回合首张主角攻击牌额外触发 1 次（50% 威力）；≥3 名队友时每回合 +1 费。',
  },
  {
    id: 'relay-pick', name: '接力拨片', archetype: 'band', archetypeName: '乐队合奏',
    rarity: 'starter', icon: '/musou/items/w-homing.png', starter: true,
    desc: '每回合首张援护牌 0 费并临时升级手牌 1 张主角牌；奖励与商店必定多提供 1 张同乐队援护牌。',
  },

  // 跨流派：午夜杂讯混沌
  {
    id: 'broken-tower', name: '失真音箱塔', archetype: 'noise', archetypeName: '杂讯混沌',
    rarity: 'legendary', icon: '/musou/objects/giant-tower.png', hasFx: true,
    desc: '每有 20% 杂讯，攻击伤害 +25%；杂讯 ≥80% 时，每回合第一张角色牌无条件触发两次！',
  },
  {
    id: 'static-radio', name: '雪花解码合成器', archetype: 'noise', archetypeName: '杂讯混沌',
    rarity: 'rare', icon: '/musou/items/w-beam.png', hasFx: true,
    desc: '抽到怯场或走音状态牌时立刻销毁，合成器发射干扰光束，对随机敌人造成 14 点破防伤害并补抽 1 张牌。',
  },
  {
    id: 'illegal-amp', name: '违规扩音喇叭', archetype: 'noise', archetypeName: '杂讯混沌',
    rarity: 'common', icon: '/musou/objects/supply-mega.png',
    desc: '每次主动拉高杂讯时永久 +3 最大体力，且战后额外获得 30 听众数。',
  },

  // 续航与电表倒转
  {
    id: 'warm-thermos', name: '后台补给水', archetype: 'sustain', archetypeName: '续航增幅',
    rarity: 'common', icon: '/musou/objects/supply-drink.png',
    desc: '每场战斗胜利回复 6 点体力（精英或信号源 Boss 战回复 12 点）。',
  },
  {
    id: 'iron-reserve', name: '抹茶芭菲', archetype: 'stance', archetypeName: '架势铁壁',
    rarity: 'common', icon: '/musou/items/t-heal.png',
    desc: '战斗胜利时若仍保有格挡，回复 8 点体力；在点歌台选择「混音室重录」或「校准消噪」时顺带回复 15% 最大体力。',
  },
  {
    id: 'blood-encore', name: '安可音叉', archetype: 'multi', archetypeName: '多段必杀',
    rarity: 'rare', icon: '/musou/items/s-burst.png', hasFx: true,
    desc: '每次打出 L 必杀或单张攻击牌命中 ≥4 段时，回复 5 点体力（每回合最多 2 次）。',
  },
  {
    id: 'overflow-cap', name: '溢流唱片', archetype: 'sustain', archetypeName: '续航增幅',
    rarity: 'legendary', icon: '/musou/items/w-orbit.png', hasFx: true,
    desc: '战斗内外任何回复超过最大体力的溢出量 100% 转化为永久最大体力；战斗中每次提升最大体力时，立刻获得等量格挡。',
  },
  {
    id: 'subwoofer-heart', name: '重低音踏板', archetype: 'sustain', archetypeName: '续航增幅',
    rarity: 'legendary', icon: '/musou/items/n-wave.png', hasFx: true,
    desc: '战斗开始每有 15 点最大体力获得 +1 强化与 +4 格挡；战斗中每次提升最大体力时，对随机敌人造成新最大体力 25% 的破防重低音冲击。',
  },
  {
    id: 'noise-transfuser', name: '杂讯棉花糖串', archetype: 'noise', archetypeName: '杂讯混沌',
    rarity: 'rare', icon: '/musou/items/t-magnet.png',
    desc: '杂讯 ≥60% 时每通过一个非点歌台节点回复 5 点体力；每次主动拉高杂讯额外回复 6 点体力。',
  },
];

export const RELIC_BY_ID = new Map<RelicId, RelicDef>(RELICS.map(r => [r.id, r]));

export const STARTER_RELICS = RELICS.filter(r => r.starter);

const SUSTAIN_SYNERGY_SET = new Set<RelicId>([
  'overflow-cap', 'subwoofer-heart', 'blood-encore', 'warm-thermos', 'illegal-amp', 'noise-transfuser',
]);

/** 根据主角技能与当前牌组统计各流派亲和度（隐性标签加权）。 */
export function archetypeWeights(hero: CharacterData, deck: CardDef[], noise: number, owned: RelicId[] = []): Record<RelicArchetype, number> {
  const w: Record<RelicArchetype, number> = { dist: 1, multi: 1, stance: 1, status: 1, band: 1, noise: noise >= NOISE_STATIC ? 3 : 0.6, sustain: 1.1 };
  const sample = [...deck, ...[0, 1, 2, 3, 4].map(i => skillCard(hero, i))];
  const mates = new Set<string>();
  for (const c of sample) {
    if (c.shape === 'dash' || c.shape === 'ranged' || c.words.includes('击退') || c.genericId === 'cue' || c.genericId === 'step' || c.genericId === 'back') w.dist += 1.4;
    if (c.words.includes('多段') || c.words.includes('夺气') || c.genericId === 'solo' || c.genericId === 'chorus') w.multi += 1.5;
    if (c.kind === 'stance' || c.words.includes('格挡') || c.genericId === 'outfit') w.stance += 1.5;
    if (c.words.some(x => x === '易伤' || x === '虚弱' || x === '灼烧' || x === '眩晕' || x === '混乱' || x === '沉默') || c.genericId === 'spot') w.status += 1.3;
    if (c.assist || c.genericId === 'session') { w.band += 2; if (c.assist) mates.add(c.charId); }
    if (c.words.includes('回复')) w.sustain += 1.2;
  }
  if (mates.size >= 2) w.band += 2;
  if (noise >= NOISE_DISTORTED) w.noise += 4;
  if (owned.some(id => SUSTAIN_SYNERGY_SET.has(id))) w.sustain += 2.2;
  return w;
}

function pickWeighted<T>(items: T[], weightFn: (x: T) => number, rng: () => number): T | undefined {
  if (!items.length) return undefined;
  const ws = items.map(x => Math.max(0.05, weightFn(x)));
  const sum = ws.reduce((a, b) => a + b, 0);
  let r = rng() * sum;
  for (let i = 0; i < items.length; i++) {
    if ((r -= ws[i]) <= 0) return items[i];
  }
  return items[items.length - 1];
}

/** 开局「初始频段」3 选 1：保证第 1 张契合主角天然标签。 */
export function rollStarterRelics(hero: CharacterData, rng: () => number = Math.random): RelicDef[] {
  const weights = archetypeWeights(hero, [], 0);
  const pool = [...STARTER_RELICS];
  pool.sort((a, b) => weights[b.archetype] - weights[a.archetype]);
  const out: RelicDef[] = [pool[0]];
  const rest = pool.slice(1);
  while (out.length < 3 && rest.length) {
    const idx = Math.floor(rng() * rest.length);
    out.push(rest.splice(idx, 1)[0]);
  }
  return out;
}

export interface RollRelicOpts {
  legendaryOnly?: boolean;
  exclude?: RelicId[];
}

/** 藏品 3 选 1：第 1 槽强向当前牌组流派加权，高杂讯显著提高稀有/传说概率。 */
export function rollRelicChoices(
  owned: RelicId[],
  hero: CharacterData,
  deck: CardDef[],
  noise: number,
  count = 3,
  rng: () => number = Math.random,
  opts: RollRelicOpts = {},
): RelicDef[] {
  const ban = new Set<RelicId>([...owned, ...(opts.exclude ?? [])]);
  let pool = RELICS.filter(r => !ban.has(r.id) && (!opts.legendaryOnly || r.rarity === 'legendary'));
  if (!pool.length) pool = RELICS.filter(r => !ban.has(r.id));
  if (!pool.length) return [];

  const aw = archetypeWeights(hero, deck, noise, owned);
  const rarityW = (r: RelicDef): number => {
    if (r.rarity === 'legendary') return noise >= NOISE_DISTORTED ? 3.2 : noise >= NOISE_STATIC ? 1.8 : 0.9;
    if (r.rarity === 'rare') return noise >= NOISE_STATIC ? 2.2 : 1.3;
    return r.rarity === 'common' ? 1.5 : 0.7;
  };

  const out: RelicDef[] = [];
  const left = [...pool];
  // 第 1 格：强烈偏向玩家已有流派标签
  const topArch = (Object.entries(aw) as [RelicArchetype, number][]).sort((a, b) => b[1] - a[1])[0][0];
  const firstPool = left.filter(r => r.archetype === topArch);
  const first = pickWeighted(firstPool.length ? firstPool : left, r => rarityW(r) * aw[r.archetype], rng);
  if (first) {
    out.push(first);
    left.splice(left.indexOf(first), 1);
  }
  while (out.length < count && left.length) {
    const pick = pickWeighted(left, r => rarityW(r) * (0.6 + aw[r.archetype] * 0.6), rng);
    if (!pick) break;
    out.push(pick);
    left.splice(left.indexOf(pick), 1);
  }
  return out;
}

/** 藏品图标与质变特效贴图预加载列表。 */
export function relicAssetSources(ids: RelicId[]): string[] {
  const out = new Set<string>();
  for (const id of ids) {
    const r = RELIC_BY_ID.get(id);
    if (r) out.add(r.icon);
  }
  if (ids.includes('speaker-wall') || ids.includes('shield-speaker')) {
    out.add('/musou/objects/prop-speaker.png');
    out.add('/musou/slam-shockwave.webp');
  }
  if (ids.includes('drop-rig') || ids.includes('subwoofer-heart')) {
    if (ids.includes('drop-rig')) out.add('/musou/objects/prop-rig.png');
    out.add('/musou/slam-shockwave.webp');
  }
  if (ids.includes('burn-furnace')) out.add('/musou/objects/rare-fire.png');
  if (ids.includes('broken-tower')) out.add('/musou/objects/giant-tower.png');
  return [...out];
}
