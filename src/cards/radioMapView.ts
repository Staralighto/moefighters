/* 卡牌模式 · 午夜电台选关地图视图（同屏 ~3 列横滑 + 正交圆角连线 + 8 色节点 + 可达脉冲 + 右侧直面板）。 */
import { staticUrl, loadImage } from '../assets/loader.ts';
import { reducedMotion } from '../ui/motion.ts';
import type { MobKind } from './battle.ts';
import { FLOOR_CONFIGS, LEVEL_MAX, MAX_FLOOR, NOISE_DISTORTED, NOISE_OVERCLOCK, NOISE_OVERLOAD, NOISE_STATIC } from './constants.ts';
import { BOSS_GIMMICK_INFO, charAvatarUrl, clockForProgress, mapProgress, type MapNode, mobFaceHtml, NODE_LABELS, reachableNodeIds } from './map.ts';
import { expForLevelStart, expForNextLevel, previewExpOutcome, type Run } from './run.ts';

// Window rectangles in city-map.webp, in the order that wins illuminate them.
const CITY_WINDOWS = [
  [418, 790, 5, 8], [1182, 841, 5, 7], [830, 840, 6, 7], [1574, 813, 13, 18],
  [637, 817, 7, 9], [1347, 825, 5, 7], [338, 885, 12, 19], [1142, 864, 5, 6],
  [72, 783, 11, 20], [1320, 811, 5, 8], [232, 885, 12, 19], [661, 824, 5, 8],
  [88, 783, 10, 20], [947, 872, 5, 6], [1250, 914, 9, 17], [787, 839, 6, 7],
] as const;

const ICONS: Record<MapNode['type'], string> = {
  fight: `<svg viewBox="0 0 48 34" fill="currentColor">
    <rect x="4" y="14" width="3.6" height="6" rx="1"/>
    <rect x="10" y="10" width="3.6" height="14" rx="1"/>
    <rect x="16" y="6" width="3.6" height="22" rx="1"/>
    <rect x="22.2" y="2" width="3.6" height="30" rx="1"/>
    <rect x="28.4" y="7" width="3.6" height="20" rx="1"/>
    <rect x="34.4" y="11" width="3.6" height="12" rx="1"/>
    <rect x="40.4" y="14" width="3.6" height="6" rx="1"/>
  </svg>`,
  elite: `<svg viewBox="0 0 48 34" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
    <path d="M3 18h8l4.5-9 5 18 5.5-21 5 19 4-7h10"/>
  </svg>`,
  letter: `<svg viewBox="0 0 48 34" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linejoin="round">
    <rect x="7" y="6" width="34" height="22" rx="1.5"/>
    <path d="M8 7l16 12L40 7"/>
  </svg>`,
  ad: `<svg viewBox="0 0 48 34" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">
    <path d="M7 13h7l13-7v22l-13-7H7z" fill="currentColor" stroke="none"/>
    <path d="M12 21l2.5 7h4l-2.2-7" fill="currentColor" stroke="none"/>
    <path d="M32 12a7 7 0 010 10M36.5 9a11.5 11.5 0 010 16"/>
  </svg>`,
  request: `<svg viewBox="0 0 48 34" fill="currentColor">
    <path d="M18 24V7.5L36 4v17.5h-3.4V8.5L21.4 10.7V24z"/>
    <ellipse cx="14.6" cy="25.2" rx="5.2" ry="4" transform="rotate(-18 14.6 25.2)"/>
    <ellipse cx="32.6" cy="22.4" rx="5.2" ry="4" transform="rotate(-18 32.6 22.4)"/>
  </svg>`,
  prize: `<svg viewBox="0 0 48 34" fill="currentColor">
    <path d="M8 10.5C8 6.5 39 6.5 39 10.5v4.2h-8.2v-2.2H16.2v2.2H8z"/>
    <path d="M14.5 15h18l5 9.5c.6 1.2-.2 2.5-1.5 2.5H11c-1.3 0-2.1-1.3-1.5-2.5z"/>
    <circle cx="23.5" cy="21" r="3.4" fill="#1b132b" opacity="0.22"/>
  </svg>`,
  hidden: `<svg viewBox="0 0 48 34" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round">
    <path d="M18 10.5c0-3.3 2.7-5.5 6-5.5s6 2 6 5c0 3-3.5 4.2-5 6-.8 1-1 2.2-1 3.6"/>
    <circle cx="24" cy="27.2" r="2.3" fill="currentColor" stroke="none"/>
  </svg>`,
  tower: `<svg viewBox="0 0 48 40" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M24 13L15 36M24 13l9 23M18.2 26.5h11.6M16.2 32.5h15.6M20 20.5l8 5.5M28 20.5l-8 5.5"/>
    <circle cx="24" cy="11.5" r="2.6" fill="currentColor" stroke="none"/>
    <path d="M16.5 6.8a8.5 8.5 0 000 9.6M31.5 6.8a8.5 8.5 0 010 9.6"/>
    <path d="M12.2 3.8a13.5 13.5 0 000 15.6M35.8 3.8a13.5 13.5 0 010 15.6"/>
  </svg>`,
};

