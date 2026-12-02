/* 卡牌模式 · 25 张通用牌（基础 3 / 普通 12 / 稀有 8 / 状态 2）。
   沿用 P01–P20 织萌姿势图与代码拼场景；稀有牌定位为「角色牌 / 流派放大器」。 */
import { GUARD_BLOCK } from './constants.ts';
import { type CardDef, type Kind, type Rarity, type Shape, type Word, plusCard, registerGenericUpgrader } from './convert.ts';

export type GenericId =
  | 'guard' | 'step' | 'back'
  | 'cheer' | 'tune' | 'tempo' | 'shout' | 'roll' | 'swing' | 'blast' | 'pick' | 'snack' | 'drill' | 'mc' | 'confetti'
  | 'encore' | 'solo' | 'session' | 'outfit' | 'spot' | 'chorus' | 'cue' | 'bow'
  | 'nerves' | 'offkey';

interface GenericSpec {
  id: GenericId;
  name: string;
  enWord: string;
  rarity: Rarity;
  kind: Kind;
  shape: Shape;
  cost: number;
  plusCost?: number;
  pose: number;
  scene: string;
  fnTag: string;
  dmg?: number;
  plusDmg?: number;
  hits?: number;
  plusHits?: number;
  words?: Word[];
  amt?: Partial<Record<Word, number>>;
  plusAmt?: Partial<Record<Word, number>>;
  exhaust?: boolean;
  plusExhaust?: boolean;
  unplayable?: boolean;
  xCost?: boolean;
}

