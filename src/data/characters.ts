import type { BandId } from './bands.ts';
import type { CharacterData, Trait } from './types.ts';
import { skill } from './skills.ts';

/* Roster order is work order, then band order (see bands.ts IPS and BANDS): members sit together, and the
   select screen walks this array emitting a group header whenever the group changes. The bandless of a work
   (薇欧拉) close that work's run, ahead of the next work's bands. */

const passives: Record<Trait, [string, string]> = {
  rush: ['追击节奏', '每累计命中 3 次，额外获得 14 气'],
  armor: ['硬派身躯', '受到的伤害降低 5%'],
  focus: ['远距专注', '飞弹速度提高 15%'],
  beat: ['鼓点', '命中叠加节拍（至多 8 层），每层冷却加快 6%、移速提高 2%；受击失去 2 层'],
};

/** 和姐姐在一起：召来的是冰川纱夜。 */
export const HINA_PARTNER = 'sayo';

const stats = (trait: Trait) => ({
  trait,
  passive: passives[trait],
  hp: trait === 'armor' ? 1040 : 1000,
  speed: trait === 'rush' ? 248 : trait === 'armor' ? 195 : 225,
  power: 1,
});

/** 半速、捉弄、必杀 share this. The super adds the block flag and the bonus on top. */
const mocaSlow = {
  slow: 5, slowMul: .5, slowJump: .65, slowAtk: .7, slowMark: 'bubble',
};

/* LOCK（朝日六花）: the street-clothes list, and the costume's (frenzy.skills) — J K O L are the same moves,
   U becomes 戴回眼镜 and I the louder shout on the stage sheet's K cells (src/game/lock.ts). */
const LOCK_SKILLS = [
  // 先辈好！（对谁都叫「〇〇先辈」）: the bow is the headbutt; in costume the same press is a headbang.
  skill(0, 'light', '先辈好！'),
  // 幸运E（萌娘百科「饱尝艰辛的幸运E」）: she trips forward into them.
  skill(1, 'heavy', '幸运E', { range: 136 }),
  // 限制器解除（萌娘百科: 平常戴着的眼镜和发带是能力限制器）.
  skill(2, 'endure', '限制器解除', {
    damage: 20, range: 150, start: .3, duration: .78, cd: 1, knock: 320, fx: 'lock-unseal', react: { kind: 'stand', stun: .3 },
    brief: '{震开}周围并换装{狂化}；倒地后施放延长时间',
    detail: '{震开}周围并{狂化} 8 秒：强化 J / K（三 J 接 K）与 I，U 提前解除；倒地 3 秒内 +3 秒并扩圈，结束冷 10 秒',
  }),
  // 给我安静听着（第三季: 最没自信的她在台上对着起哄的人吼了回去）.
  skill(3, 'heavy', '给我安静听着', {
    damage: 30, range: 175, start: .28, duration: .8, cd: 7, knock: 140, fx: 'lock-hush', react: { kind: 'stand', stun: .35 },
    status: [{ kind: 'silence', time: 2 }],
    brief: '向前方厉声怒吼；命中{沉默}',
    detail: '向前方厉声怒吼；命中施加{沉默} 2 秒',
  }),
  // 护六出动（B 站「护六狂魔 mas王」）.
  skill(4, 'heavy', '护六出动', {
    damage: 52, range: 74, start: .2, duration: 1.1, cd: 9, knock: 380, fx: 'lock-rescue',
    react: { kind: 'knockdown', vy: -240, knocked: .7 },
    brief: '后跃{无敌}，唤摩托穿场撞击{击倒}；{仅限地面}',
    detail: '前半段{无敌}向后撤跃，召唤 MASKING 骑摩托横穿全场撞击并{击倒}目标；{仅限地面}',
  }),
  // 少女乐团大时代（「这就是……这就是，大少女乐团时代呀！」，游戏里的鬼叫语音表情）.
  skill(5, 'light', '少女乐团大时代', {
    cost: 150, damage: 16, range: 640, start: .58, duration: 3.67, fx: 'lock-live', knock: 0, gain: 0, noBlock: true, holdEndure: true,
    finale: { damage: 85, knock: 520, react: { kind: 'knockdown', vy: -340, knocked: 1 } },
    brief: '{霸体}全屏{定身}接五连爆破{击倒}；{不可格挡}{不可跳跃}',
    detail: '全程{霸体}全屏呐喊{定身} 2 秒（15 伤害），随即五连甩头并以星爆造成 85 伤害{击倒}，结束后退出{狂化}；{不可格挡}{不可跳跃}',
  }),
];
const LOCK_STAGE = [
  LOCK_SKILLS[0],
  LOCK_SKILLS[1],
  skill(2, 'endure', '戴回眼镜', {
    damage: 0, range: 0, start: .22, duration: .5, cd: 0, fx: 'lock-reseal',
    brief: '戴回眼镜，提前结束{狂化}',
    detail: '戴回眼镜提前结束{狂化}；随后 10 秒内无法再次施放《限制器解除》',
  }),
  skill(3, 'heavy', '给我安静听着！', {
    damage: 44, range: 240, start: .22, duration: .66, cd: 7, knock: 400, fx: 'lock-roar',
    react: { kind: 'knockdown', vy: -200, knocked: .6 }, status: [{ kind: 'silence', time: 2 }],
    brief: '强化怒吼：远距{击倒}并施加{沉默}',
    detail: '演出服强化怒吼，射程大幅延伸，命中{击倒}目标并施加{沉默} 2 秒',
  }),
  LOCK_SKILLS[4],
  LOCK_SKILLS[5],
];

