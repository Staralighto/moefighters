import { registerCloudSection } from '../save/registry.ts';
import { count, isRecord, onOtherTab, readJson, writeJson } from '../save/storage.ts';

export const RADIO_SAVE_KEY = 'mf-midnight-radio';
const RESTORED_KEY = 'mf.radio.restored';
const RELIC_ID = /^[a-z][a-z0-9-]{0,47}$/;
interface RadioProgress { unlocked: number; collected: string[] }

function parse(raw: unknown): RadioProgress | null {
  if (!isRecord(raw)) return null;
  return {
    unlocked: Math.max(1, count(raw.unlocked)),
    collected: Array.isArray(raw.collected)
      ? [...new Set(raw.collected.filter((id): id is string => typeof id === 'string' && RELIC_ID.test(id)))].sort()
      : [],
  };
}

function merge(a: RadioProgress, b: RadioProgress): RadioProgress {
  return { unlocked: Math.max(a.unlocked, b.unlocked), collected: [...new Set([...a.collected, ...b.collected])].sort() };
}

const listeners = new Set<() => void>();
export function onRadioRestore(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notifyRestore(): void { for (const fn of listeners) fn(); }
onOtherTab(RESTORED_KEY, notifyRestore);

export function restoredRadioProgress(): RadioProgress {
  return parse(readJson(RESTORED_KEY)) ?? { unlocked: 1, collected: [] };
}

registerCloudSection<RadioProgress>({
  id: 'radio',
  version: 1,
  read: () => {
    const restored = restoredRadioProgress();
    const raw = readJson(RADIO_SAVE_KEY);
    const local = isRecord(raw) && raw.version === 1 ? parse(raw) : null;
    return local ? merge(local, restored) : restored;
  },
  parse,
  merge,
  write: value => {
    // 和活动单局用不同的键，云端恢复与正在玩的检查点可以独立写入。
    if (!writeJson(RESTORED_KEY, value)) return false;
    notifyRestore();
    return true;
  },
  dump: value => value.unlocked > 1 || value.collected.length ? value : undefined,
});