const NOISE_TIER_TEXT = ['清晰', '微弱干扰', '高频畸变', '频段过载'];

export interface RadioMapHooks {
  onEnter(node: MapNode, overclock: boolean): void;
  onDeck(): void;
  onRelics(): void;
  onExit(): void;
}

export class RadioMapView {
  readonly el: HTMLElement;
  private run: Run;
  private selectedId: number | null = null;
  private overclock = false;
  private nodePos: [number, number][] = [];
  private noisePat: HTMLCanvasElement | null = null;
  private cityArt: HTMLImageElement | null = null;
  private drag: { x: number; left: number; moved: boolean } | null = null;
  private lastFloor = -1;

  constructor(run: Run, private readonly hooks: RadioMapHooks) {
    this.run = run;
    this.el = document.createElement('section');
    this.el.className = 'rm-stage';
    this.el.innerHTML = `
      <canvas class="rm-bg"></canvas>
      <svg class="rm-beam"></svg>

      <div class="rm-brand-wrap">
        <button class="rm-exit-btn" type="button" data-rm="exit" title="退出并保留进度" aria-label="退出并保留进度">←</button>
        <div class="rm-radar-dot"></div>
        <div class="rm-brand-stack">
          <div class="rm-on-air"><span>ON AIR</span></div>
          <h1 class="rm-brand-title"><span>MIDNIGHT</span><span>RADIO</span></h1>
          <div class="rm-brand-meta">
            <span class="rule"></span>
            <span class="rm-brand-floor">F1/5 · 开播试音</span>
            <span class="rm-brand-ch">CH-01</span>
            <span class="hatch">///////</span>
          </div>
        </div>
      </div>

      <div class="rm-hang-wrap">
        <div class="rm-hang-wires"></div>
        <div class="rm-hang-bar">
          <div class="rm-hang-signal">
            <span class="lbl">NOISE <em class="rm-noise-pct">0%</em></span>
            <div class="rm-sig-bars rm-noise-bars"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
          </div>
          <div class="rm-hang-ruler">
            <div class="nums"></div>
            <div class="ticks"></div>
            <div class="rm-hang-needle"></div>
          </div>
          <div class="rm-hang-clock">23:00</div>
        </div>
      </div>

      <div class="rm-top-tags">
        <button class="rm-top-tag rm-tag-lvl" type="button" data-rm="level" title="频道热度等级（升级回复体力）">
          <div class="inner"><span class="rm-lvl-txt">LV.1</span><i class="rm-exp-bar"><b></b></i></div>
        </button>
        <button class="rm-top-tag" type="button" data-rm="hp" title="当前体力">
          <div class="inner"><span class="rm-tag-hp">60/60</span></div>
        </button>
        <button class="rm-top-tag" type="button" data-rm="listeners" title="听众数（商店货币）">
          <div class="inner">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0114 0"/></svg>
            <span class="rm-tag-lis">60</span>
          </div>
        </button>
        <button class="rm-top-tag" type="button" data-rm="relics" title="查看已拥有藏品">
          <div class="inner">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l2.6 5.5 6 .8-4.3 4.2 1 6-5.3-2.9-5.3 2.9 1-6L3.4 9.3l6-.8z"/></svg>
            <span class="rm-tag-rel">1</span>
          </div>
        </button>
        <button class="rm-top-tag" type="button" data-rm="deck" title="查看牌组">
          <div class="inner">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
              <rect x="6" y="4" width="11" height="15" rx="1.5" fill="currentColor" fill-opacity="0.2"/>
              <path d="M9 20h10V7"/>
            </svg>
            <span class="rm-tag-deck">10</span>
          </div>
        </button>
      </div>

      <div class="rm-map-scroll">
        <div class="rm-map-world">
          <svg class="rm-links"></svg>
        </div>
      </div>

      <aside class="rm-info-panel" aria-live="polite">
        <div class="rm-info-body">
          <div class="rm-info-top-meta">
            <span class="rm-panel-ch">CH-01</span>
            <span class="rm-panel-kind">频道争夺</span>
            <button class="rm-panel-close" type="button" data-rm="close-panel" title="收起详情">×</button>
          </div>
          <div class="rm-info-freq-band">
            <div class="rm-info-freq-num">88.1</div>
          </div>
          <div class="rm-info-sub-meta">
            <div class="rm-info-stereo-row">
              <span>MHz</span>
              <span class="rm-panel-hint">STEREO</span>
              <div class="pips"><i></i><i></i><i class="off"></i></div>
            </div>
            <div class="rm-info-sig-row">
              <span>SIGNAL</span>
              <div class="rm-sig-bars rm-panel-sig"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
            </div>
          </div>
          <div class="rm-viewfinder">
            <div class="rm-vf-corners"></div>
            <div class="rm-vf-icon"></div>
          </div>
          <div class="rm-slots"></div>
          <div class="rm-mini-ruler">
            <div class="nums"></div>
            <div class="ticks"></div>
            <div class="rm-mini-needle"></div>
          </div>
          <div class="rm-node-brief"></div>
          <button class="rm-overclock-btn" type="button" data-rm="overclock" hidden>
            <span>超频 +${NOISE_OVERCLOCK}% 杂讯</span>
            <small>敌强 · 掉藏品</small>
          </button>
          <button class="rm-go-btn" type="button" data-rm="go">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>
            <span class="rm-go-txt">调到此台</span>
          </button>
          <div class="rm-info-foot-hatch">////////////////</div>
        </div>
      </aside>
    `;

    this.el.addEventListener('click', this.onClick);
    const scroll = this.$('.rm-map-scroll');
    scroll.addEventListener('scroll', this.onScroll, { passive: true });
    scroll.addEventListener('pointerdown', this.onPointerDown);
    scroll.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    this.buildHangRuler();
    void loadImage('/cards/scenes/city-map.webp').then(art => {
      this.cityArt = art;
      if (this.el.isConnected) this.drawBg();
    }).catch(() => {});
  }

