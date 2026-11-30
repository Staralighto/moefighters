/* 卡牌模式 · 5 层午夜电台分叉选关地图（分层避战算法 + 公式化关组 + Boss 机制预览）。 */
import { BANDS } from '../data/bands.ts';
import { PLAYABLE, PLAYABLE_BY_ID } from '../data/characters.ts';
import type { CharacterData } from '../data/types.ts';
import { type FoeSpec, type MobKind, shuffle } from './battle.ts';
import { type BossGimmickId, FLOOR_CONFIGS, FOE_HP, MAX_FLOOR, MOB_FACE_ZOOM, MOB_SHEET_FRAMES, MOBS } from './constants.ts';
import { skillCard } from './convert.ts';

export type NodeType = 'fight' | 'elite' | 'letter' | 'ad' | 'request' | 'prize' | 'hidden' | 'tower';

export const NODE_LABELS: Record<NodeType, string> = {
  fight: '频道争夺',
  elite: '电波干扰',
  letter: '听众来信',
  ad: '插播广告',
  request: '点歌台',
  prize: '中奖热线',
  hidden: '空白频段',
  tower: '信号源',
};

export const BOSS_GIMMICK_INFO: Record<BossGimmickId, { name: string; desc: string }> = {
  'beat-charge': { name: '节拍蓄力', desc: '每第 3 回合发动高伤重击并附加易伤' },
  'distance-relay': { name: '声场接力', desc: '每 2 回合切换远近站位并叠盾，附带伴奏小怪' },
  'static-jam': { name: '串台干扰', desc: '双数回合强行往弃牌堆塞入「怯场」与「走音」' },
  'band-duet': { name: '双人压阵', desc: '双首领同台出场，同场存活时每回合共鸣强化' },
  'signal-core': { name: '黎明过载', desc: '半血触发二阶段清空异常并暴涨攻防' },
};

export type EncounterFormulaId = 'solo' | 'crowd' | 'fanpack' | 'duet' | 'fortress' | 'elite' | 'boss';

export interface MapNode {
  id: number;
  freq: number;
  ch: string;
  lane: 0 | 1 | 2;
  col: number;
  type: NodeType;
  sig: number;
  foes?: FoeSpec[];
  /** 面板预览头像（角色 id 或 `mob:kind`）。 */
  previewIds: string[];
  bandHint?: string;
  encounterName?: string;
  encounterDesc?: string;
  bossGimmick?: BossGimmickId;
  bossDesc?: string;
  done: boolean;
}

export interface RadioMap {
  floor: number;
  nodes: MapNode[];
  edges: [number, number][];
  currentId: number | null;
  minCombats: number;
  maxCombats: number;
}

const FREQS = [88.1, 90.3, 92.1, 93.7, 95.9, 96.5, 97.5, 98.3, 99.9, 101.1, 104.7];

const EDGES_STD: [number, number][] = [
  [0, 2], [0, 3],
  [1, 3], [1, 4],
  [2, 5], [2, 6],
  [3, 6], [3, 7],
  [4, 7],
  [5, 8], [6, 8],
  [6, 9], [7, 9],
  [8, 10], [9, 10],
];

const EDGES_F5: [number, number][] = [
  [0, 2], [0, 3],
  [1, 3], [1, 4],
  [2, 5], [3, 5],
  [3, 6], [4, 6],
  [5, 7], [6, 7],
];

export type CharRole = 'dash' | 'ranged' | 'stance' | 'multi' | 'status';

/** 直接由角色技能推导标签，适配全角色池而无需手工填表。 */
export function charRoles(c: CharacterData): Set<CharRole> {
  const roles = new Set<CharRole>();
  for (const i of [0, 1, 2, 3, 4]) {
    const d = skillCard(c, i);
    if (d.shape === 'dash') roles.add('dash');
    if (d.shape === 'ranged') roles.add('ranged');
    if (d.kind === 'stance' || d.words.includes('格挡')) roles.add('stance');
    if (d.words.includes('多段') || d.hits >= 3) roles.add('multi');
    if (d.words.some(w => w === '易伤' || w === '虚弱' || w === '灼烧' || w === '混乱' || w === '沉默' || w === '眩晕')) roles.add('status');
  }
  return roles;
}