const SPECS: Record<GenericId, GenericSpec> = {
  // 基础 3 张
  guard: {
    id: 'guard', name: '防御', enWord: 'GUARD', rarity: 'basic', kind: 'skill', shape: 'none',
    cost: 1, pose: 1, scene: 'plain', fnTag: '格挡',
    words: ['格挡'], amt: { 格挡: GUARD_BLOCK }, plusAmt: { 格挡: 8 },
  },
  step: {
    id: 'step', name: '垫步', enWord: 'STEP', rarity: 'basic', kind: 'skill', shape: 'dash',
    cost: 0, pose: 2, scene: 'speed', fnTag: '拉近',
  },
  back: {
    id: 'back', name: '后撤步', enWord: 'BACK', rarity: 'basic', kind: 'skill', shape: 'none',
    cost: 0, pose: 3, scene: 'speed-rev', fnTag: '拉远',
    words: ['格挡'], amt: { 格挡: 3 }, plusAmt: { 格挡: 5 },
  },

  // 普通 12 张
  cheer: {
    id: 'cheer', name: '荧光棒应援', enWord: 'CHEER', rarity: 'common', kind: 'skill', shape: 'none',
    cost: 1, pose: 4, scene: 'crowd', fnTag: '格挡',
    words: ['格挡'], amt: { 格挡: 8 }, plusAmt: { 格挡: 10 },
  },
  tune: {
    id: 'tune', name: '调音', enWord: 'TUNE', rarity: 'common', kind: 'skill', shape: 'none',
    cost: 0, pose: 5, scene: 'notes', fnTag: '增幅',
  },
  tempo: {
    id: 'tempo', name: '节拍器', enWord: 'TEMPO', rarity: 'common', kind: 'skill', shape: 'none',
    cost: 1, pose: 6, scene: 'tempo', fnTag: '抽牌',
  },
  shout: {
    id: 'shout', name: '扩音器喊话', enWord: 'SHOUT', rarity: 'common', kind: 'skill', shape: 'none',
    cost: 1, pose: 7, scene: 'wave', fnTag: '削弱',
    words: ['群体', '虚弱', '易伤'], amt: { 虚弱: 2, 易伤: 1 }, plusAmt: { 虚弱: 2, 易伤: 2 },
  },
  roll: {
    id: 'roll', name: '鼓槌连打', enWord: 'ROLL', rarity: 'common', kind: 'atk', shape: 'melee',
    cost: 1, pose: 8, scene: 'hit', fnTag: '多段',
    dmg: 3, plusDmg: 4, hits: 3, words: ['多段'],
  },
  swing: {
    id: 'swing', name: '麦克风挥击', enWord: 'SWING', rarity: 'common', kind: 'atk', shape: 'melee',
    cost: 1, pose: 9, scene: 'arc', fnTag: '击退',
    dmg: 8, plusDmg: 11, hits: 1, words: ['击退'],
  },
  blast: {
    id: 'blast', name: '音箱冲击', enWord: 'BLAST', rarity: 'common', kind: 'atk', shape: 'melee',
    cost: 2, pose: 10, scene: 'speaker', fnTag: '群体',
    dmg: 11, plusDmg: 15, hits: 1, words: ['群体', '击退'],
  },
  pick: {
    id: 'pick', name: '拨片飞射', enWord: 'PICK', rarity: 'common', kind: 'atk', shape: 'ranged',
    cost: 1, pose: 11, scene: 'pick', fnTag: '远程',
    dmg: 7, plusDmg: 10, hits: 1,
  },
  snack: {
    id: 'snack', name: '后台补给', enWord: 'SNACK', rarity: 'common', kind: 'skill', shape: 'none',
    cost: 1, pose: 12, scene: 'drink', fnTag: '回复',
    words: ['回复', '解控'], amt: { 回复: 8 }, plusAmt: { 回复: 12 }, exhaust: true,
  },
  drill: {
    id: 'drill', name: '排练室加练', enWord: 'DRILL', rarity: 'common', kind: 'power', shape: 'none',
    cost: 1, pose: 5, scene: 'drill', fnTag: '强化',
    words: ['强化', '持续'], amt: { 强化: 2, 持续: 99 }, plusAmt: { 强化: 2, 持续: 99 },
  },
  mc: {
    id: 'mc', name: '串场 MC', enWord: 'MC', rarity: 'common', kind: 'skill', shape: 'none',
    cost: 1, pose: 13, scene: 'spot', fnTag: '备战',
  },
  confetti: {
    id: 'confetti', name: '彩带礼炮', enWord: 'CONFETTI', rarity: 'common', kind: 'skill', shape: 'none',
    cost: 1, pose: 19, scene: 'confetti', fnTag: '异常',
    words: ['群体', '混乱', '灼烧'], amt: { 混乱: 1, 灼烧: 4 }, plusAmt: { 混乱: 1, 灼烧: 7 },
  },

  // 稀有 8 张（大胆催化 / 放大角色牌）
  encore: {
    id: 'encore', name: '安可', enWord: 'ENCORE', rarity: 'rare', kind: 'skill', shape: 'none',
    cost: 1, pose: 15, scene: 'encore', fnTag: '催化',
    exhaust: true, plusExhaust: false,
  },
  solo: {
    id: 'solo', name: '即兴独奏', enWord: 'SOLO', rarity: 'rare', kind: 'atk', shape: 'ranged',
    cost: 1, pose: 16, scene: 'pillar', fnTag: '多段 · X费',
    dmg: 5, plusDmg: 7, hits: 2, words: ['多段'], xCost: true,
  },
  session: {
    id: 'session', name: '合奏', enWord: 'SESSION', rarity: 'rare', kind: 'power', shape: 'none',
    cost: 1, pose: 17, scene: 'session', fnTag: '援护共鸣',
    words: ['持续'], amt: { 持续: 99 },
  },
  outfit: {
    id: 'outfit', name: '打歌服', enWord: 'OUTFIT', rarity: 'rare', kind: 'power', shape: 'none',
    cost: 2, plusCost: 1, pose: 18, scene: 'sparkle', fnTag: '铁壁',
    words: ['格挡', '持续'], amt: { 格挡: 6, 持续: 99 }, plusAmt: { 格挡: 8, 持续: 99 },
  },
  spot: {
    id: 'spot', name: '舞台追光', enWord: 'SPOT', rarity: 'rare', kind: 'power', shape: 'none',
    cost: 1, pose: 14, scene: 'spot', fnTag: '追光',
    words: ['持续'], amt: { 持续: 99 },
  },
  chorus: {
    id: 'chorus', name: '满场大合唱', enWord: 'CHORUS', rarity: 'rare', kind: 'skill', shape: 'none',
    cost: 1, plusCost: 0, pose: 13, scene: 'chorus', fnTag: '满气',
    exhaust: true,
  },
  cue: {
    id: 'cue', name: '场控指挥', enWord: 'CUE', rarity: 'rare', kind: 'skill', shape: 'none',
    cost: 1, plusCost: 0, pose: 14, scene: 'rig', fnTag: '换位',
  },
  bow: {
    id: 'bow', name: '谢幕鞠躬', enWord: 'BOW', rarity: 'rare', kind: 'skill', shape: 'none',
    cost: 0, pose: 15, scene: 'curtain', fnTag: '减费',
    words: ['回复'], amt: { 回复: 6 }, plusAmt: { 回复: 9 }, exhaust: true,
  },

  // 状态 2 张
  nerves: {
    id: 'nerves', name: '怯场', enWord: 'NERVES', rarity: 'status', kind: 'status', shape: 'none',
    cost: 0, pose: 20, scene: 'crate', fnTag: '不能打出',
    unplayable: true,
  },
  offkey: {
    id: 'offkey', name: '走音', enWord: 'OFFKEY', rarity: 'status', kind: 'status', shape: 'none',
    cost: 1, pose: 20, scene: 'crack', fnTag: '干扰',
    exhaust: true,
  },
};

