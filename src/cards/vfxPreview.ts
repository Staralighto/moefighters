/* 开发用：午夜电台特效可视化验收页（仅由 ?card=vfx-sheet-1..4 / ?card=vfx-live 动态加载，不进生产包）。 */
import type { FightGame } from '../game/game.ts';
import type { Renderer } from '../render/renderer.ts';
import type { CardFxId } from './battle.ts';
import type { CardDirector } from './director.ts';
import { fxDuration } from './vfx.ts';

export const VFX_PRELOAD_SRCS = [
  '/musou/slam-shockwave.webp',
  '/musou/objects/prop-speaker.png',
  '/musou/objects/prop-rig.png',
  '/musou/objects/rare-fire.png',
  '/musou/objects/giant-tower.png',
  '/musou/objects/supply-mega.png',
  '/musou/objects/supply-drink.png',
  '/musou/objects/prop-crate.png',
];

interface Sample {
  id: CardFxId;
  label: string;
  tag: string;
  k: number;
  power?: number;
  hits?: number;
  actor?: 'me' | 'foe0';
  targets?: 'me' | 'foe0' | 'foes' | 'duet' | 'spread';
  primary?: 'me' | 'foe0' | 'foe1';
}

const SHEETS: Record<number, { title: string; items: Sample[] }> = {
  1: {
    title: 'SHEET 1/4 · P0 通用攻击牌 / 群体异常 / 稀有核心',
    items: [
      { id: 'card-solo', label: '即兴独奏 (X=3 · 6段)', tag: 'P0 · 稀有攻击', k: 0.48, power: 3, hits: 6, targets: 'foe0' },
      { id: 'card-roll', label: '鼓槌连打 (3段连击)', tag: 'P0 · 普通攻击', k: 0.45, hits: 3, targets: 'foe0' },
      { id: 'card-blast', label: '音箱冲击 (全体击退)', tag: 'P0 · 普通攻击', k: 0.46, targets: 'foes' },
      { id: 'card-swing', label: '麦克风挥击 (月牙击退)', tag: 'P0 · 普通攻击', k: 0.42, targets: 'foe0' },
      { id: 'card-pick', label: '拨片飞射 (远距抽牌)', tag: 'P0 · 普通攻击', k: 0.46, power: 2, targets: 'foe0' },
      { id: 'card-shout', label: '扩音器喊话 (全体虚弱易伤)', tag: 'P0 · 群体控制', k: 0.48, targets: 'foes' },
      { id: 'card-confetti', label: '彩带礼炮 (全体混乱灼烧)', tag: 'P0 · 群体异常', k: 0.52, targets: 'foes' },
      { id: 'card-encore', label: '安可 (返场双追光)', tag: 'P0 · 稀有催化', k: 0.48, power: 2, targets: 'me' },
      { id: 'card-spot', label: '舞台追光 (每回合追光灼烧)', tag: 'P0 · 稀有能力', k: 0.50, power: 2, targets: 'foes', primary: 'foe1' },
    ],
  },
  2: {
    title: 'SHEET 2/4 · P0 稀有收尾 + P1 位移/应援牌',
    items: [
      { id: 'card-spot-strike', label: '舞台追光 · 首击破防', tag: 'P0 · 稀有联动', k: 0.48, targets: 'foe0' },
      { id: 'card-outfit', label: '打歌服 (星尘护膜)', tag: 'P0 · 稀有能力', k: 0.48, power: 1, targets: 'me' },
      { id: 'card-session', label: '合奏 (援护共鸣连弧)', tag: 'P0 · 稀有能力', k: 0.48, power: 2, targets: 'me' },
      { id: 'card-bow', label: '谢幕鞠躬 (治愈+减费)', tag: 'P0 · 稀有技能', k: 0.50, power: 2, targets: 'me' },
      { id: 'chorus-wave', label: '满场大合唱 (升级光海)', tag: 'P0 · 稀有升级', k: 0.50, power: 1, targets: 'me' },
      { id: 'cue-swap', label: '场控指挥 (升级控台光束)', tag: 'P0 · 稀有升级', k: 0.48, power: 2, targets: 'foes' },
      { id: 'card-cheer', label: '荧光棒应援 (连携爆发)', tag: 'P1 · 普通格挡', k: 0.48, power: 2, targets: 'me' },
      { id: 'card-step', label: '垫步 (前冲速度线+拉近)', tag: 'P1 · 基础位移', k: 0.46, targets: 'foe0' },
      { id: 'card-back', label: '后撤步 (反向速度线+轻盾)', tag: 'P1 · 基础位移', k: 0.46, targets: 'foe0' },
    ],
  },
  3: {
    title: 'SHEET 3/4 · P1 其余普通功能牌 / 状态牌 / 灼烧',
    items: [
      { id: 'card-tune', label: '调音 (音叉涟漪+音符)', tag: 'P1 · 普通增幅', k: 0.48, targets: 'me' },
      { id: 'card-tempo', label: '节拍器 (钟摆光弧)', tag: 'P1 · 普通抽牌', k: 0.36, targets: 'me' },
      { id: 'card-snack', label: '后台补给 (翠绿治愈气泡)', tag: 'P1 · 普通回复', k: 0.50, targets: 'me' },
      { id: 'card-drill', label: '排练室加练 (暖金台灯)', tag: 'P1 · 普通能力', k: 0.48, power: 1, targets: 'me' },
      { id: 'card-mc', label: '串场 MC (暖金斜照蓄能)', tag: 'P1 · 普通备战', k: 0.48, targets: 'me' },
      { id: 'card-offkey', label: '走音 (锯齿断音碎裂)', tag: 'P1 · 状态牌', k: 0.46, targets: 'me' },
      { id: 'nerves', label: '怯场 (升级纸箱压迫)', tag: 'P1 · 状态升级', k: 0.48, targets: 'me' },
      { id: 'card-guard', label: '防御+ (双层青金光盾)', tag: 'P1 · 基础升级', k: 0.48, power: 2, targets: 'me' },
      { id: 'status-burn', label: '灼烧结算 (跳动火舌)', tag: 'P2 · 异常升级', k: 0.48, targets: 'foe0' },
    ],
  },
  4: {
    title: 'SHEET 4/4 · P2 Boss 机制 / 藏品补漏 / 既有精修',
    items: [
      { id: 'boss-jam', label: '频段串台 (3F Boss 干扰波)', tag: 'P2 · Boss机制', k: 0.56, power: 2, actor: 'foe0', targets: 'me' },
      { id: 'boss-charge', label: '节拍爆冲 (1F Boss 震爆)', tag: 'P2 · Boss机制', k: 0.46, power: 2, actor: 'foe0', targets: 'me' },
      { id: 'boss-relay', label: '声场切换 (2F Boss 相位环)', tag: 'P2 · Boss机制', k: 0.48, actor: 'foe0', targets: 'foe0' },
      { id: 'boss-duet', label: '合演共鸣 (4F 双首领连弧)', tag: 'P2 · Boss机制', k: 0.50, actor: 'foe0', targets: 'duet' },
      { id: 'relic-harmony', label: '合奏器材箱 (50% 追击波)', tag: 'P2 · 藏品补漏', k: 0.48, targets: 'foe0' },
      { id: 'relic-jam', label: '干扰荧光棒 (眩晕斩15%)', tag: 'P2 · 藏品补漏', k: 0.48, targets: 'foe0' },
      { id: 'echo-spread', label: '失真变调夹 (修复双敌电弧)', tag: 'P2 · Bug修复', k: 0.50, targets: 'spread', primary: 'foe0' },
      { id: 'overdrive-judge', label: '破音吉他 (升级双色交叉斩)', tag: 'P2 · 藏品精修', k: 0.48, targets: 'foe0' },
      { id: 'stance-counter', label: '架势反击 (紫白十字斩)', tag: 'P2 · 架势补强', k: 0.48, targets: 'foe0' },
    ],
  },
};

