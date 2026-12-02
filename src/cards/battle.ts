/* 卡牌模式 · 战斗规则（纯逻辑，不碰引擎和 DOM）。
   出牌、敌人行动都在这里一次算完，产出一串 Act 交给导演按顺序演；
   画面上显示的数字是 Act 里带的结算结果，引擎自己算的伤害一律丢掉。 */
import type { CharacterData } from '../data/types.ts';
import {
  type BossGimmickId, BOSS_BUFF, BOSS_DMG_MUL, CONFUSE_MISS, DRAW, ENEMY_DMG_MUL, ENEMY_ULT_MUL,
  ENERGY, FAR_MELEE, FAR_RANGED, HAND_MAX,
  MAX_ASSIST_CHAIN, MAX_BLOOD_ENCORE_PER_TURN, MAX_BOUNCE_CHAIN, MAX_COUNTER_PER_TURN, MAX_SESSION_TRIGGERS,
  MAX_SHIELD_SONIC_PER_TURN, MAX_STATIC_DRAW_CHAIN,
  MOB_BLOCK, MOBS, NOISE_DISTORTED, QI_DEAL, QI_TAKEN, UNBAL_STUN, VULN_MUL, WEAK_MUL, WORD_AMT,
} from './constants.ts';
import { type CardDef, skillCard, type Word } from './convert.ts';
import { statusCard, upgradeCard } from './generic.ts';
import type { RelicId } from './relics.ts';

export type MobKind = keyof typeof MOBS;
export type Dist = 'near' | 'far';

export type CardFxId =
  // 藏品专属特效（既有 16 + 新增 3）
  | 'speaker-wall' | 'tele-cannon' | 'gold-mic' | 'note-storm' | 'drop-rig'
  | 'wall-matrix' | 'shield-speaker' | 'burn-furnace' | 'echo-spread' | 'overdrive-judge'
  | 'all-stage-pass' | 'broken-tower' | 'static-radio'
  | 'blood-encore' | 'overflow-cap' | 'subwoofer-heart'
  | 'relic-harmony' | 'relic-jam' | 'relic-boost'
  // 通用牌专属特效（覆盖全部 25 张通用牌）
  | 'card-guard' | 'card-step' | 'card-back'
  | 'card-cheer' | 'card-tune' | 'card-tempo' | 'card-shout'
  | 'card-roll' | 'card-swing' | 'card-blast' | 'card-pick'
  | 'card-snack' | 'card-drill' | 'card-mc' | 'card-confetti'
  | 'card-encore' | 'card-solo' | 'card-session' | 'card-outfit'
  | 'card-spot' | 'card-spot-strike' | 'chorus-wave' | 'cue-swap' | 'card-bow'
  | 'nerves' | 'card-offkey'
  // Boss 机制 / 架势反击 / 异常状态演出
  | 'boss-jam' | 'boss-charge' | 'boss-relay' | 'boss-duet'
  | 'stance-counter' | 'status-burn' | 'status-stun' | 'status-miss';

export interface St { vuln: number; weak: number; burn: number; stun: number; confuse: number; silence: number; unbal: number }
const noSt = (): St => ({ vuln: 0, weak: 0, burn: 0, stun: 0, confuse: 0, silence: 0, unbal: 0 });

export interface Unit {
  id: number;
  side: 0 | 1;
  name: string;
  /** 角色 id；小怪是 `mob:fan`。 */
  charId: string;
  mob?: MobKind;
  boss?: boolean;
  elite?: boolean;
  dmgMul?: number;
  maxHp: number; hp: number; block: number;
  qi: number; qiMax: number;
  /** 相对我方的距离（只对敌人有意义）。 */
  dist: Dist;
  st: St;
  /** 强化：攻击牌每段 +N。 */
  buff: number;
  alive: boolean;
  /** 敌人的牌（意图从这里选）。 */
  deck: CardDef[];
  intent: CardDef | null;
  lastIntent: string;
  /** 我方：生效中的架势、能力。 */
  stances: CardDef[];
  powers: { card: CardDef; left: number }[];
  /** 架势没被触发转成的格挡：我方下回合开始清空格挡之后再给。 */
  pendingBlock: number;
}

export interface Snap { id: number; hp: number; maxHp: number; block: number; qi: number; dist: Dist; alive: boolean; st: St; buff: number; stance: number; intent: CardDef | null }
export interface Seg { to: number; hp: number; block: number; miss?: boolean }
export interface Act {
  kind: 'card' | 'intent' | 'counter' | 'burn' | 'stun' | 'retreat' | 'relic' | 'status';
  actor: number;
  card?: CardDef;
  /** 引擎放哪一招：0..5；-1 = 不放招（通用牌 / 状态结算 / 藏品特效）。 */
  slot: number;
  targets: number[];
  primary: number;
  segs: Seg[];
  /** 结算后要飘的字（状态、格挡、打空）。 */
  texts: { to: number; text: string; color: string }[];
  /** 这一步结束后全体的显示状态。 */
  after: Snap[];
  /** 演出前要先挪到的距离（突进贴近、近战贴近、远程后撤）。 */
  moves: { id: number; dist: Dist }[];
  /** 质变藏品 / 通用牌 / Boss 机制专属战斗特效 id。 */
  fxId?: CardFxId;
  /** 特效强度 / 变体档位（如 X 费张数、升级态、连携触发、能力首次施放 vs 回合触发）。 */
  fxPower?: number;
  relicId?: RelicId;
}

export type Phase = 'player' | 'busy' | 'won' | 'lost';

export interface FoeSpec { char?: CharacterData; mob?: MobKind; hp: number; boss?: boolean; elite?: boolean; dmgMul?: number }

export interface BattleOpts {
  relics?: RelicId[];
  noise?: number;
  elite?: boolean;
  overclock?: boolean;
  bossGimmick?: BossGimmickId;
  floor?: number;
}

const DEBUFF_COLOR = '#d9b8ff', BUFF_COLOR = '#ffe08a', BLOCK_COLOR = '#9fe3ff', HEAL_COLOR = '#a6f5b8', BURN_COLOR = '#ffb07a';

interface ResolveOpts {
  dmgMul?: number;
  forcePierce?: boolean;
  extraHits?: number;
  flatBonus?: number;
  doubleBuff?: boolean;
  skipRelicHooks?: boolean;
  fxId?: CardFxId;
  fxPower?: number;
  relicId?: RelicId;
  overrideKind?: Act['kind'];
}

export class CardBattle {
  units: Unit[] = [];
  draw: CardDef[] = [];
  hand: CardDef[] = [];
  discard: CardDef[] = [];
  exhaust: CardDef[] = [];
  energy = 0;
  turn = 0;
  phase: Phase = 'player';
  /** 本场统计。 */
  dealt = 0; played = 0;

  readonly relics: Set<RelicId>;
  readonly noise: number;
  readonly bandCount: number;
  readonly bossGimmick?: BossGimmickId;

  private lCard: CardDef;
  private rng: () => number;

  // 本场与本回合状态钩子
  private qiOverflow = 0;
  private hitCounter = 0;
  private bossPhase2 = false;
  private bloodEncoreThisTurn = 0;
  private lastHeroCard: CardDef | null = null;
  private attackPlayedThisTurn = false;
  private wirelessUsedThisTurn = false;
  private relayUsedThisTurn = false;
  private encoreUsedThisTurn = false;
  private brokenTowerUsedThisTurn = false;
  private harmonyUsedThisTurn = false;
  private spotUsedThisTurn = false;
  private noiseQiUsedThisTurn = false;
  private shieldSonicThisTurn = 0;
  private sessionThisTurn = 0;
  private assistChainThisTurn = 0;
  private nextMeleeBonus = 0;
  private nextRangedBonus = 0;
  private nextHeroBonus = 0;
  private sessionExtraHits = 0;
  private goldMicFreeAtk = false;
  private goldMicDoubleHits = false;
  private chorusEchoMul = 0;
  private distDoubleThisTurn = false;
  private heroTurnDmgBonus = 0;
  private nextTurnExtraDraw = 0;
  private nextTurnExtraEnergy = 0;
  private carryBlockEnergy = false;

  constructor(
    player: CharacterData,
    hp: number,
    maxHp: number,
    deck: CardDef[],
    lCard: CardDef,
    foes: FoeSpec[],
    rng: () => number = Math.random,
    opts: BattleOpts = {},
  ) {
    this.rng = rng;
    this.relics = new Set(opts.relics ?? []);
    this.noise = opts.noise ?? 0;
    this.bossGimmick = opts.bossGimmick;

    const baseQi = lCard.qi || 100;
    const qiMax = this.relics.has('gold-mic') ? Math.max(30, Math.round(baseQi * 0.65)) : baseQi;
    this.lCard = { ...lCard, qi: qiMax, temp: true };

    const mates = new Set<string>();
    for (const c of deck) if (c.assist && c.charId) mates.add(c.charId);
    this.bandCount = mates.size;

    const pUnit = this.makeUnit(0, 0, player.name, player.id, maxHp, hp, qiMax);
    if (this.relics.has('spare-battery')) pUnit.qi = Math.min(qiMax, 50);
    if (this.relics.has('subwoofer-heart')) {
      const stacks = Math.floor(pUnit.maxHp / 15);
      pUnit.buff += stacks;
      pUnit.pendingBlock += stacks * 4;
    }
    this.units.push(pUnit);

    foes.forEach((f, i) => {
      const u = f.char
        ? this.makeUnit(i + 1, 1, f.char.name, f.char.id, f.hp, f.hp, f.char.skills[5].cost ?? 100)
        : this.makeUnit(i + 1, 1, MOBS[f.mob!].name, 'mob:' + f.mob, f.hp, f.hp, 0);
      u.mob = f.mob;
      u.boss = f.boss;
      u.elite = f.elite || opts.elite;
      u.dmgMul = f.dmgMul ?? 1;
      u.deck = f.char ? foeDeck(f.char, f.boss, u.elite, u.dmgMul) : mobDeck(f.mob!, u.dmgMul);
      if (f.boss) u.buff = BOSS_BUFF;
      if (this.relics.has('jam-antenna')) {
        u.st.vuln += 2;
        u.st.burn += 4;
      }
      u.dist = f.mob === 'glow' ? 'far' : i % 2 ? 'far' : 'near';
      this.units.push(u);
    });

    this.draw = shuffle(deck.map(d => ({ ...d, tempCost0: false })), rng);
    if (this.noise >= NOISE_DISTORTED) {
      this.discard.push(statusCard('offkey'));
    }
    for (const u of this.foes()) this.pickIntent(u);
    this.startTurn([]);
  }