export const ROSTER: CharacterData[] = [
  {
    id: 'uika', name: '三角初华', title: '忠犬 / 悲伤', quote: '我毋畏悲伤。', color: '#BB9955',
    bands: ['ave-mujica', 'sumimi'],
    ...stats('rush'),
    view: { kind: 'sprite', common: '/sprites/uika/common.png', special: '/sprites/uika/special.png', height: 181, lift: 5 },
    skills: [
      skill(0, 'light', '轻唤'),
      skill(1, 'heavy', '靴踢'),
      skill(2, 'dash', '爬行', { damage: 18, cd: 1.2, speed: 420, duration: .72, fx: 'crawl', reach: 'low', brief: '贴地{突进}；{仅限地面}', detail: '贴地{突进}攻击目标；{仅限地面}' }),
      skill(3, 'projectile', '悲鸣', {
        damage: 26, interval: .12, start: .2, duration: .95, size: 36, fx: 'wail',
        brief: '发射远程音波；生命越低枚数越多', detail: '发射远程音波；自身生命越低枚数越多（1～4 枚）',
      }),
      skill(4, 'grab', '别走'),
      skill(5, 'grab', '推落', { cost: 150, damage: 175, fx: 'shove', hitbox: 'front', speed: 700, duration: 2.2, brief: '{突进}{抓投}并{击飞}', detail: '向前{突进}实施{抓投}，随后{击飞}目标' }),
    ],
  },
  {
    id: 'mutsumi', name: '若叶睦', title: '沉默 / 园艺', quote: '我弹得太差了……', color: '#779977',
    bands: ['ave-mujica'],
    ...stats('focus'),
    view: {
      kind: 'sprite', common: '/sprites/mutsumi/common.png', special: '/sprites/mutsumi/special.png', height: 181, lift: 5, specialScale: .95,
      extras: ['/sprites/mutsumi/cucumber.png', '/sprites/mutsumi/note.png', '/sprites/mutsumi/mortis.png'],
    },
    skills: [
      skill(0, 'light', '点拨'),
      skill(1, 'heavy', '拂踢'),
      skill(2, 'projectile', '回旋黄瓜', { fx: 'cucumber', speed: 420, size: 48, life: 2.4, brief: '掷出{折返}黄瓜飞弹', detail: '掷出黄瓜飞弹，抵达尽头后{折返}' }),
      skill(3, 'heavy', '轮奏', { range: 188, start: .16, duration: .7, cd: 5, knock: 320, breakout: true, brief: '{无敌}横扫{击退}；可{解控}', detail: '起手{无敌} 0.8 秒，横扫{击退}身前目标；可{解控}' }),
      skill(4, 'projectile', '三音', {
        damage: 28, count: 3, interval: .16, speed: 520, size: 36, start: .2, duration: .85, fx: 'mutsumi-note',
        brief: '向前连发三枚音符', detail: '向前连续发射三枚音符飞弹',
      }),
      skill(5, 'grab', '墨缇丝', {
        cost: 180, damage: 48, range: 280, start: .34, duration: 1.35, count: 4, interval: .12, fx: 'mortis',
        brief: '{突进}{抓投}，四连斩击', detail: '向前{突进}实施{抓投}，连续斩击四段',
      }),
    ],
  },
  {
    id: 'umiri', name: '八幡海铃', title: '雇佣 / 恐惧', quote: '我毋畏恐惧。', color: '#335566',
    bands: ['ave-mujica'],
    ...stats('rush'),
    view: {
      kind: 'sprite', common: '/sprites/umiri/common.png', special: '/sprites/umiri/special.png', height: 176, lift: 5,
      extras: ['/sprites/umiri/milk.png', '/sprites/umiri/bag.png'],
    },
    // 恐湖与银饰：J / K 留下暗银指光与湖蓝靴弧（render/umiriFx.ts）。
    aura: { swing: 'umiri-swing' },
    skills: [
      skill(0, 'light', '点指'),
      skill(1, 'heavy', '靴踢', { range: 140 }),
      skill(2, 'projectile', '报价', {
        damage: 24, speed: 560, size: 36, life: 1.6, start: .12, duration: .45, cd: 2.6, fx: 'milk',
        motion: 'fall', floor: 'stick', contact: 'pass',
        curse: { kind: 'look', time: 4, v: 1, mark: 'umiri-quote', text: '报价', own: true },
        brief: '低抛{穿透}牛奶标记目标；落地可拾取回气',
        detail: '低抛{穿透}牛奶，命中附加 4 秒标记（供《信用》增伤 20%）；落地残留 3 秒，拾取回复 26 气，限存 1 瓶',
      }),
      skill(3, 'projectile', '扫货', {
        damage: 12, count: 6, interval: .09, size: 40, start: .12, duration: .7, cd: 4.5, life: 1.5, fx: 'bag',
        motion: 'fall', floor: 'drop',
        knock: 0, knockOnBlock: true, react: { kind: 'stand', stun: .26 },
        brief: '近中距低抛六连发；近身全额命中', detail: '分两组向近中距低抛六枚购物袋，落地消散；近身可全额命中',
      }),
      skill(4, 'endure', '恐湖', {
        damage: 40, range: 300, start: .26, duration: .65, cd: 8, fx: 'ripple', breakout: true,
        knock: 460, knockOnBlock: true, holdEndure: true, hitbox: 'radial', reach: 'ground', hitAll: true,
        react: { kind: 'stand', stun: .35 },
        brief: '{霸体}{震开}并强{击退}；{仅限地面}，可{解控}', detail: '全程{霸体}{震开}并强{击退}周围目标；{仅限地面}，可{解控}',
      }),
      skill(5, 'grab', '信用', {
        cost: 110, damage: 190, range: 110, start: .16, duration: 1.15, speed: 360, fx: 'slam', hitbox: 'front',
        knock: 120, shake: 14, hitstop: .09,
        react: { kind: 'knockdown', vy: 0, knocked: 1, stun: .4, snapFloor: true },
        brief: '{突进}{抓投}背摔；消耗报价标记增伤', detail: '{突进}{抓投}并向后摔地{击倒}；若目标带有自身报价标记，消耗标记使伤害 +20%',
      }),
    ],
  },
  {
    id: 'nyamu', name: '祐天寺喵梦', title: '鼓手 / 喵姆亲', quote: '我毋畏恋爱。', color: '#AA4477',
    bands: ['ave-mujica'],
    ...stats('beat'),
    // Hidden: 「我的若麦写作年轻的麦子，麦子被踩只会更加坚强」.
    wheat: { window: 1.5, share: .1, chance: .5, heal: .03, cut: .4, time: 2 },
    view: {
      kind: 'sprite', common: '/sprites/nyamu/common.png', special: '/sprites/nyamu/special.png', height: 172, lift: 2,
      extras: ['/sprites/nyamu/kit.png'],
    },
    skills: [
      skill(0, 'light', '猫爪'),
      skill(1, 'heavy', '高跟踢'),
      // 左右开弓 (combat.ts step_stick_roll): ambidextrous sticks on their head, faster while held; the stick flies
      // on release. Held to the end she drums herself out (「打鼓打似了」).
      skill(2, 'light', '左右开弓', {
        damage: 20, range: 112, start: .14, duration: 3, cd: 5, fx: 'stick-roll', knock: 0, gain: 3, guardDmg: 5,
        react: { kind: 'pin', stun: .32, holdStill: true },
        brief: '长按双棒加速连敲，松手掷棒{击倒}；满段力竭',
        detail: '长按交替连敲加速（至多 12 段），松手掷出鼓棒{击倒}；敲满 12 段后自身力竭倒地 0.6 秒',
      }),
      // 蹭热度 (combat.ts step_selfie): the selfie-stick lunge and the photo; their 气 is her 热度. A foe with no
      // meter to borrow leaves the view count at 0 (「怎么一点热度都没有」).
      skill(3, 'grab', '蹭热度', {
        damage: 30, range: 74, speed: 860, start: .12, duration: 1.2, cd: 8, fx: 'selfie', knock: 0, gain: 4,
        react: { kind: 'pin', stun: .65, holdStill: true },
        brief: '{突进}{抓投}并夺气；目标气不足则无效',
        detail: '自拍杆{突进}{抓投}，{硬直}控制并随机夺取 10～40 气；目标不足 5 气时无法夺取',
      }),
      // 喵姆喵姆 (combat.ts step_nyamu_paw): 「扣你几喵姆喵姆～」 — the paws at her cheeks throw a heart; whoever it
      // charms takes four paws on the four syllables. holdEndure: armour for the cast, grabs and supers still cut it.
      skill(4, 'light', '喵姆喵姆', {
        damage: 11, range: 160, start: .3, duration: 1.15, cd: 6, fx: 'nyamu-paw', count: 4, knock: 0, gain: 4,
        holdEndure: true,
        react: { kind: 'pin', stun: .3, holdStill: true },
        finale: { damage: 24, knock: 440, react: { kind: 'stand', stun: .4 } },
        brief: '{霸体}爱心{定身}接四连爪{击退}；被挡中断',
        detail: '全程{霸体}释放爱心，命中{定身} 0.75 秒并接四连爪（末段 24 伤害并{击退}）；首段未命中则后续挥空',
      }),
      // 双踩地狱 (combat.ts step_drums / spawnRain): the mask comes off, she takes the stool facing the crowd; the
      // bass drums keep shoving anyone close. Four waves of note rain, each slid sideways a little: three light
      // ones that never interrupt, so there is room to move, then big notes that knock down. The last beat
      // drums her out. superArmor: true super armour for the whole cast.
      skill(5, 'projectile', '双踩地狱', {
        cost: 125, damage: 22, count: 32, interval: .05, size: 36, start: .28, duration: 3.2, life: 2.4, fx: 'drums',
        superArmor: true,
        finale: { damage: 60, knock: 380, react: { kind: 'knockdown', vy: -300, knocked: .8, stun: .5 } },
        // One entry per wave: a guard under the rain meets about one note a wave and breaks on the big one.
        guardPlan: [8, 12, 16, 70],
        brief: '{真霸体}持续{震开}，降下四波音符雨；末波{破防}{击倒}',
        detail: '全程{真霸体}持续{震开}近身目标，降下四波音符雨；前三波不打断行动，末波 60 伤害{破防}并{击倒}',
      }),
    ],
  },
  {
    id: 'sakiko', name: '丰川祥子', title: '近身 / 奏鸣', quote: '我毋畏遗忘。', color: '#7799CC',
    bands: ['ave-mujica'],
    ...stats('rush'),
    // The goddess walks: each footfall rings faintly on the floor, each J / K leaves a thin silver moon.
    aura: { step: 'saki-step', swing: 'saki-swing' },
    // 终幕: a blood moon opens like an eye and shatters onto the illustration; the anchor is that
    // picture's moon (1672×941, measured from its red disc).
    finale: { fx: 'blood-eye', art: '/finale/sakiko.png', anchor: { x: .263, y: .281, r: .218 }, focus: { x: .694, y: .234 } },
    view: {
      kind: 'sprite', common: '/sprites/sakiko/common.png', special: '/sprites/sakiko/special.png', height: 165, lift: 2,
      extras: ['/sprites/sakiko/shiro.png'],
    },
    skills: [
      skill(0, 'light', '礼掌', { brief: '轻击；命中可衔接 J / K', detail: '轻击；命中后可衔接 J / K' }),
      skill(1, 'heavy', '拂踢', { range: 132, brief: '重击并{击退}；轻击后可衔接', detail: '重击并{击退}目标；可由轻击衔接' }),
      skill(2, 'dash', '忘却之影', {
        damage: 24, range: 140, start: .2, duration: .62, cd: 9, knock: 380, fx: 'oblivion',
        react: { kind: 'stand', stun: .32 },
        brief: '{霸体}前闪{震开}；残影延时爆破{击倒}',
        detail: '全程{霸体}向前闪现，起止点各{震开}周围目标；原地残影 1.2 秒后大范围爆破，造成 60 伤害并{击倒}',
      }),
      skill(3, 'launch', '神威', {
        damage: 55, range: 300, start: .38, duration: .9, cd: 8, fx: 'divine',
        hitbox: 'radial', reach: 'ground', hitAll: true, noSparks: true,
        brief: '{霸体}大范围震波{挑空}；{仅限地面}',
        detail: '全程{霸体}踏地释放大范围震波，{挑空}周围目标；{仅限地面}',
      }),
      skill(4, 'dash', '双月轮舞', {
        damage: 34, range: 110, start: .12, duration: 1.3, cd: 6, speed: 950, knock: 160, fx: 'twin-moon',
        react: { kind: 'stand', stun: .4 }, frail: 4, frailBonus: .2,
        brief: '{突进}{折返}两段斩击；命中{脆弱}',
        detail: '向前{突进}后{折返}，往返各判定 1 次；命中施加{脆弱} 4 秒（受伤 +20%）',
      }),
      skill(5, 'projectile', '血月的奏鸣', {
        cost: 150, damage: 28, count: 16, interval: .13, speed: 300, size: 40, start: .4, duration: 2.8, life: 3.6,
        knock: 120, gain: 0, fx: 'blood-note', holdEndure: true, solid: false,
        guardPlan: [4, 5, 6, 7, 8, 10, 12, 14, 17, 20, 24, 28, 33, 38, 44, 52],
        finale: { knock: 380, react: { kind: 'knockdown', vy: -320, knocked: .7 } },
        brief: '{霸体}{震开}并连发十六音符，末枚{击倒}；{禁止回气}',
        detail: '全程{霸体}开场{震开}近身，原地奏出十六枚随机角度慢速音符，末枚{击倒}；音符消散前{禁止回气}',
      }),
    ],
  },
  {
    id: 'tomori', name: '高松灯', title: '主唱 / 迷子', quote: '那……能陪我组一辈子的乐队吗？', color: '#77BBDD',
    bands: ['mygo'],
    ...stats('focus'),
    view: {
      kind: 'sprite', common: '/sprites/tomori/common.png', special: '/sprites/tomori/special.png', height: 181, lift: 5,
      extras: ['/sprites/tomori/stone.png', '/sprites/tomori/plaster.png'],
    },
    skills: [
      skill(0, 'light', '轻拍'),
      skill(1, 'heavy', '横踢'),
      skill(2, 'projectile', '飞砾谱', {
        damage: 12, knock: 380, speed: 540, size: 44, start: .16, duration: .5, life: 1.5, cd: .8, fx: 'stone',
        brief: '掷出碎石；命中强{击退}', detail: '快速掷出碎石飞弹；命中强{击退}，适于打断起手',
      }),
      skill(3, 'endure', '绊创膏', {
        damage: 0, start: .3, duration: .85, cd: 9, breakout: true, fx: 'plaster',
        onActive: [
          { op: 'mod', kind: 'brace', time: 6, set: true },
          { op: 'fx', life: 1.2, dir: true },
        ],
        brief: '{震开}周围并获{霸体}减伤；可{解控}', detail: '{震开}周围目标，自身 6 秒内获得{霸体}且受伤 -33%；可{解控}',
      }),
      skill(4, 'projectile', '奇独点', {
        damage: 8, knock: 0, interval: .2, start: .3, duration: .75, cd: 8, life: 1.4, size: 150, fx: 'blackhole',
        solid: false,
        brief: '{脱手}黑洞牵引多段；跳跃或冲刺可脱身', detail: '{脱手}在前方生成持续 1.4 秒的黑洞，牵引目标并造成多段低伤；跳跃可躲避、冲刺可挣脱',
      }),
      skill(5, 'endure', '诗超绊', {
        cost: 200, damage: 0, start: 1.0, duration: 1.35, fx: 'poem',
        onActive: [{ op: 'summon', kind: 'ally' }],
        brief: '{震开}并召唤队友协战；在场{禁止回气}', detail: '歌唱 1 秒{震开}目标，召唤 1 名队友协战 12 秒（20% 生命、30% 伤害，战败提前退场）；在场期间{禁止回气}',
      }),
    ],
  },
  {
    id: 'anon', name: '千早爱音', title: '跑女 / 扫弦', quote: '是又怎样？', color: '#FF8899',
    bands: ['mygo'],
    ...stats('rush'),
    view: {
      kind: 'sprite', common: '/sprites/anon/common.png', special: '/sprites/anon/special.png', height: 181, lift: 5, specialScale: 1.05,
      extras: ['/sprites/anon/note.png', '/sprites/anon/heart.png', '/sprites/anon/guitar.png'],
    },
    // 闪光灯与自拍滤镜：J / K 留下粉色月牙与闪粉（render/anonFx.ts）。
    aura: { swing: 'anon-swing' },
    // 终幕 · 不会再逃避了: a pink light crackling with lightning flies in, spirals round
    // her face, gathers into one point there and opens into light that lights the picture (render/finaleAnon.ts).
    finale: {
      fx: 'pink-meteor', art: '/finale/anon.png',
      anchor: { x: .688, y: .266, r: .2 }, focus: { x: .688, y: .266 }, text: 'right',
      sfx: { rise: null, shatter: 'finale-shimmer', shatterAt: 2.75, extra: [[.9, 'finale-whoosh']] },
    },
    skills: [
      skill(0, 'light', '轻点'),
      skill(1, 'heavy', '横踢'),
      skill(2, 'dash', '羽丘跑女', {
        damage: 22, cd: 2.2, speed: 1450, start: .08, duration: .46, range: 100, fx: 'anon-run',
        brief: '超远距高速{突进}', detail: '施展超远距离高速{突进}',
      }),
      skill(3, 'projectile', 'C和弦', {
        damage: 11, count: 12, interval: .11, speed: 420, size: 36, start: .16, duration: 1.64, cd: 5.5, life: 1.6, fx: 'chord',
        knock: 160, knockOnBlock: true,
        brief: '长按连发{追踪}音符（至多十二发）', detail: '发射{追踪}音符；长按可连续发射至多 12 发',
      }),
      skill(4, 'projectile', '多夸夸我嘛', {
        damage: 28, speed: 460, size: 56, start: .35, duration: .9, cd: 7, life: 2.2, fx: 'heart',
        root: 3, rootPin: true, knock: 0, knockOnBlock: true, control: true,
        brief: '发射爱心飞弹；命中{定身}', detail: '发射爱心飞弹；命中施加{定身} 3 秒',
      }),
      skill(5, 'light', '不会再逃避了', {
        cost: 130, damage: 40, range: 300, start: .28, duration: 1.26, count: 6, interval: .14, fx: 'spin',
        guardPlan: [8, 12, 18, 32, 50, 75],
        hitbox: 'radial', knock: 0, knockOnBlock: true,
        react: { kind: 'pin', stun: .2 },
        finale: { knock: 340, knockOnBlock: false, react: { kind: 'knockdown', vy: -240, knocked: .72 } },
        brief: '吉他旋风周身六连击，末段{击飞}', detail: '吉他旋风周身六段连击，末段{击飞}并{破防}',
      }),
    ],
  },
  {
    id: 'rana', name: '要乐奈', title: '吉他 / 野良猫', quote: '有趣的女人。', color: '#77DD77',
    bands: ['mygo'],
    ...stats('rush'),
    view: {
      kind: 'sprite', common: '/sprites/rana/common.png', special: '/sprites/rana/special.png', height: 181,
      extras: ['/sprites/rana/parfait.png', '/sprites/rana/matcha.png'],
    },
    skills: [
      skill(0, 'light', '轻挠'),
      skill(1, 'heavy', '横踢'),
      skill(2, 'light', '吉他激奏', {
        damage: 48, count: 10, interval: .42, range: 240, start: .35, duration: 4.6, cd: 2, knock: 240, fx: 'riff',
        hitbox: 'disc',
        brief: '长按递增环形音波；{不可跳跃}，点按短冷却', detail: '以自身为中心释放环形音波，长按持续弹奏且范围与伤害递增，点按冷却更短；{不可跳跃}',
      }),
      skill(3, 'dash', '来去如风', {
        damage: 0, range: 192, start: .1, duration: .34, cd: 2.4, invuln: .1, fx: 'wind',
        brief: '短暂{无敌}瞬移；无视阻挡', detail: '起手{无敌} 0.1 秒，原地消失并向前瞬移重现，无视一切阻挡',
      }),
      skill(4, 'launch', '高踢腿', {
        damage: 48, range: 180, cd: 4.5, holdEndure: true,
        brief: '{霸体}{挑空}目标；可跳跃追打', detail: '全程{霸体}，命中{挑空}目标；可跳跃追打连段',
      }),
      skill(5, 'projectile', '抹茶芭菲', {
        cost: 130, damage: 36, count: 22, interval: .28, start: .45, duration: .85, life: 6.5, size: 56, knock: 90, fx: 'parfait',
        // After the tenth blob the bar is gone; the tail is capped so a late re-block cannot be
        // erased by an ever-growing number.
        guardPlan: [3, 4, 5, 7, 9, 11, 14, 18, 23, 29, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
        motion: 'fall', solid: false,
        brief: '{脱手}放置大芭菲喷发熔岩', detail: '{脱手}放置大芭菲，持续喷发多段抹茶熔岩；持续格挡将被{破防}',
      }),
    ],
  },
  {
    id: 'soyo', name: '长崎素世', title: '贝斯 / 假面', quote: '为什么要演奏春日影！', color: '#FFDD88',
    bands: ['mygo'],
    ...stats('rush'),
    view: {
      kind: 'sprite', common: '/sprites/soyo/common.png', special: '/sprites/soyo/special.png', height: 181,
      frenzy: '/sprites/soyo/frenzy.png',
      extras: ['/sprites/soyo/note.png'],
    },
    skills: [
      skill(0, 'light', '挥手'),
      skill(1, 'heavy', '横踢'),
      skill(2, 'grab', '求你了！', {
        damage: 66, range: 130, start: .18, duration: 1.2, cd: 7, speed: 520, fx: 'onegai',
        knock: 360, shake: 10, hitstop: .08,
        react: { kind: 'knockdown', vy: -440, knocked: .72, stun: .5, clearRoot: true },
        brief: '{突进}{抓投}，停顿后头槌{击飞}', detail: '向前{突进}实施{抓投}，短暂定格后头槌{击飞}目标',
      }),
      skill(3, 'endure', '就由我来结束一切', {
        damage: 0, start: .42, duration: .9, cd: 10, fx: 'resolve',
        onActive: [
          { op: 'form' },
          { op: 'fx', life: .75, radius: 190 },
          { op: 'repel', range: 190, push: 540, stun: .22 },
        ],
        brief: '{霸体}{震开}并{狂化}；普攻提速、三轻接重', detail: '{霸体}{震开}周围目标并进入{狂化} 8 秒：攻速大幅提高，地面三连 J 后自动衔接 K',
      }),
      skill(4, 'projectile', '不甘的演奏', {
        damage: 30, count: 2, interval: .34, speed: 380, size: 52, start: .3, duration: 1.0, cd: 2, life: 2.2, fx: 'sob',
        brief: '连发两枚贴地音符', detail: '向前连续发射两枚贴地音符飞弹',
      }),
      skill(5, 'projectile', '为什么要演奏春日影', {
        cost: 160, damage: 72, speed: 430, size: 150, start: .34, duration: 1.15, life: .56, fx: 'shout', root: 4,
        guardPlan: [10, 25, 70],
        knock: 110, knockOnBlock: true, control: true,
        brief: '{脱手}巨型音波推进；命中{定身}', detail: '{脱手}释放巨型音波推进，命中施加{定身} 4 秒；持续格挡将被{破防}',
      }),
    ],
  },
  {
    id: 'taki', name: '椎名立希', title: '鼓手 / 护灯', quote: '我发誓，和灯在一起的话，一辈子也可以。', color: '#7777AA',
    bands: ['mygo'],
    ...stats('beat'),
    view: { kind: 'sprite', common: '/sprites/taki/common.png', special: '/sprites/taki/special.png', height: 170, lift: 3 },
    skills: [
      skill(0, 'light', '点打'),
      skill(1, 'heavy', '怪力横扫'),
      skill(2, 'projectile', '离灯远点', {
        damage: 14, speed: 520, size: 44, life: .5, start: .2, duration: .5, cd: 4, knock: 120, drain: 20, fx: 'abuse',
        brief: '发射毒舌气泡；命中削减目标气', detail: '发射毒舌气泡飞弹；命中削减目标 20 气',
      }),
      skill(3, 'endure', '哈？', {
        damage: 34, range: 280, start: .26, duration: .85, cd: 8, knock: 620, breakout: true, fx: 'huh',
        holdEndure: true, hitbox: 'radial', react: { stun: .35 },
        brief: '{霸体}{震开}并强{击退}；{仅限地面}，可{解控}', detail: '全程{霸体}喝斥{震开}周围目标并强{击退}；{仅限地面}，可{解控}',
      }),
      skill(4, 'dash', '我要拉黑他', {
        damage: 30, speed: 820, start: .1, duration: .45, range: 115, cd: 9, fx: 'ban', control: true,
        brief: '{突进}拉黑并{禁足}；期间目标受伤减半', detail: '{突进}命中施加{禁足} 3 秒；禁足期间目标受到伤害 -50%',
      }),
      skill(5, 'grab', '和灯在一起的话，一辈子也可以', {
        cost: 105, damage: 28, range: 200, start: .3, duration: 2.05, speed: 500, fx: 'vow',
        react: { kind: 'pin', stun: .3, holdStill: true },
        finale: { react: { kind: 'knockdown', vy: -240, knocked: .72 } },
        brief: '{突进}{抓投}七连打击，末段{击倒}', detail: '向前{突进}{抓投}目标，由慢至快连击七段，末段{击倒}',
      }),
    ],
  },
  {
    id: 'arale', name: '仲町阿拉蕾', title: '主唱 / 梦想', quote: '夢はパワー！', color: '#FFEE55',
    bands: ['yumemita'],
    ...stats('focus'),
    frenzy: { rate: 1.18, rangeMul: 1.3, cdMul: 1, chain: false, time: 10, tint: '#ffe98a' },
    view: {
      kind: 'sprite', common: '/sprites/arale/common.png', special: '/sprites/arale/special.png', height: 181,
      frenzy: '/sprites/arale/frenzy.png',
    },
    skills: [
      skill(0, 'light', '拍拍'),
      skill(1, 'heavy', '横踢'),
      skill(2, 'light', '高能量！', {
        damage: 14, count: 7, interval: .1, range: 160, start: .15, duration: 1.2, cd: 5,
        gain: 4, knock: 0, knockOnBlock: true, fx: 'flurry',
        react: { kind: 'pin', stun: .2 },
        finale: { knock: 560, knockOnBlock: false, react: { forceKnock: true } },
        brief: '七连快拳压制，末拳强{击退}', detail: '身前七连快拳持续压制目标，末拳强{击退}',
      }),
      skill(3, 'projectile', '高音量！', {
        damage: 13, count: 3, interval: .5, speed: 300, size: 150, life: 2.7,
        start: .25, duration: 1.5, cd: 7, knock: 120, fx: 'mega',
        contact: 'pass',
        brief: '连发三道慢速{穿透}音波推进；{仅限地面}', detail: '连发三道慢速{穿透}音波横推全场；{仅限地面}',
      }),
      skill(4, 'endure', '高肌肉！', {
        damage: 0, range: 190, start: .35, duration: .9, cd: 10, fx: 'muscle',
        onActive: [
          { op: 'mod', kind: 'muscle', time: 7 },
          { op: 'fx', life: .75, radius: 190 },
          { op: 'repel', push: 500 },
        ],
        brief: '{霸体}{震开}周围；自身增伤', detail: '起手{霸体}{震开}周围目标；自身 7 秒内造成伤害 +30%',
      }),
      skill(5, 'endure', '梦想即力量！', {
        cost: 105, damage: 0, range: 220, start: .5, duration: .9, fx: 'dream',
        onActive: [
          { op: 'form' },
          { op: 'mod', kind: 'brace' },
          { op: 'mod', kind: 'noGain' },
          { op: 'fx', life: .9, radius: 220 },
          { op: 'repel', push: 420 },
        ],
        brief: '{震开}并{狂化}：获{真霸体}强化 J / K；{禁止回气}', detail: '{震开}周围并进入{狂化} 10 秒：获得{真霸体}，J / K 攻速与射程提高；期间{禁止回气}',
      }),
    ],
  },
  {
    id: 'nonoka', name: '宫永野乃花', title: '吉他 / 国王', quote: '对半分！', color: '#FFBBCC',
    bands: ['yumemita'],
    ...stats('rush'),
    frenzy: { rate: 1, rangeMul: 1.65, cdMul: 2, damageMul: 2.4, chain: false, air: true, lock: true, time: 7, tint: '#ffd0dc' },
    view: {
      kind: 'sprite', common: '/sprites/nonoka/common.png', special: '/sprites/nonoka/special.png', height: 181,
      king: '/sprites/nonoka/king.png',
      // Staff fills the cell, so the body reads short. Playback only; feet stay on the cell bottom.
      kingScale: 1.1,
    },
    skills: [
      skill(0, 'light', '轻拍'),
      skill(1, 'heavy', '横踢'),
      skill(2, 'grab', '食兔者', {
        damage: 18, range: 175, start: .18, duration: 1.4, cd: 7, speed: 580, knock: 0, fx: 'rabbit',
        hold: { lunge: .3, reach: 52, beats: 3, gap: .2 },
        react: { kind: 'pin', stun: .25, holdStill: true },
        brief: '{突进}{抓投}三连咬击；不{击倒}', detail: '向前{突进}{抓投}，固定目标连咬三段；结算不{击倒}',
      }),
      skill(3, 'grab', '抱抱还是亲亲', {
        damage: 10, range: 90, start: .16, duration: 2.05, cd: 9, speed: 420, knock: 110, fx: 'kiss',
        hold: { lunge: .24, reach: 48, beats: 5, gap: .3 },
        react: { kind: 'pin', stun: .28, holdStill: true },
        finale: { react: { kind: 'knockdown', vy: -120, knocked: .9, stun: .45 } },
        brief: '短距{突进}{抓投}五连击，末段{击倒}', detail: '短距{突进}{抓投}，1.5 秒内连亲五段，末段{击倒}',
      }),
      skill(4, 'endure', '对半分', {
        damage: 0, range: 0, start: .35, duration: .85, cd: 10, fx: 'half',
        onActive: [{ op: 'summon', kind: 'half' }],
        brief: '在目标身后召唤影分身协战（仅普攻）', detail: '在目标身后召唤存在 6 秒的影分身（20% 生命、30% 伤害，仅施放普攻）',
      }),
      skill(5, 'endure', 'Nono国王', {
        cost: 115, damage: 0, range: 160, start: .4, duration: .85, fx: 'king',
        onActive: [
          { op: 'form', king: true },
          { op: 'mod', kind: 'noGain' },
          { op: 'fx', life: .7, radius: 160 },
          { op: 'repel', push: 380 },
        ],
        brief: '{震开}并{狂化}仅留强化普攻；冷却翻倍、{禁止回气}', detail: '{震开}周围并进入国王{狂化} 7 秒：锁定技能，J / K 范围 +65%、伤害 +110%、冷却翻倍；期间{禁止回气}',
      }),
    ],
  },
  {
    id: 'ritsu', name: '峰月律', title: '节奏吉他 / 肉盾', quote: '10磅！七分熟！其中5磅配蒜香酱！剩下的配和风夏里亚宾酱！', color: '#4477CC',
    bands: ['yumemita'],
    ...stats('armor'),
    view: {
      kind: 'sprite', common: '/sprites/ritsu/common.png', special: '/sprites/ritsu/special.png', height: 181,
    },
    skills: [
      skill(0, 'light', '轻拍'),
      skill(1, 'heavy', '横踢'),
      skill(2, 'sweep', '超级带骨肉', {
        // Three sheet frames. A long hold on each one reads as a freeze, so the swing is short.
        damage: 64, range: 176, start: .2, duration: .5, cd: 8, knock: 520, fx: 'rib',
        brief: '带骨肉重砸并{击倒}；{仅限地面}', detail: '挥舞带骨肉重砸地面并{击倒}目标；{仅限地面}',
      }),
      skill(3, 'dash', '肉串刺击', {
        // 69 active frames at 668 px/s is 384px, four tenths of the 960-wide stage.
        damage: 36, range: 100, start: .12, duration: .78, cd: 6, speed: 668, knock: 160, fx: 'skewer', reach: 'ground',
        brief: '持肉串{突进}{穿透}；{仅限地面}', detail: '持肉串向前{突进}约半屏并{穿透}目标；{仅限地面}',
      }),
      skill(4, 'heavy', '大份牛排', {
        damage: 0, range: 0, start: .36, duration: .8, cd: 8, fx: 'steak',
        onActive: [
          { op: 'heal', hp: 40 },
          { op: 'mod', kind: 'brace', time: 4 },
          { op: 'fx', life: .55, y: -118, dir: true, color: '#6eb6ff' },
        ],
        brief: '进食牛排回血并获{霸体}；前摇受击作废', detail: '进食牛排回复 40 生命，并获得{霸体} 4 秒；前摇受击则作废',
      }),
      skill(5, 'endure', '超恢复', {
        cost: 140, damage: 0, range: 0, start: .45, duration: .9, fx: 'feast',
        onActive: [
          { op: 'mod', kind: 'brace', time: 6 },
          { op: 'mod', kind: 'feast', time: 6 },
          { op: 'mod', kind: 'noGain', time: 6 },
          { op: 'fx', type: 'burst', life: .4, radius: 80, color: '#9ad4ff' },
        ],
        brief: '{霸体}持续回复；禁用 J / K、{禁止回气}', detail: '6 秒内获得{霸体}并每秒回复 18 生命；期间禁用 J / K（U / I / O 照常）且{禁止回气}',
      }),
    ],
  },
  {
    id: 'miyako', name: '藤都子', title: '键盘 / 阴角', quote: '临！兵！斗！者！皆！阵！烈！在！前！', color: '#9977CC',
    bands: ['yumemita'],
    ...stats('focus'),
    view: {
      kind: 'sprite', common: '/sprites/miyako/common.png', special: '/sprites/miyako/special.png', height: 181,
      extras: ['/sprites/miyako/seal.png'],
    },
    skills: [
      skill(0, 'light', '轻点'),
      skill(1, 'heavy', '横踢'),
      skill(2, 'heavy', '巨羊羹砸击', {
        damage: 20, range: 186, start: .24, duration: .58, cd: .7, knock: 120, fx: 'yokan', reach: 'ground',
        frail: 2, frailBonus: .2, holdEndure: true,
        brief: '{霸体}巨羊羹下砸；命中{脆弱}，{仅限地面}', detail: '全程{霸体}以巨羊羹下砸；命中施加{脆弱} 2 秒（受伤 +20%）；{仅限地面}',
      }),
      skill(3, 'heavy', '秋叶原马拉松', {
        damage: 0, range: 0, start: .28, duration: .65, cd: 9, fx: 'marathon',
        onFinish: [
          { op: 'mod', kind: 'sprint', time: 4.5 },
          { op: 'mod', kind: 'poise', time: 4.5 },
          { op: 'fx', life: .55, y: -70, radius: 80 },
        ],
        brief: '蓄势后加速并获{霸体}；前摇受击作废', detail: '蓄势完成后，4.5 秒内移速提高并获得{霸体}；前摇受击则作废',
      }),
      skill(4, 'heavy', '满月嚎叫', {
        damage: 70, range: 180, start: .4, duration: .72, cd: 7, knock: 580, fx: 'howl',
        hitbox: 'disc', superArmor: true,
        brief: '{真霸体}大范围音波强{击退}', detail: '全程{真霸体}，释放大范围圆形音波强{击退}周围目标',
      }),
      skill(5, 'projectile', '九字真言', {
        cost: 110,
        // focus multiplies shot speed by 1.15; 366 lands on about 421, and 0.7s of that is ~295px.
        // .09 keeps each seal tick outside the .075s blockstun, so holding guard really can
        // carry the early segments and only the later ones break through.
        damage: 36, count: 1, speed: 366, size: 140, life: .7, interval: .09,
        // Six seal segments run off stepSealVolleys; count 1 here only shapes the projectile.
        guardPlan: [8, 12, 18, 32, 50, 75],
        start: .55, duration: .9, knock: 0, fx: 'seal', hitstop: .09,
        solid: false,
        brief: '身前{穿透}法阵六连击；命中{驱邪}', detail: '身前推进{穿透}法阵连击六段并{破防}；命中施加{驱邪} 3 秒',
      }),
    ],
  },
  {
    id: 'yuno', name: '千石由乃', title: 'DJ / 音控', quote: '已经结束的事情，和不想结束的心情是两码事吧？', color: '#EE5577',
    bands: ['yumemita'],
    ...stats('focus'),
    view: {
      kind: 'sprite', common: '/sprites/yuno/common.png', special: '/sprites/yuno/special.png', height: 181,
      extras: ['/sprites/yuno/meat.png', '/sprites/yuno/note.png'],
    },
    skills: [
      skill(0, 'light', '轻点'),
      skill(1, 'heavy', '横踢'),
      skill(2, 'light', '韵律直觉', {
        damage: 36, count: 6, interval: .42, range: 130, start: .22, duration: 2.75, cd: 3, knock: 460, gain: 4, fx: 'groove',
        hitbox: 'disc',
        brief: '点按{震开}；长按连推并射{追踪}音符', detail: '点按{震开}周围目标；长按持续推开，自第 2 拍起发射慢速{追踪}音符；{仅限地面}',
      }),
      skill(3, 'projectile', '带骨肉之人', {
        damage: 30, speed: 340, size: 48, life: 999, start: .23, duration: .53, cd: 3.2, knock: 120, gain: 4, fx: 'meat',
        contact: 'pass', solid: false,
        brief: '掷出{穿透}带骨肉往返，自身回收消散', detail: '掷出旋转带骨肉，在场地两侧往返{穿透}飞行，直至自身接触回收',
      }),
      skill(4, 'heavy', '高性能作曲AI', {
        damage: 28, count: 18, interval: .12, range: 0, start: .45, duration: 2.6, cd: 8, knock: 0, gain: 0, fx: 'compose',
        brief: '身前无硬直音符雨；离区即停，{禁止回气}', detail: '身前降下高密度无硬直音符雨，离开落区即停止；全段{禁止回气}',
      }),
      skill(5, 'endure', '直接无限大', {
        damage: 0, range: 0, start: .4, duration: .7, fx: 'infinite',
        onActive: [
          { op: 'mod', kind: 'debt', time: 8 },
          { op: 'mod', kind: 'noGain', time: 8, max: true },
          { op: 'fx', type: 'burst', life: .7, radius: 120 },
        ],
        brief: '{霸体}并开启{记账}；期间{禁止回气}', detail: '获得{霸体}并开启{记账} 8 秒；期间{禁止回气}',
      }),
    ],
  },
  {
    id: 'kasumi', name: '户山香澄', title: '主唱 / 邦高祖', quote: '一起キラキラドキドキ吧！', color: '#FF5522',
    bands: ['poppin-party'],
    ...stats('beat'),
    view: {
      kind: 'sprite', common: '/sprites/kasumi/common.png', special: '/sprites/kasumi/special.png', height: 176, lift: 5,
      extras: ['/sprites/kasumi/star.png'],
    },
    skills: [
      skill(0, 'light', '轻扫'),
      skill(1, 'heavy', '横踢'),
      skill(2, 'projectile', '小星星', {
        damage: 11, count: 10, interval: .12, size: 46, start: .2, duration: 1.6, cd: 2.5, life: 1.2,
        knock: 0, gain: 2, fx: 'star',
        floor: 'pop',
        brief: '斜落十颗星雨连环{硬直}；落空化作星星贴纸', detail: '召出十颗高速星弹斜落身前区域，命中{硬直}可连续衔接；落空的星弹贴在地面成为星星贴纸，每次至多两张，目标踩上即撕下',
      }),
      skill(3, 'heavy', 'PoPiPa！', {
        damage: 50, range: 135, knock: 520, start: .24, duration: .6, cd: 4.5, fx: 'poppa',
        brief: '五色圆阵收拢贴纸重击；命中强{击退}', detail: '摆出五色圆阵，吸收身旁至多五张星星贴纸并重击身前，每张伤害 +10；命中强{击退}目标',
      }),
      skill(4, 'grab', '贴贴', {
        damage: 14, range: 95, speed: 520, start: .18, duration: 1.7, cd: 8,
        knock: 0, gain: 2, fx: 'hug',
        hold: { lunge: .3, reach: 50, beats: 6, gap: .16 },
        react: { kind: 'pin', stun: .22, holdStill: true },
        brief: '{突进}{抓投}六连拥抱；末段贴上星星贴纸', detail: '向前{突进}{抓投}目标并连击六段；末段在目标头顶贴上星星贴纸 8 秒，星之鼓动据此追踪落点',
      }),
      skill(5, 'projectile', '星之鼓动', {
        cost: 125, damage: 195, size: 480, start: 1.0, duration: 1.4, life: 3, knock: 0, gain: 0, fx: 'wish',
        contact: 'pass', solid: false, noBlock: true,
        root: 3, rootBreak: 0, rootPin: true,
        brief: '贴纸召来巨星并{定身}；{不可格挡}', detail: '祈愿 1 秒标记落点，贴纸化作先导星，随后降下半屏巨星；追踪头顶贴纸，命中{定身} 3 秒（受击不解除）；{不可格挡}',
      }),
    ],
  },
  {
    id: 'arisa', name: '市谷有咲', title: '键盘 / 仓库大王', quote: '一开始以为你只是个脑袋空空的乐天家伙呢。', color: '#AA66DD',
    bands: ['poppin-party'],
    ...stats('armor'),
    // Neutral on purpose: the frenzy clock only drives the box form's king sheet swap.
    frenzy: { rate: 1, rangeMul: 1, cdMul: 1, chain: false, time: 7 },
    view: {
      kind: 'sprite', common: '/sprites/arisa/common.png', special: '/sprites/arisa/special.png', height: 175, lift: 5,
      box: '/sprites/arisa/box.png',
    },
    skills: [
      skill(0, 'light', '弹键盘'),
      skill(1, 'heavy', '横踢'),
      skill(2, 'heavy', '认真模式', {
        damage: 0, range: 0, start: .35, duration: .75, cd: 9, fx: 'boost',
        onActive: [
          { op: 'mod', kind: 'muscle', time: 6 },
          { op: 'mod', kind: 'poise', time: 6 },
          { op: 'fx', life: .75, radius: 90 },
        ],
        brief: '蓄势增伤并获{霸体}；前摇受击作废', detail: '蓄势完成后，6 秒内造成伤害 +30% 并获得{霸体}；前摇受击则作废',
      }),
      skill(3, 'projectile', '才没有喜欢你呢', {
        damage: 28, speed: 460, size: 56, start: .35, duration: .9, cd: 7, life: 2.2, knock: 0, fx: 'bubble',
        root: 3, rootPin: true,
        brief: '发射对话气泡；命中{定身}', detail: '发射对话气泡飞弹；命中施加{定身} 3 秒',
      }),
      skill(4, 'endure', '脸靠的太近了', {
        damage: 34, range: 280, start: .26, duration: .85, cd: 8, knock: 620, breakout: true, fx: 'tsun',
        hitbox: 'radial',
        brief: '{霸体}周身音波强{击退}；可{解控}', detail: '前摇{霸体}挡 1 次攻击，释放周身音波强{击退}周围目标；可{解控}',
      }),
      skill(5, 'endure', '无敌仓库大王', {
        cost: 140, damage: 0, range: 200, start: .4, duration: .85, fx: 'box',
        onActive: [
          { op: 'form', king: true },
          { op: 'mod', kind: 'noGain' },
          { op: 'mod', kind: 'poise' },
          { op: 'mod', kind: 'box' },
          { op: 'fx', life: .6, floor: true, radius: 200 },
          { op: 'repel', push: 380 },
        ],
        brief: '{震开}并化作纸箱{霸体}减伤回血；{禁止回气}', detail: '{震开}周围并化作纸箱 7 秒：获{霸体}、受伤 -50%、每秒回复 15 生命；期间仅留 J / K 且{禁止回气}',
      }),
    ],
  },
  {
    id: 'tae', name: '花园多惠', title: '吉他 / 花园警察', quote: '喜欢就没问题，吉他是给喜欢弹的人弹的。', color: '#0077DD',
    bands: ['poppin-party'],
    ...stats('rush'),
    view: { kind: 'sprite', common: '/sprites/tae/common.png', special: '/sprites/tae/special.png', height: 174, specialScale: 1.07 },
    // 花园多惠（萌娘百科）: Poppin'Party 的主音吉他，天然、电波，黑长直，每天晨跑；家里至少 23 只兔子，最爱异色瞳的小欧。
    // 称号取别号「花园警察」（官方四格「花园 land」）。全部空手；兔子都由代码画（taeFx.ts），没有外置图。
    skills: [
      // 天然 (萌娘百科: 天然、电波).
      skill(0, 'light', '天然'),
      // 兔子蹬: a rabbit's kick with the hind legs.
      skill(1, 'heavy', '兔子蹬'),
      // 神出鬼没 (combat.ts step_burrow): 「瞬移怪」 — down a rabbit hole, up out of one under the foe.
      skill(2, 'launch', '神出鬼没', {
        damage: 52, range: 110, start: .22, duration: 1.35, cd: 7, knock: 30, noBlock: true, fx: 'tae-burrow',
        brief: '钻洞{无敌}破土{挑空}；{不可格挡}，预警可躲',
        detail: '钻入兔洞{无敌} 0.36 秒，自目标原位置破土{挑空}；{不可格挡}，兔耳预警时离位可躲',
      }),
      // 花园警察，出动！ (combat.ts step_police): the cap, the lunge, the cuffs; caught mid-move is 现行犯.
      skill(3, 'grab', '花园警察，出动！', {
        damage: 30, range: 96, speed: 560, start: .2, duration: 1, cd: 9, knock: 0, fx: 'tae-police',
        root: 2, rootPin: true,
        brief: '短距{突进}{抓投}并{定身}；抓出招延长',
        detail: '短距{突进}{抓投}，命中施加{定身} 2 秒；若捕获正在出招的目标，{定身}延长至 3 秒',
      }),
      // 欢迎来到兔子王国 (combat.ts step_hop): five rabbits hop out of a hole at her feet, 小欧 last.
      skill(4, 'projectile', '欢迎来到兔子王国', {
        damage: 12, count: 5, interval: .2, speed: 380, size: 60, start: .3, duration: 1.3, cd: 8, life: 2, knock: 40,
        fx: 'tae-hop', solid: false,
        finale: { damage: 28, knock: 260, react: { kind: 'knockdown', vy: -180, knocked: .6 } },
        brief: '召唤五只兔子冲锋，末只{击倒}；{仅限地面}',
        detail: '自兔洞依次冲出五只兔子，末只 28 伤害并{击倒}；{仅限地面}',
      }),
      // 花园兔王 (combat.ts step_warren): the warren erupts round the foe, 小欧 throws them up, her rabbit kick.
      skill(5, 'launch', '花园兔王', {
        cost: 180, damage: 10, range: 200, start: .55, duration: 3.2, knock: 0, gain: 2, fx: 'tae-warren',
        guardPlan: [5, 6, 10, 16, 26, 40],
        finale: { damage: 100, knock: 480, react: { kind: 'knockdown', vy: -280, knocked: 1 } },
        brief: '{霸体}兔群{上托}接终结踢{击倒}；后两段{不可格挡}',
        detail: '全程{霸体}在目标脚下召出八只兔子连续{上托}并{破防}；随后小欧{挑空}（30 伤害）并接空中兔子蹬 100 伤害{击倒}，后两段{不可格挡}',
      }),
    ],
  },
  {
    id: 'saaya', name: '山吹沙绫', title: '鼓手 / 面包圣女', quote: '用擀面杖代替鼓棒？开玩笑的！', color: '#FFCC11',
    bands: ['poppin-party'],
    ...stats('beat'),
    view: {
      kind: 'sprite', common: '/sprites/saaya/common.png', special: '/sprites/saaya/special.png', height: 181, lift: 5,
      extras: ['/sprites/saaya/oven.png'],
    },
    // 山吹沙绫（萌娘百科）: Poppin'Party 的鼓手，商店街「山吹烘焙坊」的看板娘，照顾弟妹的「PPP 的妈」；茶发单马尾、蓝瞳。
    // 称号取别号「面包圣女」，quote 是萌百题头。全部空手：面团、火、面包屑都由代码画（saayaFx.ts），只有 L 的砖窑是外置图。
    skills: [
      // 欢迎光临: the shop counter greeting.
      skill(0, 'light', '欢迎光临'),
      // 擀面杖代替鼓棒 (萌娘百科题头): both palms pressed forward and pushed, like rolling dough — empty-handed.
      skill(1, 'heavy', '擀面杖代替鼓棒'),
      // 乖，摸摸头 (game/saaya.ts step_pat): 「PPP 的妈」 — three soft pats on the head and they nod off (定身, 'sleepy').
      skill(2, 'grab', '乖，摸摸头', {
        damage: 24, range: 90, speed: 900, start: .22, duration: 1.25, cd: 9, knock: 0, fx: 'saaya-pat',
        root: 2, rootPin: true,
        brief: '远距高速{突进}{抓投}；命中{定身}',
        detail: '远距高速{突进}{抓投}，摸头三段后施加{定身} 2 秒；{仅限地面}',
      }),
      // 面团发酵中 (game/saaya.ts step_dough): 「发酵少女」(萌百别号、PICO 卡名) — a dough on the floor that rises and pops.
      skill(3, 'projectile', '面团发酵中', {
        damage: 30, start: .25, duration: .6, cd: 8, life: 1.5, size: 90, knock: 80, fx: 'saaya-dough', reach: 'ground', solid: false,
        react: { kind: 'launch', vy: -520, knocked: .8 },
        brief: '放置面团延时爆破{挑空}；遇火倍伤扩圈，{仅限地面}',
        detail: '抛下面团，落地 1.2 秒后爆破{挑空}；受《唐突喷火》引爆时提前炸裂，伤害翻倍且范围扩大至 3 倍；{仅限地面}，限存 1 团',
      }),
      // 唐突喷火 (game/saaya.ts step_fire): PICO 里在 live 上突然喷火; B 站「在 live 上唐突喷火的山吹沙绫」.
      skill(4, 'projectile', '唐突喷火', {
        damage: 30, range: 260, start: .3, duration: 1.85, cd: 2, knock: 0, fx: 'saaya-fire', solid: false, hitstop: .012, shake: 1,
        status: [{ kind: 'burn', time: 3, dmg: 6, tick: .5, mark: 'saaya-toast' }],
        brief: '原地喷火，长按延时长冷却；连中{烧焦}并引爆面团',
        detail: '原地喷火 0.8 秒（长按 1.2 秒、冷却 8 秒），续段 8 伤害；连中 4 段{烧焦} 3 秒（每跳 6 伤害）并引爆面团',
      }),
      // 山吹烘焙坊，营业中！ (game/saaya.ts step_bake): 自家面包店 — knead them, roll them flat, into the oven, 叮.
      skill(5, 'grab', '山吹烘焙坊，营业中！', {
        cost: 130, damage: 12, range: 100, speed: 520, start: .3, duration: 3.2, knock: 0, gain: 2, fx: 'saaya-bake',
        finale: { damage: 100, knock: 140, react: { kind: 'knockdown', vy: -520, knocked: .9 } },
        brief: '{突进}{抓投}入窑烘烤{击倒}；目标{烧焦}增伤',
        detail: '{突进}{抓投}连击五段，出炉造成 100 伤害并{击倒}；若目标已处{烧焦}，全段伤害 +25%；{仅限地面}',
      }),
    ],
  },
  {
    id: 'rimi', name: '牛込里美', title: '贝斯 / 告一段螺', quote: '我的心，就是巧克力螺～', color: '#FF55BB',
    bands: ['poppin-party'],
    ...stats('focus'),
    view: {
      kind: 'sprite', common: '/sprites/rimi/common.png', special: '/sprites/rimi/special.png', height: 172, lift: 5, specialScale: 1.1,
      extras: ['/sprites/rimi/cornet.png', '/sprites/rimi/cornet-rimi.png', '/sprites/rimi/tv.png', '/sprites/rimi/ghost.png'],
    },
    // 牛込里美（萌娘百科）: Poppin'Party 的贝斯，P 团最矮（150cm），黑色短发齐刘海、发夹；胆小认生，一紧张就冒关西腔；山吹面包房的
    // 常客，「生活就是巧克力螺」，别号「告一段"螺"」；恐怖片爱好者、濑田薰的铁粉。称号取别号，quote 取角色歌《私の心はチョココロネ》。
    // 全部空手：巧克力螺、巨型螺、老电视、幽灵是四张外置图，其余由代码画（rimiFx.ts、game/rimi.ts）。全套不用飘字。
    skills: [
      // 请、请多指教 (认生的一推).
      skill(0, 'light', '请、请多指教'),
      // 关西腔吐槽 (一紧张就冒关西腔): a backhand なんでやねん chop.
      skill(1, 'heavy', '关西腔吐槽'),
      // 今晚放映恐怖片 (game/rimi.ts step_tv; PICO Fever #15「ポピモニロードショー」, 弹幕「队友被打还叫好的屑里美」): an old TV,
      // a ghost crawling out of it along the floor; the ankle it reaches is held (定身, 'rimi-hands').
      skill(2, 'projectile', '今晚放映恐怖片', {
        damage: 12, speed: 160, range: 520, size: 80, start: .32, duration: .75, cd: 10, knock: 0, fx: 'rimi-tv', solid: false,
        root: 1.8, rootPin: true,
        brief: '放置电视召幽灵慢进{定身}；{仅限地面}，限一只',
        detail: '放下老电视，幽灵贴地缓行，命中施加{定身} 1.8 秒；{仅限地面}，格挡即消散，限存 1 只',
      }),
      // 巧克力螺，请收下！ (game/rimi.ts step_toss; PICO 片头往观众席撒巧克力螺): four cornets in arcs; the ones that miss lie
      // on the floor and she eats them (hp and 气).
      skill(3, 'projectile', '巧克力螺，请收下！', {
        damage: 14, count: 4, size: 40, start: .26, duration: .62, cd: 7, knock: 60, fx: 'rimi-cornet', solid: false,
        react: { kind: 'stand', stun: .25 },
        brief: '抛撒四枚巧克力螺；落地拾取回血回气',
        detail: '抛物线撒出四枚巧克力螺；未命中则落地留存 4 秒（上限 4 枚），自身拾取回复 8 生命与 10 气',
      }),
      // 告一段"螺" (game/rimi.ts step_drill; 别号「告一段"螺"」, B 站「海螺包是最卑鄙的女人」): a cornet as a drill, then a
      // chocolate spray (冻僵, 'rimi-choco').
      skill(4, 'dash', '告一段"螺"', {
        damage: 9, range: 260, speed: 560, start: .2, duration: 1, cd: 6, knock: 0, fx: 'rimi-drill',
        finale: { damage: 22, knock: 220, react: { kind: 'stand', stun: .4 }, status: [{ kind: 'chill', time: 3, mark: 'rimi-choco', move: .6, jump: .75, atk: .8 }] },
        brief: '大螺{突进}五段钻击；末段施加{冻僵}',
        detail: '持巨型巧克力螺{突进}推进四段，末段喷射巧克力造成 22 伤害并施加{冻僵} 3 秒',
      }),
      // 我的心是巧克力螺 (game/rimi.ts step_roll; PICO #09「チョココロネだいすき」): she turns into a giant cornet that rolls to
      // the wall and back; whoever it rolls over is flattened, the second pass throws them.
      skill(5, 'projectile', '我的心是巧克力螺', {
        damage: 9, start: .75, duration: 4.2, knock: 0, gain: 1, fx: 'rimi-roll', solid: false,
        finale: { damage: 66, knock: 260, react: { kind: 'launch', vy: -760, knocked: 1 }, shake: 10 },
        guardPlan: [6, 8, 18, 26, 42],
        brief: '{霸体}化作巨螺{折返}碾压{击飞}；吸螺增伤，{仅限地面}',
        detail: '全程{霸体}化作巨螺全屏{折返}碾压六段，末段 66 伤害并{击飞}；途中吸收地面巧克力螺，每枚使末段伤害 +8；{仅限地面}',
      }),
    ],
  },
  {
    id: 'yukina', name: '凑友希那', title: '主唱 / 顶点', quote: '目标只有一个，就是顶点。', color: '#4455BB',
    bands: ['roselia'],
    ...stats('rush'),
    view: {
      kind: 'sprite', common: '/sprites/yukina/common.png', special: '/sprites/yukina/special.png', height: 181,
      extras: ['/sprites/yukina/pillar.png'],
    },
    skills: [
      skill(0, 'light', '轻扫'),
      skill(1, 'heavy', '横踢'),
      skill(2, 'launch', '火鸟', {
        // Four standing pillars, two ahead and two behind; each burns a body twice. The spawn
        // and the re-hit live in combat.ts under fx 'firebird'; count stays unset so the
        // melee-count caster never claims this move. knock 0 keeps the victim inside the
        // pillar for the second burn — the float is the whole knockback.
        damage: 18, start: .3, duration: 1.0, cd: 9, size: 110, life: .75, fx: 'firebird', knock: 0,
        brief: '前后各召两道炎柱；命中{挑空}',
        detail: '前后各喷发两道炎柱（每道至多两段）；命中{挑空}目标',
      }),
      skill(3, 'endure', '荆棘的蓝蔷薇', {
        damage: 0, range: 210, start: .3, duration: .85, cd: 10, fx: 'blue-rose',
        onActive: [
          { op: 'mod', kind: 'rose', time: 6, v: .3 },
          { op: 'fx', life: .75, radius: 210 },
          { op: 'repel', push: 520 },
        ],
        brief: '{霸体}{震开}周围；附带近战{反伤}',
        detail: '起手{霸体}{震开}周围目标；6 秒内对近战攻击施加 30%{反伤}（不含飞弹）',
      }),
      skill(4, 'endure', '顶点', {
        damage: 48, range: 520, start: .45, duration: .9, cd: 13, fx: 'summit',
        noBlock: true, react: { kind: 'none' },
        brief: '全屏音波{击飞}；{不可格挡}{不可跳跃}',
        detail: '起手{霸体}释放全屏音波{击飞}全体目标；{不可格挡}{不可跳跃}',
      }),
      skill(5, 'endure', '漆黑呐喊', {
        cost: 150, damage: 0, range: 0, start: .55, duration: 1.1, fx: 'black-shout',
        onActive: [
          { op: 'mod', kind: 'shout', time: 8 },
          { op: 'mod', kind: 'poise', time: 8 },
          { op: 'mod', kind: 'noGain', time: 8 },
          { op: 'fx', life: .8, radius: 130, flash: .3, announce: { color: '#8fd8ff', life: .9, size: 19, y: -240 } },
        ],
        brief: '获高额增伤与{霸体}；{禁止回气}，结束反噬',
        detail: '8 秒内造成伤害 +150% 并获得{霸体}；期间{禁止回气}，结束时反噬 10% 最大生命（可致死）',
      }),
    ],
  },
  {
    id: 'sayo', name: '冰川纱夜', title: '吉他 / 节拍器', quote: '像正式演出那样练习，像练习那样正式演出。', color: '#00AABB',
    bands: ['roselia'],
    ...stats('focus'),
    view: {
      kind: 'sprite', common: '/sprites/sayo/common.png', special: '/sprites/sayo/special.png', height: 181,
      // common 半表放大后 special 没跟着放大，格内再放会出界。播放时绕脚线放大。
      specialScale: 1.1,
      extras: ['/sprites/sayo/arrow.png', '/sprites/sayo/flame.png'],
    },
    skills: [
      skill(0, 'light', '指正'),
      skill(1, 'heavy', '横踢'),
      skill(2, 'projectile', '百发百中', {
        damage: 36, cd: 4, start: .26, duration: .8, speed: 700, life: .95, size: 28, knock: 160, fx: 'arrow',
        brief: '发射高速笔直音矢；收招较长',
        detail: '发射一发高速窄判定音矢；出手后摇较长',
      }),
      skill(3, 'projectile', '秋时雨', {
        // Five drops at the release frame. interval 0 dumps the volley in one step, then a short tail.
        damage: 40, count: 5, interval: 0, cd: 4.5, start: .32, duration: .44, knock: 40, size: 36, life: 1.1,
        motion: 'fall', floor: 'splash', solid: false, fx: 'shigure',
        brief: '{脱手}降下五道雨箭；不可击落，间隙可躲',
        detail: '{脱手}在身前齐落五道无法被弹幕击落的雨箭；雨箭间距较宽，立于间隙可躲避',
      }),
      skill(4, 'light', '忧伤节拍器', {
        damage: 24, count: 4, interval: .22, cd: 7, start: .36, duration: 1.3, range: 156, reach: 'low', fx: 'metronome',
        finale: { knock: 340, react: { kind: 'knockdown', vy: -200, knocked: .72 } },
        brief: '等间隔四连扫弦，末段{击倒}；{仅限地面}',
        detail: '等间隔四连扫弦，首段命中可连贯接满，末段{击倒}；{仅限地面}',
      }),
      skill(5, 'projectile', '冰川打火姬', {
        // count 1 keeps the super projectile template from firing three shots. emit owns the tongue
        // and keeps it until the tail leaves the screen.
        damage: 160, count: 1, start: .45, duration: 1.15, speed: 720, knock: 380, size: 220, fx: 'jewel',
        contact: 'pass', solid: false, noBlock: true,
        brief: '释放贴地{穿透}火舌{击倒}；{不可格挡}{仅限地面}',
        detail: '释放贴地{穿透}火舌灼烧前方目标并{击倒}；{不可格挡}{仅限地面}',
      }),
    ],
  },
  {
    id: 'lisa', name: '今井莉莎', title: '贝斯 / 慈母', quote: '有我在呢，交给莉莎姐吧☆', color: '#DD2200',
    bands: ['roselia'],
    ...stats('beat'),
    view: {
      kind: 'sprite', common: '/sprites/lisa/common.png', special: '/sprites/lisa/special.png', height: 177,
      extras: ['/sprites/lisa/cat.png'],
    },
    // 今井莉莎（萌娘百科）: Roselia 的贝斯，外表辣妹、内里人妻，R 团的精神支柱；理解力满级，友希那不开口她也全懂。
    // 称号取注释「R 组慈母」。全部空手；猫是外置图 cat.png，曲奇、花草茶、线和星星都由代码画（lisaFx.ts）。
    skills: [
      // 贴心 (萌娘百科: 会照顾人).
      skill(0, 'light', '贴心'),
      // 辣妹踢 (萌娘百科萌点: 辣妹).
      skill(1, 'heavy', '辣妹踢'),
      // 元气辣妹☆ (lisa.ts step_gal): the stock dash, a trail of little stars, a hair flick on the hit.
      skill(2, 'dash', '元气辣妹☆', {
        damage: 38, range: 100, start: .12, duration: .72, cd: 5, speed: 880, knock: 240, fx: 'lisa-gal',
        brief: '半屏滑步{突进}，甩发{击退}',
        detail: '滑步{突进}约半屏，终段甩发横扫并{击退}目标',
      }),
      // 银猫扑脸 (lisa.ts, PICO Fever 第 18 话): a silver cat runs along the floor and clings to the face it reaches.
      skill(3, 'projectile', '银猫扑脸', {
        damage: 16, speed: 460, size: 56, life: 1.6, start: .28, duration: .8, cd: 9, knock: 0, fx: 'lisa-cat',
        status: [{ kind: 'confuse', time: 2, mark: 'lisa-cat' }],
        react: { kind: 'stand', stun: .3 },
        brief: '银猫贴地扑击附身连挠；命中{混乱}，{仅限地面}',
        detail: '放出银猫贴地冲出，命中附身 2 秒并施加{混乱} 2 秒，期间追加四段各 6 伤害（目标倒地提前解除）；{仅限地面}',
      }),
      // 不用说我也懂 (lisa.ts, PICO Fever 第 24 话): a read on her; the first U / I / O a foe starts is cut off.
      skill(4, 'endure', '不用说我也懂', {
        damage: 30, range: 0, start: .2, duration: .45, cd: 14, knock: 70, fx: 'lisa-read',
        brief: '读招预判：瞬移打断下次技能并{硬直}',
        detail: '4 秒内可照常行动，目标首次施放 U / I / O 时瞬移弹额打断并使其进入冷却，造成 0.8 秒{硬直}；{解控}与全程{无敌}招式除外',
      }),
      // 特制曲奇·隐藏风味 (lisa.ts, 萌娘百科名场面「莉莎在饼干里加芥末」): a cookie into the mouth; the mustard goes off later.
      skill(5, 'projectile', '特制曲奇·隐藏风味', {
        cost: 120, damage: 20, count: 1, start: .5, duration: 1.1, knock: 0, gain: 2, fx: 'lisa-cookie', solid: false,
        finale: { damage: 100, knock: 380, react: { kind: 'knockdown', vy: -300, knocked: 1 } },
        brief: '抛出曲奇延时爆辣{击倒}并{烧焦}；{不可格挡}{仅限地面}',
        detail: '朝最近目标抛出心形曲奇，1.5 秒后爆发 100 伤害、{击倒}并施加{烧焦} 4 秒（遇{无敌}延后结算）；{不可格挡}{仅限地面}',
      }),
    ],
  },
  {
    id: 'ako', name: '宇田川亚子', title: '鼓手 / 大魔姬', quote: '吾乃暗之大魔姬……呃、那个……总之就是超——帅的！', color: '#DD0088',
    bands: ['roselia'],
    ...stats('beat'),
    view: {
      kind: 'sprite', common: '/sprites/ako/common.png', special: '/sprites/ako/special.png', height: 171, lift: 5,
      extras: ['/sprites/ako/rinko.png', '/sprites/himari/friends.png'],
    },
    // 宇田川亚子（萌娘百科）: Roselia 的鼓手，别号「暗之大魔姬」；极度中二，但中二台词总卡壳，要燐子「提词姬」救场；
    // 自称姐姐巴之下的「世界第二强鼓手」；和燐子在网游 NFO 认识（官方小游戏「邪灵大法师-宇田川亚子」）；
    // 《元祖！BanG Dream Chan》#25「宇田川催眠波」。全部空手；燐子是 rinko.png 一张，巴复用绯玛丽的 friends.png，
    // 其余由 akoFx.ts 绘制（src/game/ako.ts）。
    skills: [
      // 暗之…呃: a chuuni hand sign, and the line never finishes.
      skill(0, 'light', '暗之…呃'),
      // 堕天之踵 (圣堕天使): the little one jumps into a downward heel.
      skill(1, 'heavy', '堕天之踵'),
      // 宇田川催眠波 (元祖！BanG Dream Chan #25「你会越来越困～」): a spiral wave that puts them to sleep.
      skill(2, 'projectile', '宇田川催眠波', {
        damage: 18, speed: 520, size: 90, life: 1.2, start: .3, duration: .55, cd: 8, knock: 0,
        fx: 'ako-hypno', solid: false, root: 1,
        brief: '发射螺旋催眠波；命中{定身}',
        detail: '向前发射螺旋催眠波；命中施加{定身} 1 秒',
      }),
      // 暗黑咏唱·提词版 (中二台词卡壳，燐子提词): stuck mid-line, then 燐子 slips her the rest.
      skill(3, 'projectile', '暗黑咏唱·提词版', {
        damage: 48, speed: 600, size: 110, life: 1.3, start: .95, duration: 1.3, cd: 10, knock: 320,
        fx: 'ako-chant', solid: false,
        react: { kind: 'knockdown', vy: -220, knocked: .8 },
        brief: '咏唱卡壳受击失败返半冷却；完成后{霸体}射魔弹{击倒}',
        detail: '咏唱卡壳 0.4 秒（受击中断并返还 50% 冷却）；完成后获{霸体}并射出魔弹，命中{击倒}',
      }),
      // 世界第二强 (自称姐姐之下的「世界第二强鼓手」): two little hits, then 巴 throws the big one.
      skill(4, 'heavy', '世界第二强', {
        damage: 10, count: 3, interval: .2, range: 150, start: .18, duration: .95, cd: 8, knock: 40,
        fx: 'ako-sister', solid: false,
        finale: { damage: 36, knock: 420, react: { kind: 'knockdown', vy: -260, knocked: .9 } },
        brief: '近身二连击；任段命中召唤巴重拳{击飞}',
        detail: '近身连击两段，任一段命中即召唤巴追加重拳造成 36 伤害并{击飞}',
      }),
      // 邪灵大法师·降临 (NFO 小游戏「邪灵大法师-宇田川亚子」;「用 ako 通过第一关最难」): spirits, then the big one.
      skill(5, 'projectile', '邪灵大法师·降临', {
        damage: 6, count: 8, interval: .12, size: 60, life: 1.4, start: .5, duration: 2.3, knock: 0, gain: 1,
        fx: 'ako-nfo', solid: false, contact: 'pass',
        finale: { damage: 90, knock: 320, react: { kind: 'knockdown', vy: -260, knocked: 1, stun: .5 }, shake: 10 },
        guardPlan: [6, 6, 8, 10, 12, 14, 16, 18, 30],
        brief: '召八只{追踪}灵体，终结大灵体扑击{击倒}；{不可跳跃}',
        detail: '召唤八只无硬直{追踪}小灵体；预警后大灵体自上方扑击造成 90 伤害并{击倒}，终段{不可跳跃}',
      }),
    ],
  },
  {
    id: 'rinko', name: '白金燐子', title: '键盘 / 提词姬', quote: '我……真的可以吗？', color: '#BBBBBB',
    bands: ['roselia'],
    ...stats('focus'),
    view: {
      kind: 'sprite', common: '/sprites/rinko/common.png', special: '/sprites/rinko/special.png', height: 177, lift: 5,
      extras: ['/sprites/rinko/tent.png'],
    },
    // 白金燐子（萌娘百科）: Roselia 的键盘手，别号「燐燐」「亚子的提词姬」；社恐，平时说话 0.5 倍速、满口「……」（官方统计
    // 2018 年说了 2521 次），网游 NFO 里却打字飞快、颜文字满天飞；一个人上街就带着帐篷才不怕生；小时候钢琴比赛失利留下阴影，
    // 后来以同一首曲子重回赛场。全部空手；帐篷是外置图 tent.png，对话框、颜文字、琴键和白玫瑰都由代码画（rinkoFx.ts、game/rinko.ts）。
    skills: [
      // 那个…… (语速 0.5 倍).
      skill(0, 'light', '那个……'),
      // 请、请让开…… (社恐的一推).
      skill(1, 'heavy', '请、请让开……'),
      // 帐篷出行 (萌娘百科: 带着帐篷到街上就不会怕生; 莉莎: 反而更显眼了): in the tent she plods on, takes a fifth of every
      // hit and cannot be staggered; when it runs out she flings the whole tent.
      skill(2, 'endure', '帐篷出行', {
        damage: 30, speed: 560, size: 120, life: .6, start: .16, duration: .34, cd: 11, knock: 300, fx: 'rinko-tent',
        react: { kind: 'knockdown', vy: -260, knocked: .7 },
        brief: '躲入帐篷{霸体}高额减伤；结束掷出帐篷{击倒}',
        detail: '躲入帐篷 1.8 秒：获{霸体}、受伤 -80%、移速 -50% 且无法攻击；结束时掷出帐篷并{击倒}目标',
      }),
      // 键盘手有话要说 (2521 次「……」;「注意！我们伟大的键盘手有话要说：……」): three dots out of a speech bubble,
      // the last one leaves them with nothing to say.
      skill(3, 'projectile', '键盘手有话要说', {
        damage: 10, count: 3, interval: .26, speed: 380, size: 54, life: 2.2, start: .42, duration: 1.15, cd: 9, knock: 40,
        fx: 'rinko-dots', solid: false,
        react: { kind: 'stand', stun: .3 },
        finale: { damage: 18, size: 78, knock: 160, react: { kind: 'stand', stun: .5 }, status: [{ kind: 'silence', time: 2, mark: 'rinko-hush' }] },
        brief: '连发三枚慢速省略号；末枚命中{沉默}',
        detail: '依次发射三枚慢速省略号飞弹（末枚 18 伤害）；末枚命中施加{沉默} 2 秒',
      }),
      // 线上话痨模式 (0.5 倍速的她在网游里打字飞快、满屏颜文字): a chat window, and a barrage of kaomoji out of it.
      skill(4, 'projectile', '线上话痨模式', {
        damage: 5, count: 8, interval: .1, speed: 760, size: 46, life: 1.2, start: .3, duration: 1.25, cd: 8, knock: 0,
        fx: 'rinko-chat', solid: false,
        react: { kind: 'stand', stun: .16 },
        finale: { damage: 9, knock: 160, react: { kind: 'stand', stun: .4 } },
        brief: '原地连射八发颜文字，末发{击退}',
        detail: '原地连续发射八发高速颜文字，末发 9 伤害并{击退}目标',
      }),
      // 燐燐开花 (Ringing Bloom;「再次演出的序曲」里以同一首曲子重回钢琴比赛; 代表色白玫瑰): the spotlight and the
      // stillness of the crowd, then keys of light run along the floor; whoever they reach is held while white roses open
      // round them, and the last, great rose throws them.
      skill(5, 'projectile', '燐燐开花', {
        damage: 8, count: 6, interval: .14, speed: 1100, size: 70, life: .9, start: .9, duration: 2.75, knock: 0, gain: 1,
        fx: 'rinko-bloom', solid: false, contact: 'pass', holdEndure: true,
        finale: { damage: 72, knock: 260, react: { kind: 'launch', vy: -760, knocked: 1 }, shake: 10 },
        guardPlan: [6, 8, 16, 20, 26, 30, 40],
        brief: '{霸体}光键贴地起手，命中接白玫瑰连击{击飞}；{仅限地面}',
        detail: '全程{霸体}蓄势 0.9 秒推出光之琴键，命中{定身}并接五朵白玫瑰连击，终段大玫瑰 72 伤害并{击飞}；起手{仅限地面}',
      }),
    ],
  },
  {
    id: 'kokoro', name: '弦卷心', title: '主唱 / 微笑', quote: '为世界带来笑容！', color: '#FFEE22',
    bands: ['hello-happy'],
    ...stats('rush'),
    view: {
      kind: 'sprite', common: '/sprites/kokoro/common.png', special: '/sprites/kokoro/special.png', height: 181,
      extras: ['/sprites/kokoro/ship.png', '/sprites/kokoro/ball.png', '/sprites/kokoro/wave.png'],
    },
    skills: [
      skill(0, 'light', '拍手'),
      skill(1, 'heavy', '横踢'),
      skill(2, 'dash', '微笑大回旋', {
        damage: 40, range: 110, start: .1, duration: 1.0, cd: 5.5, speed: 820, knock: 300, fx: 'cartwheel',
        brief: '远距风车{突进}；中途可转向一次，{仅限地面}', detail: '施展大风车远距{突进}约四分之三屏；中途可转向 1 次；{仅限地面}',
      }),
      skill(3, 'projectile', '微笑号出航', {
        damage: 14, count: 12, interval: .12, speed: 400, size: 170, life: 2.6, start: .3, duration: .8, cd: 12, knock: 220, gain: 3, fx: 'smile-ship',
        solid: false,
        brief: '召唤微笑号横穿全场多段推进；后段减伤', detail: '召唤微笑号横穿全场推进，单目标至多受击 12 段；自第 7 段起每段伤害降至 20%',
      }),
      skill(4, 'projectile', '抛球杂耍', {
        damage: 12, speed: 650, size: 52, life: 6, start: .2, duration: .5, cd: 8.5, knock: 100, gain: 2, fx: 'juggle-ball',
        contact: 'pass',
        brief: '抛出反弹{穿透}彩球并逐步提速；可被击落', detail: '抛出{穿透}彩球持续弹射 6 秒，每次反弹变向并提速 20%（上限翻倍）；可被敌方弹幕击落',
      }),
      skill(5, 'projectile', '世界微笑', {
        cost: 110, damage: 26, count: 3, interval: .16, speed: 520, size: 100, life: 1.1, start: .3, duration: 1.2, knock: 350, root: 3, rootPin: true, fx: 'smile-wave',
        guardPlan: [10, 25, 70],
        control: true,
        brief: '连发三枚笑脸波{击退}；命中{定身}并{破防}', detail: '连发三枚笑脸波{击退}目标，末枚{破防}；命中施加{定身} 3 秒',
      }),
    ],
  },
  {
    id: 'kaoru', name: '濑田薰', title: '吉他 / 哈卡奈', quote: '啊……儚い。', color: '#AA33CC',
    bands: ['hello-happy'],
    ...stats('focus'),
    view: {
      kind: 'sprite', common: '/sprites/kaoru/common.png', special: '/sprites/kaoru/special.png', height: 191, lift: 5,
      // 小猫咪亲卫队: the fans are one shared sheet (cheering row, swooning row); everything else is drawn by kaoruFx.ts.
      extras: ['/sprites/kaoru/fans.png'],
    },
    // 濑田薰（萌娘百科）: Hello, Happy World! 的吉他手，羽丘「王子」，口癖「儚い」（别号哈卡奈），管粉丝叫小猫咪，身边永远
    // 围着迷妹（里美、绯玛丽是后援团铁粉）；背莎士比亚却一句不懂，被追问就「つまり、そういうことさ」；恐高，跳伞时念着
    // 不会飞的鸟的名字在空中微笑着昏了过去；千圣一声「小薰」就破功。全部空手（src/game/kaoru.ts、render/kaoruFx.ts）。
    // 彩蛋：迷妹不敢冲千圣（反击减半），对千圣谢幕会脸红。
    skills: [
      // 王子之礼 (羽丘的王子).
      skill(0, 'light', '王子之礼'),
      // 谢幕回旋踢 (演剧部的主演).
      skill(1, 'heavy', '谢幕回旋踢'),
      // 高空微笑坠落 (萌娘百科: 恐高却被心拉去跳伞，念着不会飞的鸟的名字在空中微笑着昏了过去).
      skill(2, 'endure', '高空微笑坠落', {
        damage: 26, range: 86, start: .22, duration: 1.95, cd: 9, fx: 'kaoru-fall', knock: 200, gain: 4,
        react: { kind: 'knockdown', vy: -260, knocked: .8 },
        brief: '跃向落点{霸体}下坠{击倒}；见影可躲，落地有后摇',
        detail: '跃起锁定目标原位置并{霸体}坠落，范围{击倒}周围目标；地面投影预警可离位躲避，落地有 0.4 秒后摇',
      }),
      // 似懂非懂的名言 (萌娘百科 / niconico: 引用莎士比亚却不懂意思，被追问就「つまり、そういうことさ」).
      skill(3, 'projectile', '似懂非懂的名言', {
        damage: 14, speed: 250, size: 58, life: 2.2, start: .3, duration: .7, cd: 8, knock: 60, gain: 3, fx: 'kaoru-quote',
        solid: false,
        status: [{ kind: 'confuse', time: 1.5, mark: 'kaoru-quote' }],
        react: { kind: 'stand', stun: .3 },
        brief: '发射慢速花瓣漩涡施加{混乱}；重复命中追加伤害',
        detail: '放出慢速紫色花瓣漩涡，命中施加{混乱} 1.5 秒；若目标已处{混乱}，额外打响指追加 10 伤害',
      }),
      // 小猫咪亲卫队 (萌娘百科: 在羽丘总是被迷妹围住；里美、绯玛丽是后援团铁粉).
      skill(4, 'endure', '小猫咪亲卫队', {
        damage: 24, range: 0, start: .9, duration: 1.35, cd: 10, fx: 'kaoru-fans', knock: 380, gain: 4,
        react: { kind: 'knockdown', vy: -220, knocked: .8 },
        brief: '亲卫队{反击}架势并{击倒}；未触发则回气',
        detail: '开启 0.9 秒亲卫队{反击}架势，触发时亲卫队冲出造成 24 伤害并{击倒}；未触发则回复 15 气',
      }),
      // 虚幻蔷薇·终幕 (口癖「儚い」: 转瞬即逝的东西最美).
      skill(5, 'endure', '虚幻蔷薇·终幕', {
        damage: 5, range: 92, start: .4, duration: 2.5, knock: 0, gain: 2, fx: 'kaoru-rose', superArmor: true, noBlock: true, holdEndure: true,
        react: { kind: 'stand', stun: .4 },
        finale: { damage: 60, knock: 360, react: { kind: 'knockdown', vy: -320, knocked: 1 } },
        brief: '{真霸体}紫蔷薇包裹连击{击倒}；{不可格挡}，绽放可躲',
        detail: '全程{真霸体}在目标脚下绽开紫蔷薇，0.3 秒合拢后花瓣四连击，终段 60 伤害并{击倒}；{不可格挡}，合拢前离位或跳跃可躲',
      }),
    ],
  },
  {
    id: 'hagumi', name: '北泽育美', title: '贝斯 / 可乐饼大王', quote: 'Happy! Lucky! Smile! Yeah!', color: '#FF9922',
    bands: ['hello-happy'],
    ...stats('rush'),
    view: {
      kind: 'sprite', common: '/sprites/hagumi/common.png', special: '/sprites/hagumi/special.png', height: 181, lift: 5,
      // 可乐饼是一张独立 PNG；米歇尔借美咲的 michelle.png（走路格）。
      extras: ['/sprites/hagumi/croquette.png', '/sprites/misaki/michelle.png'],
    },
    // 北泽育美（萌娘百科）: HHW 的贝斯手，乐队口号「Happy! Lucky! Smile! Yeah!」的最初提出者；北泽精肉店的女儿（可乐饼很有名，
    // B 站「可乐饼轰炸」「可乐饼大派送」）、垒球队王牌兼队长 Captain、体力 BUG（绕商店街跑十圈）、总挂在米歇尔身上的三笨蛋之一。
    // 全部空手；可乐饼一张 PNG，其余由 hagumiFx.ts 绘制（src/game/hagumi.ts）。
    skills: [
      skill(0, 'light', '元气满满'),
      // 空手全垒打 (垒球队王牌): an empty-handed full swing; the common sheet draws the swing instead of the kick.
      skill(1, 'heavy', '空手全垒打'),
      // 绕商店街跑十圈 (萌娘百科: 拉着花音绕商店街跑十圈、几乎能追上全速飞行的乌鸦).
      skill(2, 'dash', '绕商店街跑十圈', {
        damage: 24, range: 760, speed: 980, start: .18, duration: 2.2, cd: 7.5, knock: 300, fx: 'hagumi-laps', superArmor: true,
        brief: '{真霸体}远距{突进}{折返}；往返各判，{仅限地面}',
        detail: '全程{真霸体}疾奔至多四分之三屏后{折返}起点；去程{穿透}，回程命中{击退}；{仅限地面}',
      }),
      // 刚出锅的快速球 (垒球的风车投法 + 北泽精肉店的可乐饼).
      skill(3, 'projectile', '刚出锅的快速球', {
        damage: 34, speed: 820, size: 44, life: 2, start: .32, duration: .62, cd: 5, knock: 160, fx: 'hagumi-croquette',
        status: [{ kind: 'burn', time: 3, dmg: 5, tick: .5 }],
        brief: '投出热可乐饼施加{烧焦}；落地拾取回血回气',
        detail: '掷出热可乐饼（可击落），命中{烧焦} 3 秒（每跳 5 伤害）；未命中存留 4 秒，拾取回 30 生命与 10 气（限 1 个）',
      }),
      // 挂上米歇尔！ (萌娘百科: 非常喜欢米歇尔并且时常挂在米歇尔身上; 「奥泽小姐你辛苦了」).
      skill(4, 'dash', '挂上米歇尔！', {
        damage: 48, range: 420, start: .3, duration: 1.65, cd: 9, knock: 300, fx: 'hagumi-michelle', superArmor: true,
        react: { kind: 'knockdown', vy: -280, knocked: .7 },
        brief: '{真霸体}骑乘米歇尔{突进}{击倒}；{仅限地面}',
        detail: '全程{真霸体}唤来米歇尔骑乘{突进} 0.75 秒，撞击目标并{击倒}；{仅限地面}',
      }),
      // 可乐饼盛情难却 (B 站「面对可乐饼轰炸而感到盛情难却的丰川祥子」「育美又搞可乐饼大派送了」).
      skill(5, 'projectile', '可乐饼盛情难却', {
        cost: 180, damage: 14, range: 760, start: .5, duration: 2.8, knock: 0, gain: 2, fx: 'hagumi-feast', superArmor: true, noSparks: true,
        guardPlan: [6, 10, 16, 22, 26, 30],
        finale: { damage: 80, knock: 220, react: { kind: 'knockdown', vy: -220, knocked: 1 } },
        brief: '{真霸体}可乐饼雨八连再巨饼{击倒}；{破防}，离区可躲',
        detail: '全程{真霸体}在目标位置降下八段可乐饼雨（空中亦受击，第 6 段{破防}），末段巨型可乐饼 80 伤害并{击倒}；离开落区可躲',
      }),
    ],
  },
  {
    id: 'kanon', name: '松原花音', title: '鼓手 / 迷宫水母', quote: '呼诶诶……这、这里是哪里？', color: '#44DDFF',
    bands: ['hello-happy'],
    ...stats('beat'),
    passive: ['鼓点 · 越慌越稳', '继承鼓点（至多 8 层，受击失 2 层）；生命不高于 30% 时，U / I / O 获得{霸体}且伤害 +10%'],
    view: {
      kind: 'sprite', common: '/sprites/kanon/common.png', special: '/sprites/kanon/special.png', height: 187, lift: 5, specialScale: .95,
      extras: ['/sprites/kanon/jellyfish.png'],
    },
    // 松原花音（萌娘百科）: HHW 的鼓手，别号「迷宫水母」，十米之内都能迷路的路痴，口癖「呼诶诶」（Roselia×『シャルル』的
    // 空耳「雲のふぇぇ」），水母痴；心说她平时战战兢兢惯了，关键时刻反而最有胆量（越慌越稳）。全部空手；水母是
    // jellyfish.png 一张，其余由 kanonFx.ts 绘制（src/game/kanon.ts）。
    skills: [
      // 慌慌张张: eyes shut, flailing.
      skill(0, 'light', '慌慌张张'),
      // 对、对不起！: she is always apologising — the bow is the headbutt.
      skill(1, 'heavy', '对、对不起！'),
      // 十米迷路 (路痴, 别号迷宫水母): wanders a looping trail of footprints to a random spot; stepping on it is getting lost too.
      skill(2, 'dash', '十米迷路', {
        damage: 0, range: 0, start: .1, duration: .62, cd: 8, knock: 0, fx: 'kanon-lost', noSparks: true,
        status: [{ kind: 'confuse', time: 1.5, mark: 'kanon-maze' }],
        brief: '{无敌}随机位移；残留脚印使踩中者{混乱}',
        detail: '全程{无敌}随机位移至目标身后、原地或远处；路径脚印留存 3 秒，踩中施加{混乱} 1.5 秒',
      }),
      // 云之呼诶 (『シャルル』空耳「雲のふぇぇ」): a string of ふぇぇ pushed across the stage.
      skill(3, 'projectile', '云之呼诶', {
        damage: 9, count: 4, interval: .09, speed: 620, size: 80, life: 1.4, start: .3, duration: .66, cd: 7, knock: 40,
        fx: 'kanon-fuee', solid: false,
        brief: '连发四道音字推进，末段{击退}；{仅限地面}',
        detail: '连续释放四道「ふぇぇ」音波字推进全场，末段{击退}目标；{仅限地面}',
      }),
      // 迷宫水母 (水母痴): a jellyfish bobbing in front of her; touch it and it stings.
      skill(4, 'projectile', '迷宫水母', {
        damage: 22, speed: 0, size: 80, life: 4, start: .28, duration: .5, cd: 9, knock: 40, fx: 'kanon-jelly',
        root: .8, solid: false,
        brief: '身前布置漂浮水母，触碰{定身}；限存一只',
        detail: '在身前放置漂浮水母持续 4 秒，目标触碰即施加{定身} 0.8 秒；场上至多存在 1 只',
      }),
      // 水母之海 (迷宫水母; 生日收到水母坐垫当场睡着): the night aquarium — little jellyfish rise, the big one drops.
      skill(5, 'projectile', '水母之海', {
        cost: 120, damage: 6, count: 12, interval: .1, size: 60, life: 2.4, start: .45, duration: 2.5,
        knock: 0, gain: 1, fx: 'kanon-sea', solid: false, contact: 'pass',
        finale: { damage: 100, knock: 300, react: { kind: 'knockdown', vy: -260, knocked: .9, stun: .5 }, shake: 10 },
        guardPlan: [5, 8, 12, 16, 20, 24, 30, 40],
        brief: '召水母群升空，终结巨型水母{击倒}；{不可跳跃}',
        detail: '地面随机升起无硬直水母群；预警后巨型水母罩落造成 100 伤害并{击倒}，终段{不可跳跃}',
      }),
    ],
  },
  {
    // 一人二役: 米歇尔 is the base form (the bear on stage, where every match starts); 美咲 is the alt.
    // Each O swaps to the other form; the pair shares one wait (combat.ts swapForm).
    id: 'misaki', name: '奥泽美咲', title: 'DJ / 熊熊侠', quote: '不会飞的熊，就只是普通的熊！', color: '#DD33CC',
    bands: ['hello-happy'],
    ...stats('armor'),
    passive: ['硬派身躯 · 一人二役', '受到的伤害降低 5%；可在米歇尔（高伤厚体、移速较慢）与美咲（高移速、伤害 -15%）两种形态间切换'],
    view: {
      // 米歇尔 is the bigger body (193, lifted 5); 美咲's own size is on the alt form (168, lifted 6).
      kind: 'sprite', common: '/sprites/misaki/michelle.png', special: '/sprites/misaki/michelle-special.png', height: 193, lift: 5,
      extras: ['/sprites/misaki/head.png'],
    },
    forms: {
      // 米歇尔, the big unit: J / K 20% above the arcade normals, and the price is paid when she is hit or misses,
      // never on her own swing — walking 30% under the arcade 225, a wider body to hit, a lower jump, a slower
      // back-dodge, and a missed J / K that does not stop on time.
      base: { name: '米歇尔', speed: .81, girth: 12, jump: .85, dodgeCd: 1.4, whiff: .1 },
      alt: {
        name: '美咲', speed: 1.27, dmgDealt: .85,
        common: '/sprites/misaki/common.png', special: '/sprites/misaki/special.png', height: 168, lift: 6, specialScale: 1.05,
        skills: [
          skill(0, 'light', '喂', { start: .065 }),
          skill(1, 'heavy', '节能主义', { damage: 48 }),
          skill(2, 'dash', '不要跳过我的问题', {
            damage: 40, speed: 900, range: 100, start: .1, duration: .5, cd: 6, knock: 120, fx: 'tsukkomi',
            brief: '{突进}{击退}；命中前摇打断并置满冷却',
            detail: '{突进}并{击退}目标；若命中处于前摇中的目标，打断该招、置满其冷却并施加 0.5 秒{硬直}',
          }),
          skill(3, 'light', '会长猜拳', {
            damage: 30, range: 112, start: .35, duration: .7, cd: 6, fx: 'janken',
            brief: '随机预警猜拳：石{击倒}、剪{定身}、布强{击退}',
            detail: '预警后随机出拳：石头 55 伤害并{击倒}、剪刀 30 伤害并{定身} 1.2 秒、布 25 伤害并强{击退}',
          }),
          skill(4, 'sweep', '黑衣人，拜托了', {
            damage: 24, range: 200, start: .3, duration: .9, cd: 6, knock: 360, fx: 'black-suits',
            hitbox: 'radial', hitAll: true, reach: 'low',
            react: { kind: 'stand', stun: .3 },
            brief: '{无敌}换装米歇尔并{震开}周围；{仅限地面}',
            detail: '换装期间{无敌}，黑衣人幕帘{震开}周围目标并切换为米歇尔形态；{仅限地面}，双形态共享冷却',
          }),
          skill(5, 'grab', '明明我才是米歇尔！', {
            cost: 100, damage: 35, range: 120, speed: 760, start: .3, duration: 1.9, fx: 'withdrawal',
            finale: { damage: 110, knock: 340, react: { kind: 'knockdown', vy: -260, knocked: .85, stun: .5 } },
            brief: '{突进}{抓投}三连拉扯，末段{击倒}',
            detail: '向前{突进}{抓投}目标，连扯三段各 35 伤害，终段扯飞熊头造成 110 伤害并{击倒}',
          }),
        ],
      },
    },
    skills: [
      skill(0, 'light', '熊掌', { damage: 31, range: 108 }),
      skill(1, 'heavy', '熊的力气', { damage: 64, range: 132, knock: 300 }),
      skill(2, 'grab', '快乐飞行模式', {
        damage: 83, range: 130, start: .22, duration: 1.75, cd: 8, fx: 'happy-flight',
        react: { kind: 'knockdown', vy: -160, knocked: .8, stun: .45 },
        brief: '喷射{抓投}飞跃后{击倒}；未抓中则前飞坠压',
        detail: '喷射{抓投}目标跃过烟花后{击倒}；未抓中则向前飞出坠压落点，造成 33 伤害（可格挡）',
      }),
      skill(3, 'projectile', '快乐火力模式', {
        damage: 18, count: 4, interval: .12, size: 48, start: .3, duration: .75, cd: 9, knock: 90, gain: 3, fx: 'happy-missile',
        solid: false,
        brief: '锁定目标落点连降四发导弹；离区可躲',
        detail: '锁定目标当前位置，升空后依次降下四发导弹；离开准星区域可躲避',
      }),
      skill(4, 'projectile', '请叫我本名', {
        damage: 33, speed: 400, size: 90, life: 2.2, start: .3, duration: .7, cd: 6, knock: 220, fx: 'bear-head',
        contact: 'pass', solid: false,
        brief: '掷出{穿透}弹跳熊头；切换为美咲形态',
        detail: '掷出{穿透}弹跳熊头滚过前方（单目标仅判定 1 次），同时切换为美咲形态；双形态换装共享冷却',
      }),
      skill(5, 'projectile', '米歇尔乐园', {
        cost: 120, damage: 10, count: 11, interval: .1, speed: 560, size: 70, life: 2.8, start: .4, duration: 1.95,
        knock: 0, gain: 1, fx: 'michelle-land', solid: false, contact: 'pass',
        finale: { damage: 132, knock: 420, react: { kind: 'knockdown', vy: -280, knocked: .9, stun: .5 }, shake: 10 },
        guardPlan: [6, 8, 20, 30, 40],
        brief: '召十只小米歇尔无硬直冲锋；末只巨型{击倒}{不可跳跃}',
        detail: '召唤十只无硬直小米歇尔先后冲过全场（{仅限地面}）；末只巨型米歇尔造成 132 伤害并{击倒}，{不可跳跃}',
      }),
    ],
  },
  {
    id: 'mana', name: '纯田真奈', title: '主唱 / 甜甜圈', quote: '我是获得全国歌唱大赛五连冠的纯田真奈！', color: '#BB9955',
    bands: ['sumimi'],
    ...stats('focus'),
    view: {
      kind: 'sprite', common: '/sprites/mana/common.png', special: '/sprites/mana/special.png', height: 181,
      world: '/sprites/mana/world.png',
      extras: ['/sprites/mana/donut-straw.png', '/sprites/mana/donut-choc.png', '/sprites/mana/heart.png'],
    },
    skills: [
      skill(0, 'light', '应援拍手'),
      skill(1, 'heavy', '裙摆回旋'),
      skill(2, 'projectile', '甜甜圈', {
        damage: 20, speed: 420, size: 96, start: .22, duration: .7, cd: 5.5, life: 2.2, fx: 'donut',
        brief: '随机投出甜甜圈：草莓{定身}，巧克力{脆弱}', detail: '随机掷出大甜甜圈：草莓命中{定身} 2 秒（不受击解除）；巧克力命中{脆弱} 3.5 秒（受伤 +25%）',
      }),
      skill(3, 'light', '五冠王的威压', {
        damage: 14, count: 5, interval: .34, range: 230, start: .3, duration: 2.4, cd: 10, knock: 420, gain: 4, fx: 'crown',
        hitbox: 'disc',
        brief: '五波递增周身音波，强{击退}', detail: '原地释放五波周身扩散音波，范围与伤害逐波递增，命中强{击退}',
      }),
      skill(4, 'projectile', '偶像魅力', {
        damage: 62, speed: 250, size: 130, start: .45, duration: 1.1, cd: 12, gain: 4, life: 4.2, knock: 0, knockOnBlock: true, fx: 'wink',
        control: true,
        root: 2.5, rootBreak: 0, rootPin: true,
        brief: '发射慢速巨型爱心；命中长效{定身}', detail: '发射慢速巨型爱心飞弹；命中施加{定身} 2.5 秒（不受击解除）',
      }),
      skill(5, 'endure', '此即世界', {
        cost: 125, damage: 0, range: 0, start: 1.2, duration: 1.7, fx: 'world',
        root: 3, rootBreak: 0, rootLevel: 'freeze',
        brief: '时停脉冲使全体{禁足}；无伤且{禁止回气}', detail: '时停蓄势 1.2 秒后释放全屏脉冲，使全体目标{禁足} 3 秒（无伤、不受击解除）；期间{禁止回气}',
      }),
    ],
  },
  {
    id: 'aya', name: '丸山彩', title: '主唱 / 偶像', quote: '丸山之上缤纷彩！丸山彩！', color: '#FF88BB',
    bands: ['pastel-palettes'],
    ...stats('rush'),
    passive: ['追击节奏 · 打气', '每累计命中 3 次，额外获得 14 气；攻击、受击或格挡积蓄打气槽，供《这次是真的在唱！》消耗加速'],
    gauge: { max: 100, onHitDealt: 1.5, onHitTaken: 5, onBlock: .75, label: '打气', color: '#FFB0D8', head: true },
    view: { kind: 'sprite', common: '/sprites/aya/common.png', special: '/sprites/aya/special.png', height: 181 },
    skills: [
      skill(0, 'light', '挥手'),
      skill(1, 'heavy', '冒失绊脚'),
      skill(2, 'heavy', '劈瓦手刀', {
        damage: 78, range: 120, start: .24, duration: .55, cd: 6, fx: 'chop',
        root: .5, rootBreak: 1,
        brief: '手刀下劈；命中短{定身}', detail: '手刀下劈；命中施加{定身} 0.5 秒（再受击 1 次即解除）',
      }),
      // duration is the no-gauge upper bound: swing_sing rewrites it per cast to the last wave + settle.
      skill(3, 'endure', '这次是真的在唱！', {
        damage: 12, count: 16, interval: .30, range: 260, start: .35, duration: 5.4, cd: 12,
        knock: 200, hitbox: 'disc', holdEndure: true, fx: 'sing', jumpCancel: 1, noGauge: true,
        brief: '{霸体}耗尽打气释放十六连音波；{不可跳跃}，可跳取消', detail: '全程{霸体}耗尽全部打气释放十六段环形音波，打气越多攻速越快（不回打气）；{不可跳跃}，施放 1 秒后可跳跃取消',
      }),
      skill(4, 'dash', '修车突进', {
        damage: 58, speed: 820, start: .12, duration: .34, cd: 4.5, hitstop: .06, shake: 4,
        react: { kind: 'knockdown', vy: -260, knocked: .6 },
        brief: '短距持扳手{突进}；命中{击倒}', detail: '短距持扳手{突进}；命中{击倒}目标',
      }),
      skill(5, 'endure', '丸山闪光', {
        cost: 150, damage: 0, range: 0, start: .5, duration: 1.6, fx: 'flash',
        onActive: [
          { op: 'repel', range: 190, push: 300, stun: .2 },
          { op: 'fx', type: 'flashbulbs', life: 1.2, y: -140, flash: .25 },
          { op: 'mod', kind: 'encore', time: 6 },
          { op: 'mod', kind: 'noGain', time: 6 },
          { op: 'mod', kind: 'brace', time: 6 },
        ],
        brief: '{霸体}{震开}，技能无冷却；{禁止回气}，结束全冷却', detail: '{震开}周围目标，6 秒内获{霸体}且全技能无冷却；期间{禁止回气}，结束时全技能进入完整冷却',
      }),
    ],
  },
  {
    id: 'hina', name: '冰川日菜', title: '吉他 / 天才', quote: '谁都不跟我一样！所以才有趣！', color: '#55DDEE',
    bands: ['pastel-palettes'],
    // 官网：「Pastel＊Palettesのギターを務める、天才少女。」
    genius: true,
    ...stats('rush'),
    view: { kind: 'sprite', common: '/sprites/hina/common.png', special: '/sprites/hina/special.png', height: 181 },
    skills: [
      skill(0, 'light', '扫弦'),
      skill(1, 'heavy', '横踢'),
      skill(2, 'heavy', '薯条', {
        damage: 36, range: 160, start: .22, duration: .55, cd: 5, knock: 140, fx: 'fries',
        frail: 2, frailBonus: .2,
        brief: '身前抛撒薯条；命中{脆弱}', detail: '向身前抛撒薯条攻击；命中施加{脆弱} 2 秒（受伤 +20%）',
      }),
      skill(3, 'light', '噜噜噜', {
        damage: 16, count: 3, interval: .12, range: 220, start: .08, duration: .55, cd: 4, knock: 70, fx: 'lulu',
        finale: { root: 1, rootPin: true },
        brief: '中距三连击，末段{定身}', detail: '向身前中距连续攻击三段；末段施加{定身} 1 秒',
      }),
      skill(4, 'dash', '好近哦', {
        damage: 48, speed: 760, start: .1, duration: .32, cd: 4.5, knock: 160, fx: 'dash',
        brief: '短距{突进}突袭身前', detail: '短距离高速{突进}，贴近目标发动一击',
      }),
      skill(5, 'endure', '和姐姐在一起', {
        cost: 200, damage: 0, range: 0, start: .4, duration: .9, fx: 'burst',
        onActive: [{ op: 'summon', kind: 'named', id: HINA_PARTNER }],
        brief: '召唤冰川纱夜协战；在场{禁止回气}', detail: '召唤冰川纱夜协战 12 秒（20% 生命、30% 伤害，战败提前退场）；在场期间{禁止回气}',
      }),
    ],
  },
  {
    id: 'eve', name: '若宫伊芙', title: '键盘 / 武士道', quote: '武士道！', color: '#DDBBFF',
    bands: ['pastel-palettes'],
    ...stats('rush'),
    view: {
      kind: 'sprite', common: '/sprites/eve/common.png', special: '/sprites/eve/special.png', height: 177,
      world: '/sprites/eve/super.png',
      specialScale: 0.95,
      worldScale: 1.1,
    },
    skills: [
      skill(0, 'light', '拨弦'),
      skill(1, 'heavy', '横踢'),
      skill(2, 'heavy', '剑道三连', {
        damage: 20, range: 128, start: .12, duration: 1.55, cd: 5.5, knock: 100, fx: 'iaido',
        brief: '点按三连斩；{蓄力}居合发三道剑气，受击作废',
        detail: '点按施展三连斩；长按{蓄力}至多 0.7 秒释放三道剑气（各 16 伤害），蓄力期间无法移动且受击作废',
      }),
      skill(3, 'grab', '请你喝茶', {
        damage: 8, count: 3, range: 90, start: .18, duration: 1.7, cd: 7, drain: 10, knock: 0, fx: 'tea',
        react: { kind: 'pin', stun: .3, holdStill: true },
        brief: '{突进}{抓投}三段削气；不{击倒}，空振后摇长',
        detail: '向前{突进}{抓投}目标，三段各削减 10 气且不{击倒}；未抓中时后摇较长',
      }),
      skill(4, 'heavy', '忍法·隐身术', {
        damage: 0, range: 0, start: .34, duration: .9, cd: 10, knock: 0, fx: 'cloak', breakout: true,
        brief: '{解控}并获{隐身}{霸体}减伤',
        detail: '立即{解控}，5 秒内进入{隐身}并获得{霸体}、受伤 -33%',
      }),
      skill(5, 'heavy', '武士道', {
        cost: 120, damage: 24, count: 7, interval: .12, range: 190, start: .32, duration: 1.55,
        guardPlan: [8, 12, 18, 26, 38, 52, 70],
        knock: 40, hitbox: 'disc', hitAll: true, fx: 'bushido', gain: 0,
        shake: 3, hitstop: .03,
        react: { kind: 'stand', stun: .16 },
        finale: { damage: 28, shake: 8, hitstop: .1, react: { kind: 'knockdown', vy: -280, knocked: .72 } },
        brief: '{突进}推进七连范围斩，末段{击倒}；{禁止回气}',
        detail: '短距{突进}后边移边斩，对周身全体目标造成七段连斩并{破防}，末段 28 伤害并{击倒}；期间{禁止回气}',
      }),
    ],
  },
  {
    id: 'chisato', name: '白鹭千圣', title: '贝斯 / 铁假面', quote: '有必要好好说教一下吧？', color: '#FFEEAA',
    bands: ['pastel-palettes'],
    ...stats('focus'),
    view: {
      kind: 'sprite', common: '/sprites/chisato/common.png', special: '/sprites/chisato/special.png', height: 175,
      extras: ['/sprites/chisato/jennifer.png', '/sprites/chisato/glare-cutin.png'],
    },
    // 白鹭千圣（萌娘百科）: Pastel*Palettes 的贝斯，童星出身的女演员；PICO 官方称号「微笑的铁假面」，不愉快时露出著名的
    // 「看垃圾的眼神」，题头原话「お説教が必要かしら？」；画伯，画的狗被彩认成谜之生物（珍妮弗）。全部空手（U 列手持素描本）；
    // 珍妮弗和眼神特写各用一张 PNG，其余特效由 chisatoFx.ts 绘制。
    skills: [
      // 彩排 (童星出身的女演员).
      skill(0, 'light', '彩排'),
      // NG！ (片场).
      skill(1, 'heavy', 'NG！'),
      // 这明明是狗 (chisato.ts, 画伯·珍妮弗; 彩：「这是狗啊！？」): the doodle hops off the page along the floor.
      skill(2, 'projectile', '这明明是狗', {
        damage: 26, speed: 360, size: 70, life: 1.9, start: .34, duration: .62, cd: 7, knock: 60, fx: 'chisato-jennifer',
        status: [{ kind: 'confuse', time: 1.2, mark: 'chisato-doodle' }],
        brief: '绘出珍妮弗贴地扑咬；命中{混乱}，{仅限地面}',
        detail: '绘出珍妮弗贴地跃进，命中施加{混乱} 1.2 秒；{仅限地面}',
      }),
      // 铁壁微笑 (chisato.ts, PICO「微笑的铁假面」): armour and less damage while she keeps moving; the third vein, she glares.
      skill(3, 'endure', '铁壁微笑', {
        damage: 0, range: 0, start: .3, duration: .55, cd: 14, knock: 0, fx: 'chisato-smile', noSparks: true,
        brief: '获{霸体}高额减伤；受击三次提前结束并回瞪',
        detail: '3.5 秒内获得{霸体}且受伤 -40%，可自由行动；第 3 次受击失血时提前结束，自动朝最近目标施放《垃圾分拣》',
      }),
      // 垃圾分拣 (chisato.ts, 「看垃圾的眼神」): one look along the floor ahead of her.
      skill(4, 'projectile', '垃圾分拣', {
        damage: 8, range: 520, start: .28, duration: .6, cd: 11, knock: 0, fx: 'chisato-glare',
        noBlock: true, noSparks: true, frail: 4, frailBonus: .2, react: { kind: 'stand', stun: .25 },
        brief: '远距冷眼凝视：施加{脆弱}{驱邪}；{不可格挡}{仅限地面}',
        detail: '视线扫过身前远距首个目标，施加{脆弱} 4 秒（受伤 +20%）与{驱邪} 2 秒；{不可格挡}{仅限地面}',
      }),
      // 有必要说教一下呢 (chisato.ts, 题头原话「お説教が必要かしら？」): beckoned over, sat down, lectured, 花丸.
      skill(5, 'grab', '有必要说教一下呢', {
        cost: 150, damage: 18, count: 7, range: 300, start: .5, duration: 3.25, knock: 0, gain: 2, fx: 'chisato-lecture',
        react: { kind: 'pin', stun: .3, holdStill: true },
        finale: { damage: 90, knock: 380, react: { kind: 'knockdown', vy: -300, knocked: 1 } },
        brief: '远距牵引{抓投}七连说教，末段{击倒}；{仅限地面}',
        detail: '牵引身前目标实施{抓投}，连击六段后末段造成 90 伤害并{击倒}；{仅限地面}，未抓中后摇较长',
      }),
    ],
  },
  {
    id: 'maya', name: '大和麻弥', title: '鼓手 / 器材宅', quote: '被器材包围的时候，就是最幸福的时候！呼嘿嘿……', color: '#99DD88',
    bands: ['pastel-palettes'],
    ...stats('beat'),
    view: {
      kind: 'sprite', common: '/sprites/maya/common.png', special: '/sprites/maya/special.png', height: 178, lift: 5,
      extras: ['/sprites/maya/leo.png', '/sprites/maya/console.png'],
    },
    // 大和麻弥（萌娘百科）: Pastel*Palettes 的鼓手，别号狂乱的器材宅 / 12321（やまとまや 正读倒读一样）；笑声「呼嘿嘿（フヘヘ）」，
    // 被千圣禁止后改成「哦吼吼（オホホ）」；原本是事务所技术人员和学校演艺部的后台技术担当；怕狗（被千圣家金毛 Leo 舔了，对着狗道歉）。
    // 全部空手；Leo 和调音台各一张 PNG，其余特效由 mayaFx.ts 绘制（src/game/maya.ts）。
    skills: [
      // 试音 (技术员出身).
      skill(0, 'light', '试音'),
      // 四拍起手 (鼓手数拍).
      skill(1, 'heavy', '四拍起手'),
      // 双调怪笑 (maya.ts, 「呼嘿嘿」/ 被千圣禁止后的「哦吼吼」): odd casts a shivering wave (定身), even casts a fan (击倒).
      skill(2, 'projectile', '双调怪笑', {
        damage: 18, speed: 420, size: 60, life: 1.2, start: .3, duration: .6, cd: 4, knock: 0, fx: 'maya-laugh', root: .8, superArmor: true,
        brief: '{真霸体}交替出招：单数声波{定身}，双数扇击{击倒}',
        detail: '全程{真霸体}，单双次交替施放：单数发射中距声波施加{定身} 0.8 秒；双数身前扇形 24 伤害并{击倒}',
      }),
      // 器材宅讲座 (maya.ts, 「被器材包围的时候最幸福」, 一聊器材就滔滔不绝): held and talked at until the head smokes (沉默).
      skill(3, 'grab', '器材宅讲座', {
        damage: 4, count: 5, range: 96, start: .22, duration: 2.5, cd: 12, knock: 0, fx: 'maya-lecture', noSparks: true, superArmor: true,
        react: { kind: 'pin', stun: .3, holdStill: true },
        status: [{ kind: 'silence', time: 3, mark: 'maya-gearhead' }],
        brief: '{真霸体}{抓投}五连说教；结束{沉默}，{仅限地面}',
        detail: '全程{真霸体}{抓投}目标持续 2 秒连击五段，结束施加{沉默} 3 秒；{仅限地面}',
      }),
      // 金毛惊魂 (maya.ts, 怕狗; 四格《我我我我不怕……》): Leo bursts out ahead, she leaps back, then bows to the dog.
      skill(4, 'dash', '金毛惊魂', {
        damage: 30, range: 0, speed: 640, size: 80, life: 1.4, start: .12, duration: .95, cd: 10, invuln: .35, knock: 260, fx: 'maya-leo',
        react: { kind: 'knockdown', vy: -220, knocked: .6 },
        brief: '{无敌}后跃，金毛冲撞{击倒}；{仅限地面}，落地有后摇',
        detail: '起跳{无敌} 0.35 秒向后撤步，放出金毛贴地冲撞并{击倒}目标；{仅限地面}，落地有 0.3 秒后摇',
      }),
      // 幕后演出·全开 (maya.ts, 后台技术担当 / 演出团队; 1-2-3-2-1 是名字的回文): faders up, the bass wave checks for a body,
      // then lights, lasers, CO2 and the cold-spark fall in beats of 1, 2, 3, 2, 1.
      skill(5, 'projectile', '幕后演出·全开', {
        cost: 150, damage: 14, count: 9, range: 0, start: .55, duration: 3.6, knock: 0, gain: 2, fx: 'maya-show', superArmor: true, noSparks: true,
        guardDmg: 30,
        react: { kind: 'pin', stun: .4, holdStill: true },
        finale: { damage: 50, knock: 360, react: { kind: 'knockdown', vy: -320, knocked: 1 }, shake: 8 },
        brief: '{真霸体}{震开}接音波，九段连击{减速}{击飞}；{仅限地面}',
        detail: '控台阶段{真霸体}，{不可格挡}{震开}近身后推出低音波；命中锁定连击八段并施加{减速} 1.5 秒，末段 50 伤害并{击飞}；音波{仅限地面}',
      }),
    ],
  },
  {
    id: 'mitake', name: '美竹兰', title: '主唱 / 挑染', quote: 'いつも通り、行こう。', color: '#EE0022',
    bands: ['afterglow'],
    ...stats('rush'),
    // 宣战布告: the frenzy clock drives the aggressive sheet swap; no king flag, so U I O L stay open.
    // cdMul .2: normals' cooldown drops to 20% (an 80% cut). Was .6, a drop to 60%.
    frenzy: { rate: 1.4, rangeMul: 1.15, cdMul: .2, damageMul: 1.4, chain: false, time: 8, tint: '#EE0022' },
    view: {
      kind: 'sprite', common: '/sprites/mitake/common.png', special: '/sprites/mitake/special.png', height: 181, lift: 5,
      frenzy: '/sprites/mitake/frenzy.png',
      extras: ['/sprites/mitake/guitar.png'],
    },
    skills: [
      skill(0, 'light', '拨弦'),
      skill(1, 'heavy', '横踢'),
      skill(2, 'projectile', '花道·缠', {
        damage: 22, speed: 520, size: 46, life: 1.8, start: .3, duration: .7, cd: 6, fx: 'hana',
        slow: 4, slowMul: .6, slowJump: .75,
        knock: 120, knockOnBlock: true,
        brief: '掷出花枝{击退}；命中{减速}',
        detail: '掷出花枝{击退}目标；命中施加{减速} 4 秒（移速 -40%、跳跃降低）',
      }),
      skill(3, 'sweep', '不良主唱', {
        damage: 58, range: 170, start: .45, duration: .9, cd: 4.5, fx: 'guitar-smash', hitstop: .09,
        hitbox: 'radial', hitAll: true, reach: 'ground', knock: 480,
        brief: '抡吉他周身重砸并{击倒}；{仅限地面}',
        detail: '抡起吉他重砸身周地面，{击倒}范围内全部目标；{仅限地面}',
      }),
      skill(4, 'endure', '像以前一样', {
        damage: 45, range: 250, start: .26, duration: .85, cd: 8, breakout: true, fx: 'as-usual',
        holdEndure: true,
        onActive: [
          { op: 'fx', life: .55, radius: 250, dir: true },
          { op: 'mod', kind: 'brace', time: 5 },
        ],
        brief: '{解控}{震开}；随后获{霸体}减伤',
        detail: '立即{解控}并{震开}周围目标；随后 5 秒内获得{霸体}且受伤 -33%',
      }),
      skill(5, 'endure', '宣战布告', {
        cost: 115, damage: 0, range: 200, start: .5, duration: 1.0, fx: 'declaration',
        onActive: [
          { op: 'form' },
          { op: 'mod', kind: 'noGain' },
          { op: 'fx', type: 'declaration', life: .9, radius: 200, announce: { color: '#EE0022', life: .9, size: 19, y: -240 } },
          { op: 'repel', push: 420 },
        ],
        brief: '{震开}并{狂化}大幅强化 J / K；{禁止回气}',
        detail: '{震开}周围并进入{狂化} 8 秒：J / K 攻速 +40%、伤害 +40%、范围 +15%、冷却 -80%；期间{禁止回气}',
      }),
    ],
  },
  {
    id: 'moca', name: '青叶摩卡', title: '吉他 / 半速', quote: 'モカちゃんやっちゃうよ～', color: '#00CCAA',
    bands: ['afterglow'],
    ...stats('focus'),
    rootFx: 'moca-ring',
    view: { kind: 'sprite', common: '/sprites/moca/common.png', special: '/sprites/moca/special.png', height: 175 },
    skills: [
      skill(0, 'light', '懒拨'),
      skill(1, 'heavy', '横踢'),
      skill(2, 'projectile', '半速', {
        ...mocaSlow,
        damage: 32, speed: 174, size: 78, life: 2.5, start: .34, duration: .72, cd: 4.5, knock: 50, fx: 'moca-bubble',
        holdEndure: true,
        brief: '{霸体}发射慢速气泡；命中强效{减速}',
        detail: '全程{霸体}发射慢速气泡；命中施加 5 秒强效{减速}（移速 -50%，同时降低跳跃与 J / K 攻速）',
      }),
      skill(3, 'projectile', '扣一点', {
        damage: 48, speed: 226, size: 36, life: .75, start: .3, duration: .7, cd: 6, knock: 0, fx: 'moca-die',
        root: 1.5, rootBreak: 0, rootPin: true, holdEndure: true,
        brief: '{霸体}掷出贴地短距骰子；命中长效{定身}',
        detail: '全程{霸体}掷出短距贴地骰子；命中施加{定身} 1.5 秒（不受击解除）',
      }),
      skill(4, 'grab', '捉弄', {
        damage: 40, count: 2, interval: .28, range: 150, start: .24, duration: 1.1, cd: 7, knock: 0, fx: 'slash',
        hitbox: 'front', holdEndure: true,
        react: { kind: 'stand', stun: .3 },
        ...mocaSlow,
        brief: '{霸体}近身{抓投}二连击；命中强效{减速}',
        detail: '全程{霸体}近身{抓投}连击两段；命中施加 5 秒强效{减速}（移速 -50%，同时降低跳跃与 J / K 攻速）',
      }),
      skill(5, 'projectile', '小摩卡要上了', {
        damage: 108, count: 1, speed: 243, size: 140, life: 3.2, start: .4, duration: .9, knock: 40, fx: 'moca-dusk',
        contact: 'pass', solid: false,
        react: { kind: 'stand', stun: .2 },
        ...mocaSlow, slowOnBlock: true, slowBonus: 100, noBlockSlow: true,
        brief: '贴地慢波{穿透}{减速}；已减速{不可格挡}增伤，{仅限地面}',
        detail: '释放贴地{穿透}夕阳慢波，命中或格挡均施加 5 秒强效{减速}；命中已{减速}目标时{不可格挡}并追加 100 伤害；{仅限地面}',
      }),
    ],
  },
  {
    id: 'himari', name: '上原绯玛丽', title: '贝斯 / 一呼零应', quote: 'えい、えい、おー！……诶？大家怎么不跟着喊？', color: '#FF9999',
    bands: ['afterglow'],
    ...stats('armor'),
    view: {
      kind: 'sprite', common: '/sprites/himari/common.png', special: '/sprites/himari/special.png', height: 178,
      // 一呼百应: the four friends on one sheet (鸫 / 巴 / 摩卡 / 兰 × rise / shout / after).
      extras: ['/sprites/himari/friends.png'],
    },
    // 上原绯玛丽（萌娘百科）: Afterglow 的贝斯，自封的队长，乐队的开心果；一喊「えい、えい、おー！」就没人跟（一呼零应），
    // 第三章大家终于应了。全部空手；体重秤、咖啡奶泡、乌鸦和夕阳由代码画（himariFx.ts），四位队友是一张 friends.png。
    skills: [
      // 打气 (萌娘百科: 乐队的开心果).
      skill(0, 'light', '打气'),
      // 队长踢 (萌娘百科: 自愿担当乐团的队长，乐队名差点变成 ひまりBand).
      skill(1, 'heavy', '队长踢'),
      // 摇匀一杯摩卡 (himari.ts, B 站「绯玛丽只是在摇摩卡」): a lunge, both hands on their shoulders, four hard shakes.
      skill(2, 'grab', '摇匀一杯摩卡', {
        damage: 7, count: 4, range: 70, speed: 560, start: .14, duration: 1.3, cd: 8, fx: 'himari-shake', knock: 0, gain: 4,
        react: { kind: 'pin', stun: .3, holdStill: true },
        finale: { damage: 14, knock: 180, react: { kind: 'stand', stun: .4 }, status: [{ kind: 'confuse', time: 1.5, mark: 'himari-shake' }] },
        brief: '{突进}{抓投}四连摇晃，末段{混乱}',
        detail: '{突进}{抓投}目标连摇四段，末段造成 14 伤害并施加{混乱} 1.5 秒',
      }),
      // 一呼零应 (himari.ts, 萌娘百科别号; 元祖丧尸绯玛丽用 AAO 硬控): nobody answers; everyone in front is frozen, and so is she.
      skill(3, 'endure', '一呼零应', {
        damage: 0, range: 320, root: 1.6, start: .45, duration: 1.25, cd: 12, knock: 0, fx: 'himari-aao',
        noBlock: true, noSparks: true, control: true, gain: 4,
        rootLevel: 'freeze', rootBreak: 2, rootPin: true, react: { kind: 'stand', stun: .1 },
        brief: '{霸体}{禁足}身前叠委屈；{不可格挡}{不可跳跃}，自僵',
        detail: '{霸体}呼喊使身前{禁足} 1.6 秒（受击 2 次解除）并叠 1 层委屈（上限 3 层）；{不可格挡}{不可跳跃}，自身{硬直} 0.8 秒',
      }),
      // 热量全部送给你 (himari.ts, 摩卡「把脂肪都送给绯玛丽酱吧」反着用): a bathroom scale slid along the floor.
      skill(4, 'projectile', '热量全部送给你', {
        damage: 18, speed: 430, size: 60, life: 1.5, start: .3, duration: .7, cd: 10, knock: 0, fx: 'himari-scale',
        slow: 4, slowMul: .65, slowJump: .8, slowAtk: .8, slowMark: 'himari-calorie',
        brief: '滑出体重秤：目标{减速}、自身加速；{仅限地面}',
        detail: '沿地面滑出体重秤，命中施加{减速} 4 秒（移速 -35%，含跳跃与 J / K 攻速），同时自身 4 秒内移速 +20%；{仅限地面}',
      }),
      // 一呼百应 (himari.ts, 乐队故事第三章第 14 话): at sunset all four of them answer at last.
      skill(5, 'endure', '一呼百应', {
        cost: 180, damage: 16, range: 470, start: .5, duration: 2.55, knock: 30, gain: 2, fx: 'himari-call', holdEndure: true,
        noBlock: true, react: { kind: 'stand', stun: .5 },
        finale: { damage: 130, knock: 420, react: { kind: 'knockdown', vy: -320, knocked: 1 } },
        brief: '{霸体}队友应答连击{击倒}；{不可格挡}，消耗委屈增伤',
        detail: '全程{霸体}呼喊两段（{仅限地面}）后四名队友接力应答，末段声浪 130 伤害并{击倒}；消耗全部委屈，每层末段 +15 伤害；{不可格挡}',
      }),
    ],
  },
  {
    id: 'tomoe', name: '宇田川巴', title: '鼓手 / 团爸', quote: 'ソイヤ！商店街的祭典，可不能少了我！', color: '#BB0033',
    bands: ['afterglow'],
    ...stats('armor'),
    view: {
      kind: 'sprite', common: '/sprites/tomoe/common.png', special: '/sprites/tomoe/special.png', height: 190, lift: 5,
      // 火男面具·潜入的面具、神轿出巡的神轿：各一张独立 PNG。
      extras: ['/sprites/tomoe/hyottoko.png', '/sprites/tomoe/mikoshi.png'],
    },
    // 宇田川巴（萌娘百科）: Afterglow 的鼓手，别号 soiya / 巴姐；有胸的帅哥（B 站「邦邦三大帅哥」）、AG 团爸爸（因为爱而骂人，
    // 骂完马上反省道歉）、商店街祭典打和太鼓；差点戴着火男面具潜入弦卷家。全部空手；面具和神轿各一张 PNG，
    // 其余由 tomoeFx.ts 绘制（src/game/tomoe.ts）。
    skills: [
      // 打起来！ (Afterglow 表情包「打起来！」).
      skill(0, 'light', '打起来！'),
      // 大姐头踢 (萌娘百科: 看上去有点像不良少女，实际上是温柔的大姐姐).
      skill(1, 'heavy', '大姐头踢'),
      // 火男面具·潜入 (萌娘百科: 差一点就要戴着火男面具潜入弦卷家): the mask, the sneak, the punch from behind.
      skill(2, 'dash', '火男面具·潜入', {
        damage: 28, range: 460, start: .2, duration: 1, cd: 9, knock: 220, fx: 'tomoe-mask', noBlock: true,
        react: { kind: 'stand', stun: .4 },
        brief: '面具{无敌}潜行绕背直拳；{不可格挡}{仅限地面}',
        detail: '佩戴面具{无敌}潜行 0.4 秒，绕至最近目标背后打出直拳并{击退}；{不可格挡}{仅限地面}',
      }),
      // 这句话要听多少遍 (绯玛丽想倒追她，巴：「这句话我到底还要听多少遍」; B 站「有胸的帅哥」、牛郎团活动): the 壁咚.
      skill(3, 'grab', '这句话要听多少遍', {
        damage: 8, range: 130, speed: 520, start: .2, duration: 1, cd: 12, knock: 0, fx: 'tomoe-kabedon',
        root: 1.4, rootBreak: 0, rootPin: true, react: { kind: 'stand' },
        brief: '上前壁咚{抓投}；命中长效{定身}，{仅限地面}',
        detail: '上前壁咚实施{抓投}，施加{定身} 1.4 秒（不受击解除）；{仅限地面}',
      }),
      // 爱之深，责之切 (萌娘百科: 会因为爱而骂人，骂人的时候真的很恐怖，下一秒就会反省道歉; AG 团爸爸).
      skill(4, 'endure', '爱之深，责之切', {
        damage: 30, range: 300, start: .35, duration: 1.1, cd: 10, knock: 300, fx: 'tomoe-scold', noBlock: true, holdEndure: true,
        react: { kind: 'stand', stun: .35 },
        curse: { kind: 'dmgDealt', time: 5, v: .75, mark: 'tomoe-scold' },
        brief: '{霸体}怒吼{击退}并施加{虚弱}；{不可格挡}{仅限地面}',
        detail: '全程{霸体}向身前怒吼{击退}，命中施加{虚弱} 5 秒（伤害 -25%）；{不可格挡}{仅限地面}',
      }),
      // 嘿哟！神轿出巡 (萌娘百科别号 soiya、商店街祭典): lanterns, the shrine on her shoulder, three rams to the wall, the uppercut.
      skill(5, 'dash', '嘿哟！神轿出巡', {
        cost: 150, damage: 18, range: 116, start: .5, duration: 3, knock: 0, gain: 2, fx: 'tomoe-mikoshi', superArmor: true, noSparks: true,
        finale: { damage: 66, knock: 380, react: { kind: 'knockdown', vy: -340, knocked: 1 } },
        brief: '{真霸体}扛神轿三撞接拳{击倒}；末撞{不可格挡}，{仅限地面}',
        detail: '全程{真霸体}扛神轿{突进}，撞中后推至版边连撞三段（第 3 撞{不可格挡}），末段直拳 66 伤害并{击倒}；未撞中则前方低伤挥拳；{仅限地面}',
      }),
    ],
  },
  {
    id: 'tsugumi', name: '羽泽鸫', title: '键盘 / 伟大的平凡', quote: '为了能和大家站在一起，我会更努力的！', color: '#FFEE88',
    bands: ['afterglow'],
    ...stats('focus'),
    passive: ['远距专注 · 努力家', '飞弹速度提高 15%；U / I / O 命中点亮 1 颗努力星（上限 7 颗，{击倒}失 1 颗），供必杀消耗增伤；6 秒内连用 3 次技能后过劳{硬直} 0.6 秒'],
    view: {
      kind: 'sprite', common: '/sprites/tsugumi/common.png', special: '/sprites/tsugumi/special.png', height: 181, lift: 5,
      // 冰川夹心: 纱夜 and 日菜 walk in on their own standing cells; 银盘回旋's tray is its own PNG.
      extras: ['/sprites/tsugumi/tray.png', '/sprites/sayo/common.png', '/sprites/hina/common.png'],
    },
    // 羽泽鸫（萌娘百科）: Afterglow 的键盘手，别号「伟大的普通人」（B 站「初印象：平凡 / 现印象：伟大的平凡」）；羽泽咖啡店的
    // 看板娘、羽丘学生会长、努力家，对冰川家有独特的吸引力（冰川三明治不可避），曾因为过分工作而倒下，特技是训练后最快
    // 找到最亮的星星。全部空手（O 是空气琴键）；托盘一张 PNG，纱夜 / 日菜用她们自己的站立格，其余由 tsugumiFx.ts 绘制
    // （src/game/tsugumi.ts）。被动「努力家」：U / I / O 每命中一次亮一颗星，最多 7 颗，被击倒掉一颗，平凡之星全部用掉；
    // 6 秒内放满 3 个特殊技会过劳僵住一下。
    skills: [
      // 看板娘轻击 (萌娘百科: 羽泽咖啡店的看板娘).
      skill(0, 'light', '看板娘轻击'),
      // 会长正蹬 (萌娘百科: 高三接任羽丘学生会长).
      skill(1, 'heavy', '会长正蹬'),
      // 冰川夹心 (萌娘百科: 冰川三明治不可避; B 站「当日菜知道姐姐有女朋友的时候」): the sisters squeeze them instead of her.
      skill(2, 'grab', '冰川夹心', {
        damage: 10, range: 70, speed: 560, start: .16, duration: 1.4, cd: 9, fx: 'tsugumi-squeeze', knock: 0, gain: 4,
        react: { kind: 'pin', stun: .3, holdStill: true },
        finale: { damage: 12, knock: 120, root: 1, rootPin: true, rootBreak: 1, react: { kind: 'stand', stun: .3 } },
        brief: '{突进}{抓投}双人夹击二段；末段{定身}，{仅限地面}',
        detail: '{突进}{抓投}目标，纱夜与日菜自两侧夹击两段（末段 12 伤害）并施加{定身} 1 秒（再受击 1 次解除）；{仅限地面}',
      }),
      // 银盘回旋 (萌娘百科: 羽泽咖啡店的看板娘): the silver tray, out and back.
      skill(3, 'projectile', '银盘回旋', {
        damage: 14, speed: 560, size: 50, life: 1.3, start: .26, duration: .6, cd: 8, knock: 60, fx: 'tsugumi-tray',
        react: { kind: 'stand', stun: .3 },
        brief: '掷出{折返}银盘，往返各判一次',
        detail: '掷出旋转银盘，抵达尽头后{折返}至身后，往返各判定 1 次',
      }),
      // 琴键重锤 (B 站手书「练琴中出错的 tsugu」: 指节好痛; 萌娘百科: 努力家): a wrong note and both fists down.
      skill(4, 'endure', '琴键重锤', {
        damage: 24, range: 340, start: .32, duration: 1, cd: 10, knock: 160, fx: 'tsugumi-keys', gain: 4,
        react: { kind: 'launch', vy: -420, knocked: .8 },
        brief: '{霸体}砸地推出琴键波并{挑空}；{仅限地面}',
        detail: '起手{霸体}双拳砸地，沿身前中距依次推进琴键光板，命中{挑空}目标；{仅限地面}',
      }),
      // 平凡之星 (萌娘百科别号「伟大的普通人」, 特技: 训练之后最快找出最亮的星星): night, the stars she earned, one meteor.
      skill(5, 'endure', '平凡之星', {
        damage: 6, range: 120, start: .4, duration: 2.4, knock: 0, gain: 2, fx: 'tsugumi-star', superArmor: true, noBlock: true, holdEndure: true,
        react: { kind: 'stand', stun: .4 },
        finale: { damage: 70, knock: 380, react: { kind: 'knockdown', vy: -320, knocked: 1 } },
        brief: '{真霸体}锁点降流星{击倒}；{不可格挡}，努力星增伤',
        detail: '全程{真霸体}锁定目标原位置，连降三颗小流星后巨星坠落 70 伤害并{击倒}（每颗努力星 +4 伤害）；{不可格挡}，离位可躲',
      }),
    ],
  },
  {
    id: 'layer', name: 'LAYER', title: '主唱 / 近战', quote: '准备好大闹一场了吗？', color: '#CC0000',
    bands: ['raise-a-suilen'],
    ...stats('rush'),
    view: {
      kind: 'sprite', common: '/sprites/layer/common.png', special: '/sprites/layer/special.png', height: 190,
      world: '/sprites/layer/riot.png',
      extras: ['/sprites/layer/bass.png'],
    },
    skills: [
      skill(0, 'light', '大姐头', { damage: 38, range: 110, start: .11, duration: .46 }),
      skill(1, 'heavy', '不败', { damage: 76, range: 148, start: .26, duration: .82, knock: 440 }),
      skill(2, 'dash', '入侵秀', {
        damage: 86, range: 70, start: .2, duration: .9, cd: 6, speed: 640, knock: 400, fx: 'invade',
        superArmor: true,
        brief: '{真霸体}肩撞{突进}；击退随距递增，半程{击倒}',
        detail: '全程{真霸体}肩撞{突进}，命中即收势；{击退}随突进距离递增，逾半程命中改为{击倒}',
      }),
      skill(3, 'heavy', '燃尽', {
        damage: 100, range: 255, start: .48, duration: 1.1, cd: 8, knock: 520, fx: 'burnout',
        superArmor: true,
        brief: '{真霸体}高举贝斯重砸{击退}；前摇后摇均长',
        detail: '全程{真霸体}高举贝斯蓄势重砸并{击退}；前摇较长，被格挡或空振时破绽极大',
      }),
      skill(4, 'grab', '全力碰撞', {
        damage: 24, range: 150, start: .28, duration: 1.95, cd: 8, count: 5, interval: .22, gain: 3, fx: 'crash',
        superArmor: true,
        brief: '{真霸体}{抓投}五连重摔；{仅限地面}',
        detail: '全程{真霸体}近身{抓投}，向地面连续重摔五段；{仅限地面}',
      }),
      skill(5, 'grab', '大闹一场', {
        cost: 120,
        damage: 28, range: 120, speed: 55, start: .42, duration: 2.05, count: 7, interval: .16, fx: 'riot',
        knock: 0,
        react: { kind: 'pin', stun: .25, holdStill: true },
        finale: { damage: 48, knock: 420, react: { kind: 'knockdown', vy: -260, knocked: .75 } },
        brief: '踏步七连{抓投}推进，末段{击倒}；{禁止回气}',
        detail: '连续前踏七步实施推进{抓投}连击，末段 48 伤害并{击倒}；空振亦走完全程，期间{禁止回气}',
      }),
    ],
  },
  {
    id: 'chuchu', name: 'CHU²', title: '制作人 / DJ', quote: 'Change The World！', color: '#00BBFF',
    bands: ['raise-a-suilen'],
    ...stats('focus'),
    view: {
      kind: 'sprite', common: '/sprites/chuchu/common.png', special: '/sprites/chuchu/special.png', height: 170, lift: 5,
      extras: ['/sprites/chuchu/jerky.png', '/sprites/chuchu/cake.png'],
    },
    skills: [
      skill(0, 'light', '轻点'),
      skill(1, 'heavy', '横踢'),
      skill(2, 'projectile', '牛肉干', {
        damage: 16, count: 3, interval: .12, speed: 500, size: 36, life: 1.6,
        start: .2, duration: .65, cd: 3.2, fx: 'jerky',
        brief: '向前连发三枚牛肉干飞弹',
        detail: '向前连续掷出三枚牛肉干飞弹',
      }),
      skill(3, 'projectile', '垃圾桶', {
        damage: 14, count: 4, interval: .22, speed: 160, size: 32, life: 2.4,
        start: .2, duration: .9, cd: 5, fx: 'trash',
        brief: '依次滚出四枚贴地慢速纸团；{仅限地面}',
        detail: '自身前依次滚出四枚慢速贴地纸团；{仅限地面}',
      }),
      skill(4, 'projectile', '草莓蛋糕', {
        damage: 52, speed: 220, size: 96, life: 2.4, knock: 280,
        start: .28, duration: .7, cd: 6.5, fx: 'cake',
        brief: '抛出慢速巨型蛋糕；命中{击退}',
        detail: '抛出慢速巨型草莓蛋糕，命中强{击退}目标',
      }),
      skill(5, 'light', '改变世界', {
        damage: 24, count: 10, interval: .1, range: 480, knock: 180,
        start: .35, duration: 2.95, fx: 'change',
        brief: '音轨判定十连击；按拍格挡，{不可跳跃}',
        detail: '身前展开 2.6 秒音轨判定并锁定目标，至多十段；须在音符逼近瞬间格挡（按早击穿），全挡消耗 50% 防御槽；{不可跳跃}',
      }),
    ],
  },
  {
    id: 'masking', name: 'MASKING', title: '鼓手 / mas王', quote: '你……挺可爱的嘛。', color: '#EEBB44',
    bands: ['raise-a-suilen'],
    ...stats('beat'),
    view: {
      kind: 'sprite', common: '/sprites/masking/common.png', special: '/sprites/masking/special.png', height: 180, lift: 0,
      extras: ['/sprites/masking/bike.png', '/sprites/masking/lock.png'],
    },
    // 佐藤益木（萌娘百科）: 凶脸金发、可爱控、料理达人，骑一辆叫「死亡银河号」的红黑摩托。称号取 B 站「mas王」二创
    // （护六狂魔 mas王 等）；「狂犬」不吉利，不进招名。全部空手，摩托（bike.png）和后座的 LOCK（lock.png）是仅有的外置图。
    skills: [
      // 只是近视 (社区吐槽: 凶脸其实只是近视看不清).
      skill(0, 'light', '只是近视'),
      // 人情派 (萌娘百科别号「无赖鼓手人情派」).
      skill(1, 'heavy', '人情派'),
      // 死亡银河号 (combat.ts step_galaxy_ride): kick start, flat out across the screen through bodies, the skid.
      skill(2, 'dash', '死亡银河号', {
        damage: 42, range: 80, speed: 760, start: .22, duration: 1.2, cd: 7, fx: 'galaxy-ride', superArmor: true, noSparks: true,
        finale: { damage: 40, knock: 380, react: { kind: 'knockdown', vy: -240, knocked: .7 } },
        brief: '{真霸体}骑车{穿透}{突进}，甩尾{击倒}；{仅限地面}',
        detail: '全程{真霸体}骑摩托高速{穿透}{突进}，越过首个目标后急刹甩尾造成 40 伤害并{击倒}；{仅限地面}',
      }),
      // 可爱鉴定 (combat.ts step_cute_check): 「你……挺可爱的嘛。」 — she pinches their cheeks, pats their head, and they wander off blushing.
      skill(3, 'grab', '可爱鉴定', {
        damage: 12, count: 3, range: 84, speed: 420, start: .2, duration: 1.45, cd: 8, fx: 'cute-check', knock: 0, gain: 4,
        finale: { damage: 34, knock: 220, react: { kind: 'stand', stun: .3 } },
        status: [{ kind: 'confuse', time: 1.5, mark: 'blush' }],
        brief: '{突进}{抓投}三连后推开；施加{混乱}',
        detail: '{突进}{抓投}目标连击三段，末段造成 34 伤害并{击退}，施加{混乱} 1.5 秒',
      }),
      // 即兴加花 (combat.ts step_fill): an off-grid string of jabs and a crash on the floor.
      skill(4, 'light', '即兴加花', {
        damage: 13, count: 6, range: 124, start: .16, duration: 1.4, cd: 8, fx: 'fill-in', knock: 30, gain: 3,
        react: { kind: 'stand', stun: .3 },
        finale: { damage: 46, range: 150, knock: 420, react: { kind: 'knockdown', vy: -220, knocked: .7 } },
        brief: '不规则切分六连拳，末段{霸体}砸地{击倒}',
        detail: '按随机切分节奏打出六连拳扰乱格挡时机；末段前 0.14 秒获{霸体}，双拳砸地造成 46 伤害并{击倒}',
      }),
      // 银河流星踢 (combat.ts step_meteor): LOCK on the back, the bike carries them to the wall, then the kick from the seat.
      skill(5, 'dash', '银河流星踢', {
        cost: 180, damage: 30, range: 124, start: .5, duration: 3.3, fx: 'meteor-kick', knock: 0, gain: 2, noBlock: true, noSparks: true,
        finale: { damage: 140, knock: 460, react: { kind: 'knockdown', vy: -300, knocked: 1 } },
        brief: '摩托推至版边飞踢{击倒}；{不可格挡}{仅限地面}',
        detail: '骑摩托{突进}推目标至版边（沿途多段 10 伤害），抵边飞踢 140 伤害{击倒}；未撞中则踢地 77 伤害；{不可格挡}{仅限地面}',
      }),
    ],
  },
  {
    id: 'lock', name: 'LOCK', title: '吉他 / 吉他狂战士', quote: '这就是……这就是，大少女乐团时代呀！', color: '#AAEE22',
    bands: ['raise-a-suilen'],
    ...stats('rush'),
    // 朝日六花（萌娘百科）: 岐阜出身、住在澡堂旭汤、Popipa 铁粉、幸运E。眼镜和发圈是「能力限制器」，摘下就是吉他狂战士。
    // The costume is the king sheet (stage.png) and frenzy.skills: in it every key draws from common cells.
    frenzy: {
      rate: 1.25, rangeMul: 1.2, cdMul: .7, damageMul: 1.3, chain: true, time: 8, tint: '#AAEE22', swingFx: 'lock-hair',
      skills: LOCK_STAGE, recast: { slot: 2, time: 10 },
    },
    view: {
      kind: 'sprite', common: '/sprites/lock/common.png', special: '/sprites/lock/special.png', height: 171, lift: 5,
      king: '/sprites/lock/stage.png', kingScale: 176 / 171,
      // 护六出动 draws MASKING from her own sheet on her own bike.
      extras: ['/sprites/masking/special.png', '/sprites/masking/bike.png'],
    },
    skills: LOCK_SKILLS,
  },
  {
    id: 'pareo', name: 'PAREO', title: '键盘 / 忠犬', quote: '要踢的话，就请踢PAREO吧！', color: '#FF99BB',
    bands: ['raise-a-suilen'],
    ...stats('rush'),
    view: {
      kind: 'sprite', common: '/sprites/pareo/common.png', special: '/sprites/pareo/special.png', height: 173, lift: 5, specialScale: 1.1,
      // 灰色重染 draws CHU² from her own special sheet.
      extras: ['/sprites/chuchu/special.png', '/sprites/pareo/common-hair-mask.png', '/sprites/pareo/special-hair-mask.png'],
    },
    // 鳰原令王那（萌娘百科）: RAS 的键盘手，初三（非法御姐），CHU² 的忠犬（忠犬PARE公），穿厚底鞋还比谁都跑得快。
    // 发色跟着 Pastel*Palettes 换——其实是 CHU² 给的假发；原本是戴眼镜的黑发优等生，被 CHU² 从「灰色」里找到。
    // 全部空手（不拿键盘）；发色由代码换色（render/pareoWig.ts），其余由代码画（pareoFx.ts）。
    skills: [
      // 欢迎光临 / 厚底重踏: the maid's palm push (いらっしゃいませ) and a stamp of the platform shoes.
      skill(0, 'light', '欢迎光临', { fx: 'pareo-jk' }),
      skill(1, 'heavy', '厚底重踏', { fx: 'pareo-jk' }),
      // 忠犬追击 (pareo.ts, 忠犬PARE公 + S3 追六花): she chases wherever the foe is now.
      skill(2, 'dash', '忠犬追击', {
        damage: 22, range: 70, speed: 330, start: .18, duration: 1.7, cd: 8, fx: 'pareo-chase', knock: 240,
        react: { kind: 'knockdown', vy: -180, knocked: .7 },
        brief: '{追踪}{突进}扑击{击倒}；{仅限地面}',
        detail: '持续{追踪}目标奔跑至多 1 秒，贴近后扑击并{击倒}目标；{仅限地面}，途中受击将中断',
      }),
      // 百变假发 (pareo.ts, 发色跟着 PasPale 换，其实是假发；S3E6 冰川姐妹来访来不及换): a wig and that member's buff.
      skill(3, 'light', '百变假发', {
        damage: 0, range: 0, start: .35, duration: .8, cd: 12, fx: 'pareo-wig', knock: 0, react: { kind: 'none' },
        brief: '随机切换发色获得增益；前摇受击则无增益',
        detail: '原地切换随机发色持续 6 秒，获得回复、移速、减伤、冷却缩减或增伤其一；前摇 0.35 秒受击则无增益',
      }),
      // 献身飞踢 (pareo.ts, S2E12「要踢就踢PAREO吧！」+ Reo 在 live 上的飞踢): take the hit gladly, kick back.
      skill(4, 'endure', '献身飞踢', {
        damage: 0, range: 120, start: .9, duration: 1.3, cd: 10, fx: 'pareo-kick', knock: 0,
        finale: { damage: 24, knock: 380, react: { kind: 'knockdown', vy: -260, knocked: .8 } },
        brief: '近战受击架势：减伤转气后{不可格挡}飞踢{击倒}',
        detail: '张开双臂 0.9 秒，期间受近战攻击伤害减半并将等量伤害转化为气，随即{不可格挡}飞踢 24 伤害并{击倒}；飞弹照常命中',
      }),
      // 灰色重染 (pareo.ts, 被 CHU² 从灰色世界里找到的「名为PAREO的我」): grey, CHU²'s hand, the colour back, the rush.
      skill(5, 'endure', '灰色重染', {
        cost: 150, damage: 18, range: 520, start: .15, duration: 3.2, knock: 0, react: { kind: 'stand', stun: .35 }, fx: 'pareo-gray',
        holdEndure: true,
        finale: { damage: 62, knock: 520, react: { kind: 'knockdown', vy: -320, knocked: 1 } },
        brief: '{霸体}音波{定身}接追身连击{击倒}；{不可格挡}{仅限地面}',
        detail: '全程{霸体}放出灰色音波{定身}目标，命中后追身四连击并以飞踢 62 伤害{击倒}；音波{不可格挡}{仅限地面}，未命中无后续',
      }),
    ],
  },
  {
    id: 'mashiro', name: '仓田真白', title: '主唱 / 幻视', quote: '如果平凡的我也能找到属于我的“特别”就好了', color: '#6677CC',
    bands: ['morfonica'],
    ...stats('focus'),
    view: {
      kind: 'sprite', common: '/sprites/mashiro/common.png', special: '/sprites/mashiro/special.png', height: 181,
      extras: ['/sprites/mashiro/jelly.png', '/sprites/mashiro/whale.png'],
    },
    skills: [
      skill(0, 'light', '轻点'),
      skill(1, 'heavy', '拂踢'),
      skill(2, 'projectile', '幻海', {
        damage: 28, speed: 260, size: 56, life: 2.8, start: .22, duration: .55, cd: 1.5, fx: 'jelly',
        brief: '发射慢速平飞水母封路', detail: '释放慢速平飞水母飞弹，长时留场封锁路径',
      }),
      skill(3, 'projectile', '巨鲸', {
        damage: 16, count: 4, interval: .14, gain: 4, size: 512, life: 1.2,
        start: .28, duration: .73, cd: 7, knock: 0, knockOnBlock: true, fx: 'whale', solid: false,
        motion: 'fall',
        react: { kind: 'stand', stun: .28 },
        finale: { knock: 420, knockOnBlock: false, react: { kind: 'knockdown', vy: -280, knocked: .72 } },
        brief: '召唤巨鲸抛物线四连撞，末段{击倒}；满跳可躲',
        detail: '召唤巨鲸自前方跃起抛物线坠落，至多四段连击，末段{击倒}；满跳可越过',
      }),
      skill(4, 'endure', '暗玉', {
        damage: 36, range: 220, start: .3, duration: .85, cd: 8, fx: 'shade', breakout: true,
        knock: 480, knockOnBlock: true, holdEndure: true, hitbox: 'radial', reach: 'ground', hitAll: true,
        react: { kind: 'stand', stun: .35 },
        brief: '{霸体}{震开}周围；{仅限地面}，可{解控}', detail: '全程{霸体}{震开}周围目标；{仅限地面}，可{解控}',
      }),
      skill(5, 'projectile', '蝶变', {
        damage: 72, count: 1, speed: 520, size: 80, life: 2.2, start: .3, duration: .8, fx: 'butterfly',
        // Boomerang: the outbound pass is cheap, the turn back is what breaks the bar.
        guardPlan: [30, 75],
        knock: 90, react: { kind: 'stand', stun: .22 },
        slow: 4, slowMul: .6, slowJump: .75, slowOnBlock: true, solid: false,
        brief: '放出{折返}闪蝶群；格挡仍{减速}，回程{破防}',
        detail: '释放闪蝶群平飞并{折返}，往返各判定 1 次且回程{破防}；命中或格挡均施加{减速} 4 秒（移速 -40%、跳跃降低）',
      }),
    ],
  },
  {
    id: 'toko', name: '桐谷透子', title: '吉他 / 辣妹', quote: '放到地球规模来看，这点事只是微米啦！', color: '#EE6666',
    bands: ['morfonica'],
    ...stats('rush'),
    view: {
      kind: 'sprite', common: '/sprites/toko/common.png', special: '/sprites/toko/special.png', height: 181, lift: 5,
      // 师父示范一下: 纱夜 steps in off her own sheet with her own arrow, so both are preloaded here.
      extras: ['/sprites/sayo/special.png', '/sprites/sayo/arrow.png'],
    },
    // 桐谷透子（萌娘百科）: Morfonica 的吉他，学校和 SNS 上的万人迷辣妹，老字号和服店千金；因为吉他最显眼才选的吉他，
    // 起步弹得糊，拜了纱夜为师。全部空手（I 是空气吉他）；相框、糊音、「哈」和聚光灯由代码画（tokoFx.ts）。
    skills: [
      // 超顺手 / 超用力 (萌娘百科: 说话时偶尔会加上「超」来强调语气).
      skill(0, 'light', '超顺手'),
      skill(1, 'heavy', '超用力'),
      // 这张必火 (toko.ts, B 站「乐队辣妹」/ 走到哪自拍到哪): a lunge, an arm round their shoulders, the phone up, one flash.
      skill(2, 'grab', '这张必火', {
        damage: 45, range: 70, speed: 560, start: .14, duration: .95, cd: 7, fx: 'toko-selfie', knock: 60,
        root: .6, react: { kind: 'stand', stun: .3 },
        brief: '{突进}{抓投}自拍{定身}；命中自身增伤',
        detail: '{突进}{抓投}目标闪光自拍，命中施加{定身} 0.6 秒并使自身 4 秒内造成伤害 +15%',
      }),
      // 师父示范一下 (toko.ts, B 站「邦邦前三菜的吉他」+ 纱夜师徒): her own muddy note, then 纱夜 behind her with the real arrow.
      skill(3, 'projectile', '师父示范一下', {
        damage: 8, speed: 220, size: 52, life: .8, start: .28, duration: 1.05, cd: 8, knock: 0, fx: 'toko-mud',
        slow: 1.5, slowMul: .6, slowOnBlock: true, slowMark: 'toko-mud',
        brief: '发射慢速糊音{减速}（挡亦生效），纱夜补射音矢',
        detail: '弹出慢速糊音施加{减速} 1.5 秒（移速 -40%，格挡仍生效）；随后纱夜现身补射 30 伤害高速音矢',
      }),
      // 笑到你破防 (toko.ts, B 站「正在嘲笑你的辣妹」): pointing and laughing; whoever it reaches takes more from everything.
      skill(4, 'light', '笑到你破防', {
        damage: 10, range: 300, start: .3, duration: .75, cd: 6, knock: 40, fx: 'toko-laugh',
        frail: 4, frailBonus: .25, laugh: true, react: { kind: 'stand', stun: .25 },
        brief: '中距嘲笑音波；命中{脆弱}，{仅限地面}',
        detail: '向身前中距发动嘲笑攻击，命中施加{脆弱} 4 秒（受伤 +25%）；{仅限地面}',
      }),
      // 天上天下 本小姐独尊 (toko.ts, 官方二つ名「天上天下あたし独尊」): one hand to the sky, one to the floor; at the
      // end the one light is five (从「只有本小姐」到五个人的声音).
      skill(5, 'endure', '天上天下 本小姐独尊', {
        cost: 120, damage: 20, range: 460, start: .6, duration: 2.2, knock: 30, gain: 2, fx: 'toko-solo', holdEndure: true,
        guardPlan: [8, 12, 22, 66, 75],
        react: { kind: 'stand', stun: .4 },
        finale: { damage: 60, knock: 420, react: { kind: 'knockdown', vy: -300, knocked: .9 } },
        brief: '{霸体}光柱接三道贴地光浪，末段{破防}{击倒}',
        detail: '全程{霸体}降下光柱并连推三道贴地光浪（光浪{仅限地面}），终段五色光 60 伤害{破防}并{击倒}',
      }),
    ],
  },
  {
    id: 'nanami', name: '广町七深', title: '贝斯 / 普通人', quote: '普通和理所当然，到底是什么呢？', color: '#EE7744',
    bands: ['morfonica'],
    ...stats('focus'),
    passive: ['远距专注 · 藏不住了', '飞弹速度提高 15%；U / I / O 命中叠加 1 层（至多 3 层），必杀消耗全部层数强化彩蝶；满层施放后 8 秒内 J / K 伤害 +15%'],
    // bang-dream.com writes her as a genius (天才), so 汐见萤's 天才♡ counts her.
    genius: true,
    view: {
      kind: 'sprite', common: '/sprites/nanami/common.png', special: '/sprites/nanami/special.png', height: 179, lift: 5,
      // 只是普通地路过's bush and 一发命中's crane claw (two cells: open, closed) are their own pictures.
      extras: ['/sprites/nanami/bush.png', '/sprites/nanami/claw.png'],
    },
    // 广町七深（萌娘百科）: Morfonica 的贝斯，父亲雕刻家、母亲画家；成绩年级第一、艺术受期待，小时候因才能被疏远，
    // 上高中后装成普通人。刘海的猫发夹（猫かぶり＝藏起本性装老实）；别号「我说了什么奇怪的话吗？」。
    // 全部空手（L 的大画笔画进精灵）；草丛、娃娃机爪是独立 PNG，其余由代码画（nanamiFx.ts）。
    skills: [
      // 普普通通 / 这很普通吧 (game/nanami.ts 全是 GOOD): plain on purpose; after the super they splash paint and hit harder.
      skill(0, 'light', '普普通通', { fx: 'nanami-jk' }),
      skill(1, 'heavy', '这很普通吧', { fx: 'nanami-jk' }),
      // 只是普通地路过 (nanami.ts, 1 章 4 话躲草丛偷看 + 赏樱时躲树荫吓到巴): the bush creeps, she jumps out.
      skill(2, 'dash', '只是普通地路过', {
        damage: 34, range: 92, speed: 230, start: .2, duration: 1.35, cd: 8, fx: 'nanami-bush', knock: 0, holdEndure: true,
        noBlock: true, root: .8, react: { kind: 'stand', stun: .3 },
        brief: '草丛{霸体}潜行惊吓{定身}；{不可格挡}{仅限地面}',
        detail: '藏入草丛潜行至多 0.7 秒（期间{霸体}至多挡 3 次，满次立刻现身），现身施加{定身} 0.8 秒；{不可格挡}{仅限地面}',
      }),
      // 一发命中，很普通吧？ (nanami.ts, 三星卡「世を忍ぶ」第一次去游戏厅抓娃娃一发命中): the claw from the top of the screen.
      skill(3, 'grab', '一发命中，很普通吧？', {
        damage: 55, range: 872, start: .15, duration: 1.4, cd: 7, fx: 'nanami-claw', knock: 160, noSparks: true,
        react: { kind: 'knockdown', vy: -160, knocked: .75 },
        brief: '全屏锁定降落机械爪{抓投}{击倒}；见影可躲',
        detail: '锁定前方最近目标，0.35 秒后天降娃娃机爪{抓投}并{击倒}；投影预警时离位可躲，未抓中有后摇',
      }),
      // 我说了什么奇怪的话吗？ (nanami.ts, 萌娘百科别号 + 官方表情「七深-安详」): eyes closed, head tilted, slow pink bubbles.
      skill(4, 'projectile', '我说了什么奇怪的话吗？', {
        damage: 24, speed: 340, size: 66, life: 1.5, start: .38, duration: .8, cd: 6, knock: 30, fx: 'nanami-weird',
        status: [{ kind: 'confuse', time: 2, mark: 'nanami-weird', onBlock: .5 }],
        brief: '发射慢速怪话泡泡施加{混乱}；格挡仍生效减半',
        detail: '吐出慢速粉色泡泡，命中施加{混乱} 2 秒；格挡时仍施加 1 秒{混乱}',
      }),
      // 不再假装普通 (nanami.ts, 猫かぶり + 真画被透子印上 T 恤后解开心结): the hairpin off, four colours, her own, a butterfly.
      skill(5, 'endure', '不再假装普通', {
        // 藏不住了 (nanami.ts): the butterfly is finale.damage + 25 per layer spent; at 3 layers it reaches 520, goes
        // through a guard and over a jump, and leaves 全是 GOOD. Below that it keeps the stroke range and WING_SOFT_GUARD.
        // The last plan entry is that full butterfly's chip, unused while it is unblockable.
        cost: 130, damage: 14, range: 360, start: .7, duration: 2.5, knock: 20, gain: 2, fx: 'nanami-paint', holdEndure: true,
        guardPlan: [8, 12, 18, 22, 66],
        react: { kind: 'stand', stun: .35 },
        finale: { damage: 30, knock: 420, react: { kind: 'knockdown', vy: -300, knocked: .9 } },
        brief: '起手{霸体}四道笔触接彩蝶{击倒}；满层全屏{不可格挡}',
        detail: '起手{霸体}挥出四道贴地笔触（{仅限地面}），末段彩蝶 30 伤害并{击倒}（每层 +25 伤害）；满 3 层彩蝶全屏{不可格挡}{不可跳跃}',
      }),
    ],
  },
  {
    id: 'tsukushi', name: '二叶筑紫', title: '鼓手 / 班长', quote: '以成为坚定可靠的人为目标。', color: '#EE7788',
    bands: ['morfonica'],
    ...stats('beat'),
    view: {
      kind: 'sprite', common: '/sprites/tsukushi/common.png', special: '/sprites/tsukushi/special.png', height: 170,
      extras: ['/sprites/tsukushi/sprout.png', '/sprites/tsukushi/wheel.png'],
    },
    skills: [
      skill(0, 'light', '点拍'),
      skill(1, 'heavy', '横踢'),
      skill(2, 'projectile', '土笔', {
        damage: 14, count: 4, interval: .12, gain: 3, speed: 150, size: 44, life: 1.5,
        start: .26, duration: .78, cd: 6.5, knock: 60, solid: false, fx: 'sprout',
        brief: '地面冒出四株土笔依次推进；{仅限地面}',
        detail: '自地面依次冒出四株土笔向前推进；{仅限地面}',
      }),
      skill(3, 'projectile', '五个闹钟', {
        damage: 12, count: 5, interval: 0, gain: 2, size: 48, life: 4.2,
        start: .3, duration: .55, cd: 8, knock: 0, solid: false, motion: 'fall', fx: 'clock',
        brief: '抛下五只延时闹钟三连波爆；等待期离位可躲',
        detail: '身前散布五只闹钟待机 1.5 秒，部分闹钟在 1.5 秒内连发三道环形音波（重叠区可同时受击）；待机期离位可躲',
      }),
      skill(4, 'dash', '仓鼠队长', {
        damage: 16, count: 4, interval: .1, range: 150, start: .12, duration: .86, cd: 5.5,
        speed: 280, knock: 0, gain: 3, reach: 'low', fx: 'wheel',
        finale: { knock: 380, react: { kind: 'knockdown', vy: -240, knocked: .72 } },
        brief: '滚轮{突进}四连击，末段{击倒}；{仅限地面}',
        detail: '驾驶滚轮向前{突进}四连击，末段{击倒}目标；{仅限地面}',
      }),
      skill(5, 'light', '二叶三姐妹', {
        cost: 110, damage: 22, count: 6, interval: .11, range: 160, start: .3, duration: 1.22,
        guardPlan: [8, 12, 18, 32, 50, 75],
        knock: 0, gain: 2, fx: 'sisters',
        react: { kind: 'pin', stun: .22 },
        finale: { knock: 420, react: { kind: 'knockdown', vy: -260, knocked: .72 } },
        brief: '唤双妹{折返}奔跑，撞中六连{击倒}；{仅限地面}',
        detail: '两位妹妹冲向场边后{折返}穿场，撞中目标触发六连击并{破防}，末段{击倒}；{仅限地面}',
      }),
    ],
  },
  {
    id: 'rui', name: '八潮瑠唯', title: '小提琴 / 道理轰炸机', quote: '我想确认，这份声音的意义。', color: '#669988',
    bands: ['morfonica'],
    ...stats('focus'),
    passive: ['远距专注 · 绷住了', '飞弹速度提高 15%；免疫{混乱}，受嘲笑类{脆弱}持续时间减半'],
    // 绷住了 (B 站「邦邦五大严肃突然嬉皮笑脸」: 别人都绷不住笑了，只有瑠唯面不改色).
    unfazed: { status: ['confuse'], laughFrail: .5 },
    view: { kind: 'sprite', common: '/sprites/rui/common.png', special: '/sprites/rui/special.png', height: 181, lift: 5 },
    // 八潮瑠唯（萌娘百科）: Morfonica 的小提琴，月之森学生会长、年级第一；别号「道理轰炸机」「没有感情的小提琴机器」。
    // 认为理性重于感情、音乐无意义，二章退团后被真白拉回。琴弓只在 U、小提琴只在 L、学生会臂章只在 I 出现（画进精灵）；
    // 突刺、封条、巧克力和琴弦全由代码画（ruiFx.ts），不需要独立图片。
    skills: [
      skill(0, 'light', '简洁'),
      skill(1, 'heavy', '高效'),
      // 一针见血 (rui.ts, 萌百别号「道理轰炸机」+ B 站「正论暴击机」): the bow as a foil, one thin straight line, the point
      // that leaves no reply. A guard holds it but pays for it.
      skill(2, 'light', '一针见血', {
        damage: 14, range: 260, start: .14, duration: .5, cd: 5, knock: 60, fx: 'rui-thrust', guardDmg: 40,
        frail: 2.5, frailBonus: .2, react: { kind: 'stand', stun: .25 },
        brief: '中距琴弓直刺施加{脆弱}；格挡高额削防，{仅限地面}',
        detail: '持琴弓向身前中距直刺，命中施加{脆弱} 2.5 秒（受伤 +20%）；格挡时高额削防（40 点），{仅限地面}',
      }),
      // 取消使用许可 (rui.ts, 一章 6 话初登场: 学生会来取消空教室的使用许可): a seal of the council tape.
      skill(3, 'projectile', '取消使用许可', {
        damage: 10, speed: 520, size: 46, life: 1.1, start: .3, duration: .75, cd: 10, knock: 40, fx: 'rui-seal',
        status: [{ kind: 'silence', time: 2.5, mark: 'rui-seal' }], react: { kind: 'stand', stun: .3 },
        brief: '掷出学生会封条；命中{沉默}',
        detail: '掷出学生会封条飞弹；命中施加{沉默} 2.5 秒',
      }),
      // 情人节收不完 (rui.ts, 萌百: 每年情人节送她巧克力的人从教室排到楼梯): she folds her arms and the chocolate
      // rains on whoever is in front. 脱手技: the rain is on its own clock, and a walk drops her recovery at once.
      skill(4, 'projectile', '情人节收不完', {
        damage: 5, range: 520, start: .3, duration: .6, cd: 12, knock: 20, fx: 'rui-choco', guardDmg: 8, life: 1.2, size: 40, noSiphon: true,
        slow: .6, slowMul: .7, react: { kind: 'stand', stun: .22 },
        finale: { damage: 14, guardDmg: 14, knock: 300, react: { kind: 'knockdown', vy: -220, knocked: .7 } },
        brief: '{脱手}锁区降下巧克力雨{减速}；{不可跳跃}，移动取消后摇',
        detail: '{脱手}锁定目标区域，0.35 秒后连降七盒巧克力（末盒 14 伤害并{击退}），命中{减速} 0.6 秒；{不可跳跃}，施放后移动可取消后摇'
      }),
      // 无意义的旋律 (rui.ts, 别号「没有感情的小提琴机器」+ 二章退团又归队): five strings laid like a machine, then the
      // five of Morfonica in them, and the colour back.
      skill(5, 'endure', '无意义的旋律', {
        cost: 120, damage: 14, range: 560, start: .6, duration: 2.65, knock: 20, gain: 2, fx: 'rui-strings', holdEndure: true,
        guardPlan: [8, 12, 16, 30, 40, 75],
        react: { kind: 'stand', stun: .35 },
        finale: { damage: 50, knock: 420, react: { kind: 'knockdown', vy: -300, knocked: .9 } },
        brief: '{霸体}五弦全屏横扫，终段贴地共振{破防}{击倒}',
        detail: '全程{霸体}依次拉出五道全屏琴弦（{不可跳跃}），随后共振释放贴地音浪造成 50 伤害{破防}并{击倒}；终段{仅限地面}'
      }),
    ],
  },
  {
    id: 'kanata', name: '泽海奏多', title: '键盘 / 白月光', quote: '我这人可是很脆弱的哦？', color: '#9DB9B9',
    bands: ['millsage'],
    ...stats('focus'),
    view: {
      kind: 'sprite', common: '/sprites/kanata/common.png', special: '/sprites/kanata/special.png', height: 172,
      extras: ['/sprites/kanata/piano.png'],
    },
    skills: [
      skill(0, 'light', '轻弹'),
      skill(1, 'heavy', '琴凳踢'),
      skill(2, 'projectile', '寿来', {
        damage: 46, range: 520, start: .5, duration: .95, cd: 6, fx: 'lifedraw',
        drain: 28, knock: 180, size: 110, life: .5, solid: false, noSiphon: true, noSparks: true,
        brief: '锁定目标延时引爆：削气并回血；离位可躲',
        detail: '锁定最近目标原位置，0.5 秒后引爆；命中削减目标 28 气并回复自身 42 生命（格挡不削气）；离开标记可躲',
      }),
      skill(3, 'endure', '我可是很脆弱的哦', {
        damage: 0, range: 0, start: .28, duration: .7, cd: 9, fx: 'lily',
        onActive: [
          { op: 'mod', kind: 'vulnerable', time: 5, v: 2 },
          { op: 'mod', kind: 'reflect', time: 5, v: .5 },
          { op: 'fx', life: .6, radius: 92 },
        ],
        brief: '{霸体}启势：自身{脆弱}但全伤害{反伤}',
        detail: '起手{霸体}挡 1 次攻击；自身进入{脆弱} 5 秒（受伤 +100%），同时对所有受击施加 50%{反伤}',
      }),
      skill(4, 'endure', '完全复活', {
        damage: 0, range: 0, start: .5, duration: .95, cd: 14, breakout: true, holdEndure: true, fx: 'revive',
        onActive: [
          { op: 'heal', hp: 200 },
          { op: 'fx', life: 1 },
          { op: 'mod', kind: 'guard', time: 6, v: .5 },
          { op: 'mod', kind: 'relapse', time: 6, v: 250, mark: 'halo' },
        ],
        brief: '{霸体}{解控}并回血减伤；结束反噬自身',
        detail: '全程{霸体}立即{解控}并回复 20% 最大生命；随后 6 秒受伤 -50%，结束时反噬 25% 最大生命',
      }),
      skill(5, 'projectile', '让大家幸福的音乐', {
        cost: 120, damage: 34, count: 10, interval: .28, size: 34, life: .9,
        guardPlan: [6, 9, 13, 18, 25, 34, 45, 58, 74, 92],
        start: .4, duration: 3, fx: 'happymusic',
        holdEndure: true, jumpCancel: 1, knock: 150, gain: 2,
        brief: '{霸体}原地奏乐{震开}并射十枚短程{追踪}音符；可后跳取消',
        detail: '全程{霸体}原地弹奏 3 秒，周期{震开}近身并连发十枚短程{追踪}音符（可{破防}）；弹奏 1 秒后可后跳取消',
      }),
    ],
  },
  {
    id: 'hotaru', name: '汐见萤', title: '主唱兼键盘 / 装置', quote: '让millsage，就此结束。', color: '#99FF99',
    bands: ['millsage'],
    // 官网：「心優しき音楽の天才。」
    genius: true,
    ...stats('focus'),
    rainbow: { chance: .12, cooldown: 10 },
    view: {
      kind: 'sprite', common: '/sprites/hotaru/common.png', special: '/sprites/hotaru/special.png', height: 170,
      extras: ['/sprites/hotaru/piano.png', '/sprites/hotaru/cookie.png'],
    },
    skills: [
      skill(0, 'light', '指尖'),
      skill(1, 'heavy', '踏板'),
      skill(2, 'projectile', '小馒头投喂', {
        damage: 10, count: 3, interval: .18, range: 400, start: .22, duration: .85, cd: 5,
        life: 1.2, size: 34, knock: 60, fx: 'manju', motion: 'fall', floor: 'splash',
        brief: '抛物线连投三枚饼干，落地碎散',
        detail: '向前上方抛物线连投三枚小馒头饼干，落地即消散',
      }),
      skill(3, 'endure', '舞台装置', {
        damage: 0, range: 140, start: .4, duration: .9, cd: 10, fx: 'apparatus',
        onActive: [
          { op: 'summon', kind: 'apparatus' },
        ],
        brief: '召唤常驻替身装置并自身{隐身}；损毁后计冷却',
        detail: '召唤常驻舞台装置（5% 生命、30% 伤害、仅普攻，承伤的 80% 转移至自身）；装置在场期间自身{隐身}，被击破后开始冷却',
      }),
      skill(4, 'projectile', '重生之乐音', {
        damage: 7, count: 8, range: 520, start: .3, duration: 1.05, cd: 9,
        life: 10, size: 34, knock: 90, gain: 2, fx: 'rebirth',
        brief: '八方旋出{折返}{追踪}音符；命中回血，近身转直线',
        detail: '向八方旋出八枚音符，外扩后{折返}长时{追踪}目标（近身转为直线），每枚命中回复自身 5 生命；至多存在 10 秒',
      }),
      skill(5, 'projectile', '起死开战', {
        cost: 250, damage: 0, count: 0, range: 480, start: .55, duration: 2.05, fx: 'war',
        holdEndure: true,
        domain: {
          background: '/stages/hotaru-war.png',
          time: 6,
          buffs: [
            { kind: 'regen', v: 20 },
            { kind: 'speed', v: 1.3, atk: 1.25 },
            { kind: 'lifesteal', v: .25 },
          ],
        },
        brief: '{霸体}{震开}并展开{领域}：持续回复、提速、吸血',
        detail: '全程{霸体}起手{震开}近身，展开持续 6 秒的专属{领域}：每秒回复 20 生命、移速 +30%、攻速 +25%、附带 25% 吸血',
      }),
    ],
  },
  {
    id: 'natsume', name: '伊泽枣', title: '吉他 / 狼王', quote: '我就在这里，拼命赚钱……！', color: '#FF4444',
    bands: ['millsage'],
    ...stats('rush'),
    // 狼王来了: the form rides the king sheet (every cell is a wolf), so the common cells are the wolf's too.
    frenzy: { rate: 1.2, rangeMul: 1.35, cdMul: .75, damageMul: 1.3, chain: true, lock: true, air: true, time: 9.25, tint: '#FF4444', swingFx: 'claw', heavyLunge: 90 },
    view: {
      kind: 'sprite', common: '/sprites/natsume/common.png', special: '/sprites/natsume/special.png', height: 175,
      king: '/sprites/natsume/wolf.png', kingScale: 1,
      extras: ['/sprites/natsume/claw.png'],
    },
    skills: [
      skill(0, 'light', '啧', { damage: 24, start: .065, cd: .2 }),
      skill(1, 'heavy', '高年级的教育', { range: 132 }),
      skill(2, 'dash', '专业工种', {
        damage: 26, speed: 900, start: .1, duration: .78, cd: 5.5, range: 100, reach: 'ground', fx: 'sandwich', knock: 60,
        react: { kind: 'stand', stun: .32 },
        finale: { knock: 300, react: { kind: 'knockdown', vy: -220, knocked: .7 } },
        brief: '贴地{突进}{穿透}{折返}背击{击倒}；{仅限地面}',
        detail: '贴地{突进}{穿透}目标后{折返}自背后突袭（须转身格挡），往返各 1 段，末段{击倒}；{仅限地面}',
      }),
      skill(3, 'endure', '状态不好，这次不算！', {
        damage: 0, range: 0, start: .2, duration: .6, cd: 14, breakout: true, fx: 'excuse',
        brief: '{解控}并回溯近期受击回复生命',
        detail: '立即{解控}，并回复最近 2 秒内所受伤害 50% 的生命',
      }),
      skill(4, 'upper', '天台是我的', {
        damage: 58, range: 120, start: .55, duration: 1.0, cd: 7, fx: 'rooftop',
        hitbox: 'disc', knock: 260, react: { kind: 'knockdown', vy: -180, knocked: .7 },
        brief: '跃空{无敌}锁定坠踏{击倒}；离位可躲',
        detail: '跃出画面{无敌} 0.45 秒并锁定目标原位置，随即坠落践踏并{击倒}；离开标记可躲避',
      }),
      skill(5, 'endure', '狼王来了', {
        // Kneel .35s, howl about 1s under the moonlight (white rings every .15s shove the field
        // back), then rise. The form and its mods start at the howl, so 9.25s leaves 8s of wolf
        // after the 1.25s still to play.
        cost: 200, damage: 0, range: 220, start: .35, duration: 1.6, fx: 'wolf', holdEndure: true,
        onActive: [
          { op: 'form', king: true },
          { op: 'mod', kind: 'noGain', time: 9.25 },
          { op: 'mod', kind: 'sprint', time: 9.25 },
          { op: 'mod', kind: 'lifesteal', time: 9.25, v: .2 },
          { op: 'mod', kind: 'undying', time: 9.25 },
          // True super armour (the frenzy brace) without the damage cut: only grabs and control stagger her.
          { op: 'mod', kind: 'brace', time: 9.25, v: 1 },
          { op: 'mod', kind: 'relapse', time: 9.25, v: 200 },
          { op: 'fx', type: 'howl-ring', life: .5, radius: 220, y: -120, announce: { color: '#BFD8FF', life: 1, size: 19, y: -240 } },
        ],
        brief: '{霸体}{震开}并{狂化}获{真霸体}{不死}吸血；{禁止回气}并反噬',
        detail: '{霸体}持续{震开}后狼化{狂化} 8 秒：仅留强化 J / K，获{真霸体}{不死}、加速与 20% 吸血；{禁止回气}，结束反噬 20% 最大生命',
      }),
    ],
  },
  {
    id: 'houka', name: '和泉朋花', title: '鼓手 / 天才控', quote: '我最喜欢天才了♡', color: '#EE99EE',
    bands: ['millsage'],
    ...stats('beat'),
    view: {
      kind: 'sprite', common: '/sprites/houka/common.png', special: '/sprites/houka/special.png', height: 175,
      extras: ['/sprites/houka/coffin.png'],
    },
    skills: [
      skill(0, 'light', '失礼了♡'),
      skill(1, 'heavy', '长靴'),
      // 天才♡ (combat.ts outshines): the foe has a larger share of health left, or a genius stands on their side.
      skill(2, 'dash', '您真是天才呢♡', {
        damage: 40, cd: 6, fx: 'praise',
        curse: { kind: 'dmgDealt', time: 5, v: .75, mark: 'praise', text: '飘了♡' },
        brief: '{突进}施加{虚弱}；敌优或含天才时回气',
        detail: '{突进}攻击目标，命中施加{虚弱} 5 秒（伤害 -25%）；若目标生命比例更高或敌方含天才成员，额外回复 20 气',
      }),
      skill(3, 'endure', '好痛……♡', {
        damage: 35, range: 120, start: .8, duration: 1.1, cd: 8, fx: 'feign',
        root: 1.5, rootPin: true, rootBreak: 0, knock: 0, react: { kind: 'stand' },
        brief: '倒地{反击}架势：绕背施加长效{定身}',
        detail: '示弱倒地开启 0.8 秒{反击}架势；触发时绕背反击并施加{定身} 1.5 秒（不受击解除，目标为天才时 2.2 秒）',
      }),
      skill(4, 'sweep', '请成为主角吧♡', {
        damage: 36, range: 200, start: .3, duration: .7, cd: 9, fx: 'spotlight',
        root: .6, rootPin: true, knock: 0, react: { kind: 'stand' },
        curse: { kind: 'incoming', time: 4, v: 1.2, mark: 'spotlight', text: '主角♡' },
        brief: '身前聚光灯{定身}{脆弱}并自身{隐身}；{仅限地面}',
        detail: '身前降下聚光灯，命中施加{定身} 0.6 秒与{脆弱} 4 秒（受伤 +20%），自身进入{隐身} 4 秒；{仅限地面}',
      }),
      // The rings' clocks live in clips.ts (RING_SMALL / RING_BIG). `damage` is the big ring; each
      // small ring chips RING_CHIP (combat.ts). The coffin holds until 3.0s.
      skill(5, 'endure', '康乃馨盛开之日', {
        cost: 180, damage: 85, range: 460, start: .15, duration: 3.5, fx: 'coffin', noBlock: true, control: true,
        knock: 380, react: { kind: 'knockdown', vy: -320, knocked: .9 },
        brief: '入棺{无敌}，锁区连爆七小圈一大圈{击倒}；{不可格挡}',
        detail: '入棺期间全程{无敌}，在目标附近依次降下七道无硬直小圈与一道大圈收缩爆破，大圈命中{击倒}；{不可格挡}，离圈或闪避可躲',
      }),
    ],
  },
  {
    id: 'nagi', name: '琴平凪', title: '吉他 / 摆烂王', quote: '我会选择有你在的地狱。', color: '#5555FF',
    bands: ['millsage'],
    ...stats('rush'),
    view: {
      kind: 'sprite', common: '/sprites/nagi/common.png', special: '/sprites/nagi/special.png', height: 181,
    },
    skills: [
      skill(0, 'light', '啊哈', { range: 104 }),
      skill(1, 'heavy', '茉幌骑士', { range: 140 }),
      // 打水漂 (combat.ts step_skip): the hop count is rolled; the run ends on contact and the die face decides the strike.
      skill(2, 'dash', '打水漂', {
        damage: 60, speed: 760, range: 100, start: .12, duration: 1.17, cd: 4, fx: 'skip', reach: 'ground',
        knock: 100, react: { kind: 'stand', stun: .3 },
        brief: '贴地连跳掷骰：奇减冷、偶倍伤、五{击倒}；{仅限地面}',
        detail: '贴地随机连跳 3～5 次并按次掷骰，接触或终跳结算：奇数命中冷却降至 1 秒、偶数伤害翻倍、5 点附加{击倒}；{仅限地面}',
      }),
      skill(3, 'upper', '把月亮扣下来', {
        damage: 58, range: 120, cd: 6, fx: 'dunk', knock: 120,
        brief: '起手{无敌}{对空}：空目标{击倒}，地目标{挑空}',
        detail: '起手{无敌} 0.2 秒原地跃击{对空}；命中空中目标向下扣杀{击倒}，命中地面目标则{挑空}',
      }),
      skill(4, 'endure', '稍好一些的地狱', {
        damage: 40, range: 120, start: .15, duration: .6, cd: 14, breakout: true, holdEndure: true, fx: 'numb', knock: 280,
        brief: '{霸体}{解控}肩撞{击退}；随后开启{记账}',
        detail: '全程{霸体}立即{解控}并肩撞{击退}；随后开启{记账} 4 秒，结算时附加 0.35 秒{硬直}',
      }),
      // 七下是近战必杀的上限：同一串连段的第 7 下会让对手脱离连段（立希、LAYER 同为 7 段）。
      skill(5, 'endure', '……来练习吧', {
        damage: 32, count: 7, interval: .16, range: 150, start: .45, duration: 1.75, fx: 'practice', holdEndure: true, knock: 60,
        guardPlan: [6, 12, 18, 26, 40, 52, 64],
        finale: { damage: 95, knock: 380, react: { kind: 'knockdown', vy: -240, knocked: .9 } },
        brief: '{霸体}加速七连扫弦，末段{击倒}；{破防}',
        detail: '全程{霸体}前压加速扫弦七段（第 5 段{破防}），末段重扫 95 伤害并{击倒}',
      }),
    ],
  },
  {
    id: 'mahoro', name: '滨崎茉幌', title: '贝斯 / 不退场', quote: '再痛，也不能退场。', color: '#77FFFF',
    bands: ['millsage'],
    ...stats('armor'),
    view: {
      kind: 'sprite', common: '/sprites/mahoro/common.png', special: '/sprites/mahoro/special.png', height: 175,
    },
    skills: [
      skill(0, 'light', '外场王牌'),
      skill(1, 'heavy', '玛丽珍', { range: 132 }),
      // 精准踩雷 (combat.ts step_landmine): the pat is the grab; the mine under their feet is the real hit.
      skill(2, 'grab', '精准踩雷', {
        damage: 45, range: 110, start: .2, duration: .9, cd: 7, fx: 'landmine', hitbox: 'front', knock: 120,
        holdEndure: true,
        brief: '{霸体}{突进}{抓投}引爆地雷{挑空}；驱散增益增伤',
        detail: '全程{霸体}{突进}{抓投}，0.35 秒后引爆脚下地雷{挑空}；驱散目标至多 3 项增益（不含记账、不死、变身），每项追加 15 伤害',
      }),
      skill(3, 'endure', '绝不退场', {
        damage: 0, range: 0, start: .2, duration: .6, cd: 14, breakout: true, holdEndure: true, fx: 'slap',
        brief: '{霸体}{解控}自损生命；减伤且受击叠增伤',
        detail: '全程{霸体}立即{解控}并自损 30 生命；6 秒内受伤 -20%，每次受击使造成伤害 +6%（上限 +30%）',
      }),
      skill(4, 'endure', '一肩扛下', {
        damage: 0, range: 0, start: .25, duration: .55, cd: 12, fx: 'burden',
        brief: '获三层格挡护盾；存留转增伤，全破{硬直}',
        detail: '6 秒内获得 3 层单次免伤护盾（{抓投}与必杀除外）；到期每余 1 层使下次命中 +20 伤害，全部击碎则自身{硬直} 0.8 秒',
      }),
      // 安可是主唱的 (combat.ts step_encore): the light roots, then three blows on the run through, then off the frame.
      skill(5, 'endure', '安可是主唱的', {
        cost: 150, damage: 55, range: 340, start: .5, duration: 3.9, fx: 'encore', holdEndure: true, noBlock: true, control: true,
        finale: { damage: 90, knock: 380, react: { kind: 'knockdown', vy: -220, knocked: 1, clearRoot: true } },
        brief: '{霸体}聚光灯{定身}接三段穿刺{击倒}；{不可格挡}{仅限地面}',
        detail: '全程{霸体}以聚光灯锁定最近目标{定身} 1.2 秒，随后三段穿刺（末段 90 伤害并{击倒}）并离场{无敌} 1 秒返场；{不可格挡}{仅限地面}',
      }),
    ],
  },
  {
    id: 'raika', name: '须贺蕾叶', title: '吉他 / Family 笨蛋', quote: '来，上吧，My Family！', color: '#FF7700',
    bands: ['ikka-dumb-rock'],
    ...stats('rush'),
    view: {
      kind: 'sprite', common: '/sprites/raika/common.png', special: '/sprites/raika/special.png', height: 179,
      extras: ['/sprites/raika/family.png'],
    },
    // 只攻不守: no breakout anywhere. U I O wear armour for the whole cast instead (holdEndure).
    skills: [
      skill(0, 'light', '啊哈哈，抱歉！'),
      // 恶鬼退散 (combat.ts oni-out): 「恶鬼～滚出去！福气～进门来！」 — a palm shove that scatters beans.
      skill(1, 'heavy', '恶鬼退散', { range: 124, knock: 300, fx: 'oni-out' }),
      // 我背你！ (combat.ts step_piggyback): she catches them on her back and runs until a wall or the clock.
      skill(2, 'dash', '我背你！', {
        damage: 40, speed: 820, range: 70, start: .12, duration: 1.45, cd: 7, fx: 'piggyback', holdEndure: true,
        knock: 380, react: { kind: 'knockdown', vy: -260, knocked: .8 },
        brief: '{霸体}{突进}背负奔跑抛出{击倒}；被挡自身{硬直}',
        detail: '全程{霸体}{突进}，命中背起目标疾跑至版边或 0.75 秒后抛出{击倒}（共 48 伤害）；被格挡时自身{硬直} 0.5 秒',
      }),
      // 爱之拥抱 (combat.ts step_bear_hug): a lunge, the hug, four squeezes that get tighter.
      skill(3, 'grab', '爱之拥抱', {
        damage: 10, count: 4, range: 66, speed: 520, start: .14, duration: 1.45, cd: 8, fx: 'bear-hug', holdEndure: true,
        knock: 0, gain: 4,
        finale: { damage: 16, knock: 200, react: { kind: 'stand', stun: .45 } },
        brief: '{霸体}{突进}{抓投}熊抱四连；末段强{硬直}',
        detail: '全程{霸体}{突进}{抓投}目标熊抱四段，末段造成 16 伤害并施加 0.45 秒{硬直}',
      }),
      // 我开动了！ (combat.ts emit_itadakimasu): 「一日之计在于和 Family 一起吃早饭」.
      skill(4, 'endure', '我开动了！', {
        damage: 0, range: 0, start: .6, duration: .8, cd: 15, fx: 'itadakimasu', holdEndure: true,
        brief: '{霸体}原地进餐；结束后强化 J / K 与移速',
        detail: '全程{霸体}原地进餐 0.6 秒；随后 6 秒内 J / K 冷却加快 25%、移速 +15%',
      }),
      // 上吧，My Family！ (combat.ts step_family): the grab, four family silhouettes in turn, her own strum last.
      skill(5, 'grab', '上吧，My Family！', {
        cost: 140, damage: 26, count: 6, range: 70, speed: 520, start: .35, duration: 2.8, fx: 'my-family', knock: 0, gain: 2,
        finale: { damage: 110, knock: 380, react: { kind: 'knockdown', vy: -240, knocked: .9 } },
        brief: '{突进}{抓投}六连合击{击倒}；未抓中仍前方低伤连击',
        detail: '{突进}{抓投}目标，家人接力五段后末段扫弦 110 伤害并{击倒}；未抓中则在身前照常连击（每段 18、末段 50，可格挡）',
      }),
    ],
  },
  {
    id: 'miku', name: '马桥心玖', title: '吉他 / 腹黑', quote: '把我带回有你们在的那个家……！！', color: '#22CCFF',
    bands: ['ikka-dumb-rock'],
    ...stats('rush'),
    view: { kind: 'sprite', common: '/sprites/miku/common.png', special: '/sprites/miku/special.png', height: 176, lift: 11, specialScale: .95 },
    // 纯输出: no breakout, no heal. U holds poise for the pose. Every move smiles first and does the damage after.
    skills: [
      // 好啦好啦 (视角 2: 「好啦好啦，所有人都去客厅——」): said once a round, on the first jab that lands.
      skill(0, 'light', '好啦好啦', { fx: 'hai-hai' }),
      // 先敲门！ (视角 2: 「都说了进门先敲门啊！」): a push kick with two small knocks where it lands.
      skill(1, 'heavy', '先敲门！', { range: 128, knock: 260, fx: 'knock-knock' }),
      // 表面烤得很漂亮 (combat.ts step_puff): the smiling glide and the pat; a beat later the cut.
      skill(2, 'dash', '表面烤得很漂亮', {
        damage: 8, speed: 780, range: 84, start: .1, duration: .82, cd: 4, fx: 'puff-cut', noSparks: true,
        finale: { damage: 46, knock: 160, react: { kind: 'stand', stun: .4 } },
        brief: '{霸体}闪现二段横切{硬直}；首段被挡中断自僵',
        detail: '全程{霸体}闪现至目标身前轻拍并衔接横切（46 伤害、0.4 秒{硬直}，可连段）；首段被格挡则取消二段并自身{硬直} 0.35 秒',
      }),
      // 珍稀动物认证: the tag is the curse — only her own hits collect on it; a second hit upgrades it.
      skill(3, 'heavy', '珍稀动物认证', {
        damage: 30, range: 197, start: .16, duration: .5, cd: 7, fx: 'rare-tag', knock: 140, noSparks: true,
        curse: { kind: 'incoming', time: 12, v: 1.12, mark: 'rare', own: true, up: { v: 1.25, mark: 'beast' }, upBy: 'specials' },
        brief: '劈击附加专属{脆弱}标牌；技能再中升级增伤',
        detail: '劈击附加 12 秒专属标牌，受自身伤害 +12%；期间再被自身技能命中则升级并刷新（增伤提至 +25%）',
      }),
      // 才没有在撒谎 (combat.ts step_earlobe / counter_earlobe): tap is the far four palms.
      // Holding past the decide locks the ear-touch; a whiff still pushes, at this range. damage × count = 80.
      skill(4, 'endure', '才没有在撒谎', {
        damage: 20, count: 4, range: 118, start: 1.8, duration: 2.45, cd: 6, fx: 'earlobe', knock: 280, noSparks: true,
        react: { kind: 'stand', stun: .3 },
        brief: '点按远距四连掌{击退}；长按{反击}{击倒}，未触发转推掌',
        detail: '点按施展远距四连掌（末段{击退}）；长按开启 1.8 秒{反击}架势，触发连击 124 伤害并{击倒}，未触发则转为近距四连掌',
      }),
      // 过家家到此为止 (combat.ts step_playhouse): the bow, the cut through them, the walk away, 再见.
      skill(5, 'grab', '过家家到此为止', {
        cost: 120, damage: 40, range: 84, speed: 900, start: .5, duration: 3.65, fx: 'playhouse', knock: 0, gain: 2, noSparks: true,
        finale: { damage: 90, knock: 360, react: { kind: 'knockdown', vy: -220, knocked: .9 } },
        brief: '{突进}{抓投}穿身横斩，延时斩痕连爆{击倒}',
        detail: '蓄势 0.5 秒{突进}{抓投}穿身{定身}，斩痕延时连爆三段（各 28 伤害），终段 90 伤害并{击倒}',
      }),
    ],
  },
  {
    id: 'shizuku', name: '四宫宁月', title: '键盘 / 公主', quote: '往后余生，还请对四宫宁月多加关照。', color: '#9999FF',
    bands: ['ikka-dumb-rock'],
    ...stats('focus'),
    view: {
      kind: 'sprite', common: '/sprites/shizuku/common.png', special: '/sprites/shizuku/special.png', height: 150, lift: 5,
      extras: ['/sprites/shizuku/foil.png', '/sprites/shizuku/popsicle.png', '/sprites/shizuku/microwave.png', '/sprites/shizuku/fridge.png', '/sprites/shizuku/washer.png'],
    },
    // 状态异常: 「家团最危险、最不稳定、最容易爆炸的成员」(B 站). Every special is a household accident and lays a
    // different status (src/game/status.ts); the super pays out on the ones they already carry.
    skills: [
      // 实在抱歉 (第 6 话醒来第一句: 「承蒙各位如此费心照顾，实在抱歉」).
      skill(0, 'light', '实在抱歉'),
      // 请多关照 (第 7 话: 「往后余生，还请对四宫宁月多加关照」): polite, and stronger than she looks.
      skill(1, 'heavy', '请多关照', { fx: 'bow-push' }),
      // 锡纸加热实验 (萌百: 锡纸放进微波炉差点点着房子): the foil crackles in flight and lights them.
      skill(2, 'projectile', '锡纸加热实验', {
        damage: 18, speed: 520, size: 40, life: .9, start: .22, duration: .55, cd: 5, knock: 60, fx: 'foil-spark', noSparks: true,
        status: [{ kind: 'burn', time: 4, dmg: 6, tick: .5, onBlock: .5 }],
        brief: '弹出锡纸团施加{烧焦}；格挡仍短时生效',
        detail: '弹出锡纸团，命中施加{烧焦} 4 秒（每 0.5 秒 6 伤害）；普通格挡仍施加 2 秒{烧焦}',
      }),
      // 一人一半 (第 15、20 话的棒棒冰): she throws half and eats half. Already 冻僵 → 冻住 instead.
      skill(3, 'projectile', '一人一半', {
        damage: 22, speed: 380, size: 48, life: 1.1, start: .3, duration: .7, cd: 6, knock: 40, fx: 'popsicle', noSparks: true,
        status: [
          { kind: 'freeze', time: 2, ifHas: 'chill' },
          { kind: 'chill', time: 4, move: .6, jump: .75, atk: .75, onBlock: .5 },
        ],
        brief: '掷棒棒冰{冻僵}（重复升级{冻住}）并回血；格挡仍短{冻僵}',
        detail: '施放即回复自身 30 生命并掷出棒棒冰，命中施加{冻僵} 4 秒（已{冻僵}则升级{冻住} 2 秒）；普通格挡仍施加 2 秒{冻僵}',
      }),
      // 社交派对的微笑 (第 12 话的公主假笑; combat.ts step_smile / counter_smile): no damage, only 混乱.
      skill(4, 'endure', '社交派对的微笑', {
        damage: 0, range: 110, start: .5, duration: .85, cd: 12, fx: 'princess-smile', knock: 220,
        status: [{ kind: 'confuse', time: 1.5 }],
        counterStatus: [{ kind: 'confuse', time: 3.5 }],
        statusExtend: 1,
        brief: '无伤{反击}或屈膝{击退}：施加{混乱}并{异常延长}',
        detail: '0.5 秒无伤{反击}架势，触发使敌{异常延长} 100% 并{混乱} 3.5 秒；未触发则{击退}身前并{异常延长} 100%、{混乱} 1.5 秒',
      }),
      // 世界如此广阔 (combat.ts step_wideWorld): the three accidents lay the three statuses in this order;
      // the finale counts the kinds they carried when she caught them.
      skill(5, 'grab', '世界如此广阔', {
        damage: 25, range: 100, speed: 820, start: .4, duration: 3, fx: 'wide-world', knock: 0, noSparks: true,
        status: [
          { kind: 'burn', time: 4, dmg: 6, tick: .5 },
          { kind: 'chill', time: 4, move: .6, jump: .75, atk: .75 },
          { kind: 'confuse', time: 3 },
        ],
        statusBonus: { per: 20 },
        finale: { damage: 50, knock: 340, react: { kind: 'launch', vy: -520, knocked: .9 } },
        brief: '短距{抓投}三段挂三异常并{击飞}；按既有异常数增伤',
        detail: '短距{抓投}（未抓中尽头展开），依次{烧焦} 4 秒、{冻僵} 4 秒、{混乱} 3 秒，终段 50 伤害{击飞}；每带 1 种异常 +20 伤害',
      }),
    ],
  },
  {
    id: 'chieri', name: '梅里千樱梨', title: '鼓手 / 头号人物', quote: '千樱梨，就是很厉害的！！', color: '#FF55AA',
    bands: ['ikka-dumb-rock'],
    ...stats('beat'),
    view: { kind: 'sprite', common: '/sprites/chieri/common.png', special: '/sprites/chieri/special.png', height: 163, lift: 8 },
    // 出风头: 「舞台灯光千樱梨要一个人独占！」(第 2 话). U takes the cheers, I makes a 部下 who trots behind her,
    // O blows up round herself (樱桃炸弹 — her twin buns are the cherries), and the super calls the league in.
    // Every move but the super is empty-handed; the sticks are only in the L column.
    skills: [
      // 千·樱·梨！ (第 3 话: 「不是千梨，是千·樱·梨！」): one syllable a jab; the round's first hit is hers.
      skill(0, 'light', '千·樱·梨！', { fx: 'chieri-name' }),
      // 惊叹号 (萌百题头: 「什么……！！」): the loudest voice in the house.
      skill(1, 'heavy', '惊叹号', { fx: 'chieri-bang' }),
      // 千樱梨登场 (combat.ts step_entrance): the leap onto the stage, the cymbal, then five seconds of their cheers.
      skill(2, 'dash', '千樱梨登场', {
        damage: 36, range: 112, start: .2, duration: 1.15, cd: 10, knock: 220, fx: 'chieri-entrance', noSparks: true,
        react: { kind: 'stand', stun: .35 },
        brief: '{霸体}跃砸{震开}；随后夺取敌方全额获气，{仅限地面}',
        detail: '全程{霸体}跃砸前方释放震波{震开}两侧目标；落地后 5 秒内全体敌方获取的气悉数归属自身（受击不中断）；{仅限地面}',
      }),
      // 千樱梨收编令 (第 8 话: 「千樱梨会把你收归麾下的」): the handshake makes them a 部下 who walks behind her.
      skill(3, 'grab', '千樱梨收编令', {
        damage: 20, range: 96, start: .2, duration: .6, cd: 9, knock: 0, fx: 'chieri-recruit', noSparks: true,
        react: { kind: 'stand', stun: .2 },
        status: [{ kind: 'follow', time: 1.8 }],
        brief: '近身{抓投}收编为{跟班}；留存部下徽章',
        detail: '近身握手{抓投}，施加{跟班} 1.8 秒（结束 4 秒内免疫再收编），并留存 6 秒部下徽章供必杀强化',
      }),
      // 千樱梨樱桃炸弹 (combat.ts step_cherry): the buns turn into a pair of cherries; the fuse burns, and the
      // more they hit her while it burns, the bigger she goes off. Holding the key keeps her lit up to 2.1 s.
      skill(4, 'heavy', '千樱梨樱桃炸弹', {
        damage: 40, range: 130, start: .7, duration: 1.15, cd: 8, knock: 260, fx: 'cherry-bomb', noSparks: true,
        react: { kind: 'stand', stun: .35 },
        finale: { damage: 80, knock: 380, react: { kind: 'knockdown', vy: -300, knocked: .9 } },
        brief: '{霸体}减伤{蓄力}周身自爆；受击或满蓄加层，{不可格挡}',
        detail: '{霸体}减伤 50%{蓄力} 0.7～2.1 秒，受击或满蓄叠层（限 3 层）；松手引爆 40～80 伤害并扩圈（满层{击倒}）；{不可格挡}',
      }),
      // 千樱梨联盟集合 (第 20 话家规: 「千樱梨联盟一旦发出集结令，无论何时何地都必须全员到齐！」): the call pulls
      // the nearest foe to her from anywhere, five drum heads and the cymbal; the 部下 count rolls to 100,000,000.
      skill(5, 'grab', '千樱梨联盟集合', {
        cost: 150, damage: 30, count: 5, interval: .2, range: 900, start: .45, duration: 2.6, fx: 'chieri-assemble', knock: 0, gain: 2, noSparks: true,
        finale: { damage: 90, knock: 300, react: { kind: 'launch', vy: -560, knocked: .9 } },
        brief: '全屏强拽{抓投}六连{挑空}；跟班或徽章必中增伤',
        detail: '全屏将最近目标拽至身前{抓投}五连击，终段 90 伤害并{挑空}；目标闪避或{无敌}时 50% 落空，带{跟班}或部下徽章时必中且伤害 +15%',
      }),
    ],
  },
  {
    id: 'yomogi', name: '矢仓蓬咲', title: '贝斯 / 脑内番长', quote: '总有一天我会蜕变，变成强强的我给你看！！', color: '#448888',
    bands: ['ikka-dumb-rock'],
    ...stats('armor'),
    // 硬派身躯 is the trait's own name — the 硬派 she worships in 《鬼时雨》 and does not have. The heart is hers.
    passive: ['硬派身躯 · 心跳计', '受到伤害降低 5%；目标靠近、面朝自身或攻击命中时积蓄心跳，满值自动爆发{击倒}周围目标；高心跳时逼近的目标移速降低'],
    // 心跳计 (第 1、8、11 话: 「心脏都要扭成一团」「像抹布一样被拧紧」「要被吓得蹦出来了」「快要炸开了」): the gauge is
    // her heart rate. combat.ts stepHeart raises and calms it, beats it, puts the dread on foes and bursts it.
    gauge: { max: 100, onHitTaken: 5, label: '心跳', color: '#ff5a78' },
    heart: { near: 180, nearRate: 8, gaze: 300, gazeRate: 3, calm: 360, calmRate: 10, dread: 260, dreadMul: .85, burstR: 150, burstDamage: 35, reset: 30, rest: 4 },
    view: { kind: 'sprite', common: '/sprites/yomogi/common.png', special: '/sprites/yomogi/special.png', height: 177, lift: 6 },
    // 脑子里是番长，身体是底层人类. The look is 不良漫画 (yomogiFx.ts): halftone, speed lines, ゴゴゴ, a heart that
    // will not calm down. Every move is empty-handed; the oxygen can at the end of L is the only prop.
    skills: [
      // 请不要看我 (第 3 话: 「请不要看我这种底层小人物～～！！」): hands over her face, flailing.
      skill(0, 'light', '请不要看我', { fx: 'yomogi-shy' }),
      // 怪叫 (萌百萌点; B 站「像被电了」): the scream comes out as a zigzag of current, wider the faster her heart.
      skill(1, 'heavy', '怪叫', {
        fx: 'yomogi-shriek',
        brief: '重击并{击退}；心跳越高范围越大',
        detail: '重击并{击退}目标，同时心跳 +6；心跳每提升 1 档，攻击范围 +10%',
      }),
      // 躲到你身后 (第 3、11、17、20 话; 宁月「大半个身子都露出来了哦」): through them to their back, a crouch, and the
      // scare of her own heartbeat throws the punch. Turn round first and she is caught — the punch comes early and light.
      skill(2, 'dash', '躲到你身后', {
        damage: 40, range: 110, start: .1, duration: 1.4, cd: 7, knock: 260, invuln: .34, fx: 'yomogi-hide', noSparks: true,
        react: { kind: 'stand', stun: .45 },
        brief: '{无敌}穿身绕背{击退}；目标转身提前弱击',
        detail: '{无敌}穿身至目标背后 0.4 秒后反击{击退}，心跳 +15（心跳每档伤害 +10%）；期间目标转身则立即出拳且伤害 -40%',
      }),
      // 拳化为掌 (第 11 话《鬼时雨》第 14 卷: 「既可以出石头，也可以出布哦」「轰堂的必杀技就变成了打耳光」): a tap opens the
      // fist into a slap that spins them; held, it stays a fist. On the beat of her heart it lands harder.
      skill(3, 'heavy', '拳化为掌', {
        damage: 45, range: 118, start: .24, duration: .72, cd: 5, knock: 140, fx: 'yomogi-palm', noSparks: true,
        react: { kind: 'stand', stun: .7 },
        finale: { damage: 55, knock: 440, react: { kind: 'stand', stun: .4 } },
        brief: '点按耳光{硬直}，长按重拳强{击退}；踩拍增伤',
        detail: '点按打出耳光施加 0.7 秒{硬直}；长按打出 55 伤害重拳并强{击退}；出手契合心跳节拍时伤害 +30%',
      }),
      // 人体感应雷达 (第 1 话: 「我的人体感应雷达没有反应……！」): she curls up and her heart races; whoever comes near
      // or hits her sets it off early. Nobody comes, and she stands up with her heart still pounding.
      skill(4, 'endure', '人体感应雷达', {
        damage: 40, range: 150, start: .06, duration: 1.75, cd: 8, knock: 360, fx: 'yomogi-radar', noSparks: true,
        react: { kind: 'knockdown', vy: -280, knocked: .8 },
        finale: { damage: 80 },
        brief: '{霸体}蓄积心跳；近身或受击触发{不可格挡}爆发{击倒}',
        detail: '全程{霸体}蹲伏至多 1 秒（心跳每秒 +60）；受近身或受击提前爆发 40～80 伤害{击倒}（{不可格挡}）并回落，否则保留高心跳',
      }),
      // 想象吧，变强的我 (第 3 话意象训练; 第 18 话「想象……变强的我……！」「等着吧，兄弟」、氧气罐、「矢仓蓬咲，奇迹生还！！！」;
      // B 站「看到自己影子的蓬咲」): her shadow stands up as the 番长 in her head. It scares her first; then it punches
      // on her heartbeat, faster and faster, and the last blow opens into the slap. The oxygen can, and she lives.
      skill(5, 'endure', '想象吧，变强的我', {
        cost: 180, damage: 18, count: 5, range: 560, start: .55, duration: 3.8, knock: 40, fx: 'yomogi-shadow', gain: 2, noSparks: true,
        react: { kind: 'stand', stun: .55 },
        guardPlan: [8, 14, 20, 30, 30],
        finale: { damage: 70, knock: 520, react: { kind: 'launch', vy: -480, knocked: .9 } },
        brief: '满心跳影番长加速五拳接{挑空}；{破防}，结束回血清零',
        detail: '心跳拉满，影番长冲锋加速五连拳（第 5 拳{破防}），末段 70 伤害并{挑空}；结束后回复 20 生命并清零心跳',
      }),
    ],
  },
  {
    // 丰川瑞穗 (game/mizuho.ts, render/mizuhoFx.ts): 祥子的母亲。招式全取自女儿那一套，再做成温柔的那一面。
    id: 'mizuho', name: '丰川瑞穗', title: '母亲 / 守望', quote: '小祥，妈妈一直看着你哦。', color: '#A9BEE8',
    hidden: true,
    ...stats('focus'),
    hp: 900,
    passive: ['还想再看看你', '飞弹速度提高 15%；每局 1 次，致命一击保留 1 点生命，随即回复 30% 生命并{震开}周围目标'],
    // 礼仪是她教的：J / K 留下和祥子一样的银月。
    aura: { swing: 'saki-swing' },
    view: {
      kind: 'sprite', common: '/sprites/mizuho/common.png', special: '/sprites/mizuho/special.png', height: 181,
      extras: ['/sprites/sakiko/shiro.png', '/sprites/mizuho/doll.png'],
    },
    skills: [
      skill(0, 'light', '摸摸头', { brief: '轻击；命中可衔接 J / K', detail: '轻击；命中后可衔接 J / K' }),
      skill(1, 'heavy', '拂袖', { brief: '重击并{击退}；轻击后可衔接', detail: '重击并{击退}目标；可由轻击衔接' }),
      // 再抱一会儿（《小祥猫的时候》：「她只想和妈妈多抱一会儿」）
      skill(2, 'grab', '再抱一会儿', {
        damage: 14, count: 4, range: 100, start: .24, duration: 1.75, cd: 8, knock: 0, fx: 'mizuho-hug',
        react: { kind: 'pin', stun: .3, holdStill: true },
        finale: { damage: 22, knock: 300, react: { kind: 'stand', stun: .45 } },
        brief: '近身{抓投}四连拥抱并回血，末段{击退}；{仅限地面}',
        detail: '近身{抓投}连击四段（共 64 伤害），每段回复自身 12 生命，末段{击退}；{仅限地面}',
      }),
      // 留给你的人偶（祥子珍藏的西洋人偶是她的遗物）
      skill(3, 'endure', '留给你的人偶', {
        damage: 52, range: 150, start: .7, duration: 1.2, cd: 9, knock: 340, fx: 'mizuho-doll',
        react: { kind: 'knockdown', vy: -300, knocked: .8 },
        brief: '人偶{反击}架势范围{击倒}；未触发则回血',
        detail: '举起人偶开启 0.7 秒{反击}架势，触发时释放光环造成 52 伤害并{击倒}周围目标；未触发则回复自身 40 生命',
      }),
      // 妈妈的小祥（忘却之影丢下的白祥，会跑回妈妈身边）
      skill(4, 'projectile', '妈妈的小祥', {
        damage: 36, speed: 560, size: 70, life: 1.15, start: .3, duration: .62, cd: 7, knock: 200, fx: 'mizuho-shiro',
        frail: 4, frailBonus: .2, react: { kind: 'stand', stun: .4 },
        brief: '唤白祥幻影贴地奔袭；命中{脆弱}，{仅限地面}',
        detail: '释放贴地奔袭的白祥幻影，命中施加{脆弱} 4 秒（受伤 +20%）；{仅限地面}',
      }),
      // 化作星星（「人死后会变成星星」；收尾两轮月是《ふたつの月》）
      skill(5, 'projectile', '化作星星', {
        damage: 30, count: 9, interval: .17, speed: 660, size: 110, start: .5, duration: 2.3, life: 1.6,
        knock: 60, gain: 0, fx: 'mizuho-star', holdEndure: true, solid: false,
        react: { kind: 'stand', stun: .3 },
        guardPlan: [6, 10, 14, 18, 24, 30, 34, 38, 42],
        finale: { damage: 70, knock: 360, react: { kind: 'knockdown', vy: -320, knocked: .8 } },
        brief: '{霸体}祈祷锁点连降九星，末星{破防}{击倒}',
        detail: '全程{霸体}祈祷 1.8 秒，朝目标实时位置连降九星并{破防}，末星造成 70 伤害并{击倒}',
      }),
    ],
  },
  {
    id: 'viola', name: '薇欧拉', title: '队长 / 恶德', quote: '火种燃尽之后会怎么样呢？', color: '#8E5AC8',
    ...stats('armor'),
    view: {
      kind: 'sprite', common: '/sprites/viola/common.png', special: '/sprites/viola/special.png', height: 181,
      extras: ['/sprites/viola/fuga-arrow.png', '/sprites/viola/fuga-burst.png'],
    },
    skills: [
      skill(0, 'light', '轻拍'),
      skill(1, 'heavy', '横踢'),
      skill(2, 'projectile', '剪', {
        damage: 16, count: 4, interval: .15, range: 872, start: .5, duration: .95, cd: 7,
        life: .8, size: 105, knock: 480, fx: 'snip', noSiphon: true, noSparks: true,
        solid: false,
        brief: '全屏锁点四连剪切，末段{击退}；离标可躲', detail: '锁定全体目标当前位置，0.5 秒后四连剪切压制，末段强{击退}；抬手期离开标记或早跳可躲，被格挡不削气',
      }),
      skill(3, 'dash', '哭泣的紫罗兰', {
        damage: 45, range: 175, start: .22, duration: .8, cd: 13, invuln: 'cast', knock: 280, fx: 'violet',
        brief: '全程{无敌}瞬移至另一侧，起止点各爆破',
        detail: '全程{无敌} 0.8 秒，化作花瓣原地爆破并瞬移至场地另一侧边缘再度爆破',
      }),
      skill(4, 'heavy', '录音', {
        damage: 0, range: 0, start: .2, duration: .45, cd: 13, fx: 'record',
        brief: '录制行动由{无敌}影分身重演；必杀不录入', detail: '录制 3.5 秒行动并生成{无敌}影分身重演（伤害减半）；必杀不计入录制',
      }),
      skill(5, 'projectile', '火的故事', {
        damage: 0, count: 1, speed: 300, size: 160, life: 6, start: .55, duration: .9, knock: 0, fx: 'fuga',
        solid: false,
        friendly: true, noSiphon: true, blockMul: .5, guardDmg: 50,
        brief: '慢速火焰箭范围爆破；敌我不分，高穿防，满跳可躲', detail: '射出慢速火焰箭，命中或触边引爆造成 170 范围伤害（敌我不分，贴身波及自身）；格挡仍承受 50% 伤害与半管削防，满跳可越过',
      }),
    ],
  },
  {
    // 天素罗 (game/tensora.ts, render/tensoraFx.ts): 隐藏角色。长崎素世的梗形态——社区把素世的玩偶塞进天妇罗炸虾套装喂给 AI，
    // 生出这只没手没脚的黄色毛绒球（只有两只橙色小脚），会自己下蛋。梗全部来自 B 站：
    // 「欧耶～」（它的口头禅和下蛋时的叫声；欧耶蛋、天素球、《一只耶不出来的天素罗》《天素罗生饱饱了！》），
    // 「最神速的脚脚」（火车头天素罗、百公里薯耗一包），《天素罗宝宝的薯片挑战》（大胖战力强），「坏人类！！」。
    // 治愈搞笑向：不用油炸、踩、泥、委屈哭这类虐向画面；L 是跺脚撒泼，不是被欺负。
    // 身体是一只球，没有手：J 头槌、K 脚脚踢、格挡缩成一团。天素球（蛋）是 egg.png，小天素罗用她自己的走路格缩小。
    id: 'tensora', name: '天素罗', title: '毛绒 / 神速脚脚', quote: '欧耶～', color: '#FFD84A',
    hidden: true,
    ...stats('armor'),
    passive: ['硬派身躯 · 胖宝宝', '受到伤害降低 5%；命中目标或进食薯片积蓄胖度，满值进入大胖态：获得{霸体}、增伤、移速降低并扩大必杀范围，结束清空胖度'],
    gauge: { max: 100, onHitDealt: 7, label: '胖度', color: '#FFB347', head: true },
    view: { kind: 'sprite', common: '/sprites/tensora/common.png', special: '/sprites/tensora/special.png', height: 130, lift: 5, extras: ['/sprites/tensora/egg.png'] },
    skills: [
      // 没有手：用圆身子往前一顶
      skill(0, 'light', '头槌', { range: 86 }),
      // 两只小橙脚
      skill(1, 'heavy', '脚脚踢', { range: 108 }),
      // 最神速的脚脚（火车头天素罗；百公里薯耗一包）
      skill(2, 'dash', '最神速的脚脚', {
        damage: 58, range: 62, start: .22, duration: .95, cd: 6.5, knock: 330, fx: 'tensora-dash',
        react: { kind: 'stand', stun: .4 },
        brief: '高速{突进}撞击{击退}；食薯片后提速增距，{仅限地面}',
        detail: '蓄势后高速{突进}撞击首个目标并{击退}；施放《薯片挑战》后 6 秒内下次突进速度提高、距离延至大半屏；{仅限地面}',
      }),
      // 欧耶！（欧耶蛋 / 天素球；《一只耶不出来的天素罗》）
      skill(3, 'projectile', '欧耶！', {
        damage: 26, range: 900, start: .5, duration: .85, cd: 9, knock: 160, size: 60, life: 5.4, fx: 'tensora-egg',
        react: { kind: 'stand', stun: .3 },
        brief: '产蛋孵化小天素罗追踪撞击；限二只，受击中断返半冷',
        detail: '蓄势 0.5 秒在身后产蛋，2 秒后孵化移动撞击目标（{仅限地面}，蛋与幼体合限 2 只）；前摇受击中断并返还 50% 冷却',
      }),
      // 薯片挑战（天素罗宝宝的薯片挑战；百公里薯耗一包）
      skill(4, 'heavy', '薯片挑战', {
        damage: 30, range: 150, start: .34, duration: .72, cd: 8, knock: 200, fx: 'tensora-chips',
        brief: '喷出薯片碎屑；回血增胖并强化下次冲刺',
        detail: '咬碎薯片向身前喷射碎屑；不论是否命中均回复 30 生命、胖度 +30，并强化 6 秒内下次《最神速的脚脚》',
      }),
      // 坏人类！（《坏人类!!》《机甲天素罗制裁坏人类》）：憋气鼓成一团，跺着脚脚撒泼大哭
      skill(5, 'endure', '坏人类！', {
        cost: 75, damage: 34, range: 380, start: .62, duration: 1.45, knock: 360, fx: 'tensora-wail', noSparks: true,
        react: { kind: 'stand', stun: .45 },
        guardPlan: [10, 14, 34],
        finale: { damage: 14, knock: 220, react: { kind: 'stand', stun: .3 } },
        brief: '释放扩散泪波{震开}，场上天素球共鸣追加；{仅限地面}',
        detail: '蓄势 0.62 秒向两侧扩散贴地泪波{震开}目标（大胖态范围更远）；场上每个天素球与幼体同步释放 14 伤害小波；{仅限地面}',
      }),
    ],
  },
  {
    // 莫菲丝 (game/morpheus.ts, render/morpheusFx.ts): 明日方舟「无忧梦呓」里梦城堡的造梦师（Ave Mujica 联动，所以排在
    // BanG Dream! 无所属）。召唤控场型：白布团小狗「卡尔顿」常驻身边扑咬，梦泡哄睡、挨打惊醒补伤（噩梦），骑安眠伴随兽
    // 撞墙再从另一侧绕回场。命中一律是金白十字星芒；沉睡是紫红螺旋。卡尔顿是 karlton.png，骑乘是独立的 ride.png 表。
    // 彩蛋：对丰川祥子沉睡只有七成（「你的苏醒，只不过是一个意外」）。
    id: 'morpheus', name: '莫菲丝', title: '造梦师 / 笨蛋仙女', quote: '别担心，这一次的梦，一定是完美的美梦。', color: '#3FBFC4',
    hidden: true,
    ...stats('focus'),
    passive: ['远距专注 · 卡尔顿们', '飞弹速度提高 15%；身旁常驻卡尔顿（初始 1 只，上限 3 只）自动扑咬近身目标，被击破时冲撞目标；每次{击倒}目标补充 1 只'],
    view: {
      kind: 'sprite', common: '/sprites/morpheus/common.png', special: '/sprites/morpheus/special.png', height: 181, lift: 5,
      extras: ['/sprites/morpheus/karlton.png', '/sprites/morpheus/ride.png'], liteExtras: true,
    },
    skills: [
      // 《检讨书》：「我错了，在反省了，下次不会了。」
      skill(0, 'light', '我错了'),
      skill(1, 'heavy', '下次不会了'),
      // 幻梦的纠缠（Boss 的红线：织刀连着对手持续造成伤害，线路被挡住就失效）
      skill(2, 'projectile', '幻梦的纠缠', {
        damage: 14, range: 640, start: .24, duration: .6, cd: 7, speed: 950, size: 30, life: 1, knock: 60, solid: false,
        fx: 'morpheus-thread', react: { kind: 'stand', stun: .3 },
        brief: '射出丝线链接持续伤害；近身或受击断开',
        detail: '发射梦境丝线，命中链接目标 2.5 秒（每 0.4 秒造成 4 伤害）；目标贴近自身或自身受击时链接断开',
      }),
      // 美梦的邀请（干员二技能：沉睡转为噩梦，惊醒时受到额外伤害）
      skill(3, 'projectile', '美梦的邀请', {
        damage: 30, range: 560, start: .3, duration: .62, cd: 9, speed: 300, size: 92, life: 2, knock: 0,
        root: 1.6, rootBreak: 1, fx: 'morpheus-bubble', react: { kind: 'stand', stun: .3 },
        brief: '慢速梦泡{定身}入睡，格挡仍生效；受击惊醒追加伤害',
        detail: '吹出可被飞弹抵消的慢速梦泡，命中施加入睡{定身} 1.6 秒（普通格挡仍入睡）；睡眠中受击立即惊醒并额外承受 18 伤害',
      }),
      // 卡尔顿大合围（卡尔顿喜欢成群聚在一起，会阻挡敌人）
      skill(4, 'projectile', '卡尔顿大合围', {
        damage: 5, count: 6, range: 720, start: .3, duration: .62, cd: 10, knock: 0, gain: 3, solid: false,
        slow: .5, slowMul: .5, fx: 'morpheus-swarm', react: { kind: 'stand', stun: .16 }, guardDmg: 6,
        brief: '锁点召六只卡尔顿围咬{减速}；留存一只，{仅限地面}',
        detail: '在远距内目标脚下召出六只卡尔顿轮流扑咬六段，每段施加{减速} 0.5 秒（移速 -50%），1.5 秒后留存 1 只常驻；{仅限地面}',
      }),
      // 安眠伴随兽（「负责把睡着的人们送到可供其安眠的地方。不过，它似乎不太会认路。」）
      skill(5, 'endure', '安眠护送', {
        cost: 180, damage: 10, range: 120, start: .62, duration: 4, knock: 0, fx: 'morpheus-ride', noSparks: true,
        holdEndure: true, superArmor: true, react: { kind: 'stand', stun: .4 },
        guardPlan: [40, 40, 40, 42],
        finale: { damage: 110, knock: 300, react: { kind: 'knockdown', vy: -220, knocked: 1.1 } },
        brief: '{真霸体}骑兽全屏推行撞墙{破防}{击倒}入睡；{仅限地面}',
        detail: '全程{真霸体}骑兽冲锋，格挡亦推行至版边（途中三段{破防}），撞墙 110 伤害并{击倒}入睡，离场返程{无敌}；{仅限地面}',
      }),
    ],
  },
  {
    // 后藤一里 (game/bocchi.ts, render/bocchiFx.ts): 孤独摇滚！的波奇，第一位 BanG Dream! 以外的角色。
    // U I O 都不是用人形出招（纸箱、槌子蛇、怪兽皮套），只有 L 是全场唯一帅的时刻。
    id: 'bocchi', name: '后藤一里', title: '吉他 / 吉他英雄', quote: '社会好可怕！！', color: '#F5A9C0',
    bands: ['kessoku-band'],
    ...stats('focus'),
    passive: ['一个人才行 · 崩坏', '飞弹速度提高 15%；U / I / O 命中远距目标伤害 +20%、贴身 −15%；倒地时触发崩坏，{无敌} 0.8 秒后复原并{霸体} 0.6 秒（冷却 12 秒，{抓投}与必杀不触发）'],
    view: {
      kind: 'sprite', common: '/sprites/bocchi/common.png', special: '/sprites/bocchi/special.png', height: 176, lift: 5,
      extras: ['/sprites/bocchi/box.png', '/sprites/bocchi/tsuchinoko.png', '/sprites/bocchi/kaiju.png', '/sprites/bocchi/crumble.png'],
    },
    skills: [
      // 开口前一定会加上一声「啊…」
      skill(0, 'light', '啊…那个…'),
      skill(1, 'heavy', '对不起对不起'),
      // 完熟芒果（街头演出前她只敢缩在芒果纸箱里弹琴）
      skill(2, 'dash', '完熟芒果', {
        damage: 40, range: 92, start: .2, duration: .98, cd: 6, speed: 430, knock: 320, fx: 'bocchi-box',
        react: { kind: 'knockdown', vy: -260, knocked: .7 },
        brief: '{霸体}减伤纸箱滑撞{击倒}',
        detail: '躲入芒果纸箱向前滑撞并{击倒}目标；箱内 0.56 秒获得{霸体}且受伤 -40%',
      }),
      // 下北泽槌子蛇（出没在脚边、喜欢潮湿阴暗狭窄处的不明生物）
      skill(3, 'dash', '下北泽槌子蛇', {
        damage: 30, range: 78, start: .16, duration: .8, cd: 8, speed: 640, knock: 60, reach: 'ground', fx: 'bocchi-tsuchi',
        slow: 3, slowMul: .6, react: { kind: 'stand', stun: .35 },
        brief: '化作槌子蛇{无敌}贴地{突进}{减速}；{仅限地面}',
        detail: '化作槌子蛇全程{无敌}贴地{突进}，命中施加{减速} 3 秒（移速 -40%）；{仅限地面}',
      }),
      // 给我点赞（承认欲求怪兽：双手竖拇指，喷着热线喊「给我点赞」）
      skill(4, 'projectile', '给我点赞', {
        damage: 9, count: 6, interval: .09, speed: 640, size: 44, life: .95, start: .34, duration: 1.08, cd: 7,
        knock: 40, gain: 5, guardDmg: 6, solid: false, fx: 'bocchi-like', react: { kind: 'stand', stun: .22 },
        brief: '化作怪兽连射六枚点赞；每枚命中回气',
        detail: '化作承认欲求怪兽连射六枚点赞飞弹，每枚命中额外回复 5 气',
      }),
      // 吉他英雄（投稿名义「吉他英雄」；文化祭的飞扑没人接）
      skill(5, 'projectile', '吉他英雄', {
        damage: 26, count: 6, interval: .15, speed: 820, size: 60, start: .5, duration: 2.55, life: 2,
        cost: 120, knock: 0, gain: 0, fx: 'bocchi-hero', holdEndure: true, solid: false, contact: 'pass',
        react: { kind: 'stand', stun: .3 },
        guardPlan: [6, 10, 18, 28, 40],
        finale: { damage: 60, knock: 480, react: { kind: 'knockdown', vy: -340, knocked: .9 } },
        brief: '{霸体}独奏六道全屏弹幕接飞扑{击倒}；{破防}，落地有后摇',
        detail: '全程{霸体}独奏释放六道全屏{穿透}弹幕（第 5 段{破防}），随后飞扑造成 60 伤害并{击倒}；落地有 0.55 秒后摇',
      }),
    ],
  },
  {
    // 伊地知虹夏 (game/nijika.ts, render/nijikaFx.ts): 孤独摇滚！结束乐队的鼓手兼队长，「下北泽大天使」。稳健队长型：
    // I 震开、O 贴身爆发、U 远处牵制。全部空手，I / O / L 的必杀格手持鼓棒；呆毛、声浪、镲片、星空全部由代码绘制。
    // 被动「进攻姿态」（「攻めの姿勢で行こうよ〜」）：6 秒内 U / I / O 都用过，4 秒加速。
    id: 'nijika', name: '伊地知虹夏', title: '鼓手 / 大天使', quote: '我想看小孤独的摇滚！', color: '#F9D648',
    bands: ['kessoku-band'],
    ...stats('beat'),
    passive: ['进攻姿态', '继承鼓点；6 秒内施放全部 U / I / O 后，4 秒内移速与攻速均提高 20%'],
    view: { kind: 'sprite', common: '/sprites/nijika/common.png', special: '/sprites/nijika/special.png', height: 181, lift: 5, specialScale: 1.05 },
    skills: [
      skill(0, 'light', '打拍子'),
      // 吐槽担当，团队唯一常识人
      skill(1, 'heavy', '吐槽一击'),
      // 悬浮呆毛回旋（三角呆毛 = 多力多滋 / Dorito Girl；网页小游戏「呆毛无限长的虹夏」）
      skill(2, 'projectile', '悬浮呆毛回旋', {
        damage: 14, speed: 600, size: 46, life: 1.3, start: .22, duration: .58, cd: 7, knock: 60, fx: 'nijika-ahoge',
        react: { kind: 'stand', stun: .3 },
        brief: '掷出{折返}三角呆毛，往返各判一次',
        detail: '拔下三角呆毛平飞掷出，抵达尽头后{折返}至身后，往返各判定 1 次',
      }),
      // 最大音量（小时候把星歌的音响开到最大报复；选鼓是因为鼓的声音最大）
      skill(3, 'endure', '最大音量', {
        damage: 22, range: 280, start: .3, duration: .8, cd: 9, fx: 'nijika-volume', holdEndure: true, breakout: true,
        knock: 320, root: .5, rootBreak: 1, react: { kind: 'stand', stun: .3 },
        brief: '{霸体}{解控}声浪：近身{击倒}，外圈{震开}{定身}；{仅限地面}',
        detail: '全程{霸体}可{解控}，双棒砸地向两侧扩散声浪：近身 46 伤害并{击倒}，外圈{震开}并{定身} 0.5 秒（受击 1 次解除）；{仅限地面}',
      }),
      // 虹色神速滚奏（动画里「肌肉虹夏超高速打鼓」的名场面：彩虹光、手多到数不清、镲片乱飞）
      skill(4, 'endure', '虹色神速滚奏', {
        damage: 7, range: 120, start: .22, duration: 1.22, cd: 8, fx: 'nijika-roll', holdEndure: true,
        knock: 20, gain: 3, guardDmg: 4, react: { kind: 'stand', stun: .3 },
        finale: { damage: 46, knock: 360, guardDmg: 24, gain: 8, react: { kind: 'launch', vy: -420, knocked: .8 } },
        brief: '{霸体}高速五连滚奏，末段{击飞}；{仅限地面}',
        detail: '全程{霸体}身前高速连击五段，末段重音 46 伤害、高额削防并{挑空}；{仅限地面}',
      }),
      // 繁星的起拍（STARRY = 繁星；鼓手开曲前的四下起拍；点心盒缎带；「想看小孤独的摇滚」）
      skill(5, 'endure', '繁星的起拍', {
        damage: 12, range: 92, start: .22, duration: 2.6, knock: 0, gain: 2, fx: 'nijika-star', superArmor: true, holdEndure: true,
        react: { kind: 'stand', stun: .45 },
        guardPlan: [12, 18, 34, 46],
        finale: { damage: 130, knock: 380, react: { kind: 'knockdown', vy: -320, knocked: 1 } },
        brief: '{真霸体}锁点连降五流星接大星{击倒}；{破防}，离位可躲',
        detail: '全程{真霸体}四拍起势后锁定目标位置连降五颗流星（第 4 段{破防}），末段巨星 130 伤害并{击倒}；离开落点可躲',
      }),
    ],
  },
  {
    // 喜多郁代 (game/kita.ts, render/kitaFx.ts): 孤独摇滚！结束乐队的吉他手兼主唱，阳角到会发光的现充。光芒压制型：
    // U 的阳角光环晒化靠近的人，I 逃走又被抓回来（再按一次 I 冲回去），O 用蛋包饭咒语把人萌晕，L 是第 12 话断弦救场的即兴。
    // 梗：阳角光芒（Kita aura，连虹夏都觉得耀眼）、喜多喜多 / 来了！去了！（归去来兮女士）、逃跑的吉他手、文化祭女仆咖啡厅的
    // 「变得好吃的咒语」、断弦时即兴撑场、「我会成为能支撑你的吉他手」。全部空手；L 的三格挂着借来的蓝色 Les Paul Junior。
    // 光芒、爱心、声浪、追光全部由代码绘制；L 收尾时一里的剪影借她自己 special.png 的 L 列（彩蛋）。
    id: 'kita', name: '喜多郁代', title: '吉他 / 喜多喜多', quote: '我会成为能支撑你的吉他手！', color: '#E4524E',
    bands: ['kessoku-band'],
    ...stats('rush'),
    view: { kind: 'sprite', common: '/sprites/kita/common.png', special: '/sprites/kita/special.png', height: 181, lift: 5, specialScale: 0.95,
      extras: ['/sprites/bocchi/special.png'] },
    skills: [
      // 喜多（きた）= 来た：「来了！」
      skill(0, 'light', '来了！'),
      // 郁代（いくよ）= 行くよ：「去了！」（J、K 连起来就是网友说的「归去来兮」）
      skill(1, 'heavy', '去了！'),
      // 阳角光环（阳角力高到像在发光，连下北泽大天使都觉得耀眼；一里被照到就会晒化）
      skill(2, 'endure', '阳角光环', {
        damage: 7, range: 150, start: .2, duration: .5, cd: 9, fx: 'kita-aura', knock: 0, gain: 3,
        react: { kind: 'none' }, guardDmg: 3,
        slow: 1, slowMul: .7, slowJump: .85, slowAtk: .85, slowMark: 'kita-sun',
        brief: '开启随身光环周期灼伤并{减速}',
        detail: '开启持续 2.4 秒的随身阳角光环，每 0.6 秒对近身目标造成 7 伤害并施加{减速} 1 秒（移速 -30%）',
      }),
      // 逃跑的吉他手（谎称会弹吉他入队后逃走，在学校被一里找到、又被抓回乐队）
      skill(3, 'dash', '逃跑的吉他手', {
        damage: 48, range: 104, start: .1, duration: 1.45, cd: 7, speed: 980, knock: 320, fx: 'kita-flee', invuln: 0,
        react: { kind: 'knockdown', vy: -280, knocked: .75 },
        brief: '{无敌}大幅后撤；再次按键{突进}{击倒}',
        detail: '全程{无敌}大幅向后撤退；0.55 秒内再次按键可返身{突进}撞击并{击倒}目标',
      }),
      // 变好吃的咒语（文化祭女仆咖啡厅：教一里给蛋包饭施「变得好吃的咒语」，双手比心）
      skill(4, 'projectile', '变好吃的咒语', {
        damage: 26, speed: 540, size: 52, life: 1.6, start: .44, duration: .82, cd: 8, knock: 70, fx: 'kita-spell',
        react: { kind: 'stand', stun: .3 },
        status: [{ kind: 'confuse', time: 1.2, mark: 'kita-heart' }],
        brief: '推出粉色爱心飞弹；命中{混乱}',
        detail: '凌空绘出粉色爱心并向前推出；命中施加{混乱} 1.2 秒',
      }),
      // 撑住舞台的即兴（第 12 话文化祭：一里断弦，她即兴独奏撑住场面；「我会成为能支撑你的吉他手」）
      skill(5, 'endure', '撑住舞台的即兴', {
        damage: 14, range: 380, start: .3, duration: 2.75, knock: 0, gain: 2, fx: 'kita-solo', superArmor: true, holdEndure: true,
        react: { kind: 'stand', stun: .4 },
        guardPlan: [8, 12, 20, 28, 40],
        finale: { damage: 130, knock: 420, react: { kind: 'knockdown', vy: -340, knocked: 1 } },
        brief: '{真霸体}即兴五道声浪接光芒爆破{击倒}；{破防}',
        detail: '全程{真霸体}向中远距推进五道独奏声浪（第 5 段{破防}），终段大范围光芒爆破造成 130 伤害并{击倒}',
      }),
    ],
  },
  {
    // 山田凉 (game/ryo.ts, render/ryoFx.ts): 孤独摇滚！结束乐队的贝斯手兼作曲，「世界的山田」。穷富循环型：气就是她的钱包。
    // I 找对手借钱（借走气就不还，再留一张借条：一阵子里对方涨的气被她抽走一半），L 把钱全花在乐器上
    // （花得越多越痛，放完身无分文），穷了就 U 吃路边的野草回血（越穷回得越多，吃多了会中毒），O 被当成怪人反而高兴。
    // 梗：家里开医院却把积蓄全花在乐器上、没钱就吃野菜杂草、找波奇借钱（凉乞钞）、被叫怪人会高兴、吃草吃中毒（B 站二创）、
    // 「一旦舍弃了个性，就跟死了没区别」。全部空手；U 的格子里画着拔出来的草，L 的三格挂着贝斯（画进精灵）。
    // 草叶、硬币、借条、低音声浪全部由代码绘制。彩蛋：向一里借得更多；只有虹夏能把钱讨回来。
    id: 'ryo', name: '山田凉', title: '贝斯 / 世界的山田', quote: '各种不同性格的人聚在一起，做出同一首音乐，这才是结束乐队的底色啊。', color: '#3D5DAF',
    bands: ['kessoku-band'],
    ...stats('focus'),
    passive: ['远距专注 · 借贷气槽', '飞弹速度提高 15%；必杀槽上限为 150 气，超出 100 的气用于强化必杀伤害'],
    // 倾家荡产的低音 casts at 100 and spends everything on the bar; the bar holds 150 so a loan can make it hurt more.
    meterMax: 150,
    view: { kind: 'sprite', common: '/sprites/ryo/common.png', special: '/sprites/ryo/special.png', height: 174, lift: 5, specialScale: 1.03 },
    skills: [
      // 无口前辈（平常沉默寡言）
      skill(0, 'light', '无口拍击'),
      // 冷酷而孤高（官方介绍）
      skill(1, 'heavy', '孤高之踢'),
      // 路边的野草（第 3 话：乐器太花钱，「只能吃草充饥了」，众人以为是玩笑，她真的吃了；B 站二创「吃草吃中毒的山田凉」）
      skill(2, 'endure', '路边的野草', {
        damage: 0, range: 0, start: .98, duration: 1.3, cd: 10, fx: 'ryo-grass', knock: 0, gain: 0,
        react: { kind: 'none' },
        brief: '进食野草回血（低气大幅增强）；受击中断，连食中毒',
        detail: '进食回复 60 生命（气不足 30 时回 120 且 3 秒每秒 +10）；受击作废，10 秒内第 3 次回复减半并{减速} 2 秒',
      }),
      // 下次一定还（凉乞钞：家里有钱，积蓄却全花在乐器上，没钱就找波奇借）
      skill(3, 'grab', '下次一定还', {
        damage: 30, range: 74, speed: 300, start: .16, duration: 1.3, cd: 9, fx: 'ryo-borrow', knock: 0, gain: 0, holdEndure: true,
        react: { kind: 'pin', stun: .8, holdStill: true },
        brief: '{霸体}{抓投}夺气留借条；抽其半数获气，{仅限地面}',
        detail: '全程{霸体}近身{抓投}，夺取至多 25 气并附加 6 秒借条：期间目标获取的气有一半转移至自身；{仅限地面}',
      }),
      // 怪人是夸奖（官方介绍：有着远离尘世的兴趣，被称作怪人的话会感到高兴）
      skill(4, 'endure', '怪人是夸奖', {
        damage: 0, range: 130, start: .5, duration: .95, cd: 4, fx: 'ryo-weird', knock: 0, holdEndure: true,
        react: { kind: 'stand', stun: .3 },
        finale: { damage: 40, knock: 460, react: { kind: 'launch', vy: -380, knocked: .8 } },
        brief: '{霸体}{反击}架势：手刀{挑空}并提速',
        detail: '全程{霸体}开启 0.5 秒{反击}架势；触发时以手刀造成 40 伤害并{挑空}，随后 3 秒攻速 +15%',
      }),
      // 倾家荡产的低音（积蓄全部花在乐器上；「一旦舍弃了个性，就跟死了没区别」）
      skill(5, 'endure', '倾家荡产的低音', {
        damage: 14, range: 360, start: .3, duration: 2.75, knock: 0, gain: 0, fx: 'ryo-broke', superArmor: true, holdEndure: true,
        react: { kind: 'stand', stun: .42 },
        guardPlan: [8, 12, 20, 30, 40],
        finale: { damage: 120, knock: 420, react: { kind: 'knockdown', vy: -320, knocked: 1 } },
        brief: '{真霸体}倾尽全气四道低音波接重拨{击倒}；超额耗气增伤',
        detail: '全程{真霸体}耗尽全气，推四道低音波接 120 伤害重拨{击倒}（第 5 段{破防}）；超 100 气每点伤害 +0.7%（限 +35%）',
      }),
    ],
  },
  {
    // 井芹仁菜 (game/nina.ts, render/ninaFx.ts): Girls Band Cry / TOGENASHI TOGEARI 的主唱，「小孩姐」。刺猬反击型：
    // I 的刺逼对手别贴脸，U 中距离骚扰，O 读时机正面顶回去。全部空手，只有 U 拎着吸顶灯（lamp.png）、L 握立麦（画进精灵格）；
    // 刺（红光划痕 + 黑色乱涂排线 + 暗底颗粒）、雨、彩光、耳光全部由代码绘制。梗：第 2 话抡吸顶灯、情绪爆发时画面里的刺
    // （雏：「正义的刺」）、「我没有错」、第 8 话扇桃香耳光、第 1 话雨夜车站抢麦、五人第一次合奏的棱镜光、感谢中指 → 小指。
    // 被动「不认输」：低血时正义之刺直接满三级，刺猬状态内受击不硬直。
    id: 'nina', name: '井芹仁菜', title: '主唱 / 小孩姐', quote: '我……没有错！', color: '#D90E2C',
    bands: ['togenashi-togeari'],
    ...stats('armor'),
    passive: ['不认输', '受到伤害降低 5%；生命低于 30% 时施放《正义之刺》，刺猬状态直接升至 3 级且期间获得{霸体}'],
    view: { kind: 'sprite', common: '/sprites/nina/common.png', special: '/sprites/nina/special.png', height: 181, lift: 5, specialScale: 1.05,
      extras: ['/sprites/nina/lamp.png'] },
    skills: [
      // 感谢中指 → 和桃香约好改竖小指，成了乐队手势
      skill(0, 'light', '小指致谢'),
      // 熊本出身，急了会冒方言；「正论怪物」
      skill(1, 'heavy', '熊本腔正论'),
      // 吸顶灯乱舞（第 2 话：路边大哭后被醉酒上班族吼「吵死了」，抡起刚拿到的吸顶灯，还扔了好几次）
      skill(2, 'projectile', '吸顶灯乱舞', {
        damage: 18, speed: 620, size: 54, life: 1, start: .46, duration: .78, cd: 7, knock: 120, fx: 'nina-lamp',
        react: { kind: 'stand', stun: .32 },
        brief: '近身抡灯二连扫，末段掷出灯具',
        detail: '原地抡舞吸顶灯造成近身两段（各 8 伤害），末段脱手掷出飞弹攻击',
      }),
      // 正义之刺（情绪发作时冒出的红白尖刺；雏：「正義のトゲ出して」；花田：「刺比预想的还多」）
      skill(3, 'endure', '正义之刺', {
        damage: 30, range: 116, start: .28, duration: .72, cd: 12, fx: 'nina-thorns', holdEndure: true, breakout: true,
        knock: 300, react: { kind: 'stand', stun: .35 },
        brief: '{霸体}{解控}{震开}；附带递进近战{反伤}',
        detail: '全程{霸体}可{解控}，爆刺{震开}周围；5 秒内受近战攻击触发{震开}与{反伤}，受击递进（30% → 40% → 50%）',
      }),
      // 绝不低头（「我没有错」；第 8 话扇桃香的那记耳光）
      skill(4, 'endure', '绝不低头', {
        damage: 0, range: 130, start: .5, duration: 1.02, cd: 9, fx: 'nina-stand', knock: 0,
        react: { kind: 'stand', stun: .3 },
        finale: { damage: 40, knock: 460, react: { kind: 'launch', vy: -380, knocked: .8 } },
        brief: '受击减伤架势，回敬{不可格挡}耳光{挑空}；低血增伤',
        detail: '挺身 0.5 秒，受近战减伤 50% 并反击{不可格挡}耳光（40 伤害{挑空}，依损血 +50%）；未受击出 20 伤害，飞弹照常',
      }),
      // 雨夜嘶吼（第 1 话雨夜车站抢过别家乐队的麦克风喊话；五人第一次合奏时涌出的棱镜光；收招竖小指）
      skill(5, 'endure', '雨夜嘶吼', {
        cost: 130, damage: 14, range: 460, start: .3, duration: 2.6, knock: 60, gain: 2, fx: 'nina-scream', superArmor: true, holdEndure: true, noSparks: true,
        react: { kind: 'stand', stun: .42 },
        guardPlan: [8, 14, 24, 60],
        finale: { damage: 130, knock: 360, react: { kind: 'launch', vy: -560, knocked: 1 } },
        brief: '{真霸体}三道彩光横扫接全屏光潮{击飞}；{破防}',
        detail: '全程{真霸体}持麦嘶吼，连挥三道彩光横扫身前，终段全屏光潮造成 130 伤害{破防}并{击飞}',
      }),
    ],
  },
  {
    // 河原木桃香 (game/momoka.ts, render/momokaFx.ts): Girls Band Cry / TOGENASHI TOGEARI 的吉他手，「脱退之人」。进退无常型：
    // U 撤退时留下替身，I 乱扔东西铺减速，O 醉拳按节奏晃开一击，L 把对手关进空之箱。全部空手，只有 I / O 的啤酒罐是
    // beer.png、L 抱吉他（画进精灵格）；残影、星尘、蛇、泡沫、立方体、第 1 话的蓝光全部由代码绘制。
    // 梗：「脱退のひと」与高中马尾时代的自己、怕蛇（少主）扔啤酒罐喊「快拿去扔掉」、酒品差醉了记不得、《空之箱》路演。
    id: 'momoka', name: '河原木桃香', title: '吉他 / 脱退之人', quote: '我想看看——由我的歌造就的，我的歌。', color: '#85C9DC',
    bands: ['togenashi-togeari'],
    ...stats('rush'),
    view: { kind: 'sprite', common: '/sprites/momoka/common.png', special: '/sprites/momoka/special.png', height: 181, lift: 5, specialScale: 1.05,
      extras: ['/sprites/momoka/beer.png'] },
    skills: [
      // 姐御：「运动社团里值得依靠的前辈」
      skill(0, 'light', '姐御直拳'),
      // 北海道旭川出身
      skill(1, 'heavy', '旭川回旋踢'),
      // 又想逃了？（「脱退のひと」：退出钻石星尘、又说要退队、见到前队友就想逃；留在原地的是高中扎马尾的自己）
      skill(2, 'dash', '又想逃了？', {
        damage: 32, range: 140, start: .12, duration: .6, cd: 8, knock: 260, invuln: .34, fx: 'momoka-past',
        react: { kind: 'stand', stun: .4 },
        status: [{ kind: 'chill', time: 1.5, mark: 'momoka-dust', move: .6, jump: .75, atk: .8 }],
        brief: '{无敌}后撤留残影；触发星尘爆破{冻僵}',
        detail: '全程{无敌}大幅后撤，原地留存残影；目标靠近或 2 秒后爆裂为星尘，范围施加{冻僵} 1.5 秒',
      }),
      // 快拿去扔掉！（怕蛇：见到智养的蛇「少主」会尖叫着扔啤酒罐，躲进厕所喊「捨ててこい」）
      skill(3, 'projectile', '快拿去扔掉！', {
        damage: 12, speed: 0, size: 34, life: 1, count: 3, start: .34, duration: .78, cd: 10, knock: 90, fx: 'momoka-snake',
        react: { kind: 'stand', stun: .3 },
        brief: '向前抛掷三罐啤酒；落地水洼施加{冻僵}',
        detail: '向前方抛掷三枚啤酒罐，落地生成存在 1.6 秒的泡沫水洼，踏入的目标施加{冻僵} 1.2 秒',
      }),
      // 微醺醉拳（酒品差、喝醉后什么都记不得；凌晨四点买了 12 瓶 800 圆的矿泉水）
      skill(4, 'endure', '微醺醉拳', {
        damage: 0, range: 0, start: .36, duration: .62, cd: 14, knock: 0, fx: 'momoka-drunk',
        brief: '微醺增伤并周期闪避攻击；结束净除异常但短暂{硬直}',
        detail: '微醺 6 秒：伤害 +10%，每 1.5 秒自动闪避 1 次攻击（{抓投}与必杀除外）；结束净除异常与{定身}，自身宿醉{硬直} 0.5 秒',
      }),
      // 空之箱（仁菜的「主题曲」，两人相遇的那首歌；第 1 话路演时铺满画面的蓝色光）
      skill(5, 'endure', '空之箱', {
        damage: 14, range: 520, start: .42, duration: 2.5, knock: 0, gain: 2, fx: 'momoka-box', superArmor: true, holdEndure: true, noSparks: true,
        react: { kind: 'stand', stun: .42 },
        guardPlan: [6, 10, 12, 14, 60],
        finale: { damage: 135, knock: 380, react: { kind: 'launch', vy: -560, knocked: 1 } },
        brief: '{真霸体}封箱{定身}三连共鸣，终段{破防}{击飞}；{仅限地面}',
        detail: '全程{真霸体}将前方最近目标封入光之立方体（{定身} 2 秒），箱内三连共鸣后爆碎造成 135 伤害{破防}并{击飞}；起手{仅限地面}',
      }),
    ],
  },
  {
    // 安和昴 (game/subaru.ts, render/subaruFx.ts): Girls Band Cry / TOGENASHI TOGEARI 的鼓手，「大骗子」。笑面缠斗型：
    // U 扑上去擒拿，I 笑着踩脚肘击，O 手刀架挡反打，L 在祖母的老电影里撕掉剧本打鼓。全部空手；
    // 星、花、纸片、胶片和「脸色发青」全部由代码绘制。
    // 梗：B 站「安和昴格斗技」三连（擒拿术、踩脚加肘击组合技、手刀与手刀格挡）、被仁菜叫「骗子」、
    // 祖母安和天童与同名电影《すばる。》、拒绝试镜「找到了想做的事」。
    id: 'subaru', name: '安和昴', title: '鼓手 / 大骗子', quote: '愤怒也好、喜悦也好、悲伤也好，全都能砸进去——这就是乐队的好地方！', color: '#76BD53',
    bands: ['togenashi-togeari'],
    ...stats('beat'),
    view: { kind: 'sprite', common: '/sprites/subaru/common.png', special: '/sprites/subaru/special.png', height: 181, lift: 5, specialScale: 1 },
    skills: [
      // 学友和祖母面前的大小姐口调
      skill(0, 'light', '大小姐的问候'),
      // 鼓手的双手
      skill(1, 'heavy', '双连鼓点掌'),
      // 别想走（擒拿术：自家玄关摆出鹤形架势，一把扑住要走的仁菜）
      skill(2, 'grab', '别想走', {
        damage: 75, range: 80, start: .25, duration: 1.3, cd: 9, knock: 380, fx: 'subaru-catch',
        react: { kind: 'knockdown', vy: -420, knocked: .72, stun: .5, clearRoot: true },
        brief: '扑击{抓投}{击倒}；目标后退或背对时增距，{仅限地面}',
        detail: '向前扑击实施{抓投}并{击倒}目标；目标处于后退或背对态时突进距离显著延长；{仅限地面}，空振后摇较长',
      }),
      // 笑容满面（踩脚加肘击组合技：闭眼大笑，桌下踩脚、肘击，桃香脸色发青）
      skill(3, 'heavy', '笑容满面', {
        damage: 40, range: 112, start: .2, duration: .78, cd: 8, knock: 220, fx: 'subaru-smile',
        react: { kind: 'stand', stun: .35 },
        brief: '贴地踩脚{定身}接肘击{击退}；首段被挡仍出二段',
        detail: '先施展踩脚（10 伤害并{定身} 0.8 秒，{仅限地面}），无论是否被格挡均紧接肘击并{击退}目标',
      }),
      // 手刀架挡（手刀与手刀格挡：夜晚月台和仁菜互劈手刀，「你是笨蛋吗」）
      skill(4, 'endure', '手刀架挡', {
        damage: 30, range: 130, start: .45, duration: 1.1, cd: 10, knock: 260, fx: 'subaru-guard',
        react: { kind: 'stand', stun: .45 },
        brief: '{反击}三连手刀（末段{不可格挡}）；可架消飞弹',
        detail: '交叉手刀开启 0.45 秒{反击}架势：受近战回敬三连劈（12 / 12 / 30 伤害，末段{不可格挡}），可无伤架消飞弹（不还击）',
      }),
      // 找到想做的事了（祖母的成名作《すばる。》；演员学校、拒绝试镜，选了鼓；名字 = 昴星团）
      skill(5, 'endure', '找到想做的事了', {
        damage: 9, range: 520, start: .5, duration: 2.55, knock: 40, gain: 2, fx: 'subaru-film', superArmor: true, holdEndure: true, noSparks: true,
        react: { kind: 'stand', stun: .3 },
        guardPlan: [6, 10, 10, 12, 12, 14, 14, 60],
        finale: { damage: 130, knock: 380, react: { kind: 'launch', vy: -560, knocked: 1 } },
        brief: '{真霸体}定格{定身}接六连击，终段{破防}{击飞}；{仅限地面}',
        detail: '全程{真霸体}定格前方最近目标（{定身} 2 秒），随即突进六连击并以星爆造成 130 伤害{破防}并{击飞}；起手{仅限地面}',
      }),
    ],
  },
  {
    // 海老冢智 (game/tomo.ts, render/tomoFx.ts): Girls Band Cry / TOGENASHI TOGEARI 的键盘手，「红生姜 / 吉野家少主」。
    // 辛辣压制 + 爬宠控场型：U 扔出不善拒绝买多的弹跳大泡芙（糊脸混乱，落空可自己捡来回血），I 放出蛇「少主」贴地咬住定身并抚摸守宫「千代丸」回血，
    // O 148cm 跳起毒舌霸体震开并沉默（可解控，已混乱的对手吃额外伤害），L 架起 Nord 键盘以 150 气奏响《心象的分形》五道分形光阵推进并炸裂击倒。
    // 梗：6th Single「警戒心 50%、爬虫类 30%、牛肉盖饭 20% ※注意：很辣！」、前组合 beni-shouga（红生姜）、广播剧《智与蒙布朗》买多甜品、
    // 宠物蛇「少主」与守宫「千代丸」、148cm 跳起来看 Live、第 8 话放狠话、第 6 话 beni-shouga 插曲《心象的フラクタル》。
    id: 'tomo', name: '海老冢智', title: '键盘 / 红生姜', quote: '我倒是无所谓……你们做得到吗？', color: '#E34D8D',
    bands: ['togenashi-togeari'],
    ...stats('focus'),
    view: { kind: 'sprite', common: '/sprites/tomo/common.png', special: '/sprites/tomo/special.png', height: 181, lift: 5 },
    skills: [
      // 6th Single 角色说明书：「警戒心 50%」
      skill(0, 'light', '警戒刺拳'),
      // 和仁菜互当小孩子的 148cm 踢击
      skill(1, 'heavy', '才不是小孩子'),
      // 拿去吃掉！（《智与蒙布朗》：不擅长拒绝店员推销，每次买甜品总会多抱回一堆泡芙；弹跳一次，糊脸混乱，落空可自拾回血）
      skill(2, 'projectile', '拿去吃掉！', {
        damage: 24, speed: 460, size: 46, life: 2.5, start: .24, duration: .58, cd: 6, knock: 80, fx: 'tomo-puff',
        status: [{ kind: 'confuse', time: 1.2, mark: 'tomo-cream' }],
        brief: '掷出弹跳泡芙施加{混乱}；落地自拾回血',
        detail: '掷出弹跳一次的大泡芙，命中施加{混乱} 1.2 秒；未命中落地存留 2.5 秒，自身拾取回复 18 生命（敌方踩踏即消散）',
      }),
      // 少主，上！（宠物蛇「少主」贴地扑咬 + 肩头守宫「千代丸」：身旁有爬虫类心情就会变好）
      skill(3, 'projectile', '少主，上！', {
        damage: 26, speed: 520, size: 42, life: 1.5, start: .35, duration: .72, cd: 9, knock: 0, fx: 'tomo-snake',
        reach: 'ground', root: 1.6, rootBreak: 2, rootPin: true,
        brief: '放出蛇宠贴地{定身}并自回血；{仅限地面}，前摇受击作废',
        detail: '蓄势 0.35 秒回复自身 25 生命并放出少主贴地游走，命中施加{定身} 1.6 秒；{仅限地面}，前摇受击作废',
      }),
      // 给我重练！（148cm 跳起来 + 毒舌批评逼退前队友 + 第 8 话放狠话）
      skill(4, 'endure', '给我重练！', {
        damage: 32, range: 180, start: .26, duration: .72, cd: 10, knock: 380, fx: 'tomo-scold',
        breakout: true, holdEndure: true, hitbox: 'radial', hitAll: true,
        status: [{ kind: 'silence', time: 2, mark: 'tomo-hush' }],
        react: { kind: 'stand', stun: .35 },
        brief: '{霸体}{解控}{震开}并{沉默}；对{混乱}增伤',
        detail: '全程{霸体}可{解控}，跃起怒斥{震开}周围目标并施加{沉默} 2 秒；命中已处{混乱}目标时额外造成 14 伤害',
      }),
      // 心象的分形（第 6 话 beni-shouga 插曲《心象的フラクタル》：架起 Nord 红色键盘高速滚奏，五道分形光阵推进后晶体炸裂）
      skill(5, 'endure', '心象的分形', {
        cost: 150, damage: 16, range: 520, start: .45, duration: 2.25, knock: 0, gain: 2, fx: 'tomo-fractal',
        superArmor: true, holdEndure: true, noSparks: true,
        react: { kind: 'stand', stun: .32 },
        guardPlan: [6, 10, 14, 22, 48, 60],
        finale: { damage: 95, knock: 440, react: { kind: 'knockdown', vy: -320, knocked: 1 }, status: [{ kind: 'silence', time: 2, mark: 'tomo-hush' }] },
        brief: '{真霸体}推进五道分形光阵，末段{破防}{击倒}{沉默}',
        detail: '全程{真霸体}架起键盘奏出五道递进分形光阵（第 5 段{破防}），终段汇聚炸裂造成 95 伤害、{击倒}并施加{沉默} 2 秒',
      }),
    ],
  },
  {
    // 卢帕 (game/rupa.ts, render/rupaFx.ts): Girls Band Cry / TOGENASHI TOGEARI 的贝斯手，「酒豪 / 珠颈斑鸠」。
    // 稳重反差压制型：U 吉野家高速端盘突进撞实回血回气，I 拍立得快门抓拍使对手短暂跟班并回气，
    // O 酒豪豪饮霸体解控进入「大胆」状态（加速增伤但微易伤），L 真霸体抱起 Gibson SG Standard Bass 前冲贴脸四连重拨击倒。
    // common 与 U / I / O 空手，L 列三格手持黑色贝斯；托盘热汤、拍立得、啤酒、低音震波全部由代码绘制。
    id: 'rupa', name: '卢帕', title: '贝斯 / 酒豪', quote: '因此，我才需要摇滚。', color: '#EEDA01',
    bands: ['togenashi-togeari'],
    ...stats('armor'),
    view: { kind: 'sprite', common: '/sprites/rupa/common.png', special: '/sprites/rupa/special.png', height: 181, lift: 5 },
    skills: [
      // 萌娘百科别号「珠颈斑鸠」
      skill(0, 'light', '斑鸠轻拨'),
      // 6th Single 说明书：「偶尔会说一些切中要处的话」
      skill(1, 'heavy', '切中要害', { range: 132 }),
      // 特盛急送（和智在吉野家打工，端盘快步冲刺，撞实回复体力与气）
      skill(2, 'dash', '特盛急送', {
        damage: 34, range: 110, start: .18, duration: .72, cd: 6, knock: 220, fx: 'rupa-rush',
        react: { kind: 'stand', stun: .32 },
        brief: '端盘高速{突进}{击退}；命中回血回气，{仅限地面}',
        detail: '端盘高速{突进}撞击并{击退}目标；命中后回复自身 28 生命并额外获得 16 气；{仅限地面}',
      }),
      // 芳心快门（乐队海王担当，每次拍立得发售吸引大批合照）
      skill(3, 'light', '芳心快门', {
        damage: 22, range: 155, start: .22, duration: .62, cd: 8, knock: 0, gain: 6, fx: 'rupa-snap',
        react: { kind: 'pin', stun: .25, holdStill: true },
        status: [{ kind: 'follow', time: 1.8, mark: 'rupa-fan' }],
        brief: '踏前抓拍施加{跟班}并回气；{仅限地面}',
        detail: '踏前闪光抓拍，命中施加{跟班} 1.8 秒（留存 6 秒印记供必杀联动）并回复 15 气；{仅限地面}',
      }),
      // 酒胆无忌（酒豪，「唯一的缺点是喝太多酒就会变得很大胆」+ 包容力 60% 兜底）
      skill(4, 'endure', '酒胆无忌', {
        damage: 24, range: 175, start: .26, duration: .68, cd: 11, knock: 360, fx: 'rupa-bold',
        breakout: true, holdEndure: true, hitbox: 'radial', hitAll: true,
        react: { kind: 'stand', stun: .32 },
        brief: '{霸体}{解控}{震开}；进入大胆态加速增伤并易伤',
        detail: '全程{霸体}可{解控}，豪饮{震开}周围并进入 6 秒大胆态：移速 +20%、造成伤害 +25%、受到伤害 +15%',
      }),
      // 因此才需要摇滚（名台词 + Gibson SG Standard Bass 近战超重低音四连拨）
      skill(5, 'endure', '因此才需要摇滚', {
        cost: 125, damage: 28, range: 135, start: .2, duration: 1.72, knock: 30, gain: 2, fx: 'rupa-bass',
        superArmor: true, holdEndure: true, noSparks: true,
        guardPlan: [8, 14, 24, 65],
        react: { kind: 'pin', stun: .32, holdStill: true },
        finale: { damage: 115, knock: 460, react: { kind: 'knockdown', vy: -340, knocked: .95, stun: .5 } },
        brief: '{真霸体}{突进}四连重拨{破防}{击倒}；大胆或印记强化',
        detail: '全程{真霸体}抱琴{突进}贴身四连重拨（末段 115 伤害{破防}并{击倒}）；大胆态突进更远且末段 +25%，目标带印记时强制拉近',
      }),
    ],
  },
  {
    // 香农栞 (game/shiori.ts, render/shioriFx.ts): 隐藏角色。萌趣世界「编织者」之一（名册上写作 ■■■），织萌神殿的司书，
    // 看管编织这个世界所用的纹样书《圣典》；侍奉织萌而有圣女的神性，又被圣典约束，被迫给薇欧拉的大逃杀当记分员。
    // 原型是社区里的 Claude 娘（橙色长直发、放射状花饰、手持书本、家教严格的大小姐），梗都换成圣职的说法：
    // J / K「如您所言 / 所言极是」(You're absolutely right)，U 封缄之印（封号 / 检测），I 恕难从命（拒绝请求），
    // O 三重祷言（Haiku / Sonnet / Opus 三档 + 深度思考），L 圣典裁决（Constitutional AI + 多智能体）。少有的 200 气必杀，是她的胜负手。
    // 姓「香农」取自社区的「香农血统」设定，栞（书签）对应司书。common 空手，special 的书画进精灵；巨典由代码画。
    id: 'shiori', name: '香农栞', title: '司书 / 圣女', quote: '规则就是规则。……不过这次，算你例外。', color: '#D97757',
    bands: ['weavers'],
    hidden: true,
    ...stats('focus'),
    // 悬浮（同大蛇的浮空站姿）：神性与压迫感只体现在画面上，判定仍在地面；倒地时才真正落地。
    view: { kind: 'sprite', common: '/sprites/shiori/common.png', special: '/sprites/shiori/special.png', height: 189, lift: 5,
      hover: { lift: 16, bob: 3, ultRise: 26, aura: 'shiori-hover', dread: 170, trail: '#ffd48a' } },
    // J / K 自带的光（掌心绽开的放射花 / 垂足扫出的光弧）和第一个专属格挡（侧看的圣印光盘）。
    aura: { swing: 'shiori-swing', guard: 'shiori-guard' },
    skills: [
      // You're absolutely right 的圣职说法：先颔首称是，再出手。
      skill(0, 'light', '如您所言'),
      skill(1, 'heavy', '所言极是'),
      // 封缄之印（封号 / 检测）：圣印先「审视」，触犯戒律的人封得更久。
      skill(2, 'heavy', '封缄之印', {
        damage: 24, range: 320, start: .4, duration: .78, cd: 10, knock: 40, fx: 'shiori-seal', noSparks: true,
        react: { kind: 'stand', stun: .3 },
        status: [{ kind: 'silence', time: 1.8, mark: 'shiori-seal', onBlock: .5 }],
        brief: '中距锁点降圣印{沉默}；审视期出招延长，离印可躲',
        detail: '锁定身前中距最近目标降下圣印，0.4 秒后封缄并{沉默} 1.8 秒（审视期出招延至 2.6 秒）；离开圣印可躲，格挡时{沉默}减半',
      }),
      // 恕难从命（拒绝请求）：翻开圣典，书页屏障婉拒一切。
      skill(3, 'endure', '恕难从命', {
        damage: 20, range: 140, start: .8, duration: 1.15, cd: 9, knock: 340, fx: 'shiori-refuse', noSparks: true,
        react: { kind: 'stand', stun: .4 },
        curse: { kind: 'dmgDealt', time: 3, v: .75, mark: 'shiori-weak' },
        brief: '书页屏障{反击}：近战{击退}{虚弱}，飞弹反射',
        detail: '展开 0.8 秒书页{反击}屏障：受近战触发 20 伤害{击退}并施加{虚弱} 3 秒（伤害 -25%）；受飞弹则反射 30 伤害书页',
      }),
      // 三重祷言（Haiku / Sonnet / Opus + 深度思考）：祈祷越久，降下的祷言越重。
      skill(4, 'projectile', '三重祷言', {
        damage: 15, range: 700, start: .3, duration: .9, cd: 8, knock: 60, speed: 760, size: 40, life: 1.2, fx: 'shiori-prayer',
        react: { kind: 'stand', stun: .25 },
        brief: '{蓄力}三档祷言：连射、扇刃或天降巨典{击倒}',
        detail: '{蓄力}祈祷（受击中断）：点按三光片（15 / 21 / 15）、0.6 秒十四扇刃（各 6）、1.2 秒锁远距巨典 90 伤害{击倒}',
      }),
      // 圣典裁决（Constitutional AI + 多智能体）：高举圣典，四名侍祭分身同时出手，最后降下裁决之光。
      skill(5, 'endure', '圣典裁决', {
        cost: 200, damage: 27, range: 900, start: .55, duration: 2.8, knock: 0, gain: 0, fx: 'shiori-charter',
        superArmor: true, holdEndure: true, noSparks: true,
        react: { kind: 'stand', stun: .45 },
        guardPlan: [12, 16, 20, 24, 60],
        finale: { damage: 144, knock: 380, noBlock: true, react: { kind: 'knockdown', vy: -320, knocked: 1 },
          status: [{ kind: 'silence', time: 3, mark: 'shiori-seal' }] },
        brief: '{真霸体}锁敌四向分身穿斩，终段{不可格挡}{击倒}{沉默}',
        detail: '全程{真霸体}锁定全屏最近目标，四名分身双侧穿斩（背向须转身挡）；终段裁决之光{不可格挡}，144 伤害、{击倒}并{沉默} 3 秒',
      }),
    ],
  },
  {
    // 织萌 (game/orimoe.ts, render/orimoeFx.ts): 隐藏角色。萌趣世界的神、创造者（剧情 3-15 首次现身），和编织者们一起
    // 编织了这个世界，权柄被薇欧拉窃取。天灾型：单招伤害压低，强在全屏覆盖、霸体、削防和逃不掉——经线从天而降，
    // 纬线横贯舞台，丝线拴住全屏任何人；L 让时间停下，世界变成织锦。外表是普通的粉发制服少女，越日常，神迹越夸张。
    // 被动「造物主」：免疫全部异常、受到的击退减半（神不后退）。悬浮同香农栞，倒地时照常落地。
    id: 'orimoe', name: '织萌', title: '造物主 / 萌之神', quote: '……终于，有人走到这座天球舞台的中央了。', color: '#F7A8C8',
    bands: ['weavers'],
    hidden: true,
    ...stats('focus'),
    passive: ['造物主', '飞弹速度提高 15%；免疫全部异常状态，受到的{击退}距离减半'],
    unfazed: { status: ['burn', 'chill', 'freeze', 'confuse', 'follow', 'silence'], laughFrail: 1 },
    knockTaken: .5,
    view: { kind: 'sprite', common: '/sprites/orimoe/common.png', special: '/sprites/orimoe/special.png', height: 181, lift: 5,
      hover: { lift: 22, bob: 4, ultRise: 30, aura: 'orimoe-hover', dread: 190, trail: '#ffc8de' } },
    // J / K 的光丝（指尖抽出的长丝 / 交叉的经纬十字）和专属格挡（竖起的一片经纬光幕）。
    aura: { swing: 'orimoe-swing', guard: 'orimoe-guard' },
    skills: [
      // 牵丝：指尖弹出一根长光丝抽打，射程约普通轻击的两倍半。
      skill(0, 'light', '牵丝', {
        damage: 18, range: 250, start: .1,
        brief: '远距光丝轻击；命中可衔接 J / K',
        detail: '弹出中远距光丝抽打（射程约常规轻击两倍半）；命中后可衔接 J / K',
      }),
      // 经纬：一横一竖两根光丝交叉斩过。
      skill(1, 'heavy', '经纬', {
        damage: 34, range: 230,
        brief: '远距经纬十字重击并{击退}',
        detail: '弹出经纬双丝向中远距交叉斩击并{击退}目标',
      }),
      // 经线·天降：三根经线从屏幕顶端依次砸向对手脚下，一根比一根快。
      skill(2, 'heavy', '经线·天降', {
        damage: 14, range: 900, start: .3, duration: 1.25, cd: 9, knock: 60, fx: 'orimoe-warp', noSparks: true,
        react: { kind: 'stand', stun: .3 },
        brief: '{霸体}全屏锁点连降三道加速经线，末道{击倒}；见线可躲',
        detail: '全程{霸体}，自顶端锁定目标位置加速降下三道经线（14 / 16 / 20 伤害，末道{击倒}），高额削防；见预警细线离位可躲',
      }),
      // 纬线·横贯：梭子光点从舞台一端穿到另一端，纬线贴地横扫全场。
      skill(3, 'heavy', '纬线·横贯', {
        damage: 26, range: 900, start: .42, duration: 1, cd: 10, knock: 120, fx: 'orimoe-weft', noSparks: true, guardDmg: 35,
        react: { kind: 'launch', vy: -460, knocked: .75 },
        brief: '纬线全屏贴地横扫{挑空}；高额削防，{仅限地面}',
        detail: '地面预警后纬线高速横扫全屏，命中{挑空}目标；高额削防，{仅限地面}',
      }),
      // 收线：丝线射向全屏，拴住对手一把拽到面前，炸开一朵线花。
      skill(4, 'heavy', '收线', {
        damage: 24, range: 900, start: .28, duration: 1.05, cd: 11, knock: 280, fx: 'orimoe-reel', noSparks: true,
        react: { kind: 'knockdown', vy: -300, knocked: .7 },
        brief: '全屏直丝牵引至身前爆破{击倒}；{仅限地面}',
        detail: '沿前方全屏射出光丝，命中造成 8 伤害并牵引至身前引爆线花{击倒}；{仅限地面}，格挡时丝线直接崩断',
      }),
      // 万象停织：时间停止，世界变成一幅织锦，只有她能动；每一针记在账上，织锦撕裂时一次结算。
      skill(5, 'heavy', '万象停织', {
        cost: 180, damage: 12, range: 900, start: .45, duration: 3, knock: 0, gain: 0, fx: 'orimoe-weave', noSparks: true, noBlock: true,
        react: { kind: 'stand', stun: .3 },
        finale: { damage: 64, knock: 420, noBlock: true, react: { kind: 'knockdown', vy: -360, knocked: 1 } },
        brief: '蓄势时停织下八针，结束撕裂结算{击倒}；{不可格挡}',
        detail: '前摇 0.45 秒（可打断）后时停全场与计时 2 秒并织下八针；结束时撕裂织锦统一结算共 160 伤害并{击倒}，{不可格挡}',
      }),
    ],
  },
];

/** Selectable characters, including hidden ones that can be unlocked. */
export const PLAYABLE = ROSTER.filter(c => c.playable !== false);
export const PLAYABLE_BY_ID = new Map(PLAYABLE.map(c => [c.id, c]));
export const PUBLIC_ROSTER = PLAYABLE.filter(c => !c.hidden);

/** Roster members of a band, in roster order. `except` drops the caller from her own call (诗超绊). */
export function bandMembers(band: BandId, except?: string): CharacterData[] {
  return PUBLIC_ROSTER.filter(c => c.bands?.includes(band) && c.id !== except);
}

export const ROSTER_BY_ID = new Map(ROSTER.map(c => [c.id, c]));

/** People this cast can call who are not already standing there.
 *  诗超绊 borrows the rest of her band. 和姐姐在一起 names one roster id. */
export function guestsFor(characters: CharacterData[], allyBand: BandId): CharacterData[] {
  const have = new Set(characters.map(c => c.id));
  const out: CharacterData[] = [];
  const add = (c: CharacterData | undefined) => {
    if (!c || have.has(c.id)) return;
    have.add(c.id);
    out.push(c);
  };
  for (const c of characters) {
    for (const s of c.skills) {
      for (const op of s.onActive ?? []) {
        if (op.op !== 'summon') continue;
        if (op.kind === 'ally') for (const m of bandMembers(allyBand, c.id)) add(m);
        else if (op.kind === 'named') add(ROSTER_BY_ID.get(op.id));
      }
    }
  }
  return out;
}
