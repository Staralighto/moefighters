/* 星之碎片。轻量激励货币：每局都有一点，任务给大头，基本随便玩玩就能买下大部分东西。
   不防篡改。shards 是余额，earned 是累计获得（只增不减，给以后的成就和导入合并用）。 */

import type { MatchReport } from '../game/report.ts';
import { registerSection } from './registry.ts';
import { askPersist, count, isRecord, onOtherTab, readJson, walletReplica, writeProgressJson } from './storage.ts';

const KEY = 'mf.wallet';
export interface Wallet { shards: number; earned: number }
type LegacyWallet = Wallet & { updated: number };
type Counter = [earned: number, spent: number];
interface SavedWallet {
  format: 2;
  base?: LegacyWallet;
  devices: Record<string, Counter>;
  rewards: Record<string, number>;
  purchases: Record<string, number>;
}

const counter = (value: unknown): number => count(value, 0, Number.MAX_SAFE_INTEGER);

function parse(raw: unknown): SavedWallet {
  const r = isRecord(raw) ? raw : {};
  const saved: SavedWallet = { format: 2, devices: {}, rewards: {}, purchases: {} };
  const base = r.format === 2 ? r.base : r;
  if (isRecord(base)) {
    const shards = counter(base.shards);
    const earned = Math.max(shards, counter(base.earned));
    if (earned) saved.base = { shards, earned, updated: counter(base.updated) };
  }
  if (r.format === 2 && isRecord(r.devices)) for (const [id, v] of Object.entries(r.devices)) {
    if (/^[a-f0-9]{32}$/.test(id) && Array.isArray(v) && v.length === 2) saved.devices[id] = [counter(v[0]), counter(v[1])];
  }
  if (r.format === 2 && isRecord(r.rewards)) for (const [id, value] of Object.entries(r.rewards)) {
    if (/^(task|story):[\w:-]{1,80}$/.test(id) && counter(value)) saved.rewards[id] = counter(value);
  }
  if (r.format === 2 && isRecord(r.purchases)) for (const [id, value] of Object.entries(r.purchases)) {
    if (/^[a-z]+:[\w-]{1,48}$/.test(id) && counter(value)) saved.purchases[id] = counter(value);
  }
  return saved;
}

let cache = parse(readJson(KEY));
const listeners = new Set<(w: Wallet, delta: number) => void>();
onOtherTab(KEY, () => {
  const before = shards();
  cache = parse(readJson(KEY));
  const next = wallet();
  for (const fn of listeners) fn(next, next.shards - before);
});

function totals(saved: SavedWallet): Wallet {
  let shards = saved.base?.shards ?? 0;
  let earned = saved.base?.earned ?? 0;
  for (const [income, spend] of Object.values(saved.devices)) { shards += income - spend; earned += income; }
  for (const reward of Object.values(saved.rewards)) { shards += reward; earned += reward; }
  for (const cost of Object.values(saved.purchases)) shards -= cost;
  return { shards: Math.max(0, shards), earned };
}

export function wallet(): Wallet { return totals(cache); }
export function shards(): number { return wallet().shards; }

/** delta 为本次变化量，供计数器滚动；整页重载后的首次通知不会发生，读 wallet() 即可。 */
export function onWallet(fn: (w: Wallet, delta: number) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function commit(next: SavedWallet): boolean {
  const before = shards();
  if (!writeProgressJson(KEY, next)) return false;
  cache = next;
  askPersist();
  const current = wallet();
  for (const fn of listeners) fn(current, current.shards - before);
  return true;
}

function merge(a: SavedWallet, b: SavedWallet): SavedWallet {
  // 旧格式没有收支来源。仅将其中一份当作共同余额起点，之后的收支按来源合并。
  const candidates = [a.base, b.base].filter((base): base is LegacyWallet => !!base);
  candidates.sort((a, b) => b.earned - a.earned || b.updated - a.updated || b.shards - a.shards);
  const devices = { ...a.devices };
  for (const [id, [income, spent]] of Object.entries(b.devices)) {
    const [localIncome, localSpent] = devices[id] ?? [0, 0];
    devices[id] = [Math.max(localIncome, income), Math.max(localSpent, spent)];
  }
  const rewards = { ...a.rewards };
  for (const [id, amount] of Object.entries(b.rewards)) rewards[id] = Math.max(rewards[id] ?? 0, amount);
  const purchases = { ...a.purchases };
  for (const [id, amount] of Object.entries(b.purchases)) purchases[id] = Math.min(purchases[id] ?? amount, amount);
  return { format: 2, base: candidates[0], devices, rewards, purchases };
}

function change(saved: SavedWallet, income: number, cost: number): boolean {
  try {
    const id = walletReplica();
    const [earned, spent] = saved.devices[id] ?? [0, 0];
    return commit({ ...saved, devices: { ...saved.devices, [id]: [earned + income, spent + cost] } });
  } catch { return false; }
}

export function earn(n: number): boolean {
  return Number.isFinite(n) && n > 0 && change(merge(cache, parse(readJson(KEY))), Math.floor(n), 0);
}

/** 余额不够、或这次没能写入时返回 false，不扣。 */
export function spend(n: number, purchase?: string): boolean {
  const k = counter(n);
  const saved = merge(cache, parse(readJson(KEY)));
  if (purchase && Object.hasOwn(saved.purchases, purchase)) return true;
  if (!Number.isFinite(n) || totals(saved).shards < k) return false;
  if (!purchase || !k) return change(saved, 0, k);
  saved.purchases[purchase] = k;
  return commit(saved);
}

/** 商店单次操作失败时撤回还未同步的扣款。 */
export function refundPurchase(id: string): void {
  const saved = merge(cache, parse(readJson(KEY)));
  delete saved.purchases[id];
  commit(saved);
}

/** 同一任务或剧情目标在不同设备领取时，云端只合并一份奖励。 */
export function earnRewards(rewards: readonly (readonly [string, number])[]): boolean {
  const saved = merge(cache, parse(readJson(KEY)));
  for (const [id, amount] of rewards) saved.rewards[id] = Math.max(saved.rewards[id] ?? 0, amount);
  return commit(saved);
}

/** 一局的碎片：人机胜 5 / 10 / 20（轻松 / 标准 / 大师），败 2；本地双人和联机每局 5；观战不给。 */
export function shardsFor(report: MatchReport, training = false): number {
  if (training) return 0;
  const s = report.seal;
  if (typeof s === 'number') return report.win === true ? [5, 10, 20][s] ?? 5 : report.win === false ? 2 : 0;
  if (s === 'pvp' || s === 'online') return 5;
  return 0;
}

const paid = new WeakSet<object>();
/** 每场比赛只发一次：结算可能被重复调用（联机断线提示等），按 game 对象去重。 */
export function awardMatch(game: object, report: MatchReport | null, training = false): number {
  if (!report || paid.has(game)) return 0;
  paid.add(game);
  const n = shardsFor(report, training);
  earn(n);
  return n;
}

registerSection<SavedWallet>({
  id: 'wallet',
  version: 1,
  read: () => cache,
  parse: raw => isRecord(raw) ? parse(raw) : null,
  merge,
  write: commit,
  cloud: {
    dump: v => totals(v).earned ? v : undefined,
  },
  isEmpty: v => totals(v).earned === 0,
  summary: v => [{ label: '星之碎片', value: totals(v).shards.toLocaleString('en-US') }],
  dump: v => totals(v).earned ? { ...v, ...totals(v) } : undefined,
});
