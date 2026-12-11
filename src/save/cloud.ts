import '../cards/radioProgress.ts';
import { inToyHost } from '../ui/toySdk.ts';
import { CloudAccountError, CloudCapacityError, CloudFormatError, cloudLinks, toyCloud, type CloudItems, type CloudLink, type CloudSession } from './cloudSession.ts';
import { recoverClaimedGuestProgress } from './guestSave.ts';
import { cloudSnapshot, mergeCloudSnapshots, planCloudMerge } from './registry.ts';
import { isRecord, onSaveChange, randomSaveId } from './storage.ts';

const LEGACY_INDEX = 'mf_save';
const MAX_KEYS = 128;
const MAX_VALUE_BYTES = 1024;
const DEBOUNCE_MS = 2500;
const GENERATION = /^mf3_([a-f0-9]{32})_[a-f0-9]{32}_[1-9]\d{0,2}$/;
const PART = /^(mf3_([a-f0-9]{32})_[a-f0-9]{32}_([1-9]\d{0,2}))_(0|[1-9]\d{0,2})$/;

function checksum(payload: string): number {
  let hash = 2166136261;
  for (let i = 0; i < payload.length; i++) hash = Math.imul(hash ^ payload.charCodeAt(i), 16777619);
  return hash >>> 0;
}

function serialize(sections: Record<string, unknown>): string {
  return JSON.stringify(sections, (_key, value: unknown) => isRecord(value)
    ? Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]]))
    : value);
}

function encode(link: CloudLink, payload: string, occupied: number): CloudItems {
  const n = Math.ceil(payload.length / MAX_VALUE_BYTES);
  if (occupied + n > MAX_KEYS) throw new CloudCapacityError();
  const generation = `mf3_${link.scope}_${randomSaveId()}_${n}`;
  const items: CloudItems = {};
  for (let i = 0; i < n; i++) items[`${generation}_${i}`] = payload.slice(i * MAX_VALUE_BYTES, (i + 1) * MAX_VALUE_BYTES);
  return items;
}

function read(items: CloudItems, name: string, version: number): string | null {
  if (!Object.hasOwn(items, name)) {
    if (Object.keys(items).some(key => key.startsWith(`${name}_`))) throw new CloudFormatError();
    return null;
  }
  const index: unknown = JSON.parse(items[name]);
  if (!isRecord(index) || index.v !== version || typeof index.n !== 'number'
    || !Number.isInteger(index.n) || index.n < 1 || index.n >= MAX_KEYS) throw new CloudFormatError();
  let payload = '';
  for (let i = 0; i < index.n; i++) {
    const chunk = items[`${name}_${i}`];
    if (!chunk || chunk.length > MAX_VALUE_BYTES || /[^\x20-\x7e]/.test(chunk)) throw new CloudFormatError();
    payload += chunk;
  }
  if (checksum(payload) !== index.hash) throw new CloudFormatError();
  return payload;
}

const slot = ({ scope }: CloudLink): string => `mf2_${scope}`;
const bytes = (text: string): Uint8Array<ArrayBuffer> => Uint8Array.from(text, ch => ch.charCodeAt(0));
const keyOf = (link: CloudLink): Promise<CryptoKey> => crypto.subtle.importKey('raw',
  Uint8Array.from(link.secret.match(/../g)!, pair => parseInt(pair, 16)), 'AES-GCM', false, ['encrypt', 'decrypt']);

// 即使登录态在 SDK 的读写之间变化，另一账号也读不到误投的分块。
async function encrypt(link: CloudLink, payload: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await keyOf(link);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(payload)));
  let binary = '';
  for (const byte of iv) binary += String.fromCharCode(byte);
  for (const byte of cipher) binary += String.fromCharCode(byte);
  return btoa(binary);
}

async function decrypt(link: CloudLink, encoded: string): Promise<string> {
  const raw = bytes(atob(encoded));
  const key = await keyOf(link);
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.subarray(0, 12) }, key, raw.subarray(12));
  return new TextDecoder('utf-8', { fatal: true }).decode(plain);
}

function parse(source: string): Record<string, unknown> {
  const value: unknown = JSON.parse(source);
  if (!isRecord(value)) throw new CloudFormatError();
  return value;
}

interface Generation { name: string; link: CloudLink; n: number; keys: string[] }

function generations(items: CloudItems, links: CloudLink[]): Generation[] {
  const owners = new Map(links.map(link => [link.scope, link]));
  const groups = new Map<string, Generation>();
  for (const key of Object.keys(items)) {
    const parts = PART.exec(key);
    if (!parts) continue;
    const [, name, scope, count, offset] = parts;
    const link = owners.get(scope), n = Number(count);
    if (!link || n > MAX_KEYS || Number(offset) >= n) continue;
    const group = groups.get(name);
    if (group) group.keys.push(key);
    else groups.set(name, { name, link, n, keys: [key] });
  }
  return [...groups.values()];
}

async function readGeneration(items: CloudItems, group: Generation) {
  let data = '';
  for (let i = 0; i < group.n; i++) {
    const chunk = items[`${group.name}_${i}`];
    if (!chunk || chunk.length > MAX_VALUE_BYTES) throw new CloudFormatError();
    data += chunk;
  }
  const { sections, covers } = parse(await decrypt(group.link, data));
  if (!isRecord(sections) || !Array.isArray(covers)
    || !covers.every((name: unknown) => typeof name === 'string' && GENERATION.test(name))) throw new CloudFormatError();
  return { sections, covers: covers as string[] };
}

