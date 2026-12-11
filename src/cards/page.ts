/* 午夜电台：主界面 → 选角 → 启动藏品 → 电台分叉地图 → 节点场景 → 结算。 */
import './card.css';
import './menu.css';
import { BAND_BY_ID, groupOf, type BandId } from '../data/bands.ts';
import { PLAYABLE_BY_ID } from '../data/characters.ts';
import { avatarFallbackChain, avatarPath, resolvePortrait, viewOf } from '../data/skins.ts';
import { shortName } from '../data/shortNames.ts';
import { STAGES } from '../data/stages.ts';
import type { CharacterData, StageData } from '../data/types.ts';
import { advanceAnim } from '../game/animState.ts';
import { FLOOR, H, W } from '../game/constants.ts';
import { previewFighter, type Fighter } from '../game/fighter.ts';
import { FightGame } from '../game/game.ts';
import type { ImageCache } from '../assets/loader.ts';
import { applyImageUrl, staticUrl, loadImage, loadInto, portraitSrc, withLoadTimeout } from '../assets/loader.ts';
import { chunk } from '../assets/chunk.ts';
import type { FighterView } from '../render/view.ts';
import { dressCharacter } from '../shop/state.ts';
import type { Renderer } from '../render/renderer.ts';
import { pokeMusic, setRadioMusic } from '../audio/bgm.ts';
import type { Sfx } from '../audio/sfx.ts';
import { fitCanvasCached } from '../ui/canvasFit.ts';
import { fadeIn, reducedMotion } from '../ui/motion.ts';
import { stageCover } from '../ui/select.ts';
import { StageMotion } from '../ui/stageMotion.ts';
import { type CardBattle, needsTarget, type MobKind, type Snap, type Unit } from './battle.ts';
import {
  FAR_MELEE, FAR_RANGED, FLOOR_CONFIGS, LEVEL_MAX, LISTENERS_ELITE, LISTENERS_FIGHT,
  LISTENERS_PRIZE, MAX_FLOOR, MOBS, NOISE_CLEANSE, NOISE_DISTORTED, NOISE_OVERCLOCK,
  NOISE_REROLL, UNBAL_STUN,
} from './constants.ts';
import type { CardDef } from './convert.ts';
import { CardDirector } from './director.ts';
import { type EventResult, LISTENER_EVENTS, OVERLOAD_EVENT, pickListenerEvent, type RadioEvent, rollHiddenEvent } from './events.ts';
import { artPending, artSources, cardEl, refreshArt, romajiOf, setFaceContext } from './face.ts';
import { upgradeCard, genericCard } from './generic.ts';
import { type MapNode, mobFaceHtml, NODE_LABELS } from './map.ts';
import { type MenuScreen, radioCatalog, radioDifficulty, radioHome } from './menu.ts';
import { RadioMapView } from './radioMapView.ts';
import { RELIC_BY_ID, RELICS, type RelicDef, type RelicId, rollRelicChoices, rollStarterRelics } from './relics.ts';
import {
  addNoise, advanceFloor, buildShop, CARD_ROSTER, castOf, expForLevelStart, expForNextLevel,
  expForNode, extraAssetsOf, gainExp, grantRelic, healRun, heroTagOf, newRun,
  rewardsFor, type Run, takeReward,
} from './run.ts';
import {
  type BattleAction, battleFoes, type BattleStep, type EventNext, finishRadioRun, newBattleStep, parseRadioSave, RADIO_SAVE_KEY,
  type RelicSource, restoreBattle, restoreRadioUnlocks, restoreRun, type RewardInfo, type RewardSnapshot, type RunStep, saveRun,
} from './save.ts';
import { onRadioRestore } from './radioProgress.ts';
import { notifySaveChange, progressKey } from '../save/storage.ts';

export interface CardContext {
  images: ImageCache;
  views: Map<string, FighterView>;
  sfx: Sfx;
  preload(srcs: string[]): Promise<string[]>;
  assetsFor(chars: CharacterData[], stage: StageData): string[];
  onExit?(): void;
}

const SPEED_KEY = 'mf-card-speed';
const ICON = {
  atk: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14.5 3H21v6.5l-9.8 9.8 1.4 1.4-1.4 1.4-2.5-2.5-3.2 3.2-1.4-1.4 3.2-3.2-2.5-2.5 1.4-1.4 1.4 1.4Z"/></svg>',
  def: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5Z"/></svg>',
  buf: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3 4 13h5v8h6v-8h5Z"/></svg>',
  ult: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="m12 2 2.9 6.2 6.8.9-5 4.8 1.2 6.8L12 17.5l-5.9 3.2 1.2-6.8-5-4.8 6.8-.9Z"/></svg>',
  stun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/></svg>',
  vuln: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M12 3 5 6v6c0 4.5 3 8 7 9.5 4-1.5 7-5 7-9.5V6Z"/><path d="m14 7-4 5h4l-3 5"/></svg>',
  weak: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21 4 11h5V3h6v8h5Z"/></svg>',
  burn: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.8 2.6c.4 3.2-1.8 5-1.8 7.4 0 1.4 1 2.4 2.2 2.4 1.4 0 2.2-1.2 2-2.8 2.4 1.5 3.8 4 3.8 6.4a7 7 0 1 1-14 0c0-3.6 2.6-7.6 7.8-13.4Z"/></svg>',
  confuse: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M9.5 9a2.5 2.5 0 1 1 4.5 1.5c-.8 1-2 1.5-2 3"/><circle cx="12" cy="18" r="1.2" fill="currentColor" stroke="none"/></svg>',
  silence: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><path d="m6.5 6.5 11 11"/></svg>',
  unbal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M4 17h16M7 13l5-9 5 9"/></svg>',
  stance: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><path d="m9 12 2 2 4-4"/></svg>',
};

interface StatusEntry {
  cls: 'buff' | 'debuff' | 'stance';
  icon: keyof typeof ICON;
  n: string;
  name: string;
  desc: string;
}

/** 选人背后炸开的电波碎片：细长不规则三角，从中心向外放射。以角色 id 做种子，同一角色每次一样。 */
function pickShards(seed: string): string {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  const rnd = () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
  let out = '';
  const n = 13;
  for (let i = 0; i < n; i++) {
    // 只往上半圈（偏右上）炸开，角度不均匀，避免钟面感。
    const a = -Math.PI * (.95 - (i / (n - 1)) * .98) + (rnd() - .5) * .32;
    const r0 = 120 + rnd() * 150, len = 50 + rnd() * 220, w = 6 + rnd() * 30;
    const skew = (rnd() - .5) * .6;
    const cx = Math.cos(a), cy = Math.sin(a), nx = -cy, ny = cx;
    const p = (r: number, s: number) => `${(cx * r + nx * s).toFixed(1)},${(cy * r + ny * s).toFixed(1)}`;
    const pts = [p(r0, -w * (.5 + skew)), p(r0 + len * (.35 + rnd() * .2), w * (.6 - skew)), p(r0 + len, (rnd() - .5) * 6)].join(' ');
    const k = rnd();
    const cls = k < .58 ? 'a' : k < .8 ? 'w' : 'v';
    out += `<polygon class="${cls}" points="${pts}" style="--d:${(i % 5) * 28}ms"/>`;
  }
  return out;
}
const esc = (s: string) => s.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]!));
const isTouch = () => document.body.classList.contains('touch');
const radioBack = (action: string, label: string) => `<button class="pk-back" type="button" data-act="${action}" title="${label}" aria-label="${label}"><svg viewBox="0 0 256 256" aria-hidden="true"><use href="#i-arrow-left"/></svg></button>`;

function expPercent(level: number, exp: number): number {
  if (level >= LEVEL_MAX) return 100;
  const start = expForLevelStart(level);
  const next = expForNextLevel(level);
  return Math.max(0, Math.min(100, ((exp - start) / Math.max(1, next - start)) * 100));
}

function relicCardEl(r: RelicDef, idx: number, interactive = true): HTMLElement {
  const el = interactive ? document.createElement('button') : document.createElement('article');
  if (el instanceof HTMLButtonElement) el.type = 'button';
  el.className = 'cm-rcard-card';
  if (interactive) el.dataset.ri = String(idx);
  const code = `REL-${String(idx + 1).padStart(2, '0')}`;
  el.innerHTML = `
    <div class="rc-back"></div>
    <div class="rc-wire"></div>
    <div class="rc-face">
      <div class="rc-head">
        <span>${code}</span>
        <em>ARTIFACT</em>
      </div>
      <div class="rc-art">
        <div class="rc-corners"></div>
        <img src="${staticUrl(r.icon)}" alt="">
      </div>
      <div class="rc-rule"></div>
      <div class="rc-body">
        <b class="rc-name">${esc(r.name)}</b>
        <p class="rc-desc">${esc(r.desc)}</p>
      </div>
      <div class="rc-foot">
        <span>MIDNIGHT RADIO</span>
        <i class="rc-ticks"></i>
      </div>
    </div>`;
  return el;
}

function statusEntries(s: Snap): StatusEntry[] {
  const out: StatusEntry[] = [];
  const st = s.st;
  if (s.buff > 0) out.push({ cls: 'buff', icon: 'buf', n: String(s.buff), name: `强化 ${s.buff}`, desc: `攻击牌每段伤害 +${s.buff}。` });
  if (s.stance > 0) out.push({ cls: 'stance', icon: 'stance', n: s.stance > 1 ? String(s.stance) : '', name: '架势', desc: '敌人每次攻击前先触发一次反击；未触发则在回合末转为格挡。' });
  if (st.vuln) out.push({ cls: 'debuff', icon: 'vuln', n: String(st.vuln), name: `易伤 ${st.vuln}`, desc: `受到攻击伤害 +50%（剩余 ${st.vuln} 回合）。` });
  if (st.weak) out.push({ cls: 'debuff', icon: 'weak', n: String(st.weak), name: `虚弱 ${st.weak}`, desc: `造成攻击伤害 −25%（剩余 ${st.weak} 回合）。` });
  if (st.burn) out.push({ cls: 'debuff', icon: 'burn', n: String(st.burn), name: `灼烧 ${st.burn}`, desc: `回合开始受到 ${st.burn} 点伤害，随后层数 −1。` });
  if (st.stun) out.push({ cls: 'debuff', icon: 'stun', n: '', name: '眩晕', desc: '跳过下一次行动。' });
  if (st.confuse) out.push({ cls: 'debuff', icon: 'confuse', n: String(st.confuse), name: '混乱', desc: '下一次攻击有 50% 概率打空。' });
  if (st.silence) out.push({ cls: 'debuff', icon: 'silence', n: String(st.silence), name: '沉默', desc: '下回合只能使用基础招式（J / K）。' });
  if (st.unbal) out.push({ cls: 'debuff', icon: 'unbal', n: String(st.unbal), name: `失衡 ${st.unbal}/${UNBAL_STUN}`, desc: `累积 ${UNBAL_STUN} 层后触发眩晕。` });
  return out;
}

let open: CardPage | null = null;

export function openCardMode(ctx: CardContext): void {
  if (open) return;
  open = new CardPage(ctx);
}

class CardPage {
  private root: HTMLElement;
  private run: Run | null = null;
  private step: RunStep | null = null;
  private save = parseRadioSave(null);
  private storedValue: string | null = null;
  private saveIssue = '';
  private stopRadioRestore = onRadioRestore(() => {
    restoreRadioUnlocks(this.save);
    if (!this.$('.cm-radio-menu').hidden) this.showRadioMenu(this.menuScreen);
  });
  private debugging = false;
  private menuScreen: MenuScreen = 'home';
  private previewTier = 1;
  private battle: CardBattle | null = null;
  private director: CardDirector | null = null;
  private game: FightGame | null = null;
  private renderer: Renderer | null = null;
  private mapView: RadioMapView | null = null;
  private curNode: MapNode | null = null;
  private curOverclock = false;
  private raf = 0;
  private rewardRaf = 0;
  private pickRaf = 0;
  private pickLast = 0;
  private pickTime = 0;
  private pickDummy: Fighter | null = null;
  private pickMotion: StageMotion | null = null;
  private pickObserver: IntersectionObserver | null = null;
  private pickObsFrame = 0;
  private pickedHeroId = 'sakiko';
  private activePickCard: HTMLButtonElement | null = null;
  private sel = -1;
  private hoverCard = -1;
  private target = 1;
  private inspect: '' | 'foe' | 'me' | 'relic' = '';
  private inspectRelic: RelicId | '' = '';
  private speed: 1 | 2 | 0 = 1;
  private bannerT = 0;
  private tipT = 0;
  private gen = 0;
  private ending = false;
  private artT = 0;
  private proj = { cvX: 0, cvY: 0, cvW: W, cvH: H, scale: 1, phone: false };

  constructor(private readonly ctx: CardContext) {
    setFaceContext(ctx.images, ctx.views);
    try { const raw = localStorage.getItem(SPEED_KEY); const v = Number(raw); if (raw !== null && (v === 0 || v === 1 || v === 2)) this.speed = v; } catch { /* 无痕模式 */ }
    try { this.storedValue = localStorage.getItem(progressKey(RADIO_SAVE_KEY)); } catch { /* 本次访问仍可游玩 */ }
    this.save = parseRadioSave(this.storedValue);
    this.root = document.createElement('div');
    this.root.className = 'cm';
    this.root.dataset.scheme = 'dark';
    this.root.innerHTML = `
      <section class="cm-radio-menu" hidden></section>
      <section class="cm-pick" hidden></section>
      <section class="cm-map-host" hidden></section>
      <section class="cm-battle" hidden>
        <div class="cm-stage"><canvas></canvas></div>
        <div class="cm-vig-top"></div>
        <div class="cm-vig-bot"></div>
        <svg class="cm-aim"></svg>
        <div class="cm-tl">
          ${radioBack('leave-run', '退出并保留进度')}
          <div class="cm-ch"><small><b>ON AIR</b><span class="cm-chno">CARD</span></small><span class="cm-chtxt"></span></div>
          <div class="cm-relics"></div>
        </div>
        <div class="cm-tr">
          <div class="cm-speed"><button data-speed="1" type="button"><span>1×</span></button><button data-speed="2" type="button"><span>2×</span></button><button data-speed="0" type="button"><span>跳过</span></button></div>
          <button class="cm-pile cm-deck" type="button" data-pile="deck" title="查看总牌组">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="6" y="4" width="11" height="15" rx="1.5"/><path d="M9 20h10V7"/></svg>
            <span class="cm-deck-n">0</span>
          </button>
        </div>
        <div class="cm-units"></div>
        <div class="cm-popover cm-inspector" hidden></div>
        <div class="cm-popover cm-mepop" hidden></div>
        <div class="cm-popover cm-relicpop" hidden></div>
        <div class="cm-dl">
          <div class="cm-energy"><b>3/3</b><small>ENERGY</small></div>
          <button class="cm-pile" type="button" data-pile="draw" title="查看抽牌堆">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="5" y="4" width="12" height="16" rx="2"/><path d="M9 20h10V8"/></svg>
            <span class="lbl">抽牌</span><span class="cm-draw-n">0</span>
          </button>
        </div>
        <div class="cm-hand"><div class="cm-tip"></div></div>
        <div class="cm-dr">
          <button class="cm-pile" type="button" data-pile="discard" title="查看弃牌堆">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 7h16M7 7v11a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V7"/><path d="M10 12h4"/></svg>
            <span class="lbl">弃牌</span><span class="cm-disc-n">0</span>
          </button>
          <button class="cm-endbtn" type="button" data-act="end"><small>END TURN</small><span>结束回合</span></button>
        </div>
        <div class="cm-banner"><b></b><small></small></div>
        <div class="cm-load" hidden>${radioBack('leave-run', '退出并保留进度')}<span>LOADING</span></div>
      </section>
      <div class="cm-modal" hidden>
        <div class="cm-modal-head">
          <div class="cm-modal-title-wrap">
            <span class="cm-modal-tag">MIDNIGHT RADIO</span>
            <h2></h2>
          </div>
          <button class="rm-top-tag cm-modal-close" type="button" data-act="close-modal"><div class="inner"><span>关闭</span></div></button>
        </div>
        <div class="cm-modal-grid"></div>
      </div>`;
    document.body.appendChild(this.root);
    if (import.meta.env.DEV) (window as unknown as { __card?: unknown }).__card = this;
    document.body.classList.add('card-mode-on');
    this.root.addEventListener('click', e => { if (e.isTrusted) pokeMusic(); }, { capture: true });
    this.root.addEventListener('click', this.onClick);
    const units = this.$('.cm-units');
    units.addEventListener('pointerover', this.onUnitOver);
    units.addEventListener('pointerout', this.onUnitOut);
    const tl = this.$('.cm-tl');
    tl.addEventListener('pointerover', this.onRelicOver);
    tl.addEventListener('pointerout', this.onRelicOut);
    const hand = this.$('.cm-hand');
    hand.addEventListener('pointerover', this.onHandOver);
    hand.addEventListener('pointerout', this.onHandOut);
    window.addEventListener('keydown', this.onKey, true);
    window.addEventListener('resize', this.layout);
    this.paintSpeed();
    this.layout();
    setRadioMusic('menu');
    void document.fonts?.load('900 40px "MF Poster"').catch(() => {});
    const initScene = import.meta.env.DEV && new URLSearchParams(location.search).get('card');
    if (initScene && initScene !== '1') void this.debug(initScene);
    else this.showHome();
  }