export function renderVfxSheet(
  root: HTMLElement,
  sheetNo: number,
  canvas: HTMLCanvasElement,
  game: FightGame,
  renderer: Renderer,
  director: CardDirector,
): void {
  const sheet = SHEETS[sheetNo] ?? SHEETS[1];
  const meX = director.fighters.get(0)?.x ?? 230;
  const foeXs = [...director.fighters.entries()]
    .filter(([id]) => id > 0)
    .sort((a, b) => a[0] - b[0])
    .map(([, f]) => f.x);
  const f0 = foeXs[0] ?? 560;
  const f1 = foeXs[1] ?? 680;
  const f2 = foeXs[2] ?? 780;
  const allFoes = foeXs.length >= 2 ? foeXs : [f0, f1, f2];

  const cardsHtml: string[] = [];
  for (const s of sheet.items) {
    director.vfx.clear();
    const power = s.power ?? 1;
    const hits = s.hits ?? 1;
    const dur = fxDuration(s.id, hits, power).dur;
    const ax = s.actor === 'foe0' ? f0 : meX;
    let txs: number[];
    switch (s.targets) {
      case 'me': txs = [meX]; break;
      case 'foes': txs = allFoes; break;
      case 'duet': txs = [f0, f1]; break;
      case 'spread': txs = [f1, f2]; break;
      default: txs = [f0]; break;
    }
    const primaryX = s.primary === 'me' ? meX : s.primary === 'foe1' ? f1 : s.primary === 'foe0' ? f0 : txs[0];
    director.vfx.spawn(s.id, ax, txs, { primaryX, power, hits, dur });
    director.vfx.step(dur * s.k);
    renderer.draw(game);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    cardsHtml.push(`
      <figure style="margin:0;position:relative;border:1px solid rgba(238,230,252,.28);background:#120d1f;overflow:hidden;display:flex;flex-direction:column;">
        <img src="${dataUrl}" alt="${s.label}" style="width:100%;height:100%;object-fit:cover;object-position:center 62%;display:block;flex:1;min-height:0;">
        <figcaption style="position:absolute;left:0;right:0;bottom:0;padding:5px 9px;background:linear-gradient(180deg,rgba(14,9,26,0),rgba(14,9,26,.92) 42%);display:flex;align-items:baseline;justify-content:space-between;gap:8px;">
          <b style="font:800 13px/1.1 'PingFang SC','Microsoft YaHei',sans-serif;color:#f6f1ff;text-shadow:0 1px 4px #000;">${s.label}</b>
          <span style="font:700 10px/1 'MF Mono',monospace;color:#f5b63d;white-space:nowrap;">${s.tag}</span>
        </figcaption>
      </figure>`);
  }
  director.vfx.clear();

  const old = root.querySelector('.cm-vfx-sheet');
  old?.remove();
  const overlay = document.createElement('div');
  overlay.className = 'cm-vfx-sheet';
  overlay.style.cssText = 'position:fixed;inset:0;z-index:999;background:#0d0818;color:#f4effb;display:flex;flex-direction:column;padding:10px 14px 12px;gap:8px;';
  overlay.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;flex:none;">
      <div style="display:flex;align-items:center;gap:10px;">
        <span style="padding:3px 8px;background:#ff3b7f;color:#140e22;font:900 11px/1 'MF Mono',monospace;">MIDNIGHT RADIO VFX</span>
        <b style="font:900 16px/1 'PingFang SC','Microsoft YaHei',sans-serif;letter-spacing:.03em;">${sheet.title}</b>
      </div>
      <span style="font:700 11px/1 'MF Mono',monospace;color:#f5b63d;">3×3 REAL CANVAS CAPTURE · 960×540 WORLD</span>
    </div>
    <div style="flex:1;min-height:0;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);gap:8px;">
      ${cardsHtml.join('')}
    </div>`;
  root.appendChild(overlay);
}