function eligibleFoePool(heroId: string, seen: string[], preferRole?: CharRole): CharacterData[] {
  const base = PLAYABLE.filter(c => c.id !== heroId);
  const unseen = base.filter(c => !seen.includes(c.id));
  const src = unseen.length ? unseen : base;
  if (preferRole) {
    const tagged = src.filter(c => charRoles(c).has(preferRole));
    if (tagged.length) return tagged;
  }
  return src;
}

function pickFoeChar(heroId: string, seen: string[], rng: () => number, preferRole?: CharRole): CharacterData {
  const pool = eligibleFoePool(heroId, seen, preferRole);
  const pick = pool[Math.floor(rng() * pool.length)] ?? PLAYABLE.find(c => c.id !== heroId) ?? PLAYABLE[0];
  seen.push(pick.id);
  return pick;
}

function pickDuetPair(heroId: string, seen: string[], rng: () => number): [CharacterData, CharacterData] {
  const a = pickFoeChar(heroId, seen, rng);
  const band = a.bands?.[0];
  const mates = band
    ? PLAYABLE.filter(c => c.bands?.includes(band) && c.id !== a.id && c.id !== heroId)
    : [];
  const b = mates.length ? mates[Math.floor(rng() * mates.length)] : pickFoeChar(heroId, seen, rng);
  if (!seen.includes(b.id)) seen.push(b.id);
  return [a, b];
}

