import { reducedMotion } from './motion.ts';
import { applyImageUrl, assignFirst, loadImage, stageThumbSrc } from '../assets/loader.ts';
import { shortName } from '../data/shortNames.ts';
import { renderTerms } from '../data/glossary.ts';
import { stampOf } from './stamps.ts';
import type { CharacterData, StageData } from '../data/types.ts';
import { BAND_BY_ID, groupOf, type BandId } from '../data/bands.ts';
import { applySkin, avatarFallbackChain, viewKey, viewOf } from '../data/skins.ts';
import { dressCharacter, equippedSkinId, stagePool } from '../shop/state.ts';
import type { ChallengeMods, Mode } from '../game/game.ts';
import type { FighterView } from '../render/view.ts';
import { previewFighter, type Fighter } from '../game/fighter.ts';
import { FLOOR, H, W } from '../game/constants.ts';
import { bestLabel, challengeName, foeCount, readBest, readRun, rollEnemies, type ChallengeKind } from './challenge.ts';
import { trainPrefs } from './settings.ts';
import { MAILBOX_URL, mailboxUsable } from '../net/endpoint.ts';
import { cancelOnline, ensureCodename, formatCodename, noteOnlinePlace, notifyOnlinePick } from './online.ts';
import { fitCanvasCached } from './canvasFit.ts';
import { StageMotion } from './stageMotion.ts';
import { isBilibiliHost } from './swipeBack.ts';

/** Roster card face: the idle fighter sprite on its colour disc, or the head-shot avatar as a badge. */
export type RosterThumb = 'sprite' | 'face';
/** Anything that is not a known value (junk, an older save, a future value) reads as the sprite. */
export const parseRosterThumb = (v: unknown): RosterThumb => v === 'face' ? 'face' : 'sprite';

/** What a select-screen change should sound like. Unset is the plain blip. */
export type PickCue = 'pick' | 'mode' | 'deny';

export interface LobbyInfo {
  cast: CharacterData[];
  rules: string;
  stage: StageData | null;
  owner: CharacterData;
  moves: number;
  side: number;
  /** 招式页「看谁的招式」切换：name 是短称（灯、爱音……），这个切换很窄，全名会撑出卡片。 */
  sides: { slot: number; mark: string; name: string }[];
}

export interface MatchSetup {
  characters: CharacterData[];
  mode: Mode;
  difficulty: number;
  controllers: (number | null)[];
  /** The scene this match fights on; resolved from the picker, random rolls at click time. */
  stage: StageData;
  /** Challenge only: the player's aggregated deck in slot 0; the other slots stay neutral. */
  mods?: ChallengeMods[];
  /** Challenge only: 1-based stage number for the HUD and the battle title. */
  stageNumber?: number;
  /** Challenge only: which sub-mode the match belongs to. */
  challengeKind?: ChallengeKind;
  /** 剧情闯关：这一关的编号（src/story/）。单回合决胜，打完回剧情地图。 */
  story?: string;
  /** 剧情闯关：我方几人（GameOptions.allies）和生存关的秒数（GameOptions.survive）。 */
  allies?: number;
  survive?: number;
  /** 一回合的秒数（GameOptions.roundTime）。 */
  roundTime?: number;
  /** Set when this 1V1 is a network match. The sim role is host or a snapshot guest. */
  online?: 'host' | 'guest';
  /** Online: which match this is on the same link. A rematch counts up. */
  match?: number;
  /** Online lockstep: the shared seed. Absent runs host snapshots. */
  lock?: { seed: number };
  /** Online: both sides chose 特写 for the L cut-in (NetPlan.cut). Local matches read the setting instead. */
  ultCut?: boolean;
  /** 音浪无双：曲目、预先抽好的 Boss 与乱入队友（见 musou/director.ts）。 */
  musou?: import('../musou/director.ts').MusouOptions;
}

const STATE_KEY = 'mf-select-state';
const SHOW_HIDDEN_KEY = 'mf-show-hidden';
const MODES: Mode[] = ['cpu', 'training', 'team', 'challenge'];

/** What carries over between visits: the select screen exactly as it was left. */
interface SavedSelect {
  mode: Mode;
  difficulty: number;
  /** Challenge sub-mode last looked at; absent in pre-split saves, which read as 无尽激战. */
  challengeKind?: ChallengeKind;
  selectedIds?: string[];
  /** Legacy saves used indices into the complete roster. */
  selected?: number[];
  who: ('player' | 'cpu')[];
  side: number;
  /** Scene the picker points at; 'random' rolls a fresh one on every start. Absent in pre-stage saves. */
  stageId?: string;
  /** Roster layout: true shows band group headers. Absent in pre-setting saves reads as flat. */
  grouped?: boolean;
  /** Roster card face. Absent in pre-setting saves reads as the sprite. */
  thumb?: RosterThumb;
  showHidden?: boolean;
}
const KEYS_1P = 'A D 移动 · W / 空格 跳跃 · 长按 S 格挡 · 点按 S 后闪 · J K 轻 / 重击（跳中为空击） · U I O 技能 · L 必杀';
const KEYS_2P = '玩家二：方向键移动 · 上跳 · 下格挡 · 小键盘 1 / 2 轻重击 · 4 / 5 / 6 技能 · 3 必杀';
const KEYS_TOUCH = '横屏开打 · 左下摇杆移动，推到外缘向上跳 · 短按轻击、长按重击 · 攻击键上方按住格挡 · 手机只能一名玩家';
/** Same order as CONTROLS[].attacks. Index 0 is the earlier player slot, 1 the later one. */
const PAD_KEYS = [
  ['J', 'K', 'U', 'I', 'O', 'L'],
  ['1', '2', '4', '5', '6', '3'],
] as const;
/** On-screen pad labels, same order. */
const TOUCH_KEYS = ['轻', '重', '技1', '技2', '技3', '必'] as const;

/** body.touch is set once at boot from the coarse-pointer media query. */
export const isTouch = (): boolean => typeof document !== 'undefined' && document.body.classList.contains('touch');

/** Battle movelist follows the earliest player. All-CPU matches stay on 1P. */
export function guideIndex(controllers: (number | null)[]): number {
  const i = controllers.findIndex(c => c !== null);
  return i < 0 ? 0 : i;
}

export function matchName(setup: MatchSetup): string {
  const humans = setup.controllers.filter(c => c !== null).length;
  if (setup.mode === 'musou') return '音浪无双';
  if (setup.mode === 'training') return '训练场';
  if (setup.mode === 'challenge') return challengeName(setup.challengeKind ?? 'brawl');
  if (humans === 0) return '人机对打';
  if (setup.mode === 'team') return '人机 2V2';
  if (humans === 2) return '本地对打';
  return '人机 1V1';
}

const $ = (id: string) => document.getElementById(id) as HTMLElement;
const PORTRAIT_SCALE = 1.3;
const PORTRAIT_FOOT = 276;
/** The portrait raster authored in index.html; CSS may shrink the box, never the drawing. */
const PORTRAIT_W = 240;
const PORTRAIT_H = 290;
/** 登场: seconds she takes to condense out of the spotlight, then of the landing settle. */
const APPEAR = .3;
const SQUASH = .36;
/** Seconds after the entrance starts when nothing on a stage portrait moves any more: the landing
 *  swell of the floor ring (exp decay at rate 4) is under 2% by then. Past this, a canvas whose
 *  character, facing and backing size are unchanged is left alone instead of repainted. */
const SETTLE = APPEAR + 1.1;
/** World units she settles down through while condensing. Small enough to stay inside the canvas. */
const DESCEND = 22;
/** The drawn soles sit this far above the fighter origin (the cell keeps a margin under the feet);
 *  the floor ring and the contact shadow are laid at the soles, not at the origin. */
const SOLE = -9;
/** The backdrop layer overhangs the panel by this much on every side, so the parallax never shows its edge. */
const BG_BLEED = 14;
const reduceMotion = reducedMotion;

/** Apply a slot-control click. A lone chip (`mateHidden`) flips, and on a full roster it takes the player seat from someone else. `null` means leave it. */
export function assignSlotWho(who: readonly ('player' | 'cpu')[], lead: number, clicked: 'player' | 'cpu', mateHidden: boolean, maxPlayers: number): ('player' | 'cpu')[] | null {
  const atCap = who.filter(w => w === 'player').length >= maxPlayers;
  let next: 'player' | 'cpu' | null = mateHidden && who[lead] === clicked ? (clicked === 'player' ? 'cpu' : 'player') : clicked;
  if (next === who[lead]) next = null;
  else if (next === 'player' && atCap) next = null;
  const copy = who.slice();
  if (!next && mateHidden && who[lead] === 'cpu' && atCap) {
    const other = copy.findIndex((w, i) => w === 'player' && i !== lead);
    if (other < 0) return null;
    copy[other] = 'cpu';
    next = 'player';
  }
  if (!next) return null;
  copy[lead] = next;
  return copy;
}