  private makeUnit(id: number, side: 0 | 1, name: string, charId: string, maxHp: number, hp: number, qiMax: number): Unit {
    return {
      id, side, name, charId, maxHp, hp, block: 0, qi: 0, qiMax, dist: 'near',
      st: noSt(), buff: 0, alive: true, deck: [], intent: null, lastIntent: '',
      stances: [], powers: [], pendingBlock: 0,
    };
  }

  get player(): Unit { return this.units[0]; }
  foes(): Unit[] { return this.units.filter(u => u.side === 1 && u.alive); }
  unit(id: number): Unit | undefined { return this.units[id]; }

  snapshot(): Snap[] {
    return this.units.map(u => ({
      id: u.id, hp: u.hp, maxHp: u.maxHp, block: u.block, qi: u.qi, dist: u.dist,
      alive: u.alive, st: { ...u.st }, buff: u.buff, stance: u.stances.length, intent: u.intent,
    }));
  }

  private isHeroCard(c: CardDef): boolean { return !c.genericId && !c.assist && c.slot >= 0; }
  private isHeroAtk(c: CardDef): boolean { return this.isHeroCard(c) && c.kind === 'atk'; }
  private hasPower(genericId: string): boolean { return this.player.powers.some(pw => pw.card.genericId === genericId); }
  private powerPlus(genericId: string): boolean { return this.player.powers.some(pw => pw.card.genericId === genericId && pw.card.plus); }

  /** 给导演 / CardVfx 同步常驻场效状态（打歌服、合奏、舞台追光、排练、主唱麦双倍就绪）。 */
  ambientState(): {
    stances: number;
    hasOutfit: boolean;
    hasSession: boolean;
    hasSpot: boolean;
    hasDrill: boolean;
    goldMicReady: boolean;
  } {
    return {
      stances: this.player.stances.length,
      hasOutfit: this.hasPower('outfit'),
      hasSession: this.hasPower('session'),
      hasSpot: this.hasPower('spot'),
      hasDrill: this.hasPower('drill'),
      goldMicReady: this.goldMicDoubleHits,
    };
  }

  /** 动态计算当前牌的实际费用（给 UI 与扣费共用）。 */
  cardCost(card: CardDef): number {
    if (card.qi > 0) return 0;
    if (card.xCost) return this.energy;
    if (card.tempCost0) return 0;
    if (this.goldMicFreeAtk && this.isHeroAtk(card)) return 0;
    if (this.relics.has('relay-pick') && !this.relayUsedThisTurn && card.assist) return 0;
    let c = card.cost;
    if (this.relics.has('shock-stand') && card.kind === 'stance') c = Math.max(0, c - 1);
    return c;
  }

  /* ---------- 出牌 ---------- */

  canPlay(card: CardDef, targetId: number): string {
    if (this.phase !== 'player') return '等待中';
    if (card.unplayable) return '无法打出';
    if (card.genericId === 'encore') {
      if (!this.lastHeroCard) return '本回合尚未打出角色牌';
      if (card.plus && this.encoreUsedThisTurn) return '安可本回合已用过';
    }
    const p = this.player;
    if (card.xCost) {
      if (this.energy < 1) return '费用不足';
    } else if (card.qi > 0) {
      if (p.qi < card.qi) return '气不足';
    } else if (this.energy < this.cardCost(card)) {
      return '费用不足';
    }
    if (p.st.silence > 0 && card.slot >= 2) return '沉默中';
    if (card.shape === 'grab' && !card.words.includes('群体')) {
      const t = this.unit(targetId);
      if (!t || !t.alive || t.side !== 1) return '没有目标';
      if (t.dist === 'far') return '近身牌只能打「近」';
    }
    if (needsTarget(card)) {
      const t = this.unit(targetId);
      if (!t || !t.alive || t.side !== 1) return '没有目标';
    }
    return '';
  }

  play(handIndex: number, targetId: number): Act[] {
    const card = this.hand[handIndex];
    if (!card || this.canPlay(card, targetId)) return [];
    const p = this.player;
    this.hand.splice(handIndex, 1);

    let spentX = 0;
    if (card.xCost) {
      spentX = this.energy;
      this.energy = 0;
    } else if (card.qi > 0) {
      p.qi = this.relics.has('gold-mic') ? Math.floor(p.qiMax * 0.4) : 0;
    } else {
      this.energy -= this.cardCost(card);
    }

    this.played++;
    const acts: Act[] = [];

    // 高频畸变（≥60% 杂讯）：每回合首张牌额外 +15 气
    if (this.noise >= NOISE_DISTORTED && !this.noiseQiUsedThisTurn) {
      this.noiseQiUsedThisTurn = true;
      this.gainQi(p, 15, acts);
    }

    // 接力拨片：每回合首张援护牌 0 费并临时升级手牌 1 张主角牌
    if (card.assist && this.relics.has('relay-pick') && !this.relayUsedThisTurn) {
      this.relayUsedThisTurn = true;
      const idx = this.hand.findIndex(c => this.isHeroCard(c) && !c.plus);
      if (idx >= 0) this.hand[idx] = upgradeCard(this.hand[idx]);
      acts.push({
        kind: 'relic', actor: p.id, slot: -1, targets: [p.id], primary: p.id,
        segs: [], texts: [{ to: p.id, text: idx >= 0 ? '接力升级' : '接力 0 费', color: '#ff85b3' }],
        after: this.snapshot(), moves: [], fxId: 'relic-boost', fxPower: 3, relicId: 'relay-pick',
      });
    }

    const hadAtk = this.attackPlayedThisTurn;
    if (card.kind === 'atk') this.attackPlayedThisTurn = true;

    const resolvedTarget = needsTarget(card) ? targetId : (this.foes()[0]?.id ?? 0);

    // 主牌结算（含特殊通用牌分支）
    this.executePlayedCard(card, resolvedTarget, acts, { spentX, hadAtk, allowExtraHero: true });

    // 收尾：临时牌销毁 / 消耗牌进消耗堆 / 其余进弃牌堆
    if (card.temp) { /* 临时牌打出即散 */ }
    else if (card.exhaust) this.exhaust.push({ ...card, tempCost0: false });
    else this.discard.push({ ...card, tempCost0: false });

    // 合奏能力：打出一张援护牌抽 1 回 1 费，并使下张主角牌段数 +1
    if (card.assist && this.hasPower('session')) {
      const cap = this.powerPlus('session') ? 4 : MAX_SESSION_TRIGGERS;
      if (this.sessionThisTurn < cap) {
        this.sessionThisTurn++;
        this.energy += 1;
        this.sessionExtraHits += 1;
        if (this.powerPlus('session')) this.gainQi(p, 15, acts);
        this.drawCards(1, acts);
        acts.push({
          kind: 'card', actor: p.id, slot: -1, targets: [p.id], primary: p.id,
          segs: [], texts: [{ to: p.id, text: '合奏 +1费·段数+1', color: BUFF_COLOR }],
          after: this.snapshot(), moves: [], fxId: 'card-session', fxPower: 2,
        });
      }
    }

    // 全员登台徽章：援护牌增伤主角 + 免费连锁另 1 位队友援护
    if (card.assist && this.relics.has('all-stage-pass')) {
      this.heroTurnDmgBonus += 0.5;
      if (this.assistChainThisTurn < MAX_ASSIST_CHAIN) {
        const chained = this.pullOtherAssist(card.charId);
        if (chained) {
          this.assistChainThisTurn++;
          const t = this.foes()[0]?.id ?? 0;
          const a = this.resolve(p, chained, t, 'card', false, { fxId: 'all-stage-pass', relicId: 'all-stage-pass' });
          acts.push(a);
          this.discard.push(chained);
        }
      }
    }

    if (this.isHeroCard(card)) {
      this.lastHeroCard = card;
    }

    this.checkBossPhase2(acts);
    this.offerUlt();
    this.checkEnd();
    if (acts.length) acts[acts.length - 1].after = this.snapshot();
    return acts;
  }