  private $<T extends Element = HTMLElement>(sel: string): T { return this.el.querySelector(sel) as T; }

  private beamRaf = 0;
  private beamViewBox = '';
  private beamPoly: SVGPolygonElement | null = null;

  destroy(): void {
    if (this.beamRaf) { cancelAnimationFrame(this.beamRaf); this.beamRaf = 0; }
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
  }

  deselect(): boolean {
    if (this.selectedId === null) return false;
    this.selectedId = null;
    this.overclock = false;
    this.syncPanelState();
    this.renderLinks();
    this.syncNodeSelection();
    this.renderBeam();
    return true;
  }

  update(run: Run): void {
    this.run = run;
    this.overclock = false;
    this.selectedId = null;
    const floorChanged = this.lastFloor !== run.floor;
    this.lastFloor = run.floor;
    this.render();
    this.scrollToFrontier(!floorChanged);
  }

  render(): void {
    this.paintHud();
    this.renderNodes();
    this.syncPanelState();
    this.updatePanel();
    this.renderBeam();
    this.drawBg();
  }

  private syncPanelState(): void {
    const hasSel = this.selectedId !== null;
    this.el.classList.toggle('has-sel', hasSel);
    this.$<HTMLElement>('.rm-info-panel').inert = !hasSel;
    if (!hasSel) {
      const cur = this.run.map.currentId !== null ? this.run.map.nodes[this.run.map.currentId] : this.run.map.nodes[0];
      const freq = cur?.freq ?? 88.1;
      const pct = Math.max(2, Math.min(98, ((freq - 88) / 20) * 100));
      this.$('.rm-hang-needle').style.left = pct + '%';
      this.$('.rm-brand-ch').textContent = cur?.ch ?? 'CH-01';
    }
  }