  /** 开发调试场景也支持地址栏 ?card=<场景名>，如 battle-1 到 battle-5。 */
  async debug(scene: string): Promise<string> {
    if (!this.debugging) {
      this.showHome();
      this.debugging = true;
    }
    this.$('.cm-radio-menu').hidden = true;
    if (!this.run) {
      this.stopPick();
      this.run = newRun(this.pickedHeroId);
      this.run.listeners = 365;
      this.run.noise = 35;
      for (const id of [...RELIC_BY_ID.keys()].slice(0, 2)) grantRelic(this.run, id);
    }
    const run = this.run;
    this.$('.cm-modal').hidden = true;
    const battleFloor = Number(/^battle-(\d+)$/.exec(scene)?.[1]);
    if (battleFloor >= 1 && battleFloor <= MAX_FLOOR) {
      const preview = this.run = newRun(this.pickedHeroId);
      while (preview.floor < battleFloor) advanceFloor(preview);
      const node = preview.map.nodes.find(n => n.type === (battleFloor === MAX_FLOOR ? 'tower' : 'fight'));
      if (node) await this.startNodeFight(node, false);
      return scene;
    }
    const vfxSheet = Number(/^vfx-sheet-(\d+)$/.exec(scene)?.[1]);
    if (import.meta.env.DEV && (vfxSheet >= 1 && vfxSheet <= 4 || scene === 'vfx-live' || scene.startsWith('vfx-peak-'))) {
      const preview = this.run = newRun(this.pickedHeroId);
      advanceFloor(preview);
      advanceFloor(preview);
      const node = preview.map.nodes.find(n => n.type === 'elite') ?? preview.map.nodes.find(n => n.type === 'fight')!;
      await this.startNodeFight(node, false);
      const { renderVfxSheet, VFX_PRELOAD_SRCS } = await import('./vfxPreview.ts');
      await this.ctx.preload(VFX_PRELOAD_SRCS);
      if (this.battle && this.director && this.game && this.renderer) {
        if (vfxSheet >= 1 && vfxSheet <= 4) {
          cancelAnimationFrame(this.raf);
          this.raf = 0;
          renderVfxSheet(this.root, vfxSheet, this.$<HTMLCanvasElement>('.cm-stage canvas'), this.game, this.renderer, this.director);
        } else if (scene === 'vfx-live') {
          this.battle.energy = 6;
          this.battle.hand = [
            genericCard('solo', false),
            genericCard('blast', false),
            genericCard('confetti', false),
            genericCard('spot', false),
            genericCard('chorus', false),
            genericCard('cue', false),
          ];
          await this.ctx.preload(artSources(this.battle.hand));
          refreshArt();
          this.paintAll();
        } else {
          const fxId = scene.slice('vfx-peak-'.length) as import('./battle.ts').CardFxId;
          this.battle.energy = 3;
          this.battle.hand = [
            genericCard('solo', false),
            genericCard('blast', false),
            genericCard('confetti', false),
            genericCard('spot', false),
            genericCard('chorus', false),
          ];
          await this.ctx.preload(artSources(this.battle.hand));
          refreshArt();
          this.paintAll();
          cancelAnimationFrame(this.raf);
          this.raf = 0;
          const ax = this.director.fighters.get(0)?.x ?? 230;
          const foeXs = this.battle.foes().map(f => this.director!.fighters.get(f.id)?.x).filter((x): x is number => x !== undefined);
          this.director.vfx.clear();
          this.director.vfx.spawn(fxId, ax, foeXs.length ? foeXs : [620], { primaryX: foeXs[0] ?? 620, power: 3, hits: 6 });
          this.director.vfx.step(0.42);
          this.renderer.draw(this.game);
        }
      }
      return scene;
    }
    if (scene === 'pick') { this.showPick(); return 'pick'; }
    if (scene === 'map') {
      this.showMap();
      const target = run.map.nodes.find(n => n.previewIds.some(p => !p.startsWith('mob:')) && n.previewIds.some(p => p.startsWith('mob:')))
        ?? run.map.nodes.find(n => n.type === 'elite' || n.type === 'fight');
      if (target) this.root.querySelector<HTMLElement>(`.rm-node[data-nid="${target.id}"]`)?.click();
      return 'map';
    }
    if (scene === 'event' || scene === 'event-result' || scene === 'event-anon-tape') {
      this.showMap();
      const ev = LISTENER_EVENTS.find(e => e.id === (scene === 'event-anon-tape' ? 'anon-tape' : 'broken-pedal')) ?? LISTENER_EVENTS[0];
      this.showEventScene(ev, 'map');
      const first = this.root.querySelector<HTMLButtonElement>('.cm-choice:not(:disabled)');
      first?.click();
      if (scene === 'event-result') {
        this.root.querySelector<HTMLButtonElement>('[data-ev-act="confirm"]')?.click();
      }
      return scene;
    }
    if (scene === 'rest') {
      this.showMap();
      this.showRestScene();
      this.root.querySelector<HTMLButtonElement>('.cm-choice:not(:disabled)')?.click();
      return 'rest';
    }
    if (scene === 'shop') {
      this.showMap();
      this.showShopScene();
      return 'shop';
    }
    if (scene === 'floor') {
      run.floor = 1;
      this.showFloorTransition();
      return 'floor';
    }
    if (scene === 'reward') {
      this.showMap();
      const before = { level: run.level, exp: run.exp, listeners: run.listeners, hp: run.hp, maxHp: run.maxHp };
      const expRes = gainExp(run, 42);
      run.listeners += 60;
      await this.showCardReward(before, { gainLis: 60, expGain: 42, levelsGained: expRes.levelsGained, healed: expRes.healed, maxHpGain: expRes.maxHpGain });
      return 'reward';
    }
    if (scene === 'relic') {
      this.showStarterRelic();
      return 'relic';
    }
    if (scene === 'result') {
      this.showResult(true);
      return 'result';
    }
    if (scene === 'deck') {
      this.showMap();
      this.openRunDeckModal();
      return 'deck';
    }
    return `unknown:${scene}`;
  }

  private $<T extends Element = HTMLElement>(sel: string): T { return this.root.querySelector(sel) as T; }

  private layout = (): void => {
    const vw = window.innerWidth, vh = window.innerHeight;
    const phone = vh <= 500 || vw <= 960;
    this.root.classList.toggle('phone', phone);
    const scale = Math.max(vw / W, vh / H);
    const cvW = Math.round(W * scale);
    const cvH = Math.round(H * scale);
    const cvX = Math.round((vw - cvW) / 2);
    const targetFloorY = Math.round(vh * (phone ? 0.66 : 0.69));
    const cvY = Math.min(0, Math.round(targetFloorY - (FLOOR / H) * cvH));
    this.proj = { cvX, cvY, cvW, cvH, scale, phone };

    const cardK = phone ? 0.35 : Math.max(0.56, Math.min(0.82, (vh * 0.295) / 388));
    const selScale = phone
      ? Math.max(1.12, Math.min(1.45, Math.min(vh * 0.46, vw * 0.5) / (388 * cardK)))
      : (cardK < 0.7 ? 1.32 : 1.18);
    const pickK = phone
      ? Math.max(0.42, Math.min(0.62, (vh - 142) / 388, (vw - 70) / 810))
      : Math.max(0.76, Math.min(1.12, (vh - 280) / 388, (vw - 120) / 860));
    const shopK = phone
      ? Math.max(0.32, Math.min(0.38, (vh - 210) / 388, (vw - 300) / 820))
      : Math.max(0.64, Math.min(0.86, (vh - 230) / 388, (vw - 440) / 860));

    this.root.style.setProperty('--cv-x', cvX + 'px');
    this.root.style.setProperty('--cv-y', cvY + 'px');
    this.root.style.setProperty('--cv-w', cvW + 'px');
    this.root.style.setProperty('--cv-h', cvH + 'px');
    this.root.style.setProperty('--card-k', cardK.toFixed(3));
    this.root.style.setProperty('--sel-scale', selScale.toFixed(3));
    this.root.style.setProperty('--pick-k', pickK.toFixed(3));
    this.root.style.setProperty('--shop-k', shopK.toFixed(3));

    if (this.battle && this.director) {
      this.paintUnits();
      this.paintHand();
      this.paintAim();
    }
    if (this.mapView && !this.$('.cm-map-host').hidden) {
      this.mapView.render();
    }
    if (!this.$('.cm-pick').hidden) {
      this.placePickStage();
    }
  };

  /* ---------- 共享场景顶栏（全屏场景可随时查藏品/牌组/数值） ---------- */
  private sceneBarHtml(tag: string, title: string, showDeckRelics = true): string {
    const r = this.run!;
    return `
      <header class="cm-sbar">
        ${radioBack('leave-run', '退出并保留进度')}
        <div class="cm-sbar-left">
          <span class="cm-sbar-tag">${esc(tag)}</span>
          <b class="cm-sbar-title">${esc(title)}</b>
        </div>
        <div class="cm-sbar-tags">
          <div class="rm-top-tag rm-tag-lvl static">
            <div class="inner"><span data-sb="lvl">LV.${r.level}</span><i class="rm-exp-bar"><b data-sb="expb" style="width:${expPercent(r.level, r.exp)}%"></b></i></div>
          </div>
          <div class="rm-top-tag static"><div class="inner"><span>HP</span><span data-sb="hp">${r.hp}/${r.maxHp}</span></div></div>
          <div class="rm-top-tag static">
            <div class="inner">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0114 0"/></svg>
              <span data-sb="lis">${r.listeners}</span>
            </div>
          </div>
          <div class="rm-top-tag static"><div class="inner"><span>NOISE</span><span data-sb="noise">${r.noise}%</span></div></div>
          ${showDeckRelics ? `
          <button class="rm-top-tag" type="button" data-scbar="relics" title="查看已拥有藏品">
            <div class="inner">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l2.6 5.5 6 .8-4.3 4.2 1 6-5.3-2.9-5.3 2.9 1-6L3.4 9.3l6-.8z"/></svg>
              <span data-sb="rel">${r.relics.length}</span>
            </div>
          </button>
          <button class="rm-top-tag" type="button" data-scbar="deck" title="查看牌组">
            <div class="inner">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
                <rect x="6" y="4" width="11" height="15" rx="1.5" fill="currentColor" fill-opacity="0.2"/>
                <path d="M9 20h10V7"/>
              </svg>
              <span data-sb="deck">${r.deck.length}</span>
            </div>
          </button>` : ''}
        </div>
      </header>`;
  }

  private syncSceneBar(container: Element): void {
    const r = this.run;
    if (!r) return;
    const set = (k: string, v: string) => { const el = container.querySelector(`[data-sb="${k}"]`); if (el) el.textContent = v; };
    set('lvl', `LV.${r.level}`);
    set('hp', `${r.hp}/${r.maxHp}`);
    set('lis', String(r.listeners));
    set('noise', `${r.noise}%`);
    set('rel', String(r.relics.length));
    set('deck', String(r.deck.length));
    const bar = container.querySelector<HTMLElement>('[data-sb="expb"]');
    if (bar) bar.style.width = `${expPercent(r.level, r.exp)}%`;
  }

  private bindSceneBar(container: Element): void {
    container.addEventListener('click', e => {
      const act = (e.target as Element).closest<HTMLElement>('[data-scbar]')?.dataset.scbar;
      if (!act) return;
      e.stopPropagation();
      this.ctx.sfx.ui('tab');
      if (act === 'relics') this.openRunRelicsModal();
      else if (act === 'deck') this.openRunDeckModal();
    });
  }

  private persist(progressChanged = false): void {
    try {
      if (localStorage.getItem(progressKey(RADIO_SAVE_KEY)) !== this.storedValue) {
        this.saveIssue = '另一个页面已更新存档。返回电台后可载入最新进度。';
        return;
      }
      const next = JSON.stringify(this.save);
      localStorage.setItem(progressKey(RADIO_SAVE_KEY), next);
      this.storedValue = next;
      this.saveIssue = '';
      if (progressChanged) notifySaveChange();
    } catch {
      this.saveIssue = '浏览器无法写入存档，刷新或关闭页面后可能丢失进度。';
    }
  }

  private checkpoint(step: RunStep): void {
    this.step = step;
    if (this.debugging || !this.run) return;
    this.save.active = saveRun(this.run, step);
    const collected = this.save.collected.length;
    this.save.collected = [...new Set([...this.save.collected, ...this.run.relics])];
    this.persist(this.save.collected.length > collected);
  }

  private showHome(): void {
    this.stopBattle();
    this.stopPick();
    this.clearOver();
    this.mapView?.destroy();
    this.mapView = null;
    this.run = null;
    this.step = null;
    this.curNode = null;
    this.curOverclock = false;
    this.sel = -1;
    this.inspect = '';
    this.debugging = false;
    this.$('.cm-pick').hidden = true;
    this.$('.cm-map-host').hidden = true;
    this.$('.cm-battle').hidden = true;
    this.$('.cm-modal').hidden = true;
    this.$('.cm-map-host').replaceChildren();
    try {
      const value = localStorage.getItem(progressKey(RADIO_SAVE_KEY));
      if (value !== this.storedValue) {
        this.storedValue = value;
        this.save = parseRadioSave(value);
        this.saveIssue = '已载入另一个页面更新的存档。';
      }
    } catch { /* 保留内存中的进度 */ }
    this.showRadioMenu('home');
  }

  private showRadioMenu(screen: MenuScreen): void {
    restoreRadioUnlocks(this.save);
    this.menuScreen = screen;
    const host = this.$('.cm-radio-menu');
    host.dataset.screen = screen;
    host.hidden = false;
    const firstCollected = Math.max(0, RELICS.findIndex(r => this.save.collected.includes(r.id)));
    host.innerHTML = screen === 'home' ? radioHome(this.save)
      : screen === 'difficulty' ? radioDifficulty(this.previewTier, this.save.unlocked)
      : radioCatalog(firstCollected, this.save.collected);
    if (screen === 'catalog') this.selectCollection(firstCollected);
    const note = host.querySelector<HTMLElement>('.cm-radio-save-note');
    if (note && this.saveIssue) { note.textContent = this.saveIssue; note.hidden = false; }
    fadeIn(host);
    host.querySelector<HTMLElement>(screen === 'home' ? '[data-act="resume"]' : '[data-act="home"]')?.focus({ preventScroll: true });
  }

  private selectCollection(index: number): void {
    const relic = RELICS[index];
    if (!relic) return;
    for (const slot of this.root.querySelectorAll<HTMLElement>('[data-collection]')) {
      slot.setAttribute('aria-pressed', String(Number(slot.dataset.collection) === index));
    }
    const detail = this.$('.cm-radio-preview');
    if (this.save.collected.includes(relic.id)) detail.replaceChildren(relicCardEl(relic, index, false));
    else detail.innerHTML = `<div class="cm-radio-missing"><span aria-hidden="true">?</span><h2>尚未收录</h2><p>首次获得后可查看详情</p></div>`;
  }

