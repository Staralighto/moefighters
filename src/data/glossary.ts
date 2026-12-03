/* 技能文案关键术语唯一事实来源（v3 规范）。
   文案中以 `{术语}` 标记关键词；渲染层统一调用 `renderTerms` 生成灰底亮色带下划线的行内词条，
   纯文本与字数校验调用 `stripTerms`，自检调用 `extractTerms` 拦截未登记词条。 */

export type TermCat = 'guard' | 'control' | 'status' | 'trait';

export interface TermEntry {
  readonly name: string;
  readonly cat: TermCat;
  readonly def: string;
}

export const TERM_CAT_LABEL: Readonly<Record<TermCat, string>> = {
  guard: '护体 / 形态',
  control: '控制 / 破防',
  status: '异常 / 减益',
  trait: '特性 / 代价',
};

export const GLOSSARY: readonly TermEntry[] = [
  // 护体 / 形态（亮金 --p1-ink）
  { name: '霸体', cat: 'guard', def: '持续期间普攻与常规技能不打断行动；抓投与必杀照常打断。' },
  { name: '真霸体', cat: 'guard', def: '必杀亦无法打断，仅抓投与定身、禁足照常生效。' },
  { name: '无敌', cat: 'guard', def: '持续期间不被命中、不受伤害。' },
  { name: '解控', cat: 'guard', def: '处于受击、倒地、定身或禁足中仍可施放，立即脱身并短暂无敌、震开周围目标。' },
  { name: '隐身', cat: 'guard', def: '半透明状态：敌方普攻 20% 落空、飞弹 90% 落空；抓投、必杀与定身技必中。' },
  { name: '记账', cat: 'guard', def: '持续期间不受伤害与硬直，结束时一次性结算期间累计伤害的 80%（抓投与控技照常）。' },
  { name: '不死', cat: 'guard', def: '持续期间生命最低保留 1 点。' },
  { name: '反击', cat: 'guard', def: '架势期间受近战攻击免伤并还击；飞弹、抓投与必杀照常命中（另有说明除外）。' },
  { name: '反伤', cat: 'guard', def: '受击时按比例向攻击者返还伤害。' },
  { name: '狂化', cat: 'guard', def: '进入强化形态，普攻或技能获得显著增强。' },
  { name: '领域', cat: 'guard', def: '切换舞台幕景，作为最新领域持续提供光环效果。' },

  // 控制 / 破防 / 位移（亮青 --cyan-ink）
  { name: '抓投', cat: 'control', def: '近身抓取目标并摔出，默认无视格挡。' },
  { name: '不可格挡', cat: 'control', def: '无法通过格挡防御该命中。' },
  { name: '破防', cat: 'control', def: '该段对格挡目标造成巨额削防，可直接击穿防御槽。' },
  { name: '定身', cat: 'control', def: '将目标固定在原地无法行动；除另有说明外，再受击 2 次提前解除。' },
  { name: '禁足', cat: 'control', def: '最高级控制：移动、出招、格挡、后撤与跳跃全部锁死。' },
  { name: '击退', cat: 'control', def: '命中后向后推开目标。' },
  { name: '震开', cat: 'control', def: '以自身为中心向四周推开目标。' },
  { name: '击飞', cat: 'control', def: '强力击退并将目标打飞离地。' },
  { name: '挑空', cat: 'control', def: '命中后将目标挑入浮空，可跳跃追打连段。' },
  { name: '浮空', cat: 'control', def: '离地滞空状态，可被空中攻击追打。' },
  { name: '上托', cat: 'control', def: '空中命中时将浮空目标再度托高，维持连段。' },
  { name: '击倒', cat: 'control', def: '命中后使目标倒地。' },
  { name: '对空', cat: 'control', def: '纵向判定高，可截击空中目标（亦命中地面）。' },
  { name: '硬直', cat: 'control', def: '造成显著僵直，便于衔接追击或留出破绽。' },

  // 异常 / 减益（亮绯红 --danger-ink）
  { name: '烧焦', cat: 'status', def: '异常状态：周期性造成无视格挡的持续伤害。' },
  { name: '冻僵', cat: 'status', def: '异常状态：移动、跳跃与出招速度均降低。' },
  { name: '冻住', cat: 'status', def: '异常状态：冰冻触发的禁足，完全无法行动。' },
  { name: '混乱', cat: 'status', def: '异常状态：左右移动方向颠倒，跳跃、格挡与出招不受影响。' },
  { name: '跟班', cat: 'status', def: '异常状态：目标失控并自动跟随施法者移动，倒地提前解除。' },
  { name: '沉默', cat: 'status', def: '异常状态：无法施放 U / I / O / L，普攻与解控照常。' },
  { name: '减速', cat: 'status', def: '降低移动速度，部分招式同时降低跳跃高度或 J / K 攻速。' },
  { name: '脆弱', cat: 'status', def: '持续期间受到的所有伤害提高。' },
  { name: '虚弱', cat: 'status', def: '持续期间造成的所有伤害降低。' },
  { name: '驱邪', cat: 'status', def: '持续期间无法格挡、无法后撤。' },
  { name: '异常延长', cat: 'status', def: '按比例延长目标当前所有异常状态的剩余时间。' },

  // 特性 / 弹道 / 代价（亮翠绿 --p2-ink）
  { name: '突进', cat: 'trait', def: '快速向前位移并附带攻击判定。' },
  { name: '追踪', cat: 'trait', def: '弹道自动朝目标修正轨迹。' },
  { name: '折返', cat: 'trait', def: '弹道或位移抵达尽头后原路返回。' },
  { name: '穿透', cat: 'trait', def: '命中目标后不消失，可继续穿过并作用于后方。' },
  { name: '脱手', cat: 'trait', def: '施放后招式独立结算，自身可自由行动。' },
  { name: '仅限地面', cat: 'trait', def: '仅命中地面目标，跳跃可躲避。' },
  { name: '不可跳跃', cat: 'trait', def: '纵向或全屏覆盖，跳跃无法躲避。' },
  { name: '禁止回气', cat: 'trait', def: '持续期间无法获取气。' },
  { name: '蓄力', cat: 'trait', def: '长按按键延长准备以强化效果或延迟结算。' },
];

