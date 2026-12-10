/* 角色皮肤目录与解析工具（纯数据，不碰 DOM / 存档）。
   新增皮肤只需要：
   1. 放入资源（如 public/sprites/<char>/<skin>/common.png、special.png，按需放 frenzy.png 等；可选 /avatars/<skin>.png、立绘入 portraits.gen.ts）；
   2. 在下方 CHAR_SKINS 里加一条记录（id 对应物品 skin:<id>，装备槽位自动为 skin:<char>）；
   3. 跑 npm run assets（若动了 png）、npm run portraits（若加了立绘）和 npm run check。 */

import { portraitOf, type Portrait } from './portraits.ts';
import type { CharacterData, ViewSpec } from './types.ts';

export interface CharSkinView {
  common?: string;
  special?: string;
  frenzy?: string;
  king?: string;
  kingScale?: number;
  world?: string;
  box?: string;
  height?: number;
  lift?: number;
  specialScale?: number;
  worldScale?: number;
  /** 附加道具图（与角色原 extras 合并预载；未写时沿用原角色 extras）。 */
  extras?: string[];
  liteExtras?: boolean;
  /** 一人二役（如奥泽美咲）第二形态的精灵表覆盖。 */
  alt?: {
    common?: string;
    special?: string;
    height?: number;
    lift?: number;
    specialScale?: number;
  };
}

export interface CharSkin {
  /** skin:<id> 中的短名，全站唯一（只用小写字母、数字、-、_，如 'anon-christmas'）。 */
  id: string;
  /** 所属角色 id（src/data/characters.ts）。 */
  char: string;
  /** 商店 / 仓库展示名（如「圣诞演出服」）。 */
  name: string;
  /** 商店售价（星之碎片）；省略则不上架商店，改用 source 写获取途径。 */
  price?: number;
  /** 支持在 B 站 Toy 环境下关注作者免费领取（可与 price 双轨并存）。 */
  followAuthor?: boolean;
  /** 非直售皮肤在仓库里显示的获取途径。 */
  source?: string;
  /** 精灵表覆盖；省略的字段沿用原角色配置。 */
  view: CharSkinView;
  /** 可选自定义头像路径（如 '/avatars/anon-christmas.png'）；未写或加载失败时回退原角色头像。 */
  avatar?: string;
  /** 可选全身立绘 id（src/data/portraits.gen.ts 的键，如 'anon-christmas'）；未写时回退原角色立绘。 */
  portrait?: string;
  /** 可选商店/仓库自定义封面图；未写时优先用立绘，再退回皮肤待机图或头像。 */
  art?: string;
  /** 封面图脸部中心（0..1），用于 artFocus 裁切居中。 */
  focus?: { x: number; y: number };
}

/** 已接入的角色皮肤清单。shop/catalog.ts、render/view.ts 等全部从此清单自动派生。 */
export const CHAR_SKINS: readonly CharSkin[] = [
  {
    id: 'anon-christmas',
    char: 'anon',
    name: '圣诞演出服',
    price: 1000,
    followAuthor: true,
    view: {
      common: '/sprites/anon/christmas/common.png',
      special: '/sprites/anon/christmas/special.png',
      height: 176,
      lift: 5,
    },
    avatar: '/avatars/anon-christmas.png',
    portrait: 'anon-christmas',
  },
  {
    id: 'soyo-christmas',
    char: 'soyo',
    name: '冬日飞雪',
    price: 1000,
    followAuthor: true,
    view: {
      common: '/sprites/soyo/christmas/common.png',
      special: '/sprites/soyo/christmas/special.png',
      frenzy: '/sprites/soyo/christmas/frenzy.png',
      height: 178,
      lift: 5,
      specialScale: .95,
    },
    avatar: '/avatars/soyo-christmas.png',
    portrait: 'soyo-christmas',
  },
];

export const SKIN_BY_ID: ReadonlyMap<string, CharSkin> = new Map(CHAR_SKINS.map(s => [s.id, s]));

export const skinItemId = (skinId: string): string => `skin:${skinId}`;

export function skinIdFromItem(itemId: string | undefined, registry: ReadonlyMap<string, CharSkin> = SKIN_BY_ID): string | undefined {
  if (!itemId || !itemId.startsWith('skin:')) return undefined;
  const id = itemId.slice(5);
  return registry.has(id) ? id : undefined;
}

export function skinsOf(charId: string, list: readonly CharSkin[] = CHAR_SKINS): CharSkin[] {
  return list.filter(s => s.char === charId);
}

/** 校验某个 skinId 是否属于指定角色（联机握手 / 存档清洗用）。 */
export function validSkinFor(charId: string, skinId: unknown, registry: ReadonlyMap<string, CharSkin> = SKIN_BY_ID): string {
  if (typeof skinId !== 'string' || !skinId) return '';
  const skin = registry.get(skinId);
  return skin && skin.char === charId ? skin.id : '';
}

