/* 卡牌模式 · 听众来信（8 个事件）、100% 频段过载三选一突变、空白频段奇遇。
   视觉约束：纯场景/电台排版，不塞 AI 人物立绘；选项清晰写出具体后果。 */
import { type CardDef, plusCard } from './convert.ts';
import { genericCard, RARE_GENERIC_IDS, statusCard } from './generic.ts';
import { shuffle } from './battle.ts';
import { RELIC_BY_ID, type RelicId, rollRelicChoices } from './relics.ts';
import { addNoise, assistCardsOf, grantRelic, healRun, type Run, upgradeRandomCards } from './run.ts';

export interface EventResult {
  summary: string;
  triggerOverload: boolean;
  gainedRelic?: RelicId;
  gainedCards?: CardDef[];
}

export interface EventChoice {
  label: string;
  effectText: string;
  tone?: 'safe' | 'risk' | 'danger';
  disabled?(run: Run): boolean;
  apply(run: Run, rng: () => number): EventResult;
}

export interface RadioEvent {
  id: string;
  tag: string;
  title: string;
  body: string;
  bg?: string;
  tone?: 'letter' | 'hidden' | 'overload';
  choices: EventChoice[];
}

export const LISTENER_EVENTS: RadioEvent[] = [
  {
    id: 'anon-tape',
    tag: 'LETTER · 01',
    title: '深夜点播的匿名磁带',
    body: '演播台门口放着一盒没有署名的旧卡带，标签纸上只写着「切到 B 面再放」。杂音指示灯在轻微跳动。',
    bg: '/cards/scenes/anonymous-tape.webp',
    tone: 'letter',
    choices: [
      {
        label: '强行转入 B 面播音',
        effectText: '获得 1 张随机稀有通用牌 · 杂讯 +20%',
        tone: 'risk',
        apply(run, rng) {
          const id = RARE_GENERIC_IDS[Math.floor(rng() * RARE_GENERIC_IDS.length)];
          const card = genericCard(id, false);
          run.deck.push(card);
          const ov = addNoise(run, 20);
          return { summary: `获得了稀有牌「${card.name}」，杂讯升至 ${run.noise}%。`, triggerOverload: ov, gainedCards: [card] };
        },
      },
      {
        label: '念出常规片头广告',
        effectText: '听众数 +50',
        tone: 'safe',
        apply(run) {
          run.listeners += 50;
          return { summary: '稳妥读完赞助词，新增 50 位深夜听众。', triggerOverload: false };
        },
      },
    ],
  },
  {
    id: 'broken-pedal',
    tag: 'LETTER · 02',
    title: '排练室遗落的故障效果器',
    body: '一台外壳焦黑的失真效果器还在滋滋作响，接上混音台或许能榨出惊人的音色，但也可能让频道彻底串台。',
    bg: '/stages/ring-cafe.png',
    tone: 'letter',
    choices: [
      {
        label: '直接串进主声道',
        effectText: '获得 1 个随机藏品 · 杂讯 +25%',
        tone: 'risk',
        apply(run, rng) {
          const [pick] = rollRelicChoices(run.relics, run.hero, run.deck, run.noise, 1, rng);
          const ov = addNoise(run, 25);
          if (pick) {
            grantRelic(run, pick.id);
            return { summary: `接入藏品「${pick.name}」，杂讯升至 ${run.noise}%。`, triggerOverload: ov, gainedRelic: pick.id };
          }
          run.listeners += 65;
          return { summary: '藏品池已空，转卖零件获得 65 听众数。', triggerOverload: ov };
        },
      },
      {
        label: '拆下备用电容休整',
        effectText: '回复 25% 最大体力',
        tone: 'safe',
        apply(run) {
          const { healed, maxHpGain } = healRun(run, Math.round(run.maxHp * 0.25));
          return {
            summary: maxHpGain ? `简单包扎与调休，回复 ${healed} 点体力并溢流 +${maxHpGain} 最大体力。` : `简单包扎与调休，回复了 ${healed} 点体力。`,
            triggerOverload: false,
          };
        },
      },
    ],
  },
  {
    id: 'rooftop-amp',
    tag: 'LETTER · 03',
    title: '天台天线强行增幅',
    body: '天台主发射器发出低沉啸叫。拉高功率可以让今晚的曲目传遍全城，或者趁现在把杂波滤波器拧紧。',
    bg: '/stages/asukayama.png',
    tone: 'letter',
    choices: [
      {
        label: '推满发射功率',
        effectText: '随机升级牌组中 2 张牌 · 杂讯 +25%',
        tone: 'risk',
        apply(run, rng) {
          const ups = upgradeRandomCards(run, 2, rng);
          const ov = addNoise(run, 25);
          return {
            summary: ups.length ? `升级了 ${ups.map(c => c.name).join('、')}，杂讯 ${run.noise}%。` : `无可升级的牌，杂讯升至 ${run.noise}%。`,
            triggerOverload: ov,
            gainedCards: ups.length ? ups : undefined,
          };
        },
      },
      {
        label: '校准带通滤波器',
        effectText: '杂讯 −20%',
        tone: 'safe',
        apply(run) {
          addNoise(run, -20);
          return { summary: `信号变得清澈，当前杂讯降至 ${run.noise}%。`, triggerOverload: false };
        },
      },
    ],
  },
  {
    id: 'late-drink',
    tag: 'LETTER · 04',
    title: '凌晨两点的便利店热饮',
    body: '导播在机房门口放下两罐热玉米浓汤和润喉糖。距离天亮还有几个频道要熬。',
    bg: '/stages/ring-cafe.png',
    tone: 'letter',
    choices: [
      {
        label: '买下全套夜宵补给',
        effectText: '花费 40 听众 · 回复 50% 最大体力',
        tone: 'safe',
        disabled: run => run.listeners < 40,
        apply(run) {
          run.listeners -= 40;
          const { healed, maxHpGain } = healRun(run, Math.round(run.maxHp * 0.5));
          return {
            summary: maxHpGain ? `喝完热汤精神满满，回复 ${healed} 体力并溢流 +${maxHpGain} 最大体力。` : `喝完热汤精神满满，回复了 ${healed} 点体力。`,
            triggerOverload: false,
          };
        },
      },
      {
        label: '只拿一杯免费热茶',
        effectText: '回复 20% 最大体力',
        tone: 'safe',
        apply(run) {
          const { healed, maxHpGain } = healRun(run, Math.round(run.maxHp * 0.2));
          return {
            summary: maxHpGain ? `稍微暖了暖手，回复 ${healed} 体力并溢流 +${maxHpGain} 最大体力。` : `稍微暖了暖手，回复了 ${healed} 点体力。`,
            triggerOverload: false,
          };
        },
      },
    ],
  },
  {
    id: 'unreleased-demo',
    tag: 'LETTER · 05',
    title: '地下电台的未公开 Demo',
    body: '旧录音室硬盘里躺着乐队成员试录的一段绝版副歌，如果插播进今夜歌单，或许能唤来队友声援。',
    bg: '/stages/tsukinomori.png',
    tone: 'letter',
    choices: [
      {
        label: '插播这段绝版 Demo',
        effectText: '获得 1 张已升级的同乐队援护牌 · 杂讯 +15%',
        tone: 'risk',
        apply(run, rng) {
          const pool = assistCardsOf(run.hero, rng);
          const pick = pool.length ? shuffle(pool, rng)[0] : genericCard('session', false);
          const up = plusCard(pick);
          run.deck.push(up);
          const ov = addNoise(run, 15);
          return { summary: `获得「${up.name}」，杂讯升至 ${run.noise}%。`, triggerOverload: ov, gainedCards: [up] };
        },
      },
      {
        label: '将母带归档转送',
        effectText: '听众数 +60',
        tone: 'safe',
        apply(run) {
          run.listeners += 60;
          return { summary: '获得了听众的一致好评，听众数 +60。', triggerOverload: false };
        },
      },
    ],
  },
  {
    id: 'ghost-freq',
    tag: 'LETTER · 06',
    title: '失真频段的神秘连线',
    body: '耳机里传来倒转的节拍器声与极高功率的载波。接通它能触碰核心秘密，但怯场的情绪也会顺着信号爬上来。',
    bg: '/stages/tenkyuu.png',
    tone: 'letter',
    choices: [
      {
        label: '冒险接通神秘载波',
        effectText: '获得 1 件藏品 · 牌组加入 1 张「怯场」 · 杂讯 +25%',
        tone: 'danger',
        apply(run, rng) {
          const [pick] = rollRelicChoices(run.relics, run.hero, run.deck, run.noise, 1, rng, { legendaryOnly: true });
          run.deck.push(statusCard('nerves'));
          const ov = addNoise(run, 25);
          if (pick) {
            grantRelic(run, pick.id);
            return { summary: `获得藏品「${pick.name}」，同时「怯场」混入牌组。`, triggerOverload: ov, gainedRelic: pick.id };
          }
          run.listeners += 100;
          return { summary: '获得 100 听众数，「怯场」混入牌组。', triggerOverload: ov };
        },
      },
      {
        label: '立刻切断并消噪',
        effectText: '杂讯 −15%',
        tone: 'safe',
        apply(run) {
          addNoise(run, -15);
          return { summary: `切断了异常频段，杂讯降至 ${run.noise}%。`, triggerOverload: false };
        },
      },
    ],
  },
  {
    id: 'gear-swap',
    tag: 'LETTER · 07',
    title: '街头乐手的器材交换',
    body: '后台楼梯间遇上了同样赶通告的乐手，对方愿意用多余的线材和曲谱跟你换点手头的家伙。',
    bg: '/stages/lot-rain.png',
    tone: 'letter',
    choices: [
      {
        label: '用 1 张基础牌换稀有卡',
        effectText: '移除 1 张基础牌 · 获得 1 张稀有通用牌',
        tone: 'safe',
        disabled: run => !run.deck.some(c => c.slot === 0 || c.rarity === 'basic'),
        apply(run, rng) {
          const idx = run.deck.findIndex(c => c.slot === 0 || c.rarity === 'basic');
          const removed = idx >= 0 ? run.deck.splice(idx, 1)[0].name : '';
          const rare = genericCard(RARE_GENERIC_IDS[Math.floor(rng() * RARE_GENERIC_IDS.length)], false);
          run.deck.push(rare);
          return { summary: `移除了「${removed}」，换得稀有牌「${rare.name}」。`, triggerOverload: false, gainedCards: [rare] };
        },
      },
      {
        label: '赞助 40 听众换一件藏品',
        effectText: '花费 40 听众 · 获得 1 个随机藏品',
        tone: 'safe',
        disabled: run => run.listeners < 40,
        apply(run, rng) {
          run.listeners -= 40;
          const [pick] = rollRelicChoices(run.relics, run.hero, run.deck, run.noise, 1, rng);
          if (pick) {
            grantRelic(run, pick.id);
            return { summary: `获得了藏品「${pick.name}」。`, triggerOverload: false, gainedRelic: pick.id };
          }
          run.hp = run.maxHp;
          return { summary: '藏品已满，改换体力全满。', triggerOverload: false };
        },
      },
    ],
  },
  {
    id: 'midnight-roster',
    tag: 'LETTER · 08',
    title: '午夜值班表',
    body: '墙上的通告栏贴着凌晨时段的排班表：既可以加练一番提升体力上限，也能趁机整理歌单精简节奏。',
    bg: '/stages/ring.png',
    tone: 'letter',
    choices: [
      {
        label: '全速热身加练',
        effectText: '永久 +10 最大体力并回复 10 · 杂讯 +20%',
        tone: 'risk',
        apply(run) {
          run.maxHp += 10;
          run.hp = Math.min(run.maxHp, run.hp + 10);
          const ov = addNoise(run, 20);
          return { summary: `最大体力提升至 ${run.maxHp}，杂讯升至 ${run.noise}%。`, triggerOverload: ov };
        },
      },
      {
        label: '精简今晚歌单',
        effectText: '从牌组移除 1 张基础牌或状态牌',
        tone: 'safe',
        disabled: run => run.deck.length <= 5,
        apply(run) {
          const stIdx = run.deck.findIndex(c => c.rarity === 'status');
          const bIdx = stIdx >= 0 ? stIdx : run.deck.findIndex(c => c.slot === 0 || c.rarity === 'basic');
          const rm = run.deck.splice(bIdx >= 0 ? bIdx : 0, 1)[0];
          return { summary: `精简了牌组，移除了「${rm.name}」。`, triggerOverload: false };
        },
      },
    ],
  },
  {
    id: 'midnight-sponsor',
    tag: 'LETTER · 09',
    title: '深夜赞助商紧急买断',
    body: '赞助商半夜打进电话：只要把当前积累的听众或一件设备让渡出去，剧组就会立刻安排全套后台护理与加餐。',
    bg: '/stages/ring-cafe.png',
    tone: 'letter',
    choices: [
      {
        label: '卖掉全部听众热度换全套护理',
        effectText: '交出全部听众（需 ≥70） · 回复 100% 体力并永久 +12 最大体力',
        tone: 'risk',
        disabled: run => run.listeners < 70,
        apply(run) {
          const spent = run.listeners;
          run.listeners = 0;
          run.maxHp += 12;
          const { healed, maxHpGain } = healRun(run, run.maxHp);
          return {
            summary: `花费 ${spent} 位听众买断补给，最大体力 +${12 + maxHpGain}，体力全满（+${healed}）。`,
            triggerOverload: false,
          };
        },
      },
      {
        label: '典当 1 件随机藏品紧急回血',
        effectText: '失去 1 件随机藏品（需 ≥2 件） · 回复 100% 体力并永久 +18 最大体力',
        tone: 'danger',
        disabled: run => run.relics.length < 2,
        apply(run, rng) {
          const idx = Math.floor(rng() * run.relics.length);
          const [lostId] = run.relics.splice(idx, 1);
          const lostName = RELIC_BY_ID.get(lostId)?.name ?? lostId;
          run.maxHp += 18;
          const { healed, maxHpGain } = healRun(run, run.maxHp);
          return {
            summary: `典当了「${lostName}」，最大体力 +${18 + maxHpGain}，体力恢复至 ${run.hp}/${run.maxHp}（+${healed}）。`,
            triggerOverload: false,
          };
        },
      },
      {
        label: '谢绝买断，礼貌收尾',
        effectText: '听众数 +30',
        tone: 'safe',
        apply(run) {
          run.listeners += 30;
          return { summary: '婉拒了赞助条件，收获 30 位忠实听众。', triggerOverload: false };
        },
      },
    ],
  },
  {
    id: 'forbidden-pulse',
    tag: 'LETTER · 10',
    title: '禁忌强心频率测试',
    body: '调音台里藏着一轨能用高频脉冲强行振奋体能的实验频段，但副作用会让演播室瞬间充斥怯场杂波。',
    bg: '/stages/yumemita.png',
    tone: 'letter',
    choices: [
      {
        label: '接入禁忌强心频率',
        effectText: '回复 80% 最大体力 · 杂讯 +35% · 牌组加入 2 张「怯场」',
        tone: 'danger',
        apply(run) {
          const { healed, maxHpGain } = healRun(run, Math.round(run.maxHp * 0.8));
          run.deck.push(statusCard('nerves'), statusCard('nerves'));
          const ov = addNoise(run, 35);
          return {
            summary: `脉冲强行续命，回复 ${healed} 体力${maxHpGain ? `（溢流 +${maxHpGain} 上限）` : ''}，杂讯升至 ${run.noise}% 并混入 2 张「怯场」。`,
            triggerOverload: ov,
          };
        },
      },
      {
        label: '改放低功率舒缓白噪',
        effectText: '回复 15% 最大体力 · 杂讯 −10%',
        tone: 'safe',
        apply(run) {
          addNoise(run, -10);
          const { healed } = healRun(run, Math.round(run.maxHp * 0.15));
          return { summary: `小幅恢复了 ${healed} 点体力，杂讯降至 ${run.noise}%。`, triggerOverload: false };
        },
      },
    ],
  },
  {
    id: 'blood-bet',
    tag: 'LETTER · 11',
    title: '血脉共振黑盒实验',
    body: '走廊尽头摆着一台来历不明的脉搏共振器，只要抽一点自己的元气作引子，或许能换来扭转局势的核心器件。',
    bg: '/stages/lot-rain.png',
    tone: 'letter',
    choices: [
      {
        label: '献出 30% 当前体力激活黑盒',
        effectText: '失去 30% 当前体力 · 获得 1 件藏品',
        tone: 'danger',
        disabled: run => run.hp <= 10,
        apply(run, rng) {
          const loss = Math.max(1, Math.floor(run.hp * 0.3));
          run.hp = Math.max(1, run.hp - loss);
          const pool: RelicId[] = (['overflow-cap', 'subwoofer-heart', 'blood-encore', 'warm-thermos', 'noise-transfuser', 'iron-reserve'] as RelicId[])
            .filter(id => !run.relics.includes(id));
          const pickId = pool.length ? pool[Math.floor(rng() * pool.length)] : null;
          if (pickId) {
            grantRelic(run, pickId);
            const def = RELIC_BY_ID.get(pickId)!;
            return { summary: `失去 ${loss} 点体力，黑盒吐出藏品「${def.name}」！`, triggerOverload: false, gainedRelic: pickId };
          }
          const [fallback] = rollRelicChoices(run.relics, run.hero, run.deck, run.noise, 1, rng);
          if (fallback) {
            grantRelic(run, fallback.id);
            return { summary: `失去 ${loss} 点体力，获得了「${fallback.name}」。`, triggerOverload: false, gainedRelic: fallback.id };
          }
          run.maxHp += 14;
          run.hp = Math.min(run.maxHp, run.hp + 14);
          return { summary: `失去 ${loss} 点体力，最大体力永久 +14。`, triggerOverload: false };
        },
      },
      {
        label: '只用应急药箱包扎',
        effectText: '回复 25% 最大体力',
        tone: 'safe',
        apply(run) {
          const { healed, maxHpGain } = healRun(run, Math.round(run.maxHp * 0.25));
          return { summary: `包扎后回复 ${healed} 体力${maxHpGain ? `（溢流 +${maxHpGain} 上限）` : ''}。`, triggerOverload: false };
        },
      },
    ],
  },
];

