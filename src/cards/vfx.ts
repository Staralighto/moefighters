/* 卡牌模式 · 全部通用牌、质变藏品、Boss 机制与异常状态的专属格斗窗口特效与贴图演出（世界坐标 960×540）。
   铁律：绝无手写字/飘字；光效使用上窄下宽、轴心最亮、两侧渐隐的柔和渐变光（lighter 混合），不叠生硬色块。 */
import type { ImageCache } from '../assets/loader.ts';
import type { MusouSound, StorySound } from '../audio/sfx.ts';
import { FLOOR, H, W } from '../game/constants.ts';
import type { CardFxId } from './battle.ts';
import type { RelicId } from './relics.ts';

export interface CardSfxCue {
  musou?: MusouSound;
  story?: StorySound;
  n?: number;
  fallback: 'hit' | 'heavy' | 'block' | 'parry' | 'cast' | 'slam' | 'super' | 'light' | 'key';
}

export interface FxSpec {
  /** 特效默认总时长（秒）。 */
  dur: number;
  /** 无角色出招（still）动作在 play 阶段等待多久进入 settle（秒）。 */
  wait: number;
  /** 伤害/效果揭晓起始比例（0..1，相对 dur）。 */
  hitAt?: number;
  /** 多段伤害揭晓结束比例（0..1，相对 dur）；未设则同 hitAt 一次性揭晓。 */
  hitEnd?: number;
  /** 屏幕震动幅度（尊重 reducedMotion）。 */
  shake?: number;
  /** 施放瞬间音效。 */
  sfx?: CardSfxCue;
  /** 伤害命中 / 多段每段揭晓时的打击音效。 */
  hitSfx?: CardSfxCue;
  /** 专属特效已含精美受击表现时，跳过通用白色方块 hit 闪光。 */
  customHit?: boolean;
}

export const FX_META: Record<CardFxId, FxSpec> = {
  // ---- 既有 16 藏品特效 + 新增 3 藏品特效 ----
  'speaker-wall': {
    dur: 0.62, wait: 0.42, hitAt: 0.28, shake: 8, customHit: true,
    sfx: { musou: 'boom', fallback: 'slam' },
  },
  'tele-cannon': {
    dur: 0.64, wait: 0.44, hitAt: 0.25, shake: 9, customHit: true,
    sfx: { musou: 'laser', fallback: 'super' },
  },
  'gold-mic': {
    dur: 0.78, wait: 0.48, shake: 6,
    sfx: { musou: 'fever', n: 1, fallback: 'super' },
  },
  'note-storm': {
    dur: 0.64, wait: 0.54, hitAt: 0.34, hitEnd: 0.76, shake: 4, customHit: true,
    sfx: { musou: 'cardIn', fallback: 'cast' },
    hitSfx: { musou: 'perfect', fallback: 'key' },
  },
  'drop-rig': {
    dur: 0.74, wait: 0.56, hitAt: 0.46, shake: 11, customHit: true,
    sfx: { musou: 'riser', fallback: 'cast' },
    hitSfx: { musou: 'slamHeavy', n: 2, fallback: 'slam' },
  },
  'wall-matrix': {
    dur: 0.56, wait: 0.34, shake: 6,
    sfx: { musou: 'shieldUp', fallback: 'parry' },
  },
  'shield-speaker': {
    dur: 0.54, wait: 0.42, hitAt: 0.56, shake: 5, customHit: true,
    sfx: { musou: 'feedback', fallback: 'cast' },
    hitSfx: { musou: 'zap', fallback: 'hit' },
  },
  'burn-furnace': {
    dur: 0.72, wait: 0.50, hitAt: 0.28, shake: 10, customHit: true,
    sfx: { musou: 'boom', fallback: 'heavy' },
  },
  'echo-spread': {
    dur: 0.56, wait: 0.38, shake: 3,
    sfx: { musou: 'zap', fallback: 'cast' },
  },
  'overdrive-judge': {
    dur: 0.50, wait: 0.36, hitAt: 0.32, shake: 6, customHit: true,
    sfx: { musou: 'break', n: 1, fallback: 'heavy' },
  },
  'all-stage-pass': {
    dur: 0.76, wait: 0.44, shake: 5,
    sfx: { musou: 'grooveUp', n: 4, fallback: 'super' },
  },
  'broken-tower': {
    dur: 0.66, wait: 0.44, hitAt: 0.30, shake: 8,
    sfx: { musou: 'giantBreak', fallback: 'heavy' },
  },
  'static-radio': {
    dur: 0.56, wait: 0.40, hitAt: 0.32, shake: 6, customHit: true,
    sfx: { musou: 'zap', fallback: 'cast' },
    hitSfx: { musou: 'scratch', fallback: 'hit' },
  },
  'blood-encore': {
    dur: 0.56, wait: 0.36, shake: 2,
    sfx: { musou: 'supply', n: 3, fallback: 'cast' },
  },
  'overflow-cap': {
    dur: 0.62, wait: 0.40, shake: 3,
    sfx: { musou: 'rare', n: 2, fallback: 'super' },
  },
  'subwoofer-heart': {
    dur: 0.64, wait: 0.46, hitAt: 0.34, shake: 9, customHit: true,
    sfx: { musou: 'slamHeavy', n: 1, fallback: 'slam' },
  },
  'relic-harmony': {
    dur: 0.60, wait: 0.36, shake: 4,
    sfx: { musou: 'heatUp', n: 2, fallback: 'cast' },
  },
  'relic-jam': {
    dur: 0.58, wait: 0.42, hitAt: 0.34, shake: 8, customHit: true,
    sfx: { musou: 'laser', fallback: 'heavy' },
    hitSfx: { musou: 'break', fallback: 'heavy' },
  },
  'relic-boost': {
    dur: 0.42, wait: 0.24, shake: 0,
    sfx: { musou: 'ding', fallback: 'key' },
  },

  // ---- P0 通用攻击牌 / 群体异常牌 / 稀有核心牌 ----
  'card-solo': {
    dur: 0.86, wait: 0.78, hitAt: 0.18, hitEnd: 0.80, shake: 7, customHit: true,
    sfx: { musou: 'fever', fallback: 'super' },
    hitSfx: { musou: 'ball', fallback: 'hit' },
  },
  'card-roll': {
    dur: 0.60, wait: 0.52, hitAt: 0.14, hitEnd: 0.72, shake: 5, customHit: true,
    sfx: { musou: 'charge', fallback: 'light' },
    hitSfx: { musou: 'hit', fallback: 'hit' },
  },
  'card-blast': {
    dur: 0.66, wait: 0.50, hitAt: 0.34, shake: 9, customHit: true,
    sfx: { musou: 'feedback', fallback: 'cast' },
    hitSfx: { musou: 'boom', fallback: 'slam' },
  },
  'card-swing': {
    dur: 0.50, wait: 0.40, hitAt: 0.40, shake: 6, customHit: true,
    sfx: { musou: 'dash', fallback: 'light' },
    hitSfx: { musou: 'hit', n: 1, fallback: 'heavy' },
  },
  'card-pick': {
    dur: 0.50, wait: 0.40, hitAt: 0.54, shake: 3, customHit: true,
    sfx: { musou: 'pip', fallback: 'light' },
    hitSfx: { musou: 'perfect', fallback: 'hit' },
  },
  'card-shout': {
    dur: 0.62, wait: 0.44, shake: 4,
    sfx: { musou: 'crowd', n: 8, fallback: 'cast' },
  },
  'card-confetti': {
    dur: 0.72, wait: 0.48, shake: 3,
    sfx: { musou: 'pop', n: 1, fallback: 'cast' },
  },
  'card-encore': {
    dur: 0.56, wait: 0.36, shake: 4,
    sfx: { musou: 'grooveUp', n: 5, fallback: 'super' },
  },
  'card-spot': {
    dur: 0.64, wait: 0.42, shake: 2,
    sfx: { musou: 'anomaly', fallback: 'cast' },
  },
  'card-spot-strike': {
    dur: 0.54, wait: 0.32, shake: 6,
    sfx: { musou: 'break', n: 1, fallback: 'heavy' },
  },
  'card-outfit': {
    dur: 0.62, wait: 0.38, shake: 0,
    sfx: { story: 'sparkle', fallback: 'block' },
  },
  'card-session': {
    dur: 0.58, wait: 0.34, shake: 0,
    sfx: { musou: 'heatUp', n: 3, fallback: 'cast' },
  },
  'card-bow': {
    dur: 0.66, wait: 0.42, shake: 0,
    sfx: { story: 'curtain', fallback: 'cast' },
  },
  'chorus-wave': {
    dur: 0.78, wait: 0.50, shake: 6,
    sfx: { musou: 'fever', n: 1, fallback: 'super' },
  },
  'cue-swap': {
    dur: 0.64, wait: 0.48, hitAt: 0.42, shake: 5, customHit: true,
    sfx: { musou: 'pad', n: 3, fallback: 'cast' },
    hitSfx: { musou: 'zap', fallback: 'hit' },
  },

  // ---- P1 其余普通功能牌与状态牌 ----
  'card-guard': {
    dur: 0.46, wait: 0.30, shake: 0,
    sfx: { musou: 'shieldUp', fallback: 'block' },
  },
  'card-step': {
    dur: 0.44, wait: 0.30, shake: 0,
    sfx: { musou: 'dash', fallback: 'light' },
  },
  'card-back': {
    dur: 0.46, wait: 0.32, shake: 0,
    sfx: { musou: 'escape', fallback: 'block' },
  },
  'card-cheer': {
    dur: 0.56, wait: 0.36, shake: 0,
    sfx: { musou: 'shieldUp', fallback: 'block' },
  },
  'card-tune': {
    dur: 0.54, wait: 0.34, shake: 0,
    sfx: { musou: 'ding', n: 1, fallback: 'key' },
  },
  'card-tempo': {
    dur: 0.52, wait: 0.34, shake: 0,
    sfx: { musou: 'tick', n: 2, fallback: 'key' },
  },
  'card-snack': {
    dur: 0.60, wait: 0.38, shake: 0,
    sfx: { musou: 'supply', n: 0, fallback: 'cast' },
  },
  'card-drill': {
    dur: 0.58, wait: 0.34, shake: 0,
    sfx: { musou: 'heatUp', n: 1, fallback: 'cast' },
  },
  'card-mc': {
    dur: 0.56, wait: 0.36, shake: 0,
    sfx: { musou: 'cardIn', n: 1, fallback: 'cast' },
  },
  'card-offkey': {
    dur: 0.50, wait: 0.34, shake: 2,
    sfx: { story: 'glitch', fallback: 'hit' },
  },
  nerves: {
    dur: 0.56, wait: 0.38, hitAt: 0.40, shake: 3, customHit: true,
    sfx: { musou: 'hurt', fallback: 'hit' },
  },

  // ---- P2 Boss 机制 / 架势反击 / 异常状态 ----
  'boss-jam': {
    dur: 0.64, wait: 0.48, hitAt: 0.48, shake: 6, customHit: true,
    sfx: { story: 'glitch', fallback: 'cast' },
    hitSfx: { musou: 'zap', fallback: 'hit' },
  },
  'boss-charge': {
    dur: 0.68, wait: 0.44, hitAt: 0.40, shake: 10,
    sfx: { musou: 'slamHeavy', n: 3, fallback: 'heavy' },
  },
  'boss-relay': {
    dur: 0.56, wait: 0.36, shake: 3,
    sfx: { musou: 'liftUp', fallback: 'cast' },
  },
  'boss-duet': {
    dur: 0.66, wait: 0.42, shake: 4,
    sfx: { musou: 'anomaly', fallback: 'super' },
  },
  'stance-counter': {
    dur: 0.48, wait: 0.30, shake: 5,
    sfx: { musou: 'break', fallback: 'parry' },
  },
  'status-burn': {
    dur: 0.50, wait: 0.34, hitAt: 0.36, shake: 2, customHit: true,
    sfx: { musou: 'squeeze', fallback: 'hit' },
  },
  'status-stun': {
    dur: 0.52, wait: 0.34, shake: 0,
    sfx: { musou: 'warn', fallback: 'cast' },
  },
  'status-miss': {
    dur: 0.44, wait: 0.28, shake: 0,
    sfx: { musou: 'scratch', fallback: 'light' },
  },
};

export function fxDuration(id: CardFxId, segCount = 1, power = 1): { dur: number; wait: number } {
  const sp = FX_META[id];
  if (id === 'card-solo') {
    const hits = Math.max(2, segCount, power * 2);
    const dur = Math.min(1.18, 0.58 + hits * 0.065);
    return { dur, wait: dur * 0.88 };
  }
  if ((id === 'card-outfit' || id === 'card-drill' || id === 'card-session') && power >= 2) {
    return { dur: sp.dur * 0.78, wait: sp.wait * 0.76 };
  }
  return { dur: sp.dur, wait: sp.wait };
}

