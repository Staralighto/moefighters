import { staticUrl } from '../assets/loader.ts';
import { PLAYABLE_BY_ID } from '../data/characters.ts';
import { avatarPath } from '../data/skins.ts';
import { dressCharacter } from '../shop/state.ts';
import { MAX_FLOOR } from './constants.ts';
import { RELICS } from './relics.ts';
import { difficultyHealthBonus, MAX_DIFFICULTY } from './run.ts';
import type { RadioSave } from './save.ts';

export type MenuScreen = 'home' | 'difficulty' | 'catalog';
export const tierLabel = (n: number): string => String(n).padStart(2, '0');
export const icon = (id: string): string => `<svg viewBox="0 0 256 256" aria-hidden="true"><use href="#${id}"/></svg>`;

function header(title: string): string {
  return `<header class="pk-head cm-radio-head">
    <button class="pk-back" type="button" data-act="home" aria-label="返回午夜电台">${icon('i-arrow-left')}</button>
    <div class="pk-title"><h1>${title}</h1></div>
  </header>`;
}

export function radioHome(save: RadioSave): string {
  const run = save.active?.run;
  const hero = run && PLAYABLE_BY_ID.get(run.heroId);
  const summary = run && hero ? `
    <div class="cm-radio-resume">
      <img src="${staticUrl(avatarPath(dressCharacter(hero)))}" alt="">
      <div><b>${hero.name}</b><span>第 ${run.floor} / ${MAX_FLOOR} 层 · 难度 ${tierLabel(run.difficulty)}</span></div>
      <button type="button" class="cm-radio-discard" data-act="discard-open">放弃本局</button>
    </div>` : '';
  return `
    <div class="cm-radio-poster">
      <div class="cm-radio-tower" aria-hidden="true"></div>
      <div class="cm-radio-lockup">
        <span aria-hidden="true">MIDNIGHT<br>RADIO</span>
        <h1>午夜电台</h1>
      </div>
      <div class="cm-radio-frequency" aria-hidden="true"><b></b><span>FM</span><span>88</span><span>92</span><span>96</span><span>100</span><span>104</span><span>108</span></div>
    </div>
    <header class="pk-head cm-radio-head">
      <button class="pk-back" type="button" data-act="exit" aria-label="离开午夜电台">${icon('i-arrow-left')}</button>
    </header>
    <nav class="cm-radio-nav" aria-label="午夜电台">
      <button class="rm-action-btn primary cm-radio-start" type="button" data-act="resume"><span>${run ? '继续游戏' : '开始游戏'} ${icon('i-play')}</span></button>
      ${summary}
      <button class="rm-action-btn ghost" type="button" data-act="difficulty"><span>难度选择 <b>${tierLabel(save.difficulty)} ${icon('i-caret-right')}</b></span></button>
      <button class="rm-action-btn ghost" type="button" data-act="catalog"><span>收藏品图鉴 ${icon('i-caret-right')}</span></button>
      <p class="cm-radio-save-note" role="status" hidden></p>
    </nav>
    ${run ? `<dialog class="cm-radio-confirm" aria-labelledby="cm-radio-discard-title">
      <h2 id="cm-radio-discard-title">放弃这次进度？</h2>
      <p>放弃后将清除当前这一局的存档。</p>
      <div>
        <button class="rm-action-btn ghost" type="button" data-act="discard-close" autofocus><span>取消</span></button>
        <button class="rm-action-btn primary" type="button" data-act="discard"><span>放弃本局</span></button>
      </div>
    </dialog>` : ''}`;
}

const dialTicks = Array.from({ length: 41 }, (_, i) => {
  const major = i % 5 === 0;
  return `<line x1="220" y1="44" x2="220" y2="${major ? 60 : 52}" stroke-width="${major ? 2.8 : 1.4}" transform="rotate(${i * 4.5 - 90} 220 220)"/>`;
}).join('');

