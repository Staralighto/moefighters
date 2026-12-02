/* 卡牌模式 · 导演：把 battle.ts 算好的 Act 一条条在格斗窗口里演出来。
   - 卡牌负责结算，引擎只负责演出：出招用 game.attack 放真实招式；引擎每一步算出的伤害都丢掉（体力每步写回），
     引擎每「打中」一次，就揭晓卡牌这一段的结果（飘字、血条都只显示卡牌的数）。招没打中，动作结束时补结算和通用命中特效。
   - 敌人用固定阵位：左右按人数摆开，「远」的往后排抬高、缩小（只在绘制里，renderer 读 depth()）。
   挂法照音浪无双：GameOptions.createCard → game.card，game.step 每步调 step()。 */
import type { CharacterData, Skill } from '../data/types.ts';
import { FLOOR, W, X_MAX, X_MIN, clamp } from '../game/constants.ts';
import { makeFighter, type Fighter } from '../game/fighter.ts';
import type { FightGame } from '../game/game.ts';
import { PLAYABLE_BY_ID } from '../data/characters.ts';
import type { ImageCache } from '../assets/loader.ts';
import type { MusouSound, StorySound } from '../audio/sfx.ts';
import { reducedMotion } from '../ui/motion.ts';
import { ACTION_GAP, ACTION_MAX, CUT_DUR, MOB_TEMPO, ENGINE_HP, FAR_LIFT, FAR_SCALE, GAP_FAR, GAP_MAX, GAP_MIN, GAP_NEAR, HOME_X, LANES, WALK_TIME } from './constants.ts';
import type { Act, CardBattle, Seg, Snap } from './battle.ts';
import { CardVfx, FX_META, fxDuration, type CardSfxCue } from './vfx.ts';

const MOB_COLOR: Record<string, string> = { fan: '#38bdf8', glow: '#c084fc', amp: '#a78bfa', guard: '#76e7ff' };

function mobSkill(kind: string): Skill {
  const base: Skill = { key: 'J', name: '扑击', type: 'light', damage: 6, range: 66, start: .2, duration: .5, cd: .6, super: false, fx: 'hit', brief: '', detail: '', knock: 70, gain: 0 };
  return kind === 'glow' ? { ...base, name: '荧光棒', type: 'projectile', range: 900, knock: 60 } : kind === 'amp' ? { ...base, type: 'heavy', range: 80, knock: 160, duration: .6 } : base;
}

function mobData(kind: string): CharacterData {
  const j = mobSkill(kind);
  return {
    id: `mob:${kind}`, name: kind, title: '', quote: '', color: MOB_COLOR[kind] ?? '#9aa',
    hp: ENGINE_HP, speed: 160, power: 1, trait: 'rush', passive: ['', ''],
    skills: [j, j, j, j, j, j], view: { kind: 'geometry', build: 'slim' },
  } as CharacterData;
}

type Phase = 'walk' | 'cast' | 'play' | 'settle' | 'gap';
interface SchedHit { at: number; seg: Seg; hitIndex: number }
interface Running {
  act: Act;
  phase: Phase;
  t: number;
  actor: Fighter | null;
  standX: number;
  /** 每个目标还没揭晓的段（按顺序）。 */
  left: Map<number, Act['segs']>;
  /** 无角色出招（still）动作的分帧揭晓时间表。 */
  sched: SchedHit[];
  fxWait: number;
  customHit: boolean;
  hitSfx?: CardSfxCue;
  impactShake: number;
  cast: boolean;
  boost: number;
  assist: Fighter | null;
  swapped: { f: Fighter; team: number }[];
}

export interface CardHooks {
  /** 显示状态变了（血条、格挡、状态、意图）。 */
  shown(): void;
  /** 队列演完了。 */
  idle(): void;
  /** L 横幅。 */
  banner?(title: string, sub: string): void;
  /** 角色数据（援护队友、敌人角色）。 */
  charOf?(id: string): CharacterData | undefined;
  /** 藏品触发图标脉冲提示。 */
  relicPulse?(id: string): void;
  /** 合成音效（复用音浪无双 / 剧情合成器，不改格斗核心音频协议）。 */
  sound?(kind: MusouSound, n?: number): void;
  storySound?(kind: StorySound): void;
}

