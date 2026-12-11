import type { Attack, Fighter } from '../game/fighter.ts';
import { attackPhase, stateFor } from '../game/animState.ts';
import { YOKAN_OX } from './miyakoSheet.ts';
import { RIB_OX, SKEWER_OX, STEAK_OX } from './ritsuSheet.ts';
import { RINKO_BLOOM, RINKO_TOSS } from '../game/rinkoPath.ts';
import { RIMI_FLAT, RIMI_ROLL, rimiRow } from '../game/rimiPath.ts';

/** Square cell. Img2img replacements must keep this size and the grids below.
 *  Common is 8×3 so the sheet is 2048×768 (8:3), under the 3:1 upload limit.
 *  Do not downscale a 2048×768 export to 1024×384; the game samples this cell. */
export const CELL = 256;
export const COMMON_COLS = 8;
export const COMMON_ROWS = 3;
export const SPECIAL_COLS = 4;
export const SPECIAL_ROWS = 3;

export const PHASES = ['windup', 'active', 'recover'] as const;
export const SPECIAL_KEYS = ['U', 'I', 'O', 'L'] as const;

const PHASE_COL: Record<(typeof PHASES)[number], number> = { windup: 0, active: 1, recover: 2 };

/** Row 0 is the walk. Row 1 finishes locomotion and the grounded normals. Row 2 is ko plus air normals. */
export const COMMON_LABELS: string[][] = [
  ['idle', 'run0', 'run1', 'run2', 'run3', 'jump', 'block', 'dodge'],
  ['hurt', 'down', 'light-windup', 'light-active', 'light-recover', 'heavy-windup', 'heavy-active', 'heavy-recover'],
  ['ko', 'airLight-windup', 'airLight-active', 'airLight-recover', 'airHeavy-windup', 'airHeavy-active', 'airHeavy-recover', ''],
];

const LOCO: Record<string, { c: number; r: number }> = {
  idle: { c: 0, r: 0 },
  run0: { c: 1, r: 0 },
  run1: { c: 2, r: 0 },
  run2: { c: 3, r: 0 },
  run3: { c: 4, r: 0 },
  jump: { c: 5, r: 0 },
  block: { c: 6, r: 0 },
  dodge: { c: 7, r: 0 },
  hurt: { c: 0, r: 1 },
  down: { c: 1, r: 1 },
  ko: { c: 0, r: 2 },
};

const RUN_FRAMES = ['run0', 'run1', 'run2', 'run3'] as const;

const NORMAL: Record<'light' | 'heavy' | 'airLight' | 'airHeavy', { c: number; r: number }> = {
  light: { c: 2, r: 1 },
  heavy: { c: 5, r: 1 },
  airLight: { c: 1, r: 2 },
  airHeavy: { c: 4, r: 2 },
};

export interface Clip {
  sheet: 'common' | 'special' | 'frenzy' | 'world';
  col: number;
  row: number;
  sx: number;
  sy: number;
  /** Cell-space body offset baked into the art. SpriteView translates it back out. */
  ox?: number;
  /** Playback scale about the foot line. The art was pre-shrunk so the prop fits the cell. */
  scale?: number;
}

function at(sheet: Clip['sheet'], col: number, row: number): Clip {
  return { sheet, col, row, sx: col * CELL, sy: row * CELL };
}

function loco(key: keyof typeof LOCO): Clip {
  const { c, r } = LOCO[key];
  return at('common', c, r);
}

/** 天台是我的: seconds into the move when she drops from the mark, and how long the stomp cell holds
 *  after the landing. Shared by the script (combat.ts) and the cell pick above. */
export const ROOFTOP_DIVE = .4;
/** 好痛……♡: once the trap springs, the strike cell holds this long before the settle. */
export const FEIGN_STRIKE = .24;
/** 好痛……♡: from the spring to the end of the move — the strike plus the settle. */
export const FEIGN_TAIL = .55;
/** 康乃馨盛开之日: one ring's clock. It closes for `shrink` seconds from `r0` to `rmin`, then bursts
 *  back out to `rmax` in `burst`; the front hits once on its way. */
export interface RingSpec { shrink: number; burst: number; r0: number; rmin: number; rmax: number }
/** Seven small rings land on the foe one after another: light, and they never interrupt. */
export const RING_SMALL: RingSpec = { shrink: .5, burst: .08, r0: 120, rmin: 8, rmax: 80 };
/** The last ring is the big one: dodge it or eat the real damage. */
export const RING_BIG: RingSpec = { shrink: .85, burst: .12, r0: 270, rmin: 16, rmax: 250 };
export const RING_SMALLS = 7;
/** Attack-clock time of the first small ring, and the gap to each next ring (the big one included). */
export const RING_FIRST = .15;
export const RING_GAP = .26;
export const COFFIN_OUT = .5;
/** She tips back into the coffin this long after the spotlight lands; then she is out of sight. */
export const COFFIN_TIP = .14;
export const ROOFTOP_STOMP = .12;

/** 打水漂: one hop of the stone run; every landing is a touch. Each cast rolls SKIP_MIN～SKIP_MAX hops;
 *  SKIP_MAX is also the face that knocks down. */
export const SKIP_HOP = .16;
export const SKIP_MIN = 3;
export const SKIP_MAX = 5;
/** 打水漂: the landing crouch after the strike. */
export const SKIP_TAIL = .25;

/** 精准踩雷: the mine under their feet goes off this long after the pat. */
export const MINE_FUSE = .35;
/** 精准踩雷: the hand stays on their shoulder this long after the blast, then she straightens up. */
export const MINE_HOLD = .12;
/** 一肩扛下: the pile she carries sits this high over her feet (game spawns, renderer draws, fx stacks). */
export const BURDEN_Y = 172;
/** 绝不退场: each clean hit taken adds this much damage, up to the cap. */
export const UNBOWED_STEP = .06;
export const UNBOWED_MAX = .3;
/** 绝不退场: stacks shown for a damage bonus. */
export function unbowedStacks(v: number | undefined): number {
  return Math.round((v ?? 0) / UNBOWED_STEP);
}
/** 安可是主唱的: phases on Attack.mode — the encore calls, the dark face, the run, off the stage, the run home from the other side. */
export const ENCORE = { crowd: 0, face: 1, dash: 2, gone: 3, back: 4 } as const;
/** 安可是主唱的: the dark face holds this long before she runs. */
export const ENCORE_FACE = .35;
/** 安可是主唱的: seconds off the frame before she walks back in. */
export const ENCORE_GONE = 1;
/** 安可是主唱的: her face goes dark from the third call through the run. */
export function encoreDark(mode: number | undefined): boolean {
  return mode === ENCORE.face || mode === ENCORE.dash;
}

/** 我背你！: phases on Attack.mode — the dash, the run with them on her back, the throw's tail,
 *  and the stumble after a blocked dash. */
export const PIGGY = { dash: 0, carry: 1, done: 2, blocked: 3 } as const;
/** 我背你！: the dash looks for a back to fill this long after the start. */
export const PIGGY_DASH = .3;
/** 我背你！: she runs with them at most this long, or until a wall. */
export const PIGGY_CARRY = .75;
/** 我背你！: the turn after the throw. */
export const PIGGY_TAIL = .25;
/** 我背你！: the rider sits this far behind her and this high off the floor. */
export const PIGGY_BACK_X = 26;
export const PIGGY_BACK_Y = 72;

/** 爱之拥抱: the lunge looks for a body this long after the start; the first squeeze lands this
 *  long after the catch, then one every HUG_GAP. Each squeeze shows the tight cell for HUG_SQUEEZE. */
export const HUG_LUNGE = .28;
export const HUG_FIRST = .12;
export const HUG_GAP = .2;
export const HUG_SQUEEZE = .09;
export const HUG_TAIL = .3;
/** 爱之拥抱: a.mode — lunging, holding, let go (or nobody caught). */
export const HUG = { lunge: 0, held: 1, done: 2 } as const;
/** 奥泽美咲 / 米歇尔 (一人二役). Shared by the game scripts and the cells they pick.
 *  快乐飞行模式: the jets light through the start, then a carry (caught) or a short hop (missed). */
export const FLIGHT = { lift: 0, carry: 1, whiff: 2, done: 3 } as const;
/** Seconds of the carry: up through the fireworks and back down. */
export const FLIGHT_CARRY = 1.05;
/** Seconds of the missed hop. */
export const FLIGHT_WHIFF = .45;
/** The landing pose after either. */
export const FLIGHT_TAIL = .3;
/** How high the carry arcs, and how far forward the carry and the hop each travel. */
export const FLIGHT_RISE = 175;
export const FLIGHT_TRAVEL = 170;
export const FLIGHT_HOP = 260;
/** 明明我才是米歇尔！: the bagged lunge, the three yanks and the tear on a fixed beat, the dazed settle. */
export const WITHDRAW = { lunge: 0, held: 1, done: 2 } as const;
export const WITHDRAW_LUNGE = .42;
export const WITHDRAW_FIRST = .2;
export const WITHDRAW_GAP = .27;
export const WITHDRAW_YANKS = 3;
/** Seconds each yank holds the pull-up cell. */
export const WITHDRAW_PULL = .13;
export const WITHDRAW_TAIL = .55;
/** 黑衣人，拜托了: from the start the curtain hides her until the move ends (she is changing). */
export const SUITS_REVEAL = .08;

/** 我开动了！: palms together this long before the bowl comes up. */
export const MEAL_GRACE = .15;

/** 上吧，My Family！: the four who answer, in the order they come in. Strikes are seconds after the
 *  catch; `enter` is how long each is on screen before her first strike (蓬咲 peeks out first, 心玖
 *  is just a flash); `cm` is the official height, so the silhouettes stand as tall as they really
 *  are next to 蕾叶 (RAIKA_CM). The column on family.png is the index. Colours are the official ones. */
export interface FamilyMember { name: string; color: string; cm: number; enter: number; strikes: readonly number[] }
export const FAMILY_MEMBERS: readonly FamilyMember[] = [
  { name: '千樱梨', color: '#FF55AA', cm: 154, enter: .22, strikes: [.24, .38] },
  { name: '蓬咲', color: '#448888', cm: 168, enter: .36, strikes: [.68] },
  { name: '宁月', color: '#9999FF', cm: 143, enter: .24, strikes: [.98] },
  { name: '心玖', color: '#22CCFF', cm: 162, enter: .14, strikes: [1.26] },
];
export const RAIKA_CM = 162;
/** 上吧，My Family！: the lunge window, and how long a member lingers after her last strike.
 *  Her own strum lands FAMILY_FINALE after the catch. */
export const FAMILY_LUNGE = .3;
export const FAMILY_LINGER = .3;
export const FAMILY_FINALE = 1.58;
export const FAMILY_TAIL = .55;

/* ---- 丰川祥子 ---- */

/** 忘却之影: pixels of the blink, radius of the shove at each end, then the 白祥 left behind —
 *  its fuse, the last stretch it flickers, and the blast radius. `land` is how long the landing cell
 *  holds after the blink. Shared by the script (combat.ts), the cell pick below and the fx. */
export const OBLIVION = { blink: 300, pulse: 140, fuse: 1.2, flicker: .3, blast: 170, land: .22 } as const;
/** 双月轮舞: out this far, back past the start by `over`, then a short brake. a.mode walks these phases. */
export const TWIN_MOON = { out: 360, over: 120, brake: .2 } as const;
export const TWIN_PHASE = { out: 0, back: 1, brake: 2 } as const;
/** 血月的奏鸣: launch angle band in degrees (positive climbs), the bob of each note, the opening shove,
 *  and the tail where the last sweep cell holds. */
export const BLOOD = { low: -14, high: 22, bob: 40, bobRate: 3.2, repel: 150, tail: .32 } as const;

/** 血月的奏鸣: windup with the hands up, then the press and the lift trade on the note clock; the sweep closes. */
export function bloodRow(t: number, start: number, interval: number, duration: number): number {
  if (t < start) return 0;
  if (t >= duration - BLOOD.tail) return 2;
  return Math.floor((t - start) / interval) % 2 === 0 ? 1 : 0;
}
/** 上吧，My Family！: the strum cell holds this long after the finale. */
export const FAMILY_STRUM = .18;
/** 上吧，My Family！: a.mode — lunging, holding while the family comes in, done, the hold lost
 *  midway, and the zone: nobody caught, so the family pound the ground ahead of where she stopped. */
export const FAMILY = { lunge: 0, held: 1, done: 2, whiff: 3, zone: 4 } as const;
/** 上吧，My Family！ zone: the strike point sits this far ahead of her; a foe within FAMILY_ZONE_R of it
 *  (and not high in the air) is hit by every strike that lands there. */
export const FAMILY_ZONE_AHEAD = 130;
export const FAMILY_ZONE_R = 95;
/** Seconds a member's silhouette is on screen: in, every strike, out. */
export function familyLife(m: FamilyMember): number {
  return m.enter + (m.strikes[m.strikes.length - 1] - m.strikes[0]) + FAMILY_LINGER;
}

/* ---- 马桥心玖 ---- */

/** 表面烤得很漂亮: a.mode — the sparkle blink, the beat between the pat and the cut, done.
 *  She leans in with the polite smile, dissolves into pastel sparkles and reappears PUFF_STOP in front of
 *  the nearest foe within PUFF_REACH (or PUFF_HOP ahead with nobody there). PUFF_BLINK is how long she is
 *  out of sight; the pat comes PUFF_ARRIVE after she lands. `beat` the gap from the pat to the cut,
 *  `cut` how long the cut cell holds, `tail` the settle. */
export const PUFF = { glide: 0, beat: 1, done: 2 } as const;
export const PUFF_BLINK = .1;
export const PUFF_ARRIVE = .04;
export const PUFF_REACH = 250;
export const PUFF_STOP = 58;
export const PUFF_HOP = 160;
export const PUFF_BEAT = .12;
export const PUFF_CUT = .18;
export const PUFF_TAIL = .26;

/** 珍稀动物认证: how long the tag hangs over them, and how high above the feet. */
export const RARE_TIME = 12;
export const RARE_Y = 214;

/** 才没有在撒谎: a.mode — the ear-touch, caught out, or the four palms.
 *  A release before EAR_DECIDE is the far tap; still holding, the window locks in.
 *  After a catch the palm lands EAR_PALM later, the knee EAR_KNEE later; the strike cell holds EAR_HOLD past the knee.
 *  The push is EAR_PALM_HITS palms, EAR_PALM_GAP apart; the strike cell holds EAR_SOLO past the last one. */
export const EAR = { act: 0, caught: 1, palm: 2 } as const;
export const EAR_DECIDE = .14;
export const EAR_PALM_HITS = 4;
export const EAR_PALM_GAP = .1;
export const EAR_PALM = .08;
export const EAR_KNEE = .22;
export const EAR_HOLD = .12;
/** From the catch to the end of the move. */
export const EAR_TAIL = .55;
/** The lone palm, when nobody swung: the strike cell holds this long after the active frame. */
export const EAR_SOLO = .15;
/** Where the glint sits on her earlobe, from the feet (side view facing right). It only shows on special
 *  cells: measured on the O wind-up cell (finger on the ear at cell 116, 52), mapped onto her 176 px body,
 *  shrunk ×0.95 about the foot line (specialScale) and lifted 11 px. Move with view.height / lift / specialScale. */
export const EAR_GLINT = { x: -8, y: 145 } as const;
/** Her eye line on the special cells, from the feet, and how far ahead of her centre it sits. */
export const MIKU_EYE = { x: 12, y: 151 } as const;

/** 过家家到此为止: a.mode walks the cast — the bow, the cut that runs through them, the stillness after
 *  (she stands outside the house with her back to them; she does not walk), the goodbye, and (only if
 *  they are still standing) the touch of the earlobe. */
/** 世界如此广阔 (四宫宁月 L): pray with stars in her eyes, a short dash to find them, the three accidents
 *  while she stares (arms wide), then she stands in the suds. combat.ts step_wideWorld walks a.mode. */
export const WIDE = { pray: 0, dash: 1, held: 2, tail: 3 } as const;
/** The dash looks for a body this long after the prayer. */
export const WIDE_DASH = .22;
/** After the catch: when each appliance lands, and when its accident goes off (the hit). */
export const WIDE_DROPS = [.05, .55, 1.05] as const;
export const WIDE_BLAST = .3;
/** After the catch: the suds burst and throw them (the finale), then she stands for the tail. */
export const WIDE_POP = 1.85;
export const WIDE_TAIL = .5;
/** One appliance on screen: drop, rumble, blast, then it breaks apart into pieces. */
export const WIDE_APPLIANCE_LIFE = 1;
/** Which appliance goes where: the stand-in drawings and the PNGs share these (shizukuFx.ts). */
export const WIDE_APPLIANCES = [
  { src: '/sprites/shizuku/microwave.png', h: 115, w: 100 },
  { src: '/sprites/shizuku/fridge.png', h: 200, w: 110 },
  { src: '/sprites/shizuku/washer.png', h: 130, w: 100 },
] as const;
/** How far behind them (on the far side from her, or the near side against a wall) the appliances stand. */
export const WIDE_SLOT = 96;
/** A dash that catches nobody still sets the kitchen off: centred this far ahead of where the dash stopped,
 *  and every blast (and the burst) reaches anyone within this radius of that centre. */
export const WIDE_ZONE_AHEAD = 110;
export const WIDE_ZONE_R = 110;

/* ---- 梅里千樱梨 ---- */
/** 千樱梨登场: crouch → leap at the nearest foe ahead within `reach` (else `hop` forward) → land. The leap
 *  is a plain ballistic arc from vy; `quake` is how long the landing cell holds; `cheer` the seconds of 独占欢呼. */
export const ENTRANCE = { crouch: 0, air: 1, land: 2 } as const;
export const ENTRANCE_VY = 560;
export const ENTRANCE_REACH = 380;
export const ENTRANCE_HOP = 200;
export const ENTRANCE_QUAKE = .2;
export const ENTRANCE_TAIL = .27;
export const ENTRANCE_CHEER = 5;
/** 千樱梨樱桃炸弹: the fuse is the skill's start. Stacks cap here; each stack widens the blast this much. */
export const CHERRY_MAX = 3;
export const CHERRY_R0 = 130;
export const CHERRY_R_STEP = 34;
/** Holding O past the fuse keeps her lit: the blast may wait until this long after the cast. */
export const CHERRY_HOLD_MAX = 2.1;
/** The settle after the blast, however long she held. */
export const CHERRY_TAIL = .45;
/** How long the shout cell holds after the blast before the hands-on-hips settle. */
export const CHERRY_SHOUT = .25;
/** Where her two buns sit (the cherries grow out of them): above her feet, and either side of the crown. */
export const CHIERI_BUN = { x: -4, y: 158, gap: 15 } as const;
/** 千樱梨联盟集合: the call is the skill's start; then the pull, five beats `beat` apart, a breath, the cymbal. */
export const ASSEMBLE = { call: 0, pull: 1, drum: 2, done: 3, whiff: 4 } as const;
export const ASSEMBLE_PULL = .3;
export const ASSEMBLE_BEAT = .2;
export const ASSEMBLE_FINALE = .2;
export const ASSEMBLE_STOP = 72;
export const ASSEMBLE_TAIL = .45;
export const ASSEMBLE_WHIFF = 1;
/** The 部下 count on the board: the league before, and after the cymbal. */
export const LEAGUE_START = 3;
export const LEAGUE_GOAL = 100000000;
/** The board floats this high over her feet: clear of her head, well under the top-of-screen HUD. */
export const LEAGUE_BOARD_Y = 236;

/* ---- 矢仓蓬咲 ---- */
/** 心跳计: the gauge value where each tier starts (平静 / 紧张 / 失控 / 爆表), and the seconds between two beats in each. */
export const HEART_TIERS = [25, 55, 85] as const;
export const HEART_GAP = [.86, .5, .33, .25] as const;
export function heartTier(v: number): number {
  return v >= HEART_TIERS[2] ? 3 : v >= HEART_TIERS[1] ? 2 : v >= HEART_TIERS[0] ? 1 : 0;
}
/** Where her heart sits on the 177 px body (lift 6) (from the feet, forward of the spine), and her eye line. */
export const YOMOGI_CHEST = { x: 14, y: 123 } as const;
/** Her sprite box (characters.ts view.height / lift, held equal by selfcheck): the shadow is this cell, scaled. */
export const YOMOGI_BODY = { height: 177, lift: 6 } as const;
export const YOMOGI_EYE = { x: 12, y: 162 } as const;
/** 躲到你身后: the slip through (to `gap` behind their back), the crouch they have to turn round in, the punch cell, the settle. */
export const HIDE = { sneak: 0, hide: 1, punch: 2 } as const;
export const HIDE_REACH = 320;
export const HIDE_GAP = 58;
export const HIDE_HOP = 140;
export const HIDE_TRAVEL = .22;
export const HIDE_WAIT = .4;
export const HIDE_PUNCH = .22;
export const HIDE_TAIL = .3;
/** 拳化为掌: a.mode is FIST when the key was still down at the active frame. The strike cell holds this long. */
export const PALM_FIST = 1;
export const PALM_HIT = .18;
/** 人体感应雷达: the crouch lasts at most `RADAR_WAIT`; the burst cell, then the weak-kneed settle. */
export const RADAR = { crouch: 0, burst: 1, idle: 2 } as const;
export const RADAR_WAIT = 1;
export const RADAR_BURST = .16;
export const RADAR_TAIL = .45;
/** 想象吧，变强的我: the shadow rises (the skill's start), scares her, rushes in and punches on her heartbeat —
 *  five beats at these offsets, a breath, the slap — then the oxygen can. The shadow is her own sprite, this much
 *  bigger, `SHADOW_OFF` ahead of her when it stands and `SHADOW_GAP` short of the foe when it punches. */
