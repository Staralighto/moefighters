/* Bilibili Toy SDK 统一加载与关注作者验证（SDK 能力见 Toy JS SDK 能力清单）。
   - 查询：toy.getAuthorRelation() 不接收参数，查当前登录用户与当前 Toy 作者的关系，不弹用户数据确认框。
   - 本人验证：toy.getUserProfile() + toy.getAuthorProfile()，必须在用户点击手势内同步发起（首次会弹平台确认框）。
   - 跳转：toy.navigate({ type: 'space', id: AUTHOR_MID })，必须在用户点击手势内同步调用（所以进入页后提前预载 SDK）。
   - 开发环境模拟：仅 import.meta.env.DEV 下支持 7 种环境（?skinenv= / window.__mf.skins.env() / 页面内 DEV 调试条）。 */

export const AUTHOR_MID = '35556245';
export const AUTHOR_NAME = '织萌';

const SDK_URL = 'https://s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js';

export interface AuthorRelationResp {
  status?: string;
  data?: {
    isFollowing?: boolean;
    isSelf?: boolean;
    isAuthor?: boolean;
    isOwner?: boolean;
    hasFanMedal?: boolean;
  };
}

export interface AuthorProfileResp {
  status?: string;
  data?: { nickname?: string };
}

export interface ToySdk {
  isSupport?(ability: string): Promise<boolean>;
  getCloudStorage?(keys?: string[]): Promise<Record<string, string>>;
  setCloudStorage?(items: Record<string, string>): Promise<void>;
  removeCloudStorage?(keys: string[]): Promise<void>;
  getAuthorRelation?(): Promise<AuthorRelationResp>;
  getAuthorProfile?(): Promise<AuthorProfileResp>;
  getUserProfile?(): Promise<{ nickname?: string; avatar?: string; toyOpenId?: string }>;
  navigate?(req: { type: string; id: string; extra?: Record<string, string> }): Promise<void>;
}

/** 领取环境：toy（B 站 App / PC Web Toy 可验证）、ext（手机外部浏览器不支持）、web（独立网页 / 本地）。 */
export type ClaimEnv = 'toy' | 'ext' | 'web';
export type FollowResult = 'following' | 'not' | 'guest' | 'error' | 'ext';
export type AuthorSelfResult = 'author' | 'not_author' | 'denied' | 'guest' | 'ext' | 'error';

/** 开发模拟的 7 种环境状态，仅 npm run dev 下生效。 */
export type SimEnv = 'follow' | 'not' | 'author' | 'guest' | 'err' | 'ext' | 'web';
export const SIM_ENVS: readonly SimEnv[] = ['follow', 'not', 'author', 'guest', 'err', 'ext', 'web'];
export const SIM_LABEL: Record<SimEnv, string> = {
  follow: 'Toy · 已关注',
  not: 'Toy · 未关注',
  author: 'Toy · 作者本人',
  guest: 'Toy · 未登录',
  err: 'Toy · 接口异常',
  ext: '手机外部浏览器',
  web: '独立网页 / 本地',
};

const DEV = typeof import.meta.env !== 'undefined' && import.meta.env.DEV;
const SIM_KEY = 'mf.dev.skinEnv';
let sim: SimEnv | null = null;
if (DEV && typeof location !== 'undefined') {
  const q = new URLSearchParams(location.search).get('skinenv') as SimEnv | null;
  let saved: string | null = null;
  try { saved = sessionStorage.getItem(SIM_KEY); } catch { /* 无痕模式 */ }
  const v = (q ?? saved) as SimEnv | null;
  if (v && SIM_ENVS.includes(v)) sim = v;
}

/** Toy 实际运行在 bilibilitoy.com iframe 内，外壳页是 bilibili.com；两个域名均视为 Toy 宿主。 */
export function isToyHost(host: string): boolean {
  return /(^|\.)(bilibili|bilibilitoy)\.com$/i.test(host);
}

/** 是否处在 Bilibili Toy 环境（pack-toy.py 注入的 meta 或 bilibili/bilibilitoy 域名）。 */
export function inToyHost(): boolean {
  if (typeof document !== 'undefined' && document.querySelector('meta[name="mf-toy"]')) return true;
  if (typeof location !== 'undefined' && isToyHost(location.hostname)) return true;
  return false;
}

let scriptLoad: Promise<void> | null = null;

/** 注入一次 toy-sdk.js（swipeBack 与关注领取共用，避免重复插入 script 标签）。
    注意：B 站 App WebView 可能自带 window.biliBridge 但没有 window.toy，所以这里只看 window.toy 是否已就绪。 */