export const GLOSSARY_BY_NAME: ReadonlyMap<string, TermEntry> = new Map(
  GLOSSARY.map(t => [t.name, t]),
);

const escHtml = (s: string): string =>
  s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

/** 剥离 `{术语}` 标记，返回玩家实际看到的纯文本（用于长度校验与纯文本导出）。 */
export const stripTerms = (text: string): string => text.replace(/\{([^{}]+)\}/g, '$1');

/** 提取文案中所有 `{...}` 内的词条名，供自检核对登记与花括号配对。 */
export function extractTerms(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/\{([^{}]+)\}/g)) out.push(m[1]);
  return out;
}

/** 将文案中的 `{术语}` 渲染为灰底亮色带下划线的行内词条；其余文本完整 HTML 转义。 */
export function renderTerms(text: string, transform?: (s: string) => string): string {
  const src = transform ? transform(text) : text;
  let out = '';
  let last = 0;
  for (const m of src.matchAll(/\{([^{}]+)\}/g)) {
    const idx = m.index!;
    if (idx > last) out += escHtml(src.slice(last, idx));
    const name = m[1];
    const entry = GLOSSARY_BY_NAME.get(name);
    if (entry) {
      out += `<span class="term" data-cat="${entry.cat}" data-term="${escHtml(entry.name)}">${escHtml(entry.name)}</span>`;
    } else {
      out += escHtml(m[0]);
    }
    last = idx + m[0].length;
  }
  if (last < src.length) out += escHtml(src.slice(last));
  return out;
}
