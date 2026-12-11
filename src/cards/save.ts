import { PLAYABLE_BY_ID } from '../data/characters.ts';
import { isRecord } from '../save/storage.ts';
import { restoredRadioProgress } from './radioProgress.ts';
import { CardBattle, type FoeSpec } from './battle.ts';
import { MAX_FLOOR, MOBS } from './constants.ts';
import type { CardDef } from './convert.ts';
import type { EventResult } from './events.ts';
import { NODE_LABELS, type MapNode } from './map.ts';
import { RELIC_BY_ID, type RelicId } from './relics.ts';
import { type advanceFloor, foesForNode, MAX_DIFFICULTY, type Run, type ShopState } from './run.ts';

export interface RewardSnapshot {
  level: number;
  exp: number;
  listeners: number;
  hp: number;
  maxHp: number;
}

export interface RewardInfo {
  gainLis: number;
  expGain: number;
  levelsGained: number;
  healed: number;
  maxHpGain: number;
}

export type RelicSource = 'starter' | 'prize' | 'elite' | 'boss' | 'overclock';
export type EventNext = 'map' | 'node' | 'battle';
export type BattleAction = { card: number; target: number } | 'end';
type SavedFoe = Omit<FoeSpec, 'char'> & { charId?: string };
export type BattleStep = { kind: 'battle'; overclock: boolean; seed: number; actions: BattleAction[]; foes: SavedFoe[] };
export type RunStep =
  | { kind: 'map' }
  | { kind: 'rest'; pick?: 'up' | 'clean' }
  | { kind: 'shop'; shop: ShopState; removing?: boolean }
  | { kind: 'event'; id: string; next: EventNext; result?: EventResult }
  | { kind: 'relic'; source: RelicSource; choices: RelicId[] }
  | { kind: 'floor'; advance: ReturnType<typeof advanceFloor> }
  | { kind: 'reward'; before: RewardSnapshot; info: RewardInfo; cards: CardDef[]; overclock: boolean }
  | BattleStep;

type SavedNode = Omit<MapNode, 'foes'> & { foes?: SavedFoe[] };
type SavedRun = Omit<Run, 'hero' | 'map'> & {
  heroId: string;
  map: Omit<Run['map'], 'nodes'> & { nodes: SavedNode[] };
};

export interface RadioSave {
  version: 1;
  unlocked: number;
  difficulty: number;
  collected: RelicId[];
  active: { run: SavedRun; step: RunStep } | null;
}

export { RADIO_SAVE_KEY } from './radioProgress.ts';
const STEP_KINDS = new Set(['map', 'rest', 'shop', 'event', 'relic', 'floor', 'reward', 'battle']);
const tierInRange = (n: number) => Number.isInteger(n) && n >= 1 && n <= MAX_DIFFICULTY;

export function restoreRadioUnlocks(save: RadioSave): void {
  const { unlocked, collected } = restoredRadioProgress();
  save.unlocked = Math.max(save.unlocked, Math.min(unlocked, MAX_DIFFICULTY));
  save.collected = [...new Set([...save.collected, ...collected.filter((id): id is RelicId => RELIC_BY_ID.has(id as RelicId))])];
}

function validFoe(foe: unknown): boolean {
  return isRecord(foe) && Number.isFinite(foe.hp) &&
    (foe.charId === undefined || (typeof foe.charId === 'string' && PLAYABLE_BY_ID.has(foe.charId))) &&
    (foe.mob === undefined || (typeof foe.mob === 'string' && Object.hasOwn(MOBS, foe.mob)));
}

function validNode(node: unknown, index: number): boolean {
  return isRecord(node) && node.id === index && Number.isFinite(node.freq) && Number.isFinite(node.col) &&
    (node.lane === 0 || node.lane === 1 || node.lane === 2) &&
    typeof node.type === 'string' && Object.hasOwn(NODE_LABELS, node.type) &&
    Array.isArray(node.previewIds) && node.previewIds.every(id => typeof id === 'string' &&
      (id.startsWith('mob:') ? Object.hasOwn(MOBS, id.slice(4)) : PLAYABLE_BY_ID.has(id))) &&
    (node.foes === undefined || (Array.isArray(node.foes) && node.foes.every(validFoe)));
}

function validMap(map: SavedRun['map']): boolean {
  if (!Array.isArray(map?.nodes) || !map.nodes.length || !map.nodes.every(validNode) || !Array.isArray(map.edges)) return false;
  const hasNode = (id: number) => Number.isInteger(id) && id >= 0 && id < map.nodes.length;
  return (map.currentId === null || hasNode(map.currentId)) &&
    map.edges.every(edge => Array.isArray(edge) && edge.length === 2 && edge.every(hasNode));
}