export class CardDirector {
  /** 演出速度（1 / 2）；超长招再乘加速倍率。game.advance 读它。 */
  timeScale = 1;
  speed = 1;
  /** 跳过动画：动作直接结算。 */
  instant = false;
  /** 导演自己飘字时为 true（game.text 在卡牌模式只放行这一路）。 */
  speaking = false;
  /** 当前显示给玩家看的状态（每揭晓一段就更新）。 */
  shown: Snap[];
  /** 正在出手 / 被打的单位 id（界面高亮用）。 */
  focus: number[] = [];
  readonly fighters = new Map<number, Fighter>();
  readonly vfx = new CardVfx();
  private readonly g: FightGame;
  private readonly battle: CardBattle;
  private readonly hooks: CardHooks;
  private queue: Act[] = [];
  private cur: Running | null = null;
  private lift = new Map<number, number>();
  private dead = new Map<number, number>();
  private wasBusy = false;

  constructor(g: FightGame, battle: CardBattle, hooks: CardHooks) {
    this.g = g;
    this.battle = battle;
    this.hooks = hooks;
    this.vfx.setAmbient(battle.relics, battle.noise);
    this.shown = battle.snapshot();
    const p = g.fighters[0];
    p.data = { ...p.data, hp: ENGINE_HP };
    p.hp = ENGINE_HP;
    p.x = HOME_X;
    this.fighters.set(0, p);
    const foes = battle.units.filter(u => u.side === 1);
    for (const u of foes) {
      const id = g.nextFighterId();
      const x = this.homeX(u.id);
      let f: Fighter;
      if (u.mob) {
        f = makeFighter(mobData(u.mob), id, { x, facing: -1, controller: null, energy: 0, team: 1 });
        f.mob = { kind: u.mob, speed: 160, shield: 0, flee: 0, stolen: 0, throwCd: 99, atkCd: 99, phase: g.random() * 6, gap: 60, depth: .6, spin: 0, lastDir: 0, lastKnock: 0 };
      } else {
        const base = hooks.charOf?.(u.charId) ?? PLAYABLE_BY_ID.get(u.charId)!;
        f = makeFighter({ ...base, hp: ENGINE_HP }, id, { x, facing: -1, controller: null, energy: 0, team: 1 });
        if (u.boss) f.nightmare = true;
      }
      g.ensureStats(id);
      g.fighters.push(f);
      this.fighters.set(u.id, f);
      this.lift.set(u.id, u.dist === 'far' ? 1 : 0);
      if (!u.alive) {
        f.hp = 0;
        this.dead.set(u.id, u.mob ? 0 : 99);
      }
    }
  }

  /* ---------- 对外 ---------- */

  busy(): boolean { return !!this.cur || this.queue.length > 0; }

  play(acts: Act[]): void {
    this.queue.push(...acts);
    if (this.instant) this.flush();
  }

  /** 跳过：剩下的动作全部直接结算。 */
  flush(): void {
    this.vfx.clear();
    if (this.cur) this.finish(this.cur, true);
    this.cur = null;
    while (this.queue.length) {
      const a = this.queue.shift()!;
      for (const m of a.moves) this.setDist(m.id, m.dist);
      this.shown = a.after;
      this.applyDeaths();
    }
    for (const [id, f] of this.fighters) if (this.alive(id)) { f.x = this.homeX(id); f.vx = 0; f.facing = id === 0 ? 1 : -1; }
    this.focus = [];
    this.wasBusy = false;
    this.hooks.shown();
    // 跳过模式下没有「演完」那一帧，这里直接通知。
    queueMicrotask(() => this.hooks.idle());
  }