  private resume(): void {
    if (!this.save.active) { this.showPick(); return; }
    const { run, step } = restoreRun(this.save.active);
    this.run = run;
    this.step = step;
    this.curNode = run.map.nodes.find(node => node.id === run.map.currentId) ?? null;
    this.curOverclock = 'overclock' in step && step.overclock;
    this.$('.cm-radio-menu').hidden = true;
    if (step.kind === 'map') this.showMap();
    else if (step.kind === 'battle' && this.curNode) void this.startNodeFight(this.curNode, step.overclock, step);
    else if (step.kind === 'relic' && step.source === 'starter') this.showRunRelic(step.source, step.choices);
    else {
      this.renderMap();
      if (step.kind === 'event') {
        const ev = step.id === OVERLOAD_EVENT.id ? OVERLOAD_EVENT
          : step.id === 'hidden-signal' ? rollHiddenEvent() : LISTENER_EVENTS.find(e => e.id === step.id);
        if (ev) this.showEventScene(ev, step.next, step.result);
        else this.showMap();
      } else if (step.kind === 'shop') this.showShopScene(step);
      else if (step.kind === 'rest') this.showRestScene(step);
      else if (step.kind === 'reward') void this.showCardReward(step.before, step.info, step);
      else if (step.kind === 'relic') this.showRunRelic(step.source, step.choices);
      else if (step.kind === 'floor') this.showFloorTransition(step.advance);
    }
  }

  /* ---------- 1. 选角色（直接复用原生选人页舞台与分乐队名册样式） → 启动藏品 3 选 1 ---------- */
  private stopPick(): void {
    cancelAnimationFrame(this.pickRaf);
    this.pickRaf = 0;
    cancelAnimationFrame(this.pickObsFrame);
    this.pickObsFrame = 0;
    this.pickObserver?.disconnect();
    this.pickObserver = null;
    this.pickMotion = null;
    this.pickDummy = null;
    this.activePickCard = null;
  }

  private restartPickClass(el: HTMLElement | null, cls: string, ms = 0): void {
    if (!el) return;
    if (reducedMotion()) { el.classList.remove(cls); return; }
    if (el.classList.contains(cls)) {
      el.classList.remove(cls);
      void el.offsetWidth;
    }
    el.classList.add(cls);
    if (ms) { window.setTimeout(() => el.classList.remove(cls), ms); return; }
    el.addEventListener('animationend', function done(ev) {
      if (ev.target !== el) return;
      el.classList.remove(cls);
      el.removeEventListener('animationend', done);
    });
  }

  private placePickStage(): void {
    const pick = this.$('.cm-pick');
    const panel = pick.querySelector<HTMLElement>('.select-stage');
    const layer = pick.querySelector<HTMLElement>('.stage-bg');
    const canvas = pick.querySelector<HTMLCanvasElement>('.fighter-preview canvas');
    if (!panel || !layer || !canvas) return;
    const panelBox = panel.getBoundingClientRect();
    const box = canvas.getBoundingClientRect();
    if (!panel.clientWidth || !panel.clientHeight || !box.height) return;
    const fit = Math.min(box.width / 240, box.height / 290);
    const footScreen = box.bottom - (290 - 266) * fit;
    const bgBleed = 14;
    const cover = stageCover(panel.clientWidth + bgBleed * 2, panel.clientHeight + bgBleed * 2, panelBox.bottom + bgBleed - footScreen, FLOOR);
    const src = '/stages/ring.png';
    if (panel.dataset.stageSrc !== src) {
      panel.dataset.stageSrc = src;
      applyImageUrl(src, url => {
        if (panel.dataset.stageSrc === src) layer.style.backgroundImage = `url("${url}")`;
      });
    }
    layer.style.backgroundRepeat = 'no-repeat';
    layer.style.backgroundSize = `${cover.width}px ${cover.height}px`;
    layer.style.backgroundPosition = `center bottom ${cover.fromBottom}px`;
  }

  private showPick(): void {
    this.stopBattle();
    this.stopPick();
    this.clearOver();
    this.$('.cm-radio-menu').hidden = true;
    this.$('.cm-battle').hidden = true;
    this.$('.cm-map-host').hidden = true;
    this.$('.cm-modal').hidden = true;
    const pick = this.$('.cm-pick');
    pick.hidden = false;
    pick.innerHTML = `
      <div class="pk-world" aria-hidden="true">
        <i class="pk-slab"></i><i class="pk-slab-edge"></i><i class="pk-sliver"></i>
        <i class="pk-disc"></i>
        <div class="pk-romaji"></div>
        <div class="pk-art">
          <svg class="pk-shards" viewBox="-500 -500 1000 1000" preserveAspectRatio="xMidYMid meet"></svg>
          <img class="pk-echo" alt="" decoding="async" draggable="false">
          <img class="pk-sil" alt="" decoding="async" draggable="false">
          <canvas class="pk-sprite" width="240" height="290"></canvas>
        </div>
        <i class="pk-scan"></i>
        <span class="pk-print pk-print-a">MIDNIGHT RADIO // CH-SELECT // STEREO</span>
        <span class="pk-print pk-print-b">88.0 ── 92.0 ── 96.0 ── 100.0 ── 104.0 ── 108.0 kHz</span>
      </div>
      <header class="pk-head">
        ${radioBack('home', '返回午夜电台')}
        <div class="pk-title">
          <small><b>ON AIR</b>SELECT YOUR DJ</small>
          <h1>选择你的角色</h1>
        </div>
      </header>
      <div class="pk-clock" aria-hidden="true"><small>TONIGHT</small><b>23:00</b></div>
      <div class="fighter-preview pk-name">
        <small class="slot-title"></small>
        <h1></h1>
        <p class="slot-quote"></p>
        <div class="action-options"><span class="muted"></span></div>
      </div>
      <div class="pk-roster-wrap">
        <div class="pk-roster-head"><small>ON-AIR LIST</small><b>${CARD_ROSTER.length}</b><span>人候播</span></div>
        <div class="roster" id="cm-roster"></div>
      </div>
      <button type="button" class="pk-start cm-pick-start" data-act="pick-start"><small>GO ON AIR</small><span>开播！</span></button>`;


    this.renderPickRoster();
    this.syncPickedHero(false);
    const rosterEl = pick.querySelector<HTMLElement>('.roster')!;
    rosterEl.addEventListener('dblclick', e => {
      const btn = (e.target as Element).closest<HTMLElement>('[data-hero]');
      if (!btn) return;
      this.pickedHeroId = btn.dataset.hero!;
      this.ctx.sfx.ui('confirm');
      this.startRun(this.pickedHeroId);
    });

    this.pickLast = 0;
    this.pickTime = 0;
    const drawLoop = (now: number) => {
      if (!this.root.isConnected || pick.hidden) { this.pickRaf = 0; return; }
      this.drawPickFrame(now);
      this.pickRaf = requestAnimationFrame(drawLoop);
    };
    this.pickRaf = requestAnimationFrame(drawLoop);
    this.pickObsFrame = requestAnimationFrame(() => {
      this.pickObsFrame = 0;
      if (!this.root.isConnected || pick.hidden) return;
      this.placePickStage();
      this.observePickRoster();
    });
    fadeIn(pick);
  }

  private renderPickRoster(): void {
    const pick = this.$('.cm-pick');
    const box = pick.querySelector<HTMLElement>('.roster');
    if (!box) return;
    this.pickObserver?.disconnect();
    this.pickObserver = null;

    let html = '';
    let openKey: string | null = null;
    let ch = 0;
    for (const c of CARD_ROSTER) {
      const key = groupOf(c);
      if (key !== openKey) {
        openKey = key;
        const meta = BAND_BY_ID.get(key as BandId);
        const count = CARD_ROSTER.filter(x => groupOf(x) === key).length;
        const no = `CH-${String(++ch).padStart(2, '0')}`;
        html += `<div class="band-head"${meta ? ` style="--band:${meta.color}"` : ''}><span class="bh-tag"><em>${no} · ${count}</em><b>${esc(meta ? meta.name : '无所属')}</b></span><s aria-hidden="true"></s></div>`;
      }
      html += `<button type="button" class="character" data-view="face" style="--c:${c.color}" data-hero="${c.id}" title="${esc(c.name)} · ${esc(c.title)}" aria-label="选择${esc(c.name)}" aria-pressed="false">`
        + `<canvas width="96" height="96" aria-hidden="true"></canvas>`
        + `<span class="face" aria-hidden="true"><i class="face-cut"><img alt="" decoding="async" draggable="false"></i></span>`
        + `<span class="slot-tag" hidden>1P</span>`
        + `<span class="char-name"><span class="cn-full">${esc(c.name)}</span><span class="cn-short" aria-hidden="true">${esc(shortName(c))}</span></span>`
        + `<span class="pick-sheen" aria-hidden="true"></span>`
        + `</button>`;
    }
    box.innerHTML = html;
  }

  private wantPickFace(btn: HTMLButtonElement): void {
    if (btn.dataset.face === 'ready' || btn.dataset.face === 'loading' || btn.dataset.face === 'none') return;
    const id = btn.dataset.hero;
    const img = btn.querySelector<HTMLImageElement>('.face img');
    if (!id || !img) return;
    const base = PLAYABLE_BY_ID.get(id);
    const chain = base ? avatarFallbackChain(dressCharacter(base)) : [`/avatars/${id}.png`, '/avatars/placeholder.png'];
    btn.dataset.face = 'loading';
    const tryAt = (i: number): Promise<HTMLImageElement> => loadImage(chain[i]).catch(err => (i + 1 < chain.length ? tryAt(i + 1) : Promise.reject(err)));
    void tryAt(0).then(im => {
      if (!btn.isConnected) return;
      img.src = im.src;
      btn.dataset.face = 'ready';
    }, () => {
      if (!btn.isConnected) return;
      btn.dataset.face = 'none';
      btn.dataset.view = 'sprite';
    });
  }

  private observePickRoster(): void {
    const box = this.$('.cm-pick')?.querySelector<HTMLElement>('.roster');
    if (!box) return;
    this.pickObserver?.disconnect();
    const cards = [...box.querySelectorAll<HTMLButtonElement>('button.character')];
    if (typeof IntersectionObserver === 'undefined') {
      for (const btn of cards) this.wantPickFace(btn);
      return;
    }
    this.pickObserver = new IntersectionObserver((entries, observer) => {
      for (const e of entries) if (e.isIntersecting) {
        observer.unobserve(e.target);
        this.wantPickFace(e.target as HTMLButtonElement);
      }
    }, { rootMargin: '240px' });
    for (const btn of cards) this.pickObserver.observe(btn);
  }

  private selectPickHero(id: string): void {
    if (!PLAYABLE_BY_ID.has(id)) return;
    this.pickedHeroId = id;
    this.syncPickedHero(true);
  }

  private syncPickedHero(animate: boolean): void {
    const pick = this.$('.cm-pick');
    const c = PLAYABLE_BY_ID.get(this.pickedHeroId) ?? CARD_ROSTER[0];
    this.pickedHeroId = c.id;
    const preview = pick.querySelector<HTMLElement>('.fighter-preview');
    if (preview) {
      preview.style.setProperty('--c', c.color);
      preview.querySelector('h1')!.textContent = c.name;
      preview.querySelector('.slot-title')!.textContent = c.title;
      preview.querySelector('.slot-quote')!.textContent = c.quote;
      const ro = pick.querySelector<HTMLElement>('.pk-romaji');
      if (ro) ro.textContent = romajiOf(c.id);
      this.syncPickArt(c, animate);
      if (animate) {
        this.restartPickClass(preview, 'arrive', 700);
        this.restartPickClass(preview, 'beam');
        this.restartPickClass(pick.querySelector<HTMLElement>('.pk-world'), 'swap', 800);
      }
    }
    const hint = pick.querySelector<HTMLElement>('.action-options .muted');
    if (hint) hint.textContent = heroTagOf(c);

    const dressed = dressCharacter(c);
    this.pickDummy = previewFighter(dressed, 0, 1);
    if (dressed.view.kind === 'sprite') {
      void loadInto(this.ctx.images, portraitSrc(dressed.view.common), 0);
    }

    const next = pick.querySelector<HTMLButtonElement>(`.roster [data-hero="${c.id}"]`);
    if (next) {
      if (next !== this.activePickCard) {
        for (const [btn, active] of [[this.activePickCard, false], [next, true]] as const) if (btn) {
          btn.classList.toggle('p1', active);
          btn.setAttribute('aria-pressed', String(active));
          const tag = btn.querySelector<HTMLElement>('.slot-tag');
          if (tag) tag.hidden = !active;
        }
        this.activePickCard = next;
      }
      if (animate) this.restartPickClass(next, 'picked');
    }
  }

  /** 选人主视觉：立绘压成黑剪影 + 琥珀轮廓光；没有立绘的角色退回像素小人剪影。碎片按角色 id 固定随机。 */
  private syncPickArt(c: CharacterData, animate: boolean): void {
    const pick = this.$('.cm-pick');
    const art = pick.querySelector<HTMLElement>('.pk-art');
    if (!art) return;
    const shards = art.querySelector<SVGSVGElement>('.pk-shards');
    if (shards) shards.innerHTML = pickShards(c.id);
    const p = resolvePortrait(dressCharacter(c));
    const imgs = [...art.querySelectorAll<HTMLImageElement>('img')];
    if (!p) { art.dataset.mode = 'sprite'; return; }
    if (art.dataset.mode !== 'portrait') art.dataset.mode = 'portrait';
    art.dataset.loading = '1';
    const id = c.id;
    void loadImage(p.src).then(im => {
      if (!art.isConnected || this.pickedHeroId !== id) return;
      for (const img of imgs) img.src = im.src;
      delete art.dataset.loading;
      if (animate) this.restartPickClass(art, 'in', 700);
    }, () => {
      if (this.pickedHeroId === id) { art.dataset.mode = 'sprite'; delete art.dataset.loading; }
    });
  }