  private executePlayedCard(
    card: CardDef,
    targetId: number,
    acts: Act[],
    ctx: { spentX: number; hadAtk: boolean; allowExtraHero: boolean; dmgMulOverride?: number },
  ): void {
    const p = this.player;
    const isPlus = !!card.plus;

    // 特殊通用牌逻辑
    if (card.genericId) {
      switch (card.genericId) {
        case 'encore': {
          if (card.plus) this.encoreUsedThisTurn = true;
          const base = this.lastHeroCard;
          if (base) {
            const mul = card.plus ? 1.8 : 1.5;
            acts.push({
              kind: 'card', actor: p.id, card, slot: -1, targets: [p.id], primary: p.id,
              segs: [], texts: [{ to: p.id, text: isPlus ? '安可！×1.8' : '安可！×1.5', color: BUFF_COLOR }],
              after: this.snapshot(), moves: [], fxId: 'card-encore', fxPower: isPlus ? 2 : 1,
            });
            this.executePlayedCard(base, this.foes()[0]?.id ?? targetId, acts, {
              spentX: 0, hadAtk: this.attackPlayedThisTurn, allowExtraHero: false, dmgMulOverride: mul,
            });
          }
          return;
        }
        case 'step': {
          const t = this.unit(targetId);
          if (t && t.alive) this.setFoeDist(t, 'near', acts, 0);
          this.nextMeleeBonus += isPlus ? 5 : 3;
          if (isPlus) this.drawCards(1, acts);
          acts.push({
            kind: 'card', actor: p.id, card, slot: -1,
            targets: t && t.alive ? [t.id] : [p.id], primary: t && t.alive ? t.id : p.id,
            segs: [], texts: [{ to: p.id, text: `近战 +${isPlus ? 5 : 3}`, color: BUFF_COLOR }],
            after: this.snapshot(), moves: t && t.alive ? [{ id: t.id, dist: 'near' }] : [],
            fxId: 'card-step', fxPower: isPlus ? 2 : 1,
          });
          return;
        }
        case 'back': {
          const t = this.unit(targetId);
          if (t && t.alive) this.setFoeDist(t, 'far', acts, 0);
          const b = this.gainBlock(p, card.amt.格挡 ?? 3, acts);
          this.nextRangedBonus += isPlus ? 5 : 3;
          acts.push({
            kind: 'card', actor: p.id, card, slot: -1,
            targets: t && t.alive ? [t.id] : [p.id], primary: t && t.alive ? t.id : p.id,
            segs: [], texts: [{ to: p.id, text: b > 0 ? `格挡 +${b}` : '后撤', color: BLOCK_COLOR }],
            after: this.snapshot(), moves: t && t.alive ? [{ id: t.id, dist: 'far' }] : [],
            fxId: 'card-back', fxPower: isPlus ? 2 : 1,
          });
          return;
        }
        case 'cheer': {
          const amt = (card.amt.格挡 ?? 8) + (ctx.hadAtk ? (isPlus ? 6 : 4) : 0);
          const b = this.gainBlock(p, amt, acts);
          acts.push(this.selfTextAct(p, card, `格挡 +${b}`, BLOCK_COLOR, 'card-cheer', ctx.hadAtk ? 2 : 1));
          return;
        }
        case 'tune': {
          this.drawCards(1, acts);
          this.nextHeroBonus += isPlus ? 7 : 4;
          if (isPlus) this.gainQi(p, 10, acts);
          acts.push(this.selfTextAct(p, card, `下张角色牌 +${isPlus ? 7 : 4}`, BUFF_COLOR, 'card-tune', isPlus ? 2 : 1));
          return;
        }
        case 'tempo': {
          this.drawCards(isPlus ? 3 : 2, acts);
          acts.push(this.selfTextAct(p, card, `抽 ${isPlus ? 3 : 2}`, BUFF_COLOR, 'card-tempo', isPlus ? 2 : 1));
          return;
        }
        case 'mc': {
          this.nextTurnExtraDraw += isPlus ? 3 : 2;
          this.nextTurnExtraEnergy += 1;
          acts.push(this.selfTextAct(p, card, '下回合备战', BUFF_COLOR, 'card-mc', isPlus ? 2 : 1));
          return;
        }
        case 'drill': {
          if (isPlus) p.buff += 2;
          p.powers.push({ card, left: 99 });
          acts.push(this.selfTextAct(p, card, isPlus ? '强化 +2 · 持续' : '排练开始', BUFF_COLOR, 'card-drill', 1));
          return;
        }
        case 'solo': {
          const hits = Math.max(1, ctx.spentX * 2);
          const soloCard: CardDef = { ...card, hits };
          const a = this.resolve(p, soloCard, targetId, 'card', false, {
            doubleBuff: true, fxId: 'card-solo', fxPower: Math.max(1, ctx.spentX),
          });
          acts.push(a);
          const qiPerHit = isPlus ? 8 : 6;
          this.gainQi(p, hits * qiPerHit, acts);
          this.checkBloodEncore(soloCard, a.segs.filter(s => !s.miss).length, acts);
          return;
        }
        case 'chorus': {
          this.chorusEchoMul = isPlus ? 0.8 : 0.6;
          this.gainQi(p, p.qiMax, acts);
          acts.push(this.selfTextAct(p, card, '满气！', BUFF_COLOR, 'chorus-wave', 1));
          return;
        }
        case 'cue': {
          const foes = this.foes();
          let changed = 0;
          const hitTargets: number[] = [];
          const hitDmg = isPlus ? 8 : 6;
          const blkEach = isPlus ? 8 : 5;
          const segs: Seg[] = [];
          for (const f of foes) {
            const nextDist: Dist = f.dist === 'near' ? 'far' : 'near';
            if (f.dist !== nextDist) {
              changed++;
              hitTargets.push(f.id);
              this.setFoeDist(f, nextDist, acts, 0);
            }
          }
          if (changed > 0) this.gainBlock(p, changed * blkEach, acts);
          for (const id of hitTargets) {
            const f = this.unit(id);
            if (!f || !f.alive) continue;
            const blocked = Math.min(f.block, hitDmg);
            const lost = Math.min(f.hp, hitDmg - blocked);
            f.block -= blocked;
            f.hp -= lost;
            this.dealt += lost;
            segs.push({ to: f.id, hp: lost, block: blocked });
            if (f.hp <= 0) { f.alive = false; f.intent = null; }
          }
          this.distDoubleThisTurn = true;
          acts.push({
            kind: 'card', actor: p.id, card, slot: -1, targets: hitTargets, primary: hitTargets[0] ?? 0,
            segs, texts: [{ to: p.id, text: '距离反转', color: BUFF_COLOR }], after: this.snapshot(), moves: [],
            fxId: 'cue-swap', fxPower: isPlus ? 2 : 1,
          });
          return;
        }
        case 'bow': {
          const healAmt = card.amt.回复 ?? 6;
          const followActs: Act[] = [];
          const { healed, overflow } = this.healPlayer(healAmt, followActs);
          this.drawCards(isPlus ? 3 : 2, acts);
          // 将手牌中当前费用最高的一张牌变为 0 费
          let bestIdx = -1, bestCost = 0;
          this.hand.forEach((c, idx) => {
            if (c.unplayable || c.qi > 0 || c.xCost) return;
            const cc = this.cardCost(c);
            if (cc > bestCost) { bestCost = cc; bestIdx = idx; }
          });
          if (bestIdx >= 0) this.hand[bestIdx].tempCost0 = true;
          const txt = healed > 0 ? `回复 +${healed}` : overflow > 0 ? `溢流 +${overflow}` : '谢幕减费';
          acts.push(this.selfTextAct(p, card, txt, HEAL_COLOR, 'card-bow', isPlus ? 2 : 1));
          acts.push(...followActs);
          return;
        }
        case 'offkey': {
          acts.push(this.selfTextAct(p, card, '走音消耗', DEBUFF_COLOR, 'card-offkey', 1));
          return;
        }
      }
    }

    // 常规牌 / 角色牌 / 带标准词条的通用牌
    const rOpts: ResolveOpts = { dmgMul: ctx.dmgMulOverride ?? 1 };

    // 拨片飞射：记录目标是否原本在远距离
    const pickFarBonus = card.genericId === 'pick' && this.unit(targetId)?.dist === 'far';

    // 标准通用牌专属特效映射
    if (card.genericId) {
      const genFx: Partial<Record<string, CardFxId>> = {
        guard: 'card-guard',
        shout: 'card-shout',
        roll: 'card-roll',
        swing: 'card-swing',
        blast: 'card-blast',
        pick: 'card-pick',
        snack: 'card-snack',
        confetti: 'card-confetti',
        session: 'card-session',
        outfit: 'card-outfit',
        spot: 'card-spot',
      };
      const mapped = genFx[card.genericId];
      if (mapped) {
        rOpts.fxId = mapped;
        rOpts.fxPower = card.genericId === 'pick'
          ? (pickFarBonus ? 2 : 1)
          : (card.genericId === 'session' || card.genericId === 'outfit' || card.genericId === 'spot')
            ? 1
            : (isPlus ? 2 : 1);
      }
    }

    // 主唱麦克风：L 必杀后下一张角色攻击牌 0 费且段数 ×2
    if (this.isHeroAtk(card) && this.goldMicDoubleHits) {
      this.goldMicDoubleHits = false;
      this.goldMicFreeAtk = false;
      rOpts.extraHits = (rOpts.extraHits ?? 0) + card.hits;
      if (!rOpts.fxId) { rOpts.fxId = 'relic-boost'; rOpts.fxPower = 2; rOpts.relicId = 'gold-mic'; }
    }

    // 舞台追光：每回合首张角色攻击牌破防且伤害 ×1.5 / ×1.75
    if (this.isHeroAtk(card) && this.hasPower('spot') && !this.spotUsedThisTurn) {
      this.spotUsedThisTurn = true;
      rOpts.forcePierce = true;
      rOpts.dmgMul = (rOpts.dmgMul ?? 1) * (this.powerPlus('spot') ? 1.75 : 1.5);
      if (!rOpts.fxId) { rOpts.fxId = 'card-spot-strike'; rOpts.fxPower = this.powerPlus('spot') ? 2 : 1; }
    }

    // 合奏：下张主角牌段数 +1
    if (this.isHeroAtk(card) && this.sessionExtraHits > 0) {
      rOpts.extraHits = (rOpts.extraHits ?? 0) + this.sessionExtraHits;
      this.sessionExtraHits = 0;
    }

    // 调音 / 垫步 / 后撤步 一次性增伤
    if (this.isHeroCard(card) && card.dmg > 0 && this.nextHeroBonus > 0) {
      rOpts.flatBonus = (rOpts.flatBonus ?? 0) + this.nextHeroBonus;
      this.nextHeroBonus = 0;
    }
    if ((card.shape === 'melee' || card.shape === 'dash' || card.shape === 'grab') && card.dmg > 0 && this.nextMeleeBonus > 0) {
      rOpts.flatBonus = (rOpts.flatBonus ?? 0) + this.nextMeleeBonus;
      this.nextMeleeBonus = 0;
    }
    if (card.shape === 'ranged' && card.dmg > 0 && this.nextRangedBonus > 0) {
      rOpts.flatBonus = (rOpts.flatBonus ?? 0) + this.nextRangedBonus;
      this.nextRangedBonus = 0;
    }

    // 主唱麦克风 L 演出特效
    if (card.slot === 5 && this.relics.has('gold-mic')) {
      rOpts.fxId = 'gold-mic';
      rOpts.relicId = 'gold-mic';
      this.goldMicFreeAtk = true;
      this.goldMicDoubleHits = true;
    }

    const now = card.kind === 'stance' ? selfPart(card) : card.kind === 'power' ? powerCastPart(card) : card;
    const primaryTarget = this.unit(targetId);
    const wasFar = primaryTarget?.dist === 'far';

    const a = this.resolve(p, now, targetId, 'card', false, rOpts, acts);
    a.card = card;
    acts.push(a);

    this.checkBloodEncore(card, a.segs.filter(s => !s.miss).length, acts);

    if (card.kind === 'stance') p.stances.push(card);
    if (card.kind === 'power') p.powers.push({ card, left: card.amt.持续 ?? WORD_AMT.持续 });

    if (pickFarBonus) this.drawCards(1, acts);

    // 长焦追光炮：远距离打出远程牌，天降光炮 100% 主体 + 50% 溅射
    if (this.relics.has('tele-cannon') && card.shape === 'ranged' && card.dmg > 0 && wasFar && primaryTarget) {
      this.triggerTeleCannon(primaryTarget, card, acts);
    }

    // 音符风暴八音盒：多段牌追加 2 段追踪音符弹幕 + 4 气/段
    if (this.relics.has('note-storm') && card.words.includes('多段') && card.dmg > 0 && this.foes().length) {
      this.triggerNoteStorm(targetId, acts);
    }

    // 满场大合唱：本回合打出 L 时追加一次回响
    if (card.slot === 5 && this.chorusEchoMul > 0 && this.foes().length) {
      const mul = this.chorusEchoMul;
      this.chorusEchoMul = 0;
      const echoAct = this.resolve(p, card, this.foes()[0].id, 'card', false, { dmgMul: mul, skipRelicHooks: true, fxId: 'chorus-wave', fxPower: 2 }, acts);
      echoAct.card = card;
      acts.push(echoAct);
    }

    // 失真音箱塔：杂讯 ≥ 80% 时，每回合首张角色牌无条件触发两次
    if (ctx.allowExtraHero && this.relics.has('broken-tower') && this.noise >= 80 && !this.brokenTowerUsedThisTurn && this.isHeroCard(card) && this.foes().length) {
      this.brokenTowerUsedThisTurn = true;
      const t2 = this.unit(targetId)?.alive ? targetId : this.foes()[0].id;
      const repAct = this.resolve(p, now, t2, 'card', false, { skipRelicHooks: true, fxId: 'broken-tower', relicId: 'broken-tower' }, acts);
      repAct.card = card;
      acts.push(repAct);
      if (card.kind === 'stance') p.stances.push(card);
    }

    // 合奏器材箱：每回合首张主角攻击牌额外触发 1 次（50% 威力）
    if (ctx.allowExtraHero && this.relics.has('harmony-box') && this.bandCount > 0 && !this.harmonyUsedThisTurn && this.isHeroAtk(card) && this.foes().length) {
      this.harmonyUsedThisTurn = true;
      const t2 = this.unit(targetId)?.alive ? targetId : this.foes()[0].id;
      const hAct = this.resolve(p, now, t2, 'card', false, { dmgMul: 0.5, skipRelicHooks: true, fxId: 'relic-harmony', relicId: 'harmony-box' }, acts);
      hAct.card = card;
      acts.push(hAct);
    }
  }