/** Backdrop that covers the panel. `idealFromBottom` is where the image bottom would sit to put the floor on the portrait feet; it is clamped so neither edge can slip inside the panel. `groundY` is the art's own ground line in canvas space (StageData.groundY), FLOOR when the art has none declared. */
export function stageCover(panelW: number, panelH: number, idealFromBottom: number, groundY: number = FLOOR): { width: number; height: number; fromBottom: number } {
  const cover = Math.max(panelW / W, panelH / H);
  const width = Math.ceil(W * cover);
  const height = Math.ceil(H * cover);
  const fromBottom = Math.min(0, Math.max(panelH - height, idealFromBottom - (H - groundY) * cover));
  return { width, height, fromBottom };
}

interface SlotView {
  slot: number; name: string; tag: string; portrait: string; facing: 1 | -1;
}

const esc = (s: string): string => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

/** Movelist card: the key chip, the name, and all three text tiers.
 *  Which tiers show is CSS: the select screen pins tier 3, the battle table picks via data-tier.
 *  Both the brief and the detail carry the full mechanic set; only the numbers differ. */
export function skillHTML(c: CharacterData, pad = 0, touch = isTouch(), form = ''): string {
  const keys = touch ? TOUCH_KEYS : PAD_KEYS[pad] ?? PAD_KEYS[0];
  const swap = (t: string): string => touch ? t.replaceAll('J / K', '轻 / 重') : pad ? t.replaceAll('J / K', '1 / 2') : t;
  return c.skills.map((s, i) => {
    const dmg = (s.count ? s.count + ' × ' : '') + s.damage + ' 基础伤害';
    const cost = s.super ? ' · ' + (s.cost ?? 100) + ' 气' : s.cd ? ' · ' + s.cd + 's 冷却' : '';
    // The ultimate's 必杀 tag rides in <small>, which the battle table already hides.
    // 一人二役: on the select screen each card also names its form, in the same chip.
    const tag = (form ? `<small class="ult-tag">${esc(form)}</small>` : '') + (s.super ? '<small class="ult-tag">必杀</small>' : '');
    return `<div class="skill ${s.super ? 'super' : ''}"><kbd>${keys[i]}</kbd><div><b>${esc(s.name)}${tag}</b><p class="brief">${renderTerms(s.brief, swap)}</p><p class="nums"><span>${dmg}</span>${cost ? ` · <span>${cost.slice(3)}</span>` : ''}</p><p class="detail">${renderTerms(s.detail, swap)}</p></div>${s.super ? '<span class="charge" aria-hidden="true"><i></i></span>' : ''}</div>`;
  }).join('');
}

export class SelectScreen {
  mode: Mode = 'cpu';
  difficulty = 1;
  /** Which challenge sub-mode the challenge UI currently points at; its run and record are read per kind. */
  challengeKind: ChallengeKind = 'brawl';
  /** Scene picker: 'random' or a STAGES id. Default rolls on every start, like the reference. */
  stageId: string = 'random';
  private roster: CharacterData[];
  private readonly allRoster: CharacterData[];
  private readonly publicRoster: CharacterData[];
  private readonly views: Map<string, FighterView>;
  private readonly onStart: (setup: MatchSetup) => void;
  private readonly onPick: (cue?: PickCue) => void;
  private readonly onShown: (shown: CharacterData[]) => void;
  private selected: number[] = [0, 1];
  /** Per slot, earlier player slots take the first key set. */
  private who: ('player' | 'cpu')[] = ['player', 'cpu'];
  /** 本地 keeps the mode bar. 联网 replaces it with the lobby. Not saved. */
  private place: 'local' | 'net' = 'local';
  /** True while an online flow is on the step board. Picks stay put until 取消. */
  private netLocked = false;
  /** Online ready phase: peer's currently picked character id, skin id and codename. */
  private netPeerCharId = '';
  private netPeerSkinId = '';
  private netPeerCode = '';
  /** Stage-1 opponents, rolled on entering challenge mode and shown in the two enemy slots. */
  private challengeEnemies: CharacterData[] = rollEnemies();
  private side = 0;
  private lastFrame = 0;
  private time = 0;
  /** Roster thumbnails, cached once at mount — animate() used to re-query them every frame. */
  private rosterCanvases: HTMLCanvasElement[] = [];
  /** Roster buttons, same order as rosterCanvases; the frame loop reads their face state. */
  private rosterButtons: HTMLButtonElement[] = [];
  private lastRosterDraw = 0;
  /** One idle stand-in per portrait canvas, rebuilt only when the slot switches character. */
  /** `drawn` is the signature of the settled picture already on the canvas ('' = needs a paint). */
  private readonly previewCache = new WeakMap<HTMLCanvasElement, { id: string; facing: number; f: Fighter; enter: number; landed: boolean; drawn: string }>();
  /** 每次 refresh 末尾调用；横屏大厅跟着更新摘要。 */
  onRefresh: () => void = () => {};
  /** Fired when a big portrait lands from its drop; main.ts plays the thud. */
  onLand: () => void = () => {};
  private lastLand = 0;
  private motion: StageMotion | null = null;
  private readonly typing = new Map<HTMLElement, number>();  /** Each canvas's authored raster size, read before the backing store starts following the display. */
  private readonly designs = new WeakMap<HTMLCanvasElement, { w: number; h: number }>();
  private skillKey = '';
  /** Slow link: the panel backdrop is the 480px preview, behind a 40% shade. */
  liteStage = false;

  constructor(allRoster: CharacterData[], views: Map<string, FighterView>, onStart: (setup: MatchSetup) => void, onPick: (cue?: PickCue) => void, onShown: (shown: CharacterData[]) => void = () => {}) {
    this.allRoster = allRoster;
    this.publicRoster = allRoster.filter(c => !c.hidden);
    this.roster = this.publicRoster;
    this.views = views;
    this.onStart = onStart;
    this.onPick = onPick;
    this.onShown = onShown;
    this.restore();
  }

  /** The stage the picker points at; 'random' previews the first one, like the reference's backdrop. */
  get stage(): StageData {
    const pool = stagePool();
    return pool.find(s => s.id === this.stageId) ?? pool[0];
  }

  /** The stage a match actually fights on: a pointed-at stage plays itself, 'random' rolls fresh. */
  resolveStage(): StageData {
    const pool = stagePool();
    return this.stageId === 'random' ? pool[Math.floor(Math.random() * pool.length)] : this.stage;
  }

  /** The character and equipped skin this player takes online, and the stage a host would use. */
  onlinePick(): { charId: string; stageId: string; skinId?: string } {
    const charId = this.roster[this.selected[0]].id;
    return { charId, stageId: this.resolveStage().id, skinId: equippedSkinId(charId) };
  }

  /** Switch to 1V1 CPU and select the named character for 1P (used by Sound Rush funnel). */
  pick1v1(charId: string): void {
    this.setMode('cpu');
    this.side = 0;
    const idx = this.roster.findIndex(c => c.id === charId);
    if (idx >= 0) this.pick(idx);
  }

