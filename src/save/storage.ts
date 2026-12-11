/* 本机存储的薄壳：读写都吞异常（无痕模式、配额满、WebView 禁用存储），坏 JSON 当成没有。
   业务模块自己决定默认值，这里只负责「拿得到就给，拿不到给 null」。 */

const PROGRESS_KEYS = new Set([
  'mf.wallet', 'mf.inventory', 'mf.tasks', 'mf.stamps.v2', 'mf.story', 'mf.radio.restored', 'mf-midnight-radio',
  'mf-challenge-run', 'mf-challenge-run-climb', 'mf-challenge-best', 'mf-challenge-best-climb', 'mf.musou.records.v1',
]);

let profile = '';
export function setProgressProfile(id: string): void { profile = id; }
export function progressKey(key: string, scope = profile): string { return scope && PROGRESS_KEYS.has(key) ? `mf.${scope}.${key}` : key; }

export function randomSaveId(): string {
  return [...crypto.getRandomValues(new Uint8Array(16))].map(n => n.toString(16).padStart(2, '0')).join('');
}

export function installationId(): string {
  const key = 'mf.save.installation';
  const current = readJson(key);
  if (typeof current === 'string' && /^[0-9a-f]{32}$/.test(current)) return current;
  const id = randomSaveId();
  if (!writeJson(key, id)) throw new Error('local storage');
  return id;
}

export function walletReplica(): string { return profile || installationId(); }

export function readUnscopedJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw == null ? null : JSON.parse(raw) as unknown;
  } catch { return null; }
}

export function readJson(key: string): unknown { return readUnscopedJson(progressKey(key)); }

export function writeJson(key: string, value: unknown): boolean {
  try { localStorage.setItem(progressKey(key), JSON.stringify(value)); return true; } catch { return false; }
}

const saveListeners = new Set<() => void>();
export function onSaveChange(fn: () => void): void { saveListeners.add(fn); }
export function notifySaveChange(): void { for (const fn of saveListeners) fn(); }

export function writeProgressJson(key: string, value: unknown): boolean {
  if (!writeJson(key, value)) return false;
  notifySaveChange();
  return true;
}

/** 别的标签页写了这个键（或清空了存储）时回调。各模块缓存着存档，不重读的话两个标签页会互相覆盖：
 *  这边买了东西扣了碎片，那边打完一局拿旧余额加 5 写回去，扣款就没了。本页自己的写入不会触发。 */
export function onOtherTab(key: string, fn: () => void): void {
  globalThis.addEventListener?.('storage', (e: StorageEvent) => { if (e.key === progressKey(key) || e.key === null) fn(); });
}

export const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** 非负整数；不合法给 fallback。存档里的计数一律走这个。 */
export function count(v: unknown, fallback = 0, max = 1e9): number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(max, Math.floor(v)) : fallback;
}

let persistAsked = false;
/** 请浏览器把本站存储标成持久，降低被自动清理的概率。只问一次，失败无所谓。 */
export function askPersist(): void {
  if (persistAsked) return;
  persistAsked = true;
  try { void navigator.storage?.persist?.().catch(() => {}); } catch { /* 不支持 */ }
}