  private selfTextAct(actor: Unit, card: CardDef, text: string, color: string, fxId?: CardFxId, fxPower?: number): Act {
    return { kind: 'card', actor: actor.id, card, slot: -1, targets: [actor.id], primary: actor.id, segs: [], texts: [{ to: actor.id, text, color }], after: this.snapshot(), moves: [], fxId, fxPower };
  }

  /** 统一我方回血结算：溢出部分在携带「溢流唱片」时转为永久最大体力与格挡，并可触发「重低音踏板」。 */
  private healPlayer(amount: number, acts: Act[]): { healed: number; overflow: number } {
    const p = this.player;
    if (amount <= 0 || !p.alive) return { healed: 0, overflow: 0 };
    const healed = Math.min(amount, p.maxHp - p.hp);
    const overflow = Math.max(0, amount - healed);
    p.hp += healed;
    if (overflow > 0 && this.relics.has('overflow-cap')) {
      p.maxHp += overflow;
      p.hp = p.maxHp;
      this.gainBlock(p, overflow, acts);
      acts.push({
        kind: 'relic', actor: p.id, slot: -1, targets: [p.id], primary: p.id,
        segs: [], texts: [{ to: p.id, text: `溢流上限 +${overflow}`, color: BUFF_COLOR }],
        after: this.snapshot(), moves: [], fxId: 'overflow-cap', relicId: 'overflow-cap',
      });
      if (this.relics.has('subwoofer-heart')) {
        const foes = this.foes();
        if (foes.length) {
          const t = foes[Math.floor(this.rng() * foes.length)];
          const pulse = Math.max(1, Math.round(p.maxHp * 0.25));
          const lost = Math.min(t.hp, pulse);
          t.hp -= lost;
          this.dealt += lost;
          if (t.hp <= 0) { t.alive = false; t.intent = null; }
          acts.push({
            kind: 'relic', actor: p.id, slot: -1, targets: [t.id], primary: t.id,
            segs: [{ to: t.id, hp: lost, block: 0 }],
            texts: [{ to: t.id, text: `重低音 -${lost}`, color: '#ff85b3' }],
            after: this.snapshot(), moves: [], fxId: 'subwoofer-heart', relicId: 'subwoofer-heart',
          });
        }
      }
    }
    return { healed, overflow };
  }

  /** 安可音叉：L 必杀或单张攻击牌命中 ≥4 段时回血（每回合限 2 次）。 */
  private checkBloodEncore(card: CardDef, hitSegs: number, acts: Act[]): void {
    if (!this.relics.has('blood-encore') || this.bloodEncoreThisTurn >= MAX_BLOOD_ENCORE_PER_TURN) return;
    if (card.slot !== 5 && !(card.kind === 'atk' && hitSegs >= 4)) return;
    this.bloodEncoreThisTurn++;
    const followActs: Act[] = [];
    const { healed, overflow } = this.healPlayer(5, followActs);
    const p = this.player;
    const msg = healed > 0 ? `安可回复 +${healed}` : overflow > 0 ? `安可溢流 +${overflow}` : '安可音叉';
    acts.push({
      kind: 'relic', actor: p.id, slot: -1, targets: [p.id], primary: p.id,
      segs: [], texts: [{ to: p.id, text: msg, color: HEAL_COLOR }],
      after: this.snapshot(), moves: [], fxId: 'blood-encore', relicId: 'blood-encore',
    });
    acts.push(...followActs);
  }

  /** 第 5 层 Boss「黎明信号源」半血二阶段转场。 */
  private checkBossPhase2(acts: Act[]): void {
    if (this.bossGimmick !== 'signal-core' || this.bossPhase2) return;
    const boss = this.foes().find(f => f.boss && f.hp <= Math.floor(f.maxHp * 0.5));
    if (!boss) return;
    this.bossPhase2 = true;
    boss.st = noSt();
    boss.buff += 3;
    boss.block += 24;
    this.discard.push(statusCard('offkey'));
    acts.push({
      kind: 'relic', actor: boss.id, slot: -1, targets: [boss.id], primary: boss.id,
      segs: [], texts: [{ to: boss.id, text: '黎明过载！二阶段', color: '#ff85b3' }],
      after: this.snapshot(), moves: [], fxId: 'broken-tower',
    });
  }

  private pullOtherAssist(excludeCharId: string): CardDef | null {
    for (const pile of [this.draw, this.discard]) {
      const idx = pile.findIndex(c => c.assist && c.charId !== excludeCharId);
      if (idx >= 0) return pile.splice(idx, 1)[0];
    }
    return null;
  }

  /** 气满：L 作为临时牌加进手牌（已经在手里就不再加）。 */
  private offerUlt(): void {
    const p = this.player;
    if (p.qi >= p.qiMax && p.qiMax > 0 && !this.hand.some(c => c.temp) && this.hand.length < HAND_MAX) {
      this.hand.push({ ...this.lCard });
    }
  }

  private gainQi(actor: Unit, amount: number, acts: Act[]): void {
    if (amount <= 0 || actor.qiMax <= 0) return;
    const total = actor.qi + amount;
    let gainedBuff = 0;
    if (total > actor.qiMax && actor.side === 0 && this.relics.has('spare-battery')) {
      this.qiOverflow += total - actor.qiMax;
      while (this.qiOverflow >= 25) {
        this.qiOverflow -= 25;
        actor.buff += 1;
        gainedBuff++;
      }
    }
    actor.qi = Math.min(actor.qiMax, total);
    if (actor.side === 0) this.offerUlt();
    if (gainedBuff > 0) {
      acts.push({
        kind: 'relic', actor: actor.id, slot: -1, targets: [actor.id], primary: actor.id,
        segs: [], texts: [{ to: actor.id, text: `过充强化 +${gainedBuff}`, color: BUFF_COLOR }],
        after: this.snapshot(), moves: [], fxId: 'relic-boost', fxPower: 2, relicId: 'spare-battery',
      });
    }
  }

  private gainBlock(actor: Unit, rawAmount: number, acts: Act[]): number {
    if (rawAmount <= 0) return 0;
    const amount = rawAmount + (actor.side === 0 && this.relics.has('shock-stand') ? 4 : 0);
    actor.block += amount;
    if (actor.side === 0 && this.relics.has('shield-speaker') && this.shieldSonicThisTurn < MAX_SHIELD_SONIC_PER_TURN) {
      const target = this.foes()[0];
      if (target) {
        this.shieldSonicThisTurn++;
        const dmg = Math.max(1, Math.round(amount * 0.6));
        const lost = Math.min(target.hp, dmg);
        target.hp -= lost;
        this.dealt += lost;
        if (target.hp <= 0) { target.alive = false; target.intent = null; }
        acts.push({
          kind: 'relic', actor: actor.id, slot: -1, targets: [target.id], primary: target.id,
          segs: [{ to: target.id, hp: lost, block: 0 }],
          texts: [{ to: target.id, text: `声波 -${lost}`, color: BLOCK_COLOR }],
          after: this.snapshot(), moves: [], fxId: 'shield-speaker', relicId: 'shield-speaker',
        });
      }
    }
    return amount;
  }

