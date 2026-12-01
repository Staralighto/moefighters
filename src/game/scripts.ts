import type { Skill, StatusApply } from '../data/types.ts';
import { isInvulnerable, type Attack, type Fighter } from './fighter.ts';
import type { FightGame } from './game.ts';
import { FLOOR, X_MAX, X_MIN, clamp } from './constants.ts';
import { VOW_BEATS, vowBeatTime } from '../render/clips.ts';
import { applyMelee, hit, retainEscape, withFinale } from './combat.ts';

/** 和灯在一起的话: the last beat throws them. The pin itself is the same shape as stepHold. */
const VOW_LAUNCH = 700;

export interface MoveScript {
  /** Per attack-clock tick. Return true when this script owns the move for the frame. */
  update?: (g: FightGame, f: Fighter, a: Attack, dt: number) => boolean | void;
  /** Projectile tick. Return true when motion and hits were handled here. */
  shot?: (g: FightGame, p: import('./game.ts').Projectile, dt: number) => boolean;
  /** Clean-hit pose. Return 'still' to pin, true when the pose was applied. dir is the knockback sign. */
  hit?: (g: FightGame, attacker: Fighter, defender: Fighter, source: Attack | { hit: Set<number> }, dir: number) => boolean | 'still';
  /** Resolved contact, including the actual guard result before any guard break. */
  contact?: (g: FightGame, attacker: Fighter, defender: Fighter, skill: Skill, guard?: 'block' | 'parry') => void;
  /** The root from this move was broken by another hit. */
  rootBroken?: (g: FightGame, defender: Fighter) => void;
  /** Resolve the status list at the clean-hit gate. */
  hitStatus?: (g: FightGame, defender: Fighter, list: StatusApply[], attacker?: Fighter) => StatusApply[];
  /** On the cast, before the attack clock starts. */
  cast?: (g: FightGame, f: Fighter) => void;
  /** This hit places the body itself, so the kernel does not add knockback. */
  noKnock?: boolean;
  /** The cast freezes the match until the move ends. */
  timeStop?: boolean;
  /** Only one live projectile of this move. */
  oneShot?: boolean;
  /** Shot count for a cast that scales with state (悲鸣). */
  burst?: (f: Fighter) => number;
  /** Stay committed until the move ends (推落、信用). */
  commit?: boolean;
  /** While this pose is up, hits do not drop it (全力碰撞). Full damage and knockback. Grabs and supers still do. */
  poise?: boolean;
  /** Damage multiplier of brace supplied by the current pose, when that pose grants it. */
  brace?: (a: Attack) => number | undefined;
  /** Once the payload is away, the pose is done (剪、火的故事). */
  freeWhenEmitted?: boolean;
  /** 脱手技: once the move is settled (see effectSettled), a human's walk input also drops the recovery (情人节收不完). */
  walkCancel?: boolean;
  /** Seconds before the end that a released hold counts as finished. */
  settle?: number;
  /** From this shot on, the key has to stay down. */
  holdFrom?: number;
  /** Snap the clock this many seconds before the end when the key is up. */
  release?: number;
  /** The last shot of a volley ends the pose immediately. */
  freeOnLast?: boolean;
  /** This projectile volley is not the generic rain. */
  skipVolley?: boolean;
  /** This counted move is not the generic swing loop. */
  skipCount?: boolean;
  /** No generic melee stamp on the active frame. */
  noMelee?: boolean;
  /** Dash travel is the script's, not the stock line. */
  customDash?: boolean;
  /** While this returns true the dasher passes through enemy bodies (team / challenge body separation skips her),
   *  so a crowd cannot pin a run that only ends on distance travelled. */
  passThrough?: (a: Attack) => boolean;
  /** While `attack.mode` is one of these, the script places `attack.hold`. 跟班 must not walk that body off the spot. */
  placesHold?: readonly number[];
  /** 心跳计: while this move runs the heart never bursts on its own — the move spends it (人体感应雷达、想象吧). */
  holdsHeart?: boolean;
  /** One mid-dash facing change. */
  flip?: boolean;
  /** The cast draws its own entrance, so the stock super square stays off (狼王来了). */
  noSuperFx?: boolean;
  /** Spaced ghost stamps instead of the stock dash smear. */
  sparseGhost?: boolean;
  /** Off-screen centre still counts as on stage. */
  wide?: boolean;
  /** Trail length. `speed` stretches with the juggle ball. */
  trail?: number | 'speed';
  /** Body effect kept on the fighter for the whole pose (strum / spin). */
  guitar?: string;
  /** The body is not drawn during the warp. */
  hidden?: boolean;
  /** The body is not drawn while this holds (康乃馨盛开之日: she is inside the coffin). */
  hideWhile?: (a: Attack) => boolean;
  /** 好痛……♡: a melee hit that finds her still in the act. The kernel drops the hit and hands it
   *  here; shots, grabs and supers never reach it. `a` is her own attack. */
  /** Return false to let the hit land. Anything else eats it and the script takes the swing. */
  counter?: (g: FightGame, f: Fighter, attacker: Fighter, a: Attack) => void | false;
  /** 手刀架挡: a shot that meets the same act is knocked away instead of landing (no counter for it). */
  parryShot?: (g: FightGame, f: Fighter, attacker: Fighter, a: Attack) => void;
  /** Outbound half passes through bodies, then the shot turns around. */
  boomerang?: boolean;
  /** Vertical overlap against the chest. Unset keeps the stock 72. */
  hitY?: number;
  /** Horn the moment the shot is born. */
  whistle?: boolean;
  /** How spawnShot places the body. */
  spawn?: 'milk' | 'bag' | 'well' | 'zone' | 'juggle';
  /** Homing before the step. */
  home?: 'flat' | 'seek';
  /** Counted string uses the skill's own count (剪). */
  ownCount?: boolean;
  /** Effect stamped on each tick of that string. */
  mark?: string;
  /** The zone swells while it overlaps a body (九字真言). */
  swell?: boolean;
  /** Overlap is the seal, not a one-shot touch. */
  seal?: boolean;
  /** A finished pose leaves the echo. */
  echo?: boolean;
  /** Counted melee stamps no swing graphic (墨缇丝、吉他激奏's sibling). */
  noStamp?: boolean;
  /** Each swing of a counted melee leaves a ghost. */
  ghostSwing?: boolean;
  /** Vertical offsets for the generic volley, indexed by shot. */
  noteOff?: number[];
  /** Extra cooldown pasted on after the opening swing. */
  cd?: { tap: number; max: number; waves: number };
  /** Replace the generic multi-shot spawn. */
  volley?: (g: FightGame, f: Fighter, a: Attack) => void;
  /** One swing of a counted melee. `s` is the skill as the frame began. */
  swing?: (g: FightGame, f: Fighter, a: Attack, s: Skill) => void;
  /** The active frame, instead of melee or a plain shot. */
  emit?: (g: FightGame, f: Fighter, a: Attack) => void;
  /** Burst graphic for a generic melee active frame. */
  flash?: (g: FightGame, f: Fighter, a: Attack) => void;
  /** Per-cast copy of the skill (甜甜圈). */
  variant?: (g: FightGame, s: Skill) => Skill;
  /** Pinball off the stage walls after the step (抛球杂耍). */
  bounce?: boolean;
  /** After integration. Return true to skip landing and touch. */
  after?: (g: FightGame, p: import('./game.ts').Projectile, dt: number) => boolean;
  /** Graphic when the shot meets the floor (stick / drop). */
  landFx?: string;
  /** Extra graphic when this shot connects. */
  pulse?: (g: FightGame, p: import('./game.ts').Projectile, target: Fighter) => void;
  /** Rolled once when the shot is born. 0 leaves the art as drawn (幻海). */
  hue?: (g: FightGame) => number;
}