function validStep(step: RunStep): boolean {
  if (!STEP_KINDS.has(step?.kind)) return false;
  switch (step.kind) {
    case 'battle': return Number.isSafeInteger(step.seed) && Array.isArray(step.foes) && step.foes.every(validFoe) &&
      Array.isArray(step.actions) && step.actions.every(a => a === 'end' || (a && Number.isSafeInteger(a.card) && Number.isSafeInteger(a.target)));
    case 'shop': return Array.isArray(step.shop?.cards) && Array.isArray(step.shop.relics) && isRecord(step.shop.drink);
    case 'relic': return Array.isArray(step.choices) && step.choices.every(id => RELIC_BY_ID.has(id));
    case 'floor': return isRecord(step.advance) && Number.isInteger(step.advance.floor);
    case 'reward': return isRecord(step.before) && isRecord(step.info) && Array.isArray(step.cards);
    default: return true;
  }
}

function saveFoe({ char, ...foe }: FoeSpec): SavedFoe {
  return { ...foe, charId: char?.id };
}

function loadFoe({ charId, ...foe }: SavedFoe): FoeSpec {
  return { ...foe, char: charId ? PLAYABLE_BY_ID.get(charId) : undefined };
}

export function saveRun({ hero, map, ...run }: Run, step: RunStep): NonNullable<RadioSave['active']> {
  return {
    run: { ...run, heroId: hero.id, map: { ...map, nodes: map.nodes.map(({ foes, ...node }) => ({ ...node, foes: foes?.map(saveFoe) })) } },
    step,
  };
}

export function restoreRun(active: NonNullable<RadioSave['active']>): { run: Run; step: RunStep } {
  const { run: { heroId, map, ...run }, step } = structuredClone(active);
  return {
    run: { ...run, hero: PLAYABLE_BY_ID.get(heroId)!, map: { ...map, nodes: map.nodes.map(({ foes, ...node }) => ({ ...node, foes: foes?.map(loadFoe) })) } },
    step,
  };
}

export function parseRadioSave(raw: string | null): RadioSave {
  const blank: RadioSave = { version: 1, unlocked: 1, difficulty: 1, collected: [], active: null };
  try {
    const save = JSON.parse(raw ?? 'null') as RadioSave | null;
    if (save?.version !== 1) return blank;
    if (tierInRange(save.unlocked)) blank.unlocked = save.unlocked;
    if (tierInRange(save.difficulty) && save.difficulty <= blank.unlocked) blank.difficulty = save.difficulty;
    if (Array.isArray(save.collected)) blank.collected = [...new Set(save.collected.filter(id => RELIC_BY_ID.has(id)))];
    const active = save.active;
    const run = active?.run;
    if (run && PLAYABLE_BY_ID.has(run.heroId) && tierInRange(run.difficulty) &&
        Number.isInteger(run.floor) && run.floor >= 1 && run.floor <= MAX_FLOOR &&
        validMap(run.map) && Array.isArray(run.deck) && run.deck.every(isRecord) &&
        Array.isArray(run.relics) && run.relics.every(id => RELIC_BY_ID.has(id)) && isRecord(run.lCard) &&
        validStep(active.step)) {
      blank.active = active;
    }
  } catch { /* 无法读取的存档回到新游戏。 */ }
  return blank;
}

export function finishRadioRun(save: RadioSave, run: Run, won: boolean): boolean {
  const unlocked = won && run.difficulty === save.unlocked && save.unlocked < MAX_DIFFICULTY;
  if (unlocked) save.unlocked++;
  save.active = null;
  return unlocked;
}

export function newBattleStep(run: Run, node: MapNode, overclock: boolean): BattleStep {
  return {
    kind: 'battle', overclock, seed: Math.floor(Math.random() * 2 ** 32), actions: [],
    foes: foesForNode(run, node, overclock).map(saveFoe),
  };
}

export function battleFoes(step: BattleStep): FoeSpec[] { return step.foes.map(loadFoe); }

export function restoreBattle(run: Run, node: MapNode, step: BattleStep): CardBattle {
  let seed = step.seed;
  const rng = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const battle = new CardBattle(run.hero, run.hp, run.maxHp, run.deck, run.lCard, battleFoes(step), rng, {
    relics: run.relics, noise: run.noise, elite: node.type === 'elite', overclock: step.overclock,
    bossGimmick: node.bossGimmick, floor: run.floor,
  });
  // 演出由 Director 单独播放，复盘只执行已经落定的卡牌操作。
  for (const action of step.actions) {
    if (action === 'end') battle.endTurn();
    else battle.play(action.card, action.target);
  }
  return battle;
}