  mount(): void {
    this.renderRoster();
    $('stage-grid').innerHTML = '<button type="button" class="stage-card stage-random" data-stage="random" aria-pressed="false"><span class="stage-random-art" aria-hidden="true">?</span><b>随机场景</b></button>'
      + stagePool().map(s => `<button type="button" class="stage-card" data-stage="${s.id}" aria-pressed="false">${s.image ? `<img data-src="${s.image}" alt="${s.name}场景预览">` : ''}<b>${s.name}</b></button>`).join('');
    this.watchStageCards();
    $('stage-grid').querySelectorAll<HTMLButtonElement>('button').forEach(b => b.onclick = () => {
      if (this.netLocked || document.body.classList.contains('net-ready-phase')) { this.onPick('deny'); this.nope(b); return; }
      this.stageId = b.dataset.stage ?? 'random';
      this.onPick('pick');
      this.refresh();
    });
    // The backdrop geometry only changes with the viewport; per-frame restyling did a
    // read-then-write layout pass 60 times a second for the same output.
    window.addEventListener('resize', () => this.placeStage(), { passive: true });
    this.motion = new StageMotion($('select-stage'));
    document.querySelectorAll<HTMLElement>('.fighter-preview').forEach(el => {
      el.onclick = e => {
        if ((e.target as HTMLElement).closest('.slot-control')) return;
        this.focus(Number(el.dataset.slot));
      };
    });
    document.querySelectorAll<HTMLElement>('.slot-head').forEach(head => head.addEventListener('click', e => {
      const box = head.querySelector('.slot-control') as HTMLElement | null;
      if (!box || box.hidden) return;
      const buttons = [...box.querySelectorAll<HTMLButtonElement>('button')];
      const mateHidden = buttons.some(b => getComputedStyle(b).display === 'none');
      const btn = (e.target as HTMLElement).closest('button');
      // Desktop: the P letter still focuses the slot. The chip only toggles once its mate is hidden.
      if (!btn && !mateHidden) return;
      e.stopPropagation();
      const clicked = (btn?.dataset.who ?? buttons.find(b => getComputedStyle(b).display !== 'none')?.dataset.who) as 'player' | 'cpu' | undefined;
      if (!clicked) return;
      const lead = Number(box.dataset.lead);
      const next = assignSlotWho(this.who, lead, clicked, mateHidden, this.maxPlayers());
      if (!next) return;
      this.who = next;
      this.onPick();
      this.refresh();
    }));
    $('random').onclick = () => {
      if (this.netLocked) { this.onPick('deny'); return; }
      if (this.place === 'net') this.side = 0;
      const chosen = this.publicRoster[Math.floor(Math.random() * this.publicRoster.length)];
      this.pick(this.roster.indexOf(chosen));
    };
    // Portrait phones drop the title row; the same shuffle sits on the stage's corner instead.
    $('random-stage').onclick = e => { e.stopPropagation(); $('random').click(); };
    // Portrait phones fold the difficulty bar into each CPU chip. Every chip shows the one global
    // difficulty and any tap cycles it; stopPropagation keeps the slot-head toggle and the focus out.
    document.querySelectorAll<HTMLButtonElement>('.slot-diff').forEach(b => b.addEventListener('click', e => {
      e.stopPropagation();
      if (this.netLocked) { this.onPick('deny'); return; }
      this.difficulty = (this.difficulty + 1) % 3;
      this.onPick('mode');
      this.refresh();
      document.querySelectorAll<HTMLElement>('.slot-diff:not([hidden])').forEach(x => restartClass(x, 'bump'));
    }));
    document.querySelectorAll<HTMLButtonElement>('[data-place]').forEach(b => b.onclick = () => this.setPlace(b.dataset.place === 'net' ? 'net' : 'local'));
    document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(b => b.onclick = () => this.setMode(b.dataset.mode as Mode));
    document.querySelectorAll<HTMLButtonElement>('[data-difficulty]').forEach(b => b.onclick = () => {
      const d = Number(b.dataset.difficulty);
      if (this.difficulty !== d) {
        this.difficulty = d;
        this.onPick('mode');
        this.refresh();
      }
    });
    document.querySelectorAll<HTMLButtonElement>('[data-challenge-kind]').forEach(b => b.onclick = () => this.setChallengeKind(b.dataset.challengeKind as ChallengeKind));
    document.querySelectorAll<HTMLButtonElement>('[data-thumb-pick]').forEach(b => b.onclick = () => {
      const next = parseRosterThumb(b.dataset.thumbPick);
      if (next === this.thumb) return;
      this.onPick('mode');
      this.setRosterThumb(next);
    });
    // The ticket in the middle of the switch flips to the other face.
    document.querySelectorAll<HTMLButtonElement>('.thumb-track').forEach(b => b.onclick = () => {
      this.onPick('mode');
      this.setRosterThumb(this.thumb === 'face' ? 'sprite' : 'face');
    });
    $('start').onclick = () => {
      if (!this.showsHidden && this.mode === 'challenge' && readRun(this.challengeKind)?.char.hidden) return;
      this.onPick();
      this.onStart(this.setup());
    };
    this.refresh();
    this.focusCurrentRoster();
  }

