import soundRushCover from '../assets/minigames/sound-rush.webp';
import midnightRadioCover from '../assets/minigames/midnight-radio.webp';
import { openHub, type HubPage } from './hub.ts';
import { reducedMotion } from './motion.ts';

const GAMES = [
  { id: 'musou', name: '音浪无双', en: 'Sound Rush', genre: '格斗割草 · 无尽肉鸽', cover: soundRushCover },
  { id: 'radio', name: '午夜电台', en: 'Midnight Radio', genre: '卡牌构筑 · 路线探索', cover: midnightRadioCover },
] as const;
const arrow = '<svg class="btn-icon" viewBox="0 0 256 256" aria-hidden="true"><use href="#i-arrow-left"/></svg>';

export function minigamesPage(openRadio: () => Promise<void>): HubPage {
  let active = false;
  let rail: HTMLElement;
  let scrollLeft = 0;
  return {
    title: '小游戏',
    en: 'MINIGAMES',
    ready() { rail.scrollLeft = scrollLeft; active = true; },
    leave() {
      if (active) scrollLeft = rail.scrollLeft;
      active = false;
    },
    mount(host) {
      host.innerHTML = `
        <div class="mg-rail" role="group" aria-label="选择小游戏">
          ${GAMES.map(game => `
            <div class="mg-slide">
              <button type="button" class="mg-game" data-game="${game.id}" data-cue="none" aria-label="${game.name}">
                <span class="mg-art" aria-hidden="true">
                  <img class="mg-cover" data-scheme="dark" src="${game.cover}" alt="" width="384" height="384" decoding="async" draggable="false">
                </span>
                <span class="mg-info">
                  <span class="mg-en" aria-hidden="true">${game.en}</span>
                  <b>${game.name}</b>
                  <span class="mg-genre">${game.genre}</span>
                  <span class="mg-action"><span>进入</span>${arrow}</span>
                </span>
              </button>
            </div>`).join('')}
        </div>`;
      rail = host.querySelector<HTMLElement>('.mg-rail')!;
      const slides = [...rail.querySelectorAll<HTMLElement>('.mg-slide')];

      rail.addEventListener('wheel', e => {
        const mode = e.deltaMode;
        const { deltaX, deltaY } = e;
        if (e.ctrlKey || e.shiftKey || Math.abs(deltaX) >= Math.abs(deltaY)) return;
        const scale = mode === WheelEvent.DOM_DELTA_LINE ? 16
          : mode === WheelEvent.DOM_DELTA_PAGE ? rail.clientWidth : 1;
        const left = rail.scrollLeft;
        rail.scrollLeft += deltaY * scale;
        if (rail.scrollLeft !== left) e.preventDefault();
      }, { passive: false });
      rail.addEventListener('keydown', e => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        const focused = slides.findIndex(slide => slide.contains(e.target as Node));
        if (focused < 0) return;
        e.preventDefault();
        const target = slides[focused + (e.key === 'ArrowLeft' ? -1 : 1)];
        if (!target) return;
        target.querySelector('button')?.focus({ preventScroll: true });
        rail.scrollTo({
          left: target.offsetLeft - slides[0].offsetLeft,
          behavior: reducedMotion() ? 'auto' : 'smooth',
        });
      });

      let drag: { id: number; x: number; left: number } | null = null;
      rail.addEventListener('pointerdown', e => {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        drag = { id: e.pointerId, x: e.clientX, left: rail.scrollLeft };
      });
      window.addEventListener('pointermove', e => {
        if (!active || !drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x;
        if (!rail.classList.contains('dragging')) {
          if (Math.abs(dx) < 6) return;
          rail.setPointerCapture(e.pointerId);
          rail.classList.add('dragging');
        }
        rail.scrollLeft = drag.left - dx;
      });
      const end = (e: PointerEvent) => {
        if (!drag || e.pointerId !== drag.id) return;
        drag = null;
        rail.classList.remove('dragging');
      };
      window.addEventListener('pointerup', end);
      window.addEventListener('pointercancel', end);
      rail.addEventListener('lostpointercapture', end);

      const musou = rail.querySelector<HTMLButtonElement>('[data-game="musou"]')!;
      musou.onclick = () => openHub('musou', musou);
      const radio = rail.querySelector<HTMLButtonElement>('[data-game="radio"]')!;
      radio.onclick = async () => {
        if (radio.getAttribute('aria-busy') === 'true') return;
        const label = radio.querySelector('.mg-action span')!;
        radio.setAttribute('aria-busy', 'true');
        label.textContent = '加载中';
        try { await openRadio(); }
        finally {
          radio.removeAttribute('aria-busy');
          label.textContent = '进入';
        }
      };
    },
  };
}
