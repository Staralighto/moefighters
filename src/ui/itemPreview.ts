/* 其他物品（主页样式、结算票根、舞台、皮肤）的详情弹窗：左边大预览，右边同一套说明栏。
   皮肤详情页不摆立绘，复用头像框的模拟战场（舞台 + 当前头像框 HUD），角色穿新皮肤站中央待机，支持切原皮对比。 */

import { assignFirst, loadImage, loadInto, portraitSrc, type ImageCache } from '../assets/loader.ts';
import { PUBLIC_ROSTER, ROSTER_BY_ID } from '../data/characters.ts';
import { SKIN_BY_ID, applySkinDef, avatarFallbackChain, skinIdFromItem, type CharSkin } from '../data/skins.ts';
import type { CharacterData } from '../data/types.ts';
import { FLOOR, H, W } from '../game/constants.ts';
import { previewFighter } from '../game/fighter.ts';
import { hoverLift } from '../render/hover.ts';
import { createView, viewOf, type FighterView } from '../render/view.ts';
import { ITEM_BY_ID, KINDS } from '../shop/catalog.ts';
import { current } from '../shop/state.ts';
import { renderSide, setTool, type SideOpts, type SideRun, type SideTool } from './detailSide.ts';
import { paintHudScene, paintStageArt, sizeHudScene } from './framePreview.ts';
import { itemPreviewHTML, themeHTML, ticketHTML } from './items.ts';
import type { CardState } from './merch.ts';
import { reducedMotion } from './motion.ts';
import { onClaimEnv } from './toySdk.ts';

const $ = (id: string) => document.getElementById(id)!;
let openDialog: (d: HTMLDialogElement) => void = d => d.showModal();
let sharedImages: ImageCache | null = null;
let sharedViews: Map<string, FighterView> | null = null;
let stopSkinPreview: (() => void) | null = null;
let currentOpts: SideOpts | null = null;

export function setItemPreviewOpener(fn: (d: HTMLDialogElement) => void): void { openDialog = fn; }
export function setItemPreviewContext(images: ImageCache, views: Map<string, FighterView>): void {
  sharedImages = images;
  sharedViews = views;
}

const HINTS: Record<string, string> = {
  theme: '全站的品牌色和背景几何换成这一套。',
  ticket: '对战结算海报换成这一款票根。',
  stage: '解锁后出现在选人页的场景里。',
  skin: '这位角色的战斗形象换成这一套。',
};

/** 皮肤模拟战场的固定特写倍率与地平线下移（世界坐标 960×540），与 CSS .sk-stage 保持同一镜头。 */
const SKIN_ZOOM = 1.75;
const SKIN_FLOOR_SHIFT = 42;

function pickOpponent(charId: string): string {
  const pool = PUBLIC_ROSTER.filter(c => c.id !== charId);
  if (!pool.length) return charId;
  return pool[Math.floor(Math.random() * pool.length)].id;
}

interface SkinStage {
  scene: HTMLElement;
  tool: SideTool;
  start(): void;
  stop(): void;
}