export const SHADOW = { rise: 0, scare: 1, rush: 2, beat: 3, done: 4 } as const;
export const SHADOW_SCARE = .35;
export const SHADOW_DASH = .18;
export const SHADOW_BEATS = [0, .34, .6, .8, .94] as const;
export const SHADOW_PAUSE = .5;
export const SHADOW_TAIL = 1;
export const SHADOW_SCALE = 1.32;
export const SHADOW_OFF = 46;
export const SHADOW_GAP = 72;
/** The shadow's poses, as [sheet, col, row]: standing, the leap of the rush, the two strikes it trades on the beats,
 *  the wind-up before the slap, the slap (the I strike cell). yomogiFx bakes exactly these ahead of time. */
export const SHADOW_POSE = {
  stand: ['common', 0, 0], leap: ['common', 5, 0], jab: ['common', 3, 1], kick: ['common', 6, 1], wind: ['common', 5, 1], slap: ['special', 1, 1],
} as const satisfies Record<string, readonly ['common' | 'special', number, number]>;
export const SHADOW_CELLS = Object.values(SHADOW_POSE);
/** Once the move lets go: the shadow holds `hold`, then sinks over `sink`; the cord and the speed lines fade over theirs. */
export const SHADOW_LET = { hold: .25, sink: .75, cord: .25, focus: .35 } as const;
export const PLAY = { bow: 0, dash: 1, away: 2, bye: 3, ear: 4 } as const;
/** The dash looks for a body this long after the bow. */
export const PLAY_DASH = .22;
/** The cut carries her this far past them — out past the wall of the crayon house — over PLAY_THROUGH. */
export const PLAY_PASS = 182;
export const PLAY_THROUGH = .12;
/** The cut cell holds this long after the catch; then she stands, head bowed, her back to them. */
export const PLAY_CUT_HOLD = .2;
/** After the cut: the house draws itself round them, then three late slashes, then the goodbye. */
export const PLAY_DRAW = .5;
export const PLAY_SLASHES: readonly number[] = [.72, .97, 1.22];
export const PLAY_BYE = 1.5;
/** After the goodbye: the second thought, the touch of the earlobe (or the end if they are down). */
export const PLAY_THOUGHT = .15;
export const PLAY_EAR_AT = .9;
export const PLAY_EAR_HOLD = .5;
/** 再见 is the curtain call: the curtains close over the stage, hold with 完 written on them, then fly
 *  up and away. Seconds after the goodbye. `half` is the half-width of the stage they close over —
 *  inside where she stands, so she is left outside the curtain. */
export const PLAY_CURTAIN = { close: .22, hold: .62, gone: .9, half: 160, top: 300 } as const;
/** The crayon house round the one she cut: half-width, wall height and roof peak over the floor. */
export const PLAY_HOUSE = { w: 124, wall: 150, roof: 240 } as const;
/** The four crayon figures holding hands across the house with them in the middle. `x` is the offset
 *  from the centre, positive toward the side she leaves by; `tear` is the slash that tears each
 *  (3 is the goodbye). 蕾叶 holds their hand and goes last, with the house: the word Family was hers.
 *  Colours are the official ones. */
export const PLAY_FIGURES: readonly { name: string; color: string; x: number; tear: number; cm: number; hair: 'twin' | 'long' | 'bangs' | 'bow' }[] = [
  { name: '千樱梨', color: '#FF55AA', x: -98, tear: 0, cm: 154, hair: 'twin' },
  { name: '蕾叶', color: '#FF7700', x: -56, tear: 3, cm: 162, hair: 'long' },
  { name: '蓬咲', color: '#448888', x: 56, tear: 1, cm: 168, hair: 'bangs' },
  { name: '宁月', color: '#9999FF', x: 98, tear: 2, cm: 143, hair: 'bow' },
];
/** A 162 cm crayon figure stands this tall; the others scale by their official height. */
export const PLAY_FIGURE_H = 104;

/** ……来练习吧: seven strums. The gap shrinks evenly from the first to the last, the way the
 *  bridge of Odd Dice speeds up beat by beat. Never under 0.09s (docs/public/moves.md 削防). */
export const PRACTICE_HITS = 7;
export const PRACTICE_GAP0 = .22;
export const PRACTICE_GAP1 = .09;
export function practiceGap(i: number): number {
  return PRACTICE_GAP0 + (PRACTICE_GAP1 - PRACTICE_GAP0) * Math.min(1, i / (PRACTICE_HITS - 2));
}
/** Offset of each strum from the skill's start, summed once: the sea reads these every frame. */
const PRACTICE_BEATS: readonly number[] = (() => {
  const out: number[] = [];
  for (let i = 0, t = 0; i < PRACTICE_HITS; t += practiceGap(i++)) out.push(t);
  return out;
})();
export function practiceBeat(i: number): number {
  return PRACTICE_BEATS[Math.max(0, Math.min(PRACTICE_HITS - 1, i))];
}
/** Strums already struck `local` seconds after the skill's start. */
export function practiceStrums(local: number): number {
  let n = 0;
  while (n < PRACTICE_HITS && PRACTICE_BEATS[n] <= local) n++;
  return n;
}
/** Wind-up, then each strum shows the downstroke for the first half of its gap and the lifted hand
 *  for the rest; after the last strum the hand stays lifted. */
export function practiceRow(t: number, start: number): number {
  if (t < start) return 0;
  const local = t - start;
  const j = Math.max(0, practiceStrums(local) - 1);
  const since = local - PRACTICE_BEATS[j];
  const hold = j === PRACTICE_HITS - 1 ? .12 : practiceGap(j) * .5;
  return since < hold ? 1 : 2;
}

/** 双踩地狱 (nyamu L, front-facing on the stool): the raised sticks (0) and the strike (1) trade on every
 *  DRUM_BEAT; the last DRUM_SLUMP of the cast is the third cell, face down on the kit (「打鼓打似了」). */
export const DRUM_BEAT = .16;
export const DRUM_SLUMP = .5;
export function drumRow(t: number, duration: number): number {
  if (t >= duration - DRUM_SLUMP) return 2;
  return Math.floor(Math.max(0, t) / DRUM_BEAT) % 2;
}

/** 左右开弓 (nyamu U): beat gaps tighten from ROLL_GAP0 to ROLL_GAP1 across ROLL_MAX beats. A tap still
 *  plays ROLL_MIN; the throw cell holds ROLL_THROW; a roll held to the last beat ends in ROLL_SLUMP on the floor. */
export const ROLL_MAX = 12;
export const ROLL_MIN = 3;
export const ROLL_GAP0 = .2;
export const ROLL_GAP1 = .09;
export const ROLL_THROW = .28;
export const ROLL_SLUMP = .6;
/** a.mode for 左右开弓. tired is the throw that follows a full roll and goes on into the slump. */
export const ROLL = { roll: 0, throw: 1, tired: 2, slump: 3 } as const;
export function rollGap(i: number): number {
  const k = Math.min(1, Math.max(0, i / (ROLL_MAX - 1)));
  return ROLL_GAP0 + (ROLL_GAP1 - ROLL_GAP0) * k;
}
/** Seconds after the skill's start that beat i lands. */
export const ROLL_BEATS: readonly number[] = (() => {
  const out: number[] = [];
  let t = 0;
  for (let i = 0; i < ROLL_MAX; i++) { out.push(t); t += rollGap(i); }
  return out;
})();
/** The strike cell shows for the first half of each gap, the raised sticks for the rest. */
export function rollRow(t: number, start: number, shots: number): number {
  if (t < start || shots <= 0) return 0;
  const j = shots - 1;
  return t - start - ROLL_BEATS[j] < rollGap(j) * .5 ? 1 : 0;
}

/** 蹭热度 (nyamu I): the lunge window, how long the photo holds them, and the tail. */
export const SELFIE = { lunge: 0, held: 1, done: 2, whiff: 3 } as const;
export const SELFIE_LUNGE = .26;
export const SELFIE_HOLD = .56;
export const SELFIE_TAIL = .22;
/** 蹭热度: after the catch, the arm round their shoulder shows this long; then the peace sign for the photo,
 *  which is taken SELFIE_SNAP after the catch. */
export const SELFIE_HOOK = .12;
export const SELFIE_SNAP = .26;

/** 喵姆喵姆 (nyamu O): four paws after the heart, one per syllable. PAW_FAIL is the pose she is left
 *  holding when nobody was charmed. */
export const PAW_FIRST = .14;
export const PAW_GAP = .12;
export const PAW_HITS = 4;
export const PAW_FAIL = .25;
export const PAW = { pose: 0, charmed: 1, failed: 2 } as const;
/** Seconds after the skill's start that paw i swings. */
export function pawTime(i: number): number { return PAW_FIRST + i * PAW_GAP; }
/** Pose until the heart, then each paw shows the swipe (the last one the big swing, cell 2) for half a gap
 *  and the cheek paws between; after the last, a hit holds the swing and a miss falls back to the pose. */
export function pawRow(t: number, start: number, mode: number): number {
  if (t < start) return 0;
  const local = t - start;
  if (local < pawTime(0)) return 0;
  const last = pawTime(PAW_HITS - 1);
  if (local >= last) return mode === PAW.failed && local >= last + PAW_GAP ? 0 : 2;
  const i = Math.min(PAW_HITS - 1, Math.floor((local - PAW_FIRST) / PAW_GAP));
  return local - pawTime(i) < PAW_GAP * .55 ? 1 : 0;
}

/** 让大家幸福的音乐: the seated piano changes cells on every repel beat — ten beats over the cast. */
export function musicRow(t: number, duration: number): number {
  const u = duration > 0 ? Math.min(0.999, Math.max(0, t / duration)) : 0;
  return Math.floor(u * 10) % 3;
}

/** Strum loop. The last 0.22s is the recover cell, matching the early release in combat. */
export function chordRow(t: number, duration: number): number {
  if (t >= duration - .22) return 2;
  return Math.floor(Math.max(0, t) / .14) % 3;
}

/** 高能量！／高音量！: one column of the special sheet is a single cycle — punch or shout — and
 *  the three cells repeat once per shot at the hit interval, each shot landing as the middle
 *  cell comes up. After the last one the recover cell holds out the tail. */
export function volleyRow(t: number, s: { start: number; duration: number; count?: number; interval?: number }): number {
  const count = s.count ?? 1;
  const interval = s.interval ?? Math.max(.05, (s.duration - s.start) / count);
  const first = s.start - interval / 3;
  if (t < first) return 0;
  const k = Math.floor((t - first) / interval);
  if (k >= count) return 2;
  const p = (t - first) / interval - k;
  return p < 1 / 3 ? 0 : p < 2 / 3 ? 1 : 2;
}

/** 吉他激奏: the strum loop repeats for as long as the key is held — one 0.42s cycle per wave.
 *  The release fast-forward in combat lands in the 0.3s recover tail. */
export function riffRow(t: number, duration: number): number {
  if (t >= duration - .3) return 2;
  return Math.floor(Math.max(0, t) / .14) % 3;
}

/** 这次是真的在唱！: the channel holds the singing (hit) cell the whole way through —
 *  the generic phase mapping would park it on the settle row for five seconds. */
export function singRow(t: number, start: number, duration: number): number {
  if (t >= duration - .3) return 2;
  return t < start ? 0 : 1;
}

/** 韵律直觉: wind and hit alternate once per pulse. Release lands on the recover cell. */
export function grooveRow(t: number, duration: number): number {
  if (t >= duration - .3) return 2;
  return Math.floor(Math.max(0, t) / .42) % 2;
}

/** 改变世界: reach, then the hands alternate on the deck, then a settle. */
export function changeRow(t: number, start: number, duration: number): number {
  if (t >= duration - .35) return 2;
  if (t < start) return 0;
  return Math.floor((t - start) / .14) % 2;
}

/** 高性能作曲AI: the mash alternates until the last quarter-second bows out. */
export function composeRow(t: number, start: number, duration: number): number {
  if (t < start) return 0;
  if (t >= duration - .25) return 2;
  return Math.floor((t - start) / .12) % 2;
}

/** 火鸟: the pillar sheet plays eruption → burn → embers over the projectile's own clock.
 *  Row 0 erupts (4 frames over .2s), row 1 burns (a 4-frame loop at 12fps), row 2 sinks into
 *  embers over the last .25s; the empty last cell never plays. `life` is the remaining clock
 *  (it hits 0 exactly when the pillar dies), so the die-down reads off it directly — pairing
 *  it with `age` would run the tail at double speed and freeze the last ember frame.
 *  Lives here so the renderer and any future scheduler share one mapping. */
export function pillarFrame(age: number, life: number): [number, number] {
  if (age < .2) return [Math.min(3, Math.floor(age / .05)), 0];
  if (life < .25) return [Math.min(2, Math.floor((.25 - life) / .09)), 2];
  return [Math.floor(age * 12) % 4, 1];
}

/** BRAVE JEWEL: the tongue sheet plays ignition → travel → embers on the projectile clock.
 *  Row 0 grows over .48s (four lengths you can actually see), row 1 loops, row 2 dies
 *  across the last .2s. The empty last cell never plays. `life` is the remaining clock,
 *  same reason as pillarFrame. */
export function flameFrame(age: number, life: number): [number, number] {
  if (age < .48) return [Math.min(3, Math.floor(age / .12)), 0];
  if (life < .2) return [Math.min(2, Math.floor((.2 - life) / .07)), 2];
  return [Math.floor(age * 12) % 4, 1];
}

/** 抹茶芭菲: the arms-wide beat holds 0.25s — well past the default 0.1s active — then the bow. */
export function parfaitRow(t: number, start: number, duration: number): number {
  if (t < start) return 0;
  if (t < duration - .15) return 1;
  return 2;
}

/** Wink, heart hands, then back to standing. */
export function heartRow(t: number, start: number): number {
  if (t < start) return 0;
  if (t < start + .32) return 1;
  return 2;
}

/** 丸山闪光: the wink raise holds an extra beat and the まんまるお山 circle plays the last .6s
 *  (the generic phase split would park the settle cell for a full second). */
export function flashRow(t: number, start: number, duration: number): number {
  if (t < start) return 0;
  if (t >= duration - .6) return 2;
  return 1;
}

/** 诗超绊: a short breath, a 0.6s sung note that lands right on the summon, then the bow. */
export function poemRow(t: number, start: number): number {
  if (t < start - .6) return 0;
  if (t < start) return 1;
  return 2;
}

/** 此即世界: the cast gesture rides the special L column, the chant plays the dedicated dance
 *  sheet while the world stands still, and the pulse lands on the row-2 hold pose. Cell meaning
 *  is fixed: row 0 dance beats, row 1 fancier beats, row 2 cell 0 the post-pulse pose. */
export const WORLD_CAST = .4;
export function manaWorldFrame(t: number, s: { start: number }): Clip {
  if (t < WORLD_CAST) {
    const row = t < WORLD_CAST / 3 ? 0 : t < (WORLD_CAST * 2) / 3 ? 1 : 2;
    return at('special', 3, row);
  }
  if (t >= s.start) return at('world', 0, 2);
  const beat = Math.floor((t - WORLD_CAST) / .2) % 8;
  return at('world', beat % 4, beat < 4 ? 0 : 1);
}

/** 和灯在一起的话: seven accelerating beats after the catch — first gap, then shrink per beat.
 *  Lives here so the hit scheduler (combat), the geometry poses and the row mapper share one schedule. */
export const VOW_BEATS = 7;
const VOW_GAP = .32;
const VOW_SHRINK = .8;

/** Catch-to-beat k, shared by the hit scheduler and the animators so they never drift. */
export function vowBeatTime(k: number): number {
  let t = 0;
  for (let i = 0; i < k; i++) t += VOW_GAP * Math.pow(VOW_SHRINK, i);
  return t;
}

/** 全力碰撞: row 0 hoists, row 1 drives them into the floor, row 2 settles.
 *  tossAt 0 is still reaching; tossAt < 0 is a miss. Each beat splits in half. */
export function crashRow(t: number, tossAt: number, shots: number, start: number, duration: number, interval: number): number {
  if (t < start || tossAt === 0) return 0;
  if (tossAt < 0 || t >= duration - .3) return 2;
  const u = (t - tossAt - shots * interval) / Math.max(.05, interval);
  return u < .5 ? 0 : 1;
}

/** 剑道三连: per-move phase — 0 pending, 1 tap, 2 stance, 3 waves. */
export const IAIDO_PHASE = { pending: 0, tap: 1, stance: 2, waves: 3 } as const;
/** 请你喝茶: the pin cycle — 0 lunge, 1 caught, 2 whiff. */
export const TEA_PHASE = { lunge: 0, caught: 1, whiff: 2 } as const;
/** 剑道三连: the press is still a tap until this moment. Past it, a held key is the stance. */
export const IAIDO_DECIDE = .2;
/** Stance auto-fires the three waves once it has been held this long. */
export const IAIDO_CHARGE = .7;
/** Recover tail shared by the tap and the waves. */
export const IAIDO_RECOVER = .28;
/** The tap lands three wooden cuts, one beat per gap. */
export const IAIDO_HITS = 3;
export const IAIDO_GAP = .14;
/** The wave branch fires the same three beats, tighter. */
export const IAIDO_WAVE_GAP = .08;
/** 剑道三连: how full the held stance's charge is, 0 → 1. 1 is where it auto-fires. */
export function iaidoCharge(t: number): number {
  return Math.min(1, Math.max(0, (t - IAIDO_DECIDE) / IAIDO_CHARGE));
}
/** 请你喝茶: after the catch, the tail is the long whiff or the settle. */
export const TEA_RECOVER = .3;

/** 武士道: windup and sheathe stay on special column L. The twelve cells in between are all cuts. */
export const BUSHIDO_TAIL = .32;

export function bushidoClip(t: number, s: { start: number; duration: number }): Clip {
  if (t < s.start) return at('special', 3, 0);
  if (t >= s.duration - BUSHIDO_TAIL) return at('special', 3, 2);
  const span = Math.max(.05, s.duration - BUSHIDO_TAIL - s.start);
  const cell = Math.min(11, Math.floor((t - s.start) / span * 12));
  return at('world', cell % 4, Math.floor(cell / 4));
}

/** 大闹一场: seven hits, then the follow-through. The combo escape fires on the seventh
 *  clean hit, so the route stops there; cells 7–11 are the slam settling, not more damage. */
export const RIOT_HITS = 7;
export const RIOT_GAP = .16;

/** Cell 0–6 are the strikes, one per gap. After the last strike the tail walks 7–11. */
export function riotCell(t: number, caughtAt: number): number {
  const bt = Math.max(0, t - caughtAt);
  const hitSpan = (RIOT_HITS - 1) * RIOT_GAP;
  if (bt <= hitSpan + 1e-4) return Math.min(RIOT_HITS - 1, Math.floor(bt / RIOT_GAP + 1e-4));
  return Math.min(11, RIOT_HITS + Math.floor((bt - hitSpan) / .11));
}

/** 一辈子: cell 0 is the lunge and the catch; after the catch the loop coils (1) through most of
 *  each gap and slams (2) on the beat, faster every beat. Row 2 holds through the recover. */
export function vowRow(t: number, tossAt: number): number {
  if (tossAt <= 0 || t < tossAt) return 0;
  const bt = t - tossAt;
  if (bt >= vowBeatTime(VOW_BEATS - 1)) return 2;
  let j = 0;
  while (j + 1 < VOW_BEATS && vowBeatTime(j + 1) <= bt) j++;
  const span = vowBeatTime(j + 1) - vowBeatTime(j);
  const p = Math.max(0, Math.min(1, (bt - vowBeatTime(j)) / span));
  return p < .62 ? 1 : 2;
}