  private setFoeDist(target: Unit, dist: Dist, acts: Act[], bounceDepth: number): void {
    if (!target.alive || target.side !== 1 || target.dist === dist) return;
    target.dist = dist;
    if (this.relics.has('wireless-iem') && !this.wirelessUsedThisTurn) {
      this.wirelessUsedThisTurn = true;
      this.energy += 1;
      this.drawCards(1, acts);
      acts.push({
        kind: 'relic', actor: this.player.id, slot: -1, targets: [this.player.id], primary: this.player.id,
        segs: [], texts: [{ to: this.player.id, text: '监听 +1费', color: BLOCK_COLOR }],
        after: this.snapshot(), moves: [], fxId: 'relic-boost', fxPower: 1, relicId: 'wireless-iem',
      });
    }
    if (this.relics.has('speaker-wall') && bounceDepth < MAX_BOUNCE_CHAIN) {
      const foes = this.foes();
      const segs: Seg[] = [];
      for (const f of foes) {
        const blocked = Math.min(f.block, 8);
        const lost = Math.min(f.hp, 8 - blocked);
        f.block -= blocked;
        f.hp -= lost;
        this.dealt += lost;
        segs.push({ to: f.id, hp: lost, block: blocked });
        if (f.hp <= 0) { f.alive = false; f.intent = null; }
        else f.st.vuln += 1;
      }
      acts.push({
        kind: 'relic', actor: this.player.id, slot: -1, targets: foes.map(f => f.id), primary: target.id,
        segs, texts: [{ to: target.id, text: '返听轰鸣', color: BUFF_COLOR }],
        after: this.snapshot(), moves: [{ id: target.id, dist }], fxId: 'speaker-wall', relicId: 'speaker-wall',
      });
      if (target.alive && bounceDepth + 1 < MAX_BOUNCE_CHAIN && this.rng() < 0.5) {
        this.setFoeDist(target, dist === 'near' ? 'far' : 'near', acts, bounceDepth + 1);
      }
    }
  }

  private triggerTeleCannon(primary: Unit, baseCard: CardDef, acts: Act[]): void {
    const p = this.player;
    const baseDmg = Math.max(1, this.segDmg(p, primary, baseCard, false)) * Math.max(1, baseCard.hits);
    const segs: Seg[] = [];
    const targets: number[] = [];
    for (const f of this.foes()) {
      const raw = f.id === primary.id ? baseDmg : Math.max(1, Math.round(baseDmg * 0.5));
      const blocked = Math.min(f.block, raw);
      const lost = Math.min(f.hp, raw - blocked);
      f.block -= blocked;
      f.hp -= lost;
      this.dealt += lost;
      targets.push(f.id);
      segs.push({ to: f.id, hp: lost, block: blocked });
      if (f.hp <= 0) { f.alive = false; f.intent = null; }
    }
    if (targets.length) {
      acts.push({
        kind: 'relic', actor: p.id, slot: -1, targets, primary: primary.id,
        segs, texts: [{ to: primary.id, text: '追光炮', color: BUFF_COLOR }],
        after: this.snapshot(), moves: [], fxId: 'tele-cannon', relicId: 'tele-cannon',
      });
    }
  }

  private triggerNoteStorm(targetId: number, acts: Act[]): void {
    const p = this.player;
    const t = this.unit(targetId)?.alive ? this.unit(targetId)! : this.foes()[0];
    if (!t) return;
    const perHit = Math.max(1, 3 + p.buff);
    const segs: Seg[] = [];
    for (let i = 0; i < 2; i++) {
      if (!t.alive) break;
      const blocked = Math.min(t.block, perHit);
      const lost = Math.min(t.hp, perHit - blocked);
      t.block -= blocked;
      t.hp -= lost;
      this.dealt += lost;
      segs.push({ to: t.id, hp: lost, block: blocked });
      this.gainQi(p, 4, acts);
      if (t.hp <= 0) { t.alive = false; t.intent = null; }
    }
    if (segs.length) {
      acts.push({
        kind: 'relic', actor: p.id, slot: -1, targets: [t.id], primary: t.id,
        segs, texts: [{ to: t.id, text: '音符风暴', color: BUFF_COLOR }],
        after: this.snapshot(), moves: [], fxId: 'note-storm', relicId: 'note-storm',
      });
    }
  }

  private triggerDropRig(acts: Act[]): void {
    const foes = this.foes();
    if (!foes.length) return;
    const p = this.player;
    const segs: Seg[] = [];
    for (const f of foes) {
      const lost = Math.min(f.hp, 18);
      f.hp -= lost;
      this.dealt += lost;
      segs.push({ to: f.id, hp: lost, block: 0 });
      if (f.hp <= 0) { f.alive = false; f.intent = null; }
    }
    this.gainQi(p, 25, acts);
    acts.push({
      kind: 'relic', actor: p.id, slot: -1, targets: foes.map(f => f.id), primary: foes[0].id,
      segs, texts: [{ to: foes[0].id, text: '天降灯架', color: BUFF_COLOR }],
      after: this.snapshot(), moves: [], fxId: 'drop-rig', relicId: 'drop-rig',
    });
  }

  /** 一张牌（我方的牌、敌人的意图、架势反击）从出手到结算。 */
  private resolve(actor: Unit, card: CardDef, targetId: number, kind: Act['kind'], counter = false, opts: ResolveOpts = {}, parentActs?: Act[]): Act {
    const acts = parentActs ?? [];
    const act: Act = {
      kind: opts.overrideKind ?? kind, actor: actor.id, card, slot: card.slot,
      targets: [], primary: targetId, segs: [], texts: [], after: [], moves: [],
      fxId: opts.fxId, fxPower: opts.fxPower, relicId: opts.relicId,
    };
    const enemySide = actor.side === 0 ? this.foes() : [this.player].filter(u => u.alive);
    const primary = this.unit(targetId);
    const mass = card.words.includes('群体');
    const targets = card.dmg > 0 || hasTargetWord(card) || card.shape === 'dash' ? (mass ? enemySide : primary && primary.alive ? [primary] : enemySide.slice(0, 1)) : [];
    act.targets = targets.map(t => t.id);
    act.primary = targets[0]?.id ?? targetId;
    const foeOf = (t: Unit) => (actor.side === 0 ? t : actor);

    // 距离：突进把目标拉近；敌人放近战 / 抓投 / 突进前先贴近。架势反击就地打。
    if (!counter) {
      if (card.shape === 'dash' || (actor.side === 1 && (card.shape === 'melee' || card.shape === 'grab') && card.dmg > 0)) {
        for (const t of targets) {
          const e = foeOf(t);
          if (e.dist === 'far') {
            if (actor.side === 0) this.setFoeDist(e, 'near', acts, 0);
            else e.dist = 'near';
            act.moves.push({ id: e.id, dist: 'near' });
          }
        }
      }
    }

    // 混乱：下一次攻击 50% 打空
    let miss = false;
    if (card.dmg > 0 && actor.st.confuse > 0) {
      actor.st.confuse = 0;
      miss = this.rng() < CONFUSE_MISS;
      if (miss) {
        act.texts.push({ to: actor.id, text: '打空', color: DEBUFF_COLOR });
        if (!act.fxId) act.fxId = 'status-miss';
        if (actor.side === 1 && this.relics.has('echo-spread')) {
          this.energy += 1;
          this.drawCards(1, acts);
          acts.push({
            kind: 'relic', actor: this.player.id, slot: -1, targets: [this.player.id], primary: this.player.id,
            segs: [], texts: [{ to: this.player.id, text: '失真回能 +1费', color: DEBUFF_COLOR }],
            after: this.snapshot(), moves: [], fxId: 'relic-boost', fxPower: 1, relicId: 'echo-spread',
          });
        }
      }
    }

    const pierce = card.words.includes('破防') || card.shape === 'grab' || !!opts.forcePierce;
    const totalHits = card.hits + (opts.extraHits ?? 0);
    let dealtAny = false;
    const takenBy = new Set<Unit>();
    const overdriveBonusHits: Unit[] = [];

    for (let h = 0; h < totalHits; h++) {
      for (const t of targets) {
        if (!t.alive) continue;
        if (miss) { act.segs.push({ to: t.id, hp: 0, block: 0, miss: true }); continue; }
        const dmg = this.segDmg(actor, t, card, counter, opts);
        const blocked = pierce ? 0 : Math.min(t.block, dmg);
        const lost = Math.min(t.hp, dmg - blocked);
        t.block -= blocked;
        t.hp -= lost;
        if (dmg > 0) dealtAny = true;
        if (lost > 0) takenBy.add(t);
        if (actor.side === 0) {
          this.dealt += lost;
          if (dmg > 0 && this.relics.has('overdrive-judge') && !opts.skipRelicHooks && countDebuffs(t.st) >= 3) {
            overdriveBonusHits.push(t);
          }
        }
        act.segs.push({ to: t.id, hp: lost, block: blocked });
        if (t.hp <= 0) { t.alive = false; t.intent = null; }
        if (actor.side === 0 && dmg > 0) {
          this.hitCounter++;
        }
      }
    }

    if (dealtAny) this.gainQi(actor, QI_DEAL, acts);
    for (const t of takenBy) if (t.alive) this.gainQi(t, QI_TAKEN, acts);

    if (!miss) {
      this.applyWords(actor, card, targets, act, counter, acts);
    }

    // 破音吉他追击斩
    if (overdriveBonusHits.length && !opts.skipRelicHooks) {
      const segs: Seg[] = [];
      const ts: number[] = [];
      for (const t of overdriveBonusHits) {
        if (!t.alive) continue;
        const lost = Math.min(t.hp, 6);
        t.hp -= lost;
        this.dealt += lost;
        ts.push(t.id);
        segs.push({ to: t.id, hp: lost, block: 0 });
        if (t.hp <= 0) { t.alive = false; t.intent = null; }
      }
      if (segs.length) {
        acts.push({
          kind: 'relic', actor: actor.id, slot: -1, targets: ts, primary: ts[0],
          segs, texts: [{ to: ts[0], text: '破音追斩', color: '#ff85b3' }],
          after: this.snapshot(), moves: [], fxId: 'overdrive-judge', relicId: 'overdrive-judge',
        });
      }
    }

    // 天降灯架每 12 段命中自动触发
    while (actor.side === 0 && this.relics.has('drop-rig') && this.hitCounter >= 12 && this.foes().length && !opts.skipRelicHooks) {
      this.hitCounter -= 12;
      this.triggerDropRig(acts);
    }

    // 敌人干扰牌：往我方弃牌堆塞入状态牌
    if (actor.side === 1 && !miss) {
      if (card.genericId === 'foe-jam') {
        const status = this.rng() < 0.5 ? statusCard('nerves') : statusCard('offkey');
        this.discard.push(status);
        act.texts.push({ to: 0, text: `塞入 ${status.name}`, color: DEBUFF_COLOR });
      } else if (card.genericId === 'foe-jam-heavy') {
        this.discard.push(statusCard('nerves'), statusCard('offkey'));
        act.texts.push({ to: 0, text: '串台塞牌 ×2', color: DEBUFF_COLOR });
      }
    }

    act.after = this.snapshot();
    return act;
  }