function mountSkinStage(show: HTMLElement, skin: CharSkin, baseChar: CharacterData): SkinStage {
  const cache: ImageCache = sharedImages ?? new Map();
  const dressedChar = applySkinDef(baseChar, skin);
  const foeId = pickOpponent(baseChar.id);
  const frameId = current('frame')?.id ?? 'frame:base';
  const frameKey = frameId.split(':')[1] ?? '';
  if (frameKey && frameKey !== 'base') void loadImage(`/frames/${frameKey}.svg`, 1).catch(() => {});

  show.innerHTML = '<div class="fv-scene sk-scene"><div class="sk-stage" aria-hidden="true"></div><canvas class="sk-canvas"></canvas><div class="hud faces"></div><span class="fv-tag">PREVIEW</span></div>';
  const scene = show.firstElementChild as HTMLElement;
  const canvas = scene.querySelector<HTMLCanvasElement>('.sk-canvas')!;
  const tag = scene.querySelector<HTMLElement>('.fv-tag')!;

  paintStageArt(scene);
  paintHudScene(scene, frameId, [baseChar.id, foeId], [skin.id, null]);

  for (const src of [...avatarFallbackChain(baseChar.id, skin.id), ...avatarFallbackChain(baseChar.id, null)]) {
    if (src !== '/avatars/placeholder.png') void loadImage(src, 1).catch(() => {});
  }

  let showingSkin = true;
  let live = true;
  let raf = 0;
  const startAt = performance.now();
  let swapAt = startAt;
  const skinFighter = previewFighter(dressedChar, 0, 1);
  const baseFighter = previewFighter(baseChar, 0, 1);
  const localViews = new Map<string, FighterView>();

  const viewFor = (c: CharacterData): FighterView => {
    const existing = sharedViews ? viewOf(sharedViews, c) : undefined;
    if (existing) return existing;
    const key = c.skin ? `${c.id}@${c.skin}` : c.id;
    let v = localViews.get(key);
    if (!v) { v = createView(c, cache); localViews.set(key, v); }
    return v;
  };

  const drawFrame = (now: number): void => {
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (!cw || !ch) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const bw = Math.max(1, Math.round(cw * dpr));
    const bh = Math.max(1, Math.round(ch * dpr));
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(bw / W, 0, 0, bh / H, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const c = showingSkin ? dressedChar : baseChar;
    const f = showingSkin ? skinFighter : baseFighter;
    const view = viewFor(c);
    if (view.idleReady && !view.idleReady()) return;

    const reduced = reducedMotion();
    const t = reduced ? 0 : (now - startAt) / 1000;
    f.animTime = t;
    const cx = W / 2;
    const hv = hoverLift(f);

    ctx.save();
    ctx.translate(cx, FLOOR + SKIN_FLOOR_SHIFT);
    ctx.scale(SKIN_ZOOM, SKIN_ZOOM);
    ctx.translate(-cx, -FLOOR);

    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(cx, FLOOR - 7, Math.max(24, 50 - hv * .35), 9, 0, 0, Math.PI * 2);
    ctx.fill();

    let sx = 1, sy = 1;
    if (!reduced) {
      const breath = Math.sin(t * 2.8);
      sx *= 1 - .009 * breath;
      sy *= 1 + .014 * breath;
      const swap = (now - swapAt) / 220;
      if (swap >= 0 && swap < 1) {
        const wob = Math.exp(-6 * swap) * Math.cos(swap * 9);
        sx *= 1 + .04 * wob;
        sy *= 1 - .055 * wob;
      }
    }
    ctx.translate(cx, FLOOR);
    ctx.scale(sx, sy);
    view.draw(ctx, f, 0, 0, 1);
    ctx.restore();
  };

  const tick = (now: number): void => {
    raf = 0;
    if (!live) return;
    drawFrame(now);
    if (!reducedMotion()) raf = requestAnimationFrame(tick);
  };

  const schedule = (): void => {
    if (!live || raf) return;
    raf = requestAnimationFrame(tick);
  };

  const ensureIdle = (c: CharacterData): void => {
    if (c.view.kind !== 'sprite') return;
    const common = c.view.common;
    const stand = portraitSrc(common);
    if (cache.get(stand)?.naturalWidth || cache.get(common)?.naturalWidth) return;
    void loadInto(cache, stand, 0).then(ok => {
      if (!live) return;
      if (ok) { schedule(); return; }
      if (stand !== common) void loadInto(cache, common, 0).then(done => { if (live && done) schedule(); });
    });
  };
  ensureIdle(dressedChar);
  ensureIdle(baseChar);

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => schedule()) : null;
  ro?.observe(canvas);

  const tool: SideTool = {
    label: '切原皮对比',
    icon: 'k-skin',
    pressed: true,
    onClick(b) {
      showingSkin = !showingSkin;
      swapAt = performance.now();
      tool.label = showingSkin ? '切原皮对比' : '看新皮肤';
      tool.pressed = showingSkin;
      setTool(b, tool.label, 'k-skin');
      b.setAttribute('aria-pressed', String(showingSkin));
      tag.textContent = showingSkin ? 'PREVIEW' : 'PREVIEW · 原皮';
      const p1Avatar = scene.querySelector<HTMLImageElement>('.hud-player:not(.second) .hud-avatar');
      if (p1Avatar) assignFirst(p1Avatar, avatarFallbackChain(baseChar.id, showingSkin ? skin.id : null));
      schedule();
    },
  };

  return {
    scene,
    tool,
    start() {
      sizeHudScene(scene);
      schedule();
    },
    stop() {
      live = false;
      ro?.disconnect();
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
    },
  };
}

export function openItemPreview(id: string, state: () => CardState, run: SideRun): void {
  const item = ITEM_BY_ID.get(id);
  if (!item) return;
  stopSkinPreview?.();
  stopSkinPreview = null;

  const dlg = $('item-dialog') as HTMLDialogElement;
  const show = $('iv-show');
  show.dataset.kind = item.kind;

  let skinStage: SkinStage | null = null;
  if (item.kind === 'skin') {
    const skin = SKIN_BY_ID.get(skinIdFromItem(id) ?? '');
    const baseChar = item.char ? ROSTER_BY_ID.get(item.char) : undefined;
    if (skin && baseChar) {
      skinStage = mountSkinStage(show, skin, baseChar);
      stopSkinPreview = skinStage.stop;
    } else {
      show.innerHTML = itemPreviewHTML(id);
    }
  } else {
    show.innerHTML = item.kind === 'theme' ? themeHTML(item.color ?? '#ff3b7f', id)
      : item.kind === 'ticket' ? ticketHTML(id.split(':')[1])
      : itemPreviewHTML(id);
  }

  const sub = item.kind === 'skin' && item.char ? ROSTER_BY_ID.get(item.char)?.name : undefined;
  currentOpts = {
    id, kicker: (KINDS.find(k => k.kind === item.kind)?.en ?? 'ITEM').replace(/S$/, ''), nameId: 'iv-name', sub,
    hint: HINTS[item.kind] ?? '', tools: skinStage ? [skinStage.tool] : undefined, state, run, dialog: dlg,
  };
  renderSide($('iv-side'), currentOpts);
  openDialog(dlg);
  skinStage?.start();
}

export function bindItemPreview(): void {
  const dlg = $('item-dialog') as HTMLDialogElement;
  dlg.querySelector<HTMLButtonElement>('.fv-close')!.onclick = () => dlg.close();
  dlg.addEventListener('close', () => {
    stopSkinPreview?.();
    stopSkinPreview = null;
    currentOpts = null;
  });
  onClaimEnv(() => { if (dlg.open && currentOpts) renderSide($('iv-side'), currentOpts); });
}