export interface AmbientBattleState {
  stances: number;
  hasOutfit: boolean;
  hasSession: boolean;
  hasSpot: boolean;
  hasDrill: boolean;
  goldMicReady: boolean;
  playerX: number;
}

interface Burst {
  id: CardFxId;
  t: number;
  dur: number;
  actorX: number;
  primaryX: number;
  targetXs: number[];
  power: number;
  hits: number;
  seed: number;
}

function makeRng(seed: number): () => number {
  let s = (seed ^ 0x9e3779b9) >>> 0;
  return () => {
    s = (Math.imul(s ^ (s >>> 15), 2246822507) + 1) >>> 0;
    s = Math.imul(s ^ (s >>> 13), 3266489909) >>> 0;
    return ((s ^ (s >>> 16)) >>> 0) / 4294967296;
  };
}

function clamp01(v: number): number { return v < 0 ? 0 : v > 1 ? 1 : v; }

/* ---------------- 基础柔和光效原语 ---------------- */

const rgbCache = new Map<string, [number, number, number]>();
function hexToRgb(hex: string): [number, number, number] {
  const hit = rgbCache.get(hex);
  if (hit) return hit;
  const m = hex.charCodeAt(0) === 35 ? hex.slice(1) : hex;
  const full = m.length === 3 ? m[0] + m[0] + m[1] + m[1] + m[2] + m[2] : m.slice(0, 6);
  const n = parseInt(full, 16);
  const out: [number, number, number] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  if (rgbCache.size >= 128) rgbCache.clear();
  rgbCache.set(hex, out);
  return out;
}

function rgbaStr(hex: string, a: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a.toFixed(4)})`;
}

const VFX_STAMP_MAX = 64;
const glowStampCache = new Map<string, HTMLCanvasElement>();
const poolStampCache = new Map<string, HTMLCanvasElement>();

function getRadialStamp(cache: Map<string, HTMLCanvasElement>, color: string, stops: readonly (readonly [number, number])[]): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const hit = cache.get(color);
  if (hit) return hit;
  const size = 128;
  const half = size / 2;
  const cv = document.createElement('canvas');
  cv.width = size;
  cv.height = size;
  const ctx = cv.getContext('2d');
  if (!ctx) return null;
  const [r, g, b] = hexToRgb(color);
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  for (const [pos, a] of stops) grad.addColorStop(pos, `rgba(${r},${g},${b},${a})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  if (cache.size >= VFX_STAMP_MAX) {
    const first = cache.keys().next().value;
    if (first !== undefined) cache.delete(first);
  }
  cache.set(color, cv);
  return cv;
}

const SOFT_GLOW_STOPS = [[0, 1], [0.42, 0.76], [0.75, 0.28], [1, 0]] as const;
const FLOOR_POOL_STOPS = [[0, 1], [0.5, 0.683], [1, 0]] as const;