/** 100% 杂讯触发：午夜插播 · 频段过载。 */
export const OVERLOAD_EVENT: RadioEvent = {
  id: 'noise-overload',
  tag: 'OVERLOAD · 100% NOISE',
  title: '午夜插播：频段过载',
  body: '杂讯指针彻底打满！信号塔的赤红警报撕裂了夜空，你可以顺势拥抱畸变力量，或紧急切回稳定频段。',
  bg: '/stages/tenkyuu.png',
  tone: 'overload',
  choices: [
    {
      label: '拥抱畸变',
      effectText: '获得 1 件藏品 · 牌组加入 2 张「怯场」（保持 100% 过载）',
      tone: 'danger',
      apply(run, rng) {
        run.overloadDone = true;
        const [pick] = rollRelicChoices(run.relics, run.hero, run.deck, run.noise, 1, rng, { legendaryOnly: true });
        run.deck.push(statusCard('nerves'), statusCard('nerves'));
        if (pick) grantRelic(run, pick.id);
        return {
          summary: `${pick ? `获得藏品「${pick.name}」` : '获得畸变增幅'}，2 张「怯场」混入牌组。`,
          triggerOverload: false,
          gainedRelic: pick?.id,
        };
      },
    },
    {
      label: '超频烧录',
      effectText: '随机升级 3 张牌为 + · 失去 20% 当前体力（保持 100% 过载）',
      tone: 'danger',
      apply(run, rng) {
        run.overloadDone = true;
        const ups = upgradeRandomCards(run, 3, rng);
        const loss = Math.max(1, Math.floor(run.hp * 0.2));
        run.hp = Math.max(1, run.hp - loss);
        return {
          summary: `失去 ${loss} 点体力，烧录升级了 ${ups.map(c => c.name).join('、') || '0 张牌'}。`,
          triggerOverload: false,
          gainedCards: ups.length ? ups : undefined,
        };
      },
    },
    {
      label: '紧急降噪',
      effectText: '杂讯回落至 50% · 获得 80 听众数',
      tone: 'safe',
      apply(run) {
        run.overloadDone = true;
        run.noise = 50;
        run.listeners += 80;
        return { summary: '切断过载信号，杂讯回落至 50% 并获得 80 听众数。', triggerOverload: false };
      },
    },
  ],
};