export const COMMON_GENERIC_IDS: GenericId[] = [
  'cheer', 'tune', 'tempo', 'shout', 'roll', 'swing',
  'blast', 'pick', 'snack', 'drill', 'mc', 'confetti',
];

export const RARE_GENERIC_IDS: GenericId[] = [
  'encore', 'solo', 'session', 'outfit', 'spot', 'chorus', 'cue', 'bow',
];

export function genericCard(id: GenericId, plus = false): CardDef {
  const s = SPECS[id];
  const isPlus = plus && s.rarity !== 'status';
  const words = [...(s.words ?? [])];
  if (isPlus && id === 'swing' && !words.includes('易伤')) words.push('易伤');
  const amt: Partial<Record<Word, number>> = { ...(isPlus && s.plusAmt ? s.plusAmt : s.amt ?? {}) };
  if (isPlus && id === 'swing') amt.易伤 = 1;
  return {
    base: `gen:${s.id}${isPlus ? '+' : ''}`,
    charId: '',
    slot: -1,
    name: isPlus ? `${s.name}+` : s.name,
    kind: s.kind,
    shape: s.shape,
    cost: isPlus && s.plusCost !== undefined ? s.plusCost : s.cost,
    qi: 0,
    dmg: isPlus && s.plusDmg !== undefined ? s.plusDmg : (s.dmg ?? 0),
    hits: isPlus && s.plusHits !== undefined ? s.plusHits : (s.hits ?? (s.dmg ? 1 : 0)),
    words,
    amt,
    plus: isPlus,
    tier: s.rarity === 'rare' ? 2 : s.rarity === 'common' ? 1 : 0,
    rarity: s.rarity,
    exhaust: isPlus && s.plusExhaust !== undefined ? s.plusExhaust : s.exhaust,
    unplayable: s.unplayable,
    xCost: s.xCost,
    genericId: s.id,
    pose: s.pose,
    enWord: s.enWord,
    scene: s.scene,
    fnTag: s.fnTag,
  };
}

export function statusCard(id: 'nerves' | 'offkey'): CardDef {
  return genericCard(id, false);
}

export function upgradeCard(d: CardDef): CardDef {
  if (d.plus || d.rarity === 'status') return d;
  if (d.genericId) return genericCard(d.genericId as GenericId, true);
  return plusCard(d);
}

registerGenericUpgrader(id => genericCard(id as GenericId, true));

const N = (n: number) => `<span class="n">${n}</span>`;
const B = (w: string) => `<b>${w}</b>`;