/** 纯色相宽肩柔光晕：screen 滤色混合 + 同色相透明外缘，中心不过曝惨白、边缘干净不发脏。 */
function softGlow(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha: number): void {
  if (alpha <= 0.01 || r <= 1) return;
  const a = Math.min(0.60, alpha);
  const stamp = getRadialStamp(glowStampCache, color, SOFT_GLOW_STOPS);
  c.save();
  c.globalCompositeOperation = 'screen';
  if (stamp) {
    c.globalAlpha *= a;
    c.drawImage(stamp, x - r, y - r, r * 2, r * 2);
  } else {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgbaStr(color, a));
    g.addColorStop(0.42, rgbaStr(color, a * 0.76));
    g.addColorStop(0.75, rgbaStr(color, a * 0.28));
    g.addColorStop(1, rgbaStr(color, 0));
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

const softConeCache = new Map<string, HTMLCanvasElement>();

/** 生成单色纯净柔光锥贴图（128×128，仅按颜色与顶底比缓存一次）：
    - 全程单一纯色相，绝不混黑变脏、绝不叠层量化出条纹；
    - 横向为宽肩柔和分布（中心到中段光感接近，不冲爆强白心，只在最外缘平滑消融）；
    - 纵向顶部与底缘均柔和渐隐，无生硬截断线。 */
function getSoftConeTex(color: string, topRatio: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const rKey = Math.round(clamp01(topRatio) * 20) / 20;
  const key = `${color}|${rKey}`;
  const hit = softConeCache.get(key);
  if (hit) return hit;
  const size = 128;
  const cv = document.createElement('canvas');
  cv.width = size;
  cv.height = size;
  const ctx = cv.getContext('2d');
  if (!ctx) return null;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const [r, g, b] = hexToRgb(color);
  const inv = 1 / (size - 1);
  const inv065 = 1 / 0.65;
  const edgeMul = 1 - 0.12 * (0.32 * inv065) * (0.32 * inv065);
  const smoothstep = (e0: number, e1: number, x: number) => {
    const t = clamp01((x - e0) / (e1 - e0));
    return t * t * (3 - 2 * t);
  };
  for (let py = 0; py < size; py++) {
    const v = py * inv;
    const hw = Math.max(0.14, rKey + (1 - rKey) * v);
    const invHw = 1 / hw;
    // 纵向：顶部柔和淡入，主体均匀通透，底部柔化融进地面光池
    const vy = smoothstep(0, 0.12, v) * (0.78 + 0.22 * v) * smoothstep(1.0, 0.84, v);
    const rowOff = py * size;
    for (let px = 0; px < size; px++) {
      const u = px * inv * 2 - 1;
      const dist = (u < 0 ? -u : u) * invHw;
      if (dist >= 1) continue;
      // 横向宽肩柔边：中心(0)到中段平缓饱满、无刺眼白芯，外缘纯净顺滑渐隐
      let hx: number;
      if (dist < 0.32) {
        const q = dist * inv065;
        hx = 1 - 0.12 * q * q;
      } else {
        hx = (1 - smoothstep(0.32, 1.0, dist)) * edgeMul;
      }
      const a = clamp01(hx * vy);
      const idx = (rowOff + px) * 4;
      d[idx] = r;
      d[idx + 1] = g;
      d[idx + 2] = b;
      d[idx + 3] = Math.round(a * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  if (softConeCache.size >= VFX_STAMP_MAX) {
    const first = softConeCache.keys().next().value;
    if (first !== undefined) softConeCache.delete(first);
  }
  softConeCache.set(key, cv);
  return cv;
}

/** 贴地柔和椭圆光池（同色相透明端点 + screen 滤色，自然承接光束底缘、无圆球惨白块）。 */
function drawFloorPool(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha: number): void {
  if (alpha <= 0.01 || r <= 1) return;
  const stamp = getRadialStamp(poolStampCache, color, FLOOR_POOL_STOPS);
  c.save();
  c.globalCompositeOperation = 'screen';
  if (stamp) {
    c.globalAlpha *= Math.min(0.54, alpha * 0.82);
    const ry = r * 0.28;
    c.drawImage(stamp, x - r, y - ry, r * 2, ry * 2);
  } else {
    c.translate(x, y);
    c.scale(1, 0.28);
    const pg = c.createRadialGradient(0, 0, 0, 0, 0, r);
    pg.addColorStop(0, rgbaStr(color, Math.min(0.54, alpha * 0.82)));
    pg.addColorStop(0.5, rgbaStr(color, Math.min(0.42, alpha * 0.56)));
    pg.addColorStop(1, rgbaStr(color, 0));
    c.fillStyle = pg;
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

/** 竖直纯净宽肩柔光束（screen 滤色混合，保持纯净色相、绝不烧白中心、边缘顺滑不发脏）。 */
function softBeam(c: CanvasRenderingContext2D, x: number, top: number, bottom: number, wTop: number, wBot: number, color: string, alpha: number): void {
  if (alpha <= 0.01) return;
  const ratio = Math.max(0.24, Math.min(0.85, wTop / Math.max(1, wBot)));
  const tex = getSoftConeTex(color, ratio);
  if (!tex) return;
  const a = Math.min(0.62, alpha);
  c.save();
  c.globalCompositeOperation = 'screen';
  c.globalAlpha = a;
  c.drawImage(tex, x - wBot, top, wBot * 2, bottom - top);
  c.restore();
  drawFloorPool(c, x, bottom - 6, wBot * 1.04, color, a);
}

/** 斜射纯净宽肩追光束：由顶灯 (x0, y0) 扫向地面 (x1, y1)，单张柔光锥贴图 + 水平贴地光池。 */
function angledBeam(
  c: CanvasRenderingContext2D,
  x0: number, y0: number,
  x1: number, y1: number,
  w0: number, w1: number,
  color: string, alpha: number,
): void {
  if (alpha <= 0.01) return;
  const dx = x1 - x0, dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  if (len < 4) return;
  const ratio = Math.max(0.22, Math.min(0.85, w0 / Math.max(1, w1)));
  const tex = getSoftConeTex(color, ratio);
  if (!tex) return;
  const a = Math.min(0.60, alpha);
  const ang = Math.atan2(dy, dx) - Math.PI / 2;
  c.save();
  c.translate(x0, y0);
  c.rotate(ang);
  c.globalCompositeOperation = 'screen';
  c.globalAlpha = a;
  c.drawImage(tex, -w1, 0, w1 * 2, len);
  c.restore();
  drawFloorPool(c, x1, y1 - 6, w1 * 1.02, color, a);
}

/** 柔边扇形声场/礼炮喷光：复用单色宽肩柔光锥贴图，两侧与外弧皆纯净平滑消融、无生硬扇边与脏灰外缘。 */
function softFanCone(
  c: CanvasRenderingContext2D,
  ox: number, oy: number,
  angle: number, length: number, halfWidth: number,
  color: string, alpha: number,
): void {
  if (alpha <= 0.01 || length < 4 || halfWidth < 2) return;
  const tex = getSoftConeTex(color, 0.16);
  if (!tex) return;
  const a = Math.min(0.56, alpha);
  c.save();
  c.translate(ox, oy);
  c.rotate(angle - Math.PI / 2);
  c.globalCompositeOperation = 'screen';
  c.globalAlpha = a;
  c.drawImage(tex, -halfWidth, 0, halfWidth * 2, length);
  c.restore();
}

/** 居中锐利刀光斩（直接穿透目标中心 cx, cy，两头尖、中间宽，双层外晕 + 白热刃芯）。 */
function drawBladeSlash(
  c: CanvasRenderingContext2D,
  cx: number, cy: number,
  len: number, rot: number, curve: number,
  color: string, core: string, alpha: number, width = 14,
): void {
  if (alpha <= 0.01 || len <= 2) return;
  const half = len * 0.5;
  c.save();
  c.translate(cx, cy);
  c.rotate(rot);
  c.globalCompositeOperation = 'lighter';
  const drawCrescent = (w: number, fill: string, a: number) => {
    c.globalAlpha = a;
    c.fillStyle = fill;
    c.beginPath();
    c.moveTo(-half, 0);
    c.quadraticCurveTo(0, curve - w, half, 0);
    c.quadraticCurveTo(0, curve + w * 0.55, -half, 0);
    c.closePath();
    c.fill();
  };
  drawCrescent(width * 1.45, color, alpha * 0.45);
  drawCrescent(width * 0.85, color, alpha * 0.82);
  drawCrescent(width * 0.38, core, alpha * 0.98);
  c.restore();
}

function drawRing(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha: number, width = 3, squash = 0.34): void {
  if (alpha <= 0.01 || r <= 1) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = alpha;
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.ellipse(x, y, r, r * squash, 0, 0, Math.PI * 2);
  c.stroke();
  c.restore();
}

function drawSonicArc(
  c: CanvasRenderingContext2D,
  x: number, y: number, r: number,
  a0: number, a1: number,
  color: string, alpha: number, width = 5,
): void {
  if (alpha <= 0.01 || r <= 1) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.lineCap = 'round';
  c.globalAlpha = alpha * 0.55;
  c.strokeStyle = color;
  c.lineWidth = width * 2.2;
  c.beginPath();
  c.arc(x, y, r, a0, a1);
  c.stroke();
  c.globalAlpha = alpha * 0.92;
  c.strokeStyle = '#fff8fc';
  c.lineWidth = Math.max(1.5, width * 0.55);
  c.beginPath();
  c.arc(x, y, r, a0, a1);
  c.stroke();
  c.restore();
}

/** 渐变月牙斩击弧（双层柔和加色外晕 + 锐利亮白刃芯）。 */
function drawSlashArc(
  c: CanvasRenderingContext2D,
  cx: number, cy: number,
  rx: number, ry: number,
  rot: number, a0: number, a1: number,
  color: string, core: string, alpha: number, thick = 14,
): void {
  if (alpha <= 0.01) return;
  c.save();
  c.translate(cx, cy);
  c.rotate(rot);
  c.globalCompositeOperation = 'lighter';
  c.lineCap = 'round';
  const steps = 12;
  for (let i = 0; i < steps; i++) {
    const f0 = i / steps, f1 = (i + 1) / steps;
    const mid = (f0 + f1) * 0.5;
    const taper = Math.sin(mid * Math.PI);
    const s0 = a0 + (a1 - a0) * f0;
    const s1 = a0 + (a1 - a0) * f1;
    c.globalAlpha = alpha * 0.55 * taper;
    c.strokeStyle = color;
    c.lineWidth = thick * 1.9 * taper;
    c.beginPath();
    c.ellipse(0, 0, rx, ry, 0, s0, s1);
    c.stroke();
    c.globalAlpha = alpha * 0.95 * taper;
    c.strokeStyle = core;
    c.lineWidth = Math.max(1.5, thick * 0.55 * taper);
    c.beginPath();
    c.ellipse(0, 0, rx, ry, 0, s0, s1);
    c.stroke();
  }
  c.restore();
}

function drawNote(c: CanvasRenderingContext2D, x: number, y: number, sc: number, color: string, alpha: number, rot = 0): void {
  if (alpha <= 0.01) return;
  softGlow(c, x, y, 22 * sc, color, alpha * 0.78);
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(sc, sc);
  c.globalAlpha = alpha;
  c.fillStyle = '#fff9f2';
  c.beginPath();
  c.ellipse(0, 0, 7, 5, -0.35, 0, Math.PI * 2);
  c.fill();
  c.fillRect(5, -18, 2.3, 18);
  c.beginPath();
  c.moveTo(7, -18);
  c.quadraticCurveTo(15, -14, 13, -7);
  c.quadraticCurveTo(11, -12, 7, -13);
  c.fill();
  c.restore();
}

function drawStarSpark(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha: number, rot = 0): void {
  if (alpha <= 0.01 || r <= 1) return;
  softGlow(c, x, y, r * 1.7, color, alpha * 0.55);
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = alpha;
  c.fillStyle = '#fffdf8';
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4;
    const rr = i % 2 === 0 ? r : r * 0.24;
    const px = Math.cos(ang) * rr, py = Math.sin(ang) * rr;
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.closePath();
  c.fill();
  c.restore();
}

function drawPickShape(c: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number, color: string, alpha: number): void {
  if (alpha <= 0.01) return;
  softGlow(c, x, y, r * 2.4, color, alpha * 0.85);
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = alpha;
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(0, -r);
  c.quadraticCurveTo(r * 1.05, -r * 0.25, 0, r * 1.15);
  c.quadraticCurveTo(-r * 1.05, -r * 0.25, 0, -r);
  c.closePath();
  c.fill();
  c.fillStyle = '#ffffff';
  c.globalAlpha = alpha * 0.85;
  c.beginPath();
  c.moveTo(0, -r * 0.55);
  c.quadraticCurveTo(r * 0.55, -r * 0.1, 0, r * 0.62);
  c.quadraticCurveTo(-r * 0.55, -r * 0.1, 0, -r * 0.55);
  c.closePath();
  c.fill();
  c.restore();
}

function drawJaggedBolt(
  c: CanvasRenderingContext2D,
  x0: number, y0: number, x1: number, y1: number,
  seed: number, amp: number, segs: number,
  color: string, alpha: number, width = 3,
): void {
  if (alpha <= 0.01) return;
  const rnd = makeRng(seed);
  const dx = x1 - x0, dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  const pts: [number, number][] = [[x0, y0]];
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const off = (rnd() - 0.5) * 2 * amp * Math.sin(t * Math.PI);
    pts.push([x0 + dx * t + nx * off, y0 + dy * t + ny * off]);
  }
  pts.push([x1, y1]);
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.beginPath();
  pts.forEach(([px, py], i) => { if (i === 0) c.moveTo(px, py); else c.lineTo(px, py); });
  c.globalAlpha = alpha * 0.5;
  c.strokeStyle = color;
  c.lineWidth = width * 2.8;
  c.stroke();
  c.globalAlpha = alpha * 0.95;
  c.strokeStyle = '#fff9f2';
  c.lineWidth = Math.max(1.2, width * 0.75);
  c.stroke();
  c.restore();
}

function drawSpeedLines(
  c: CanvasRenderingContext2D,
  cx: number, cy: number, dir: number,
  count: number, spreadY: number, len: number,
  color: string, alpha: number, k: number, seed: number,
): void {
  if (alpha <= 0.01) return;
  const rnd = makeRng(seed);
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const yy = cy + (rnd() - 0.5) * spreadY;
    const ox = (rnd() - 0.5) * 70 + dir * k * 90;
    const ll = len * (0.65 + rnd() * 0.55);
    const x0 = cx + ox - dir * ll * 0.5;
    const x1 = cx + ox + dir * ll * 0.5;
    const g = c.createLinearGradient(x0, yy, x1, yy);
    g.addColorStop(0, rgbaStr(color, 0));
    g.addColorStop(0.55, color);
    g.addColorStop(1, '#ffffff');
    c.globalAlpha = alpha * (0.5 + rnd() * 0.5);
    c.strokeStyle = g;
    c.lineWidth = 1.8 + rnd() * 2.4;
    c.beginPath();
    c.moveTo(x0, yy);
    c.lineTo(x1, yy - dir * 5);
    c.stroke();
  }
  c.restore();
}

function drawGlowstickSea(
  c: CanvasRenderingContext2D,
  centerX: number, span: number, count: number,
  age: number, alpha: number, colors: readonly string[],
): void {
  if (alpha <= 0.01) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < count; i++) {
    const f = count > 1 ? i / (count - 1) - 0.5 : 0;
    const x = centerX + f * span;
    const sway = Math.sin(age * 9 + i * 1.15) * 0.32;
    const col = colors[i % colors.length];
    const h = 24 + (i % 3) * 6;
    const baseY = FLOOR - 4 - (i % 2) * 8;
    const tipX = x + Math.sin(sway) * h;
    const tipY = baseY - Math.cos(sway) * h;
    softGlow(c, tipX, tipY, 16, col, alpha * 0.65);
    c.globalAlpha = alpha * 0.85;
    c.strokeStyle = col;
    c.lineWidth = 4.2;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x, baseY);
    c.lineTo(tipX, tipY);
    c.stroke();
    c.globalAlpha = alpha;
    c.strokeStyle = '#ffffff';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(x, baseY);
    c.lineTo(tipX, tipY);
    c.stroke();
  }
  c.restore();
}

export class CardVfx {
  private bursts: Burst[] = [];
  private relics = new Set<RelicId>();
  private noise = 0;
  private age = 0;
  private speakerPulse = 0;
  private battleState: AmbientBattleState = {
    stances: 0, hasOutfit: false, hasSession: false, hasSpot: false, hasDrill: false, goldMicReady: false, playerX: 230,
  };

  setAmbient(relics: Set<RelicId>, noise: number): void {
    this.relics = relics;
    this.noise = noise;
  }

  setBattleState(state: AmbientBattleState): void {
    this.battleState = state;
  }

  spawn(
    id: CardFxId,
    actorX: number,
    targetXs: number[],
    opts: { primaryX?: number; power?: number; hits?: number; dur?: number } = {},
  ): void {
    const power = opts.power ?? 1;
    const hits = opts.hits ?? 1;
    const dur = opts.dur ?? fxDuration(id, hits, power).dur;
    if (id === 'speaker-wall') this.speakerPulse = 1;
    const txs = targetXs.length ? targetXs : [opts.primaryX ?? W * 0.65];
    const primaryX = opts.primaryX ?? txs[0] ?? W * 0.65;
    this.bursts.push({
      id, t: 0, dur, actorX, primaryX, targetXs: txs, power, hits,
      seed: Math.floor(Math.random() * 100000),
    });
  }

  step(dt: number): void {
    this.age += dt;
    if (this.speakerPulse > 0) this.speakerPulse = Math.max(0, this.speakerPulse - dt * 2.5);
    let w = 0;
    for (let i = 0; i < this.bursts.length; i++) {
      const b = this.bursts[i];
      b.t += dt;
      if (b.t < b.dur) this.bursts[w++] = b;
    }
    this.bursts.length = w;
  }

  clear(): void {
    this.bursts = [];
    this.speakerPulse = 0;
  }

  /** 背景层（角色身后）：常驻藏品/能力场效 + 舞台聚光束与幕光。 */
  drawBack(c: CanvasRenderingContext2D, images: ImageCache): void {
    const bs = this.battleState;

    // 1. 失真音箱塔或高杂讯：远景音箱塔剪影 + 顶部红点脉冲
    if (this.relics.has('broken-tower') || this.noise >= 60) {
      const tower = images.get('/musou/objects/giant-tower.png');
      const alpha = this.relics.has('broken-tower') ? 0.34 : 0.18;
      if (tower?.naturalWidth) {
        const th = 280;
        const tw = (tower.naturalWidth / tower.naturalHeight) * th;
        c.save();
        c.globalAlpha = alpha;
        c.drawImage(tower, W * 0.5 - tw * 0.5, FLOOR - th + 12, tw, th);
        c.restore();
      }
      const pulse = 0.5 + 0.5 * Math.sin(this.age * 4.5);
      softGlow(c, W * 0.5, FLOOR - 262, 22 + pulse * 10, '#ff3b7f', 0.45 * alpha * 2);
    }

    // 2. 超载返听墙：场地左右两侧浮现音箱
    if (this.relics.has('speaker-wall')) {
      const sp = images.get('/musou/objects/prop-speaker.png');
      const sc = 1 + this.speakerPulse * 0.18;
      for (const [sx, flip] of [[78, 1], [W - 78, -1]] as const) {
        softGlow(c, sx, FLOOR - 42, 48 + this.speakerPulse * 28, '#f5b63d', 0.25 + this.speakerPulse * 0.35);
        if (sp?.naturalWidth) {
          const w = 74 * sc, h = (sp.naturalHeight / sp.naturalWidth) * w;
          c.save();
          c.globalAlpha = 0.72 + this.speakerPulse * 0.25;
          c.translate(sx, FLOOR - h * 0.5);
          c.scale(flip, 1);
          c.drawImage(sp, -w * 0.5, -h * 0.5, w, h);
          c.restore();
        }
      }
    }

    // 3. 铁壁军鼓 / 生效架势：主角身前柔光护幕
    if (this.relics.has('wall-matrix')) {
      softBeam(c, bs.playerX + 42, FLOOR - 190, FLOOR + 6, 16, 26, '#5cc8ff', 0.34);
    } else if (bs.stances > 0) {
      const pulse = 0.7 + 0.3 * Math.sin(this.age * 4.2);
      drawSonicArc(c, bs.playerX + 22, FLOOR - 84, 58, -0.78, 0.78, '#b48cff', 0.22 * pulse, 3);
    }

    // 4. 稀有能力牌常驻柔光（克制低透明，不抢主角主体）
    if (bs.hasOutfit) {
      const p = 0.65 + 0.35 * Math.sin(this.age * 3.4);
      softGlow(c, bs.playerX, FLOOR - 82, 76, '#5cc8ff', 0.14 * p);
      for (let i = 0; i < 4; i++) {
        const ang = this.age * 1.4 + (i * Math.PI) / 2;
        const sx = bs.playerX + Math.cos(ang) * 44;
        const sy = FLOOR - 90 + Math.sin(ang * 1.3) * 44;
        drawStarSpark(c, sx, sy, 4.5, '#f5c24c', 0.36 * (0.6 + 0.4 * Math.sin(this.age * 5 + i)), ang);
      }
    }
    if (bs.hasSession) {
      const p = 0.65 + 0.35 * Math.sin(this.age * 3.8);
      drawRing(c, bs.playerX, FLOOR - 6, 62 + p * 6, '#ff6ea5', 0.22 * p, 2);
      drawRing(c, bs.playerX, FLOOR - 6, 46 + p * 4, '#72d2ff', 0.22 * p, 1.8);
    }
    if (bs.goldMicReady) {
      const p = 0.6 + 0.4 * Math.sin(this.age * 6.5);
      softGlow(c, bs.playerX, FLOOR - 10, 68, '#f5c24c', 0.24 * p);
      drawRing(c, bs.playerX, FLOOR - 8, 52 + p * 12, '#ffd97a', 0.34 * p, 2.2);
    }

    // 5. 爆发特效（背景光束 / 幕光 / 远景灯架层）
    for (const b of this.bursts) {
      const k = clamp01(b.t / b.dur);
      const env = Math.sin(k * Math.PI);
      const tx0 = b.primaryX;

      switch (b.id) {
        case 'gold-mic': {
          softBeam(c, b.actorX, -20, FLOOR + 12, 44, 132, '#f5c24c', env * 0.54);
          softBeam(c, W * 0.5, -20, FLOOR + 12, 64, 190, '#ff6ea5', env * 0.42);
          break;
        }
        case 'all-stage-pass': {
          const cols = ['#ff5d9e', '#5cc8ff', '#f5b63d'];
          cols.forEach((col, i) => {
            softBeam(c, W * (0.26 + i * 0.24), -20, FLOOR + 12, 36, 108, col, env * 0.50);
          });
          break;
        }
        case 'chorus-wave': {
          const isEcho = b.power >= 2;
          softBeam(c, b.actorX, -20, FLOOR + 12, 52, 148, isEcho ? '#ff6ea8' : '#5cc8ff', env * 0.50);
          angledBeam(c, 110, -30, W * 0.48, FLOOR + 10, 32, 114, '#f5c24c', env * 0.38);
          angledBeam(c, W - 110, -30, W * 0.72, FLOOR + 10, 32, 120, isEcho ? '#ff6ea5' : '#5cc8ff', env * 0.36);
          break;
        }
        case 'broken-tower': {
          for (const tx of b.targetXs) {
            softBeam(c, tx, -20, FLOOR + 10, 34, 96, '#ff4585', env * 0.56);
          }
          break;
        }
        case 'card-solo': {
          const wScale = 0.9 + Math.min(4, b.power) * 0.16;
          const pulse = 0.92 + 0.08 * Math.sin(k * Math.PI * Math.max(4, b.hits));
          softBeam(c, b.actorX, -20, FLOOR + 14, 48 * wScale, 136 * wScale, '#ff6ea8', env * 0.56 * pulse);
          break;
        }
        case 'card-encore': {
          const boost = b.power >= 2 ? 1.15 : 1;
          angledBeam(c, b.actorX - 165, -30, b.actorX, FLOOR + 10, 36, 108 * boost, '#f5c24c', env * 0.44);
          angledBeam(c, b.actorX + 165, -30, b.actorX, FLOOR + 10, 36, 108 * boost, '#ff6ea5', env * 0.44);
          break;
        }
        case 'card-spot': {
          if (b.power >= 2) {
            // 每回合触发：主目标炽热追光柱 + 其余易伤目标淡金扫光
            for (const tx of b.targetXs) {
              if (tx === tx0) {
                softBeam(c, tx, -20, FLOOR + 12, 42, 114, '#ff9c42', env * 0.56);
              } else {
                angledBeam(c, W * 0.55, -30, tx, FLOOR + 10, 24, 68, '#f5c24c', env * 0.36);
              }
            }
          } else {
            // 初次打出：顶灯双束扫过全场舞台
            const sweepX = W * (0.42 + 0.36 * Math.sin(k * Math.PI));
            angledBeam(c, W * 0.25, -30, sweepX, FLOOR + 10, 36, 108, '#f5c24c', env * 0.50);
            angledBeam(c, W * 0.82, -30, W - sweepX * 0.62, FLOOR + 10, 30, 88, '#ff9c42', env * 0.40);
          }
          break;
        }
        case 'card-spot-strike': {
          softBeam(c, tx0, -20, FLOOR + 12, 36, 98, '#f5c24c', env * 0.54);
          break;
        }
        case 'card-outfit': {
          const a = b.power >= 2 ? 0.42 : 0.54;
          softBeam(c, b.actorX, -20, FLOOR + 12, 42, 118, '#5cc8ff', env * a);
          break;
        }
        case 'card-bow': {
          // 舞台左侧柔和玫瑰幕光缓缓拂过（纯色相宽肩滤色，外缘纯净消融）
          const sweep = 0.25 + 0.75 * Math.sin(k * Math.PI);
          const g = c.createLinearGradient(0, 0, W * 0.48, 0);
          g.addColorStop(0, rgbaStr('#ff6ea5', 0.34 * sweep));
          g.addColorStop(0.42, rgbaStr('#ff6ea5', 0.26 * sweep));
          g.addColorStop(0.76, rgbaStr('#ff6ea5', 0.10 * sweep));
          g.addColorStop(1, rgbaStr('#ff6ea5', 0));
          c.save();
          c.globalCompositeOperation = 'screen';
          c.fillStyle = g;
          c.fillRect(0, 0, W * 0.48, FLOOR + 12);
          c.restore();
          softBeam(c, b.actorX, -20, FLOOR + 12, 44, 122, '#62e59a', env * 0.48);
          break;
        }
        case 'card-drill': {
          // 排练室加练：炽暖垂直强化光柱（与串场 MC 的斜射聚光明显拉开区分）
          const a = b.power >= 2 ? 0.42 : 0.56;
          softBeam(c, b.actorX, FLOOR - 290, FLOOR + 12, 44, 108, '#ff8a3d', env * a);
          break;
        }
        case 'card-mc': {
          // 串场 MC：右上斜照暖金聚光灯
          angledBeam(c, b.actorX + 135, -30, b.actorX - 6, FLOOR + 12, 42, 122, '#f5c24c', env * 0.54);
          break;
        }
        case 'card-session': {
          if (b.power >= 2) {
            const sx = Math.max(60, b.actorX - 92);
            softBeam(c, sx, FLOOR - 290, FLOOR + 10, 32, 78, '#ff6ea8', env * 0.48);
            softBeam(c, b.actorX, FLOOR - 290, FLOOR + 10, 36, 86, '#5cc8ff', env * 0.46);
          } else {
            softBeam(c, b.actorX, FLOOR - 290, FLOOR + 10, 42, 112, '#ff6ea8', env * 0.48);
          }
          break;
        }
        case 'card-snack': {
          softBeam(c, b.actorX, FLOOR - 290, FLOOR + 12, 38, 102, '#5ce092', env * 0.52);
          break;
        }
        case 'cue-swap': {
          const rig = images.get('/musou/objects/prop-rig.png');
          if (rig?.naturalWidth) {
            const rw = 160, rh = (rig.naturalHeight / rig.naturalWidth) * rw;
            c.save();
            c.globalAlpha = env * 0.72;
            c.drawImage(rig, W * 0.62 - rw * 0.5, 6, rw, rh);
            c.restore();
          }
          for (let i = 0; i < b.targetXs.length; i++) {
            const tx = b.targetXs[i];
            const col = i % 2 === 0 ? '#5cc8ff' : '#f5b63d';
            angledBeam(c, W * 0.62, 34, tx, FLOOR + 10, 24, 78, col, env * 0.52);
          }
          break;
        }
        case 'boss-duet': {
          b.targetXs.forEach((tx, i) => {
            softBeam(c, tx, -20, FLOOR + 12, 38, 102, i % 2 === 0 ? '#f5c24c' : '#ff6ea5', env * 0.52);
          });
          break;
        }
        case 'boss-relay': {
          softBeam(c, b.actorX, -20, FLOOR + 12, 36, 96, '#5cc8ff', env * 0.52);
          break;
        }
        case 'relic-harmony': {
          softBeam(c, b.actorX, -20, FLOOR + 12, 42, 114, '#ff6ea8', env * 0.50);
          break;
        }
        case 'relic-jam': {
          softBeam(c, tx0, -20, FLOOR + 12, 34, 92, '#a778ff', env * 0.52);
          break;
        }
      }
    }
  }

  /** 前景层（角色身前）：音浪、挥击、弹道、礼炮彩带、鼓点、电波与舞台道具演出。 */
  drawFront(c: CanvasRenderingContext2D, images: ImageCache): void {
    const wave = images.get('/musou/slam-shockwave.webp');
    const rig = images.get('/musou/objects/prop-rig.png');
    const fire = images.get('/musou/objects/rare-fire.png');
    const sp = images.get('/musou/objects/prop-speaker.png');
    const mega = images.get('/musou/objects/supply-mega.png');
    const drink = images.get('/musou/objects/supply-drink.png');
    const crate = images.get('/musou/objects/prop-crate.png');

    for (const b of this.bursts) {
      const k = clamp01(b.t / b.dur);
      const env = Math.sin(k * Math.PI);
      const tx0 = b.primaryX;
      const dir = Math.sign(tx0 - b.actorX) || 1;
      const torsoY = FLOOR - 84;

      switch (b.id) {
        /* ==================== 既有 16 藏品（含 bug 修复与精修） ==================== */
        case 'speaker-wall': {
          for (const sx of [96, W - 96]) {
            drawRing(c, sx, FLOOR - 30, 35 + k * 140, '#f5b63d', (1 - k) * 0.85, 4);
            if (wave?.naturalWidth) {
              const sz = 60 + k * 150;
              c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (1 - k) * 0.75;
              c.drawImage(wave, sx - sz / 2, FLOOR - sz * 0.35, sz, sz * 0.55);
              c.restore();
            }
          }
          for (const tx of b.targetXs) softGlow(c, tx, FLOOR - 65, 62 * env, '#f5b63d', env * 0.46);
          break;
        }

        case 'tele-cannon': {
          softBeam(c, tx0, -20, FLOOR + 10, 36, 92, '#f5c24c', env * 0.56);
          drawRing(c, tx0, FLOOR - 6, 20 + k * 115, '#ffe08a', (1 - k) * 0.9, 3.5);
          for (const tx of b.targetXs) {
            if (tx === tx0) continue;
            softBeam(c, tx, FLOOR - 260, FLOOR + 8, 24, 62, '#5cc8ff', env * 0.44);
          }
          break;
        }

        case 'note-storm': {
          for (let i = 0; i < 6; i++) {
            const delay = i * 0.07;
            const pk = clamp01((k - delay) / (1 - delay * 0.82));
            if (pk <= 0 || pk >= 1) continue;
            const arc = Math.sin(pk * Math.PI) * (54 + (i % 3) * 32);
            const nx = b.actorX + (tx0 - b.actorX) * pk;
            const ny = FLOOR - 90 - arc + (i % 2 ? 18 : -18);
            drawNote(c, nx, ny, 1.05, i % 2 ? '#ff6ea5' : '#f5b63d', Math.sin(pk * Math.PI), (pk - 0.5) * 0.4);
          }
          if (k > 0.34) {
            const ik = clamp01((k - 0.34) / 0.52);
            drawRing(c, tx0, FLOOR - 10, 18 + ik * 82, '#ffd97a', (1 - ik) * 0.8, 3);
          }
          break;
        }

        case 'drop-rig': {
          const dropK = Math.min(1, k / 0.46);
          const y = -80 + (FLOOR - 35 + 80) * (dropK * dropK);
          if (rig?.naturalWidth) {
            const rw = 152, rh = (rig.naturalHeight / rig.naturalWidth) * rw;
            c.save();
            c.globalAlpha = k < 0.82 ? 0.95 : (1 - k) * 5;
            c.drawImage(rig, tx0 - rw * 0.5, y - rh * 0.8, rw, rh);
            c.restore();
          }
          if (k >= 0.45) {
            const sk = (k - 0.45) / 0.55;
            drawRing(c, tx0, FLOOR - 6, 30 + sk * 185, '#a6eeff', (1 - sk) * 0.92, 4.2);
            softGlow(c, tx0, FLOOR - 18, 95 * (1 - sk), '#5cc8ff', (1 - sk) * 0.50);
            if (wave?.naturalWidth) {
              const sz = 90 + sk * 225;
              c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (1 - sk) * 0.82;
              c.drawImage(wave, tx0 - sz / 2, FLOOR - sz * 0.35, sz, sz * 0.55);
              c.restore();
            }
          }
          break;
        }

        case 'wall-matrix': {
          drawRing(c, b.actorX + 28, FLOOR - 75, 40 + k * 140, '#8b5cf6', (1 - k) * 0.85, 4);
          softGlow(c, b.actorX + 36, FLOOR - 75, 85 * env, '#5cc8ff', env * 0.48);
          break;
        }

        case 'shield-speaker': {
          if (sp?.naturalWidth) {
            const w = 68, h = (sp.naturalHeight / sp.naturalWidth) * w;
            c.save(); c.globalAlpha = env * 0.95;
            c.drawImage(sp, b.actorX + 34, FLOOR - h - 14, w, h);
            c.restore();
          }
          const flyK = clamp01(k / 0.65);
          const px = b.actorX + 68 + (tx0 - b.actorX - 68) * flyK;
          if (flyK < 1) {
            softGlow(c, px, FLOOR - 74, 42 * env, '#5cc8ff', env * 0.52);
            drawSonicArc(c, px - 10, FLOOR - 74, 28, -0.9, 0.9, '#9fe3ff', env * 0.92, 4.5);
          } else {
            const ik = (k - 0.65) / 0.35;
            drawRing(c, tx0, FLOOR - 12, 18 + ik * 86, '#9fe3ff', (1 - ik) * 0.85, 3);
          }
          break;
        }

        case 'burn-furnace': {
          const rnd = makeRng(b.seed);
          for (const tx of b.targetXs) {
            softBeam(c, tx, FLOOR - 310, FLOOR + 10, 36, 92, '#ff6d2e', env * 0.52);
            if (fire?.naturalWidth) {
              const fw = 120 * (0.8 + k * 0.4), fh = (fire.naturalHeight / fire.naturalWidth) * fw;
              c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = env * 0.9;
              c.drawImage(fire, tx - fw * 0.5, FLOOR - fh + 14, fw, fh);
              c.restore();
            }
            for (let i = 0; i < 8; i++) {
              const ang = (i / 8) * Math.PI * 2 + rnd() * 0.4;
              const dist = 16 + k * (74 + rnd() * 34);
              const px = tx + Math.cos(ang) * dist;
              const py = FLOOR - 115 + Math.sin(ang) * dist * 0.72 + k * k * 28;
              softGlow(c, px, py, 9, i % 2 ? '#f5c24c' : '#ff5d9e', (1 - k) * 0.58);
            }
          }
          break;
        }

        case 'echo-spread': {
          // 修复：从源目标 primaryX 向所有传染目标 targetXs 拉出电弧
          c.save();
          c.globalCompositeOperation = 'lighter';
          c.lineCap = 'round';
          for (const tx of b.targetXs) {
            if (Math.abs(tx - tx0) < 4) continue;
            const mx = (tx0 + tx) / 2;
            const my = FLOOR - 155 - Math.abs(tx - tx0) * 0.24;
            c.globalAlpha = env * 0.45;
            c.strokeStyle = '#d978ff';
            c.lineWidth = 8;
            c.beginPath();
            c.moveTo(tx0, torsoY);
            c.quadraticCurveTo(mx, my, tx, torsoY);
            c.stroke();
            c.globalAlpha = env * 0.95;
            c.strokeStyle = '#ffe8ff';
            c.lineWidth = 2.4;
            c.beginPath();
            c.moveTo(tx0, torsoY);
            c.quadraticCurveTo(mx, my, tx, torsoY);
            c.stroke();
            softGlow(c, tx, torsoY, 46 * env, '#ff6ec7', env * 0.75);
            drawRing(c, tx, FLOOR - 8, 14 + k * 64, '#d978ff', (1 - k) * 0.78, 2.5);
          }
          softGlow(c, tx0, torsoY, 38 * env, '#d978ff', env * 0.7);
          c.restore();
          break;
        }

        case 'overdrive-judge': {
          for (const tx of b.targetXs) {
            drawBladeSlash(c, tx, torsoY, 152, -0.68, -14, '#ff3b7f', '#fff3f8', env * 0.98, 15);
            drawBladeSlash(c, tx, torsoY, 138, 0.68, 14, '#f5b63d', '#fffbe6', env * 0.92, 12);
            drawStarSpark(c, tx, torsoY, 22 * env, '#ff85b3', env * 0.95, k * 2);
            softGlow(c, tx, torsoY, 58 * env, '#ff6ea5', env * 0.48);
          }
          break;
        }

        case 'static-radio': {
          for (const tx of b.targetXs) {
            softBeam(c, tx, -20, FLOOR + 10, 22, 58, '#f5b63d', env * 0.48);
            drawJaggedBolt(c, tx, 0, tx, FLOOR - 12, b.seed + Math.floor(k * 6), 24, 10, '#f5b63d', env * 0.95, 3.6);
            drawRing(c, tx, FLOOR - 8, 16 + k * 92, '#ffe08a', (1 - k) * 0.88, 3);
          }
          break;
        }

        case 'blood-encore': {
          drawRing(c, b.actorX, FLOOR - 14, 24 + k * 96, '#ff4d88', (1 - k) * 0.88, 3.4);
          drawRing(c, b.actorX, FLOOR - 54, 18 + k * 76, '#7af0a8', (1 - k) * 0.85, 2.6);
          softGlow(c, b.actorX, torsoY, 62 * env, '#ff6ea5', env * 0.48);
          for (let i = 0; i < 6; i++) {
            const ang = (i / 6) * Math.PI * 2 + k * 2.2;
            const px = b.actorX + Math.cos(ang) * (24 + k * 28);
            const py = FLOOR - 42 - k * 82 + Math.sin(ang) * 14;
            drawStarSpark(c, px, py, 6 * env, i % 2 ? '#a6f5b8' : '#ff85b3', env * 0.9, ang);
          }
          break;
        }

        case 'overflow-cap': {
          softBeam(c, b.actorX, FLOOR - 290, FLOOR + 10, 36, 96, '#f5c24c', env * 0.52);
          drawRing(c, b.actorX, FLOOR - 12, 26 + k * 115, '#ffe89c', (1 - k) * 0.9, 3);
          drawRing(c, b.actorX, FLOOR - 24, 14 + k * 82, '#9fe3ff', (1 - k) * 0.75, 2.2);
          break;
        }

        case 'subwoofer-heart': {
          drawRing(c, b.actorX, FLOOR - 16, 40 + k * 145, '#d978ff', (1 - k) * 0.9, 4);
          drawRing(c, tx0, FLOOR - 14, 24 + k * 125, '#ff5d9e', (1 - k) * 0.92, 3.5);
          if (wave?.naturalWidth) {
            const sz = 75 + k * 175;
            c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (1 - k) * 0.85;
            c.drawImage(wave, tx0 - sz / 2, FLOOR - sz * 0.35, sz, sz * 0.55);
            c.restore();
          }
          softGlow(c, tx0, FLOOR - 68, 66 * env, '#ff6ea5', env * 0.48);
          break;
        }

        case 'relic-harmony': {
          drawRing(c, b.actorX, FLOOR - 10, 26 + k * 104, '#ff85b3', (1 - k) * 0.85, 3);
          drawSonicArc(c, b.actorX + 24, torsoY, 46 + k * 56, -0.85, 0.85, '#ffd97a', (1 - k) * 0.85, 4);
          for (let i = 0; i < 4; i++) {
            const pk = clamp01(k * 1.4 - i * 0.14);
            if (pk <= 0 || pk >= 1) continue;
            drawNote(c, b.actorX + 24 + (tx0 - b.actorX) * pk * 0.65, torsoY - 22 - Math.sin(pk * Math.PI) * 34 + (i % 2 ? 12 : -12), 0.9, i % 2 ? '#ff6ea5' : '#ffd97a', Math.sin(pk * Math.PI));
          }
          break;
        }

        case 'relic-jam': {
          drawJaggedBolt(c, b.actorX + 40, torsoY - 12, tx0, torsoY, b.seed + Math.floor(k * 5), 22, 11, '#b48cff', env * 0.95, 3.8);
          drawBladeSlash(c, tx0, torsoY, 165, -0.52, -16, '#ff4d94', '#fff5fc', env * 0.98, 16);
          drawBladeSlash(c, tx0, torsoY, 120, 0.75, 10, '#72d2ff', '#ffffff', env * 0.86, 10);
          drawStarSpark(c, tx0, torsoY, 26 * env, '#ffd6ff', env * 0.95, k * 2.5);
          drawRing(c, tx0, FLOOR - 8, 22 + k * 115, '#72d2ff', (1 - k) * 0.9, 3.2);
          break;
        }

        case 'relic-boost': {
          const col = b.power === 3 ? '#ff85b3' : b.power === 2 ? '#ffd97a' : '#72d2ff';
          drawRing(c, b.actorX, FLOOR - 10, 22 + k * 74, col, (1 - k) * 0.88, 2.8);
          softGlow(c, b.actorX, torsoY, 54 * env, col, env * 0.62);
          for (let i = 0; i < 4; i++) {
            const ang = (i / 4) * Math.PI * 2 + k * 2;
            drawStarSpark(c, b.actorX + Math.cos(ang) * 34, torsoY - k * 42 + Math.sin(ang) * 14, 6.5 * env, col, env * 0.92, ang);
          }
          break;
        }

        /* ==================== P0 通用攻击牌 / 群体异常牌 / 稀有核心牌 ==================== */
        case 'card-solo': {
          // 即兴独奏：持续和弦光带 + 密集 X×2 发乐浪音符箭 + 收尾大爆发
          const nBolts = Math.max(2, Math.min(12, b.hits || b.power * 2));
          // 吉他电音弦波连带（中段高能流束）
          const streamEnv = Math.sin(clamp01(k / 0.86) * Math.PI);
          if (streamEnv > 0.05) {
            c.save();
            c.globalCompositeOperation = 'lighter';
            for (let s = 0; s < 2; s++) {
              c.strokeStyle = s === 0 ? '#ff6ea5' : '#ffd97a';
              c.lineWidth = s === 0 ? 5 : 2.2;
              c.globalAlpha = streamEnv * (s === 0 ? 0.42 : 0.72);
              c.beginPath();
              for (let step = 0; step <= 18; step++) {
                const u = step / 18;
                const wx = b.actorX + 26 + (tx0 - b.actorX - 26) * u;
                const wy = torsoY + Math.sin(u * Math.PI * 4 - k * 24 + s * 2.2) * (18 + b.power * 4) * Math.sin(u * Math.PI);
                if (step === 0) c.moveTo(wx, wy); else c.lineTo(wx, wy);
              }
              c.stroke();
            }
            c.restore();
          }
          const spanStart = 0.02, spanEnd = 0.80;
          for (let i = 0; i < nBolts; i++) {
            const tStart = spanStart + (i / Math.max(1, nBolts)) * (spanEnd - spanStart - 0.14);
            const tDur = 0.36;
            const pk = (k - tStart) / tDur;
            if (pk < 0 || pk > 1.38) continue;
            const col = i % 3 === 0 ? '#ff4d94' : i % 3 === 1 ? '#ffd97a' : '#72d2ff';
            const laneY = ((i % 3) - 1) * 30;
            if (pk <= 1) {
              const arc = Math.sin(pk * Math.PI) * (36 + (i % 2) * 26);
              const px = b.actorX + 26 + (tx0 - b.actorX - 26) * pk;
              const py = torsoY + laneY - arc;
              const prevPk = Math.max(0, pk - 0.28);
              const px0 = b.actorX + 26 + (tx0 - b.actorX - 26) * prevPk;
              const py0 = torsoY + laneY - Math.sin(prevPk * Math.PI) * (36 + (i % 2) * 26);
              c.save();
              c.globalCompositeOperation = 'lighter';
              c.lineCap = 'round';
              const g = c.createLinearGradient(px0, py0, px, py);
              g.addColorStop(0, rgbaStr(col, 0));
              g.addColorStop(1, col);
              c.strokeStyle = g;
              c.lineWidth = 8.5;
              c.globalAlpha = 0.82;
              c.beginPath(); c.moveTo(px0, py0); c.lineTo(px, py); c.stroke();
              c.strokeStyle = '#ffffff';
              c.lineWidth = 2.4;
              c.globalAlpha = 0.95;
              c.beginPath(); c.moveTo(px0, py0); c.lineTo(px, py); c.stroke();
              c.restore();
              drawNote(c, px, py, 1.0, col, 0.96, (pk - 0.5) * 0.5);
            } else {
              const ik = (pk - 1) / 0.38;
              softGlow(c, tx0, torsoY + laneY * 0.55, 52 * (1 - ik), col, (1 - ik) * 0.52);
              drawStarSpark(c, tx0, torsoY + laneY * 0.55, 18 * (1 - ik), col, (1 - ik) * 0.95, ik * 2);
              drawRing(c, tx0, torsoY + laneY * 0.55, 14 + ik * 58, col, (1 - ik) * 0.85, 2.6, 0.68);
            }
          }
          // 终拍高潮冲击环
          if (k > 0.62) {
            const fk = (k - 0.62) / 0.38;
            drawRing(c, tx0, FLOOR - 8, 22 + fk * (112 + b.power * 16), '#ff6ea5', (1 - fk) * 0.92, 4);
            drawRing(c, b.actorX, FLOOR - 8, 28 + fk * 98, '#ffd97a', (1 - fk) * 0.74, 2.8);
          }
          break;
        }

        case 'card-roll': {
          // 鼓槌连打：三拍居中交叉鼓点斩击 + 鼓面冲击环 + 迸射星点
          const beats = Math.max(3, b.hits);
          for (let i = 0; i < beats; i++) {
            const bt = 0.06 + (i / beats) * 0.56;
            const bk = (k - bt) / 0.42;
            if (bk <= 0 || bk >= 1) continue;
            const benv = Math.sin(bk * Math.PI);
            const side = i % 2 === 0 ? 1 : -1;
            const col = i === beats - 1 ? '#ff3b7f' : i % 2 === 0 ? '#f5b63d' : '#ff7eb3';
            const oy = (i - 1) * 18;
            drawBladeSlash(c, tx0, torsoY + oy, 138 + i * 14, side * 0.66, side * -12, col, '#fff9ee', benv * 0.98, 14 + i);
            drawRing(c, tx0, torsoY + oy, 16 + bk * 74, col, (1 - bk) * 0.9, 3, 0.56);
            drawStarSpark(c, tx0, torsoY + oy, 18 * benv, col, benv * 0.95, side * bk * 2);
            softGlow(c, tx0, torsoY + oy, 48 * benv, col, benv * 0.48);
          }
          if (k > 0.48) {
            const sk = (k - 0.48) / 0.52;
            drawRing(c, tx0, FLOOR - 8, 22 + sk * 98, '#ffd97a', (1 - sk) * 0.85, 3.2);
          }
          break;
        }

        case 'card-blast': {
          // 音箱冲击：主角身前音箱 + 柔和无硬边扇形低频音浪幕 + 3 道高亮声浪 + 地面冲击波
          const spX = b.actorX + 68;
          if (sp?.naturalWidth) {
            const pop = Math.min(1, k / 0.22);
            const scale = (0.7 + 0.35 * Math.sin(pop * Math.PI * 0.75)) * (k > 0.32 ? 1 + Math.sin((k - 0.32) * 18) * 0.06 * (1 - k) : 1);
            const w = 86 * scale, h = (sp.naturalHeight / sp.naturalWidth) * w;
            c.save();
            c.globalAlpha = k < 0.78 ? Math.min(1, k * 6) * 0.95 : (1 - k) * 4.3;
            c.drawImage(sp, spX - w * 0.5, FLOOR - h + 4, w, h);
            c.restore();
          }
          softGlow(c, spX, FLOOR - 42, 74 * env, '#f5b63d', env * 0.48);
          if (k >= 0.20) {
            const bk = (k - 0.20) / 0.80;
            // 柔边扇形声压场（宽肩纯色滤色，两侧与外缘纯净消融）
            const coneR = 90 + bk * 520;
            softFanCone(c, spX + 12, FLOOR - 64, -0.12, coneR, coneR * 0.46, '#f59b42', (1 - bk) * 0.46);
            for (let i = 0; i < 3; i++) {
              const wk = clamp01(bk * 1.25 - i * 0.14);
              if (wk <= 0 || wk >= 1) continue;
              const r = 42 + wk * 560;
              drawSonicArc(c, spX + 12, FLOOR - 68, r, -0.56, 0.32, i % 2 === 0 ? '#ff5d9e' : '#f5b63d', (1 - wk) * 0.92, 7.5 - i);
            }
            if (wave?.naturalWidth) {
              const sz = 110 + bk * 340;
              c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (1 - bk) * 0.82;
              c.drawImage(wave, spX + bk * 260 - sz * 0.5, FLOOR - sz * 0.34, sz, sz * 0.52);
              c.restore();
            }
            for (const tx of b.targetXs) {
              drawRing(c, tx, FLOOR - 8, 18 + bk * 105, '#ff85b3', (1 - bk) * 0.85, 3.2);
              softGlow(c, tx, torsoY, 58 * (1 - bk), '#f5b63d', (1 - bk) * 0.48);
            }
          }
          break;
        }

        case 'card-swing': {
          // 麦克风挥击：居中扫过敌人的宽月牙弧光 + 击退气浪
          const sk = clamp01((k - 0.08) / 0.65);
          if (sk > 0 && sk < 1) {
            const senv = Math.sin(sk * Math.PI);
            const cx = tx0 - 68;
            const span = 104;
            drawSlashArc(c, cx, torsoY + 4, span, 76, -0.16, -1.28 + sk * 0.35, 0.82 + sk * 0.26, '#ff4d88', '#fff5eb', senv * 0.98, 19);
            drawSlashArc(c, cx + 10, torsoY + 6, span * 0.88, 64, -0.10, -1.05, 0.70, '#f5b63d', '#ffffff', senv * 0.78, 10);
          }
          if (k >= 0.32) {
            const ik = (k - 0.32) / 0.68;
            softGlow(c, tx0, torsoY, 68 * (1 - ik), '#ff6ea5', (1 - ik) * 0.50);
            drawSpeedLines(c, tx0 + 28, torsoY, 1, 6, 84, 78, '#ffd97a', (1 - ik) * 0.88, ik, b.seed);
            drawSonicArc(c, tx0 - 12 + ik * 62, torsoY, 44 + ik * 46, -0.85, 0.85, '#ffd97a', (1 - ik) * 0.85, 4.5);
            drawRing(c, tx0 + ik * 26, FLOOR - 8, 22 + ik * 88, '#ff6ea5', (1 - ik) * 0.82, 3);
          }
          break;
        }

        case 'card-pick': {
          // 拨片飞射：高速旋转发光拨片飞刃 + 曲线拖尾 + 远距抽牌回环
          const hitK = 0.54;
          const fk = clamp01(k / hitK);
          const xStart = b.actorX + 34;
          const xEnd = tx0;
          if (k <= hitK + 0.06) {
            const px = xStart + (xEnd - xStart) * fk;
            const py = torsoY - 12 - Math.sin(fk * Math.PI) * 24;
            const prevFk = Math.max(0, fk - 0.32);
            const px0 = xStart + (xEnd - xStart) * prevFk;
            const py0 = torsoY - 12 - Math.sin(prevFk * Math.PI) * 24;
            c.save();
            c.globalCompositeOperation = 'lighter';
            c.lineCap = 'round';
            const g = c.createLinearGradient(px0, py0, px, py);
            g.addColorStop(0, 'rgba(114,210,255,0)');
            g.addColorStop(0.55, '#72d2ff');
            g.addColorStop(1, '#ff85b3');
            c.strokeStyle = g;
            c.lineWidth = 11;
            c.globalAlpha = 0.78;
            c.beginPath(); c.moveTo(px0, py0); c.lineTo(px, py); c.stroke();
            c.strokeStyle = '#ffffff';
            c.lineWidth = 2.8;
            c.globalAlpha = 0.95;
            c.beginPath(); c.moveTo(px0, py0); c.lineTo(px, py); c.stroke();
            c.restore();
            drawPickShape(c, px, py, 16, k * 24, '#ff5d9e', 0.98);
            drawStarSpark(c, (px + px0) * 0.5, (py + py0) * 0.5, 8, '#9fe3ff', 0.85, k * 6);
          }
          if (k >= hitK - 0.04) {
            const ik = clamp01((k - (hitK - 0.04)) / (1 - (hitK - 0.04)));
            drawStarSpark(c, xEnd, torsoY - 10, 28 * (1 - ik * 0.6), '#72d2ff', (1 - ik) * 0.96, ik * 1.2);
            drawRing(c, xEnd, torsoY - 10, 14 + ik * 76, '#ff6ea5', (1 - ik) * 0.88, 3, 0.75);
            if (b.power >= 2) {
              const rx = xEnd + (b.actorX - xEnd) * ik;
              const ry = torsoY - 24 - Math.sin(ik * Math.PI) * 72;
              drawStarSpark(c, rx, ry, 12, '#ffd97a', Math.sin(ik * Math.PI), ik * 4);
            }
          }
          break;
        }

        case 'card-shout': {
          // 扩音器喊话：主角前上方扩音器 + 紫粉扇形声场 + 3 层扩散声浪
          const mx = b.actorX + 62;
          const my = torsoY - 22;
          if (mega?.naturalWidth) {
            const sc = 1 + Math.sin(k * Math.PI * 3) * 0.06;
            const w = 54 * sc, h = (mega.naturalHeight / mega.naturalWidth) * w;
            c.save();
            c.globalAlpha = env * 0.95;
            c.drawImage(mega, mx - w * 0.45, my - h * 0.5, w, h);
            c.restore();
          }
          const coneR = 70 + k * 490;
          softFanCone(c, mx + 12, my, -0.04, coneR, coneR * 0.48, '#c872ff', env * 0.44);
          for (let i = 0; i < 3; i++) {
            const wk = clamp01(k * 1.32 - i * 0.16);
            if (wk <= 0 || wk >= 1) continue;
            drawSonicArc(c, mx + 12, my, 36 + wk * 510, -0.52, 0.42, i % 2 === 0 ? '#d978ff' : '#ff6ea5', (1 - wk) * 0.92, 6.5 - i);
          }
          for (const tx of b.targetXs) {
            const ik = clamp01((k - 0.25) / 0.75);
            if (ik <= 0) continue;
            drawRing(c, tx, FLOOR - 10, 18 + ik * 80, '#c98aff', (1 - ik) * 0.88, 3);
            softGlow(c, tx, torsoY, 56 * Math.sin(ik * Math.PI), '#c872ff', Math.sin(ik * Math.PI) * 0.44);
          }
          break;
        }

        case 'card-confetti': {
          // 彩带礼炮：礼炮柔边扇形喷光 + 更饱满彩色飘带 + 全体敌人灼烧火星与混乱光环
          const rnd = makeRng(b.seed);
          const cols = ['#ff5d9e', '#f5b63d', '#72d2ff', '#d978ff', '#a6f5b8'];
          // 礼炮喷射柔边扇光
          const fanA = Math.max(0, 1 - k * 1.8);
          if (fanA > 0.02) {
            softFanCone(c, b.actorX + 40, torsoY - 22, -0.70, 210, 118, '#ff7aa8', fanA * 0.50);
          }
          c.save();
          for (let i = 0; i < 32; i++) {
            const spread = rnd();
            const sx = b.actorX + 36;
            const sy = torsoY - 20;
            const targetX = b.targetXs[i % b.targetXs.length] + (rnd() - 0.5) * 150;
            const pk = clamp01(k * (1.1 + rnd() * 0.35));
            const px = sx + (targetX - sx) * (1 - Math.pow(1 - pk, 1.75));
            const peak = 138 + spread * 135;
            const py = sy - Math.sin(pk * Math.PI * 0.86) * peak + pk * pk * 112;
            const rot = rnd() * 6 + k * (4 + rnd() * 5);
            const alpha = pk < 0.82 ? 0.98 : (1 - pk) * 5;
            c.save();
            c.translate(px, py);
            c.rotate(rot);
            c.globalAlpha = clamp01(alpha);
            c.fillStyle = cols[i % cols.length];
            c.fillRect(-7.5, -2.8, 15, 5.6);
            c.restore();
          }
          c.restore();
          if (k > 0.28) {
            const ik = (k - 0.28) / 0.72;
            for (const tx of b.targetXs) {
              drawRing(c, tx, FLOOR - 128, 22 + ik * 28, '#d978ff', (1 - ik) * 0.88, 2.8, 0.38);
              softGlow(c, tx, torsoY, 60 * Math.sin(ik * Math.PI), '#ff8a3d', Math.sin(ik * Math.PI) * 0.46);
              for (let j = 0; j < 5; j++) {
                const ang = j * 1.26 + ik * 4;
                softGlow(c, tx + Math.cos(ang) * 34, torsoY - ik * 48 + Math.sin(ang) * 18, 11, j % 2 ? '#f5c24c' : '#ff6d2e', (1 - ik) * 0.56);
              }
            }
          }
          break;
        }

        case 'card-encore': {
          // 安可：双层金粉返场光环 + 飘升舞台星芒
          drawRing(c, b.actorX, FLOOR - 10, 26 + k * 130, '#ffd97a', (1 - k) * 0.92, 3.8);
          drawRing(c, b.actorX, FLOOR - 10, 14 + k * 96, '#ff6ea5', (1 - k) * 0.88, 2.8);
          for (let i = 0; i < 8; i++) {
            const ang = (i / 8) * Math.PI * 2 + k * 2.6;
            const r = 34 + k * 42;
            const px = b.actorX + Math.cos(ang) * r;
            const py = FLOOR - 34 - k * 125 + Math.sin(ang) * 16;
            drawStarSpark(c, px, py, 8.5 * env, i % 2 ? '#f5c24c' : '#ff6ea5', env * 0.95, ang);
          }
          break;
        }

        case 'card-spot': {
          if (b.power >= 2) {
            // 每回合触发：主目标脚下炽热灼烧光环 + 易伤锁定星环
            drawRing(c, tx0, FLOOR - 8, 20 + k * 96, '#ff8a3d', (1 - k) * 0.9, 3.4);
            drawStarSpark(c, tx0, FLOOR - 150, 14 * env, '#f5c24c', env * 0.95, k * 2);
            for (const tx of b.targetXs) {
              drawRing(c, tx, FLOOR - 10, 16 + k * 66, '#ffd97a', (1 - k) * 0.72, 2.2);
            }
          } else {
            drawRing(c, b.actorX, FLOOR - 10, 24 + k * 88, '#ffd97a', (1 - k) * 0.85, 2.8);
            for (const tx of b.targetXs) {
              drawRing(c, tx, FLOOR - 10, 18 + k * 56, '#ffd97a', (1 - k) * 0.6, 2);
            }
          }
          break;
        }

        case 'card-spot-strike': {
          // 舞台追光赋予首张角色攻击破防闪裂（居中十字金光刃）
          drawStarSpark(c, tx0, torsoY, 44 * env, '#f5c24c', env * 0.98, 0);
          drawBladeSlash(c, tx0, torsoY, 168, -0.78, -10, '#f5c24c', '#fff7e0', env * 0.98, 14);
          drawBladeSlash(c, tx0, torsoY, 128, Math.PI / 2, 0, '#ff9c42', '#fff7e0', env * 0.85, 9);
          drawRing(c, tx0, FLOOR - 8, 22 + k * 108, '#ffd97a', (1 - k) * 0.9, 3.2);
          break;
        }

        case 'card-outfit': {
          // 打歌服：星尘螺旋光带 + 冰青星光盾环
          const count = b.power >= 2 ? 6 : 12;
          for (let i = 0; i < count; i++) {
            const ang = (i / count) * Math.PI * 2 + k * 4.5;
            const r = (b.power >= 2 ? 42 : 52) * (0.85 + 0.25 * Math.sin(k * Math.PI));
            const px = b.actorX + Math.cos(ang) * r;
            const py = FLOOR - 26 - ((k * 1.15 + i / count) % 1) * 140;
            drawStarSpark(c, px, py, (b.power >= 2 ? 6 : 8) * env, i % 2 ? '#9fe3ff' : '#ffe49e', env * 0.92, ang);
          }
          drawRing(c, b.actorX, FLOOR - 12, 26 + k * (b.power >= 2 ? 78 : 110), '#72d2ff', (1 - k) * 0.88, 3.2);
          drawSonicArc(c, b.actorX + 20, torsoY, 54 + k * 18, -1.05, 1.05, '#9fe3ff', env * 0.82, 4);
          break;
        }

        case 'card-session': {
          if (b.power >= 2) {
            // 援护共鸣触发：双层加色五线谐波光弧从身后队友位汇入主角 + 双音符爆发
            const sx = Math.max(60, b.actorX - 96);
            c.save();
            c.globalCompositeOperation = 'lighter';
            c.lineCap = 'round';
            const cols = ['#ff5d9e', '#ffd97a', '#72d2ff'];
            for (let i = 0; i < 3; i++) {
              const oy = -32 + i * 28;
              c.strokeStyle = cols[i];
              c.lineWidth = i === 1 ? 9 : 6.5;
              c.globalAlpha = env * 0.55;
              c.beginPath();
              c.moveTo(sx, torsoY + oy);
              c.quadraticCurveTo((sx + b.actorX) * 0.5, torsoY + oy - 48, b.actorX + 10, torsoY + oy * 0.35);
              c.stroke();
              c.strokeStyle = '#ffffff';
              c.lineWidth = i === 1 ? 2.6 : 1.8;
              c.globalAlpha = env * 0.95;
              c.stroke();
            }
            c.restore();
            drawRing(c, b.actorX, FLOOR - 10, 24 + k * 102, '#ffd97a', (1 - k) * 0.92, 3.4);
            drawRing(c, sx, FLOOR - 10, 16 + k * 68, '#ff6ea5', (1 - k) * 0.82, 2.6);
            drawNote(c, b.actorX - 36 + k * 42, torsoY - 46 - k * 28, 1.08, '#ff85b3', env);
            drawNote(c, b.actorX + 18, torsoY - 26 - k * 46, 0.96, '#72d2ff', env);
            drawStarSpark(c, b.actorX, torsoY - 8, 18 * env, '#ffd97a', env * 0.92, k * 3);
          } else {
            // 能力开启：双色交织共鸣声波环 + 漂浮音符
            drawRing(c, b.actorX, FLOOR - 10, 24 + k * 114, '#ff6ea5', (1 - k) * 0.9, 3.4);
            drawRing(c, b.actorX, FLOOR - 10, 14 + k * 86, '#72d2ff', (1 - k) * 0.9, 2.8);
            for (let i = 0; i < 4; i++) {
              const ang = (i / 4) * Math.PI * 2 + k * 3;
              drawNote(c, b.actorX + Math.cos(ang) * 52, torsoY - k * 56 + Math.sin(ang) * 18, 1.05, i % 2 ? '#72d2ff' : '#ff6ea5', env);
            }
          }
          break;
        }

        case 'card-bow': {
          // 谢幕鞠躬：翠绿治愈上升光粒 + 玫瑰星瓣 + 金色收缩减费环
          for (let i = 0; i < 10; i++) {
            const ang = (i / 10) * Math.PI * 2 + k * 2;
            const px = b.actorX + Math.cos(ang) * (20 + (i % 3) * 16);
            const py = FLOOR - 18 - k * (90 + (i % 4) * 24);
            drawStarSpark(c, px, py, 6.5 * env, i % 2 ? '#a6f5b8' : '#ff96b8', env * 0.92, ang);
          }
          // 收缩金环：直观象征「费用压降至 0」
          const shrinkR = Math.max(12, 108 * (1 - k * 0.82));
          drawRing(c, b.actorX, torsoY, shrinkR, '#ffd97a', env * 0.92, 3.2, 0.52);
          break;
        }

        case 'chorus-wave': {
          // 满场大合唱升级：底部荧光棒光海 + 宽幅双色扩散声波
          const isEcho = b.power >= 2;
          drawGlowstickSea(
            c, W * 0.42, 420, 14, this.age, env * 0.88,
            isEcho ? ['#ff5d9e', '#ffd97a', '#72d2ff'] : ['#72d2ff', '#ff85b3', '#ffe49e'],
          );
          drawRing(c, b.actorX, FLOOR - 10, 32 + k * 190, isEcho ? '#ff6ea5' : '#9fe3ff', (1 - k) * 0.9, 3.8);
          drawRing(c, b.actorX, FLOOR - 10, 18 + k * 135, '#ffd97a', (1 - k) * 0.82, 2.6);
          for (let i = 0; i < 6; i++) {
            const px = b.actorX - 90 + i * 36;
            const py = FLOOR - 28 - k * (110 + (i % 3) * 32);
            drawNote(c, px, py, 0.85, i % 2 ? '#9fe3ff' : '#ffd97a', env * 0.9);
          }
          break;
        }

        case 'cue-swap': {
          // 场控指挥升级：目标换位涡旋光环 + 主角护盾汇聚波
          for (let i = 0; i < b.targetXs.length; i++) {
            const tx = b.targetXs[i];
            const col = i % 2 === 0 ? '#72d2ff' : '#f5b63d';
            drawRing(c, tx, FLOOR - 8, 22 + k * 102, col, (1 - k) * 0.92, 3.4);
            drawRing(c, tx, torsoY, 46 * (1 - k * 0.6), '#ffffff', env * 0.72, 2, 0.35);
          }
          drawSonicArc(c, b.actorX + 24, torsoY, 52 + k * 16, -0.95, 0.95, '#9fe3ff', env * 0.85, 4);
          break;
        }

        /* ==================== P1 普通功能牌与状态牌 ==================== */
        case 'card-guard': {
          const plus = b.power >= 2;
          drawSonicArc(c, b.actorX + 28, torsoY, 54 + k * 10, -1.12, 1.12, '#72d2ff', env * (plus ? 0.95 : 0.82), plus ? 5.5 : 4.2);
          if (plus) {
            drawSonicArc(c, b.actorX + 22, torsoY, 40 + k * 16, -0.9, 0.9, '#ffe49e', env * 0.75, 3);
          }
          softGlow(c, b.actorX + 32, torsoY, 52 * env, '#5cc8ff', env * 0.42);
          break;
        }

        case 'card-step': {
          // 垫步：向前速度线 + 拉近牵引弧光
          drawSpeedLines(c, b.actorX + 24, torsoY, 1, 9, 120, 88, '#9fe3ff', env * 0.92, k, b.seed);
          if (Math.abs(tx0 - b.actorX) > 20) {
            const px = tx0 - (tx0 - b.actorX - 60) * k * 0.55;
            drawSonicArc(c, px, torsoY, 36 + k * 28, Math.PI - 0.85, Math.PI + 0.85, '#ffd97a', (1 - k) * 0.85, 3.8);
          }
          drawRing(c, b.actorX + 20, FLOOR - 8, 18 + k * 72, '#ffd97a', (1 - k) * 0.78, 2.5);
          break;
        }

        case 'card-back': {
          // 后撤步：反向速度线 + 后撤轻盾弧 + 远程蓄力星点
          drawSpeedLines(c, b.actorX - 10, torsoY, -1, 9, 115, 86, '#72d2ff', env * 0.92, k, b.seed);
          drawSonicArc(c, b.actorX + 26, torsoY, 50 + k * 14, -1.0, 1.0, '#9fe3ff', env * 0.85, 4);
          if (Math.abs(tx0 - b.actorX) > 20) {
            drawSonicArc(c, tx0 - 24 + k * 42, torsoY, 34 + k * 34, -0.75, 0.75, '#72d2ff', (1 - k) * 0.78, 3.2);
          }
          drawStarSpark(c, b.actorX + 20, torsoY - 26, 10 * env, '#ffd97a', env * 0.9, k * 2);
          break;
        }

        case 'card-cheer': {
          // 荧光棒应援：主角身周亮起应援荧光棒波浪护幕；攻击连携时爆发粉金星点
          const combo = b.power >= 2;
          drawGlowstickSea(
            c, b.actorX + 8, 128, combo ? 7 : 5, this.age, env * 0.92,
            combo ? ['#ff5d9e', '#ffd97a', '#72d2ff'] : ['#72d2ff', '#9fe3ff', '#ff85b3'],
          );
          drawSonicArc(c, b.actorX + 26, torsoY, 56 + k * 14, -1.15, 1.15, combo ? '#ffd97a' : '#72d2ff', env * 0.88, 4.5);
          if (combo) {
            drawRing(c, b.actorX, FLOOR - 10, 26 + k * 112, '#ff6ea5', (1 - k) * 0.9, 3.4);
            for (let i = 0; i < 6; i++) {
              const ang = (i / 6) * Math.PI * 2 + k * 2.4;
              drawStarSpark(c, b.actorX + Math.cos(ang) * (34 + k * 44), torsoY - 12 + Math.sin(ang) * 32, 8 * env, i % 2 ? '#ffd97a' : '#ff6ea5', env * 0.95, ang);
            }
          }
          break;
        }

        case 'card-tune': {
          // 调音：同心音叉涟漪 + 螺旋上升音符
          drawRing(c, b.actorX, torsoY, 20 + k * 74, '#ffd97a', (1 - k) * 0.88, 2.8, 0.65);
          drawRing(c, b.actorX, torsoY, 12 + k * 50, '#72d2ff', (1 - k) * 0.88, 2.4, 0.65);
          for (let i = 0; i < 3; i++) {
            const ang = (i / 3) * Math.PI * 2 + k * 3.8;
            const r = 52 * (1 - k * 0.35);
            const nx = b.actorX + Math.cos(ang) * r;
            const ny = FLOOR - 46 - k * 102 + Math.sin(ang) * 18;
            drawNote(c, nx, ny, 1.12, i === 0 ? '#ffd97a' : '#72d2ff', env);
          }
          break;
        }

        case 'card-tempo': {
          // 节拍器：头顶高挑扇形钟摆光弧 + 左右两拍闪光
          const pivotX = b.actorX;
          const pivotY = FLOOR - 90;
          const swing = Math.sin(k * Math.PI * 2) * 0.74;
          const rodLen = 108;
          const tipX = pivotX + Math.sin(swing) * rodLen;
          const tipY = pivotY - Math.cos(swing) * rodLen;
          drawSonicArc(c, pivotX, pivotY, rodLen, -Math.PI / 2 - 0.80, -Math.PI / 2 + 0.80, '#72d2ff', env * 0.78, 3.2);
          c.save();
          c.globalCompositeOperation = 'lighter';
          c.strokeStyle = '#ffe49e';
          c.lineWidth = 3.4;
          c.globalAlpha = env * 0.94;
          c.beginPath(); c.moveTo(pivotX, pivotY); c.lineTo(tipX, tipY); c.stroke();
          c.restore();
          drawStarSpark(c, tipX, tipY, 14 * env, '#ffd97a', env * 0.98, swing);
          const leftBeat = Math.max(0, Math.sin(k * Math.PI * 2));
          const rightBeat = Math.max(0, -Math.sin(k * Math.PI * 2));
          if (leftBeat > 0.55) softGlow(c, pivotX + Math.sin(0.74) * rodLen, pivotY - Math.cos(0.74) * rodLen, 28 * leftBeat, '#ffd97a', leftBeat * 0.85);
          if (rightBeat > 0.55) softGlow(c, pivotX - Math.sin(0.74) * rodLen, pivotY - Math.cos(0.74) * rodLen, 28 * rightBeat, '#72d2ff', rightBeat * 0.85);
          break;
        }

        case 'card-snack': {
          // 后台补给：饮料微浮于身侧 + 翠绿上升气泡 + 白色解控净化环
          if (drink?.naturalWidth) {
            const w = 44, h = (drink.naturalHeight / drink.naturalWidth) * w;
            c.save();
            c.globalAlpha = env * 0.94;
            c.drawImage(drink, b.actorX + 46, torsoY - 26 - k * 24, w, h);
            c.restore();
          }
          drawRing(c, b.actorX, FLOOR - 12, 20 + k * 98, '#d8ffe4', (1 - k) * 0.9, 3);
          const rnd = makeRng(b.seed);
          for (let i = 0; i < 10; i++) {
            const ox = (rnd() - 0.5) * 76;
            const py = FLOOR - 20 - ((k + rnd() * 0.45) % 1) * 145;
            const r = 3 + rnd() * 4;
            softGlow(c, b.actorX + ox, py, r * 3, i % 2 ? '#4be38a' : '#a6f5b8', env * 0.75);
            c.save();
            c.globalCompositeOperation = 'lighter';
            c.globalAlpha = env * 0.85;
            c.strokeStyle = '#e8fff0';
            c.lineWidth = 1.4;
            c.beginPath(); c.arc(b.actorX + ox, py, r, 0, Math.PI * 2); c.stroke();
            c.restore();
          }
          break;
        }

        case 'card-drill': {
          // 排练室加练：炽暖强化双环 + 清晰上升强化箭头光纹（区别于串场 MC 斜照灯）
          const full = b.power < 2;
          drawRing(c, b.actorX, FLOOR - 10, 26 + k * (full ? 104 : 68), '#ff8a3d', (1 - k) * 0.92, 3.6);
          drawRing(c, b.actorX, FLOOR - 16, 16 + k * (full ? 76 : 48), '#ffe49e', (1 - k) * 0.85, 2.4);
          const count = full ? 5 : 3;
          c.save();
          c.globalCompositeOperation = 'lighter';
          c.lineCap = 'round';
          c.lineJoin = 'round';
          for (let i = 0; i < count; i++) {
            const ox = (i - (count - 1) / 2) * 26;
            const py = FLOOR - 34 - k * 116 - (i % 2) * 22;
            c.strokeStyle = '#ff8a3d';
            c.lineWidth = 6;
            c.globalAlpha = env * 0.5;
            c.beginPath();
            c.moveTo(b.actorX + ox - 10, py + 10);
            c.lineTo(b.actorX + ox, py);
            c.lineTo(b.actorX + ox + 10, py + 10);
            c.stroke();
            c.strokeStyle = '#fff5d6';
            c.lineWidth = 2.6;
            c.globalAlpha = env * 0.95;
            c.stroke();
          }
          c.restore();
          break;
        }

        case 'card-mc': {
          // 串场 MC：暖金上升蓄能光束 + 舞台星点
          drawRing(c, b.actorX, FLOOR - 10, 22 + k * 96, '#ffe49e', (1 - k) * 0.88, 3);
          for (let i = 0; i < 6; i++) {
            const ox = (i - 2.5) * 22;
            const y0 = FLOOR - 18 - k * 70;
            const y1 = y0 - 46;
            c.save();
            c.globalCompositeOperation = 'lighter';
            const g = c.createLinearGradient(0, y0, 0, y1);
            g.addColorStop(0, rgbaStr('#f5c24c', 0));
            g.addColorStop(1, '#ffd97a');
            c.strokeStyle = g;
            c.lineWidth = 2.6;
            c.globalAlpha = env * 0.85;
            c.beginPath(); c.moveTo(b.actorX + ox, y0); c.lineTo(b.actorX + ox, y1); c.stroke();
            c.restore();
          }
          drawStarSpark(c, b.actorX, FLOOR - 156, 13 * env, '#f5c24c', env * 0.95, k * 2);
          break;
        }

        case 'card-offkey': {
          // 走音消耗：紫粉锯齿断音裂纹 + 碎裂消散音符
          drawJaggedBolt(c, b.actorX - 54, torsoY - 46, b.actorX + 54, torsoY + 34, b.seed, 20, 8, '#b48cff', env * 0.95, 3.6);
          drawJaggedBolt(c, b.actorX + 46, torsoY - 50, b.actorX - 44, torsoY + 38, b.seed + 19, 18, 7, '#ff5d9e', env * 0.84, 2.8);
          const split = 16 + k * 42;
          drawNote(c, b.actorX - split, torsoY - 16 - k * 14, 1.0, '#b48cff', (1 - k) * 0.95, -0.55 * k);
          drawNote(c, b.actorX + split, torsoY + 4 + k * 12, 0.88, '#ff7eb3', (1 - k) * 0.88, 0.72 * k);
          drawRing(c, b.actorX, FLOOR - 10, 22 + k * 72, '#9a8db8', (1 - k) * 0.78, 2.5);
          break;
        }

        case 'nerves': {
          // 怯场升级：纸箱虚影 + 抖动暗紫竖纹 + 收缩压迫环
          const jitter = Math.sin(k * 42) * 3.5;
          if (crate?.naturalWidth) {
            const w = 86, h = (crate.naturalHeight / crate.naturalWidth) * w;
            c.save();
            c.globalAlpha = env * 0.45;
            c.drawImage(crate, b.actorX - w * 0.5 + jitter, FLOOR - h + 6, w, h);
            c.restore();
          }
          softGlow(c, b.actorX, torsoY, 72 * env, '#7e52e0', env * 0.46);
          const shrink = 76 * (1 - k * 0.55);
          drawRing(c, b.actorX + jitter, torsoY, shrink, '#9d7bff', env * 0.88, 3, 0.45);
          c.save();
          c.globalAlpha = env * 0.78;
          c.strokeStyle = '#c9b4ff';
          c.lineWidth = 2;
          for (let i = -2; i <= 2; i++) {
            const x = b.actorX + i * 24 + (i % 2 ? jitter : -jitter);
            c.beginPath();
            c.moveTo(x, FLOOR - 156);
            c.lineTo(x + (i % 2 ? 4 : -4), FLOOR - 118);
            c.stroke();
          }
          c.restore();
          break;
        }

        /* ==================== P2 Boss 机制 / 架势反击 / 异常状态 ==================== */
        case 'boss-jam': {
          // 精英/Boss 电波干扰 & 3F Boss 频段串台：敌方射向我方的抖动紫红干扰电波 + 扫描噪波环
          const heavy = b.power >= 2;
          const x0 = b.actorX + dir * 24;
          const x1 = tx0;
          const reach = clamp01(k / 0.52);
          const curX = x0 + (x1 - x0) * reach;
          drawJaggedBolt(c, x0, torsoY - 8, curX, torsoY - 8, b.seed + Math.floor(k * 9), heavy ? 28 : 18, 12, '#d978ff', env * 0.95, heavy ? 4.4 : 3.2);
          if (heavy) {
            drawJaggedBolt(c, x0, torsoY + 12, curX, torsoY + 12, b.seed + 77 + Math.floor(k * 9), 22, 10, '#ff3b7f', env * 0.88, 3.2);
          }
          if (k >= 0.42) {
            const ik = (k - 0.42) / 0.58;
            drawRing(c, x1, FLOOR - 10, 22 + ik * (heavy ? 124 : 92), '#d978ff', (1 - ik) * 0.92, 3.6);
            softGlow(c, x1, torsoY, (heavy ? 76 : 56) * (1 - ik), '#ff3b7f', (1 - ik) * 0.50);
            // CRT 干扰横条闪现
            c.save();
            c.globalCompositeOperation = 'lighter';
            c.globalAlpha = (1 - ik) * 0.72;
            c.fillStyle = '#c98aff';
            for (let i = 0; i < (heavy ? 5 : 3); i++) {
              const yy = torsoY - 46 + i * 22 + Math.sin(k * 30 + i) * 6;
              c.fillRect(x1 - 54, yy, 108, 3.5);
            }
            c.restore();
          }
          break;
        }

        case 'boss-charge': {
          // 1F Boss 节拍爆冲：猩红蓄力脉冲 + 居中重击交叉震爆
          drawRing(c, b.actorX, FLOOR - 10, 26 + k * 140, '#ff3b7f', (1 - k) * 0.9, 4.2);
          if (k >= 0.26) {
            const ik = (k - 0.26) / 0.74;
            drawBladeSlash(c, tx0, torsoY, 185, -0.45, -18, '#ff3b7f', '#fff3dc', (1 - ik) * 0.98, 20);
            drawBladeSlash(c, tx0, torsoY, 148, 0.52, 12, '#f5b63d', '#ffffff', (1 - ik) * 0.9, 13);
            drawStarSpark(c, tx0, torsoY, 32 * (1 - ik), '#ffe49e', (1 - ik) * 0.96, ik * 2);
            drawRing(c, tx0, FLOOR - 8, 28 + ik * 155, '#f5b63d', (1 - ik) * 0.92, 4);
            if (wave?.naturalWidth) {
              const sz = 96 + ik * 210;
              c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (1 - ik) * 0.85;
              c.drawImage(wave, tx0 - sz / 2, FLOOR - sz * 0.35, sz, sz * 0.55);
              c.restore();
            }
          }
          break;
        }

        case 'boss-relay': {
          // 2F Boss 声场切换：垂直相位扫描环 + 冰青护盾亮起
          const scanY = FLOOR - 165 + k * 165;
          drawRing(c, b.actorX, scanY, 54, '#72d2ff', env * 0.92, 3.2, 0.28);
          drawRing(c, b.actorX, FLOOR - 8, 24 + k * 105, '#b48cff', (1 - k) * 0.86, 3);
          break;
        }

        case 'boss-duet': {
          // 4F Boss 双人合演共鸣：两首领之间的金粉谐波连弧 + 强化双环
          if (b.targetXs.length >= 2) {
            const xA = b.targetXs[0], xB = b.targetXs[1];
            const mx = (xA + xB) * 0.5;
            c.save();
            c.globalCompositeOperation = 'lighter';
            for (let i = 0; i < 2; i++) {
              c.strokeStyle = i === 0 ? '#ffd97a' : '#ff6ea5';
              c.lineWidth = i === 0 ? 5 : 2.6;
              c.globalAlpha = env * 0.9;
              c.beginPath();
              c.moveTo(xA, torsoY - 12);
              c.quadraticCurveTo(mx, torsoY - 96 - i * 18, xB, torsoY - 12);
              c.stroke();
            }
            c.restore();
            drawStarSpark(c, mx, torsoY - 58, 16 * env, '#f5c24c', env * 0.95, k * 3);
          }
          for (const tx of b.targetXs) {
            drawRing(c, tx, FLOOR - 10, 22 + k * 92, '#ffd97a', (1 - k) * 0.88, 3);
          }
          break;
        }

        case 'stance-counter': {
          // 架势反击补强：居中紫白十字反击斩 + 反击波纹
          drawBladeSlash(c, tx0, torsoY, 162, -0.68, -14, '#b48cff', '#ffffff', env * 0.98, 15);
          drawBladeSlash(c, tx0, torsoY, 146, 0.68, 14, '#72d2ff', '#ffffff', env * 0.92, 12);
          drawStarSpark(c, tx0, torsoY, 26 * env, '#e7d6ff', env * 0.96, k * 2.5);
          drawRing(c, tx0, FLOOR - 8, 22 + k * 96, '#72d2ff', (1 - k) * 0.85, 3);
          drawRing(c, b.actorX + 20, FLOOR - 10, 24 + k * 92, '#b48cff', (1 - k) * 0.84, 3);
          break;
        }

        case 'status-burn': {
          // 灼烧结算：炽橙跳动火舌光柱 + 上升余烬
          softBeam(c, tx0, FLOOR - 230, FLOOR + 10, 28, 72, '#ff6d2e', env * 0.52);
          drawRing(c, tx0, FLOOR - 8, 16 + k * 64, '#ffb07a', (1 - k) * 0.85, 2.6);
          const rnd = makeRng(b.seed);
          for (let i = 0; i < 8; i++) {
            const ox = (rnd() - 0.5) * 58;
            const py = FLOOR - 18 - k * (86 + rnd() * 68);
            softGlow(c, tx0 + ox, py, 8 + rnd() * 5, i % 2 ? '#f5c24c' : '#ff6d2e', (1 - k) * 0.56);
          }
          break;
        }

        case 'status-stun': {
          // 眩晕跳过回合：头顶旋转紫金晕眩星环
          const hy = FLOOR - 162;
          drawRing(c, b.actorX, hy, 36, '#c9b4ff', env * 0.78, 2.2, 0.34);
          for (let i = 0; i < 4; i++) {
            const ang = (i / 4) * Math.PI * 2 + k * Math.PI * 2.2;
            const sx = b.actorX + Math.cos(ang) * 36;
            const sy = hy + Math.sin(ang) * 12;
            drawStarSpark(c, sx, sy, 8.5 * env, i % 2 ? '#ffd97a' : '#d9b8ff', env * 0.95, ang);
          }
          break;
        }

        case 'status-miss': {
          // 混乱打空：偏斜虚闪弧线滑过目标上方
          drawSpeedLines(c, tx0, torsoY - 38, dir, 6, 56, 92, '#d9b8ff', env * 0.88, k, b.seed);
          drawRing(c, tx0, torsoY - 36, 16 + k * 48, '#d9b8ff', (1 - k) * 0.65, 2, 0.4);
          break;
        }
      }
    }
  }
}