  /** 绘制用：远的敌人往后排抬高、缩小。 */
  depth(f: Fighter): { lift: number; k: number } | null {
    for (const [id, x] of this.fighters) {
      if (x !== f) continue;
      const v = this.lift.get(id) ?? 0;
      return v > .001 ? { lift: FAR_LIFT * v, k: 1 - (1 - FAR_SCALE) * v } : null;
    }
    return null;
  }

  homeX(id: number): number {
    if (id === 0) return HOME_X;
    const foes = this.battle.units.filter(u => u.side === 1);
    const lanes = LANES[Math.min(LANES.length, foes.length) - 1] ?? LANES[LANES.length - 1];
    const i = foes.findIndex(u => u.id === id);
    return lanes[Math.max(0, i)];
  }

  private snap(id: number): Snap | undefined { return this.shown[id]; }
  private alive(id: number): boolean { return !!this.shown[id]?.alive; }

  private setDist(id: number, dist: 'near' | 'far'): void {
    const s = this.shown[id];
    if (s) this.shown = this.shown.map(x => x.id === id ? { ...x, dist } : x);
  }

  drawBackFx(c: CanvasRenderingContext2D, images: ImageCache): void { this.vfx.drawBack(c, images); }
  drawFrontFx(c: CanvasRenderingContext2D, images: ImageCache): void { this.vfx.drawFront(c, images); }

  /* ---------- 每步 ---------- */

  step(g: FightGame, dt: number): void {
    this.vfx.setBattleState({
      ...this.battle.ambientState(),
      playerX: this.fighters.get(0)?.x ?? HOME_X,
    });
    this.vfx.step(dt);
    // 引擎的体力每一步都写回：引擎算出的伤害丢掉，只留「这一步有没有打中」这个信号。
    const hitNow = new Set<number>();
    for (const [id, f] of this.fighters) {
      if (f.hp < ENGINE_HP - .001 && this.alive(id)) hitNow.add(id);
      if (this.alive(id) || this.dead.has(id)) f.hp = this.alive(id) ? ENGINE_HP : 0;
      f.guard = 100;
    }
    if (this.cur?.assist) this.cur.assist.hp = ENGINE_HP;
    // 远近的绘制过渡。
    for (const [id] of this.fighters) {
      const want = this.snap(id)?.dist === 'far' && id !== 0 ? 1 : 0;
      const v = this.lift.get(id) ?? 0;
      const nv = v + (want - v) * Math.min(1, dt * 8);
      this.lift.set(id, nv);
      // 小怪的纵深（绘制先后、上下错开）跟着远近走：前排后画、压在后排上面。
      const f = this.fighters.get(id);
      if (f?.mob) f.mob.depth = 1 - nv;
    }
    // 倒下的小怪：倒地一会儿就从场上拿走。
    for (const [id, t] of this.dead) {
      const left = t - dt;
      this.dead.set(id, left);
      const f = this.fighters.get(id);
      if (f && left <= 0 && f.mob) { g.fighters = g.fighters.filter(x => x !== f); }
    }
    if (!this.cur && this.queue.length) this.begin(this.queue.shift()!);
    const r = this.cur;
    if (r) this.run(r, dt, hitNow);
    this.homing(dt);
    this.timeScale = this.speed * (r?.boost ?? 1);
    const busy = this.busy();
    if (this.wasBusy && !busy) { this.focus = []; this.hooks.shown(); this.hooks.idle(); }
    this.wasBusy = busy;
  }

  /** 不在这一步里的人：走回自己的阵位，站定后朝向对面。 */
  private homing(dt: number): void {
    const r = this.cur;
    for (const [id, f] of this.fighters) {
      if (!this.alive(id)) continue;
      const busy = r && (r.actor === f || (r.phase !== 'gap' && r.act.targets.includes(id)));
      if (busy || f.attack || f.stun > 0 || f.knocked > 0) { if (!busy) f.ai.move = 0; continue; }
      const dx = this.homeX(id) - f.x;
      if (Math.abs(dx) > 8) this.walk(f, dx, dt);
      else { f.ai.move = 0; f.moveMul = 1; f.facing = id === 0 ? 1 : -1; }
    }
  }

