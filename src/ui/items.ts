/* 物品的名字和预览，商店、仓库、领奖演出共用。
   头像框是代码画的：主色粗边 + 两个切角 + 一枚小星；框里放一位角色的头像（按物品 id 固定挑一位）。 */

import { cssUrl, portraitSrc, staticUrl } from '../assets/loader.ts';
import { PUBLIC_ROSTER, ROSTER_BY_ID } from '../data/characters.ts';
import { portraitOf } from '../data/portraits.ts';
import { SKIN_BY_ID, avatarPath } from '../data/skins.ts';
import { ITEM_BY_ID, KINDS } from '../shop/catalog.ts';
import { ALBUMS } from '../tasks/defs.ts';

const esc = (s: string) => s.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!);
const pickFace = (id: string) => {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return PUBLIC_ROSTER[h % PUBLIC_ROSTER.length]?.id ?? 'placeholder';
};
function previewFaces(id: string): [string, string] {
  const band = ALBUMS.find(a => a.id === (id.split(':')[1] ?? ''));
  return band && band.members.length >= 2 ? [band.members[0], band.members[1]] : [pickFace(id), pickFace(id + '#2')];
}
export function avatarImg(who: string, attrs = 'loading="lazy" decoding="async"', skinId?: string | null): string {
  const base = `/avatars/${who}.png`;
  const primary = skinId ? avatarPath(who, skinId) : base;
  const placeholder = esc(staticUrl('/avatars/placeholder.png'));
  if (primary !== base) {
    const baseUrl = esc(staticUrl(base));
    return `<img src="${esc(staticUrl(primary))}" alt="" ${attrs} onerror="this.onerror=function(){this.onerror=null;this.src='${placeholder}'};this.src='${baseUrl}'">`;
  }
  return `<img src="${esc(staticUrl(base))}" alt="" ${attrs} onerror="this.onerror=null;this.src='${placeholder}'">`;
}
const avatar = (who: string) => avatarImg(who);

export function itemName(id: string): string {
  const item = ITEM_BY_ID.get(id);
  if (!item) return id;
  if (item.kind === 'frame') return `${item.name} 头像框`;
  if (item.kind === 'finale') return `${item.name} · 终幕`;
  return item.name;
}

/** 皮肤所属角色名（非皮肤返回空字符串）。 */
export function itemSkinChar(id: string): string {
  const item = ITEM_BY_ID.get(id);
  return item?.kind === 'skin' && item.char ? ROSTER_BY_ID.get(item.char)?.name ?? '' : '';
}

export function itemKind(id: string): string {
  const kind = ITEM_BY_ID.get(id)?.kind;
  return KINDS.find(k => k.kind === kind)?.name ?? '物品';
}

/** 头像框预览：默认只摆 1P 一侧，边缘看得清楚；pair=true 时再加 2P，往右歪、叠在后面。
 *  默认款就是战斗里那张黄绿票根；其他款换成框色底板 + 描边 + 两个折角。
 *  头像没下载完时，img 底下先垫占位头像，网慢时不会只看到空框。 */
export function frameHTML(id: string, faces?: [string, string], pair = false): string {
  const item = ITEM_BY_ID.get(id);
  const key = id.split(':')[1] ?? '';
  const [a, b] = faces ?? previewFaces(id);
  const unit = (who: string, side: 'a' | 'b') => `<span class="fp-unit fp-${side}"><i class="fp-back"></i>${avatar(who)}<i class="fp-corners"></i></span>`;
  return `<span class="fp" data-base="${item?.base ? 'true' : 'false'}" data-frame="${esc(key)}" style="--fr:${esc(item?.color ?? '#E9C46A')};--frimg:${esc(cssUrl(`/frames/${key}.svg`))}">${unit(a, 'a')}${pair ? unit(b === a ? pickFace(id + '#3') : b, 'b') : ''}</span>`;
}

/** 主页样式预览：缩小的首页一角——色块大圆、斜条、开打按钮、编号徽章。 */
export function themeHTML(color: string, id = ''): string {
  return `<span class="theme-mini" data-look="${esc(id.split(':')[1] ?? '')}" style="--tm:${esc(color)}"><i class="tm-disc"></i><i class="tm-stripes"></i><i class="tm-badge">01</i><i class="tm-line"></i><i class="tm-line s"></i><i class="tm-btn"></i></span>`;
}

/** 结算票根预览。 */
export function ticketHTML(style: string): string {
  return `<span class="ticket-mini" data-ticket="${esc(style)}"><b>LIVE</b><i></i><small>ADMIT ONE</small></span>`;
}

function skinArtHTML(id: string, artOverride?: string): string {
  const item = ITEM_BY_ID.get(id);
  if (!item) return '';
  const skin = SKIN_BY_ID.get(id.split(':')[1] ?? '');
  const art = artOverride ?? item.art;
  if (art) {
    const focus = item.focus ? ` data-fx="${item.focus.x}" data-fy="${item.focus.y}"` : '';
    return `<img class="art-mini skin-art" src="${esc(staticUrl(art))}" alt="" loading="lazy" decoding="async"${focus}>`;
  }
  const portrait = skin?.portrait ? portraitOf(skin.portrait) : null;
  if (portrait) {
    const focus = ` data-fx="${portrait.face.x}" data-fy="${portrait.face.y}"`;
    return `<img class="art-mini skin-art" src="${esc(staticUrl(portrait.src))}" alt="" loading="lazy" decoding="async"${focus}>`;
  }
  if (skin?.view.common) {
    return `<img class="skin-mini" src="${esc(staticUrl(portraitSrc(skin.view.common)))}" alt="" loading="lazy" decoding="async">`;
  }
  if (skin?.avatar) {
    const fallback = item.char ? `/avatars/${item.char}.png` : '/avatars/placeholder.png';
    return `<span class="fp" data-base="true"><span class="fp-unit fp-a"><i class="fp-back"></i><img src="${esc(staticUrl(skin.avatar))}" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${esc(staticUrl(fallback))}'"></span></span>`;
  }
  return item.char ? `<span class="fp" data-base="true"><span class="fp-unit fp-a"><i class="fp-back"></i>${avatar(item.char)}</span></span>` : '';
}

export function itemPreviewHTML(id: string, artOverride?: string): string {
  const item = ITEM_BY_ID.get(id);
  if (!item) return '';
  const art = artOverride ?? item.art;
  switch (item.kind) {
    case 'frame': return frameHTML(id);
    case 'theme': return themeHTML(item.color ?? '#ff3b7f', id);
    case 'ticket': return ticketHTML(id.split(':')[1]);
    case 'finale':
    case 'stage':
      /* 终幕脸居中：data-fx / data-fy 交给 ui/artFocus.ts 按实际尺寸算 object-position。 */
      if (!art) return '<span class="art-mini"></span>';
      const focus = item.focus ? ` data-fx="${item.focus.x}" data-fy="${item.focus.y}"` : '';
      return `<img class="art-mini" src="${esc(staticUrl(art))}" alt="" loading="lazy" decoding="async"${focus}>`;
    case 'skin': return skinArtHTML(id, artOverride);
  }
}

/** 领奖弹窗的正方形翻牌预览：皮肤优先用角色头像填满方框，其余沿用 itemPreviewHTML。 */
export function rewardPreviewHTML(id: string): string {
  const item = ITEM_BY_ID.get(id);
  if (item?.kind === 'skin' && item.char) {
    return avatarImg(item.char, 'class="art-mini rw-avatar" decoding="async"', id.split(':')[1]);
  }
  return itemPreviewHTML(id);
}
