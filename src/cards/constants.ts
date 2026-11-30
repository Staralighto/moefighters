/* 卡牌模式（代号 card）· 全部数值。规格见 docs/card-plan.md；这里都是原型起点，试玩后再调。 */

/* ---- 回合 ---- */
/** 每回合费用、抽牌数、手牌上限。 */
export const ENERGY = 3, DRAW = 5, HAND_MAX = 10;

/* ---- 技能 → 卡牌换算 ---- */
/** 卡面伤害 ≈ 技能伤害 ÷ 这个数（取整，最低 1）。 */
export const DMG_DIV = 5;
/** 卡面最多拆几段（多段招数据里动辄 10、16 段，牌面上写不下，也让每段只剩 1 点）。 */
export const MAX_SEGS = 6;
/** U / I / O：冷却 ≤ 这么多秒是 1 费，否则 2 费。 */
export const CD_ONE_COST = 5;
/** 按费用给攻击牌总伤害设下限 / 上限（数据里有些招伤害写在脚本里，÷5 后太弱；有些多段招又太强）。下标 = 费用。 */
export const DMG_FLOOR = [0, 5, 12];
export const DMG_CAP = [0, 12, 22];
/** L 的总伤害夹在这个区间里。 */
export const ULT_MIN = 24, ULT_MAX = 40;
/** 每张牌最多几个词（反击 / 持续是牌种自带的，不算）。 */
export const MAX_WORDS = 2;
/** 非 L 演出超过这么多秒就加速放（截短）。 */
export const CUT_DUR = 2.2;

/** 各个词的数值（层数 / 回合数 / 点数）。 */
export const WORD_AMT = {
  易伤: 2, 虚弱: 2, 灼烧: 4, 混乱: 1, 沉默: 1, 眩晕: 1,
  夺气: 25, 回复: 5, 强化: 1, 持续: 3,
} as const;
/** 带「格挡」词的牌：格挡 = 这个数 + 费用 × 3。 */
export const BLOCK_BASE = 5, BLOCK_PER_COST = 3;
/** 通用「防御」：格挡 5，1 费。 */
export const GUARD_BLOCK = 5;

/** 词的结算倍率。 */
export const VULN_MUL = 1.5, WEAK_MUL = .75;
/** 距离：近战在「远」×0.5；远程在「远」×1.25。 */
export const FAR_MELEE = .5, FAR_RANGED = 1.25;
/** 混乱：下一次攻击有这么大概率打空。 */
export const CONFUSE_MISS = .5;
/** 精英 / Boss：累积几层「失衡」才眩晕。 */
export const UNBAL_STUN = 2;

/* ---- 气 ---- */
/** 打出造成伤害的牌 +8；受到未被格挡的伤害 +12。 */
export const QI_DEAL = 8, QI_TAKEN = 12;
/** L 没写 cost 时的气门槛。 */
export const QI_DEFAULT = 100;

/* ---- 体力 ---- */
/** 我方体力 = 角色体力 ÷ 这个数。 */
export const PLAYER_HP_DIV = 14;
/** 场间回复最大体力的比例。 */
export const REST_HEAL = .3;

/* ---- 敌人 ---- */
/** 角色敌人伤害倍率（用她自己的牌换算后再乘）。 */
export const ENEMY_DMG_MUL = .8;
/** 敌人体力：普通战单个角色 / 一打多里的角色 / Boss。 */
export const FOE_HP = { solo: 44, pack: 30, elite: 64, boss: 130 };
/** Boss 伤害倍率、开场强化层数。 */
export const BOSS_DMG_MUL = 1.15, BOSS_BUFF = 1;
/** 敌人 L 的伤害再乘这个（L 卡面总伤害本来就按我方的强度算）。 */
export const ENEMY_ULT_MUL = .6;

/* ---- 杂讯与局内经济（方案 B） ---- */
export const NOISE_MAX = 100, NOISE_STATIC = 30, NOISE_DISTORTED = 60, NOISE_OVERLOAD = 100;
export const NOISE_OVERCLOCK = 20, NOISE_REROLL = 15, NOISE_CLEANSE = 35;
export const LISTENERS_START = 60, LISTENERS_FIGHT = 45, LISTENERS_ELITE = 75, LISTENERS_PRIZE = 40;
export const SHOP_COMMON_PRICE = 40, SHOP_RARE_PRICE = 75, SHOP_RELIC_PRICE = 110;
export const SHOP_REMOVE_PRICE = 50, SHOP_REMOVE_STEP = 25;
export const SHOP_DRINK_PRICE = 35, SHOP_DRINK_HEAL = 0.30;