  private walk(f: Fighter, dx: number, _dt: number): void {
    f.ai.move = Math.sign(dx);
    f.moveMul = clamp(Math.abs(dx) / (Math.max(60, f.data.speed) * WALK_TIME), 1.2, 9);
  }

  private playCue(cue: CardSfxCue | undefined, step = 0): void {
    if (!cue) return;
    if (cue.musou && this.hooks.sound) {
      this.hooks.sound(cue.musou, cue.n !== undefined ? cue.n + step : step);
    } else if (cue.story && this.hooks.storySound) {
      this.hooks.storySound(cue.story);
    } else {
      this.g.audio.play(cue.fallback);
    }
  }

  /* ---------- 一个动作 ---------- */

  private begin(act: Act): void {
    for (const m of act.moves) this.setDist(m.id, m.dist);
    const spec = act.fxId ? FX_META[act.fxId] : undefined;
    const power = act.fxPower ?? 1;
    const timing = act.fxId ? fxDuration(act.fxId, act.segs.length, power) : { dur: 0, wait: 0.26 };
    const r: Running = {
      act, phase: 'walk', t: 0, actor: null, standX: 0, left: new Map(),
      sched: [], fxWait: timing.wait, customHit: !!spec?.customHit, hitSfx: spec?.hitSfx,
      impactShake: 0, cast: false, boost: 1, assist: null, swapped: [],
    };
    for (const s of act.segs) { const l = r.left.get(s.to) ?? []; l.push(s); r.left.set(s.to, l); }
    this.focus = [act.actor, ...act.targets];
    if (act.relicId) this.hooks.relicPulse?.(act.relicId);

    const card = act.card;
    // 只结算、不放招：状态跳字、通用牌、藏品爆发、灼烧、眩晕、后撤、敌方远程干扰电波。
    const still = !card
      || (act.slot === -1 && (act.actor === 0 || card.dmg <= 0 || act.fxId === 'boss-jam'))
      || act.kind === 'burn' || act.kind === 'stun' || act.kind === 'retreat'
      || act.kind === 'relic' || act.kind === 'status';

    if (act.fxId && spec) {
      const ax = this.fighters.get(act.actor)?.x ?? HOME_X;
      const txs = act.targets.map(id => this.fighters.get(id)?.x).filter((x): x is number => x !== undefined);
      const primaryX = this.fighters.get(act.primary)?.x ?? txs[0] ?? W * 0.65;
      this.vfx.spawn(act.fxId, ax, txs, {
        primaryX, power, hits: Math.max(1, act.segs.length), dur: timing.dur,
      });
      this.playCue(spec.sfx);
      const shakeAmt = spec.shake ?? 0;
      if (shakeAmt > 0) {
        if (still && spec.hitAt !== undefined && act.segs.length > 0) {
          r.impactShake = shakeAmt;
        } else if (!reducedMotion()) {
          this.g.shake = Math.max(this.g.shake, shakeAmt);
        }
      }
    }

    if (still) {
      r.phase = act.fxId || act.kind === 'relic' ? 'play' : 'settle';
      // 安排分帧 / 同步命中揭晓时间表（如即兴独奏多段、鼓槌三连、天降灯架落地瞬间）。
      if (act.segs.length > 0 && spec && act.fxId) {
        const hitAt = spec.hitAt ?? 0.35;
        if (spec.hitEnd !== undefined && act.segs.length > 1) {
          const n = act.segs.length;
          for (let i = 0; i < n; i++) {
            const frac = hitAt + (i / (n - 1)) * (spec.hitEnd - hitAt);
            r.sched.push({ at: frac * timing.dur, seg: act.segs[i], hitIndex: i });
          }
        } else {
          const at = hitAt * timing.dur;
          act.segs.forEach((seg, i) => r.sched.push({ at, seg, hitIndex: i }));
        }
      }
      const who = this.fighters.get(act.actor);
      if (card && who && card.dmg <= 0 && !act.fxId) {
        const lift = this.depth(who)?.lift ?? 0;
        if (card.words.includes('格挡')) {
          this.g.effect('shield', who.x + who.facing * 28, who.y - 80 - lift, '#a6eeff', .45, { radius: 58 });
          this.g.audio.play('block', who.id);
        } else {
          this.g.sparks(who.x, who.y - 100 - lift, '#ffe08a', 16, .8);
          this.g.audio.play('cast', who.id);
        }
      }
      if (act.kind === 'burn' && !act.fxId) {
        for (const id of act.targets) { const f = this.fighters.get(id); if (f) this.g.sparks(f.x, f.y - 80 - (this.depth(f)?.lift ?? 0), '#ff9a5a', 18, .9); }
      }
      if (act.kind === 'retreat' && !act.fxId) { r.phase = 'gap'; r.t = -.25; }
      this.cur = r;
      return;
    }
    let actor = this.fighters.get(act.actor) ?? null;
    // 援护牌：队友从我方身后登场放招，放完退场。
    if (card.assist && act.actor === 0) {
      const data = this.hooks.charOf?.(card.charId) ?? PLAYABLE_BY_ID.get(card.charId);
      if (data) {
        const p = this.fighters.get(0)!;
        const f = makeFighter({ ...data, hp: ENGINE_HP }, this.g.nextFighterId(), { x: Math.max(X_MIN + 10, p.x - 80), facing: 1, controller: null, energy: 0, team: 0 });
        this.g.ensureStats(f.id);
        this.g.fighters.push(f);
        this.g.effect('ghost', f.x, f.y, data.color, .35, { fighter: f.id, alpha: .5 });
        this.g.sparks(f.x, f.y - 90, data.color, 14, .8);
        r.assist = f;
        actor = f;
      }
    }
    r.actor = actor;
    if (!actor) { r.phase = 'settle'; this.cur = r; return; }
    const skill = this.skillOf(actor, act);
    const target = this.fighters.get(act.primary);
    r.standX = actor.x;
    if (target && target !== actor && (card.dmg > 0 || card.shape === 'dash')) {
      const side = actor.team === 0 ? -1 : 1;
      const ranged = skill.type === 'projectile' || card.shape === 'ranged';
      const gap = ranged ? GAP_FAR : clamp(skill.range * GAP_NEAR, GAP_MIN, GAP_MAX);
      const now = Math.abs(actor.x - target.x);
      if (!ranged || now < gap * .8) r.standX = clamp(target.x + side * gap, X_MIN + 10, X_MAX - 10);
    }
    this.cur = r;
  }