/** 狂化 J/K on the frenzy sheet. Row 0 is the light flurry, row 1 the kicks.
 *  Cells: 0 windup, 1 and 2 the two flurry beats, 3 the follow-through. */
export function soyoFrenzyFrame(kind: 'light' | 'heavy', t: number, s: { start: number; duration: number }): [number, number] {
  const row = kind === 'light' ? 0 : 1;
  if (t < s.start) return [0, row];
  if (t >= s.duration - .1) return [3, row];
  const span = Math.max(.05, s.duration - .1 - s.start);
  const beat = Math.floor(((t - s.start) / span) * 2);
  return [1 + Math.min(1, beat), row];
}

/** Which cell a fighter occupies this frame. Missing sheets still fall back in SpriteView. */
/* ---- MASKING（佐藤益木） ---- */

/** 死亡银河号 / 银河流星踢: the red-black bike (bike.png, side view facing right). Drawn BIKE_W wide in the
 *  world with its wheels on the floor; the art's tyres touch BIKE_FOOT of the way down the picture.
 *  The rider cells are drawn with her feet BIKE_PEG cell px above the foot line, so on the seat she sits
 *  that high; BIKE_SEAT_X is where the seat sits from her origin (negative: behind her feet). */
export const BIKE_W = 236;
export const BIKE_FOOT = 500 / 512;
export const BIKE_PEG = 34;
export const BIKE_SEAT_X = -6;
/** The nose of the bike sits this far ahead of her; a body carried on it is pinned here. */
export const BIKE_NOSE = 104;
/** 死亡银河号: a.mode — the kick start in the exhaust, the run, the skid, off the bike. */
export const RIDE = { mount: 0, ride: 1, skid: 2, done: 3 } as const;
/** Seconds of the run (or until a wall), of the skid, and of the step off. */
export const RIDE_TIME = .5;
export const RIDE_SKID = .22;
export const RIDE_TAIL = .26;
/** 可爱鉴定: a.mode — the reach, the cheeks held, done (or nobody caught). The first pinch comes
 *  CUTE_FIRST after the catch, then one every CUTE_GAP; each holds the pinch cell for CUTE_PINCH. */
export const CUTE = { lunge: 0, held: 1, done: 2 } as const;
export const CUTE_LUNGE = .22;
export const CUTE_FIRST = .14;
export const CUTE_GAP = .2;
export const CUTE_PINCH = .08;
export const CUTE_TAIL = .38;
/** 即兴加花: the fills she plays, in seconds after the start — never the same groove twice in a row,
 *  and never on the grid. The last entry is the crash (the skill's finale). One is rolled per cast. */
export const FILLS: readonly (readonly number[])[] = [
  [0, .09, .25, .31, .47, .55, .82],
  [0, .16, .22, .38, .44, .6, .86],
  [0, .07, .14, .34, .5, .57, .8],
];
/** 即兴加花: each jab holds the punch cell this long; the crash cell holds through the tail. */
export const FILL_JAB = .07;
export const FILL_TAIL = .32;
/** 即兴加花: a.mode — playing, the crash has landed. */
export const FILL = { play: 0, done: 1 } as const;
/** 银河流星踢: a.mode — revving with LOCK on the back, the charge, a body carried on the nose, the leap
 *  off the seat and the kick, done. */
export const METEOR = { rev: 0, charge: 1, carry: 2, leap: 3, done: 4 } as const;
/** Charge window before she gives up on a body and leaps anyway; carry at most this long (or to a wall). */
export const METEOR_CHARGE = .7;
export const METEOR_CARRY = 1;
/** The leap: up off the seat, the turn at the top, then the kick down onto the mark. */
export const METEOR_LEAP = .58;
export const METEOR_RISE = .42;
export const METEOR_HIGH = 210;
export const METEOR_TAIL = .42;
/** LOCK, on the back seat: her official colour and height (萌娘百科《朝日六花》). */
export const LOCK_COLOR = '#AAEE22';
export const LOCK_CM = 155;
export const MASKING_CM = 170;

/** 即兴加花: the punch cell for a beat after each jab, the guard cell between, the crash cell after. */
export function fillRow(mode: number | undefined, t: number, liftAt: number): number {
  if (mode === FILL.done) return 2;
  return liftAt > 0 && t < liftAt + FILL_JAB ? 1 : 0;
}

/* ---- 花园多惠 ---- */

/** 神出鬼没: a.mode — the dig, underground (the body is hidden, the ears peek out of the far hole), the pop
 *  out of it, done. She surfaces BURROW_WAIT after going under, on the spot the foe stood when she dug in. */
export const BURROW = { dig: 0, under: 1, pop: 2, done: 3 } as const;
export const BURROW_WAIT = .36;
/** The far hole opens on the nearest foe within this reach; beyond it, this far ahead of her. */
export const BURROW_REACH = 430;
export const BURROW_SHORT = 260;
/** The pop: up out of the hole and back down onto it. */
export const BURROW_POP = .44;
export const BURROW_HIGH = 118;
export const BURROW_TAIL = .3;
/** 花园警察，出动！: a.mode — the lunge, the cuffs going on, done. */
export const POLICE = { lunge: 0, cuff: 1, done: 2 } as const;
export const POLICE_LUNGE = .22;
export const POLICE_CUFF = .2;
export const POLICE_TAIL = .34;
/** 欢迎来到兔子王国 and the rabbits everywhere: one hop takes RABBIT_HOP seconds and clears RABBIT_HIGH px;
 *  the rabbit's feet sit on the floor between hops. The coats are 小欧 (white, odd eyes), 小紫, 团十郎,
 *  可可亚, BB King and 小白 (萌娘百科: 家里至少 23 只兔子). */
export const RABBIT_HOP = .34;
export const RABBIT_HIGH = 40;
export const RABBIT_COATS = 6;
/** Where a hopping rabbit is in its hop: u runs 0→1 across one hop (0 and 1 on the floor), lift is the height
 *  over the floor. Each coat hops at its own pace and height, so a line of them never moves in step. */
export function rabbitHop(age: number, coat: number): { lift: number; u: number } {
  const hop = RABBIT_HOP * (1 + (coat % 3) * .06);
  const u = (Math.max(0, age) / hop) % 1;
  return { lift: RABBIT_HIGH * (1 + ((coat * 7) % 5 - 2) * .08) * Math.sin(Math.PI * u), u };
}
/** 后藤一里: U / I stand back up, and 崩坏 is sanded back, this long before the pose ends. */
export const BOCCHI_OUT = .22;
/** 吉他英雄: a.mode — the solo, the stage dive, face down on the floor. */
export const BOCCHI_HERO = { play: 0, dive: 1, down: 2 } as const;
/** Integer beats start on a downstroke. The lightning uses the same clock. */
export function bocchiSoloBeat(a: Attack): number {
  return (a.t - a.skill.start) / (a.skill.interval ?? .15);
}
/** 花园兔王: a.mode — pointing at the sky, the warren erupting, her own dive, the rise beside them, the kick
 *  and the fall, done. */
export const WARREN = { call: 0, erupt: 1, dive: 2, rise: 3, fall: 4, done: 5 } as const;
/** Four holes round the mark (and 小欧's big one on it); the rabbits pop in this order, WARREN_GAP apart. */
export const WARREN_HOLES: readonly number[] = [-104, -38, 38, 104];
export const WARREN_ORDER: readonly number[] = [1, 2, 0, 3, 2, 1, 3, 0];
export const WARREN_FIRST = .12;
export const WARREN_GAP = .15;
/** 小欧 comes this long after the last small rabbit; she dives as 小欧 jumps. */
export const WARREN_BIG = .24;
export const WARREN_DIVE = .18;
export const WARREN_RISE = .3;
export const WARREN_FALL = .3;
export const WARREN_KICK_H = 210;
/** Height 小欧 throws them to. */
export const WARREN_TOP = 236;
export const WARREN_TAIL = .4;
/** A rabbit is on its way this long before its hit lands, so the kick and the damage arrive together; 小欧 a
 *  little longer (the bigger jump). */
export const WARREN_LEAD = .1;
export const WARREN_BIG_LEAD = .15;

/* ---- 今井莉莎 ---- */
/** 元气辣妹☆: the slide covers its whole distance in LISA_GAL_TRAVEL, fast then braking (ease-out), so the hit cell
 *  is never carried across the floor at a constant speed; she stops into the V-sign cell. */
export const LISA_GAL_TRAVEL = .3;
/** 不用说我也懂: how long the read holds, and the flick she answers with — the flick cell, then hands on hips. */
export const LISA_READ = { cast: 0, flick: 1 } as const;
export const LISA_READ_TIME = 4;
export const LISA_FLICK_HIT = .22;
export const LISA_FLICK_TIME = .5;
/** 特制曲奇·隐藏风味: the toss cell holds this long after the active frame; the mustard goes off LISA_FUSE after
 *  the cookie lands; then, if she is free, a cup of herbal tea for LISA_TEA. */
export const LISA_COOKIE = { cast: 0, tea: 1 } as const;
export const LISA_TOSS = .28;
export const LISA_FUSE = 1.5;
export const LISA_TEA = .8;
/** 银猫扑脸: how long the cat clings (the 混乱 runs the same), and the cat's height off the floor as it runs. */
export const LISA_CLING = 2;
/** 摇匀一杯摩卡: the lunge, the grip (four shakes on a fixed beat), the let-go. Shared by game/himari.ts and the cell pick. */
export const HIMARI_SHAKE = { lunge: 0, held: 1, done: 2 } as const;
export const HIMARI_SHAKE_LUNGE = .3;
export const HIMARI_SHAKE_FIRST = .12;
export const HIMARI_SHAKE_GAP = .17;
export const HIMARI_SHAKE_TAIL = .32;
/** 一呼零应: the three words go up at these seconds into the cast (before Skill.start); the fist stays up this long
 *  after the silence falls, then her shoulders drop. */
export const HIMARI_AAO_WORDS = [.02, .16, .3] as const;
export const HIMARI_AAO_RAISE = .32;
/** 一呼百应: her two 「A！」 and the 「O——！」 (seconds into the move), the four who answer (鸫, 巴, 摩卡, 兰 in that order,
 *  HIMARI_ANSWER_AT + n × HIMARI_ANSWER_GAP), the sunset wave they make together, and when she turns for the V. */
export const HIMARI_CALL_A = [.5, .78] as const;
export const HIMARI_CALL_O = 1.04;
export const HIMARI_ANSWER_AT = 1.16;
export const HIMARI_ANSWER_GAP = .22;
export const HIMARI_CALL_FINAL = 2.06;
export const HIMARI_CALL_TURN = 2.24;
/** friends.png: 4 columns (the four, in answer order) × 3 rows — HIMARI_FRIEND_ROW. Shared by himariFx.ts and the sheet script. */
export const HIMARI_FRIENDS_SRC = '/sprites/himari/friends.png';
export const HIMARI_FRIEND_ROW = { rise: 0, shout: 1, after: 2 } as const;
export interface HimariFriend { name: string; color: string; height: number }
/** 一呼百应: who answers, in order; the column on friends.png is the index. */
export const HIMARI_FRIENDS: readonly HimariFriend[] = [
  { name: '鸫', color: '#FFEE88', height: 172 },
  { name: '巴', color: '#BB0033', height: 188 },
  { name: '摩卡', color: '#00CCAA', height: 175 },
  { name: '兰', color: '#EE0022', height: 181 },
];

/* ---- 宇田川巴 ---- */
/** 火男面具·潜入: the mask goes on (until Skill.start), the sneak she cannot be touched in, the punch from behind. */
export const TOMOE_SNEAK = { mask: 0, sneak: 1, punch: 2 } as const;
export const TOMOE_SNEAK_TIME = .4;
/** 这句话要听多少遍: the step in, the hand on the wall, the brush of the sideburn. */
export const TOMOE_KABEDON = { lunge: 0, held: 1, done: 2 } as const;
export const TOMOE_KABEDON_LUNGE = .25;
export const TOMOE_KABEDON_TAIL = .3;
/** 嘿哟！神轿出巡: up on the shoulder, the charge, the carry (a ram every TOMOE_RAM_GAP), the uppercut (TOMOE_TOSS), done. */
export const TOMOE_MIKOSHI = { lift: 0, charge: 1, carry: 2, toss: 3, done: 4 } as const;
export const TOMOE_MIKOSHI_CHARGE = .9;
export const TOMOE_RAM_GAP = .3;
export const TOMOE_TOSS = .18;
export const TOMOE_MIKOSHI_TAIL = .45;
export const TOMOE_HYOTTOKO_SRC = '/sprites/tomoe/hyottoko.png';
export const TOMOE_MIKOSHI_SRC = '/sprites/tomoe/mikoshi.png';

/* ---- 北泽育美 ---- */
/** 绕商店街跑十圈: the sprinter's crouch (until Skill.start), the run there and back, done (the tail). */
export const HAGUMI_LAPS = { set: 0, run: 1, done: 2 } as const;
export const HAGUMI_LAPS_TAIL = .32;
/** 挂上米歇尔！: waving 米歇尔 over (until Skill.start), on its back, hopping off, done. */
export const HAGUMI_RIDE = { call: 0, ride: 1, hop: 2, done: 3 } as const;
export const HAGUMI_RIDE_TIME = .75;
export const HAGUMI_HOP = .3;
export const HAGUMI_RIDE_TAIL = .3;
/** 可乐饼盛情难却: `drops` hits of the rain, one every `gap` from Skill.start; a `lull`, then the giant one lands
 *  (it is seen falling for `fall` before). */
export const HAGUMI_FEAST = { drops: 8, gap: .18, lull: .28, fall: .4 } as const;
export function feastTimes(s: { start: number }): { rainEnd: number; giant: number } {
  const rainEnd = s.start + HAGUMI_FEAST.drops * HAGUMI_FEAST.gap;
  return { rainEnd, giant: rainEnd + HAGUMI_FEAST.lull };
}
export const HAGUMI_CROQUETTE_SRC = '/sprites/hagumi/croquette.png';
/** 米歇尔 is 奥泽美咲's other form: its own common sheet, the walk cells (row 0, columns 1–4). */
export const HAGUMI_MICHELLE_SRC = '/sprites/misaki/michelle.png';
export const HAGUMI_MICHELLE_H = 193;
export const HAGUMI_MICHELLE_LIFT = 5;

/** 这张必火: the lunge, the arm round their shoulders until the flash, the look at the phone. Shared by game/toko.ts and the cell pick. */
export const TOKO_SELFIE = { lunge: 0, held: 1, done: 2 } as const;
export const TOKO_SELFIE_LUNGE = .3;
export const TOKO_SELFIE_SNAP = .22;
export const TOKO_SELFIE_TAIL = .3;
/** 师父示范一下: seconds after her own muddy note that 纱夜 steps in (TOKO_MASTER_IN) and looses the arrow (TOKO_MASTER_AT);
 *  the strum cell holds TOKO_STRUM. 纱夜 is the U column of her own special sheet. */
export const TOKO_MASTER_IN = .25;
export const TOKO_MASTER_AT = .45;
export const TOKO_STRUM = .3;
export const TOKO_MASTER_SRC = '/sprites/sayo/special.png';
export const TOKO_MASTER_HEIGHT = 199;
/** 天上天下 本小姐独尊: the pillar from the sky, three waves along the floor, the five colours together, and when she turns away. */
export const TOKO_SOLO_SKY = .6;
export const TOKO_SOLO_WAVES = [.9, 1.08, 1.26] as const;
export const TOKO_SOLO_FINAL = 1.7;
export const TOKO_SOLO_TURN = 1.95;
/** The five of Morfonica in line-up order (真白 / 透子 / 七深 / 筑紫 / 瑠唯): the colours the one spotlight splits into. */
export const TOKO_FIVE = ['#6677CC', '#EE6666', '#EE7744', '#EE7788', '#669988'] as const;
/** 八潮瑠唯. 情人节收不完: the shadow shows at the throw, the boxes land RUI_CHOCO_WARN later one every RUI_CHOCO_GAP,
 *  the big one at RUI_CHOCO_LAST (seconds after the throw, on the shots' own clock). Shared by game/rui.ts and ruiFx.ts. */
export const RUI_CHOCO_WARN = .35;
export const RUI_CHOCO_GAP = .1;
export const RUI_CHOCO_SMALL = 6;
export const RUI_CHOCO_LAST = 1;
/** Seconds a small (0) and the big (1) box spend landing and bursting; a box falls for RUI_BOX_FALL before that. */
export const RUI_BOX_BURST = [.45, .7] as const;
export const RUI_BOX_FALL = .22;
/** Half-width of the patch the chocolate lands on. */
export const RUI_CHOCO_R = 110;
/** 无意义的旋律: the five strings, the moment they take Morfonica's colours (one after another, RUI_COLOR_STEP apart),
 *  and the resonance. Even strings are drawn low and odd ones high (the look only: every string reaches the air). */
export const RUI_STRINGS = [.75, .95, 1.15, 1.35, 1.55] as const;
export const RUI_COLOR = 1.85;
export const RUI_COLOR_STEP = .06;
export const RUI_FINAL = 2.2;
export const RUI_STRING_LOW = 46;
export const RUI_STRING_HIGH = 150;

/** 广町七深. 只是普通地路过: crouching into the bush, creeping inside it (the body is hidden), the jump-out.
 *  Shared by game/nanami.ts and the cell pick. */
export const NANAMI_BUSH = { creep: 0, pop: 1 } as const;
/** How long the bush may creep, and how long the jump-out holds after the scare. */
export const NANAMI_BUSH_CREEP = .7;
export const NANAMI_BUSH_TAIL = .45;
export const NANAMI_BUSH_SRC = '/sprites/nanami/bush.png';
/** 一发命中，很普通吧？: seconds after the cast's active frame that the claw starts down (NANAMI_CLAW_DROP), how long the fall
 *  takes, how long a catch hangs in the air before the claw lets go. claw.png is two 256 cells: open, closed. */
export const NANAMI_CLAW = { aim: 0, held: 1, done: 2 } as const;
export const NANAMI_CLAW_DROP = .2;
export const NANAMI_CLAW_FALL = .15;
export const NANAMI_CLAW_HANG = .55;
export const NANAMI_CLAW_LIFT = 92;
export const NANAMI_CLAW_SRC = '/sprites/nanami/claw.png';
/** 不再假装普通: the hairpin off, the canvas up, four strokes along the floor, the butterfly, and when she lowers the brush. */
export const NANAMI_PAINT_PIN = .05;
export const NANAMI_PAINT_CANVAS = .3;
export const NANAMI_PAINT_STROKES = [.75, .98, 1.21, 1.44] as const;
export const NANAMI_PAINT_FINAL = 1.85;
export const NANAMI_PAINT_DONE = 2.15;
/** The four she paints in (真白 / 透子 / 筑紫 / 瑠唯), and her own colour that finishes the picture. */
export const NANAMI_FOUR = ['#6677CC', '#EE6666', '#EE7788', '#669988'] as const;
export const NANAMI_COLOR = '#EE7744';
/** 全是 GOOD: after the super her J / K stop pretending for this long. */
export const NANAMI_GENIUS_TIME = 8;

/** PAREO（鳰原令王那）. Shared by game/pareo.ts, render/pareoFx.ts, render/pareoWig.ts and the cell pick. */
export const PAREO_COLOR = '#FF99BB';
/** 忠犬追击: the run (her own walk cycle, fast), the tackle, the getting-up. */
export const PAREO_CHASE = { run: 0, tackle: 1, done: 2 } as const;
export const PAREO_CHASE_RUN = 1;
export const PAREO_CHASE_TAIL = .45;
/** 百变假发: the wigs. hair recolours the pink half of her two-tone wig, tip the light-blue half (render/pareoWig.ts).
 *  0..4 are the five of Pastel*Palettes (彩 / 日菜 / 千圣 / 麻弥 / 伊芙); 5 is 「来不及换」 (日菜蓝 + 白, the day the 冰川
 *  sisters walked in on her); 6 is her own black hair (灰色重染's grey opening). */