  private onScroll = (): void => {
    if (this.selectedId === null || this.beamRaf) return;
    this.beamRaf = requestAnimationFrame(() => {
      this.beamRaf = 0;
      this.renderBeam();
    });
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse' && e.button === 0) {
      const scroll = this.$('.rm-map-scroll');
      this.drag = { x: e.clientX, left: scroll.scrollLeft, moved: false };
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.drag) return;
    const d = e.clientX - this.drag.x;
    if (Math.abs(d) > 6) this.drag.moved = true;
    this.$('.rm-map-scroll').scrollLeft = this.drag.left - d;
  };

  private onPointerUp = (): void => {
    if (this.drag?.moved) {
      const scroll = this.$('.rm-map-scroll');
      const stop = (ev: Event) => { ev.stopPropagation(); ev.preventDefault(); };
      scroll.addEventListener('click', stop, { capture: true, once: true });
      setTimeout(() => scroll.removeEventListener('click', stop, { capture: true }), 0);
    }
    this.drag = null;
  };

  private onWheel = (e: WheelEvent): void => {
    const scroll = this.$('.rm-map-scroll');
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      scroll.scrollLeft += e.deltaY;
      e.preventDefault();
    }
  };

  private onClick = (e: MouseEvent): void => {
    const t = e.target as Element;
    const act = t.closest<HTMLElement>('[data-rm]')?.dataset.rm;
    if (act === 'exit') { this.hooks.onExit(); return; }
    if (act === 'deck') { this.hooks.onDeck(); return; }
    if (act === 'relics') { this.hooks.onRelics(); return; }
    if (act === 'close-panel') { this.deselect(); return; }
    if (act === 'overclock') {
      this.overclock = !this.overclock;
      this.updatePanel();
      return;
    }
    if (act === 'go') {
      if (this.selectedId === null) return;
      const node = this.run.map.nodes[this.selectedId];
      const reach = reachableNodeIds(this.run.map);
      if (node && reach.includes(node.id)) {
        const allowOc = node.type === 'fight' || node.type === 'elite';
        this.hooks.onEnter(node, allowOc && this.overclock);
      }
      return;
    }
    const nodeEl = t.closest<HTMLElement>('.rm-node');
    if (nodeEl) {
      const nid = Number(nodeEl.dataset.nid);
      if (this.selectedId === nid) return;
      this.selectedId = nid;
      this.overclock = false;
      this.syncPanelState();
      this.syncNodeSelection();
      this.renderLinks();
      this.updatePanel();
      this.revealSelected(true);
      this.renderBeam();
      return;
    }
    if (!t.closest('.rm-info-panel') && !t.closest('.rm-top-tags') && !t.closest('.rm-brand-wrap')) {
      this.deselect();
    }
  };

  private scrollToFrontier(smooth: boolean): void {
    const scroll = this.$('.rm-map-scroll');
    const nodes = this.run.map.nodes;
    if (!nodes.length || !this.nodePos.length) return;
    const reach = reachableNodeIds(this.run.map);
    const focusIds = reach.length ? reach : (this.run.map.currentId !== null ? [this.run.map.currentId] : [0]);
    const minX = Math.min(...focusIds.map(id => this.nodePos[id]?.[0] ?? 0));
    const vw = scroll.clientWidth || window.innerWidth;
    const target = Math.max(0, minX - vw * 0.24);
    scroll.scrollTo({ left: target, behavior: smooth && !reducedMotion() ? 'smooth' : 'auto' });
  }

  private revealSelected(smooth: boolean): void {
    if (this.selectedId === null) return;
    const pos = this.nodePos[this.selectedId];
    if (!pos) return;
    const scroll = this.$('.rm-map-scroll');
    const panelW = this.$('.rm-info-panel').offsetWidth || 320;
    const visW = Math.max(200, (scroll.clientWidth || window.innerWidth) - panelW);
    const x = pos[0] - scroll.scrollLeft;
    const margin = window.innerHeight <= 500 || window.innerWidth <= 960 ? 64 : 96;
    if (x >= margin && x <= visW - margin) return;
    const target = Math.max(0, pos[0] - visW * 0.45);
    scroll.scrollTo({ left: target, behavior: smooth && !reducedMotion() ? 'smooth' : 'auto' });
  }

  private buildHangRuler(): void {
    const nums = this.$('.rm-hang-ruler .nums');
    const ticks = this.$('.rm-hang-ruler .ticks');
    nums.innerHTML = '';
    ticks.innerHTML = '';
    for (let f = 88; f <= 108; f += 0.5) {
      const pct = ((f - 88) / 20) * 100;
      const maj = Number.isInteger(f) && f % 4 === 0;
      const i = document.createElement('i');
      i.className = maj ? 'maj' : 'min';
      i.style.left = pct + '%';
      ticks.appendChild(i);
      if (maj) {
        const s = document.createElement('span');
        s.textContent = f === 108 ? '108.0' : f.toFixed(1);
        if (f === 88) { s.style.left = '0%'; s.style.transform = 'none'; }
        else if (f === 108) { s.style.left = '100%'; s.style.transform = 'translateX(-100%)'; }
        else s.style.left = pct + '%';
        nums.appendChild(s);
      }
    }
  }

  private paintHud(): void {
    const r = this.run;
    const cfg = FLOOR_CONFIGS[Math.max(0, Math.min(MAX_FLOOR - 1, r.floor - 1))];
    const prog = mapProgress(r.map);
    this.$('.rm-hang-clock').textContent = clockForProgress(prog, r.floor);
    this.$('.rm-brand-floor').textContent = `F${r.floor}/${MAX_FLOOR} · ${cfg.name}`;
    this.$('.rm-tag-hp').textContent = `${r.hp}/${r.maxHp}`;
    this.$('.rm-tag-lis').textContent = String(r.listeners);
    this.$('.rm-tag-rel').textContent = String(r.relics.length);
    this.$('.rm-tag-deck').textContent = String(r.deck.length);

    this.$('.rm-lvl-txt').textContent = `LV.${r.level}`;
    const prevExp = expForLevelStart(r.level);
    const nextExp = expForNextLevel(r.level);
    const expPct = r.level >= LEVEL_MAX ? 100 : Math.max(0, Math.min(100, ((r.exp - prevExp) / Math.max(1, nextExp - prevExp)) * 100));
    this.$<HTMLElement>('.rm-exp-bar b').style.width = `${expPct}%`;
    this.$('.rm-tag-lvl').setAttribute('title', r.level >= LEVEL_MAX
      ? `频道热度 LV.${r.level} (MAX)`
      : `频道热度 LV.${r.level} · 经验 ${r.exp}/${nextExp}（升级回复体力并 +3 上限）`);

    const n = r.noise;
    const tier = n >= NOISE_OVERLOAD ? 3 : n >= NOISE_DISTORTED ? 2 : n >= NOISE_STATIC ? 1 : 0;
    const pctEl = this.$('.rm-noise-pct');
    pctEl.textContent = `${n}% · ${NOISE_TIER_TEXT[tier]}`;
    const wrap = this.$('.rm-hang-bar');
    wrap.classList.toggle('warn', tier === 1 || tier === 2);
    wrap.classList.toggle('crit', tier === 3);

    const bars = this.$('.rm-noise-bars').children;
    const litCount = Math.round((n / 100) * bars.length);
    for (let i = 0; i < bars.length; i++) bars[i].classList.toggle('on', i < litCount);
  }

  private renderNodes(): void {
    const scroll = this.$('.rm-map-scroll');
    const world = this.$('.rm-map-world');
    for (const old of [...world.querySelectorAll('.rm-node')]) old.remove();

    const vw = scroll.clientWidth || window.innerWidth || 1000;
    const H = scroll.clientHeight || 420;
    const phone = window.innerHeight <= 500 || window.innerWidth <= 960;
    const padLeft = phone ? 64 : 114;
    const padRight = phone ? 280 : 390;
    const colStep = Math.max(phone ? 155 : 240, Math.round(vw / 3.15));
    const maxCol = Math.max(1, ...this.run.map.nodes.map(n => n.col));
    const worldW = Math.round(padLeft + maxCol * colStep + padRight);
    world.style.width = `${worldW}px`;
    const laneY = [0.18, 0.50, 0.82];

    const nodes = this.run.map.nodes;
    const reach = new Set(reachableNodeIds(this.run.map));
    this.nodePos = nodes.map(n => [Math.round(padLeft + n.col * colStep), Math.round(laneY[n.lane] * H)]);

    this.renderLinks(worldW, H);

    nodes.forEach((n, idx) => {
      const el = document.createElement('div');
      const isAvail = reach.has(n.id);
      const cls = ['rm-node', `type-${n.type}`];
      if (n.done) cls.push('done');
      else if (isAvail) cls.push('avail');
      else cls.push('locked');
      if (n.type === 'tower') cls.push('boss');
      if (n.id === this.selectedId) cls.push('sel');
      el.className = cls.join(' ');
      el.dataset.nid = String(n.id);
      el.style.left = this.nodePos[idx][0] + 'px';
      el.style.top = this.nodePos[idx][1] + 'px';
      el.innerHTML = `
        <div class="plate-back"></div>
        <div class="plate-wire"></div>
        ${isAvail ? '<div class="plate-pulse"></div>' : ''}
        <div class="plate-main"></div>
        ${n.type === 'tower' ? '<div class="boss-tag"></div>' : ''}
        <div class="content">
          <span class="freq">${n.freq.toFixed(1)}</span>
          <span class="ico">${ICONS[n.type]}</span>
          <span class="kind-lbl">${NODE_LABELS[n.type]}</span>
        </div>`;
      world.appendChild(el);
    });
  }

  private renderLinks(W?: number, H?: number): void {
    const scroll = this.$('.rm-map-scroll');
    const world = this.$('.rm-map-world');
    const svg = this.$<SVGSVGElement>('.rm-links');
    const width = W ?? (world.clientWidth || scroll.clientWidth || 1000);
    const height = H ?? (scroll.clientHeight || 420);
    const phone = window.innerHeight <= 500 || window.innerWidth <= 960;
    const nodes = this.run.map.nodes;
    const reach = new Set(reachableNodeIds(this.run.map));

    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.innerHTML = this.run.map.edges.map(([a, b]) => {
      const [x1, y1] = this.nodePos[a] ?? [0, 0];
      const [x2, y2] = this.nodePos[b] ?? [0, 0];
      const dy = y2 - y1;
      const straight = Math.abs(dy) < 2;
      const stagger = (nodes[a].lane - 1) * (phone ? 10 : 16);
      const mx = (x1 + x2) / 2 + stagger;
      let d: string;
      if (straight) {
        d = `M${x1} ${y1}H${x2}`;
      } else {
        const dir = Math.sign(dy);
        const rad = Math.max(4, Math.min(phone ? 12 : 18, Math.abs(dy) / 2, Math.abs(mx - x1) * 0.45, Math.abs(x2 - mx) * 0.45));
        d = `M${x1} ${y1}H${mx - rad}Q${mx} ${y1} ${mx} ${y1 + dir * rad}V${y2 - dir * rad}Q${mx} ${y2} ${mx + rad} ${y2}H${x2}`;
      }
      const active = (a === this.run.map.currentId && reach.has(b)) || a === this.selectedId || b === this.selectedId;
      const done = nodes[a].done && nodes[b].done;
      const stroke = active ? '#f5b63d' : done ? 'rgba(236, 230, 246, 0.36)' : 'rgba(238, 230, 252, 0.68)';
      const sw = active ? (phone ? 2.2 : 2.8) : (phone ? 1.5 : 2);
      const sq = phone ? 4 : 5;
      const midY = (y1 + y2) / 2;
      return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="square" stroke-linejoin="round"/>
        <rect x="${mx - sq / 2}" y="${midY - sq / 2}" width="${sq}" height="${sq}" fill="${stroke}"/>`;
    }).join('');
  }

  private syncNodeSelection(): void {
    for (const el of this.el.querySelectorAll<HTMLElement>('.rm-node')) {
      el.classList.toggle('sel', Number(el.dataset.nid) === this.selectedId);
    }
  }

  private updatePanel(): void {
    if (this.selectedId === null) return;
    const node = this.run.map.nodes[this.selectedId];
    if (!node) return;
    const reach = reachableNodeIds(this.run.map);
    const canEnter = reach.includes(node.id);

    this.$('.rm-panel-ch').textContent = node.ch;
    this.$('.rm-brand-ch').textContent = node.ch;
    this.$('.rm-panel-kind').textContent = NODE_LABELS[node.type];
    this.$('.rm-info-freq-num').textContent = node.freq.toFixed(1);
    this.$('.rm-panel-hint').textContent = node.encounterName ?? node.bandHint ?? NODE_LABELS[node.type];
    this.$('.rm-vf-icon').innerHTML = ICONS[node.type];

    const bars = this.$('.rm-panel-sig').children;
    for (let i = 0; i < bars.length; i++) bars[i].classList.toggle('on', i < node.sig);

    const slotsEl = this.$('.rm-slots');
    slotsEl.innerHTML = [0, 1].map(i => {
      const pid = node.previewIds[i];
      if (!pid) return `<div class="rm-slot"><span>+</span></div>`;
      if (pid.startsWith('mob:')) {
        const kind = pid.slice(4) as MobKind;
        return `<div class="rm-slot has-avatar">${mobFaceHtml(kind, staticUrl(charAvatarUrl(pid)))}<div class="slot-shade"></div></div>`;
      }
      return `<div class="rm-slot has-avatar"><img src="${staticUrl(charAvatarUrl(pid))}" alt=""><div class="slot-shade"></div></div>`;
    }).join('');

    const pct = Math.max(2, Math.min(98, ((node.freq - 88) / 20) * 100));
    this.$('.rm-hang-needle').style.left = pct + '%';

    const center = Math.round(node.freq);
    const start = center - 2, end = center + 1.5;
    const miniNums = this.$('.rm-mini-ruler .nums');
    const miniTicks = this.$('.rm-mini-ruler .ticks');
    miniNums.innerHTML = '';
    miniTicks.innerHTML = '';
    for (let f = start; f <= end + 0.001; f += 0.25) {
      const p = ((f - start) / (end - start)) * 100;
      const isInt = Math.abs(f - Math.round(f)) < 0.01;
      const t = document.createElement('i');
      t.className = isInt ? 'maj' : 'min';
      t.style.left = p + '%';
      miniTicks.appendChild(t);
      if (isInt) {
        const sp = document.createElement('span');
        sp.textContent = f.toFixed(1);
        sp.style.left = p + '%';
        if (p <= 2) sp.style.transform = 'translateX(0)';
        else if (p >= 98) sp.style.transform = 'translateX(-100%)';
        miniNums.appendChild(sp);
      }
    }
    const mp = Math.max(4, Math.min(96, ((node.freq - start) / (end - start)) * 100));
    this.$('.rm-mini-needle').style.left = mp + '%';

    const ocBtn = this.$<HTMLButtonElement>('.rm-overclock-btn');
    const allowOc = canEnter && (node.type === 'fight' || node.type === 'elite');
    ocBtn.hidden = !allowOc;
    ocBtn.classList.toggle('on', allowOc && this.overclock);

    const briefEl = this.$('.rm-node-brief');
    if (node.type === 'fight' || node.type === 'elite' || node.type === 'tower') {
      const { expGain, willLevelUp, healEst } = previewExpOutcome(this.run, node, allowOc && this.overclock);
      briefEl.replaceChildren();
      if (node.type === 'tower' && node.bossGimmick) {
        const g = BOSS_GIMMICK_INFO[node.bossGimmick];
        if (g) {
          const name = document.createElement('b');
          name.textContent = `【${g.name}】`;
          briefEl.append(name, g.desc);
        }
      } else {
        briefEl.append(node.encounterDesc ?? '');
      }
      briefEl.append(` · 热度 +${expGain} EXP`);
      if (willLevelUp) {
        const hint = document.createElement('em');
        hint.className = 'up';
        hint.textContent = ` ★ 升级回 +${healEst}`;
        briefEl.append(hint);
      }
    } else if (node.type === 'ad') {
      briefEl.textContent = '可购后台热饮回血 / 通用牌 / 藏品 / 删牌';
    } else if (node.type === 'request') {
      briefEl.textContent = '点播回血 35% / 升级 + / 消噪 −35% 并删牌';
    } else if (node.type === 'prize') {
      briefEl.textContent = '免费听众奖金 + 藏品 3 选 1';
    } else if (node.type === 'hidden') {
      briefEl.textContent = '高能空白频段奇遇（藏品 / 复制 / 回复）';
    } else {
      briefEl.textContent = '收听深夜来信，在风险与收益间抉择';
    }

    const goBtn = this.$<HTMLButtonElement>('.rm-go-btn');
    goBtn.disabled = !canEnter;
    this.$('.rm-go-txt').textContent = node.done ? '已播完' : canEnter ? (allowOc && this.overclock ? '超频开打' : '调到此台') : '尚未接通';
  }

  private renderBeam(): void {
    const svg = this.$<SVGSVGElement>('.rm-beam');
    if (this.selectedId === null) {
      if (this.beamPoly) this.beamPoly.style.display = 'none';
      return;
    }
    const vw = window.innerWidth, vh = window.innerHeight;
    const phone = vh <= 500 || vw <= 960;
    const worldRect = this.$('.rm-map-world').getBoundingClientRect();
    const vb = `0 0 ${vw} ${vh}`;
    if (this.beamViewBox !== vb) {
      this.beamViewBox = vb;
      svg.setAttribute('viewBox', vb);
    }
    if (!this.beamPoly || !this.beamPoly.isConnected) {
      svg.innerHTML = `
      <defs>
        <linearGradient id="rm-amber-beam" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#f7bc45" stop-opacity="0.96"/>
          <stop offset="55%" stop-color="#eb9f34" stop-opacity="0.92"/>
          <stop offset="100%" stop-color="#c97d28" stop-opacity="0.82"/>
        </linearGradient>
      </defs>
      <polygon fill="url(#rm-amber-beam)"/>`;
      this.beamPoly = svg.querySelector('polygon');
    }
    const [nx, ny] = this.nodePos[this.selectedId] ?? [0, 0];
    const sx = worldRect.left + nx, sy = worldRect.top + ny;
    const halfStart = phone ? 9 : 14;
    const ex = vw + 20;
    const ey = sy - (ex - sx) * (phone ? 0.25 : 0.28);
    const halfEnd = phone ? 30 : 52;
    if (this.beamPoly) {
      this.beamPoly.style.display = '';
      this.beamPoly.setAttribute('points', `${sx},${sy - halfStart} ${ex},${ey - halfEnd} ${ex},${ey + halfEnd} ${sx},${sy + halfStart}`);
    }
  }

  private getNoisePat(): HTMLCanvasElement {
    if (this.noisePat) return this.noisePat;
    const cv = document.createElement('canvas');
    cv.width = 96; cv.height = 96;
    const ctx = cv.getContext('2d')!;
    const img = ctx.createImageData(96, 96);
    let s = 1337;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < img.data.length; i += 4) {
      const v = rnd() > 0.5 ? 255 : 18;
      img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v;
      img.data[i + 3] = Math.floor(rnd() * 20);
    }
    ctx.putImageData(img, 0, 0);
    this.noisePat = cv;
    return cv;
  }

  private drawBg(): void {
    const canvas = this.$<HTMLCanvasElement>('.rm-bg');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = canvas.width = Math.floor(window.innerWidth * dpr);
    const H = canvas.height = Math.floor(window.innerHeight * dpr);
    const phone = window.innerHeight <= 500 || window.innerWidth <= 960;
    const prog = mapProgress(this.run.map);
    const totalProg = ((this.run.floor - 1) + prog) / MAX_FLOOR;
    const art = this.cityArt;
    const fit = art ? Math.max(W / art.naturalWidth, H / art.naturalHeight) : 0;
    const artX = art ? (W - art.naturalWidth * fit) / 2 : 0;
    const artY = art ? H - art.naturalHeight * fit : 0;

    if (art) {
      ctx.drawImage(art, artX, artY, art.naturalWidth * fit, art.naturalHeight * fit);
      const dawn = Math.max(0, (totalProg - .65) / .35);
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, 'rgba(190, 151, 208, 0)');
      sky.addColorStop(.76, `rgba(239, 177, 197, ${dawn * .42})`);
      sky.addColorStop(1, 'rgba(239, 177, 197, 0)');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(249, 192, 111, .8)';
      for (const [x, y, w, h] of CITY_WINDOWS.slice(0, this.run.wins * 2)) {
        ctx.fillRect(artX + x * fit, artY + y * fit, w * fit, h * fit);
      }
    } else {
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#36294c');
      sky.addColorStop(.8, '#7b5f97');
      sky.addColorStop(1, '#3e2d5a');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);
    }

    // 同心电波弧
    const dot = this.$('.rm-radar-dot').getBoundingClientRect();
    const cx = (dot.left + dot.width / 2) * dpr;
    const cy = (dot.top + dot.height / 2) * dpr;
    [110, 210, 380, 620].forEach((r, idx) => {
      ctx.strokeStyle = `rgba(236, 228, 250, ${idx < 2 ? 0.18 : 0.13})`;
      ctx.lineWidth = 1.2 * dpr;
      ctx.beginPath();
      ctx.arc(cx, cy, r * dpr * (phone ? 0.68 : 1), 0, Math.PI * 2);
      ctx.stroke();
    });

    // 塔基锚在画里的山脊，向上拉近。
    const tx = art ? artX + 1000 * fit : W * .60;
    const tBase = art ? artY + 874 * fit : H * .93;
    const scaleK = 1 + totalProg * .65;
    const ty = tBase - H * .23 * scaleK;
    const tw = (phone ? 12 : 18) * dpr * scaleK;
    ctx.strokeStyle = 'rgba(42, 29, 64, 0.9)';
    ctx.lineWidth = 1.8 * dpr;
    ctx.beginPath();
    ctx.moveTo(tx, ty); ctx.lineTo(tx - tw, tBase);
    ctx.moveTo(tx, ty); ctx.lineTo(tx + tw, tBase);
    for (let i = 1; i <= 6; i++) {
      const y = ty + (tBase - ty) * (i / 7);
      const w = tw * (i / 7);
      const nextY = y + (tBase - ty) / 7;
      const nextW = w + tw / 7;
      ctx.moveTo(tx - w, y); ctx.lineTo(tx + w, y);
      ctx.moveTo(tx - w, y); ctx.lineTo(tx + nextW, nextY);
      ctx.moveTo(tx + w, y); ctx.lineTo(tx - nextW, nextY);
    }
    ctx.stroke();
    const glow = ctx.createRadialGradient(tx, ty, 0, tx, ty, 16 * dpr * scaleK);
    glow.addColorStop(0, 'rgba(238, 51, 72, 0.95)');
    glow.addColorStop(1, 'rgba(238, 51, 72, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(tx, ty, 16 * dpr * scaleK, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd5da';
    ctx.beginPath(); ctx.arc(tx, ty, 2 * dpr, 0, Math.PI * 2); ctx.fill();

    // 底部刻度线
    ctx.fillStyle = 'rgba(238, 230, 252, 0.48)';
    const tickStep = (phone ? 8 : 11) * dpr;
    for (let x = 16 * dpr; x < W - 16 * dpr; x += tickStep) {
      const tall = Math.round(x / tickStep) % 5 === 0;
      ctx.fillRect(x, H - (tall ? 12 : 8) * dpr, 1.2 * dpr, (tall ? 8 : 4) * dpr);
    }

    // 淡扫描线 + 雪花质感（随杂讯值增加强度）
    const noiseK = this.run.noise / 100;
    ctx.fillStyle = `rgba(16, 10, 28, ${0.08 + noiseK * 0.12})`;
    for (let y = 0; y < H; y += 3 * dpr) ctx.fillRect(0, y, W, 1 * dpr);
    const pat = ctx.createPattern(this.getNoisePat(), 'repeat');
    if (pat) {
      ctx.save();
      ctx.globalAlpha = 0.55 + noiseK * 0.45;
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }
}