  private segDmg(actor: Unit, t: Unit, card: CardDef, counter: boolean, opts: ResolveOpts = {}): number {
    const buffMul = opts.doubleBuff ? 2 : 1;
    let d = card.dmg + (opts.flatBonus ?? 0) + (card.kind === 'atk' || card.kind === 'stance' ? actor.buff * buffMul : 0);

    // 架势反击附加格挡（打歌服 50%、铁壁军鼓 100%）
    if (counter && actor.side === 0) {
      const ratio = (this.relics.has('wall-matrix') ? 1 : 0) + (this.hasPower('outfit') ? 0.5 : 0);
      if (ratio > 0) d += Math.floor(actor.block * ratio);
    }

    const dist = actor.side === 0 ? t.dist : actor.dist;
    const distScale = actor.side === 0 && this.distDoubleThisTurn ? 2 : 1;
    if (!counter && dist === 'far') {
      if ((card.shape === 'melee' || card.shape === 'grab') && !(actor.side === 0 && this.relics.has('fold-rail'))) {
        d *= FAR_MELEE;
      }
      if (card.shape === 'ranged') {
        const bonus = (FAR_RANGED - 1) * distScale;
        d *= 1 + bonus;
      }
    }
    if (actor.side === 0 && this.relics.has('fold-rail') && (card.shape === 'ranged' || card.shape === 'dash')) {
      d *= 1.25;
    }

    // 失真音箱塔：每 20% 杂讯 +25% 伤害
    if (actor.side === 0 && this.relics.has('broken-tower') && this.noise >= 20) {
      d *= 1 + Math.floor(this.noise / 20) * 0.25;
    }
    // 全员登台徽章：主角本回合增伤
    if (actor.side === 0 && this.isHeroCard(card) && this.heroTurnDmgBonus > 0) {
      d *= 1 + this.heroTurnDmgBonus;
    }
    // 破音吉他：目标每种负面状态额外 ×1.25
    if (actor.side === 0 && this.relics.has('overdrive-judge')) {
      const kinds = countDebuffs(t.st);
      if (kinds > 0) d *= Math.pow(1.25, kinds);
    }

    if (actor.side === 1 && this.noise >= NOISE_DISTORTED) {
      d *= 1.15;
    }
    if (actor.side === 1 && actor.boss && this.bossGimmick === 'signal-core' && this.bossPhase2) {
      d *= 1.2;
    }
    if (opts.dmgMul && opts.dmgMul !== 1) d *= opts.dmgMul;
    if (actor.st.weak > 0) d *= WEAK_MUL;
    if (t.st.vuln > 0) d *= VULN_MUL;
    return Math.max(0, Math.floor(d));
  }

  private applyWords(actor: Unit, card: CardDef, targets: Unit[], act: Act, counter: boolean, parentActs: Act[]): void {
    const say = (u: Unit, text: string, color: string) => act.texts.push({ to: u.id, text, color });
    for (const w of card.words) {
      const n = card.amt[w] ?? 0;
      for (const t of targets) {
        if (!t.alive) continue;
        const e = actor.side === 0 ? t : actor;
        switch (w) {
          case '易伤': this.applyDebuff(actor, t, 'vuln', n, act, parentActs, false); break;
          case '虚弱': this.applyDebuff(actor, t, 'weak', n, act, parentActs, false); break;
          case '灼烧': this.applyDebuff(actor, t, 'burn', n, act, parentActs, false); break;
          case '混乱': this.applyDebuff(actor, t, 'confuse', 1, act, parentActs, false); break;
          case '沉默': this.applyDebuff(actor, t, 'silence', 1, act, parentActs, false); break;
          case '眩晕': this.applyDebuff(actor, t, 'stun', 1, act, parentActs, false); break;
          case '夺气': {
            const take = Math.min(t.qi, n);
            t.qi -= take;
            this.gainQi(actor, take, parentActs);
            if (take > 0) say(t, `夺气 ${take}`, BUFF_COLOR);
            break;
          }
          case '击退':
            if (!counter && e.dist !== 'far') {
              if (actor.side === 0) this.setFoeDist(e, 'far', parentActs, 0);
              else e.dist = 'far';
              act.moves.push({ id: e.id, dist: 'far' });
              say(t, '击退', '#ffffff');
            }
            break;
        }
      }
      // 作用在自己身上的词
      switch (w) {
        case '格挡': {
          const gained = this.gainBlock(actor, n, parentActs);
          say(actor, `格挡 +${gained}`, BLOCK_COLOR);
          break;
        }
        case '回复': {
          if (actor.side === 0) {
            const follow: Act[] = [];
            const { healed, overflow } = this.healPlayer(n, follow);
            if (healed > 0) say(actor, `+${healed}`, HEAL_COLOR);
            else if (overflow > 0) say(actor, `溢流 +${overflow}`, BUFF_COLOR);
            parentActs.push(...follow);
          } else {
            const h = Math.min(n, actor.maxHp - actor.hp);
            actor.hp += h;
            if (h) say(actor, `+${h}`, HEAL_COLOR);
          }
          break;
        }
        case '强化':
          actor.buff += n;
          say(actor, `强化 +${n}`, BUFF_COLOR);
          break;
        case '解控':
          if (actor.st.stun || actor.st.weak || actor.st.confuse || actor.st.silence) say(actor, '解控', '#ffffff');
          actor.st.stun = 0; actor.st.weak = 0; actor.st.confuse = 0; actor.st.silence = 0;
          break;
      }
    }
    if (actor.side === 0 && card.kind === 'stance') say(actor, '架势', '#c9b4ff');
  }

  private applyDebuff(
    actor: Unit,
    t: Unit,
    key: 'vuln' | 'weak' | 'burn' | 'confuse' | 'silence' | 'stun',
    n: number,
    act: Act,
    parentActs: Act[],
    isSpread: boolean,
  ): void {
    const say = (u: Unit, text: string, color: string) => act.texts.push({ to: u.id, text, color });
    let stunnedNow = false;
    switch (key) {
      case 'vuln': t.st.vuln += n; say(t, `易伤 ${n}`, DEBUFF_COLOR); break;
      case 'weak': t.st.weak += n; say(t, `虚弱 ${n}`, DEBUFF_COLOR); break;
      case 'burn': t.st.burn += n; say(t, `灼烧 ${n}`, BURN_COLOR); break;
      case 'confuse': t.st.confuse = Math.max(t.st.confuse, 1); say(t, '混乱', DEBUFF_COLOR); break;
      case 'silence':
        t.st.silence = 1; say(t, '沉默', DEBUFF_COLOR);
        if (t.side === 1 && t.intent && t.intent.slot >= 2) this.pickIntent(t);
        break;
      case 'stun':
        if (t.side === 1 && (t.boss || t.elite)) {
          t.st.unbal++;
          if (t.st.unbal >= UNBAL_STUN) {
            t.st.unbal = 0; t.st.stun = 1; stunnedNow = true; say(t, '眩晕', DEBUFF_COLOR);
          } else say(t, `失衡 ${t.st.unbal}/${UNBAL_STUN}`, DEBUFF_COLOR);
        } else {
          t.st.stun = 1; stunnedNow = true; say(t, '眩晕', DEBUFF_COLOR);
        }
        break;
    }

    if (actor.side !== 0 || t.side !== 1 || !t.alive) return;

    // 干扰荧光棒：精英/Boss 触发眩晕时额外失去 15% 最大体力
    if (stunnedNow && (t.boss || t.elite) && this.relics.has('jam-antenna')) {
      const cut = Math.max(1, Math.round(t.maxHp * 0.15));
      const lost = Math.min(t.hp, cut);
      t.hp -= lost;
      this.dealt += lost;
      if (t.hp <= 0) { t.alive = false; t.intent = null; }
      parentActs.push({
        kind: 'relic', actor: actor.id, slot: -1, targets: [t.id], primary: t.id,
        segs: [{ to: t.id, hp: lost, block: 0 }],
        texts: [{ to: t.id, text: `干扰 -${lost}`, color: '#ff85b3' }],
        after: this.snapshot(), moves: [], fxId: 'relic-jam', relicId: 'jam-antenna',
      });
      if (!t.alive) return;
    }

    // 失真变调夹：单体负面状态传染一半层数至其余敌人
    if (!isSpread && this.relics.has('echo-spread') && !act.card?.words.includes('群体')) {
      const others = this.foes().filter(f => f.id !== t.id);
      if (others.length) {
        const share = Math.max(1, Math.floor(n / 2));
        for (const o of others) this.applyDebuff(actor, o, key, share, act, parentActs, true);
        parentActs.push({
          kind: 'relic', actor: actor.id, slot: -1, targets: others.map(o => o.id), primary: t.id,
          segs: [], texts: [{ to: others[0].id, text: '失真传染', color: DEBUFF_COLOR }],
          after: this.snapshot(), moves: [], fxId: 'echo-spread', relicId: 'echo-spread',
        });
      }
    }

    // 午夜引爆烟花：每次上异常额外 +3 灼烧；眩晕或灼烧 ≥ 12 立刻全体引爆灼烧 ×2.5
    if (!isSpread && this.relics.has('burn-furnace')) {
      t.st.burn += 3;
      if ((stunnedNow || t.st.burn >= 12) && t.st.burn > 0) {
        const boom = Math.max(1, Math.round(t.st.burn * 2.5));
        t.st.burn = Math.floor(t.st.burn / 2);
        const foes = this.foes();
        const segs: Seg[] = [];
        for (const f of foes) {
          const lost = Math.min(f.hp, boom);
          f.hp -= lost;
          this.dealt += lost;
          segs.push({ to: f.id, hp: lost, block: 0 });
          if (f.hp <= 0) { f.alive = false; f.intent = null; }
        }
        parentActs.push({
          kind: 'relic', actor: actor.id, slot: -1, targets: foes.map(f => f.id), primary: t.id,
          segs, texts: [{ to: t.id, text: `烟花引爆 -${boom}`, color: BURN_COLOR }],
          after: this.snapshot(), moves: [], fxId: 'burn-furnace', relicId: 'burn-furnace',
        });
      }
    }
  }