export const PAREO_WIGS = [
  { who: '彩', hair: '#FF7FB6', tip: '#B69BE0' },
  { who: '日菜', hair: '#4FD3EA', tip: '#9A9FE0' },
  { who: '千圣', hair: '#F2CF55', tip: '#D99B79' },
  { who: '麻弥', hair: '#86C95F', tip: '#58A89B' },
  { who: '伊芙', hair: '#C59BF0', tip: '#E6A0C2' },
  { who: '日菜', hair: '#4FD3EA', tip: '#E5ECF5' },
  { who: '令王那', hair: '#2B2733', tip: '#62546F' },
] as const;
export const PAREO_WIG_FAIL = 5;
/** The 'look' mod tag that carries the wig index in v. */
export const PAREO_WIG_TAG = 'pareo-wig';
export const PAREO_WIG_BLACK = 6;
export const PAREO_WIG_TIME = 6;
/** How long the old wig flies off and the new colour lights up after the spin. */
export const PAREO_WIG_POP = .4;
/** 献身飞踢: waiting with open arms, the flying kick, the sulk when nobody came. The kick flies this long. */
export const PAREO_KICK = { wait: 0, kick: 1, sulk: 2 } as const;
export const PAREO_KICK_AIR = .4;
/** 灰色重染: the beats of the super. */
export const PAREO_GRAY = {
  wave: .15, chu: .45, line: .8, color: 1.15, rush: 1.45, hits: [1.58, 1.76, 1.94, 2.12] as readonly number[], kick: 2.38, bow: 2.78,
} as const;
/** CHU² as she stands in her own view (characters.ts height 170, lift 5); her reaching cell and her pointing cell. */
export const PAREO_CHU_SHEET = '/sprites/chuchu/special.png';
export const PAREO_CHU_H = 170;

/** 白鹭千圣. 这明明是狗: the doodle hops this many times a second along the floor, this high at the top of a hop. */
export const CHISATO_HOPS = 2.6;
export const CHISATO_HOP = 54;
/** 铁壁微笑: how long the smile holds, and how many veins it takes before she glares back. */
export const CHISATO_SMILE = 3.5;
export const CHISATO_VEINS = 3;
/** 有必要说教一下呢: the beckon (Skill.start), the pull, six bubbles on a beat, the 花丸. Seconds after the catch. */
export const CHISATO_LECTURE = { beckon: 0, pull: 1, held: 2, done: 3, whiff: 4 } as const;
export const CHISATO_PULL = .22;
export const CHISATO_BUBBLE_FIRST = .45;
export const CHISATO_BUBBLE_GAP = .28;
export const CHISATO_BUBBLES = 6;
export const CHISATO_STAMP_AFTER = .42;
/** Catch to 花丸. The 'lecture' mod on the one being lectured counts this down; the squash reads it. */
export const CHISATO_LECTURE_SPAN = CHISATO_BUBBLE_FIRST + (CHISATO_BUBBLES - 1) * CHISATO_BUBBLE_GAP + CHISATO_STAMP_AFTER;
/** 正坐: the one being lectured sits on the standing cell, pressed flat and low, and shrinks with every bubble. */
export function lectureSquash(f: Fighter): { x: number; y: number } | undefined {
  const m = f.mods.find(x => x.kind === 'lecture' && x.left > 0);
  if (!m) return undefined;
  const k = Math.min(1, Math.max(0, 1 - m.left / CHISATO_LECTURE_SPAN));
  const settle = Math.min(1, (CHISATO_LECTURE_SPAN - m.left) / .12);
  const s = 1 - .26 * k;
  return { x: s * (1 + .08 * settle), y: s * (1 - .2 * settle) };
}

/* ---- 大和麻弥: shared by src/game/maya.ts, the cell picks below and render/mayaFx.ts ---- */
/** 双调怪笑: the hit cell holds until this long before the end, then she is back on the wind-up cell. */
export const MAYA_LAUGH_TAIL = .14;
/** 器材宅讲座: a.mode — the reach, the talk (five beats at MAYA_TALK_BEATS after the catch, let go at MAYA_TALK_SPAN), done. */
export const MAYA_TALK = { lunge: 0, held: 1, done: 2 } as const;
export const MAYA_TALK_BEATS: readonly number[] = [.3, .65, 1.0, 1.35, 1.75];
export const MAYA_TALK_SPAN = 2;
export const MAYA_TALK_TAIL = .3;
/** 金毛惊魂: a.mode — the start, the leap back, the bow (MAYA_BOW long), done. */
export const MAYA_SCARE = { startle: 0, leap: 1, bow: 2, done: 3 } as const;
export const MAYA_BOW = .3;
/** 幕后演出·全开: a.mode — up to the console, the bass wave out, the show on a caught body (or to thin air), done.
 *  MAYA_SHOW_BEATS are seconds after the wave lands: two beams, three lasers, two CO2 jets, the cold-spark fall. */
export const MAYA_SHOW = { walk: 0, wave: 1, show: 2, empty: 3, done: 4 } as const;
export const MAYA_SHOW_BEATS: readonly number[] = [.45, .6, 1.0, 1.12, 1.24, 1.6, 1.75, 2.25];
export const MAYA_SHOW_TAIL = .45;
/** The console stands this far in front of her. */
export const MAYA_CONSOLE_X = 70;
export const MAYA_LEO_SRC = '/sprites/maya/leo.png';
export const MAYA_CONSOLE_SRC = '/sprites/maya/console.png';

/* ---- 羽泽鸫: shared by src/game/tsugumi.ts, the cell picks below and render/tsugumiFx.ts ---- */
/** 努力家: at most this many stars over the stage. */
export const TSUGUMI_EFFORT_MAX = 7;
/** 冰川夹心: a.mode — the lunge (at most TSUGUMI_SQUEEZE_LUNGE), held between the sisters, done. The sisters are in
 *  TSUGUMI_SQUEEZE_IN after the catch; the two squeezes land at TSUGUMI_SQUEEZE_BEATS after it. */
export const TSUGUMI_SQUEEZE = { lunge: 0, held: 1, done: 2 } as const;
export const TSUGUMI_SQUEEZE_LUNGE = .3;
export const TSUGUMI_SQUEEZE_IN = .2;
export const TSUGUMI_SQUEEZE_BEATS: readonly number[] = [.32, .58];
export const TSUGUMI_SQUEEZE_TAIL = .3;
/** The sisters end up this far either side of the body they squeeze (they walk in from twice as far). */
export const TSUGUMI_SISTER_GAP = 58;
/** A guest's cell on her own common sheet, by locomotion key or 'light' / 'heavy' with a phase column (冰川夹心). */
export function guestCell(key: string, phase = 1): { sx: number; sy: number } {
  const n = (NORMAL as Record<string, { c: number; r: number }>)[key];
  const c = n ? { c: n.c + phase, r: n.r } : LOCO[key] ?? LOCO.idle;
  return { sx: c.c * CELL, sy: c.r * CELL };
}
export const TSUGUMI_SAYO_SRC = '/sprites/sayo/common.png';
export const TSUGUMI_HINA_SRC = '/sprites/hina/common.png';
export const TSUGUMI_TRAY_SRC = '/sprites/tsugumi/tray.png';
/** 琴键重锤: seven keys after the fists come down, each TSUGUMI_KEY_STEP further out. */
export const TSUGUMI_KEYS = 7;
export const TSUGUMI_KEY_FIRST = .04;
export const TSUGUMI_KEY_GAP = .05;
export const TSUGUMI_KEY_STEP = 44;
/** 平凡之星 on the attack clock: night is up at 0; she points at `point`, the stars gather until `fall`, the meteor
 *  lands at `land`; one small star every TSUGUMI_STAR_GAP after that, the big one `finale` after the last; `nod`. */
export const TSUGUMI_STAR = { point: .45, fall: 1.0, land: 1.3, finale: .12, nod: 2.05 } as const;

/* ---- 户山香澄: shared by src/game/kasumi.ts and render/kasumiFx.ts ---- */
export const KASUMI_STAR_SRC = '/sprites/kasumi/star.png';
/** 星星贴纸: at most this many on the floor per 香澄 (the oldest goes first), each lasting KASUMI_STICKER_LIFE; one
 *  小星星 cast leaves at most KASUMI_STICKER_PER_CAST. 贴贴 sticks one on the head for KASUMI_TAG_LIFE. */
export const KASUMI_STICKER_MAX = 5;
export const KASUMI_STICKER_PER_CAST = 2;
export const KASUMI_STICKER_LIFE = 8;
export const KASUMI_TAG_LIFE = 8;
/** Poppin'Party: 香澄 多惠 里美 沙绫 有咲, in roster colours. */
export const KASUMI_PPP: readonly string[] = ['#FF5522', '#0077DD', '#FF55BB', '#FFCC11', '#AA66DD'];
/** 小星星 and 星之鼓动 ride one down-right diagonal (vx / vy). */
export const KASUMI_SLANT = 340 / 520;
/** 星之鼓动: the giant star's fall speed and its start height; it lands (bottom of the hit box) at FLOOR - 70. */
export const KASUMI_WISH_FALL = 620;
export const KASUMI_WISH_TOP = -90;
/** Seconds before the landing of the two heart beats (星之鼓动's 「咚——咚」). */
export const KASUMI_BEATS: readonly number[] = [.46, .2];
const KASUMI_SKY_Y = 128;
/** Point i of an n-point constellation strung from over 香澄 (x0) to over the landing (x1). The chain arcs up in the
 *  middle and never spans less than a third of the stage, so a close cast still reads as a constellation. */
export function kasumiStar(x0: number, x1: number, i: number, n: number): { x: number; y: number } {
  const d = Math.sign(x1 - x0) || 1;
  const mid = (x0 + x1) / 2;
  const span = Math.max(Math.abs(x1 - x0), 320);
  const a = Math.min(Math.max(mid - d * span / 2, 70), 890), b = Math.min(Math.max(mid + d * span / 2, 70), 890);
  const u = n > 1 ? i / (n - 1) : .5;
  const wob = Math.sin(i * 2.7 + 1.3) * 18;
  return { x: a + (b - a) * u + Math.cos(i * 1.9) * 10, y: KASUMI_SKY_Y + 34 - Math.sin(u * Math.PI) * 58 + wob };
}
export const TSUGUMI_STAR_GAP = .07;
export const TSUGUMI_STAR_MIN = 3;
/** 冰川夹心: squeezed from both sides — narrow and a little tall, springing back as the mod runs out. */
export function squeezeSquash(f: Fighter): { x: number; y: number } | undefined {
  const m = f.mods.find(x => x.kind === 'squeeze' && x.left > 0);
  if (!m) return undefined;
  const k = Math.sin(Math.min(1, m.left / .28) * Math.PI * .5);
  return { x: 1 - .2 * k, y: 1 + .07 * k };
}

/* ---- 伊地知虹夏: shared by src/game/nijika.ts, the cell picks below and render/nijikaFx.ts ---- */
/** 进攻姿态: seconds of the burst, and the walk / swing multiplier. */
export const NIJIKA_ATTACK = { time: 4, speed: 1.2 } as const;
/** 虹色神速滚奏 on the attack clock: `beats` strokes `gap` apart from the active frame, the crash at `crash`. */
export const NIJIKA_ROLL = { beats: 10, gap: .065, crash: .95 } as const;
/** Which stroke of the roll the clock is on (integers land on a stroke; negative before the first). */
export function nijikaRollBeat(a: Attack): number {
  return (a.t - a.skill.start) / NIJIKA_ROLL.gap;
}
/** 繁星的起拍 on the attack clock: four clicks over her head; each small star is aimed at `stars[i]` and lands
 *  `fall` later; the big one is aimed at `big` and lands `bigFall` later. `strike` is the cell change. */
export const NIJIKA_STARRY = {
  clicks: [.22, .42, .62, .82] as readonly number[],
  stars: [.98, 1.14, 1.3, 1.46, 1.62] as readonly number[],
  fall: .24,
  big: 1.86, bigFall: .3,
  strike: .95,
} as const;

/* ---- 喜多郁代: shared by src/game/kita.ts, the cell picks below and render/kitaFx.ts ---- */
/** 阳角光环: seconds the aura stays up, the gap between burns, and its reach from her. */
export const KITA_AURA = { time: 2.4, every: .6, reach: 150 } as const;
/** 逃跑的吉他手 on the attack clock after the start: `run` seconds backing off `back` px; then a `wait` for the second
 *  press; the rush back runs at most `rush` seconds; `recover` is the tail after the rush or after nobody pressed. */
export const KITA_FLEE = { run: .26, back: 210, wait: .55, rush: .3, recover: .22 } as const;
/** a.mode of 逃跑的吉他手. */
export const FLEE = { start: 0, run: 1, wait: 2, rush: 3, done: 4 } as const;
/** 撑住舞台的即兴: five waves on the attack clock, the finale burst, the cell changes, and when 一里 shows up. */
export const KITA_SOLO = {
  waves: [.48, .72, .96, 1.2, 1.44] as readonly number[],
  burst: 2.02,
  play: .4, cheer: 1.9,
  duo: 1.5,
  reach: 380, burstReach: 460,
} as const;
/** The 彩蛋: 一里 behind her for the last bars, drawn from her own special sheet (L column, the solo cell). */
export const KITA_DUO_SRC = '/sprites/bocchi/special.png';

/* ---- 香农栞: shared by src/game/shiori.ts, the cell picks below and render/shioriFx.ts ---- */
/** 封缄之印: the sigil goes down under the nearest foe `reach` px ahead (or `miss` px ahead if nobody is there) and
 *  closes at the skill's start; whoever still stands inside `radius` of it and below `tall` is sealed. Attacking
 *  while it is being read (触犯戒律) gets the long seal. */
export const SHIORI_SEAL = { reach: 320, miss: 240, radius: 74, tall: 170 } as const;
/** 恕难从命: a.mode — the pages are up (the window is the skill's start), a melee hit was refused, done. The push
 *  lands `push` s after the refusal; the recovery after it is `tail` s. A shot is sent back as one page. */
export const REFUSE = { wait: 0, push: 1, done: 2 } as const;
export const SHIORI_REFUSE = { push: .08, tail: .34 } as const;
/** 三重祷言: a.mode — praying, then the stage that was let go. Praying `sonnet` s reaches 颂诗, `tome` s reaches 巨典
 *  (let go by itself there). Shots: 俳句 three petals `haikuGap` apart; 颂诗 fourteen pages over `sonnetSpan` s,
 *  fanned from `fanUp` (up) to `fanDown` rad; 巨典 falls for `fall` s onto `aim` px ahead or the foe within `seek`,
 *  and lands on whoever is inside `radius`. */
export const PRAYER = { pray: 0, haiku: 1, sonnet: 2, tome: 3 } as const;
export const SHIORI_PRAYER = {
  sonnet: .6, tome: 1.2,
  haikuGap: .1, haiku: [15, 21, 15] as readonly number[],
  pages: 14, sonnetSpan: .28, fanUp: -.24, fanDown: .1,
  fall: .32, aim: 260, seek: 520, radius: 96,
  tail: .42,
} as const;
/** 圣典裁决 on the attack clock: the charter goes up until `raise`; four acolytes strike at `strikes` (each shows up
 *  `appear` s before it and crosses in `cross` s, starting `side` px out on alternating sides); they rise and gather
 *  over the foe from `gather`; the verdict's pillar is aimed at `aim` and lands at `verdict`; the book closes at `close`. */
export const SHIORI_CHARTER = {
  raise: .55,
  strikes: [.8, 1.0, 1.2, 1.4] as readonly number[],
  appear: .22, cross: .14, side: [230, 200, 250, 180] as readonly number[],
  gather: 1.5, aim: 1.62, verdict: 1.92, close: 2.35,
} as const;
/** The acolytes are her own art: the common light-attack hit cell under a gold wash. */
export const SHIORI_ACOLYTE = { col: 3, row: 1 } as const;

/* ---- 织萌: shared by src/game/orimoe.ts, the cell picks below and render/orimoeFx.ts ---- */
/** 经线·天降 on the attack clock: pillar i lights its thin tell at `tell[i]` over the foe's x at that moment and
 *  crashes `fall[i]` s later; whoever stands within `radius` of it then is hit (any height: it is floor-to-sky).
 *  Damage and guard chip per pillar; the last one knocks down. She holds the arm down for `swipe` s after a crash. */
export const ORIMOE_WARP = {
  tell: [.18, .62, .94] as readonly number[],
  fall: [.36, .26, .18] as readonly number[],
  radius: 50, swipe: .16,
  damage: [14, 16, 20] as readonly number[],
  guard: [18, 22, 28] as readonly number[],
} as const;
/** 纬线·横贯: the floor seam tells from `tell`; at `run` the shuttle leaves the stage edge behind her and crosses to
 *  the far edge at `speed` px/s. It catches a body whose feet are under `tall` px off the floor; the light cloth above
 *  the thread is drawn to `veil` px (waist height) but only the thread hits. */
export const ORIMOE_WEFT = { tell: .06, run: .42, speed: 2700, tall: 46, veil: 112, edge: 40 } as const;
/** 收线: a.mode — the thread flies (from start, `speed` px/s, out to `reach`), caught and reeling them in over `pull` s
 *  to `close` px in front of her, the bloom done, the thread snapped (blocked) or spent (missed). It flies `height` px
 *  off the floor, so a body whose feet are higher has jumped it. */
export const REEL = { fly: 0, pull: 1, done: 2, snap: 3 } as const;
export const ORIMOE_REEL = { speed: 2100, reach: 900, height: 96, pull: .24, close: 74, latch: 8, tail: .34 } as const;
/** 万象停织 on the attack clock: time stops at `stop` (until then she can be hit out of it); stitch i is sewn at
 *  `stitches[i]`; the tapestry tears at `rip` (stop + 2 s), settling every stitch plus the finale at once. */
export const ORIMOE_WEAVE = {
  stop: .45,
  stitches: [.66, .9, 1.12, 1.32, 1.5, 1.66, 1.81, 1.95] as readonly number[],
  rip: 2.45,
} as const;

/* ---- 山田凉: shared by src/game/ryo.ts, the cell picks below and render/ryoFx.ts ---- */
/** 路边的野草 on the attack clock: the weed is out of the ground at `pluck`; she chews until `chew`, when the meal pays
 *  `heal` hp (under `poor` 气 she is broke: `poorHeal` and `regen` hp/s for `regenTime` s). The `meals`-th meal inside
 *  `mealWindow` s makes her sick: half the heal and `sick` s of 减速 instead of the extra. */
export const RYO_GRASS = { pluck: .28, chew: .98, poor: 30, heal: 60, poorHeal: 120, regen: 10, regenTime: 3, meals: 3, mealWindow: 10, sick: 2 } as const;
/** 下次一定还: a.mode — reaching out (a short step of `lunge` s), holding them while the coins fly (`hold` s; the money
 *  changes hands at `take`), done, nobody caught. She borrows `sum` 气 for good (`bocchi` from 后藤一里) and leaves an IOU
 *  for `iou` s that sends her `skim` of every 气 they gain. Only 伊地知虹夏 collects: her clean hit on 凉 lands × `nijika`
 *  and takes the loan back. */
export const BORROW = { reach: 0, held: 1, done: 2, whiff: 3 } as const;
export const RYO_BORROW = { lunge: .16, step: 300, hold: .7, take: .38, tail: .3, sum: 25, bocchi: 40, iou: 6, skim: .5, nijika: 1.3 } as const;
/** 怪人是夸奖: a.mode — the pose (the window is the skill's start), the chop after a hit, done. The chop comes `strike` s
 *  after the hit; then `buff` s of swings at × `atk`. */
export const WEIRD = { wait: 0, strike: 1, done: 2 } as const;
export const RYO_WEIRD = { strike: .14, recover: .36, buff: 3, atk: 1.15, invuln: .3 } as const;
/** 倾家荡产的低音 on the attack clock: the coins go up from `toss`; four low waves at `waves` reach `reach`; the drop at
 *  `finale` reaches `burstReach`; the pockets come out at `broke`. Every 气 past the cost (up to `extra`) adds a share
 *  of `bonus` to the damage. */
export const RYO_BROKE = {
  toss: .3,
  waves: [.8, 1.05, 1.3, 1.55] as readonly number[],
  pluck: 1.75, finale: 1.95, broke: 2.2,
  reach: 360, burstReach: 420,
  extra: 50, bonus: .35,
} as const;

/* ---- 井芹仁菜: shared by src/game/nina.ts, the cell picks below and render/ninaFx.ts ---- */
/** 吸顶灯乱舞: the two swings land at `swings` on the attack clock, `reach` ahead of her; the throw is the skill's start. */
export const NINA_LAMP = { swings: [.14, .3] as readonly number[], reach: 112, damage: 8 } as const;
export const NINA_LAMP_SRC = '/sprites/nina/lamp.png';
/** 正义之刺: `time` seconds of the hedgehog; the reflect at each of the three levels; how close a swinger has to be to
 *  get pricked back; `low` is the share of max health under which 不认输 starts her at the top level. */
export const NINA_THORNS = { time: 5, levels: [.3, .4, .5] as readonly number[], prick: 170, push: 380, low: .3 } as const;
/** 绝不低头: a.mode — standing it out, the slap after a hit, the cold slap when nobody came. The lunge takes `lunge`
 *  seconds; the earned slap grows by up to `rage` with the health she has lost; the cold one hits at `cold`. */