function makeFoes(
  type: NodeType,
  floor: number,
  heroId: string,
  seen: string[],
  rng: () => number,
): {
  foes: FoeSpec[];
  previewIds: string[];
  bandHint?: string;
  encounterName: string;
  encounterDesc: string;
  bossGimmick?: BossGimmickId;
  bossDesc?: string;
} {
  const cfg = FLOOR_CONFIGS[Math.max(0, Math.min(MAX_FLOOR - 1, floor - 1))];
  const hpMul = cfg.hpScale;
  const dmgMul = cfg.dmgScale;
  const mob = (k: MobKind, mul = 1): FoeSpec => ({ mob: k, hp: Math.round(MOBS[k].hp * hpMul * mul), dmgMul });

  if (type === 'fight') {
    const formulas: EncounterFormulaId[] = floor === 1
      ? ['solo', 'fanpack', 'crowd']
      : floor === 2
        ? ['solo', 'fanpack', 'crowd', 'duet']
        : ['solo', 'fanpack', 'duet', 'fortress'];
    const formula = formulas[Math.floor(rng() * formulas.length)];

    if (formula === 'solo') {
      const c = pickFoeChar(heroId, seen, rng);
      const band = BANDS.find(b => b.id === c.bands?.[0])?.name;
      const foes: FoeSpec[] = [{ char: c, hp: Math.round(FOE_HP.solo * hpMul), dmgMul }];
      return {
        foes, previewIds: [c.id], bandHint: band ? `${band} · 独奏` : '独奏专场',
        encounterName: '独奏专场', encounterDesc: `${c.name} 单挑出场，利好单体或反击构筑`,
      };
    }
    if (formula === 'crowd') {
      const mobs = shuffle<MobKind>(['fan', 'glow', 'amp'], rng).slice(0, floor >= 3 ? 3 : 2).map(k => mob(k));
      return {
        foes: mobs, previewIds: mobs.slice(0, 2).map(m => `mob:${m.mob}`), bandHint: '应援人海',
        encounterName: '现场应援团', encounterDesc: `${mobs.length} 名应援成员协同压阵，利好群体/击退`,
      };
    }
    if (formula === 'fanpack') {
      const c = pickFoeChar(heroId, seen, rng, rng() < 0.5 ? 'ranged' : 'status');
      const band = BANDS.find(b => b.id === c.bands?.[0])?.name;
      const mKind: MobKind = rng() < 0.5 ? 'glow' : 'fan';
      const foes: FoeSpec[] = [{ char: c, hp: Math.round(FOE_HP.pack * hpMul), dmgMul }, mob(mKind)];
      return {
        foes, previewIds: [c.id, `mob:${mKind}`], bandHint: band ? `${band} 专题` : '声援编队',
        encounterName: '应援方阵', encounterDesc: `${c.name} 搭配${MOBS[mKind].name}，兼顾后排压制`,
      };
    }
    if (formula === 'fortress') {
      const c = pickFoeChar(heroId, seen, rng, 'stance');
      const m1 = mob('guard');
      const m2 = mob('amp');
      const foes: FoeSpec[] = [{ char: c, hp: Math.round(FOE_HP.pack * 1.1 * hpMul), dmgMul }, m1, m2];
      return {
        foes, previewIds: [c.id, 'mob:guard'], bandHint: '铁壁舞台',
        encounterName: '铁壁护卫队', encounterDesc: `${c.name} 配安保与音箱怪，频繁叠盾与强化`,
      };
    }
    // duet
    const [a, b] = pickDuetPair(heroId, seen, rng);
    const band = BANDS.find(bd => bd.id === a.bands?.[0])?.name;
    const hpEach = Math.round(FOE_HP.pack * 0.92 * hpMul);
    const foes: FoeSpec[] = [{ char: a, hp: hpEach, dmgMul }, { char: b, hp: hpEach, dmgMul }];
    return {
      foes, previewIds: [a.id, b.id], bandHint: band ? `${band} 双人` : '双人联演',
      encounterName: '双人联演', encounterDesc: `${a.name} & ${b.name} 联合登台，考验集火与节奏`,
    };
  }

  if (type === 'elite') {
    const c = pickFoeChar(heroId, seen, rng);
    const band = BANDS.find(b => b.id === c.bands?.[0])?.name;
    const mobs = shuffle<MobKind>(['amp', 'guard', 'glow'], rng).slice(0, 2).map(k => mob(k));
    const foes: FoeSpec[] = [{ char: c, hp: Math.round(FOE_HP.elite * hpMul), elite: true, dmgMul }, ...mobs];
    return {
      foes, previewIds: [c.id, `mob:${mobs[0].mob}`], bandHint: band ? `${band} · 强信号` : '强信号干扰',
      encounterName: '强信号拦截', encounterDesc: `精英 ${c.name} 附带干扰塞牌，胜利必掉藏品`,
    };
  }

  // tower (Boss)
  const gimmick = cfg.bossGimmick;
  const gInfo = BOSS_GIMMICK_INFO[gimmick];
  if (gimmick === 'band-duet') {
    const [a, b] = pickDuetPair(heroId, seen, rng);
    const hpEach = Math.round(cfg.bossHp * 0.62);
    const band = BANDS.find(bd => bd.id === a.bands?.[0])?.name;
    const foes: FoeSpec[] = [{ char: a, hp: hpEach, boss: true, dmgMul }, { char: b, hp: hpEach, boss: true, dmgMul }];
    return {
      foes, previewIds: [a.id, b.id], bandHint: band ? `${band} · 双首领` : '双首领压阵',
      encounterName: `${a.name} & ${b.name}`, encounterDesc: gInfo.desc, bossGimmick: gimmick, bossDesc: gInfo.desc,
    };
  }
  const boss = pickFoeChar(heroId, seen, rng);
  const band = BANDS.find(b => b.id === boss.bands?.[0])?.name;
  const foes: FoeSpec[] = gimmick === 'distance-relay'
    ? [{ char: boss, hp: cfg.bossHp, boss: true, dmgMul }, mob('glow', 1.1)]
    : [{ char: boss, hp: cfg.bossHp, boss: true, dmgMul }];
  return {
    foes, previewIds: gimmick === 'distance-relay' ? [boss.id, 'mob:glow'] : [boss.id],
    bandHint: band ? `${band} · 信号源` : '信号源头目',
    encounterName: boss.name, encounterDesc: gInfo.desc, bossGimmick: gimmick, bossDesc: gInfo.desc,
  };
}

/** DAG 动态规划统计从起点到 Boss 房的最少与最多战斗节点数（不含 Boss 本身）。 */
export function analyzeMapCombats(nodes: MapNode[], edges: [number, number][]): { minCombats: number; maxCombats: number } {
  const isCombat = (t: NodeType) => (t === 'fight' || t === 'elite' ? 1 : 0);
  const starts = nodes.filter(n => n.col < 0.5).map(n => n.id);
  const minDist = new Map<number, number>();
  const maxDist = new Map<number, number>();
  for (const s of starts) {
    const c = isCombat(nodes[s].type);
    minDist.set(s, c);
    maxDist.set(s, c);
  }
  const ordered = [...nodes].sort((a, b) => a.col - b.col);
  for (const u of ordered) {
    const uMin = minDist.get(u.id);
    const uMax = maxDist.get(u.id);
    if (uMin === undefined || uMax === undefined) continue;
    for (const [a, b] of edges) {
      if (a !== u.id) continue;
      const w = nodes[b].type === 'tower' ? 0 : isCombat(nodes[b].type);
      const prevMin = minDist.get(b);
      const prevMax = maxDist.get(b);
      if (prevMin === undefined || uMin + w < prevMin) minDist.set(b, uMin + w);
      if (prevMax === undefined || uMax + w > prevMax) maxDist.set(b, uMax + w);
    }
  }
  const boss = nodes[nodes.length - 1];
  return {
    minCombats: minDist.get(boss.id) ?? 0,
    maxCombats: maxDist.get(boss.id) ?? 0,
  };
}