  /* ---------- 回合 ---------- */

  endTurn(): Act[] {
    if (this.phase !== 'player') return [];
    this.phase = 'busy';
    const p = this.player;
    const acts: Act[] = [];

    // 怯场：回合结束仍在手中时失去 3 体力
    for (const c of this.hand) {
      if (c.genericId === 'nerves' && p.alive) {
        const lost = Math.min(p.hp, 3);
        p.hp -= lost;
        if (p.hp <= 0) p.alive = false;
        acts.push({
          kind: 'status', actor: p.id, card: c, slot: -1, targets: [p.id], primary: p.id,
          segs: [{ to: p.id, hp: lost, block: 0 }],
          texts: [{ to: p.id, text: '怯场 -3', color: DEBUFF_COLOR }],
          after: this.snapshot(), moves: [], fxId: 'nerves',
        });
      }
    }

    // 铁壁蔷薇徽章：回合结束仍有格挡则下回合 +1 费
    this.carryBlockEnergy = this.relics.has('iron-outfit') && p.block > 0;

    // 弃手牌（临时牌移除，临时 0 费复原）
    for (const c of this.hand) if (!c.temp) this.discard.push({ ...c, tempCost0: false });
    this.hand = [];
    p.st.vuln = Math.max(0, p.st.vuln - 1);
    p.st.weak = Math.max(0, p.st.weak - 1);
    p.st.silence = 0;

    if (!p.alive) {
      this.checkEnd();
      return acts;
    }

    // 敌人回合开始：格挡清空，灼烧结算
    for (const e of this.foes()) {
      e.block = 0;
      if (e.st.burn > 0) acts.push(this.burnTick(e));
    }

    const wallKeep = this.relics.has('wall-matrix');
    const counterCounts = new Map<CardDef, number>();

    for (const e of this.foes()) {
      if (!p.alive) break;
      if (!e.alive) continue;
      if (e.st.stun > 0) {
        e.st.stun = 0;
        if (this.relics.has('echo-spread')) {
          this.nextTurnExtraEnergy += 1;
          this.nextTurnExtraDraw += 1;
        }
        acts.push({
          kind: 'stun', actor: e.id, slot: -1, targets: [e.id], primary: e.id,
          segs: [], texts: [{ to: e.id, text: '眩晕中', color: DEBUFF_COLOR }],
          after: this.snapshot(), moves: [], fxId: 'status-stun',
        });
        continue;
      }
      const card = e.intent;
      if (!card) continue;

      // 架势：敌人每次出手攻击，先触发反击
      if (card.dmg > 0) {
        for (const s of p.stances) {
          const used = counterCounts.get(s) ?? 0;
          if (used >= MAX_COUNTER_PER_TURN) continue;
          counterCounts.set(s, used + 1);
          (s as CardDef & { fired?: boolean }).fired = true;
          acts.push(this.resolve(p, counterPart(s), e.id, 'counter', true, wallKeep ? { fxId: 'wall-matrix', relicId: 'wall-matrix' } : { fxId: 'stance-counter' }, acts));
          if (!e.alive) break;
        }
        if (!e.alive) { this.checkEnd(); continue; }
      }

      const intentOpts: ResolveOpts = card.genericId === 'foe-jam'
        ? { fxId: 'boss-jam', fxPower: 1 }
        : card.genericId === 'foe-jam-heavy'
          ? { fxId: 'boss-jam', fxPower: 2 }
          : card.genericId === 'boss-charge'
            ? { fxId: 'boss-charge', fxPower: 2 }
            : {};
      const a = this.resolve(e, card, 0, 'intent', false, intentOpts, acts);
      if (card.slot === 5) e.qi = 0;
      e.lastIntent = card.base;
      acts.push(a);

      // 远程型：放完远程拉开
      if (card.shape === 'ranged' && e.dist === 'near' && prefersFar(e)) {
        e.dist = 'far';
        acts.push({ kind: 'retreat', actor: e.id, slot: -1, targets: [], primary: e.id, segs: [], texts: [], after: this.snapshot(), moves: [{ id: e.id, dist: 'far' }] });
      }
      // 2F Boss「声场接力」：每 2 回合切换远近站位并获得护盾
      if (e.boss && e.alive && this.bossGimmick === 'distance-relay' && this.turn % 2 === 0) {
        e.dist = e.dist === 'near' ? 'far' : 'near';
        e.block += 6;
        acts.push({
          kind: 'retreat', actor: e.id, slot: -1, targets: [e.id], primary: e.id,
          segs: [], texts: [{ to: e.id, text: '声场切换', color: BLOCK_COLOR }],
          after: this.snapshot(), moves: [{ id: e.id, dist: e.dist }], fxId: 'boss-relay',
        });
      }
      if (e.st.silence > 0) e.st.silence = 0;
      if (p.hp <= 0) break;
    }

    // 4F Boss「双人压阵」：双首领同场存活时互相共鸣强化 + 护盾
    if (this.bossGimmick === 'band-duet' && p.alive) {
      const livingBosses = this.foes().filter(f => f.boss);
      if (livingBosses.length >= 2) {
        for (const b of livingBosses) { b.buff += 1; b.block += 6; }
        acts.push({
          kind: 'relic', actor: livingBosses[0].id, slot: -1, targets: livingBosses.map(b => b.id), primary: livingBosses[0].id,
          segs: [], texts: livingBosses.map(b => ({ to: b.id, text: '合演共鸣', color: BUFF_COLOR })),
          after: this.snapshot(), moves: [], fxId: 'boss-duet',
        });
      }
    }

    // 5F Boss「黎明信号源」：灼烧/反击压入半血后触发二阶段
    this.checkBossPhase2(acts);

    // 敌人回合结束：敌方回合类状态 -1；未触发的架势转格挡；铁壁军鼓保留架势
    for (const e of this.foes()) { e.st.vuln = Math.max(0, e.st.vuln - 1); e.st.weak = Math.max(0, e.st.weak - 1); }
    for (const s of p.stances) if (!(s as CardDef & { fired?: boolean }).fired) p.pendingBlock += Math.floor(s.dmg * s.hits / 2);
    for (const s of p.stances) delete (s as CardDef & { fired?: boolean }).fired;
    if (!wallKeep) p.stances = [];

    this.checkEnd();
    if (this.phase === 'busy') {
      for (const e of this.foes()) this.pickIntent(e);
      this.startTurn(acts);
    }
    if (acts.length) acts[acts.length - 1].after = this.snapshot();
    return acts;
  }

  private burnTick(u: Unit): Act {
    const lost = Math.min(u.hp, u.st.burn);
    u.hp -= lost;
    u.st.burn = Math.max(0, u.st.burn - 1);
    if (u.hp <= 0) { u.alive = false; u.intent = null; }
    return { kind: 'burn', actor: u.id, slot: -1, targets: [u.id], primary: u.id, segs: [{ to: u.id, hp: lost, block: 0 }], texts: [{ to: u.id, text: '灼烧', color: BURN_COLOR }], after: this.snapshot(), moves: [], fxId: 'status-burn' };
  }

  private startTurn(acts: Act[]): void {
    const p = this.player;
    this.turn++;

    // 重置本回合标记
    this.attackPlayedThisTurn = false;
    this.wirelessUsedThisTurn = false;
    this.relayUsedThisTurn = false;
    this.encoreUsedThisTurn = false;
    this.brokenTowerUsedThisTurn = false;
    this.harmonyUsedThisTurn = false;
    this.spotUsedThisTurn = false;
    this.noiseQiUsedThisTurn = false;
    this.shieldSonicThisTurn = 0;
    this.bloodEncoreThisTurn = 0;
    this.sessionThisTurn = 0;
    this.assistChainThisTurn = 0;
    this.nextMeleeBonus = 0;
    this.nextRangedBonus = 0;
    this.nextHeroBonus = 0;
    this.sessionExtraHits = 0;
    this.goldMicFreeAtk = false;
    this.goldMicDoubleHits = false;
    this.chorusEchoMul = 0;
    this.distDoubleThisTurn = false;
    this.heroTurnDmgBonus = 0;

    // 格挡保留（共振护盾音箱 70% / 打歌服+ 70% / 打歌服 50%）
    let retainRatio = 0;
    if (this.relics.has('shield-speaker')) retainRatio = Math.max(retainRatio, 0.7);
    if (this.hasPower('outfit')) retainRatio = Math.max(retainRatio, this.powerPlus('outfit') ? 0.7 : 0.5);
    p.block = Math.floor(p.block * retainRatio) + p.pendingBlock;
    p.pendingBlock = 0;

    if (p.st.burn > 0) acts.push(this.burnTick(p));

    // 能力牌：每回合开始结算
    for (const pw of p.powers) {
      if (pw.left <= 0) continue;
      pw.left--;
      if (pw.card.genericId === 'spot') {
        const foes = this.foes();
        if (foes.length) {
          for (const f of foes) f.st.vuln += 1;
          const pick = foes[Math.floor(this.rng() * foes.length)];
          pick.st.burn += pw.card.plus ? 6 : 4;
          acts.push({
            kind: 'card', actor: p.id, card: pw.card, slot: -1, targets: foes.map(f => f.id), primary: pick.id,
            segs: [], texts: [{ to: pick.id, text: '舞台追光', color: BUFF_COLOR }], after: this.snapshot(), moves: [],
            fxId: 'card-spot', fxPower: 2,
          });
        }
        continue;
      }
      const self = selfPart(pw.card);
      const pwOpts: ResolveOpts = pw.card.genericId === 'outfit'
        ? { fxId: 'card-outfit', fxPower: 2 }
        : pw.card.genericId === 'drill'
          ? { fxId: 'card-drill', fxPower: 2 }
          : {};
      if (self.words.length) acts.push(this.resolve(p, self, 0, 'card', false, pwOpts, acts));
    }
    p.powers = p.powers.filter(pw => pw.left > 0);

    let baseEnergy = ENERGY;
    if (this.relics.has('harmony-box') && this.bandCount >= 3) baseEnergy += 1;
    if (this.carryBlockEnergy) {
      baseEnergy += 1;
      this.carryBlockEnergy = false;
      acts.push({
        kind: 'relic', actor: p.id, slot: -1, targets: [p.id], primary: p.id,
        segs: [], texts: [{ to: p.id, text: '铁壁蔷薇 +1费', color: BLOCK_COLOR }],
        after: this.snapshot(), moves: [], fxId: 'relic-boost', fxPower: 1, relicId: 'iron-outfit',
      });
    }
    baseEnergy += this.nextTurnExtraEnergy;
    this.nextTurnExtraEnergy = 0;

    this.energy = Math.max(0, baseEnergy - (p.st.stun > 0 ? 1 : 0));
    if (p.st.stun > 0) p.st.stun = 0;

    const drawN = DRAW + this.nextTurnExtraDraw;
    this.nextTurnExtraDraw = 0;
    this.drawCards(drawN, acts);

    this.offerUlt();
    this.checkEnd();
    if (this.phase === 'busy') this.phase = 'player';
  }