export const NINA_STAND = { wait: 0, slap: 1, cold: 2 } as const;
export const NINA_STAND_TIME = { lunge: .12, half: .5, rage: .5, cold: .5, recover: .5 } as const;
/** 雨夜嘶吼 on the attack clock: she has the mic at `grab`; the three screams leave her at `waves[i]` and their light
 *  crosses the stage at `speed`; the light tide (the finale) leaves at `tide` and sweeps the same way at `tideSpeed`;
 *  the little finger from `pinky`. */
export const NINA_SCREAM = {
  grab: .46,
  waves: [.62, .98, 1.34] as readonly number[],
  speed: 1300,
  tide: 1.76,
  tideSpeed: 1700,
  pinky: 2.02,
} as const;

/* ---- 河原木桃香: shared by src/game/momoka.ts, the cell picks below and render/momokaFx.ts ---- */
/** 又想逃了？: she turns and is off at `start`, backing `back` px over `run` seconds (invulnerable). The past she leaves
 *  stands `fuse` seconds at most; from `arm` on, a foe within `near` breaks it; the stardust catches anyone within `blast`. */
export const MOMOKA_PAST = { back: 230, run: .2, fuse: 2, near: 70, blast: 140, arm: .15, tag: 41 } as const;
/** 快拿去扔掉！: three cans leave at `throws` (attack clock), landing about `lands[i]` ahead (± `jitter`) after `flight`
 *  seconds; each puddle lasts `foam` seconds over `puddle` px. */
export const MOMOKA_CANS = { throws: [.34, .42, .5] as readonly number[], lands: [150, 250, 350] as readonly number[], jitter: 30, flight: .6, foam: 1.6, puddle: 58 } as const;
export const MOMOKA_BEER_SRC = '/sprites/momoka/beer.png';
/** 微醺醉拳: `time` seconds drunk; one sway is ready every `beat` seconds; J/K deal `bonus` more; the hangover after. */
export const MOMOKA_DRUNK = { time: 6, beat: 1.5, bonus: .1, hangover: .5 } as const;
/** 空之箱 on the attack clock: the box closes at `box` round the nearest grounded foe within `reach`; three songs at
 *  `songs`; it breaks at `burst`; the bow from `bow`. */
export const MOMOKA_BOX = { box: .42, reach: 520, songs: [.8, 1.15, 1.5] as readonly number[], burst: 1.95, bow: 2.15, size: 150 } as const;

/* ---- 安和昴: shared by src/game/subaru.ts, the cell picks below and render/subaruFx.ts ---- */
/** 别想走 a.mode: the crane stance until `start`, the pounce, the arm lock, the long sprawl of a miss. */
export const SUBARU_CATCH = { stance: 0, lunge: 1, lock: 2, whiff: 3 } as const;
/** 别想走: the pounce covers `reach` (or `flee` on a foe backing off or turned away) in `run` seconds; the lock drags
 *  `drag` px back over `hold` seconds, then the throw; `grip` is how close the hands must come; `recover` after a throw. */
export const SUBARU_GRAB = { reach: 200, flee: 260, run: .22, grip: 72, hold: .45, drag: 50, recover: .32 } as const;
/** 笑容满面 on the attack clock: the stomp at `stomp` (`reach` ahead, grounded only), the elbow at `elbow`. */
export const SUBARU_SMILE = { stomp: .2, elbow: .38, reach: 112, root: .8 } as const;
/** 手刀架挡 a.mode: the guard up, the chops after a parry, the hands lowered when nothing came. */
export const SUBARU_GUARD = { wait: 0, chop: 1, idle: 2 } as const;
/** 手刀架挡: the chops land `chops` seconds after the parry (from `tossAt`); `total` is the whole answer, recovery included. */
export const SUBARU_CHOP = { chops: [.08, .2, .34] as readonly number[], damage: [12, 12, 30] as readonly number[], freeze: .5, total: .62, reach: 130 } as const;
/** 找到想做的事了 on the attack clock: the film holds until the frame catches them at `frame`, the script is torn at
 *  `tear`, colour floods out from `flood` (`flow` seconds to cover the screen) while she closes in, six beats at
 *  `beats`, the seven stars light from `stars`, the burst at `burst`, the smile back from `bow`. */
export const SUBARU_FILM = {
  frame: .5, reach: 520, tear: .6, flood: .8, flow: .45, dash: .16,
  beats: [1, 1.15, 1.29, 1.41, 1.52, 1.62] as readonly number[], stars: 1.72, burst: 1.98, bow: 2.2,
} as const;

/* ---- 海老冢智: shared by src/game/tomo.ts, the cell picks below and render/tomoFx.ts ---- */
/** 拿去吃掉！: bouncing cream puff speed/gravity/floor life and self-heal. */
export const TOMO_PUFF = { vy: -260, bounceVy: -350, g: 1650, bounceFriction: .86, floorLife: 2.5, heal: 18, pickR: 46, hitR: 34 } as const;
/** 少主，上！: 少主 glides along the floor (`hitR` wide), 千代丸 heals `heal` HP on cast completion. */
export const TOMO_SNAKE = { heal: 25, hitR: 36, groundTol: 18 } as const;
/** 给我重练！: 148cm hop + scold burst; bonus damage if target is already confused. */
export const TOMO_SCOLD = { bonus: 14, hopPeak: .38 } as const;
/** 心象的分形: dark neon synth stage, five rising fractal pillars, and the crystal burst. */
export const TOMO_FRACTAL = {
  pillars: [.45, .60, .75, .90, 1.05] as readonly number[],
  xs: [70, 165, 260, 355, 450] as readonly number[],
  hitDelay: .04,
  burstSpawn: 1.28,
  burst: 1.33,
  bow: 1.75,
  reach: 520,
} as const;

/* ---- 卢帕: shared by src/game/rupa.ts, the cell picks below and render/rupaFx.ts ---- */
/** 特盛急送 a.mode: serving prep, dash run, stop brake. */
export const RUPA_RUSH_MODE = { wind: 0, run: 1, brake: 2 } as const;
/** 特盛急送: tray dash covers `reach` px in `run` s; clean hit heals `heal` HP and grants `gain` energy. */
export const RUPA_RUSH = { reach: 330, run: .26, grip: 68, heal: 28, gain: 16, brake: .22, air: 105 } as const;
/** 芳心快门: quick forward step and flash reach; clean hit grants `gain` energy alongside 跟班. */
export const RUPA_SNAP = { lunge: 75, lungeTime: .14, reach: 155, gain: 15, air: 125 } as const;
/** 酒胆无忌: 6s bold state — faster walk, higher damage dealt, slightly higher damage taken. */
export const RUPA_BOLD = { time: 6, speed: 1.2, dmgDealt: .25, dmgTaken: 1.15, reach: 175 } as const;
/** 因此才需要摇滚: Gibson SG bass melee super — rush, 3 slap beats, finale smash, relaxed bow. */
export const RUPA_BASS = {
  dashStart: .2,
  dashEnd: .46,
  dashReach: 340,
  grip: 82,
  beats: [.48, .66, .84] as readonly number[],
  finale: 1.12,
  bow: 1.4,
  hitReach: 135,
  boldRangeMul: 1.25,
  boldBonus: .25,
} as const;

/* ---- 天素罗: shared by src/game/tensora.ts, the cell picks below and render/tensoraFx.ts ---- */
/** 最神速的脚脚 a.mode: stamping on the spot, the run, the skid. */
export const TENSORA_DASH_MODE = { wind: 0, run: 1, brake: 2 } as const;
/** 最神速的脚脚: the run covers `reach` px in `run` s (`boostReach` / `boostRun` on chip fuel); `grip` is how close the
 *  body has to come; the skid holds `brake` s. A body higher than `air` above the floor is jumped over. */
export const TENSORA_DASH = { run: .3, reach: 380, boostRun: .27, boostReach: 560, grip: 62, brake: .24, air: 105 } as const;
/** 欧耶！: the egg lands `back` px behind her, hatches `hatch` s later and the chick walks at `walk` px/s, its body
 *  `y` px above the floor and `reach` wide; at most `max` of hers are out at once; `refund` of the wait comes back
 *  when the egg will not come (耶不出来). */
export const TENSORA_EGG = { back: 34, hatch: 2, walk: 180, y: 24, reach: 42, max: 2, life: 5.4, refund: .5 } as const;
/** 薯片挑战: the gauge the chip feeds, the hp it heals, and how long the fuel waits for the next 最神速的脚脚. */
export const TENSORA_CHIPS = { gauge: 30, fuel: 6, heal: 30 } as const;
/** 坏人类！: the ring rolls out at `speed` px/s to `reach` (`fatReach` while 大胖), its wet front `band` px deep; every
 *  egg and chick of hers answers with an `echoR` ring, `echoGap` s apart; the cry holds `cry` s after the start. */
export const TENSORA_WAIL = { speed: 720, reach: 380, fatReach: 540, band: 70, echoR: 170, echoGap: .14, cry: .62 } as const;
/** 胖宝宝: 大胖 lasts `time` s; the body swells by up to `grow` as the gauge fills and to `big` while 大胖. */
export const TENSORA_FAT = { time: 8, grow: .08, big: 1.2, dmg: .2, speed: .85 } as const;
/** 胖宝宝 and the two strains (欧耶！ squashed down then popping up; 坏人类！ puffed round), scaled about the feet. */
/* ---- 莫菲丝: shared by src/game/morpheus.ts, the cell pick below and render/morpheusFx.ts ---- */
/** 卡尔顿们: at most this many at her side; bite reach from her, the pounce speed, the gap after a bite (plus a stagger per
 *  slot), how long a pounce may chase, the knockdown-ram reach and the drift ease toward the slot. */
export const KARLTON = { max: 3, sense: 240, pounce: 780, rest: 1.5, stagger: .3, chase: .55, ram: 280, ease: 6, bite: 34 } as const;
/** 幻梦的纠缠: thread seconds, seconds per tick, the gap (from her) that snaps it. */
export const MORPHEUS_THREAD = { time: 2.5, tick: .4, dmg: 4, snap: 120 } as const;
/** 美梦的邀请: the extra damage of a 噩梦 wake, and 丰川祥子's share of the sleep (「你的苏醒，只不过是一个意外」). */
export const MORPHEUS_DREAM = { wake: 18, sakiko: .7 } as const;
/** 卡尔顿大合围: the circle radius, when the bites start, the gap between bites, and when they scatter. */
export const MORPHEUS_SWARM = { r: 92, open: .32, gap: .2, scatter: 1.55, life: 1.85, air: 70 } as const;
/** 安眠护送 phases. */
export const MORPHEUS_RIDE_MODE = { call: 0, mount: 1, ride: 2, exit: 3, enter: 4, brake: 5, done: 6 } as const;
/** 安眠护送: the hop onto the dog, its run speed, how far ahead of her the dog's nose meets a body, the gap between push
 *  ticks, how far past the screen edge it runs before coming back in, where it stops on the way back (from the wall
 *  it entered by), the brake and the dismount. */
export const MORPHEUS_RIDE = { mount: .24, speed: 1150, nose: 150, tick: .13, off: 230, stop: 190, brake: .3, dismount: .45, sleep: 1.1 } as const;
/** ride.png: 3 × 2 body-size cells (start, run 1–3, ram, brake), with paws 12 px above the cell floor. */
export const RIDE_SHEET = { cols: 3, rows: 2, cell: 256, foot: 12, start: 0, run: [1, 2, 3], ram: 4, brake: 5 } as const;

export function tensoraSquash(f: Fighter): { x: number; y: number } | undefined {
  if (f.data.id !== 'tensora') return undefined;
  const max = f.data.gauge?.max ?? 100;
  const fat = f.mods.find(m => m.kind === 'bigfat' && m.left > 0);
  let k = 1 + TENSORA_FAT.grow * Math.min(1, Math.max(0, f.gauge / max));
  if (fat) {
    const into = Math.min(1, (TENSORA_FAT.time - fat.left) / .3), out = Math.min(1, fat.left / .3);
    k += (TENSORA_FAT.big - k) * Math.min(into, out);
  }
  let x = k, y = k;
  const a = f.attack;
  if (a?.skill.fx === 'tensora-egg') {
    const s = a.skill;
    if (a.t < s.start) {
      const p = Math.min(1, a.t / s.start), w = Math.sin(a.t * 38) * .02 * p;
      x *= 1 + .14 * p + w; y *= 1 - .14 * p;
    } else if (a.t < s.start + .2) {
      const p = 1 - (a.t - s.start) / .2;
      x *= 1 - .08 * p; y *= 1 + .12 * p;
    }
  }
  if (a?.skill.fx === 'tensora-wail') {
    const s = a.skill;
    if (a.t < s.start) {
      const p = Math.min(1, a.t / s.start);
      x *= 1 + .12 * p * p; y *= 1 + .06 * p * p;
    } else if (a.t < s.start + .14) {
      const p = 1 - (a.t - s.start) / .14;
      x *= 1 - .06 * p; y *= 1 + .1 * p;
    }
  }
  return x === 1 && y === 1 ? undefined : { x, y };
}

/* ---- 濑田薰: shared by src/game/kaoru.ts, the cell picks below and render/kaoruFx.ts ---- */
/** 高空微笑坠落: a.mode — the crouch, the leap (KAORU_RISE, up KAORU_APEX), the faint at the top (KAORU_HANG), the drop
 *  (KAORU_DROP), lying where she landed (KAORU_LIE, her opening), then back up in a pose. */
export const KAORU_FALL = { crouch: 0, rise: 1, hang: 2, drop: 3, lie: 4, done: 5 } as const;
export const KAORU_RISE = .32;
export const KAORU_APEX = 250;
export const KAORU_HANG = .45;
export const KAORU_DROP = .16;
export const KAORU_LIE = .42;
/** 似懂非懂的名言: the finger snap comes this long after the second quote lands. */
export const KAORU_SNAP_DELAY = .3;
/** 小猫咪亲卫队: fans.png is four fans in a row, each one cell; row 0 cheering with a fan up, row 1 swooning.
 *  Fan 2 is 牛込里美 (a chocolate cornet in one hand), fan 3 上原绯玛丽 (a big 应援扇). */
export const KAORU_FANS_SRC = '/sprites/kaoru/fans.png';
export const KAORU_FANS = 4;
/** 虚幻蔷薇·终幕 on the attack clock: she points at `point`; the rose opens at `bloom` and shuts at `wrap`; the snap;
 *  the petal cuts at `hits`; the burst at `finale`; the curtain call from `bow`. */
export const KAORU_ROSE = { point: .3, bloom: .4, wrap: .72, snap: 1.05, hits: [1.15, 1.27, 1.39, 1.51] as readonly number[], finale: 1.72, bow: 1.95 } as const;

export const LISA_CAT_BODY = 22;

/* ---- 山吹沙绫: shared by src/game/saaya.ts, the cell picks below and render/saayaFx.ts ---- */
/** 乖，摸摸头: a.mode — the little step in, the three pats, done. */
export const PAT = { reach: 0, pat: 1, done: 2 } as const;
export const PAT_LUNGE = .4;
export const PAT_GAP = .16;
export const PAT_COUNT = 3;
export const PAT_TAIL = .3;
/** 面团发酵中: the dough flies this long from her hands to the floor DOUGH_OUT ahead, then rises DOUGH_RISE and pops. */
export const DOUGH_TOSS = .3;
export const DOUGH_OUT = 200;
export const DOUGH_RISE = 1.2;
/** 唐突喷火: a.mode — the breath in, the fire (the key held, at most FIRE_MAX), the smoke. A tick every FIRE_TICK. */
export const FIRE = { breathe: 0, fire: 1, done: 2 } as const;
export const FIRE_MAX = 1.2;
export const FIRE_TICK = .15;
export const FIRE_TAIL = .35;
/** Her mouth over her feet (181 tall, facing right), and the plume: FIRE_REACH long, a thread at her lips
 *  (half-height FIRE_HALF0) that widens ever faster to a billow FIRE_HALF1 half-high at the far end. Its centre line
 *  leaves her mouth angled down (FIRE_DIP per px) and curls back up along its length (FIRE_CURL), so the middle
 *  licks the floor where her dough lies and the tip rises. One shape for the hit (game/saaya.ts) and the picture. */
export const FIRE_MOUTH = { x: 30, y: 142 } as const;
export const FIRE_REACH = 260;
export const FIRE_HALF0 = 5;
export const FIRE_HALF1 = 92;
export const FIRE_DIP = .5;
export const FIRE_CURL = .42;
/** The plume at fraction u (0 at the lips, 1 at the tip) of `len`: the centre's drop below the mouth (y down), and
 *  the half-height there. The half-height grows as u^1.6, so it stays a thread for a while and then blooms. */
export function plumeAt(u: number, len = FIRE_REACH): { dy: number; half: number } {
  const v = Math.min(1, Math.max(0, u));
  return { dy: len * (FIRE_DIP * v - FIRE_CURL * v * v), half: (FIRE_HALF0 + (FIRE_HALF1 - FIRE_HALF0) * v ** 1.6) * len / FIRE_REACH };
}
/** 山吹烘焙坊，营业中！: a.mode — the lunge, the bake (kneading, the oven, the push, the roast: timed from the catch
 *  by the BAKE_* marks below), done after 叮; or the whiff. */
export const BAKE = { lunge: 0, bake: 1, done: 2, whiff: 3 } as const;
/** Seconds from the catch: the three presses, the oven in, pushed in, roasting, and 叮. */
export const BAKE_LUNGE = .3;
export const BAKE_PRESS = [.14, .44, .74] as const;
export const BAKE_OVEN_AT = .95;
export const BAKE_OVEN_SLIDE = .3;
export const BAKE_PUSH_AT = BAKE_OVEN_AT + BAKE_OVEN_SLIDE;
export const BAKE_PUSH = .25;
export const BAKE_ROAST_AT = BAKE_PUSH_AT + BAKE_PUSH;
export const BAKE_ROASTS = [.2, .5] as const;
export const BAKE_DING = BAKE_ROAST_AT + .72;
export const BAKE_TAIL = .5;
export const BAKE_WHIFF = .6;
/** The 'knead' mod on the one being baked counts this down; the squash reads it. */
export const BAKE_SPAN = BAKE_DING + .05;
/** The oven: drawn OVEN_W wide, its middle this far past the foe from her. */
export const OVEN_W = 230;
export const OVEN_GAP = 96;
/** Rolled flat: this tall and this wide at the end of the third press. */
export const KNEAD_FLAT = { x: 1.35, y: .35 } as const;
/** Pressed into dough: three presses (down, back up with a bounce), the third leaves them flat until the oven pops. */
export function kneadSquash(f: Fighter): { x: number; y: number } | undefined {
  const m = f.mods.find(x => x.kind === 'knead' && x.left > 0);
  if (!m) return undefined;
  const t = BAKE_SPAN - m.left;
  // The press under way: the last one whose push down has begun (each push takes .06 s).
  let i = -1;
  for (let k = 0; k < BAKE_PRESS.length; k++) if (t >= BAKE_PRESS[k] - .06) i = k;
  if (i < 0) return undefined;
  const at = BAKE_PRESS[i];
  const down = Math.min(1, (t - (at - .06)) / .06);
  if (i === BAKE_PRESS.length - 1) return { x: 1 + (KNEAD_FLAT.x - 1) * down, y: 1 - (1 - KNEAD_FLAT.y) * down };
  if (t < at) return { x: 1 + .27 * down, y: 1 - .45 * down };
  // Back up past 1 and settle: a dough bounce.
  const back = Math.min(1, (t - at) / .16);
  const y = .55 + .45 * back + .1 * Math.sin(back * Math.PI);
  return { x: 1 + (1 - y) * .6, y };
}
/** The squash a body wears right now: 正坐 or the dough. */
/** 我的心是巧克力螺: rolled flat under the giant cornet — pressed down fast, and it stays down until the mod lifts. */
export function flatSquash(f: Fighter): { x: number; y: number } | undefined {
  const m = f.mods.find(x => x.kind === 'flat' && x.left > 0);
  if (!m) return undefined;
  const k = Math.min(1, Math.max(0, RIMI_ROLL.flat - m.left) / RIMI_FLAT.ease);
  return { x: 1 + (RIMI_FLAT.x - 1) * k, y: 1 - (1 - RIMI_FLAT.y) * k };
}
export function bodySquash(f: Fighter): { x: number; y: number } | undefined {
  return lectureSquash(f) ?? kneadSquash(f) ?? flatSquash(f) ?? squeezeSquash(f) ?? tensoraSquash(f);
}


/* ---- LOCK（朝日六花）: shared by src/game/lock.ts, the cell picks below and render/lockFx.ts ---- */
/** 限制器解除: after the cast's start, the throw cell holds this long (the flash) before the stage pose. */
export const LOCK_UNSEAL_FLASH = .14;
/** 护六出动: her hop back, MASKING's ride (speed px/s, how far behind her he starts, half-width the bike
 *  hits on, the longest ride). */