export { SLOT_TINTS } from './fighter.ts';

/** Called at the end of every successful cast (FightGame.attack), with the slot and the skill it resolved to.
 *  A character module pushes one here when a move of hers has to see someone else start a move (不用说我也懂). */
export const CAST_WATCHERS: ((g: FightGame, f: Fighter, slot: number, skill: Skill) => void)[] = [];
/** Called once per fighter per step, right after its mods tick. A character module pushes one here to run a
 *  mod of hers that has to act over time (a scratch, a fuse). The mod's own fields carry the clock, so a lockstep
 *  dump resumes it exactly — no closures on the mod. */
export const STEP_WATCHERS: ((g: FightGame, f: Fighter, dt: number) => void)[] = [];
export const KNOCKDOWN_WATCHERS: ((g: FightGame, attacker: Fighter, defender: Fighter) => void)[] = [];

/**
 * Keyed by fx, which stays the render key. Rules live here once src/game stops branching on the name.
 * ponytail: the registry is a plain record. A second lookup table would only exist to hide this one.
 */
export const SCRIPTS: Record<string, MoveScript> = {
  fries: {
    flash(g, f) {
      // Must sit on the FRIES_H hand of scripts/hina-sheet.ts at a 181 px body; move both together.
      g.effect('fries', f.x + f.facing * 55, f.y - 136, '#ffe14a', .6, { dir: f.facing });
    },
  },
  // The shared swing ring puts the third chop behind the body. These three stay in front.
  lulu: {
    swing(g, f, a, s) {
      const prev = a.skill;
      a.skill = withFinale(s, a.shots >= (s.count ?? 1) - 1);
      applyMelee(g, f, a);
      a.skill = prev;
      const x = 110 + a.shots * 40;
      const y = a.shots === 1 ? -110 : -78;
      g.effect('slash', f.x + f.facing * x, f.y + y, f.data.color, .18, { dir: f.facing, radius: 48 });
    },
  },
  vow: {
    update(g, f, a, dt) {
      const s = a.skill;
      a.emitted = true;
      if (a.hold < 0 && a.t >= s.start && a.t < s.start + .45) {
        f.x += f.facing * (s.speed ?? 500) * dt;
        if (Math.floor(a.t * 16) !== Math.floor((a.t - dt) * 16)) {
          g.effect('ghost', f.x - f.facing * 24, f.y, f.data.color, .3, { fighter: f.id, alpha: .35 });
        }
        for (const o of g.opponents(f)) {
          if (o.hp <= 0 || isInvulnerable(o)) continue;
          const front = (o.x - f.x) * f.facing >= -20;
          if (Math.abs(o.x - f.x) < s.range && front && Math.abs(o.y - f.y) < 112) {
            a.hold = o.id;
            a.tossAt = a.t;
            g.hitstop = Math.max(g.hitstop, .09);
            g.effect('grab', o.x, o.y - 80, f.data.color, .3, { radius: 55 });
            const line = f.hp < f.data.hp * .3 ? '反正我就是做不到像祥子那样好啊！' : '我发誓，和灯在一起的话，一辈子也可以。';
            g.text(line, o.x, o.y - 235, '#a9d3f5', 1.1, 15);
            o.stun = Math.max(o.stun, .35);
            o.vx = 0;
            o.vy = 0;
            o.knocked = 0;
            o.attack = null;
            retainEscape(o, !!s.super);
            break;
          }
        }
      }
      if (a.hold < 0 && a.tossAt === 0 && a.t >= s.start + .45) a.t = s.duration;
      if (a.hold >= 0) {
        const o = g.fighters.find(p => p.id === a.hold);
        if (!o || o.hp <= 0) {
          a.t = s.duration;
        } else {
          o.x = f.x + f.facing * 58;
          o.y = FLOOR;
          o.vx = 0;
          o.vy = 0;
          o.knocked = 0;
          o.stun = Math.max(o.stun, .3);
          o.facing = (-f.facing) as 1 | -1;
          if (a.shots < VOW_BEATS && a.t >= a.tossAt + vowBeatTime(a.shots)) {
            a.hit = new Set();
            hit(g, f, o, withFinale(s, a.shots >= VOW_BEATS - 1), a);
            g.effect('drum-wave', o.x, o.y - 90, '#f4ecff', .32, { radius: 22 + a.shots * 9 });
            g.text(String(120 + a.shots * 30), f.x, f.y - 255, f.data.color, .45, 14 + a.shots * 2);
            a.shots++;
            if (a.shots >= VOW_BEATS) {
              const dir = Math.sign(o.x - f.x) || f.facing;
              o.vx = dir * VOW_LAUNCH;
              o.vy = -520;
              o.knocked = .9;
              o.downTime = 0;
              o.stun = Math.max(o.stun, .5);
              g.flash = .2;
              a.hold = -1;
              a.t = Math.max(a.t, s.duration - .35);
            }
          }
        }
      }
      return true;
    },
  },
  // 扣一点 / 小摩卡要上了: pin the body to the ankles and let the kernel fly and hit it.
  'moca-die': {
    hitY: 96,
    trail: 4,
    shot(_g, p) {
      p.y = FLOOR - 18;
      return false;
    },
  },
  'moca-dusk': {
    hitY: 96,
    trail: 0,
    shot(_g, p) {
      p.y = FLOOR - 28;
      return false;
    },
  },
};