  private slotOf(act: Act): number {
    if (act.slot >= 0) return act.slot;
    if (act.card?.genericId === 'boss-charge') return 1;
    return 0;
  }

  private skillOf(f: Fighter, act: Act): Skill {
    const slot = this.slotOf(act);
    return f.data.skills[slot] ?? f.data.skills[0];
  }

  private run(r: Running, dt: number, hitNow: Set<number>): void {
    r.t += dt;
    const g = this.g;
    const actor = r.actor;
    if (r.phase === 'walk' && actor) {
      const dx = r.standX - actor.x;
      if (Math.abs(dx) > 6 && r.t < WALK_TIME + .35 && actor.stun <= 0 && actor.knocked <= 0) { this.walk(actor, dx, dt); return; }
      actor.ai.move = 0; actor.moveMul = 1;
      if (Math.abs(dx) <= 30) actor.x = r.standX;
      r.phase = 'cast'; r.t = 0;
    }
    if (r.phase === 'cast' && actor) {
      this.cast(r, actor);
      r.phase = 'play'; r.t = 0;
      return;
    }
    if (r.phase === 'play') {
      if (!actor && r.sched.length) {
        let fired = false;
        while (r.sched.length && r.sched[0].at <= r.t) {
          const item = r.sched.shift()!;
          const segs = r.left.get(item.seg.to);
          if (segs) {
            const idx = segs.indexOf(item.seg);
            if (idx >= 0) segs.splice(idx, 1);
          }
          this.reveal(item.seg, !r.customHit, true);
          if (!fired) {
            fired = true;
            if (r.hitSfx) this.playCue(r.hitSfx, item.hitIndex);
            if (r.impactShake > 0) {
              if (!reducedMotion()) this.g.shake = Math.max(this.g.shake, r.impactShake);
              r.impactShake = 0;
            }
          }
        }
      } else {
        // 引擎打中一次 → 揭晓这个目标的下一段。
        for (const id of hitNow) {
          const segs = r.left.get(id);
          if (segs?.length) this.reveal(segs.shift()!, false, false);
        }
      }
      const owner = actor?.id ?? -1;
      const fxWait = !actor ? r.t >= r.fxWait : false;
      const done = !actor ? fxWait : (!actor.attack && !g.projectiles.some(p => p.owner === owner && p.life > 0) && g.timeStop === null && r.t > .12);
      if (done || r.t > ACTION_MAX) { r.phase = 'settle'; r.t = 0; }
      return;
    }
    if (r.phase === 'settle') {
      this.finish(r, false);
      r.phase = 'gap'; r.t = 0;
      return;
    }
    if (r.phase === 'gap') {
      if (r.t >= ACTION_GAP) {
        if (r.assist) { g.effect('ghost', r.assist.x, r.assist.y, r.assist.data.color, .3, { fighter: r.assist.id, alpha: .4 }); g.fighters = g.fighters.filter(f => f !== r.assist); }
        this.cur = null;
      }
    }
  }