export function ensureToyScript(): Promise<void> {
  const g = globalThis as unknown as { toy?: ToySdk };
  if (g.toy) return Promise.resolve();
  if (typeof document === 'undefined') return Promise.resolve();
  if (scriptLoad) return scriptLoad;
  scriptLoad = new Promise<void>(resolve => {
    const finish = () => {
      if (!g.toy) scriptLoad = null;
      resolve();
    };
    const existing = document.querySelector<HTMLScriptElement>('script[src*="toy-sdk.js"]');
    if (existing) {
      const t = setTimeout(finish, 8000);
      existing.addEventListener('load', () => { clearTimeout(t); finish(); }, { once: true });
      existing.addEventListener('error', () => { clearTimeout(t); finish(); }, { once: true });
      return;
    }
    const s = document.createElement('script');
    s.src = SDK_URL;
    s.async = true;
    const t = setTimeout(finish, 8000);
    s.onload = s.onerror = () => { clearTimeout(t); finish(); };
    document.head.appendChild(s);
  });
  return scriptLoad;
}

/** 获取全局 window.toy；仅在 Toy 宿主下按需加载脚本。 */
export async function loadToySdk(): Promise<ToySdk | null> {
  const g = globalThis as unknown as { toy?: ToySdk };
  if (g.toy) return g.toy;
  if (!inToyHost()) return null;
  await ensureToyScript();
  return g.toy ?? null;
}

/* ---------- 环境探测与订阅 ---------- */

let client: ToySdk | null = null;
let env: ClaimEnv | null = null;
let probing: Promise<ClaimEnv> | null = null;
const watchers = new Set<(e: ClaimEnv) => void>();

function emitEnv(e: ClaimEnv, force = false): void {
  const changed = env !== e;
  env = e;
  if (changed || force) for (const fn of watchers) fn(e);
}

const simToEnv = (s: SimEnv): ClaimEnv => (s === 'ext' ? 'ext' : s === 'web' ? 'web' : 'toy');

export const simEnv = (): SimEnv | null => (DEV ? sim : null);

/** 开发态切换模拟环境（null = 恢复真实环境）。 */
export function setSimEnv(v: SimEnv | null): void {
  if (!DEV) return;
  sim = v;
  try {
    if (v) sessionStorage.setItem(SIM_KEY, v);
    else sessionStorage.removeItem(SIM_KEY);
  } catch { /* 本次有效 */ }
  resetClaimEnv();
  const next = v ? simToEnv(v) : (inToyHost() ? 'toy' : 'web');
  emitEnv(next, true);
  void probeClaimEnv();
}

export function resetClaimEnv(): void {
  env = null;
  probing = null;
  client = null;
}

/** 同步返回当前已知环境（未探测完时按宿主先给保守初值，避免 Toy 首帧灰闪）。 */
export function claimEnv(): ClaimEnv {
  if (DEV && sim) return simToEnv(sim);
  if (env !== null) return env;
  return inToyHost() ? 'toy' : 'web';
}

export function onClaimEnv(fn: (e: ClaimEnv) => void): () => void {
  watchers.add(fn);
  return () => watchers.delete(fn);
}

/** 探测领取环境并提前拿到 window.toy，确保点击「去关注」时能同步调用 navigate。 */
export function probeClaimEnv(): Promise<ClaimEnv> {
  if (probing) return probing;
  probing = (async (): Promise<ClaimEnv> => {
    if (DEV && sim) {
      const e = simToEnv(sim);
      emitEnv(e);
      return e;
    }
    if (!inToyHost()) {
      emitEnv('web');
      return 'web';
    }
    try { client = await loadToySdk(); } catch { client = null; }
    let ok = true;
    if (client?.isSupport) {
      try { ok = await client.isSupport('getAuthorRelation'); } catch { ok = true; }
    }
    const e: ClaimEnv = ok ? 'toy' : 'ext';
    emitEnv(e);
    return e;
  })();
  return probing;
}

/* ---------- 纯解析函数（供 selfcheck 行为验证） ---------- */

const errType = (e: unknown): string => ((e ?? {}) as { type?: string }).type ?? '';

export function parseFollowResp(r: AuthorRelationResp | null | undefined): FollowResult {
  if (r?.status === 'self') return 'following';
  if (r?.status === 'ok') {
    const d = r.data;
    return d?.isFollowing === true || d?.isSelf === true || d?.isAuthor === true || d?.isOwner === true
      ? 'following'
      : 'not';
  }
  if (r?.status === 'unauthorized') return 'guest';
  if (r?.status === 'unsupported') return 'ext';
  return 'error';
}

export function parseFollowError(e: unknown): FollowResult {
  const t = errType(e);
  if (t === 'not_logged_in') return 'guest';
  if (t === 'unsupported') return 'ext';
  return 'error';
}