  /** Full backdrops are ~300KB. Cards load the small preview once they near the viewport. */
  private watchStageCards(): void {
    const imgs = [...$('stage-grid').querySelectorAll<HTMLImageElement>('img[data-src]')];
    const load = (img: HTMLImageElement) => {
      const full = img.dataset.src;
      if (!full) return;
      img.removeAttribute('data-src');
      const thumb = stageThumbSrc(full);
      assignFirst(img, thumb === full ? [full] : [thumb, full]);
    };
    if (typeof IntersectionObserver === 'undefined') {
      imgs.forEach(load);
      return;
    }
    const io = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) {
        io.unobserve(e.target);
        load(e.target as HTMLImageElement);
      }
    }, { rootMargin: '240px' });
    imgs.forEach(img => io.observe(img));
  }

  /** Roster layout: false (default) is the flat run of portraits, true prepends a band
   *  group header to each run of same-band entries. Either way DOM order — and every
   *  data-index — follows this.roster exactly; thumbnails and the scroll-observer rely on it. */
  private grouped = false;

  get isGrouped(): boolean { return this.grouped; }

  get showsHidden(): boolean { return this.roster === this.allRoster; }

  setShowHidden(show: boolean): void {
    if (show === this.showsHidden) return;
    try { localStorage.setItem(SHOW_HIDDEN_KEY, show ? 'on' : 'off'); } catch { /* private mode */ }
    const cast = this.selected.map(i => this.roster[i]);
    this.roster = show ? this.allRoster : this.publicRoster;
    this.selected = cast.map((c, slot) => this.rosterIndex(c, slot));
    this.renderRoster();
    if (!show && cast[0].hidden && this.place === 'net'
      && (this.netLocked || document.body.classList.contains('net-ready-phase'))) void cancelOnline();
    this.refresh();
  }

  private rosterIndex(c: CharacterData | undefined, slot: number): number {
    const i = c ? this.roster.indexOf(c) : -1;
    return i >= 0 ? i : slot % this.publicRoster.length;
  }

  /** Roster layout switch from the header settings popover. Re-renders the roster in place;
   *  renderRoster re-attaches the scroll observer to the new nodes. */
  setRosterGrouped(grouped: boolean): void {
    if (grouped === this.grouped) return;
    this.grouped = grouped;
    this.save();
    this.renderRoster();
  }

  /** Roster card face. Both faces live in every card; each card's data-view ('face' | 'sprite') is the
   *  one thing CSS reads, so nothing re-renders and switching back is free. data-view folds in the
   *  avatar state: a card whose head-shot will not load stays 'sprite' in face mode, so a new
   *  character with no avatar yet never leaves a hole in the grid. A switch flips the visible cards
   *  over one by one (flipCards); each changes its data-view at the edge-on moment. */
  private thumb: RosterThumb = 'sprite';

  get rosterThumb(): RosterThumb { return this.thumb; }

  /** Fired after every thumb change, whichever control made it; main.ts syncs the settings row. */
  onThumb: () => void = () => {};
  /** Request an idle crop. Face cards pass background=true so it starts with the avatar, outside the two-wide queue; hover and picks use the queue. */
  onNeedSprite: (c: CharacterData, background?: boolean) => void = () => {};

  setRosterThumb(value: RosterThumb): void {
    const next = parseRosterThumb(value);
    if (next === this.thumb) return;
    this.thumb = next;
    this.save();
    this.applyThumb();
    this.onThumb();
    this.flipCards();
  }

  /** Controls only. The cards are switched by renderRoster (instantly) or flipCards. */
  private applyThumb(): void {
    document.querySelectorAll<HTMLElement>('.thumb-switch').forEach(el => el.dataset.thumb = this.thumb);
    document.querySelectorAll<HTMLButtonElement>('[data-thumb-pick]').forEach(b => {
      b.setAttribute('aria-pressed', String(b.dataset.thumbPick === this.thumb));
    });
  }

  private viewOf(b: HTMLButtonElement, want: RosterThumb): RosterThumb {
    return want === 'face' && b.dataset.face !== 'none' ? 'face' : 'sprite';
  }

  /** Cards within 240px of the viewport, kept by one observer that lives as long as the roster DOM.
   *  Loading follows what a card shows: its avatar in face mode, its idle sheet otherwise. A switch
   *  loads the near set for the new face without rebuilding the observer, and flipCards only
   *  measures these cards instead of all of them. */
  private readonly near = new Set<number>();
  private observer: IntersectionObserver | null = null;
  private watching = false;

  /** Start lazy roster loading. main.ts calls it once the first screen's pictures are pinned, so roster thumbs queue behind them. */
  watchRoster(): void {
    this.watching = true;
    this.observeRoster();
  }

  private observeRoster(): void {
    this.observer?.disconnect();
    this.near.clear();
    if (!this.watching) return;
    if (typeof IntersectionObserver === 'undefined') {
      this.rosterButtons.forEach((_, i) => { this.near.add(i); this.load(i); });
      return;
    }
    this.observer = new IntersectionObserver(entries => {
      for (const e of entries) {
        const i = Number((e.target as HTMLElement).dataset.index);
        if (this.rosterButtons[i] !== e.target) continue;
        if (!e.isIntersecting) { this.near.delete(i); continue; }
        this.near.add(i);
        this.load(i);
      }
    }, { rootMargin: '240px' });
    for (const b of this.rosterButtons) this.observer.observe(b);
  }

  /** What card i needs for the current mode. Both paths are idempotent (the image queue and loader dedupe). */
  private load(i: number): void {
    const base = this.roster[i];
    if (!base) return;
    const c = dressCharacter(base);
    if (this.thumb === 'face') {
      void this.wantFace(i);
      // 舞台立绘仍是全身。必须和头像一起开始加载，不能排到点击时再拉。
      this.onNeedSprite(c, true);
    }
    else this.onNeedSprite(c);
  }

  /** Bumped by every switch; a flip from an older switch that is still in flight stops touching its card. */
  private flipGen = 0;
  private readonly flips = new WeakMap<HTMLButtonElement, Animation>();

  /** 翻牌: the cards turn over like a stadium card stunt, starting next to the switch's ticket and
   *  rolling outward by distance. Each card turns edge-on, changes data-view there, and springs back.
   *  Only near cards are measured, all reads before any write; everything else, reduced motion, a
   *  hidden roster or a browser without the individual rotate property switches at once. Face mode
   *  first gives the near avatars a short head start, so cards turn over onto a picture, not an empty frame. */
  private flipCards(): void {
    const gen = ++this.flipGen;
    const want = this.thumb;
    const roster = document.getElementById('roster');
    const canFlip = !reduceMotion() && !!roster && roster.offsetParent !== null
      && typeof Element.prototype.animate === 'function'
      && typeof CSS !== 'undefined' && CSS.supports('rotate', 'y 90deg');
    // Reads: the ticket and the near cards, before anything below dirties layout.
    const o = canFlip ? document.querySelector('.thumb-switch .thumb-knob')?.getBoundingClientRect() : undefined;
    const ox = o ? o.left + o.width / 2 : window.innerWidth / 2;
    const oy = o ? o.top + o.height / 2 : window.innerHeight;
    const live = canFlip ? [...this.near].flatMap(i => {
      const b = this.rosterButtons[i];
      if (!b) return [];
      const r = b.getBoundingClientRect();
      return [{ b, i, delay: Math.min(Math.hypot(r.left + r.width / 2 - ox, r.top + r.height / 2 - oy) * .55, 560) }];
    }) : [];
    const moving = new Set(live.map(x => x.b));
    // Writes.
    for (const b of this.rosterButtons) {
      this.flips.get(b)?.cancel();
      if (!moving.has(b)) b.dataset.view = this.viewOf(b, want);
    }
    for (const i of this.near) this.load(i);
    if (!live.length) return;
    const run = (): void => {
      if (gen !== this.flipGen) return;
      for (const { b, delay } of live) {
        const out = b.animate([{ rotate: 'y 0deg' }, { rotate: 'y 90deg' }], { duration: 160, delay, easing: 'cubic-bezier(.55, 0, 1, .45)', fill: 'forwards' });
        this.flips.set(b, out);
        out.onfinish = () => {
          if (gen !== this.flipGen) return;
          b.dataset.view = this.viewOf(b, want);
          this.flips.set(b, b.animate([{ rotate: 'y -90deg' }, { rotate: 'y 0deg' }], { duration: 460, easing: 'cubic-bezier(.2, 1.5, .4, 1)' }));
          out.cancel();
        };
      }
    };
    if (want !== 'face') { run(); return; }
    void Promise.race([Promise.all(live.map(({ i }) => this.wantFace(i))), new Promise(res => setTimeout(res, 320))]).then(run);
  }

  private readonly faceLoads = new WeakMap<HTMLButtonElement, Promise<void>>();

  /** One completion per card as well as one download per path, even while a flip is loading. */
  private wantFace(index: number): Promise<void> {
    const btn = this.rosterButtons[index];
    const base = this.roster[index];
    const img = btn?.querySelector<HTMLImageElement>('.face img');
    if (!btn || !base || !img) return Promise.resolve();
    const c = dressCharacter(base);
    const chain = avatarFallbackChain(c).slice(0, -1); // exclude placeholder so missing avatar falls back to sprite
    const want = chain[0];
    if (btn.dataset.faceSrc === want && (btn.dataset.face === 'ready' || btn.dataset.face === 'none')) return Promise.resolve();
    if (btn.dataset.faceSrc === want) {
      const pending = this.faceLoads.get(btn);
      if (pending) return pending;
    }
    btn.dataset.faceSrc = want;
    btn.dataset.face = 'loading';
    const tryAt = (i: number): Promise<HTMLImageElement> => loadImage(chain[i]).catch(err => (i + 1 < chain.length ? tryAt(i + 1) : Promise.reject(err)));
    const loading = tryAt(0).then(im => {
      if (!btn.isConnected || btn.dataset.faceSrc !== want) return;
      img.src = im.src;
      btn.dataset.face = 'ready';
      btn.dataset.view = this.viewOf(btn, this.thumb);
    }, () => {
      if (!btn.isConnected || btn.dataset.faceSrc !== want) return;
      btn.dataset.face = 'none';
      btn.dataset.view = 'sprite';
      this.onNeedSprite(c);
    });
    this.faceLoads.set(btn, loading);
    return loading;
  }

  /** Called when inventory changes (e.g. equipping/unequipping a skin in the locker). */
  syncSkins(): void {
    this.rosterButtons.forEach((btn, i) => {
      const base = this.roster[i];
      if (!base) return;
      const want = avatarFallbackChain(dressCharacter(base))[0];
      if (btn.dataset.faceSrc && btn.dataset.faceSrc !== want) {
        delete btn.dataset.face;
        delete btn.dataset.faceSrc;
        this.faceLoads.delete(btn);
      }
    });
    for (const i of this.near) this.load(i);
    this.onShown(this.cast());
    this.onRefresh();
  }

  private renderRoster(): void {
    this.flipGen++;
    $('roster').innerHTML = this.rosterHTML();
    this.rosterButtons = [...$('roster').querySelectorAll<HTMLButtonElement>('button.character')];
    this.rosterButtons.forEach((b, i) => {
      const c = this.roster[i];
      b.onclick = () => { if (this.rosterButtons[i] === b) this.pick(i); };
      b.onpointerenter = b.onfocus = () => {
        if (this.thumb === 'face' && this.rosterButtons[i] === b) this.onNeedSprite(dressCharacter(c));
      };
    });
    this.rosterCanvases = this.rosterButtons.map(b => b.querySelector('canvas')!);
    for (const b of this.rosterButtons) b.dataset.view = this.thumb;
    this.applyThumb();
    this.refreshSelection();
    this.observeRoster();
  }

  /** 印章色条：战斗回来后按最新记录重刷，不重建名册。 */
  paintSeals(): void {
    this.rosterButtons.forEach((b, i) => {
      const d = stampOf(this.roster[i].id);
      if (d >= 0) b.dataset.seal = String(d);
      else delete b.dataset.seal;
    });
  }

  private rosterHTML(): string {
    const group = groupOf;
    let html = '';
    let open: string | null = null;
    this.roster.forEach((c, i) => {
      const key = group(c);
      if (key !== open) {
        open = key;
        const meta = BAND_BY_ID.get(key as BandId);
        if (this.grouped) {
          const count = this.roster.filter(x => group(x) === key).length;
          html += meta
            ? `<div class="band-head" style="--band:${meta.color}"><i aria-hidden="true"></i><b>${meta.name}</b><span>${count} 人</span></div>`
            : `<div class="band-head"><b>无所属</b><span>${count} 人</span></div>`;
        }
      }
      const seal = stampOf(c.id);
      html += `<button class="character" style="--c:${c.color}" data-index="${i}"${seal >= 0 ? ` data-seal="${seal}"` : ''} title="${c.name} · ${c.title}" aria-label="选择${c.name}"><canvas width="96" height="96" aria-hidden="true"></canvas><span class="face" aria-hidden="true"><i class="face-cut"><img alt="" decoding="async" draggable="false"></i></span><span class="slot-tag" hidden></span><span class="char-name"><span class="cn-full">${c.name}</span><span class="cn-short" aria-hidden="true">${shortName(c)}</span></span><span class="pick-sheen" aria-hidden="true"></span><span class="seal-strip" aria-hidden="true"></span></button>`;
    });
    return html;
  }

  setup(): MatchSetup {
    // Challenge fields the foe(s) shown in the enemy slots; the buff is armed later, per stage.
    const characters = this.mode === 'challenge'
      ? [dressCharacter(this.roster[this.selected[0]]), ...this.challengeEnemies.map(e => dressCharacter(e))]
      : this.selected.map(i => dressCharacter(this.roster[i]));
    return {
      characters,
      mode: this.mode,
      difficulty: this.mode === 'challenge' ? 2 : this.difficulty,
      controllers: this.controllers(),
      stage: this.resolveStage(),
      challengeKind: this.mode === 'challenge' ? this.challengeKind : undefined,
    };
  }

  startLabel(): string {
    const watch = this.mode !== 'training' && this.mode !== 'challenge' && this.controllers().every(c => c === null);
    const run = this.mode === 'challenge' ? readRun(this.challengeKind) : null;
    const label = run?.char.hidden && !this.showsHidden ? '开启显示隐藏角色后继续'
      : watch ? '开始观战'
      : this.mode === 'training' ? '进入训练场'
      : this.mode === 'challenge' ? (run ? `继续挑战 · 第 ${run.stage} 关` : '开始挑战')
      : '准备好了，开打！';
    return `${label} <span>↗</span>`;
  }

  private controllers(): (number | null)[] {
    let n = 0;
    return this.who.map(w => w === 'player' ? n++ : null);
  }

  /** One on-screen key set on phones; two keyboard sets otherwise. */
  private maxPlayers(): number { return isTouch() ? 1 : 2; }

  /** CPU slots show the first key set. A player slot shows whichever set P-order gave it. */
  private scheme(slot: number): number {
    return this.who[slot] === 'player' ? (this.controllers()[slot] ?? 0) : 0;
  }

  /** Switch the whole action bar. Leaving 联网 cancels a room or a queue. */
  setNetLocked(on: boolean): void {
    if (on === this.netLocked) return;
    this.netLocked = on;
    document.body.classList.toggle('net-locked', on);
    this.refresh();
  }

  /** Update peer preview, skin and codename during the 10-second online ready phase. */
  setOnlinePeer(charId: string, codename: string, skinId = ''): void {
    if (this.netPeerCharId === charId && this.netPeerCode === codename && this.netPeerSkinId === skinId) return;
    this.netPeerCharId = charId;
    this.netPeerSkinId = skinId;
    this.netPeerCode = codename;
    this.refresh();
  }

  private setPlace(place: 'local' | 'net'): void {
    if (place === 'net' && !mailboxUsable(MAILBOX_URL)) return;
    if (place === this.place) return;
    this.onPick('mode');
    const leaving = this.place === 'net';
    this.place = place;
    if (place === 'net') this.side = 0;
    this.netLocked = false;
    this.netPeerCharId = '';
    this.netPeerSkinId = '';
    this.netPeerCode = '';
    document.body.classList.remove('net-locked');
    if (leaving) cancelOnline();
    this.refresh();
  }

  private focus(side: number): void {
    if (this.place === 'net') return;
    if (this.mode === 'challenge') return; // the enemy pair is never focusable
    if (side !== this.side) {
      this.side = side;
      this.onPick();
      this.refresh();
    }
    this.focusCurrentRoster();
  }

  private focusCurrentRoster(): void {
    const index = this.selected[this.side] ?? 0;
    const btn = $('roster').querySelector<HTMLButtonElement>(`.character[data-index="${index}"]`);
    btn?.focus({ preventScroll: true });
  }

  /** The last session's mode, picks, controllers and difficulty, so a revisit opens where it left off. */
  private restore(): void {
    let saved: SavedSelect | null = null;
    try {
      const hidden = localStorage.getItem(SHOW_HIDDEN_KEY);
      if (hidden === 'on') this.roster = this.allRoster;
      const raw = localStorage.getItem(STATE_KEY);
      if (raw) saved = JSON.parse(raw) as SavedSelect;
      if (hidden === null && saved?.showHidden === true) {
        this.roster = this.allRoster;
        localStorage.setItem(SHOW_HIDDEN_KEY, 'on');
      }
    } catch { /* private mode or junk */ }
    if (!saved || typeof saved !== 'object') return;
    // Display prefs do not depend on the match state, so a stale or junk match half cannot wipe them.
    if (typeof saved.grouped === 'boolean') this.grouped = saved.grouped;
    this.thumb = parseRosterThumb(saved.thumb);
    // Slots grow to four in team mode; challenge keeps one controller per fielded fighter.
    const need = saved.mode === 'team' ? 4 : 2;
    const picks = Array.isArray(saved.selectedIds) && saved.selectedIds.length === need
      ? saved.selectedIds.map(id => this.allRoster.find(c => c.id === id))
      : Array.isArray(saved.selected) && saved.selected.length === need
        ? saved.selected.map(i => Number.isInteger(i) ? this.allRoster[i] : undefined)
        : null;
    const isWho = (w: unknown): w is 'player' | 'cpu' => w === 'player' || w === 'cpu';
    // Absent kind (pre-split save) reads as 无尽激战; a parked 闯关 run pulls the default there too.
    const kind: ChallengeKind = saved.challengeKind === 'climb' || saved.challengeKind === 'brawl'
      ? saved.challengeKind
      : readRun('brawl') ? 'brawl' : readRun('climb') ? 'climb' : 'brawl';
    if (
      !MODES.includes(saved.mode)
      || !Number.isInteger(saved.difficulty) || saved.difficulty < 0 || saved.difficulty > 2
      || !picks
      || !Array.isArray(saved.who) || saved.who.length !== (saved.mode === 'challenge' ? foeCount(kind) + 1 : need)
      || !saved.who.every(isWho)
    ) return;
    this.mode = saved.mode;
    this.difficulty = saved.difficulty;
    this.challengeKind = kind;
    this.selected = picks.map((c, slot) => this.rosterIndex(c, slot));
    this.who = saved.mode === 'challenge'
      ? ['player', ...Array.from({ length: foeCount(kind) }, () => 'cpu' as const)]
      : [...saved.who];
    this.side = Number.isInteger(saved.side) && saved.side >= 0 && saved.side < need ? saved.side : 0;
    if (this.mode === 'challenge') this.side = 0;
    if (saved.stageId === 'random' || stagePool().some(s => s.id === saved.stageId)) this.stageId = saved.stageId!;
  }

  private save(): void {
    const selectedIds = this.selected.map(i => this.roster[i].id);
    const saved: SavedSelect = { mode: this.mode, difficulty: this.difficulty, challengeKind: this.challengeKind, selectedIds, who: this.who, side: this.side, stageId: this.stageId, grouped: this.grouped, thumb: this.thumb };
    try { localStorage.setItem(STATE_KEY, JSON.stringify(saved)); } catch { /* private mode */ }
  }

  private setMode(mode: Mode): void {
    if (this.place === 'net') {
      this.place = 'local';
      this.netLocked = false;
      document.body.classList.remove('net-locked');
      cancelOnline();
    }
    if (mode === this.mode) {
      this.refresh();
      return;
    }
    this.onPick('mode');
    if (mode === 'challenge') {
      // A fresh look at the stage-1 foe(s) every time the mode is entered — unless a run is
      // waiting, then the locked pair comes back exactly as it was.
      if (!readRun(this.challengeKind)) this.challengeEnemies = rollEnemies(foeCount(this.challengeKind));
      this.who = ['player', ...Array.from({ length: foeCount(this.challengeKind) }, () => 'cpu' as const)];
    } else if (mode === 'team') this.who = this.who.length === 2 ? [this.who[0], 'cpu', this.who[1], 'cpu'] : [this.who[0], 'cpu', 'cpu', 'cpu'];
    else this.who = this.who.length === 4 ? [this.who[0], this.who[2]] : [this.who[0], this.who[1]];
    if (mode === 'team' && this.selected.length === 2) {
      const used = new Set(this.selected);
      const extra: number[] = [];
      for (let i = 0; i < this.roster.length && extra.length < 2; i++) {
        if (!this.roster[i].hidden && !used.has(i)) { extra.push(i); used.add(i); }
      }
      while (extra.length < 2) extra.push(this.selected[0]);
      this.selected = [this.selected[0], extra[0], this.selected[1], extra[1]];
    } else if (mode !== 'team' && this.selected.length === 4) {
      this.selected = [this.selected[0], this.selected[2]];
      if (this.side > 1) this.side = 0;
    }
    this.mode = mode;
    // Challenge locks the focus to the player slot; the enemy pair is never picked.
    if (this.mode === 'challenge') this.side = 0;
    if (this.side >= this.selected.length) this.side = 0;
    this.refresh();
  }

  /** Switch challenge sub-mode. Each kind keeps its own run, so picking one never blocks the other. */
  private setChallengeKind(kind: ChallengeKind): void {
    if (kind === this.challengeKind || this.mode !== 'challenge') return;
    this.onPick('mode');
    this.challengeKind = kind;
    if (!readRun(kind)) this.challengeEnemies = rollEnemies(foeCount(kind));
    this.who = ['player', ...Array.from({ length: foeCount(kind) }, () => 'cpu' as const)];
    this.side = 0;
    this.refresh();
  }

  private pick(index: number): void {
    const card = this.rosterButtons[index];
    if (!card) return;
    // A waiting run locks the cast: the stage keeps its character until it is fought or abandoned.
    if (this.netLocked || (this.place !== 'net' && this.mode === 'challenge' && readRun(this.challengeKind))) {
      this.onPick('deny');
      this.nope(card);
      return;
    }
    if (this.place === 'net') this.side = 0;
    this.onPick('pick');
    const previous = this.selected[this.side];
    if (previous !== index) {
      this.selected[this.side] = index;
      if (this.place === 'net') {
        const id = this.roster[index].id;
        notifyOnlinePick(id, equippedSkinId(id));
      }
      this.refreshSelection([previous, index]);
      this.save();
      this.onShown(this.cast());
    }
    restartClass(card, 'picked', 0, 'card-sheen');
  }

  /** Refused click: the thing shakes its head instead of doing nothing. */
  private nope(el: HTMLElement): void {
    restartClass(el, 'nope');
  }

  /** 台词 types itself out whenever the slot changes hands. */
  private type(el: HTMLElement, text: string): void {
    clearInterval(this.typing.get(el));
    el.classList.remove('typing');
    if (reduceMotion() || !text) { el.textContent = text; return; }
    const chars = [...text];
    let n = 0;
    el.textContent = '';
    el.classList.add('typing');
    this.typing.set(el, window.setInterval(() => {
      n++;
      el.textContent = chars.slice(0, n).join('');
      if (n >= chars.length) {
        clearInterval(this.typing.get(el));
        el.classList.remove('typing');
      }
    }, 34));
  }

  private slotMark(p: number): string {
    if (this.mode === 'team') return ['1P', '2P', '3P', '4P'][p] ?? '人机';
    if (this.mode === 'challenge') return p === 0 ? '1P' : '人机';
    return p === 0 ? '1P' : '2P';
  }

  private rosterTag(p: number): string {
    if (this.mode === 'team') return this.who[p] === 'player' ? this.slotMark(p) : '人机';
    if (this.mode === 'challenge') return p === 0 ? '1P' : '人机';
    if (this.who[p] === 'cpu') return '人机';
    return this.who.filter(w => w === 'player').length > 1 ? (p === 0 ? '1P' : '2P') : '1P';
  }

  private summary(): string {
    const diff = ['轻松', '标准', '大师'][this.difficulty] ?? '标准';
    if (this.mode === 'training') return '训练场 · 不计胜负';
    if (this.mode === 'challenge') {
      const name = challengeName(this.challengeKind);
      const best = readBest(this.challengeKind);
      const run = readRun(this.challengeKind);
      return run
        ? `${name} · 第 ${run.stage} 关待续 · 对手已锁定 · 最高通关 ${bestLabel(best)} 关`
        : best > 0 ? `${name} · 大师人机 · 最高通关 ${bestLabel(best)} 关` : `${name} · 大师人机 · 尚未通关`;
    }
    if (this.mode === 'team') return this.teamSummary(diff);
    const [l, r] = this.who;
    if (l === 'player' && r === 'cpu') return `1V1 · 你打人机 · ${diff}`;
    if (l === 'cpu' && r === 'player') return `1V1 · 人机打你 · ${diff}`;
    if (l === 'player') return '1V1 · 本地对打';
    return `1V1 · 人机对打 · ${diff}`;
  }

  private teamSummary(diff: string): string {
    const left = this.who.slice(0, 2).filter(w => w === 'player').length;
    const right = this.who.slice(2).filter(w => w === 'player').length;
    const humans = left + right;
    const shape = humans === 0 ? '人机对打'
      : left === 1 && right === 1 ? '各自带人机队友'
      : left === 2 || right === 2 ? '两人组队对人机'
      : '一人带人机队友';
    return `2V2 · ${shape} · ${diff}`;
  }

  private shown(): SlotView[] {
    const net = this.place === 'net';
    if (!net && this.mode === 'challenge') {
      if (this.challengeKind === 'climb') {
        return [
          { slot: 0, name: 'name1', tag: 'p1tag', portrait: 'portrait1', facing: 1 },
          { slot: 1, name: 'name2', tag: 'p2tag', portrait: 'portrait2', facing: -1 },
        ];
      }
      return [
        { slot: 0, name: 'name1', tag: 'p1tag', portrait: 'portrait1', facing: 1 },
        { slot: 1, name: 'name2', tag: 'p2tag', portrait: 'portrait2', facing: -1 },
        { slot: 2, name: 'nameE', tag: 'pEtag', portrait: 'portraitE', facing: -1 },
      ];
    }
    const team = !net && this.mode === 'team';
    const right: SlotView = { slot: team ? 2 : 1, name: 'name2', tag: 'p2tag', portrait: 'portrait2', facing: -1 };
    const slots: SlotView[] = [
      { slot: 0, name: 'name1', tag: 'p1tag', portrait: 'portrait1', facing: 1 },
      right,
    ];
    if (team) {
      slots.splice(1, 0, { slot: 1, name: 'nameA', tag: 'pAtag', portrait: 'portraitA', facing: 1 });
      slots.push({ slot: 3, name: 'nameE', tag: 'pEtag', portrait: 'portraitE', facing: -1 });
    }
    return slots;
  }

  refresh(): void {
    const onlineAvailable = mailboxUsable(MAILBOX_URL);
    const net = this.place === 'net' && onlineAvailable;
    if (!onlineAvailable) this.place = 'local';
    const team = this.mode === 'team';
    const challenge = this.mode === 'challenge';
    const run = challenge && !net ? readRun(this.challengeKind) : null;
    if (run) {
      // A waiting run owns the foe(s) and the cast: show them locked, not the last thing browsed.
      this.challengeEnemies = run.enemies;
      const lead = this.roster.findIndex(c => c.id === run.char.id);
      if (lead >= 0) this.selected[0] = lead;
    } else if (challenge && this.challengeEnemies.length !== foeCount(this.challengeKind)) {
      // Landing on a kind with no run: field the right number of foes for its preview.
      this.challengeEnemies = rollEnemies(foeCount(this.challengeKind));
    }
    if (net && this.side !== 0) this.side = 0;
    const netTab = document.getElementById('net-tab') as HTMLButtonElement | null;
    if (netTab) {
      netTab.hidden = !onlineAvailable;
      netTab.classList.toggle('active', net);
    }
    const toyNetNote = document.getElementById('toy-net-note');
    if (toyNetNote) toyNetNote.hidden = onlineAvailable || !isBilibiliHost(globalThis.location?.hostname ?? '');
    const localActs = document.getElementById('local-actions');
    if (localActs) localActs.hidden = net;
    const netActs = document.getElementById('net-actions');
    if (netActs) netActs.hidden = !net;
    document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(b => b.classList.toggle('active', !net && b.dataset.mode === this.mode));
    if (net) noteOnlinePlace(true);
    $('select-stage').classList.toggle('team', team && !net);
    $('select-stage').classList.toggle('challenge', challenge && !net);
    $('select-stage').classList.toggle('solo', challenge && !net && this.challengeKind === 'climb');
    $('select-stage').classList.toggle('net', net);
    $('select-stage').classList.toggle('net-ready', net && !!this.netPeerCharId);
    $('preview-ally').hidden = net || !team;
    $('preview-enemy2').hidden = net || !(team || (challenge && this.challengeKind === 'brawl'));
    $('preview-enemy2').dataset.slot = String(team ? 3 : 2);
    $('preview-right').dataset.slot = String(team && !net ? 2 : 1);
    $('control-right').dataset.lead = String(team ? 2 : 1);
    // Challenge fixes the sides: solo player left, the CPU(s) right, nobody toggles a slot.
    document.querySelectorAll<HTMLElement>('.slot-control').forEach(el => { el.hidden = challenge || net; });
    (document.getElementById('difficulty-row') as HTMLElement).hidden = challenge;
    (document.getElementById('challenge-kind-row') as HTMLElement).hidden = !challenge;
    $('rules-text').textContent = net ? '联机 · 1V1 对战' : this.summary();
    document.querySelectorAll<HTMLElement>('.fighter-preview').forEach(el => {
      el.classList.toggle('active', !el.hidden && Number(el.dataset.slot) === this.side);
    });
    const max = this.maxPlayers();
    let players = 0;
    // Switching to a phone after two players were set keeps the earliest one.
    this.who = this.who.map(w => w === 'player' && ++players > max ? 'cpu' : w);
    const capped = Math.min(players, max) >= max;
    document.querySelectorAll<HTMLButtonElement>('.slot-control button').forEach(b => {
      const lead = Number((b.closest('.slot-control') as HTMLElement).dataset.lead);
      const who = this.who[lead];
      const on = who === b.dataset.who;
      b.classList.toggle('active', !!who && on);
      b.setAttribute('aria-pressed', String(!!who && on));
      const mate = b.parentElement?.querySelector<HTMLButtonElement>(`button:not([data-who="${b.dataset.who}"])`);
      const solo = !!mate && getComputedStyle(mate).display === 'none';
      const capNote = max === 1 ? '手机上只能一名玩家' : '玩家最多两名';
      b.title = capped && b.dataset.who === 'player' && !on ? capNote
        : solo && on ? `改为${b.dataset.who === 'player' ? '人机' : '玩家'}`
        : '';
    });
    const diffName = ['轻松', '标准', '大师'][this.difficulty] ?? '标准';
    document.querySelectorAll<HTMLButtonElement>('.slot-diff').forEach(b => {
      const box = b.parentElement?.querySelector<HTMLElement>('.slot-control');
      b.hidden = !box || box.hidden || this.who[Number(box.dataset.lead)] !== 'cpu';
      b.textContent = diffName;
      b.setAttribute('aria-label', `人机强度：${diffName}，点按切换`);
    });
    this.refreshSelection();
    const p1code = document.getElementById('p1code');
    const p2code = document.getElementById('p2code');
    if (net) {
      if (p1code) {
        p1code.textContent = formatCodename(ensureCodename());
        p1code.hidden = false;
      }
      if (p2code) {
        p2code.textContent = this.netPeerCode;
        p2code.hidden = false;
      }
    } else {
      if (p1code) p1code.hidden = true;
      if (p2code) p2code.hidden = true;
    }
    const mystery = document.getElementById('net-mystery-badge');
    const netCard = document.getElementById('net-slot-card');
    if (!net) {
      if (netCard) netCard.hidden = true;
      if (mystery) mystery.hidden = true;
    } else if (mystery) {
      mystery.hidden = !!this.netPeerCharId || !!(netCard && !netCard.hidden);
    }
    document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(b => b.classList.toggle('active', !net && b.dataset.mode === this.mode));
    document.querySelectorAll<HTMLButtonElement>('[data-difficulty]').forEach(b => b.classList.toggle('active', Number(b.dataset.difficulty) === this.difficulty));
    document.querySelectorAll<HTMLButtonElement>('[data-challenge-kind]').forEach(b => b.classList.toggle('active', b.dataset.challengeKind === this.challengeKind));
    const train = trainPrefs();
    $('round-rules').textContent = net
      ? '两胜制 · 60 秒 / 回合'
      : this.mode === 'training'
      ? '训练场 · 不计时 · 不计胜负'
        + (train.noCd ? ' · 无技能冷却' : '')
        + (train.infiniteUlt ? ' · 无限大招' : '')
      : this.mode === 'challenge'
        ? run
          ? `继续第 ${run.stage} 关 · 对手已锁定 · 单回合决胜 · 通关即下一关`
          : `每关随机${foeCount(this.challengeKind) === 1 ? '一' : '两'}名大师人机 · 单回合决胜 · 通关即下一关`
        : this.mode === 'team'
          ? '两胜制 · 一方全灭或超时比血量 · 60 秒 / 回合'
          : '两胜制 · 60 秒 / 回合';
    $('abandon').hidden = !(challenge && run);
    document.querySelectorAll<HTMLButtonElement>('#stage-grid .stage-card').forEach(b => {
      const on = b.dataset.stage === this.stageId;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    const stage = this.stage;
    $('stage-choice').textContent = net
      ? '开房和匹配使用 · ' + (this.stageId === 'random' ? '随机' : stage.name)
      : this.stageId === 'random' ? '默认随机' : '已选 · ' + stage.name;
    $('stage-caption').textContent = this.stageId === 'random' ? '随机场景 · 开打时揭晓' : stage.name;
    $('start').innerHTML = this.startLabel();
    $('start').setAttribute('aria-disabled', String(!!run?.char.hidden && !this.showsHidden));
    const humans = this.controllers().filter(x => x !== null).length;
    $('select-keys').textContent = net
      ? (isTouch() ? KEYS_TOUCH : KEYS_1P)
      : humans === 0
      ? '两边都是人机，开始后只看不打 · ESC 暂停'
      : isTouch() ? KEYS_TOUCH : humans === 2 ? KEYS_1P + ' · ' + KEYS_2P : KEYS_1P;
    this.save();
    this.placeStage();
    this.onShown(this.cast());
  }

  /** Picking changes the cast and details, not the mode controls or stage geometry. */
  private refreshSelection(indices: Iterable<number> = this.rosterButtons.keys()): void {
    const net = this.place === 'net';
    const team = this.mode === 'team';
    const challenge = this.mode === 'challenge';
    for (const v of this.shown()) {
      const c = this.slotChar(v);
      const blank = net && v.slot === 1 && !this.netPeerCharId;
      $(v.name).textContent = blank ? '等待对手' : c.name;
      $(v.tag).textContent = net ? (v.slot === 0 ? '你' : '对手')
        : challenge && v.slot > 0 ? '人机' : this.slotMark(v.slot);
      this.dress(v, blank ? null : c);
    }
    for (const i of indices) {
      const b = this.rosterButtons[i];
      if (!b) continue;
      const chosen = net || challenge
        ? (this.selected[0] === i ? [0] : [])
        : this.selected.flatMap((pick, p) => pick === i ? [p] : []);
      b.classList.toggle('p1', chosen.includes(0));
      b.classList.toggle('ally', !net && team && chosen.includes(1));
      b.classList.toggle('p2', !net && chosen.some(p => team ? p >= 2 : p === 1));
      b.setAttribute('aria-pressed', String(i === this.selected[this.side]));
      const tag = b.querySelector('.slot-tag') as HTMLElement;
      tag.hidden = !chosen.length;
      /* 「人机」在横屏显示成机器人图标（.tag-t 文字照留，桌面看文字）。 */
      const tagText = net ? '你' : [...new Set(chosen.map(p => this.rosterTag(p)))].join('/');
      if (tag.dataset.t !== tagText) {
        tag.dataset.t = tagText;
        tag.innerHTML = tagText.split('/').map(t => t === '人机' ? '<span class="tag-cpu" aria-label="人机"><svg class="tag-ico" viewBox="0 0 256 256" aria-hidden="true"><use href="#i-robot"/></svg><span class="tag-t">人机</span></span>' : `<span>${t}</span>`).join('<span class="tag-sep">/</span>');
      }
    }
    const c = this.roster[this.selected[this.side]];
    const scheme = net ? 0 : this.scheme(this.side);
    $('skill-owner').textContent = (net ? '你' : this.slotMark(this.side)) + ' · ' + c.name + (scheme ? ' · 小键盘' : '');
    $('flavor').textContent = c.title + ' · ' + c.quote;
    const touch = isTouch();
    const swapPas = (t: string): string => touch ? t.replaceAll('J / K', '轻 / 重') : scheme ? t.replaceAll('J / K', '1 / 2') : t;
    $('passive').innerHTML = `${esc(c.passive[0])}：${renderTerms(c.passive[1], swapPas)}`;
    const key = `${c.id}|${scheme}|${touch}`;
    if (key !== this.skillKey) {
      this.skillKey = key;
      $('skills').innerHTML = c.forms
        ? skillHTML(c, scheme, touch, c.forms.base.name) + skillHTML({ ...c, skills: c.forms.alt.skills }, scheme, touch, c.forms.alt.name)
        : skillHTML(c, scheme, touch);
    }
    this.onRefresh();
  }

  /** 横屏大厅（ui/lobby.ts）读的摘要：上场的人、规则一句、指着的场景（随机为 null）、招式表的主人和可切换的槽位。 */
  lobbyInfo(): LobbyInfo {
    const net = this.place === 'net';
    const owner = this.roster[this.selected[net ? 0 : this.side]];
    const sides = net || this.mode === 'challenge' ? [] : this.shown().map(v => ({ slot: v.slot, mark: this.slotMark(v.slot), name: shortName(this.slotChar(v)) }));
    return {
      cast: this.cast(),
      rules: net ? '联机 · 1V1 对战' : this.summary(),
      stage: this.stageId === 'random' ? null : this.stage,
      owner,
      moves: owner.skills.length + (owner.forms?.alt.skills.length ?? 0),
      side: net ? 0 : this.side,
      sides,
    };
  }

  /** 舞台换了容器（横屏子视图把它搬进页面壳）之后重新铺背景：尺寸变了，但不一定有 resize。 */
  relayout(): void { this.placeStage(); }

  /** 招式表换成某个槽位的人，和点舞台上那个立绘一样。 */
  pickSide(side: number): void { this.focus(side); }

  /** A slot's colour, title and typed quote. Animations restart only when the character changes. */
  private dress(v: SlotView, c: CharacterData | null): void {
    const box = $(v.portrait).closest<HTMLElement>('.fighter-preview');
    const suffix = v.name.slice(4);
    if (!box) return;
    const id = c?.id ?? '';
    if (box.dataset.cid === id) return;
    if (c) box.style.setProperty('--c', c.color);
    else box.style.removeProperty('--c');
    box.dataset.cid = id;
    $('title' + suffix).textContent = c?.title ?? '';
    this.type($('quote' + suffix), c ? `「${c.quote.replace(/^「|」$/g, '')}」` : '');
    if (c) restartClass(box, 'arrive', 800);
  }

  /** Whoever is standing on the stage right now. The first screen loads these idle sheets before the rest of the roster. */
  cast(): CharacterData[] {
    return this.shown().map(v => this.slotChar(v));
  }

  /** Call from requestAnimationFrame while the select screen is visible. */
  animate(now: number): void {
    const dt = Math.min((now - this.lastFrame) / 1000, .05);
    this.lastFrame = now;
    this.time += dt;
    this.motion?.tick(this.time, dt);
    for (const v of this.shown()) {
      this.portrait($(v.portrait) as HTMLCanvasElement, this.slotChar(v), v.facing, PORTRAIT_SCALE, PORTRAIT_FOOT, true);
    }
    // Thumbs are checked at ~15fps; a settled one costs a signature compare, not a repaint.
    if (now - this.lastRosterDraw >= 66) {
      this.lastRosterDraw = now;
      for (const i of this.near) {
        // A card showing its avatar hides the sprite, unless it fell back to it.
        if (this.rosterButtons[i]?.dataset.view === 'face') continue;
        this.portrait(this.rosterCanvases[i], dressCharacter(this.roster[i]), 1, .46, 93);
      }
    }
  }

  /** Challenge enemy slots read the rolled pair; online slot 1 shows peer's choice when known, or mirrors player's choice; every other slot reads the roster selection. */
  private slotChar(v: SlotView): CharacterData {
    if (this.place === 'net' && v.slot === 1) {
      const peer = this.netPeerCharId ? this.allRoster.find(c => c.id === this.netPeerCharId) : undefined;
      return peer ? applySkin(peer, this.netPeerSkinId) : dressCharacter(this.roster[this.selected[0]]);
    }
    const base = this.mode === 'challenge' && v.slot > 0 ? this.challengeEnemies[v.slot - 1] : this.roster[this.selected[v.slot]];
    return dressCharacter(base);
  }

  private design(canvas: HTMLCanvasElement): { w: number; h: number } {
    let d = this.designs.get(canvas);
    if (!d) this.designs.set(canvas, d = { w: canvas.width, h: canvas.height });
    return d;
  }

  private portrait(canvas: HTMLCanvasElement, c: CharacterData, facing: 1 | -1, scale: number, baseY: number, stage = false): void {
    const ctx = canvas.getContext('2d');
    const view = viewOf(this.views, c);
    if (!ctx || !view) return;
    const design = this.design(canvas);
    const k = fitCanvasCached(canvas, design.w, design.h);
    if (k === null) return;
    const waiting = !!view.idleReady && !view.idleReady();
    const wasWaiting = canvas.classList.contains('pending');
    if (waiting !== wasWaiting) canvas.classList.toggle('pending', waiting);
    if (waiting) {
      if (!wasWaiting) ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    // Reuse the stand-in instead of building a fresh Fighter every frame; the view only
    // reads its anim clock, so advancing it in place draws exactly the same pose.
    const key = viewKey(c);
    let pv = this.previewCache.get(canvas);
    if (!pv || pv.id !== key || pv.facing !== facing) {
      pv = { id: key, facing, f: previewFighter(c, 0, facing), enter: NaN, landed: false, drawn: '' };
      this.previewCache.set(canvas, pv);
    }
    pv.f.animTime = this.time;
    // The entrance starts on the first frame that can actually show her, so a slow picture still
    // gets its spotlight; the CSS beam is cued from here so the two always share one clock.
    if (Number.isNaN(pv.enter)) {
      const show = stage && !reduceMotion();
      pv.enter = show ? this.time : -99;
      const box = canvas.closest<HTMLElement>('.fighter-preview');
      if (show && box) restartClass(box, 'beam');
    }
    const e = this.time - pv.enter;
    // The idle sprite is a single still cell, so once the entrance has settled the picture only
    // changes with the backing size (fitCanvas resizes, which also clears). A missing sheet's
    // block-figure stand-in therefore holds still too, which is fine for an error path.
    const settled = e >= SETTLE;
    const sig = `${canvas.width}x${canvas.height}`;
    if (settled && pv.drawn === sig) return;
    pv.drawn = settled ? sig : '';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(design.w / 2 * k, baseY * k);
    ctx.scale(scale * k, scale * k);
    if (stage) this.drawGround(ctx, c, e);
    if (e >= APPEAR + SQUASH) view.draw(ctx, pv.f, 0, 0, 1);
    else this.drawEntrance(ctx, view, pv, c, e);
    ctx.restore();
  }

  /** Under a stage portrait, in world units with the feet at 0, painted before the body: a flat
   *  ring of her signature colour on the floor (lifted toward white so dark colours still read; it
   *  swells briefly when she lands) and the dark contact shadow that puts her feet on the stage.
   *  Drawn in the canvas so it is pinned to the feet at every canvas size and never resizes the grid. */
  private drawGround(ctx: CanvasRenderingContext2D, c: CharacterData, e: number): void {
    const land = e < APPEAR ? 0 : Math.exp(-(e - APPEAR) * 4);
    ctx.save();
    ctx.translate(0, SOLE);
    ctx.scale(1, .16);
    const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, 62 + 10 * land);
    pool.addColorStop(0, lighten(c.color, .45));
    pool.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = .2 + .35 * land;
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.arc(0, 0, 72, 0, Math.PI * 2);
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
  }

  /** 登场: she condenses out of the spotlight. A white silhouette settles a short way down inside
   *  the canvas (never across its edge), colour comes in as the light leaves her, then a small
   *  squash and one thin ring on the floor. World units, foot at 0. */
  private drawEntrance(ctx: CanvasRenderingContext2D, view: FighterView, pv: { f: Fighter; landed: boolean; facing: number }, c: CharacterData, e: number): void {
    if (e < APPEAR) {
      const u = Math.max(0, e) / APPEAR;
      const y = -DESCEND * (1 - u * u);
      ctx.save();
      ctx.translate(0, y);
      ctx.scale(1 - .03 * (1 - u), 1 + .05 * (1 - u));
      view.draw(ctx, pv.f, 0, 0, Math.min(1, u * 1.6));
      view.draw(ctx, pv.f, 0, 0, (1 - u) * .95, '#ffffff');
      ctx.restore();
      return;
    }
    const s = e - APPEAR;
    if (!pv.landed) {
      pv.landed = true;
      if (performance.now() - this.lastLand > 90) { this.lastLand = performance.now(); this.onLand(); }
    }
    // One thin ring, floor first so the body covers it.
    const r = Math.min(1, s / SQUASH);
    const ease = 1 - (1 - r) ** 3;
    ctx.save();
    ctx.globalAlpha = (1 - r) * .55;
    ctx.strokeStyle = lighten(c.color, .55);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 24 + 46 * ease, (24 + 46 * ease) * .18, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    // Damped squash about the feet, small enough to read as weight rather than rubber.
    const wob = Math.exp(-7 * r) * Math.cos(r * 10);
    ctx.save();
    ctx.scale(1 + .05 * wob, 1 - .07 * wob);
    view.draw(ctx, pv.f, 0, 0, 1);
    const glint = Math.max(0, 1 - s / .16);
    if (glint > 0) view.draw(ctx, pv.f, 0, 0, glint * .35, '#ffffff');
    ctx.restore();
  }

  /** One backdrop for the whole select panel. Cover first, then sit the floor on the portrait feet. */
  private placeStage(): void {
    const panel = $('select-stage');
    const layer = $('stage-bg');
    const canvas = $('portrait1') as HTMLCanvasElement;
    const panelBox = panel.getBoundingClientRect();
    const box = canvas.getBoundingClientRect();
    if (!this.stage.image || !panel.clientWidth || !panel.clientHeight || !box.height) return;
    // The picture lives on a layer that overhangs the panel by BG_BLEED, so the parallax can slide it.
    // object-fit: contain, object-position: center bottom — the design raster sits on the box's
    // bottom edge, so the foot line is measured from there, independent of the backing store.
    const fit = Math.min(box.width / PORTRAIT_W, box.height / PORTRAIT_H);
    const footScreen = box.bottom - (PORTRAIT_H - PORTRAIT_FOOT) * fit;
    const cover = stageCover(panel.clientWidth + BG_BLEED * 2, panel.clientHeight + BG_BLEED * 2, panelBox.bottom + BG_BLEED - footScreen, this.stage.groundY ?? FLOOR);
    const image = this.liteStage ? stageThumbSrc(this.stage.image) : this.stage.image;
    panel.dataset.stageSrc = image;
    applyImageUrl(image, url => {
      if (panel.dataset.stageSrc !== image) return;
      layer.style.backgroundImage = `url("${url}")`;
    });
    layer.style.backgroundRepeat = 'no-repeat';
    layer.style.backgroundSize = `${cover.width}px ${cover.height}px`;
    layer.style.backgroundPosition = `center bottom ${cover.fromBottom}px`;
  }
}

/** Re-run a one-shot CSS animation class even when it is already on the element. The class comes
 *  off when the element's own animation ends, or after `ms` when only its children animate. */
const classTimers = new WeakMap<HTMLElement, Map<string, number>>();
function restartClass(el: HTMLElement, cls: string, ms = 0, endAnimation = ''): void {
  if (reduceMotion()) { el.classList.remove(cls); return; }
  if (el.classList.contains(cls)) {
    el.classList.remove(cls);
    void el.offsetWidth;
  }
  el.classList.add(cls);
  if (ms) {
    let timers = classTimers.get(el);
    if (!timers) classTimers.set(el, timers = new Map());
    clearTimeout(timers.get(cls));
    timers.set(cls, window.setTimeout(() => el.classList.remove(cls), ms));
    return;
  }
  el.addEventListener('animationend', function done(ev) {
    // Card, portrait and pseudo-element animations have different end times.
    if (ev.target !== el || (endAnimation && ev.animationName !== endAnimation)) return;
    el.classList.remove(cls);
    el.removeEventListener('animationend', done);
  });
}

/** Mix a #rrggbb toward white by `k` (0..1). */
function lighten(hex: string, k: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const ch = (shift: number) => Math.round(((n >> shift) & 255) * (1 - k) + 255 * k);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}