  private drawPickFrame(now: number): void {
    const dt = this.pickLast ? Math.min(0.05, (now - this.pickLast) / 1000) : 1 / 60;
    this.pickLast = now;
    this.pickTime += dt;
    this.pickMotion?.tick(this.pickTime, dt);
    const cv = this.root.querySelector<HTMLCanvasElement>('.cm-pick .pk-art[data-mode="sprite"] .pk-sprite');
    if (!cv || !this.pickDummy) return;
    const k = fitCanvasCached(cv, 240, 290);
    const ctx = cv.getContext('2d');
    if (!ctx || k === null) return;
    if (!reducedMotion()) advanceAnim(this.pickDummy, dt);
    ctx.clearRect(0, 0, cv.width, cv.height);
    const view = viewOf(this.ctx.views, this.pickDummy.data);
    if (!view) return;
    const scale = 1.38;
    ctx.save();
    ctx.translate(120 * k, 266 * k);
    ctx.scale(scale * k, scale * k);
    // Ground ring & contact shadow aligned with select.ts drawGround
    ctx.save();
    ctx.translate(0, -10);
    ctx.scale(1, 0.16);
    const hex = /^#?([0-9a-f]{6})$/i.exec(this.pickDummy.data.color);
    const glow = hex
      ? (() => {
          const n = parseInt(hex[1], 16);
          const mix = (shift: number) => Math.round(((n >> shift) & 255) * 0.55 + 255 * 0.45);
          return `rgb(${mix(16)},${mix(8)},${mix(0)})`;
        })()
      : this.pickDummy.data.color;
    const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, 62);
    pool.addColorStop(0, glow);
    pool.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.fill();
    const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 34);
    shade.addColorStop(0, 'rgba(0,0,0,0.55)');
    shade.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 1;
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    view.draw(ctx, this.pickDummy, 0, 0, 1);
    ctx.restore();
  }

  private startRun(id: string): void {
    this.stopPick();
    this.ctx.sfx.unlock();
    this.run = newRun(id, Math.random, this.save.difficulty);
    this.showStarterRelic();
  }

  private showStarterRelic(): void {
    this.showRunRelic('starter', rollStarterRelics(this.run!.hero).map(r => r.id));
  }

  private showRunRelic(source: RelicSource, ids: RelicId[]): void {
    const run = this.run!;
    if (source === 'starter') this.$('.cm-pick').hidden = true;
    const labels = source === 'starter' ? {
      tag: 'PROLOGUE · 启动调频',
      barTitle: '初始频段',
      title: '定调启动藏品',
      sub: '选择 1 件初始藏品确立本局构筑方向。',
      bg: '/stages/ring.png',
    } : source === 'prize' ? {
      tag: `${this.curNode?.ch ?? ''} · 中奖热线`,
      barTitle: '中奖热线 · 意外来电',
      title: '选择一件藏品带走',
      sub: `热线接通，听众数 +${LISTENERS_PRIZE}！`,
      bg: '/stages/tenkyuu.png',
      bonusBadge: `听众 +${LISTENERS_PRIZE}`,
    } : {
      tag: source === 'boss' ? 'BOSS DROP' : source === 'overclock' ? 'OVERCLOCK DROP' : 'ELITE DROP',
      barTitle: source === 'boss' ? '信号源突破' : source === 'overclock' ? '超频信号掉落' : '电波干扰击破',
      title: '选择一件藏品加入构筑',
      sub: '装配后即时生效，本局全程保留。',
      bg: '/stages/tenkyuu.png',
    };
    this.showRelicScene({
      ...labels,
      source,
      choices: ids.map(id => RELIC_BY_ID.get(id)!).filter(Boolean),
      allowSkip: source !== 'starter',
      allowReroll: source !== 'starter',
      onDone: picked => {
        if (picked) grantRelic(run, picked.id);
        if (source === 'boss') this.showFloorTransition();
        else if (source === 'prize') this.finishNode();
        else this.showMap();
      },
    });
  }

  /* ---------- 2. 午夜电台分叉选关地图 ---------- */
  private showMap(): void {
    this.renderMap();
    if (this.pendingOverload()) this.showEventScene(OVERLOAD_EVENT, 'map');
    else this.checkpoint({ kind: 'map' });
  }

  private renderMap(): void {
    const run = this.run!;
    this.stopBattle();
    this.clearOver();
    this.$('.cm-pick').hidden = true;
    this.$('.cm-battle').hidden = true;
    const host = this.$('.cm-map-host');
    host.hidden = false;
    if (!this.mapView) {
      this.mapView = new RadioMapView(run, {
        onEnter: (node, oc) => this.enterNode(node, oc),
        onDeck: () => this.openRunDeckModal(),
        onRelics: () => this.openRunRelicsModal(),
        onExit: () => this.showHome(),
      });
      host.innerHTML = '';
      host.appendChild(this.mapView.el);
    }
    this.mapView.update(run);
    requestAnimationFrame(() => { if (!host.hidden) this.mapView?.render(); });
  }

  private pendingOverload(): boolean {
    const run = this.run!;
    return run.noise >= 100 && !run.overloadDone;
  }

  private finishNode(): void {
    const run = this.run!;
    if (run.relics.includes('noise-transfuser') && run.noise >= NOISE_DISTORTED) healRun(run, 5);
    this.showMap();
  }

  private enterNode(node: MapNode, overclock: boolean): void {
    const run = this.run!;
    run.map.currentId = node.id;
    node.done = true;
    this.curNode = node;
    this.curOverclock = overclock;

    if (node.type === 'fight' || node.type === 'elite' || node.type === 'tower') {
      const ov = overclock ? addNoise(run, NOISE_OVERCLOCK) : false;
      this.ctx.sfx.ui('confirm');
      if (ov) {
        this.showEventScene(OVERLOAD_EVENT, 'battle');
      } else {
        void this.startNodeFight(node, overclock);
      }
      return;
    }

    this.ctx.sfx.ui('open');
    if (node.type === 'letter') {
      this.showEventScene(pickListenerEvent(run), 'node');
    } else if (node.type === 'hidden') {
      this.showEventScene(rollHiddenEvent(), 'node');
    } else if (node.type === 'ad') {
      this.showShopScene();
    } else if (node.type === 'request') {
      this.showRestScene();
    } else if (node.type === 'prize') {
      run.listeners += LISTENERS_PRIZE;
      this.showRunRelic('prize', rollRelicChoices(run.relics, run.hero, run.deck, run.noise, 3).map(r => r.id));
    }
  }

  /* ---------- 3. 战斗 ---------- */
  private async startNodeFight(node: MapNode, overclock: boolean, saved?: BattleStep): Promise<void> {
    if (!this.root.isConnected) return;
    const run = this.run!;
    this.stopBattle();
    this.curNode = node;
    this.curOverclock = overclock;
    const step = saved ?? newBattleStep(run, node, overclock);
    this.checkpoint(step);
    const gen = this.gen;
    this.clearOver();
    this.$('.cm-pick').hidden = true;
    this.$('.cm-map-host').hidden = true;
    this.$('.cm-battle').hidden = false;
    this.$('.cm-modal').hidden = true;
    this.inspect = '';
    this.hoverCard = -1;
    const load = this.$('.cm-load');
    load.hidden = false;
    this.$('.cm-units').innerHTML = '';
    this.$('.cm-inspector').hidden = true;
    this.$('.cm-mepop').hidden = true;
    this.$('.cm-relicpop').hidden = true;
    this.paintHand();

    const battle = restoreBattle(run, node, step);
    if (battle.phase === 'won' || battle.phase === 'lost') {
      this.$('.cm-battle').hidden = true;
      load.hidden = true;
      this.battle = battle;
      this.endFight();
      return;
    }
    const foes = battleFoes(step);
    const floorCfg = FLOOR_CONFIGS[Math.max(0, Math.min(MAX_FLOOR - 1, run.floor - 1))];
    const stage: StageData = { ...STAGES[0], id: `radio-${floorCfg.floor}`, name: floorCfg.name, image: floorCfg.stageImage };
    const cast = castOf(run, foes).map(c => dressCharacter(c));
    const srcs = [
      ...this.ctx.assetsFor(cast, stage),
      ...foes.filter(f => f.mob).map(f => `/musou/mobs/${f.mob}.png`),
      ...artSources([...run.deck, run.lCard]),
      ...extraAssetsOf(run),
    ];
    let R: typeof import('../render/renderer.ts');
    try {
      [, R] = await withLoadTimeout(Promise.all([
        this.ctx.preload(srcs), chunk(() => import('../render/renderer.ts')),
      ]));
    } catch (err) {
      if (gen !== this.gen) return;
      console.warn('午夜电台战斗加载失败', err);
      load.hidden = true;
      this.saveIssue ||= '战斗加载失败，可以继续挑战重试。';
      this.showHome();
      return;
    }
    if (gen !== this.gen) return;
    refreshArt();
    load.hidden = true;

    this.ending = false;
    this.battle = battle;
    this.sel = -1;
    this.target = battle.foes()[0]?.id ?? 1;
    this.game = new FightGame([dressCharacter(run.hero)], {
      mode: 'card', difficulty: 1, controllers: [null], stage,
      audio: this.ctx.sfx,
      createCard: g => (this.director = new CardDirector(g, battle, {
        shown: () => this.paintStatus(),
        idle: () => this.onIdle(),
        charOf: id => { const c = PLAYABLE_BY_ID.get(id); return c ? dressCharacter(c) : undefined; },
        relicPulse: id => this.pulseRelic(id),
        sound: (kind, n) => this.ctx.sfx.musou(kind, n),
        storySound: kind => this.ctx.sfx.story(kind),
      })),
      onBanner: (t, s) => this.banner(t, s),
    });
    this.applySpeed();
    this.renderer = new R.Renderer(this.$<HTMLCanvasElement>('.cm-stage canvas'), this.ctx.views, stage, this.ctx.images);
    this.paintRelicsHud();
    this.layout();
    this.paintAll();
    setRadioMusic('battle');
    const frame = (now: number) => {
      if (gen !== this.gen || !this.game || !this.renderer) return;
      this.game.advance(now);
      this.renderer.draw(this.game);
      if (this.bannerT && now > this.bannerT) { this.bannerT = 0; this.$('.cm-banner').classList.remove('on'); }
      if (this.tipT && now > this.tipT) { this.tipT = 0; this.$('.cm-tip').classList.remove('on'); }
      if (artPending() && this.idle() && now > this.artT) { this.artT = now + 1000; refreshArt(); this.paintHand(); }
      this.raf = requestAnimationFrame(frame);
    };
    this.raf = requestAnimationFrame(frame);
  }

  private stopBattle(music: 'menu' | null = 'menu'): void {
    this.gen++;
    cancelAnimationFrame(this.raf);
    cancelAnimationFrame(this.rewardRaf);
    this.raf = 0;
    this.rewardRaf = 0;
    this.game = null;
    this.renderer = null;
    this.director = null;
    this.battle = null;
    if (this.root.isConnected) setRadioMusic(music);
  }

  private onIdle(): void {
    const b = this.battle, d = this.director;
    if (!b || !d) return;
    const truth = b.snapshot();
    for (const t of truth) {
      const s = d.shown[t.id];
      if (!s || s.hp !== t.hp || s.alive !== t.alive) console.warn('[card] 显示与结算不一致', t.id, s, t);
    }
    d.shown = truth;
    if (!b.foes().some(f => f.id === this.target)) this.target = b.foes()[0]?.id ?? 0;
    this.paintAll();
    if ((b.phase === 'won' || b.phase === 'lost') && !this.ending) {
      this.ending = true;
      const gen = this.gen;
      setTimeout(() => { if (gen === this.gen) this.endFight(); }, b.phase === 'won' ? 900 : 1400);
    }
  }

  private endFight(): void {
    // Freeze the last battle frame statically so 60fps sim/canvas + backdrop-filter blur don't churn behind post-battle overlays.
    if (this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; }
    setRadioMusic('menu');
    const run = this.run!, b = this.battle!;
    run.turns += b.turn; run.dealt += b.dealt; run.played += b.played;
    run.hp = b.playerHp;
    run.maxHp = b.playerMaxHp;
    if (b.phase === 'lost') { this.showResult(false); return; }
    run.wins++;
    run.fight++;

    const nodeType = this.curNode?.type ?? 'fight';
    const isBoss = nodeType === 'tower';
    if (isBoss && run.floor >= MAX_FLOOR) { this.showResult(true); return; }

    const before: RewardSnapshot = {
      level: run.level,
      exp: run.exp,
      listeners: run.listeners,
      hp: run.hp,
      maxHp: run.maxHp,
    };

    const expGain = expForNode(run.floor, nodeType, this.curOverclock);
    const lvRes = gainExp(run, expGain);

    let relicRawHeal = 0;
    if (run.relics.includes('warm-thermos')) relicRawHeal += (nodeType === 'elite' || isBoss) ? 12 : 6;
    if (run.relics.includes('iron-reserve') && b.player.block > 0) relicRawHeal += 8;
    if (run.relics.includes('noise-transfuser') && run.noise >= NOISE_DISTORTED) relicRawHeal += 5;
    const relicHealRes = healRun(run, relicRawHeal);

    const baseLis = isBoss ? LISTENERS_ELITE + 25 : nodeType === 'elite' ? LISTENERS_ELITE : LISTENERS_FIGHT;
    const gainLis = Math.round(baseLis * (this.curOverclock ? 1.5 : 1)) + (run.relics.includes('illegal-amp') ? 30 : 0);
    run.listeners += gainLis;

    const rewardInfo = {
      gainLis,
      expGain,
      levelsGained: lvRes.levelsGained,
      healed: lvRes.healed + relicHealRes.healed,
      maxHpGain: lvRes.maxHpGain + relicHealRes.maxHpGain,
    };

    void this.showCardReward(before, rewardInfo);
  }

  private finishCardReward(overclock: boolean): void {
    const run = this.run!;
    const type = this.curNode?.type;
    const source = type === 'tower' ? 'boss' : overclock ? 'overclock' : type === 'elite' ? 'elite' : null;
    if (source) this.showRunRelic(source, rollRelicChoices(run.relics, run.hero, run.deck, run.noise, 3).map(r => r.id));
    else this.showMap();
  }

  /* ---------- 4. 节点全屏场景：战后选牌 / 藏品 / 来信事件 / 商店 / 点歌台 / 过层 ---------- */
  private clearOver(): void {
    cancelAnimationFrame(this.rewardRaf);
    this.rewardRaf = 0;
    for (const el of [...this.root.querySelectorAll('.cm-over, .cm-scene')]) el.remove();
    const map = this.$('.cm-map-host');
    map.inert = false;
    map.removeAttribute('aria-hidden');
    this.$('.cm-battle').querySelectorAll<HTMLElement>(':scope > [inert]').forEach(el => {
      el.inert = false;
      el.removeAttribute('aria-hidden');
    });
  }

  private mountScene(scene: HTMLElement): void {
    const map = this.$('.cm-map-host');
    const battle = this.$('.cm-battle');
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && (map.contains(focused) || battle.contains(focused))) focused.blur();
    map.inert = true;
    map.setAttribute('aria-hidden', 'true');
    if (!battle.hidden) {
      for (const el of battle.children) {
        if (!(el instanceof HTMLElement)) continue;
        el.inert = true;
        el.setAttribute('aria-hidden', 'true');
      }
      battle.appendChild(scene);
    } else {
      this.root.appendChild(scene);
    }
    fadeIn(scene);
    scene.querySelector<HTMLElement>('[data-act="leave-run"]')?.focus({ preventScroll: true });
  }

  private animateRewardStats(ov: HTMLElement, before: RewardSnapshot, after: RewardSnapshot): void {
    const lvlEl = ov.querySelector<HTMLElement>('[data-rw="lvl"]');
    const barEl = ov.querySelector<HTMLElement>('[data-rw="expbar"]');
    const expTxtEl = ov.querySelector<HTMLElement>('[data-rw="exptxt"]');
    const lisEl = ov.querySelector<HTMLElement>('[data-rw="lis"]');
    const hpEl = ov.querySelector<HTMLElement>('[data-rw="hp"]');
    const upBadge = ov.querySelector<HTMLElement>('[data-rw="up"]');

    const applyAt = (t: number) => {
      const k = 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
      const curExp = before.exp + (after.exp - before.exp) * k;
      let lv = before.level;
      while (lv < LEVEL_MAX && curExp >= expForNextLevel(lv)) lv++;
      if (lvlEl) lvlEl.textContent = `LV.${lv}`;
      if (upBadge && lv > before.level) upBadge.classList.add('on');
      if (barEl) barEl.style.width = `${expPercent(lv, curExp)}%`;
      if (expTxtEl) {
        expTxtEl.textContent = lv >= LEVEL_MAX
          ? `${Math.round(curExp)} / MAX`
          : `${Math.round(curExp)} / ${expForNextLevel(lv)}`;
      }
      if (lisEl) lisEl.textContent = String(Math.round(before.listeners + (after.listeners - before.listeners) * k));
      if (hpEl) {
        const curHp = Math.round(before.hp + (after.hp - before.hp) * k);
        const curMax = Math.round(before.maxHp + (after.maxHp - before.maxHp) * k);
        hpEl.textContent = `${curHp}/${curMax}`;
      }
    };

    if (reducedMotion()) {
      applyAt(1);
      return;
    }
    applyAt(0);
    const t0 = performance.now();
    const dur = 760;
    const tick = (now: number) => {
      if (!ov.isConnected) return;
      const p = Math.min(1, (now - t0) / dur);
      applyAt(p);
      if (p < 1) this.rewardRaf = requestAnimationFrame(tick);
    };
    this.rewardRaf = requestAnimationFrame(tick);
  }

  private async showCardReward(
    before: RewardSnapshot,
    info: RewardInfo,
    saved?: Extract<RunStep, { kind: 'reward' }>,
  ): Promise<void> {
    const run = this.run!;
    const step = saved ?? { kind: 'reward', before, info, cards: rewardsFor(run), overclock: this.curOverclock };
    this.checkpoint(step);
    const preloadOpts = async (cards: CardDef[]) => {
      const mates = [...new Set(cards.filter(d => d.assist).map(d => d.charId))].map(id => PLAYABLE_BY_ID.get(id)!).filter(Boolean);
      const srcs = [...(mates.length ? this.ctx.assetsFor(mates, STAGES[0]).filter(s => !s.startsWith('/stages/')) : []), ...artSources(cards)];
      if (srcs.length) await this.ctx.preload(srcs);
      refreshArt();
    };
    const gen = this.gen;
    this.clearOver();
    const loading = document.createElement('div');
    loading.className = 'cm-scene';
    loading.innerHTML = `${this.sceneBarHtml('CLEAR // 频道结算', '战斗奖励')}<span class="cm-reward-loading" role="status">LOADING</span>`;
    this.bindSceneBar(loading);
    this.mountScene(loading);
    await preloadOpts(step.cards);
    if (gen !== this.gen) return;

    const after: RewardSnapshot = {
      level: run.level,
      exp: run.exp,
      listeners: run.listeners,
      hp: run.hp,
      maxHp: run.maxHp,
    };

    const hpDeltaParts: string[] = [];
    if (info.healed > 0) hpDeltaParts.push(`+${info.healed} HP`);
    if (info.maxHpGain > 0) hpDeltaParts.push(`+${info.maxHpGain} 上限`);

    this.clearOver();
    const ov = document.createElement('div');
    ov.className = 'cm-scene cm-scene-reward';
    ov.innerHTML = `
      <div class="cm-scene-veil dark"></div>
      ${this.sceneBarHtml('CLEAR // 频道结算', `${NODE_LABELS[this.curNode?.type ?? 'fight']} 胜利`)}
      <div class="cm-rew-main">
        <div class="cm-rew-telemetry">
          <div class="cm-rew-block exp">
            <div class="rw-top">
              <span class="rw-lbl">CHANNEL HEAT</span>
              <b class="rw-lvl" data-rw="lvl">LV.${before.level}</b>
              <em class="rw-up" data-rw="up">LEVEL UP</em>
              <span class="rw-delta">+${info.expGain} EXP</span>
            </div>
            <div class="rw-track"><b data-rw="expbar"></b></div>
            <div class="rw-sub" data-rw="exptxt">${before.exp} / ${expForNextLevel(before.level)}</div>
          </div>
          <div class="cm-rew-block stat">
            <span class="rw-lbl">LISTENERS</span>
            <div class="rw-val-row">
              <b class="rw-num" data-rw="lis">${before.listeners}</b>
              <span class="rw-delta">+${info.gainLis}</span>
            </div>
          </div>
          <div class="cm-rew-block stat">
            <span class="rw-lbl">VITALITY</span>
            <div class="rw-val-row">
              <b class="rw-num" data-rw="hp">${before.hp}/${before.maxHp}</b>
              ${hpDeltaParts.length ? `<span class="rw-delta">${hpDeltaParts.join(' · ')}</span>` : ''}
            </div>
          </div>
        </div>

        <div class="cm-picks"></div>

        <div class="cm-btns">
          <button class="rm-action-btn ghost" type="button" data-r="reroll"><span>调频重随 (+${NOISE_REROLL}% 杂讯)</span></button>
          <button class="rm-action-btn ghost" type="button" data-r="skip"><span>跳过</span></button>
          <button class="rm-action-btn primary" type="button" data-r="take" disabled><span>拿这张</span></button>
        </div>
      </div>`;

    this.bindSceneBar(ov);
    const picks = ov.querySelector('.cm-picks')!;
    let chosen = -1;
    const renderCards = () => {
      chosen = -1;
      picks.innerHTML = '';
      (ov.querySelector('[data-r="take"]') as HTMLButtonElement).disabled = true;
      step.cards.forEach((d, i) => { const el = cardEl(d); el.dataset.pick = String(i); picks.appendChild(el); });
    };
    renderCards();
    let rerolling = false;
    ov.addEventListener('click', async e => {
      if (rerolling) return;
      const t = e.target as Element;
      const p = t.closest<HTMLElement>('[data-pick]');
      if (p) {
        chosen = Number(p.dataset.pick);
        for (const el of picks.querySelectorAll('.cf-card')) el.classList.toggle('sel', el === p);
        (ov.querySelector('[data-r="take"]') as HTMLButtonElement).disabled = false;
        this.ctx.sfx.ui('tap');
        return;
      }
      const r = t.closest<HTMLElement>('[data-r]')?.dataset.r;
      if (!r) return;
      e.stopPropagation();
      if (r === 'reroll') {
        rerolling = true;
        addNoise(run, NOISE_REROLL);
        this.syncSceneBar(ov);
        step.cards = rewardsFor(run);
        this.checkpoint(step);
        await preloadOpts(step.cards);
        if (!ov.isConnected) return;
        renderCards();
        rerolling = false;
        this.ctx.sfx.ui('tab');
        return;
      }
      takeReward(run, r === 'take' && chosen >= 0 ? step.cards[chosen] : null);
      this.ctx.sfx.ui(r === 'take' ? 'chime' : 'back');
      ov.remove();
      this.finishCardReward(step.overclock);
    });
    this.mountScene(ov);
    this.animateRewardStats(ov, before, after);
  }

  private showRelicScene(cfg: {
    source: RelicSource;
    tag: string;
    barTitle?: string;
    title: string;
    sub: string;
    bg: string;
    bonusBadge?: string;
    choices: RelicDef[];
    allowSkip: boolean;
    allowReroll: boolean;
    onDone: (picked: RelicDef | null) => void;
  }): void {
    const run = this.run!;
    this.clearOver();
    let choices = cfg.choices;
    const saveChoices = () => this.checkpoint({ kind: 'relic', source: cfg.source, choices: choices.map(r => r.id) });
    saveChoices();
    let chosen = -1;
    const ov = document.createElement('div');
    ov.className = 'cm-scene cm-scene-relic';
    ov.innerHTML = `
      <div class="cm-scene-bg" style="background-image:url('${staticUrl(cfg.bg)}')"></div>
      <div class="cm-scene-veil"></div>
      ${this.sceneBarHtml(cfg.tag, cfg.barTitle ?? cfg.title)}
      <div class="cm-rew-main">
        <div class="cm-relic-head">
          ${cfg.bonusBadge ? `<span class="cm-bonus-pill">${esc(cfg.bonusBadge)}</span>` : ''}
          <h2>${esc(cfg.title)}</h2>
          <p>${esc(cfg.sub)}</p>
        </div>
        <div class="cm-picks cm-relic-picks"></div>
        <div class="cm-btns">
          ${cfg.allowReroll ? `<button class="rm-action-btn ghost" type="button" data-rk="reroll"><span>调频重随 (+${NOISE_REROLL}% 杂讯)</span></button>` : ''}
          ${cfg.allowSkip ? `<button class="rm-action-btn ghost" type="button" data-rk="skip"><span>放弃</span></button>` : ''}
          <button class="rm-action-btn primary" type="button" data-rk="take" disabled><span>装配藏品</span></button>
        </div>
      </div>`;
    this.bindSceneBar(ov);
    const grid = ov.querySelector('.cm-relic-picks')!;
    const render = () => {
      chosen = -1;
      (ov.querySelector('[data-rk="take"]') as HTMLButtonElement).disabled = true;
      grid.innerHTML = '';
      choices.forEach((r, i) => grid.appendChild(relicCardEl(r, i)));
    };
    render();
    ov.addEventListener('click', e => {
      const t = e.target as Element;
      const rc = t.closest<HTMLElement>('[data-ri]');
      if (rc) {
        chosen = Number(rc.dataset.ri);
        for (const el of grid.querySelectorAll('.cm-rcard-card')) el.classList.toggle('sel', el === rc);
        (ov.querySelector('[data-rk="take"]') as HTMLButtonElement).disabled = false;
        this.ctx.sfx.ui('tap');
        return;
      }
      const act = t.closest<HTMLElement>('[data-rk]')?.dataset.rk;
      if (!act) return;
      e.stopPropagation();
      if (act === 'reroll') {
        addNoise(run, NOISE_REROLL);
        this.syncSceneBar(ov);
        choices = rollRelicChoices(run.relics, run.hero, run.deck, run.noise, 3);
        saveChoices();
        render();
        this.ctx.sfx.ui('tab');
        return;
      }
      this.ctx.sfx.ui(act === 'take' ? 'chime' : 'back');
      ov.remove();
      cfg.onDone(act === 'take' && chosen >= 0 ? choices[chosen] : null);
    });
    this.mountScene(ov);
  }

  private showEventScene(ev: RadioEvent, next: EventNext, savedResult?: EventResult): void {
    const run = this.run!;
    this.clearOver();
    const step: Extract<RunStep, { kind: 'event' }> = { kind: 'event', id: ev.id, next, result: savedResult };
    this.checkpoint(step);
    const bg = ev.bg ?? '/stages/ring.png';
    const ov = document.createElement('div');
    ov.className = `cm-scene cm-scene-event${ev.tone === 'overload' ? ' is-overload' : ev.tone === 'hidden' ? ' is-hidden' : ''}`;
    ov.classList.toggle('has-artwork', ev.id === 'anon-tape');
    ov.innerHTML = `
      <div class="cm-scene-bg" style="background-image:url('${staticUrl(bg)}')"></div>
      <div class="cm-scene-veil"></div>
      ${this.sceneBarHtml(ev.tag, ev.title)}
      <div class="cm-ev-split">
        <div class="cm-ev-left">
          <span class="cm-ev-tag">${esc(ev.tag)} · 杂讯 ${run.noise}%</span>
          <h2>${esc(ev.title)}</h2>
          <p class="cm-ev-body">${esc(ev.body)}</p>
        </div>
        <div class="cm-ev-right">
          <div class="cm-ev-choices">
            ${ev.choices.map((c, i) => {
              const dis = c.disabled?.(run) ? 'disabled' : '';
              return `<button class="cm-choice ${c.tone ?? 'safe'}" type="button" data-ec="${i}" ${dis}>
                <div class="ch-stripe"></div>
                <div class="ch-txt">
                  <b>${esc(c.label)}</b>
                  <span>${esc(c.effectText)}</span>
                </div>
                <div class="ch-mark"></div>
              </button>`;
            }).join('')}
          </div>
          <div class="cm-ev-confirm-row">
            <button class="rm-action-btn primary" type="button" data-ev-act="confirm" disabled><span>确认选择</span></button>
          </div>
          <div class="cm-ev-result" hidden>
            <div class="cm-ev-res"></div>
            <div class="cm-ev-gained"></div>
            <div class="cm-ev-confirm-row">
              <button class="rm-action-btn primary" type="button" data-ev-act="ok"><span>继续调台</span></button>
            </div>
          </div>
        </div>
      </div>`;
    this.bindSceneBar(ov);

    let selIdx = -1;
    const confirmBtn = ov.querySelector<HTMLButtonElement>('[data-ev-act="confirm"]')!;
    const choicesBox = ov.querySelector<HTMLElement>('.cm-ev-choices')!;
    const confirmRow = ov.querySelector<HTMLElement>('.cm-ev-confirm-row')!;
    const resultWrap = ov.querySelector<HTMLElement>('.cm-ev-result')!;
    const resText = ov.querySelector<HTMLElement>('.cm-ev-res')!;
    const gainedBox = ov.querySelector<HTMLElement>('.cm-ev-gained')!;

    const renderOutcome = (res: EventResult) => {
        choicesBox.hidden = true;
        confirmRow.hidden = true;
        resText.textContent = res.summary;
        gainedBox.innerHTML = '';
        if (res.gainedRelic) {
          const rel = RELIC_BY_ID.get(res.gainedRelic);
          if (rel) {
            gainedBox.innerHTML = `
              <div class="cm-gained-relic">
                <span class="gr-back" aria-hidden="true"></span>
                <span class="gr-wire" aria-hidden="true"></span>
                <div class="gr-face">
                  <div class="gr-ico"><img src="${staticUrl(rel.icon)}" alt=""></div>
                  <div class="gr-body">
                    <b>${esc(rel.name)}</b>
                    <div class="gr-rule" aria-hidden="true"></div>
                    <p>${esc(rel.desc)}</p>
                  </div>
                </div>
              </div>`;
          }
        }
        if (res.gainedCards?.length) {
          const cards = res.gainedCards;
          const row = document.createElement('div');
          row.className = 'cm-gained-cards';
          for (const c of cards) row.appendChild(cardEl(c));
          gainedBox.appendChild(row);
          void this.ctx.preload(artSources(cards)).then(() => {
            if (!row.isConnected) return;
            refreshArt();
            row.replaceChildren(...cards.map(card => cardEl(card)));
          });
        }
        resultWrap.hidden = false;
        this.syncSceneBar(ov);
        this.mapView?.update(run);
    };
    if (savedResult) renderOutcome(savedResult);

    ov.addEventListener('click', e => {
      const t = e.target as Element;
      const choiceBtn = t.closest<HTMLButtonElement>('[data-ec]');
      if (choiceBtn && !choiceBtn.disabled && !step.result) {
        selIdx = Number(choiceBtn.dataset.ec);
        for (const el of choicesBox.querySelectorAll('.cm-choice')) el.classList.toggle('sel', el === choiceBtn);
        confirmBtn.disabled = false;
        this.ctx.sfx.ui('tap');
        return;
      }
      const act = t.closest<HTMLElement>('[data-ev-act]')?.dataset.evAct;
      if (!act) return;
      e.stopPropagation();
      if (act === 'confirm' && !step.result) {
        const choice = ev.choices[selIdx];
        if (!choice || choice.disabled?.(run)) return;
        step.result = choice.apply(run, Math.random);
        this.checkpoint(step);
        this.ctx.sfx.ui('chime');
        renderOutcome(step.result);
        return;
      }
      if (act === 'ok' && step.result) {
        ov.remove();
        this.ctx.sfx.ui('confirm');
        if (step.result.triggerOverload && this.pendingOverload()) this.showEventScene(OVERLOAD_EVENT, next);
        else if (next === 'battle' && this.curNode) void this.startNodeFight(this.curNode, true);
        else if (next === 'node') this.finishNode();
        else this.showMap();
      }
    });
    this.mountScene(ov);
  }

  private showFloorTransition(saved?: ReturnType<typeof advanceFloor>): void {
    const run = this.run!;
    this.stopBattle();
    this.clearOver();
    this.$('.cm-battle').hidden = true;
    this.$('.cm-map-host').hidden = false;
    const adv = saved ?? advanceFloor(run);
    this.checkpoint({ kind: 'floor', advance: adv });
    this.mapView?.update(run);

    const floorCfg = FLOOR_CONFIGS[Math.max(0, Math.min(MAX_FLOOR - 1, adv.floor - 1))];
    const bossNode = run.map.nodes[run.map.nodes.length - 1];
    const avatars = (bossNode?.previewIds ?? []).map(pid => {
      if (pid.startsWith('mob:')) {
        const kind = pid.slice(4) as MobKind;
        return `<div class="fb-mob">${mobFaceHtml(kind, staticUrl(`/musou/mobs/${kind}.png`))}</div>`;
      }
      return `<img src="${staticUrl(`/avatars/${pid}.png`)}" alt="">`;
    }).join('');

    const ov = document.createElement('div');
    ov.className = 'cm-scene cm-scene-floor';
    ov.innerHTML = `
      <div class="cm-scene-bg" style="background-image:url('${staticUrl(floorCfg.stageImage)}')"></div>
      <div class="cm-scene-veil"></div>
      ${this.sceneBarHtml(`FLOOR ${adv.floor}/${MAX_FLOOR}`, adv.floorName)}
      <div class="cm-ev-split">
        <div class="cm-ev-left">
          <span class="cm-ev-tag">FLOOR ${adv.floor}/${MAX_FLOOR} · ${esc(adv.floorName)}</span>
          <h2>进入下一午夜时段</h2>
          <p class="cm-ev-body">深入深夜电波后，环境杂讯自动上升 <b>+${adv.noiseAdded}%</b>（当前 ${run.noise}%）。</p>
        </div>
        <div class="cm-ev-right">
          <div class="cm-floor-boss">
            <span class="fb-back" aria-hidden="true"></span>
            <span class="fb-wire" aria-hidden="true"></span>
            <div class="fb-face">
              <span class="fb-lbl">本层信号源预告</span>
              <div class="fb-head">
                <div class="fb-avs">${avatars}</div>
                <div class="fb-info">
                  <b>${esc(adv.bossName)}</b>
                  <em>【${esc(adv.bossGimmickName)}】</em>
                </div>
              </div>
              <div class="fb-rule" aria-hidden="true"></div>
              <p>${esc(adv.bossDesc)}</p>
            </div>
          </div>
          <div class="cm-ev-confirm-row">
            <button class="rm-action-btn primary" type="button" data-fl="go"><span>切入 ${esc(adv.floorName)}</span></button>
          </div>
        </div>
      </div>`;
    this.bindSceneBar(ov);
    ov.addEventListener('click', e => {
      if (!(e.target as Element).closest('[data-fl="go"]')) return;
      e.stopPropagation();
      this.ctx.sfx.ui('confirm');
      ov.remove();
      this.showMap();
    });
    this.mountScene(ov);
  }

  private showShopScene(saved?: Extract<RunStep, { kind: 'shop' }>): void {
    const run = this.run!;
    this.clearOver();
    const step: Extract<RunStep, { kind: 'shop' }> = saved ?? { kind: 'shop', shop: buildShop(run) };
    this.checkpoint(step);
    let shop = step.shop;
    const ov = document.createElement('div');
    ov.className = 'cm-scene cm-scene-shop has-artwork';
    ov.innerHTML = this.sceneBarHtml('AD BREAK · 插播广告', '午夜器材店');
    let rendering = 0;

    const render = async () => {
      const request = ++rendering;
      await this.ctx.preload(artSources(shop.cards.map(x => x.card)));
      if (request !== rendering || !ov.isConnected) return;
      refreshArt();
      const drinkHealAmt = Math.round(run.maxHp * shop.drink.healRatio);
      ov.innerHTML = `
        <div class="cm-scene-bg" style="background-image:url('${staticUrl('/cards/scenes/gear-shop.webp')}')"></div>
        <div class="cm-scene-veil shop"></div>
        ${this.sceneBarHtml('AD BREAK · 插播广告', '午夜器材店')}
        <div class="cm-shop-layout">
          <div class="cm-shop-shelves">
            <div class="cm-shop-sec">
              <div class="cm-shop-sec-head"><span>BROADCAST CARDS</span><small>精选曲谱卡组</small></div>
              <div class="cm-shop-cards"></div>
            </div>
            <div class="cm-shop-sec">
              <div class="cm-shop-sec-head"><span>RADIO GEAR</span><small>后台改装藏品</small></div>
              <div class="cm-shop-relics">
                ${shop.relics.map((it, i) => {
                  const cant = it.sold || run.listeners < it.price;
                  return `<button class="cm-shop-relic${it.sold ? ' sold' : ''}" type="button" data-sr="${i}" ${cant ? 'disabled' : ''}>
                    <span class="sr-back" aria-hidden="true"></span>
                    <span class="sr-wire" aria-hidden="true"></span>
                    <div class="sr-face">
                      <div class="sr-ico"><img src="${staticUrl(it.relic.icon)}" alt=""></div>
                      <div class="sr-body">
                        <div class="sr-top"><b>${esc(it.relic.name)}</b><span class="sr-price${!it.sold && run.listeners < it.price ? ' poor' : ''}">${it.sold ? '已购' : `${it.price} 听众`}</span></div>
                        <div class="sr-rule" aria-hidden="true"></div>
                        <p>${esc(it.relic.desc)}</p>
                      </div>
                    </div>
                    ${it.sold ? '<span class="cm-sold-stamp">SOLD OUT</span>' : ''}
                  </button>`;
                }).join('')}
              </div>
            </div>
          </div>

          <aside class="cm-shop-service">
            <div class="cm-shop-wallet">
              <span>LISTENERS BALANCE</span>
              <b>${run.listeners}</b>
            </div>
            <button class="cm-shop-svc" type="button" data-sh="drink" ${shop.drink.sold || run.listeners < shop.drink.price ? 'disabled' : ''}>
              <div><b>后台热饮补给</b><span>${shop.drink.sold ? '本店已购买' : `回复 ${drinkHealAmt} 体力`}</span></div>
              <em class="${!shop.drink.sold && run.listeners < shop.drink.price ? 'poor' : ''}">${shop.drink.sold ? 'SOLD' : `${shop.drink.price}`}</em>
            </button>
            <button class="cm-shop-svc" type="button" data-sh="remove" ${shop.removed || run.listeners < shop.removePrice || run.deck.length <= 4 ? 'disabled' : ''}>
              <div><b>销毁一张牌</b><span>${shop.removed ? '本店已销毁' : '精简牌组节奏'}</span></div>
              <em class="${!shop.removed && run.listeners < shop.removePrice ? 'poor' : ''}">${shop.removed ? 'SOLD' : `${shop.removePrice}`}</em>
            </button>
            <div class="cm-shop-actions">
              <button class="rm-action-btn ghost" type="button" data-sh="reroll"><span>换一批 (+${NOISE_REROLL}% 杂讯)</span></button>
              <button class="rm-action-btn primary" type="button" data-sh="leave"><span>离开商店</span></button>
            </div>
          </aside>
        </div>`;

      const cardRow = ov.querySelector('.cm-shop-cards')!;
      shop.cards.forEach((it, i) => {
        const wrap = document.createElement('div');
        wrap.className = 'cm-shop-item' + (it.sold ? ' sold' : '');
        const cardWrap = document.createElement('div');
        cardWrap.className = 'cm-shop-card-box';
        cardWrap.appendChild(cardEl(it.card));
        if (it.sold) {
          const st = document.createElement('span');
          st.className = 'cm-sold-stamp';
          st.textContent = 'SOLD OUT';
          cardWrap.appendChild(st);
        }
        wrap.appendChild(cardWrap);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'rm-action-btn price' + (!it.sold && run.listeners < it.price ? ' poor' : '');
        btn.dataset.sc = String(i);
        btn.disabled = it.sold || run.listeners < it.price;
        btn.innerHTML = `<span>${it.sold ? '已购' : `${it.price} 听众`}</span>`;
        wrap.appendChild(btn);
        cardRow.appendChild(wrap);
      });
    };

    this.bindSceneBar(ov);
    const openRemove = () => {
      step.removing = true;
      this.checkpoint(step);
      this.openDeckPickModal('选择一张牌销毁', () => true, idx => {
        run.listeners -= shop.removePrice;
        run.removeCount++;
        shop.removed = true;
        step.removing = false;
        run.deck.splice(idx, 1);
        this.checkpoint(step);
        this.ctx.sfx.ui('confirm');
        void render();
      });
    };
    ov.addEventListener('click', e => {
      const t = e.target as Element;
      const sc = t.closest<HTMLElement>('[data-sc]')?.dataset.sc;
      if (sc !== undefined) {
        const it = shop.cards[Number(sc)];
        if (it && !it.sold && run.listeners >= it.price) {
          run.listeners -= it.price;
          it.sold = true;
          takeReward(run, it.card);
          this.checkpoint(step);
          this.ctx.sfx.ui('buy');
          void render();
        }
        return;
      }
      const sr = t.closest<HTMLElement>('[data-sr]')?.dataset.sr;
      if (sr !== undefined) {
        const it = shop.relics[Number(sr)];
        if (it && !it.sold && run.listeners >= it.price) {
          run.listeners -= it.price;
          it.sold = true;
          grantRelic(run, it.relic.id);
          this.checkpoint(step);
          this.ctx.sfx.ui('buy');
          void render();
        }
        return;
      }
      const sh = t.closest<HTMLElement>('[data-sh]')?.dataset.sh;
      if (!sh) return;
      e.stopPropagation();
      if (sh === 'reroll') {
        addNoise(run, NOISE_REROLL);
        shop = step.shop = buildShop(run);
        this.checkpoint(step);
        this.ctx.sfx.ui('tab');
        void render();
      } else if (sh === 'drink') {
        if (!shop.drink.sold && run.listeners >= shop.drink.price) {
          run.listeners -= shop.drink.price;
          shop.drink.sold = true;
          healRun(run, Math.round(run.maxHp * shop.drink.healRatio));
          this.checkpoint(step);
          this.ctx.sfx.ui('buy');
          void render();
        }
      } else if (sh === 'remove') {
        if (!shop.removed && run.listeners >= shop.removePrice && run.deck.length > 4) openRemove();
      } else if (sh === 'leave') {
        ov.remove();
        this.ctx.sfx.ui('back');
        this.finishNode();
      }
    });
    this.mountScene(ov);
    void render();
    if (step.removing) openRemove();
  }

  private showRestScene(saved?: Extract<RunStep, { kind: 'rest' }>): void {
    const run = this.run!;
    this.clearOver();
    const hasReserve = run.relics.includes('iron-reserve');
    const reserveHint = hasReserve ? `（${esc(RELIC_BY_ID.get('iron-reserve')!.name)}顺带回复 15% 体力）` : '';
    const canUp = run.deck.some(c => !c.plus && c.rarity !== 'status');
    const step: Extract<RunStep, { kind: 'rest' }> = saved ?? { kind: 'rest' };
    this.checkpoint(step);

    const ov = document.createElement('div');
    ov.className = 'cm-scene cm-scene-event';
    ov.innerHTML = `
      <div class="cm-scene-bg" style="background-image:url('${staticUrl('/stages/ring-cafe.png')}')"></div>
      <div class="cm-scene-veil"></div>
      ${this.sceneBarHtml('REQUEST · 点歌台休整', '深夜点歌台')}
      <div class="cm-ev-split">
        <div class="cm-ev-left">
          <span class="cm-ev-tag">REQUEST · 点歌台休整</span>
          <h2>深夜点歌台</h2>
          <p class="cm-ev-body">趁着片尾曲的间隙喘口气。当前体力 ${run.hp}/${run.maxHp} · 当前杂讯 ${run.noise}%。</p>
        </div>
        <div class="cm-ev-right">
          <div class="cm-ev-choices">
            <button class="cm-choice safe" type="button" data-rest="heal">
              <div class="ch-stripe"></div>
              <div class="ch-txt"><b>点播舒缓曲目</b><span>回复 35% 最大体力（+${Math.round(run.maxHp * 0.35)}）</span></div>
              <div class="ch-mark"></div>
            </button>
            <button class="cm-choice safe" type="button" data-rest="up" ${canUp ? '' : 'disabled'}>
              <div class="ch-stripe"></div>
              <div class="ch-txt"><b>混音室重录</b><span>选择牌组中 1 张牌升级为 +${reserveHint}</span></div>
              <div class="ch-mark"></div>
            </button>
            <button class="cm-choice safe" type="button" data-rest="clean">
              <div class="ch-stripe"></div>
              <div class="ch-txt"><b>校准消噪</b><span>杂讯 −${NOISE_CLEANSE}% · 并从牌组移除 1 张牌${reserveHint}</span></div>
              <div class="ch-mark"></div>
            </button>
          </div>
          <div class="cm-ev-confirm-row">
            <button class="rm-action-btn primary" type="button" data-rest-confirm="go" disabled><span>确认点播</span></button>
          </div>
        </div>
      </div>`;
    this.bindSceneBar(ov);

    let selRest = '';
    const confirmBtn = ov.querySelector<HTMLButtonElement>('[data-rest-confirm]')!;
    const choicesBox = ov.querySelector<HTMLElement>('.cm-ev-choices')!;

    const openRestPick = (pick: 'up' | 'clean') => {
      step.pick = pick;
      this.checkpoint(step);
      if (pick === 'up') {
        this.openDeckPickModal('选择一张牌升级为 +', c => !c.plus && c.rarity !== 'status', idx => {
          run.deck[idx] = upgradeCard(run.deck[idx]);
          if (hasReserve) healRun(run, Math.round(run.maxHp * 0.15));
          this.ctx.sfx.ui('chime');
          this.showMap();
        });
      } else {
        this.openDeckPickModal('校准消噪 · 选择一张牌移除', () => true, idx => {
          addNoise(run, -NOISE_CLEANSE);
          if (hasReserve) healRun(run, Math.round(run.maxHp * 0.15));
          run.deck.splice(idx, 1);
          this.ctx.sfx.ui('chime');
          this.showMap();
        });
      }
    };

    ov.addEventListener('click', e => {
      const t = e.target as Element;
      const choiceBtn = t.closest<HTMLButtonElement>('[data-rest]');
      if (choiceBtn && !choiceBtn.disabled) {
        selRest = choiceBtn.dataset.rest!;
        for (const el of choicesBox.querySelectorAll('.cm-choice')) el.classList.toggle('sel', el === choiceBtn);
        confirmBtn.disabled = false;
        this.ctx.sfx.ui('tap');
        return;
      }
      if (!t.closest('[data-rest-confirm]') || !selRest) return;
      e.stopPropagation();
      if (selRest === 'heal') {
        healRun(run, Math.round(run.maxHp * 0.35));
        this.ctx.sfx.ui('chime');
        ov.remove();
        this.showMap();
      } else if (selRest === 'up') {
        openRestPick('up');
      } else if (selRest === 'clean') {
        if (run.deck.length <= 4) {
          addNoise(run, -NOISE_CLEANSE);
          if (hasReserve) healRun(run, Math.round(run.maxHp * 0.15));
          this.ctx.sfx.ui('chime');
          ov.remove();
          this.showMap();
          return;
        }
        openRestPick('clean');
      }
    });
    this.mountScene(ov);
    if (step.pick) openRestPick(step.pick);
  }

  private openDeckPickModal(titleText: string, filter: (c: CardDef) => boolean, onPick: (idx: number) => void): void {
    const run = this.run!;
    const modal = this.$('.cm-modal');
    modal.querySelector('.cm-modal-tag')!.textContent = 'DECK SELECT';
    modal.querySelector('h2')!.textContent = titleText;
    const grid = modal.querySelector('.cm-modal-grid')!;
    grid.className = 'cm-modal-grid is-cards';
    grid.innerHTML = '';
    void this.ctx.preload(artSources(run.deck)).then(() => { refreshArt(); });
    run.deck.forEach((c, idx) => {
      if (!filter(c)) return;
      const el = cardEl(c);
      el.classList.add('pickable');
      el.onclick = () => {
        modal.hidden = true;
        onPick(idx);
      };
      grid.appendChild(el);
    });
    modal.hidden = false;
    fadeIn(modal);
  }

  private closeModal(): void {
    this.$('.cm-modal').hidden = true;
    if (this.step?.kind === 'shop' && this.step.removing) {
      this.step.removing = false;
      this.checkpoint(this.step);
    }
    if (this.step?.kind === 'rest' && this.step.pick) {
      delete this.step.pick;
      this.checkpoint(this.step);
    }
  }

  private showResult(win: boolean): void {
    const run = this.run!;
    const unlocked = !this.debugging && finishRadioRun(this.save, run, win);
    this.step = null;
    if (!this.debugging) this.persist(unlocked);
    this.clearOver();
    const ov = document.createElement('div');
    ov.className = 'cm-scene cm-scene-result';
    const badge = win && run.noise >= 100 ? '【午夜过载通关】' : '';
    ov.innerHTML = `
      <div class="cm-scene-bg" style="background-image:url('${staticUrl('/stages/tenkyuu.png')}')"></div>
      <div class="cm-scene-veil"></div>
      <div class="cm-result-box">
        <span class="rb-back" aria-hidden="true"></span>
        <span class="rb-wire" aria-hidden="true"></span>
        <div class="cm-result-face">
          <div class="cm-result-head">
            <img src="${staticUrl(avatarPath(dressCharacter(run.hero)))}" alt="">
            <div>
              <span class="cm-ev-tag">${win ? 'ON AIR // SIGNAL FOUND' : 'OFF AIR // SIGNAL LOST'}</span>
              <h2>${win ? '演出成功 · 寻得信号源' : '信号中断 · 演出谢幕'}</h2>
              <p>${esc(run.hero.name)} · ${win ? '穿透全部 5 个深夜频段' : `止步于第 ${run.floor}/${MAX_FLOOR} 层「${NODE_LABELS[this.curNode?.type ?? 'fight']}」`}${badge ? ` <b>${badge}</b>` : ''}</p>
              ${unlocked ? `<p>已解锁难度 ${this.save.unlocked}</p>` : ''}
            </div>
          </div>
          <div class="cm-result-stats">
            <div><span>热度等级</span><b>LV.${run.level}</b></div>
            <div><span>最大体力</span><b>${run.maxHp}</b></div>
            <div><span>听众数</span><b>${run.listeners}</b></div>
            <div><span>总回合</span><b>${run.turns}</b></div>
            <div><span>造成伤害</span><b>${run.dealt}</b></div>
            <div><span>出牌数</span><b>${run.played}</b></div>
            <div><span>牌组</span><b>${run.deck.length} 张</b></div>
            <div><span>杂讯</span><b>${run.noise}%</b></div>
          </div>
          <div class="cm-result-relics">
            ${run.relics.length ? run.relics.map(id => {
              const r = RELIC_BY_ID.get(id);
              return r ? `<div class="cm-result-relic" title="${esc(r.name)}：${esc(r.desc)}"><img src="${staticUrl(r.icon)}" alt=""><span>${esc(r.name)}</span></div>` : '';
            }).join('') : '<span class="cm-empty-txt">本局未装配藏品</span>'}
          </div>
          <div class="cm-btns">
            <button class="rm-action-btn primary" type="button" data-r="again"><span>再来一局</span></button>
            <button class="rm-action-btn ghost" type="button" data-r="exit"><span>返回</span></button>
          </div>
        </div>
      </div>`;
    ov.addEventListener('click', e => {
      const r = (e.target as Element).closest<HTMLElement>('[data-r]')?.dataset.r;
      if (!r) return;
      e.stopPropagation();
      this.showHome();
      if (r === 'again') this.showPick();
    });
    this.ctx.sfx.ui(win ? 'chime' : 'back');
    this.mountScene(ov);
  }

  /* ---------- 5. 战斗输入与 HUD ---------- */
  private onClick = (e: MouseEvent): void => {
    const t = e.target as Element;
    const act = t.closest<HTMLElement>('[data-act]')?.dataset.act;
    if (act === 'exit') { this.exit(); return; }
    if (act === 'home' || act === 'leave-run') { this.showHome(); return; }
    if (act === 'resume') { this.ctx.sfx.ui('confirm'); this.resume(); return; }
    if (act === 'difficulty') {
      this.previewTier = this.save.difficulty;
      this.ctx.sfx.ui('open');
      this.showRadioMenu('difficulty');
      return;
    }
    const tier = t.closest<HTMLElement>('[data-tier]');
    if (tier) {
      this.previewTier = Number(tier.dataset.tier);
      this.ctx.sfx.ui('tap');
      this.$('.cm-radio-menu').innerHTML = radioDifficulty(this.previewTier, this.save.unlocked);
      this.$<HTMLButtonElement>(`[data-tier="${this.previewTier}"]`).focus({ preventScroll: true });
      return;
    }
    if (act === 'difficulty-confirm') {
      if (this.previewTier <= this.save.unlocked) {
        this.save.difficulty = this.previewTier;
        this.persist();
        this.ctx.sfx.ui('confirm');
        this.showHome();
      }
      return;
    }
    if (act === 'catalog') { this.ctx.sfx.ui('open'); this.showRadioMenu('catalog'); return; }
    const collection = t.closest<HTMLElement>('[data-collection]');
    if (collection) { this.ctx.sfx.ui('tap'); this.selectCollection(Number(collection.dataset.collection)); return; }
    if (act === 'discard-open') {
      const dialog = this.$<HTMLDialogElement>('.cm-radio-confirm');
      dialog.showModal();
      fadeIn(dialog);
      return;
    }
    if (act === 'discard-close') { this.$<HTMLDialogElement>('.cm-radio-confirm').close(); return; }
    if (act === 'discard') {
      this.save.active = null;
      this.persist();
      this.showHome();
      return;
    }
    if (act === 'pick-start') { this.ctx.sfx.ui('confirm'); this.startRun(this.pickedHeroId); return; }
    if (act === 'end') { this.endTurn(); return; }
    if (act === 'close-modal') { this.closeModal(); return; }
    const modal = this.$('.cm-modal');
    if (!modal.hidden && t === modal) { this.closeModal(); return; }
    const sp = t.closest<HTMLElement>('[data-speed]');
    if (sp) { this.speed = Number(sp.dataset.speed) as 0 | 1 | 2; try { localStorage.setItem(SPEED_KEY, String(this.speed)); } catch { /* */ } this.applySpeed(); this.paintSpeed(); this.ctx.sfx.ui('tab'); return; }
    const pile = t.closest<HTMLElement>('[data-pile]')?.dataset.pile as 'deck' | 'draw' | 'discard' | undefined;
    if (pile) { this.openPileModal(pile); this.ctx.sfx.ui('tab'); return; }
    const hero = t.closest<HTMLElement>('[data-hero]')?.dataset.hero;
    if (hero) { this.selectPickHero(hero); this.ctx.sfx.ui('tap'); return; }
    const relicBtn = t.closest<HTMLElement>('[data-relic]');
    if (relicBtn) {
      const id = relicBtn.dataset.relic as RelicId;
      this.inspect = this.inspect === 'relic' && this.inspectRelic === id ? '' : 'relic';
      this.inspectRelic = this.inspect === 'relic' ? id : '';
      this.paintPopovers();
      this.ctx.sfx.ui('tick');
      return;
    }
    const slot = t.closest<HTMLElement>('.cm-hand .slot');
    if (slot) { this.tapCard(Number(slot.dataset.i)); return; }
    const unit = t.closest<HTMLElement>('.cm-unit');
    if (unit) { this.tapUnit(Number(unit.dataset.uid)); return; }
    if (!t.closest('.cm-popover') && this.battle) {
      let changed = false;
      if (this.sel >= 0) { this.sel = -1; this.paintHand(); changed = true; }
      if (this.inspect) { this.inspect = ''; this.inspectRelic = ''; changed = true; }
      if (changed) this.paintStatus();
    }
  };

  private onRelicOver = (e: PointerEvent): void => {
    if (isTouch() || e.pointerType === 'touch' || !this.battle) return;
    const btn = (e.target as Element).closest<HTMLElement>('[data-relic]');
    if (!btn) return;
    const id = btn.dataset.relic as RelicId;
    if (this.inspect !== 'relic' || this.inspectRelic !== id) {
      this.inspect = 'relic';
      this.inspectRelic = id;
      this.paintPopovers();
    }
  };

  private onRelicOut = (e: PointerEvent): void => {
    if (isTouch() || e.pointerType === 'touch' || !this.battle) return;
    const btn = (e.target as Element).closest<HTMLElement>('[data-relic]');
    if (!btn) return;
    const rel = e.relatedTarget as Element | null;
    if (rel && rel.closest('[data-relic]') === btn) return;
    if (this.inspect === 'relic') {
      this.inspect = '';
      this.inspectRelic = '';
      this.paintPopovers();
    }
  };

  private onUnitOver = (e: PointerEvent): void => {
    if (isTouch() || e.pointerType === 'touch' || !this.battle || !this.idle()) return;
    const unit = (e.target as Element).closest<HTMLElement>('.cm-unit');
    if (!unit) return;
    const id = Number(unit.dataset.uid);
    if (id === 0) {
      if (this.sel < 0 && this.inspect !== 'me') { this.inspect = 'me'; this.paintPopovers(); this.paintUnits(); }
      return;
    }
    const u = this.battle.unit(id);
    if (!u || !u.alive) return;
    if (this.target !== id || this.inspect !== 'foe') {
      this.target = id;
      this.inspect = 'foe';
      this.paintUnits();
      this.paintPopovers();
      this.paintAim();
    }
  };

  private onUnitOut = (e: PointerEvent): void => {
    if (isTouch() || e.pointerType === 'touch' || !this.battle) return;
    const unit = (e.target as Element).closest<HTMLElement>('.cm-unit');
    if (!unit) return;
    const rel = e.relatedTarget as Element | null;
    if (rel && rel.closest('.cm-unit') === unit) return;
    const card = this.sel >= 0 ? this.battle.hand[this.sel] : undefined;
    if (card && needsTarget(card)) return;
    if (this.inspect === 'foe' || this.inspect === 'me') {
      this.inspect = '';
      this.paintUnits();
      this.paintPopovers();
    }
  };

  private onHandOver = (e: PointerEvent): void => {
    if (isTouch() || e.pointerType === 'touch' || !this.battle || !this.idle()) return;
    const slot = (e.target as Element).closest<HTMLElement>('.cm-hand .slot');
    if (!slot) return;
    const i = Number(slot.dataset.i);
    if (this.hoverCard !== i) { this.hoverCard = i; this.paintAim(); }
  };

  private onHandOut = (e: PointerEvent): void => {
    if (isTouch() || e.pointerType === 'touch') return;
    const slot = (e.target as Element).closest<HTMLElement>('.cm-hand .slot');
    if (!slot) return;
    const rel = e.relatedTarget as Element | null;
    if (rel && rel.closest('.cm-hand .slot') === slot) return;
    if (this.hoverCard >= 0) { this.hoverCard = -1; this.paintAim(); }
  };

  private onKey = (e: KeyboardEvent): void => {
    if (!this.root.isConnected) return;
    const k = e.key;
    const target = e.target as Element | null;
    if (target?.closest('input, textarea')) {
      if (k === 'Escape') { (target as HTMLElement).blur(); e.stopPropagation(); }
      return;
    }
    let used = true;
    const modal = this.$('.cm-modal');
    if (k === 'Escape') {
      if (this.root.querySelector('.cm-radio-confirm[open]')) return;
      if (!modal.hidden) { this.closeModal(); }
      else if (!this.$('.cm-radio-menu').hidden && this.menuScreen === 'home') { this.exit(); }
      else if (this.root.querySelector('.cm-scene')) { this.showHome(); }
      else if (!this.$('.cm-map-host').hidden && this.mapView?.deselect()) { /* 已收回直面板 */ }
      else if (this.sel >= 0 || this.inspect) { this.sel = -1; this.inspect = ''; this.inspectRelic = ''; this.paintAll(); }
      else { this.showHome(); }
    }
    else if (!modal.hidden || this.root.querySelector('.cm-scene')) return;
    else if (!this.$('.cm-pick').hidden && k === 'Enter' && !target?.closest('button')) { this.ctx.sfx.ui('confirm'); this.startRun(this.pickedHeroId); }
    else if (/^[0-9]$/.test(k) && this.battle) this.tapCard(k === '0' ? 9 : Number(k) - 1);
    else if (k === 'Tab' && this.battle) {
      const fs = this.battle.foes();
      const i = fs.findIndex(f => f.id === this.target);
      this.target = fs[(i + 1) % fs.length]?.id ?? this.target;
      this.inspect = 'foe';
      this.paintStatus();
    }
    else if ((k === 'e' || k === 'E') && this.battle) this.endTurn();
    else if ((k === 'Enter' || k === ' ') && this.sel >= 0) this.tapCard(this.sel);
    else used = false;
    if (used) {
      if (e.isTrusted && !e.repeat) pokeMusic();
      e.preventDefault();
      e.stopPropagation();
    }
  };

  private idle(): boolean { return !!this.battle && this.battle.phase === 'player' && !this.director?.busy(); }

  private tapCard(i: number): void {
    const b = this.battle;
    if (!b || !this.idle() || !b.hand[i]) return;
    if (this.sel !== i) {
      this.sel = i;
      this.ctx.sfx.ui('tap');
      if (needsTarget(b.hand[i])) this.inspect = 'foe';
      else if (this.inspect === 'foe') this.inspect = '';
      this.paintHand();
      this.paintStatus();
      return;
    }
    this.tryPlay(i, this.target);
  }

  private tapUnit(id: number): void {
    const b = this.battle;
    if (!b) return;
    if (id === 0) {
      this.ctx.sfx.ui('tick');
      this.inspect = this.inspect === 'me' ? '' : 'me';
      this.paintUnits();
      this.paintPopovers();
      return;
    }
    const u = b.unit(id);
    if (!u || !u.alive) return;
    this.target = id;
    this.ctx.sfx.ui('tick');
    if (this.sel >= 0 && this.idle()) { this.tryPlay(this.sel, id); return; }
    this.inspect = this.inspect === 'foe' && this.target === id ? '' : 'foe';
    this.paintUnits();
    this.paintPopovers();
    this.paintAim();
  }

  private tryPlay(i: number, target: number): void {
    const b = this.battle!, d = this.director!;
    const card = b.hand[i];
    const t = needsTarget(card) ? target : (b.foes()[0]?.id ?? 0);
    const why = b.canPlay(card, t);
    if (why) { this.tip(why); this.ctx.sfx.ui('deny'); return; }
    const acts = b.play(i, t);
    this.checkpointBattle({ card: i, target: t });
    this.sel = -1;
    this.hoverCard = -1;
    this.inspect = '';
    this.ctx.sfx.ui('confirm');
    d.play(acts);
    this.paintAll();
  }

  private endTurn(): void {
    const b = this.battle, d = this.director;
    if (!b || !d || !this.idle()) return;
    this.sel = -1;
    this.hoverCard = -1;
    this.inspect = '';
    this.ctx.sfx.ui('open');
    const acts = b.endTurn();
    this.checkpointBattle('end');
    d.play(acts);
    this.paintAll();
  }

  private checkpointBattle(action: BattleAction): void {
    if (this.step?.kind !== 'battle') return;
    this.step.actions.push(action);
    this.checkpoint(this.step);
  }

  private applySpeed(): void {
    const d = this.director;
    if (!d) return;
    d.speed = this.speed === 2 ? 2 : 1;
    d.instant = this.speed === 0;
    if (d.instant) d.flush();
  }
  private paintSpeed(): void {
    for (const b of this.root.querySelectorAll<HTMLElement>('[data-speed]')) b.classList.toggle('on', Number(b.dataset.speed) === this.speed);
  }

  private banner(t: string, s: string): void {
    if (!t) return;
    const el = this.$('.cm-banner');
    el.querySelector('b')!.textContent = t;
    el.querySelector('small')!.textContent = s.replace(/ · SUPER$/, '');
    el.classList.add('on');
    this.bannerT = performance.now() + 1100;
  }
  private tip(text: string): void {
    const el = this.$('.cm-tip');
    el.textContent = text;
    el.classList.add('on');
    this.tipT = performance.now() + 1200;
  }

  /* ---------- 绘制界面 ---------- */
  private paintAll(): void { this.paintStatus(); this.paintHand(); }

  private paintRelicsHud(): void {
    const run = this.run;
    const box = this.$('.cm-relics');
    if (!run) { box.innerHTML = ''; return; }
    box.innerHTML = run.relics.map(id => {
      const r = RELIC_BY_ID.get(id);
      if (!r) return '';
      return `<button class="cm-relic" type="button" data-relic="${id}" title="${esc(r.name)}"><img src="${staticUrl(r.icon)}" alt=""></button>`;
    }).join('');
  }

  private pulseRelic(id: string): void {
    const el = this.$('.cm-relics').querySelector<HTMLElement>(`[data-relic="${id}"]`);
    if (!el) return;
    el.classList.remove('pulse');
    void el.offsetWidth;
    el.classList.add('pulse');
  }

  private shownOf(id: number): Snap | undefined { return this.director?.shown[id]; }

  private paintStatus(): void {
    const b = this.battle, d = this.director, run = this.run;
    if (!b || !d) return;
    const idle = this.idle();
    const noiseTxt = run && run.noise > 0 ? ` · 杂讯 ${run.noise}%` : '';
    this.$('.cm-chno').textContent = `${this.curNode?.ch ?? 'CARD'} // TURN ${b.turn}`;
    this.$('.cm-chtxt').textContent = `${this.curNode ? NODE_LABELS[this.curNode.type] : '对战'}${noiseTxt}`;
    const totalDeck = b.draw.length + b.hand.length + b.discard.length;
    this.$('.cm-deck-n').textContent = String(totalDeck);
    this.$('.cm-draw-n').textContent = String(b.draw.length);
    this.$('.cm-disc-n').textContent = String(b.discard.length);

    const en = this.$('.cm-energy');
    en.querySelector('b')!.textContent = `${b.energy}/3`;
    en.classList.toggle('empty', b.energy <= 0);
    this.$<HTMLButtonElement>('.cm-endbtn').disabled = !idle;

    this.paintUnits();
    this.paintPopovers();
    this.paintAim();
  }

  private paintUnits(): void {
    const b = this.battle, d = this.director;
    if (!b || !d) return;
    const idle = this.idle();
    const card = this.sel >= 0 ? b.hand[this.sel] : undefined;
    const aiming = !!card && needsTarget(card) && idle;
    const unitsEl = this.$('.cm-units');
    unitsEl.classList.toggle('busy', !idle);

    const { cvX, cvY, cvW, cvH, scale, phone } = this.proj;
    const sy = Math.round(cvY + (FLOOR / H) * cvH);
    const units = b.units;
    if (unitsEl.children.length !== units.length) {
      unitsEl.innerHTML = units.map(u => `<div class="cm-unit" data-uid="${u.id}"></div>`).join('');
    }
    for (const u of units) {
      const el = unitsEl.querySelector<HTMLElement>(`[data-uid="${u.id}"]`)!;
      const s = this.shownOf(u.id) ?? b.snapshot()[u.id];
      const wx = d.homeX(u.id);
      const sx = Math.round(cvX + (wx / W) * cvW);
      const headH = Math.round((u.mob ? 98 : 158) * scale);
      const hitW = Math.round((u.mob ? 76 : 92) * scale);
      el.style.left = sx + 'px';
      el.style.top = (sy - headH) + 'px';
      el.classList.toggle('dead', !s.alive);
      const isFoe = u.side === 1;
      const isInspecting = (isFoe && this.inspect === 'foe' && this.target === u.id) || (!isFoe && this.inspect === 'me');
      const isAimed = isFoe && aiming && u.id === this.target;
      el.classList.toggle('inspecting', s.alive && isInspecting);
      el.classList.toggle('aimed', s.alive && isAimed);

      if (!s.alive) { el.innerHTML = ''; continue; }
      const p = b.player;
      const qiPct = isFoe ? 0 : Math.min(100, (s.qi / Math.max(1, p.qiMax)) * 100);
      const qiFull = !isFoe && s.qi >= p.qiMax && p.qiMax > 0;
      const rW = hitW + (phone ? 14 : 20);
      const rH = headH + (phone ? 8 : 10);
      el.innerHTML = `
        <div class="cm-over-hud">
          ${isFoe ? this.intentHtml(u, s) : ''}
          ${this.bar(s.hp, s.maxHp ?? u.maxHp, s.block, isFoe, isFoe && s.dist === 'far')}
          ${isFoe ? '' : `<div class="cm-qi${qiFull ? ' full' : ''}"><i style="width:${qiPct}%"></i></div>`}
          ${this.statusIconsHtml(s)}
        </div>
        ${isFoe ? `<div class="cm-reticle" style="top:-4px;width:${rW}px;height:${rH}px"><i></i><i></i><i></i><i></i></div>` : ''}
        <div class="cm-uhit" style="top:-6px;width:${rW + 12}px;height:${rH + 12}px"></div>`;
    }
  }

  private paintPopovers(): void {
    const b = this.battle;
    if (!b) return;
    const inspEl = this.$('.cm-inspector');
    const meEl = this.$('.cm-mepop');
    const relEl = this.$('.cm-relicpop');

    if (this.inspect === 'foe') {
      const u = b.unit(this.target);
      const s = u ? (this.shownOf(u.id) ?? b.snapshot()[u.id]) : undefined;
      if (!u || !s || !s.alive || u.side !== 1) { inspEl.hidden = true; }
      else {
        const av = u.mob ? mobFaceHtml(u.mob, staticUrl(`/musou/mobs/${u.mob}.png`)) : `<img src="${staticUrl(avatarPath(dressCharacter(PLAYABLE_BY_ID.get(u.charId) ?? { id: u.charId } as CharacterData)))}" alt="">`;
        const distMeta = s.dist === 'far'
          ? `远距离（近战 ×${FAR_MELEE} / 远程 ×${FAR_RANGED}）`
          : '近距离（标准倍率）';
        const sts = statusEntries(s);
        inspEl.innerHTML = `
          <div class="cm-insp-head">
            <div class="cm-insp-av">${av}</div>
            <div>
              <div class="cm-insp-name">${esc(u.mob ? MOBS[u.mob].name : u.name)}${u.boss ? '<span class="cm-boss">BOSS</span>' : u.elite ? '<span class="cm-boss elite">ELITE</span>' : ''}</div>
              <div class="cm-insp-meta">${distMeta}</div>
            </div>
          </div>
          <div class="cm-insp-sec">
            <div class="cm-insp-lbl">下回合意图</div>
            <div class="cm-insp-intent">${this.intentDetailHtml(u, s)}</div>
          </div>
          <div class="cm-insp-sec">
            <div class="cm-insp-lbl">当前状态</div>
            <div class="cm-insp-list">${sts.length ? sts.map(e => `<div><b>${esc(e.name)}</b>：${esc(e.desc)}</div>`).join('') : '<div style="opacity:.6">无特殊状态</div>'}</div>
          </div>`;
        inspEl.hidden = false;
      }
    } else {
      inspEl.hidden = true;
    }

    if (this.inspect === 'me') {
      const p = b.player, ps = this.shownOf(0) ?? b.snapshot()[0];
      const sts = statusEntries(ps);
      meEl.innerHTML = `
        <div class="cm-insp-head">
          <div class="cm-insp-av"><img src="${staticUrl(avatarPath(dressCharacter(PLAYABLE_BY_ID.get(p.charId) ?? { id: p.charId } as CharacterData)))}" alt=""></div>
          <div>
            <div class="cm-insp-name">${esc(p.name)}</div>
            <div class="cm-insp-meta">HP ${ps.hp}/${ps.maxHp ?? p.maxHp}${ps.block > 0 ? ` · 格挡 ${ps.block}` : ''} · 气 ${ps.qi}/${p.qiMax}</div>
          </div>
        </div>
        <div class="cm-insp-sec">
          <div class="cm-insp-lbl">当前状态</div>
          <div class="cm-insp-list">${sts.length ? sts.map(e => `<div><b>${esc(e.name)}</b>：${esc(e.desc)}</div>`).join('') : '<div style="opacity:.6">无特殊状态</div>'}</div>
        </div>`;
      meEl.hidden = false;
    } else {
      meEl.hidden = true;
    }

    if (this.inspect === 'relic' && this.inspectRelic) {
      const r = RELIC_BY_ID.get(this.inspectRelic);
      if (r) {
        relEl.innerHTML = `
          <div class="cm-insp-head">
            <div class="cm-insp-av borderless"><img src="${staticUrl(r.icon)}" alt=""></div>
            <div>
              <div class="cm-insp-name">${esc(r.name)}</div>
            </div>
          </div>
          <div class="cm-insp-sec"><div class="cm-insp-list"><div>${esc(r.desc)}</div></div></div>`;
        relEl.hidden = false;
      } else {
        relEl.hidden = true;
      }
    } else {
      relEl.hidden = true;
    }
  }

  private paintAim(): void {
    const svg = this.$<SVGSVGElement>('.cm-aim');
    const b = this.battle;
    if (!b || !this.idle()) { svg.innerHTML = ''; return; }
    const idx = this.sel >= 0 ? this.sel : this.hoverCard;
    const card = idx >= 0 ? b.hand[idx] : undefined;
    if (!card || !needsTarget(card)) { svg.innerHTML = ''; return; }
    const slot = this.$('.cm-hand').querySelector<HTMLElement>(`.slot[data-i="${idx}"]`);
    const uEl = this.$('.cm-units').querySelector<HTMLElement>(`.cm-unit[data-uid="${this.target}"]`);
    const ts = this.shownOf(this.target);
    if (!slot || !uEl || !ts?.alive) { svg.innerHTML = ''; return; }

    const vw = window.innerWidth, vh = window.innerHeight;
    svg.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
    const sr = slot.getBoundingClientRect();
    const ur = uEl.getBoundingClientRect();
    const x1 = sr.left + sr.width / 2;
    const y1 = sr.top - 4;
    const x2 = ur.left;
    const y2 = ur.top + Math.round(52 * this.proj.scale);
    const cx = (x1 + x2) / 2;
    const cy = Math.min(y1, y2) - 86;
    svg.innerHTML = `
      <defs><marker id="cm-aim-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 1L10 5L0 9z" fill="#f5b63d"/></marker></defs>
      <path d="M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}" fill="none" stroke="rgba(245,182,61,0.35)" stroke-width="6" stroke-linecap="round"/>
      <path d="M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}" fill="none" stroke="#f5b63d" stroke-width="2.5" stroke-dasharray="7 6" stroke-linecap="round" marker-end="url(#cm-aim-arrow)"/>`;
  }

  private bar(hp: number, max: number, block: number, isFoe: boolean, isFar: boolean): string {
    const w = Math.max(0, Math.min(100, (hp / Math.max(1, max)) * 100));
    const bw = Math.max(0, Math.min(100, (block / Math.max(1, max)) * 100));
    return `<div class="cm-hprow">
      <div class="cm-hpwrap"><div class="cm-hpfill${isFoe ? ' foe' : ''}" style="width:${w}%"></div>${block > 0 ? `<div class="cm-blkfill" style="width:${bw}%"></div>` : ''}<div class="cm-hptxt">${block > 0 ? `<span class="cm-blktag">${ICON.def}${block}</span>` : ''}<span>${hp}/${max}</span></div></div>
      ${isFar ? '<span class="cm-dist-far">远</span>' : ''}
    </div>`;
  }

  private statusIconsHtml(s: Snap): string {
    const sts = statusEntries(s);
    if (!sts.length) return '';
    return `<div class="cm-sticons">${sts.map(e => `<span class="cm-st ${e.cls}">${ICON[e.icon]}${e.n ? `<em>${e.n}</em>` : ''}</span>`).join('')}</div>`;
  }

  private intentHtml(u: Unit, s: Snap): string {
    const b = this.battle!;
    if (s.st.stun) return `<div class="cm-intent zzz">${ICON.stun}</div>`;
    const c = s.intent;
    if (!c) return '';
    if (c.dmg > 0) {
      const p = this.idle() ? b.preview(u) : { dmg: c.dmg, hits: c.hits };
      const ult = c.slot === 5;
      return `<div class="cm-intent${ult ? ' ult' : ''}">${ult ? ICON.ult : ICON.atk}<span>${p.dmg}${p.hits > 1 ? '×' + p.hits : ''}</span></div>`;
    }
    if (c.words.includes('格挡')) return `<div class="cm-intent def">${ICON.def}<span>${c.amt.格挡 ?? ''}</span></div>`;
    return `<div class="cm-intent buf">${ICON.buf}</div>`;
  }

  private intentDetailHtml(u: Unit, s: Snap): string {
    const b = this.battle!;
    if (s.st.stun) return '<b>眩晕中</b> · 下回合跳过行动。';
    const c = s.intent;
    if (!c) return '待机中';
    if (c.dmg > 0) {
      const p = this.idle() ? b.preview(u) : { dmg: c.dmg, hits: c.hits };
      const extra = c.words.filter(w => w !== '多段').join('、');
      return `<b>${esc(c.name)}</b> · 预计造成 ${p.dmg}${p.hits > 1 ? `×${p.hits}` : ''} 点伤害${extra ? `（附带${extra}）` : ''}。`;
    }
    if (c.words.includes('格挡')) return `<b>${esc(c.name)}</b> · 获得 ${c.amt.格挡 ?? ''} 点格挡。`;
    return `<b>${esc(c.name)}</b> · ${esc(c.words.join('、') || '强化自身')}。`;
  }

  private paintHand(): void {
    const hand = this.$('.cm-hand');
    const tip = hand.querySelector('.cm-tip');
    for (const el of [...hand.querySelectorAll('.slot')]) el.remove();
    const b = this.battle;
    if (!b) return;
    const idle = this.idle();
    hand.classList.toggle('wait', !idle);
    const k = Number(getComputedStyle(this.root).getPropertyValue('--card-k')) || 0.56;
    const cw = 252 * k, n = b.hand.length;
    const W = hand.clientWidth || 560;
    const gap = k < 0.45 ? 6 : 10;
    const step = n > 1 ? Math.min(cw + gap, (W - cw) / (n - 1)) : 0;
    const total = n > 0 ? cw + step * (n - 1) : 0;
    const x0 = (W - total) / 2;
    b.hand.forEach((c: CardDef, i) => {
      const slot = document.createElement('div');
      const selected = i === this.sel;
      slot.className = 'slot' + (selected ? ' sel' : '');
      slot.dataset.i = String(i);
      let left = x0 + i * step;
      if (selected && this.proj.phone) {
        const handLeft = hand.getBoundingClientRect().left;
        const leftHud = this.$('.cm-dl').getBoundingClientRect();
        const rightHud = this.$('.cm-dr').getBoundingClientRect();
        const outset = cw * (Number(this.root.style.getPropertyValue('--sel-scale')) - 1) / 2;
        const min = leftHud.right + 8 - handLeft + outset;
        const max = rightHud.left - 8 - handLeft - cw - outset;
        // Hold the card between the bottom controls, or above them if the gap is too narrow.
        if (min <= max) left = Math.max(min, Math.min(max, left));
        else slot.style.setProperty('--sel-clearance', (window.innerHeight - Math.min(leftHud.top, rightHud.top)) + 'px');
      }
      slot.style.left = left + 'px';
      slot.style.zIndex = String(i + 1);
      if (b.canPlay(c, needsTarget(c) ? this.target : (b.foes()[0]?.id ?? 0)) && idle) slot.classList.add('off');
      slot.appendChild(cardEl(c, b.player.buff, b.cardCost(c)));
      hand.insertBefore(slot, tip);
    });
  }

  private openPileModal(kind: 'deck' | 'draw' | 'discard'): void {
    const b = this.battle;
    if (!b) return;
    const modal = this.$('.cm-modal');
    const tag = modal.querySelector('.cm-modal-tag')!;
    const title = modal.querySelector('h2')!;
    const grid = modal.querySelector('.cm-modal-grid')!;
    grid.className = 'cm-modal-grid is-cards';
    let list: CardDef[];
    if (kind === 'draw') {
      list = [...b.draw].sort((a, x) => a.slot - x.slot || a.name.localeCompare(x.name));
      tag.textContent = 'DRAW PILE';
      title.textContent = `抽牌堆（${list.length} 张 · 按种类排序）`;
    } else if (kind === 'discard') {
      list = b.discard;
      tag.textContent = 'DISCARD PILE';
      title.textContent = `弃牌堆（${list.length} 张）`;
    } else {
      list = [...b.draw, ...b.hand, ...b.discard];
      tag.textContent = 'CURRENT DECK';
      title.textContent = `当前牌组（${list.length} 张）`;
    }
    grid.innerHTML = '';
    for (const c of list) grid.appendChild(cardEl(c, b.player.buff, b.cardCost(c)));
    modal.hidden = false;
    fadeIn(modal);
  }

  private openRunDeckModal(): void {
    const run = this.run;
    if (!run) return;
    const modal = this.$('.cm-modal');
    modal.querySelector('.cm-modal-tag')!.textContent = 'RUN DECK';
    modal.querySelector('h2')!.textContent = `当前牌组（${run.deck.length} 张 + 必杀 L）`;
    const grid = modal.querySelector('.cm-modal-grid')!;
    grid.className = 'cm-modal-grid is-cards';
    grid.innerHTML = '';
    const all = [...run.deck, run.lCard];
    void this.ctx.preload(artSources(all)).then(() => { refreshArt(); });
    for (const c of all) grid.appendChild(cardEl(c));
    modal.hidden = false;
    fadeIn(modal);
  }

  private openRunRelicsModal(): void {
    const run = this.run;
    if (!run) return;
    const modal = this.$('.cm-modal');
    modal.querySelector('.cm-modal-tag')!.textContent = 'ARTIFACTS';
    modal.querySelector('h2')!.textContent = `已装配藏品（${run.relics.length} 件）`;
    const grid = modal.querySelector('.cm-modal-grid')!;
    grid.className = 'cm-modal-grid is-relics';
    grid.innerHTML = run.relics.length
      ? run.relics.map(id => {
          const r = RELIC_BY_ID.get(id);
          if (!r) return '';
          return `<div class="cm-relic-entry">
            <div class="re-ico"><img src="${staticUrl(r.icon)}" alt=""></div>
            <div class="re-txt">
              <b>${esc(r.name)}</b>
              <p>${esc(r.desc)}</p>
            </div>
          </div>`;
        }).join('')
      : '<p class="cm-empty-txt">尚未拥有藏品</p>';
    modal.hidden = false;
    fadeIn(modal);
  }

  private exit(): void {
    this.stopRadioRestore();
    this.stopBattle(null);
    this.stopPick();
    this.mapView?.destroy();
    window.removeEventListener('keydown', this.onKey, true);
    window.removeEventListener('resize', this.layout);
    this.root.remove();
    document.body.classList.remove('card-mode-on');
    open = null;
    this.ctx.onExit?.();
  }
}