function mergeView(base: ViewSpec, over: CharSkinView): ViewSpec {
  if (base.kind !== 'sprite') return base;
  const extras = over.extras?.length
    ? [...new Set([...(base.extras ?? []), ...over.extras])]
    : base.extras;
  return {
    ...base,
    ...(over.common !== undefined ? { common: over.common } : {}),
    ...(over.special !== undefined ? { special: over.special } : {}),
    ...(over.frenzy !== undefined ? { frenzy: over.frenzy } : {}),
    ...(over.king !== undefined ? { king: over.king } : {}),
    ...(over.kingScale !== undefined ? { kingScale: over.kingScale } : {}),
    ...(over.world !== undefined ? { world: over.world } : {}),
    ...(over.box !== undefined ? { box: over.box } : {}),
    ...(over.height !== undefined ? { height: over.height } : {}),
    ...(over.lift !== undefined ? { lift: over.lift } : {}),
    ...(over.specialScale !== undefined ? { specialScale: over.specialScale } : {}),
    ...(over.worldScale !== undefined ? { worldScale: over.worldScale } : {}),
    ...(over.liteExtras !== undefined ? { liteExtras: over.liteExtras } : {}),
    ...(extras !== undefined ? { extras } : {}),
  };
}

/** 把一条皮肤定义套到角色数据上，不改原对象。所属角色不匹配时原样返回。 */
export function applySkinDef(base: CharacterData, skin: CharSkin | undefined): CharacterData {
  if (!skin || skin.char !== base.id) return base;
  const view = mergeView(base.view, skin.view);
  const forms = base.forms && skin.view.alt
    ? {
        ...base.forms,
        alt: {
          ...base.forms.alt,
          ...(skin.view.alt.common !== undefined ? { common: skin.view.alt.common } : {}),
          ...(skin.view.alt.special !== undefined ? { special: skin.view.alt.special } : {}),
          ...(skin.view.alt.height !== undefined ? { height: skin.view.alt.height } : {}),
          ...(skin.view.alt.lift !== undefined ? { lift: skin.view.alt.lift } : {}),
          ...(skin.view.alt.specialScale !== undefined ? { specialScale: skin.view.alt.specialScale } : {}),
        },
      }
    : base.forms;
  return {
    ...base,
    skin: skin.id,
    view,
    ...(forms !== undefined ? { forms } : {}),
    ...(skin.avatar !== undefined ? { avatar: skin.avatar } : {}),
    ...(skin.portrait !== undefined ? { portrait: skin.portrait } : {}),
  };
}

/** 按 skinId 从皮肤目录套皮；未找到或不匹配该角色时返回原角色。 */
export function applySkin(
  base: CharacterData,
  skinId?: string | null,
  registry: ReadonlyMap<string, CharSkin> = SKIN_BY_ID,
): CharacterData {
  if (!skinId) return base;
  return applySkinDef(base, registry.get(skinId));
}

export type SkinRef = Pick<CharacterData, 'id' | 'avatar' | 'portrait' | 'skin'>;

/** View map key: 原皮用 `id`，皮肤用 `${id}@${skin}`（同角色镜像对局互不串皮）。 */
export const viewKey = (data: Pick<CharacterData, 'id' | 'skin'>): string =>
  data.skin ? `${data.id}@${data.skin}` : data.id;

/** 按皮肤键取视图，找不到时安全回退原皮视图。 */
export function viewOf<V>(views: ReadonlyMap<string, V>, data: Pick<CharacterData, 'id' | 'skin'>): V | undefined {
  return (data.skin ? views.get(viewKey(data)) : undefined) ?? views.get(data.id);
}

/** 头像主路径：皮肤自定义头像优先，否则 `/avatars/<id>.png`。 */
export function avatarPath(
  who: SkinRef | string,
  skinId?: string | null,
  registry: ReadonlyMap<string, CharSkin> = SKIN_BY_ID,
): string {
  if (typeof who === 'string') {
    const skin = skinId ? registry.get(skinId) : undefined;
    if (skin && skin.char === who && skin.avatar) return skin.avatar;
    return `/avatars/${who}.png`;
  }
  if (who.avatar) return who.avatar;
  if (who.skin) {
    const skin = registry.get(who.skin);
    if (skin && skin.char === who.id && skin.avatar) return skin.avatar;
  }
  return `/avatars/${who.id}.png`;
}

/** 头像回退链：皮肤头像（若有）→ 原角色头像 → 占位头像。 */
export function avatarFallbackChain(
  who: SkinRef | string,
  skinId?: string | null,
  registry: ReadonlyMap<string, CharSkin> = SKIN_BY_ID,
): string[] {
  const id = typeof who === 'string' ? who : who.id;
  const primary = avatarPath(who, skinId, registry);
  const base = `/avatars/${id}.png`;
  return primary !== base ? [primary, base, '/avatars/placeholder.png'] : [base, '/avatars/placeholder.png'];
}

/** 全身立绘键：皮肤立绘（若存在）优先，否则原角色 id。 */
export function portraitKey(
  who: SkinRef | string,
  skinId?: string | null,
  registry: ReadonlyMap<string, CharSkin> = SKIN_BY_ID,
): string {
  if (typeof who === 'string') {
    const skin = skinId ? registry.get(skinId) : undefined;
    return skin && skin.char === who && skin.portrait ? skin.portrait : who;
  }
  if (who.portrait) return who.portrait;
  if (who.skin) {
    const skin = registry.get(who.skin);
    if (skin && skin.char === who.id && skin.portrait) return skin.portrait;
  }
  return who.id;
}

/** 查询全身立绘：优先皮肤立绘，缺失时自动回退原角色立绘。 */
export function resolvePortrait(
  who: SkinRef | string,
  skinId?: string | null,
  registry: ReadonlyMap<string, CharSkin> = SKIN_BY_ID,
): Portrait | null {
  const id = typeof who === 'string' ? who : who.id;
  const key = portraitKey(who, skinId, registry);
  return (key !== id ? portraitOf(key) : null) ?? portraitOf(id);
}