export function generateMap(heroId: string, seen: string[], rng: () => number = Math.random, floor = 1): RadioMap {
  const safeFloor = Math.max(1, Math.min(MAX_FLOOR, floor));
  let layout: { freqIdx: number; lane: 0 | 1 | 2; col: number; type: NodeType; sig: number }[];
  let edges: [number, number][];

  if (safeFloor === MAX_FLOOR) {
    // 第 5 层：终局短冲刺图（8 节点，最少 1 战、最多 2 战，商店 + 休整 + 藏品齐全）
    edges = EDGES_F5.map(e => [...e] as [number, number]);
    layout = [
      { freqIdx: 0, lane: 0, col: 0, type: 'fight', sig: 5 },
      { freqIdx: 1, lane: 2, col: 0, type: 'elite', sig: 6 },
      { freqIdx: 2, lane: 0, col: 1, type: 'ad', sig: 5 },
      { freqIdx: 4, lane: 1, col: 1, type: 'hidden', sig: 3 },
      { freqIdx: 5, lane: 2, col: 1, type: 'request', sig: 5 },
      { freqIdx: 8, lane: 0, col: 2, type: 'elite', sig: 7 },
      { freqIdx: 9, lane: 2, col: 2, type: 'prize', sig: 6 },
      { freqIdx: 10, lane: 1, col: 3, type: 'tower', sig: 8 },
    ];
  } else {
    edges = EDGES_STD.map(e => [...e] as [number, number]);
    // 避战路线概率按层数逐步收紧：1F 必定 1 战避战，2F 60%，3F 35%，4F 必定至少 2 战
    const targetMin = safeFloor === 1 ? 1
      : safeFloor === 2 ? (rng() < 0.60 ? 1 : 2)
        : safeFloor === 3 ? (rng() < 0.35 ? 1 : 2)
          : 2;

    const types: NodeType[] = new Array(11).fill('fight');
    types[10] = 'tower';
    types[0] = 'fight';
    types[1] = safeFloor >= 4 && rng() < 0.35 ? 'elite' : 'fight';

    if (targetMin === 1) {
      const upperSpine = rng() < 0.5;
      const spine = upperSpine ? [2, 5, 8] : [4, 7, 9];
      const offCol1 = upperSpine ? [3, 4] : [2, 3];
      const offCol2 = upperSpine ? [6, 7] : [5, 6];
      const offCol3 = upperSpine ? 9 : 8;

      const spineNonCombat = shuffle<NodeType>(['ad', safeFloor >= 2 && rng() < 0.45 ? 'hidden' : 'letter'], rng);
      types[spine[0]] = spineNonCombat[0];
      types[spine[1]] = spineNonCombat[1];
      types[spine[2]] = 'request'; // Boss 前一列必留点歌台休整

      const c1 = shuffle<NodeType>(['elite', 'fight'], rng);
      types[offCol1[0]] = c1[0];
      types[offCol1[1]] = c1[1];

      const c2 = shuffle<NodeType>(['fight', safeFloor >= 2 && rng() < 0.55 ? 'hidden' : 'letter'], rng);
      types[offCol2[0]] = c2[0];
      types[offCol2[1]] = c2[1];

      types[offCol3] = 'prize';
    } else {
      const c1 = shuffle<NodeType>(['fight', 'fight', 'elite'], rng);
      types[2] = c1[0]; types[3] = c1[1]; types[4] = c1[2];
      const c2 = shuffle<NodeType>(['ad', 'letter', rng() < 0.5 ? 'elite' : 'hidden'], rng);
      types[5] = c2[0]; types[6] = c2[1]; types[7] = c2[2];
      const c3 = shuffle<NodeType>(['request', 'prize'], rng);
      types[8] = c3[0]; types[9] = c3[1];
    }

    const pos: { lane: 0 | 1 | 2; col: number }[] = [
      { lane: 0, col: 0 }, { lane: 1, col: 0 },
      { lane: 0, col: 1 }, { lane: 1, col: 1 }, { lane: 2, col: 1 },
      { lane: 0, col: 2 }, { lane: 1, col: 2 }, { lane: 2, col: 2 },
      { lane: 1, col: 3 }, { lane: 2, col: 3 },
      { lane: 1, col: 4 },
    ];
    layout = pos.map((p, i) => ({
      freqIdx: i,
      lane: p.lane,
      col: p.col,
      type: types[i],
      sig: types[i] === 'tower' ? 8 : types[i] === 'elite' ? 6 : types[i] === 'hidden' ? 2 : types[i] === 'prize' ? 6 : 5,
    }));
  }

  const nodes: MapNode[] = layout.map((cfg, i) => {
    const base: MapNode = {
      id: i,
      freq: FREQS[cfg.freqIdx],
      ch: `CH-${String(i + 1).padStart(2, '0')}`,
      lane: cfg.lane,
      col: cfg.col,
      type: cfg.type,
      sig: cfg.sig,
      previewIds: [],
      done: false,
    };
    if (cfg.type === 'fight' || cfg.type === 'elite' || cfg.type === 'tower') {
      const f = makeFoes(cfg.type, safeFloor, heroId, seen, rng);
      base.foes = f.foes;
      base.previewIds = f.previewIds;
      base.bandHint = f.bandHint;
      base.encounterName = f.encounterName;
      base.encounterDesc = f.encounterDesc;
      base.bossGimmick = f.bossGimmick;
      base.bossDesc = f.bossDesc;
    }
    return base;
  });

  const { minCombats, maxCombats } = analyzeMapCombats(nodes, edges);
  return { floor: safeFloor, nodes, edges, currentId: null, minCombats, maxCombats };
}