export function parseAuthorSelfResp(
  user: { nickname?: string } | null | undefined,
  author: AuthorProfileResp | null | undefined,
): AuthorSelfResult {
  if (author?.status === 'unauthorized') return 'guest';
  if (author?.status === 'unsupported') return 'ext';
  if (author?.status !== 'ok') return 'error';
  const aName = typeof author.data?.nickname === 'string' ? author.data.nickname.trim() : '';
  const uName = typeof user?.nickname === 'string' ? user.nickname.trim() : '';
  if (!aName || !uName) return 'error';
  return aName === uName ? 'author' : 'not_author';
}

/* ---------- 实时查询与跳转 ---------- */

const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

/** 查当前用户是否关注了本 Toy 作者（未关注时顺手核对是否作者本人，作者在 B 站无法关注自己）；任何异常都不放行。 */
export async function checkFollow(): Promise<FollowResult> {
  if (DEV && sim) {
    await wait(450);
    return sim === 'follow' || sim === 'author' ? 'following'
      : sim === 'not' ? 'not'
      : sim === 'guest' ? 'guest'
      : sim === 'ext' ? 'ext'
      : 'error';
  }
  if ((await probeClaimEnv()) !== 'toy') return env === 'ext' ? 'ext' : 'error';
  if (!client) { try { client = await loadToySdk(); } catch { client = null; } }
  if (!client?.getAuthorRelation) return 'error';
  let res: FollowResult;
  try {
    res = parseFollowResp(await client.getAuthorRelation());
  } catch (e) {
    res = parseFollowError(e);
  }
  if (res === 'ext') { emitEnv('ext'); return 'ext'; }
  if (res !== 'not') return res;
  // 已关注玩家上面已直接放行；未关注时再核对一次是否作者本人（拒授权或异常仍按未关注回落）。
  const self = await checkAuthorSelf();
  if (self === 'author') return 'following';
  if (self === 'guest') return 'guest';
  if (self === 'ext') return 'ext';
  return 'not';
}

/** 验证当前登录用户是否为作者本人（作者在 B 站无法关注自己）。
    必须在用户点击处理函数里同步调用，保留手势以触发平台资料确认弹窗。 */
export async function checkAuthorSelf(): Promise<AuthorSelfResult> {
  if (DEV && sim) {
    await wait(450);
    return sim === 'author' ? 'author'
      : sim === 'guest' ? 'guest'
      : sim === 'ext' ? 'ext'
      : sim === 'err' ? 'error'
      : 'not_author';
  }
  const sdkNow = client ?? (globalThis as unknown as { toy?: ToySdk }).toy ?? null;
  let userP: Promise<{ nickname?: string }> | null = null;
  let authorP: Promise<AuthorProfileResp> | null = null;
  if (sdkNow?.getUserProfile && sdkNow?.getAuthorProfile) {
    try {
      userP = sdkNow.getUserProfile();
      authorP = sdkNow.getAuthorProfile();
    } catch (e) {
      const t = errType(e);
      if (t === 'user_denied') return 'denied';
      if (t === 'not_logged_in') return 'guest';
      if (t === 'unsupported') { emitEnv('ext'); return 'ext'; }
      return 'error';
    }
  }
  if ((await probeClaimEnv()) !== 'toy') {
    void userP?.catch(() => {});
    void authorP?.catch(() => {});
    return env === 'ext' ? 'ext' : 'error';
  }
  if (!client) { try { client = await loadToySdk(); } catch { client = null; } }
  if (!client?.getUserProfile || !client?.getAuthorProfile) return 'error';
  try {
    const [user, author] = await Promise.all([
      userP ?? client.getUserProfile(),
      authorP ?? client.getAuthorProfile(),
    ]);
    const res = parseAuthorSelfResp(user, author);
    if (res === 'ext') emitEnv('ext');
    return res;
  } catch (e) {
    const t = errType(e);
    if (t === 'user_denied') return 'denied';
    if (t === 'not_logged_in') return 'guest';
    if (t === 'unsupported') { emitEnv('ext'); return 'ext'; }
    return 'error';
  }
}

/** 同步跳转到织萌的 B 站主页（必须在点击手势中同步调用）。
    开发模拟在 'not' 态点去关注后会自动翻为 'follow' 并在约 0.9s 后触发 visibilitychange，方便走通完整闭环。 */
export function goFollow(): boolean {
  if (DEV && sim) {
    if (sim === 'not') {
      sim = 'follow';
      try { sessionStorage.setItem(SIM_KEY, sim); } catch { /* 本次有效 */ }
      emitEnv('toy', true);
    }
    setTimeout(() => document.dispatchEvent(new Event('visibilitychange')), 900);
    return true;
  }
  const sdkNow = client ?? (globalThis as unknown as { toy?: ToySdk }).toy ?? null;
  if (!sdkNow?.navigate) return false;
  try {
    void sdkNow.navigate({ type: 'space', id: AUTHOR_MID }).catch(() => {});
    return true;
  } catch {
    return false;
  }
}