  private drawCards(n: number, acts: Act[], chainDepth = 0): void {
    for (let i = 0; i < n; i++) {
      if (this.hand.length >= HAND_MAX) return;
      if (!this.draw.length) {
        if (!this.discard.length) return;
        this.draw = shuffle(this.discard, this.rng);
        this.discard = [];
      }
      const drawn = this.draw.pop()!;
      // 雪花解码合成器：抽到怯场/走音立刻销毁，轰击随机敌人 14 破防伤害并补抽 1 张
      if (
        drawn.rarity === 'status'
        && this.relics.has('static-radio')
        && chainDepth < MAX_STATIC_DRAW_CHAIN
      ) {
        this.exhaust.push(drawn);
        const foes = this.foes();
        if (foes.length) {
          const t = foes[Math.floor(this.rng() * foes.length)];
          const lost = Math.min(t.hp, 14);
          t.hp -= lost;
          this.dealt += lost;
          if (t.hp <= 0) { t.alive = false; t.intent = null; }
          acts.push({
            kind: 'relic', actor: this.player.id, slot: -1, targets: [t.id], primary: t.id,
            segs: [{ to: t.id, hp: lost, block: 0 }],
            texts: [{ to: t.id, text: '雪花解码 -14', color: BUFF_COLOR }],
            after: this.snapshot(), moves: [], fxId: 'static-radio', relicId: 'static-radio',
          });
        }
        this.drawCards(1, acts, chainDepth + 1);
        continue;
      }
      this.hand.push(drawn);
    }
  }

  private checkEnd(): void {
    if (!this.player.alive || this.player.hp <= 0) { this.player.alive = false; this.phase = 'lost'; return; }
    if (!this.foes().length) this.phase = 'won';
  }

  /** 选下一回合的意图：优先 Boss 专属机制节拍，其次气满放 L；沉默只能 J / K；尽量不连着两次同一招。 */
  pickIntent(e: Unit): void {
    if (!e.alive) { e.intent = null; return; }
    const nextTurn = this.turn + 1;
    const scale = e.dmgMul ?? 1;
    if (e.boss && !e.st.silence) {
      if (this.bossGimmick === 'beat-charge' && nextTurn % 3 === 0) {
        e.intent = {
          base: `boss-charge:${e.charId}`, charId: e.charId, slot: -1, name: '节拍爆冲', kind: 'atk', shape: 'melee',
          cost: 0, qi: 0, dmg: Math.max(12, Math.round(16 * scale)), hits: 1, words: ['易伤'], amt: { 易伤: 2 }, tier: 0, genericId: 'boss-charge',
        };
        return;
      }
      if (this.bossGimmick === 'static-jam' && nextTurn % 2 === 0) {
        e.intent = {
          base: `foe-jam-heavy:${e.charId}`, charId: e.charId, slot: -1, name: '频段串台', kind: 'skill', shape: 'ranged',
          cost: 0, qi: 0, dmg: Math.max(5, Math.round(7 * scale)), hits: 1, words: ['格挡'], amt: { 格挡: 12 }, tier: 0, genericId: 'foe-jam-heavy',
        };
        return;
      }
    }
    const ult = e.deck.find(c => c.slot === 5);
    if (ult && e.qiMax > 0 && e.qi >= e.qiMax && !e.st.silence) { e.intent = ult; return; }
    const pool = e.deck.filter(c => c.slot !== 5 && (!e.st.silence || c.slot <= 1 || c.slot === -1));
    const weight = (c: CardDef) => (c.base === e.lastIntent ? .35 : 1) * (c.slot === 0 ? 3 : c.slot === 1 ? 2 : c.slot === -1 ? 1 : 1.4);
    let r = this.rng() * pool.reduce((s, c) => s + weight(c), 0);
    for (const c of pool) { if ((r -= weight(c)) <= 0) { e.intent = c; return; } }
    e.intent = pool[0] ?? null;
  }

  /** 意图预览：对我方当前状态，每段多少、几段。 */
  preview(e: Unit): { dmg: number; hits: number } {
    const c = e.intent;
    if (!c || c.dmg <= 0) return { dmg: 0, hits: 0 };
    const dist = (c.shape === 'melee' || c.shape === 'grab' || c.shape === 'dash') ? 'near' : e.dist;
    const was = e.dist; e.dist = dist;
    const d = this.segDmg(e, this.player, c, false);
    e.dist = was;
    return { dmg: d, hits: c.hits };
  }

  /** 战斗结束时带回局里的体力与最大体力（支持溢流唱片局内涨上限）。 */
  get playerHp(): number { return Math.max(0, this.player.hp); }
  get playerMaxHp(): number { return this.player.maxHp; }
}

function countDebuffs(st: St): number {
  let n = 0;
  if (st.vuln > 0) n++;
  if (st.weak > 0) n++;
  if (st.burn > 0) n++;
  if (st.confuse > 0) n++;
  if (st.silence > 0) n++;
  if (st.stun > 0 || st.unbal > 0) n++;
  return n;
}

const SELF_WORDS = new Set<Word>(['格挡', '回复', '强化', '解控']);
function selfPart(c: CardDef): CardDef {
  return { ...c, dmg: 0, hits: 0, words: c.words.filter(w => SELF_WORDS.has(w)) };
}
function powerCastPart(c: CardDef): CardDef {
  return { ...c, kind: 'skill', words: c.words.filter(w => w !== '持续') };
}
function counterPart(c: CardDef): CardDef {
  return { ...c, kind: 'atk', words: c.words.filter(w => !SELF_WORDS.has(w) && w !== '反击') };
}

export function needsTarget(c: CardDef): boolean {
  if (c.genericId === 'step' || c.genericId === 'back') return true;
  return (c.dmg > 0 || hasTargetWord(c) || c.shape === 'dash') && !c.words.includes('群体') && c.kind !== 'stance' && c.kind !== 'power';
}
function hasTargetWord(c: CardDef): boolean {
  return c.words.some(w => w === '易伤' || w === '虚弱' || w === '灼烧' || w === '混乱' || w === '沉默' || w === '眩晕' || w === '夺气' || w === '击退') && c.kind !== 'stance' && c.kind !== 'power';
}
function prefersFar(e: Unit): boolean {
  const r = e.deck.filter(c => c.shape === 'ranged').length;
  return r * 2 >= e.deck.length;
}

/** 角色敌人的牌：她自己的 J..L 换算后乘敌方与层数倍率；精英/Boss 附带杂讯塞牌意图。 */
export function foeDeck(c: CharacterData, boss?: boolean, elite?: boolean, dmgMul = 1): CardDef[] {
  const mul = ENEMY_DMG_MUL * dmgMul * (boss ? BOSS_DMG_MUL : elite ? 1.08 : 1);
  const cards: CardDef[] = [0, 1, 2, 3, 4, 5].map(i => {
    const d = skillCard(c, i);
    const m = i === 5 ? mul * ENEMY_ULT_MUL : mul;
    if (d.kind === 'stance') return { ...d, kind: 'skill' as const, shape: 'none' as const, dmg: 0, hits: 0, words: ['格挡' as Word], amt: { 格挡: Math.max(4, Math.round(d.dmg * d.hits * mul)) } };
    return { ...d, dmg: d.dmg > 0 ? Math.max(1, Math.round(d.dmg * m)) : 0 };
  });
  if (boss || elite) {
    cards.push({
      base: `foe-jam:${c.id}`, charId: c.id, slot: -1, name: '电波干扰', kind: 'skill', shape: 'ranged',
      cost: 0, qi: 0, dmg: Math.max(2, Math.round((boss ? 5 : 3) * dmgMul)), hits: 1, words: [], amt: {}, tier: 0, genericId: 'foe-jam',
    });
  }
  return cards;
}

function mobDeck(kind: MobKind, dmgMul = 1): CardDef[] {
  return MOBS[kind].cards.map((c, i) => {
    const word = 'word' in c ? c.word as Word : undefined;
    const words: Word[] = [];
    if (word) words.push(word);
    if (c.hits > 1) words.push('多段');
    const amt: CardDef['amt'] = {};
    if (word === '格挡') amt.格挡 = Math.round(MOB_BLOCK * dmgMul);
    else if (word && word in WORD_AMT) amt[word] = WORD_AMT[word as keyof typeof WORD_AMT];
    const dmg = c.dmg > 0 ? Math.max(1, Math.round(c.dmg * dmgMul)) : 0;
    return { base: `mob:${kind}:${i}`, charId: 'mob:' + kind, slot: -1, name: c.name, kind: c.dmg > 0 ? 'atk' : 'skill', shape: c.shape as CardDef['shape'], cost: 0, qi: 0, dmg, hits: c.hits, words, amt, tier: 0 } as CardDef;
  });
}

export function shuffle<T>(a: T[], rng: () => number): T[] {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}