/** 通用牌卡面描述（与 face.ts 的视觉语法一致）。 */
export function genericDesc(d: CardDef, buff = 0): string {
  const p = !!d.plus;
  const dmg = d.dmg + (d.dmg > 0 ? buff : 0);
  switch (d.genericId as GenericId) {
    case 'guard':
      return `获得 ${N(d.amt.格挡 ?? 5)} 点${B('格挡')}。`;
    case 'step':
      return `目标变为「${B('近')}」；本回合下一张近战/突进牌伤害 +${N(p ? 5 : 3)}${p ? `，并${B('抽')} ${N(1)}` : ''}。`;
    case 'back':
      return `目标变为「${B('远')}」；获得 ${N(d.amt.格挡 ?? 3)} ${B('格挡')}，下一张远程牌伤害 +${N(p ? 5 : 3)}。`;
    case 'cheer':
      return `获得 ${N(d.amt.格挡 ?? 8)} ${B('格挡')}；本回合打出过攻击牌，再 +${N(p ? 6 : 4)}。`;
    case 'tune':
      return `${B('抽')} ${N(1)} 张牌；本回合下一张${B('角色牌')}伤害 +${N(p ? 7 : 4)}${p ? `，并 +${N(10)} ${B('气')}` : ''}。`;
    case 'tempo':
      return `${B('抽')} ${N(p ? 3 : 2)} 张牌。`;
    case 'shout':
      return `对${B('全体')}敌人施加 ${B('虚弱')} ${N(d.amt.虚弱 ?? 2)}、${B('易伤')} ${N(d.amt.易伤 ?? 1)}。`;
    case 'roll':
      return `造成 ${N(dmg)}×${N(d.hits)} 伤害（${B('多段')}）。`;
    case 'swing':
      return `造成 ${N(dmg)} 伤害，${B('击退')}${p ? `并施加 ${B('易伤')} ${N(1)}` : ''}。`;
    case 'blast':
      return `对${B('全体')}造成 ${N(dmg)} 伤害，将近处敌人${B('击退')}。`;
    case 'pick':
      return `${B('远程')}造成 ${N(dmg)} 伤害；若目标在「远」，${B('抽')} ${N(1)} 张牌。`;
    case 'snack':
      return `${B('回复')} ${N(d.amt.回复 ?? 8)} 体力并${B('解控')}。${B('消耗')}。`;
    case 'drill':
      return `${p ? `立刻${B('强化')} +${N(2)}；` : ''}每回合开始${B('强化')} +${N(2)}。`;
    case 'mc':
      return `下回合多${B('抽')} ${N(p ? 3 : 2)} 张牌，并额外 +${N(1)} ${B('费用')}。`;
    case 'confetti':
      return `对${B('全体')}施加 ${B('混乱')} ${N(1)}、${B('灼烧')} ${N(d.amt.灼烧 ?? 4)}。`;
    case 'encore':
      return `再打一次本回合上一张${B('角色牌')}（${N(0)} 费，伤害 ×${N(p ? 1.8 : 1.5)}）${p ? '；每回合限 1 次' : `。${B('消耗')}`}。`;
    case 'solo':
      return `消耗全部费用 X，造成 X×${N(2)} 段 × ${N(d.dmg + buff * 2)} 伤害（${B('2倍强化')}，每段 +${N(p ? 8 : 6)} ${B('气')}）。`;
    case 'session':
      return `每打出一张${B('援护')}牌，${B('抽')} ${N(1)} 回 ${N(1)} 费${p ? `且 +${N(15)} 气` : ''}，下张主角牌段数 +${N(1)}。`;
    case 'outfit':
      return `每回合 ${B('格挡')} ${N(d.amt.格挡 ?? 6)}；回合开始保留 ${N(p ? 70 : 50)}% 格挡，反击附加当前格挡 ${N(50)}%。`;
    case 'spot':
      return `每回合全体${B('易伤')} ${N(1)}、随机灼烧 ${N(p ? 6 : 4)}；首张角色攻击必${B('破防')}且 ×${N(p ? 1.75 : 1.5)}。`;
    case 'chorus':
      return `立刻${B('满气')}生成必杀 L；本回合打出 L 时追加 ${N(p ? 80 : 60)}% 回响。${B('消耗')}。`;
    case 'cue':
      return `反转全体距离，每变 1 人获 ${N(p ? 8 : 5)} ${B('格挡')}并打 ${N(p ? 8 : 6)} 伤；本回合距离加成翻倍。`;
    case 'bow':
      return `${B('回复')} ${N(d.amt.回复 ?? 6)}、${B('抽')} ${N(p ? 3 : 2)}，手牌最贵牌本回合 ${N(0)} 费。${B('消耗')}。`;
    case 'nerves':
      return `不能打出。回合结束仍在手中时失去 ${N(3)} 体力。`;
    case 'offkey':
      return `占用手牌。打出后${B('消耗')}，无效果。`;
    default:
      return '';
  }
}

/** 通用牌卡面所需素材列表。 */
export function genericArtSources(ds: CardDef[]): string[] {
  const out = new Set<string>();
  for (const d of ds) {
    if (!d.genericId) continue;
    const p = d.pose ?? 1;
    out.add(`/cards/poses/P${String(p).padStart(2, '0')}.png`);
    if (d.scene === 'crowd' || d.scene === 'chorus' || d.scene === 'session') out.add('/musou/mobs/fan.png');
    if (d.scene === 'crate') out.add('/musou/objects/prop-crate.png');
    if (d.scene === 'speaker') { out.add('/musou/objects/prop-speaker.png'); out.add('/musou/slam-shockwave.webp'); }
    if (d.scene === 'hit') out.add('/musou/slam-shockwave.webp');
    if (d.scene === 'wave') out.add('/musou/objects/supply-mega.png');
    if (d.scene === 'rig') out.add('/musou/objects/prop-rig.png');
    if (d.scene === 'drink') out.add('/musou/objects/supply-drink.png');
  }
  return [...out];
}
