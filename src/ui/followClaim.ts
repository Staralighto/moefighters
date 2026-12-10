/* 关注作者领取：独立弹窗、验证流程与仅开发态可见的模拟切换条。
   - 不向仓库 / 商店卡片添加额外说明文字；未关注时才打开 #follow-dialog。
   - 首次关注验证通过后记录 mf.inventory.flags，同类皮肤再次点击直接领取（皮肤默认自动穿上），不重复查 SDK。
   - 去关注在点击手势里同步触发 toy.navigate，不丢 userActivation；作者本人验证已并入常规关注校验。 */

import { CHAR_SKINS, skinItemId } from '../data/skins.ts';
import { revoke } from '../save/inventory.ts';
import { ITEM_BY_ID } from '../shop/catalog.ts';
import { claimFollowItem, clearFollowVerified, has, hasFollowVerified } from '../shop/state.ts';
import { itemName } from './items.ts';
import type { CardAction } from './merch.ts';
import { buzz, cue, refuse } from './mobile.ts';
import { showReward } from './reward.ts';
import { toast } from './toast.ts';
import {
  AUTHOR_NAME,
  SIM_ENVS,
  SIM_LABEL,
  checkFollow,
  claimEnv,
  goFollow,
  onClaimEnv,
  setSimEnv,
  simEnv,
  type SimEnv,
} from './toySdk.ts';

const $ = (id: string) => document.getElementById(id)!;

let openDialog: (d: HTMLDialogElement) => void = d => d.showModal();
export function setFollowDialogOpener(fn: (d: HTMLDialogElement) => void): void { openDialog = fn; }

let activeId: string | null = null;
let activeDone: (() => void) | null = null;
let busy = false;
let waitingReturn = false;
let bound = false;

/** 供仓库 / 商店卡片与详情栏共用的「关注作者领取」按钮状态。 */
export function followActionState(): CardAction {
  const toy = claimEnv() === 'toy';
  return {
    label: '关注作者领取',
    act: 'follow',
    primary: toy,
    softDisabled: !toy,
  };
}

function setBusy(on: boolean): void {
  busy = on;
  const dlg = document.getElementById('follow-dialog') as HTMLDialogElement | null;
  const verify = dlg?.querySelector<HTMLButtonElement>('.follow-verify');
  if (verify) verify.disabled = on;
}

function setMsg(text: string): void {
  const el = document.getElementById('follow-msg');
  if (el) el.textContent = text;
}

async function deliver(id: string, trigger?: HTMLElement | null, onClaimed?: () => void): Promise<boolean> {
  const res = claimFollowItem(id);
  if (res === 'owned') { onClaimed?.(); return true; }
  if (res !== 'ok') { toast('没能放进仓库，请再试一次'); return false; }
  cue('buy');
  buzz(20);
  onClaimed?.();
  const rect = trigger?.getBoundingClientRect();
  await showReward({ shards: 0, items: [id], sources: rect ? [rect] : [], title: 'FOLLOW' });
  return true;
}

function openFollowDialog(id: string, onClaimed?: () => void): void {
  const dlg = $('follow-dialog') as HTMLDialogElement;
  activeId = id;
  activeDone = onClaimed ?? null;
  waitingReturn = false;
  setMsg(`关注作者 ${AUTHOR_NAME} 即可免费领取「${itemName(id)}」`);
  setBusy(false);
  openDialog(dlg);
}

async function recheck(again: boolean, trigger?: HTMLElement | null): Promise<void> {
  if (busy || !activeId) return;
  const id = activeId;
  const done = activeDone;
  if (has(id)) {
    (document.getElementById('follow-dialog') as HTMLDialogElement | null)?.close();
    done?.();
    return;
  }
  setBusy(true);
  const res = await checkFollow();
  setBusy(false);
  const dlg = document.getElementById('follow-dialog') as HTMLDialogElement | null;
  if (!dlg?.open || activeId !== id) return;
  if (res === 'following') {
    waitingReturn = false;
    dlg.close();
    await deliver(id, null, done ?? undefined);
    return;
  }
  if (res === 'not') {
    setMsg(again ? '还没查到关注，稍等片刻再试' : `关注作者 ${AUTHOR_NAME} 即可免费领取「${itemName(id)}」`);
    if (trigger) refuse(trigger);
  } else if (res === 'guest') {
    setMsg('登录 B 站后才能领取');
  } else if (res === 'ext') {
    setMsg('请在 B 站 App 内打开领取');
  } else {
    setMsg('网络开小差了，稍后再试');
  }
}