export const LOCK_HOP = .34;
export const LOCK_RIDE = { speed: 980, back: 170, reach: 74, time: .9 } as const;
/** 少女乐团大时代: the timeline on the attack clock. The intro (glasses off) only plays from street clothes;
 *  cast in costume, the clock starts at `intro`. */
export const LOCK_LIVE = { intro: .4, inhale: .18, scream: .55, bang: .26, bangs: 5, star: .32, bow: .6, settle: .32 } as const;
export const LOCK_LIVE_SCREAM = LOCK_LIVE.intro + LOCK_LIVE.inhale;
export const LOCK_LIVE_BANGS = LOCK_LIVE_SCREAM + LOCK_LIVE.scream;
export const LOCK_LIVE_STAR = LOCK_LIVE_BANGS + LOCK_LIVE.bang * LOCK_LIVE.bangs;
export const LOCK_LIVE_BOW = LOCK_LIVE_STAR + LOCK_LIVE.star;
export const LOCK_LIVE_END = LOCK_LIVE_BOW + LOCK_LIVE.bow + LOCK_LIVE.settle;
/** Within one headbang, the head goes down (the hit) this far into the beat. */
export const LOCK_BANG_HIT = .45;
/** The Galaxy 开业 bands, then her own: one colour per headbang (bands.ts). */
export const LOCK_BAND_COLORS = ['#4455BB', '#FFEE22', '#EE0022', '#FF5522', '#CC0000'] as const;
/** The special cells: U and I columns are street clothes; U's last cell, the O column and L are the stage outfit. */
function lockLiveCell(t: number): Clip {
  if (t < LOCK_LIVE.intro) return at('special', 0, t < LOCK_LIVE.intro * .55 ? 0 : 1);
  if (t < LOCK_LIVE_SCREAM) return at('special', 2, 0);
  if (t < LOCK_LIVE_BANGS) return at('special', 3, 0);
  if (t < LOCK_LIVE_STAR) {
    const k = ((t - LOCK_LIVE_BANGS) / LOCK_LIVE.bang) % 1;
    return at('special', 3, k < LOCK_BANG_HIT ? 2 : 1);
  }
  if (t < LOCK_LIVE_BOW) return at('special', 3, 2);
  return at('special', 2, t < LOCK_LIVE_BOW + LOCK_LIVE.bow ? 1 : 2);
}