  private cast(r: Running, actor: Fighter): void {
    const g = this.g, act = r.act;
    const slot = this.slotOf(act);
    const target = this.fighters.get(act.primary);
    // 这一招只让目标挨打：其他对面的人这一下临时算作自己人（引擎的群体判定、追踪弹都只认目标）。
    const targets = new Set(act.targets.map(id => this.fighters.get(id)).filter(Boolean) as Fighter[]);
    for (const f of g.fighters) {
      if (f === actor || targets.has(f) || f.team === actor.team) continue;
      r.swapped.push({ f, team: f.team });
      f.team = actor.team;
    }
    for (const f of g.fighters) {
      f.cooldowns.fill(0);
      f.ai.move = 0; f.moveMul = 1;
    }
    actor.stun = 0; actor.knocked = 0; actor.root = 0; actor.ban = 0; actor.blocking = false; actor.ai.block = 0; actor.dodge = 0;
    actor.energy = Math.max(actor.energy, actor.data.skills[5]?.cost ?? 100);
    actor.energyMax = Math.max(actor.energyMax, actor.energy);
    if (target && target !== actor) actor.facing = target.x >= actor.x ? 1 : -1;
    // 我方有格挡：举盾（引擎自带格挡火花）。
    const p = this.fighters.get(0)!;
    const guard = actor.team === 1 && (this.snap(0)?.block ?? 0) > 0;
    p.ai.block = guard ? 9 : 0;
    if (guard) { p.facing = actor.x >= p.x ? 1 : -1; }
    const skill = this.skillOf(actor, act);
    r.boost = slot < 5 && skill.duration > CUT_DUR ? skill.duration / CUT_DUR : 1;
    if (actor.mob) r.boost *= MOB_TEMPO;
    // 小怪往前一扑。
    if (actor.mob) actor.vy = -260;
    r.cast = g.attack(actor, slot);
  }