/** 空白频段（hidden）随机奇遇事件。 */
export function rollHiddenEvent(rng: () => number = Math.random): RadioEvent {
  return {
    id: 'hidden-signal',
    tag: 'HIDDEN · 空白频段',
    title: '未登记的加密频段',
    body: '调谐器意外捕捉到一段高能加密广播——是直接抢下它的核心硬件，还是趁乱精调手头的王牌？',
    bg: '/stages/yumemita.png',
    tone: 'hidden',
    choices: [
      {
        label: '硬拆加密核心',
        effectText: '获得 1 件藏品 · 杂讯 +25%',
        tone: 'danger',
        apply(run, r) {
          const [pick] = rollRelicChoices(run.relics, run.hero, run.deck, 80, 1, r, { legendaryOnly: true });
          const ov = addNoise(run, 25);
          if (pick) grantRelic(run, pick.id);
          return {
            summary: pick ? `直接解锁了藏品「${pick.name}」！` : '信号消散，获得 80 听众。',
            triggerOverload: ov,
            gainedRelic: pick?.id,
          };
        },
      },
      {
        label: '转录并复制一张王牌',
        effectText: '随机升级 1 张非基础牌并额外复制 1 张进牌组',
        tone: 'safe',
        apply(run, r) {
          const pool = shuffle(run.deck.filter(c => c.slot >= 2 || c.rarity === 'rare' || c.assist), r);
          const pick = pool[0] ?? run.deck[run.deck.length - 1];
          const ups = upgradeRandomCards(run, 1, r);
          const copy = ups[0] ?? { ...pick };
          const dup = { ...copy };
          run.deck.push(dup);
          return { summary: `复制并强化了「${copy.name}」加入牌组！`, triggerOverload: false, gainedCards: [dup] };
        },
      },
      {
        label: '广播整点彩蛋',
        effectText: '回复 35% 体力 · 听众数 +90',
        tone: 'safe',
        apply(run) {
          const { healed, maxHpGain } = healRun(run, Math.round(run.maxHp * 0.35));
          run.listeners += 90;
          return {
            summary: `回复 ${healed} 体力${maxHpGain ? `（溢流 +${maxHpGain} 上限）` : ''}，收获 90 位惊喜听众。`,
            triggerOverload: false,
          };
        },
      },
    ],
  };
}

export function pickListenerEvent(run: Run, rng: () => number = Math.random): RadioEvent {
  const pool = LISTENER_EVENTS.filter(e => !run.usedEvents.includes(e.id));
  const list = pool.length ? pool : LISTENER_EVENTS;
  const ev = list[Math.floor(rng() * list.length)];
  run.usedEvents.push(ev.id);
  return ev;
}
