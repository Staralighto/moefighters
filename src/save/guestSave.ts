import { RADIO_SAVE_KEY } from '../cards/radioProgress.ts';
import { importMusouRecords, MUSOU_RECORDS_KEY } from '../musou/records.ts';
import { readBest } from '../ui/challenge.ts';
import { GUEST_KEY, guestProfile, toyCloud } from './cloudSession.ts';
import { mergeCloudSnapshots, planCloudMerge } from './registry.ts';
import { progressKey, randomSaveId, readJson, readUnscopedJson, writeJson } from './storage.ts';

const SOURCE_KEYS = {
  wallet: 'mf.wallet', inventory: 'mf.inventory', stamps: 'mf.stamps.v2', tasks: 'mf.tasks', story: 'mf.story',
  radio: RADIO_SAVE_KEY,
};
const RUN_KEYS = ['mf-challenge-run', 'mf-challenge-run-climb', RADIO_SAVE_KEY];
const CLAIM_PREFIX = 'mf.save.guestOwner.';
const readGuest = (source: string, key: string): unknown => readUnscopedJson(progressKey(key, source));

function collectGuest(source: string) {
  const values: Record<string, unknown> = {};
  for (const [id, key] of Object.entries(SOURCE_KEYS)) {
    const data = readGuest(source, key);
    if (data !== null) values[id] = { v: 1, data };
  }
  const climb = readBest('climb', source), brawl = readBest('brawl', source);
  if (climb || brawl) values.records = { v: 1, data: { climb, brawl } };
  const restoredRadio = readGuest(source, 'mf.radio.restored');
  return mergeCloudSnapshots(restoredRadio ? [values, { radio: { v: 1, data: restoredRadio } }] : [values]);
}

/** 旧游客页可能还在写原来的目录。只在已验证的接收账号中重读这些归档。 */
export function recoverClaimedGuestProgress(owner: string): boolean {
  let keys: string[];
  try {
    keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i) ?? '');
  } catch { return false; }
  const active = guestProfile();
  let restored = false;
  for (const key of keys) {
    if (!key.startsWith(CLAIM_PREFIX) || readJson(key) !== owner) continue;
    const suffix = key.slice(CLAIM_PREFIX.length);
    if (suffix !== 'legacy' && !/^[a-f0-9]{32}$/.test(suffix)) continue;
    const source = suffix === 'legacy' ? '' : suffix;
    if (source === active) continue;
    const values = collectGuest(source);
    const apply = values && planCloudMerge(values);
    if (apply?.()) restored = true;
    if (!importMusouRecords(readGuest(source, MUSOU_RECORDS_KEY))) throw new Error('local write');
  }
  return restored;
}

export function guestSave(): (() => Promise<boolean>) | null {
  const session = toyCloud;
  if (!session) return null;
  const { store, link } = session;
  const owner = session.profile;
  const source = guestProfile();
  const claim = `${CLAIM_PREFIX}${source || 'legacy'}`;
  const canClaim = () => guestProfile() === source && (readJson(claim) ?? owner) === owner;
  if (!canClaim()) return null;
  const read = (key: string) => readGuest(source, key);
  const pending = collectGuest(source);
  if (!pending || (!Object.keys(pending).length && ![MUSOU_RECORDS_KEY, ...RUN_KEYS].some(key => read(key) !== null))) return null;

  const migrate = (): boolean => {
    if (!canClaim()) return false;
    const latest = collectGuest(source);
    const apply = latest && planCloudMerge(latest);
    if (!apply || !writeJson(claim, owner) || !canClaim()) return false;
    try {
      apply();
      if (!importMusouRecords(read(MUSOU_RECORDS_KEY))) return false;
      for (const key of RUN_KEYS) {
        const raw = read(key);
        if (raw !== null && readJson(key) === null && !writeJson(key, raw)) return false;
      }
      // 保留旧暂存用于恢复，下一次离线开页使用新的目录。
      return writeJson(GUEST_KEY, randomSaveId());
    } catch { return false; }
  };
  return async () => {
    try {
      if ((await store.getCloudStorage([link.name]))[link.name] !== link.secret) return false;
      return globalThis.navigator?.locks ? await navigator.locks.request('mf-save-guest', migrate) : migrate();
    } catch { return false; }
  };
}
