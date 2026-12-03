/* 关键术语行内提示（.term[data-term]）：
   - 桌面端鼠标悬停即显、移出即收；点击固定，再点 / 点空白 / 滚动 / ESC / 切窗瞬间关闭。
   - 触屏端不走悬停，轻点术语切换开关，点空白或滚动瞬间关闭。
   - 不使用 <header> 标签，避免被站点顶栏的全局 header 规则（padding + container-type）污染。
   - 同步宿主 data-scheme="dark" 与 <dialog> top-layer，确保暗色美术面与弹窗内均正常显示。 */
import { GLOSSARY_BY_NAME, TERM_CAT_LABEL } from '../data/glossary.ts';

const TIP_ID = 'term-tip';
let tip: HTMLElement | null = null;
let nameEl: HTMLElement | null = null;
let catEl: HTMLElement | null = null;
let bodyEl: HTMLElement | null = null;
let anchor: HTMLElement | null = null;
let pinned = false;

function ensureTip(host: HTMLElement): HTMLElement {
  if (!tip) {
    tip = document.createElement('div');
    tip.id = TIP_ID;
    tip.className = 'term-tip';
    tip.setAttribute('role', 'tooltip');
    tip.hidden = true;
    tip.innerHTML = '<div class="term-tip-head"><b class="term-tip-name"></b><span class="term-tip-cat"></span></div><p class="term-tip-body"></p>';
    nameEl = tip.querySelector('.term-tip-name');
    catEl = tip.querySelector('.term-tip-cat');
    bodyEl = tip.querySelector('.term-tip-body');
  }
  if (tip.parentElement !== host) host.appendChild(tip);
  return tip;
}

function hide(): void {
  if (anchor) {
    if (anchor.getAttribute('aria-describedby') === TIP_ID) anchor.removeAttribute('aria-describedby');
    anchor = null;
  }
  pinned = false;
  if (tip) tip.hidden = true;
}

function show(el: HTMLElement, pin: boolean): void {
  if (!el.isConnected) { hide(); return; }
  const name = el.dataset.term;
  const entry = name ? GLOSSARY_BY_NAME.get(name) : undefined;
  if (!entry) { hide(); return; }

  // 位于打开的 <dialog> 内时挂入该弹窗，避免被 Top Layer 遮挡；其余挂到 document.body。
  const dlg = el.closest<HTMLDialogElement>('dialog[open]');
  const box = ensureTip(dlg ?? document.body);

  if (anchor && anchor !== el && anchor.getAttribute('aria-describedby') === TIP_ID) {
    anchor.removeAttribute('aria-describedby');
  }
  anchor = el;
  pinned = pin;
  el.setAttribute('aria-describedby', TIP_ID);

  // 跟随触发词条所在的暗色美术面（如亮色主题下的暗色战斗区域 / 大厅）。
  if (el.closest('[data-scheme="dark"]')) box.setAttribute('data-scheme', 'dark');
  else box.removeAttribute('data-scheme');

  box.dataset.cat = entry.cat;
  nameEl!.textContent = entry.name;
  catEl!.textContent = TERM_CAT_LABEL[entry.cat];
  bodyEl!.textContent = entry.def;

  // 先归零位置再显示测量，防止上次停在视口边缘导致本次宽盒被提前挤压折行。
  box.style.left = '0px';
  box.style.top = '0px';
  box.hidden = false;

  const r = el.getBoundingClientRect();
  const bw = box.offsetWidth;
  const bh = box.offsetHeight;
  const pad = 10;
  const gap = 8;
  const vw = document.documentElement.clientWidth || window.innerWidth;
  const vh = window.visualViewport?.height ?? window.innerHeight;

  const left = Math.max(pad, Math.min(vw - bw - pad, r.left + r.width / 2 - bw / 2));
  const above = r.top - bh - gap;
  const below = r.bottom + gap;
  const top = above >= pad
    ? above
    : below + bh + pad <= vh
      ? below
      : Math.max(pad, Math.min(vh - bh - pad, above));

  box.style.left = `${Math.round(left)}px`;
  box.style.top = `${Math.round(top)}px`;
}

export function bindTermTips(): void {
  document.addEventListener('pointerover', e => {
    if (anchor && !anchor.isConnected) hide();
    if (e.pointerType !== 'mouse' || pinned) return;
    const el = (e.target as Element | null)?.closest<HTMLElement>('.term[data-term]');
    if (el) show(el, false);
  });
  document.addEventListener('pointerout', e => {
    if (e.pointerType !== 'mouse' || pinned || !anchor) return;
    const from = (e.target as Element | null)?.closest<HTMLElement>('.term[data-term]');
    const to = (e.relatedTarget as Element | null)?.closest<HTMLElement>('.term[data-term]');
    if (from === anchor && to !== anchor) hide();
  });
  // 捕获阶段监测：点到非术语区域（哪怕对方 stopPropagation）立刻收起，杜绝残留浮框。
  document.addEventListener('pointerdown', e => {
    if (!anchor) return;
    const el = (e.target as Element | null)?.closest<HTMLElement>('.term[data-term]');
    if (!el) hide();
  }, { capture: true, passive: true });
  document.addEventListener('click', e => {
    const el = (e.target as Element | null)?.closest<HTMLElement>('.term[data-term]');
    if (!el) { if (anchor) hide(); return; }
    if (pinned && anchor === el) hide();
    else show(el, true);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && anchor) hide(); });
  window.addEventListener('scroll', () => { if (anchor) hide(); }, { capture: true, passive: true });
  window.addEventListener('resize', () => { if (anchor) hide(); }, { passive: true });
  window.addEventListener('blur', () => { if (anchor) hide(); });
}