  /** 揭晓一段：扣卡牌的体力 / 格挡，飘卡牌的数字。 */
  private reveal(s: Act['segs'][number], generic: boolean, fromFx = false): void {
    const f = this.fighters.get(s.to);
    const snap = this.shown[s.to];
    if (!snap) return;
    this.shown = this.shown.map(x => x.id === s.to ? { ...x, hp: Math.max(0, x.hp - s.hp), block: Math.max(0, x.block - s.block) } : x);
    // 致命的那一段：当场倒下（最终是否倒下以结算结果为准）。
    const final = this.cur?.act.after[s.to];
    if (this.shown[s.to].hp <= 0 && final && !final.alive) {
      this.shown = this.shown.map(x => x.id === s.to ? { ...x, alive: false } : x);
      this.applyDeaths();
    }
    if (f) {
      const lift = this.depth(f)?.lift ?? 0;
      const y = f.y - 168 - lift;
      if (generic && (s.hp > 0 || s.block > 0)) {
        this.g.sparks(f.x, f.y - 90 - lift, '#ffffff', 14, 1);
        this.g.effect('hit', f.x, f.y - 90 - lift, '#ffffff', .25, { radius: 30 });
        if (!fromFx) this.g.audio.play('hit');
        f.hitFlash = .12;
      } else if (fromFx && (s.hp > 0 || s.block > 0)) {
        this.g.sparks(f.x, f.y - 90 - lift, s.hp > 0 ? '#ffe8d6' : '#9fe3ff', 9, 0.85);
        f.hitFlash = .12;
      }
      this.say(s.miss ? '打空' : s.hp > 0 ? '-' + s.hp : s.block > 0 ? '格挡' : '0', f.x + (this.g.random() - .5) * 26, y, s.miss ? '#d9b8ff' : s.hp > 0 ? '#ffffff' : '#9fe3ff', s.hp > 0 ? 26 : 18);
    }
    this.hooks.shown();
  }

  private say(text: string, x: number, y: number, color: string, size: number): void {
    this.speaking = true;
    this.g.text(text, x, y, color, .8, size);
    this.speaking = false;
  }

  /** 动作收尾：没揭晓的段补上（通用命中特效），状态字，死亡，清掉引擎残留。 */
  private finish(r: Running, quiet: boolean): void {
    const g = this.g;
    r.sched = [];
    for (const [, segs] of r.left) while (segs.length) {
      const s = segs.shift()!;
      if (quiet) this.shown = this.shown.map(x => x.id === s.to ? { ...x, hp: Math.max(0, x.hp - s.hp), block: Math.max(0, x.block - s.block) } : x);
      else this.reveal(s, !r.customHit, r.customHit);
    }
    if (!quiet) {
      let i = 0;
      for (const t of r.act.texts) {
        const f = this.fighters.get(t.to);
        if (!f) continue;
        const lift = this.depth(f)?.lift ?? 0;
        this.say(t.text, f.x, f.y - 205 - lift - (i++ % 3) * 22, t.color, 18);
      }
    }
    this.shown = r.act.after;
    for (const s of r.swapped) s.f.team = s.team;
    r.swapped = [];
    this.applyDeaths();
    // 引擎残留：投射物、召唤物、领域、时停、异常都清掉（卡牌状态由界面显示，画面上不留引擎自己的）。
    g.projectiles = g.projectiles.filter(p => p.owner !== r.actor?.id);
    g.domains = [];
    g.timeStop = null;
    const keep = new Set([...this.fighters.values(), ...(r.assist ? [r.assist] : [])]);
    g.fighters = g.fighters.filter(f => keep.has(f) || (!f.minion && !f.echo));
    for (const f of g.fighters) {
      f.root = 0; f.slow = 0; f.frail = 0; f.ban = 0; f.mods = []; f.feast = 0; f.debt = 0;
      f.form = 0;
      if (f.y > FLOOR) f.y = FLOOR;
      f.ai.block = 0;
    }
    if (r.actor && r.actor.attack && quiet) r.actor.attack = null;
    this.hooks.shown();
  }

  private applyDeaths(): void {
    for (const [id, f] of this.fighters) {
      if (this.alive(id) || this.dead.has(id)) continue;
      this.dead.set(id, f.mob ? .9 : 99);
      f.hp = 0;
      f.attack = null;
      if (f.mob) { f.vy = -420; f.vx = (f.x >= HOME_X ? 1 : -1) * 260; f.mob.lastDir = 1; }
      this.g.sparks(f.x, f.y - 80, f.data.color, 24, 1.3);
      this.g.audio.play(id === 0 ? 'ko' : 'heavy');
    }
  }
}