async function readSnapshots(items: CloudItems, link: CloudLink) {
  if (!isRecord(items) || items[link.name] !== link.secret) throw new CloudAccountError();
  try {
    const legacy = read(items, LEGACY_INDEX, 1);
    const links = cloudLinks(items);
    const old = await Promise.all(links.map(async device => {
      const encoded = read(items, slot(device), 2);
      return encoded ? parse(await decrypt(device, encoded)) : {};
    }));
    const groups = generations(items, links);
    const complete = groups.filter(group => group.keys.length === group.n);
    const decoded = await Promise.all(complete.map(async group => ({
      group, value: await readGeneration(items, group).catch(() => null),
    })));
    const covered = new Set(decoded.flatMap(({ value }) => value?.covers ?? []));
    const active = decoded.filter(({ group }) => !covered.has(group.name));
    if (active.some(({ value }) => !value)) throw new CloudFormatError();
    const merged = mergeCloudSnapshots([...(legacy ? [parse(legacy)] : []), ...old, ...active.map(({ value }) => value!.sections)]);
    if (!merged) throw new CloudFormatError();
    return { merged, active: active.map(({ group }) => group), retired: groups.filter(group => covered.has(group.name)) };
  } catch { throw new CloudFormatError(); }
}

export async function syncCloud(session: CloudSession, onRestore?: () => void): Promise<{ restored: boolean; payload: string }> {
  const { store, link } = session;
  const existing = await store.getCloudStorage();
  const { merged, active, retired } = await readSnapshots(existing, link);
  const apply = planCloudMerge(merged);
  if (!apply) throw new CloudFormatError();
  const restoredCloud = apply();
  const restored = recoverClaimedGuestProgress(session.profile) || restoredCloud;
  if (restored) onRestore?.();
  const sections = cloudSnapshot();
  const payload = serialize(sections);
  const retiredKeys = retired.flatMap(group => group.keys);
  if (retiredKeys.length) await store.removeCloudStorage(retiredKeys);
  if (payload !== serialize(merged) || active.length > 1) {
    // 每代的键永不覆写。只有确认新代完整后才回收它已包含的旧代，漏删的分块下次可继续回收。
    const covers = [...active, ...retired].map(group => group.name);
    const encoded = await encrypt(link, JSON.stringify({ sections, covers }));
    const update = encode(link, encoded, Object.keys(existing).length - retiredKeys.length);
    await store.setCloudStorage(update);
    const saved = await store.getCloudStorage([link.name, ...Object.keys(update)]);
    if (saved[link.name] !== link.secret) throw new CloudAccountError();
    if (Object.entries(update).some(([key, value]) => saved[key] !== value)) throw new Error('cloud write changed');
    const coveredKeys = active.flatMap(group => group.keys);
    if (coveredKeys.length) await store.removeCloudStorage(coveredKeys);
  }
  return { restored, payload };
}

export function startToyCloud(message: (text: string) => void, onRestore: () => void): void {
  if (!toyCloud) {
    if (inToyHost()) message('进度暂存在本机，连接 B 站后重开游戏可导入');
    return;
  }
  const session = toyCloud;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running = false;
  let dirty = true;
  let stopped = false;
  let retry = 0;
  let limited = false;
  let synced: string | undefined;
  let lastError = '';

  function schedule(delay: number): void {
    if (stopped || timer || running || !dirty) return;
    timer = setTimeout(() => { timer = undefined; void flush(); }, delay);
  }

  function report(text: string): void {
    if (text !== lastError) message(text);
    lastError = text;
  }

  async function flush(pull = false): Promise<void> {
    if (stopped || running || (!pull && !dirty)) return;
    clearTimeout(timer);
    timer = undefined;
    dirty = false;
    if (!pull && !retry && synced === serialize(cloudSnapshot())) return;
    running = true;
    try {
      const sync = () => syncCloud(session, () => {
        onRestore();
        message('已从云存档恢复进度');
      });
      const result = await (globalThis.navigator?.locks ? navigator.locks.request(`mf-save-${session.profile}`, sync) : sync());
      synced = result.payload;
      retry = 0;
      limited = false;
      lastError = '';
    } catch (error) {
      const type = isRecord(error) ? error.type : undefined;
      stopped = error instanceof CloudAccountError || error instanceof CloudFormatError || type === 'not_logged_in' || type === 'unsupported';
      if (error instanceof CloudAccountError || type === 'not_logged_in') report('登录账号已变化，重新打开游戏后可同步当前账号进度');
      else if (error instanceof CloudFormatError) report('无法读取云存档，已保留原档。请尝试更新游戏');
      else if (error instanceof CloudCapacityError) report('云存档空间不足，进度已保存在本机');
      else if (type !== 'unsupported') {
        dirty = true;
        retry = Math.min(7, retry + 1);
        limited = type === 'http_error' && isRecord(error) && error.code === 307044;
        report(limited ? '云存档请求频繁，稍后自动重试' : '云存档暂时不可用，进度仍保存在本机');
      }
    } finally {
      running = false;
      schedule(retry ? (2 ** retry + Math.random()) * DEBOUNCE_MS : DEBOUNCE_MS);
    }
  }

  onSaveChange(() => { dirty = true; schedule(DEBOUNCE_MS); });
  globalThis.addEventListener('online', () => { if (retry && !limited) void flush(); });
  document.addEventListener('visibilitychange', () => {
    if (!retry) void flush(document.visibilityState === 'visible');
  });
  void flush();
}