export function bindFollowDialog(): void {
  if (bound) return;
  bound = true;
  const dlg = document.getElementById('follow-dialog') as HTMLDialogElement | null;
  if (!dlg) return;
  dlg.querySelector<HTMLButtonElement>('.follow-close')!.onclick = () => dlg.close();
  dlg.querySelector<HTMLButtonElement>('.follow-go')!.onclick = () => {
    waitingReturn = true;
    if (!goFollow()) {
      waitingReturn = false;
      setMsg('没能打开作者主页，稍后再试');
    }
  };
  dlg.querySelector<HTMLButtonElement>('.follow-verify')!.onclick = e => {
    void recheck(true, e.currentTarget as HTMLElement);
  };
  dlg.addEventListener('close', () => {
    waitingReturn = false;
    activeId = null;
    activeDone = null;
    setBusy(false);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && waitingReturn && dlg.open && !busy) {
      waitingReturn = false;
      void recheck(true);
    }
  });
}

/** 点击仓库 / 商店的「关注作者领取」按钮。 */
export async function triggerFollowClaim(
  id: string,
  trigger?: HTMLElement | null,
  onClaimed?: () => void,
): Promise<boolean> {
  if (busy) return false;
  const item = ITEM_BY_ID.get(id);
  if (!item?.followAuthor) return false;
  if (has(id)) { onClaimed?.(); return true; }

  const env = claimEnv();
  if (env === 'web') {
    if (trigger) refuse(trigger);
    toast('仅 B 站 Toy 版支持关注领取');
    return false;
  }
  if (env === 'ext') {
    if (trigger) refuse(trigger);
    toast('请在 B 站 App 内打开领取');
    return false;
  }

  // 同类型关注验证过一次后，直接领取，不再重复查 SDK。
  if (hasFollowVerified()) return deliver(id, trigger, onClaimed);

  busy = true;
  if (trigger) trigger.setAttribute('aria-busy', 'true');
  const res = await checkFollow();
  busy = false;
  if (trigger) trigger.removeAttribute('aria-busy');

  if (res === 'following') return deliver(id, trigger, onClaimed);
  if (res === 'not') {
    openFollowDialog(id, onClaimed);
    return false;
  }
  if (res === 'guest') {
    if (trigger) refuse(trigger);
    toast('登录 B 站后才能领取');
    return false;
  }
  if (res === 'ext') {
    if (trigger) refuse(trigger);
    toast('请在 B 站 App 内打开领取');
    return false;
  }
  if (trigger) refuse(trigger);
  toast('网络开小差了，稍后再试');
  return false;
}

/* ---------- 开发态模拟条（仅 npm run dev 下渲染，正式包 tree-shake 剔除） ---------- */

/** 开发调试用：收回全部角色皮肤并清除关注验证标记。 */
export function resetFollowSkins(): void {
  for (const s of CHAR_SKINS) revoke(skinItemId(s.id));
  clearFollowVerified();
}

export function mountSkinDevBar(container: HTMLElement): void {
  if (!import.meta.env.DEV) return;
  const bar = document.createElement('div');
  bar.className = 'dev-skin-bar';
  bar.innerHTML = `<span class="dev-skin-tag">DEV 关注环境</span>`
    + `<select class="dev-skin-env" aria-label="模拟关注环境"><option value="">真实环境</option>${SIM_ENVS.map(v => `<option value="${v}">${SIM_LABEL[v]}</option>`).join('')}</select>`
    + `<button type="button" class="dev-skin-reset">重置皮肤</button>`;
  const sel = bar.querySelector<HTMLSelectElement>('.dev-skin-env')!;
  const sync = () => { sel.value = simEnv() ?? ''; };
  sync();
  sel.onchange = () => { setSimEnv((sel.value || null) as SimEnv | null); };
  onClaimEnv(sync);
  bar.querySelector<HTMLButtonElement>('.dev-skin-reset')!.onclick = () => {
    resetFollowSkins();
    toast('已重置皮肤与关注验证');
  };
  container.prepend(bar);
}