/** 当前允许进入的下一跳节点 id 列表。 */
export function reachableNodeIds(map: RadioMap): number[] {
  if (map.currentId === null) {
    return map.nodes.filter(n => n.col < 0.5 && !n.done).map(n => n.id);
  }
  return map.edges
    .filter(([a, b]) => a === map.currentId && !map.nodes[b]?.done)
    .map(([, b]) => b);
}

/** 本层进度比例 0..1 与跨 5 层的深夜时钟（23:00 → 05:00）。 */
export function mapProgress(map: RadioMap): number {
  if (map.currentId === null) return 0;
  const cur = map.nodes[map.currentId];
  if (!cur) return 0;
  const maxCol = Math.max(1, ...map.nodes.map(n => n.col));
  return Math.min(1, Math.max(0, cur.col / maxCol));
}

export function clockForProgress(p: number, floor = 1): string {
  const cfg = FLOOR_CONFIGS[Math.max(0, Math.min(MAX_FLOOR - 1, floor - 1))];
  const totalMin = Math.round(cfg.timeStart + (cfg.timeEnd - cfg.timeStart) * Math.max(0, Math.min(1, p)));
  const h = (23 + Math.floor(totalMin / 60)) % 24;
  const m = totalMin % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function charAvatarUrl(id: string): string {
  if (id.startsWith('mob:')) return `/musou/mobs/${id.slice(4)}.png`;
  return PLAYABLE_BY_ID.has(id) ? `/avatars/${id}.png` : `/avatars/sakiko.png`;
}

/** 以小怪第 1 帧脸部中心（MOBS[kind].face）为锚点生成单帧放大头像；外层容器只需 position:relative + overflow:hidden。 */
export function mobFaceHtml(kind: MobKind, src: string, zoom = MOB_FACE_ZOOM): string {
  const [fx, fy] = MOBS[kind]?.face ?? [0.6, 0.5];
  return `<span class="cm-mob-face" data-mob="${kind}" data-fx="${fx}" data-fy="${fy}" style="--fx:${fx};--fy:${fy};--mob-zoom:${zoom};--mob-frames:${MOB_SHEET_FRAMES};background-image:url('${src}')"></span>`;
}