export function clipFor(f: Fighter): Clip {
  // 有必要说教一下呢: whoever is being lectured sits it out on the standing cell (squashed by spriteView).
  if (!f.attack && f.mods.some(m => (m.kind === 'lecture' || m.kind === 'knead' || m.kind === 'flat') && m.left > 0)) return loco('idle');
  if (f.attack) {
    // 狂化: ground J/K read the frenzy sheet. A king or box reskin keeps the common cells and swaps the image.
    const crowned = f.data.view.kind === 'sprite' && (!!f.data.view.king || !!f.data.view.box);
    if (f.frenzy > 0 && !crowned && f.attack.index <= 1 && !f.attack.skill.air) {
      const [col, row] = soyoFrenzyFrame(f.attack.index === 0 ? 'light' : 'heavy', f.attack.t, f.attack.skill);
      return { sheet: 'frenzy', col, row, sx: col * CELL, sy: row * CELL };
    }
    if (f.attack.skill.fx === 'flurry' || f.attack.skill.fx === 'mega')
      return at('special', f.attack.index - 2, volleyRow(f.attack.t, f.attack.skill));
    if (f.attack.skill.fx === 'drums') return at('special', f.attack.index - 2, drumRow(f.attack.t, f.attack.skill.duration));
    // 左右开弓: strike / raised on every beat; the throw is the third cell; a roll held out lies her down.
    if (f.attack.skill.fx === 'stick-roll') {
      const a = f.attack, mode = a.mode ?? ROLL.roll;
      if (mode === ROLL.slump) return loco('down');
      if (mode === ROLL.throw || mode === ROLL.tired) return at('special', a.index - 2, 2);
      return at('special', a.index - 2, rollRow(a.t, a.skill.start, a.shots));
    }
    // 蹭热度: stick up on the lunge, the arm round their shoulder as she catches them, then the peace sign for the photo.
    if (f.attack.skill.fx === 'selfie') {
      const a = f.attack, mode = a.mode ?? SELFIE.lunge;
      if (mode === SELFIE.lunge) return at('special', a.index - 2, 0);
      return at('special', a.index - 2, mode === SELFIE.held && a.t < a.tossAt + SELFIE_HOOK ? 1 : 2);
    }
    if (f.attack.skill.fx === 'nyamu-paw') return at('special', f.attack.index - 2, pawRow(f.attack.t, f.attack.skill.start, f.attack.mode ?? PAW.pose));
    if (f.attack.skill.fx === 'happymusic') return at('special', f.attack.index - 2, musicRow(f.attack.t, f.attack.skill.duration));
    // 起死开战: the same seated loop — three cells alternate hands over the cast.
    if (f.attack.skill.fx === 'war') return at('special', f.attack.index - 2, musicRow(f.attack.t, f.attack.skill.duration));
    if (f.attack.skill.fx === 'chord') return at('special', f.attack.index - 2, chordRow(f.attack.t, f.attack.skill.duration));
    if (f.attack.skill.fx === 'riff') return at('special', f.attack.index - 2, riffRow(f.attack.t, f.attack.skill.duration));
    if (f.attack.skill.fx === 'sing') return at('special', f.attack.index - 2, singRow(f.attack.t, f.attack.skill.start, f.attack.skill.duration));
    if (f.attack.skill.fx === 'groove') return at('special', f.attack.index - 2, grooveRow(f.attack.t, f.attack.skill.duration));
    if (f.attack.skill.fx === 'change') return at('special', f.attack.index - 2, changeRow(f.attack.t, f.attack.skill.start, f.attack.skill.duration));
    if (f.attack.skill.fx === 'compose') return at('special', f.attack.index - 2, composeRow(f.attack.t, f.attack.skill.start, f.attack.skill.duration));
    if (f.attack.skill.fx === 'parfait') return at('special', f.attack.index - 2, parfaitRow(f.attack.t, f.attack.skill.start, f.attack.skill.duration));
    if (f.attack.skill.fx === 'flash') return at('special', f.attack.index - 2, flashRow(f.attack.t, f.attack.skill.start, f.attack.skill.duration));
    if (f.attack.skill.fx === 'heart') return at('special', f.attack.index - 2, heartRow(f.attack.t, f.attack.skill.start));
    if (f.attack.skill.fx === 'wink') return at('special', f.attack.index - 2, heartRow(f.attack.t, f.attack.skill.start));
    if (f.attack.skill.fx === 'crown') return at('special', f.attack.index - 2, volleyRow(f.attack.t, f.attack.skill));
    if (f.attack.skill.fx === 'world') return manaWorldFrame(f.attack.t, f.attack.skill);
    if (f.attack.skill.fx === 'poem') return at('special', f.attack.index - 2, poemRow(f.attack.t, f.attack.skill.start));
    if (f.attack.skill.fx === 'star') return at('special', f.attack.index - 2, volleyRow(f.attack.t, f.attack.skill));
    if (f.attack.skill.fx === 'rabbit' || f.attack.skill.fx === 'kiss' || f.attack.skill.fx === 'hug' || f.attack.skill.fx === 'half' || f.attack.skill.fx === 'king' || f.attack.skill.fx === 'wolf') {
      const t = f.attack.t, s = f.attack.skill;
      const row = t < s.start ? 0 : t >= s.duration - .22 ? 2 : 1;
      return at('special', f.attack.index - 2, row);
    }
    // 十米迷路 (src/game/kanon.ts): looking round, the first unsure stride, then her own walk cycle while she wanders
    // (a.mode 1), then 「呼诶？」.
    if (f.attack.skill.fx === 'kanon-lost') {
      const a = f.attack;
      if (a.mode === 1 && a.t - a.tossAt < .12) return at('special', 0, 1);
      if (a.mode === 1) return loco((['run0', 'run1', 'run2', 'run3'] as const)[Math.floor((a.t - a.tossAt) * 11) % 4]);
      return at('special', 0, a.mode === 2 ? 2 : 0);
    }
    // 水母之海: arms open, then hugging the cushion for the whole sea, looking up as the big one comes down.
    if (f.attack.skill.fx === 'kanon-sea') {
      const a = f.attack;
      return at('special', 3, a.t < a.skill.start ? 0 : (a.mode ?? 0) >= 1 ? 2 : 1);
    }
    if (f.attack.skill.fx === 'vow') return at('special', f.attack.index - 2, vowRow(f.attack.t, f.attack.tossAt));
    if (f.attack.skill.fx === 'riot') {
      const s = f.attack.skill;
      if (f.attack.t < s.start) return at('special', 3, 0);
      const cell = riotCell(f.attack.t, s.start);
      return at('world', cell % 4, Math.floor(cell / 4));
    }
    if (f.attack.skill.fx === 'bushido') return bushidoClip(f.attack.t, f.attack.skill);
    if (f.attack.skill.fx === 'iaido') {
      const a = f.attack, s = a.skill;
      const mode = a.mode ?? IAIDO_PHASE.pending;
      if (mode === IAIDO_PHASE.pending || mode === IAIDO_PHASE.stance) return at('special', 0, 0);
      // 剑道三连: each of the three beats replays the whole cut column (windup / hit / recover),
      // so the tap reads as three quick swings instead of one held pose.
      const start = mode === IAIDO_PHASE.tap ? IAIDO_DECIDE : a.tossAt;
      const interval = mode === IAIDO_PHASE.tap ? IAIDO_GAP : IAIDO_WAVE_GAP;
      return at('special', 0, volleyRow(a.t, { start, duration: s.duration, count: IAIDO_HITS, interval }));
    }
    if (f.attack.skill.fx === 'tea') {
      const a = f.attack;
      if ((a.mode ?? TEA_PHASE.lunge) === TEA_PHASE.lunge) return at('special', 1, 0);
      if (a.mode === TEA_PHASE.whiff || a.t >= a.skill.duration - TEA_RECOVER) return at('special', 1, 2);
      return at('special', 1, 1);
    }
    if (f.attack.skill.fx === 'cloak') {
      const t = f.attack.t, s = f.attack.skill;
      const row = t < s.start ? 0 : t < s.start + .4 ? 1 : 2;
      return at('special', 2, row);
    }
    if (f.attack.skill.fx === 'spin') {
      const t = f.attack.t, s = f.attack.skill;
      const row = t < s.start ? 0 : t >= s.duration - .26 ? 2 : 1;
      return at('special', f.attack.index - 2, row);
    }
    // 脸靠的太近了: the generic active window is capped at .1s, which hides the scream pose.
    // Hold the hit cell through the wave instead, leaving a fixed settle tail.
    if (f.attack.skill.fx === 'tsun') {
      const t = f.attack.t, s = f.attack.skill;
      const row = t < s.start ? 0 : t >= s.duration - .3 ? 2 : 1;
      return at('special', f.attack.index - 2, row);
    }
    if (f.attack.skill.fx === 'crash') {
      const a = f.attack, s = a.skill;
      return at('special', a.index - 2, crashRow(a.t, a.tossAt, a.shots, s.start, s.duration, s.interval ?? .22));
    }
    // 燃尽: the generic active window is capped at .1s. Hold the slam cell half again as long.
    if (f.attack.skill.fx === 'burnout') {
      const t = f.attack.t, s = f.attack.skill;
      const activeLen = Math.min(.1, (s.duration - s.start) * .4) * 1.5;
      const row = t < s.start ? 0 : t < s.start + activeLen ? 1 : 2;
      return at('special', f.attack.index - 2, row);
    }
    // 好痛……♡: lying in the act is the first cell. A sprung trap shows the strike, then the settle;
    // an act nobody fell for goes straight to getting up.
    if (f.attack.skill.fx === 'feign') {
      const a = f.attack, s = a.skill;
      const row = a.mode === 1 ? (a.t < a.tossAt + FEIGN_STRIKE ? 1 : 2) : a.t < s.start ? 0 : 2;
      return at('special', a.index - 2, row);
    }
    // 康乃馨盛开之日: hands folded, the tip back into the coffin, then the step out with a sigh.
    if (f.attack.skill.fx === 'coffin') {
      const t = f.attack.t, s = f.attack.skill;
      const row = t < s.start ? 0 : t < s.duration - COFFIN_OUT ? 1 : 2;
      return at('special', f.attack.index - 2, row);
    }
    // ……来练习吧: the downstroke and the lifted hand trade places on every strum.
    if (f.attack.skill.fx === 'practice') return at('special', f.attack.index - 2, practiceRow(f.attack.t, f.attack.skill.start));
    // 精准踩雷: the step and the reach, the hand on their shoulder until the mine goes, then upright.
    if (f.attack.skill.fx === 'landmine') {
      const a = f.attack, s = a.skill;
      const row = a.t < s.start ? 0 : a.mode === 1 || (a.mode === 2 && a.t < a.tossAt + MINE_FUSE + MINE_HOLD) ? 1 : 2;
      return at('special', a.index - 2, row);
    }
    // 安可是主唱的: the 'please' holds through the calls and the dark face; the run trades the two
    // sprint cells; the run home from the other side is the common run.
    if (f.attack.skill.fx === 'encore') {
      const a = f.attack, mode = a.mode ?? ENCORE.crowd;
      if (mode === ENCORE.dash) return at('special', a.index - 2, 1 + (Math.floor(a.t * 12) % 2));
      if (mode === ENCORE.back || mode === ENCORE.gone) return loco(RUN_FRAMES[Math.floor(a.t * 8) % 4]);
      return at('special', a.index - 2, 0);
    }
    // 表面烤得很漂亮: the smiling glide holds the first cell through the pat; the cut, then the settle.
    if (f.attack.skill.fx === 'puff-cut') {
      const a = f.attack, mode = a.mode ?? PUFF.glide;
      if (mode === PUFF.glide || (mode === PUFF.beat && a.liftAt <= 0)) return at('special', a.index - 2, 0);
      return at('special', a.index - 2, a.liftAt > 0 && a.t < a.liftAt + PUFF_CUT ? 1 : 2);
    }
    // 才没有在撒谎: the finger on the earlobe; the palms (the knee replays the strike cell); the settle.
    if (f.attack.skill.fx === 'earlobe') {
      const a = f.attack, s = a.skill, mode = a.mode ?? EAR.act;
      if (mode === EAR.caught) return at('special', a.index - 2, a.t < a.tossAt + EAR_KNEE + EAR_HOLD ? 1 : 2);
      if (mode === EAR.palm) return at('special', a.index - 2, a.t < a.tossAt + (EAR_PALM_HITS - 1) * EAR_PALM_GAP + EAR_SOLO ? 1 : 2);
      return at('special', a.index - 2, a.t < s.start ? 0 : 2);
    }
    // 世界如此广阔: hands together through the prayer and the dash; arms wide while it all goes off.
    if (f.attack.skill.fx === 'wide-world') {
      const a = f.attack, mode = a.mode ?? WIDE.pray;
      return at('special', a.index - 2, mode === WIDE.held ? 1 : mode === WIDE.tail ? 2 : 0);
    }
    // 过家家到此为止: the bow, the cut, then she stands with her back to them, head bowed, through the
    // goodbye; the finger on the earlobe is borrowed from her O column.
    if (f.attack.skill.fx === 'playhouse') {
      const a = f.attack, mode = a.mode ?? PLAY.bow;
      if (mode === PLAY.away) return at('special', a.index - 2, a.t < a.tossAt + PLAY_CUT_HOLD ? 1 : 2);
      if (mode === PLAY.ear) return at('special', 2, 0);
      return at('special', a.index - 2, mode === PLAY.bow ? 0 : mode === PLAY.dash ? 1 : 2);
    }
    // 千樱梨登场: the crouch; in the air the common jump; the landing pose held through the quake; hands on hips.
    if (f.attack.skill.fx === 'chieri-entrance') {
      const a = f.attack, mode = a.mode ?? ENTRANCE.crouch;
      if (mode === ENTRANCE.air) return loco('jump');
      if (mode === ENTRANCE.land) return at('special', a.index - 2, a.t < a.liftAt + ENTRANCE_QUAKE ? 1 : 2);
      return at('special', a.index - 2, 0);
    }
    // 千樱梨樱桃炸弹: stamping and shaking through the fuse; the shout as it goes off; hands on hips, out of breath.
    if (f.attack.skill.fx === 'cherry-bomb') {
      const a = f.attack, s = a.skill;
      // a.liftAt is the blast (0 until it goes off; a held fuse keeps the clock pinned just under the start).
      if (a.liftAt <= 0) return at('special', a.index - 2, 0);
      return at('special', a.index - 2, a.t < a.liftAt + CHERRY_SHOUT ? 1 : 2);
    }
    // 千樱梨联盟集合: the cupped-hands call holds through the pull (and through a call nobody answers); the
    // drum beats trade the strike and the raised sticks; the crossed sticks after the cymbal.
    if (f.attack.skill.fx === 'chieri-assemble') {
      const a = f.attack, mode = a.mode ?? ASSEMBLE.call;
      if (mode === ASSEMBLE.drum) return at('special', a.index - 2, ((a.t - a.tossAt) / ASSEMBLE_BEAT) % 1 < .5 ? 1 : 2);
      if (mode === ASSEMBLE.done) return at('special', a.index - 2, 2);
      return at('special', a.index - 2, 0);
    }
    // 躲到你身后: hunched scuttle; the crouch behind their back; the reflex punch; then the heavy settle.
    if (f.attack.skill.fx === 'yomogi-hide') {
      const a = f.attack, mode = a.mode ?? HIDE.sneak;
      if (mode === HIDE.hide) return at('special', a.index - 2, 1);
      if (mode === HIDE.punch) return a.t < a.liftAt + HIDE_PUNCH ? at('special', a.index - 2, 2) : at('common', NORMAL.heavy.c + 2, NORMAL.heavy.r);
      return at('special', a.index - 2, 0);
    }
    // 拳化为掌: the fist drawn back; the open-hand slap, or the common heavy strike for a held fist; staring at the hand.
    if (f.attack.skill.fx === 'yomogi-palm') {
      const a = f.attack, s = a.skill;
      if (a.t < s.start) return at('special', a.index - 2, 0);
      if (a.t < s.start + PALM_HIT) return a.mode === PALM_FIST ? at('common', NORMAL.heavy.c + 1, NORMAL.heavy.r) : at('special', a.index - 2, 1);
      return at('special', a.index - 2, 2);
    }
    // 人体感应雷达: curled up; springing up screaming as it goes off; weak at the knees after (or after nobody came).
    if (f.attack.skill.fx === 'yomogi-radar') {
      const a = f.attack, mode = a.mode ?? RADAR.crouch;
      if (mode === RADAR.crouch) return at('special', a.index - 2, 0);
      if (mode === RADAR.burst && a.t < a.liftAt + RADAR_BURST) return at('special', a.index - 2, 1);
      return at('special', a.index - 2, 2);
    }
    // 想象吧，变强的我: eyes shut, fists tight while the shadow rises; the scream when she sees it; then she hides
    // (the U crouch) while it fights for her; the oxygen can at the end.
    if (f.attack.skill.fx === 'yomogi-shadow') {
      const a = f.attack, mode = a.mode ?? SHADOW.rise;
      if (mode === SHADOW.rise) return at('special', a.index - 2, 0);
      if (mode === SHADOW.scare) return at('special', a.index - 2, 1);
      if (mode === SHADOW.done) return at('special', a.index - 2, 2);
      return at('special', 0, 1);
    }
    // 悬浮呆毛回旋 / 最大音量: the default three phases. 虹色神速滚奏: ready; the roll (one cell, the rest is fx); the crash.
    // 繁星的起拍: the count-in; striking on the beat; the stick up after the big star.
    if (f.attack.skill.fx === 'nijika-roll') {
      const a = f.attack;
      return at('special', a.index - 2, a.t < a.skill.start ? 0 : a.t < NIJIKA_ROLL.crash ? 1 : 2);
    }
    if (f.attack.skill.fx === 'nijika-star') {
      const t = f.attack.t, S = NIJIKA_STARRY;
      return at('special', f.attack.index - 2, t < S.strike ? 0 : t < S.big + S.bigFall ? 1 : 2);
    }
    // 封缄之印: the default three phases. 恕难从命: the open book through the window; the refusal; the book lowered.
    // 三重祷言: hands together while she prays; the release; settling. 圣典裁决: the charter raised; commanding; closing it.
    if (f.attack.skill.fx === 'shiori-refuse') {
      const a = f.attack, mode = a.mode ?? REFUSE.wait;
      if (mode === REFUSE.push) return at('special', a.index - 2, 1);
      return at('special', a.index - 2, mode === REFUSE.wait && a.t < a.skill.start ? 0 : 2);
    }
    if (f.attack.skill.fx === 'shiori-prayer') {
      const a = f.attack, mode = a.mode ?? PRAYER.pray;
      if (mode === PRAYER.pray) return at('special', a.index - 2, 0);
      return at('special', a.index - 2, a.t < a.skill.start + (mode === PRAYER.tome ? SHIORI_PRAYER.fall + .1 : .28) ? 1 : 2);
    }
    if (f.attack.skill.fx === 'shiori-charter') {
      const t = f.attack.t, S = SHIORI_CHARTER;
      return at('special', f.attack.index - 2, t < S.raise ? 0 : t < S.close ? 1 : 2);
    }
    // 经线·天降: the hand up while a thread is lit; the arm swept down at each crash; settled after the last.
    // 纬线·横贯: the arm drawn across; the sweep out; settling. 收线: the hand drawn back; thrust out while the thread
    // flies; the yank back once it holds (or snaps). 万象停织: arms spreading; arms wide through the stopped time; the
    // hands lowered after the tear.
    if (f.attack.skill.fx === 'orimoe-warp') {
      const t = f.attack.t, S = ORIMOE_WARP;
      const last = S.tell.length - 1;
      if (t >= S.tell[last] + S.fall[last] + S.swipe) return at('special', f.attack.index - 2, 2);
      let row = 0;
      for (let i = 0; i < S.tell.length; i++) {
        const crash = S.tell[i] + S.fall[i];
        if (t >= crash && t < crash + S.swipe) row = 1;
      }
      return at('special', f.attack.index - 2, row);
    }
    if (f.attack.skill.fx === 'orimoe-weft') {
      const t = f.attack.t;
      return at('special', f.attack.index - 2, t < ORIMOE_WEFT.run ? 0 : t < ORIMOE_WEFT.run + .38 ? 1 : 2);
    }
    if (f.attack.skill.fx === 'orimoe-reel') {
      const a = f.attack, mode = a.mode ?? REEL.fly;
      return at('special', a.index - 2, a.t < a.skill.start ? 0 : mode === REEL.fly ? 1 : 2);
    }
    if (f.attack.skill.fx === 'orimoe-weave') {
      const t = f.attack.t, S = ORIMOE_WEAVE;
      return at('special', f.attack.index - 2, t < S.stop ? 0 : t < S.rip + .1 ? 1 : 2);
    }
    // 阳角光环 / 变好吃的咒语: the default three phases. 逃跑的吉他手: running off; the rush back; the sheepish laugh
    // (held through the wait and after). 撑住舞台的即兴: the guitar held in the spotlight; the solo; the arm up at the burst.
    if (f.attack.skill.fx === 'kita-flee') {
      const a = f.attack, mode = a.mode ?? FLEE.start;
      return at('special', a.index - 2, mode === FLEE.rush ? 1 : mode === FLEE.wait || mode === FLEE.done ? 2 : 0);
    }
    if (f.attack.skill.fx === 'kita-solo') {
      const t = f.attack.t, S = KITA_SOLO;
      return at('special', f.attack.index - 2, t < S.play ? 0 : t < S.cheer ? 1 : 2);
    }
    // 路边的野草: squatting to pull the weed; chewing it; the bitter swallow. 下次一定还: hands together, asking; the palm
    // out, taking it; pocketing it. 怪人是夸奖: arms folded, aloof; the chop; the pleased little smile after.
    // 倾家荡产的低音: head down on the bass; the big pluck; pockets turned out.
    if (f.attack.skill.fx === 'ryo-grass') {
      const t = f.attack.t;
      return at('special', 0, t < RYO_GRASS.pluck ? 0 : t < RYO_GRASS.chew ? 1 : 2);
    }
    if (f.attack.skill.fx === 'ryo-borrow') {
      const mode = f.attack.mode ?? BORROW.reach;
      return at('special', 1, mode === BORROW.reach ? 0 : mode === BORROW.held ? 1 : 2);
    }
    if (f.attack.skill.fx === 'ryo-weird') {
      const mode = f.attack.mode ?? WEIRD.wait;
      return at('special', 2, mode === WEIRD.wait ? 0 : mode === WEIRD.strike ? 1 : 2);
    }
    if (f.attack.skill.fx === 'ryo-broke') {
      const t = f.attack.t, S = RYO_BROKE;
      return at('special', 3, t < S.pluck ? 0 : t < S.broke ? 1 : 2);
    }
    // 又想逃了？: turning away and off; the look back; standing. 快拿去扔掉！ / 微醺醉拳: the default three phases.
    // 空之箱: holding the guitar; singing; the bow.
    if (f.attack.skill.fx === 'momoka-past') {
      const a = f.attack, s = f.attack.skill;
      return at('special', a.index - 2, a.t < s.start + MOMOKA_PAST.run ? 0 : a.t < s.duration - .12 ? 1 : 2);
    }
    if (f.attack.skill.fx === 'momoka-box') {
      const t = f.attack.t, S = MOMOKA_BOX;
      return at('special', f.attack.index - 2, t < S.box ? 0 : t < S.bow ? 1 : 2);
    }
    // 别想走: the crane stance; the pounce and the lock; the throw (or the sprawl of a miss). 笑容满面: the closed-eye
    // smile over the stomp; the elbow; the smile after. 手刀架挡: the crossed guard; the chops; the hands lowered.
    // 找到想做的事了: the script held up in the film; the beats; the look back.
    // 最神速的脚脚: stamping on the spot; the run; the skid. 坏人类！: puffed up; the cry (held); the sniffle.
    if (f.attack.skill.fx === 'tensora-dash') return at('special', f.attack.index - 2, f.attack.mode ?? TENSORA_DASH_MODE.wind);
    // 安眠护送: pointing up through the call; the hop onto the dog; hands on hips once she is off it (the ride itself is ride.png).
    if (f.attack.skill.fx === 'morpheus-ride') {
      const mode = f.attack.mode ?? MORPHEUS_RIDE_MODE.call;
      return at('special', f.attack.index - 2, mode === MORPHEUS_RIDE_MODE.call ? 0 : mode === MORPHEUS_RIDE_MODE.done ? 2 : 1);
    }
    if (f.attack.skill.fx === 'tensora-wail') {
      const a = f.attack, s = a.skill;
      return at('special', a.index - 2, a.t < s.start ? 0 : a.t < s.start + TENSORA_WAIL.cry ? 1 : 2);
    }
    if (f.attack.skill.fx === 'subaru-catch') {
      const a = f.attack, mode = a.mode ?? SUBARU_CATCH.stance;
      if (mode === SUBARU_CATCH.stance) return at('special', a.index - 2, 0);
      if (mode === SUBARU_CATCH.whiff) return at('special', a.index - 2, 1);
      return at('special', a.index - 2, mode === SUBARU_CATCH.lock && a.shots === 0 ? 1 : 2);
    }
    if (f.attack.skill.fx === 'subaru-smile') {
      const t = f.attack.t, S = SUBARU_SMILE;
      return at('special', f.attack.index - 2, t < S.elbow ? 0 : t < S.elbow + .22 ? 1 : 2);
    }
    if (f.attack.skill.fx === 'subaru-guard') {
      const a = f.attack, mode = a.mode ?? SUBARU_GUARD.wait;
      if (mode === SUBARU_GUARD.wait) return at('special', a.index - 2, 0);
      if (mode === SUBARU_GUARD.idle) return at('special', a.index - 2, 2);
      return at('special', a.index - 2, a.t < a.tossAt + SUBARU_CHOP.chops[2] + .12 ? 1 : 2);
    }
    if (f.attack.skill.fx === 'subaru-film') {
      const t = f.attack.t, S = SUBARU_FILM;
      return at('special', f.attack.index - 2, t < S.flood ? 0 : t < S.bow ? 1 : 2);
    }
    // 海老冢智: U 拿去吃掉！ / I 少主，上！ / O 给我重练！ use the default three phases;
    // L 心象的分形 holds the keyboard prep until the first pillar, plays through the crystal burst, then looks away.
    if (f.attack.skill.fx === 'tomo-fractal') {
      const t = f.attack.t, F = TOMO_FRACTAL;
      return at('special', f.attack.index - 2, t < F.pillars[0] ? 0 : t < F.bow ? 1 : 2);
    }
    // 卢帕: U 特盛急送 follows wind / run / brake mode; I 芳心快门 & O 酒胆无忌 use default three phases;
    // L 因此才需要摇滚 holds bass prep until dashStart, rushes & slaps through bow, then smiles relaxed.
    if (f.attack.skill.fx === 'rupa-rush') return at('special', f.attack.index - 2, f.attack.mode ?? RUPA_RUSH_MODE.wind);
    if (f.attack.skill.fx === 'rupa-bass') {
      const t = f.attack.t, B = RUPA_BASS;
      return at('special', f.attack.index - 2, t < B.dashStart ? 0 : t < B.bow ? 1 : 2);
    }
    // 吸顶灯乱舞 / 正义之刺: the default three phases. 绝不低头: chest out and glaring; the slap (or the shove); the
    // shake of the hand after. 雨夜嘶吼: both hands on the mic; leaning into the scream; the little finger up.
    if (f.attack.skill.fx === 'nina-stand') {
      const a = f.attack, mode = a.mode ?? NINA_STAND.wait;
      if (mode === NINA_STAND.wait) return at('special', a.index - 2, 0);
      return at('special', a.index - 2, a.t < a.tossAt + NINA_STAND_TIME.lunge + .18 ? 1 : 2);
    }
    if (f.attack.skill.fx === 'nina-scream') {
      const t = f.attack.t, S = NINA_SCREAM;
      return at('special', f.attack.index - 2, t < S.grab ? 0 : t < S.pinky ? 1 : 2);
    }
    // 吉他英雄: alternate both guitar frames until the stage dive takes over.
    if (f.attack.skill.fx === 'bocchi-hero') {
      const a = f.attack;
      if ((a.mode ?? BOCCHI_HERO.play) !== BOCCHI_HERO.play) return at('special', a.index - 2, 2);
      const beat = bocchiSoloBeat(a);
      return at('special', a.index - 2, beat >= 0 && beat % 1 < .5 ? 1 : 0);
    }
    // 崩坏: the pose is hidden under the scribble; the last moment is her standing cell.
    if (f.attack.skill.fx === 'bocchi-crumble') return loco('idle');
    // 完熟芒果 / 下北泽槌子蛇 / 给我点赞: going in, (hidden or holding), coming out.
    if (f.attack.skill.fx.startsWith('bocchi-')) {
      const t = f.attack.t, sk = f.attack.skill;
      return at('special', f.attack.index - 2, t < sk.start ? 0 : t >= sk.duration - BOCCHI_OUT ? 2 : 1);
    }
    // 神出鬼没: the crouch into the hole; up out of the far one; standing, dusting off.
    if (f.attack.skill.fx === 'tae-burrow') {
      const a = f.attack, mode = a.mode ?? BURROW.dig;
      return at('special', a.index - 2, mode === BURROW.done ? 2 : mode === BURROW.pop ? 1 : 0);
    }
    // 花园警察，出动！: cap pulled down on the lunge; the grab; the salute.
    if (f.attack.skill.fx === 'tae-police') {
      const a = f.attack, mode = a.mode ?? POLICE.lunge;
      return at('special', a.index - 2, mode === POLICE.done ? 2 : mode === POLICE.cuff || a.t >= a.skill.start ? 1 : 0);
    }
    // 欢迎来到兔子王国: the pat on the floor; the wave while the rabbits go; standing up.
    if (f.attack.skill.fx === 'tae-hop') {
      const a = f.attack, s = a.skill;
      const last = s.start + ((s.count ?? 5) - 1) * (s.interval ?? .2);
      return at('special', a.index - 2, a.t < s.start ? 0 : a.t < last + .18 ? 1 : 2);
    }
    // 花园兔王: pointing at the sky through the call and the warren; rising and kicking; the landing.
    if (f.attack.skill.fx === 'tae-warren') {
      const a = f.attack, mode = a.mode ?? WARREN.call;
      if (mode === WARREN.done) return at('special', a.index - 2, 2);
      return at('special', a.index - 2, mode === WARREN.rise || mode === WARREN.fall ? 1 : 0);
    }
    // 乖，摸摸头: the little step, one hand up; the pats; hands together.
    if (f.attack.skill.fx === 'saaya-pat') {
      const mode = f.attack.mode ?? PAT.reach;
      return at('special', f.attack.index - 2, mode === PAT.done ? 2 : mode === PAT.pat ? 1 : 0);
    }
    // 面团发酵中: kneading it in her hands; the low throw; brushing the flour off.
    if (f.attack.skill.fx === 'saaya-dough') {
      const a = f.attack, s = a.skill;
      return at('special', a.index - 2, a.t < s.start ? 0 : a.t < s.start + DOUGH_TOSS * .7 ? 1 : 2);
    }
    // 唐突喷火: the breath in; leaning in with the fire; a hand over her mouth.
    if (f.attack.skill.fx === 'saaya-fire') {
      const mode = f.attack.mode ?? FIRE.breathe;
      return at('special', f.attack.index - 2, mode === FIRE.done ? 2 : mode === FIRE.fire ? 1 : 0);
    }
    // 山吹烘焙坊，营业中！: the dash with both hands out; the palms pressing down (kneading, the push); hands out to the
    // oven while it roasts; dusting the flour off.
    if (f.attack.skill.fx === 'saaya-bake') {
      const a = f.attack, mode = a.mode ?? BAKE.lunge;
      if (mode === BAKE.done) return at('special', a.index - 2, 2);
      if (mode !== BAKE.bake) return at('special', a.index - 2, mode === BAKE.whiff && a.t >= a.skill.duration - BAKE_WHIFF * .5 ? 2 : 0);
      const el = a.t - a.tossAt;
      const pressing = el < BAKE_OVEN_AT || (el >= BAKE_PUSH_AT && el < BAKE_ROAST_AT);
      return at('special', a.index - 2, pressing ? 1 : 0);
    }
    // 牛込里美: each column picks its own row (rimiPath.ts rimiRow); the roll hides her body, the spit pops her out.
    if (f.attack.skill.fx.startsWith('rimi-')) {
      const a = f.attack, s = a.skill;
      return at('special', a.index - 2, rimiRow(s.fx, a.t, s.start, s.duration, a.mode, a.tossAt));
    }
    // 帐篷出行: hands over her head going in; crouched (under the tent); flinging it off — also the toss pose after.
    if (f.attack.skill.fx === 'rinko-tent') {
      const a = f.attack;
      if (a.mode === RINKO_TOSS.mode) return at('special', a.index - 2, 2);
      return at('special', a.index - 2, a.t < a.skill.start ? 0 : 1);
    }
    // 燐燐开花: frozen in the spotlight; hands down on the keys through the run and the roses; the small bow.
    if (f.attack.skill.fx === 'rinko-bloom') {
      const a = f.attack, m = a.mode ?? RINKO_BLOOM.fright;
      return at('special', a.index - 2, m === RINKO_BLOOM.fright ? 0 : m === RINKO_BLOOM.done || m === RINKO_BLOOM.miss ? 2 : 1);
    }
    // 元气辣妹☆: the low lean; the sweep only while she is still sliding; the V sign from the moment she stops.
    if (f.attack.skill.fx === 'lisa-gal') {
      const a = f.attack, s = a.skill;
      return at('special', a.index - 2, a.t < s.start ? 0 : a.t < s.start + LISA_GAL_TRAVEL ? 1 : 2);
    }
    // 不用说我也懂: the flick she answers a read with, then hands on hips; the cast itself is the stock three cells.
    if (f.attack.skill.fx === 'lisa-read' && f.attack.mode === LISA_READ.flick) {
      return at('special', f.attack.index - 2, f.attack.t < LISA_FLICK_HIT ? 1 : 2);
    }
    // 特制曲奇·隐藏风味: the cookie held up; the toss; hands at her mouth after — and the cup through the tea.
    if (f.attack.skill.fx === 'lisa-cookie') {
      const a = f.attack, s = a.skill;
      if (a.mode === LISA_COOKIE.tea) return at('special', a.index - 2, 2);
      return at('special', a.index - 2, a.t < s.start ? 0 : a.t < s.start + LISA_TOSS ? 1 : 2);
    }
    // 这张必火: the run with a hand out; the arm round them, phone up; looking at the phone.
    if (f.attack.skill.fx === 'toko-selfie') {
      const a = f.attack, mode = a.mode ?? TOKO_SELFIE.lunge;
      return at('special', a.index - 2, mode === TOKO_SELFIE.lunge ? 0 : mode === TOKO_SELFIE.held ? 1 : 2);
    }
    // 师父示范一下: the air-guitar stance; the big strum; looking back over her shoulder at 纱夜.
    if (f.attack.skill.fx === 'toko-mud') {
      const a = f.attack, s = a.skill;
      return at('special', a.index - 2, a.t < s.start ? 0 : a.t < s.start + TOKO_STRUM ? 1 : 2);
    }
    // 笑到你破防: the breath in; pointing and laughing; wiping a tear.
    if (f.attack.skill.fx === 'toko-laugh') {
      const a = f.attack, s = a.skill;
      return at('special', a.index - 2, a.t < s.start ? 0 : a.t < s.duration - .2 ? 1 : 2);
    }
    // 天上天下 本小姐独尊: hands on hips; one hand to the sky and one to the floor through every light; the hair flip.
    if (f.attack.skill.fx === 'toko-solo') {
      const a = f.attack;
      return at('special', a.index - 2, a.t < TOKO_SOLO_SKY - .2 ? 0 : a.t < TOKO_SOLO_TURN ? 1 : 2);
    }
    // 情人节收不完 is a plain three-phase cell (she is free once it is thrown). 无意义的旋律: the violin up; the mechanical
    // bow; eyes closed from the colour on.
    if (f.attack.skill.fx === 'rui-strings') {
      const a = f.attack;
      return at('special', a.index - 2, a.t < RUI_STRINGS[0] - .1 ? 0 : a.t < RUI_COLOR ? 1 : 2);
    }
    // 只是普通地路过: the crouch; the jump-out (the creep itself is the bush, her body hidden); the scare held after.
    if (f.attack.skill.fx === 'nanami-bush') {
      const a = f.attack, mode = a.mode ?? NANAMI_BUSH.creep;
      return at('special', a.index - 2, mode === NANAMI_BUSH.creep ? 0 : a.t < a.skill.duration - NANAMI_BUSH_TAIL * .5 ? 1 : 2);
    }
    // 一发命中，很普通吧？: both hands on the joystick until the claw lands; the little shake through the hang; the V after.
    if (f.attack.skill.fx === 'nanami-claw') {
      const a = f.attack, s = a.skill, mode = a.mode ?? NANAMI_CLAW.aim;
      return at('special', a.index - 2, a.t < s.start ? 0 : mode === NANAMI_CLAW.done ? 2 : 1);
    }
    // 我说了什么奇怪的话吗？: eyes closed, the head tilting; the remark; the serene smile after.
    if (f.attack.skill.fx === 'nanami-weird') {
      const a = f.attack, s = a.skill;
      return at('special', a.index - 2, a.t < s.start ? 0 : a.t < s.start + .25 ? 1 : 2);
    }
    // 不再假装普通: the hand at the hairpin; the brush through every stroke and the butterfly; the brush lowered.
    if (f.attack.skill.fx === 'nanami-paint') {
      const a = f.attack;
      return at('special', a.index - 2, a.t < NANAMI_PAINT_STROKES[0] - .15 ? 0 : a.t < NANAMI_PAINT_DONE ? 1 : 2);
    }
    // 忠犬追击: the crouch; her own run cycle, fast, while she chases; the dive; sitting up happy.
    if (f.attack.skill.fx === 'pareo-chase') {
      const a = f.attack, mode = a.mode ?? PAREO_CHASE.run;
      if (a.t < a.skill.start) return at('special', a.index - 2, 0);
      if (mode === PAREO_CHASE.run) return loco(RUN_FRAMES[Math.floor(a.t * 15) % 4]);
      return at('special', a.index - 2, mode === PAREO_CHASE.tackle && a.t < a.skill.duration - PAREO_CHASE_TAIL * .45 ? 1 : 2);
    }
    // 百变假发: the spin with a twin tail in hand; ta-da, hands at the new hair; the idol pose.
    if (f.attack.skill.fx === 'pareo-wig') {
      const a = f.attack, s = a.skill;
      return at('special', a.index - 2, a.t < s.start ? 0 : a.t < s.start + PAREO_WIG_POP ? 1 : 2);
    }
    // 献身飞踢: arms open; the flying kick; the little bow (or the sulk when nobody came).
    if (f.attack.skill.fx === 'pareo-kick') {
      const a = f.attack, mode = a.mode ?? PAREO_KICK.wait;
      if (mode === PAREO_KICK.kick) return at('special', a.index - 2, a.t < a.tossAt + PAREO_KICK_AIR ? 1 : 2);
      return at('special', a.index - 2, mode === PAREO_KICK.wait ? 0 : 2);
    }
    // 灰色重染: head down in the grey; looking up at the hand held out to her; the rush on her own J / K cells;
    // O's flying kick; the maid's bow.
    if (f.attack.skill.fx === 'pareo-gray') {
      const a = f.attack, t = a.t, G = PAREO_GRAY;
      if (t < G.line) return at('special', a.index - 2, 0);
      if (t < G.rush) return at('special', a.index - 2, 1);
      if (t < G.kick) {
        let i = 0;
        while (i < G.hits.length && t >= G.hits[i]) i++;
        if (i === 0) return loco(RUN_FRAMES[Math.floor(t * 18) % 4]);
        return at('common', i % 2 ? 3 : 6, 1);
      }
      if (t < G.bow) return at('special', 2, 1);
      return at('special', a.index - 2, 2);
    }
    // 高空微笑坠落: hand through the hair on the crouch; the jump cell up; arms crossed, eyes shut through the faint and
    // the drop; flat on the floor; up again on the bow.
    if (f.attack.skill.fx === 'kaoru-fall') {
      const m = f.attack.mode ?? KAORU_FALL.crouch, F = KAORU_FALL;
      if (m === F.crouch) return at('special', 0, 0);
      if (m === F.rise) return loco('jump');
      if (m === F.hang || m === F.drop) return at('special', 0, 1);
      if (m === F.lie) return loco('down');
      return at('special', 0, 2);
    }
    // 小猫咪亲卫队: arms open through the window; the hair flick while they charge; the hand on the chest after the swoon.
    if (f.attack.skill.fx === 'kaoru-fans') {
      const m = f.attack.mode ?? 0;
      return at('special', 2, m === 0 ? 0 : m === 1 ? 1 : 2);
    }
    // 虚幻蔷薇·终幕: pointing at them; her back turned on the snap through the storm; the curtain call.
    if (f.attack.skill.fx === 'kaoru-rose') {
      const t = f.attack.t, R = KAORU_ROSE;
      return at('special', 3, t < R.snap ? 0 : t < R.bow ? 1 : 2);
    }
    // 冰川夹心: hands out on the lunge; the little hop back out of the middle; wiping her brow.
    if (f.attack.skill.fx === 'tsugumi-squeeze') {
      const a = f.attack, mode = a.mode ?? TSUGUMI_SQUEEZE.lunge;
      return at('special', a.index - 2, mode === TSUGUMI_SQUEEZE.lunge ? 0 : mode === TSUGUMI_SQUEEZE.held ? 1 : 2);
    }
    // 平凡之星: hands together looking up; pointing at the sky through the fall; the small nod.
    if (f.attack.skill.fx === 'tsugumi-star') {
      const a = f.attack;
      return at('special', a.index - 2, a.t < TSUGUMI_STAR.point ? 0 : a.t < TSUGUMI_STAR.nod ? 1 : 2);
    }
    // 摇匀一杯摩卡: hands out on the lunge; the grip through the shaking; the brush-off after.
    if (f.attack.skill.fx === 'himari-shake') {
      const a = f.attack, mode = a.mode ?? HIMARI_SHAKE.lunge;
      return at('special', a.index - 2, mode === HIMARI_SHAKE.lunge ? 0 : mode === HIMARI_SHAKE.held ? 1 : 2);
    }
    // 一呼零应: fist at the chest through the three words; up in the air into the silence; then the slump.
    if (f.attack.skill.fx === 'himari-aao') {
      const a = f.attack, s = a.skill;
      return at('special', a.index - 2, a.t < s.start ? 0 : a.t < s.start + HIMARI_AAO_RAISE ? 1 : 2);
    }
    // 一呼百应: the breath; the fist up through every shout and every answer; turned round for the V.
    if (f.attack.skill.fx === 'himari-call') {
      const a = f.attack;
      return at('special', a.index - 2, a.t < HIMARI_CALL_A[0] - .05 ? 0 : a.t < HIMARI_CALL_TURN ? 1 : 2);
    }
    // 火男面具·潜入: the mask up to the face through the mask-on and the sneak; the punch from behind; the shake-off.
    if (f.attack.skill.fx === 'tomoe-mask') {
      const a = f.attack, mode = a.mode ?? TOMOE_SNEAK.mask;
      return at('special', a.index - 2, mode !== TOMOE_SNEAK.punch ? 0 : a.t < a.liftAt + .25 ? 1 : 2);
    }
    // 这句话要听多少遍: the reach; the hand on the wall; the sideburn.
    if (f.attack.skill.fx === 'tomoe-kabedon') {
      const a = f.attack, mode = a.mode ?? TOMOE_KABEDON.lunge;
      return at('special', a.index - 2, mode === TOMOE_KABEDON.lunge ? 0 : mode === TOMOE_KABEDON.held ? 1 : 2);
    }
    // 爱之深，责之切: the breath in; the roar; the bow.
    if (f.attack.skill.fx === 'tomoe-scold') {
      const a = f.attack, s = a.skill;
      return at('special', a.index - 2, a.t < s.start ? 0 : a.t < s.start + .3 ? 1 : 2);
    }
    // 嘿哟！神轿出巡: lifting it; the charge, the rams and the uppercut; the thumbs-up.
    // 绕商店街跑十圈: the sprinter's crouch; the run (both ways); the hands-on-hips finish.
    if (f.attack.skill.fx === 'hagumi-laps') {
      const a = f.attack, mode = a.mode ?? HAGUMI_LAPS.set;
      return at('special', a.index - 2, mode === HAGUMI_LAPS.set ? 0 : mode === HAGUMI_LAPS.run ? 1 : 2);
    }
    // 刚出锅的快速球: the windmill wind-up; the release; the follow-through.
    if (f.attack.skill.fx === 'hagumi-croquette') {
      const a = f.attack, s = a.skill;
      return at('special', a.index - 2, a.t < s.start ? 0 : a.t < s.start + .2 ? 1 : 2);
    }
    // 挂上米歇尔！: waving it over; on its back; arms up from the hop on.
    if (f.attack.skill.fx === 'hagumi-michelle') {
      const a = f.attack, mode = a.mode ?? HAGUMI_RIDE.call;
      return at('special', a.index - 2, mode === HAGUMI_RIDE.call ? 0 : mode === HAGUMI_RIDE.ride ? 1 : 2);
    }
    // 可乐饼盛情难却: arms up for the call; throwing through the rain and the giant one; the Yeah! after.
    if (f.attack.skill.fx === 'hagumi-feast') {
      const a = f.attack, s = a.skill;
      return at('special', a.index - 2, a.t < s.start ? 0 : a.t < feastTimes(s).giant + .1 ? 1 : 2);
    }
    if (f.attack.skill.fx === 'tomoe-mikoshi') {
      const a = f.attack, mode = a.mode ?? TOMOE_MIKOSHI.lift;
      return at('special', a.index - 2, mode === TOMOE_MIKOSHI.lift ? 0 : mode === TOMOE_MIKOSHI.done ? 2 : 1);
    }
    // 这明明是狗: drawing, the page turned out, the sketchbook hugged.
    // 铁壁微笑: hand to the mouth, the smile with hands folded, the little bow.
    // 垃圾分拣: the hair flick, the look down the nose, back to the smile.
    if (f.attack.skill.fx === 'chisato-jennifer' || f.attack.skill.fx === 'chisato-smile' || f.attack.skill.fx === 'chisato-glare') {
      const a = f.attack, s = a.skill;
      return at('special', a.index - 2, a.t < s.start ? 0 : a.t < s.duration - .16 ? 1 : 2);
    }
    // 有必要说教一下呢: the beckon; hands on hips through the pull and every bubble (and the lecture to thin air);
    // the raised finger for the 花丸.
    if (f.attack.skill.fx === 'chisato-lecture') {
      const a = f.attack, mode = a.mode ?? CHISATO_LECTURE.beckon;
      if (mode === CHISATO_LECTURE.beckon) return at('special', a.index - 2, 0);
      if (mode === CHISATO_LECTURE.whiff) return at('special', a.index - 2, a.t < a.skill.duration - .35 ? 1 : 2);
      return at('special', a.index - 2, mode === CHISATO_LECTURE.done ? 2 : 1);
    }
    // 双调怪笑: glasses pushed up; the 呼嘿嘿 hunch (odd) or the 哦吼吼 laugh (even, a.mode 1); back on the glasses.
    if (f.attack.skill.fx === 'maya-laugh') {
      const a = f.attack, s = a.skill;
      return at('special', a.index - 2, a.t < s.start || a.t >= s.duration - MAYA_LAUGH_TAIL ? 0 : a.mode === 1 ? 2 : 1);
    }
    // 器材宅讲座: the reach; the talk; the satisfied push of the glasses.
    if (f.attack.skill.fx === 'maya-lecture') {
      const a = f.attack, mode = a.mode ?? MAYA_TALK.lunge;
      return at('special', a.index - 2, mode === MAYA_TALK.lunge ? 0 : mode === MAYA_TALK.held ? 1 : 2);
    }
    // 金毛惊魂: the start; curled up in the leap; the bow to the dog.
    if (f.attack.skill.fx === 'maya-leo') {
      const a = f.attack, mode = a.mode ?? MAYA_SCARE.startle;
      return at('special', a.index - 2, mode === MAYA_SCARE.startle ? 0 : mode === MAYA_SCARE.leap ? 1 : 2);
    }
    // 幕后演出·全开: the trot up; hands on the faders through the whole show; the fist pump.
    if (f.attack.skill.fx === 'maya-show') {
      const a = f.attack, mode = a.mode ?? MAYA_SHOW.walk;
      return at('special', a.index - 2, mode === MAYA_SHOW.walk ? 0 : mode === MAYA_SHOW.done ? 2 : 1);
    }
    // 死亡银河号: the kick start; the run and the skid lean over the tank; off the bike.
    if (f.attack.skill.fx === 'galaxy-ride') {
      const a = f.attack, mode = a.mode ?? RIDE.mount;
      return at('special', a.index - 2, mode === RIDE.mount ? 0 : mode === RIDE.done ? 2 : 1);
    }
    // 可爱鉴定: the reach; hands on their cheeks, the pinch cell on every squeeze; the pat on the head.
    if (f.attack.skill.fx === 'cute-check') {
      const a = f.attack, mode = a.mode ?? CUTE.lunge;
      if (mode === CUTE.lunge) return at('special', a.index - 2, 0);
      if (mode === CUTE.held) return at('special', a.index - 2, a.liftAt > 0 && a.t < a.liftAt + CUTE_PINCH ? 1 : 0);
      return at('special', a.index - 2, 2);
    }
    // 即兴加花: guard and jab trade off the fill's own (off-grid) clock; the crash closes it.
    if (f.attack.skill.fx === 'fill-in') {
      const a = f.attack;
      return at('special', a.index - 2, fillRow(a.mode, a.t, a.liftAt));
    }
    // 银河流星踢: on the bike through the rev, the charge and the carry; the kick through the leap; the landing.
    if (f.attack.skill.fx === 'meteor-kick') {
      const a = f.attack, mode = a.mode ?? METEOR.rev;
      return at('special', a.index - 2, mode === METEOR.done ? 2 : mode === METEOR.leap ? 1 : 0);
    }
    // 我背你！: the dash, then the run with them on her back trades the two carry cells.
    if (f.attack.skill.fx === 'piggyback') {
      const a = f.attack, mode = a.mode ?? PIGGY.dash;
      if (mode === PIGGY.carry) return at('special', a.index - 2, 1 + (Math.floor(a.t * 10) % 2));
      return at('special', a.index - 2, mode === PIGGY.dash ? 0 : 1);
    }
    // 快乐飞行模式: jets lit on the crouch; arms full in the air (the carry or the hop); the landing.
    if (f.attack.skill.fx === 'happy-flight') {
      const a = f.attack, mode = a.mode ?? FLIGHT.lift;
      if (mode === FLIGHT.lift) return at('special', a.index - 2, 0);
      return at('special', a.index - 2, mode === FLIGHT.done ? 2 : 1);
    }
    // 明明我才是米歇尔！: the bagged lunge; the grip, and the pull-up cell for a beat on every yank; dazed after.
    if (f.attack.skill.fx === 'withdrawal') {
      const a = f.attack, mode = a.mode ?? WITHDRAW.lunge;
      if (mode === WITHDRAW.lunge) return at('special', a.index - 2, 0);
      if (mode === WITHDRAW.held) return at('special', a.index - 2, a.liftAt > 0 && a.t < a.liftAt + WITHDRAW_PULL ? 2 : 1);
      return at('special', a.index - 2, 2);
    }
    // 爱之拥抱: arms out on the lunge; the hug, tightened for a beat on every squeeze.
    if (f.attack.skill.fx === 'bear-hug') {
      const a = f.attack, mode = a.mode ?? HUG.lunge;
      if (mode === HUG.lunge) return at('special', a.index - 2, 0);
      if (mode === HUG.held) return at('special', a.index - 2, a.liftAt > 0 && a.t < a.liftAt + HUG_SQUEEZE ? 2 : 1);
      return at('special', a.index - 2, 2);
    }
    // 我开动了！: palms together, the bowl at her mouth, then the full cheeks.
    if (f.attack.skill.fx === 'itadakimasu') {
      const t = f.attack.t, s = f.attack.skill;
      return at('special', f.attack.index - 2, t < MEAL_GRACE ? 0 : t < s.start ? 1 : 2);
    }
    // 上吧，My Family！: the reach and the shout hold while the family comes in; her strum, then the settle.
    if (f.attack.skill.fx === 'my-family') {
      const a = f.attack, mode = a.mode ?? FAMILY.lunge;
      if (mode === FAMILY.done) return at('special', a.index - 2, a.t < a.liftAt + FAMILY_STRUM ? 1 : 2);
      return at('special', a.index - 2, mode === FAMILY.whiff ? 2 : 0);
    }
    // 天台是我的: the crouch and leap hold the first cell; the dive and the stomp are the second;
    // the landing crouch is the third.
    if (f.attack.skill.fx === 'rooftop') {
      const t = f.attack.t, s = f.attack.skill;
      const row = t < ROOFTOP_DIVE ? 0 : t < s.start + ROOFTOP_STOMP ? 1 : 2;
      return at('special', f.attack.index - 2, row);
    }
    // 忘却之影: the flourish, the landing crouch held a moment after the blink, then upright.
    if (f.attack.skill.fx === 'oblivion') {
      const a = f.attack, s = a.skill;
      const row = a.t < s.start ? 0 : a.t < s.start + OBLIVION.land ? 1 : 2;
      return at('special', a.index - 2, row);
    }
    // 神威: skirt lifted, the stomp held through the quake, then the curtsey.
    if (f.attack.skill.fx === 'divine') {
      const t = f.attack.t, s = f.attack.skill;
      const row = t < s.start ? 0 : t >= s.duration - .28 ? 2 : 1;
      return at('special', f.attack.index - 2, row);
    }
    // 双月轮舞: the start, the glide both ways (the turn mirrors it), the brake.
    if (f.attack.skill.fx === 'twin-moon') {
      const a = f.attack;
      const row = a.t < a.skill.start ? 0 : (a.mode ?? TWIN_PHASE.out) === TWIN_PHASE.brake ? 2 : 1;
      return at('special', a.index - 2, row);
    }
    if (f.attack.skill.fx === 'blood-note') {
      const s = f.attack.skill;
      return at('special', f.attack.index - 2, bloodRow(f.attack.t, s.start, s.interval ?? .13, s.duration));
    }
    // LOCK: 限制器解除 — hand to the glasses, the throw (the flash), the stage pose in costume.
    if (f.attack.skill.fx === 'lock-unseal') {
      const a = f.attack, s = a.skill;
      return at('special', 0, a.t < s.start ? 0 : a.t < s.start + LOCK_UNSEAL_FLASH ? 1 : 2);
    }
    // 戴回眼镜: the standing cell either side of the flash; the king sheet swaps it for the costume until then.
    if (f.attack.skill.fx === 'lock-reseal') return loco('idle');
    // 给我安静听着: the breath, the shout, both hands over the mouth.
    if (f.attack.skill.fx === 'lock-hush') {
      const a = f.attack, s = a.skill;
      return at('special', 1, a.t < s.start ? 0 : a.t < s.duration - .2 ? 1 : 2);
    }
    // In costume the shout rides the K cells (the king sheet): the wind-up, the head thrown forward, back up.
    if (f.attack.skill.fx === 'lock-roar') {
      const a = f.attack, s = a.skill;
      return at('common', NORMAL.heavy.c + (a.t < s.start ? 0 : a.t < s.duration - .15 ? 1 : 2), NORMAL.heavy.r);
    }
    // 护六出动: the hop back is the dodge cell; then she just watches him go.
    if (f.attack.skill.fx === 'lock-rescue') return loco(f.attack.t < LOCK_HOP ? 'dodge' : 'idle');
    if (f.attack.skill.fx === 'lock-live') return lockLiveCell(f.attack.t);
    // 筑紫四列都要把命中姿势留住：土笔蹲着、闹钟抛完、滚轮一直跑、姐姐叉腰。
    if (f.attack.skill.fx === 'sprout' || f.attack.skill.fx === 'clock' || f.attack.skill.fx === 'wheel' || f.attack.skill.fx === 'sisters'
      || f.attack.skill.fx === 'sandwich' || f.attack.skill.fx === 'excuse' || f.attack.skill.fx === 'skip'
      || f.attack.skill.fx.startsWith('mizuho-')) {
      const t = f.attack.t, s = f.attack.skill;
      const row = t < s.start ? 0 : t >= s.duration - .22 ? 2 : 1;
      return at('special', f.attack.index - 2, row);
    }
    const phase = PHASE_COL[attackPhase(f.attack).phase];
    if (f.attack.skill.air) {
      const base = f.attack.skill.type === 'heavy' ? NORMAL.airHeavy : NORMAL.airLight;
      return at('common', base.c + phase, base.r);
    }
    if (f.attack.index <= 1) {
      const base = f.attack.index === 0 ? NORMAL.light : NORMAL.heavy;
      return at('common', base.c + phase, base.r);
    }
    // 巨羊羹砸击: the cell shifts the body aside to fit the block, so hand back the inverse.
    if (f.attack.skill.fx === 'yokan') return { ...at('special', f.attack.index - 2, phase), ox: YOKAN_OX[phase] };
    // 峰月律: the same shift, one table per food column.
    if (f.attack.skill.fx === 'rib') return { ...at('special', f.attack.index - 2, phase), ox: RIB_OX[phase] };
    if (f.attack.skill.fx === 'skewer') return { ...at('special', f.attack.index - 2, phase), ox: SKEWER_OX[phase] };
    if (f.attack.skill.fx === 'steak') return { ...at('special', f.attack.index - 2, phase), ox: STEAK_OX[phase] };
    // 垃圾桶: the last cell holds 0.6s. The column was drawn at 0.8, played back at 1.25 about the feet.
    if (f.attack.skill.fx === 'trash') {
      const t = f.attack.t, s = f.attack.skill;
      const row = t < s.start ? 0 : t < s.duration - .6 ? 1 : 2;
      return { ...at('special', f.attack.index - 2, row), scale: 1.25 };
    }
    return at('special', f.attack.index - 2, phase);
  }
  const state = stateFor(f);
  // 狂化 stance while she is otherwise just standing around. The king/box sheet uses the common idle cell.
  const crowned = f.data.view.kind === 'sprite' && (!!f.data.view.king || !!f.data.view.box);
  if (f.frenzy > 0 && !crowned && state === 'idle') return at('frenzy', 0, 2);
  // 悬浮 (view.hover): she never walks — the glide holds the first walk cell and the body just slides; a jump keeps
  // her resting pose and the whole body rises, untouched (the space around her moves instead, see her hover look).
  const hovering = f.data.view.kind === 'sprite' && !!f.data.view.hover;
  if (hovering && state === 'run') return loco('run0');
  if (hovering && state === 'jump') return loco('idle');
  // 4 frames at 8 Hz: one stride is 0.5s.
  if (state === 'run') return loco(RUN_FRAMES[Math.floor(f.animTime * 8) % 4]);
  if (state === 'ko' || state === 'down' || state === 'hurt' || state === 'dodge' || state === 'block' || state === 'jump') return loco(state);
  return loco('idle');
}
