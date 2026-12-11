import { inToyHost, loadToySdk, type ToySdk } from '../ui/toySdk.ts';
import { installationId, isRecord, randomSaveId, readJson, setProgressProfile, writeJson } from './storage.ts';

type CloudStore = Required<Pick<ToySdk, 'getCloudStorage' | 'setCloudStorage' | 'removeCloudStorage'>>;
export type CloudItems = Record<string, string>;
export interface CloudLink { name: string; scope: string; secret: string }
export interface CloudSession { store: CloudStore; link: CloudLink; profile: string }
const LINK = /^mf_link_([a-f0-9]{32})_([a-f0-9]{32})$/;
const SECRET = /^[a-f0-9]{32}$/;

export class CloudAccountError extends Error {}
export class CloudFormatError extends Error {}
export class CloudCapacityError extends Error {}

export function cloudLinks(items: CloudItems): CloudLink[] {
  if (!isRecord(items) || Object.values(items).some(v => typeof v !== 'string')) throw new CloudFormatError();
  return Object.keys(items).sort().flatMap(name => {
    const ids = LINK.exec(name);
    if (!ids) return [];
    if (!SECRET.test(items[name])) throw new CloudFormatError();
    return [{ name, scope: ids[2], secret: items[name] }];
  });
}

export async function connectCloud(store: CloudStore, device = installationId()): Promise<CloudSession> {
  const prefix = `mf_link_${device}_`;
  const items = await store.getCloudStorage();
  const anchors = cloudLinks(items);
  const own = anchors.find(link => link.name.startsWith(prefix));
  if (own) return { store, link: own, profile: own.scope };
  // 已有账号的设备共用云端绑定，各自在本机保留独立档和收支来源。
  for (const link of anchors) {
    const saved = readJson(`mf.save.profile.${link.scope}`) ?? readJson(`mf.save.readonly.${link.scope}`);
    if (typeof saved === 'string' && SECRET.test(saved)) return { store, link, profile: saved };
  }
  if (anchors.length) {
    const link = anchors[0];
    const profile = randomSaveId();
    if (!writeJson(`mf.save.profile.${link.scope}`, profile)) throw new Error('local storage');
    return { store, link, profile };
  }
  if (Object.keys(items).length >= 128) throw new CloudCapacityError();
  const scope = randomSaveId();
  const link = { name: `${prefix}${scope}`, scope, secret: randomSaveId() };
  await store.setCloudStorage({ [link.name]: link.secret });
  if ((await store.getCloudStorage([link.name]))[link.name] !== link.secret) throw new CloudAccountError();
  return { store, link, profile: scope };
}

async function connectToy(): Promise<CloudSession | null> {
  const sdk = await loadToySdk();
  if (!sdk?.getCloudStorage || !sdk.setCloudStorage || !sdk.removeCloudStorage) return null;
  if (sdk.isSupport) {
    const caps = await Promise.all(['getCloudStorage', 'setCloudStorage', 'removeCloudStorage'].map(ability => sdk.isSupport!(ability)));
    if (caps.some(ok => !ok)) return null;
  }
  const store = {
    getCloudStorage: sdk.getCloudStorage.bind(sdk), setCloudStorage: sdk.setCloudStorage.bind(sdk),
    removeCloudStorage: sdk.removeCloudStorage.bind(sdk),
  };
  return globalThis.navigator?.locks ? navigator.locks.request('mf-save-link', () => connectCloud(store)) : connectCloud(store);
}

export const GUEST_KEY = 'mf.save.guest';
export function guestProfile(): string {
  const scope = readJson(GUEST_KEY);
  return typeof scope === 'string' && SECRET.test(scope) ? scope : '';
}

export let toyCloud: CloudSession | null = null;
export async function prepareToyCloud(): Promise<void> {
  if (!inToyHost()) return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const deadline = new Promise<null>(resolve => { timer = setTimeout(() => resolve(null), 2500); });
    toyCloud = await Promise.race([connectToy(), deadline]);
  } catch { /* The guest profile remains available when the SDK cannot establish the account. */ }
  finally { clearTimeout(timer); }
  setProgressProfile(toyCloud?.profile ?? guestProfile());
}