export function radioDifficulty(selected: number, unlocked: number): string {
  const locked = selected > unlocked;
  const unlock = locked ? `通关难度 ${tierLabel(selected - 1)} 后解锁`
    : selected < unlocked ? '已通关' : selected < MAX_DIFFICULTY ? '通关后解锁下一档' : '最高难度';
  const tiers = Array.from({ length: MAX_DIFFICULTY }, (_, i) => {
    const n = i + 1;
    const locked = n > unlocked;
    return `<button class="cm-radio-tier${locked ? ' locked' : ''}" type="button" data-tier="${n}" aria-label="难度 ${n}${locked ? '，未解锁' : ''}" aria-pressed="${n === selected}">
      ${tierLabel(n)}${locked ? icon('i-lock') : ''}
    </button>`;
  }).join('');
  return `${header('难度选择')}
    <div class="cm-radio-content cm-radio-tuning">
      <div class="cm-radio-tier-grid" aria-label="难度档位">${tiers}</div>
      <div class="cm-radio-difficulty-detail" aria-live="polite">
        <div class="cm-radio-dial">
          <svg class="cm-radio-dial-art" viewBox="0 0 440 440" aria-hidden="true">
            <defs>
              <radialGradient id="cm-dial-face">
                <stop offset="0" stop-color="var(--radio-darker)"/>
                <stop offset=".82" stop-color="var(--radio-darker)"/>
                <stop offset="1" stop-color="var(--violet)"/>
              </radialGradient>
              <pattern id="cm-dial-rim" width="6" height="6" patternUnits="userSpaceOnUse">
                <circle cx="1.5" cy="1.5" r="1.25" fill="var(--void)"/>
                <circle cx="4.5" cy="4.5" r="1.25" fill="var(--void)"/>
              </pattern>
            </defs>
            <circle cx="220" cy="220" r="218" fill="var(--violet)"/>
            <circle cx="220" cy="220" r="216" fill="none" stroke="var(--white)" stroke-width="3" opacity=".32"/>
            <circle cx="220" cy="220" r="209" fill="none" stroke="url(#cm-dial-rim)" stroke-width="14" opacity=".64"/>
            <circle cx="220" cy="220" r="201" fill="var(--void)"/>
            <circle cx="220" cy="220" r="191" fill="url(#cm-dial-face)" stroke="var(--violet)" stroke-width="2"/>
            <g fill="none" stroke="var(--amber)">
              <path d="M44 220a176 176 0 0 1 352 0" stroke-width="1.5"/>
              ${dialTicks}
            </g>
            <path d="M201 25h38l-19 40z" fill="var(--amber)" stroke="var(--void)" stroke-width="5"/>
          </svg>
          <strong class="cm-radio-dial-index" aria-label="难度 ${selected}">${tierLabel(selected)}</strong>
          <p class="cm-radio-dial-bonus"><span>敌人生命值</span><strong>+${difficultyHealthBonus(selected)}%</strong></p>
          <p class="cm-radio-dial-extra">附加规则 <span>待定</span></p>
          <p class="cm-radio-unlock">${unlock}</p>
        </div>
        <button class="rm-action-btn primary" type="button" data-act="difficulty-confirm" ${locked ? 'disabled' : ''}><span>确认难度</span></button>
      </div>
    </div>`;
}

export function radioCatalog(selected: number, collected: RadioSave['collected']): string {
  const items = RELICS.map((r, idx) => {
    const known = collected.includes(r.id);
    return `<button class="cm-radio-slot" type="button" data-collection="${idx}" aria-label="${known ? r.name : `未收录藏品 ${tierLabel(idx + 1)}`}" aria-pressed="${idx === selected}">
      ${known ? `<img src="${staticUrl(r.icon)}" alt="">` : '<span aria-hidden="true">?</span>'}
    </button>`;
  }).join('');
  return `${header('收藏品图鉴')}
    <div class="cm-radio-content cm-radio-catalog">
      <section class="cm-radio-collection" aria-label="收藏品列表">
        <p class="cm-radio-count">已收录 <strong>${collected.length}</strong> / ${RELICS.length}</p>
        <div class="cm-radio-grid-scroll"><div class="cm-radio-grid">${items}</div></div>
      </section>
      <div class="cm-radio-preview" aria-live="polite"></div>
    </div>`;
}