/* ---- 5 层午夜电台进度与频道热度等级 ---- */
export const MAX_FLOOR = 5;
export type BossGimmickId = 'beat-charge' | 'distance-relay' | 'static-jam' | 'band-duet' | 'signal-core';
export interface FloorConfig {
  floor: number;
  name: string;
  timeStart: number;
  timeEnd: number;
  noiseEnter: number;
  hpScale: number;
  dmgScale: number;
  bossHp: number;
  bossGimmick: BossGimmickId;
  stageImage: string;
}
export const FLOOR_CONFIGS: readonly FloorConfig[] = [
  { floor: 1, name: '开播试音', timeStart: 0, timeEnd: 75, noiseEnter: 0, hpScale: 1.0, dmgScale: 1.0, bossHp: 95, bossGimmick: 'beat-charge', stageImage: '/cards/scenes/01-rooftop.webp' },
  { floor: 2, name: '深夜热线', timeStart: 75, timeEnd: 165, noiseEnter: 10, hpScale: 1.25, dmgScale: 1.08, bossHp: 135, bossGimmick: 'distance-relay', stageImage: '/cards/scenes/02-studio-terrace.webp' },
  { floor: 3, name: '午夜串台', timeStart: 165, timeEnd: 255, noiseEnter: 10, hpScale: 1.5, dmgScale: 1.16, bossHp: 175, bossGimmick: 'static-jam', stageImage: '/cards/scenes/03-relay-deck.webp' },
  { floor: 4, name: '失真频段', timeStart: 255, timeEnd: 330, noiseEnter: 15, hpScale: 1.78, dmgScale: 1.24, bossHp: 210, bossGimmick: 'band-duet', stageImage: '/cards/scenes/04-tower-base.webp' },
  { floor: 5, name: '信号源头', timeStart: 330, timeEnd: 360, noiseEnter: 15, hpScale: 2.05, dmgScale: 1.32, bossHp: 265, bossGimmick: 'signal-core', stageImage: '/cards/scenes/05-transmitter-platform.webp' },
];

export const LEVEL_MAX = 10;
export const EXP_THRESHOLDS = [0, 30, 65, 110, 165, 230, 310, 405, 515, 640] as const;
export const LEVEL_UP_HEAL_RATIO = 0.32;
export const LEVEL_UP_MAX_HP = 3;

/* ---- 连锁安全上限（防演出无限拖沓） ---- */
export const MAX_BOUNCE_CHAIN = 3;
export const MAX_ASSIST_CHAIN = 2;
export const MAX_SESSION_TRIGGERS = 3;
export const MAX_COUNTER_PER_TURN = 2;
export const MAX_SHIELD_SONIC_PER_TURN = 5;
export const MAX_STATIC_DRAW_CHAIN = 5;
export const MAX_BLOOD_ENCORE_PER_TURN = 2;
/** 小怪精灵表横向帧数（1024×256 = 4 帧 256×256）。 */
export const MOB_SHEET_FRAMES = 4;
/** 小怪头像缩放倍率：按容器高度放大，使第 1 帧脸部居中填满容器。 */
export const MOB_FACE_ZOOM = 2.1;
/** 小怪：体力、脸部中心锚点（第 1 帧内 0..1 归一化坐标 [fx, fy]）、牌。dmg 是每段伤害，hits 段数。 */
export const MOBS = {
  fan: { name: '狂热粉丝', hp: 16, face: [0.59, 0.50] as const, cards: [{ name: '扑击', dmg: 4, hits: 1, shape: 'melee' }, { name: '连扑', dmg: 2, hits: 2, shape: 'melee' }] },
  glow: { name: '荧光棒手', hp: 14, face: [0.62, 0.50] as const, cards: [{ name: '荧光棒', dmg: 3, hits: 2, shape: 'ranged' }, { name: '闪光', dmg: 2, hits: 1, shape: 'ranged', word: '虚弱' }] },
  amp: { name: '音箱怪', hp: 26, face: [0.64, 0.49] as const, cards: [{ name: '爆音', dmg: 8, hits: 1, shape: 'melee' }, { name: '蓄音', dmg: 0, hits: 0, shape: 'none', word: '强化' }] },
  guard: { name: '安保', hp: 30, face: [0.59, 0.47] as const, cards: [{ name: '举盾', dmg: 0, hits: 0, shape: 'none', word: '格挡' }, { name: '推搡', dmg: 5, hits: 1, shape: 'melee', word: '击退' }] },
} as const;
/** 小怪「格挡」意图给多少格挡。 */
export const MOB_BLOCK = 7;

/* ---- 奖励 ---- */
/** 升级：伤害、格挡 ×1.3（至少 +1），状态层数 +1。 */
export const PLUS_MUL = 1.3;

/* ---- 演出（格斗窗口） ---- */
/** 我方站位、敌人阵位（第 i 个 x）；不靠缩小或抬高区分远近。 */
export const HOME_X = 230;
/** 敌人阵位：按人数（1..4）取一组 x。 */
export const LANES = [[672], [576, 691], [528, 643, 758], [500, 600, 700, 800]];
export const FAR_LIFT = 0, FAR_SCALE = 1;
/** 远程招的出手距离；近战按射程 × 0.6，夹在区间里。 */
export const GAP_FAR = 380, GAP_NEAR = .6, GAP_MIN = 50, GAP_MAX = 160;
/** 引擎里的体力：开得很大，引擎算的伤害每步都丢掉，永远不会让引擎判定 K.O.。 */
export const ENGINE_HP = 99999;
/** 一个动作最长等多久（秒，模拟时间），超时强制收尾。 */
export const ACTION_MAX = 5.5;
/** 走位：最多花多久走到位（秒）。 */
export const WALK_TIME = .32;
/** 动作之间的停顿（秒）。 */
export const ACTION_GAP = .1;
/** 小怪出手加速放（四个敌人同屏时一回合别拖太长）。 */
export const MOB_TEMPO = 1.4;
