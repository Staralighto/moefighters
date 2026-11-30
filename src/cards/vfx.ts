/* 卡牌模式 · 12 个质变藏品与关键牌的专属格斗窗口特效与贴图演出（世界坐标 960×540）。
   铁律：绝无手写字/飘字；光效使用上窄下宽、轴心最亮、两侧渐隐的柔和渐变光。 */
import type { ImageCache } from '../assets/loader.ts';
import { FLOOR, H, W } from '../game/constants.ts';
import type { CardFxId } from './battle.ts';
import type { RelicId } from './relics.ts';

interface Burst {
  id: CardFxId;
  t: number;
  dur: number;
  actorX: number;
  targetXs: number[];
  seed: number;
}

function softGlow(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha: number): void {
  if (alpha <= 0.01) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.save();
  c.globalAlpha = alpha;
  c.globalCompositeOperation = 'lighter';
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function softBeam(c: CanvasRenderingContext2D, x: number, top: number, bottom: number, wTop: number, wBot: number, color: string, alpha: number): void {
  if (alpha <= 0.01) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  const steps = 18;
  for (let i = 0; i < steps; i++) {
    const t0 = i / steps, t1 = (i + 1) / steps;
    const y0 = top + (bottom - top) * t0;
    const y1 = top + (bottom - top) * t1;
    const w = wTop + (wBot - wTop) * t0;
    const g = c.createLinearGradient(x - w, 0, x + w, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.5, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.globalAlpha = alpha * (0.28 + 0.72 * t0);
    c.fillStyle = g;
    c.fillRect(x - w, y0, w * 2, y1 - y0 + 1);
  }
  c.restore();
  softGlow(c, x, bottom, wBot * 1.35, color, alpha * 0.75);
}

function drawRing(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha: number, width = 3): void {
  if (alpha <= 0.01 || r <= 1) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = alpha;
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.ellipse(x, y, r, r * 0.34, 0, 0, Math.PI * 2);
  c.stroke();
  c.restore();
}

export class CardVfx {
  private bursts: Burst[] = [];
  private relics = new Set<RelicId>();
  private noise = 0;
  private age = 0;
  private speakerPulse = 0;

  setAmbient(relics: Set<RelicId>, noise: number): void {
    this.relics = relics;
    this.noise = noise;
  }

  spawn(id: CardFxId, actorX: number, targetXs: number[]): void {
    const dur = id === 'gold-mic' || id === 'all-stage-pass' ? 0.75 : id === 'drop-rig' || id === 'burn-furnace' ? 0.65 : 0.55;
    if (id === 'speaker-wall') this.speakerPulse = 1;
    this.bursts.push({
      id, t: 0, dur, actorX,
      targetXs: targetXs.length ? targetXs : [W * 0.65],
      seed: Math.floor(Math.random() * 10000),
    });
  }

  step(dt: number): void {
    this.age += dt;
    if (this.speakerPulse > 0) this.speakerPulse = Math.max(0, this.speakerPulse - dt * 2.5);
    for (const b of this.bursts) b.t += dt;
    this.bursts = this.bursts.filter(b => b.t < b.dur);
  }

  clear(): void {
    this.bursts = [];
    this.speakerPulse = 0;
  }

  /** 背景层（角色身后）：常驻音箱塔 / 护盾墙 / 返听音箱、舞台极光与聚光灯束。 */
  drawBack(c: CanvasRenderingContext2D, images: ImageCache): void {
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

    // 3. 铁壁军鼓：主角身前渐变光盾幕
    if (this.relics.has('wall-matrix')) {
      const g = c.createLinearGradient(255, FLOOR - 180, 295, FLOOR);
      g.addColorStop(0, 'rgba(139,92,246,0)');
      g.addColorStop(0.5, 'rgba(114,210,255,0.22)');
      g.addColorStop(1, 'rgba(139,92,246,0.08)');
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.fillStyle = g;
      c.fillRect(262, FLOOR - 175, 22, 175);
      c.restore();
    }

    // 4. 爆发特效（背景光束类）
    for (const b of this.bursts) {
      const k = b.t / b.dur;
      const env = Math.sin(k * Math.PI);
      if (b.id === 'gold-mic') {
        softBeam(c, b.actorX, -20, FLOOR + 10, 26, 135, '#ffd97a', env * 0.75);
        softBeam(c, W * 0.5, -20, FLOOR + 10, 44, 210, '#ff85b3', env * 0.45);
      } else if (b.id === 'all-stage-pass') {
        const cols = ['#ff5d9e', '#72d2ff', '#f5b63d'];
        cols.forEach((col, i) => {
          softBeam(c, W * (0.28 + i * 0.22), -20, FLOOR + 10, 18, 92, col, env * 0.62);
        });
      } else if (b.id === 'chorus-wave') {
        softBeam(c, b.actorX, -20, FLOOR + 10, 30, 160, '#9fe3ff', env * 0.55);
      } else if (b.id === 'broken-tower') {
        for (const tx of b.targetXs) {
          softBeam(c, tx, -20, FLOOR, 16, 86, '#ff3b7f', env * 0.85);
          softBeam(c, tx, -20, FLOOR, 6, 36, '#f5b63d', env * 0.9);
        }
      }
    }
  }

  /** 前景层（角色身前）：音浪、光炮、火柱、电波弧、砸落灯架与音符弹幕。 */
  drawFront(c: CanvasRenderingContext2D, images: ImageCache): void {
    const wave = images.get('/musou/slam-shockwave.webp');
    const rig = images.get('/musou/objects/prop-rig.png');
    const fire = images.get('/musou/objects/rare-fire.png');
    const sp = images.get('/musou/objects/prop-speaker.png');

    for (const b of this.bursts) {
      const k = b.t / b.dur;
      const env = Math.sin(k * Math.PI);
      const tx0 = b.targetXs[0] ?? W * 0.65;

      switch (b.id) {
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
          for (const tx of b.targetXs) softGlow(c, tx, FLOOR - 65, 62 * env, '#ffd97a', env * 0.65);
          break;
        }

        case 'tele-cannon': {
          softBeam(c, tx0, -20, FLOOR, 14, 72, '#fff2c2', env * 0.95);
          drawRing(c, tx0, FLOOR - 6, 20 + k * 115, '#ffe08a', (1 - k) * 0.9, 3.5);
          for (const tx of b.targetXs.slice(1)) {
            softBeam(c, tx, FLOOR - 240, FLOOR, 8, 42, '#72d2ff', env * 0.65);
          }
          break;
        }

        case 'note-storm': {
          for (let i = 0; i < 6; i++) {
            const delay = i * 0.07;
            const pk = Math.max(0, Math.min(1, (k - delay) / (1 - delay * 0.8)));
            if (pk <= 0 || pk >= 1) continue;
            const arc = Math.sin(pk * Math.PI) * (50 + (i % 3) * 34);
            const nx = b.actorX + (tx0 - b.actorX) * pk;
            const ny = FLOOR - 90 - arc + ((i % 2) ? 18 : -18);
            softGlow(c, nx, ny, 22, i % 2 ? '#ff6ea5' : '#f5b63d', 0.85);
            c.save();
            c.fillStyle = '#fff';
            c.beginPath();
            c.ellipse(nx, ny, 7, 5, -0.35, 0, Math.PI * 2);
            c.fill();
            c.fillRect(nx + 5, ny - 18, 2.2, 18);
            c.restore();
          }
          break;
        }

        case 'drop-rig': {
          const dropK = Math.min(1, k * 2.2);
          const y = -80 + (FLOOR - 35 + 80) * (dropK * dropK);
          if (rig?.naturalWidth) {
            const rw = 148, rh = (rig.naturalHeight / rig.naturalWidth) * rw;
            c.save();
            c.globalAlpha = k < 0.82 ? 0.95 : (1 - k) * 5;
            c.drawImage(rig, tx0 - rw * 0.5, y - rh * 0.8, rw, rh);
            c.restore();
          }
          if (k >= 0.45) {
            const sk = (k - 0.45) / 0.55;
            drawRing(c, tx0, FLOOR - 6, 30 + sk * 180, '#a6eeff', (1 - sk) * 0.9, 4);
            if (wave?.naturalWidth) {
              const sz = 90 + sk * 220;
              c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (1 - sk) * 0.8;
              c.drawImage(wave, tx0 - sz / 2, FLOOR - sz * 0.35, sz, sz * 0.55);
              c.restore();
            }
          }
          break;
        }

        case 'wall-matrix': {
          drawRing(c, b.actorX + 28, FLOOR - 75, 40 + k * 140, '#8b5cf6', (1 - k) * 0.85, 4);
          softGlow(c, b.actorX + 36, FLOOR - 75, 85 * env, '#72d2ff', env * 0.7);
          break;
        }

        case 'shield-speaker': {
          if (sp?.naturalWidth) {
            const w = 68, h = (sp.naturalHeight / sp.naturalWidth) * w;
            c.save(); c.globalAlpha = env * 0.95;
            c.drawImage(sp, b.actorX + 34, FLOOR - h - 14, w, h);
            c.restore();
          }
          const px = b.actorX + 68 + (tx0 - b.actorX - 68) * k;
          softGlow(c, px, FLOOR - 74, 42 * env, '#9fe3ff', env * 0.85);
          c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = env * 0.9;
          c.strokeStyle = '#9fe3ff'; c.lineWidth = 4;
          c.beginPath(); c.arc(px - 10, FLOOR - 74, 28, -0.9, 0.9); c.stroke();
          c.restore();
          break;
        }

        case 'burn-furnace': {
          for (const tx of b.targetXs) {
            softBeam(c, tx, FLOOR - 310, FLOOR, 16, 76, '#ff6d2e', env * 0.85);
            if (fire?.naturalWidth) {
              const fw = 120 * (0.8 + k * 0.4), fh = (fire.naturalHeight / fire.naturalWidth) * fw;
              c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = env * 0.9;
              c.drawImage(fire, tx - fw * 0.5, FLOOR - fh + 14, fw, fh);
              c.restore();
            }
          }
          break;
        }

        case 'echo-spread': {
          c.save();
          c.globalCompositeOperation = 'lighter';
          c.globalAlpha = env * 0.92;
          c.strokeStyle = '#d978ff';
          c.lineWidth = 3.5;
          for (const tx of b.targetXs) {
            const mx = (tx0 + tx) / 2;
            const my = FLOOR - 145 - Math.abs(tx - tx0) * 0.25;
            c.beginPath();
            c.moveTo(tx0, FLOOR - 80);
            c.quadraticCurveTo(mx, my, tx, FLOOR - 80);
            c.stroke();
            softGlow(c, tx, FLOOR - 80, 44 * env, '#ff6ec7', env * 0.7);
          }
          c.restore();
          break;
        }

        case 'overdrive-judge': {
          for (const tx of b.targetXs) {
            c.save();
            c.globalCompositeOperation = 'lighter';
            c.globalAlpha = env;
            c.translate(tx, FLOOR - 82);
            c.rotate(-0.65);
            const g = c.createLinearGradient(-95, 0, 95, 0);
            g.addColorStop(0, 'rgba(255,59,127,0)');
            g.addColorStop(0.5, '#ff85b3');
            g.addColorStop(1, 'rgba(255,59,127,0)');
            c.fillStyle = g;
            c.fillRect(-95, -5, 190, 10);
            c.restore();
          }
          break;
        }

        case 'static-radio': {
          for (const tx of b.targetXs) {
            softBeam(c, tx, 0, H, 4, 22, '#f5b63d', env * 0.9);
          }
          break;
        }

        case 'cue-swap': {
          for (const tx of b.targetXs) {
            drawRing(c, tx, FLOOR - 8, 25 + k * 90, '#72d2ff', (1 - k) * 0.85, 3);
          }
          break;
        }

        case 'nerves': {
          drawRing(c, b.actorX, FLOOR - 65, 35 + env * 22, '#8b5cf6', env * 0.7, 2.5);
          break;
        }

        case 'blood-encore': {
          drawRing(c, b.actorX, FLOOR - 42, 32 + k * 105, '#ff4d88', (1 - k) * 0.9, 3.5);
          softGlow(c, b.actorX, FLOOR - 78, 54 * env, '#ff6ea5', env * 0.85);
          break;
        }

        case 'overflow-cap': {
          softBeam(c, b.actorX, FLOOR - 260, FLOOR + 6, 14, 72, '#ffd97a', env * 0.85);
          drawRing(c, b.actorX, FLOOR - 12, 26 + k * 115, '#ffe89c', (1 - k) * 0.9, 3);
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
          softGlow(c, tx0, FLOOR - 68, 66 * env, '#ff6ea5', env * 0.75);
          break;
        }
      }
    }
  }
}
