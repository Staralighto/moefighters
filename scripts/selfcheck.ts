/* Headless rule check: runs the fixed-step engine without DOM or canvas. `npm run check`. */
import { FightGame, type Effect, type GameOptions } from '../src/game/game.ts';
import { lockComeback } from '../src/game/lock.ts';
import { dreadMul } from '../src/game/combat.ts';
import { LOCK_LIVE_END, LOCK_LIVE_BOW, heartTier, YOMOGI_BODY, FILLS, METEOR, BURROW, WARREN, CHISATO_LECTURE_SPAN, lectureSquash, kneadSquash } from '../src/render/clips.ts';
import { drawHeartBack, drawHeartFront, drawYomogiFx } from '../src/render/yomogiFx.ts';
import { drawTokoFx, drawTokoSoloLight } from '../src/render/tokoFx.ts';
import { auraRuiSeal, drawRuiFx, drawRuiShot } from '../src/render/ruiFx.ts';
import { drawNanamiFx } from '../src/render/nanamiFx.ts';
import { BUSHIDO_CREEP, BUSHIDO_LUNGE, BUSHIDO_SPAN, VEIL_NORMAL, VEIL_SHOT, clockRings, drumShotTime, escapePulse, hit, holdNoteSpan, outshines, violetHidden, withGuard } from '../src/game/combat.ts';
import { FLIGHT_HOP, vowBeatTime, VOW_BEATS, PRACTICE_GAP1, PRACTICE_HITS, practiceBeat, practiceGap, practiceRow, practiceStrums, FAMILY_MEMBERS, familyLife, PUFF_STOP, PLAY, PLAY_BYE, PLAY_DRAW, PLAY_FIGURES, PLAY_HOUSE, PLAY_PASS, PLAY_SLASHES, RARE_TIME, EAR, WIDE, WIDE_DROPS, WIDE_POP } from '../src/render/clips.ts';
import { SHEET_SCALE } from '../src/render/proportions.ts';
import { PLAYABLE, PUBLIC_ROSTER, ROSTER as GAME_ROSTER, ROSTER_BY_ID, bandMembers, guestsFor } from '../src/data/characters.ts';
import { TEST_FIGHTERS } from './test-fighters.ts';
import { SHORT_NAMES } from '../src/data/shortNames.ts';
import { PORTRAITS } from '../src/data/portraits.gen.ts';
import { checkHub } from './hub-selfcheck.ts';
import { BANDS, BAND_BY_ID, IPS, groupOf, groupOrder, ipOf } from '../src/data/bands.ts';
import { AIR_SKILLS, skill } from '../src/data/skills.ts';
import { STAGES } from '../src/data/stages.ts';
import { CONTROLS, FLOOR, COMBO_DECAY, STEP, W, X_MAX, X_MIN } from '../src/game/constants.ts';
import { ASSEMBLE, ASSEMBLE_STOP, BUSHIDO_TAIL, bushidoClip, clipFor, crashRow, DRUM_SLUMP, drumRow, ROLL, ROLL_BEATS, ROLL_MAX, rollGap, flameFrame, IAIDO_DECIDE, IAIDO_GAP, IAIDO_RECOVER, riotCell, BLOOD, OBLIVION, TWIN_MOON } from '../src/render/clips.ts';
import { RIB_OX, SKEWER_OX, STEAK_OX } from '../src/render/ritsuSheet.ts';
import { kujiFlash, KUJI, KUJI_STEP, mortisAfterimage, sealSwell } from '../src/render/fx.ts';
import { shouldGoLite } from '../src/render/fxQuality.ts';
import { backingScale, portraitBodyScale, superZoom, teamGlowOn } from '../src/render/renderer.ts';
import { musouVisibility } from '../src/render/musouCam.ts';
import { previewFighter, gainEnergy, skillsOf, type Fighter } from '../src/game/fighter.ts';
import { addMod, atkMul, clearMod, incomingMul, jumpMul, moveSign, speedMul } from '../src/game/mods.ts';
import { DEFAULT_MARK, hasStatus, isRecruit, layStatus, statusCount, statusMask } from '../src/game/status.ts';
import { STATUS_MARKS, drawStatusAuras, drawStatusEffect } from '../src/render/statusMarks.ts';
import { drawShizukuFx, drawShizukuShot } from '../src/render/shizukuFx.ts';
import { drawSaayaFx, drawSaayaShot } from '../src/render/saayaFx.ts';
import { drawKanonFx, drawKanonShot } from '../src/render/kanonFx.ts';
import { wanderAt } from '../src/game/kanonPath.ts';
import { drawAkoFx, drawAkoShot } from '../src/render/akoFx.ts';
import { drawTomoeFx } from '../src/render/tomoeFx.ts';
import { drawMayaFx, drawMayaShot } from '../src/render/mayaFx.ts';
import { drawTsugumiFx, drawTsugumiShot } from '../src/render/tsugumiFx.ts';
import { drawKasumiFx, drawKasumiShot } from '../src/render/kasumiFx.ts';
import { markOn as kasumiMark, stickersOf as kasumiStickers } from '../src/game/kasumi.ts';
import { effortOf } from '../src/game/tsugumi.ts';
import { drawNijikaFx, drawNijikaShot, drawNijikaRollBack } from '../src/render/nijikaFx.ts';
import { attackStance } from '../src/game/nijika.ts';
import { drawKitaFx, drawKitaShot } from '../src/render/kitaFx.ts';
import { auraShioriSeal, drawShioriFx, drawShioriShot, SHIORI_HOVER_LIFT } from '../src/render/shioriFx.ts';
import { drawOrimoeFx, drawOrimoeStop, ORIMOE_HOVER_LIFT } from '../src/render/orimoeFx.ts';
import { weaveTotal } from '../src/game/orimoe.ts';
import { ORIMOE_WARP, ORIMOE_WEAVE } from '../src/render/clips.ts';
import { hoverLift, stepHover } from '../src/render/hover.ts';
import { auraRyoIou, auraRyoSick, drawRyoFx } from '../src/render/ryoFx.ts';
import { drawNinaFx, drawNinaShot } from '../src/render/ninaFx.ts';
import { thornLevel } from '../src/game/nina.ts';
import { drawMomokaFx, drawMomokaShot } from '../src/render/momokaFx.ts';
import { drawSubaruFx } from '../src/render/subaruFx.ts';
import { drawTomoFx, drawTomoShot } from '../src/render/tomoFx.ts';
import { drawRupaFx } from '../src/render/rupaFx.ts';
import { drawKaoruFx, drawKaoruShot } from '../src/render/kaoruFx.ts';
import { drawHagumiFx, drawHagumiShot } from '../src/render/hagumiFx.ts';
import { AKO_CHANT } from '../src/game/akoPath.ts';
import { drawRinkoFx, drawRinkoShot } from '../src/render/rinkoFx.ts';
import { drawRimiFx, drawRimiShot } from '../src/render/rimiFx.ts';
import { RIMI_POSE, RIMI_TOSS } from '../src/game/rimiPath.ts';
import { SCRIPTS as RIMI_SCRIPTS, SLOT_TINTS } from '../src/game/scripts.ts';
import { RINKO_DOT_GAP, RINKO_TENT } from '../src/game/rinkoPath.ts';
import { drawChieriFx } from '../src/render/chieriFx.ts';
import { assetUrl, assetsFor, easeLoad, imageSources, linkRate, liteFight, liteSrc, nextSrc, portraitSrc, SLOW_RATE, stageThumbSrc, withLoadTimeout } from '../src/assets/loader.ts';
import { acceptBlank, isTouchJump, matchStickTouch, stickFingerGone, thumbBandTop, touchRelease, turnedStickDelta } from '../src/game/input.ts';
import { BIT_ATK, BIT_LEFT, BIT_SOFT, NET_BUILD, InputClock, RemotePad, TAP_SLOTS, applyRemoteBits, cleanCode, packBits, readEvents, readPad, tapSlot, type PadEvent } from '../src/net/proto.ts';
import { dec, enc, GAME_FIELDS, IdBook, NO_WIRE, PART_BYTES, applyState, captureState, diffState, partText, patchState, readPart, splitParts, type WireState } from '../src/net/state.ts';
import { iceList, parseIce } from '../src/net/config.ts';
import { HASH_EVERY, LockSession, Rng, SNAP_RTT_MS, TICK_MS, TICK_STEPS, dumpGame, hashGame, loadGame } from '../src/net/lock.ts';
import { EchoBook, HOST_LEAD_MS, applyClaimHit, coastHost, guestFrame, netAudio, queueGuestState, reconcileGuestPred, resetNetForTest, snapshotGuestPred, stepSoftOffset, syncHostGuestPos, type SoftOffset } from '../src/net/play.ts';
import { stateFor } from '../src/game/animState.ts';
import { createGuest, createHost, decodeFrame, relayAddressCount, relaysCovered, sealCandidates, selectedPath, turnHosts, turnUrlHost } from '../src/net/rtc.ts';
import { LocalPad } from '../src/net/localPad.ts';
import { swipeEdgeBlock, swipeEdgeHit, swipeEdgeSlide, swipeGuardPop, swipeGuardWanted, toyScriptWanted } from '../src/ui/swipeBack.ts';
import { battleFrame, comboAnchor, pictureHud } from '../src/ui/battleFrame.ts';
import { clampStick, visibleBox } from '../src/ui/stageFit.ts';
import { onMediaChange } from '../src/ui/media.ts';
import { buildReport, humanTeam, rankOf, sanitizeReport } from '../src/game/report.ts';
import { miniSeal, readStamps, recordClear, recordMatchClear, renderStampBook, stampOf } from '../src/ui/stamps.ts';
import '../src/save/sections.ts';
import '../src/save/inventory.ts';
import '../src/tasks/progress.ts';
import { equip, equipped, owns, revoke } from '../src/save/inventory.ts';
import { ITEM_BY_ID } from '../src/shop/catalog.ts';
import { buy, claimFollowItem, clearFollowVerified, current, equippedSkinId, giftOptions, hasFollowVerified, unwear } from '../src/shop/state.ts';
import { earn, shards, spend } from '../src/save/wallet.ts';
import { isToyHost, parseAuthorSelfResp, parseFollowError, parseFollowResp } from '../src/ui/toySdk.ts';
import { CHAR_SKINS, applySkin, applySkinDef, avatarFallbackChain, avatarPath, portraitKey, skinIdFromItem, skinItemId, validSkinFor, viewKey, viewOf, type CharSkin } from '../src/data/skins.ts';
import { exportSave, planImport, SAVE_GAME } from '../src/save/registry.ts';
import { onOtherTab } from '../src/save/storage.ts';
import { checkDevice } from './device-selfcheck.ts';
import { checkSelect } from './select-selfcheck.ts';
import { TOUCH_LAYOUT } from '../src/ui/touchLayout.data.ts';
import { cameraTarget, CAM_MIN_RATIO } from '../src/ui/battleCamera.ts';
import { DEFAULT_ULT_ICON, ultIcon } from '../src/ui/touchIcons.ts';
import { assignSlotWho, guideIndex, parseRosterThumb, skillHTML, stageCover } from '../src/ui/select.ts';
import { GLOSSARY, GLOSSARY_BY_NAME, extractTerms, renderTerms, stripTerms } from '../src/data/glossary.ts';
import { BLOCKED_CODE_HASHES, CODE_SALT, CODENAME_ADJS, CODENAME_CHARS, READY_SECONDS, formatCodename, hashCodeNum, isBlockedCodeNum, rollCodeNum, validCodenameText } from '../src/ui/online.ts';
import { placePick } from '../src/ui/settings.ts';
import { DARK_ISLAND, MIN_CONTRAST, PAPER, auditCss, contrast, deriveScheme, parseColor, readTokens, themeCss } from '../src/theme/palette.ts';
import { cycleMusicOrder, nextTrack, resolveMusicPrefs, shouldShuffleOnFight, shouldWarmNext, shuffleStartIndex, stepTrack } from '../src/audio/bgm.ts';
import { migrateLinearSlider, musicGain, MUSIC_CAP } from '../src/audio/mix.ts';
import { POOL, aggregatePicks, bestLabel, drawThree, readBest, rollEnemies, stageSetup } from '../src/ui/challenge.ts';
import { checkSpriteGuard } from './sprite-guard.ts';
import { PAREO_HAIR_MASKS, recolorWigPixels } from '../src/render/pareoWig.ts';
import { PAREO_WIGS } from '../src/render/clips.ts';
import { noteJab } from '../src/game/ai.ts';
import { CHAPTERS, HEROES, difficultyOf, formatOf, goalText, storyFoes } from '../src/story/chapters.ts';
import { idOf, parseScript } from '../src/story/parse.ts';
import { PROPS, PROP_VERBS } from '../src/story/props.ts';
import { FX_LASTING, FX_NAMES } from '../src/story/fx.ts';
import { block as stageBlock, enter as stageEnter, openStage, reaim as stageReaim, SLOT_X, type Body as StageBody } from '../src/story/stage.ts';
import { applyUpgrade, createBuild, evoHintFor, listBuild, rollUpgradeChoices } from '../src/musou/upgrades.ts';
import { MusouDirector } from '../src/musou/director.ts';
import { readMusouRecords, recordMusouRun } from '../src/musou/records.ts';
import { CardBattle, type MobKind } from '../src/cards/battle.ts';
import { MOB_SHEET_FRAMES, MOBS } from '../src/cards/constants.ts';
import { skillCard } from '../src/cards/convert.ts';
import { CardDirector } from '../src/cards/director.ts';
import { COMMON_GENERIC_IDS, genericCard, RARE_GENERIC_IDS, statusCard, type GenericId } from '../src/cards/generic.ts';
import { analyzeMapCombats, generateMap, mobFaceHtml, reachableNodeIds } from '../src/cards/map.ts';
import { rollRelicChoices } from '../src/cards/relics.ts';
import { addNoise, advanceFloor, assistCardsOf, buildShop, CARD_ROSTER, gainExp, healRun, heroTagOf, newRun, rewardsFor } from '../src/cards/run.ts';
import { finishRadioRun, newBattleStep, parseRadioSave, restoreBattle, restoreRun, saveRun } from '../src/cards/save.ts';
import { FX_META } from '../src/cards/vfx.ts';

/* `npm run check` runs this file through node's type stripping: no bundler, and no @types/node to type
   `import 'node:fs'` with. `process.getBuiltinModule` reaches the same builtin without an import. */
declare const process: { getBuiltinModule(name: 'fs'): {
  readFileSync(path: string, encoding: 'utf8'): string;
  readFileSync(path: string): { readUInt32BE(offset: number): number };
  readdirSync(path: string, options: { recursive: true }): string[];
  statSync(path: string): { size: number };
}; getBuiltinModule(name: 'vm'): { Script: new (code: string, options?: { filename?: string }) => unknown };
  getBuiltinModule(name: 'timers'): { setImmediate(callback: () => void): void };
  getBuiltinModule(name: 'node:test'): { mock: {
    method(obj: typeof globalThis, key: 'fetch', replacement: typeof fetch): { mock: {
      callCount(): number; calls: { arguments: Parameters<typeof fetch> }[]; restore(): void;
    } };
    timers: { enable(options: { apis: ['setTimeout'] }): void; tick(ms: number): void; reset(): void };
  } };
};
const readFileSync = process.getBuiltinModule('fs').readFileSync;
const statSync = process.getBuiltinModule('fs').statSync;
const { setImmediate } = process.getBuiltinModule('timers');
const { mock } = process.getBuiltinModule('node:test');

checkSpriteGuard();
await checkDevice();
checkSelect();

const assert = {
  ok(v: unknown, msg: string) { if (!v) throw Error('FAIL: ' + msg); },
  equal(a: unknown, b: unknown, msg = '') { if (a !== b) throw Error(`FAIL: ${msg} expected ${String(b)} got ${String(a)}`); },
  deepEqual(a: unknown, b: unknown, msg = '') { if (JSON.stringify(a) !== JSON.stringify(b)) throw Error(`FAIL: ${msg} expected ${JSON.stringify(b)} got ${JSON.stringify(a)}`); },
};

const ROSTER = [...GAME_ROSTER, ...TEST_FIGHTERS];
for (const fighter of TEST_FIGHTERS) {
  assert.ok(!ROSTER_BY_ID.has(fighter.id), 'headless fighters are absent from the game roster');
  // The wire codec resolves skill references through this map.
  ROSTER_BY_ID.set(fighter.id, fighter);
}
const silent = { play() {} };
function rng(seed: number) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; }; }
/** Roster position by id. Checks pick subjects by id, so reordering ROSTER (band order) cannot
 *  silently swap the characters a test drills on. */
function at(id: string): number {
  const i = ROSTER.findIndex(c => c.id === id);
  if (i < 0) throw Error('FAIL: ' + id + ' is on the roster');
  return i;
}
function newGame(p1 = at('test-fast'), p2 = at('test-heavy'), mode: 'cpu' | 'training' = 'cpu', training?: { noCd: boolean; infiniteUlt: boolean }) {
  const g = new FightGame([ROSTER[p1], ROSTER[p2]], { mode, difficulty: 1, stage: STAGES[0], audio: silent, random: rng(7), training });
  run(g, 2.3);
  assert.equal(g.phase, 'fight', 'intro ends in fight');
  return g;
}
function run(g: FightGame, seconds: number) { for (let i = 0; i < Math.round(seconds / STEP); i++) g.step(STEP); }

// Both online receive paths must keep the local character sheet that feeds the HTML movelist.
{
  const host = newGame();
  const guest = newGame();
  const local = guest.fighters[1].data;
  const marker = '<img src=x onerror=alert(1)>';
  const forged = { ...local, skills: local.skills.map(s => ({ ...s, name: marker })) };
  const snap = captureState(host, new IdBook());
  const peer = snap.get('f1')!;
  peer.set('data', JSON.stringify(forged));
  peer.set('__proto__', '{"injected":true}');
  applyState(guest, snap, null, new Map());
  assert.equal(guest.fighters[1].data, local, 'snapshot cannot replace local character data');
  assert.equal('injected' in guest.fighters[1], false, 'snapshot cannot change the fighter prototype');

  const seed = new Rng(1);
  const wire = JSON.parse(dumpGame(host, seed));
  wire.fighters[1].data = forged;
  Object.defineProperty(wire, '__proto__', { enumerable: true, value: { injected: true } });
  loadGame(guest, seed, JSON.stringify(wire));
  assert.equal(guest.fighters[1].data, local, 'lockstep resync cannot replace local character data');
  assert.equal('injected' in guest, false, 'lockstep resync cannot change the game prototype');
  assert.ok(!skillHTML(guest.fighters[1].data, 0, false).includes(marker), 'peer markup does not reach the movelist');

  const pad = { bits: 0, taps: new Array(TAP_SLOTS).fill(0) };
  const lock = new LockSession(guest, seed, 1, {
    sendFast() {}, sendRel() {}, sample: () => pad, mute() {}, fallback() {}, log() {},
  });
  const inbound = lock as unknown as { remote: Map<number, unknown>; theirHash: Map<number, unknown> };
  lock.onMessage({ t: 'L', f: 100000, q: [[pad.bits, pad.taps]] }, 1);
  lock.onMessage({ t: 'H', k: 100000, h: 0 }, 1);
  assert.equal(inbound.remote.size + inbound.theirHash.size, 0, 'far-future peer messages cannot fill the buffers');
}
/** Turn the CPU slot into a dummy human with no keys so the AI leaves it alone. */
function dummy(g: FightGame) { g.fighters[1].controller = 1; return g.fighters[1]; }

// band registry: ids resolve, no orphan bands, dual affiliation and the sing's bandmate pool hold
{
  for (const c of GAME_ROSTER) for (const b of c.bands ?? []) {
    assert.ok(BAND_BY_ID.has(b), c.id + ': band ' + b + ' is registered');
  }
  for (const b of BANDS) {
    assert.ok(ROSTER.some(c => c.bands?.includes(b.id)), 'band ' + b.id + ' has at least one member');
  }
  // Groups run down the roster in the display order (bands.ts): work by work (BanG Dream! > 孤独摇滚！ >
  // 轻音少女 > Girls Band Cry), inside BanG Dream! Ave Mujica > MyGO!!!!! > 夢限大みゅーたいぷ > franchise
  // debut order > sumimi, and each work's bandless close that work.
  const runs: string[] = [];
  for (const c of GAME_ROSTER) {
    const g = groupOf(c);
    if (runs[runs.length - 1] !== g) runs.push(g);
  }
  assert.deepEqual(runs, ['ave-mujica', 'mygo', 'yumemita', 'poppin-party', 'roselia', 'hello-happy', 'sumimi', 'pastel-palettes', 'afterglow', 'raise-a-suilen', 'morfonica', 'millsage', 'ikka-dumb-rock', 'none:bang-dream', 'kessoku-band', 'togenashi-togeari', 'weavers'], 'roster order is the select-screen group order');
  {
    // On the select screen: works in IPS order, never revisited; inside a work the bandless come last.
    const works: string[] = [];
    let closed = false;
    for (const c of PLAYABLE) {
      const ip = ipOf(c);
      if (works[works.length - 1] !== ip) { works.push(ip); closed = false; }
      if (!c.bands?.length) closed = true;
      else assert.ok(!closed, c.id + ': a band member sits before the bandless of ' + ip);
    }
    assert.deepEqual(works, IPS.filter(ip => works.includes(ip)), 'works follow the IPS order and each forms one run');
    assert.deepEqual(works.slice(0, 2), ['bang-dream', 'bocchi-the-rock'], '孤独摇滚！ follows BanG Dream!');
    assert.equal(groupOf(ROSTER[at('viola')]), 'none:bang-dream', "薇欧拉 closes her own work's run");
    const order = groupOrder();
    assert.ok(order.indexOf('none:bang-dream') < order.indexOf('kessoku-band'), 'the stamp book lists the bandless before the next work');
  }
  assert.deepEqual(bandMembers('mygo', 'tomori').map(c => c.id), ['anon', 'rana', 'soyo', 'taki'], 'the sing calls her bandmates, never herself');
  assert.deepEqual(guestsFor([ROSTER[at('tomori')]], 'mygo').map(c => c.id), ['anon', 'rana', 'soyo', 'taki'], 'a sing loads the bandmates who are not already in');
  assert.ok(PLAYABLE.some(c => c.id === 'viola'), 'viola plays without a band');
}

// 削防 plans: multi-hit supers ramp the guard chip so the opening segments stay blockable and a
// later segment breaks the bar. Grabs and noBlock moves are exempt by design. Keep this table in
// step with docs/public/moves.md when a super's numbers change.
{
  const breaksAt: Record<string, number> = {
    nyamu: 4, sakiko: 10, anon: 5, rana: 10, soyo: 3, kokoro: 3, miyako: 5,
    eve: 5, tsukushi: 5, kanata: 6, mashiro: 2, nagi: 5, yomogi: 5, misaki: 5, tae: 6, mizuho: 6, bocchi: 5, toko: 4, rui: 5, nanami: 5, kanon: 7, ako: 9, rinko: 6, rimi: 5, hagumi: 6, nijika: 4, kita: 5, ryo: 5, nina: 4, momoka: 5, subaru: 8, tomo: 5, rupa: 4, shiori: 5,
  };
  const segments: Record<string, number> = {
    nyamu: 4, sakiko: 16, anon: 6, rana: 22, soyo: 3, kokoro: 3, miyako: 6,
    eve: 7, tsukushi: 6, kanata: 10, mashiro: 2, nagi: 7, yomogi: 6, misaki: 11, tae: 8, mizuho: 9, bocchi: 7, toko: 5, rui: 6, nanami: 5, kanon: 13, ako: 9, rinko: 7, rimi: 6, hagumi: 9, nijika: 6, kita: 6, ryo: 5, nina: 4, momoka: 5, subaru: 8, tomo: 6, rupa: 4, shiori: 5,
  };
  for (const [id, breakAt] of Object.entries(breaksAt)) {
    const s = ROSTER[at(id)].skills[5];
    const plan = s.guardPlan;
    assert.ok(plan?.length, id + ': the super declares a guard plan');
    const total = (n: number) => {
      let sum = 0;
      for (let i = 0; i < n; i++) sum += plan![Math.min(i, plan!.length - 1)];
      return sum;
    };
    assert.ok(total(breakAt - 1) < 100, `${id}: ${breakAt - 1} segments do not break the bar, ${total(breakAt - 1)}`);
    assert.ok(total(breakAt) >= 100, `${id}: segment ${breakAt} breaks the bar, ${total(breakAt)}`);
    assert.ok(total(segments[id]) >= 100, `${id}: the whole move can break the bar, ${total(segments[id])}`);
    const opening = s.fx === 'butterfly' ? plan![0] : total(2);
    assert.ok(opening < 40, `${id}: the opening stays under a chipped bar, ${opening}`);
    assert.equal(withGuard(s, breakAt + 99).guardDmg, plan![plan!.length - 1], id + ': a late segment repeats the last entry');
  }
  for (const id of ['uika', 'mutsumi', 'umiri', 'taki', 'layer', 'sayo', 'houka', 'mahoro', 'raika', 'miku', 'shizuku', 'chieri', 'himari', 'chisato', 'saaya']) {
    const s = ROSTER[at(id)].skills[5];
    assert.ok(!s.guardPlan && !s.guardDmg, id + ': the unblockable super carries no guard value');
  }
}

// slow phones: a long frame gap catches up at most 6 steps; only a slow touch device goes lite
{
  const g = new FightGame([ROSTER[at('test-fast')], ROSTER[at('test-heavy')]], { mode: 'cpu', difficulty: 1, stage: STAGES[0], audio: silent, random: rng(7) });
  g.advance(1000);
  g.advance(2000);
  assert.ok(g.age > 0 && g.age <= 6 * STEP + 1e-9, 'a 1s hitch advances at most 6 steps, got ' + g.age / STEP);
  assert.equal(shouldGoLite(16, true), false, '60fps touch stays full');
  assert.equal(shouldGoLite(30, false), false, 'desktop never goes lite');
  assert.equal(shouldGoLite(22, true), true, 'a touch device sustained below 50fps goes lite');
  const fight = backingScale(3, true, false);
  const musou = backingScale(3, true, false, true);
  assert.ok(backingScale(3, true, true) < fight && fight < 3, 'both touch fight tiers reduce high-DPR fill');
  assert.ok(backingScale(3, true, true, true) < musou && musou < fight, 'Musou has a tighter cap and lite still lowers it');
  assert.equal(backingScale(1.25, true, false, true), 1.25, 'the cap does not supersample low-DPR screens');
  assert.equal(backingScale(2, false, true), 2, 'desktop keeps the monitor ratio');
  assert.equal(backingScale(0, true, false), 1, 'a missing ratio falls back to 1');
  assert.equal(portraitBodyScale(true), 1.3, 'a portrait split draws bodies at 1.3×');
  assert.equal(portraitBodyScale(false), 1, 'landscape and desktop keep body scale at 1');
}

{
  const visible = musouVisibility({ a: 2, d: 3, e: -100, f: -60 }, 40, 440, 300);
  assert.equal(visible(65, 60, 8), true, 'a sprite overlapping the cropped edge stays visible');
  assert.equal(visible(60, 60, 8), false, 'a sprite fully left of the cropped edge is culled');
  assert.equal(visible(150, 18, 10, 3), true, 'a shadow crossing the top edge stays visible');
  assert.equal(visible(150, 16, 10, 3), false, 'a shadow above the shifted view is culled');
}

// light attack lands and builds energy
{
  const g = newGame(); const [p1, p2] = g.fighters; dummy(g);
  p2.x = p1.x + 60; p2.facing = -1;
  const hp = p2.hp, energy = p1.energy;
  g.keyDown('KeyJ'); run(g, .3);
  assert.ok(p2.hp < hp, 'light attack deals damage');
  assert.ok(p1.energy > energy, 'attacker gains energy on hit');
  assert.equal(p1.combo, 1);
}

// front block cuts damage, grab ignores it
{
  const g = newGame(); const [p1, p2] = g.fighters; dummy(g);
  p2.x = p1.x + 60; p2.facing = -1;
  g.keyDown('ArrowDown'); run(g, .1);
  assert.ok(p2.blocking, 'holding block key blocks');
  const hp = p2.hp, guard = p2.guard;
  g.keyDown('KeyJ'); run(g, .3);
  assert.ok(hp - p2.hp < 10, `blocked light does chip damage, got ${hp - p2.hp}`);
  assert.ok(p2.guard < guard, 'block drains guard');
  run(g, .3);
  const hp2 = p2.hp;
  g.keyDown('KeyO'); run(g, .5); // 快攻样本 O = 缠抱摔 grab
  assert.ok(hp2 - p2.hp > 50, `grab ignores block, got ${hp2 - p2.hp}`);
  assert.ok(p2.knocked > 0 || p2.y < 443, 'grab knocks down');
}

// blocking a projectile siphons the attacker's energy in proportion to the shot, silently
{
  const g = newGame(at('test-ranged'), at('test-heavy')); const [p1, p2] = g.fighters; dummy(g); // 远程样本 U = 火球
  p2.x = p1.x + 300; p2.facing = -1;
  g.keyDown('ArrowDown'); run(g, .1);
  p1.energy = 50;
  const before = p1.energy;
  g.keyDown('KeyU'); run(g, 1.1);
  assert.ok(p2.guard < 100, 'the fireball is blocked');
  // 42 damage: +4 block reward and ~2/s regen against a 12.6 drain, so the net is clearly negative
  assert.ok(p1.energy < before - 5, `blocked projectile drains energy, saw ${p1.energy}`);
  assert.ok(g.texts.every(t => !/气|能量|削减/.test(t.text)), 'the drain shows no text');
}

// blocking melee does not touch the attacker's energy
{
  const g = newGame(); const [p1, p2] = g.fighters; dummy(g);
  p2.x = p1.x + 60; p2.facing = -1;
  g.keyDown('ArrowDown'); run(g, .1);
  p1.energy = 50;
  const before = p1.energy;
  g.keyDown('KeyJ'); run(g, .4);
  assert.ok(p2.guard < 100, 'melee is blocked');
  assert.ok(p1.energy >= before, 'blocking melee does not drain energy');
}

// 完美格挡: an attack press while guarding, just before a melee hit, spends no guard, takes no chip,
// drains the swinger's meter and staggers them out of the swing
{
  const g = newGame(); const [p1, p2] = g.fighters; dummy(g);
  p2.x = p1.x + 60; p2.facing = -1;
  g.keyDown('ArrowDown'); run(g, .1);
  p1.energy = 50;
  const hp = p2.hp;
  g.keyDown('KeyJ'); g.keyDown('Numpad1'); g.keyUp('Numpad1');
  run(g, .2); // the hit, its longer freeze-frame, then the stagger lands on the next step
  assert.equal(p2.guard, 100, 'a perfect block spends no guard');
  assert.equal(p2.hp, hp, 'a perfect block takes no chip from a normal');
  assert.ok(p1.energy < 45, `a perfect block drains the swinger's meter, saw ${p1.energy}`);
  assert.ok(p1.stun > 0 && !p1.attack, 'the swinger staggers out of the swing');
  assert.ok(g.texts.some(t => t.text === '完美格挡'), 'the perfect block is called out');
}

// 完美格挡: a window that closes on nothing locks the next press out, so mashing is a plain guard
{
  const g = newGame(); const [p1, p2] = g.fighters; dummy(g);
  p2.x = p1.x + 60; p2.facing = -1;
  g.keyDown('ArrowDown'); run(g, .1);
  g.keyDown('Numpad1'); g.keyUp('Numpad1'); run(g, .2);
  assert.ok(p2.parryLock > 0, 'a whiffed window arms the lockout');
  g.keyDown('Numpad1'); g.keyUp('Numpad1');
  assert.equal(p2.parry, 0, 'a press inside the lockout opens nothing');
  g.keyDown('KeyJ'); run(g, .15);
  assert.ok(p2.guard < 100, 'the hit is a normal block');
  assert.ok(!g.texts.some(t => t.text === '完美格挡'), 'and no perfect block');
}

// 完美格挡: a perfect-blocked shot siphons double and answers with one counter orb; the orb's cooldown holds
{
  const g = newGame(at('test-ranged'), at('test-heavy')); const [p1, p2] = g.fighters; dummy(g); // 远程样本 U = 火球
  p2.x = p1.x + 300; p2.facing = -1;
  g.keyDown('ArrowDown'); run(g, .1);
  p1.energy = 50;
  const hp1 = p1.hp;
  g.keyDown('KeyU');
  for (let i = 0; i < 240 && !g.projectiles.some(p => p.owner === p1.id && Math.abs(p.x - p2.x) < 75); i++) g.step(STEP);
  g.keyDown('Numpad1'); g.keyUp('Numpad1');
  run(g, .15);
  assert.equal(p2.guard, 100, 'the shot is perfect-blocked');
  assert.ok(p1.energy < 35, `a perfect-blocked shot siphons more meter, saw ${p1.energy}`);
  assert.equal(g.projectiles.filter(p => p.owner === p2.id && p.skill.parryOrb).length, 1, 'one counter orb flies back');
  assert.ok(p2.parryOrbCd > 0, 'the orb goes on cooldown');
  assert.ok(g.projectiles.every(p => !p.skill.parryOrb || p.solid === false), 'the counter orb passes through enemy shots');
  run(g, .8);
  assert.ok(p1.hp < hp1, 'the counter orb lands on the shooter');
}

// super needs 100 energy and spends it
{
  const g = newGame(); const [p1] = g.fighters; dummy(g);
  p1.energy = 50;
  assert.equal(g.canAttack(p1, 5), false, 'super locked below 100');
  p1.energy = 100;
  g.keyDown('KeyL'); run(g, .05);
  assert.ok(p1.attack?.skill.super, 'super started');
  assert.ok(p1.energy < 1, 'super spends energy (then trickles back at 2/s)');
}

// a pricier super caps the meter at its own cost, and the cast spends exactly the bar
{
  const anon = ROSTER.findIndex(c => c.id === 'anon');
  assert.ok(anon >= 0, 'anon is on the roster');
  const g = newGame(anon, at('test-heavy')); const [p1] = g.fighters; dummy(g);
  assert.equal(p1.energyMax, 130, 'the meter caps at the super cost');
  p1.energy = 129;
  assert.equal(g.canAttack(p1, 5), false, 'the super stays locked below its own cost');
  gainEnergy(p1, 5);
  assert.equal(p1.energy, 130, 'gains clamp at the cap');
  g.keyDown('KeyL'); run(g, .05);
  assert.ok(p1.attack?.skill.super, 'the expensive super starts');
  assert.ok(p1.energy < 1, 'the cast spends the bar');
}

// projectile travels and connects at range
{
  const g = newGame(at('test-ranged'), at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
  p2.x = p1.x + 400; p2.facing = -1;
  const hp = p2.hp;
  g.keyDown('KeyU'); run(g, 1.5); // 远程样本 U = 火球
  assert.ok(p2.hp < hp, 'projectile hits at range');
}

// timeout resolves the round by health ratio
{
  const g = newGame(); const [, p2] = g.fighters; dummy(g);
  p2.hp -= 100; g.time = .05; run(g, .1);
  assert.equal(g.phase, 'roundend');
  assert.deepEqual(g.wins, [1, 0]);
  run(g, 2.5);
  assert.equal(g.round, 2, 'next round starts');
}

// two wins finish the match
{
  const g = newGame(); dummy(g);
  let ended = 0; g.options.onEnd = () => ended++;
  for (let r = 0; r < 2; r++) { run(g, 2.3); g.fighters[1].hp = 0; run(g, STEP); run(g, 2.5); }
  assert.equal(g.phase, 'finished');
  assert.equal(g.winnerTeam, 0);
  assert.equal(ended, 1);
}

// both slots CPU: nobody holds a pad, and both sides still walk in
{
  const g = new FightGame([ROSTER[at('test-fast')], ROSTER[at('test-ranged')]], {
    mode: 'cpu', difficulty: 1, stage: STAGES[0], audio: silent, random: rng(11),
    controllers: [null, null],
  });
  assert.equal(g.fighters[0].controller, null, 'left slot is CPU');
  assert.equal(g.fighters[1].controller, null, 'right slot is CPU');
  run(g, 4);
  assert.ok(g.fighters[0].x > 290, `left CPU walked, x=${g.fighters[0].x}`);
  assert.ok(g.fighters[1].x < 670, `right CPU walked, x=${g.fighters[1].x}`);
}

// master reads a startup the standard CPU ignores, because the bodies are outside the active-threat range
{
  const opts = { mode: 'cpu' as const, stage: STAGES[0], audio: silent, random: () => 0, controllers: [0, null] as (number | null)[] };
  function windup(difficulty: number) {
    const g = new FightGame([ROSTER[at('test-fast')], ROSTER[at('test-ranged')]], { ...opts, difficulty });
    g.phase = 'fight';
    const [human, cpu] = g.fighters;
    human.x = 400; cpu.x = 570;
    assert.ok(g.attack(human, 2), 'skill starts');
    const a = human.attack!;
    assert.ok(a.t < a.skill.start && Math.abs(human.x - cpu.x) > a.skill.range + 35, 'still winding up, outside the normal threat bubble');
    cpu.ai.wait = 0;
    g.step(STEP);
    return cpu;
  }
  const standard = windup(1);
  assert.equal(standard.dodge, 0, 'standard does not read the startup');
  assert.equal(standard.ai.block, 0, 'standard does not block the startup');
  const master = windup(2);
  assert.equal(master.dodge > 0 || master.ai.block > 0, true, 'master reads the startup');
}

// standard/master spend the first free frame. Easy still owes the reaction tax after hitstun.
{
  const opts = { mode: 'cpu' as const, stage: STAGES[0], audio: silent, random: () => 0, controllers: [0, null] as (number | null)[] };
  function bank(difficulty: number) {
    const g = new FightGame([ROSTER[at('test-fast')], ROSTER[at('test-ranged')]], { ...opts, difficulty });
    g.phase = 'fight';
    const cpu = g.fighters[1];
    cpu.stun = .3;
    cpu.ai.wait = .4;
    g.step(STEP);
    return cpu.ai.wait;
  }
  assert.ok(bank(0) > 0, 'easy keeps waiting through hitstun');
  assert.equal(bank(2), 0, 'master banks the wakeup frame');
}

// 铁壁: four J contacts in a row open a hidden window on master. Inside it a jab that lands on a master
// stuck in hitstun is guarded anyway, nothing but the guard's own text shows, the master swings back
// at once and a jab does not flinch that counter. Any other move resets the count; it closes into a cooldown.
{
  const make = (difficulty: number) => {
    const g = new FightGame([ROSTER[at('test-fast')], ROSTER[at('test-ranged')]], {
      mode: 'cpu', difficulty, stage: STAGES[0], audio: silent, random: () => 0, controllers: [0, null],
    });
    g.phase = 'fight';
    const [human, cpu] = g.fighters;
    human.x = 400; cpu.x = 460;
    return { g, human, cpu, jab: g.skillFor(human, 0) };
  };
  const easy = make(0);
  for (let n = 0; n < 6; n++) noteJab(easy.g, easy.cpu, easy.human, easy.jab);
  assert.equal(easy.cpu.ai.wall, 0, 'only master has the wall');

  const w = make(2);
  for (let n = 0; n < 5; n++) { w.human.cooldowns[0] = 0; w.human.attack = null; w.g.attack(w.human, 0); }
  w.human.attack = null;
  assert.equal(w.cpu.ai.wall, 0, 'presses alone never arm the wall');
  for (let n = 0; n < 3; n++) noteJab(w.g, w.cpu, w.human, w.jab);
  assert.equal(w.cpu.ai.wall, 0, 'three J contacts are not enough');
  w.human.cooldowns[1] = 0;
  assert.ok(w.g.attack(w.human, 1), 'one K');
  w.human.attack = null;
  noteJab(w.g, w.cpu, w.human, w.jab);
  assert.equal(w.cpu.ai.wall, 0, 'a K in between resets the count');
  for (let n = 0; n < 3; n++) noteJab(w.g, w.cpu, w.human, w.jab);
  assert.ok(w.cpu.ai.wall > 0, 'four J contacts in a row open the wall');

  w.cpu.stun = .25;
  const said: string[] = [];
  const say = w.g.text.bind(w.g);
  (w.g as { text: typeof w.g.text }).text = (t: string, ...r: Parameters<typeof w.g.text> extends [string, ...infer R] ? R : never) => { said.push(t); return say(t, ...r); };
  const hp0 = w.cpu.hp;
  w.human.cooldowns[0] = 0;
  assert.ok(w.g.attack(w.human, 0), 'jab into the stunned master');
  for (let i = 0; i < 30 && w.human.attack; i++) w.g.step(STEP);
  assert.ok(w.cpu.hp >= hp0 - 5, 'the stunned master still guards the mashed jab');
  assert.ok(!said.some(t => t.includes('霸体')), 'nothing announces the wall');
  for (let i = 0; i < 30 && !w.cpu.attack; i++) w.g.step(STEP);
  assert.ok(!!w.cpu.attack, 'the master answers straight away');
  const swing = w.cpu.attack!.serial;
  w.human.cooldowns[0] = 0; w.human.attack = null; w.human.stun = 0; w.human.parried = 0;
  w.g.attack(w.human, 0);
  for (let i = 0; i < 20; i++) w.g.step(STEP);
  assert.ok(w.cpu.attack?.serial === swing || w.cpu.stun <= 0, 'a jab into the counter does not flinch it');

  w.cpu.ai.wall = STEP / 2;
  w.g.step(STEP);
  assert.ok(w.cpu.ai.wall === 0 && w.cpu.ai.wallCd > 0, 'the wall closes into a cooldown');
  for (let n = 0; n < 4; n++) noteJab(w.g, w.cpu, w.human, w.jab);
  assert.equal(w.cpu.ai.wall, 0, 'no wall during the cooldown');
}

// a recovering swing is a jab, not an invincible super
{
  const g = new FightGame([ROSTER[at('test-fast')], ROSTER[at('test-ranged')]], {
    mode: 'cpu', difficulty: 2, stage: STAGES[0], audio: silent, random: () => 0, controllers: [0, null],
  });
  g.phase = 'fight';
  const [human, cpu] = g.fighters;
  human.x = 400; cpu.x = 490;
  assert.ok(g.attack(human, 0), 'human swings');
  const a = human.attack!;
  a.t = a.skill.start + .05;
  a.emitted = true;
  cpu.ai.wait = 0;
  cpu.energy = cpu.energyMax;
  g.step(STEP);
  assert.equal(cpu.attack?.index, 0, 'master jabs the recovery');
}

// pinned to the left wall, the way out is a jump toward center, not a back-dodge into the wall
{
  const g = new FightGame([ROSTER[at('test-fast')], ROSTER[at('test-ranged')]], {
    mode: 'cpu', difficulty: 2, stage: STAGES[0], audio: silent, random: () => 0, controllers: [0, null],
  });
  g.phase = 'fight';
  const [human, cpu] = g.fighters;
  cpu.x = X_MIN; human.x = 220;
  cpu.ai.wait = 0;
  g.step(STEP);
  assert.ok(cpu.vy < 0, 'cornered master jumps');
  assert.equal(cpu.ai.move, 1, 'the jump travels toward center');
  assert.equal(cpu.dodge, 0, 'no back-dodge into the wall');
}

// a full super bar in the corner still jumps; the zoning super waits behind that
{
  const g = new FightGame([ROSTER[at('test-fast')], ROSTER[at('test-ranged')]], {
    mode: 'cpu', difficulty: 2, stage: STAGES[0], audio: silent, random: () => 0, controllers: [0, null],
  });
  g.phase = 'fight';
  const [human, cpu] = g.fighters;
  cpu.x = X_MIN; human.x = 220;
  cpu.energy = cpu.energyMax;
  cpu.ai.wait = 0;
  g.step(STEP);
  assert.ok(cpu.vy < 0, 'meter does not replace the corner jump');
  assert.ok(cpu.attack?.index !== 5, 'the zoning super stays unspent');
}

// low hp with nobody swinging still allows a far, safe super (the blast is not a panic button)
{
  const g = new FightGame([ROSTER[at('test-fast')], ROSTER[at('viola')]], {
    mode: 'cpu', difficulty: 2, stage: STAGES[0], audio: silent, random: () => 0, controllers: [0, null],
  });
  g.phase = 'fight';
  const [human, cpu] = g.fighters;
  human.x = 100; cpu.x = 500;
  cpu.hp = 100;
  cpu.energy = cpu.energyMax;
  cpu.ai.wait = 0;
  g.step(STEP);
  assert.equal(cpu.attack?.index, 5, 'hurt viola still fuga from outside the blast');
}

// under a live swing, a close super whose invuln covers startup comes out; a point-blank self-blast does not
{
  const opts = { mode: 'cpu' as const, difficulty: 2, stage: STAGES[0], audio: silent, random: () => 0, controllers: [0, null] as (number | null)[] };
  function press(cpuId: string) {
    const g = new FightGame([ROSTER[at('test-ranged')], ROSTER[at(cpuId)]], { ...opts });
    g.phase = 'fight';
    const [human, cpu] = g.fighters;
    human.x = 400; cpu.x = 500;
    cpu.energy = cpu.energyMax;
    cpu.ai.wait = 0;
    assert.ok(g.attack(human, 0), 'human is swinging');
    g.step(STEP);
    return cpu;
  }
  assert.equal(press('test-fast').attack?.index, 5, '快攻样本 supers through pressure');
  assert.equal(press('ritsu').attack?.index, 5, 'ritsu opens the heal buff under pressure');
  assert.ok(press('viola').attack?.index !== 5, 'viola does not fuga at point blank');
}
{
  const g = new FightGame([ROSTER[at('test-ranged')], ROSTER[at('ritsu')]], {
    mode: 'cpu', difficulty: 2, stage: STAGES[0], audio: silent, random: () => 0, controllers: [0, null],
  });
  g.phase = 'fight';
  const [human, cpu] = g.fighters;
  human.x = 400; cpu.x = 500;
  cpu.energy = cpu.energyMax;
  cpu.feast = 2;
  cpu.ai.wait = 0;
  assert.ok(g.attack(human, 0), 'human is swinging');
  g.step(STEP);
  assert.ok(cpu.attack?.index !== 5, 'an already-running feast is not recast');
}

// 2v2: ally takes no damage, one enemy down keeps the round, a wipe scores
{
  const g = new FightGame([ROSTER[at('test-fast')], ROSTER[at('test-ranged')], ROSTER[at('test-heavy')], ROSTER[at('sakiko')]], {
    mode: 'team', difficulty: 1, stage: STAGES[0], audio: silent, random: rng(7),
  });
  const [p1, ally, e1, e2] = g.fighters;
  assert.equal(p1.team, 0);
  assert.equal(ally.team, 0);
  assert.equal(e1.team, 1);
  assert.equal(e2.team, 1);
  assert.equal(p1.controller, 0);
  assert.equal(ally.controller, null);
  assert.ok(ally.x < p1.x && p1.x < e1.x && e1.x < e2.x, 'teams spawn on opposite sides');
  for (const f of g.fighters) if (f !== p1) f.controller = 1;
  run(g, 2.3);
  assert.equal(g.phase, 'fight');
  const allyHp = ally.hp;
  assert.equal(hit(g, p1, ally, p1.data.skills[0], { hit: new Set() }), false, 'ally is not an enemy');
  assert.equal(ally.hp, allyHp, 'friendly hit deals no damage');
  p1.x = ally.x = 300;
  e1.x = e2.x = 700;
  run(g, STEP);
  assert.equal(p1.x, 300, 'teammates do not push each other');
  assert.equal(ally.x, 300, 'ally keeps the shared spot');
  assert.equal(e1.x, 700);
  assert.equal(e2.x, 700, 'enemy pair does not push each other');
  e1.x = 310;
  run(g, STEP);
  assert.ok(Math.abs(e1.x - p1.x) > 10, 'opponents still keep a gap');
  e1.hp = 0;
  run(g, STEP);
  assert.equal(g.phase, 'fight', 'one enemy down does not end the round');
  e2.hp = 0;
  run(g, STEP);
  assert.equal(g.phase, 'roundend');
  assert.deepEqual(g.wins, [1, 0]);
}

// challenge: solo human vs a master CPU pair on the right, single round decides, buffs arm
{
  const g = new FightGame([ROSTER[at('test-fast')], ROSTER[at('test-ranged')], ROSTER[at('test-heavy')]], {
    mode: 'challenge', difficulty: 2, stage: STAGES[0], audio: silent, random: rng(7),
    controllers: [0, null, null], roundsToWin: 1,
    mods: [{ baseDamage: 2, damage: 2.2, regen: .03 }, {}, {}],
  });
  const [p1, e1, e2] = g.fighters;
  e1.controller = 1; // dummy both CPUs so the stage stays scripted
  e2.controller = 1;
  assert.equal(p1.team, 0, 'the challenge solo is team 0');
  assert.equal(e1.team, 1, 'the challenge pair shares team 1');
  assert.equal(e2.team, 1);
  assert.equal(p1.controller, 0, 'the solo slot is the human');
  assert.ok(p1.x < e1.x && e1.x < e2.x, 'solo spawns left, CPU pair right');
  assert.equal(g.roundsToWin, 1, 'challenge is single round');
  assert.equal(p1.dmgMul, 2.2, 'damage buff armed');
  assert.equal(p1.baseDmgMul, 2, 'the mode base damage boost armed');
  assert.equal(p1.regen, .03, 'regen buff armed');
  assert.equal(e1.dmgMul, 1, 'enemies stay neutral');
  assert.equal(e1.baseDmgMul, 1, 'enemies stay neutral');
  assert.equal(e1.regen, 0, 'enemies stay neutral');
  run(g, 2.3);
  assert.equal(g.phase, 'fight', 'challenge intro ends in fight');

  p1.hp = 500;
  run(g, 1);
  assert.ok(Math.abs(p1.hp - 530) < .5, `regen heals 3% of max per second, hp ${p1.hp}`);
  p1.hp = 999;
  run(g, 1);
  assert.equal(p1.hp, 1000, 'regen stops at max health');

  const skill = p1.data.skills[0];
  p1.combo = 0; p1.comboTime = 0; p1.dmgMul = 1; p1.baseDmgMul = 1;
  const baseBefore = e2.hp;
  assert.equal(hit(g, p1, e2, skill, { hit: new Set() }), true, 'the hit connects');
  const base = baseBefore - e2.hp;
  p1.combo = 0; p1.comboTime = 0; p1.dmgMul = 2.2;
  const boostedBefore = e2.hp;
  hit(g, p1, e2, skill, { hit: new Set() });
  const boosted = boostedBefore - e2.hp;
  assert.ok(Math.abs(boosted - base * 2.2) < 1, `dmgMul multiplies final damage, ${base} -> ${boosted}`);
  // the mode's base boost is its own factor: (1+1) * (1+.2) = 2.4, not 1+1+.2 = 2.2
  p1.combo = 0; p1.comboTime = 0; p1.baseDmgMul = 2; p1.dmgMul = 1.2;
  const stackedBefore = e2.hp;
  hit(g, p1, e2, skill, { hit: new Set() });
  const stacked = stackedBefore - e2.hp;
  assert.ok(Math.abs(stacked - base * 2.4) < 1, `baseDamage multiplies deck buffs, ${base} -> ${stacked}`);
  run(g, .1); // drain the hit hitstop so the next step can actually reach the round check

  e1.hp = 0;
  run(g, STEP);
  assert.equal(g.phase, 'fight', 'one CPU down does not end the stage');
  e2.hp = 0;
  run(g, STEP);
  assert.equal(g.phase, 'roundend', 'wiping the pair ends the stage');
  let ended = 0;
  g.options.onEnd = () => ended++;
  run(g, 2.5);
  assert.equal(g.phase, 'finished', 'a single round finishes the challenge stage');
  assert.equal(g.winnerTeam, 0);
  assert.equal(ended, 1);
}

// challenge module: the shown foes join the stage, per-kind setup shape, growth, 99+ label
{
  const [a, b] = rollEnemies(2);
  assert.ok(a !== b, 'the two rolled enemies are distinct');
  assert.equal(rollEnemies(1).length, 1, '闯关 rolls a single foe');
  assert.deepEqual(rollEnemies(PLAYABLE.length).map(c => c.id).sort(), PUBLIC_ROSTER.map(c => c.id).sort(), 'challenge rolls only public opponents');
  const setup = stageSetup('brawl', ROSTER[at('test-fast')], [], 1, [ROSTER[at('test-ranged')], ROSTER[at('test-heavy')]], STAGES[0]);
  assert.equal(setup.characters.length, 3, 'a brawl stage fields the player plus two enemies');
  assert.equal(setup.characters[0].hp, ROSTER[at('test-fast')].hp * 2, 'brawl doubles base health');
  assert.equal(setup.characters[1].id, ROSTER[at('test-ranged')].id, 'the pair shown before the fight joins the stage');
  assert.equal(setup.characters[2].id, ROSTER[at('test-heavy')].id, 'the pair shown before the fight joins the stage');
  assert.equal(setup.characters[1].hp, ROSTER[at('test-ranged')].hp, 'stage 1 enemies are ungrown');
  assert.equal(setup.difficulty, 2, 'challenge locks master');
  assert.deepEqual(setup.controllers, [0, null, null], 'solo human, CPU pair');
  assert.deepEqual(setup.mods, [{ baseDamage: 2 }, {}, {}], 'no picks keeps the pair neutral, the player carries only the mode base boost');
  assert.equal(setup.stageNumber, 1, 'the first stage is stage 1');
  const grown2 = stageSetup('brawl', ROSTER[at('test-fast')], [], 2, [ROSTER[at('test-ranged')], ROSTER[at('test-heavy')]], STAGES[0]);
  assert.equal(grown2.characters[1].hp, Math.round(ROSTER[at('test-ranged')].hp * 1.05), 'stage 2 enemies gain one step of health');
  assert.ok(Math.abs(grown2.mods![1].damage! - 1.03) < 1e-9, 'stage 2 enemies gain one step of damage');
  const grown3 = stageSetup('brawl', ROSTER[at('test-fast')], [], 3, [ROSTER[at('test-ranged')], ROSTER[at('test-heavy')]], STAGES[0]);
  assert.equal(grown3.characters[1].hp, Math.round(ROSTER[at('test-ranged')].hp * 1.1), 'enemy growth stacks linearly per stage');
  assert.ok(Math.abs(grown3.mods![2].damage! - 1.06) < 1e-9, 'enemy damage growth stacks linearly per stage');
  const lifebuoy = stageSetup('brawl', ROSTER[at('test-fast')], ['lifebuoy', 'lifebuoy'], 2, [ROSTER[at('test-ranged')], ROSTER[at('test-heavy')]], STAGES[0]);
  assert.equal(lifebuoy.characters[0].hp, Math.round(ROSTER[at('test-fast')].hp * 2 * 1.08), 'lifebuoy stacks onto the doubled health');
  const lifebuoyMax = stageSetup('brawl', ROSTER[at('test-fast')], Array(7).fill('lifebuoy'), 2, [ROSTER[at('test-ranged')], ROSTER[at('test-heavy')]], STAGES[0]);
  assert.equal(lifebuoyMax.characters[0].hp, Math.round(ROSTER[at('test-fast')].hp * 2 * 1.2), 'lifebuoy stops stacking at its cap');
  assert.equal(stageSetup('brawl', ROSTER[at('test-fast')], [], 2, [ROSTER[at('test-ranged')], ROSTER[at('test-heavy')]], STAGES[0]).stageNumber, 2);
  const solo = stageSetup('climb', ROSTER[at('test-fast')], ['burn', 'lifebuoy'], 2, [ROSTER[at('test-ranged')]], STAGES[0]);
  assert.equal(solo.characters.length, 2, 'a climb stage fields the player plus one enemy');
  assert.deepEqual(solo.controllers, [0, null], 'climb is a plain 1v1');
  assert.equal(solo.characters[0].hp, Math.round(ROSTER[at('test-fast')].hp * 1.04), 'climb skips the doubled anchor, lifebuoy still stacks');
  assert.ok(Math.abs((solo.mods![0].damage ?? 1) - 1.05) < 1e-9, 'climb arms no base damage boost, only the deck');
  assert.equal(solo.characters[1].hp, Math.round(ROSTER[at('test-ranged')].hp * 1.05), 'climb enemies grow per stage too');
  assert.ok(Math.abs(solo.mods![1].damage! - 1.03) < 1e-9, 'climb enemy growth rides the same mods slot');
  const solo1 = stageSetup('climb', ROSTER[at('test-fast')], [], 1, [ROSTER[at('test-ranged')]], STAGES[0]);
  assert.equal(solo1.characters[0].hp, ROSTER[at('test-fast')].hp, 'climb stage 1 is raw values both ways');
  assert.deepEqual(solo1.mods, [{}, {}], 'climb stage 1 is raw values both ways');
  assert.equal(bestLabel(0), '0');
  assert.equal(bestLabel(99), '99');
  assert.equal(bestLabel(100), '99+');
  assert.equal(readBest('brawl'), 0, 'headless reads no cookie');
  assert.equal(readBest('climb'), 0, 'headless reads no cookie');
}

// card pool: fifteen unique ids, three-card draws that skip capped cards, caps priced per stage
{
  assert.equal(new Set(POOL.map(c => c.id)).size, POOL.length, 'pool ids are unique');
  assert.ok(POOL.every(c => Number.isInteger(c.cap) && c.cap >= 1), 'every card declares a stack cap');
  for (let i = 0; i < 40; i++) {
    const three = drawThree();
    assert.equal(new Set(three).size, 3, 'a draw deals three distinct cards');
    assert.ok(three.every(id => POOL.some(c => c.id === id)), 'draws come from the pool');
  }
  const capped = POOL.flatMap(c => Array<string>(c.cap).fill(c.id));
  assert.ok(drawThree(capped).every(id => POOL.some(c => c.id === id)), 'the all-capped fallback still deals from the pool');
  assert.deepEqual(drawThree(capped.slice(0, -1)), ['human'], 'with one card left under its cap, the deal is just that card');
  const m = aggregatePicks([
    ...Array(6).fill('burn'),
    ...Array(6).fill('okay'),
    ...Array(4).fill('sparkle'),
    ...Array(4).fill('band'),
    ...Array(6).fill('again'),
    ...Array(4).fill('latent'),
    ...Array(4).fill('dare'),
    ...Array(4).fill('fall'),
    ...Array(4).fill('ultimatum'),
    ...Array(6).fill('protect'),
    ...Array(6).fill('vain'),
    ...Array(3).fill('human'),
  ]);
  assert.ok(Math.abs((m.damage ?? 1) - 1.2) < 1e-9, 'damage caps at +20%');
  assert.ok(Math.abs((m.regen ?? 0) - .01) < 1e-9, 'regen caps at 1%/s');
  assert.ok(Math.abs((m.crit ?? 0) - .45) < 1e-9, 'crit caps at 45%');
  assert.ok(Math.abs((m.energyMul ?? 1) - 1.75) < 1e-9, 'energy gain caps at +75%');
  assert.ok(Math.abs((m.cdMul ?? 1) - Math.pow(.9, 4)) < 1e-9, 'cooldowns cap at -34%');
  assert.ok(Math.abs((m.lifesteal ?? 0) - .15) < 1e-9, 'lifesteal caps at 15%');
  assert.ok(Math.abs((m.thorns ?? 0) - .3) < 1e-9, 'thorns cap at 30%');
  assert.ok(Math.abs((m.lowHpDmg ?? 0) - .45) < 1e-9, '堕天 caps at +45%');
  assert.ok(Math.abs((m.executeDmg ?? 0) - .75) < 1e-9, '通牒 caps at +75%');
  assert.ok(Math.abs((m.stunMul ?? 1) - Math.pow(.85, 4)) < 1e-9, 'hitstun caps at -48%');
  assert.equal(m.escapeCombo, 3, 'the escape threshold bottoms out at 3');
  assert.ok(Math.abs((m.vainDamage ?? 0) - .4) < 1e-9, 'vain damage caps at +40%');
  assert.ok(Math.abs((m.vainEnergy ?? 0) - .6) < 1e-9, 'vain energy caps at +60%');
  assert.equal(m.deathSave, 2, 'cheat-death charges stop at two');
  const echo = aggregatePicks(['echo', 'echo', 'echo', 'echo', 'echo']);
  assert.ok(Math.abs((echo.comboTimeBonus ?? 0) - 1) < 1e-9, 'the combo window caps at +1s');
  assert.ok(Math.abs((echo.comboDecay ?? 1) - COMBO_DECAY * Math.pow(.75, 4)) < 1e-9, 'combo decay drops 25% per stack');
  const walk = aggregatePicks(['walk', 'walk', 'walk', 'walk', 'walk', 'walk', 'walk']);
  assert.ok(Math.abs((walk.moveMul ?? 1) - 1.18) < 1e-9, 'move speed caps at +18%');
  assert.ok(Math.abs((walk.dodgeCdMul ?? 1) - Math.pow(.8, 3)) < 1e-9, 'the dodge cooldown caps at -49%');
  assert.deepEqual(aggregatePicks([]), {}, 'no picks stays neutral');
}

// dare reflects melee damage silently
{
  const g = newGame(); const [p1, p2] = g.fighters; dummy(g);
  p2.thorns = .3; p2.x = p1.x + 60; p2.facing = -1;
  const before = p1.hp;
  g.keyDown('KeyJ'); run(g, .3);
  assert.ok(p1.hp < before, 'dare reflects melee damage back at the attacker');
  assert.ok(g.texts.every(t => !/反伤/.test(t.text)), 'the reflection shows no text');
}

// latent heals the attacker by a cut of the damage dealt
{
  const g = newGame(); const [p1, p2] = g.fighters; dummy(g);
  p1.lifesteal = .16; p1.hp = 500; p2.x = p1.x + 60; p2.facing = -1;
  g.keyDown('KeyJ'); run(g, .3);
  assert.ok(p1.hp > 500, `latent heals the attacker, hp ${p1.hp}`);
}

// human: lethal damage stops at 1 hp and spends the charge
{
  const g = newGame(); const [p1, p2] = g.fighters; dummy(g);
  p2.deathSave = 1; p2.hp = 5;
  hit(g, p1, p2, p1.data.skills[0], { hit: new Set() });
  assert.equal(p2.hp, 1, 'lethal damage stops at 1 hp');
  assert.equal(p2.deathSave, 0, 'the charge is spent');
  assert.ok(p2.invuln >= 1.5, 'the save grants invulnerability');
  assert.equal(p2.stun, 0, 'the save clears hitstun');
}

// vain: a kill arms the damage and energy bonus once for the rest of the round
{
  const g = newGame(); const [p1, p2] = g.fighters; dummy(g);
  p1.vainDmg = .15; p1.vainEnergy = .25; p2.hp = 1;
  hit(g, p1, p2, p1.data.skills[0], { hit: new Set() });
  assert.ok(Math.abs(p1.dmgMul - 1.15) < 1e-9, `a kill arms the vain damage bonus, saw ${p1.dmgMul}`);
  assert.ok(Math.abs(p1.energyMul - 1.25) < 1e-9, `a kill arms the vain energy bonus, saw ${p1.energyMul}`);
  p2.hp = 1;
  hit(g, p1, p2, p1.data.skills[0], { hit: new Set() });
  assert.ok(Math.abs(p1.dmgMul - 1.15) < 1e-9, 'the bonus does not re-arm within the round');
}

// protect: the combo escape fires at the lowered threshold
{
  const g = newGame(); const [p1, p2] = g.fighters; dummy(g);
  p2.escapeCombo = 5; p2.x = p1.x + 60; p2.facing = -1;
  p1.combo = 4; p1.comboTime = 1;
  hit(g, p1, p2, p1.data.skills[0], { hit: new Set() });
  assert.equal(p1.combo, 5, 'the combo counts to the threshold');
  assert.ok(p2.invuln > 0 && Math.abs(p2.stun - .24) < 1e-9, `the escape fires at combo 5, stun ${p2.stun}`);
}

// training: no clock, skills have no cooldown, meter stays full, a target only refills at 0
{
  const g = newGame(at('test-fast'), at('test-heavy'), 'training'); const [p1, p2] = g.fighters;
  p1.energy = 10; p2.hp = 400; run(g, 1);
  assert.equal(g.time, 60, 'training clock frozen');
  assert.equal(p1.energy, 100, 'training energy pinned');
  assert.equal(p2.hp, 400, 'a hurt target stays at the damage');
  g.keyDown('KeyU');
  g.step(STEP);
  assert.equal(p1.attack?.index, 2, 'the skill comes out');
  assert.equal(p1.cooldowns[2], 0, 'training skills have no cooldown');
  p1.cooldowns[0] = .4;
  g.step(STEP);
  assert.ok(p1.cooldowns[0] > .3, `normals keep their cooldown, left ${p1.cooldowns[0]}`);
  p2.hp = 0;
  g.step(STEP);
  assert.equal(p2.hp, p2.data.hp, 'an empty target refills');
}
{
  const g = newGame(at('test-fast'), at('test-heavy'), 'training', { noCd: false, infiniteUlt: false }); const [p1, p2] = g.fighters;
  assert.ok(p1.energy < 100, 'training can start without a full meter');
  p2.x = X_MAX;
  p2.hp = 400;
  g.keyDown('KeyU');
  g.step(STEP);
  assert.ok(p1.cooldowns[2] > .5, `skills cool down when the option is off, left ${p1.cooldowns[2]}`);
  const energy = p1.energy;
  run(g, 1);
  assert.ok(p1.energy < 100 && p1.energy > energy, 'energy recovers on its own and is not pinned');
  assert.equal(p2.hp, 400, 'turning the switches off does not bring the regen back');
}
// training: the summoned ally gets a brain, the ordinary dummy stays frozen
{
  const g = newGame(at('hotaru'), at('test-heavy'), 'training');
  const v2 = g.fighters[1];
  g.keyDown('KeyI');
  run(g, .8);
  const ally = g.fighters.find(f => f.minion);
  assert.ok(ally, 'the device joins in training');
  const from = ally!.x;
  run(g, 2);
  assert.ok(Math.abs(ally!.x - from) > 1, 'the training ally moves on its own brain');
  assert.equal(v2.ai.move, 0, 'the ordinary training dummy still has no AI stick');
}

// CPU fights back, and a player who faces it can hit it
{
  const g = newGame(); run(g, 20);
  assert.ok(g.totalHits[1] > 0, 'AI lands hits on an idle player');
  const [p1] = g.fighters;
  for (let i = 0; i < 15 * 120; i++) {
    const o = g.targetFor(p1);
    if (o) { g.keys.delete('KeyA'); g.keys.delete('KeyD'); g.keys.add(o.x > p1.x ? 'KeyD' : 'KeyA'); }
    if (i % 40 === 0) g.keyDown(['KeyJ', 'KeyU', 'KeyI'][(i / 40) % 3]);
    else if (i % 40 === 6) ['KeyJ', 'KeyU', 'KeyI'].forEach(k => g.keyUp(k));
    g.step(STEP);
  }
  assert.ok(g.totalHits[0] > 0, 'player lands hits on the CPU');
}

// pause freezes the sim
{
  const g = newGame(); const t = g.time;
  g.togglePause(true); run(g, 1);
  assert.equal(g.time, t, 'paused clock');
}

// air normals: J in the air reads the shared air skill; skills are grounded only
{
  const g = newGame(); const [p1, p2] = g.fighters; dummy(g);
  p2.x = p1.x + 70; p2.facing = -1;
  g.keyDown('KeyW'); run(g, .15);
  assert.ok(g.airborne(p1), 'jumped');
  assert.equal(g.canAttack(p1, 2), false, 'no skills in the air');
  const hp = p2.hp;
  g.keyDown('KeyJ'); run(g, STEP);
  assert.ok(p1.attack?.skill.air, 'J in the air is the air normal');
  run(g, .3);
  assert.ok(p2.hp < hp, 'air light hits a grounded target');
}

// tapping S dodges backward through a grab
{
  const g = newGame(); const [p1, p2] = g.fighters; dummy(g);
  p1.x = 500; p2.x = p1.x + 60; p2.facing = -1;
  const x = p1.x, hp = p1.hp;
  g.keyDown('KeyS'); run(g, .05); g.keyUp('KeyS'); run(g, STEP);
  assert.ok(p1.dodge > 0, 'short tap starts a dodge');
  g.keyDown('Numpad4'); run(g, .6); // 重装样本 U = 熊抱 grab
  assert.ok(x - p1.x > 280 && x - p1.x < 330, `dodge covers 35% of the stage, moved ${x - p1.x}`);
  assert.equal(p1.hp, hp, 'grab whiffs on the dodging fighter');
  assert.ok(p1.dodgeCd > 0, 'dodge goes on cooldown');
}

// holding S still blocks, and releasing after a hold is not a dodge
{
  const g = newGame(at('test-heavy'), at('test-ranged')); const [p1, p2] = g.fighters; dummy(g); // 重装样本 vs 远程样本
  p2.x = p1.x + 300; p2.facing = -1;
  g.keyDown('KeyS'); run(g, .3);
  assert.ok(p1.blocking && p1.dodge === 0, 'holding S blocks, no dodge');
  const hp = p1.hp;
  g.keyDown('Numpad4'); run(g, 1.2); // 远程样本 U = 火球
  assert.ok(hp - p1.hp > 0 && hp - p1.hp < 10, `projectile chipped through block, got ${hp - p1.hp}`);
  g.keyUp('KeyS'); run(g, STEP);
  assert.equal(p1.dodge, 0, 'long hold release does not dodge');
}

// upper catches a jumper and knocks it down
{
  const g = newGame(); const [p1, p2] = g.fighters; dummy(g);
  p2.x = p1.x + 70; p2.facing = -1;
  g.keyDown('ArrowUp'); run(g, .2);
  assert.ok(g.airborne(p2), 'target airborne');
  const hp = p2.hp;
  g.keyDown('KeyI'); run(g, .5); // 快攻样本 I = 旋风升龙
  assert.ok(p2.hp < hp, 'upper catches the jumper');
  assert.ok(p2.knocked > 0, 'upper knocks down');
}

// endure absorbs one strike during wind-up, then lands; a grab still breaks it
{
  const g = newGame(); const [p1, p2] = g.fighters; dummy(g);
  p2.x = p1.x + 60; p2.facing = -1;
  g.keyDown('Numpad5'); run(g, .05); // 重装样本 I = 重装样本冲肩 endure
  const serial = p2.attack?.serial;
  assert.equal(p2.attack?.endure, 1, 'endure move armed');
  const hp2 = p2.hp, hp1 = p1.hp;
  g.keyDown('KeyJ'); run(g, .2);
  assert.ok(p2.hp < hp2, 'light attack still damages the armoured fighter');
  assert.equal(p2.attack?.serial, serial, 'endure move not interrupted');
  assert.equal(p2.attack?.endure, 0, 'one hit absorbed');
  run(g, .6);
  assert.ok(p1.hp < hp1, 'the endure strike then lands');
}
{
  const g = newGame(); const [p1, p2] = g.fighters; dummy(g);
  p2.x = p1.x + 60; p2.facing = -1;
  g.keyDown('Numpad5'); run(g, .05);
  g.keyDown('KeyO'); run(g, .3); // 快攻样本 O = 缠抱摔
  assert.equal(p2.attack, null, 'grab interrupts the endure move');
  assert.ok(p2.knocked > 0, 'and knocks down');
}

// sweep out-ranges a heavy and knocks down, but only touches the ground
{
  const g = newGame(); const [p1, p2] = g.fighters; dummy(g);
  p2.x = p1.x + 140; p2.facing = -1;
  const hp = p1.hp;
  g.keyDown('Numpad6'); run(g, .4); // 重装样本 O = 地裂扫腿
  assert.ok(p1.hp < hp, 'sweep reaches past heavy range');
  assert.ok(p1.knocked > 0, 'sweep knocks down');
}
{
  const g = newGame(); const [p1, p2] = g.fighters; dummy(g);
  p2.x = p1.x + 140; p2.facing = -1;
  g.keyDown('Numpad6'); g.keyDown('KeyW'); run(g, .4);
  assert.equal(p1.hp, ROSTER[at('test-fast')].hp, 'sweep misses an airborne target');
}

// launch floats the target high and a jump attack juggles into a combo
{
  const g = newGame(at('test-ranged'), at('test-heavy')); const [p1, p2] = g.fighters; dummy(g); // 远程样本 I = 焰柱上挑
  p2.x = p1.x + 60; p2.facing = -1;
  g.keyDown('KeyI'); run(g, .2);
  assert.ok(p2.vy < -300 && g.airborne(p2), 'launch floats the target');
  assert.equal(p2.knocked, 0, 'launch is a float, not a knockdown');
  run(g, .35);
  g.keyDown('KeyW'); g.keyDown('KeyJ');
  let peak = 0, popped = false, popVy = 0;
  for (let i = 0; i < Math.round(.6 / STEP); i++) {
    g.step(STEP);
    peak = Math.max(peak, g.hitstop);
    if (!popped && p1.combo >= 2) { popped = true; popVy = p2.vy; }
  }
  assert.ok(p1.combo >= 2, `jump attack juggles, combo ${p1.combo}`);
  assert.ok(peak >= .08, `juggle hitstop, saw ${peak}`);
  assert.ok(popped && popVy < 0 && popVy > -200, `juggle pops slightly upward, saw ${popVy}`);
}

// CPU slips out of sustained block pressure instead of guard-breaking
{
  const g = newGame(at('test-fast'), at('test-heavy')); const [p1, cpu] = g.fighters; // fighters[1] is the AI
  cpu.guard = 10;
  let escaped = false;
  for (let i = 0; i < Math.round(2 / STEP); i++) {
    cpu.x = p1.x + 120; cpu.facing = -1; // pinned: threatened but out of light range
    if (!p1.attack) p1.attack = {
      skill: ROSTER[at('test-fast')].skills[0], index: 0, serial: ++p1.attackSerial,
      t: 0, emitted: false, shots: 0, hit: new Set(), burst: 0,
      endure: 0, liftAt: 0, tossAt: 0, hold: -1, anchor: 0,
    };
    g.step(STEP);
    if (cpu.dodge > 0 || cpu.dodgeCd > 0 || cpu.y < FLOOR - 1) { escaped = true; break; }
  }
  assert.ok(escaped, 'CPU dodges or jumps out of block pressure');
}

// CPU jumps up to meet a floated victim with an air normal
{
  const g = newGame(at('test-heavy'), at('test-fast')); const [vic, cpu] = g.fighters; // fighters[1] is the AI
  cpu.x = 400; cpu.facing = -1;
  let jumped = false, airFired = false;
  for (let i = 0; i < Math.round(1.5 / STEP); i++) {
    vic.x = 370; vic.y = FLOOR - 120; vic.vy = 0; vic.stun = Math.max(vic.stun, .5); // pinned float
    g.step(STEP);
    if (cpu.y < FLOOR - 1) jumped = true;
    if (cpu.attack?.skill.air) airFired = true;
    if (jumped && airFired) break;
  }
  assert.ok(jumped, 'CPU jumps after a floated victim');
  assert.ok(airFired, 'CPU meets them with an air normal');
}

// sprite clip routing: loco / normals / air / special stay on the intended sheet
{
  const idle = clipFor(previewFighter(ROSTER[at('test-fast')], 0));
  assert.equal(idle.sheet, 'common', 'idle uses common sheet');
  assert.deepEqual([idle.col, idle.row], [0, 0], 'idle cell');
  const runner = previewFighter(ROSTER[at('test-fast')], 0);
  runner.walk = 1;
  const run0 = clipFor(runner);
  assert.deepEqual([run0.sheet, run0.col, run0.row], ['common', 1, 0], 'run0');
  runner.animTime = 1 / 8;
  assert.deepEqual([clipFor(runner).col, clipFor(runner).row], [2, 0], 'run1');
  runner.animTime = 2 / 8;
  assert.deepEqual([clipFor(runner).col, clipFor(runner).row], [3, 0], 'run2');
  runner.animTime = 3 / 8;
  assert.deepEqual([clipFor(runner).col, clipFor(runner).row], [4, 0], 'run3');
  const g = newGame(); dummy(g);
  g.keyDown('KeyJ'); run(g, STEP);
  const light = clipFor(g.fighters[0]);
  assert.equal(light.sheet, 'common', 'ground J uses common');
  assert.equal(light.row, 1, 'ground light on row 1');
  assert.ok(light.col >= 2 && light.col <= 4, 'light phase col');
}
{
  const g = newGame(); dummy(g);
  g.keyDown('KeyW'); run(g, .15);
  g.keyDown('KeyJ'); run(g, STEP);
  const air = clipFor(g.fighters[0]);
  assert.equal(air.sheet, 'common', 'air J uses common');
  assert.equal(air.row, 2, 'air light on row 2');
}
{
  const g = newGame(); dummy(g);
  g.keyDown('KeyU'); run(g, STEP);
  const fastU = clipFor(g.fighters[0]);
  assert.equal(fastU.sheet, 'special', '快攻样本 U uses special');
  assert.equal(fastU.col, 0, 'U is column 0');
}
{
  const g = newGame(at('test-ranged'), at('test-heavy')); dummy(g);
  g.keyDown('KeyU'); run(g, STEP);
  const rangedU = clipFor(g.fighters[0]);
  assert.equal(rangedU.sheet, 'special', '远程样本 U uses special');
  assert.equal(rangedU.col, 0, 'U is column 0');
}

// bocchi: the box hides her and braces; the tsuchinoko crawls under a hit and slows; the thumbs feed her meter;
// the solo's comments cross the stage and the dive floors both of them; alone she hits harder; knocked down she
// comes apart instead of lying there, once per cooldown, and never out of a super.
{
  const bocchi = at('bocchi');
  const data = ROSTER[bocchi];
  for (const pic of ['box', 'tsuchinoko', 'kaiju', 'crumble']) {
    assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes(`/sprites/bocchi/${pic}.png`), pic + '.png is preloaded');
  }
  const jab = ROSTER[at('test-heavy')].skills[0];
  {
    const g = newGame(bocchi, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 200; p2.facing = -1;
    const hp0 = p2.hp, x0 = p1.x;
    g.keyDown('KeyU'); g.keyUp('KeyU'); run(g, .3);
    assert.ok(violetHidden(p1), 'inside the box no body is drawn');
    assert.ok(g.effects.some(e => e.type === 'bocchi-box'), 'the box is');
    const mine = p1.hp;
    hit(g, p2, p1, jab, { hit: new Set() });
    assert.ok(mine - p1.hp > 0 && mine - p1.hp < jab.damage, `a jab is cut inside the box, ${mine - p1.hp}`);
    assert.equal(p1.attack?.skill.fx, 'bocchi-box', 'and does not stop it');
    run(g, 1);
    assert.ok(p1.x > x0 + 150, 'the box slides');
    assert.ok(hp0 - p2.hp >= 36 && hp0 - p2.hp <= 40, `the bump lands once, at its written damage in the middle distance, ${hp0 - p2.hp}`);
    assert.ok(!violetHidden(p1) && !p1.attack, 'she is out again');
  }
  {
    const g = newGame(bocchi, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 400; p2.facing = -1;
    const hp0 = p2.hp;
    g.keyDown('KeyU'); g.keyUp('KeyU'); run(g, STEP * 2);
    assert.equal(p1.attack?.skill.damage, 48, 'nobody near at the cast: +20%');
    assert.ok(g.effects.some(e => e.type === 'bocchi-alone'), 'with its mark');
    run(g, 1.2);
    assert.equal(hp0 - p2.hp, 0, 'too far to reach');
    const near = newGame(bocchi, at('test-heavy')); const [n1, n2] = near.fighters; dummy(near);
    n2.x = n1.x + 80; n2.facing = -1;
    near.keyDown('KeyU'); near.keyUp('KeyU'); run(near, STEP * 2);
    assert.equal(n1.attack?.skill.damage, 34, 'someone in her face: −15%');
    const jabs = newGame(bocchi, at('test-heavy')); const [j1, j2] = jabs.fighters; dummy(jabs);
    j2.x = j1.x + 400;
    jabs.keyDown('KeyJ'); jabs.keyUp('KeyJ'); run(jabs, STEP * 2);
    assert.equal(j1.attack?.skill.damage, data.skills[0].damage, 'J / K never change');
  }
  {
    const g = newGame(bocchi, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 220; p2.facing = -1;
    const hp0 = p2.hp, mine = p1.hp;
    g.keyDown('KeyI'); g.keyUp('KeyI'); run(g, .22);
    assert.ok(violetHidden(p1) && g.effects.some(e => e.type === 'bocchi-tsuchi'), 'she is a tsuchinoko now');
    assert.equal(hit(g, p2, p1, jab, { hit: new Set() }), false, 'nothing reaches her on the floor');
    assert.equal(p1.hp, mine);
    run(g, .8);
    assert.ok(hp0 - p2.hp >= 27 && hp0 - p2.hp <= 30, `the bite lands, ${hp0 - p2.hp}`);
    assert.ok(p2.slow > 0, 'and slows');
    assert.ok(p1.x < p2.x, 'the crawl stops at the ankle');
    const air = newGame(bocchi, at('test-heavy')); const [a1, a2] = air.fighters; dummy(air);
    a2.x = a1.x + 220; a2.facing = -1;
    const ahp = a2.hp;
    air.keyDown('KeyI'); air.keyUp('KeyI');
    for (let i = 0; i < Math.round(1 / STEP); i++) { a2.y = FLOOR - 160; a2.vy = 0; air.step(STEP); }
    assert.equal(a2.hp, ahp, 'a jump clears the bite');
  }
  {
    const g = newGame(bocchi, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 230; p2.facing = -1; p1.energy = 0;
    const hp0 = p2.hp;
    g.keyDown('KeyO'); g.keyUp('KeyO'); run(g, .1);
    assert.ok(g.effects.some(e => e.type === 'bocchi-kaiju'), 'the 承认欲求怪兽 rises');
    run(g, 1.6);
    assert.ok(hp0 - p2.hp >= 38 && hp0 - p2.hp <= 54, `six thumbs, 9 each before the combo decay, ${hp0 - p2.hp}`);
    assert.equal(p1.attack, null, 'the pose is over');
    assert.ok(p1.energy >= 30, `every thumb that lands feeds her meter, ${p1.energy}`);
    assert.equal(g.projectiles.length, 0);
  }
  {
    const g = newGame(bocchi, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 260; p2.facing = -1;
    assert.equal(p1.energyMax, 120, 'the bar caps at the cost of 吉他英雄');
    p1.energy = 119;
    assert.equal(g.canAttack(p1, 5), false, '119 energy cannot start the solo');
    p1.energy = 120;
    const hp0 = p2.hp, x0 = p1.x;
    g.keyDown('KeyL'); g.keyUp('KeyL'); run(g, .2);
    assert.ok(g.effects.some(e => e.type === 'bocchi-stage'), 'the lights come down');
    assert.ok(p1.energy < 1, 'the cast spends 120 energy');
    assert.equal(p1.attack?.skill.finale?.damage, 60, 'the dive has 60 base damage');
    const soloRows: number[] = [];
    let diveRow: number | undefined;
    let diveDamage = 0;
    for (let i = 0; i < Math.round(2.5 / STEP); i++) {
      const hp = p2.hp;
      run(g, STEP);
      const attack = p1.attack;
      if (attack?.skill.fx !== 'bocchi-hero') continue;
      const row = clipFor(p1).row;
      if (attack.mode === 1) {
        diveRow = row;
        diveDamage += hp - p2.hp;
      }
      else if (!attack.mode && attack.t >= attack.skill.start && row !== soloRows.at(-1)) soloRows.push(row);
    }
    assert.deepEqual(soloRows.slice(0, 4), [1, 0, 1, 0], 'the two guitar cells repeat before the dive');
    assert.equal(diveRow, 2, 'the dive switches to the third cell');
    assert.ok(p1.x > x0 + 150, 'she dives');
    assert.equal(p1.attack?.mode, 2, 'and stays where she landed');
    assert.ok(p2.knocked > 0 || p2.downTime > 0, 'on top of them');
    run(g, 2);
    assert.ok(diveDamage > 0 && diveDamage <= 60, `the nerfed dive still lands, ${diveDamage}`);
    assert.ok(hp0 - p2.hp - diveDamage >= 100, 'the comments still land before the dive');
    assert.equal(g.projectiles.length, 0, 'every comment has left the screen');
    assert.ok(!p1.attack, 'she gets up');
  }
  {
    const launch = skill(5, 'projectile', 'launcher', {
      damage: 10, react: { kind: 'knockdown', vy: -500, knocked: .65 },
    });
    for (const [key, type, castTime] of [
      ['KeyU', 'bocchi-box', .26], ['KeyO', 'bocchi-kaiju', .26], ['KeyL', 'bocchi-stage', .65],
    ] as const) {
      const g = newGame(bocchi, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
      p2.x = p1.x + 440;
      p1.energy = p1.energyMax;
      g.keyDown(key); g.keyUp(key); run(g, castTime);
      const effect = g.effects.find(e => e.type === type);
      if (!effect) throw new Error(type + ' did not start');
      assert.ok(hit(g, p2, p1, launch, { hit: new Set() }), 'the opposing super connects');
      assert.equal(p1.attack, null, key + ' is interrupted');
      if (key === 'KeyU') {
        assert.equal(p1.braced, 0, 'the broken box leaves no brace on the fighter');
        const hp = p1.hp;
        assert.ok(hit(g, p2, p1, jab, { hit: new Set() }), 'the follow-up connects');
        assert.ok(hp - p1.hp >= jab.damage * .8, 'the same-tick follow-up is not reduced by the box');
      }
      run(g, .18);
      if (key === 'KeyO') {
        assert.equal(effect.y, FLOOR, 'the monster stays grounded after the launch');
        assert.ok(effect.life <= .18, 'the monster is already sinking');
      }
      if (key === 'KeyL') {
        assert.ok(effect.life <= .3, 'the stage fades as soon as the solo is interrupted');
        assert.ok(g.projectiles.some(p => p.fx === 'bocchi-hero'), 'already fired comments keep travelling');
      }
      run(g, .4);
      assert.ok(!g.effects.includes(effect), type + ' disappears promptly');
    }
  }
  {
    const g = newGame(bocchi, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 300;
    const down = () => { p1.knocked = .8; p1.vy = 0; p1.y = FLOOR; p1.stun = .4; };
    down(); run(g, STEP * 2);
    assert.equal(p1.attack?.skill.fx, 'bocchi-crumble', 'knocked onto the floor she comes apart');
    assert.ok(violetHidden(p1) && g.effects.some(e => e.type === 'bocchi-crumble'), 'into a scribble');
    assert.equal(p1.knocked, 0, 'instead of lying there');
    const mine = p1.hp;
    assert.equal(hit(g, p2, p1, jab, { hit: new Set() }), false, 'and cannot be touched');
    assert.equal(p1.hp, mine);
    run(g, 1.1);
    assert.ok(!p1.attack && !violetHidden(p1), 'then she is back');
    assert.ok(p1.poise > 0, 'sanded into shape, and steady for a moment');
    down(); run(g, STEP * 2);
    assert.ok(p1.knocked > 0 && !p1.attack, 'once per cooldown');
    run(g, 13);
    p1.hitBySuper = true; down(); run(g, STEP * 2);
    assert.ok(!p1.attack, 'never out of a super');
  }
}

// mizuho: the hug holds, hurts and heals; the doll answers a swing; the 白祥 runs along the floor and leaves
// 脆弱; the stars fall where they stand; the wish stands her up once a round, and only once.
{
  const mizuho = at('mizuho');
  const data = ROSTER[mizuho];
  assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes('/sprites/sakiko/shiro.png'), 'the 白祥 is preloaded');
  assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes('/sprites/mizuho/doll.png'), 'the doll is preloaded');
  {
    const g = newGame(mizuho, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 70; p2.facing = -1; p1.hp = 500;
    const hp0 = p2.hp;
    g.keyDown('KeyU'); g.keyUp('KeyU'); run(g, 2);
    assert.ok(p2.hp < hp0 - 40, `the hug hurts, ${hp0 - p2.hp}`);
    assert.equal(p1.hp, 548, 'four beats give her 12 each');
  }
  {
    const g = newGame(mizuho, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 320; p2.facing = -1;
    const hp0 = p2.hp;
    g.keyDown('KeyO'); g.keyUp('KeyO'); run(g, 1.3);
    assert.ok(p2.hp < hp0, '妈妈的小祥 reaches them on the floor');
    assert.ok(p2.frail > 0, 'and leaves 脆弱');
    const air = newGame(mizuho, at('test-heavy')); const [a1, a2] = air.fighters; dummy(air);
    a2.x = a1.x + 200; a2.facing = -1;
    const ahp = a2.hp;
    air.keyDown('KeyO'); air.keyUp('KeyO');
    for (let i = 0; i < Math.round(1.3 / STEP); i++) { a2.y = FLOOR - 200; a2.vy = 0; air.step(STEP); }
    assert.equal(a2.hp, ahp, 'a jump clears her');
  }
  {
    const g = newGame(mizuho, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 300; p2.facing = -1; p1.energy = 100;
    const hp0 = p2.hp;
    g.keyDown('KeyL'); g.keyUp('KeyL'); run(g, 3.4);
    assert.ok(hp0 - p2.hp > 120, `the stars find them, ${hp0 - p2.hp}`);
    assert.equal(g.projectiles.length, 0, 'every star has landed');
  }
  {
    const g = newGame(mizuho, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 80; p2.facing = -1;
    p1.hp -= 100;
    const mine = p1.hp, theirs = p2.hp;
    g.keyDown('KeyI'); g.keyUp('KeyI'); run(g, .2);
    assert.ok(g.effects.some(e => e.type === 'mizuho-doll'), 'the doll is out');
    assert.equal(hit(g, p2, p1, ROSTER[at('test-heavy')].skills[0], { hit: new Set() }), false, 'the doll takes the swing');
    assert.equal(p1.hp, mine, 'she is not hurt');
    assert.ok(p2.hp < theirs, 'and it answers');
    assert.ok(g.effects.some(e => e.type === 'mizuho-doll-burst'), 'in a ring of light');
    run(g, 1.3);
    assert.equal(p1.hp, mine, 'a triggered counter does not heal');
  }
  {
    const host = newGame(mizuho, at('test-heavy')); const [lead, foe] = host.fighters; dummy(host);
    foe.x = lead.x + 80;
    host.keyDown('KeyI'); host.keyUp('KeyI'); run(host, .2);
    const restored = newGame(mizuho, at('test-heavy'));
    loadGame(restored, new Rng(1), dumpGame(host, new Rng(1)));
    const [p1, p2] = restored.fighters;
    assert.equal(hit(restored, p2, p1, ROSTER[at('test-heavy')].skills[0], { hit: new Set() }), false);
    const doll = restored.effects.find(e => e.type === 'mizuho-doll');
    assert.ok(doll && doll.life <= .12, 'a counter after lockstep resync still dismisses its doll');
  }
  for (const missing of [100, 20]) {
    const g = newGame(mizuho, at('test-heavy')); const [p1] = g.fighters; dummy(g);
    p1.hp -= missing;
    const hp = p1.hp;
    g.keyDown('KeyI'); g.keyUp('KeyI'); run(g, .6);
    assert.equal(p1.hp, hp, 'no heal while the counter window is open');
    run(g, .7);
    assert.equal(p1.hp, hp + Math.min(missing, 40), 'an untriggered counter heals once, up to full health');
  }
  {
    const g = newGame(mizuho, at('test-heavy')); const [p1] = g.fighters; dummy(g);
    assert.ok(p1.mods.some(m => m.kind === 'wish' && m.v === 0), 'the wish is armed');
    const x = p1.x;
    p1.hp = 1; run(g, .05);
    assert.equal(p1.hp, 270, 'the wish stands her up at 30%');
    g.keyDown('KeyD'); run(g, .3); g.keyUp('KeyD');
    assert.ok(p1.x > x, 'she can leave the revival spot');
    const wish = g.effects.find(e => e.type === 'mizuho-wish');
    assert.deepEqual([wish?.x, wish?.y], [x, FLOOR], 'the revival light stays where it appeared');
    p1.hp = 1; run(g, .05);
    assert.equal(p1.hp, 1, 'only once a round');
    assert.ok(!p1.mods.some(m => m.kind === 'undying' && m.left > 0), 'and the floor under her is gone');
  }
}

// sakiko: 忘却之影 blinks and leaves the 白祥 to blow; 神威 lifts the ground and misses a jumper;
// 双月轮舞 runs out and back past the start and leaves 脆弱; 血月的奏鸣 fans slow notes under the blood moon
{
  const sakiko = at('sakiko');
  const data = ROSTER[sakiko];
  {
    // The presence: footfalls ring on the floor while she walks, and every J / K leaves its moon.
    const g = newGame(sakiko, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 400;
    g.keyDown('KeyD'); run(g, .6); g.keyUp('KeyD');
    assert.ok(g.effects.filter(e => e.type === 'saki-step').length >= 2, 'her walk leaves footfall rings');
    g.keyDown('KeyJ'); g.keyUp('KeyJ'); run(g, .15);
    assert.ok(g.effects.some(e => e.type === 'saki-swing' && !e.heavy), 'J leaves her moon');
    assert.ok(!g.effects.some(e => e.type === 'slash'), 'her moon replaces the generic slash');
    run(g, .5);
    g.keyDown('KeyK'); g.keyUp('KeyK'); run(g, .3);
    assert.ok(g.effects.some(e => e.type === 'saki-swing' && e.heavy), 'K leaves the heavier moon');
    const plain = newGame(at('test-heavy'), at('test-fast')); dummy(plain);
    plain.keyDown('KeyD'); run(plain, .6);
    assert.ok(!plain.effects.some(e => e.type === 'saki-step'), 'nobody else carries her aura');
  }
  {
    const g = newGame(sakiko, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    const x0 = p1.x;
    p2.x = x0 + 90; p2.facing = -1;
    const hp0 = p2.hp;
    g.keyDown('KeyU'); g.keyUp('KeyU');
    run(g, .3);
    assert.ok(Math.abs(p1.x - x0 - OBLIVION.blink) < 2 || p1.x >= X_MAX - 1, `忘却之影 blinks ahead, moved ${p1.x - x0}`);
    assert.ok(p2.hp < hp0, '忘却之影 shoves and hurts at the start');
    const shiro = g.projectiles.find(q => q.fx === 'shiro');
    assert.ok(shiro && Math.abs(shiro.x - x0) < 1, 'the 白祥 stays where she stood');
    p2.x = shiro!.x + 60; p2.y = FLOOR; p2.vx = 0; p2.stun = 0; p2.knocked = 0;
    const hp1 = p2.hp;
    run(g, OBLIVION.fuse);
    assert.ok(!g.projectiles.some(q => q.fx === 'shiro'), 'the 白祥 is gone after the fuse');
    assert.ok(p2.hp < hp1 - 30, `the 白祥 blast lands, ${hp1 - p2.hp}`);
    assert.ok(g.effects.some(e => e.type === 'saki-shiro-blast'), 'the blast has its picture');
  }
  {
    const g = newGame(sakiko, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 250; p2.facing = -1;
    const hp0 = p2.hp;
    g.keyDown('KeyI'); g.keyUp('KeyI');
    run(g, .55);
    assert.ok(p2.hp < hp0, '神威 reaches far on the ground');
    assert.ok(p2.y < FLOOR - 5, '神威 lifts them');
    const air = newGame(sakiko, at('test-heavy')); const [a1, a2] = air.fighters; dummy(air);
    a2.x = a1.x + 150; a2.y = FLOOR - 120; a2.vy = 0;
    const ahp = a2.hp;
    air.keyDown('KeyI'); air.keyUp('KeyI');
    for (let i = 0; i < Math.round(.55 / STEP); i++) { a2.y = FLOOR - 120; a2.vy = 0; air.step(STEP); }
    assert.equal(a2.hp, ahp, '神威 misses a jumper');
  }
  {
    const g = newGame(sakiko, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 400; p1.facing = 1;
    p2.x = 520; p2.facing = -1;
    g.keyDown('KeyO'); g.keyUp('KeyO');
    let far = p1.x;
    for (let i = 0; i < Math.round(1.4 / STEP); i++) { g.step(STEP); far = Math.max(far, p1.x); }
    assert.ok(far >= 400 + TWIN_MOON.out - 5, `双月轮舞 runs out, reached ${far - 400}`);
    assert.ok(p1.x < 400 - TWIN_MOON.over * .8, `双月轮舞 comes home past the start, ended ${p1.x - 400}`);
    assert.ok(p2.frail > 0, '双月轮舞 leaves 脆弱');
    assert.equal(p1.attack, null, '双月轮舞 ends on its own');
  }
  {
    const g = newGame(sakiko, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.energy = p1.energyMax; p2.x = p1.x + 520;
    g.keyDown('KeyL'); g.keyUp('KeyL');
    let notes = 0;
    const climbs = new Set<number>();
    for (let i = 0; i < Math.round(2.5 / STEP); i++) {
      g.step(STEP);
      const live = g.projectiles.filter(q => q.fx === 'blood-note');
      notes = Math.max(notes, live.length);
      for (const q of live) if (q.age < STEP * 1.5) climbs.add(Math.round(Math.atan2(-q.vy, Math.abs(q.vx)) * 180 / Math.PI));
    }
    assert.ok(notes >= 10, `血月的奏鸣 keeps a slow fan in the air, saw ${notes}`);
    assert.ok(climbs.size >= 6, `each note climbs at its own angle, saw ${[...climbs].join(',')}`);
    for (const c of climbs) assert.ok(c >= BLOOD.low - 1 && c <= BLOOD.high + 1, 'the climb stays in the band, ' + c);
    assert.ok(g.effects.some(e => e.type === 'blood-moon'), 'the blood moon hangs over the stage');
  }
  {
    // The super plays as music: the pedal, sixteen notes in order, the closing chord; and the camera snaps in.
    const heard: string[] = [];
    const g = new FightGame([ROSTER[sakiko], ROSTER[at('test-heavy')]], {
      mode: 'cpu', difficulty: 1, stage: STAGES[0], audio: { play(k) { heard.push(k); } }, random: rng(7),
    });
    run(g, 2.3);
    const [p1, p2] = g.fighters; dummy(g);
    p1.energy = p1.energyMax; p2.x = p1.x + 520;
    heard.length = 0;
    g.keyDown('KeyL'); g.keyUp('KeyL');
    run(g, .05);
    assert.ok(g.effects.some(e => e.type === 'super-zoom'), 'the super snaps the camera in');
    run(g, 2.6);
    const notes = heard.filter(k => /^blood-\d+$/.test(k));
    assert.ok(heard.includes('blood-intro'), 'the organ pedal sounds at the cast');
    assert.deepEqual(notes, Array.from({ length: 16 }, (_, i) => 'blood-' + i), 'one note per shot, in order');
    assert.ok(heard.indexOf('blood-end') > heard.indexOf('blood-15'), 'the chord closes the phrase');
    assert.ok(p1.noGain > 2, 'notes lock energy until they are gone');
    const locked = p1.energy;
    hit(g, p1, p2, p1.data.skills[5], { hit: new Set() });
    assert.equal(p1.energy, locked, 'a note hit grants no energy');
    assert.equal(superZoom(0), 0);
    assert.equal(superZoom(.3), 1, 'the zoom holds');
    assert.ok(superZoom(.99) < .01, 'the zoom lets go');
  }
}

// mutsumi: three notes, a four-hit grab, and a cucumber that turns around once
{
  const mutsumi = ROSTER.findIndex(c => c.id === 'mutsumi');
  assert.ok(mutsumi >= 0, 'mutsumi is on the roster');
  const data = ROSTER[mutsumi];

  const notes = newGame(mutsumi, at('test-heavy')); dummy(notes);
  const [n1, n2] = notes.fighters;
  n2.x = n1.x + 640;
  notes.keyDown('KeyO');
  let volley = 0;
  for (let i = 0; i < Math.round(.8 / STEP); i++) { notes.step(STEP); volley = Math.max(volley, notes.projectiles.length); }
  assert.ok(volley >= 3, `三音 volley, saw ${volley}`);

  const g = newGame(mutsumi, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
  p2.x = 80;
  g.keyDown('KeyU');
  run(g, .4);
  const shot = g.projectiles.find(p => p.fx === 'cucumber');
  if (!shot) throw Error('FAIL: 回旋黄瓜 spawns');
  const outbound = shot.vx;
  run(g, 1.3);
  assert.ok(shot.returned && shot.vx === -outbound, '回旋黄瓜 turns around once');

  const superGame = newGame(mutsumi, at('test-heavy')); const [s1, s2] = superGame.fighters; dummy(superGame);
  assert.equal(s1.energyMax, 180, '墨缇丝 meter caps at 180');
  s1.energy = 179;
  assert.ok(!superGame.attack(s1, 5), '墨缇丝 needs the full 180 energy');
  s1.energy = 180;
  s2.x = s1.x + 110; s2.facing = -1;
  assert.ok(superGame.attack(s1, 5), '墨缇丝 casts at 180 energy');
  assert.equal(s1.energy, 0, '墨缇丝 spends 180 energy');
  run(superGame, 1.2);
  assert.equal(s1.combo, 4, '墨缇丝 hits four times');
  assert.deepEqual(mortisAfterimage(0.4), [1, 1], '墨缇丝 first hit keeps the previous pose');
  assert.deepEqual(mortisAfterimage(0.5), [2, 1], '墨缇丝 next hit swaps the ghost');
  assert.equal(mortisAfterimage(0.85), null, '墨缇丝 exit has no ghost');
}

// mutsumi: 轮奏 breaks out of a super with 0.8s invuln, and grants it on a normal cast
{
  const mutsumi = ROSTER.findIndex(c => c.id === 'mutsumi');
  const data = ROSTER[mutsumi];

  const escape = newGame(mutsumi, at('test-heavy')); const [e1, e2] = escape.fighters; dummy(escape);
  e1.queue.push({ index: 3, ttl: .18 });
  hit(escape, e2, e1, e2.data.skills[5], { hit: new Set() });
  assert.equal(e1.hitBySuper, true, 'a super marks the combo');
  assert.equal(e1.queue[0]?.index, 3, '轮奏 stays buffered through a super');
  let escaped = false, invuln = 0;
  for (let i = 0; i < Math.round(.2 / STEP); i++) {
    escape.step(STEP);
    if (e1.attack?.skill.name === '轮奏') { escaped = true; invuln = Math.max(invuln, e1.invuln); }
  }
  assert.ok(escaped, '轮奏 comes out during the super');
  assert.ok(invuln > .7, `the breakout is invulnerable for 0.8s, saw ${invuln}`);

  const normal = newGame(mutsumi, at('test-heavy')); const [n1] = normal.fighters; dummy(normal);
  normal.keyDown('KeyI');
  run(normal, .05);
  assert.equal(n1.attack?.skill.name, '轮奏', '轮奏 casts normally');
  assert.ok(n1.invuln > .5, `轮奏 grants invuln on cast, saw ${n1.invuln}`);
}

// uika: wail scales with hp, the crawl misses a jump, the shove throws far
{
  const uika = ROSTER.findIndex(c => c.id === 'uika');
  assert.ok(uika >= 0, 'uika is on the roster');
  const FLOOR_Y = 443;

  const full = newGame(uika, at('test-heavy')); dummy(full);
  full.fighters[1].x = full.fighters[0].x + 700;
  full.keyDown('KeyI');
  let one = 0;
  for (let i = 0; i < Math.round(.9 / STEP); i++) { full.step(STEP); one = Math.max(one, full.projectiles.length); }
  assert.equal(one, 1, '满血悲鸣 fires one');

  const low = newGame(uika, at('test-heavy')); dummy(low);
  low.fighters[0].hp = 200;
  low.fighters[1].x = low.fighters[0].x + 700;
  low.keyDown('KeyI');
  let four = 0;
  for (let i = 0; i < Math.round(.9 / STEP); i++) { low.step(STEP); four = Math.max(four, low.projectiles.length); }
  assert.equal(four, 4, '残血悲鸣 fires four');

  const crawlSkill = ROSTER[uika].skills[2];
  assert.equal(crawlSkill.damage, 18, '爬行 damage');
  assert.equal(crawlSkill.cd, 1.2, '爬行 cooldown');

  const crawl = newGame(uika, at('test-heavy')); const [c1, c2] = crawl.fighters; dummy(crawl);
  c2.x = c1.x + 70; c2.facing = -1;
  const standHp = c2.hp;
  crawl.keyDown('KeyU'); run(crawl, .5);
  assert.ok(c2.hp < standHp, '爬行 hits a standing target');

  const hop = newGame(uika, at('test-heavy')); const [h1, h2] = hop.fighters; dummy(hop);
  h2.x = h1.x + 70; h2.facing = -1;
  const hopHp = h2.hp;
  hop.keyDown('KeyU');
  for (let i = 0; i < Math.round(.6 / STEP); i++) {
    h2.y = FLOOR_Y - 100; h2.vy = 0;
    hop.step(STEP);
  }
  assert.equal(h2.hp, hopHp, '爬行 misses a jump near the apex');

  const shove = newGame(uika, at('test-heavy')); const [s1, s2] = shove.fighters; dummy(shove);
  s1.energy = s1.energyMax;
  s2.x = s1.x + 180; s2.facing = 1;
  const startX = s2.x;
  const startHp = s2.hp;
  shove.keyDown('KeyL');
  let peak = 0, minY = s2.y, maxX = s2.x, grabbed = -1, pauseY = FLOOR_Y, heldFacing = 0, ghosts = 0;
  for (let i = 0; i < Math.round(2.2 / STEP); i++) {
    shove.step(STEP);
    ghosts = Math.max(ghosts, shove.effects.filter(e => e.type === 'ghost' && e.tint === '#ffe7a8').length);
    if (grabbed < 0 && s2.hp < startHp) grabbed = i * STEP;
    const since = grabbed < 0 ? -1 : i * STEP - grabbed;
    if (since > .03 && since < .09) { pauseY = Math.min(pauseY, s2.y); heldFacing = s2.facing; }
    peak = Math.max(peak, Math.abs(s2.vx));
    minY = Math.min(minY, s2.y);
    maxX = Math.max(maxX, s2.x);
  }
  assert.ok(ghosts >= 2, `推落 leaves gold afterimages, saw ${ghosts}`);
  assert.equal(heldFacing, -1, '推落 turns them to face her');
  assert.ok(pauseY > FLOOR_Y - 15, `推落 pauses, feet at ${pauseY}`);
  assert.ok(s2.knocked > 0, '推落 knocks down');
  assert.ok(minY < FLOOR_Y - 60, `推落 throws up, feet at ${minY}`);
  assert.ok(maxX - startX > 200, `推落 travels, moved ${maxX - startX}`);
  const thrown = 3200 * Math.exp(-9 * STEP);
  assert.ok(Math.abs(peak - thrown) < 1, `推落 throws hard, saw ${peak}`);

  const whiff = newGame(uika, at('test-heavy')); const [w1] = whiff.fighters; dummy(whiff);
  w1.energy = w1.energyMax;
  whiff.fighters[1].x = w1.x + 900;
  whiff.keyDown('KeyL');
  run(whiff, .5);
  assert.ok(w1.attack, '推落 whiff is still lunging');
  run(whiff, .7);
  assert.equal(w1.attack, null, '推落 whiff ends with the clip');
  whiff.keyDown('KeyJ');
  run(whiff, .12);
  assert.equal(w1.attack?.index, 0, '推落 whiff can act again');
}

// nyamu: 左右开弓 drums on a body and throws the stick, 蹭热度 borrows meter, 喵姆喵姆 charms then paws,
// 双踩地狱 shoves and rains two waves and ends face down on the kit
{
  const nyamu = at('nyamu');
  const data = ROSTER[nyamu];
  assert.ok(data.skills[4].holdEndure, '喵姆喵姆 holds armour through the cast');
  assert.ok(data.skills[3].start <= .12 && (data.skills[3].speed ?? 0) >= 860, '蹭热度 starts and lunges fast');
  const super5 = data.skills[5];
  for (const w of [8, 16, 24]) assert.ok(drumShotTime(super5, w) - drumShotTime(super5, w - 1) > .1, `双踩地狱 wave ${w / 8} starts after a pause`);
  assert.ok(drumShotTime(super5, 31) < super5.duration - DRUM_SLUMP, 'the last wave is out before she slumps');
  assert.equal(ROLL_BEATS.length, ROLL_MAX, 'one beat time per stick');
  for (let i = 1; i < ROLL_MAX; i++) assert.ok(rollGap(i) <= rollGap(i - 1), '左右开弓 only speeds up');

  const near = (g: FightGame, gap = 70) => {
    const [p1, p2] = g.fighters;
    p2.x = p1.x + gap; p2.facing = -1; p1.facing = 1;
    return [p1, p2] as const;
  };

  // U tapped: the minimum roll, the first beat latches, then the stick flies and she is free — no slump.
  {
    const g = newGame(nyamu, at('test-heavy')); dummy(g);
    const [p1, p2] = near(g);
    g.keyDown('KeyU'); run(g, .05); g.keyUp('KeyU');
    let stick = false, slumped = false, comboMax = 0;
    for (let i = 0; i < Math.round(1.6 / STEP); i++) {
      g.step(STEP);
      if (p1.attack?.skill.fx === 'stick-roll' && p1.attack.mode === ROLL.throw && p2.knocked > 0) stick = true;
      if (p1.attack?.skill.fx === 'stick-roll' && p1.attack.mode === ROLL.slump) slumped = true;
      comboMax = Math.max(comboMax, p1.combo);
    }
    assert.ok(stick, '左右开弓 throws the stick on release and it knocks them down');
    assert.ok(!slumped, 'a tapped roll does not drum her out');
    assert.ok(p2.data.hp - p2.hp > 74, `左右开弓 tap pays for the risk, lost ${p2.data.hp - p2.hp}`);
    assert.ok(comboMax <= 3, `the quiet beats stay off the combo, saw ${comboMax}`);
  }
  // U held to the end: twelve beats on a pinned body, no combo escape, the stick, then the slump on the floor cell.
  {
    const g = newGame(nyamu, at('test-heavy')); dummy(g);
    const [p1, p2] = near(g);
    g.keyDown('KeyU');
    let beats = 0, escaped = false, slumpCell = false, maxGap = 0;
    for (let i = 0; i < Math.round(2.9 / STEP); i++) {
      g.step(STEP);
      if (p1.attack?.skill.fx === 'stick-roll') {
        beats = Math.max(beats, p1.attack.shots);
        if (p1.attack.mode === ROLL.slump) {
          const c = clipFor(p1);
          if (c.sheet === 'common' && c.col === 1 && c.row === 1) slumpCell = true;
        }
      }
      if (p2.invuln > .3) escaped = true;
      maxGap = Math.max(maxGap, Math.abs(p2.x - p1.x));
    }
    g.keyUp('KeyU');
    assert.equal(beats, ROLL_MAX, '左右开弓 held plays every beat');
    assert.ok(!escaped, 'the held roll never trips the combo escape');
    assert.ok(maxGap < 140, `the roll keeps them under the sticks, drifted to ${maxGap}`);
    assert.ok(slumpCell, '左右开弓 held out lies her down on the floor cell');
  }
  // I: a full bar loses a random 10～40 to her and the counter shows exactly that; a short bar caps the take;
  // an empty one gives nothing and the counter shows 0; next to 睦 it stalls at 8.
  {
    const seen = new Set<number>();
    for (let seed = 1; seed <= 12; seed++) {
      const g = new FightGame([ROSTER[nyamu], ROSTER[at('test-heavy')]], { mode: 'cpu', difficulty: 1, stage: STAGES[0], audio: silent, random: rng(seed) });
      run(g, 2.3);
      dummy(g);
      const [p1, p2] = near(g, 120);
      p1.energy = 0; p2.energy = 80;
      g.keyDown('KeyI'); g.keyUp('KeyI');
      run(g, .9);
      const live = g.effects.find(e => e.type === 'selfie-live');
      const n = live?.n ?? -1;
      assert.ok(live?.hit && n >= 10 && n <= 40, `蹭热度 borrows 10～40, counter ${n}`);
      assert.ok(p1.energy >= n, `蹭热度 puts it on her bar, has ${p1.energy} for ${n}`);
      assert.ok(p2.energy <= 80 + 7 + 4 - n, `蹭热度 takes it off theirs, left ${p2.energy} after ${n}`);
      seen.add(n);
      if (seed === 1) {
        assert.ok(g.effects.some(e => e.type === 'selfie-photo' && e.hit), '蹭热度 takes a photo');
        run(g, 1.2);
        assert.ok(!p1.attack, '蹭热度 lets go');
      }
    }
    assert.ok(seen.size >= 4, `the take is random, saw ${[...seen].join(' ')}`);

    const short = newGame(nyamu, at('test-heavy')); dummy(short);
    const [s1, s2] = near(short, 120);
    s1.energy = 0; s2.energy = 6;
    short.keyDown('KeyI'); short.keyUp('KeyI');
    run(short, .9);
    const few = short.effects.find(e => e.type === 'selfie-live');
    assert.ok(few && few.hit && few.n! <= 15, `a short bar caps the take, counter ${few?.n}`);

    const dry = newGame(nyamu, at('test-heavy')); dummy(dry);
    const [d1, d2] = near(dry, 120);
    d1.energy = 0; d2.energy = 2;
    dry.keyDown('KeyI'); dry.keyUp('KeyI');
    run(dry, .9);
    const zero = dry.effects.find(e => e.type === 'selfie-live');
    assert.ok(zero && zero.n === 0 && !zero.hit, 'an empty bar leaves the counter on 0');
    assert.ok(d1.energy < 10, `nothing borrowed from an empty bar, has ${d1.energy}`);

    const mu = newGame(nyamu, at('mutsumi')); dummy(mu);
    const [m1, m2] = near(mu, 120);
    m1.energy = 0; m2.energy = 90;
    mu.keyDown('KeyI'); mu.keyUp('KeyI');
    run(mu, .9);
    const cap = mu.effects.find(e => e.type === 'selfie-live');
    assert.ok(cap && cap.n === 8, `next to 睦 the counter stalls at 8万, saw ${cap?.n}`);
    assert.ok(m1.energy >= 10, '睦 still pays the real take');

    const miss = newGame(nyamu, at('test-heavy')); dummy(miss);
    const [w1, w2] = near(miss, 600);
    miss.keyDown('KeyI'); miss.keyUp('KeyI');
    run(miss, .6);
    const empty = miss.effects.find(e => e.type === 'selfie-live');
    assert.ok(empty && empty.n === 0, 'a photo of nobody shows 0');
    assert.equal(w2.hp, w2.data.hp, '蹭热度 whiff touches nobody');
    run(miss, 1);
    assert.ok(!w1.attack, '蹭热度 whiff ends');
  }
  // O: charmed, then four paws on the syllables and a shove; blocked, every paw swipes air; 乐奈 gets the teaser.
  {
    const g = newGame(nyamu, at('test-heavy')); dummy(g);
    const [p1, p2] = near(g, 110);
    g.keyDown('KeyO'); g.keyUp('KeyO');
    const jab = { ...ROSTER[at('test-heavy')].skills[0], damage: 20 };
    const seen = new Set<object>();
    let armoured = false;
    for (let i = 0; i < Math.round(1.3 / STEP); i++) {
      g.step(STEP);
      if (!armoured && p1.attack && p1.attack.t > p1.attack.skill.start) {
        armoured = true;
        hit(g, p2, p1, jab, { hit: new Set() });
        assert.ok(p1.attack, 'a jab does not stop 喵姆喵姆');
        assert.ok(p1.stun <= 0, 'the jab does not stagger her');
      }
      for (const e of g.effects) if (e.type === 'paw-claw' && e.hit) seen.add(e);
    }
    assert.ok(armoured, '喵姆喵姆 was struck during the cast');
    const paws = seen.size;
    assert.equal(paws, 4, '喵姆喵姆 lands four paws on a charmed body');
    assert.ok(p2.hp < p2.data.hp - 40, `喵姆喵姆 hurts, hp ${p2.hp}`);
    assert.ok(Math.abs(p2.x - p1.x) > 150, `the last paw shoves them off, gap ${Math.abs(p2.x - p1.x)}`);
    assert.ok(!p1.attack, '喵姆喵姆 settles');

    const gb = newGame(nyamu, at('test-heavy')); const b2 = dummy(gb);
    const [, ] = near(gb, 110);
    gb.keyDown('KeyO'); gb.keyUp('KeyO');
    b2.blocking = true;
    let landed = 0, swiped = 0;
    for (let i = 0; i < Math.round(1.3 / STEP); i++) {
      b2.blocking = true; b2.guard = 100; gb.step(STEP);
      landed = Math.max(landed, gb.effects.filter(e => e.type === 'paw-claw' && e.hit).length);
      swiped = Math.max(swiped, gb.effects.filter(e => e.type === 'paw-claw').length);
    }
    assert.ok(swiped > 0, 'the stranded paws still swipe');
    assert.equal(landed, 0, 'a blocked heart leaves all four paws in the air');
    assert.ok(b2.hp > b2.data.hp - 10, `the stranded paws do no damage, hp ${b2.hp}`);

    const gr = newGame(nyamu, at('rana')); dummy(gr);
    near(gr, 110);
    gr.keyDown('KeyO'); gr.keyUp('KeyO');
    run(gr, .4);
    assert.ok(gr.effects.some(e => e.type === 'cat-teaser'), '要乐奈 gets the cat teaser');
    assert.ok(!gr.effects.some(e => e.type === 'paw-heart'), 'and no heart');
  }
  // L: shoves, keeps shoving, the mask comes off, the pushes are bass-drum waves;
  // the drum loop strikes and ends on the slump with the sticks in the air.
  {
    const g = newGame(nyamu, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.energy = p1.energyMax;
    p2.x = p1.x + 80; p2.facing = -1;
    const startX = p2.x;
    g.keyDown('KeyL');
    run(g, .2);
    assert.ok(p2.x > startX + 15, `双踩地狱 shoves, moved ${p2.x - startX}`);
    assert.ok(g.effects.some(e => e.type === 'mask-off'), 'the mask comes off first');
    p2.x = p1.x + 60; p2.vx = 0; p2.stun = 0; p2.invuln = 0;
    const backX = p2.x;
    run(g, .45);
    assert.ok(p1.attack, 'the super is still up');
    assert.ok(p2.x > backX + 15, `双踩地狱 keeps pushing, moved ${p2.x - backX}`);
    assert.ok(g.effects.some(e => e.type === 'kick-wave'), 'the pushes are bass-drum waves');
    const sup = { ...ROSTER[at('test-heavy')].skills[1], super: true, damage: 30 };
    hit(g, p2, p1, sup, { hit: new Set() });
    assert.equal(p1.attack?.skill.fx, 'drums', 'a super does not stop 双踩地狱');
    assert.ok(p1.stun <= 0, 'the super does not stagger her');
  }
  // L rain: four waves; the first three never interrupt, the last knocks down; each wave sits a little
  // to the side of the last so no one spot stays safe.
  {
    const g = newGame(nyamu, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.energy = p1.energyMax;
    p1.x = 120; p1.facing = 1;
    p2.x = W - 240; p2.facing = -1;
    g.keyDown('KeyL');
    const xs: number[][] = [[], [], [], []];
    const seenNotes = new Set<object>();
    let lightStun = 0, bigDown = false, span = 0, splashed = false, deepest = 0;
    const startHp = p2.hp;
    for (let i = 0; i < Math.round(4.6 / STEP); i++) {
      g.step(STEP);
      for (const q of g.projectiles) {
        if (q.fx !== 'rain-note' || seenNotes.has(q)) continue;
        seenNotes.add(q);
        const big = q.skill.react?.kind === 'knockdown';
        const wave = big ? 3 : Math.min(2, xs.findIndex((w, k) => k < 3 && w.length < 8));
        xs[wave].push(q.x);
      }
      const notes = g.projectiles.filter(q => q.fx === 'rain-note');
      for (const q of notes) deepest = Math.max(deepest, q.y);
      if (g.effects.some(e => e.type === 'rain-splash')) splashed = true;
      if (notes.length >= 2) span = Math.max(span, Math.max(...notes.map(q => q.x)) - Math.min(...notes.map(q => q.x)));
      if (p2.knocked > 0) bigDown = true;
      else if (p2.hp < startHp && !bigDown) lightStun = Math.max(lightStun, p2.stun);
      p2.x = W - 240; p2.vx = 0;
    }
    assert.deepEqual(xs.map(w => w.length), [8, 8, 8, 8], '双踩地狱 rains four waves of eight');
    assert.ok(span > 600, `each wave spans the stage, saw ${span}`);
    const first = (w: number[]) => Math.min(...w);
    assert.ok(new Set(xs.map(w => Math.round(first(w)))).size >= 3, `the waves slide sideways, ${xs.map(w => Math.round(first(w))).join(' / ')}`);
    assert.ok(lightStun === 0, `the light waves never stun, saw ${lightStun}`);
    assert.ok(p2.hp < startHp, '双踩地狱 rain lands on a body that stands still');
    assert.ok(seenNotes.size === 32, `32 notes in all, saw ${seenNotes.size}`);
    assert.ok([...seenNotes].filter(q => (q as { radius: number }).radius > 12).length === 8, 'the last wave is the big notes');
    assert.ok(splashed, 'notes splash on the floor');
    assert.ok(deepest <= FLOOR + 1, `no note sinks through the floor, saw ${deepest}`);
    assert.ok(bigDown || p2.hp < startHp - 60, 'the big wave knocks down a body it meets');
  }
  {
    const beat = newGame(nyamu, at('test-heavy')); dummy(beat);
    beat.fighters[0].energy = beat.fighters[0].energyMax;
    beat.fighters[1].invuln = 5;
    beat.keyDown('KeyL');
    let strikes = 0, prev = -1, slumpSeen = false, flown = 0;
    const dur = data.skills[5].duration;
    for (let i = 0; i < Math.round(dur / STEP); i++) {
      beat.step(STEP);
      const row = beat.fighters[0].attack ? clipFor(beat.fighters[0]).row : prev;
      if (row === 1 && prev !== 1) strikes++;
      if (row === 2) slumpSeen = true;
      prev = row;
      flown = Math.max(flown, beat.effects.filter(e => e.type === 'stick-fly').length);
    }
    assert.ok(strikes >= 5, `双踩地狱 keeps striking, saw ${strikes}`);
    assert.ok(slumpSeen, '双踩地狱 ends face down on the kit');
    assert.equal(flown, 2, 'both sticks fly at the end');
    assert.equal(drumRow(0, dur), 0, 'drum loop starts raised');
    assert.equal(drumRow(dur, dur), 2, 'drum loop ends on the slump');
  }
}

// nyamu hidden 麦子越踩越坚强: a 10% burst inside the window rolls once (50%); a success heals 3% and cuts damage 40% for 2s.
{
  const spec = ROSTER[at('nyamu')].wheat!;
  assert.ok(spec && spec.chance === .5 && spec.heal === .03 && spec.cut === .4 && spec.time === 2, 'nyamu carries the hidden wheat spec');
  let rolls = 0, procs = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const g = new FightGame([ROSTER[at('test-heavy')], ROSTER[at('nyamu')]], { mode: 'cpu', difficulty: 1, stage: STAGES[0], audio: silent, random: rng(seed) });
    run(g, 2.3);
    const [a, n] = g.fighters;
    n.controller = 1;
    const big = { ...skill(1, 'heavy', 'test'), damage: 60, react: { kind: 'stand' as const, stun: .2 } };
    hit(g, a, n, big, { hit: new Set() });
    assert.equal(n.wheatFrom, 0, 'one 6% hit does not roll');
    const before = n.hp;
    hit(g, a, n, big, { hit: new Set() });
    if (n.wheatFrom > 0) rolls++;
    if (n.mods.some(m => m.mark === 'wheat' && m.left > 0)) {
      procs++;
      assert.ok(n.hp > before - 60 + 25, `the proc heals 3%, hp ${n.hp} from ${before}`);
      const wheat = g.effects.find(e => e.type === 'wheat-rise');
      assert.ok(wheat && wheat.follow == null, 'the wheat comes up planted');
      const planted = wheat!.x;
      n.x += 120;
      g.step(STEP);
      assert.equal(g.effects.find(e => e.type === 'wheat-rise')?.x, planted, 'the wheat stays where it grew');
      const hp = n.hp;
      hit(g, a, n, { ...big, damage: 50 }, { hit: new Set() });
      assert.ok(hp - n.hp < 50 * .65, `the cut holds, took ${hp - n.hp}`);
    }
    // The window starts over after a roll: one more small hit does not roll again.
    const from = n.wheatFrom;
    hit(g, a, n, { ...big, damage: 10 }, { hit: new Set() });
    assert.equal(n.wheatFrom, from, 'a roll resets the window');
  }
  assert.equal(rolls, 60, 'every 10% burst rolls');
  assert.ok(procs > 15 && procs < 45, `about half the rolls stand her up, saw ${procs}/60`);
}

// umiri: lobbed milk, six bags, a ripple behind her, a super escape, a back slam
{
  const umiri = ROSTER.findIndex(c => c.id === 'umiri');
  assert.ok(umiri >= 0, 'umiri is on the roster');
  const data = ROSTER[umiri];

  const close = newGame(umiri, at('test-heavy')); const [c1, c2] = close.fighters; dummy(close);
  c2.x = c1.x + 55; c2.facing = -1;
  const closeHp = c2.hp;
  close.keyDown('KeyU'); run(close, .3);
  assert.ok(c2.hp < closeHp, '报价 hits point-blank');
  assert.ok(c2.mods.some(m => m.mark === 'umiri-quote' && m.from === c1.id && m.left > 0), 'a clean milk hit quotes its target');
  assert.ok(close.projectiles.some(p => p.fx === 'milk' && p.settled && Math.abs(p.x - c2.x) < 80), 'a milk hit leaves one pickup near the target');

  const mid = newGame(umiri, at('test-heavy')); const [m1, m2] = mid.fighters; dummy(mid);
  m2.x = m1.x + 220; m2.facing = -1;
  const midHp = m2.hp;
  mid.keyDown('KeyU'); run(mid, 1.2);
  assert.ok(m2.hp < midHp, '报价 now hits a standing middle-distance target');
  const carton = mid.projectiles.find(p => p.fx === 'milk' && p.settled);
  if (!carton) throw Error('FAIL: 报价 lands as a pickup');
  const before = m1.energy;
  m1.x = carton.x;
  mid.step(STEP);
  assert.ok(m1.energy >= before + 26, 'picking up the milk restores 26 energy');
  const picked = m1.energy;
  mid.step(STEP);
  assert.ok(m1.energy - picked < 1, 'the carton only pays once');

  const far = newGame(umiri, at('test-heavy')); const [f1, f2] = far.fighters; dummy(far);
  f2.x = f1.x + 300; f2.facing = -1;
  const farHp = f2.hp;
  far.keyDown('KeyU'); run(far, 1.1);
  assert.ok(f2.hp < farHp, '报价 hits on the way down');

  const bags = newGame(umiri, at('test-heavy')); const [b1, b2] = bags.fighters; dummy(bags);
  b2.x = b1.x + 55; b2.facing = -1;
  bags.keyDown('KeyI');
  run(bags, .8);
  assert.equal(b1.combo, 6, '扫货 connects all six up close');
  for (const distance of [160, 220, 280]) {
    const g = newGame(umiri, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 200; p2.x = p1.x + distance; p2.facing = -1;
    g.keyDown('KeyI'); run(g, 1.2);
    assert.ok(p1.combo >= 3, `扫货 connects at least half its volley at ${distance}px`);
  }
  const whiff = newGame(umiri, at('test-heavy')); const [w1, w2] = whiff.fighters; dummy(whiff);
  w2.x = w1.x - 200;
  whiff.keyDown('KeyI'); run(whiff, 1.6);
  assert.equal(whiff.projectiles.filter(p => p.fx === 'bag').length, 0, 'bags vanish on landing');

  const behind = newGame(umiri, at('test-heavy')); const [r1, r2] = behind.fighters; dummy(behind);
  r2.x = r1.x - 180;
  const behindX = r2.x, behindHp = r2.hp;
  behind.keyDown('KeyO'); run(behind, .5);
  assert.ok(r2.hp < behindHp, '恐湖 hits behind her');
  assert.ok(r2.x < behindX - 40, `恐湖 knocks back, moved ${behindX - r2.x}`);

  const hop = newGame(umiri, at('test-heavy')); const [h1, h2] = hop.fighters; dummy(hop);
  h2.x = h1.x + 80; h2.y = 443 - 100;
  const hopHp = h2.hp;
  hop.keyDown('KeyO'); run(hop, .5);
  assert.equal(h2.hp, hopHp, '恐湖 misses a jump');

  const escape = newGame(umiri, at('test-heavy')); const [e1, e2] = escape.fighters; dummy(escape);
  e1.queue.push({ index: 4, ttl: .18 });
  hit(escape, e2, e1, e2.data.skills[5], { hit: new Set() });
  assert.equal(e1.hitBySuper, true, 'a super marks the combo');
  assert.equal(e1.queue[0]?.index, 4, '恐湖 stays buffered through a super');
  let escaped = false, invuln = 0;
  for (let i = 0; i < Math.round(.2 / STEP); i++) {
    escape.step(STEP);
    if (e1.attack?.skill.fx === 'ripple') { escaped = true; invuln = Math.max(invuln, e1.invuln); }
  }
  assert.ok(escaped, '恐湖 comes out during the super');
  assert.ok(invuln > .3, 'the escape is invulnerable');

  const down = newGame(umiri, at('test-heavy')); const [d1, d2] = down.fighters; dummy(down);
  d2.x = d1.x + 80; d2.facing = -1;
  d2.invuln = .5;
  d2.attack = { skill: d2.data.skills[0], index: 0, serial: 1, t: .1, emitted: false, shots: 0, burst: 0, hit: new Set(), endure: 0, liftAt: 0, tossAt: 0, hold: -1, anchor: d2.x };
  d1.stun = .4; d1.knocked = 1; d1.vy = 0; d1.hitBySuper = true;
  d1.queue.push({ index: 0, ttl: .2 });
  down.keyDown('KeyO'); down.step(STEP);
  assert.equal(d1.attack?.skill.fx, 'ripple', '恐湖 escapes a knockdown');
  assert.equal(d1.knocked, 0, 'the escape clears the knockdown');
  assert.equal(d1.queue.length, 0, 'the escape replaces the buffered jab');
  assert.equal(d2.attack, null, 'the escape interrupts the foe on the press');
  assert.ok(d2.hp < d2.data.hp, 'the hit lands through cast invuln');

  const neutral = newGame(umiri, at('test-heavy')); const [n1] = neutral.fighters; dummy(neutral);
  neutral.keyDown('KeyJ');
  neutral.keyDown('KeyO');
  neutral.step(STEP);
  assert.equal(n1.attack?.skill.fx, 'ripple', '恐湖 jumps a buffered jab');
  assert.ok((n1.attack?.t ?? 1) < .05, 'buffering a jab does not skip 恐湖 startup');
  assert.equal(n1.queue.length, 0, 'the jab is not kept behind it');

  const clash = newGame(umiri, at('mashiro')); const [z1, z2] = clash.fighters; dummy(clash);
  z2.x = z1.x + 80; z2.facing = -1;
  z2.invuln = .4;
  z2.attack = { skill: z2.data.skills[4], index: 4, serial: 1, t: .3, emitted: true, shots: 0, burst: 0, hit: new Set(), endure: 1, liftAt: 0, tossAt: 0, hold: -1, anchor: z2.x, pierce: true };
  const clashHp = z2.hp;
  z1.stun = .3; z1.hitBySuper = true;
  clash.keyDown('KeyO');
  clash.step(STEP);
  assert.equal(z2.attack?.pierce, true, 'two reversals do not delete each other');
  assert.equal(z2.hp, clashHp, 'a reversal does not cut the other reversal');

  const slam = newGame(umiri, at('test-heavy')); const [s1, s2] = slam.fighters; dummy(slam);
  s1.energy = s1.energyMax;
  s2.x = s1.x + 70; s2.facing = -1;
  const slamHp = s2.hp;
  slam.keyDown('KeyL');
  let slammed = false;
  for (let i = 0; i < Math.round(1.2 / STEP); i++) {
    slam.step(STEP);
    if (slam.effects.some(e => e.type === 'umiri-crash')) slammed = true;
  }
  assert.ok(s2.hp < slamHp, '信用 deals damage');
  assert.ok(s2.x < s1.x, '信用 slams the other way');
  assert.ok(slammed, '信用 plays the impact');

  // Quotes refresh per owner; only that owner's successful credit consumes them.
  const quotedDamage = (mode: 'none' | 'own' | 'other' | 'expired') => {
    const g = newGame(umiri, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 60; p2.facing = -1;
    if (mode !== 'none') {
      hit(g, p1, p2, data.skills[2], { hit: new Set() });
      const tag = p2.mods.find(m => m.mark === 'umiri-quote')!;
      if (mode === 'other') tag.from = p1.id + 10;
      run(g, mode === 'expired' ? 4.2 : 1.4);
    }
    p1.x = 300; p2.x = 500; p1.facing = 1; p2.facing = -1;
    p1.energy = p1.energyMax;
    const hp = p2.hp;
    g.keyDown('KeyL'); run(g, 1.2);
    assert.ok(p2.x < p1.x && p2.hp < hp, 'faster credit reaches a target 200px away');
    const quote = p2.mods.find(m => m.mark === 'umiri-quote');
    if (mode === 'own') assert.ok(!quote || quote.left <= 0, 'credit consumes its own quote');
    if (mode === 'other') assert.ok(quote && quote.left > 0, 'credit leaves another owner\'s quote intact');
    return hp - p2.hp;
  };
  const baseCredit = quotedDamage('none');
  assert.ok(Math.abs(quotedDamage('own') - baseCredit * 1.2) < .001, 'fulfilment increases credit damage by exactly 20%');
  assert.equal(quotedDamage('other'), baseCredit, 'other owners cannot collect the bonus');
  assert.equal(quotedDamage('expired'), baseCredit, 'expired quotes do not strengthen credit');

  const tags = newGame(umiri, at('test-heavy')); const [t1, t2] = tags.fighters; dummy(tags);
  const quoteHit = () => hit(tags, t1, t2, data.skills[2], { hit: new Set() });
  quoteHit(); run(tags, .5); quoteHit();
  const ownTags = () => t2.mods.filter(m => m.mark === 'umiri-quote' && m.from === t1.id && m.left > 0);
  assert.equal(ownTags().length, 1, 'repeated quotes never stack');
  assert.equal(ownTags()[0].left, 4, 'a fresh hit refreshes the quote to four seconds');
  assert.equal(incomingMul(t2, t1.id), 1, 'quote does not strengthen ordinary damage');
  addMod(t2, 'look', 4, { tag: 'curse:umiri-quote', mark: 'umiri-quote', from: 99 });
  assert.equal(t2.mods.filter(m => m.mark === 'umiri-quote' && m.left > 0).length, 2, 'two owners keep separate quotes');

  for (const parry of [false, true]) {
    const g = newGame(umiri, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 60; p2.facing = -1; p2.blocking = true;
    if (parry) p2.parry = .12;
    hit(g, p1, p2, data.skills[2], { hit: new Set() });
    assert.ok(!p2.mods.some(m => m.mark === 'umiri-quote'), 'normal and perfect blocks both reject quotes');
  }

  const replace = newGame(umiri, at('test-heavy')); const [q1, q2] = replace.fighters; dummy(replace);
  q1.x = 200; q2.x = 850;
  replace.keyDown('KeyU'); run(replace, .8); replace.keyUp('KeyU');
  const oldMilk = replace.projectiles.find(p => p.fx === 'milk');
  assert.ok(oldMilk?.settled, 'a missed low throw still lands as a pickup');
  q1.cooldowns[2] = 0;
  replace.keyDown('KeyU'); run(replace, .2);
  assert.equal(replace.projectiles.filter(p => p.fx === 'milk').length, 1, 'rethrow keeps only one carton');
  assert.ok(!replace.projectiles.includes(oldMilk!), 'rethrow replaces the old carton');
}

// anon: long dash, tap vs held chord, homing, root broken by two hits, spin hits behind without an early launch
{
  const anon = ROSTER.findIndex(c => c.id === 'anon');
  assert.ok(anon >= 0, 'anon is on the roster');
  const data = ROSTER[anon];

  const dash = newGame(anon, at('test-heavy')); const [d1, d2] = dash.fighters; dummy(dash);
  d2.x = 900; d2.invuln = 5;
  const x0 = d1.x;
  dash.keyDown('KeyU');
  run(dash, .5);
  assert.ok(d1.x - x0 > 400 && d1.x - x0 < 480, `羽丘跑女 crosses about half the stage, moved ${d1.x - x0}`);

  const tap = newGame(anon, at('test-heavy')); const [t1, t2] = tap.fighters; dummy(tap);
  t2.invuln = 5; t2.x = t1.x + 400;
  tap.keyDown('KeyI'); tap.keyUp('KeyI');
  let tapped = 0;
  for (let i = 0; i < Math.round(1.2 / STEP); i++) {
    tap.step(STEP);
    tapped = Math.max(tapped, t1.attack?.shots ?? tapped);
  }
  assert.equal(tapped, 3, 'a tap strums three notes');

  const held = newGame(anon, at('test-heavy')); const [h1, h2] = held.fighters; dummy(held);
  h2.invuln = 5; h2.x = h1.x + 400;
  held.keyDown('KeyI');
  let full = 0;
  for (let i = 0; i < Math.round(1.8 / STEP); i++) {
    held.step(STEP);
    full = Math.max(full, h1.attack?.shots ?? full);
  }
  held.keyUp('KeyI');
  assert.equal(full, 12, 'holding the key strums twelve notes');

  const home = newGame(anon, at('test-heavy')); const [n1, n2] = home.fighters; dummy(home);
  n2.invuln = 5; n2.x = n1.x - 220;
  home.keyDown('KeyI'); home.keyUp('KeyI');
  run(home, .3);
  const note = home.projectiles.find(p => p.fx === 'chord');
  assert.ok(note, 'C和弦 fires a note');
  run(home, .8);
  const turned = home.projectiles.find(p => p.fx === 'chord');
  assert.ok(turned && turned.vx < 0, `notes steer toward a target behind her, vx ${turned?.vx}`);

  const root = newGame(anon, at('test-heavy')); const [r1, r2] = root.fighters; dummy(root);
  r2.x = r1.x + 90; r2.facing = -1;
  root.keyDown('KeyO');
  run(root, .8);
  assert.ok(r2.root > 2, `多夸夸我嘛 roots, left ${r2.root}`);
  const locked = r2.x;
  root.keys.add('ArrowRight');
  run(root, .4);
  assert.ok(Math.abs(r2.x - locked) < 8, `rooted fighter stays put, moved ${r2.x - locked}`);
  hit(root, r1, r2, r1.data.skills[0], { hit: new Set() });
  assert.ok(r2.root > 0, 'the first extra hit keeps the root');
  hit(root, r1, r2, r1.data.skills[0], { hit: new Set() });
  assert.equal(r2.root, 0, 'the second extra hit clears the root');

  const spin = newGame(anon, at('test-heavy')); const [s1, s2] = spin.fighters; dummy(spin);
  s1.energy = s1.energyMax;
  s2.x = s1.x - 70; s2.facing = 1;
  const spinHp = s2.hp;
  spin.keyDown('KeyL');
  let earlyKnock = 0;
  for (let i = 0; i < Math.round(2 / STEP); i++) {
    spin.step(STEP);
    if ((s1.attack?.t ?? 9) < .9) earlyKnock = Math.max(earlyKnock, s2.knocked);
  }
  assert.ok(s2.hp < spinHp - 60, `spin hits from behind, damage ${spinHp - s2.hp}`);
  assert.equal(earlyKnock, 0, 'early spins do not launch');
  assert.ok(s2.knocked > 0, 'the last spin launches');
}

// 削防: the spin's opening segments are still blocked on a beaten-down 40% bar; the later one
// breaks it and the rest land clean.
{
  const g = newGame(at('anon'), at('test-heavy')); const [a1, a2] = g.fighters; dummy(g);
  a1.energy = a1.energyMax;
  a2.x = a1.x + 100; a2.facing = -1; a2.guard = 40;
  g.keyDown('ArrowDown'); run(g, .1);
  assert.equal(a2.blocking, true, 'the dummy is guarding before the spin');
  const hp = a2.hp;
  g.keyDown('KeyL');
  let blocked = 0;
  let broke = false;
  for (let i = 0; i < Math.round(1.8 / STEP); i++) {
    const before = a2.guard;
    g.step(STEP);
    if (a2.guard < before) blocked++;
    if (g.texts.some(t => t.text === '破防!')) { broke = true; break; }
  }
  assert.ok(broke, 'the spin breaks a 40% bar');
  assert.ok(blocked >= 4, `three opening segments are blocked before the break, saw ${blocked - 1}`);
  assert.ok(a2.hp < hp, 'the segments after the break land clean');
}

// soyo: onegai catch-pause-launch, resolve shove and 8s frenzy, two trailed notes, a short shout
{
  const soyo = ROSTER.findIndex(c => c.id === 'soyo');
  assert.ok(soyo >= 0, 'soyo is on the roster');
  const data = ROSTER[soyo];
  assert.ok((data.skills[5].life ?? 0) * (data.skills[5].speed ?? 0) < 260, 'the shout wave covers about a quarter of the stage');
  assert.ok(data.view.kind === 'sprite' && !!data.view.frenzy, 'soyo preloads a frenzy sheet');

  const grab = newGame(soyo, at('test-heavy')); const [c1, c2] = grab.fighters; dummy(grab);
  c2.x = c1.x + 100; c2.facing = -1;
  const grabHp = c2.hp;
  grab.keyDown('KeyU');
  run(grab, .35);
  assert.equal(c1.attack?.index, 2, 'onegai started');
  assert.equal(c1.attack?.hold, c2.id, 'onegai caught the wrist');
  let minY = c2.y, peakShake = 0;
  for (let i = 0; i < Math.round(1.0 / STEP); i++) {
    grab.step(STEP);
    minY = Math.min(minY, c2.y);
    peakShake = Math.max(peakShake, grab.shake);
  }
  assert.ok(c2.hp < grabHp - 50, `the headbutt connects, damage ${grabHp - c2.hp}`);
  assert.ok(minY < FLOOR - 40, `the headbutt launches, peak ${FLOOR - minY}`);
  assert.ok(c2.knocked > 0, 'the headbutt knocks down');
  assert.ok(peakShake >= 8, `the launch shakes the screen, saw ${peakShake}`);
  assert.equal(c1.attack, null, 'onegai plays out and ends');

  const miss = newGame(soyo, at('test-heavy')); const [m1, m2] = miss.fighters; dummy(miss);
  m2.x = m1.x + 420;
  miss.keyDown('KeyU');
  run(miss, .8);
  assert.equal(m1.attack, null, 'a whiffed onegai ends early');
  assert.equal(m2.hp, m2.data.hp, 'the whiff deals nothing');

  const repel = newGame(soyo, at('test-heavy')); const [r1, r2] = repel.fighters; dummy(repel);
  r2.x = r1.x + 90; r2.facing = -1;
  const rx = r2.x;
  repel.keyDown('KeyI');
  run(repel, .6);
  assert.ok(r2.x > rx + 30, `resolve shoves nearby foes, moved ${r2.x - rx}`);

  const fren = newGame(soyo, at('test-heavy')); const [g1, g2] = fren.fighters; dummy(fren);
  fren.keyDown('KeyI');
  run(fren, .55);
  assert.ok(g1.frenzy > 7, `resolve grants frenzy, left ${g1.frenzy}`);
  run(fren, .6);
  assert.ok(fren.attack(g1, 0), 'a light comes out after the resolve');
  assert.ok(g1.cooldowns[0] > 0 && g1.cooldowns[0] < .2, `frenzy light cooldown is cut, got ${g1.cooldowns[0]}`);
  run(fren, .3);
  assert.equal(g1.attack, null, 'the frenzy light plays out fast');
  run(fren, 8.1);
  assert.equal(g1.frenzy, 0, 'frenzy expires after eight seconds');

  // 狂化连招: mashing J loops light ×3 into an automatic heavy, and a pause beyond the window cools the chain
  const mash = newGame(soyo, at('test-heavy')); const [j1] = mash.fighters; dummy(mash);
  j1.energy = 100;
  mash.keyDown('KeyI');
  run(mash, 1.0);
  assert.ok(j1.frenzy > 6, 'frenzy is up for the chain');
  const presses: number[] = [];
  const jab = () => {
    mash.keyDown('KeyJ');
    run(mash, STEP);
    presses.push(j1.attack?.index ?? -1);
    mash.keyUp('KeyJ');
    run(mash, .4);
  };
  jab(); jab(); jab();
  assert.deepEqual(presses, [0, 0, 0], 'three jabs chain as lights');
  jab();
  assert.deepEqual(presses, [0, 0, 0, 1], 'the fourth press comes out as the heavy');
  jab();
  assert.deepEqual(presses, [0, 0, 0, 1, 0], 'the chain restarts after the auto-heavy');
  run(mash, .8);
  jab(); jab(); jab(); jab();
  assert.deepEqual(presses, [0, 0, 0, 1, 0, 0, 0, 0, 1], 'a pause beyond the window cools the chain, then it rebuilds');

  const sob = newGame(soyo, at('test-heavy')); const [b1, b2] = sob.fighters; dummy(sob);
  b2.x = 980;
  sob.keyDown('KeyO');
  run(sob, 1.5);
  const notes = sob.projectiles.filter(p => p.fx === 'sob');
  assert.equal(notes.length, 2, `two ground notes, saw ${notes.length}`);
  assert.ok(notes.every(p => p.y > FLOOR - 60), 'the notes hug the floor');
  assert.ok(Math.abs(notes[0].y - notes[1].y) > 10, 'the two notes ride different heights');

  const shout = newGame(soyo, at('test-heavy')); const [w1, w2] = shout.fighters; dummy(shout);
  w2.x = w1.x + 200; w2.facing = -1;
  w1.energy = w1.energyMax;
  shout.keyDown('KeyL');
  run(shout, .7);
  assert.ok(w2.root > 3, `the shout roots for four seconds, left ${w2.root}`);
  assert.equal(w1.attack, null, 'she is free the moment the wave leaves');
  hit(shout, w1, w2, w1.data.skills[0], { hit: new Set() });
  assert.ok(w2.root > 0, 'the first hit keeps the root');
  hit(shout, w1, w2, w1.data.skills[0], { hit: new Set() });
  assert.equal(w2.root, 0, 'the second hit clears the root');
  assert.ok(shout.attack(w1, 0), 'she acts immediately after the wave');

  // The wave itself dies of range with nothing in the way.
  const far = newGame(soyo, at('test-heavy')); const [f1, f2] = far.fighters; dummy(far);
  f2.x = f1.x + 700; f2.invuln = 5;
  f1.energy = f1.energyMax;
  far.keyDown('KeyL');
  let waveX0 = -1, waveMax = 0, waveGone = false;
  for (let i = 0; i < Math.round(1.4 / STEP); i++) {
    far.step(STEP);
    const wave = far.projectiles.find(p => p.fx === 'shout');
    if (wave) {
      if (waveX0 < 0) waveX0 = wave.x;
      waveMax = Math.max(waveMax, wave.x - waveX0);
    } else if (waveX0 >= 0) waveGone = true;
  }
  assert.ok(waveGone && waveMax < 260, `the shout dies of range, flew ${waveMax}`);

  const pf = previewFighter(data, 0);
  pf.attack = { skill: data.skills[0], index: 0, serial: 1, t: .12, emitted: false, shots: 0, burst: 0, hit: new Set(), endure: 0, liftAt: 0, tossAt: 0, hold: -1, anchor: 0 };
  pf.frenzy = 5;
  assert.equal(clipFor(pf).sheet, 'frenzy', 'frenzy lights read the frenzy sheet');
  pf.attack = null;
  assert.equal(clipFor(pf).col, 0, 'frenzy idle stands on the stance cell');
  assert.equal(clipFor(pf).row, 2, 'frenzy idle uses row 2');
  pf.frenzy = 0;
  assert.equal(clipFor(pf).sheet, 'common', 'calm lights read the common sheet');
}

// tomori: the stone shoves, the plaster braces without flinching, the well drags and ticks, the sing summons a teammate
{
  const tomori = ROSTER.findIndex(c => c.id === 'tomori');
  assert.ok(tomori >= 0, 'tomori is on the roster');
  const data = ROSTER[tomori];
  assert.ok((data.skills[2].knock ?? 0) >= 300, `the stone knocks back hard, saw ${data.skills[2].knock}`);

  // U: the stone flies and shoves the dummy
  {
    const g = newGame(tomori, at('test-heavy')); const [t1, t2] = g.fighters; dummy(g);
    t2.x = t1.x + 260; t2.facing = -1;
    const sx = t2.x;
    g.keyDown('KeyU');
    run(g, .8);
    assert.ok(t2.x > sx + 25, `the stone shoves, moved ${t2.x - sx}`);
    assert.ok(g.projectiles.every(p => p.fx !== 'stone'), 'the stone dies on the hit');
  }

  // I: the plaster shoves the crowd and braces her; a hit during the brace does not stop a move
  {
    const g = newGame(tomori, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 90; p2.facing = -1;
    const px = p2.x;
    g.keyDown('KeyI');
    run(g, .5);
    assert.ok(p1.braced > 5, `the plaster braces for six seconds, left ${p1.braced}`);
    assert.ok(g.effects.some(e => e.type === 'plaster' && e.max >= 1), 'the cast spawns the plaster pulse');
    assert.ok(p2.x > px + 30, `the plaster shoves, moved ${p2.x - px}`);
    run(g, .5);
    g.keyDown('KeyJ');
    run(g, STEP);
    const serial = p1.attack?.serial;
    assert.ok(serial !== undefined, 'her light started');
    const hp = p1.hp;
    hit(g, p2, p1, p2.data.skills[0], { hit: new Set() });
    const taken = hp - p1.hp;
    assert.ok(taken > 12 && taken < 22, `the brace blunts damage by a third, took ${taken}`);
    assert.equal(p1.stun, 0, 'braced does not flinch');
    assert.equal(p1.attack?.serial, serial, 'braced does not stop the move');
    run(g, .5);
    assert.equal(p1.attack, null, 'the light played out on its own clock');
    run(g, 5.4);
    assert.equal(p1.braced, 0, 'the brace expires');
  }

  // I is a breakout: buffered through a super like 轮奏
  {
    const g = newGame(tomori, at('test-heavy')); const [e1, e2] = g.fighters; dummy(g);
    e1.queue.push({ index: 3, ttl: .18 });
    hit(g, e2, e1, e2.data.skills[5], { hit: new Set() });
    assert.equal(e1.hitBySuper, true, 'a super marks the combo');
    assert.equal(e1.queue[0]?.index, 3, 'the plaster stays buffered through a super');
  }

  // grabs ignore the brace, but a plain hit does not flinch it
  {
    const g = newGame(tomori, at('test-heavy')); const [b1, b2] = g.fighters; dummy(g);
    addMod(b1, 'brace', 6, { v: .67 });
    const hp = b1.hp;
    hit(g, b2, b1, b2.data.skills[0], { hit: new Set() });
    assert.ok(b1.hp < hp, 'the brace takes damage');
    assert.equal(b1.stun, 0, 'the brace does not flinch');
    hit(g, b2, b1, b2.data.skills[2], { hit: new Set() }); // 重装样本 U = 熊抱 grab
    assert.ok(b1.knocked > 0, 'a grab still goes through the brace');
  }

  // O: the well spawns ahead, drags the dummy to its centre and ticks low damage
  {
    const g = newGame(tomori, at('test-heavy')); const [h1, h2] = g.fighters; dummy(g);
    h2.x = h1.x + 300; h2.facing = -1;
    g.keyDown('KeyO');
    run(g, .5);
    const well = g.projectiles.find(p => p.fx === 'blackhole');
    assert.ok(well, 'the well spawns');
    const centre = h1.x + 320;
    assert.ok(Math.abs(h2.x - centre) < 40, `the well drags, off by ${Math.abs(h2.x - centre)}`);
    run(g, .9);
    const drained = h2.data.hp - h2.hp;
    assert.ok(drained > 20, `the well ticks, dealt ${drained}`);
    run(g, .8);
    assert.ok(g.projectiles.every(p => p.fx !== 'blackhole'), 'the well fades');
  }

  // L: the sing shoves, a teammate answers, fights, dies early, and a new one bows out on time
  {
    const g = newGame(tomori, at('test-heavy')); const [s1, s2] = g.fighters; dummy(g);
    s1.energy = s1.energyMax;
    s2.x = s1.x + 70; s2.facing = -1;
    const ex = s2.x;
    g.keyDown('KeyL');
    run(g, .2);
    assert.ok(s2.x > ex + 20, `the first note shoves, moved ${s2.x - ex}`);
    assert.equal(g.fighters.length, 2, 'no teammate during the sing');
    run(g, .95);
    assert.equal(g.fighters.length, 3, 'the teammate takes the stage');
    const mate = g.fighters[2];
    assert.equal(mate.minion, true, 'the ally is a minion');
    assert.equal(mate.dmgMul, .3, 'the teammate hits for three tenths');
    assert.equal(mate.data.hp, 200, 'the health cap is 200, not a fraction');
    assert.equal(mate.hp, 200, 'the teammate spawns at full health on the lowered cap');
    assert.ok((mate.life ?? 0) > 11, `twelve seconds on the clock, left ${mate.life}`);
    assert.ok(s1.noGain > 0, 'the sing locks the meter while the teammate is up');
    const shut = s1.energy;
    const before = s2.hp;
    run(g, 2.5);
    assert.ok(Number.isFinite(g.totalHits[mate.id]), 'minion hits land in the score tables');
    assert.ok(s2.hp < before, 'the teammate swings on her own');
    assert.equal(s1.energy, shut, 'no energy while the teammate stands');
    mate.hp = 5;
    hit(g, s2, mate, s2.data.skills[0], { hit: new Set() });
    run(g, STEP * 16); // the hit's hitstop eats the first few steps
    assert.equal(g.fighters.length, 2, 'the teammate leaves when defeated');
    assert.equal(s1.noGain, 0, 'the meter opens when the teammate falls');
    const opened = s1.energy;
    run(g, .5);
    assert.ok(s1.energy > opened, 'energy returns after the teammate leaves');

    s2.hp = s2.data.hp; // the master-brain teammate could wear the dummy down; keep the round alive on purpose
    s1.energy = s1.energyMax;
    g.keyUp('KeyL');
    g.keyDown('KeyL');
    run(g, 1.3);
    assert.equal(g.fighters.length, 3, 'the teammate answers again');
    // Hitstop steals steps from the life clock, so bow-out needs a little more than twelve sim-seconds.
    for (let i = 0; i < Math.round(16 / STEP); i++) { g.step(STEP); if (g.fighters.length === 2) break; }
    assert.equal(g.fighters.length, 2, 'the teammate bows out when time is up');
    assert.equal(s1.noGain, 0, 'the meter opens when the teammate bows out');
  }

  // the round ends even with a teammate standing
  {
    const g = newGame(tomori, at('test-heavy')); const [r1] = g.fighters; dummy(g);
    r1.energy = r1.energyMax;
    g.keyDown('KeyL');
    run(g, 1.3);
    assert.equal(g.fighters.length, 3, 'a teammate is up');
    r1.hp = 0;
    run(g, STEP);
    assert.equal(g.phase, 'roundend', 'the round ignores the minion');
  }

  // team mode: the teammate id never collides with a real fighter slot
  {
    const g = new FightGame([ROSTER[tomori], ROSTER[at('test-fast')], ROSTER[at('test-heavy')], ROSTER[at('test-ranged')]], {
      mode: 'team', difficulty: 1, stage: STAGES[0], audio: silent, random: rng(7),
    });
    run(g, 2.3);
    const lead = g.fighters[0];
    lead.energy = lead.energyMax;
    assert.ok(g.attack(lead, 5), 'the sing starts in team mode');
    run(g, 1.15);
    assert.equal(g.fighters.length, 5, 'the teammate joins the team fight');
    assert.equal(new Set(g.fighters.map(f => f.id)).size, g.fighters.length, 'fighter ids stay unique');
  }
}

{
  const tomoriData = ROSTER[ROSTER.findIndex(c => c.id === 'tomori')];
  // L: the sung note holds for 0.6s before the summon, then the bow
  const pf = previewFighter(tomoriData, 0);
  pf.attack = { skill: tomoriData.skills[5], index: 5, serial: 1, t: 0, emitted: false, shots: 0, burst: 0, hit: new Set(), endure: 0, liftAt: 0, tossAt: 0, hold: -1, anchor: 0 };
  assert.deepEqual([clipFor(pf).col, clipFor(pf).row], [3, 0], 'the sing starts on the breath');
  pf.attack.t = tomoriData.skills[5].start - .6;
  assert.equal(clipFor(pf).row, 1, 'the sung note takes over 0.6s before the summon');
  pf.attack.t = tomoriData.skills[5].start - .01;
  assert.equal(clipFor(pf).row, 1, 'still singing at the summon');
  pf.attack.t = tomoriData.skills[5].start + .05;
  assert.equal(clipFor(pf).row, 2, 'the bow follows the summon');

  const pf2 = previewFighter(tomoriData, 0);
  pf2.attack = { skill: tomoriData.skills[2], index: 2, serial: 1, t: 0, emitted: false, shots: 0, burst: 0, hit: new Set(), endure: 0, liftAt: 0, tossAt: 0, hold: -1, anchor: 0 };
  assert.deepEqual([clipFor(pf2).col, clipFor(pf2).row], [0, 0], 'the stone reads the U column');
}

// arisa: 认真模式 buffs only on a clean pose, the bubble roots, the wave breaks out, the box halves damage and drips hp
{
  const arisa = ROSTER.findIndex(c => c.id === 'arisa');
  assert.ok(arisa >= 0, 'arisa is on the roster');
  assert.ok(PLAYABLE.some(c => c.id === 'arisa'), 'arisa is playable');
  const data = ROSTER[arisa];

  const pose = newGame(arisa, at('test-heavy')); const [s1] = pose.fighters; dummy(pose);
  pose.keyDown('KeyU');
  run(pose, .5);
  assert.ok(s1.muscle > 0 && s1.poise > 0, '认真模式 arms damage and poise once the pose lands');

  const hitWind = newGame(arisa, at('test-heavy')); const [w1, w2] = hitWind.fighters; dummy(hitWind);
  w2.x = w1.x + 60; w2.facing = -1;
  hitWind.keyDown('KeyU');
  run(hitWind, .1);
  hit(hitWind, w2, w1, w2.data.skills[0], { hit: new Set() });
  run(hitWind, .5);
  assert.equal(w1.muscle, 0, '被打断则失效: a hit during the windup cancels the buff');

  const bubble = newGame(arisa, at('test-heavy')); const [b1, b2] = bubble.fighters; dummy(bubble);
  b2.x = b1.x + 320; b2.facing = -1;
  bubble.keyDown('KeyI');
  let saw = false;
  for (let i = 0; i < Math.round(1.2 / STEP); i++) {
    bubble.step(STEP);
    if (bubble.projectiles.some(p => p.fx === 'bubble')) saw = true;
  }
  assert.ok(saw, '气泡 spawns');
  assert.ok(b2.root > 0, '气泡 roots the victim');

  const wave = newGame(arisa, at('test-heavy')); const [v1] = wave.fighters; dummy(wave);
  wave.keyDown('KeyO');
  run(wave, .4);
  assert.ok(v1.attack && clipFor(v1).row === 1, '傲娇音波 holds the scream cell past the generic .1s active window');
  run(wave, .4);
  assert.ok(v1.attack && clipFor(v1).row === 2, '傲娇音波 settles on the recover cell in the tail');

  const boxGame = newGame(arisa, at('test-heavy')); const [k1, k2] = boxGame.fighters; dummy(boxGame);
  k1.energy = k1.energyMax;
  boxGame.keyDown('KeyL');
  run(boxGame, .6);
  assert.ok(k1.king && k1.box > 0 && k1.poise > 0, '纸箱 form is up with poise');
  k1.hp = k1.data.hp * .5;
  const healed = k1.hp;
  run(boxGame, 1);
  assert.ok(k1.hp > healed, '纸箱 drips hp');
  k1.queue.push({ index: 2, ttl: .18 });
  run(boxGame, .3);
  assert.ok(!k1.attack, '纸箱 keeps U I O L locked');
  boxGame.keyDown('KeyJ');
  run(boxGame, .12);
  assert.ok(k1.attack && clipFor(k1).sheet === 'common', '纸箱 keeps reading the common sheet so view.box can swap the picture');

  run(boxGame, .5);
  const before = k1.hp;
  hit(boxGame, k2, k1, k2.data.skills[0], { hit: new Set() });
  const loss = before - k1.hp;
  const plain = 26 * k2.data.power * .95; // armor trait cuts damage taken before the box does
  assert.ok(Math.abs(loss - plain * .5) < .01, `纸箱 halves damage taken, saw ${loss.toFixed(2)} vs ${(plain * .5).toFixed(2)}`);
}

{
  assert.equal(guideIndex([null, 0]), 1, 'solo 2P is the movelist');
  assert.equal(guideIndex([0, 1]), 0, 'earlier player wins when both are human');
  assert.equal(guideIndex([null, null, 1, 0]), 2, 'team uses the earliest player slot');
  assert.equal(guideIndex([null, null]), 0, 'all CPU stays on 1P');
  const first = skillHTML(ROSTER[at('sakiko')]);
  const second = skillHTML(ROSTER[at('sakiko')], 1);
  assert.ok(first.includes('<kbd>J</kbd>') && first.includes('<kbd>L</kbd>'), 'cpu and first player show letter keys');
  assert.ok(second.includes('<kbd>1</kbd>') && second.includes('<kbd>3</kbd>') && !second.includes('<kbd>J</kbd>'), 'later player shows numpad keys');
  assert.ok(second.includes('1 / 2') && !second.includes('J / K'), 'combo hint follows the numpad set');
  const touch = skillHTML(ROSTER[at('sakiko')], 0, true);
  assert.ok(touch.includes('<kbd>轻</kbd>') && touch.includes('<kbd>必</kbd>') && !touch.includes('<kbd>J</kbd>'), 'phone shows on-screen pad labels');
  assert.ok(touch.includes('轻 / 重') && !touch.includes('J / K'), 'combo hint follows the pad labels');
  assert.ok(
    first.includes('class="brief"') && first.includes('class="nums"') && first.includes('class="detail"')
    && first.includes('class="term"') && !first.includes('{') && !first.includes('}')
    && !first.includes('undefined'), 'movelist carries the brief / nums / detail tiers and renders term chips with no raw braces',
  );
  // 术语渲染：已登记术语生成分类词条芯片（不带 title 防原生提示重叠），未知标记与 HTML 尖括号一律安全转义。
  const renderedTerm = renderTerms('{真霸体}与<img src=x>与{未知词}');
  assert.ok(renderedTerm.includes('class="term" data-cat="guard" data-term="真霸体"'), 'registered glossary term renders as a categorized chip');
  assert.ok(!renderedTerm.includes('title='), 'term chips omit native title attribute so browser alt-text never overlaps .term-tip');
  assert.ok(!renderedTerm.includes('<img'), 'renderTerms escapes arbitrary HTML');
  assert.ok(renderTerms('{未知词}').includes('{未知词}') && !renderTerms('{未知词}').includes('class="term"'), 'unregistered brace token is left plain');
  // 技能文案 (v3): the battle table opens on tier 2 and the two tiers never show at once, so a brief has to
  // stand alone. Braces mark glossary terms and are stripped before measuring visible length.
  const indexHtml = readFileSync('index.html', 'utf8');
  for (const term of GLOSSARY) {
    assert.ok(indexHtml.includes(`data-cat="${term.cat}">${term.name}</span>`), `help panel glossary lists ${term.name} (${term.cat})`);
  }
  const checkCopyText = (where: string, text: string) => {
    const plain = stripTerms(text);
    assert.ok(!plain.includes('{') && !plain.includes('}'), `${where} has balanced term braces: ${text}`);
    for (const term of extractTerms(text)) {
      assert.ok(GLOSSARY_BY_NAME.has(term), `${where} uses registered glossary term {${term}}`);
    }
    assert.ok(!plain.includes('。'), `${where} avoids period 。: ${text}`);
    assert.ok(!/[,;:()]/.test(plain), `${where} uses full-width punctuation: ${text}`);
    // The render layer swaps this exact string for the numpad / touch labels; J/K misses it.
    assert.ok(!plain.includes('J/K'), `${where} writes J / K with spaces: ${text}`);
    return plain;
  };
  for (const c of ROSTER) {
    checkCopyText(`${c.name} passive`, c.passive[1]);
  }
  const allSkills = [
    ...ROSTER.flatMap(c => [...c.skills, ...(c.forms?.alt.skills ?? []), ...(c.frenzy?.skills ?? [])]),
    ...AIR_SKILLS,
  ];
  for (const s of allSkills) {
    const where = `${s.name}(${s.key})`;
    assert.ok(s.brief.trim().length > 0 && s.detail.trim().length > 0, `${where} carries both tiers`);
    const briefPlain = checkCopyText(`${where} brief`, s.brief);
    assert.ok([...briefPlain].length <= 24, `${where} brief stays within 24 visible chars (${[...briefPlain].length}): ${briefPlain}`);
    assert.ok([...briefPlain].filter(ch => ch === '；').length <= 1, `${where} brief uses at most one ；: ${briefPlain}`);
    assert.ok(!/\d/.test(briefPlain), `${where} brief avoids intensity digits: ${briefPlain}`);
    const detailPlain = checkCopyText(`${where} detail`, s.detail);
    assert.ok([...detailPlain].length <= 64, `${where} detail stays concise (${[...detailPlain].length}): ${detailPlain}`);
    assert.ok([...detailPlain].filter(ch => ch === '；').length <= 2, `${where} detail uses at most two ；: ${detailPlain}`);
    assert.ok(!/(身前\s*\d{3}|身边\s*\d{3}|\d{3}\s*(内|距离)|击退\s*\d{3}|消耗\s*\d+\s*气|；\s*\d+\s*气$)/.test(detailPlain), `${where} detail omits raw pixel ranges and repeated super cost: ${detailPlain}`);
  }
  const wide = stageCover(828, 199, 30);
  assert.ok(wide.width >= 828 && wide.height >= 199, 'a short wide stage still covers');
  assert.ok(wide.fromBottom < 0 && wide.fromBottom >= 199 - wide.height, 'wide stage keeps the floor in frame');
  const flush = stageCover(960, 540, 200);
  assert.equal(flush.fromBottom, 0, 'an exact-fit image stays flush instead of leaving a bar');
  const capped = stageCover(828, 199, -500);
  assert.equal(capped.fromBottom, 199 - capped.height, 'sliding past the top slack is clamped');
  assert.deepEqual(assignSlotWho(['player', 'cpu'], 1, 'player', false, 2), ['player', 'player']);
  assert.equal(assignSlotWho(['player', 'cpu'], 1, 'player', false, 1), null);
  assert.deepEqual(assignSlotWho(['player', 'cpu'], 1, 'cpu', true, 1), ['cpu', 'player']);
  assert.deepEqual(assignSlotWho(['player', 'cpu'], 0, 'player', true, 1), ['cpu', 'cpu']);
  assert.equal(assignSlotWho(['player', 'cpu'], 0, 'player', false, 2), null);
  // Arrow keys belong to the page on the select screen; hijacking them broke laptop scrolling.
  const selectSrc = readFileSync('src/ui/select.ts', 'utf8');
  assert.ok(!selectSrc.includes('navigateRoster') && !selectSrc.includes('navigateGrid'), 'arrows never move the roster or stage picker');
  // Portraits render at the display's real pixel density. A fixed 1× canvas was filter-upscaled
  // by the compositor on HiDPI laptops and read as blur next to the arena's device-sized canvas.
  const fitSrc = readFileSync('src/ui/canvasFit.ts', 'utf8');
  const uiCss = readFileSync('src/style.css', 'utf8');
  const hiddenSelectors = [...uiCss.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{[^{}]*\bdisplay:\s*none\b[^{}]*\}/g)];
  assert.ok(hiddenSelectors.every(([, selectors]) => !selectors.split(',').some(s => s.trim() === '.stage-random')), 'the portrait-only character shortcut must not hide the random scene card');
  assert.ok(!/\.fighter-preview canvas \{[^}]*image-rendering/.test(uiCss) && !/\.buff-foe canvas \{[^}]*image-rendering/.test(uiCss), 'a device-sized canvas is never handed a nearest-neighbour filter');
  assert.equal(easeLoad(0, 0, 0), 0, 'an empty load stays at the start');
  assert.ok(easeLoad(0, 0, 3000) > 0 && easeLoad(0, 0, 3000) <= 0.96, 'the bar creeps before the first file arrives');
  assert.ok(easeLoad(0.95, 0.5, 0) <= 0.96, 'a partial load cannot draw a full bar');
  assert.ok(easeLoad(0.9, 1, 0) > 0.9 && easeLoad(0.9, 1, 0) <= 1, 'a finished load is allowed to reach the end');
  const waiting = new Set<string>();
  assert.equal(nextSrc(['stage', 'a'], ['c', 'stage', 'a'], ['b'], waiting), 'stage', 'pinned files load before a jumped roster card');
  waiting.add('stage');
  assert.equal(nextSrc(['stage', 'a'], ['c', 'a'], ['b'], waiting), 'a', 'the next pin still beats the jumped card');
  waiting.add('a');
  assert.equal(nextSrc(['stage', 'a'], ['c'], ['b'], waiting), 'c', 'the queue falls through to jumped cards, then the rest');
  assert.equal(nextSrc(['stage'], ['c'], [], new Set()), 'c', 'a pin that was never queued is skipped');
  assert.equal(nextSrc([], [], ['b'], new Set()), 'b', 'the background queue runs once nothing is waiting ahead of it');
  assert.deepEqual(imageSources('/sprites/aya/special.png', true), ['/sprites/aya/special.webp', '/sprites/aya/special.png'], 'production tries webp, then the png');
  assert.deepEqual(imageSources('/sprites/aya/special.png', true, false), ['/sprites/aya/special.png'], 'a browser without webp never requests it');
  assert.deepEqual(imageSources('/sprites/aya/special.png', false), ['/sprites/aya/special.png'], 'dev keeps the single png');
  assert.deepEqual(imageSources('/icons/ult.svg', true), ['/icons/ult.svg'], 'a non-png url is unchanged');
  assert.equal(assetUrl('/sprites/aya/common.png', './'), './sprites/aya/common.png', 'a relative base keeps sheets inside the toy directory');
  assert.equal(assetUrl('/bgm/garupa-pico-instrumental.m4a', '/'), '/bgm/garupa-pico-instrumental.m4a', 'the dev server still requests from the site root');
  {
    // A relative url() inside a CSS custom property resolves against the built stylesheet (assets/), not the page.
    const files = process.getBuiltinModule('fs').readdirSync('src', { recursive: true }).map(f => 'src/' + f.replace(/\\/g, '/')).filter(f => f.endsWith('.ts'));
    for (const f of files) {
      const t = readFileSync(f, 'utf8');
      assert.ok(!/setProperty\(\s*'--[\w-]+'\s*,\s*`url\(/.test(t) && !/--[\w-]+:\s*url\(/.test(t), f + ': a custom-property url() goes through cssUrl (absolute), never a relative path');
    }
  }
  const headers = readFileSync('public/_headers', 'utf8');
  const blocks: [string, [string, string][]][] = [];
  let cur: [string, [string, string][]] | null = null;
  for (const line of headers.split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    if (t.startsWith('/')) { cur = [t, []]; blocks.push(cur); continue; }
    const m = /^([A-Za-z0-9-]+):\s*(.+)$/.exec(t);
    if (!m || !cur) throw Error('FAIL: public/_headers has a line the cache check cannot read');
    cur[1].push([m[1], m[2]]);
  }
  const rules: [string, string][] = blocks.map(([path, hs]) => {
    const cc = hs.find(([k]) => k === 'Cache-Control')?.[1];
    if (!cc) throw Error(`FAIL: public/_headers path ${path} without Cache-Control`);
    return [path, cc];
  });
  const rule = (path: string) => rules.find(r => r[0] === path)?.[1];
  assert.equal(rule('/bgm/*'), 'public, max-age=2592000', 'bgm is cached for 30 days');
  assert.equal(rule('/sfx/*'), 'public, max-age=2592000', 'sfx is cached for 30 days');
  assert.equal(rule('/'), 'public, max-age=0, stale-while-revalidate=604800', 'the document can paint from cache while it revalidates');
  assert.equal(rule('/index.html'), 'public, max-age=0, stale-while-revalidate=604800', 'index.html uses the same document cache');
  const edge = JSON.parse(readFileSync('edgeone.json', 'utf8')) as { nodeVersion?: string; headers?: { source: string; headers: { key: string; value: string }[] }[] };
  assert.equal(edge.nodeVersion, '22.21.1', 'EdgeOne builds on preinstalled Node 22.21');
  assert.deepEqual(edge.headers?.map(h => [h.source, h.headers.map(x => [x.key, x.value])]), blocks, 'edgeone.json carries the same header rules as public/_headers');
  assert.equal(rule('/sw.js'), 'public, max-age=0, must-revalidate', 'the cache worker is always asked fresh, so a deploy reaches return visits');
  assert.equal(rule('/asset-manifest.json'), 'public, max-age=0, must-revalidate', 'the manifest the worker sweeps by is always fresh');
  {
    // 后台资源下载（src/assets/prefetch.ts）
    const { netPolicy, orderFiles, tierOf, manifestPath } = await import('../src/assets/prefetch.ts');
    const n = { slow: false, touch: true, lowBattery: false, roomy: true };
    assert.deepEqual(netPolicy('smart', n).tiers, ['core'], 'smart: a phone that cannot tell its network (iPhone) takes small files and guesses only');
    assert.deepEqual(netPolicy('smart', { ...n, touch: false }).tiers, ['core', 'roster', 'heavy'], 'smart: a desktop with no network type downloads everything');
    assert.deepEqual(netPolicy('smart', { ...n, type: 'wifi' }).tiers, ['core', 'roster', 'heavy'], 'smart: known Wi-Fi downloads everything');
    assert.deepEqual(netPolicy('smart', { ...n, touch: false, type: 'cellular' }).tiers, ['core'], 'smart: cellular takes small files only');
    assert.deepEqual(netPolicy('smart', { ...n, type: 'wifi', saveData: true }), { tiers: [], predict: true }, 'smart: save-data keeps guesses only');
    assert.deepEqual(netPolicy('smart', { ...n, type: 'wifi', lowBattery: true }).tiers, [], 'smart: low battery keeps guesses only');
    assert.deepEqual(netPolicy('all', n).tiers, ['core', 'roster', 'heavy'], 'all: every tier regardless of network');
    assert.deepEqual(netPolicy('off', { ...n, type: 'wifi' }), { tiers: [], predict: false }, 'off: nothing automatic');
    assert.deepEqual(netPolicy('smart', { ...n, type: 'wifi', roomy: false }).tiers, ['core'], 'low storage: small files only');
    assert.equal(tierOf('stages/ring-thumb.webp'), 'core', 'stage previews are small files');
    assert.equal(tierOf('sprites/aya/common.webp'), 'roster', 'sheets are the roster tier');
    assert.equal(tierOf('bgm/x.m4a'), 'heavy', 'music is the heavy tier');
    const order = orderFiles([['bgm/a.m4a', 3e6, ''], ['sprites/b/king.webp', 9e4, ''], ['sprites/b/common.webp', 2e5, ''], ['sprites/a/special.webp', 2e5, ''], ['avatars/a.png', 9e3, ''], ['portraits/a.webp?v=1', 1e5, '']], f => ['a', 'b'].indexOf(f))
      .map(f => f[0]);
    assert.deepEqual(order, ['avatars/a.png', 'sprites/a/special.webp', 'sprites/b/common.webp', 'sprites/b/king.webp', 'portraits/a.webp?v=1', 'bgm/a.m4a'], 'small files, then fighters in roster order (main sheets first), then portraits, music last');
    const ord = orderFiles([['sprites/anon/xmas/common.webp', 2e5, ''], ['sprites/b/common.webp', 2e5, ''], ['sprites/anon/common.webp', 2e5, '']], f => ['anon', 'b'].indexOf(f)).map(f => f[0]);
    assert.deepEqual(ord, ['sprites/anon/common.webp', 'sprites/b/common.webp', 'sprites/anon/xmas/common.webp'], 'skin sprite subdirectories queue after base roster sheets');
    assert.equal(manifestPath('/sprites/aya/common.png', true, true), 'sprites/aya/common.webp', 'a guess maps to the file production requests');
    assert.equal(manifestPath('/portraits/aya.webp?v=ab', true, true), 'portraits/aya.webp?v=ab', 'a portrait guess keeps its ?v= cache key');
    const ms = readFileSync('scripts/asset-manifest.ts', 'utf8');
    const sw = readFileSync('public/sw.js', 'utf8');
    // sw.js is not bundled or type-checked: a syntax error only shows as a silent failed registration.
    let swParses = true;
    try { new (process.getBuiltinModule('vm').Script)(sw, { filename: 'public/sw.js' }); } catch { swParses = false; }
    assert.ok(swParses, 'public/sw.js parses');
    const main = readFileSync('src/main.ts', 'utf8');
  }
  assert.equal(portraitSrc('/sprites/aya/common.png'), '/sprites/aya/idle.png', 'dev and production both ask for the idle cell, not the whole sheet');
  assert.equal(portraitSrc('/sprites/aya/idle.png'), '/sprites/aya/idle.png', 'an idle crop is already a portrait source');
  assert.equal(portraitSrc('/sprites/aya/special.png'), '/sprites/aya/special.png', 'only the common sheet has an idle crop');
  assert.equal(portraitSrc('/sprites/misaki/michelle.png'), '/sprites/misaki/michelle-idle.png', 'a second standing sheet still crops to its own idle cell');
  assert.equal(portraitSrc('/sprites/misaki/michelle-special.png'), '/sprites/misaki/michelle-special.png', 'a second special sheet is not an idle crop');
  assert.equal(stageThumbSrc('/stages/ring.png', true), '/stages/ring-thumb.png', 'stage cards ask for the small preview');
  assert.equal(stageThumbSrc('/stages/ring.png', false), '/stages/ring.png', 'dev stage cards use the full backdrop');
  const image = { src: '/stages/ring.png' };
  assert.equal(await withLoadTimeout(Promise.resolve(image), 0), image, 'a ready resource finishes before the timeout');
  const timedOut = await withLoadTimeout(new Promise(() => {}), 0).then(() => false, () => true);
  assert.ok(timedOut, 'a stalled resource stops holding the load');
  const packToy = readFileSync('scripts/pack-toy.py', 'utf8');
  assert.equal(liteSrc('/sprites/aya/common.png', true), '/sprites/aya/common-lite.webp', 'a sheet has a half-size lite copy');
  assert.equal(liteSrc('/sprites/aya/common.png', false), '/sprites/aya/common.png', 'dev has no lite copy');
  assert.equal(liteSrc('/stages/ring.png', true), '/stages/ring.png', 'stages use the thumb, not a lite copy');
  {
    // 30KB/s: two 60KB files that overlap for half their time are one 3s busy window.
    const slow = linkRate([{ transferSize: 60_000, responseStart: 0, responseEnd: 2000 }, { transferSize: 30_000, responseStart: 1000, responseEnd: 3000 }]);
    assert.ok(slow !== null && Math.abs(slow - 30_000) < 1, 'overlapping downloads share the link: 90KB over 3s is 30KB/s');
    assert.ok(slow! < SLOW_RATE, 'a few dozen KB/s is a slow link');
    assert.ok(linkRate([{ transferSize: 400_000, responseStart: 0, responseEnd: 200 }])! > SLOW_RATE, '2MB/s is a fast link');
    assert.equal(linkRate([{ transferSize: 0, responseStart: 0, responseEnd: 0 }, { transferSize: 10_000, responseStart: 0, responseEnd: 500 }]), null, 'cache hits and a few KB decide nothing');
    const aya = PLAYABLE.find(c => c.id === 'aya')!;
    const nonoka = PLAYABLE.find(c => c.id === 'nonoka')!;
    const stage = STAGES.find(s => s.image)!;
    const plan = liteFight([aya, nonoka], stage, () => false, true);
    assert.ok(plan.need.includes('/sprites/aya/common-lite.webp') && plan.need.includes('/sprites/aya/special-lite.webp'), 'a slow fight waits for the two lite main sheets');
    assert.ok(plan.need.includes(stageThumbSrc(stage.image!, true)), 'a slow fight waits for the stage preview, not the backdrop');
    assert.ok(plan.need.every(s => !s.endsWith('/common.png') && !s.endsWith('/special.png')), 'a slow fight does not wait for a full sheet');
    assert.ok(plan.rest.some(s => s.includes('/nonoka/') && s.endsWith('-lite.webp')) && plan.rest.every(s => !plan.need.includes(s)), 'form sheets follow during the fight');
    const warm = liteFight([aya], stage, s => s.includes('/aya/common'), true);
    assert.ok(!warm.need.some(s => s.includes('/aya/common')), 'a sheet already held in full needs no lite copy');
    const morpheus = ROSTER_BY_ID.get('morpheus')!;
    const props = liteFight([morpheus], stage, s => s.endsWith('/karlton.png'), true);
    assert.ok(props.rest.includes('/sprites/morpheus/ride-lite.webp'), 'the lite ride loads in the background');
    assert.ok(!props.rest.includes('/sprites/morpheus/karlton-lite.webp'), 'a cached prop skips its lite copy');
  }
  const phone = battleFrame(844, 390);
  assert.ok(phone.top < 0, 'a wide phone crops vertically instead of leaving side bars');
  assert.ok(Math.abs(phone.floorY / 390 - FLOOR / 540) < 1e-6, 'phone floor stays at the desktop ratio');
  assert.ok(Math.abs(phone.hud - (390 * 960) / (844 * 540)) < 1e-9, 'a short phone shrinks the top HUD to the desktop share');
  const widePhone = battleFrame(667, 375);
  assert.ok(Math.abs(widePhone.top) < 1, 'a 16:9 phone is barely cropped');
  assert.ok(Math.abs(widePhone.imageH - 375) < 1, 'a 16:9 phone already fills the height');
  assert.ok(widePhone.hud > 0.99 && widePhone.hud <= 1, 'a 16:9 phone keeps the desktop HUD size');
  // 比 16:9 高：画面完整、不拉伸，落在 HUD 正下方，剩下的高度是按键台。
  const tablet = battleFrame(1024, 768, 96);
  assert.ok(tablet.deck && !phone.deck, 'only a box taller than 16:9 becomes a deck');
  assert.ok(Math.abs(tablet.imageH - 576) < 1e-6, 'the tablet picture keeps 16:9 at full width');
  assert.equal(tablet.top, 96, 'the tablet picture starts right under the HUD band');
  assert.ok(768 - tablet.top - tablet.imageH > 90, 'the rest of the slack is a control deck under the picture');
  assert.equal(battleFrame(1440, 900, 140).top, 90, 'slack smaller than the HUD pins the picture to the bottom edge');
  assert.equal(battleFrame(1024, 768, NaN).top, 0, 'an unmeasured HUD cannot poison the picture offset');
  assert.equal(tablet.hud, 1, 'a tall tablet does not shrink the HUD');
  assert.equal(comboAnchor(128, 1), 205, 'desktop chrome already sits above the resting HIT line');
  const cropped = comboAnchor(212, 844 / 960);
  assert.ok(cropped > 205, 'a cropped phone sky pushes the HIT line down');
  assert.ok((cropped - 45) * (844 / 960) >= 212 - 1e-6, 'the HIT face ends below the HUD chrome');
  assert.equal(comboAnchor(10, 0), 205, 'an unmeasured canvas keeps the resting line');
  assert.equal(pictureHud(960), 1.2, 'a desktop-wide picture sits 1.2× above the base HUD');
  // 安全区 ∩ 视觉视口。刘海和地址栏各扣一次，已经落在安全区里的视觉视口不再扣。
  {
    const full = visibleBox(
      { innerWidth: 1194, innerHeight: 834, clientWidth: 1194, clientHeight: 834, visual: { width: 1194, height: 834, offsetTop: 0, offsetLeft: 0 } },
      { top: 24, right: 0, bottom: 21, left: 0 },
    );
    assert.equal(full.top, 24, 'a tablet status bar insets the arena from the top');
    assert.equal(full.height, 834 - 24 - 21, 'arena height loses both insets, so the keys are not pushed past the home indicator');
    assert.equal(full.width, 1194, 'a landscape tablet with no side inset keeps the full width');
    const notch = visibleBox(
      { innerWidth: 844, innerHeight: 390, clientWidth: 844, clientHeight: 390, visual: { width: 844, height: 390, offsetTop: 0, offsetLeft: 0 } },
      { top: 0, right: 47, bottom: 0, left: 47 },
    );
    assert.equal(notch.left, 47, 'a landscape phone notch insets the left');
    assert.equal(notch.width, 844 - 94, 'both side insets come off the width');
    const bar = visibleBox(
      { innerWidth: 844, innerHeight: 390, clientWidth: 844, clientHeight: 390, visual: { width: 844, height: 340, offsetTop: 0, offsetLeft: 0 } },
      { top: 0, right: 0, bottom: 0, left: 0 },
    );
    assert.equal(bar.height, 340, 'a shorter visual viewport wins over a tall layout viewport');
    const once = visibleBox(
      { innerWidth: 800, innerHeight: 800, clientWidth: 800, clientHeight: 800, visual: { width: 800, height: 760, offsetTop: 40, offsetLeft: 0 } },
      { top: 40, right: 0, bottom: 0, left: 0 },
    );
    assert.equal(once.top, 40, 'an inset the visual viewport already cleared is not applied twice');
    assert.equal(once.height, 760, 'the arena stays the visible height when the visual viewport starts below the notch');
    const zero = { top: 0, right: 0, bottom: 0, left: 0 };
    const measures = { innerWidth: 844, innerHeight: 390, clientWidth: 0, clientHeight: 0, visual: null };
    assert.equal(visibleBox(measures, zero).width, 844, 'a zero root width falls back to the inner viewport, not min(width, 0)');
    const stale = visibleBox({ ...measures, visual: { width: 600, height: 300, offsetLeft: 1000, offsetTop: -10 } }, zero);
    assert.deepEqual(stale, { left: 244, top: 0, width: 600, height: 300 }, 'stale rotation offsets stay within the new layout viewport');
    const invalid = visibleBox({ ...measures, visual: { width: NaN, height: Infinity, offsetLeft: NaN, offsetTop: Infinity } }, { top: NaN, right: Infinity, bottom: -30, left: 0 });
    assert.deepEqual(invalid, { left: 0, top: 0, width: 844, height: 390 }, 'invalid WebView measurements cannot poison CSS geometry');
    assert.deepEqual(clampStick(NaN, Infinity, 96, 844, 390), clampStick(12, 82, 96, 844, 390), 'bad saved centers use the thumb-zone defaults');
    let mediaCalls = 0;
    onMediaChange({ addEventListener: (_: string, fn: () => void) => fn() } as unknown as MediaQueryList, () => { mediaCalls++; });
    onMediaChange({ addListener: (fn: () => void) => fn() } as unknown as MediaQueryList, () => { mediaCalls++; });
    onMediaChange({} as MediaQueryList, () => { mediaCalls++; });
    assert.equal(mediaCalls, 2, 'modern, legacy and inert media-query objects cannot abort boot');
  }
  assert.equal(pictureHud(480), 0.6, 'a half-width portrait picture keeps that 1.2× on the smaller share');
  // The landscape keys are placed by CSS: attack in the bottom-right, three skills in a row to its left,
  // guard above the attack, the ultimate to the left of the skills once it is ready. Jump is still the stick edge.
  assert.deepEqual(Object.keys(TOUCH_LAYOUT), ['stick'], 'only the stick keeps a hand-placed spot; the keys are laid out');
  assert.ok(TOUCH_LAYOUT.stick.x < 20 && TOUCH_LAYOUT.stick.y > 70, 'the stick stays in the bottom-left thumb zone');
  // Roster card face: only 'face' switches; an absent, junk or future saved value falls back to the sprite.
  assert.equal(parseRosterThumb('face'), 'face', 'face is the avatar badge');
  for (const v of [undefined, null, '', 'sprite', 'avatar', 1, {}]) assert.equal(parseRosterThumb(v), 'sprite', `saved thumb ${JSON.stringify(v)} reads as the sprite`);
  {
    // CSS reads one per-card attribute; select.ts folds "avatar failed" into it so such a card keeps its sprite.
    const css = readFileSync('src/style.css', 'utf8');
    const ts = readFileSync('src/ui/select.ts', 'utf8');
    assert.ok(css.includes('.character[data-view="face"] canvas') && !css.includes('data-show'), 'card faces switch on data-view only');
    assert.ok(/want === 'face' && b\.dataset\.face !== 'none'/.test(ts), 'a card whose avatar failed resolves to the sprite view');
    const shutter = css.slice(css.indexOf('@keyframes face-shutter ')).split('/*')[0];
    assert.ok(shutter.includes('transform: scale(') && !/\bscale\s*:/.test(shutter), 'avatar shutter must not compete with the hover scale transition on touch');
    assert.ok(/\.character\.picked \{[^}]*transition-property:\s*border-color, box-shadow, background-color;/.test(css), 'card pop owns transform without a competing hover/press transition');
    for (const name of ['card-sheen', 'card-sweep']) {
      const frames = css.slice(css.indexOf(`@keyframes ${name} `)).split('@keyframes ')[1];
      assert.ok(frames && !/\b(background-position|filter|box-shadow)\s*:/.test(frames), 'pick sheen animates only opacity and transforms');
    }
  }
  const html = readFileSync('index.html', 'utf8');
  // Settings dialog shows control names and option names only. Extra sentences fail this lock.
  {
    const start = html.indexOf('<dialog id="settings-dialog">');
    const end = html.indexOf('</dialog>', start);
    assert.ok(start >= 0 && end > start, 'settings dialog exists');
    const dialogHtml = html.slice(start, end);
    const text = (h: string) => h.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    const onlinePane = dialogHtml.match(/<section class="set-pane"[^>]*id="set-pane-online"[\s\S]*?<\/section>/)?.[0] ?? '';
    assert.equal(text(onlinePane), '联机代号 修改代号', 'online codename setting row has control name and button only');
    const visible = text(dialogHtml.replace(onlinePane, ''));
    assert.equal(visible, '设置 × 通用 操控 训练场 音频 联机 外观 主题 大厅模式 自动 开 关 战斗镜头 跟随 固定全景 名册 名册显示 直接排开 按乐队分组 名册卡面 全身 头像 印章色条 显示隐藏角色 对战 必杀演出 报幕 特写 存档 导入存档 导出存档 资源 资源下载 键位方案 基础 进阶 空白处手势 自定义布局 恢复默认 编辑布局 技能 无技能冷却 无限大招 木桩 一直格挡 连段后回满血 音量 音乐 音效 播放 开打换曲 ? 只在随机播放时生效，其他时候不能改。', 'settings dialog keeps control names and option names, plus the fight-shuffle tip (the online pane exempted)');
    // 二值项是开关，两三个选项是分段按钮，页签切页：设置弹窗里不再有下拉。
    assert.ok(!dialogHtml.includes('pick-btn') && (dialogHtml.match(/role="switch"/g) ?? []).length === 10, 'settings on/off rows are switches, not dropdowns');
    assert.ok(['暗色', '亮色', '跟随系统'].every(n => dialogHtml.includes(`aria-label="${n}"`)), 'theme icons keep their names for screen readers');
    assert.ok((dialogHtml.match(/role="tabpanel"/g) ?? []).length === 5 && dialogHtml.includes('role="tablist"'), 'settings split into five tabs');
    const css = readFileSync('src/style.css', 'utf8');
    assert.ok(css.includes('width: min(760px, calc(100% - 2rem))'), 'settings dialog width is reserved, not content-sized');
    assert.ok(css.includes('#start > span') && !/\.start span \{ display: inline-grid/.test(css), 'the start arrow badge does not restyle the rematch label');
    assert.ok(css.includes('minmax(0, 1fr) min(16em, 46%)'), 'settings controls share one column so their lengths stay aligned');
    assert.ok(/\.set-pane \{[^}]*grid-area: 1 \/ 1/.test(css), 'settings tabs stack in one grid cell so switching tabs never changes the dialog height');
    assert.ok(css.includes('popover') || html.includes('popover'), 'settings menus are popovers so opening one does not grow the dialog');
    assert.ok(css.includes('inset: unset'), 'popover menus drop the browser centering that flashes mid-screen');
    assert.ok(!css.includes('100vw'), 'dialog width must not use 100vw; it includes the scrollbar and shifts the page');
    assert.ok(css.includes('color-scheme: dark'), ':root declares dark color-scheme so native controls and scrollbars never fall back to light OS white+grey');
    assert.ok(css.includes('*::-webkit-scrollbar {') && css.includes('*::-webkit-scrollbar-thumb { background: var(--line)'), 'global scrollbar uses site tokens (--line / --muted) by default for all scrollable containers');
    assert.ok(!/[^\s*(]::-webkit-scrollbar/.test(css), 'scrollbar styling lives only on the global * selector; panels do not invent separate scrollbar skins');
    // 亮色主题由暗色 token 推导（src/theme/palette.ts），这里锁住「亮色能自动涌现」的前提和结果。
    {
      assert.deepEqual(auditCss(css), [], 'style.css keeps theme-dependent colors in :root tokens, and accent text/borders use -ink');
      const tokens = readTokens(css);
      assert.ok(tokens.some(t => t.name === PAPER), `${PAPER} is the paper surface the light theme folds around`);
      const { light } = deriveScheme(tokens);
      const dark = Object.fromEntries(tokens.map(t => [t.name, t.value]));
      const textOn = (scheme: Record<string, string>) => {
        const grounds = tokens.filter(t => t.role === 'surface' && !t.name.startsWith('--line')).map(t => parseColor(scheme[t.name])!);
        const inks = [...tokens.filter(t => t.role === 'ink').map(t => t.name), ...tokens.filter(t => t.role === 'accent').map(t => t.name + '-ink')];
        for (const ink of inks) {
          const fg = parseColor(scheme[ink] ?? scheme[ink.replace(/-ink$/, '')])!;
          for (const g of grounds) assert.ok(contrast(fg, g) >= MIN_CONTRAST - 0.01, `${ink} stays readable on every surface (${contrast(fg, g).toFixed(2)})`);
        }
      };
      textOn(light);
      for (const t of tokens.filter(t => t.role === 'ink' && t.name !== '--muted')) {
        // 暗色是手配的，只验正文这一档；--muted 在暗色里本就是低对比的说明字。
        assert.ok(contrast(parseColor(dark[t.name])!, parseColor(dark['--panel'])!) >= MIN_CONTRAST, `${t.name} reads on the dark panel`);
      }
      const gen = themeCss(css);
      assert.ok(gen.includes(':root[data-theme="light"] {') && gen.includes(`:root[data-theme="light"] ${DARK_ISLAND} {`), 'generated CSS has the light block and the dark art-island block');
      const winterLight = gen.split(':root[data-theme="light"][data-skin="winter"] {')[1]?.split('}')[0] ?? '';
      assert.ok(winterLight.includes('color-scheme: dark') && winterLight.includes(`--bg: ${dark['--bg']};`) && winterLight.includes(`--panel: ${dark['--panel']};`), 'a darkOnly skin puts every dark token back under the light theme');
      for (const id of ['select-stage', 'arena', 'buff-picker']) {
        assert.ok(new RegExp(`id="${id}"[^>]*data-scheme="dark"`).test(html), `#${id} draws over game art, so it stays dark in the light theme`);
      }
      assert.ok(readFileSync('vite.config.ts', 'utf8').includes('themeLight()'), 'vite appends the derived light theme to style.css');
      const head = html.slice(0, html.indexOf('<link rel="stylesheet"'));
      assert.ok(head.includes("localStorage.getItem('mf-theme')"), 'the saved theme is applied in <head>, before the stylesheet paints');
      assert.ok(readFileSync('src/ui/theme.ts', 'utf8').includes("THEME_KEY = 'mf-theme'"), 'head script and theme.ts read the same key');
    }
    assert.deepEqual(
      placePick({ right: 200, top: 40, bottom: 70 }, { width: 80, height: 60 }, { width: 400, height: 300 }),
      { top: 74, left: 120 },
      'a menu sits under the trigger, right edges aligned',
    );
    assert.deepEqual(
      placePick({ right: 200, top: 200, bottom: 240 }, { width: 80, height: 80 }, { width: 400, height: 300 }),
      { top: 116, left: 120 },
      'a menu flips above when it would leave the viewport',
    );
    assert.equal(
      placePick({ right: 30, top: 10, bottom: 40 }, { width: 100, height: 20 }, { width: 200, height: 200 }).left,
      8,
      'a menu that would hang off the left is pinned to the edge',
    );
    assert.deepEqual(
      placePick({ right: 500, top: 20, bottom: 60 }, { width: 100, height: 60 }, { left: 100, top: 200, width: 200, height: 100 }),
      { top: 208, left: 192 },
      'zoomed or keyboard-shifted visual viewports clamp menus inside the visible offset rectangle',
    );
  }
  for (const gone of ['data-pad="jump"']) {
    assert.ok(!html.includes(gone), gone + ' is gone: jumping is the stick edge');
  }
  assert.ok(html.includes('data-guard'), 'the guard button blocks on press instead of dodging');
  for (const kept of ['data-pad="atk"', 'data-pad="guard"', 'data-pad="s1"', 'data-pad="s2"', 'data-pad="s3"', 'data-pad="ult"']) {
    assert.ok(html.includes(kept), kept + ' is still on the pad');
  }
  // Device adaptation contract: capability is ruled by ui/device.ts
  // with a hardware fallback, CSS owns layout only, viewport units carry old-browser fallbacks, and
  // wide mode never strips the movement controls from a touch device. A real phone was dropped into
  // the desktop UI by the pointer media query alone; these locks keep every signal alive.
  const readdirSync = process.getBuiltinModule('fs').readdirSync;
  const tsFiles = readdirSync('src', { recursive: true })
    .map(f => String(f).replaceAll('\\', '/'))
    .filter(f => f.endsWith('.ts'));
  for (const f of tsFiles) {
    const src = readFileSync('src/' + f, 'utf8');
    if (f !== 'ui/overlays.ts') assert.ok(!src.includes(':popover-open') && !/\.(?:hide|show)Popover\(/.test(src), 'popover calls and selectors go through the feature fallback (src/' + f + ')');
    for (const cap of ['(pointer:', '(hover:', 'any-pointer']) {
      if (f !== 'ui/device.ts' && src.includes(cap)) {
        throw Error(`FAIL: capability media query ${cap} must live only in src/ui/device.ts (src/${f})`);
      }
    }
  }
  const deviceTs = readFileSync('src/ui/device.ts', 'utf8');
  assert.ok(deviceTs.includes('(pointer:') && deviceTs.includes('maxTouchPoints'), 'the touch ruling keeps both the media query and the hardware fallback');
  assert.ok(deviceTs.includes('any-hover') && deviceTs.includes('any-pointer'), 'a phone with no hover pointer still counts as touch when the primary pointer lies');
  const cssText = readFileSync('src/style.css', 'utf8');
  assert.ok(!/html:has\(body\.touch\),\s*body\.touch/.test(cssText), 'unknown :has cannot discard body touch-action and selection protection');
  let inComment = false;
  for (const raw of cssText.split('\n')) {
    let line = raw;
    if (inComment) {
      if (!line.includes('*/')) continue;
      inComment = false;
      line = line.slice(line.indexOf('*/') + 2);
    }
    line = line.replace(/\/\*.*?\*\//g, '').trim();
    if (line.startsWith('/*')) { inComment = true; continue; }
    assert.ok(!line.includes('(pointer:') && !line.includes('(hover:'), 'css owns layout only; capability queries go through body classes');
    if (line.includes('100dvh')) assert.ok(line.includes('100vh'), 'dvh needs a same-line vh fallback: ' + raw.trim());
    if (line.includes('cqw') && !line.startsWith('@supports')) assert.ok(line.includes('vmin') || /(\d|\.)vw\b/.test(line), 'cqw needs a same-line vmin/vw fallback: ' + raw.trim());
    // A bare `width: 20cqw` is a valid 0px when the container size is 0, and it replaces the vmin line.
    if (line.includes('cqw') && !line.startsWith('@supports') && /(?:^|[^\w-])(?:width|height|max-width|max-height|--ring)\s*:/.test(line)) {
      assert.ok(line.includes('max('), 'cqw size must be max() with the fallback so a 0 query size cannot collapse it: ' + raw.trim());
    }
  }
  assert.ok(!cssText.includes('body.wide .touchpad .tp-stick') && cssText.includes('body.wide.keys .touchpad .tp-stick'), 'wide mode strips the stick only for a positive keyboard ruling (body.keys)');
  assert.ok(!cssText.includes('body.wide:not(.touch) .touchpad .tp-stick'), 'missing body.touch must not be what hides the stick');
  assert.ok(cssText.includes('.touchpad.in-tower { display: block; }'), 'landscape controls show from .in-tower, not only the orientation media query');
  const layoutSrc = readFileSync('src/ui/touchLayout.ts', 'utf8');
  assert.ok(!cssText.includes('arena-bleed') && !cssText.includes('filter: blur(7px)'), 'taller-than-16:9 fights show the whole picture with bands, not a blurred copy');
  assert.ok(cssText.includes('body.stage-deck.in-battle .arena {') && layoutSrc.includes("setClass('stage-deck', frame.deck)"), 'a tablet landscape fight uses the HUD band and control deck');
  assert.ok(layoutSrc.includes("setStyle(arena, 'bottom', 'auto')"), 'the pinned arena height clears bottom so the keys cannot sit past the home bar');
  assert.ok(/body\.pad-split \.touchpad \{[^}]*--u: min\(5px, 1vmin\)/.test(cssText), 'portrait pad keys are capped so tablets do not get giant buttons');
  assert.ok(cssText.includes('@container (max-width: 1100px)') && cssText.includes('.brand-kicker { display: none; }'), 'the decorative kicker hides before it covers the header buttons');
  assert.ok(cssText.includes('--face: 64px'), 'phone portraits shrink below the desktop 96');
  assert.ok(/body\.touch\.stage-fill\.in-battle \.arena \{[^}]*\btop:/.test(cssText), 'fullscreen arena keeps longhand offsets so a missing inset shorthand cannot collapse it');
  assert.ok(/\.hud \{[^}]*\btop:/.test(cssText), 'the HUD keeps longhand offsets so a missing inset shorthand cannot drop it below the picture');
  assert.ok(/\.end-overlay \{[^}]*\btop:/.test(cssText), 'the result card keeps longhand offsets so a missing inset shorthand cannot drop it below the picture');
  assert.ok(cssText.includes('body.touch.turned.in-battle') && cssText.includes('rotate(90deg)'), 'portrait phones turn the battle instead of waiting for the app to rotate');
  assert.ok(html.includes('class="arena-view"'), 'portrait splits the picture off the pad');
  assert.ok(!html.includes('rotate-hint'), 'portrait plays on the split pad instead of a turn-the-phone cover');
  assert.ok(cssText.includes('body.pad-split .touchpad') && cssText.includes('body.pad-split .tp-actions .atk'), 'a portrait fight puts a fan pad under the arena');
  // 跟随镜头：4:3 平板上双方贴两边墙也都要在画面里；站在中间时画面铺满（z = 1）。
  {
    const vw = 1024, vh = 768, k = vh / 540;
    const near = cameraTarget([400, 560], vw, vh);
    assert.equal(near.z, 1, 'a 4:3 tablet fills the screen while the fighters are close');
    const far = cameraTarget([44, 916], vw, vh);
    const half = vw / (k * far.z) / 2;
    assert.ok(far.z < 1 && far.cx - half <= 44 && far.cx + half >= 916, 'fighters at opposite walls both stay in the picture');
    assert.ok(CAM_MIN_RATIO > 1 && CAM_MIN_RATIO < 4 / 3, 'square screens keep the deck layout, 4:3 tablets get the camera');
  }
  assert.ok(cssText.includes('body.pad-adv .touchpad.in-tower .tp-actions .evade { display: grid; position: absolute; }'), 'the advanced heavy and back-step keys show up on the landscape pad');
  assert.ok(cssText.includes('.pause-menu .icon-btn .btn-label { display: inline; }'), 'a phone pause menu keeps the words next to the icons');
  // Stage rows follow the stage's own width. A short landscape phone is wide enough for one row;
  // tying the 2x2 to max-height put every phone landscape into two rows.
  const atRuleBody = (css: string, needle: string): string => {
    const start = css.indexOf(needle);
    if (start < 0) throw Error('FAIL: missing ' + needle);
    const open = css.indexOf('{', start);
    let depth = 0;
    for (let i = open; i < css.length; i++) {
      if (css[i] === '{') depth++;
      else if (css[i] === '}') {
        depth--;
        if (depth === 0) return css.slice(open, i + 1);
      }
    }
    throw Error('FAIL: unclosed ' + needle);
  };
  // Custom properties accept unknown units; a second --ring declaration is not a fallback.
  // Test a real length in @supports so old WebViews never substitute an invalid ring size.
  const ringUnits = atRuleBody(cssText, '@supports (width: 1cqw)');
  const oldEngineCss = cssText.replace(ringUnits, '');
  assert.ok(!/--[\w-]+\s*:[^;{}]*cqw\b/.test(oldEngineCss.replace(/\/\*[\s\S]*?\*\//g, '')), 'container units in custom properties need a real-property support gate');
  for (const selector of ['.touchpad']) {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const base = oldEngineCss.match(new RegExp('(?:^|\\n)' + escaped + ' \\{([^}]*)\\}'))?.[1] ?? '';
    assert.ok(/--ring:\s*clamp\([^;]*vmin/.test(base), selector + ' keeps a viewport-based ring without container-unit support');
    assert.ok(ringUnits.includes(selector + ' { --ring:'), selector + ' upgrades the ring only after checking length support');
  }
  let oldColors = cssText;
  for (const guard of ['@supports (color: color-mix(in srgb, white, black))', '@supports (color: color-mix(in oklab, white, black))', '@supports (color: oklch(from red l c h))']) {
    while (oldColors.includes(guard)) {
      const start = oldColors.indexOf(guard);
      const open = oldColors.indexOf('{', start);
      const block = atRuleBody(oldColors, guard);
      oldColors = oldColors.slice(0, start) + oldColors.slice(open + block.length);
    }
  }
  assert.ok(!/(?:color-mix|oklch)\(/.test(oldColors.replace(/\/\*[\s\S]*?\*\//g, '')), 'modern color functions are gated before var() can invalidate a fallback fill');
  assert.ok(oldColors.includes('.energy span { background: var(--cyan); }') && oldColors.includes('.energy.full span { background: var(--cyan); }'), 'both charging and full energy bars keep their cyan fill on old engines');
  assert.ok(!/\.touchpad button \{[^}]*transition:[^;]*transform/.test(cssText), 'placement transforms never interpolate across pad layouts');
  const stageRows = atRuleBody(cssText, '@container stage (max-width: 36rem)');
  assert.ok(html.includes('class="stage-frame"') && cssText.includes('container-name: stage'), 'the stage container wraps the select stage');
  assert.ok(stageRows.includes('grid-area: 2 / 1'), 'a narrow stage uses the 2x2 team layout');
  assert.equal((cssText.match(/grid-area: 2 \/ 1/g) ?? []).length, 2, 'the 2x2 team placement has one container rule and one old-engine fallback');
  assert.ok(cssText.includes('@supports not (container-type: inline-size)') && cssText.includes('@media (max-width: 620px)'), 'a browser without container queries keeps the narrow team layout');
  const shortLandscape = atRuleBody(cssText, '@media (orientation: landscape) and (max-height: 500px)');
  assert.ok(!shortLandscape.includes('grid-area'), 'short landscape does not choose stage rows');
  assert.ok(!shortLandscape.includes('/ 2)'), 'short landscape does not halve portrait height');
  assert.ok(stageRows.includes('(100dvh - 220px) / 2'), 'two-row portraits shrink only inside the narrow stage');
  // Visual alignment locks: .fighter-preview strictly uses 3 named grid tracks ("chip" / "art" / "name")
  // on both desktop and mobile so left/right slots share horizontal baselines and online overlays stack inside "art".
  assert.ok(cssText.includes('grid-template-areas: "chip" "art" "name"'), 'desktop fighter-preview locks 3-track grid-template-areas');
  assert.ok(cssText.includes('grid-template-areas: "art" "name" "chip"'), 'mobile fighter-preview locks 3-track grid-template-areas');
  assert.ok(cssText.includes('.select-stage.net .fighter-preview { grid-template-areas: "chip" "art" "name"; }'), 'mobile online fighter-preview keeps tag and codename above the character');
  assert.ok(/\.slot-head\s*\{[^}]*grid-area:\s*chip/.test(cssText), '.slot-head is pinned to grid-area: chip');
  assert.ok(/\.fighter-preview canvas\s*\{[^}]*grid-area:\s*art/.test(cssText), '.fighter-preview canvas is pinned to grid-area: art');
  assert.ok(/\.fighter-preview h1\s*\{[^}]*grid-area:\s*name/.test(cssText), '.fighter-preview h1 is pinned to grid-area: name');
  assert.ok(/\.net-mystery-badge\s*\{[^}]*grid-area:\s*art/.test(cssText), '.net-mystery-badge stacks in grid-area: art');
  assert.ok(/\.net-slot-card\s*\{[^}]*grid-area:\s*art/.test(cssText), '.net-slot-card stacks in grid-area: art');
  assert.ok(/\.net-slot-card\s*\{[^}]*background:\s*transparent/.test(cssText) && /\.net-slot-card\s*\{[^}]*border:\s*0/.test(cssText), '.net-slot-card is frameless over the silhouette');
  assert.ok(/<span id="net-status" hidden><\/span>/.test(html), '#net-status is hidden so #preview-right has strictly one visible name line matching #preview-left');
  assert.ok(!/class="[^"]*action-foot[^"]*"[^>]*id="net-actions"/.test(html), '#net-actions does not use .action-foot (display: contents) which would swap action-bar columns');
  assert.ok(/\.net-actions-foot\s*\{[^}]*grid-column:\s*2\s*\/\s*-1/.test(cssText), '.net-actions-foot spans columns 2..-1 to stay on the right of .action-mode');
  assert.equal(ultIcon('sakiko'), '/icons/ult-sakiko.png', 'a drawn ultimate keeps its own icon');
  assert.equal(ultIcon('soyo'), DEFAULT_ULT_ICON, 'an ultimate without art uses the shared mark');
  for (const c of GAME_ROSTER) {
    try { readFileSync('public' + ultIcon(c.id), 'utf8'); }
    catch { throw Error('FAIL: ' + ultIcon(c.id) + ' is missing for ' + c.id); }
  }
  // Jump fires only at the strict outer edge, only with a mostly upward push, and only once until the stick returns.
  const up = (out: number) => ({ out, up: true });
  const side = (out: number) => ({ out, up: false });
  assert.ok(!isTouchJump(up(.6), false), 'a shallow up-push stays a walk');
  assert.ok(!isTouchJump(up(.71), false), 'just inside the outer edge still stays a walk');
  assert.ok(isTouchJump(up(.8), false), 'the strict outer edge jumps');
  assert.ok(!isTouchJump(side(.9), false), 'a sideways drag past the edge never jumps');
  assert.ok(isTouchJump(up(.8), true), 'holding at the edge does not cancel the jump');
  assert.ok(isTouchJump(up(.65), true), 'still out of the re-arm zone, the jump holds');
  assert.ok(!isTouchJump(up(.4), true), 'back inside the ring the jump re-arms');
  assert.equal(swipeGuardWanted(true), true, 'a phone keeps the container back swipe off');
  assert.equal(swipeGuardWanted(false), false, 'a desktop visit does not trap back');
  assert.equal(swipeGuardPop(true, false), 'rearm', 'a back swipe on a phone stays on this page');
  assert.equal(swipeGuardPop(false, true), 'skip', 'leaving touch drops the extra history entry');
  assert.equal(swipeGuardPop(true, true), 'rearm', 'touch returning before that pop lands still stays');
  assert.equal(swipeGuardPop(false, false), 'idle', 'a desktop pop is not ours');
  assert.equal(swipeEdgeHit(0, 400), true, 'the left screen edge is the back swipe');
  assert.equal(swipeEdgeHit(24, 400), true, 'the back-swipe slop is inside the strip');
  assert.equal(swipeEdgeHit(25, 400), false, 'the stick past the strip is not a browser gesture');
  assert.equal(swipeEdgeHit(376, 400), true, 'the right screen edge is the forward swipe');
  assert.equal(swipeEdgeHit(10, 40), false, 'a viewport with no interior is not all edge');
  assert.equal(swipeEdgeBlock(0, 400, false), true, 'a blank or stick touch at the edge is refused');
  assert.equal(swipeEdgeBlock(0, 400, true), false, 'a button at the edge keeps its click');
  assert.equal(swipeEdgeSlide(12, 2), true, 'a sideways edge stroke is the swipe');
  assert.equal(swipeEdgeSlide(4, 0), false, 'a tap jitter is not a swipe');
  assert.equal(swipeEdgeSlide(10, 30), false, 'a vertical stroke at the edge still scrolls');
  assert.equal(toyScriptWanted('www.bilibili.com', true, false), true, 'the toy host loads its bridge script');
  assert.equal(toyScriptWanted('moefighters.com', true, false), false, 'a normal phone does not load the toy script');
  assert.equal(toyScriptWanted('www.bilibili.com', true, true), false, 'an existing bridge is called, not re-fetched');
  assert.equal(toyScriptWanted('notbilibili.com', true, false), false, 'a lookalike host does not load the toy script');
  // A thumb at the rim leaves the stick box, and some phones never deliver pointerup. The lift still has to drop it.
  assert.equal(matchStickTouch(10, 10, { id: 3, x: 12, y: 11, t: 100 }, 130), 3, 'the touch that starts with the stick pairs by contact');
  assert.equal(matchStickTouch(10, 10, { id: 3, x: 12, y: 11, t: 100 }, 150), null, 'a leftover touch does not claim the next press');
  assert.equal(matchStickTouch(10, 10, { id: 3, x: 80, y: 10, t: 100 }, 110), null, 'a different finger does not claim the stick');
  assert.equal(touchRelease(3, [3], 1), 'stick', 'lifting the stick finger leaves another finger alone');
  assert.equal(touchRelease(3, [9], 0), 'all', 'the last finger up releases a stick whose pointerup never arrived');
  assert.equal(touchRelease(null, [1], 0), 'all', 'an unpaired stick still drops when the screen is clear');
  assert.equal(touchRelease(3, [9], 2), 'none', 'another finger lifting does not drop the stick');
  assert.equal(stickFingerGone(3, [3, 8]), false, 'a second finger does not retire the stick');
  assert.equal(stickFingerGone(3, [8]), true, 'a touch list without the stick finger means it already lifted');
  assert.equal(stickFingerGone(null, [8]), false, 'an unpaired stick is not cleared from a partial list');
  assert.equal(stickFingerGone(3, []), false, 'an empty touch list is not proof the finger lifted');
  const inputTs = readFileSync('src/game/input.ts', 'utf8');
  assert.ok(inputTs.includes("window.addEventListener('pointerup'") && inputTs.includes("window.addEventListener('pointercancel'"), 'a lift outside the stick still reaches the page');
  assert.ok(inputTs.includes("window.addEventListener('touchend'") && inputTs.includes("window.addEventListener('touchcancel'"), 'a touch the pointer stream dropped still releases the stick');
  assert.ok(inputTs.includes("window.addEventListener('blur'") && inputTs.includes('visibilitychange'), 'leaving the page cannot leave the stick latched');
  assert.ok(/\.tp-ring \{[^}]*pointer-events:\s*none/.test(cssText), 'the ring must not be the hit target');
  assert.ok(/\.tp-knob-move \{[^}]*pointer-events:\s*none/.test(cssText), 'knob travel must not move the hit target');
  assert.ok(/\.tp-knob \{[^}]*pointer-events:\s*none/.test(cssText), 'the knob face must not be the hit target');
  assert.equal(acceptBlank(false, false), true, 'landscape blanks stay on the fight picture');
  assert.equal(acceptBlank(true, false), false, 'a portrait fight picture does not dodge');
  assert.equal(acceptBlank(true, true), true, 'portrait blanks land on the pad');
  // Band starts just below the attack top, so a ~390px phone exempts about the bottom fifth.
  const phoneBand = thumbBandTop(297, 87);
  assert.ok(phoneBand > 297 && phoneBand - 297 < 87 * .15, 'the band starts just below the attack top');
  assert.ok((390 - phoneBand) / 390 < .28, 'a phone no longer exempts the bottom half');
  const turnedRight = turnedStickDelta(0, 10);
  assert.equal(turnedRight.dx, 10);
  assert.equal(turnedRight.dy, 0);
  const turnedUp = turnedStickDelta(10, 0);
  assert.equal(turnedUp.dx, 0);
  assert.equal(turnedUp.dy, -10);
}

// BGM contract: pure Web Audio only. iOS ignores a media element's volume property (the slider
// goes dead, the default attenuation is lost) and adopts a playing element as a Now Playing
// session — the Dynamic Island keeps it audible in the background past the page's suspend hooks.
{
  const bgm = readFileSync('src/audio/bgm.ts', 'utf8');
  assert.ok(!/\bnew Audio\b|createMediaElementSource/.test(bgm), 'BGM stays on Web Audio buffers: no media element, no element source node');
  assert.equal(cycleMusicOrder('seq'), 'shuffle');
  assert.equal(cycleMusicOrder('shuffle'), 'one');
  assert.equal(cycleMusicOrder('one'), 'seq');
  assert.equal(stepTrack(0, -1, 6), 5, 'previous wraps to the last track');
  assert.equal(stepTrack(5, 1, 6), 0, 'next wraps to the first track');
  assert.equal(nextTrack('one', 2, 6, () => 0), 2, 'single-repeat stays on the current track');
  assert.equal(nextTrack('seq', 5, 6, () => 0), 0, 'sequential play wraps at the end');
  assert.equal(nextTrack('shuffle', 2, 6, () => 4), 4, 'shuffle uses the picked track');
  assert.equal(nextTrack('shuffle', 2, 6, () => 2), 3, 'shuffle does not replay the track that just ended');
  assert.equal(nextTrack('seq', 0, 1, () => 0), 0, 'a single-track list has nowhere to go');
  assert.equal(shouldShuffleOnFight('shuffle', true), true, 'a random fight can change tracks');
  assert.equal(shouldShuffleOnFight('shuffle', false), false, 'the switch stays off when the player turned it off');
  assert.equal(shouldShuffleOnFight('seq', true), false, 'sequential play does not change tracks on fight start');
  assert.equal(shouldShuffleOnFight('one', true), false, 'single repeat does not change tracks on fight start');
  assert.equal(shuffleStartIndex(6, () => 4), 4, 'a shuffle visit can open on a later track');
  assert.equal(shuffleStartIndex(6, () => 99), 0, 'an out-of-range roll falls back to the first track');
  assert.equal(shuffleStartIndex(1, () => 0), 0, 'one track has nothing to roll');
  const idle = { held: false, busy: false, slow: false, haveBuffer: true };
  assert.equal(shouldWarmNext({ ...idle, order: 'seq' }), true, 'sequential play warms the next track once this one is audible');
  assert.equal(shouldWarmNext({ ...idle, order: 'shuffle' }), true, 'shuffle warms one later track once this one is audible');
  assert.equal(shouldWarmNext({ ...idle, order: 'one' }), false, 'single repeat does not download another file');
  assert.equal(shouldWarmNext({ ...idle, order: 'seq', held: true }), false, 'a sheet download holds the music lookahead');
  assert.equal(shouldWarmNext({ ...idle, order: 'seq', busy: true }), false, 'an in-flight image holds the music lookahead');
  assert.equal(shouldWarmNext({ ...idle, order: 'seq', slow: true }), false, 'a slow link does not prefetch');
  assert.equal(shouldWarmNext({ ...idle, order: 'seq', haveBuffer: false }), false, 'the current track is fetched before any lookahead');
  assert.ok(!/sessionStorage\.setItem/.test(bgm), 'BGM does not keep writing the old session key');
  const on = resolveMusicPrefs('{"enabled":true,"volume":0.4,"curve":"db"}', '{"enabled":false,"volume":0.9}');
  assert.deepEqual(on, { enabled: true, volume: 0.4, writeLocal: null, dropSession: true }, 'a log-fader record wins over a stale session');
  const moved = resolveMusicPrefs(null, '{"enabled":true,"volume":0.4}');
  assert.equal(moved.enabled, true, 'an old session record still turns music on');
  assert.equal(moved.volume, migrateLinearSlider(0.4), 'an old linear slider moves to the log detent with the same amplitude');
  assert.equal(moved.writeLocal, JSON.stringify({ enabled: true, volume: moved.volume, curve: 'db' }), 'the migrated record is what gets stored');
  assert.equal(moved.dropSession, true, 'the session record is dropped after the copy');
  const broken = resolveMusicPrefs('{', '{"enabled":true,"volume":0.5}');
  assert.equal(broken.enabled, true, 'broken local JSON falls through to the session record');
  assert.equal(broken.volume, migrateLinearSlider(0.5), 'broken local JSON does not drop the session volume');
  const fresh = resolveMusicPrefs(null, null);
  assert.deepEqual(fresh, { enabled: true, volume: migrateLinearSlider(0.15), writeLocal: null, dropSession: false }, 'a first visit leaves music on and does not store a choice');
  const junk = resolveMusicPrefs('null', 'nope');
  assert.deepEqual(junk, { enabled: true, volume: migrateLinearSlider(0.15), writeLocal: null, dropSession: false }, 'unreadable prefs fall back to defaults without throwing');
  const coerced = resolveMusicPrefs('{"enabled":"true","volume":"x"}', null);
  assert.equal(coerced.enabled, false, 'a non-boolean switch stays off');
  assert.equal(coerced.volume, migrateLinearSlider(0.15), 'a bad volume uses the default detent');
  assert.equal(coerced.writeLocal, JSON.stringify({ enabled: false, volume: coerced.volume, curve: 'db' }), 'a legacy record is rewritten instead of thrown');
  const step = 20 * Math.log10(musicGain(0.6) / musicGain(0.55));
  assert.ok(Math.abs(step - 2) < 1e-9, `one slider detent is 2 dB, got ${step}`);
  assert.equal(musicGain(1), MUSIC_CAP, 'full scale stays at the old linear cap');
  for (let p = 5; p <= 100; p += 5) {
    const t = p / 100;
    const next = musicGain(migrateLinearSlider(t));
    const prev = t * MUSIC_CAP;
    const err = Math.abs(20 * Math.log10(next / prev));
    assert.ok(err < 1, `migrated ${p}% stays within 1 dB of the old gain, got ${err}`);
  }
  const sfx = readFileSync('src/audio/sfx.ts', 'utf8');
  const main = readFileSync('src/main.ts', 'utf8');
}

// Midnight Radio shares the player without advancing the normal playlist.
{
  const url = new URL('../src/audio/bgm.ts?radio-selfcheck', import.meta.url);
  const music = await import(url.href) as typeof import('../src/audio/bgm.ts');
  const originalContext = Object.getOwnPropertyDescriptor(globalThis, 'AudioContext');
  const starts: { at: number; loop: boolean }[] = [];
  let now = 0, playing = false;
  class FakeContext {
    readonly state = 'running';
    get currentTime() { return now; }
    async resume() {}
    async decodeAudioData() { return { duration: 60 }; }
    createGain() { return { gain: { value: 0 }, connect() {} }; }
    createBufferSource() {
      return {
        loop: false, connect() {}, disconnect() {},
        start(_when: number, at: number) {
          assert.equal(playing, false, 'mode music never layers another source over the current one');
          playing = true;
          starts.push({ at, loop: this.loop });
        },
        stop() { playing = false; },
      };
    }
  }
  Object.defineProperty(globalThis, 'AudioContext', { configurable: true, value: FakeContext });
  const request = mock.method(globalThis, 'fetch', async (_url: RequestInfo | URL) => new Response(new ArrayBuffer(1)));
  const settle = () => new Promise<void>(resolve => setTimeout(resolve, 0));
  try {
    music.setMusicEnabled(false);
    music.setRadioMusic('menu');
    assert.equal(request.mock.callCount(), 0, 'muted mode music does not fetch');
    music.setRadioMusic(null);
    music.setMusicOrder('seq');
    music.playTrack(1);
    await settle();
    now = 7;
    music.setRadioMusic('menu');
    await settle();
    assert.ok(String(request.mock.calls.at(-1)?.arguments[0]).endsWith('/midnight-radio-menu.m4a'), 'menu loads its own theme');
    assert.deepEqual(starts.at(-1), { at: 0, loop: true });
    assert.equal(music.musicPosition(), null, 'mode progress does not populate the library');
    now = 11;
    music.setRadioMusic('battle');
    await settle();
    assert.ok(String(request.mock.calls.at(-1)?.arguments[0]).endsWith('/midnight-radio-battle.m4a'), 'battle loads its own theme');
    assert.deepEqual(starts.at(-1), { at: 0, loop: true });

    music.setMusicOrder('shuffle');
    music.setFightShuffle(true);
    music.shuffleFightTrack();
    music.stepMusic(1);
    music.stageTake(2);
    music.stageRelease();
    assert.equal(music.musicIndex(), 1);
    assert.equal(music.musicLocked(), true);
    music.setMusicSuspended(true);
    assert.equal(playing, false);
    music.setMusicSuspended(false);
    assert.equal(playing, true);

    music.setRadioMusic('menu');
    await settle();
    assert.deepEqual(starts.at(-1), { at: 4, loop: true }, 'return from battle resumes the menu theme');
    music.setRadioMusic('battle');
    music.setRadioMusic(null);
    await settle();
    assert.deepEqual(starts.at(-1), { at: 7, loop: false }, 'even exiting while the battle track loads resumes the original song');
    assert.equal(music.musicLocked(), false);

    music.stageTake(2);
    await settle();
    assert.equal(music.musicIndex(), 2);
    assert.equal(music.stagePosition(), 0);
    music.stagePause(true);
    assert.equal(music.stagePosition(), null);
    music.stageRelease();
    await settle();
    assert.equal(music.musicIndex(), 1);
    assert.deepEqual(starts.at(-1), { at: 7, loop: false }, 'the rhythm stage still restores the playlist');
  } finally {
    music.setMusicEnabled(false);
    request.mock.restore();
    if (originalContext) Object.defineProperty(globalThis, 'AudioContext', originalContext);
    else Reflect.deleteProperty(globalThis, 'AudioContext');
  }
}

{
  const g = newGame(); const [p1] = g.fighters; dummy(g);
  p1.stun = .45;
  g.keyDown('KeyJ');
  g.keyDown('KeyW');
  run(g, .3);
  assert.equal(p1.attack, null, 'a light pressed in hitstun waits');
  assert.equal(p1.vy, 0, 'a jump pressed in hitstun waits');
  run(g, .25);
  assert.ok(p1.attack?.skill.air, 'holding jump and attack wakes up into an air normal');
  assert.ok(p1.vy < 0, 'holding jump leaves the ground when hitstun ends');
}

{
  const g = newGame(); const [p1] = g.fighters; dummy(g);
  g.keyDown('KeyJ'); run(g, STEP * 3);
  assert.ok(p1.attack && !p1.attack.skill.air, 'the light starts on the ground');
  g.keyDown('KeyW');
  g.step(STEP);
  assert.ok(p1.vy < 0, 'jump during a light leaves the ground');
  assert.ok(p1.attack?.skill.air, 'the light becomes an air attack');
  let hops = 0, rising = false;
  for (let i = 0; i < Math.round(1.6 / STEP); i++) {
    g.step(STEP);
    const up = p1.vy < 0 && p1.y < 442;
    if (up && !rising) hops++;
    rising = up;
  }
  assert.ok(hops >= 2, `held jump and attack hops again after landing, hops ${hops}`);

  const late = newGame(); const [a] = late.fighters; dummy(late);
  late.keyDown('KeyK');
  late.step(STEP);
  late.keyUp('KeyK');
  late.keyDown('KeyU');
  run(late, .4);
  assert.equal(a.attack?.index, 1, 'a skill pressed during a heavy stays buffered');
  run(late, .35);
  assert.equal(a.attack?.index, 2, 'the skill comes out when the heavy ends');

  const cool = newGame(); const [c] = cool.fighters; dummy(cool);
  c.cooldowns[2] = 2;
  cool.keyDown('KeyU');
  run(cool, .35);
  assert.equal(c.queue.length, 0, 'a press while already free still expires on cooldown');
  assert.equal(c.attack, null, 'cooldown does not release a stale skill');

  const skip = newGame(); const [s] = skip.fighters; dummy(skip);
  s.cooldowns[2] = 2;
  skip.keyDown('KeyU');
  skip.keyDown('KeyI');
  skip.step(STEP);
  assert.equal(s.attack?.index, 3, 'a ready skill skips a cooldown sitting in front of it');
  assert.ok(!s.queue.some(q => q.index === 2), 'the cooldown press does not stay queued behind it');

  const air = newGame(); const [jumper] = air.fighters; dummy(air);
  jumper.vy = -400;
  jumper.y = 443 - 200;
  air.step(STEP);
  air.keyDown('KeyJ'); air.keyUp('KeyJ');
  air.step(STEP);
  air.keyDown('KeyU');
  let dashed = false;
  for (let i = 0; i < Math.round(1.6 / STEP); i++) {
    air.step(STEP);
    if (jumper.attack?.index === 2) dashed = true;
  }
  assert.ok(dashed, 'a ground skill pressed during an air light waits until landing');

  const guard = newGame(); const [g1, g2] = guard.fighters; dummy(guard);
  g2.x = g1.x + 60; g2.facing = -1;
  const before = g2.hp;
  guard.keyDown('KeyJ'); guard.keyUp('KeyJ');
  guard.step(STEP);
  guard.keyDown('KeyS'); guard.keyUp('KeyS', false);
  let blocks = 0;
  for (let i = 0; i < Math.round(.4 / STEP); i++) {
    guard.step(STEP);
    if (g1.blocking) blocks++;
  }
  assert.ok(g2.hp < before, 'the light still connects before the block cancel');
  assert.ok(blocks >= 12, `a block tap during the light comes out, frames ${blocks}`);

  // 噜噜噜 is a three-swing counted melee on I.
  const flurry = newGame(at('hina'), at('test-heavy')); const [f1, f2] = flurry.fighters; dummy(flurry);
  f2.x = f1.x + 50; f2.facing = -1;
  flurry.keyDown('KeyI');
  flurry.step(STEP);
  flurry.keyDown('KeyS'); flurry.keyUp('KeyS', false);
  let swings = 0, flurryBlocks = 0;
  for (let i = 0; i < Math.round(.8 / STEP); i++) {
    flurry.step(STEP);
    if (f1.attack?.index === 3) swings = Math.max(swings, f1.attack.shots);
    if (f1.blocking) flurryBlocks++;
  }
  assert.ok(swings >= 3, `block cancel waits for all three swings, saw ${swings}`);
  assert.ok(flurryBlocks > 0, 'block comes out after the flurry finishes hitting');

  const ult = newGame(); const [u] = ult.fighters; dummy(ult);
  u.energy = 100;
  ult.keyDown('KeyL');
  ult.step(STEP);
  ult.keyDown('KeyS'); ult.keyUp('KeyS', false);
  run(ult, .5);
  assert.equal(u.attack?.index, 5, 'a super does not cancel into block');
}

// taki: the abuse drains meter, 哈？breaks out and shoves behind, the ban freezes solid, the vow plays seven beats
{
  const taki = ROSTER.findIndex(c => c.id === 'taki');
  assert.ok(taki >= 0, 'taki is on the roster');
  const data = ROSTER[taki];
  assert.ok(.3 + .45 + vowBeatTime(VOW_BEATS - 1) <= data.skills[5].duration, 'the seven beats fit inside the vow');

  // beat: a clean jab stacks one, taking a hit shakes two
  {
    const g = newGame(taki, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 60; p2.facing = -1;
    g.keyDown('KeyJ'); run(g, .3);
    assert.equal(p1.beatStacks, 1, 'a clean hit adds a beat');
    hit(g, p2, p1, p2.data.skills[0], { hit: new Set() });
    assert.equal(p1.beatStacks, 0, 'taking a hit shakes two off');
  }

  // U: the bubble pops, drains meter and says so out loud
  {
    const g = newGame(taki, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 260; p2.facing = -1;
    p2.energy = 50;
    g.keyDown('KeyU'); run(g, 1);
    assert.ok(p2.hp < p2.data.hp, 'the bubble connects');
    assert.ok(p2.energy < 50, `the abuse drains meter, left ${p2.energy}`);
    assert.ok(g.texts.some(t => t.text.includes('气')), 'the drain announces itself');
  }

  // I: 哈？shoves a fighter standing behind her, and breaks out of a super
  {
    const g = newGame(taki, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 400; p2.x = p1.x - 180;
    const hp = p2.hp, bx = p2.x;
    g.keyDown('KeyI'); run(g, .5);
    assert.ok(p2.hp < hp, '哈？hits behind her');
    assert.ok(p2.x < bx - 40, `哈？knocks back, moved ${bx - p2.x}`);

    const escape = newGame(taki, at('test-heavy')); const [e1, e2] = escape.fighters; dummy(escape);
    e1.queue.push({ index: 3, ttl: .18 });
    hit(escape, e2, e1, e2.data.skills[5], { hit: new Set() });
    assert.equal(e1.hitBySuper, true, 'a super marks the combo');
    assert.equal(e1.queue[0]?.index, 3, '哈？stays buffered through a super');
    let escaped = false;
    for (let i = 0; i < Math.round(.2 / STEP); i++) {
      escape.step(STEP);
      if (e1.attack?.skill.fx === 'huh') escaped = true;
    }
    assert.ok(escaped, '哈？comes out during the super');
  }

  // O: the ban dash freezes the body — no action, no knockback, half damage, and only time lifts it
  {
    const g = newGame(taki, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 90; p2.facing = -1;
    g.keyDown('KeyO'); run(g, .5);
    assert.ok(p2.ban > 2.5, `the ban applied, left ${p2.ban}`);
    assert.equal(g.attack(p2, 0), false, 'the banned fighter cannot act');
    const hp = p2.hp;
    hit(g, p1, p2, p1.data.skills[0], { hit: new Set() });
    const taken = hp - p2.hp;
    assert.ok(taken > 9 && taken < 14, `banned damage halves, took ${taken}`);
    const x = p2.x;
    g.keys.add('ArrowRight'); run(g, .4); g.keys.delete('ArrowRight');
    assert.equal(p2.x, x, 'the banned body does not move');
    run(g, 2.6);
    assert.equal(p2.ban, 0, 'the ban expires');
    assert.equal(g.attack(p2, 0), true, 'the banned fighter acts again');
  }

  // L: the vow catches a wrist, says the line, beats seven times and launches
  {
    const g = newGame(taki, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.energy = p1.energyMax;
    p2.x = p1.x + 70; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyL');
    run(g, .5);
    assert.equal(p1.attack?.hold, p2.id, 'the vow caught the wrist');
    assert.ok(g.texts.some(t => t.text.includes('一辈子')), 'the vow line reads');
    // Hitstop freezes the sim on every beat, so the move needs wall time beyond its 2.05s clock.
    run(g, 2.3);
    assert.equal(p1.combo, 7, 'the vow beats seven times');
    assert.ok(p2.knocked > 0, 'the last beat launches');
    assert.ok(hp - p2.hp > 120, `the solo dealt damage, ${hp - p2.hp}`);
    assert.equal(p1.attack, null, 'the vow plays out');

    const low = newGame(taki, at('test-heavy')); const [l1, l2] = low.fighters; dummy(low);
    l1.energy = l1.energyMax;
    l1.hp = l1.data.hp * .2;
    l2.x = l1.x + 70; l2.facing = -1;
    low.keyDown('KeyL');
    run(low, .5);
    assert.ok(low.texts.some(t => t.text.includes('祥子')), 'low health swaps the line');

    const miss = newGame(taki, at('test-heavy')); const [m1, m2] = miss.fighters; dummy(miss);
    m1.energy = m1.energyMax;
    m2.x = m1.x + 900;
    miss.keyDown('KeyL');
    run(miss, 1);
    assert.equal(m1.attack, null, 'a whiffed vow ends early');
    assert.equal(m2.hp, m2.data.hp, 'the whiff deals nothing');
  }
}

// rana: the riff grows per wave and stops when the key lifts, the blink passes through untouched, the parfait erupts blobs
{
  const rana = ROSTER.findIndex(c => c.id === 'rana');
  assert.ok(rana >= 0, 'rana is on the roster');
  const data = ROSTER[rana];

  // U: a tap strums one wave; holding the key keeps them coming
  const tap = newGame(rana, at('test-heavy')); const [t1, t2] = tap.fighters; dummy(tap);
  t2.invuln = 5; t2.x = t1.x + 120; t2.facing = -1;
  tap.keyDown('KeyU'); tap.keyUp('KeyU');
  let tapped = 0;
  for (let i = 0; i < Math.round(1 / STEP); i++) { tap.step(STEP); tapped = Math.max(tapped, t1.attack?.shots ?? 0); }
  assert.equal(tapped, 1, 'a tap strums one wave');
  assert.ok(Math.abs(t1.cooldowns[2] - 1) < .05, `a tap cools from 2s, saw ${t1.cooldowns[2].toFixed(2)}`);

  const held = newGame(rana, at('test-heavy')); const [h1, h2] = held.fighters; dummy(held);
  h2.invuln = 5; h2.x = h1.x + 120; h2.facing = -1;
  held.keyDown('KeyU');
  run(held, 4.5);
  held.keyUp('KeyU');
  assert.equal(h1.attack?.shots, 10, 'holding the key strums ten waves');
  assert.ok(Math.abs(h1.cooldowns[2] - 2.5) < .05, `a full channel cools from 7s — about 2.5s left, saw ${h1.cooldowns[2].toFixed(2)}`);

  // later waves reach past the first radius
  const far = newGame(rana, at('test-heavy')); const [f1, f2] = far.fighters; dummy(far);
  f2.x = f1.x + 210; f2.facing = -1;
  const fhp = f2.hp;
  far.keyDown('KeyU');
  run(far, 4.5);
  far.keyUp('KeyU');
  assert.ok(f2.hp < fhp, 'later waves reach past the first radius');

  // O: a normal hit damages her during the wind-up without interrupting the kick.
  const kick = newGame(rana, at('test-heavy')); const [k1, k2] = kick.fighters; dummy(kick);
  k2.x = k1.x + 80; k2.facing = -1;
  kick.keyDown('KeyO'); kick.step(STEP);
  const kickHp = k1.hp, foeHp = k2.hp;
  hit(kick, k2, k1, k2.data.skills[0], { hit: new Set() });
  assert.ok(k1.hp < kickHp, 'the kick takes damage through its armour');
  run(kick, .4);
  assert.ok(k2.hp < foeHp, 'the armoured kick still connects after taking a hit');

  // I: she vanishes and steps out ahead, through a body, touching nothing
  const blink = newGame(rana, at('test-heavy')); const [b1, b2] = blink.fighters; dummy(blink);
  b2.x = b1.x + 90; b2.facing = -1;
  const bx = b1.x, bhp = b2.hp;
  blink.keyDown('KeyI');
  run(blink, .5);
  assert.ok(b1.x - bx > 150 && b1.x - bx < 200, `the blink moves her about 192px, moved ${b1.x - bx}`);
  assert.ok(b1.x > b2.x, 'the blink passes through the body');
  assert.equal(b2.hp, bhp, 'the blink deals nothing');

  // the disc hits a jumper — the wave is a screen-facing circle, not a ground ring
  const air = newGame(rana, at('test-heavy')); const [a1, a2] = air.fighters; dummy(air);
  a2.x = a1.x + 100; a2.facing = -1;
  const ahp = a2.hp;
  air.keyDown('KeyU');
  for (let i = 0; i < Math.round(.8 / STEP); i++) {
    a2.y = FLOOR - 80; a2.vy = 0;
    air.step(STEP);
  }
  air.keyUp('KeyU');
  assert.ok(a2.hp < ahp, 'the wave disc hits a jumper');

  // L: the parfait stands, she is free right after, and the blobs erupt both ways
  const supe = newGame(rana, at('test-heavy')); const [s1, s2] = supe.fighters; dummy(supe);
  s1.energy = s1.energyMax;
  s2.x = s1.x + 260; s2.facing = -1;
  supe.keyDown('KeyL');
  run(supe, 1);
  assert.equal(s1.attack, null, 'she is free after placing the parfait');
  assert.ok(supe.projectiles.some(p => p.fx === 'parfait'), 'the parfait stands');
  run(supe, 2);
  const blobs = supe.projectiles.filter(p => p.fx === 'matcha');
  assert.ok(blobs.length >= 2, `the parfait erupts, ${blobs.length} blobs in flight`);
  assert.ok(blobs.some(p => p.vx > 0) && blobs.some(p => p.vx < 0), 'blobs fly both ways');
  const shp = s2.hp;
  run(supe, 4);
  assert.ok(s2.hp < shp, 'the blobs rain on a nearby foe');

  // clip routing: the strum loops while held, the parfait holds the arms-wide beat
  const pf = previewFighter(data, 0);
  pf.attack = { skill: data.skills[2], index: 2, serial: 1, t: 0, emitted: false, shots: 0, burst: 0, hit: new Set(), endure: 0, liftAt: 0, tossAt: 0, hold: -1, anchor: 0 };
  assert.deepEqual([clipFor(pf).col, clipFor(pf).row], [0, 0], 'the riff reads column U');
  pf.attack.t = .14;
  assert.equal(clipFor(pf).row, 1, 'strum cell one');
  pf.attack.t = .28;
  assert.equal(clipFor(pf).row, 2, 'strum cell two');
  pf.attack.t = .43;
  assert.equal(clipFor(pf).row, 0, 'the strum loops back to the reach');
  pf.attack.t = data.skills[2].duration - .3;
  assert.equal(clipFor(pf).row, 2, 'the release tail plays the recover');

  const pf2 = previewFighter(data, 0);
  pf2.attack = { skill: data.skills[5], index: 5, serial: 1, t: 0, emitted: false, shots: 0, burst: 0, hit: new Set(), endure: 0, liftAt: 0, tossAt: 0, hold: -1, anchor: 0 };
  pf2.attack.t = data.skills[5].start - .01;
  assert.equal(clipFor(pf2).row, 0, 'the parfait starts on the present');
  pf2.attack.t = data.skills[5].start + .05;
  assert.equal(clipFor(pf2).row, 1, 'arms wide');
  pf2.attack.t = data.skills[5].duration - .16;
  assert.equal(clipFor(pf2).row, 1, 'arms wide holds past 0.2s');
  pf2.attack.t = data.skills[5].duration - .1;
  assert.equal(clipFor(pf2).row, 2, 'the bow follows');
}

// arale: the flurry pins and the last punch shoves, the mega wave carries people, the flex buffs, the dream frenzies
{
  const arale = ROSTER.findIndex(c => c.id === 'arale');
  assert.ok(arale >= 0, 'arale is on the roster');
  const data = ROSTER[arale];
  assert.equal(data.skills[2].count, 7, '高能量 swings seven — an eighth hit can never land past the combo escape');
  assert.ok(data.view.kind === 'sprite' && !!data.view.frenzy, 'arale preloads a frenzy sheet');
  assert.ok(data.frenzy && data.frenzy.chain === false && data.frenzy.time === 10, 'the dream has its own frenzy config');

  // U: seven punches pin the victim, the eighth is the shove — and the meter barely moves
  {
    const g = newGame(arale, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 70; p2.facing = -1;
    const hp = p2.hp, e0 = p1.energy, x0 = p2.x;
    g.keyDown('KeyU'); run(g, 1.15);
    assert.equal(p1.combo, 7, 'the escape fires on the final punch');
    assert.ok(hp - p2.hp > 60, `the flurry dealt damage, ${hp - p2.hp}`);
    assert.equal(p2.knocked, 0, 'the shove is a knockback, not a knockdown');
    assert.ok(p2.x - x0 > 45, `the last punch shoves, moved ${p2.x - x0}`);
    assert.ok(p1.energy - e0 < 45, `the flurry gains little meter, saw ${p1.energy - e0}`);
  }

  // I: the slow wave reaches far and carries the victim with it
  {
    const g = newGame(arale, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 400; p2.facing = -1;
    const x0 = p2.x, hp = p2.hp;
    g.keyDown('KeyI'); run(g, 2.2);
    assert.ok(p2.hp < hp, 'the wave deals damage');
    assert.ok(p2.x - x0 > 150, `the wave carries them, moved ${p2.x - x0}`);
  }

  // O: the flex shoves the crowd and boosts damage ×1.3 while it holds
  {
    const g = newGame(arale, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 90; p2.facing = -1;
    const px = p2.x;
    g.keyDown('KeyO'); run(g, .5);
    assert.ok(p1.muscle > 6, `the flex arms the buff, left ${p1.muscle}`);
    assert.ok(g.effects.some(e => e.type === 'muscle'), 'the flex plays its burst');
    assert.ok(p2.x > px + 30, `the flex shoves, moved ${p2.x - px}`);
    p1.combo = 0; p1.comboTime = 0;
    const boosted0 = p2.hp;
    hit(g, p1, p2, p1.data.skills[0], { hit: new Set() });
    const boosted = boosted0 - p2.hp;
    p1.combo = 0; p1.comboTime = 0; clearMod(p1, 'dmgDealt', 'muscle');
    const base0 = p2.hp;
    hit(g, p1, p2, p1.data.skills[0], { hit: new Set() });
    const base = base0 - p2.hp;
    assert.ok(Math.abs(boosted - base * 1.3) < 1, `the flex boosts damage ×1.3, ${base} -> ${boosted}`);
  }

  // L: the dream frenzies — faster J/K with cloned reach, no cooldown cut, no auto-heavy, gold ghosts
  {
    const g = newGame(arale, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.energy = p1.energyMax;
    g.keyDown('KeyL'); run(g, .8);
    assert.ok(p1.frenzy > 9, `the dream grants frenzy, left ${p1.frenzy}`);
    assert.ok(p1.braced > 9, 'the brace runs with the frenzy');
    assert.ok(p1.noGain > 8, `the dream locks the meter for the window, left ${p1.noGain}`);
    run(g, .2); // the transformation pose plays out before the next press can come out
    g.keyDown('KeyJ'); run(g, STEP);
    assert.ok(p1.attack, 'a light comes out');
    assert.equal(p1.attack!.skill.range, Math.round(98 * 1.3), 'frenzy reach is cloned from the base skill');
    assert.ok(p1.cooldowns[0] > .2 && p1.cooldowns[0] < .25, `frenzy leaves the light cooldown alone, got ${p1.cooldowns[0]}`);
    assert.equal(clipFor(p1).sheet, 'frenzy', 'frenzy lights read the frenzy sheet');
    g.keys.add('KeyD'); run(g, .2); g.keys.delete('KeyD');
    assert.ok(g.effects.some(e => e.type === 'ghost' && e.tint === '#ffe98a'), 'walking trails the gold afterimage');

    // the true brace: supers and jabs never stagger her, the escape never fires, grabs still bite
    {
      const foe = ROSTER.findIndex(c => c.skills.some(s => s.type === 'grab')
        && c.skills.some(s => s.super && s.type !== 'grab' && !['heart', 'shout', 'ban'].includes(s.fx ?? '')));
      assert.ok(foe >= 0, 'a non-control super exists to test the brace against');
      const bg = newGame(arale, foe); const [b1, b2] = bg.fighters; dummy(bg);
      b1.energy = b1.energyMax;
      bg.keyDown('KeyL'); run(bg, 1); // cast and the transformation pose
      const superSkill = b2.data.skills.find(s => s.super)!;
      const jab = b2.data.skills[0];
      const grab = b2.data.skills.find(s => s.type === 'grab')!;
      hit(bg, b2, b1, superSkill, { hit: new Set() });
      assert.equal(b1.stun, 0, 'the brace eats a super without a flinch');
      assert.equal(b1.knocked, 0, 'the brace eats a super without a knockdown');
      assert.ok(bg.texts.some(t => t.text === '霸体'), 'the absorb pops the brace text');
      b2.combo = 30; b2.comboTime = 1;
      hit(bg, b2, b1, jab, { hit: new Set() });
      assert.equal(b1.stun, 0, 'the combo escape never fires through the brace');
      assert.equal(b1.invuln, 0, 'no escape invuln either');
      b2.combo = 0; b2.comboTime = 0; b1.braceFx = 0;
      hit(bg, b2, b1, grab, { hit: new Set() });
      assert.ok(b1.stun > 0 || b1.knocked > 0, 'a grab still locks the braced fighter');
      assert.ok(b1.energy < 2, `the gain lock holds the meter down while trading hits, got ${b1.energy}`);
    }

    const mash = newGame(arale, at('test-heavy')); const [j1] = mash.fighters; dummy(mash);
    j1.energy = j1.energyMax;
    mash.keyDown('KeyL');
    run(mash, 1.0);
    // the chain is off: four mashes come out as four lights, never the auto-heavy
    const presses: number[] = [];
    for (let i = 0; i < 4; i++) {
      mash.keyDown('KeyJ');
      run(mash, STEP);
      presses.push(j1.attack?.index ?? -1);
      mash.keyUp('KeyJ');
      run(mash, .4);
    }
    assert.deepEqual(presses, [0, 0, 0, 0], 'no auto-heavy: the chain stays off');
  }
}

// miyako: the yokan is a grounded poke, the marathon buffs only if the pose finishes,
// the howl is a wide disc, the seal pierces and seals block plus the back-dodge
{
  const miyako = ROSTER.findIndex(c => c.id === 'miyako');
  assert.ok(miyako >= 0, 'miyako is on the roster');
  const data = ROSTER[miyako];
  assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes('/sprites/miyako/seal.png'), 'the seal circle is preloaded');
  assert.equal(KUJI, '临兵斗者皆阵烈在前', 'the chant is the nine characters');
  assert.equal(kujiFlash(0.02)?.ch, '临', 'the chant opens on 临');
  assert.equal(kujiFlash(KUJI_STEP * 0.9), null, 'each character blanks before the next');
  assert.equal(kujiFlash(KUJI_STEP + 0.02)?.ch, '兵', 'the next character is 兵');
  assert.equal(kujiFlash(KUJI_STEP * 8 + 0.02)?.ch, '前', 'the chant ends on 前');
  assert.equal(kujiFlash(KUJI_STEP * KUJI.length), null, 'the chant ends once the nine have flashed');
  assert.ok(KUJI_STEP * KUJI.length < data.skills[5].duration, 'the nine flashes finish during the cast');

  {
    const g = newGame(miyako, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 150; p2.y = FLOOR - 8; p2.vy = -500;
    const hp = p2.hp;
    g.keyDown('KeyU'); run(g, .5);
    assert.equal(p2.hp, hp, 'the smash misses a jump');
  }
  {
    const g = newGame(miyako, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 150; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyU'); run(g, .5);
    assert.ok(p2.hp < hp, 'the smash hits someone standing in its reach');
    assert.equal(p2.knocked, 0, 'the smash does not knock down');
    assert.ok(hp - p2.hp < 40, `the smash stays a poke, dealt ${hp - p2.hp}`);
    assert.ok(p2.frail > 1.5, `a clean smash leaves them frail, left ${p2.frail}`);
    assert.equal(p2.frailBonus, .2, 'the smash frail is +20%');
  }
  {
    const g = newGame(miyako, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 40; p2.facing = -1; p2.blocking = true;
    hit(g, p1, p2, p1.data.skills[2], { hit: new Set() });
    assert.equal(p2.frail, 0, 'a blocked smash does not leave them frail');
    p2.blocking = false; p2.stun = 0; p2.invuln = 0;
    const jab = p1.data.skills[0];
    const hp0 = p2.hp;
    hit(g, p1, p2, jab, { hit: new Set() });
    const plain = hp0 - p2.hp;
    const reset = () => {
      p2.hp = hp0; p2.stun = 0; p2.invuln = 0; p2.frail = 0; p2.frailBonus = 0;
      p1.combo = 0; p1.comboTime = 0;
    };
    reset();
    p2.frail = 2; p2.frailBonus = .2;
    hit(g, p1, p2, jab, { hit: new Set() });
    const frail = hp0 - p2.hp;
    assert.ok(Math.abs(frail / plain - 1.2) < .02, `frail is +20%, ${plain} -> ${frail}`);
    reset();
    p1.dmgMul = 2;
    hit(g, p1, p2, jab, { hit: new Set() });
    const buffed = hp0 - p2.hp;
    reset();
    p1.dmgMul = 2;
    p2.frail = 2; p2.frailBonus = .2;
    hit(g, p1, p2, jab, { hit: new Set() });
    const both = hp0 - p2.hp;
    assert.ok(Math.abs(both / buffed - 1.2) < .02, `frail multiplies with other damage, ${buffed} -> ${both}`);
    p2.frail = 2;
    run(g, 2.15);
    assert.equal(p2.frail, 0, 'frail lasts 2 seconds');
  }
  {
    const g = newGame(miyako, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 50; p2.facing = -1;
    g.keyDown('KeyI'); run(g, .15);
    assert.ok(p1.attack, 'the pose is playing');
    hit(g, p2, p1, p2.data.skills[1], { hit: new Set() });
    run(g, .7);
    assert.equal(p1.sprint, 0, 'an interrupted pose grants no speed');
    assert.equal(p1.poise, 0, 'an interrupted pose grants no poise');
  }
  {
    const g = newGame(miyako, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    g.keyDown('KeyI'); run(g, .75);
    assert.ok(p1.sprint > 4, `the marathon speeds her up, left ${p1.sprint}`);
    assert.ok(p1.poise > 4, `the marathon keeps her from flinching, left ${p1.poise}`);
    const x0 = p1.x;
    g.keyDown('KeyD'); run(g, .4);
    const fast = p1.x - x0;
    clearMod(p1, 'speed');
    const x1 = p1.x;
    run(g, .4);
    const slow = p1.x - x1;
    assert.ok(fast > slow * 1.3, `the buff is about 1.45× walk, ${slow} -> ${fast}`);
    p2.x = p1.x + 50; p2.facing = -1;
    g.keyDown('KeyJ'); run(g, .05);
    const hp0 = p1.hp;
    hit(g, p2, p1, p2.data.skills[0], { hit: new Set() });
    const taken = hp0 - p1.hp;
    assert.ok(p1.attack, 'poise does not drop the jab');
    assert.equal(p1.stun, 0, 'poise does not flinch');
    assert.ok(taken > 20, `poise does not cut damage, took ${taken}`);
  }
  {
    const g = newGame(miyako, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 60; p2.facing = -1;
    const x0 = p2.x, hp = p2.hp;
    g.keyDown('KeyO'); run(g, .6);
    assert.ok(p2.hp < hp, 'the howl hits inside the circle');
    assert.ok(p2.x - x0 > 40, `the howl shoves, moved ${p2.x - x0}`);
    assert.equal(p2.knocked, 0, 'the howl does not knock down');
  }
  {
    const g = newGame(miyako, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 250; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyO'); run(g, .6);
    assert.equal(p2.hp, hp, 'the howl misses past its radius');
  }
  {
    const g = newGame(miyako, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 40; p2.facing = -1;
    const jab = p2.data.skills[0];
    const hp0 = p1.hp;
    hit(g, p2, p1, jab, { hit: new Set() });
    const plain = hp0 - p1.hp;
    p1.hp = hp0; p1.stun = 0; p1.invuln = 0; p2.combo = 0; p2.comboTime = 0;
    g.keyDown('KeyO'); run(g, .05);
    assert.equal(p1.attack?.skill.fx, 'howl', 'the howl is out');
    hit(g, p2, p1, jab, { hit: new Set() });
    const taken = hp0 - p1.hp;
    assert.equal(p1.stun, 0, 'the howl brace does not flinch');
    assert.equal(p1.attack?.skill.fx, 'howl', 'a jab does not drop the howl');
    assert.ok(Math.abs(taken - plain * .67) < 1, `the howl brace cuts damage like the dream, ${plain} -> ${taken}`);
    hit(g, p2, p1, { ...jab, super: true }, { hit: new Set() });
    assert.equal(p1.stun, 0, 'a super does not drop the howl');
    assert.equal(p1.attack?.skill.fx, 'howl', 'the howl is still playing');
    assert.ok(g.texts.some(t => t.text === '霸体'), 'the howl pops the brace text');
    p2.combo = 30; p2.comboTime = 1;
    hit(g, p2, p1, jab, { hit: new Set() });
    assert.equal(p1.invuln, 0, 'the combo escape does not fire through the howl');
    hit(g, p2, p1, { ...jab, type: 'grab', fx: 'grab' }, { hit: new Set() });
    assert.ok(p1.stun > 0 || p1.knocked > 0, 'a grab still breaks the howl');
  }
  {
    const g = newGame(miyako, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.energy = p1.energyMax;
    p2.x = p1.x + 90; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyL'); run(g, 1.3);
    assert.ok(hp - p2.hp > 100, `the circle ticks more than once, dealt ${hp - p2.hp}`);
    assert.ok(p2.purge > 1, `a clean hit seals block and dodge, left ${p2.purge}`);
    assert.equal(p2.knocked, 0, 'the circle does not knock down');
    g.keyDown('ArrowDown'); run(g, .05); g.keyUp('ArrowDown'); run(g, .08);
    assert.equal(p2.dodge, 0, 'purge eats the back-dodge');
    assert.equal(p2.blocking, false, 'purge eats the block');
  }
  {
    const g = newGame(miyako, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.blocking = true; p2.facing = -1; p2.x = p1.x + 40;
    hit(g, p1, p2, p1.data.skills[5], { hit: new Set() }, p1.x);
    assert.equal(p2.purge, 0, 'a blocked circle does not seal');
    p2.blocking = false; p2.invuln = 0; p2.stun = 0;
    hit(g, p1, p2, { ...p1.data.skills[5], knock: 280 }, { hit: new Set() }, p1.x);
    assert.ok(p2.purge > 2, 'a clean hit seals');
    assert.equal(p2.knocked, 0, 'even the last tick stays on their feet');
  }
  {
    const g = newGame(miyako, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.energy = p1.energyMax;
    p2.x = p1.x + 500;
    g.keyDown('KeyL'); run(g, .7);
    const seal = g.projectiles.find(p => p.fx === 'seal');
    assert.ok(seal, 'the circle is in the air');
    g.projectiles.push({ ...seal!, owner: p2.id, fx: 'orb', vx: -(seal!.vx || 1), hit: new Set(), trail: [] });
    run(g, STEP);
    assert.ok(g.projectiles.some(p => p.fx === 'seal' && p.life > 0), 'a shot does not break the circle');
  }
  {
    const g = newGame(miyako, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.energy = p1.energyMax;
    p2.x = p1.x + 400;
    g.keyDown('KeyL'); run(g, .7);
    const seal = g.projectiles.find(p => p.fx === 'seal');
    assert.ok(seal, 'the circle is in the air for the swell');
    assert.equal(seal!.swell ?? 0, 0, 'a miss stays at the resting size');
    p2.x = seal!.x; p2.y = FLOOR;
    run(g, STEP);
    assert.ok((seal!.swell ?? 0) > 0 && (seal!.swell ?? 0) < 1, 'the circle starts growing on contact');
    run(g, .15);
    assert.equal(seal!.swell, 1, 'the circle finishes growing while it is on a body');
    p2.x = seal!.x + 400;
    run(g, .15);
    assert.equal(seal!.swell ?? 0, 0, 'the circle eases back once it is on nobody');
    const size = 140;
    const right = sealSwell(size, 400, 1);
    assert.ok(Math.abs(right.scale - 1.7) < 1e-9, 'a hit grows the circle by about 70%');
    assert.ok(Math.abs((right.shift - size * right.scale / 2) - (-size / 2)) < 1e-6, 'flying right, the left edge stays');
    const left = sealSwell(size, -400, 1);
    assert.ok(Math.abs((left.shift + size * left.scale / 2) - (size / 2)) < 1e-6, 'flying left, the right edge stays');
    assert.equal(sealSwell(size, 400, 0).shift, 0, 'at rest the circle is centred');
  }
  {
    const g = newGame(miyako, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.energy = p1.energyMax;
    p1.facing = 1;
    p2.facing = -1;
    p2.x = X_MAX;
    const speed = 366 * 1.15;
    // The circle dies while still on the wall body, which used to cut the later ticks.
    p1.x = X_MAX - 53 - speed * 0.6;
    const hp = p2.hp;
    g.keyDown('KeyL');
    let born = 0;
    let far = 0;
    let left = false;
    for (let i = 0; i < Math.round(2.4 / STEP); i++) {
      g.step(STEP);
      const seal = g.projectiles.find(p => p.fx === 'seal');
      if (seal) {
        if (!born) born = seal.x;
        far = Math.max(far, seal.x);
      }
      if (!left && p2.hp < hp) { p2.y = 80; left = true; }
    }
    const taken = hp - p2.hp;
    const arm = p2.data.trait === 'armor' ? .95 : 1;
    let expect = 0;
    for (let n = 0; n < 6; n++) expect += 36 * arm * Math.max(.4, 1 - n * COMBO_DECAY);
    assert.ok(left, 'the wall circle connects');
    assert.ok(Math.abs(taken - expect) < .02, `a wall hit pays all six ticks, dealt ${taken}, wanted ${expect}`);
    assert.ok(far > born + speed * 0.7 * 0.9, `the circle still flies its distance, moved ${far - born}`);
  }
}

// 峰月律: the slam knocks down, the skewer passes through, the steak braces, the feast locks J/K and heals
{
  const ritsu = ROSTER.findIndex(c => c.id === 'ritsu');
  assert.ok(ritsu >= 0, 'ritsu is on the roster');
  const data = ROSTER[ritsu];

  {
    const g = newGame(ritsu, at('test-fast')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = 80;
    g.keyDown('KeyU'); run(g, .1);
    assert.equal(clipFor(p1).ox, RIB_OX[0], 'the slam windup shifts back out');
    run(g, .15);
    assert.equal(clipFor(p1).ox, RIB_OX[1], 'the slam hit shifts back out');
    g.keyUp('KeyU');
    run(g, 1);
    g.keyDown('KeyI'); run(g, .05);
    assert.equal(clipFor(p1).ox, SKEWER_OX[0], 'the skewer windup shifts back out');
    g.keyUp('KeyI');
    run(g, 1);
    g.keyDown('KeyO'); run(g, .1);
    assert.equal(clipFor(p1).ox, STEAK_OX[0], 'the steak windup shifts back out');
  }

  {
    const g = newGame(ritsu, at('test-fast')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 80; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyU'); run(g, .7);
    assert.ok(hp - p2.hp > 60, `the slam hurts, dealt ${hp - p2.hp}`);
    assert.ok(p2.knocked > 0, 'the slam knocks down');
  }
  {
    const g = newGame(ritsu, at('test-fast')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 70; p2.facing = -1;
    p2.y = FLOOR - 1; p2.vy = -600;
    const hp = p2.hp;
    g.keyDown('KeyU'); run(g, .6);
    assert.equal(p2.hp, hp, 'a jump clears the slam');
  }
  {
    const g = newGame(ritsu, at('test-fast')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = 80;
    const x0 = p1.x;
    g.keyDown('KeyI'); run(g, .9);
    const moved = p1.x - x0;
    assert.ok(moved > 370 && moved < 400, `the skewer travels about 384px, moved ${moved}`);
  }
  {
    const g = newGame(ritsu, at('test-fast')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 70; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyI'); run(g, .9);
    assert.ok(p2.hp < hp, 'the skewer hits someone on the path');
    assert.equal(p1.combo, 1, 'each body is hit once');
    assert.equal(p2.knocked, 0, 'the skewer does not knock down');
    assert.ok(p1.x > p2.x, 'the dash keeps going after the hit');
  }
  {
    const g = newGame(ritsu, at('test-fast')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 50; p2.facing = -1;
    p2.y = FLOOR - 1; p2.vy = -600;
    const hp = p2.hp;
    g.keyDown('KeyI'); run(g, .9);
    assert.equal(p2.hp, hp, 'a jump clears the skewer');
  }
  {
    const g = newGame(ritsu, at('test-fast')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 50; p2.facing = -1;
    p1.hp = 400;
    g.keyDown('KeyO'); run(g, .15);
    hit(g, p2, p1, p2.data.skills[0], { hit: new Set() });
    assert.ok(p1.hp < 400, 'the wind-up can be hit');
    assert.ok(p1.hp < 440, 'an interrupted bite does not heal');
    assert.equal(p1.braced, 0, 'an interrupted bite does not brace');
    assert.equal(p1.attack, null, 'the hit cancels the bite');
  }
  {
    const g = newGame(ritsu, at('test-fast')); const [p1] = g.fighters; dummy(g);
    p1.hp = 400;
    g.keyDown('KeyO'); run(g, .5);
    assert.equal(p1.hp, 440, 'the bite heals 40');
    assert.ok(p1.braced > 3.4 && p1.braced <= 4, `the steak braces for 4 seconds, left ${p1.braced}`);
    const foe = g.fighters[1];
    foe.x = p1.x + 50; foe.facing = -1;
    hit(g, foe, p1, foe.data.skills[0], { hit: new Set() });
    assert.equal(p1.stun, 0, 'the steak brace does not flinch');
  }
  {
    const g = newGame(ritsu, at('test-fast')); const [p1] = g.fighters; dummy(g);
    p1.energy = p1.energyMax;
    p1.hp = 400;
    g.keyDown('KeyL'); run(g, 1);
    assert.equal(p1.attack, null, 'the feast pose has finished');
    assert.ok(p1.feast > 5, `the feast lasts 6 seconds, left ${p1.feast}`);
    assert.ok(p1.braced > 5, `the feast braces for 6 seconds, left ${p1.braced}`);
    assert.ok(p1.noGain > 4, `the feast locks gains for the window, left ${p1.noGain}`);
    assert.ok(p1.energy < 1, `the lock holds the bar down, got ${p1.energy}`);
    assert.ok(p1.hp > 400, 'the feast has started healing');
    const hp = p1.hp;
    g.keyDown('KeyJ'); run(g, .3);
    assert.equal(p1.attack, null, 'J does nothing during the feast');
    g.keyUp('KeyJ');
    assert.ok(p1.hp > hp + 4, `the feast heals about 18 a second, gained ${p1.hp - hp}`);
    g.keyDown('KeyU'); run(g, .1);
    assert.equal(p1.attack?.skill.fx, 'rib', 'U still comes out during the feast');
  }
}

// nonoka: the bite pins without a knockdown, the fifth kiss knocks down,
// the copy stands behind the foe, and the king form is staff normals only
{
  const nonoka = ROSTER.findIndex(c => c.id === 'nonoka');
  assert.ok(nonoka >= 0, 'nonoka is on the roster');
  const data = ROSTER[nonoka];
  assert.ok(data.view.kind === 'sprite' && !!data.view.king, 'nonoka preloads the king common sheet');
  assert.equal(data.view.kind === 'sprite' && data.view.kingScale, 1.1, 'the king sheet is drawn 1.1× so the body matches');

  {
    const g = newGame(nonoka, at('test-fast')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 120; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyU');
    run(g, 1.6);
    assert.ok(hp - p2.hp > 45 && hp - p2.hp < 55, `three bites land, dealt ${hp - p2.hp}`);
    assert.equal(p2.knocked, 0, 'the bite does not knock down');
    assert.equal(p1.attack, null, 'the bite lets go');
    const x = p1.x;
    g.keyDown('KeyD'); run(g, .3);
    assert.ok(p1.x > x + 20, `she can walk after the bite, moved ${p1.x - x}`);
  }
  {
    const g = newGame(nonoka, at('test-fast')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 50; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyI');
    let hearts = 0;
    let fresh = 0;
    for (let i = 0; i < Math.round(1.7 / STEP); i++) {
      g.step(STEP);
      const born = g.effects.filter(e => e.type === 'kiss' && e.life === e.max).length;
      if (born > fresh) hearts += born - fresh;
      fresh = born;
    }
    assert.equal(hearts, 5, `five heart pulses on the kisses, saw ${hearts}`);
    assert.ok(hp - p2.hp > 38 && hp - p2.hp < 48, `the kisses land, dealt ${hp - p2.hp}`);
    assert.ok(p2.knocked > 0, 'the fifth kiss knocks down');
    run(g, .6);
    assert.equal(p1.attack, null, 'the kiss lets go');
    const x = p1.x;
    g.keyDown('KeyD'); run(g, .3);
    assert.ok(p1.x > x + 20, `she can walk after the kiss, moved ${p1.x - x}`);
  }
  {
    const g = newGame(nonoka, at('test-fast')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 280; p2.facing = -1;
    g.keyDown('KeyO');
    run(g, .6);
    const copy = g.fighters.find(f => f.minion);
    assert.ok(copy, 'a copy takes the stage');
    assert.equal(copy!.data.hp, 200, 'the copy has a fifth of her health');
    assert.equal(copy!.hp, 200, 'the copy starts full');
    assert.equal(copy!.dmgMul, .3, 'the copy hits for three tenths');
    assert.equal(copy!.basic, true, 'the copy only has normals');
    assert.ok((copy!.life ?? 0) > 5, 'the copy lasts about 6 seconds');
    assert.ok(copy!.x > p2.x, `the copy stands behind a left-facing foe, at ${copy!.x} vs ${p2.x}`);
    assert.equal(g.attack(copy!, 2), false, 'the copy cannot bite');
    assert.equal(g.attack(copy!, 0), true, 'the copy can jab');
    copy!.attack = null;
    const hp = p2.hp;
    hit(g, copy!, p2, copy!.data.skills[0], { hit: new Set() });
    assert.ok(p2.hp < hp && hp - p2.hp < 14, `the jab is soft, dealt ${hp - p2.hp}`);
    run(g, .5);
    assert.equal(p1.attack, null, 'the summon lets go');
    const x = p1.x;
    g.keyDown('KeyD'); run(g, .3);
    assert.ok(p1.x > x + 20, `she can walk after the summon, moved ${p1.x - x}`);
  }
  {
    const g = newGame(nonoka, at('test-fast')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 100; p2.facing = -1;
    const px = p2.x;
    p1.energy = p1.energyMax;
    g.keyDown('KeyL');
    run(g, 1.05);
    assert.ok(p1.frenzy > 6, `the king lasts 7 seconds, left ${p1.frenzy}`);
    assert.ok(p1.noGain > 6, 'the king cannot gain meter');
    assert.equal(p1.king, true, 'the king sheet is on');
    assert.equal(p1.braced, 0, 'the king is not armoured');
    assert.ok(p2.x > px + 20, `the cape pushes, moved ${p2.x - px}`);
    assert.equal(g.attack(p1, 2), false, 'specials are locked');
    p1.cooldowns[0] = 0;
    assert.equal(g.attack(p1, 0), true, 'the staff jab comes out');
    assert.equal(p1.attack!.skill.range, Math.round(98 * 1.65), 'staff reach');
    assert.equal(p1.attack!.skill.damage, Math.round(26 * 2.4), 'staff damage');
    assert.ok(p1.cooldowns[0] > .4 && p1.cooldowns[0] < .55, `staff light cooldown is doubled, got ${p1.cooldowns[0]}`);
    assert.equal(clipFor(p1).sheet, 'common', 'the king swing stays on the common grid');
    run(g, .12);
    assert.ok(!g.effects.some(e => e.type === 'ghost'), 'the staff swing leaves no afterimage');
    p1.attack = null;
    p1.cooldowns[0] = 0;
    p1.y = FLOOR - 80;
    p1.vy = -40;
    assert.equal(g.attack(p1, 0), true, 'the air staff comes out');
    assert.equal(p1.attack!.skill.air, true, 'the air jab is the shared air normal');
    assert.equal(p1.attack!.skill.range, Math.round(100 * 1.65), 'air staff reach');
    assert.equal(p1.attack!.skill.damage, Math.round(24 * 2.4), 'air staff damage');
    p1.attack = null;
    p1.y = FLOOR;
    p1.vy = 0;
    const x = p1.x;
    g.keyDown('KeyD'); run(g, .3);
    assert.ok(p1.x > x + 20, `she can walk in the king form, moved ${p1.x - x}`);
    assert.ok(!g.effects.some(e => e.type === 'ghost'), 'walking in the king form leaves no afterimage');
  }
  {
    const g = newGame(nonoka, at('test-fast')); const [p1] = g.fighters; dummy(g);
    g.keyDown('KeyJ'); run(g, .5);
    assert.equal(p1.attack, null, 'the jab lets go');
    const x = p1.x;
    g.keyDown('KeyD'); run(g, .3);
    assert.ok(p1.x > x + 20, `she can walk after the jab, moved ${p1.x - x}`);
  }
}

// yuno: tap ring, held notes, piercing meat, a lane that does not stun, and a billed super that cannot regen
{
  const yuno = ROSTER.findIndex(c => c.id === 'yuno');
  assert.ok(yuno >= 0, 'yuno is on the roster');
  const data = ROSTER[yuno];
  assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes('/sprites/yuno/meat.png'), 'the meat is preloaded');

  const tap = newGame(yuno, at('test-heavy')); const [t1] = tap.fighters; dummy(tap);
  tap.fighters[1].x = 80;
  tap.keyDown('KeyU');
  run(tap, .05);
  tap.keyUp('KeyU');
  run(tap, 1.2);
  assert.equal(tap.projectiles.filter(p => p.fx === 'groove-note').length, 0, 'a tap throws no notes');
  assert.ok(t1.cooldowns[2] > 1 && t1.cooldowns[2] < 3, `tap cooldown stays near 3s, left ${t1.cooldowns[2]}`);

  const held = newGame(yuno, at('test-heavy')); dummy(held);
  held.fighters[1].invuln = 9;
  held.fighters[1].x = 80;
  held.keyDown('KeyU');
  run(held, 2.4);
  const notes = held.projectiles.filter(p => p.fx === 'groove-note').length;
  assert.ok(notes >= 4, `holding the groove fires notes, saw ${notes}`);

  const g = newGame(yuno, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
  const hp = p2.hp;
  g.keyDown('KeyI');
  run(g, .4);
  const shot = g.projectiles.find(p => p.fx === 'meat');
  if (!shot) throw Error('FAIL: 带骨肉 spawns');
  const outbound = shot.vx;
  run(g, 1.6);
  assert.ok(shot.life > 0, 'meat stays up after a hit');
  assert.ok(p2.hp < hp, 'meat still hurts on the way through');
  assert.ok(outbound > 0 && shot.vx < 0, `meat bounces off the far side, vx ${shot.vx}`);
  // Stand behind the returning chunk so it cannot pick itself up before the cooldown ends.
  p1.x = X_MAX;
  run(g, 1.5);
  g.keyDown('KeyI');
  run(g, .3);
  assert.equal(g.projectiles.filter(p => p.fx === 'meat').length, 1, 'a second throw does not stack');
  p1.x = shot.x;
  p1.y = FLOOR;
  run(g, .05);
  assert.equal(g.projectiles.filter(p => p.fx === 'meat' && p.life > 0).length, 0, 'touching the meat picks it up');

  const rain = newGame(yuno, at('test-heavy')); const [r1, r2] = rain.fighters; dummy(rain);
  r2.x = r1.x + 140;
  r2.facing = -1;
  const before = r2.hp;
  const energy = r1.energy;
  rain.keyDown('KeyO');
  run(rain, 1);
  assert.ok(r2.hp < before - 100, `standing in the lane hurts, lost ${before - r2.hp}`);
  assert.equal(r2.stun, 0, 'the lane does not stun');
  assert.ok(r1.energy - energy < 4, `the lane grants no hit energy, gained ${r1.energy - energy}`);

  const supe = newGame(yuno, at('test-heavy')); const [s1, s2] = supe.fighters; dummy(supe);
  s1.energy = 100;
  s2.x = 80;
  supe.keyDown('KeyL');
  run(supe, .75);
  assert.equal(s1.energy, 0, 'the super spends the bar');
  assert.ok(s1.noGain > 7, `gains are locked, left ${s1.noGain}`);
  assert.ok(s1.debt > 7, `the bill window is open, left ${s1.debt}`);
  const full = s1.hp;
  hit(supe, s2, s1, s2.data.skills[1], { hit: new Set() });
  assert.equal(s1.hp, full, 'a hit during the window does not spend hp');
  assert.ok(s1.debtDmg > 40, `the hit is billed, saw ${s1.debtDmg}`);
  assert.equal(s1.energy, 0, 'the window does not refund energy');
  const owed = Math.round(s1.debtDmg * 0.8);
  run(supe, s1.debt + .05);
  assert.equal(s1.debt, 0, 'the window ends');
  assert.equal(s1.hp, full - owed, `the bill is 80%, wanted ${full - owed} got ${s1.hp}`);
}

// viola: the snip pins four cuts, a blocked snip does not siphon, the violet warps to the far edge,
// the echo replays the tape unhittable, and the arrow detonates a quarter of the stage
{
  const viola = ROSTER.findIndex(c => c.id === 'viola');
  assert.ok(viola >= 0, 'viola is on the roster');
  const data = ROSTER[viola];
  assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes('/sprites/viola/fuga-burst.png'), 'the blast sheet is preloaded');
  assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes('/sprites/viola/fuga-arrow.png'), 'the arrow is preloaded');

  // U: standing in the marked spot pays the whole string; the finale shoves without a knockdown
  {
    const g = newGame(viola, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 200; p2.facing = -1;
    const hp = p2.hp, x0 = p2.x;
    g.keyDown('KeyU'); run(g, 1.5);
    assert.equal(p1.combo, 4, 'the snip lands four cuts');
    assert.ok(hp - p2.hp > 50, `the volley dealt damage, ${hp - p2.hp}`);
    assert.equal(p2.knocked, 0, 'the cuts pin, the finale only shoves');
    assert.ok(Math.abs(p2.x - x0) > 20, `the finale shoves, moved ${Math.abs(p2.x - x0)}`);
  }
  // U: leave the marked spot during the wind-up — the field plants on the frozen spot and misses
  {
    const g = newGame(viola, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 200; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyU');
    run(g, .2);
    g.keyDown('ArrowDown'); run(g, .05); g.keyUp('ArrowDown');
    run(g, .6);
    const field = g.projectiles.find(p => p.fx === 'snip');
    assert.ok(field, 'the field still plants where she read them');
    assert.ok(Math.abs(field!.x - (p1.x + 200)) < 2, `the field froze on the marked spot, at ${field!.x}`);
    run(g, .7);
    assert.equal(p2.hp, hp, 'leaving the marked spot dodges the cuts');
  }
  // U: the lock reaches across the whole stage
  {
    const g = newGame(viola, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = X_MAX; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyU'); run(g, 1.5);
    assert.equal(p1.combo, 4, 'the cut reaches across the stage');
    assert.ok(hp - p2.hp > 50, `the far cut dealt damage, ${hp - p2.hp}`);
  }
  // U: blocking the cuts chips and grinds the guard, but her meter stays put
  {
    const g = newGame(viola, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 200; p2.facing = -1;
    g.keyDown('ArrowDown'); run(g, .1);
    assert.ok(p2.blocking, 'holding block');
    p1.energy = 50;
    const before = p1.energy, hp = p2.hp;
    g.keyDown('KeyU'); run(g, 1.5);
    assert.ok(hp - p2.hp < 20, `blocking the snip chips, took ${hp - p2.hp}`);
    assert.ok(p1.energy >= before, `a blocked snip does not siphon meter, saw ${p1.energy - before}`);
    assert.ok(p2.guard < 100, 'the cuts grind the guard');
  }
  // I: the departure burst catches a close foe and she reappears on the far edge
  {
    const g = newGame(viola, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = p1.x + 90; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyI'); run(g, .35);
    assert.ok(p2.hp < hp, 'the departure burst caught the foe');
    assert.ok(g.effects.some(e => e.type === 'violet'), 'the petals played');
    run(g, .45);
    assert.ok(p1.x > 900, `she reappeared on the far edge, x=${p1.x}`);
    assert.ok(!violetHidden(p1), 'she is visible again');
  }
  {
    const g = newGame(viola, at('test-heavy')); const [p1] = g.fighters; dummy(g);
    g.keyDown('KeyI'); run(g, .4);
    assert.ok(violetHidden(p1), 'she is gone mid-warp');
  }
  // I: wind-up, warp, and visible recovery all reject ordinary hits and reversals.
  {
    const g = newGame(viola, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 40; p2.facing = -1;
    assert.ok(g.attack(p1, 3), 'violet casts');
    const hp = p1.hp;
    for (const [time, hidden] of [[0, false], [.6, true], [.75, false]] as const) {
      for (let i = 0; i < 240 && p1.attack && p1.attack.t < time; i++) g.step(STEP);
      assert.equal(p1.attack?.skill.fx, 'violet', 'violet is still casting at ' + time);
      assert.equal(violetHidden(p1), hidden, 'violet visibility at ' + time);
      assert.ok(!hit(g, p2, p1, p2.data.skills[0], { hit: new Set() }), 'a jab misses at ' + time);
      assert.ok(!hit(g, p2, p1, p2.data.skills[5], { hit: new Set(), pierce: true }), 'a piercing reversal misses at ' + time);
    }
    assert.equal(p1.hp, hp, 'the cast takes no damage');
    p2.x = p1.x - 40;
    assert.ok(g.attack(p2, 0), 'the opponent starts a reversal source');
    p2.attack!.pierce = true;
    escapePulse(g, p2);
    p2.attack = null;
    assert.ok(p1.attack && p1.stun === 0, 'a reversal shockwave cannot interrupt the recovery');
    for (let i = 0; i < 240 && p1.attack; i++) g.step(STEP);
    assert.ok(!p1.attack && hit(g, p2, p1, p2.data.skills[0], { hit: new Set() }), 'a jab can land as soon as violet ends');
  }
  // O: cast, walk, jab — the echo replays the walk and the jab, and nothing can touch it
  {
    const g = newGame(viola, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 220; p2.facing = -1;
    p2.invuln = 99;
    g.keyDown('KeyO'); run(g, .5);
    const echo = g.fighters.find(f => f.echo);
    assert.ok(echo, 'the stand-in is on stage');
    assert.ok(echo!.master === p1.id, 'the echo answers to her');
    g.keys.add('KeyD'); run(g, 1.0); g.keys.delete('KeyD');
    g.keyDown('KeyJ'); run(g, .3); g.keyUp('KeyJ');
    assert.ok(p1.recLeft > 0 && p1.recLeft < 3.5, 'the tape is rolling');
    assert.ok(p2.hp === p2.data.hp, 'the recorded jab whiffs on the untouchable dummy');
    p2.invuln = 0;
    run(g, 2.6);
    assert.ok(echo!.tape?.playing, 'the playback started');
    const hp = p2.hp;
    run(g, 2.5);
    assert.ok(p2.hp < hp, `the echo replayed the jab, dealt ${hp - p2.hp}`);
    assert.equal(hit(g, p2, echo!, p2.data.skills[0], { hit: new Set() }), false, 'the echo cannot be hit');
  }
  // O: a recorded hop and jab replay exactly once — the tape never loops back on itself
  {
    const g = newGame(viola, at('test-heavy')); const [p1] = g.fighters; dummy(g);
    g.fighters[1].invuln = 99;
    g.keyDown('KeyO'); run(g, .6);
    g.keyDown('KeyW'); run(g, .15); g.keyUp('KeyW');
    g.keyDown('KeyJ'); run(g, .3); g.keyUp('KeyJ');
    run(g, 3.0);
    const echo = g.fighters.find(f => f.echo)!;
    assert.ok(echo.tape?.playing, 'the playback started');
    let jumps = 0, wasAir = false, casts = 0;
    for (let i = 0; i < Math.round(4 / STEP); i++) {
      const serial = echo.attackSerial;
      g.step(STEP);
      if (echo.attackSerial > serial) casts++;
      const air = echo.y < FLOOR - .5;
      if (air && !wasAir) jumps++;
      wasAir = air;
    }
    assert.equal(jumps, 1, `one recorded hop replays once, saw ${jumps}`);
    assert.equal(casts, 1, `one recorded jab replays once, saw ${casts}`);
  }
  // L: the arrow flies level, she is free at once, and the blast eats a quarter of the stage
  {
    const g = newGame(viola, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.energy = 100;
    p1.x = 200; p2.x = 700; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyL'); run(g, .9);
    assert.equal(p1.attack, null, 'she is free the moment the arrow leaves');
    const arrow = g.projectiles.find(p => p.fx === 'fuga');
    assert.ok(arrow, 'the arrow is in the air');
    assert.equal(arrow!.vx, 300, `the arrow flies at its own speed, vx ${arrow!.vx}`);
    // 300 px/s makes contact about 1.8s in; sample inside the blast's 0.6s effect window.
    run(g, 1.2);
    assert.ok(hp - p2.hp > 120, `the blast caught the standing foe, dealt ${hp - p2.hp}`);
    assert.ok(g.projectiles.every(p => p.fx !== 'fuga'), 'the arrow is gone');
    assert.ok(g.effects.some(e => e.type === 'fuga-burst'), 'the blast played');
  }
  // L: a full jump clears the arrow and stands outside the edge blast
  {
    const g = newGame(viola, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.energy = 100;
    p1.x = 200; p2.x = 640; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyL'); run(g, .9);
    for (let i = 0; i < Math.round(3 / STEP); i++) {
      p2.y = FLOOR - 105; p2.vy = 0;
      g.step(STEP);
    }
    assert.equal(p2.hp, hp, 'a full jump clears the arrow and the blast');
  }
  // L: the blast reads friends too — a mid-range catch blows her up along with the foe
  {
    const g = newGame(viola, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.energy = 100;
    p1.x = 200; p2.x = 400; p2.facing = -1;
    const hp1 = p1.hp, hp2 = p2.hp;
    g.keyDown('KeyL'); run(g, 1.3);
    assert.ok(hp2 - p2.hp > 100, `the blast caught the foe, dealt ${hp2 - p2.hp}`);
    assert.ok(hp1 - p1.hp > 100, `the blast catches her too, took ${hp1 - p1.hp}`);
  }
  // L: point-blank burns her as well — the fuse outlives the cast invuln
  {
    const g = newGame(viola, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.energy = 100;
    p2.x = p1.x + 60; p2.facing = -1;
    const hp1 = p1.hp, hp2 = p2.hp;
    g.keyDown('KeyL'); run(g, 1.2);
    assert.ok(hp2 - p2.hp > 100, `the point-blank blast caught the foe, dealt ${hp2 - p2.hp}`);
    assert.ok(hp1 - p1.hp > 100, `hugging the foe burns her too, took ${hp1 - p1.hp}`);
  }
  // L: a block takes 50% damage
  {
    const g = newGame(viola, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.energy = 100;
    p1.x = 200; p2.x = 480; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyL');
    g.keyDown('ArrowDown');
    run(g, 1.8);
    const taken = hp - p2.hp;
    assert.ok(taken >= 75 && taken <= 85, `blocked fuga deals 50% damage, took ${taken}`);
  }
  // clips: U/I/O/L columns, and the vanish hides mid-warp
  {
    const pf = previewFighter(data, 0);
    pf.attack = { skill: data.skills[2], index: 2, serial: 1, t: .2, emitted: false, shots: 0, burst: 0, hit: new Set(), endure: 0, liftAt: 0, tossAt: 0, hold: -1, anchor: 0 };
    assert.equal(clipFor(pf).col, 0, 'the snip reads column U');
    pf.attack = { skill: data.skills[3], index: 3, serial: 2, t: data.skills[3].start + .1, emitted: false, shots: 0, burst: 0, hit: new Set(), endure: 0, liftAt: 0, tossAt: 0, hold: -1, anchor: 0 };
    assert.ok(violetHidden(pf), 'she is hidden mid-warp');
    assert.equal(clipFor(pf).col, 1, 'the violet reads column I');
    pf.attack = { skill: data.skills[4], index: 4, serial: 3, t: .3, emitted: false, shots: 0, burst: 0, hit: new Set(), endure: 0, liftAt: 0, tossAt: 0, hold: -1, anchor: 0 };
    assert.equal(clipFor(pf).col, 2, 'the record reads column O');
    pf.attack = { skill: data.skills[5], index: 5, serial: 4, t: .3, emitted: false, shots: 0, burst: 0, hit: new Set(), endure: 0, liftAt: 0, tossAt: 0, hold: -1, anchor: 0 };
    assert.equal(clipFor(pf).col, 3, 'the fuga reads column L');
  }
}

// the figure scale has one home; the 128-era 0.58 must never come back (file scan lives in checkSheetScale)

// mana: the donut rolls two flavours (strawberry roots, chocolate frails), the crown sends five
// growing waves, the wink roots slowly, and the world super freezes the clock then roots everyone
{
  const mana = ROSTER.findIndex(c => c.id === 'mana');
  assert.ok(mana >= 0, 'mana is on the roster');
  const data = ROSTER[mana];
  assert.ok(data.view.kind === 'sprite' && data.view.world === '/sprites/mana/world.png', 'the dance sheet is preloaded');
  assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes('/sprites/mana/heart.png'), 'the heart is preloaded');

  // U: the rolled flavour decides the payoff — strawberry roots, chocolate frails
  {
    const g = newGame(mana, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 300; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyU'); run(g, 1.4);
    assert.ok(g.projectiles.every(p => p.fx !== 'donut'), 'the donut flies with a rolled flavour');
    assert.ok(hp - p2.hp > 10, `the donut connected, dealt ${hp - p2.hp}`);
    if (p2.frail > 0) assert.ok(p2.frailBonus === .25 && p2.root === 0, 'the chocolate frail reads +25% and never roots');
    else assert.ok(p2.root > 0, `the strawberry root holds, left ${p2.root}`);
  }
  // U: direct hits pin the exact control numbers (the variant copies the root fields at the cast)
  {
    const g = newGame(mana, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    const straw = { ...data.skills[2], fx: 'donut-straw', knock: 0, root: 2, rootBreak: 0, rootPin: true };
    hit(g, p1, p2, straw, { hit: new Set() });
    assert.ok(p2.root > 1.9 && p2.root <= 2.01, `the strawberry roots two seconds, left ${p2.root}`);
    assert.equal(p2.rootBreak, 0, 'the strawberry root has no hit counter');
    assert.equal(p2.vx, 0, 'the strawberry does not knock back');
    hit(g, p1, p2, straw, { hit: new Set() });
    assert.ok(p2.root > 1.9, 'clean hits never break the strawberry root');
  }
  {
    const g = newGame(mana, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    hit(g, p1, p2, { ...data.skills[2], fx: 'donut-choc', frail: 3.5, frailBonus: .25, knock: 150 }, { hit: new Set() });
    assert.equal(p2.root, 0, 'the chocolate never roots');
    assert.ok(p2.frail > 3, `the chocolate frails 3.5s, left ${p2.frail}`);
    assert.equal(p2.frailBonus, .25, 'the chocolate frail is +25%');
  }
  // the frail bonus really boosts damage by its fraction
  {
    const clean = newGame(at('test-heavy'), at('test-heavy')); const [c1, c2] = clean.fighters; dummy(clean);
    const hp = c2.hp;
    hit(clean, c1, c2, c1.data.skills[0], { hit: new Set() });
    const base = hp - c2.hp;
    const frailed = newGame(at('test-heavy'), at('test-heavy')); const [f1, f2] = frailed.fighters; dummy(frailed);
    f2.frail = 3; f2.frailBonus = .25;
    const hp2 = f2.hp;
    hit(frailed, f1, f2, f1.data.skills[0], { hit: new Set() });
    assert.ok(Math.abs(hp2 - f2.hp - base * 1.25) < 1.5, `frail adds 25% damage, ${base} -> ${hp2 - f2.hp}`);
  }
  // I: five waves connect point-blank for medium damage and shove the victim out
  {
    const g = newGame(mana, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 60; p2.facing = -1;
    const hp = p2.hp, x0 = p2.x;
    g.keyDown('KeyI'); run(g, 2.6);
    assert.equal(p1.combo, 5, 'five waves connect');
    assert.ok(hp - p2.hp > 40 && hp - p2.hp < 95, `the waves land for medium damage, lost ${hp - p2.hp}`);
    assert.ok(p2.x > x0 + 100, `the waves shove hard, moved ${p2.x - x0}`);
  }
  // O: the wink crawls across the stage and roots on contact
  {
    const g = newGame(mana, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 420; p2.facing = -1;
    g.keyDown('KeyO'); run(g, 1.0);
    const shot = g.projectiles.find(p => p.fx === 'wink');
    assert.ok(shot, 'the wink is in the air');
    assert.ok(shot!.vx > 0 && shot!.vx < 300, `the wink crawls, vx ${shot!.vx}`);
    run(g, 1.6);
    assert.ok(p2.root > 0, `the wink roots on contact, left ${p2.root}`);
  }
  // L: the chant freezes the clock and the foe, the pulse roots everyone, two hits shake it off
  {
    const g = newGame(mana, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.energy = p1.energyMax;
    g.keyDown('KeyL'); run(g, .1);
    assert.ok(g.timeStop !== null, 'the chant freezes the world');
    assert.ok(p1.noGain > 4, `the chant locks her gains through the freeze, left ${p1.noGain}`);
    assert.equal(p2.root, 0, 'the pulse waits for the chant');
    const clock = g.time;
    run(g, .5);
    assert.equal(g.time, clock, 'the round clock holds');
    const anim = p2.animTime;
    run(g, .2);
    assert.equal(p2.animTime, anim, 'the frozen foe holds its pose');
    run(g, .7);
    assert.equal(g.timeStop, null, 'the pulse ends the freeze');
    assert.ok(p2.root > 2.5, `the pulse roots three seconds, left ${p2.root}`);
    assert.equal(p2.rootLevel, 'freeze', 'the pulse is the time-stop tier');
    assert.ok(g.effects.some(e => e.type === 'world-heart'), 'the pulse heart shows');
    const pose = p2.animTime;
    run(g, .3);
    assert.equal(p2.animTime, pose, 'the frozen pose holds');
    // the pulse stagger has run out by now: the locks below are the root's, not the hit's
    assert.equal(g.canAttack(p2, 0), false, 'the freeze locks attacks');
    assert.equal(g.canAttack(p2, 2), false, 'the freeze locks specials');
    hit(g, p1, p2, p1.data.skills[0], { hit: new Set() });
    hit(g, p1, p2, p1.data.skills[0], { hit: new Set() });
    assert.ok(p2.root > 0, 'her root ignores clean hits until the clock lifts it');
  }
  // clips: the cast reads special L, the chant reads the dance sheet, the pulse holds the last pose
  {
    const pf = previewFighter(data, 0);
    pf.attack = { skill: data.skills[5], index: 5, serial: 1, t: .1, emitted: false, shots: 0, burst: 0, hit: new Set(), endure: 0, liftAt: 0, tossAt: 0, hold: -1, anchor: 0 };
    assert.equal(clipFor(pf).sheet, 'special', 'the cast reads the special sheet');
    assert.equal(clipFor(pf).col, 3, 'the cast reads column L');
    pf.attack = { skill: data.skills[5], index: 5, serial: 2, t: .7, emitted: false, shots: 0, burst: 0, hit: new Set(), endure: 0, liftAt: 0, tossAt: 0, hold: -1, anchor: 0 };
    assert.equal(clipFor(pf).sheet, 'world', 'the chant reads the dance sheet');
    assert.ok(clipFor(pf).row === 0 || clipFor(pf).row === 1, 'the chant cycles the dance rows');
    pf.attack = { skill: data.skills[5], index: 5, serial: 3, t: 1.4, emitted: false, shots: 0, burst: 0, hit: new Set(), endure: 0, liftAt: 0, tossAt: 0, hold: -1, anchor: 0 };
    assert.deepEqual([clipFor(pf).sheet, clipFor(pf).col, clipFor(pf).row], ['world', 0, 2], 'the pulse holds the final pose');
    pf.attack = { skill: data.skills[4], index: 4, serial: 4, t: .6, emitted: false, shots: 0, burst: 0, hit: new Set(), endure: 0, liftAt: 0, tossAt: 0, hold: -1, anchor: 0 };
    assert.equal(clipFor(pf).col, 2, 'the wink reads column O');
    pf.attack = { skill: data.skills[3], index: 3, serial: 5, t: .5, emitted: false, shots: 0, burst: 0, hit: new Set(), endure: 0, liftAt: 0, tossAt: 0, hold: -1, anchor: 0 };
    assert.equal(clipFor(pf).col, 1, 'the crown reads column I');
  }
}

// aya: the gauge charges per the spec and the song spends it for tempo; the chop roots against
// one clean hit, the wrench dash knocks down, and the flash super refreshes cooldowns and halves them
{
  const aya = ROSTER.findIndex(c => c.id === 'aya');
  assert.ok(aya >= 0, 'aya is on the roster');
  const data = ROSTER[aya];
  assert.ok(data.gauge && data.gauge.max === 100 && data.gauge.head === true, 'the gauge floats over her head');
  const ayaGame = newGame(aya, at('test-heavy'));
  assert.equal(ayaGame.fighters[0].energyMax, 150, 'the meter caps at the super cost');

  // gauge: taking and blocking charge the defender, dealing charges the attacker
  {
    const g = newGame(aya, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 90;
    hit(g, p2, p1, { ...data.skills[0], damage: 10 }, { hit: new Set() });
    assert.equal(p1.gauge, 5, `taking a hit charges 5, got ${p1.gauge}`);
    assert.equal(p2.gauge, 0, 'the attacker without a spec gains nothing');
  }
  {
    const g = newGame(aya, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x - 90; p1.facing = -1;
    g.keyDown('KeyS'); run(g, .1);
    hit(g, p2, p1, { ...data.skills[1], damage: 10 }, { hit: new Set() });
    assert.ok(p1.gauge === .75, `blocking charges .75, got ${p1.gauge}`);
    g.keyUp('KeyS');
  }
  {
    const g = newGame(aya, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 90; p2.facing = 1;
    hit(g, p1, p2, { ...data.skills[0], damage: 10 }, { hit: new Set() });
    assert.equal(p1.gauge, 1.5, `dealing a hit charges 1.5, got ${p1.gauge}`);
    hit(g, p1, p2, { ...data.skills[3], damage: 10 }, { hit: new Set() });
    assert.equal(p1.gauge, 1.5, `the song itself never charges the gauge, got ${p1.gauge}`);
  }
  // the song: an empty bar keeps the slow tempo, a full bar doubles it; the bar is spent on the first swing
  {
    const g = newGame(aya, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 500;
    g.keyDown('KeyI'); run(g, .45);
    assert.ok(p1.attack?.skill.fx === 'sing', 'the song started');
    const emptyInterval = p1.attack?.skill.interval;
    assert.ok(Math.abs((emptyInterval ?? 0) - .30) < .001, `empty bar sings at .30, got ${emptyInterval}`);
    assert.equal(p1.gauge, 0, 'the song spends the whole gauge');
    run(g, 4.9);
    assert.ok(p1.attack === null, `the song releases with the last wave, t=5.35 attack=${p1.attack ? 'live' : 'done'}`);
    g.keyUp('KeyI');
  }
  {
    const g = newGame(aya, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.gauge = 100;
    p2.x = p1.x + 500;
    g.keyDown('KeyI'); run(g, .45);
    assert.ok(Math.abs((p1.attack?.skill.interval ?? 1) - .13) < .001, `a full bar sings at .13, got ${p1.attack?.skill.interval}`);
    g.keyUp('KeyI'); run(g, 6);
  }
  // the song can be jump-cancelled one second in, not before
  {
    const g = newGame(aya, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 500;
    g.keyDown('KeyI'); run(g, .8);
    g.keyDown('KeyW'); run(g, .1); g.keyUp('KeyW');
    assert.ok(p1.attack !== null && p1.attack.skill.fx === 'sing', 'a jump before one second does not cancel');
    run(g, .4);
    g.keyDown('KeyW'); run(g, .1); g.keyUp('KeyW');
    assert.ok(p1.attack === null, 'the jump past one second cancels the song');
    assert.ok(p1.vy < 0 || p1.y < FLOOR, 'the cancel hops');
  }
  // the flash: repel, a no-cooldown window that bans energy gains, full cooldowns when it ends
  {
    const g = newGame(aya, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.energy = 150;
    p2.x = p1.x + 120;
    p1.cooldowns[2] = 3;
    g.keyDown('KeyL'); run(g, 1.8); g.keyUp('KeyL');
    assert.ok(p1.attack === null || p1.attack.skill.fx !== 'flash', 'the flash played out');
    assert.ok(p2.x > p1.x + 150, `the flash repelled, foe at ${p2.x}`);
    assert.ok(p1.cooldowns[2] > 0, 'the window does not wipe cooldowns');
    assert.ok(g.canAttack(p1, 2), 'skills ignore cooldowns inside the window');
    assert.ok(p1.braced > 0, 'the encore braces her');
    assert.ok(g.flash < .4, `the flash is a blink, got ${g.flash}`);
    assert.ok(p1.energy < 5, `the cast spends the bar, got ${p1.energy}`);
    const banked = p1.energy;
    gainEnergy(p1, 30);
    assert.equal(p1.energy, banked, 'the window bans energy gains');
    g.keyDown('KeyU'); run(g, .3); g.keyUp('KeyU');
    assert.ok(p1.cooldowns[2] > 5.5, `a window cast still lands on its full cd, got ${p1.cooldowns[2]}`);
    run(g, 4.9);
    assert.ok(p1.cooldowns[2] > 5.4, `the window end starts full cooldowns, got ${p1.cooldowns[2]}`);
  }
}

// misaki (一人二役): 米歇尔 opens; each O swaps to the other form on a shared wait; each form keeps its own
// cooldowns; the bear's flight carries a body, the missiles dive onto the locked mark, the head bounces and
// rolls, the parade ends on a knockdown; 美咲's dash cuts a windup short and the bag yanks four times.
{
  const mi = at('misaki');
  const data = ROSTER[mi];
  assert.ok(data.forms, 'misaki has two forms');
  assert.equal(data.forms!.alt.skills.length, 6, 'the alt form has six moves');
  // The wire names an alt move by its place after the base six, and reads it back to the same object.
  const altU = data.forms!.alt.skills[2];
  assert.equal(dec(enc(altU, data)), altU, 'an alt-form move survives the wire');
  // O: the head flies, the form flips, the new O waits; the other form's cooldowns were parked and keep cooling.
  {
    const g = newGame(mi, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 300 * p1.facing;
    assert.equal(p1.form, 0, 'the match opens on 米歇尔');
    p1.queue.push({ index: 2, ttl: .18 });
    run(g, 2);
    const parkedU = p1.cooldowns[2];
    assert.ok(parkedU > 0, 'the flight is on its cooldown');
    // The hop carried her forward; put her back so the head has the stage to bounce on.
    p1.x = 260; p1.facing = 1; p2.x = 900;
    p1.queue.push({ index: 4, ttl: .18 });
    run(g, .35);
    assert.equal(p1.form, 1, 'the head throw turns her into 美咲');
    assert.ok(violetHidden(p1), 'the change happens under the cloud, the body is not drawn');
    assert.ok(g.effects.some(e => e.type === 'misaki-cloud'), 'the costume cloud covers the change');
    assert.ok(g.projectiles.some(p => p.fx === 'bear-head'), 'the head is thrown');
    assert.equal(skillsOf(p1)[4].fx, 'black-suits', 'the move list is 美咲s');
    assert.ok(p1.cooldowns[4] > 5, `the new O starts the shared wait, ${p1.cooldowns[4]}`);
    assert.ok(p1.formCds[2] > 0 && p1.formCds[2] < parkedU, 'the parked flight cooldown keeps cooling');
    let bounced = 0;
    for (let i = 0; i < 240; i++) { run(g, STEP); bounced = Math.max(bounced, g.projectiles.find(p => p.fx === 'bear-head')?.bounces ?? 0); }
    assert.equal(bounced, 2, 'the head bounces twice, then rolls');
    p1.queue.push({ index: 4, ttl: .18 });
    run(g, .5);
    assert.equal(p1.form, 1, 'the shared wait holds the swap back');
    run(g, 6);
    p1.queue.push({ index: 4, ttl: .18 });
    run(g, .5);
    assert.ok(violetHidden(p1), 'she is out of sight behind the curtain');
    run(g, .6);
    assert.equal(p1.form, 0, 'the curtain opens on 米歇尔');
  }
  // U: the carry lifts the body and sets it down knocked down.
  {
    const g = newGame(mi, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 90 * p1.facing; p2.facing = (-p1.facing) as 1 | -1;
    const hp = p2.hp;
    p1.queue.push({ index: 2, ttl: .18 });
    run(g, .7);
    assert.ok(p2.y < FLOOR - 60, `the carry lifts them, y ${p2.y}`);
    run(g, 1.2);
    assert.ok(hp - p2.hp >= 60, `the landing pays the grab, lost ${hp - p2.hp}`);
    assert.ok(p2.knocked > 0 || p2.downTime > 0 || p2.y >= FLOOR - 1, 'the landing puts them down');
    assert.equal(p1.y, FLOOR, 'she lands on the floor');
  }
  // The big unit pays when she is hit or misses, never on her own swing: a missed J holds a little longer,
  // a J that lands ends on time; her body is wider to hit; she jumps lower and back-dodges less often.
  {
    const g = newGame(mi, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p1.facing = 1; p2.x = 900;
    const tune = data.forms!.base;
    let steps = 0;
    p1.queue.push({ index: 0, ttl: .18 });
    run(g, STEP);
    while (p1.attack && steps < 200) { run(g, STEP); steps++; }
    const missed = (steps + 1) * STEP;
    p2.x = p1.x + 70; p2.facing = -1;
    run(g, .5);
    steps = 0;
    p1.queue.push({ index: 0, ttl: .18 });
    run(g, STEP);
    while (p1.attack && steps < 200) { run(g, STEP); steps++; }
    const landed = (steps + 1) * STEP;
    assert.ok(missed - data.skills[0].duration > (tune.whiff ?? 0) * .8, `a missed paw holds longer, ${missed.toFixed(3)}`);
    // The landed one only runs past its duration by the hitstop freeze, never by the whiff hold.
    assert.ok(landed < missed, `a paw that lands is not held for the whiff, ${landed.toFixed(3)} vs ${missed.toFixed(3)}`);
    assert.ok((tune.girth ?? 0) > 0 && (tune.jump ?? 1) < 1 && (tune.dodgeCd ?? 1) > 1, 'the bear is a big body: wider, lower jump, slower dodge');
    assert.ok(jumpMul(p1) < 1, 'the bear jumps lower');
    p1.form = 1;
    assert.equal(jumpMul(p1), 1, '美咲 jumps like anyone');
  }
  // U, missed: nobody in reach, so she hops — and lands on whoever stands at the end of the hop.
  {
    const g = newGame(mi, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p1.facing = 1; p2.x = 300 + FLIGHT_HOP; p2.facing = -1;
    const hp = p2.hp;
    p1.queue.push({ index: 2, ttl: .18 });
    run(g, 1);
    assert.ok(hp - p2.hp >= 20, `the landing squashes the body under her, lost ${hp - p2.hp}`);
  }
  // I: four missiles; a body that stays on the mark eats them, one that walks off does not.
  {
    const g = newGame(mi, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 280 * p1.facing;
    const hp = p2.hp;
    p1.queue.push({ index: 3, ttl: .18 });
    run(g, .8);
    assert.equal(g.projectiles.filter(p => p.fx === 'happy-missile').length, 4, 'four missiles go up');
    run(g, 1);
    assert.ok(hp - p2.hp >= 30, `the missiles land on the mark, lost ${hp - p2.hp}`);
    const g2 = newGame(mi, at('test-heavy')); const [q1, q2] = g2.fighters; dummy(g2);
    q2.x = q1.x + 280 * q1.facing;
    const hp2 = q2.hp;
    q1.queue.push({ index: 3, ttl: .18 });
    run(g2, .35);
    q2.x += 220 * q1.facing;
    run(g2, 1.2);
    assert.equal(q2.hp, hp2, 'walking off the mark clears them');
  }
  // L (米歇尔乐园): the little ones are quiet, the giant knocks down.
  {
    const g = newGame(mi, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 200 * p1.facing;
    gainEnergy(p1, 300);
    const hp = p2.hp;
    p1.queue.push({ index: 5, ttl: .18 });
    run(g, 4);
    assert.ok(hp - p2.hp >= 120, `the parade and the giant land, lost ${hp - p2.hp}`);
  }
  // 美咲 U: a foe winding up a special has it cut and put back on cooldown.
  {
    const g = newGame(mi, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.form = 1;
    p2.x = p1.x + 150 * p1.facing; p2.facing = (-p1.facing) as 1 | -1;
    p1.queue.push({ index: 2, ttl: .18 });
    run(g, .05);
    const s = p2.data.skills[3];
    p2.attack = { skill: s, index: 3, serial: 99, t: 0, emitted: false, shots: 0, burst: 0, hit: new Set<number>(), endure: 0, liftAt: 0, tossAt: 0, hold: -1, anchor: p2.x };
    p2.cooldowns[3] = 0;
    run(g, .25);
    assert.ok(p2.cooldowns[3] >= s.cd * .9, `the cut move goes back on cooldown, ${p2.cooldowns[3]}`);
  }
  // 美咲 I: the hand is one of the three, and it lands.
  {
    const g = newGame(mi, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.form = 1;
    p2.x = p1.x + 90 * p1.facing; p2.facing = (-p1.facing) as 1 | -1;
    const hp = p2.hp;
    p1.queue.push({ index: 3, ttl: .18 });
    run(g, .2);
    assert.ok([0, 1, 2].includes(p1.attack?.mode ?? -1), 'a hand is rolled');
    run(g, .6);
    assert.ok(p2.hp < hp, 'the hand lands');
  }
  // 美咲 L: the bag catches, three yanks and the tear.
  {
    const g = newGame(mi, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.form = 1;
    gainEnergy(p1, 300);
    p2.x = p1.x + 160 * p1.facing;
    const hp = p2.hp;
    p1.queue.push({ index: 5, ttl: .18 });
    run(g, 2.4);
    assert.ok(hp - p2.hp >= 120, `three yanks and the tear land, lost ${hp - p2.hp}`);
  }
}

// kokoro: the cartwheel flips once, the cruise caps at twelve segments with the tail at a
// fifth strength, the juggle ball is a
// mortal pinball that flies on two axes, and the smile waves root against two clean hits
{
  const kokoro = ROSTER.findIndex(c => c.id === 'kokoro');
  assert.ok(kokoro >= 0, 'kokoro is on the roster');
  const data = ROSTER[kokoro];
  assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes('/sprites/kokoro/ship.png'), 'the ship is preloaded');
  assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes('/sprites/kokoro/ball.png'), 'the ball is preloaded');
  assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes('/sprites/kokoro/wave.png'), 'the wave is preloaded');

  // U: holding the cast key keeps the line, the opposite key flips once, a second reversal is refused
  {
    const g = newGame(kokoro, at('test-heavy')); const [p1] = g.fighters; dummy(g);
    const facing = p1.facing;
    g.keyDown('KeyD'); g.keyDown('KeyU'); run(g, .25);
    assert.equal(p1.facing, facing, 'the cartwheel holds its line with the cast direction held');
    g.keyUp('KeyD'); g.keyDown('KeyA'); run(g, .2);
    assert.equal(p1.facing, -facing, 'the cartwheel flips against the held key');
    g.keyUp('KeyA'); g.keyDown('KeyD'); run(g, .35);
    assert.equal(p1.facing, -facing, 'the second reversal is refused');
    g.keyUp('KeyD');
  }
  // I: the cruise rides across, shoves the body along, and stops at twelve segments
  {
    const g = newGame(kokoro, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 240; p2.facing = -1;
    const hp = p2.hp, x0 = p2.x;
    g.keyDown('KeyI'); run(g, .4);
    const ship = g.projectiles.find(p => p.fx === 'smile-ship');
    assert.ok(ship, 'the cruise launches');
    // The string lands a dozen hitstop freezes on the way, so the exit needs extra wall time.
    run(g, 3);
    assert.equal(g.projectiles.filter(p => p.fx === 'smile-ship' && p.life > 0).length, 0, 'the cruise exits the stage');
    assert.ok(g.totalHits[p1.id] >= 2, `the cruise lands its segments, landed ${g.totalHits[p1.id]}`);
    assert.ok(g.totalHits[p1.id] <= 12, `twelve segments cap it, landed ${g.totalHits[p1.id]}`);
    assert.ok(hp - p2.hp > 20, `the segments deal damage, lost ${hp - p2.hp}`);
    assert.ok(p2.x > x0 + 60, `the hull shoves the body along, moved ${p2.x - x0}`);
  }
  // O: the toss leaves at an angle, a wall sends it back faster, and an enemy shot pops it
  {
    const g = newGame(kokoro, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    g.keyDown('KeyO'); run(g, .35);
    const ball = g.projectiles.find(p => p.fx === 'juggle-ball');
    assert.ok(ball, 'the ball is tossed');
    assert.ok(ball!.vy !== 0, `the toss leaves at an angle, vy ${ball!.vy}`);
    const vx0 = ball!.vx;
    const sp0 = Math.hypot(ball!.vx, ball!.vy);
    let turned = false;
    for (let i = 0; i < 240 && !turned; i++) {
      run(g, STEP);
      turned = Math.sign(ball!.vx) !== Math.sign(vx0);
    }
    assert.ok(turned, 'the ball comes back off a wall');
    const sp1 = Math.hypot(ball!.vx, ball!.vy);
    assert.ok(sp1 > sp0 * 1.19, `every bounce speeds the ball up 20%, ${sp0.toFixed(1)} -> ${sp1.toFixed(1)}`);
    // Drop a hostile shot just ahead of the ball's motion, inside the 25px cancel window.
    const hostile = {
      owner: p2.id, x: ball!.x + Math.sign(ball!.vx) * 8, y: ball!.y, vx: 0, vy: 0, life: 2, age: 0,
      skill: p2.data.skills[0], color: '#b7ff6e', radius: 17, size: 62, fx: 'orb',
      attack: { skill: p2.data.skills[0], index: 0, serial: 1, t: .1, emitted: false, shots: 0, burst: 0, hit: new Set<number>(), endure: 0, liftAt: 0, tossAt: 0, hold: -1, anchor: 0 },
      hit: new Set<number>(), trail: [] as { x: number; y: number }[],
    };
    g.projectiles.push(hostile);
    run(g, .1);
    assert.equal(g.projectiles.filter(p => p.fx === 'juggle-ball' && p.life > 0).length, 0, 'an enemy shot pops the ball');
  }
  // L: three waves hit, root, and the default break rule lifts the root on the second clean hit
  {
    const g = newGame(kokoro, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 260; p2.facing = -1;
    p1.energy = p1.energyMax;
    const hp = p2.hp;
    g.keyDown('KeyL'); run(g, .45);
    assert.ok(p1.energy < 1, `the super spends the bar, left ${p1.energy}`);
    // The first wave lands around .7 — catch the pulse while it is still swelling.
    run(g, .35);
    const pulse = g.effects.find(e => e.type === 'smile-pulse');
    assert.ok(pulse, 'a wave hit stamps a smile pulse on the victim');
    assert.ok(Math.abs((pulse!.radius ?? 0) - 271.5) < .01, `the pulse swells to 150% of her height, saw ${pulse!.radius}`);
    run(g, .6);
    assert.ok(p2.root > 0, `the wave roots on contact, left ${p2.root}`);
    assert.ok(p2.root <= 3.01, `the root is the three-second tier, left ${p2.root}`);
    assert.ok(hp - p2.hp > 20, `the waves deal damage too, lost ${hp - p2.hp}`);
    hit(g, p1, p2, p1.data.skills[0], { hit: new Set() });
    assert.ok(p2.root > 0, 'one clean hit does not break the root');
    run(g, .35);
    hit(g, p1, p2, p1.data.skills[0], { hit: new Set() });
    assert.equal(p2.root, 0, 'two clean hits break the root');
  }
  // clips: the four specials read their own special columns
  {
    const pf = previewFighter(data, 0);
    pf.attack = { skill: data.skills[2], index: 2, serial: 1, t: .5, emitted: false, shots: 0, burst: 0, hit: new Set(), endure: 0, liftAt: 0, tossAt: 0, hold: -1, anchor: 0 };
    assert.equal(clipFor(pf).sheet, 'special', 'the cartwheel reads the special sheet');
    assert.equal(clipFor(pf).col, 0, 'the cartwheel reads column U');
    pf.attack = { skill: data.skills[5], index: 5, serial: 2, t: .5, emitted: false, shots: 0, burst: 0, hit: new Set(), endure: 0, liftAt: 0, tossAt: 0, hold: -1, anchor: 0 };
    assert.equal(clipFor(pf).col, 3, 'the wave reads column L');
  }
}

// kasumi: 星星贴纸 tie the four moves together. The rain chains and leaves at most two stickers per cast; a foe who
// stands on one tears it; the circle pulls them in for damage; the hug sticks one on the head instead of rooting; the
// wish turns every sticker into a lead star and follows a head-marked target through the prayer.
{
  const kasumi = ROSTER.findIndex(c => c.id === 'kasumi');
  assert.ok(kasumi >= 0, 'kasumi is on the roster');
  const data = ROSTER[kasumi];
  assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes('/sprites/kasumi/star.png'), 'the star prop is preloaded');

  // U: the lane catches a standing target many times — the stars chain, they do not knock back
  {
    const g = newGame(kasumi, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 180; p2.facing = -1;
    const hp = p2.hp;
    g.attack(p1, 2); run(g, 2.0);
    assert.ok(g.projectiles.every(p => p.fx !== 'star'), 'the stars are all gone after the rain');
    assert.ok(p1.combo >= 6, `the rain chains, combo ${p1.combo}`);
    assert.ok(hp - p2.hp > 45 && hp - p2.hp < 115, `the rain lands for chip damage, lost ${hp - p2.hp}`);
    assert.ok(p2.x >= p1.x + 170, 'the rain never drags the victim back');
    assert.ok(kasumiStickers(p1).length <= 2, 'one rain leaves at most two stickers');
  }
  // U into an empty lane: two stickers; the floor holds five at most; standing on one tears it
  {
    const g = newGame(kasumi, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 200; p1.facing = 1; p2.x = 900; p2.facing = -1;
    g.attack(p1, 2); run(g, 2.0);
    assert.equal(kasumiStickers(p1).length, 2, 'a missed rain leaves two stickers');
    assert.equal(g.effects.filter(e => e.type === 'kasumi-sticker' && e.fighter === p1.id).length, 2, 'each sticker is drawn');
    for (let i = 0; i < 2; i++) { p1.x = 330 + i * 130; p1.facing = 1; p1.cooldowns[2] = 0; g.attack(p1, 2); run(g, 2.0); }
    assert.equal(kasumiStickers(p1).length, 5, 'the floor holds five stickers at most');
    const m = kasumiStickers(p1)[0];
    p2.x = m.v!; p2.y = FLOOR;
    run(g, .05);
    assert.equal(kasumiStickers(p1).length, 4, 'a foe standing on a sticker tears it');
    assert.ok(g.effects.some(e => e.type === 'kasumi-tear'), 'the tear shows');
  }
  // I: the circle pulls in nearby stickers, ten damage each; without any it is the plain strike
  {
    const strike = (stickers: number) => {
      const g = newGame(kasumi, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
      p1.x = 300; p1.facing = 1; p2.x = 380; p2.facing = -1;
      for (let i = 0; i < stickers; i++) addMod(p1, 'sticker', 8, { tag: 'k' + (i + 1), v: 200 + i * 30, acc: i + 1 });
      const hp = p2.hp, x0 = p2.x;
      g.attack(p1, 3); run(g, 1.2);
      return { dmg: hp - p2.hp, moved: p2.x - x0, left: kasumiStickers(p1).length, g };
    };
    const plain = strike(0), full = strike(3);
    assert.ok(plain.dmg > 35 && plain.dmg < 62, `the plain circle lands once, lost ${plain.dmg}`);
    assert.ok(plain.moved > 50, `the circle shoves hard, moved ${plain.moved}`);
    assert.ok(full.dmg - plain.dmg > 20 && full.dmg - plain.dmg < 42, `three stickers add thirty, ${full.dmg - plain.dmg}`);
    assert.equal(full.left, 0, 'the stickers are spent');
  }
  // O: six nuzzles, no root, and a sticker on the head that lasts eight seconds
  {
    const g = newGame(kasumi, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 90; p2.facing = -1;
    const hp = p2.hp;
    g.attack(p1, 4); run(g, 1.6);
    assert.equal(p1.combo, 6, `six nuzzles connect, combo ${p1.combo}`);
    assert.ok(hp - p2.hp > 55, `the hug dealt ${hp - p2.hp}`);
    assert.equal(p2.root, 0, 'the hug no longer roots');
    const mark = kasumiMark(p2, p1);
    assert.ok(mark && mark.left > 6 && mark.left <= 8, `the head sticker holds, left ${mark?.left}`);
    run(g, .05);
    assert.ok(g.effects.some(e => e.type === 'kasumi-tag' && e.follow === p2.id), 'the head sticker is drawn on them');
  }
  // L: the prayer marks the spot, then the star bypasses guard and stuns without a hit counter
  {
    const g = newGame(kasumi, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 200; p2.facing = -1;
    g.keyDown('ArrowDown'); run(g, .1);
    assert.ok(p2.blocking, 'the target is holding guard');
    const guard = p2.guard;
    p1.energy = p1.energyMax;
    g.attack(p1, 5); run(g, .4);
    assert.ok(g.effects.some(e => e.type === 'kasumi-mark'), 'the prayer pins a landing tell');
    assert.ok(g.effects.some(e => e.type === 'kasumi-sky'), 'the constellation is up');
    assert.equal(g.projectiles.some(p => p.fx === 'kasumi-fall'), false, 'the star waits for the prayer');
    run(g, .65);
    const fall = g.projectiles.find(p => p.fx === 'kasumi-fall');
    assert.ok(fall, 'the star drops after the prayer');
    assert.ok(fall!.vx > 0 && fall!.x < p2.x, 'the star rides the rain diagonal from up-left');
    assert.equal(g.projectiles.filter(p => p.fx === 'kasumi-lead').length, 0, 'no stickers, no lead stars');
    const hp = p2.hp;
    run(g, .9);
    assert.ok(g.projectiles.every(p => p.fx !== 'kasumi-fall'), 'the star landed and burst');
    assert.ok(g.effects.some(e => e.type === 'kasumi-burst'), 'the landing shows');
    assert.ok(g.effects.some(e => e.type === 'kasumi-crater'), 'the crater stays a while');
    run(g, 1.0);
    assert.ok(hp - p2.hp > 150, `the star dealt ${hp - p2.hp}`);
    assert.equal(p2.guard, guard, 'the giant star bypasses the guard meter');
    assert.ok(p2.root > 1 && p2.root <= 3.01, `the stun holds three seconds, left ${p2.root}`);
    assert.equal(p2.rootBreak, 0, 'the stun has no hit counter');
  }
  // L with stickers and a head mark: every one becomes a lead star; the landing follows the marked target
  {
    const g = newGame(kasumi, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 200; p1.facing = 1; p2.x = 420; p2.facing = -1;
    g.keyDown('ArrowDown'); run(g, .1);
    assert.ok(p2.blocking, 'the marked target is holding guard');
    const guard = p2.guard;
    for (let i = 0; i < 3; i++) addMod(p1, 'sticker', 8, { tag: 'k' + (i + 1), v: 120 + i * 20, acc: i + 1 });
    addMod(p2, 'starmark', 8, { from: p1.id });
    p1.energy = p1.energyMax;
    const hp = p2.hp;
    g.attack(p1, 5); run(g, .3);
    assert.equal(kasumiStickers(p1).length, 0, 'the stickers go up');
    assert.equal(kasumiMark(p2, p1), undefined, 'the head sticker goes up too');
    p2.x = 700;
    run(g, .75);
    assert.equal(g.projectiles.filter(p => p.fx === 'kasumi-lead').length, 4, 'four stickers, four lead stars');
    const fall = g.projectiles.find(p => p.fx === 'kasumi-fall')!;
    assert.ok(Math.abs(fall.x + fall.vx * ((FLOOR - 70 - fall.y) / fall.vy) - 700) < 2, 'the landing followed the marked target');
    run(g, 1.9);
    assert.ok(hp - p2.hp > 210, `leads and star dealt ${hp - p2.hp}`);
    assert.equal(p2.guard, guard, 'the lead stars bypass the guard meter too');
    assert.ok(p2.root > 1, 'the star roots');
  }
  // clips: the rain reads U, the hug reads O, the prayer reads L
  {
    const pf = previewFighter(data, 0);
    pf.attack = { skill: data.skills[2], index: 2, serial: 1, t: .3, emitted: false, shots: 1, burst: 0, hit: new Set(), endure: 0, liftAt: 0, tossAt: 0, hold: -1, anchor: 0 };
    assert.equal(clipFor(pf).col, 0, 'the rain reads column U');
    pf.attack = { skill: data.skills[4], index: 4, serial: 2, t: .5, emitted: false, shots: 2, burst: 0, hit: new Set(), endure: 0, liftAt: 0, tossAt: 1, hold: 3, anchor: 0 };
    assert.equal(clipFor(pf).col, 2, 'the hug reads column O');
    pf.attack = { skill: data.skills[5], index: 5, serial: 3, t: .5, emitted: false, shots: 1, burst: 0, hit: new Set(), endure: 0, liftAt: 0, tossAt: 0, hold: -1, anchor: 0 };
    assert.equal(clipFor(pf).col, 3, 'the prayer reads column L');
  }
  // Every picture draws and restores the canvas.
  {
    let depth = 0;
    const methods = new Map<string, (...args: unknown[]) => unknown>();
    const ctx = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
      get(o, key: string) {
        if (key in o) return o[key];
        if (!methods.has(key)) methods.set(key, (...args: unknown[]) => {
          for (const value of args) if (typeof value === 'number') assert.ok(Number.isFinite(value), `Kasumi ${key} stays finite`);
          if (key === 'save') depth++;
          if (key === 'restore') depth--;
          if (key === 'arc') assert.ok(Number(args[2]) >= 0, 'Kasumi arc radius');
          if (key === 'ellipse') assert.ok(Number(args[2]) >= 0 && Number(args[3]) >= 0, 'Kasumi ellipse radii');
          if (key === 'createLinearGradient' || key === 'createRadialGradient') return { addColorStop() {} };
        });
        return methods.get(key);
      },
    }) as unknown as CanvasRenderingContext2D;
    const types = ['star-pop', 'hug', 'kasumi-sticker', 'kasumi-tear', 'kasumi-fly', 'kasumi-ring', 'kasumi-poppa', 'kasumi-hug', 'kasumi-slap',
      'kasumi-tag', 'kasumi-night', 'kasumi-sky', 'kasumi-rise', 'kasumi-mark', 'kasumi-beat', 'kasumi-lead-pop', 'kasumi-burst',
      'kasumi-crater', 'kasumi-lit', 'kasumi-impact'];
    for (const lite of [false, true]) for (const dir of [-1, 1]) for (const type of types) {
      for (let i = 0; i <= 24; i++) {
        const e = { type, x: 450, y: FLOOR, color: '#FF5522', max: 1.3, life: 1.3 - i * 1.3 / 24, radius: 190, dir, n: i % 7, hit: i % 2 === 0, t0: .9, tx: 160, ty: -200, fighter: i % 3 ? 0 : -1 };
        assert.ok(drawKasumiFx(ctx, e, lite), `Kasumi draws ${type}`);
        assert.equal(depth, 0, 'Kasumi restores the canvas after ' + type);
      }
    }
    for (const fx of ['star', 'kasumi-lead', 'kasumi-fall']) for (let i = 0; i <= 10; i++) {
      const p = { fx, x: 300, y: 100 + i * 30, vx: 220, vy: 620, age: i * .1, size: fx === 'kasumi-fall' ? 480 : 46 } as unknown as Parameters<typeof drawKasumiShot>[1];
      assert.ok(drawKasumiShot(ctx, p, i % 2 === 0), `Kasumi draws the ${fx} shot`);
      assert.equal(depth, 0, 'Kasumi restores the canvas after the shot');
    }
  }
}

// yukina: the firebird burns twice per pillar and floats, the rose reflects melee for a window,
// the summit wave damages and flings the whole stage, and the shout pays on expiry
{
  const yukina = ROSTER.findIndex(c => c.id === 'yukina');
  assert.ok(yukina >= 0, 'yukina is on the roster');
  const data = ROSTER[yukina];
  // U: four pillars, two ahead and two behind, each burning a standing body twice
  {
    const g = newGame(yukina, at('test-ranged')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 170; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyU'); run(g, .5);
    const pillars = g.projectiles.filter(p => p.fx === 'firebird');
    assert.equal(pillars.length, 4, 'four pillars erupt');
    assert.equal(pillars.filter(p => p.x > p1.x).length, 2, 'two pillars ahead');
    assert.equal(pillars.filter(p => p.x < p1.x).length, 2, 'two pillars behind');
    run(g, .5);
    assert.ok(hp - p2.hp >= 30, `two burns landed, dealt ${hp - p2.hp}`);
    assert.ok(p2.y < FLOOR - 1 || p2.stun > 0, 'the burn floats the victim');
  }
  // I: the bloom shoves, arms the thorns, melee comes back at the attacker, then lifts
  {
    const g = newGame(yukina, at('test-ranged')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 120; p2.facing = -1;
    g.keyDown('KeyI'); run(g, .55);
    assert.ok(p1.rose > 5, `the thorn window is armed, left ${p1.rose}`);
    assert.ok(Math.abs(p1.thorns - .3) < 1e-9, `the thorns reflect 30%, saw ${p1.thorns}`);
    assert.ok(Math.abs(p2.x - p1.x) > 120, `the bloom shoves, gap ${Math.abs(p2.x - p1.x)}`);
    const hp2 = p2.hp;
    hit(g, p2, p1, p2.data.skills[0], { hit: new Set() });
    assert.ok(p2.hp < hp2, 'melee against the thorns costs the attacker');
    run(g, 6.2);
    assert.equal(p1.rose, 0, 'the petal window expires');
    assert.equal(p1.thorns, 0, 'the thorns lift with the petals');
  }
  // O: the wave damages and flings a distant opponent to the wall
  {
    const g = newGame(yukina, at('test-ranged')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 400; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyO'); run(g, .7);
    assert.ok(p2.x > X_MAX - 40, `the wave flings to the wall, x ${p2.x}`);
    assert.equal(hp - p2.hp, data.skills[4].damage, 'the wave deals its listed damage');
    assert.ok(p2.knocked > 0 || p2.y < FLOOR - 1, 'the fling knocks down');
  }
  // L: the buff boosts the jab, then the backlash bills 10% of max health
  {
    const g = newGame(yukina, at('test-ranged')); const [p1, p2] = g.fighters; dummy(g);
    p1.energy = p1.energyMax;
    g.keyDown('KeyL'); run(g, .8);
    assert.ok(p1.shout > 6.5, `the buff is running, left ${p1.shout}`);
    assert.ok(p1.noGain > 6, `the seal locks gains for the window, left ${p1.noGain}`);
    const hp2 = p2.hp;
    hit(g, p1, p2, p1.data.skills[0], { hit: new Set() });
    assert.ok(Math.abs(hp2 - p2.hp - 26 * 2.5) < .05, `the shout boosts the jab, dealt ${hp2 - p2.hp}`);
    assert.ok(p1.poise > 6, `the shout keeps her armoured, left ${p1.poise}`);
    const hp1 = p1.hp;
    run(g, 8);
    assert.equal(p1.shout, 0, 'the seal snaps shut');
    assert.equal(hp1 - p1.hp, 100, `the backlash costs 10% max health, lost ${hp1 - p1.hp}`);
  }
}

// A pin + control move is only data. The kernel does not grow a branch for the new fx name.
{
  const g = newGame(); const [p1, p2] = g.fighters; dummy(g);
  p2.x = p1.x + 80; p2.facing = -1;
  addMod(p2, 'debt', 2, { acc: 0 });
  const pin = skill(2, 'heavy', '假钉', {
    damage: 10, range: 200, fx: 'probe-pin',
    react: { kind: 'pin', holdStill: true, stun: .3 },
    control: true,
  });
  const hp = p2.hp;
  hit(g, p1, p2, pin, { hit: new Set() });
  assert.equal(p2.vy, 0, 'a data pin keeps the body standing');
  assert.equal(p2.knocked, 0, 'a data pin does not knock down');
  assert.equal(p2.vx, 0, 'a data pin holds still');
  assert.ok(p2.hp < hp, 'control damage lands during a debt window');
  assert.equal(p2.debtDmg, 0, 'control damage is not billed');
  run(g, 2);
  assert.equal(g.phase, 'fight', 'the round keeps running after a data-only move');
}

// mitake: 花道·缠 slows walk and jump, 不良主唱 is a radial ground smash, 像以前一样 breaks out
// into a shove + brace, and 宣战布告 opens the frenzy sheet without locking the specials
{
  const mitake = ROSTER.findIndex(c => c.id === 'mitake');
  assert.ok(mitake >= 0, 'mitake is on the roster');
  assert.ok(PLAYABLE.some(c => c.id === 'mitake'), 'mitake is playable');
  const data = ROSTER[mitake];
  assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes('/sprites/mitake/guitar.png'), 'the guitar is preloaded');
  assert.ok(data.frenzy && data.frenzy.time === 8, 'the form runs 8s');

  // U: the blossom lands, the victim is slowed, and the debuff lifts on its own clock
  {
    const g = newGame(mitake, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 300; p2.facing = -1;
    g.keyDown('KeyU');
    let saw = false;
    for (let i = 0; i < Math.round(1 / STEP); i++) {
      g.step(STEP);
      if (g.projectiles.some(p => p.fx === 'hana')) saw = true;
    }
    assert.ok(saw, '花道·缠 spawns a blossom');
    assert.ok(p2.slow > 0, '花道·缠 slows the victim');
    assert.ok(speedMul(p2) < 1, 'the slow dulls the walk');
    assert.ok(jumpMul(p2) < 1, 'the slow dulls the jump');
    run(g, 4.2);
    assert.equal(p2.slow, 0, 'the slow expires');
    assert.equal(speedMul(p2), 1, 'the walk returns to normal');
    assert.equal(jumpMul(p2), 1, 'the jump returns to normal');
  }
  // I: a radial ground smash hits in front and behind, and deals damage
  {
    const g = newGame(mitake, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 150; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyI'); run(g, .6);
    assert.ok(hp - p2.hp > 0, `不良主唱 deals damage, dealt ${hp - p2.hp}`);
    assert.ok(p2.knocked > 0 || p2.y < FLOOR - 1, 'the smash knocks down');
    const behind = newGame(mitake, at('test-heavy')); const [q1, q2] = behind.fighters; dummy(behind);
    q2.x = q1.x - 150; q2.facing = 1;
    const hp2 = q2.hp;
    behind.keyDown('KeyI'); run(behind, .6);
    assert.ok(hp2 - q2.hp > 0, 'the smash reaches behind her too');
  }
  // O: the shove ring deals damage, the brace arms, and the ring effect uses the skill fx
  {
    const g = newGame(mitake, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 80; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyO'); run(g, .4);
    assert.ok(hp - p2.hp > 30, `像以前一样 deals damage on the shove, dealt ${hp - p2.hp}`);
    assert.ok(Math.abs(p2.x - p1.x) > 120, `像以前一样 shoves the ring, gap ${Math.abs(p2.x - p1.x)}`);
    assert.ok(p1.braced > 4, `the brace is armed, left ${p1.braced}`);
    assert.ok(g.effects.some(e => e.type === 'as-usual'), 'the ring effect plays');
  }
  // L: the form boosts the jab, locks gains, and swaps the common sheet without a king lock
  {
    const g = newGame(mitake, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.energy = p1.energyMax;
    g.keyDown('KeyL'); run(g, .8);
    assert.ok(p1.frenzy > 6, `宣战布告 opens the form, left ${p1.frenzy}`);
    assert.ok(p1.noGain > 6, `the form locks gains, left ${p1.noGain}`);
    assert.ok(!p1.king, 'the form does not lock the specials');
    p2.x = p1.x + 60; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyJ'); run(g, .3);
    assert.ok(hp - p2.hp > 25, `the form boosts the jab, dealt ${hp - p2.hp}`);
    const pf = previewFighter(data, 0);
    pf.frenzy = 8;
    pf.attack = { skill: data.skills[0], index: 0, serial: 1, t: .2, emitted: false, shots: 0, burst: 0, hit: new Set(), endure: 0, liftAt: 0, tossAt: 0, hold: -1, anchor: 0 };
    assert.equal(clipFor(pf).sheet, 'frenzy', 'the form reads the frenzy sheet');
  }
}

// moca: slow bubble, a die that roots without a freeze, a two-poke grab, a dusk wave that slows a block
{
  const moca = at('moca');
  const data = ROSTER[moca];
  assert.equal(ROSTER[moca - 1].id, 'mitake', 'moca follows mitake');
  assert.equal(data.skills[5].cost ?? 100, 100, '小摩卡要上了 costs 100');

  {
    const g = newGame(moca, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 280; p2.facing = -1;
    g.keyDown('KeyU');
    let saw = false;
    for (let i = 0; i < Math.round(2 / STEP); i++) {
      g.step(STEP);
      if (g.projectiles.some(p => p.fx === 'moca-bubble')) saw = true;
    }
    assert.ok(saw, '半速 spawns a bubble');
    assert.ok(p2.slow > 0, '半速 slows the victim');
    assert.equal(speedMul(p2), .5, 'the walk drops to half');
    assert.equal(jumpMul(p2), .65, 'the jump launch drops to 65%');
    assert.equal(atkMul(p2), .7, 'J / K clocks run at 70%');
    assert.ok(p2.mods.some(m => m.kind === 'slow' && m.mark === 'bubble'), 'the slow wears the bubble mark');
    p2.cooldowns[0] = 1;
    p2.cooldowns[2] = 1;
    run(g, .5);
    assert.ok(Math.abs(p2.cooldowns[0] - .65) < .02, `J cooldown stretches, left ${p2.cooldowns[0]}`);
    assert.ok(Math.abs(p2.cooldowns[2] - .5) < .02, `U cooldown does not stretch, left ${p2.cooldowns[2]}`);
  }
  {
    const g = newGame(moca, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 140; p2.facing = -1;
    g.keyDown('KeyI');
    for (let i = 0; i < Math.round(1.2 / STEP) && p2.root <= 0; i++) g.step(STEP);
    assert.ok(p2.root > 0, '扣一点 roots the victim');
    assert.equal(p2.rootLevel, 'move', 'the root leaves attacks open');
    assert.equal(p2.rootBreak, 0, 'hits do not shake the root off');
    run(g, .4);
    assert.ok(p2.root > 0 && p2.stun <= 0, 'the root outlasts the flinch');
    g.keyDown('Numpad1');
    run(g, .08);
    assert.equal(p2.attack?.skill.type, 'light', 'a rooted fighter can still jab');
  }
  {
    const g = newGame(moca, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 70; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyO');
    run(g, 1.2);
    assert.ok(hp - p2.hp > 20, `捉弄 lands both pokes, dealt ${hp - p2.hp}`);
    assert.ok(p2.slow > 0, '捉弄 leaves the slow');
    assert.equal(p2.knocked, 0, 'the pokes do not knock down');
  }
  {
    const g = newGame(moca, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 140; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyO');
    run(g, 1.2);
    assert.ok(hp - p2.hp > 20, `捉弄 still reaches at 140, dealt ${hp - p2.hp}`);
  }
  {
    const g = newGame(moca, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 220; p2.facing = -1;
    p1.energy = p1.energyMax;
    g.keyDown('ArrowDown');
    run(g, .1);
    assert.ok(p2.blocking, 'the dummy is blocking');
    g.keyDown('KeyL');
    run(g, 1.4);
    assert.ok(p2.slow > 0, '小摩卡要上了 slows through a block');
    assert.equal(atkMul(p2), .7, 'a blocked wave still cuts attack speed');
    assert.equal(p2.root, 0, 'the wave does not root');
    assert.ok(p2.guard < 100, 'the block caught the wave');
  }
  {
    const g = newGame(moca, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 220; p2.facing = -1;
    p1.energy = p1.energyMax;
    const hp = p2.hp;
    g.keyDown('KeyL');
    run(g, 1.4);
    const dealt = hp - p2.hp;
    assert.ok(dealt > 90 && dealt < 120, `a fresh slow takes only the wave, dealt ${dealt}`);
  }
  {
    const g = newGame(moca, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 220; p2.facing = -1;
    p1.energy = p1.energyMax;
    addMod(p2, 'slow', 5, { v: .5, jump: .65, mark: 'bubble' });
    const hp = p2.hp;
    g.keyDown('KeyL');
    run(g, 1.4);
    const dealt = hp - p2.hp;
    assert.ok(dealt > 180 && dealt < 220, `an existing slow takes the extra chunk, dealt ${dealt}`);
  }
  {
    const g = newGame(moca, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 220; p2.facing = -1;
    p1.energy = p1.energyMax;
    addMod(p2, 'slow', 5, { v: .5, jump: .65, mark: 'bubble' });
    g.keyDown('ArrowDown');
    run(g, .1);
    assert.ok(p2.blocking, 'the slowed dummy is blocking');
    const hp = p2.hp;
    const guard = p2.guard;
    g.keyDown('KeyL');
    run(g, 1.4);
    const dealt = hp - p2.hp;
    assert.ok(dealt > 180 && dealt < 220, `a slowed block does not stop the wave, dealt ${dealt}`);
    assert.equal(p2.guard, guard, 'a slowed block does not spend guard');
  }
}

// mashiro: one whale on a 45° arc ticks several times; the butterfly is one shot and slows a block
{
  const mashiro = at('mashiro');
  const data = ROSTER[mashiro];
  assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes('/sprites/mashiro/jelly.png'), 'the jellyfish is preloaded');
  assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes('/sprites/mashiro/whale.png'), 'the whale is preloaded');

  {
    const g = newGame(mashiro, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 320; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyI');
    let whales = 0;
    let vx = 0, vy = 0;
    for (let i = 0; i < Math.round(1 / STEP); i++) {
      g.step(STEP);
      const live = g.projectiles.filter(p => p.fx === 'whale');
      if (live.length > whales) whales = live.length;
      if (live.length === 1 && vx === 0) { vx = live[0].vx; vy = live[0].vy; }
    }
    assert.equal(whales, 1, '巨鲸 is one body');
    assert.ok(vx > 0 && vy < 0 && Math.abs(Math.abs(vx) - Math.abs(vy)) < 40, `巨鲸 leaves at 45°, vx ${vx} vy ${vy}`);
    assert.ok(hp - p2.hp > 25, `巨鲸 ticks more than once, dealt ${hp - p2.hp}`);
  }
  {
    const g = newGame(mashiro, at('test-heavy')); const [p1] = g.fighters; dummy(g);
    p1.x = X_MAX; p1.facing = 1;
    g.keyDown('KeyI');
    let lived = 0;
    for (let i = 0; i < Math.round(1 / STEP); i++) {
      g.step(STEP);
      if (g.projectiles.some(p => p.fx === 'whale')) lived++;
    }
    assert.ok(lived > 40, `巨鲸 finishes the arc at the wall, frames ${lived}`);
  }
  {
    const g = newGame(mashiro, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 220; p2.facing = -1;
    p1.energy = p1.energyMax;
    const hp = p2.hp;
    g.keyDown('ArrowDown');
    g.keyDown('KeyL');
    let shots = 0;
    for (let i = 0; i < Math.round(1.2 / STEP); i++) {
      g.step(STEP);
      shots = Math.max(shots, g.projectiles.filter(p => p.fx === 'butterfly').length);
    }
    assert.equal(shots, 1, '蝶变 is one hitbox');
    assert.ok(p2.slow > 3, `a block still slows, left ${p2.slow}`);
    assert.ok(hp - p2.hp < 40, `the block chips instead of the full hit, dealt ${hp - p2.hp}`);
  }
  {
    const g = newGame(mashiro, at('test-heavy')); const [p1] = g.fighters; dummy(g);
    p1.x = X_MAX; p1.facing = 1;
    p1.energy = p1.energyMax;
    g.keyDown('ArrowDown');
    g.keyDown('KeyL');
    let turned = false;
    for (let i = 0; i < Math.round(1.6 / STEP); i++) {
      g.step(STEP);
      if (g.projectiles.some(p => p.fx === 'butterfly' && p.returned)) turned = true;
    }
    assert.ok(turned, '蝶变 still turns around from the wall');
  }
}

// Team rims: a side with two real fighters, or the same character on both sides. Mode is not an input.
{
  const body = (id: string, team: number, minion = false, echo = false) => ({ team, minion, echo, data: { id } });
  assert.equal(teamGlowOn({ fighters: [body('anon', 0), body('soyo', 1)] }), false, 'a 1v1 of different characters stays bare');
  assert.equal(teamGlowOn({ fighters: [body('anon', 0), body('anon', 1)] }), true, 'a 1v1 mirror match rims both sides');
  assert.equal(teamGlowOn({ fighters: [body('nonoka', 0), body('nonoka', 0, true), body('soyo', 1)] }), false, 'a same-side summon does not rim a 1v1');
  assert.equal(teamGlowOn({ fighters: [body('anon', 0), body('anon', 0, false, true), body('soyo', 1)] }), false, 'a same-side echo does not rim a 1v1');
  assert.equal(teamGlowOn({ fighters: [body('tomori', 0), body('anon', 0, true), body('anon', 1)] }), true, 'a summon that copies the foe rims both sides');
  assert.equal(teamGlowOn({ fighters: [body('anon', 0), body('soyo', 0), body('taki', 1), body('rana', 1)] }), true, 'two real fighters on a side rims the match');
  assert.equal(teamGlowOn({ fighters: [body('anon', 0), body('soyo', 1), body('taki', 1)] }), true, 'one side of two rims the match');
}

// layer: seven-hit super. Each strike steps forward, so a round-start gap still gets hit.
{
  assert.equal(crashRow(.2, 0, 0, .36, 1.95, .22), 0, '全力碰撞 reaches upright');
  assert.equal(crashRow(.45, .4, 0, .36, 1.95, .22), 0, 'the hoist is the upright cell');
  assert.equal(crashRow(.56, .4, 0, .36, 1.95, .22), 1, 'the drop is the slam cell');
  assert.equal(crashRow(.63, .4, 1, .36, 1.95, .22), 0, 'the next beat hoists again');
  assert.equal(crashRow(.5, -1, 0, .36, 1.95, .22), 2, 'a miss settles');
  assert.equal(riotCell(1, 1), 0, 'riot opens on the straight punch');
  assert.equal(riotCell(1.16, 1), 1, 'riot steps one cell per hit');
  assert.equal(riotCell(1.96, 1), 6, 'the seventh strike is the bass smash');
  assert.ok(riotCell(2.2, 1) >= 7 && riotCell(2.2, 1) <= 11, 'the tail walks the follow-through');
  const layer = at('layer');
  const data = ROSTER[layer];
  assert.ok(data.view.kind === 'sprite' && data.view.world === '/sprites/layer/riot.png', 'the combo sheet is preloaded');
  assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes('/sprites/layer/bass.png'), 'the bass picture is preloaded');

  const g = newGame(layer, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
  p1.energy = p1.energyMax;
  p2.x = p1.x + 70; p2.facing = -1;
  const hp = p2.hp;
  g.keyDown('KeyL');
  run(g, .6);
  assert.equal(p1.attack?.hold, p2.id, '大闹一场 caught them');
  let hits = 0;
  let downed = false;
  let locked = -1;
  let ghost = false;
  for (let i = 0; i < Math.round(2.6 / STEP); i++) {
    g.step(STEP);
    if (p1.attack && p1.combo >= 3 && locked < 0) locked = p1.energy;
    if (g.effects.some(e => e.type === 'ghost' && e.tint === p1.data.color)) ghost = true;
    hits = Math.max(hits, p1.combo);
    if (p2.knocked > 0) downed = true;
  }
  assert.equal(hits, 7, '大闹一场 hits seven times');
  assert.ok(ghost, 'a cell change leaves the flat afterimage');
  assert.ok(downed, 'the last strike knocks down');
  assert.ok(hp - p2.hp > 140, `the route dealt damage, ${hp - p2.hp}`);
  assert.equal(p1.attack, null, '大闹一场 plays out');
  assert.equal(locked, p1.energyMax - (p1.data.skills[5].cost ?? 100), 'the combo grants no energy');
  assert.equal(p1.noGain, 0, '禁回气 ends with the pose');

  // Round-start spacing is about 430px. The steps have to arrive without a manual approach.
  const far = newGame(layer, at('test-heavy')); const [f1, f2] = far.fighters; dummy(far);
  f1.energy = f1.energyMax;
  f2.x = f1.x + 430;
  f2.facing = -1;
  const x0 = f1.x;
  const farHp = f2.hp;
  far.keyDown('KeyL');
  run(far, .5);
  const mid = f1.x - x0;
  assert.ok(mid > 20 && mid < 80, `the first stride is mid-slide, moved ${mid}`);
  run(far, 1.9);
  assert.ok(f1.x > x0 + 250, `the route stepped in, moved ${f1.x - x0}`);
  assert.ok(farHp - f2.hp > 40, `a round-start gap still took damage, ${farHp - f2.hp}`);

  const miss = newGame(layer, at('test-heavy')); const [m1, m2] = miss.fighters; dummy(miss);
  m1.energy = m1.energyMax;
  m2.x = X_MIN;
  m2.facing = 1;
  const mx = m1.x;
  const missHp = m2.hp;
  miss.keyDown('KeyL');
  run(miss, .8);
  assert.ok(m1.attack, 'a whiffed 大闹一场 keeps walking');
  assert.ok(m1.x > mx, 'the whiff still steps forward');
  run(miss, 1.6);
  assert.equal(m1.attack, null, 'the whiff route ends');
  assert.equal(m2.hp, missHp, 'someone behind takes nothing');

  const burn = newGame(layer, at('test-heavy')); const [n1] = burn.fighters; dummy(burn);
  burn.keyDown('KeyI');
  run(burn, .55);
  assert.equal(clipFor(n1).row, 1, '燃尽 holds the slam past the generic window');
  assert.ok(burn.effects.some(e => e.type === 'bass-burst'), 'the bass bursts where it lands');
  run(burn, .15);
  assert.equal(clipFor(n1).row, 2, '燃尽 settles after the extended slam');

  // 入侵秀: point-blank only shoves. A charge that has already run most of the dash knocks down.
  const bump = newGame(layer, at('test-heavy')); const [b1, b2] = bump.fighters; dummy(bump);
  b2.x = b1.x + 70; b2.facing = -1;
  bump.keyDown('KeyU');
  let bumped = false;
  for (let i = 0; i < Math.round(1.1 / STEP); i++) {
    bump.step(STEP);
    if (b2.knocked > 0) bumped = true;
  }
  assert.ok(b2.hp < b2.data.hp, 'a point-blank 入侵秀 connects');
  assert.equal(bumped, false, 'a point-blank 入侵秀 does not knock down');

  const charge = newGame(layer, at('test-heavy')); const [c1, c2] = charge.fighters; dummy(charge);
  c2.x = c1.x + 430; c2.facing = -1;
  charge.keyDown('KeyU');
  let charged = false;
  for (let i = 0; i < Math.round(1.1 / STEP); i++) {
    charge.step(STEP);
    if (c2.knocked > 0) charged = true;
  }
  assert.ok(charged, 'a long 入侵秀 knocks down');

  // 全力碰撞: a grab becomes five floor slams. The 120 is 24 a hit. A miss deals nothing.
  const slam = newGame(layer, at('test-heavy')); const [s1, s2] = slam.fighters; dummy(slam);
  s2.x = s1.x + 60; s2.facing = -1;
  const slamHp = s2.hp;
  slam.keyDown('KeyO');
  let slams = 0;
  let slammed = false;
  for (let i = 0; i < Math.round(2.2 / STEP); i++) {
    slam.step(STEP);
    slams = Math.max(slams, s1.combo);
    if (s2.knocked > 0) slammed = true;
  }
  assert.equal(slams, 5, '全力碰撞 slams five times');
  assert.ok(slammed, 'the last slam knocks down');
  assert.ok(slamHp - s2.hp > 70, `the five slams dealt damage, ${slamHp - s2.hp}`);
  assert.equal(s1.attack, null, '全力碰撞 plays out');

  const missO = newGame(layer, at('test-heavy')); const [o1, o2] = missO.fighters; dummy(missO);
  o2.x = o1.x + 280; o2.facing = -1;
  const missOHp = o2.hp;
  missO.keyDown('KeyO');
  run(missO, 1.3);
  assert.equal(o2.hp, missOHp, 'a missed 全力碰撞 deals nothing');
  assert.equal(o1.attack, null, 'a missed 全力碰撞 ends');

  const hold = newGame(layer, at('test-heavy')); const [h1, h2] = hold.fighters; dummy(hold);
  h2.x = h1.x + 70; h2.facing = -1;
  hold.keyDown('KeyO');
  run(hold, .12);
  assert.ok(h1.attack, '全力碰撞 has started');
  const heldHp = h1.hp;
  const jab = h2.data.skills[0];
  hit(hold, h2, h1, jab, { hit: new Set() });
  assert.equal(h1.attack?.skill.fx, 'crash', 'a jab does not drop 全力碰撞');
  assert.equal(h1.stun, 0, 'the jab does not flinch the slam');
  assert.ok(heldHp - h1.hp > 15, `the jab still hurts, took ${heldHp - h1.hp}`);
  assert.ok(Math.abs(h1.vx) > 40, `knockback is braced, vx ${h1.vx}`);
  assert.equal(h1.poise, 0, '抗打断 is the pose, not a poise buff');
  assert.equal(h1.attack?.skill.superArmor, true, 'the slam has 霸体');
  hit(hold, h2, h1, { ...jab, type: 'grab' }, { hit: new Set() });
  assert.equal(h1.attack, null, 'a grab still drops 全力碰撞');
}

// hina: fries is one melee that frails, 噜噜噜 is three light hits, the partner slot summons 冰川纱夜
{
  const data = ROSTER[at('hina')];
  assert.equal(data.skills[5].onActive?.[0]?.op === 'summon' && data.skills[5].onActive[0].kind === 'named' && data.skills[5].onActive[0].id, 'sayo', 'the partner slot is sayo');
  {
    const guest = guestsFor([data], 'mygo');
    assert.deepEqual(guest.map(c => c.id), ['sayo'], '日菜 loads 纱夜, not a band roll');
    assert.ok(guest[0].view.kind === 'sprite' && guest[0].view.common === '/sprites/sayo/common.png', '纱夜的通用表跟着日菜进战斗');
    assert.ok(guest[0].view.kind === 'sprite' && guest[0].view.extras?.includes('/sprites/sayo/flame.png'), '纱夜的火舌跟着日菜进战斗');
  }
  {
    const g = newGame(at('hina'), at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 80; p2.facing = -1;
    g.keyDown('KeyU');
    run(g, .4);
    assert.ok(p2.frail > 0, '薯条 frails on a clean hit');
    assert.equal(g.projectiles.length, 0, '薯条 is one melee check');
    const fries = g.effects.find(e => e.type === 'fries');
    assert.ok(fries, 'the fries are drawn as an effect');
    assert.ok(fries!.y < p1.y - 100, 'the fries leave from the hand, not the floor');
  }
  {
    const g = newGame(at('hina'), at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 180; p2.facing = -1;
    const hp = p2.hp;
    const stamps: number[] = [];
    const seen = new Set<number>();
    const watch = () => {
      for (const e of g.effects) {
        if (e.type !== 'slash') continue;
        const rel = Math.round((e.x - p1.x) * p1.facing);
        if (seen.has(rel)) continue;
        seen.add(rel);
        stamps.push(rel);
        assert.equal(e.dir, p1.facing, 'the 噜 arc opens forward');
      }
    };
    g.keyDown('KeyI');
    for (let i = 0; i < Math.round(.24 / STEP); i++) { g.step(STEP); watch(); }
    assert.ok(p2.hp < hp, '噜噜噜 reaches past the old close range');
    assert.equal(p2.root, 0, 'the first 噜s do not root');
    for (let i = 0; i < Math.round(.5 / STEP); i++) { g.step(STEP); watch(); }
    assert.ok(p2.root > 0 && p2.root <= 1, `the last 噜 roots for one second, left ${p2.root}`);
    assert.equal(stamps.length, 3, `three 噜 stamps, saw ${stamps.join(',')}`);
    assert.ok(stamps.every(x => x > 40), `every 噜 stamp is in front, saw ${stamps.join(',')}`);
  }
  {
    const g = newGame(at('hina'), at('test-heavy')); const [p1] = g.fighters; dummy(g);
    p1.energy = p1.energyMax;
    g.keyDown('KeyL');
    run(g, .6);
    const mate = g.fighters.find(f => f.minion);
    assert.ok(mate, 'the partner takes the stage');
    assert.equal(mate?.data.id, 'sayo', 'the partner is 冰川纱夜');
    assert.equal(mate?.dmgMul, .3, 'the partner hits for three tenths');
    assert.equal(mate?.hp, 200, 'the partner spawns at two tenths');
    assert.ok((mate?.life ?? 0) > 11, 'the partner stays twelve seconds');
    assert.equal(p1.energyMax, 200, 'the meter caps at the partner cost');
    assert.ok(p1.noGain > 0, '纱夜在场时日菜禁回气');
    const shut = p1.energy;
    run(g, .5);
    assert.equal(p1.energy, shut, '日菜在纱夜在场时不回气');
    mate!.hp = 0;
    run(g, STEP * 2);
    assert.equal(g.fighters.length, 2, '纱夜被击败后离场');
    assert.equal(p1.noGain, 0, '纱夜退场后日菜解开禁回气');
    const opened = p1.energy;
    run(g, .5);
    assert.ok(p1.energy > opened, '纱夜退场后日菜开始回气');
  }
}

// sayo: five rain lanes, a four-tick low string, a floor flame a jump clears
{
  const data = ROSTER[at('sayo')];
  assert.deepEqual([0, .15, .3, .45].map(t => flameFrame(t, 1)[0]), [0, 1, 2, 3], 'the tongue grows through four lengths');
  assert.equal(flameFrame(.5, 1)[1], 1, 'after the grow the tail loops');
  assert.ok(data.view.kind === 'sprite' && data.view.specialScale === 1.1, 'the special sheet scales at playback');
  assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes('/sprites/sayo/flame.png'), 'the flame sheet is preloaded');
  assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes('/sprites/sayo/arrow.png'), 'the arrow is preloaded');
  {
    const g = newGame(at('sayo'), at('test-ranged')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 180; p1.facing = 1;
    p2.x = p1.x + 240; p2.facing = -1;
    const xs: number[] = [];
    const seen = new Set<number>();
    g.keyDown('KeyI');
    for (let i = 0; i < Math.round(1.3 / STEP); i++) {
      g.step(STEP);
      for (const p of g.projectiles) {
        if (p.fx !== 'shigure') continue;
        const rel = Math.round(p.x - p1.x);
        if (seen.has(rel)) continue;
        seen.add(rel);
        xs.push(rel);
      }
    }
    assert.deepEqual(xs, [130, 240, 350, 460, 570], 'the five drops keep a 110 gap');
    assert.equal(p1.combo, 1, 'a body under one drop eats only that drop');
    assert.ok(p2.hp < 1000, 'the drop under her connects');
  }
  {
    const g = newGame(at('sayo'), at('test-ranged')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 70; p2.facing = -1;
    g.keyDown('KeyO');
    run(g, 1.45);
    assert.equal(p1.combo, 4, 'the metronome lands all four ticks');
    assert.ok(p2.knocked > 0, 'the last tick knocks down');
  }
  {
    const g = newGame(at('sayo'), at('test-ranged')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 70; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyO');
    for (let i = 0; i < Math.round(1.45 / STEP); i++) {
      p2.y = FLOOR - 80; p2.vy = 0;
      g.step(STEP);
    }
    assert.equal(p2.hp, hp, 'a real jump clears the metronome');
  }
  {
    const g = newGame(at('sayo'), at('test-ranged')); const [p1, p2] = g.fighters; dummy(g);
    p1.energy = p1.energyMax;
    p1.x = 200; p1.facing = 1;
    p2.x = 480; p2.facing = -1;
    g.keyDown('KeyL');
    let ring = false;
    for (let i = 0; i < Math.round(1 / STEP); i++) {
      g.step(STEP);
      if (g.effects.some(e => e.type === 'jewel-ring')) ring = true;
    }
    const flame = g.projectiles.find(p => p.fx === 'jewel');
    assert.ok(flame, 'the tongue is in flight');
    assert.ok(ring, 'a burst of flames leaves with the tongue');
    assert.equal(flame!.y, FLOOR, 'the tongue rides the floor');
    assert.ok(Math.abs(Math.abs(flame!.vx) - 828) < 1, `focus speeds the tongue, vx ${flame!.vx}`);
    assert.ok(p2.hp < 1000, 'a standing body eats the tongue');
    assert.ok(p2.knocked > 0, 'the tongue knocks down');
  }
  {
    const g = newGame(at('sayo'), at('test-ranged')); const [p1, p2] = g.fighters; dummy(g);
    p1.energy = p1.energyMax;
    p1.x = 200; p1.facing = 1;
    p2.x = 480; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyL');
    for (let i = 0; i < Math.round(1.3 / STEP); i++) {
      p2.y = FLOOR - 50; p2.vy = 0;
      g.step(STEP);
    }
    assert.equal(p2.hp, hp, 'leaving the floor clears the tongue');
  }
  {
    const g = newGame(at('sayo'), at('test-ranged')); const [p1, p2] = g.fighters; dummy(g);
    p1.energy = p1.energyMax;
    p1.x = 200; p1.facing = 1;
    p2.x = 480; p2.facing = -1;
    const guard = p2.guard;
    g.keyDown('ArrowDown');
    g.keyDown('KeyL');
    run(g, .5);
    assert.equal(p2.blocking, true, 'the guard is up before the tongue arrives');
    run(g, .7);
    assert.ok(p2.hp < 1000, 'a block does not stop the tongue');
    assert.ok(p2.knocked > 0, 'the tongue still knocks down through a block');
    assert.equal(p2.guard, guard, 'the tongue does not spend guard');
  }
  {
    const g = newGame(at('sayo'), at('test-ranged')); const [p1] = g.fighters; dummy(g);
    p1.energy = p1.energyMax;
    p1.x = X_MIN; p1.facing = 1;
    g.keyDown('KeyL');
    let last = 0;
    let saw = false;
    for (let i = 0; i < Math.round(3 / STEP); i++) {
      g.step(STEP);
      const flame = g.projectiles.find(p => p.fx === 'jewel');
      if (flame) { saw = true; last = flame.x; }
      else if (saw) break;
    }
    assert.ok(saw, 'the tongue is born at the left wall');
    assert.ok(last > W + 256 - 40, `the tail clears the screen, last head ${last}`);
  }
}

// tsukushi: a creeping row of sprouts, five clocks that sometimes stay silent,
// a wheel that ticks four times, and the sisters' six-hit string
{
  const data = ROSTER[at('tsukushi')];
  assert.equal(clockRings(0), false, 'a low roll tips the clock');
  assert.equal(clockRings(.34), true, 'the rest of the rolls ring');
  assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes('/sprites/tsukushi/sprout.png'), 'the sprout is preloaded');
  assert.ok(data.view.kind === 'sprite' && !data.view.extras?.some(src => src.includes('clock')), 'the clock has no sheet');
  assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes('/sprites/tsukushi/wheel.png'), 'the wheel is preloaded');
  {
    const g = newGame(at('tsukushi'), at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 200; p1.facing = 1;
    p2.x = p1.x + 700; p2.facing = -1;
    g.keyDown('KeyU');
    run(g, .8);
    const sprouts = g.projectiles.filter(p => p.fx === 'sprout');
    assert.equal(sprouts.length, 4, 'four sprouts are on the floor');
    assert.ok(sprouts.every(p => p.y === FLOOR), 'sprouts stay on the floor');
    assert.ok(g.effects.some(e => e.type === 'sprout-break'), 'a sprout breaks the soil');
  }
  {
    const g = newGame(at('tsukushi'), at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 200; p1.facing = 1;
    p2.x = p1.x + 72; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyU');
    run(g, .4);
    assert.ok(p2.hp < hp, 'a standing body eats a sprout');
  }
  {
    const g = newGame(at('tsukushi'), at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 200; p1.facing = 1;
    p2.x = p1.x + 72; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyU');
    for (let i = 0; i < Math.round(1.1 / STEP); i++) {
      p2.y = FLOOR - 50; p2.vy = 0;
      g.step(STEP);
    }
    assert.equal(p2.hp, hp, 'a jump clears the sprouts');
  }
  const clockGame = (roll: number) => {
    const g = new FightGame([ROSTER[at('tsukushi')], ROSTER[at('test-heavy')]], {
      mode: 'cpu', difficulty: 1, stage: STAGES[0], audio: silent, random: () => roll,
    });
    run(g, 2.3);
    dummy(g);
    return g;
  };
  {
    const g = clockGame(0); const [p1, p2] = g.fighters;
    p1.x = 180; p1.facing = 1;
    p2.x = p1.x + 130; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyI');
    run(g, .45);
    const clocks = g.projectiles.filter(p => p.fx === 'clock');
    assert.equal(clocks.length, 5, 'five clocks are in the air');
    assert.ok(clocks.every(p => p.skill.damage === 0), 'a dud roll silences every clock');
    run(g, 2.4);
    assert.equal(p2.hp, hp, 'silent clocks do not hit');
    assert.equal(g.projectiles.filter(p => p.fx === 'clock').length, 0, 'silent clocks vanish after the wait');
  }
  {
    const g = clockGame(.99); const [p1, p2] = g.fighters;
    p1.x = 180; p1.facing = 1;
    p2.x = p1.x + 130; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyI');
    run(g, 2);
    assert.equal(p1.combo, 0, 'clocks wait on the ground before they ring');
    assert.equal(p2.hp, hp, 'the wait itself does not hit');
    run(g, 1.8);
    assert.equal(p1.combo, 3, 'one ringing clock lands three pulses');
  }
  {
    const g = clockGame(.99); const [p1, p2] = g.fighters;
    p1.x = 180; p1.facing = 1;
    p2.x = p1.x + 185; p2.facing = -1;
    g.keyDown('KeyI');
    run(g, 3.8);
    assert.equal(p1.combo, 6, 'standing between two clocks eats both');
  }
  {
    const g = clockGame(.99); const [p1, p2] = g.fighters;
    p1.x = 180; p1.facing = 1;
    p2.x = p1.x + 130; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyI');
    for (let i = 0; i < Math.round(3.8 / STEP); i++) {
      p2.x = p1.x + 700; p2.vx = 0;
      g.step(STEP);
    }
    assert.equal(p2.hp, hp, 'leaving during the wait avoids the rings');
  }
  {
    const g = newGame(at('tsukushi'), at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 200; p1.facing = 1;
    p2.x = p1.x + 100; p2.facing = -1;
    g.keyDown('KeyO');
    run(g, 1);
    assert.equal(p1.combo, 4, 'the wheel lands all four ticks');
    assert.ok(p2.knocked > 0, 'the last tick knocks down');
  }
  {
    const g = newGame(at('tsukushi'), at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 200; p1.facing = 1;
    p2.x = p1.x + 70; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyO');
    for (let i = 0; i < Math.round(1 / STEP); i++) {
      p2.y = FLOOR - 80; p2.vy = 0;
      g.step(STEP);
    }
    assert.equal(p2.hp, hp, 'a jump clears the wheel');
  }
  {
    const g = newGame(at('tsukushi'), at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 220; p1.facing = 1;
    p1.energy = p1.energyMax;
    p2.x = p1.x + 400; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyL');
    run(g, .7);
    assert.equal(p2.hp, hp, 'a sister who has not arrived does not hit');
    for (let i = 0; i < Math.round(1.6 / STEP); i++) {
      const lead = g.projectiles.find(p => p.fx === 'sister');
      if (lead) { p2.x = lead.x; p2.y = FLOOR; p2.vy = 0; }
      g.step(STEP);
      if (p1.combo >= 6) break;
    }
    assert.equal(p1.combo, 6, 'overlapping a sister lands all six hits');
    assert.ok(p2.knocked > 0, 'the last sister hit knocks down');
  }
  {
    const g = newGame(at('tsukushi'), at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 220; p1.facing = 1;
    p1.energy = p1.energyMax;
    p2.x = p1.x + 160; p2.facing = -1;
    const hp = p2.hp;
    g.keyDown('KeyL');
    for (let i = 0; i < Math.round(2 / STEP); i++) {
      p2.y = FLOOR - 80; p2.vy = 0;
      g.step(STEP);
    }
    assert.equal(p2.hp, hp, 'a jump clears the sisters');
  }
  {
    const g = newGame(at('tsukushi'), at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = X_MAX - 40; p1.facing = 1;
    p1.energy = p1.energyMax;
    p2.x = 80; p2.facing = -1;
    g.keyDown('KeyL');
    run(g, .8);
    const born = g.projectiles.filter(p => p.fx === 'sister');
    assert.equal(g.fighters.length, 2, 'the little sisters are not fighters');
    assert.equal(born.length, 2, 'two sisters take the field');
    assert.ok(born.every(p => p.vx < 0), 'they turn after the near edge');
    run(g, 4.2);
    assert.equal(g.projectiles.filter(p => p.fx === 'sister').length, 0, 'they leave past the far edge');
  }
}

// kanata: a marked burst whose siphon rides a return orb, a lily window, and a revival bill that can kill
{
  const kan = at('kanata');
  const data = ROSTER[kan];

  const lily = newGame(kan, at('test-heavy')); const [l1, l2] = lily.fighters; dummy(lily);
  l1.hp = 800;
  lily.keyDown('KeyI');
  run(lily, .4);
  assert.equal(l1.hp, 800, '脆弱 costs no health');
  assert.ok(l1.mods.some(m => m.kind === 'incoming' && m.left > 4), 'I marks her vulnerable');
  assert.ok(l1.mods.some(m => m.kind === 'reflect' && m.left > 4), 'I arms the reflect');

  const plain = newGame(kan, at('test-heavy')); const [p1, p2] = plain.fighters; dummy(plain);
  const plainHp = p1.hp;
  hit(plain, p2, p1, ROSTER[at('test-heavy')].skills[0], { hit: new Set() });
  const plainLoss = plainHp - p1.hp;
  const boulderHp = l2.hp;
  hit(lily, l2, l1, ROSTER[at('test-heavy')].skills[0], { hit: new Set() });
  assert.ok(Math.abs((800 - l1.hp) - plainLoss * 2) <= 2, `脆弱 doubles damage taken, ${800 - l1.hp} vs ${plainLoss}`);
  assert.ok(l2.hp < boulderHp, 'the reflect pays the attacker back');

  const draw = newGame(kan, at('test-heavy')); const [d1, d2] = draw.fighters; dummy(draw);
  d1.x = 500; d1.facing = 1; d2.x = 580; d2.facing = -1; d1.hp = 900; d2.energy = 60;
  draw.keyDown('KeyU');
  run(draw, .3);
  assert.ok(draw.effects.some(e => e.type === 'lifedraw-mark'), 'the circle marks the spot');
  run(draw, .3);
  assert.ok(draw.effects.some(e => e.type === 'soul-orb'), 'the orb leaves the target');
  assert.ok(d2.energy < 45, '寿来 cuts energy');
  run(draw, 1.2);
  assert.equal(d1.hp, 942, 'the orb heals 42 on arrival');

  const heal = newGame(kan, at('test-heavy')); const [h1, h2] = heal.fighters; dummy(heal);
  h1.hp = 700;
  heal.keyDown('KeyO');
  run(heal, .7);
  assert.equal(h1.hp, 900, '复活 heals 20% of max health');
  run(heal, 1.1);
  h1.hp = 900;
  const cutHp = h1.hp;
  hit(heal, h2, h1, ROSTER[at('test-heavy')].skills[0], { hit: new Set() });
  assert.ok(Math.abs((cutHp - h1.hp) - plainLoss * .5) <= 2, `the window halves damage taken, ${cutHp - h1.hp} vs ${plainLoss}`);
  h1.hp = 900;
  run(heal, 5);
  assert.equal(h1.hp, 650, 'the bill takes 25% of max health');

  const bill = newGame(kan, at('test-heavy')); const [b1] = bill.fighters; dummy(bill);
  bill.keyDown('KeyO');
  run(bill, .7);
  b1.hp = 100;
  run(bill, 6);
  assert.equal(b1.hp, 0, 'the revival bill can kill');

  const music = newGame(kan, at('test-heavy')); const [m1] = music.fighters; dummy(music);
  music.fighters[1].controller = null;
  m1.energy = m1.energyMax;
  music.keyDown('KeyL');
  run(music, 1.2);
  const notes = music.projectiles.filter(p => p.fx === 'music-note');
  assert.ok(notes.length > 0, '让大家幸福的音乐 sends notes');
  assert.ok(notes.every(p => p.life <= .9), 'a note fades before it can circle back');

  // A projectile super still promises 霸体: a normal hit lands but cannot drop the pose.
  const stand = newGame(kan, at('test-heavy')); const [s1, s2] = stand.fighters; dummy(stand);
  s1.energy = s1.energyMax;
  stand.keyDown('KeyL');
  run(stand, .1);
  const pose = s1.attack;
  hit(stand, s2, s1, ROSTER[at('test-heavy')].skills[0], { hit: new Set() });
  assert.equal(s1.attack, pose, 'the piano super holds its pose through a normal hit');
  assert.equal(s1.stun, 0, 'the piano super does not stagger');
}

// hotaru: the stage device stands in her veil, the rebirth notes come home to heal,
// the war window buffs her, and happy moments roll the rainbow
{
  const ho = at('hotaru');
  const data = ROSTER[ho];
  assert.equal(JSON.stringify(data.bands), JSON.stringify(['millsage']), 'she stands with millsage');
  assert.deepEqual(data.skills[5].domain?.buffs, [
    { kind: 'regen', v: 20 },
    { kind: 'speed', v: 1.3, atk: 1.25 },
    { kind: 'lifesteal', v: .25 },
  ], 'the field buffs match the copy');
  const kinds = data.skills[5].domain!.buffs.map(b => b.kind);
  assert.equal(new Set(kinds).size, kinds.length, 'one field buff per kind: addMod would merge duplicates');

  // The device: summoned once, veils her, pins the recast, and only its death starts the clock.
  const dev = newGame(ho, at('test-heavy')); const [v1, v2] = dev.fighters; dummy(dev);
  dev.keyDown('KeyI');
  run(dev, .6);
  const device = dev.fighters.find(f => f.minion);
  assert.ok(device, 'the device joins the field');
  assert.ok(device!.apparatus && device!.basic && device!.easyAI && device!.taunt, 'the device is a taunting easy basic');
  assert.equal(device!.hp, 50, 'the device holds five percent of her health');
  assert.ok(v1.mods.some(m => m.kind === 'veil' && m.left > 0), 'she wears the veil while it stands');
  assert.ok(v1.cooldowns[3] > 9, 'the I slot stays shut while it stands');
  dev.keyDown('KeyI');
  run(dev, .2);
  assert.equal(dev.fighters.filter(f => f.minion).length, 1, 'a second press does not summon twice');
  addMod(v1, 'nocd', 5);
  dev.keyDown('KeyI');
  run(dev, .2);
  assert.equal(dev.fighters.filter(f => f.minion).length, 1, '安可 cannot re-summon over the standing device');
  // A lockstep reload keeps the device's reduced sheet, not the 1000-hp base.
  {
    const r = new Rng(7);
    const copy = newGame(ho, at('test-heavy'));
    loadGame(copy, new Rng(1), dumpGame(dev, r));
    const kept = copy.fighters.find(f => f.apparatus);
    assert.equal(kept?.data.hp, 50, 'a reloaded device keeps its 50-hp sheet');
    assert.equal(kept?.hp, device!.hp, 'and its current hp');
  }
  // The device is frail, but four fifths of what hits it lands on her body.
  const before = v1.hp;
  const poke = { ...ROSTER[at('test-heavy')].skills[0], damage: 100 };
  hit(dev, v2, device!, poke, { hit: new Set() });
  assert.ok(Math.abs(device!.hp - 30) < 1e-6, `the device takes one fifth of the hit, ${device!.hp}`);
  assert.ok(Math.abs(v1.hp - (before - 80)) < 1e-6, `her body bears the other four fifths, ${v1.hp}`);
  assert.equal(Math.round(dev.dealt[v2.team]), 100, 'report includes both the device and its owner');
  const dealtBefore = dev.dealt[v2.team];
  v1.hp = 10;
  v2.combo = 0; // Keep this separate hit at full damage instead of combo scaling.
  device!.invuln = 0;
  hit(dev, v2, device!, poke, { hit: new Set() });
  assert.equal(Math.round(dev.dealt[v2.team] - dealtBefore), 30, 'transferred damage counts actual hp loss, not overkill');
  assert.equal(dev.roundFin[v1.team], poke.name, 'a lethal device share credits the move that killed its owner');
  device!.hp = 0;
  run(dev, .1);
  assert.ok(!dev.fighters.some(f => f.minion), 'the broken device leaves');
  assert.ok(!v1.mods.some(m => m.kind === 'veil' && m.left > 0), 'the veil dies with the device');
  assert.ok(v1.cooldowns[3] > 9.5 && v1.cooldowns[3] <= 10, 'the recast starts counting from ten');

  // The notes: eight fan out, turn once, and every clean connection heals her.
  const reb = newGame(ho, at('test-heavy')); const [b1, b2] = reb.fighters; dummy(reb);
  b1.hp = 700;
  b2.x = b1.x + 150; b2.facing = -1;
  reb.keyDown('KeyO');
  run(reb, .4);
  const notes = reb.projectiles.filter(p => p.fx === 'rebirth');
  assert.equal(notes.length, 8, 'eight notes fly at once');
  assert.ok(notes.every(p => !p.returned), 'they start outbound');
  run(reb, 1.0);
  assert.ok(reb.projectiles.some(p => p.fx === 'rebirth' && p.returned), 'the notes turn to seek');
  run(reb, 2.4);
  const left = reb.projectiles.filter(p => p.fx === 'rebirth');
  assert.ok(left.length === 0 || left.some(p => p.locked), 'a note commits to its straight line when close');
  const healed = Math.round(b1.hp);
  assert.ok(healed > 700, `a clean connection sings health back, ${healed}`);

  // The war: seated at the piano, then the six-second field.
  const war = newGame(ho, at('test-heavy')); const [w1, w2] = war.fighters; dummy(war);
  w1.energy = w1.energyMax;
  war.keyDown('KeyL');
  war.step(STEP);
  assert.ok(war.effects.some(e => e.type === 'war-piano'), 'the grand piano is on screen from the first frame');
  assert.equal(war.domains.length, 0, 'the field waits for its active frame');
  assert.ok(war.effects.some(e => e.type === 'petal-rain'), 'the white petal rain enters with the cast');
  run(war, .7);
  assert.equal(war.domains.length, 1, 'the field opens on the active frame');
  assert.equal(war.domains[0].background, '/stages/hotaru-war.png', 'the field swaps the backdrop');
  assert.ok(war.effects.some(e => e.type === 'war-piano'), 'the grand piano drops in');
  const warPose = w1.attack;
  hit(war, w2, w1, ROSTER[at('test-heavy')].skills[0], { hit: new Set() });
  assert.equal(w1.attack, warPose, 'the war pose holds through a normal hit');
  run(war, 1.6);
  assert.ok(w1.attack === null || w1.attack.skill.fx !== 'war', 'the playing ends');
  assert.ok(w1.mods.some(m => m.kind === 'regen' && m.left > 4), 'the window regenerates');
  assert.ok(w1.mods.some(m => m.kind === 'speed' && m.left > 4), 'the window lifts her pace');
  assert.ok(w1.mods.some(m => m.kind === 'lifesteal' && m.left > 4), 'the window steals life');
  assert.ok(Math.abs(speedMul(w1) - 1.3) < 1e-9, 'the walk runs at +30%');
  assert.ok(Math.abs(atkMul(w1) - 1.25) < 1e-9, 'the swings run at +25%');
  run(war, 4.6);
  assert.ok(!w1.mods.some(m => (m.kind === 'regen' || m.kind === 'speed' || m.kind === 'lifesteal') && m.left > 0), 'the window closes after six seconds');

  // The piano shoves far ahead, but only a short way behind.
  {
    const front = newGame(ho, at('test-heavy')); const [f1, f2] = front.fighters; dummy(front);
    f1.energy = f1.energyMax;
    f2.x = f1.x + 430; f2.facing = -1;
    front.keyDown('KeyL');
    run(front, .7);
    assert.ok(f2.stun > 0 && f2.x > 700, `the piano shoves a far-forward target, x ${f2.x}`);
    run(front, 1.2);
    assert.ok(f2.x > 880, `the playing pose keeps pressing the shove, x ${f2.x}`);
    const back = newGame(ho, at('test-heavy')); const [b1, b2] = back.fighters; dummy(back);
    b1.energy = b1.energyMax;
    b2.x = b1.x - 200; b2.facing = 1;
    const rear = b2.x;
    back.keyDown('KeyL');
    run(back, .7);
    assert.equal(b2.stun, 0, 'the short rear reach leaves a target behind untouched');
    assert.ok(Math.abs(b2.x - rear) < 1, 'nothing pushes it from behind');
  }

  // 领域: recency covers, the covered clock keeps running, and it returns with its remainder
  {
    const g = newGame(ho, at('test-heavy')); const [a, b] = g.fighters; dummy(g);
    const s = ROSTER[ho].skills[5];
    const buffed = (f: typeof a) => f.mods.some(m => m.tag === 'domain' && m.left > 0);
    g.beginDomain(a, s);
    run(g, .5);
    assert.equal(g.domains.length, 1, 'the first field opens');
    assert.ok(buffed(a), 'the owner gets the domain buffs');
    const short = { ...s, domain: { ...s.domain!, time: 2 } };
    g.beginDomain(b, short);
    run(g, .5);
    assert.equal(g.domains.length, 2, 'the later field stacks on top');
    assert.ok(!buffed(a), 'the covered field stops applying');
    assert.ok(buffed(b), 'the covering field applies to its owner');
    assert.ok(Math.abs(g.domains[1].remaining - 1) < .02, 'the covering clock burns at double rate');
    for (let i = 0; i < Math.round(1.5 / STEP) && g.domains.length > 1; i++) g.step(STEP);
    assert.equal(g.domains.length, 1, 'the covering field ends');
    assert.equal(g.domains[0].owner, a.id, 'the covered field returns');
    assert.ok(buffed(a), 'its buffs come back');
    assert.ok(g.domains[0].remaining > 4.3 && g.domains[0].remaining < 4.6, `with the remaining time, ${g.domains[0].remaining}`);
  }

  // The rainbow: a forced proc on her own block, then the internal cooldown holds.
  const bow = newGame(ho, at('test-heavy')); const [r1, r2] = bow.fighters; dummy(bow);
  const spec = data.rainbow!;
  const realChance = spec.chance;
  spec.chance = 1;
  r1.blocking = true; r1.guard = 100; r1.facing = -1;
  r2.x = r1.x - 80; r2.facing = 1;
  const foe = ROSTER[at('test-heavy')].skills[0];
  hit(bow, r2, r1, foe, { hit: new Set() }, r2.x);
  assert.ok(r1.rainbowCd > 9, 'a blocked hit rolls the rainbow');
  const pop = bow.effects.find(e => e.type === 'rainbow-pop');
  assert.equal(bow.effects.filter(e => e.type === 'rainbow-pop').length, 1, 'the wash blooms');
  assert.equal(pop?.fighter, r1.id, 'the halo follows the fighter');
  const cdAfter = r1.rainbowCd;
  hit(bow, r2, r1, foe, { hit: new Set() }, r2.x);
  assert.equal(r1.rainbowCd, cdAfter, 'the internal cooldown holds off a second roll');
  assert.equal(bow.effects.filter(e => e.type === 'rainbow-pop').length, 1, 'no second pop inside the cooldown');

  // The tenth clean hit guarantees a proc without the roll, but the shared cooldown still holds.
  {
    const g = newGame(ho, at('test-heavy')); const [a, b] = g.fighters; dummy(g);
    spec.chance = 0;
    a.combo = 9; a.comboTime = 1;
    hit(g, a, b, ROSTER[ho].skills[0], { hit: new Set() });
    assert.ok(a.rainbowCd > 9, 'the tenth clean hit pays without the roll');
    assert.equal(g.effects.filter(e => e.type === 'rainbow-pop').length, 1, 'the tenth hit blooms once');
    a.combo = 9; a.comboTime = 1;
    hit(g, a, b, ROSTER[ho].skills[0], { hit: new Set() });
    assert.equal(g.effects.filter(e => e.type === 'rainbow-pop').length, 1, 'the shared cooldown blocks the next guarantee');
    spec.chance = 1;
  }
  spec.chance = realChance;
}

// chuchu: three jerky, and the hold note clears only if you block the whole emission
{
  const chu = at('chuchu');
  const data = ROSTER[chu];

  const held = newGame(chu, at('test-heavy')); const [h1, h2] = held.fighters; dummy(held);
  h1.energy = h1.energyMax;
  h2.x = h1.x + 200; h2.facing = -1;
  const heldHp = h2.hp;
  let hits = 0;
  const prev = held.audio.play.bind(held.audio);
  held.audio.play = (k) => { if (k === 'hit') hits++; prev(k); };
  held.keyDown('KeyL'); held.keyDown('ArrowDown');
  run(held, 3.2);
  held.audio.play = prev;
  assert.equal(h2.hp, heldHp, 'blocking the whole note resolves it');
  assert.ok(held.texts.some(t => t.text === 'Good'), 'a held note prints Good');
  assert.ok(hits >= 8, 'a held block ticks the hit sound');
  assert.ok(h2.guard > 45 && h2.guard < 55, 'a full block spends about half the guard');

  const low = newGame(chu, at('test-heavy')); const [n1, n2] = low.fighters; dummy(low);
  n1.energy = n1.energyMax;
  n2.x = n1.x + 200; n2.facing = -1; n2.guard = 20;
  const lowHp = n2.hp;
  let sawBad = false;
  low.keyDown('KeyL'); low.keyDown('ArrowDown');
  for (let i = 0; i < Math.round(2.4 / STEP); i++) {
    low.step(STEP);
    if (low.texts.some(t => t.text === 'Bad')) sawBad = true;
  }
  assert.ok(sawBad, 'running out of guard prints Bad');
  assert.ok(n2.hp < lowHp, 'a broken guard lets the note through');

  const cheek = newGame(chu, at('test-heavy')); const [c1, c2] = cheek.fighters; dummy(cheek);
  c1.energy = c1.energyMax;
  c2.x = c1.x + 70; c2.facing = -1;
  const cheekHp = c2.hp;
  cheek.keyDown('KeyL'); cheek.keyDown('ArrowDown');
  run(cheek, 3.2);
  assert.equal(c2.hp, cheekHp, 'a point-blank block still catches the note');

  const lap = newGame(chu, at('test-heavy')); const [u1, u2] = lap.fighters; dummy(lap);
  u1.energy = u1.energyMax;
  u2.x = u1.x + 10; u2.facing = -1;
  const lapHp = u2.hp;
  lap.keyDown('KeyL'); lap.keyDown('ArrowDown');
  run(lap, 3.2);
  assert.equal(u2.hp, lapHp, 'a block inside the note start still catches it');
  assert.ok(lap.texts.some(t => t.text === 'Good'), 'an overlapped block still resolves at the end');
  assert.ok(u2.guard > 45 && u2.guard < 55, 'an overlapped block still spends half the guard');

  const redo = newGame(chu, at('test-heavy')); const [v1, v2] = redo.fighters; dummy(redo);
  v1.energy = v1.energyMax;
  v2.x = v1.x + 400; v2.facing = -1;
  const redoHp = v2.hp;
  redo.keyDown('KeyL'); redo.keyDown('ArrowDown');
  run(redo, .9);
  redo.keyUp('ArrowDown');
  run(redo, .05);
  redo.keyDown('ArrowDown');
  run(redo, 2.4);
  assert.ok(v2.hp < redoHp, 'releasing an early block and pressing again still gets hit');
  assert.ok(!redo.texts.some(t => t.text === 'Good'), 'an early block cannot be recaught');

  const slip = newGame(chu, at('test-heavy')); const [w1, w2] = slip.fighters; dummy(slip);
  w1.energy = w1.energyMax;
  w2.x = w1.x + 240; w2.facing = -1; w2.guard = 5;
  const slipHp = w2.hp;
  slip.keyDown('KeyL'); slip.keyDown('ArrowDown');
  run(slip, 1.9);
  const slipMid = w2.hp;
  assert.ok(slipMid < slipHp, 'a thin guard breaks before the head arrives');
  run(slip, 1.3);
  assert.ok(w2.hp < slipMid, 'guard coming back does not catch the rest of the note');

  const early = newGame(chu, at('test-heavy')); const [e1, e2] = early.fighters; dummy(early);
  e1.energy = e1.energyMax;
  e2.x = e1.x + 400; e2.facing = -1;
  const earlyHp = e2.hp;
  early.keyDown('KeyL'); early.keyDown('ArrowDown');
  run(early, .5);
  assert.ok(early.texts.some(t => t.text === 'miss'), 'blocking early prints miss');
  run(early, 1.2);
  assert.ok(e2.hp < earlyHp, 'an early block is pierced');

  const dropped = newGame(chu, at('test-heavy')); const [d1, d2] = dropped.fighters; dummy(dropped);
  d1.energy = d1.energyMax;
  d2.x = d1.x + 200; d2.facing = -1;
  const dropHp = d2.hp;
  dropped.keyDown('KeyL'); dropped.keyDown('ArrowDown');
  run(dropped, 1.2);
  assert.equal(d2.hp, dropHp, 'the note waits while the block is held');
  const stopped = d1.attack && holdNoteSpan(d1.attack, d1, [d2]);
  assert.ok(stopped && Math.abs(stopped[1] - (d2.x - d1.x) * d1.facing) < 2, 'the head stops on their center');
  dropped.keyUp('ArrowDown');
  run(dropped, .2);
  assert.ok(d2.hp < dropHp, 'letting go of block eats the note');

  const air = newGame(chu, at('test-heavy')); const [a1, a2] = air.fighters; dummy(air);
  a1.energy = a1.energyMax;
  a2.facing = -1;
  const hp = a2.hp;
  air.keyDown('KeyL');
  for (let i = 0; i < Math.round(1.1 / STEP); i++) {
    a2.x = a1.x + 180;
    a2.y = FLOOR - 80;
    a2.vy = 0;
    air.step(STEP);
  }
  assert.ok(a2.hp < hp, 'a jump does not clear the note');

  const grind = newGame(chu, at('test-heavy')); const [g1, g2] = grind.fighters; dummy(grind);
  g1.energy = g1.energyMax;
  g2.facing = -1;
  grind.keyDown('KeyL');
  let ticks = 0;
  for (let i = 0; i < Math.round(4 / STEP); i++) {
    g2.x = g1.x + 200;
    g2.y = FLOOR;
    g2.vy = 0;
    g2.vx = 0;
    g2.facing = -1;
    grind.step(STEP);
    ticks = Math.max(ticks, g1.combo);
  }
  assert.equal(ticks, 10, 'a body that stays in the note eats ten hits');

  const far = newGame(chu, at('test-heavy')); const [r1, r2] = far.fighters; dummy(far);
  r1.energy = r1.energyMax;
  r1.x = 200;
  r2.facing = -1;
  const farHp = r2.hp;
  far.keyDown('KeyL');
  const until = (t: number) => {
    for (let i = 0; i < 600 && (r1.attack?.t ?? 0) < t; i++) { r2.x = r1.x + 440; far.step(STEP); }
  };
  until(.35 + .6);
  assert.equal(r2.hp, farHp, 'the far end is safe until the head flies there');
  until(.35 + 1.15);
  assert.ok(r2.hp < farHp, 'once the head is out the far end must hold too');

  const bin = newGame(chu, at('test-heavy')); const [b1] = bin.fighters; dummy(bin);
  bin.keyDown('KeyI');
  run(bin, .15);
  assert.equal(clipFor(b1).row, 0, 'the trash windup is the first cell');
  assert.equal(clipFor(b1).scale, 1.25, 'the trash column plays at 1.25');
  run(bin, .1);
  assert.equal(clipFor(b1).row, 1, 'the kick is the middle cell');
  assert.equal(bin.projectiles.filter(p => p.fx === 'trash').length, 1, 'the first wad leaves on the kick');
  run(bin, .55);
  assert.equal(clipFor(b1).row, 2, 'the last cell is still up');
  assert.ok((b1.attack?.t ?? 0) > .75 && (b1.attack?.t ?? 0) < .9, 'the last cell is still inside its 0.6s');
  run(bin, .12);
  assert.equal(b1.attack, null, 'the pose ends after the 0.6s last cell');
  const wads = bin.projectiles.filter(p => p.fx === 'trash');
  assert.equal(wads.length, 4, 'four paper wads roll out');
  assert.ok(wads.every(p => p.y === FLOOR && Math.sign(p.vx) === b1.facing), 'the wads stay on the floor and roll forward');
  const xs = wads.map(p => p.x * b1.facing).sort((a, b) => a - b);
  const gap = xs[1] - xs[0];
  assert.ok(gap > 30 && gap < 55 && xs[3] - xs[2] > 30, 'the wads leave one spot and pull apart');
}

// eve: tap is three cuts, a held key stances then waves, tea drains 30 and whiffs long,
// the cloak misses normals, bushido is seven cuts with no meter
{
  const eve = at('eve');
  const data = ROSTER[eve];
  assert.ok(data.view.kind === 'sprite' && data.view.specialScale === 0.95, 'the special sheet draws at 0.95 around the feet');
  assert.ok(data.view.kind === 'sprite' && data.view.worldScale === 1.1, 'the super sheet draws at 1.1 around the feet');
  assert.equal(data.bands?.[0], 'pastel-palettes', 'eve sits with Pastel*Palettes');
  assert.equal(ROSTER[eve - 1]?.id, 'hina', 'eve follows hina');
  const ult = data.skills[5];
  assert.equal(bushidoClip(0, ult).sheet, 'special', 'the raise lives on the special sheet');
  assert.equal(bushidoClip(ult.start, ult).sheet, 'world', 'the flurry lives on the super sheet');
  assert.equal(bushidoClip(ult.duration - .05, ult).row, 2, 'the sheathe is the last special cell');

  // clip routing: the tap replays the whole cut column once per wooden beat, not one held pose
  const pf = previewFighter(data, 0);
  pf.attack = { skill: data.skills[2], index: 2, serial: 1, t: 0, emitted: false, shots: 0, burst: 0, hit: new Set(), endure: 0, liftAt: 0, tossAt: 0, hold: -1, anchor: 0, mode: 1 };
  assert.deepEqual([clipFor(pf).col, clipFor(pf).row], [0, 0], 'the tap starts on the windup cell');
  pf.attack.t = IAIDO_DECIDE + .03;
  assert.equal(clipFor(pf).row, 1, 'the middle cell lands on the first cut');
  pf.attack.t = IAIDO_DECIDE + IAIDO_GAP * 2 + .03;
  assert.equal(clipFor(pf).row, 1, 'the third cut plays the middle cell again');
  pf.attack.t = data.skills[2].duration - IAIDO_RECOVER;
  assert.equal(clipFor(pf).row, 2, 'the tail holds the recover cell');

  const tap = newGame(eve, at('test-heavy')); const [t1, t2] = tap.fighters; dummy(tap);
  t2.x = t1.x + 70; t2.facing = -1;
  const tapHp = t2.hp;
  tap.keyDown('KeyU');
  run(tap, .05);
  tap.keyUp('KeyU');
  run(tap, 1.2);
  assert.ok(t2.hp < tapHp, 'a tap connects the wooden combo');
  assert.equal(tap.projectiles.filter(p => p.fx === 'iaido').length, 0, 'a tap fires no waves');

  const held = newGame(eve, at('test-heavy')); const [h1] = held.fighters; dummy(held);
  held.fighters[1].x = h1.x + 420;
  held.keyDown('KeyU');
  run(held, IAIDO_DECIDE + .12);
  assert.equal(h1.attack?.mode, 2, 'holding past the window is the stance');
  held.keyUp('KeyU');
  run(held, .25);
  assert.equal(held.projectiles.filter(p => p.fx === 'iaido').length, 3, 'release fires three waves');

  const cut = newGame(eve, at('test-heavy')); const [c1, c2] = cut.fighters; dummy(cut);
  c2.x = c1.x + 70; c2.facing = -1;
  cut.keyDown('KeyU');
  run(cut, IAIDO_DECIDE + .08);
  assert.equal(c1.attack?.mode, 2, 'she is still in the stance');
  cut.keyDown('Numpad1');
  run(cut, .45);
  assert.equal(cut.projectiles.filter(p => p.fx === 'iaido').length, 0, 'a hit during the stance fires nothing');

  const tea = newGame(eve, at('test-heavy')); const [e1, e2] = tea.fighters; dummy(tea);
  e2.x = e1.x + 140; e2.facing = -1; e2.energy = 100;
  tea.keyDown('KeyI');
  tea.keyUp('KeyI');
  let sips = 0, prev = 0;
  for (let i = 0; i < Math.round(1.2 / STEP); i++) {
    tea.step(STEP);
    const n = tea.texts.filter(t => t.text === '-10 气').length;
    if (n > prev) sips += n - prev;
    prev = n;
  }
  assert.equal(sips, 3, 'tea drains in three sips');
  assert.equal(e2.knocked, 0, 'tea does not knock down');

  const whiff = newGame(eve, at('test-heavy')); const [w1, w2] = whiff.fighters; dummy(whiff);
  w2.x = w1.x + 520;
  whiff.keyDown('KeyI');
  whiff.keyUp('KeyI');
  let whiffT = 0;
  for (let i = 0; i < Math.round(2 / STEP); i++) {
    whiff.step(STEP);
    if (w1.attack?.index === 3) whiffT = Math.max(whiffT, w1.attack.t);
  }
  assert.ok(whiffT > 1.5, `a tea whiff plays out, saw ${whiffT.toFixed(2)}`);

  const cloak = newGame(eve, at('test-heavy')); const [k1, k2] = cloak.fighters; dummy(cloak);
  cloak.keyDown('KeyO');
  cloak.keyUp('KeyO');
  run(cloak, .5);
  assert.ok(k1.mods.some(m => m.kind === 'veil' && m.left > 4), 'the cloak lasts about 5s');
  assert.ok(k1.braced > 4, 'the cloak is also brace');

  // 解控 shares one shockwave: the cloak has no melee of its own, yet still shoves and interrupts the ring
  const pulse = newGame(eve, at('test-heavy')); const [g1, g2] = pulse.fighters; dummy(pulse);
  g2.x = g1.x + 90; g2.facing = -1;
  const gx = g2.x;
  pulse.keyDown('KeyO');
  pulse.keyUp('KeyO');
  let stunSeen = 0, invAt = 0;
  for (let i = 0; i < Math.round(.5 / STEP); i++) {
    pulse.step(STEP);
    stunSeen = Math.max(stunSeen, g2.stun);
    invAt = Math.max(invAt, g1.invuln);
  }
  assert.ok(g2.x > gx + 40, `the shared escape shoves the ring, moved ${(g2.x - gx).toFixed(1)}`);
  assert.ok(stunSeen >= .28, `the shared escape interrupts, saw ${stunSeen}`);
  assert.ok(invAt >= .3, `a breakout cast grants the shared invuln, saw ${invAt}`);

  // the cloak cuts out of hitstun: the press comes out even while stunned, and clears it
  const bail = newGame(eve, at('test-heavy')); const [x1] = bail.fighters; dummy(bail);
  x1.stun = .5;
  x1.queue.push({ index: 4, ttl: .18 });
  let out = false;
  for (let i = 0; i < Math.round(.25 / STEP); i++) {
    bail.step(STEP);
    if (x1.attack?.index === 4) out = true;
  }
  assert.ok(out, 'the cloak comes out of hitstun');
  assert.equal(x1.stun, 0, 'the escape clears the stun');
  assert.ok(x1.mods.some(m => m.kind === 'veil'), 'the escape still veils her');
  const jab = k2.data.skills[0];
  const shot = { ...jab, type: 'projectile' as const, key: 'U', damage: 5 };
  const veiled = (roll: number) => {
    const g = new FightGame([ROSTER[eve], ROSTER[at('test-heavy')]], { mode: 'cpu', difficulty: 1, stage: STAGES[0], audio: silent, random: () => roll });
    const [a, b] = g.fighters;
    addMod(a, 'veil', 5);
    return { g, a, b };
  };
  {
    const { g, a, b } = veiled(0);
    const hp = a.hp;
    assert.equal(hit(g, b, a, jab, { hit: new Set() }), false, 'a normal misses under 20%');
    assert.equal(a.hp, hp, 'the miss deals no damage');
    assert.equal(hit(g, b, a, shot, { hit: new Set() }), false, 'a shot misses under 90%');
  }
  {
    const { g, a, b } = veiled(VEIL_NORMAL);
    assert.equal(hit(g, b, a, jab, { hit: new Set() }), true, 'a normal connects at 20%');
    assert.equal(hit(g, b, a, shot, { hit: new Set() }), false, 'a shot still misses at 20%');
  }
  {
    const { g, a, b } = veiled(VEIL_SHOT);
    assert.equal(hit(g, b, a, shot, { hit: new Set() }), true, 'a shot connects at 90%');
  }
  const grab = { ...jab, type: 'grab' as const, key: 'I', damage: 10 };
  const rooted = { ...shot, root: 1 };
  const { g, a, b } = veiled(0);
  assert.equal(hit(g, b, a, grab, { hit: new Set() }), true, 'a grab connects through the veil');
  assert.equal(hit(g, b, a, rooted, { hit: new Set() }), true, 'a rooting shot connects through the veil');

  const bush = newGame(eve, at('test-heavy')); const [b1, b2] = bush.fighters; dummy(bush);
  b2.x = b1.x + 50; b2.facing = -1;
  b1.energy = b1.energyMax;
  const x0 = b1.x;
  bush.keyDown('KeyL');
  run(bush, BUSHIDO_LUNGE);
  assert.equal(b1.attack?.shots ?? 0, 0, 'the cuts wait until the lunge ends');
  assert.ok(Math.abs(b1.x - x0 - BUSHIDO_SPAN) < 1.5, `the lunge covers 15% of the stage, moved ${(b1.x - x0).toFixed(1)}`);
  const planted = b1.x;
  run(bush, .1);
  assert.equal(b1.attack?.shots ?? 0, 0, 'the cuts have not started');
  assert.ok(Math.abs(b1.x - planted) < 1, 'she plants after the lunge');
  let swings = 0, down = false, energyAt = -1, cutX = NaN, sheatheX = NaN;
  for (let i = 0; i < Math.round(2 / STEP); i++) {
    bush.step(STEP);
    if (b1.attack?.index === 5) {
      const a = b1.attack;
      if (Number.isNaN(cutX) && a.t >= a.skill.start) cutX = b1.x;
      if (Number.isNaN(sheatheX) && a.t >= a.skill.duration - BUSHIDO_TAIL) sheatheX = b1.x;
      swings = Math.max(swings, a.shots);
      if (swings === 7) energyAt = b1.energy;
    }
    if (b2.knocked > 0) down = true;
  }
  assert.ok(Math.abs(sheatheX - cutX - BUSHIDO_CREEP) < 2, `the cuts creep about 70px, moved ${(sheatheX - cutX).toFixed(1)}`);
  assert.equal(swings, 7, 'bushido swings seven times');
  assert.equal(energyAt, 0, 'bushido grants no meter');
  assert.ok(down, 'the last cut knocks down');
}

{
  assert.equal(cleanCode('k7qm'), 'K7QM', 'room codes uppercase');
  assert.equal(cleanCode('o0i1'), '', 'room codes drop ambiguous characters');
  assert.equal(packBits(new Set(['KeyA', 'KeyJ']), false), BIT_LEFT | BIT_ATK, 'held left and light pack to those bits');
  assert.equal(packBits(new Set(), true) & BIT_SOFT, BIT_SOFT, 'a touch pad sets the soft bit');
  const hello = JSON.stringify({ t: 'hello', build: NET_BUILD, charId: 'uika' });
  assert.deepEqual(await decodeFrame(hello), { t: 'hello', build: NET_BUILD, charId: 'uika' }, 'a text frame is a hello');
  assert.deepEqual(await decodeFrame(new TextEncoder().encode(hello).buffer), { t: 'hello', build: NET_BUILD, charId: 'uika' }, 'an arraybuffer frame is a hello');
  assert.deepEqual(await decodeFrame(new Blob([hello])), { t: 'hello', build: NET_BUILD, charId: 'uika' }, 'a blob frame is a hello');
  assert.equal(await decodeFrame(new Uint8Array([1, 2, 3])), null, 'a non-json frame is dropped');
  const oversized = JSON.stringify({ text: 'x'.repeat(300_000) });
  for (const frame of [oversized, new TextEncoder().encode(oversized), new Blob([oversized])]) {
    assert.equal(await decodeFrame(frame), null, 'oversized frames are dropped before parsing');
  }
  const base = 'v=0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\n';
  const line = 'candidate:1 1 udp 1 10.0.0.2 9 typ host';
  const sealed = sealCandidates(base, [line, 'a=' + line]);
  assert.equal(sealed, base + 'a=' + line + '\r\n', 'a gathered candidate is sealed once');
  assert.equal(sealCandidates(sealed, [line]), sealed, 'sealing again does not duplicate');
  assert.equal(relayAddressCount([
    'candidate:1 1 udp 1 139.59.106.152 50000 typ relay raddr 1.2.3.4 rport 9',
    'candidate:2 1 udp 1 139.59.106.152 50001 typ relay',
    'a=candidate:3 1 tcp 1 1.1.1.1 3478 typ relay',
  ]), 2, 'relay addresses count distinct TURN hosts');
  assert.deepEqual(turnHosts([
    { urls: ['stun:stun.cloudflare.com:3478', 'turn:turn.cloudflare.com:3478?transport=udp', 'turns:turn.cloudflare.com:5349?transport=tcp'] },
    { urls: ['turn:203.0.113.10:3478?transport=udp', 'turn:203.0.113.10:3478?transport=tcp'] },
  ]), ['turn.cloudflare.com', '203.0.113.10'], 'UDP and TCP on one TURN host count once');
  assert.equal(turnUrlHost('turn:user@203.0.113.10:3478'), '', 'a TURN URL with userinfo is not a host');
  const two = ['turn.cloudflare.com', '203.0.113.10'];
  assert.equal(relaysCovered(two, ['turn.cloudflare.com'], 2), false, 'two relay IPs from the fast TURN host do not cover the other host');
  assert.equal(relaysCovered(two, ['turn.cloudflare.com', '203.0.113.10'], 1), true, 'one relay from each TURN host is enough');
  assert.equal(relaysCovered(two, [], 2), true, 'missing candidate.url falls back to distinct relay addresses');
  const candidates = new Map<string, unknown>([
    ['transport', { type: 'transport', selectedCandidatePairId: 'pair' }],
    ['pair', { localCandidateId: 'local', remoteCandidateId: 'remote', currentRoundTripTime: .023 }],
    ['local', { candidateType: 'host' }],
    ['remote', { candidateType: 'srflx' }],
    ['unused', { candidateType: 'relay' }],
  ]);
  assert.deepEqual(selectedPath(candidates as unknown as RTCStatsReport), { route: 'direct', rtt: 23 }, 'gathered but unused relay candidates do not label the match');
  candidates.set('remote', { candidateType: 'relay' });
  assert.deepEqual(selectedPath(candidates as unknown as RTCStatsReport), { route: 'relay', rtt: 23 }, 'either selected side can be relayed');
}

{
  const stunSdp = 'v=0\r\na=candidate:1 1 UDP 2048 pc.local 52660 typ host\r\n';
  const relay = 'candidate:2 1 UDP 1024 203.0.113.2 52661 typ relay';
  const url = 'turns:turn.cloudflare.com:443?transport=tcp';
  const ice = [{ urls: url, username: 'stub', credential: 'stub' }];
  const peers: GatheringPeer[] = [];
  class GatheringPeer extends EventTarget {
    iceGatheringState = 'gathering';
    localDescription?: RTCSessionDescriptionInit;
    createDataChannel() { return Object.assign(new EventTarget(), { readyState: 'open' }); }
    createOffer() { return { type: 'offer', sdp: stunSdp }; }
    createAnswer() { return { type: 'answer', sdp: stunSdp }; }
    setRemoteDescription() {}
    setLocalDescription(description: RTCSessionDescriptionInit) {
      this.localDescription = description;
      peers.push(this);
    }
    receiveRelay() {
      this.dispatchEvent(Object.assign(new Event('icecandidate'), { candidate: { type: 'relay', candidate: relay, url } }));
    }
  }
  const browserGlobals = new Map(['window', 'RTCPeerConnection'].map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    Object.defineProperty(globalThis, 'window', { configurable: true, value: { setTimeout } });
    Object.defineProperty(globalThis, 'RTCPeerConnection', { configurable: true, value: GatheringPeer });
    const offer = createHost(undefined, ice);
    const answer = createGuest(stunSdp, undefined, ice);
    await new Promise<void>(resolve => setImmediate(resolve));
    mock.timers.tick(6000);
    for (const peer of peers) peer.receiveRelay();
    mock.timers.tick(1000);
    for (const { sdp } of await Promise.all([offer, answer])) {
      assert.ok(sdp.includes(relay), 'offer and answer keep a working TURN candidate that arrives after five seconds');
    }
  } finally {
    mock.timers.reset();
    for (const [name, previous] of browserGlobals) {
      if (previous) Object.defineProperty(globalThis, name, previous);
      else Reflect.deleteProperty(globalThis, name);
    }
  }
}

// online: the guest's normals and skills come out on the host, through the same pad the wire carries
{
  const pair = (initialSoft: boolean) => {
    const opts = { mode: 'cpu' as const, difficulty: 1, stage: STAGES[0], audio: silent, random: rng(5) };
    const host = new FightGame([ROSTER[at('test-fast')], ROSTER[at('test-ranged')]], { ...opts, controllers: [0, 1], netRole: 'host' });
    const guest = new FightGame([ROSTER[at('test-fast')], ROSTER[at('test-ranged')]], { ...opts, controllers: [null, null], netRole: 'guest' });
    const taps = new Array(TAP_SLOTS).fill(0);
    guest.onKey = code => { const i = tapSlot(code); if (i >= 0) taps[i] = (taps[i] + 1) % 256; };
    let soft = initialSoft;
    guest.onKeyUp = (code, dodge) => { if (code === 'KeyS') soft = !dodge; };
    const remote = new RemotePad();
    let inbox: string[] = [];
    const book = new IdBook();
    const objs = new Map<string, object>();
    let painted: WireState | null = null;
    // One wire message per guest frame, JSON like the data channel; the host folds them all next frame.
    const send = () => inbox.push(JSON.stringify({ t: 'in', n: 0, bits: packBits(guest.keys, soft), taps: taps.slice() }));
    const hostFrame = () => {
      for (const raw of inbox) remote.apply(host, readPad(JSON.parse(raw))!);
      inbox = [];
      for (let i = 0; i < 2; i++) host.step(STEP);
      const cur = captureState(host, book);
      applyState(guest, cur, painted, objs);
      painted = cur;
    };
    run(host, 2.3);
    assert.equal(host.phase, 'fight', 'online host reaches the fight');
    const p2 = host.fighters[1];
    p2.cooldowns.fill(0);
    const settle = () => { for (let i = 0; i < 160; i++) { send(); hostFrame(); } p2.cooldowns.fill(0); p2.x = 700; host.fighters[0].x = 200; };
    const watch = (frames: number) => {
      let seen: { index: number; air: boolean } | null = null;
      for (let i = 0; i < frames && !seen; i++) {
        hostFrame();
        if (p2.attack) seen = { index: p2.attack.index, air: !!p2.attack.skill.air };
      }
      return seen;
    };
    return { host, guest, p2, send, hostFrame, settle, watch, drop: () => { inbox = []; } };
  };

  // Keyboard J, K, U held for a few frames.
  {
    const w = pair(false);
    for (const [code, index] of [['KeyJ', 0], ['KeyK', 1], ['KeyU', 2]] as const) {
      w.settle();
      w.guest.keyDown(code); w.send();
      const seen = w.watch(6);
      w.guest.keyUp(code); w.send();
      assert.equal(seen?.index, index, 'guest ' + code + ' fires slot ' + index + ' on the host');
      assert.equal(seen?.air, false, 'guest ' + code + ' is a ground move');
    }
    // A keyboard tap that presses and lets go between two host frames still lands.
    w.settle();
    w.guest.keyDown('KeyJ'); w.send(); w.guest.keyUp('KeyJ'); w.send();
    assert.equal(w.watch(6)?.index, 0, 'a press+release folded into one host frame is still a light');
    // The press packet is lost; the later one still carries the count.
    w.settle();
    w.guest.keyDown('KeyK'); w.send(); w.drop(); w.guest.keyUp('KeyK'); w.send();
    assert.equal(w.watch(6)?.index, 1, 'a lost press packet does not lose the heavy');
    // Jump, then J and K in the air.
    for (const [code, index] of [['KeyJ', 0], ['KeyK', 1]] as const) {
      w.settle();
      w.guest.keyDown('KeyW'); w.send(); w.hostFrame(); w.guest.keyUp('KeyW'); w.send();
      for (let i = 0; i < 6; i++) w.hostFrame();
      assert.ok(w.p2.y < FLOOR - 10, 'guest jump leaves the floor');
      w.guest.keyDown(code); w.send();
      const seen = w.watch(6);
      w.guest.keyUp(code); w.send();
      assert.equal(seen?.index, index, 'guest air ' + code + ' fires slot ' + index);
      assert.equal(seen?.air, true, 'guest air ' + code + ' is the air version');
    }
  }

  // Touch: a short tap is keyDown+keyUp in one call (light), a long press holds K (heavy).
  {
    const w = pair(true);
    w.settle();
    w.guest.keyDown('KeyJ'); w.guest.keyUp('KeyJ'); w.send();
    assert.equal(w.watch(6)?.index, 0, 'a touch tap is a light on the host');
    w.settle();
    w.guest.keyDown('KeyK'); w.send();
    for (let i = 0; i < 12; i++) w.send();
    const seen = w.watch(6);
    w.guest.keyUp('KeyK'); w.send();
    assert.equal(seen?.index, 1, 'a touch long press is a heavy on the host');
    // The held-bits-only wire this replaces never saw the tap.
    w.settle();
    w.guest.keyDown('KeyJ'); w.guest.keyUp('KeyJ');
    applyRemoteBits(w.host, packBits(w.guest.keys, true));
    let old = false;
    for (let i = 0; i < 6; i++) { w.host.step(STEP); if (w.p2.attack) old = true; }
    assert.equal(old, false, 'held bits alone drop a same-tick tap (the bug this fixes)');
  }

  // Touch guard button and blank-screen back-dodge share KeyS but have different releases.
  for (const dodge of [false, true]) {
    const w = pair(true);
    w.guest.keyDown('KeyS'); w.guest.keyUp('KeyS', dodge);
    w.send(); w.hostFrame();
    assert.equal(w.p2.dodge > 0, dodge, 'snapshots replay the touch gesture after a lost or unsampled keydown');

    const lock = pair(true);
    const pad = new LocalPad(lock.guest, 1);
    assert.equal(pad.fighters, lock.guest.fighters, 'LocalPad exposes fighters for touch parry check');
    assert.equal(pad.localController, 1, 'guest lockstep LocalPad tracks local seat controller');
    pad.keyDown('KeyS'); pad.keyUp('KeyS', dodge);
    new RemotePad().apply(lock.host, pad.sample());
    lock.host.step(STEP);
    assert.equal(lock.p2.dodge > 0, dodge, 'lockstep distinguishes a guard-button tap from a back-dodge');
  }

  // The host's own keyboard drives 1P only; 2P keys belong to the wire.
  {
    const w = pair(false);
    assert.equal(w.host.isLocalControl('KeyJ'), true, 'host J is local');
    assert.equal(w.host.isLocalControl('Numpad1'), false, 'host numpad is not local online');
    assert.equal(w.host.isLocalControl('ArrowLeft'), false, 'host arrows are not local online');
    assert.equal(newGame().isLocalControl('ArrowLeft'), true, 'offline every control is local');
    w.host.togglePause(true);
    assert.equal(w.host.paused, false, 'online pause never stops the match');
    assert.equal(w.host.netMenu, true, 'online pause opens the menu');
  }
  assert.equal(readPad({ bits: 1, taps: [1] }), null, 'a short tap list is refused');
}

// online wire: every fighter field the host has reaches the guest, deltas fit one packet, loss heals
{
  const opts = { mode: 'cpu' as const, difficulty: 2, stage: STAGES[0], audio: silent };
  const sample = rng(31);
  let maxPart = 0;
  let parts = 0;
  for (let a = 0; a < PLAYABLE.length; a++) {
    const b = (a + 7) % PLAYABLE.length;
    const host = new FightGame([PLAYABLE[a], PLAYABLE[b]], { ...opts, random: rng(a + 3), controllers: [null, null], netRole: 'host' });
    const guest = new FightGame([PLAYABLE[a], PLAYABLE[b]], { ...opts, random: rng(1), controllers: [null, null], netRole: 'guest' });
    const book = new IdBook();
    const sent = new Map<number, WireState>();
    const have = new Map<number, WireState>();
    const objs = new Map<string, object>();
    let painted: WireState | null = null;
    let ack = 0;
    let shownN = 0;
    for (let n = 1; n <= 240; n++) {
      for (let i = 0; i < 4; i++) host.step(STEP);
      const cur = captureState(host, book);
      const base = ack ? sent.get(ack)! : null;
      const { changes, gone } = diffState(base, cur);
      sent.set(n, cur);
      const texts = splitParts(n, ack, changes, gone).map((items, i, all) => partText({ t: 's', m: 0, n, b: ack, i, k: all.length }, items, gone));
      const got: ReturnType<typeof readPart>[] = [];
      for (const text of texts) {
        const size = new TextEncoder().encode(text).length;
        maxPart = Math.max(maxPart, size);
        parts++;
        // 20% loss, both ways.
        if (sample() < .2) continue;
        got.push(readPart(JSON.parse(text)));
      }
      if (got.length !== texts.length) continue;
      const b0 = got[0]!.b;
      const st = patchState(b0 ? have.get(b0)! : null, got.flatMap(p => p!.d), got[0]!.x);
      have.set(n, st);
      applyState(guest, st, painted, objs);
      painted = st;
      shownN = n;
      if (sample() >= .2) ack = shownN;
    }
    assert.ok(shownN > 200, PLAYABLE[a].id + ': the guest keeps up under 20% loss (' + shownN + ')');
    // The guest's own objects, captured the same way, must match the host's last painted state field for field.
    const back = captureState(guest, new IdBook());
    const want = sent.get(shownN)!;
    for (const [key, fields] of want) {
      if (key[0] !== 'f' && key !== 'g') continue;
      const mine = back.get(key);
      assert.ok(mine, PLAYABLE[a].id + ': guest has ' + key);
      for (const [k, v] of fields) {
        if (k === 'charId') continue;
        assert.equal(mine!.get(k), v, PLAYABLE[a].id + ' vs ' + PLAYABLE[b].id + ': ' + key + '.' + k + ' reaches the guest');
      }
    }
    const shotsHost = [...want.keys()].filter(k => k[0] === 'p' || k[0] === 'e').sort();
    const shotsGuest = [...objs.keys()].filter(k => k[0] === 'p' || k[0] === 'e').sort();
    assert.deepEqual(shotsGuest, shotsHost, PLAYABLE[a].id + ': the guest holds the same shots and effects, by id');
  }
  assert.ok(maxPart <= PART_BYTES, 'every snapshot message fits one packet, largest ' + maxPart + ' bytes');
  // NO_WIRE must name real Fighter fields, or it is hiding nothing and a rename slipped through.
  const f = newGame().fighters[0] as unknown as Record<string, unknown>;
  for (const k of NO_WIRE) assert.ok(k in f, 'NO_WIRE ' + k + ' is a Fighter field');
  for (const k of GAME_FIELDS) assert.ok(k in newGame(), 'GAME_FIELDS ' + k + ' is a FightGame field');
  const book = new IdBook();
  const o = {};
  assert.equal(book.of(o), book.of(o), 'an object keeps its wire id');
  assert.ok(book.of({}) !== book.of(o), 'two objects get two ids');
}

// online input: samples play on the guest's clock, so jitter does not change spacing or hold length
{
  const clock = new InputClock();
  const jit = rng(5);
  const idle = [0, 0, 0, 0, 0, 0, 0, 0];
  const taps = [0, 0, 0, 1, 0, 0, 0, 0];
  // A second of 30Hz heartbeats at 40–100ms one-way, then press K at 1000, still held at 1100, release at 1180.
  const sent: PadEvent[] = [];
  for (let i = 0; i < 30; i++) sent.push([i + 1, i * 33, 0, idle]);
  sent.push([31, 1000, BIT_ATK << 1, taps], [32, 1100, BIT_ATK << 1, taps], [33, 1180, 0, taps]);
  const arrivals = sent.map(e => [Math.round(e[1] + 40 + jit() * 60), e] as [number, PadEvent]);
  const played: [number, PadEvent][] = [];
  for (let now = 0; now < 1600; now++) {
    for (const [at, e] of arrivals) if (at === now) clock.push([e], now);
    for (const e of clock.due(now)) if (e[0] > 30) played.push([now, e]);
  }
  assert.equal(played.length, 3, 'all three samples play');
  const held = played[2][0] - played[0][0];
  assert.ok(Math.abs(held - 180) <= 8, 'a 180ms hold plays as ' + held + 'ms despite 40–100ms jitter');
  assert.ok(clock.jitter > 0 && clock.jitter <= 120, 'the jitter margin adapts (' + clock.jitter.toFixed(0) + 'ms)');
  // Redundancy: a packet repeating old samples adds nothing twice.
  clock.push([played[0][1], played[1][1]], 2000);
  assert.equal(clock.due(5000).length, 0, 'repeated samples do not replay');
  assert.deepEqual(readEvents([[1, 2, 3, [0, 0, 0, 0, 0, 0, 0, 0]], ['x'], [2, 3, 4, [1]]]), [[1, 2, 3, [0, 0, 0, 0, 0, 0, 0, 0]]], 'malformed samples are dropped');
  assert.equal(parseIce(undefined).length, 2, 'no ICE setting keeps the two STUN servers');
  assert.deepEqual(parseIce('[{"urls":"turn:t.example:3478","username":"u","credential":"c"}]').map(s => s.urls), ['turn:t.example:3478'], 'VITE_ICE_SERVERS takes a TURN');
  assert.equal(parseIce('not json').length, 2, 'a broken ICE setting falls back');
  assert.deepEqual(iceList([{ urls: 'turn:t.example:3478' }, {}, null, { urls: ['turn:a:3478'] }]).map(s => s.urls), ['turn:t.example:3478', ['turn:a:3478']], 'iceList keeps only entries with urls');
  const endpointSrc = readFileSync('src/net/endpoint.ts', 'utf8');
  assert.ok(!endpointSrc.includes('tcloudbase.com'), 'src/net/endpoint.ts must not hardcode the live CloudBase URL');
  const mailboxSrc = readFileSync('cloudbase/functions/mailbox/index.js', 'utf8');
  assert.ok(mailboxSrc.includes('const TURN_TTL = 600;'), 'mailbox TURN credentials must stay short-lived (600s)');
  assert.ok(mailboxSrc.includes('TURN_DAILY_MAX'), 'mailbox must enforce a daily TURN mint cap');
  assert.ok(mailboxSrc.includes('TURN_IP_DAILY_MAX') && mailboxSrc.includes('TURN_IP_CD_MS'), 'mailbox must enforce per-IP TURN cooldown and daily cap');
  assert.ok(mailboxSrc.includes('TURN_DAILY_BYTES_MAX') && mailboxSrc.includes('TURN_MONTHLY_BYTES_MAX') && mailboxSrc.includes('TURN_SPIKE_BYTES_MAX'), 'mailbox must enforce daily, monthly, and spike Cloudflare TURN byte caps');
  assert.ok(mailboxSrc.includes('callsTurnUsageAdaptiveGroups') && mailboxSrc.includes('/revoke'), 'mailbox must query Cloudflare GraphQL usage and actively revoke credentials on trip');
  assert.ok(mailboxSrc.includes('revokePending'), 'mailbox must persist failed TURN revokes');
  assert.ok(!mailboxSrc.includes('slice(-30)') && !mailboxSrc.includes('slice(-29)'), 'mailbox must not drop live TURN usernames before revoke');
  assert.ok(mailboxSrc.includes('QUEUE_MAX = 20') && mailboxSrc.includes('OPEN_MAX = 30'), 'mailbox must cap concurrent queue waiters and unjoined open rooms');
  assert.ok(mailboxSrc.includes('!room.joined'), 'mailbox turn endpoint must reject unjoined rooms');
  const onlineSrc = readFileSync('src/ui/online.ts', 'utf8');
  assert.ok(onlineSrc.includes('res.joined === true'), 'asHost must wait for a guest to join before minting TURN credentials');
}

// lockstep: the seeded sim is deterministic for every character, frame by frame, and an exact dump resumes it
{
  const pads = (seed: number) => {
    const r = rng(seed);
    const taps = [0, 0, 0, 0, 0, 0, 0, 0];
    let bits = 0;
    return () => {
      if (r() < .15) bits = Math.floor(r() * 1024) & ~(1 << 10);
      if (r() < .1) { const i = Math.floor(r() * 8); taps[i] = (taps[i] + 1) % 256; }
      return { bits, taps: taps.slice() };
    };
  };
  const make = (a: number, b: number, seed: number) => {
    const r = new Rng(seed);
    const g = new FightGame([PLAYABLE[a], PLAYABLE[b]], { mode: 'cpu', difficulty: 1, stage: STAGES[0], audio: silent, random: r.next, controllers: [0, 1], netRole: 'lock' });
    return { g, r, p: [new RemotePad(0), new RemotePad(1)] };
  };
  const LOCK_TICKS = 900, LOCK_DUMP = 300;
  let resumed = 0, exactPairs = 0;
  for (let a = 0; a < PLAYABLE.length; a++) {
    const b = (a + 3) % PLAYABLE.length;
    const x = make(a, b, 1000 + a), y = make(a, b, 1000 + a);
    const p0 = pads(a * 7 + 1), p1 = pads(a * 7 + 2);
    let z: ReturnType<typeof make> | null = null;
    // Mod closures (onExpire / pulse / hurt) cannot travel (lock.ts dumpGame); a pair with one live at the dump is not
    // expected to resume, so it is left out of the count rather than diluting it.
    let exact = false;
    // 15s per pair, dumped at 5s: enough for every kit to cast and trade; the old 30s doubled the run for no new coverage.
    for (let t = 0; t < LOCK_TICKS; t++) {
      const i0 = p0(), i1 = p1();
      for (const w of z ? [x, y, z] : [x, y]) {
        w.p[0].apply(w.g, i0); w.p[1].apply(w.g, i1);
        for (let k = 0; k < TICK_STEPS; k++) w.g.step(STEP);
      }
      const hx = hashGame(x.g, x.r);
      assert.equal(hashGame(y.g, y.r), hx, PLAYABLE[a].id + ' vs ' + PLAYABLE[b].id + ': same seed and pads, same sim at tick ' + t);
      if (z && exact && hashGame(z.g, z.r) === hx) resumed++;
      if (t === LOCK_DUMP) {
        exact = !x.g.fighters.some(f => f.mods.some(m => m.left > 0 && (!!m.onExpire || !!m.pulse || !!m.hurt)));
        if (exact) exactPairs++;
        z = make(a, b, 1);
        loadGame(z.g, z.r, dumpGame(x.g, x.r));
        z.p[0].taps = x.p[0].taps.slice(); z.p[1].taps = x.p[1].taps.slice();
      }
    }
  }
  // A resync is exact when no closure-carrying mod is live: those pairs stay in step for the rest of the run.
  const after = LOCK_TICKS - LOCK_DUMP - 1;
  assert.ok(exactPairs > PLAYABLE.length * .7, 'most pairs dump with no closure-carrying mod live (' + exactPairs + ' of ' + PLAYABLE.length + ')');
  assert.ok(resumed > exactPairs * after * .98, 'an exact dump resumes the sim in step (' + resumed + ' of ' + exactPairs * after + ' ticks)');
}

// lockstep sessions over a lossy, laggy link: in step, a forced desync resyncs, repeated ones fall back
{
  const run = (opts: { loss: number; delay: number; jitter: number; poisonAt?: number[]; seconds: number }) => {
    const r = rng(77);
    const seed = 4242;
    const logs: string[] = [];
    let fellBack = '';
    const muted = [0, 0];
    type Wire = { at: number; to: 0 | 1; text?: string; rel?: Record<string, unknown> };
    let wire: Wire[] = [];
    let now = 0;
    const sessions: LockSession[] = [];
    const pad = pads2(5);
    for (const side of [0, 1] as const) {
      const rr = new Rng(seed);
      const g = new FightGame([PLAYABLE[0], PLAYABLE[4]], { mode: 'cpu', difficulty: 1, stage: STAGES[0], audio: silent, random: rr.next, controllers: [0, 1], netRole: 'lock' });
      const other = (1 - side) as 0 | 1;
      sessions.push(new LockSession(g, rr, side, {
        sendFast: text => { if (r() >= opts.loss) wire.push({ at: now + opts.delay + r() * opts.jitter, to: other, text }); },
        sendRel: msg => wire.push({ at: now + opts.delay + opts.jitter, to: other, rel: JSON.parse(JSON.stringify(msg)) }),
        sample: () => pad[side](),
        mute: on => { muted[side] += on ? 1 : 0; },
        fallback: why => { fellBack = why; },
        log: t => logs.push(t),
      }));
    }
    for (let frame = 0; frame < opts.seconds * 60; frame++) {
      now += TICK_MS;
      const due = wire.filter(w => w.at <= now).sort((a, b) => a.at - b.at);
      wire = wire.filter(w => w.at > now);
      for (const w of due) {
        const msg = w.rel ?? JSON.parse(w.text!);
        if (msg.t === 'giveup') sessions[w.to].onGiveUp(String(msg.why));
        else sessions[w.to].onMessage(msg, now);
      }
      if (opts.poisonAt?.includes(frame)) sessions[1].poison();
      for (const s of sessions) s.frame(now);
      if (fellBack) break;
    }
    return { sessions, logs, fellBack, muted };
  };
  function pads2(seed: number) {
    const r = rng(seed);
    return [0, 1].map(() => {
      const taps = [0, 0, 0, 0, 0, 0, 0, 0];
      let bits = 0;
      return () => {
        if (r() < .1) bits = Math.floor(r() * 1024) & ~(1 << 10);
        if (r() < .08) { const i = Math.floor(r() * 8); taps[i] = (taps[i] + 1) % 256; }
        return { bits, taps: taps.slice() };
      };
    });
  }
  const clean = run({ loss: .2, delay: 50, jitter: 60, seconds: 20 });
  const [h, gst] = clean.sessions;
  assert.ok(h.tick > 20 * 60 * .7, 'lockstep keeps up under 20% loss and 50–110ms (tick ' + h.tick + ')');
  assert.ok(h.delay >= 3 && h.delay <= 8, 'input delay adapts within 3–8 ticks (' + h.delay + ')');
  assert.equal(clean.logs.filter(l => l.includes('resync')).length, 0, 'no desync on a clean run: ' + clean.logs.join(' | '));
  const k = Math.min(h.tick, gst.tick);
  assert.ok(Math.abs(h.tick - gst.tick) <= 10, 'the two sides stay within a few ticks');
  assert.equal(clean.fellBack, '', 'no fallback on a clean run');
  void k;
  const once = run({ loss: .1, delay: 40, jitter: 30, seconds: 12, poisonAt: [200] });
  assert.equal(once.logs.filter(l => l.includes('resync #')).length, 1, 'a poisoned guest is caught and resynced once: ' + once.logs.join(' | '));
  assert.ok(once.logs.some(l => l.includes('resynced to tick')), 'the guest restores from the host');
  assert.ok(once.muted[1] >= 1, 'the replay after a resync is muted');
  assert.equal(once.fellBack, '', 'one desync does not fall back');
  const many = run({ loss: .1, delay: 40, jitter: 30, seconds: 30, poisonAt: [200, 500, 800, 1100, 1400] });
  assert.ok(many.fellBack.length > 0, 'repeated desyncs hand the match to snapshots: ' + many.logs.join(' | '));
  const dead = run({ loss: .97, delay: 40, jitter: 30, seconds: 12 });
  assert.ok(dead.fellBack.length > 0, 'a link that cannot keep up falls back');
  // High-RTT links (> SNAP_RTT_MS = 230ms, e.g. China LAX TURN at 290–435ms or extreme 950ms) hand off within 3 RTT samples during the round intro
  for (const [label, oneWay, jitter, maxFrames] of [
    ['LAX fast 290ms', 145, 10, 70],
    ['LAX median 350ms', 160, 35, 75],
    ['LAX slow 435ms', 210, 15, 80],
    ['extreme 950ms', 465, 20, 100],
  ] as const) {
    const hi = run({ loss: .05, delay: oneWay, jitter, seconds: 3 });
    assert.equal(hi.fellBack, '高延迟直切快照', label + ' hands off within 3 RTT samples');
    assert.ok(hi.sessions[0].tick <= maxFrames, label + ' finishes handoff while still in ROUND 1 intro (< 135 ticks, got ' + hi.sessions[0].tick + ')');
  }

  {
    // A single spike (e.g. 1st sample 300ms, rest 25ms) does not trigger snapshot fallback
    const g = new FightGame([PLAYABLE[0], PLAYABLE[4]], { mode: 'cpu', difficulty: 1, stage: STAGES[0], audio: silent, random: rng(1), controllers: [0, 1], netRole: 'lock' });
    let fellBackWhy = '';
    const s = new LockSession(g, new Rng(1), 0, {
      sendFast: () => {}, sendRel: () => {}, sample: () => ({ bits: 0, taps: [0, 0, 0, 0, 0, 0, 0, 0] }),
      mute: () => {}, fallback: why => { fellBackWhy = why; }, log: () => {},
    });
    // Sample 1: 300ms (spike)
    s.onMessage({ t: 'L', et: 1000, ed: 0 }, 1300);
    assert.equal(fellBackWhy, '', 'first spike sample of 300ms does not cause immediate fallback');
    // Sample 2: 25ms
    s.onMessage({ t: 'L', et: 1300, ed: 0 }, 1325);
    assert.equal(fellBackWhy, '', 'second normal sample keeps lockstep active');
    // Sample 3: 25ms
    s.onMessage({ t: 'L', et: 1350, ed: 0 }, 1375);
    assert.equal(fellBackWhy, '', 'third normal sample keeps lockstep active (min of last 4 is 25ms <= 230ms)');
  }
}

// China LAX TURN (350ms RTT) local-first guest prediction + host soft snapshot reconciliation + lenient hit claim
{
  const hostGame = new FightGame([PLAYABLE[0], PLAYABLE[4]], {
    mode: 'cpu', difficulty: 1, stage: STAGES[0], audio: silent, random: rng(101), controllers: [0, 1], netRole: 'host',
  });
  const guestGame = new FightGame([PLAYABLE[0], PLAYABLE[4]], {
    mode: 'cpu', difficulty: 1, stage: STAGES[0], audio: silent, random: rng(101), controllers: [null, 0], netRole: 'guest',
  });
  hostGame.phase = 'fight'; guestGame.phase = 'fight';
  hostGame.phaseTime = 0; guestGame.phaseTime = 0;

  let lastClaim: [number, number, number] | null = null;
  guestGame.onClaimHit = (slot, gx, hx) => { lastClaim = [slot, gx, hx]; };

  const hostBook = new IdBook();
  const objs = new Map<string, object>();
  let hostSent: WireState | null = null;
  let guestWire: WireState | null = null;
  const softOffset: SoftOffset = { dx: 0, dy: 0 };

  const sendSnap = () => {
    const snap = captureState(hostGame, hostBook);
    const { changes, gone } = diffState(hostSent, snap);
    hostSent = snap;
    const next = patchState(guestWire, changes, gone);
    applyState(guestGame, next, guestWire, objs);
    guestWire = next;
  };

  // 1) Initial full snapshot syncs both sides
  sendSnap();
  reconcileGuestPred(guestGame, null, true, softOffset);

  const startX = guestGame.fighters[1].x;
  // 2) Guest presses walk left (KeyA) — responds on frame 1 (0ms network wait)
  guestGame.keyDown('KeyA');
  for (let i = 0; i < TICK_STEPS; i++) guestGame.stepGuestLocal(STEP);
  assert.ok(guestGame.fighters[1].x < startX, 'guest local step moves fighter[1] on the very first frame');
  assert.equal(guestGame.fighters[1].animState, 'run', 'guest local step switches animation to run immediately');

  // Advance guest locally for 10 ticks (~167ms, one-way LAX delay) while host has not yet received KeyA
  for (let t = 0; t < 10; t++) {
    for (let i = 0; i < TICK_STEPS; i++) {
      hostGame.step(STEP);
      guestGame.stepGuestLocal(STEP);
    }
  }
  const predictedX = guestGame.fighters[1].x;
  assert.ok(startX - predictedX > 40, 'guest walked >40px locally during the 175ms one-way window');

  // 3) Host sends a delta snapshot where host's fighter[1] is still at startX; guest preserves local prediction
  const predBeforeStale = snapshotGuestPred(guestGame.fighters[1]);
  sendSnap();
  reconcileGuestPred(guestGame, predBeforeStale, true, softOffset);
  assert.equal(guestGame.fighters[1].x, predictedX, 'stale host snapshot does not rubber-band guest back to 175ms-old position');
  assert.equal(guestGame.fighters[1].animState, 'run', 'stale host snapshot does not cancel guest run animation');
  guestGame.keyUp('KeyA');

  // 4) Soft host position sync + lenient hit claim across 350ms drift
  // Place host's p1 and p2 slightly apart on host (so host melee alone wouldn't connect yet), but within range on guest
  hostGame.fighters[0].x = 460; hostGame.fighters[1].x = 585;
  guestGame.fighters[0].x = 460; guestGame.fighters[1].x = 510;
  hostGame.fighters[1].facing = -1; guestGame.fighters[1].facing = -1;
  const hpBefore = hostGame.fighters[0].hp;

  guestGame.keyDown('KeyJ');
  guestGame.keyUp('KeyJ');
  for (let f = 0; f < 18; f++) {
    for (let i = 0; i < TICK_STEPS; i++) guestGame.stepGuestLocal(STEP);
  }
  assert.ok(lastClaim !== null, 'guest local melee hit triggers onClaimHit');
  assert.equal(guestGame.fighters[0].hp, hpBefore, 'guest local hit does not mutate host fighter[0].hp locally (avoids false resurrection)');
  assert.equal(guestGame.fighters[0].stun, 0, 'guest local hit does not put fighter[0] into fake local stun');
  assert.ok(guestGame.effects.some(e => e.local), 'guest local hit spawns immediate local hit sparks');

  // Host receives guest's attack + position + hit claim and honors it once (no double damage)
  const [slot, gx, hx] = lastClaim!;
  const hostGuest = hostGame.fighters[1];
  assert.ok(!applyClaimHit(hostGame, 5, gx, hx), 'a claim cannot cast an unpaid super');
  assert.ok(!hostGuest.attack, 'a claim cannot start any attack');
  assert.ok(hostGame.attack(hostGuest, slot), 'the host processes the actual attack input');
  assert.ok(!applyClaimHit(hostGame, slot, gx, hx), 'a claim cannot land during wind-up');
  run(hostGame, hostGuest.attack!.skill.start + STEP);
  assert.equal(hostGame.fighters[0].hp, hpBefore, 'the stock swing misses at the initial host spacing');
  assert.ok(!applyClaimHit(hostGame, slot, NaN, NaN), 'malformed positions cannot bypass host range');
  assert.ok(!applyClaimHit(hostGame, 5, gx, hx), 'a claim cannot change the attack slot');
  syncHostGuestPos(hostGame, Math.round(guestGame.fighters[1].x), 40);
  assert.equal(hostGame.fighters[1].x, 585, 'low-RTT snapshots leave host movement to its own simulation');
  hostGame.fighters[1].dodgeRequest = true;
  syncHostGuestPos(hostGame, Math.round(guestGame.fighters[1].x), 350);
  assert.equal(hostGame.fighters[1].x, 585, 'position assist never adds displacement to a queued dodge');
  hostGame.fighters[1].dodgeRequest = false;
  syncHostGuestPos(hostGame, Math.round(guestGame.fighters[1].x), 350);
  assert.ok(hostGame.fighters[1].x < 585, 'syncHostGuestPos pulls host p2 smoothly toward guest x');
  assert.ok(applyClaimHit(hostGame, slot, gx, hx), 'applyClaimHit returns true for valid hit claim');
  const hpAfterOneClaim = hostGame.fighters[0].hp;
  assert.ok(hpAfterOneClaim < hpBefore, 'host honors guest lenient hit claim within drift tolerance');
  // Even if the claim is resent in the next packet, the same attack swing cannot deal double damage
  assert.equal(applyClaimHit(hostGame, slot, gx, hx), false, 'lenient hit claim is idempotent per attack swing (no double damage)');
  assert.equal(hostGame.fighters[0].hp, hpAfterOneClaim, 'hp unchanged on duplicate hit claim');

  // Snapshot echo arrives: onClaimHit does not fire again, hp does not drop again
  let echoClaimCount = 0;
  guestGame.onClaimHit = () => { echoClaimCount++; };
  sendSnap();
  for (let f = 0; f < 5; f++) {
    for (let i = 0; i < TICK_STEPS; i++) guestGame.stepGuestLocal(STEP);
  }
  assert.equal(echoClaimCount, 0, 'snapshot echo does not re-trigger onClaimHit on guest');
  assert.equal(hostGame.fighters[0].hp, hpAfterOneClaim, 'host hp only dropped once');

  // 5) When host hits guest (authoritative stun + knockback), guest accepts host state and blends via 8-tick softOffset
  hostGame.fighters[1].stun = 0.35;
  hostGame.fighters[1].x = 640;
  guestGame.fighters[1].x = 560;
  const predBeforeHit = snapshotGuestPred(guestGame.fighters[1]);
  sendSnap();
  reconcileGuestPred(guestGame, predBeforeHit, true, softOffset);
  assert.equal(guestGame.fighters[1].x, 640, 'authoritative stun overrides guest simulation x');
  assert.equal(Math.round(softOffset.dx), -80, 'softOffset absorbs the -80px jump so rendered x starts at 560 without a 1-frame snap');
  let prevVisualX = guestGame.fighters[1].x + softOffset.dx;
  for (let tick = 0; tick < 8; tick++) {
    stepSoftOffset(softOffset, TICK_MS / 1000);
    const curVisualX = guestGame.fighters[1].x + softOffset.dx;
    assert.ok(Math.abs(curVisualX - prevVisualX) <= 25, 'per-tick visual correction stays smooth (<= 25px/tick)');
    prevVisualX = curVisualX;
  }
  assert.ok(Math.abs(softOffset.dx) < 5, 'after 8 ticks (~133ms), softOffset has decayed >94% toward authoritative x');
}

// Snapshot fix assertions: jump landing ease, dead reckoning, monotonic clocks, audio & effect deduplication, and leak prevention
{
  // 1) 落地不再卡跳: 快照 A (下落) -> 8ms 快照 B (落地) -> 8ms 快照 C (相同) -> 20 帧 guestFrame
  {
    const hG = new FightGame([PLAYABLE[0], PLAYABLE[4]], { mode: 'cpu', difficulty: 1, stage: STAGES[0], audio: silent, random: rng(123), controllers: [0, 1], netRole: 'host' });
    const gG = new FightGame([PLAYABLE[0], PLAYABLE[4]], { mode: 'cpu', difficulty: 1, stage: STAGES[0], audio: silent, random: rng(123), controllers: [null, 0], netRole: 'guest' });
    hG.phase = 'fight'; gG.phase = 'fight';
    resetNetForTest(gG);

    const b = new IdBook();
    let sentSnap: WireState | null = null;
    let wire: WireState | null = null;
    const makeSnap = () => {
      const s = captureState(hG, b);
      const { changes, gone } = diffState(sentSnap, s);
      sentSnap = s;
      wire = patchState(wire, changes, gone);
      return wire;
    };

    hG.fighters[0].y = FLOOR - 40;
    hG.fighters[0].vy = 400;
    let snapA = makeSnap();
    let now = 1000;
    queueGuestState(1, snapA, now);
    guestFrame(gG, now);

    now += 8;
    hG.fighters[0].y = FLOOR;
    hG.fighters[0].vy = 0;
    hG.fighters[0].landing = 0;
    let snapB = makeSnap();
    queueGuestState(2, snapB, now);
    guestFrame(gG, now);

    now += 8;
    let snapC = makeSnap();
    queueGuestState(3, snapC, now);
    guestFrame(gG, now);

    for (let i = 0; i < 20; i++) {
      now += 16;
      guestFrame(gG, now);
    }
    const f0 = gG.fighters[0];
    assert.ok(Math.abs(f0.y - FLOOR) < 0.5, 'visual y smoothly reaches FLOOR (got ' + f0.y + ')');
    assert.ok(stateFor(f0) !== 'jump', 'f0 animation state is no longer jump');
  }

  // 2) 断包也落地: 只给快照 A，跑 0.5s，断言同上
  {
    const hG = new FightGame([PLAYABLE[0], PLAYABLE[4]], { mode: 'cpu', difficulty: 1, stage: STAGES[0], audio: silent, random: rng(124), controllers: [0, 1], netRole: 'host' });
    const gG = new FightGame([PLAYABLE[0], PLAYABLE[4]], { mode: 'cpu', difficulty: 1, stage: STAGES[0], audio: silent, random: rng(124), controllers: [null, 0], netRole: 'guest' });
    hG.phase = 'fight'; gG.phase = 'fight';
    resetNetForTest(gG);

    const b = new IdBook();
    let sentSnap: WireState | null = null;
    let wire: WireState | null = null;
    const makeSnap = () => {
      const s = captureState(hG, b);
      const { changes, gone } = diffState(sentSnap, s);
      sentSnap = s;
      wire = patchState(wire, changes, gone);
      return wire;
    };

    hG.fighters[0].y = FLOOR - 40;
    hG.fighters[0].vy = 400;
    let snapA = makeSnap();
    let now = 2000;
    queueGuestState(1, snapA, now);
    guestFrame(gG, now);

    for (let i = 0; i < 31; i++) {
      now += 16;
      guestFrame(gG, now);
    }
    const f0 = gG.fighters[0];
    assert.ok(Math.abs(f0.y - FLOOR) < 0.5, 'even with packet loss f0 lands at FLOOR (got ' + f0.y + ')');
    assert.ok(stateFor(f0) !== 'jump', 'f0 animation state is no longer jump on packet loss');
  }

  // 3) 停步不残留: x 先递增两包，再连续两包不变，200ms 后画面 x 与权威值相差小于 0.5
  {
    const hG = new FightGame([PLAYABLE[0], PLAYABLE[4]], { mode: 'cpu', difficulty: 1, stage: STAGES[0], audio: silent, random: rng(125), controllers: [0, 1], netRole: 'host' });
    const gG = new FightGame([PLAYABLE[0], PLAYABLE[4]], { mode: 'cpu', difficulty: 1, stage: STAGES[0], audio: silent, random: rng(125), controllers: [null, 0], netRole: 'guest' });
    hG.phase = 'fight'; gG.phase = 'fight';
    resetNetForTest(gG);

    const b = new IdBook();
    let sentSnap: WireState | null = null;
    let wire: WireState | null = null;
    const makeSnap = () => {
      const s = captureState(hG, b);
      const { changes, gone } = diffState(sentSnap, s);
      sentSnap = s;
      wire = patchState(wire, changes, gone);
      return wire;
    };

    let now = 3000;
    hG.fighters[0].x = 100;
    queueGuestState(1, makeSnap(), now);
    guestFrame(gG, now);

    now += 33;
    hG.fighters[0].x = 110;
    queueGuestState(2, makeSnap(), now);
    guestFrame(gG, now);

    now += 33;
    hG.fighters[0].x = 120;
    queueGuestState(3, makeSnap(), now);
    guestFrame(gG, now);

    // Two packets with x unchanged at 120
    now += 33;
    hG.fighters[0].x = 120;
    queueGuestState(4, makeSnap(), now);
    guestFrame(gG, now);

    now += 33;
    hG.fighters[0].x = 120;
    queueGuestState(5, makeSnap(), now);
    guestFrame(gG, now);

    // Run 200ms
    for (let i = 0; i < 13; i++) {
      now += 16;
      guestFrame(gG, now);
    }
    const f0 = gG.fighters[0];
    assert.ok(Math.abs(f0.x - 120) < 0.5, 'stopped opponent leaves no residual offset (got ' + f0.x + ', target 120)');
  }

  // 4) 攻击时钟推进: f0 的 attack.t = 0.05，两帧没有包 -> t 严格增加；再来一包同 serial、t = 0.06 的旧值 -> t 不回退
  {
    const hG = new FightGame([PLAYABLE[0], PLAYABLE[4]], { mode: 'cpu', difficulty: 1, stage: STAGES[0], audio: silent, random: rng(126), controllers: [0, 1], netRole: 'host' });
    const gG = new FightGame([PLAYABLE[0], PLAYABLE[4]], { mode: 'cpu', difficulty: 1, stage: STAGES[0], audio: silent, random: rng(126), controllers: [null, 0], netRole: 'guest' });
    hG.phase = 'fight'; gG.phase = 'fight';
    resetNetForTest(gG);

    const b = new IdBook();
    let sentSnap: WireState | null = null;
    let wire: WireState | null = null;
    const makeSnap = () => {
      const s = captureState(hG, b);
      const { changes, gone } = diffState(sentSnap, s);
      sentSnap = s;
      wire = patchState(wire, changes, gone);
      return wire;
    };

    hG.attack(hG.fighters[0], 0);
    assert.ok(hG.fighters[0].attack !== null, 'host starts an attack');
    hG.fighters[0].attack!.t = 0.05;
    const serial = hG.fighters[0].attack!.serial;

    let now = 4000;
    queueGuestState(1, makeSnap(), now);
    guestFrame(gG, now);

    now += 16;
    guestFrame(gG, now);
    const t1 = gG.fighters[0].attack?.t ?? 0;
    assert.ok(t1 > 0.05, 'attack clock advances on guestFrame without packet (t1 = ' + t1 + ')');

    now += 16;
    guestFrame(gG, now);
    const t2 = gG.fighters[0].attack?.t ?? 0;
    assert.ok(t2 > t1, 'attack clock advances monotonically (t2 = ' + t2 + ')');

    hG.fighters[0].attack!.t = 0.06;
    hG.fighters[0].attack!.serial = serial;
    now += 16;
    queueGuestState(2, makeSnap(), now);
    guestFrame(gG, now);
    const t3 = gG.fighters[0].attack?.t ?? 0;
    assert.ok(t3 >= t2, 'attack clock does not roll back on stale host packet (t3 = ' + t3 + ', was ' + t2 + ')');
  }

  // 5) 音效一次: EchoBook 记一次 light 后，第一次 take 为 true，第二次为 false；再通过 queueGuestState 加事件跑集成
  {
    const book = new EchoBook();
    const t = 1000;
    book.note('light', t);
    assert.equal(book.take('light', t + 50, 400), true, 'first take of noted sfx returns true');
    assert.equal(book.take('light', t + 60, 400), false, 'second take of noted sfx returns false');
    book.note('light@1', t);
    assert.equal(book.take('light@0', t + 20, 400), false, 'same kind from the other fighter is not swallowed');

    const sfxPlayed: string[] = [];
    const mockSfx = { play: (k: string) => { sfxPlayed.push(k); } };
    const hG = new FightGame([PLAYABLE[0], PLAYABLE[4]], { mode: 'cpu', difficulty: 1, stage: STAGES[0], audio: mockSfx as any, random: rng(127), controllers: [0, 1], netRole: 'host' });
    const gG = new FightGame([PLAYABLE[0], PLAYABLE[4]], { mode: 'cpu', difficulty: 1, stage: STAGES[0], audio: netAudio(mockSfx as any), random: rng(127), controllers: [null, 0], netRole: 'guest' });
    hG.phase = 'fight'; gG.phase = 'fight';
    resetNetForTest(gG);

    // Initial sync
    const b = new IdBook();
    const snap1 = captureState(hG, b);
    const { changes: c1, gone: g1 } = diffState(null, snap1);
    const wire1 = patchState(null, c1, g1);
    queueGuestState(1, wire1, 1000);
    guestFrame(gG, 1000);

    // Guest presses KeyJ: plays light sound once and records in sfxBook
    gG.keyDown('KeyJ');
    gG.keyUp('KeyJ');
    guestFrame(gG, 1016);
    const lightPlaysLocal = sfxPlayed.filter(s => s === 'light').length;
    assert.equal(lightPlaysLocal, 1, 'guest plays light sound locally once');

    // Host sends snapshot with echo event ['a', 'light']
    const snap2 = captureState(hG, b);
    const { changes: c2, gone: g2 } = diffState(snap1, snap2);
    const wire2 = patchState(wire1, c2, g2);
    queueGuestState(2, wire2, 1050, [[1, 'a', 'light', 1]]);
    guestFrame(gG, 1050);

    const lightPlaysTotal = sfxPlayed.filter(s => s === 'light').length;
    assert.equal(lightPlaysTotal, 1, 'echo is deduplicated by EchoBook (total light plays is 1)');
  }

  // 6 & 7) 挥砍特效一份与特效无泄漏: 客人本地 J 后，房主做同一招再 sendSnap，同 type、fighter=1 的特效只有 1 个；再跑 1s netVisuals 清零
  {
    const hG = new FightGame([PLAYABLE[0], PLAYABLE[4]], { mode: 'cpu', difficulty: 1, stage: STAGES[0], audio: silent, random: rng(128), controllers: [0, 1], netRole: 'host' });
    const gG = new FightGame([PLAYABLE[0], PLAYABLE[4]], { mode: 'cpu', difficulty: 1, stage: STAGES[0], audio: silent, random: rng(128), controllers: [null, 0], netRole: 'guest' });
    hG.phase = 'fight'; gG.phase = 'fight';
    resetNetForTest(gG);

    const b = new IdBook();
    let sentSnap: WireState | null = null;
    let wire: WireState | null = null;
    const makeSnap = () => {
      const s = captureState(hG, b);
      const { changes, gone } = diffState(sentSnap, s);
      sentSnap = s;
      wire = patchState(wire, changes, gone);
      return wire;
    };

    queueGuestState(1, makeSnap(), 1000);
    guestFrame(gG, 1000);

    // Guest triggers attack locally
    gG.keyDown('KeyJ');
    gG.keyUp('KeyJ');
    let now = 1000;
    for (let f = 0; f < 12; f++) {
      now += 16;
      guestFrame(gG, now);
    }
    const slashEffectsBefore = gG.effects.filter(e => e.local);
    assert.ok(slashEffectsBefore.length >= 1, 'guest has local attack effect');
    const slashType = slashEffectsBefore[0].type;

    // Host executes same attack
    hG.attack(hG.fighters[1], 0);
    for (let f = 0; f < 12; f++) {
      for (let i = 0; i < TICK_STEPS; i++) hG.step(STEP);
    }
    const hostSnap = makeSnap();
    now += 16;
    queueGuestState(2, hostSnap, now);
    guestFrame(gG, now);

    const slashEffectsAfter = gG.effects.filter(e => e.type === slashType);
    assert.equal(slashEffectsAfter.length, 1, 'duplicate host slash effect is matched and pruned, leaving only 1 effect');

    // 7) Advance netVisuals by 1s: all local effects must expire and not leak
    for (let i = 0; i < 60; i++) {
      gG.netVisuals(1 / 60);
    }
    const remainingLocal = gG.effects.filter(e => e.local);
    assert.equal(remainingLocal.length, 0, 'local effects expire and do not leak in g.effects (remaining: ' + remainingLocal.length + ')');
  }
}

// Online codename & 10s ready phase invariants
{
  assert.ok(CODENAME_ADJS.length >= 16, 'codename adjective pool has moe personality/mood words');
  assert.deepEqual(CODENAME_CHARS, PUBLIC_ROSTER.map(c => c.name), 'new codenames use the public roster');
  // Malformed numbers (non-4-digit strings)
  for (const malformed of ['', '123', '12345', 'abcd', '12a4', '-123']) {
    assert.equal(isBlockedCodeNum(malformed), true, `malformed number ${malformed} is rejected`);
  }
  // Repeated digits (0000..9999)
  for (let d = 0; d <= 9; d++) {
    const rep = String(d).repeat(4);
    assert.equal(isBlockedCodeNum(rep), true, `repeated digit ${rep} is rejected`);
  }
  // Salted hash filter verification across all 10,000 candidate numbers
  assert.ok(BLOCKED_CODE_HASHES.size >= 155, 'blocked hash table covers sensitive numbers');
  let hashHits = 0;
  for (let i = 0; i < 10000; i++) {
    const num = String(i).padStart(4, '0');
    if (BLOCKED_CODE_HASHES.has(hashCodeNum(num))) {
      assert.equal(isBlockedCodeNum(num), true, `hash-matched number ${num} is rejected`);
      hashHits++;
    }
  }
  assert.equal(hashHits, 155, 'all 155 hashed 4-digit numbers trigger rejection');
  assert.equal(isBlockedCodeNum('0923'), false, 'normal number 0923 is allowed');
  assert.equal(isBlockedCodeNum('2024'), false, 'normal year 2024 is allowed');
  const r = rng(42);
  for (let i = 0; i < 200; i++) {
    const num = rollCodeNum(r);
    assert.ok(/^\d{4}$/.test(num) && !isBlockedCodeNum(num), 'rollCodeNum never emits a blocked or malformed number');
  }
  const sample = formatCodename({ adj: '胆小的', charName: '高松灯', num: '0923' });
  assert.equal(sample, '胆小的' + '高松灯#0923', 'formatCodename concatenates adj + charName + #num');
  assert.equal(validCodenameText(sample), sample, 'validCodenameText accepts registered adj + playable char + safe 4-digit num');
  assert.equal(validCodenameText('胆小的高松灯#0000'), '', 'validCodenameText rejects blocked 4-digit numbers');
  assert.equal(validCodenameText('自定义的随便写#0923'), '', 'validCodenameText rejects arbitrary free-text names');
}

// natsume: the wolf cannot be killed by a hit but can by its own relapse, the sandwich's return comes
// from behind, and the excuse pays back half of the last two seconds
{
  const na = at('natsume');
  const data = ROSTER[na];
  // undying clamps hits at 1 hp; the relapse at the end is not a hit, so it still kills
  {
    const g = newGame(na, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.energy = 200;
    p2.x = p1.x + 120;
    g.keyDown('KeyL'); run(g, 1.1);
    assert.ok(p2.x - p1.x > 200, 'the howl rings shove a close foe away');
    assert.ok(p1.king && p1.mods.some(m => m.kind === 'undying' && m.left > 0), 'the wolf form is up and undying');
    p1.hp = 20;
    p1.invuln = 0;
    hit(g, p2, p1, { ...ROSTER[at('test-heavy')].skills[0], damage: 500 }, { hit: new Set() });
    assert.equal(p1.hp, 1, 'a lethal hit stops at 1 hp while undying holds');
    p1.hp = 400;
    run(g, 9);
    assert.equal(p1.hp, 200, 'the relapse takes 200 once undying ends');
    p1.hp = 200;
    p1.mods.length = 0;
    hit(g, p2, p1, { ...ROSTER[at('test-heavy')].skills[0], damage: 500 }, { hit: new Set() });
    assert.equal(p1.hp, 0, 'without undying the same hit kills');
  }
  {
    const g = newGame(na, at('test-heavy')); const [p1] = g.fighters; dummy(g);
    p1.energy = 200;
    g.keyDown('KeyL'); run(g, 1.1);
    p1.hp = 150;
    const relapse = p1.mods.find(m => m.kind === 'relapse')!;
    relapse.left = .05;
    run(g, .2);
    assert.equal(p1.hp <= 0, true, 'the relapse can kill the wolf');
  }
  // U: the return pass lands from behind; a defender holding block toward her blocks the first pass only
  {
    const g = newGame(na, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 440; p1.facing = 1; p2.facing = -1;
    g.keyDown('ArrowDown');
    const guard0 = p2.guard;
    g.keyDown('KeyU');
    let max = 0;
    for (let i = 0; i < Math.round(.9 / STEP); i++) { g.step(STEP); max = Math.max(max, p2.stun); }
    assert.ok((p1.facing as number) === -1, 'she turned round at the far side');
    assert.ok(p2.guard < guard0, 'the first pass hit the guard');
    assert.ok(p2.hp < p2.data.hp - 20 && p2.knocked > 0, 'the return pass got through the block and knocked down');
  }
  // O: she leaves the frame untouchable, comes down on the mark, and the disc knocks down whoever stayed
  {
    const g = newGame(na, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 520; p1.facing = 1;
    g.keyDown('KeyO'); run(g, .35);
    assert.ok(p1.y < 0 && p1.invuln > 0, 'she is above the frame and untouchable');
    run(g, .3);
    assert.equal(p1.y, FLOOR, 'she is back on the floor');
    assert.ok(Math.abs(p1.x - 520) < 30, 'she landed on the mark');
    assert.ok(p2.hp < p2.data.hp && p2.knocked > 0, 'the stomp knocked the one who stayed down');
  }
  // I: half of what the last two seconds cost comes back
  {
    const g = newGame(na, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.invuln = 0;
    hit(g, p2, p1, { ...ROSTER[at('test-heavy')].skills[0], damage: 100 }, { hit: new Set() });
    const lost = p1.data.hp - p1.hp;
    assert.ok(lost > 90, 'the hit is on the books');
    p1.stun = 0; p1.knocked = 0;
    g.keyDown('KeyI'); run(g, .5);
    assert.ok(Math.abs((p1.data.hp - p1.hp) - lost / 2) < 1.5, 'half of the ledger came back');
    assert.equal(p1.dmgLog.length, 0, 'the refund clears the ledger');
  }
}

// houka: 天才♡ reads health share or an official genius on the other side; U lays 飘了 and pays a
// genius meter; I eats a melee swing, reappears behind and roots, but a shot lands; O roots, lays
// 主角 and fades her; L hides her in the coffin while seven small rings chip the foe and a big one bursts.
{
  const ho = at('houka');
  const data = ROSTER[ho];
  assert.ok(ROSTER[at('hina')].genius && ROSTER[at('hotaru')].genius, 'hina and hotaru are the official geniuses');
  {
    const g = newGame(ho, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    assert.equal(outshines(g, p1, p2), false, 'even health is not a genius');
    p1.hp = 500;
    assert.equal(outshines(g, p1, p2), true, 'a foe with more health left shines brighter');
    const h = newGame(ho, at('hina')); dummy(h);
    assert.equal(outshines(h, h.fighters[0], h.fighters[1]), true, 'an official genius always shines');
  }
  // U: the dash lays 飘了 — a quarter off the defender's damage — and a genius pays 20 more meter
  {
    const gain = (hurt: boolean) => {
      const g = newGame(ho, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
      p1.x = 300; p2.x = 420; p1.facing = 1; p1.energy = 0;
      if (hurt) p1.hp = 400;
      g.keyDown('KeyU'); run(g, .5);
      assert.ok(p2.hp < p2.data.hp, 'the praise landed');
      assert.ok(p2.mods.some(m => m.kind === 'dmgDealt' && m.left > 0 && Math.abs((m.v ?? 0) + .25) < 1e-9), '飘了 cuts a quarter of their damage');
      return p1.energy;
    };
    assert.ok(gain(true) - gain(false) >= 19, 'praising a genius pays extra meter');
  }
  // I: a melee swing into the act deals nothing; she comes up behind and roots them
  {
    const g = newGame(ho, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 380; p1.facing = 1; p2.facing = -1;
    g.keyDown('KeyI'); g.step(STEP); g.keyUp('KeyI'); run(g, .2);
    const hp = p1.hp;
    g.attack(p2, 0);
    run(g, .3);
    assert.equal(p1.hp, hp, 'the swing into the act deals nothing');
    assert.ok(p1.x > p2.x, 'she came up behind the one who swung');
    assert.ok(p2.root > 0 && p2.hp < p2.data.hp, 'the counter roots and hurts');
    assert.ok(p2.root > 1 && p2.root <= 1.5, 'an even fight roots for 1.5 seconds');
  }
  {
    const g = newGame(ho, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 380; p1.facing = 1; p2.facing = -1; p1.hp = 400;
    g.keyDown('KeyI'); g.step(STEP); g.keyUp('KeyI'); run(g, .2);
    g.attack(p2, 0);
    run(g, .3);
    assert.ok(p2.root > 1.6, 'a genius stays pinned longer');
  }
  {
    const g = newGame(ho, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    g.keyDown('KeyI'); g.step(STEP); g.keyUp('KeyI'); run(g, .2);
    p1.invuln = 0;
    const hp = p1.hp;
    hit(g, p2, p1, { ...ROSTER[at('test-heavy')].skills[0], type: 'projectile', damage: 40 }, { hit: new Set() });
    assert.ok(p1.hp < hp && p1.attack === null, 'a shot catches her for real and drops the act');
  }
  // O: the beam roots a grounded foe, lays 主角 (+20% taken), and fades her
  {
    const g = newGame(ho, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 430; p1.facing = 1;
    g.keyDown('KeyO'); run(g, .4);
    assert.ok(p2.root > 0 && p2.hp < p2.data.hp, 'the spotlight roots the one it lands on');
    assert.ok(p2.mods.some(m => m.kind === 'incoming' && m.mark === 'spotlight' && m.v === 1.2), 'the protagonist takes a fifth more');
    assert.ok(p1.mods.some(m => m.kind === 'veil' && m.left > 3), 'she fades out of the light');
  }
  // L: in the coffin she is untouchable and unseen; seven small rings chip the foe without a stagger,
  // then the big ring's burst knocks down whoever is still inside; running clear or a timed dodge gets out
  {
    const g = newGame(ho, at('test-fast')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 520; p1.facing = 1;
    assert.equal(p1.energyMax, 180, 'the coffin meter caps at 180');
    p1.energy = 179;
    assert.ok(!g.attack(p1, 5), 'the coffin needs the full 180 energy');
    p1.energy = 180;
    assert.ok(g.attack(p1, 5), 'the coffin casts at 180 energy');
    assert.equal(p1.energy, 0, 'the coffin spends 180 energy');
    run(g, .6);
    assert.ok(violetHidden(p1) && p1.invuln > 0, 'she is inside the coffin, untouchable');
    let staggered = false;
    for (let i = 0; i < Math.round(2 / STEP); i++) { g.step(STEP); if (p2.stun > 0 || p2.knocked > 0) staggered = true; }
    const chip = p2.data.hp - p2.hp;
    assert.equal(chip, 70, 'seven small rings hit for 10 each');
    assert.ok(!staggered, 'the small rings never stagger');
    run(g, .5);
    const lost = p2.data.hp - p2.hp - chip;
    assert.equal(lost, 85, 'the big ring hits once for 85');
    assert.ok(p2.knocked > 0, 'the big ring knocks down');
    run(g, .6);
    assert.ok(!violetHidden(p1), 'she steps out again');
  }
  {
    const g = newGame(ho, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 450; p1.facing = 1; p1.energy = p1.energyMax;
    g.keyDown('KeyL'); g.step(STEP); g.keyUp('KeyL'); run(g, 2.1);
    p2.x = 450 + 290;
    run(g, 1.6);
    assert.ok(p2.data.hp - p2.hp < 80 && p2.knocked <= 0, 'clear of the big ring, only the chip landed');
  }
  {
    const g = newGame(ho, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 520; p1.facing = 1; p1.energy = p1.energyMax;
    g.keyDown('KeyL'); g.step(STEP); g.keyUp('KeyL'); run(g, 2.8);
    p2.invuln = .2;
    run(g, 1);
    assert.ok(p2.data.hp - p2.hp < 80 && p2.knocked <= 0, 'a dodge timed on the big burst slips through it');
  }
}

// nagi: 打水漂 rolls 3～5 hops, ends on contact and strikes by the die face — odd cuts the cooldown
// to a second, even doubles the damage, five also knocks down. I dunks a body in
// the air and lifts one on the floor. O breaks out, shoulders, and puts four seconds of damage on the
// bill. L is seven strums whose gaps shrink, ending in a knockdown.
{
  const na = at('nagi');
  const data = ROSTER[na];
  const roll = (g: FightGame, v: number) => { (g as unknown as { random: () => number }).random = () => v; };
  // U: the run ends at the first landing near a grounded foe (or when the roll runs out), and the
  // face decides the strike. She starts at 60; each hop carries her about 122, so the foe's distance
  // picks the face. Roll 0.9 = five hops available.
  const skim = (foeX: number, v = .9) => {
    const g = newGame(na, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 60; p2.x = foeX; p1.facing = 1; p2.facing = -1;
    roll(g, v);
    assert.ok(g.attack(p1, 2), 'the skim comes out');
    let stood = 0, down = false;
    for (let i = 0; i < Math.round(1.3 / STEP); i++) { g.step(STEP); if (p2.stun > .35 && p2.knocked <= 0) stood++; if (p2.knocked > 0) down = true; }
    return { g, p1, p2, lost: p2.data.hp - p2.hp, stood, down, cd: p1.cooldowns[2] };
  };
  {
    const one = skim(200);
    assert.ok(one.lost > 50 && one.lost < 70 && !one.down, 'one: the base strike, lost ' + one.lost);
    assert.ok(one.cd <= 1, 'odd: the cooldown drops to a second, left ' + one.cd);
    assert.equal(one.g.totalHits[one.p1.id], 1, 'one strike per run');
    const two = skim(330);
    assert.ok(two.lost > 100 && two.lost < 130, 'even: double damage, lost ' + two.lost);
    assert.ok(two.stood > 0 && !two.down && two.cd > 2, 'even: they stay standing and the cooldown is the full one');
    const three = skim(450);
    assert.ok(three.lost > 50 && three.lost < 70 && three.cd <= 1, 'three is odd too');
    const four = skim(580);
    assert.ok(four.lost > 100 && four.lost < 130 && four.cd > 2, 'four doubles');
    const five = skim(700);
    assert.ok(five.down && five.lost > 50 && five.cd <= 1, 'five knocks down and is odd: lost ' + five.lost);
  }
  {
    // A roll of three that never reaches them: the strike whiffs and the cooldown stays.
    const miss = skim(900, 0);
    assert.ok(miss.lost === 0 && miss.cd > 2 && miss.p1.attack === null, 'a whiffed run leaves the cooldown alone');
  }
  {
    // A blocked odd strike still counts as touching them.
    const g = newGame(na, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 60; p2.x = 200; p1.facing = 1; p2.facing = -1;
    roll(g, .9);
    g.attack(p1, 2);
    for (let i = 0; i < Math.round(1.3 / STEP); i++) { p2.blocking = true; g.step(STEP); }
    assert.ok(p2.data.hp - p2.hp < 10 && p1.cooldowns[2] <= 1, 'blocked odd: chip only, and the quick cooldown');
  }
  // I: in the air they are dunked into the floor; on the floor they go up
  {
    const g = newGame(na, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 380; p1.facing = 1;
    p2.y = FLOOR - 120; p2.vy = -200;
    g.attack(p1, 3);
    let slammed = false;
    for (let i = 0; i < Math.round(.4 / STEP); i++) { g.step(STEP); if (p2.knocked > 0 && p2.vy > 0) slammed = true; }
    assert.ok(slammed && p2.hp < p2.data.hp, 'a body in the air is dunked');
  }
  {
    const g = newGame(na, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 380; p1.facing = 1;
    g.attack(p1, 3);
    let lifted = false;
    for (let i = 0; i < Math.round(.5 / STEP); i++) { g.step(STEP); if (p2.y < FLOOR - 40 && p2.knocked <= 0) lifted = true; }
    assert.ok(lifted && p2.hp < p2.data.hp, 'a body on the floor goes up, not down');
  }
  // O: the shoulder lands, then what she takes goes on the bill and is paid at the end
  {
    const g = newGame(na, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 400; p1.facing = 1;
    g.attack(p1, 4);
    run(g, .5);
    assert.ok(p2.hp < p2.data.hp, 'the shoulder lands');
    assert.ok(p1.mods.some(m => m.kind === 'debt' && m.left > 3), 'the numbing runs four seconds');
    p1.invuln = 0;
    const hp = p1.hp;
    hit(g, p2, p1, { ...ROSTER[at('test-heavy')].skills[1], damage: 60 }, { hit: new Set() });
    assert.equal(p1.hp, hp, 'a hit under the numbing does not take health yet');
    assert.ok(p1.stun <= 0 || p1.stun < .1, 'nor does it flinch');
    run(g, 4);
    assert.ok(p1.hp < hp, 'the bill comes due');
  }
  // L: seven strums, gaps shrinking and never under 0.09s, ending in a knockdown
  {
    assert.equal(data.skills[5].count, PRACTICE_HITS, 'the count shown is the strum count');
    for (let i = 1; i < PRACTICE_HITS - 1; i++) assert.ok(practiceGap(i) < practiceGap(i - 1), 'each gap is shorter than the last');
    assert.ok(practiceGap(PRACTICE_HITS - 2) >= .09 - 1e-9 && PRACTICE_GAP1 >= .09, 'no gap under the blockstun');
    assert.ok(data.skills[5].start + practiceBeat(PRACTICE_HITS - 1) < data.skills[5].duration - .2, 'the last strum lands inside the move');
    for (let i = 0, sum = 0; i < PRACTICE_HITS; sum += practiceGap(i++)) {
      assert.ok(Math.abs(practiceBeat(i) - sum) < 1e-9, 'the beat table is the summed gaps at strum ' + i);
      assert.equal(practiceStrums(practiceBeat(i)), i + 1, 'a strum counts from its own beat');
    }
    assert.equal(practiceStrums(-.01), 0, 'nothing struck before the start');
    assert.equal(practiceRow(0, .45), 0, 'wind-up first');
    assert.equal(practiceRow(.46, .45), 1, 'a strum shows the downstroke');
    const g = newGame(na, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 400; p1.facing = 1; p1.energy = 100;
    g.attack(p1, 5);
    run(g, 2.2);
    const lost = p2.data.hp - p2.hp;
    assert.ok(g.totalHits[p1.id] >= PRACTICE_HITS, 'all seven strums land: ' + g.totalHits[p1.id]);
    assert.ok(lost > 170 && lost < 260, 'the strums add up to a super: ' + lost);
    assert.ok(p2.knocked > 0 || p2.downTime > 0, 'the last strum knocks down');
  }
}

// mahoro: U pats a shoulder and the mine under their feet lifts them, setting off what props them up.
// I breaks out with a slap: a cut on damage taken, and each clean hit taken raises her damage. O carries
// three charges that each eat a hit — all three gone drops her, any left over ride her next hit.
// L lights the nearest foe (a jump slips it), the dark-faced run goes through them, and she leaves the frame.
{
  const mh = at('mahoro');
  const data = ROSTER[mh];
  // U: pat, fuse, blast. A braced and sped-up foe loses both, and pays for each.
  const pat = (prop: boolean) => {
    const g = newGame(mh, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 390; p1.facing = 1; p2.facing = -1;
    if (prop) { addMod(p2, 'brace', 6, { v: 1 }); addMod(p2, 'speed', 6, { v: 1.3 }); }
    assert.ok(g.attack(p1, 2), 'the pat comes out');
    run(g, .32);
    const early = p2.data.hp - p2.hp;
    let lifted = false;
    for (let i = 0; i < Math.round(.6 / STEP); i++) { g.step(STEP); if (p2.y < FLOOR - 40) lifted = true; }
    return { g, p1, p2, early, lost: p2.data.hp - p2.hp, lifted };
  };
  {
    const plain = pat(false);
    assert.ok(plain.early > 0 && plain.early < 15, 'the pat itself is light: ' + plain.early);
    assert.ok(plain.lifted, 'the mine lifts them');
    assert.ok(plain.lost > 45 && plain.lost < 65, 'pat plus blast: ' + plain.lost);
    const propped = pat(true);
    assert.ok(!propped.p2.mods.some(m => (m.kind === 'brace' || m.kind === 'speed') && m.left > 0), 'the blast sets off the brace and the sprint');
    assert.ok(propped.lost > plain.lost + 20, 'each buff set off adds damage: ' + propped.lost + ' vs ' + plain.lost);
  }
  {
    // A debt bill is not hers to touch.
    const g = newGame(mh, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 390; p1.facing = 1;
    addMod(p2, 'debt', 6, { acc: 0 });
    g.attack(p1, 2);
    run(g, 1);
    assert.ok(p2.mods.some(m => m.kind === 'debt' && m.left > 0), 'the bill stays');
  }
  {
    // A pat that finds nobody costs nothing but the cooldown.
    const g = newGame(mh, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 100; p2.x = 700; p1.facing = 1;
    g.attack(p1, 2);
    run(g, 1);
    assert.ok(p2.hp === p2.data.hp && p1.attack === null, 'a pat into the air whiffs and ends');
  }
  // I: out of a hitstun, the slap costs a little; then hits taken are cut and stack her damage
  {
    const g = newGame(mh, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 400; p1.facing = 1;
    p1.stun = .5;
    const hp = p1.hp;
    assert.ok(g.attack(p1, 3), 'the slap breaks out of a hitstun');
    run(g, .3);
    assert.ok(hp - p1.hp >= 29 && hp - p1.hp <= 31, 'the slap costs thirty: ' + (hp - p1.hp));
    run(g, .5);
    p1.invuln = 0;
    const before = p1.hp;
    hit(g, p2, p1, { ...ROSTER[at('test-heavy')].skills[0], damage: 100 }, { hit: new Set() });
    const taken = before - p1.hp;
    assert.ok(taken > 70 && taken < 80, 'damage taken is cut to four fifths: ' + taken);
    p1.invuln = 0; p1.stun = 0;
    hit(g, p2, p1, { ...ROSTER[at('test-heavy')].skills[0], damage: 10 }, { hit: new Set() });
    const rage = p1.mods.find(m => m.kind === 'dmgDealt' && m.tag === 'unbowed');
    assert.ok(rage && Math.abs((rage.v ?? 0) - .12) < 1e-9, 'two clean hits taken, two stacks: ' + rage?.v);
    for (let i = 0; i < 8; i++) { p1.invuln = 0; p1.stun = 0; hit(g, p2, p1, { ...ROSTER[at('test-heavy')].skills[0], damage: 1 }, { hit: new Set() }); }
    assert.ok(Math.abs((rage?.v ?? 0) - .3) < 1e-9, 'the stacks cap at thirty percent');
  }
  // O: three hits eaten whole; the third one breaking drops her
  {
    const g = newGame(mh, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 400; p1.facing = 1;
    g.attack(p1, 4);
    run(g, .6);
    const hp = p1.hp;
    const jab = { ...ROSTER[at('test-heavy')].skills[0], damage: 40 };
    for (let i = 0; i < 2; i++) { p1.invuln = 0; hit(g, p2, p1, jab, { hit: new Set() }); }
    assert.equal(p1.hp, hp, 'two hits are carried, not taken');
    assert.ok(p1.stun <= 0, 'and nothing flinches yet');
    p1.invuln = 0;
    hit(g, p2, p1, jab, { hit: new Set() });
    assert.equal(p1.hp, hp, 'the third is carried too');
    assert.ok(p1.stun > .7, 'and the last charge breaking drops her: ' + p1.stun);
    p1.invuln = 0; p1.stun = 0;
    hit(g, p2, p1, jab, { hit: new Set() });
    assert.ok(p1.hp < hp, 'with nothing left the next hit lands');
    const grabbed = newGame(mh, at('test-heavy')); const [q1, q2] = grabbed.fighters; dummy(grabbed);
    q1.x = 300; q2.x = 400; q1.facing = 1;
    grabbed.attack(q1, 4);
    run(grabbed, .6);
    const qhp = q1.hp;
    hit(grabbed, q2, q1, ROSTER[at('test-heavy')].skills.find(s => s.type === 'grab')!, { hit: new Set() });
    assert.ok(q1.hp < qhp, 'a grab goes straight through the burden');
  }
  {
    // Charges left at the end ride her next clean hit.
    const g = newGame(mh, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 900; p1.facing = 1;
    g.attack(p1, 4);
    run(g, 6.8);
    const quake = p1.mods.find(m => m.kind === 'quake' && m.left > 0);
    assert.ok(quake && quake.acc === 3, 'all three carried through become three aftershocks');
    p2.x = p1.x + 60; p2.facing = -1;
    const hp = p2.hp;
    hit(g, p1, p2, data.skills[0], { hit: new Set() });
    assert.ok(hp - p2.hp > 70, 'the aftershocks land with the jab: ' + (hp - p2.hp));
    assert.ok(!p1.mods.some(m => m.kind === 'quake' && m.left > 0), 'and are spent');
  }
  // L: the light roots, the run goes through, she is gone a while, then walks back
  {
    const g = newGame(mh, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 520; p1.facing = 1; p1.energy = p1.energyMax;
    assert.ok(g.attack(p1, 5), 'the encore comes out');
    run(g, .55);
    assert.ok(p2.root > 0, 'the light pins them');
    let gone = false, passed = false, home = false;
    for (let i = 0; i < Math.round(3.6 / STEP); i++) {
      g.step(STEP);
      if (violetHidden(p1)) gone = true;
      if (p1.x > p2.x + 40) passed = true;
      // Back on the frame after the gap: she comes in from the left edge, still facing right.
      if (gone && !violetHidden(p1) && p1.attack && p1.x < 200 && p1.facing === 1) home = true;
    }
    const lost = p2.data.hp - p2.hp;
    assert.ok(passed, 'the run goes through them');
    assert.ok(gone, 'she leaves the frame');
    assert.ok(lost > 150 && lost < 200, 'the light and three blows add up to a super: ' + lost);
    assert.ok(p2.knocked > 0 || p2.downTime > 0 || p2.y < FLOOR, 'the last blow knocks down');
    assert.equal(g.totalHits[p1.id], 4, 'the light and three blows');
    assert.ok(home, 'she runs in again from the other side');
    assert.ok(p1.attack === null && Math.abs(p1.x - 300) < 1, 'and the move ends where she stood: ' + p1.x);
  }
  {
    // A body in the air slips the light, and with nobody in the way the run hits nothing.
    const g = newGame(mh, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 520; p1.facing = 1; p1.energy = p1.energyMax;
    g.attack(p1, 5);
    for (let i = 0; i < Math.round(.6 / STEP); i++) { p2.y = FLOOR - 120; p2.vy = 0; g.step(STEP); }
    assert.ok(p2.root <= 0, 'a jump slips the light');
  }
}

// raika: no breakout anywhere — U I O are armoured for the whole cast instead. U carries them on her
// back and throws them; a guarded dash trips her. I hugs four squeezes. O eats, then J / K and the walk
// speed up. L holds them while the four family silhouettes come in, then her strum knocks them down.
{
  const rk = at('raika');
  const data = ROSTER[rk];
  assert.ok(!data.skills.some(s => s.breakout), 'all offence: no breakout');
  assert.ok([2, 3, 4].every(i => data.skills[i].holdEndure), 'U I O hold armour through the cast');
  const jab = { ...ROSTER[at('test-heavy')].skills[0], damage: 20 };
  // U: picked up, carried, thrown; the armour holds through a jab mid-dash
  {
    const g = newGame(rk, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 420; p1.facing = 1; p2.facing = -1;
    assert.ok(g.attack(p1, 2), 'the piggyback comes out');
    let rode = false;
    let jabbed = false;
    const seen = { siren: false, heart: false };
    for (let i = 0; i < Math.round(1.6 / STEP); i++) {
      g.step(STEP);
      if (!jabbed && p1.attack && p1.attack.t > .14) { jabbed = true; hit(g, p2, p1, jab, { hit: new Set() }); assert.ok(p1.attack, 'a jab does not stop the dash'); }
      if (p2.y < FLOOR - 50 && Math.abs(p2.x - (p1.x - p1.facing * 26)) < 4) rode = true;
      if (g.effects.some(e => e.type === 'piggy-siren' && e.follow === p1.id)) seen.siren = true;
      if (g.effects.some(e => e.type === 'piggy-heart' && e.follow === p2.id)) seen.heart = true;
    }
    const lost = p2.data.hp - p2.hp;
    assert.ok(rode, 'they ride on her back');
    assert.ok(g.effects.some(e => e.type === 'piggy-siren') || seen.siren, 'a siren on her head on the way to 医院');
    assert.ok(seen.heart, 'their heart thumps on her back');
    assert.ok(lost > 40 && lost < 56, 'the pick-up and the throw: ' + lost);
    assert.ok(p2.knocked > 0 || p2.downTime > 0 || p2.y < FLOOR, 'the throw knocks down');
    assert.ok(p1.x > 600, 'she runs them a long way: ' + p1.x);
  }
  {
    // A guarded dash trips her up.
    const g = newGame(rk, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 420; p1.facing = 1; p2.facing = -1;
    g.attack(p1, 2);
    for (let i = 0; i < Math.round(.5 / STEP); i++) { p2.blocking = true; g.step(STEP); }
    assert.ok(p2.data.hp - p2.hp < 5, 'blocked: chip only');
    assert.ok(p2.y >= FLOOR - 1, 'nobody gets carried');
    assert.ok(p1.attack === null && p1.stun > 0, 'she stumbles out of it');
  }
  // I: four squeezes, the last lets go with them reeling
  {
    const g = newGame(rk, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 350; p1.facing = 1; p2.facing = -1;
    assert.ok(g.attack(p1, 3), 'the hug comes out');
    run(g, 1.6);
    const lost = p2.data.hp - p2.hp;
    assert.equal(g.totalHits[p1.id], 4, 'four squeezes');
    assert.ok(lost > 32 && lost < 50, 'the squeezes add up, combo decay included: ' + lost);
    assert.ok(p1.attack === null, 'and she lets go');
  }
  // O: armoured through the meal; J / K and the walk speed up afterwards
  {
    const g = newGame(rk, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 900; p1.facing = 1;
    assert.ok(g.attack(p1, 4), 'the meal comes out');
    run(g, .05);
    assert.ok(g.effects.some(e => e.type === 'meal-cooker'), 'the rice cooker pops up first');
    run(g, .25);
    hit(g, p2, p1, jab, { hit: new Set() });
    assert.ok(p1.attack !== null, 'a jab does not knock the bowl away');
    run(g, .6);
    assert.ok(atkMul(p1) > 1.2 && speedMul(p1) > 1.1, 'full and fired up: ' + atkMul(p1) + ' / ' + speedMul(p1));
    assert.equal(g.effects.filter(e => e.type === 'meal-timer' && e.follow === p1.id).length, 1, 'one timer bowl over her head');
    // Cut short the way 精准踩雷 sets a buff off: the clock drops to a hair, so its expiry still runs.
    p1.mods.find(m => m.kind === 'speed' && m.tag === 'meal')!.left = 1e-6;
    run(g, .05);
    assert.ok(!g.effects.some(e => e.type === 'meal-timer' && e.follow === p1.id && e.life > 0), 'the bowl goes with the buff');
  }
  // L: held through five family strikes and her strum, which knocks them down
  {
    assert.ok(FAMILY_MEMBERS.every(m => m.strikes[0] - m.enter >= 0), 'every member comes in after the catch');
    assert.equal(FAMILY_MEMBERS.reduce((n, m) => n + m.strikes.length, 0) + 1, data.skills[5].count, 'the count is every family strike plus her strum');
    assert.ok(FAMILY_MEMBERS.every(m => familyLife(m) > m.enter), 'a member stays on after she strikes');
    const g = newGame(rk, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 360; p1.facing = 1; p1.energy = p1.energyMax;
    assert.ok(g.attack(p1, 5), 'the family comes out');
    run(g, 1.2);
    assert.ok(Math.abs(p2.x - p1.x - 56) < 2 && p2.y >= FLOOR - 1, 'they are held in front of her');
    assert.equal(g.effects.filter(e => e.type === 'family-member').length, 4, 'four silhouettes answer');
    run(g, 2);
    const lost = p2.data.hp - p2.hp;
    assert.equal(g.totalHits[p1.id], 6, 'five family strikes and the strum');
    assert.ok(lost > 140 && lost < 190, 'it adds up to a super, combo decay included: ' + lost);
    assert.ok(p2.knocked > 0 || p2.downTime > 0 || p2.y < FLOOR, 'the strum knocks down');
    assert.ok(p1.attack === null, 'and it ends');
  }
  {
    // Nobody in reach: the family still come and pound the ground ahead of where she stopped.
    const g = newGame(rk, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 100; p2.x = 800; p1.facing = 1; p1.energy = p1.energyMax;
    g.attack(p1, 5);
    run(g, 1);
    assert.equal(g.effects.filter(e => e.type === 'family-member').length, 4, 'a missed grab still calls the family');
    run(g, 2);
    assert.ok(p2.hp === p2.data.hp && p1.attack === null, 'far outside the zone nothing lands, and it ends');
  }
  {
    // A foe standing in the zone eats the lighter blows, and a guard catches them.
    const zone = (guard: boolean) => {
      const g = newGame(rk, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
      p1.x = 100; p2.x = 390; p1.facing = 1; p2.facing = -1; p1.energy = p1.energyMax;
      g.attack(p1, 5);
      for (let i = 0; i < Math.round(3 / STEP); i++) { p2.x = 390; if (guard) { p2.blocking = true; p2.guard = 100; } g.step(STEP); }
      return { lost: p2.data.hp - p2.hp, held: p1.attack, hits: g.totalHits[p1.id] };
    };
    const open = zone(false);
    assert.ok(open.hits >= 5, 'the zone blows land: ' + open.hits);
    assert.ok(open.lost > 40 && open.lost < 120, 'lighter than the caught version: ' + open.lost);
    const guarded = zone(true);
    assert.ok(guarded.lost < open.lost / 2, 'a guard catches the zone: ' + guarded.lost);
  }
}

// miku: 纯输出 — no breakout, no heal. U pats, then cuts a beat later (a guarded pat takes no cut). I hangs a
// tag only her own hits collect on, and a second hit upgrades it. O taps into four far palms; holding
// keeps the ear-touch counter, and a window nobody swings through still pushes at the short range.
// L bows, cuts through them, walks away while three late slashes land, says goodbye on the knockdown;
// still standing, she touches her earlobe.
{
  const mk = at('miku');
  const data = ROSTER[mk];
  assert.ok(!data.skills.some(s => s.breakout), 'all offence: no breakout');
  assert.equal(data.skills[3].curse?.time, RARE_TIME, 'the tag lasts as long as the sign is drawn');
  assert.deepEqual(PLAY_FIGURES.map(m => m.tear).sort(), [0, 1, 2, 3], 'each figure on the drawing tears once');
  assert.equal(PLAY_FIGURES.find(m => m.tear === PLAY_SLASHES.length)?.name, '蕾叶', '蕾叶 goes last, with the house');
  assert.ok(PLAY_SLASHES.every(t => t > PLAY_DRAW && t < PLAY_BYE), 'the house is drawn before the first slash, and every slash lands before the goodbye');
  assert.ok(PLAY_FIGURES.every(m => Math.abs(m.x) + 20 < PLAY_HOUSE.w && PLAY_PASS > PLAY_HOUSE.w + 30), 'the figures stand inside the house; she stops outside it');
  // U: pat then cut
  {
    const g = newGame(mk, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 260; p2.x = 460; p1.facing = 1; p2.facing = -1;
    assert.ok(g.attack(p1, 2), 'the blink comes out');
    run(g, .15);
    assert.ok(violetHidden(p1), 'out of sight between the two sparkle bursts');
    run(g, .06);
    assert.ok(Math.abs(p2.x - p1.x - PUFF_STOP) < 2, 'and right in front of them: ' + (p2.x - p1.x));
    run(g, 1);
    const lost = p2.data.hp - p2.hp;
    assert.equal(g.totalHits[p1.id], 2, 'the pat and the cut');
    assert.ok(lost > 44 && lost < 54, 'the cut carries the damage: ' + lost);
    assert.ok(g.effects.some(e => e.type === 'miku-bubble') || p1.attack === null, 'the thought bubble comes with the cut');
  }
  {
    const g = newGame(mk, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p2.x = p1.x + 400; p2.facing = -1;
    g.attack(p1, 2);
    run(g, .05);
    const hp = p1.hp;
    hit(g, p2, p1, p2.data.skills[0], { hit: new Set() });
    assert.equal(p1.attack?.skill.fx, 'puff-cut', 'a jab does not drop the blink');
    assert.equal(p1.stun, 0, 'the jab does not flinch her');
    assert.ok(hp - p1.hp > 15, 'the jab still hurts: ' + (hp - p1.hp));
    hit(g, p2, p1, { ...p2.data.skills[0], type: 'grab' }, { hit: new Set() });
    assert.equal(p1.attack, null, 'a grab still drops the blink');
  }
  {
    const g = newGame(mk, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 420; p1.facing = 1; p2.facing = -1;
    g.attack(p1, 2);
    let stunned = false;
    for (let i = 0; i < Math.round(.6 / STEP); i++) { p2.blocking = true; g.step(STEP); if (p1.stun > 0 && !p1.attack) stunned = true; }
    assert.ok(p2.data.hp - p2.hp < 3, 'a guarded pat: chip only, no cut');
    assert.ok(stunned, 'and she is left standing there');
  }
  // I: only her own hits collect, and the second hit upgrades the tag
  {
    const g = newGame(mk, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    const tag = data.skills[3];
    hit(g, p1, p2, tag, { hit: new Set() });
    assert.ok(Math.abs(incomingMul(p2, p1.id) - 1.12) < 1e-9, 'the tag raises what she deals');
    assert.equal(incomingMul(p2, p2.id + 99), 1, 'and nobody else collects on it');
    run(g, .6);
    hit(g, p1, p2, tag, { hit: new Set() });
    assert.ok(Math.abs(incomingMul(p2, p1.id) - 1.25) < 1e-9, 'a second hit makes it 奇葩神兽');
    assert.deepEqual(p2.mods.filter(m => m.left > 0 && m.kind === 'incoming').map(m => m.mark), ['beast'], 'one tag at a time');
    run(g, .6);
    hit(g, p1, p2, tag, { hit: new Set() });
    assert.ok(Math.abs(incomingMul(p2, p1.id) - 1.25) < 1e-9, 'the upgrade only refreshes');
  }
  {
    // Any of her specials upgrades a live tag. The tag outlasts I, so a second I can be the upgrade too.
    const g = newGame(mk, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    hit(g, p1, p2, data.skills[3], { hit: new Set() });
    hit(g, p1, p2, data.skills[0], { hit: new Set() });
    assert.ok(Math.abs(incomingMul(p2, p1.id) - 1.12) < 1e-9, 'a jab does not upgrade it');
    run(g, .6);
    hit(g, p1, p2, data.skills[4], { hit: new Set() });
    assert.ok(Math.abs(incomingMul(p2, p1.id) - 1.25) < 1e-9, 'O upgrades it');
    const beast = p2.mods.find(m => m.left > 0 && m.mark === 'beast');
    assert.ok(beast && Math.abs(beast.left - RARE_TIME) < .05, 'with a fresh clock: ' + beast?.left);
    const g2 = newGame(mk, at('test-heavy')); const [q1, q2] = g2.fighters; dummy(g2);
    hit(g2, q1, q2, data.skills[4], { hit: new Set() });
    assert.equal(incomingMul(q2, q1.id), 1, 'no tag, nothing to upgrade');
  }
  // O: a tap is four far palms. Holding keeps the counter; a window with no swing still pushes, shorter.
  assert.ok(data.skills[4].duration > data.skills[4].start + .3, 'the cast outlasts the window and the four palms');
  assert.equal(Math.round(data.skills[4].range * 1.4), 165, 'a tap reaches forty percent farther');
  {
    const g = newGame(mk, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 380; p1.facing = 1; p2.facing = -1;
    assert.ok(g.attack(p1, 4), 'the act comes out');
    g.keyDown('KeyO');
    run(g, .15);
    const hp = p1.hp;
    g.attack(p2, 0);
    let freeze = 0;
    for (let i = 0; i < Math.round(1 / STEP); i++) { g.step(STEP); if (g.hitstop > freeze) freeze = g.hitstop; }
    g.keyUp('KeyO');
    assert.equal(p1.hp, hp, 'the swing that caught her out does nothing');
    const lost = p2.data.hp - p2.hp;
    assert.ok(lost > 104 && lost < 122, 'the palm and the knee, doubled: ' + lost);
    assert.ok(freeze >= .12, 'a counter hit freezes the frame: ' + freeze);
    assert.ok(p2.knocked > 0 || p2.downTime > 0 || p2.y < FLOOR, 'the knee knocks down');
  }
  {
    const g = newGame(mk, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 460; p1.facing = 1; p2.facing = -1;
    g.attack(p1, 4);
    const seen = new Set<number>();
    for (let i = 0; i < Math.round(1 / STEP); i++) {
      g.step(STEP);
      for (const e of g.effects) if (e.type === 'palm-burst' && e.n != null) seen.add(e.n);
    }
    assert.deepEqual([...seen].sort((a, b) => a - b), [0, 1, 2, 3], 'a tap stamps four palm bursts');
    const lost = p2.data.hp - p2.hp;
    assert.equal(g.totalHits[p1.id], 4, 'four palms');
    assert.ok(lost > 60 && lost < 74, 'the far tap is four hits of 20: ' + lost);
  }
  {
    const g = newGame(mk, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 460; p1.facing = 1; p2.facing = -1;
    g.attack(p1, 4);
    g.keyDown('KeyO');
    run(g, 2.5);
    g.keyUp('KeyO');
    assert.equal(g.totalHits[p1.id], 0, 'holding pushes at the old range and misses this far: ' + (p2.data.hp - p2.hp));
  }
  {
    const g = newGame(mk, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 400; p1.facing = 1; p2.facing = -1;
    g.attack(p1, 4);
    g.keyDown('KeyO');
    run(g, 1.2);
    assert.equal(g.totalHits[p1.id], 0, 'holding through 1.2s has not pushed yet');
    run(g, 1.3);
    g.keyUp('KeyO');
    assert.equal(g.totalHits[p1.id], 4, 'at 1.8s the short palm is forced');
    const lost = p2.data.hp - p2.hp;
    assert.ok(lost > 60 && lost < 74, 'and it is the same four hits of 20: ' + lost);
  }
  {
    const g = newGame(mk, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 380; p1.facing = 1; p2.facing = -1;
    g.attack(p1, 4);
    run(g, .08);
    const hp = p1.hp;
    hit(g, p2, p1, p2.data.skills[0], { hit: new Set() });
    assert.ok(p1.hp < hp, 'a tap does not catch the swing');
    assert.ok(p1.attack?.mode !== EAR.caught, 'and it does not become the counter');
  }
  // L: the bow, the cut through them, three late slashes, the goodbye; still standing, the earlobe
  {
    const g = newGame(mk, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 420; p1.facing = 1; p2.facing = -1; p1.energy = p1.energyMax;
    assert.ok(g.attack(p1, 5), 'the bow comes out');
    run(g, .45);
    assert.equal(p1.attack?.mode ?? PLAY.bow, PLAY.bow, 'she is still bowing');
    run(g, .4);
    assert.ok(p1.x > p2.x, 'the cut carried her through them');
    assert.ok(g.effects.some(e => e.type === 'playhouse') && g.effects.some(e => e.type === 'play-cold'), 'the drawing and the cold stage come with the cut');
    assert.ok(p1.x - p2.x > 150, 'out past the wall of the house: ' + (p1.x - p2.x));
    const x0 = p1.x;
    run(g, PLAY_BYE + .2);
    assert.ok(Math.abs(p1.x - x0) < 1, 'and she stays there, her back to them: ' + (p1.x - x0));
    assert.equal(p1.facing, 1, 'facing away from them');
    const lost = p2.data.hp - p2.hp;
    assert.equal(g.totalHits[p1.id], 2 + PLAY_SLASHES.length, 'the cut, three slashes and the goodbye');
    assert.ok(lost > 145 && lost < 185, 'it adds up to a super, combo decay included: ' + lost);
    assert.ok(p2.knocked > 0 || p2.downTime > 0 || p2.y < FLOOR, 'the goodbye knocks down');
    assert.ok(g.effects.some(e => e.type === 'play-curtain'), 'the goodbye brings the curtain down');
    run(g, .95);
    assert.ok(g.effects.some(e => e.type === 'playhouse-mend') && g.effects.some(e => e.type === 'earlobe-glint'), 'still standing: the scraps drift back and she touches her earlobe');
    run(g, .5);
    assert.ok(p1.attack === null, 'and it ends');
  }
  {
    const g = newGame(mk, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 100; p2.x = 800; p1.facing = 1; p1.energy = p1.energyMax;
    g.attack(p1, 5);
    run(g, 3.4);
    assert.equal(p2.hp, p2.data.hp, 'nobody in reach: the goodbye is for nothing');
    assert.ok(!g.effects.some(e => e.type === 'playhouse'), 'and there is no drawing to tear');
    assert.ok(p1.attack === null, 'and it ends');
  }
}

// 异常 (src/game/status.ts): the kernel reads the kind, never the mark. Burn ticks through a guard, chill is the
// shared slow, an upgrade lands only on a body that already carries its kind and replaces the plain entry, the
// freeze wears its mark and plays its expire once, confusion swaps the stick and waits out a freeze.
{
  for (const mark of Object.values(DEFAULT_MARK)) assert.ok(!!STATUS_MARKS[mark], 'default mark ' + mark + ' has a drawer');
  const base = ROSTER[at('test-fast')].skills[0];
  const burn = (mark?: string) => ({ ...base, damage: 0, react: { kind: 'none' as const, stun: 0 }, status: [{ kind: 'burn' as const, time: 4, dmg: 6, tick: .5, mark }] });
  const burnLoss = (mark?: string, guard = false) => {
    const g = newGame(at('test-fast'), at('test-fast')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 420; p1.facing = 1; p2.facing = -1;
    hit(g, p1, p2, { ...burn(mark), react: undefined, damage: 1 }, { hit: new Set() });
    const hp0 = p2.hp;
    const m = p2.mods.find(x => x.kind === 'burn' && x.left > 0);
    for (let i = 0; i < Math.round(4.3 / STEP); i++) { if (guard) { p2.blocking = true; p2.facing = -1; } g.step(STEP); }
    return { lost: hp0 - p2.hp, mark: m?.mark, live: hasStatus(p2, 'burn') };
  };
  const plain = burnLoss();
  assert.ok(plain.lost > 42 && plain.lost < 54, 'eight ticks of 6: ' + plain.lost);
  assert.equal(plain.mark, 'burn', 'an unnamed burn wears the default mark');
  assert.ok(!plain.live, 'and it runs out');
  const custom = burnLoss('ghost-fire');
  assert.equal(custom.mark, 'ghost-fire', 'a move may name its own look');
  assert.equal(custom.lost, plain.lost, 'and the look changes nothing it does');
  const guarded = burnLoss(undefined, true);
  assert.equal(guarded.lost, plain.lost, 'a guard does not catch the burn');
  {
    // Upgrades: a plain hit chills; a second hit on a chilled body freezes instead, in its mark, then breaks once.
    const g = newGame(at('test-fast'), at('test-fast')); const [p1, p2] = g.fighters; dummy(g);
    const pop = { ...base, status: [{ kind: 'freeze' as const, time: 1, ifHas: 'chill' as const }, { kind: 'chill' as const, time: 4, move: .6, jump: .75, atk: .75 }] };
    hit(g, p1, p2, pop, { hit: new Set() });
    assert.ok(hasStatus(p2, 'chill') && !hasStatus(p2, 'freeze'), 'the first hit chills');
    assert.ok(Math.abs(speedMul(p2) - .6) < 1e-9 && Math.abs(atkMul(p2) - .75) < 1e-9 && Math.abs(jumpMul(p2) - .75) < 1e-9, 'chill is the shared slow');
    assert.equal(p2.mods.find(m => m.kind === 'slow')?.mark, 'frost', 'wearing frost');
    run(g, .5);
    const left = p2.slow;
    hit(g, p1, p2, pop, { hit: new Set() });
    assert.ok(hasStatus(p2, 'freeze') && p2.rootLevel === 'freeze', 'the second hit freezes');
    assert.equal(p2.rootMark, 'ice-block', 'in the ice block');
    assert.ok(Math.abs(p2.slow - left) < .02, 'and the plain chill was skipped, not refreshed');
    assert.equal(statusCount(p2), 2, 'chilled and frozen are two kinds');
    assert.equal(statusMask(p2), 2 | 4, 'the mask names them');
    let expired = 0;
    for (let i = 0; i < Math.round(1.3 / STEP); i++) { g.step(STEP); expired += g.effects.filter(e => e.type === 'ice-block@expire' && e.life === e.max).length; }
    assert.equal(p2.root, 0, 'the freeze lifts on its clock');
    assert.equal(p2.rootMark, '', 'and forgets its mark');
    assert.equal(expired, 1, 'the ice breaks once');
  }
  {
    // Confusion swaps the stick for a human, and a freeze holds the body still instead.
    const g = newGame(at('test-fast'), at('test-fast')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 200; p2.x = 600; p2.facing = -1;
    hit(g, p1, p2, { ...base, knock: 0, status: [{ kind: 'confuse', time: 3 }] }, { hit: new Set() });
    run(g, .4);
    assert.equal(moveSign(p2), -1, 'confused: the stick is swapped');
    const x0 = p2.x;
    g.keyDown('ArrowRight');
    run(g, .6);
    g.keyUp('ArrowRight');
    assert.ok(p2.x < x0 - 40, 'holding right walks left: ' + (p2.x - x0));
    assert.equal(p2.facing, -1, 'and faces the way it walks');
    p2.root = 1; p2.rootLevel = 'freeze';
    assert.equal(moveSign(p2), 1, 'a freeze holds the swap off');
    p2.root = 0; p2.rootLevel = 'move';
    run(g, 2.2);
    assert.equal(moveSign(p2), 1, 'and it wears off');
  }
}

// shizuku: 状态异常. U lights them (烧焦), I chills them and freezes a chilled body while she eats her half,
// O's party smile leaves whoever swings at it 混乱 and never strikes back, L drops three appliances that lay
// burn / chill / confuse and pays 20 on the finale for every kind they carried when she caught them.
{
  const sz = at('shizuku');
  const data = ROSTER[sz];
  assert.ok(at('shizuku') === at('miku') + 1, 'right after 心玖 on the roster');
  assert.equal(data.view.kind === 'sprite' ? data.view.extras?.length : 0, 5, 'foil, popsicle and three appliances preload');
  assert.ok(!data.skills.some(s => s.breakout), 'no breakout');
  // U: the foil lights them
  {
    const g = newGame(sz, at('test-fast')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 260; p2.x = 520; p1.facing = 1; p2.facing = -1;
    assert.ok(g.attack(p1, 2), 'the foil comes out');
    run(g, .9);
    assert.ok(hasStatus(p2, 'burn'), 'it lights them');
    run(g, 4.2);
    const lost = p2.data.hp - p2.hp;
    assert.ok(lost > 58 && lost < 72, 'the foil and eight ticks of soot: ' + lost);
  }
  {
    const g = newGame(sz, at('test-fast')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 260; p2.x = 520; p1.facing = 1; p2.facing = -1;
    g.keyDown('ArrowDown');
    run(g, .1);
    g.attack(p1, 2);
    run(g, 1);
    g.keyUp('ArrowDown');
    const burnt = p2.mods.find(m => m.kind === 'burn' && m.left > 0);
    assert.ok(burnt && burnt.left > 1 && burnt.left <= 2, 'a guarded foil still lights them, for half as long: ' + burnt?.left);
  }
  // I: the half she throws chills, a second freezes; the half she keeps heals her
  {
    const g = newGame(sz, at('test-fast')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 260; p2.x = 480; p1.facing = 1; p2.facing = -1;
    p1.hp = 900;
    assert.ok(g.attack(p1, 3), 'the ice pop comes out');
    run(g, .4);
    assert.equal(p1.hp, 930, 'she eats her half');
    run(g, .8);
    assert.ok(hasStatus(p2, 'chill') && !hasStatus(p2, 'freeze'), 'the half they get chills them');
    p1.cooldowns[3] = 0;
    g.attack(p1, 3);
    run(g, 1);
    assert.ok(hasStatus(p2, 'freeze'), 'a second half freezes a chilled body');
  }
  {
    // A guard shortens the chill and never lets the freeze through; a perfect block stops both.
    const g = newGame(sz, at('test-fast')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 260; p2.x = 480; p1.facing = 1; p2.facing = -1;
    const pop = data.skills[3];
    p2.blocking = true;
    hit(g, p1, p2, pop, { hit: new Set() });
    assert.ok(p2.slow > 1.9 && p2.slow <= 2, 'a guarded half chills for half as long: ' + p2.slow);
    hit(g, p1, p2, pop, { hit: new Set() });
    assert.ok(!hasStatus(p2, 'freeze'), 'a guard never lets the freeze through');
    const g2 = newGame(sz, at('test-fast')); const [q1, q2] = g2.fighters; dummy(g2);
    q1.x = 260; q2.x = 480; q1.facing = 1; q2.facing = -1;
    q2.blocking = true; q2.parry = .1;
    hit(g2, q1, q2, pop, { hit: new Set() });
    assert.ok(!hasStatus(q2, 'chill'), 'a perfect block stops it');
  }
  {
    const g = newGame(sz, at('test-fast')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 200; p2.x = 900; p1.facing = 1;
    g.attack(p1, 3);
    let lowest = 0;
    for (let i = 0; i < Math.round(1.6 / STEP); i++) { g.step(STEP); for (const p of g.projectiles) if (p.fx === 'popsicle') lowest = Math.max(lowest, p.y); }
    assert.ok(lowest > p1.y - 85 + 20, 'the half sinks as it flies: ' + lowest);
    assert.ok(!g.projectiles.some(p => p.fx === 'popsicle'), 'and drops on the floor short of a far target');
  }
  // O: the smile
  {
    const g = newGame(sz, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 390; p1.facing = 1; p2.facing = -1;
    assert.ok(g.attack(p1, 4), 'the smile comes out');
    run(g, .15);
    const hp = p1.hp, hp2 = p2.hp;
    g.attack(p2, 0);
    run(g, 1);
    assert.equal(p1.hp, hp, 'the swing into the smile does nothing to her');
    assert.equal(p2.hp, hp2, 'and she does not strike back');
    const m = p2.mods.find(x => x.kind === 'confuse' && x.left > 0);
    assert.ok(m && m.left > 2.2, 'whoever swung is confused for long: ' + m?.left);
  }
  {
    const g = newGame(sz, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 380; p1.facing = 1; p2.facing = -1;
    g.attack(p1, 4);
    run(g, .7);
    const m = p2.mods.find(x => x.kind === 'confuse' && x.left > 0);
    assert.ok(m && m.left > 1 && m.left <= 1.5, 'nobody swung: the curtsy confuses them for a moment: ' + m?.left);
    assert.equal(p2.hp, p2.data.hp, 'with no damage');
    assert.ok(p2.x > 380, 'and pushes them');
  }
  {
    // The smile also stretches every status they already carry by its remaining time (×2), then confuses.
    const g = newGame(sz, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 380; p1.facing = 1; p2.facing = -1;
    addMod(p2, 'burn', 3, { v: 0, every: 99, acc: 99, from: p1.id, mark: 'burn' });
    addMod(p2, 'slow', 3, { v: .6, jump: .75, atk: .75, mark: 'frost' });
    g.attack(p1, 4);
    run(g, .45);
    const before = p2.mods.find(m => m.kind === 'burn')!.left;
    run(g, .1);
    const burn = p2.mods.find(m => m.kind === 'burn' && m.left > 0)!;
    assert.ok(burn.left > before * 1.8, 'the burn runs twice as long: ' + before + ' → ' + burn.left);
    assert.ok(Math.abs(p2.slow - p2.mods.find(m => m.kind === 'slow')!.left) < 1e-9 && p2.slow > 4, 'so does the chill, and f.slow follows: ' + p2.slow);
    assert.ok(hasStatus(p2, 'confuse'), 'and the curtsy still confuses');
  }
  // L: three accidents, and the burst pays for what they carried before she caught them
  const superLoss = (pre: boolean) => {
    const g = newGame(sz, at('test-fast')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 420; p1.facing = 1; p2.facing = -1; p1.energy = p1.energyMax;
    if (pre) {
      // Chilled and confused going in. (A burn going in would also tick, which muddies the comparison.)
      addMod(p2, 'slow', 9, { v: .6, jump: .75, atk: .75, mark: 'frost' });
      addMod(p2, 'confuse', 9, { mark: 'dizzy-q' });
    }
    assert.ok(g.attack(p1, 5), 'the prayer comes out');
    run(g, .35);
    assert.equal(p1.attack?.mode ?? WIDE.pray, WIDE.pray, 'still praying');
    const hp0 = p2.hp;
    const seen = new Set<number>();
    let mask = -1;
    for (let i = 0; i < Math.round(3 / STEP); i++) {
      g.step(STEP);
      for (const e of g.effects) {
        if (e.type === 'wide-appliance' && e.n != null) seen.add(e.n);
        if (e.type === 'wide-pop') mask = e.n ?? 0;
      }
    }
    return { g, p1, p2, lost: hp0 - p2.hp, seen, mask };
  };
  {
    const r = superLoss(false);
    assert.deepEqual([...r.seen].sort(), [0, 1, 2], 'microwave, fridge, washer');
    assert.equal(r.g.totalHits[r.p1.id], 4, 'three accidents and the burst');
    assert.equal(r.mask, 0, 'nothing carried, no stars');
    assert.ok(r.lost > 90 && r.lost < 130, 'a bare super: ' + r.lost);
    assert.ok(hasStatus(r.p2, 'burn') && hasStatus(r.p2, 'chill') && hasStatus(r.p2, 'confuse'), 'and it leaves all three on them');
    assert.ok(r.p1.attack === null, 'and it ends');
    const pre = superLoss(true);
    assert.equal(pre.mask, 2 | 8, 'chilled and confused going in: two stars');
    assert.ok(pre.lost - r.lost > 15 && pre.lost - r.lost < 42, 'twenty a kind, after combo decay: ' + (pre.lost - r.lost));
    assert.ok(WIDE_DROPS[2] + .3 < WIDE_POP, 'the washer goes off before the burst');
  }
  {
    // Nobody caught: the kitchen still goes off ahead of her; far away, nobody is touched.
    const g = newGame(sz, at('test-fast')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 100; p2.x = 800; p1.facing = 1; p1.energy = p1.energyMax;
    g.attack(p1, 5);
    const seen = new Set<number>();
    for (let i = 0; i < Math.round(3.2 / STEP); i++) { g.step(STEP); for (const e of g.effects) if (e.type === 'wide-appliance' && e.n != null) seen.add(e.n); }
    assert.equal(p2.hp, p2.data.hp, 'nobody in reach: nothing happens to anyone');
    assert.deepEqual([...seen].sort(), [0, 1, 2], 'but the three appliances still go off');
    assert.ok(p1.attack === null, 'and it ends');
  }
  {
    // ...and whoever walks into it takes the accidents and the burst, staggered but not pinned.
    const g = newGame(sz, at('test-fast')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 100; p2.x = 800; p1.facing = 1; p1.energy = p1.energyMax;
    g.attack(p1, 5);
    let zone = -1;
    for (let i = 0; i < Math.round(3.2 / STEP); i++) {
      g.step(STEP);
      const z = g.effects.find(e => e.type === 'wide-zone');
      if (z && zone < 0) { zone = z.x; p2.x = z.x + 30; p2.vx = 0; }
    }
    assert.ok(zone > 0, 'the open kitchen marks its floor');
    assert.equal(g.totalHits[p1.id], 4, 'three accidents and the burst reach someone who walked in');
    assert.ok(p2.data.hp - p2.hp > 80, 'for real damage: ' + (p2.data.hp - p2.hp));
    assert.ok(hasStatus(p2, 'burn') && hasStatus(p2, 'chill') && hasStatus(p2, 'confuse'), 'and the three statuses');
  }
}

// fx sweep: every 四宫宁月 effect and every status mark drawn over its whole life on a stand-in canvas that
// throws where a real one does (a negative arc / ellipse radius). One throw in a draw stops the render loop —
// the foil's fire once froze the match after U.
{
  const bad = (what: string, v: number) => { if (!(v >= 0)) throw Error(`FAIL: ${what} got a negative radius ${v}`); };
  const ctx = new Proxy({ globalAlpha: 1, fillStyle: '#fff', strokeStyle: '#fff', lineWidth: 1, globalCompositeOperation: 'source-over' } as Record<string, unknown>, {
    get(o, key: string) {
      if (key in o) return o[key];
      if (key === 'arc') return (_x: number, _y: number, r: number) => bad('arc', r);
      if (key === 'ellipse') return (_x: number, _y: number, rx: number, ry: number) => { bad('ellipse', rx); bad('ellipse', ry); };
      if (key === 'roundRect') return (_x: number, _y: number, w: number, h: number, r: number) => { bad('roundRect', w); bad('roundRect', h); bad('roundRect', r); };
      return () => {};
    },
    set(o, key: string, v) { o[key] = v; return true; },
  }) as unknown as CanvasRenderingContext2D;
  const types: [string, number, Partial<{ n: number; t0: number; tx: number; radius: number }>][] = [
    ['bow-push', .4, {}], ['foil-pop', .42, { radius: 40 }], ['popsicle-bite', .5, {}], ['popsicle-hit', .4, { radius: 38 }],
    ['smile-glint', .5, {}], ['smile-flash', .5, {}], ['curtsy-ring', .4, { radius: 66 }], ['wide-eyes', .62, {}],
    ['wide-fizzle', .6, {}], ['wide-zone', 2.05, { radius: 110 }], ['wide-appliance', 1, { n: 0 }], ['wide-appliance', 1, { n: 1 }], ['wide-appliance', 1, { n: 2 }],
    ['wide-sparks', .5, { tx: -96 }], ['wide-cold', .5, { tx: -96 }], ['wide-bubbles', .5, { tx: -96 }],
    ['wide-foam', .9, { t0: .3 }], ['wide-pop', .7, { n: 15, radius: 90 }],
    ['burn@apply', .6, {}], ['frost@apply', .6, {}], ['ice-block@apply', .6, {}], ['ice-block@expire', .7, {}], ['dizzy-q@apply', .6, {}],
  ];
  for (const [type, life, extra] of types) {
    for (let i = 0; i <= 40; i++) {
      const e = { type, x: 400, y: FLOOR, color: '#9999FF', life: life * (1 - i / 40), max: life, dir: -1, ...extra };
      if (type.includes('@')) assert.ok(drawStatusEffect(ctx, e), type + ' is a status one-shot');
      else assert.ok(drawShizukuFx(ctx, e, undefined, i % 2 === 1), type + ' is drawn by shizukuFx');
    }
  }
  const body = { x: 400, y: FLOOR, data: ROSTER[at('shizuku')], root: 1, rootMark: 'ice-block', mods: [
    { kind: 'burn', left: 2, mark: 'burn' }, { kind: 'slow', left: 2, mark: 'frost' }, { kind: 'confuse', left: 2, mark: 'dizzy-q' },
  ] } as unknown as Parameters<typeof drawStatusAuras>[1];
  for (let i = 0; i < 60; i++) assert.deepEqual(drawStatusAuras(ctx, body, i * .05), { slow: true, root: true }, 'every default mark draws its aura');
  for (const fx of ['foil-spark', 'popsicle']) for (let i = 0; i < 30; i++) {
    const p = { fx, x: 400, y: 300, vx: 500, vy: i * 10, age: i * .03, trail: [] } as unknown as Parameters<typeof drawShizukuShot>[1];
    assert.ok(drawShizukuShot(ctx, p, undefined, false), fx + ' is drawn by shizukuFx');
  }
}

// chieri: 出风头. J pops her name a syllable at a time and the round's first hit pays; U leaps onto them,
// quakes the floor and takes every foe's energy for five seconds whatever they do to her; I makes a 部下 who
// trots behind her and cannot act, then wears a badge; O fuses (poised, half damage, every hit a stack) and
// blows up round herself, bigger with every stack; L hauls the nearest foe in from anywhere, five drum heads
// and the cymbal — a dodging foe is not hauled unless they are her 部下, who take more.
{
  const ch = at('chieri');
  const data = ROSTER[ch];
  assert.ok(at('chieri') === at('shizuku') + 1, 'right after 宁月 on the roster');
  assert.ok(data.skills.slice(2).every(s => s.name.startsWith('千樱梨')), 'every special starts with her name');
  // J: 千 → 樱 → 梨, and 第一个！ once a round
  {
    const g = newGame(ch, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 380; p1.facing = 1; p2.facing = -1;
    const said: number[] = [];
    const seen = new Set<object>();
    for (let i = 0; i < 3; i++) {
      g.attack(p1, 0);
      for (let k = 0; k < Math.round(.4 / STEP); k++) {
        g.step(STEP);
        for (const e of g.effects) if (e.type === 'chieri-syllable' && !seen.has(e)) { seen.add(e); said.push(e.n ?? -1); }
      }
      p2.x = p1.x + 80;
    }
    assert.deepEqual(said, [0, 1, 2], 'one syllable a jab, in order: ' + said);
    assert.equal(g.firstHitBy, p1.id, 'the round\'s first hit is hers');
    assert.equal(g.effects.filter(e => e.type === 'chieri-first').length, 1, '第一个！ once');
  }
  // U: the leap, the quake, and the cheers
  {
    const g = newGame(ch, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 260; p2.x = 520; p1.facing = 1; p2.facing = -1;
    assert.ok(g.attack(p1, 2), 'the leap comes out');
    run(g, .4);
    assert.ok(p1.y < FLOOR - 40, 'she is in the air: ' + p1.y);
    run(g, 1);
    const lost = p2.data.hp - p2.hp;
    assert.ok(lost > 30 && lost < 42, 'the landing quake: ' + lost);
    assert.ok(Math.abs(p1.x - 520) < 40, 'she came down where they stood: ' + p1.x);
    assert.ok(p2.mods.some(m => m.kind === 'cheer' && m.left > 0), 'their cheers are hers now');
    const e1 = p1.energy, e2 = p2.energy;
    gainEnergy(p2, 10);
    assert.equal(p2.energy, e2, 'they gain nothing');
    assert.ok(p1.energy - e1 > 9, 'she gains it: ' + (p1.energy - e1));
    hit(g, p2, p1, p2.data.skills[1], { hit: new Set() });
    assert.ok(p2.mods.some(m => m.kind === 'cheer' && m.left > 0), 'hitting her does not end it');
    run(g, 5);
    assert.ok(!p2.mods.some(m => m.kind === 'cheer' && m.left > 0), 'five seconds and it is over');
  }
  {
    const g = newGame(ch, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 260; p2.x = 520; p1.facing = 1; p2.facing = -1;
    g.attack(p1, 2);
    run(g, .05);
    hit(g, p2, p1, p2.data.skills[0], { hit: new Set() });
    assert.equal(p1.attack?.skill.fx, 'chieri-entrance', 'a jab does not drop the leap');
  }
  // I: the 部下 trots behind her
  {
    const g = newGame(ch, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 370; p1.facing = 1; p2.facing = -1;
    assert.ok(g.attack(p1, 3), 'the handshake comes out');
    run(g, .4);
    assert.ok(hasStatus(p2, 'follow'), 'they follow');
    assert.ok(isRecruit(p2, p1.id), 'and they are hers');
    assert.ok(!g.attack(p2, 0), 'a follower cannot act');
    p1.x = 600; p1.facing = 1;
    run(g, .5);
    assert.ok(Math.abs(p2.x - (p1.x - 60)) < 8, 'they trot after her and stand behind her: ' + (p2.x - p1.x));
    p1.facing = -1;
    run(g, .4);
    assert.ok(p2.x > p1.x, 'she turns and they go round behind her again: ' + (p2.x - p1.x));
    run(g, 1.2);
    assert.ok(!hasStatus(p2, 'follow'), 'it wears off');
    assert.ok(isRecruit(p2, p1.id), 'the badge stays');
    assert.ok(g.attack(p2, 0), 'and they act again');
    run(g, .5);
    p1.x = 300; p2.x = 370; p1.facing = 1; p2.facing = -1;
    g.attack(p1, 3);
    run(g, .4);
    assert.ok(!hasStatus(p2, 'follow'), 'not again so soon');
  }
  {
    const g = newGame(ch, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 370; p1.facing = 1; p2.facing = -1;
    g.attack(p1, 3);
    run(g, .4);
    hit(g, p1, p2, { ...data.skills[1], react: { kind: 'knockdown', vy: -200, knocked: .8 } }, { hit: new Set() });
    run(g, .1);
    assert.ok(!hasStatus(p2, 'follow'), 'a knockdown shakes it off');
  }
  // O: the fuse, the stacks, the blast
  const blast = (hits: number) => {
    const g = newGame(ch, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 400; p2.x = 480; p1.facing = 1; p2.facing = -1;
    g.attack(p1, 4);
    run(g, .1);
    const before = p1.hp;
    for (let i = 0; i < hits; i++) { hit(g, p2, p1, p2.data.skills[0], { hit: new Set() }); run(g, .1); }
    const taken = before - p1.hp;
    assert.equal(p1.attack?.skill.fx, 'cherry-bomb', 'hits do not drop the fuse');
    const hp = p2.hp;
    run(g, .8);
    return { taken, dealt: hp - p2.hp, stacks: p1.attack?.shots ?? hits, down: p2.knocked > 0 };
  };
  {
    const quiet = blast(0);
    assert.ok(quiet.dealt > 35 && quiet.dealt < 45, 'nobody touched her: ' + quiet.dealt);
    const full = blast(3);
    assert.ok(full.taken > 25 && full.taken < 50, 'three jabs at half damage: ' + full.taken);
    assert.ok(full.dealt > 70 && full.dealt < 90, 'three stacks go off big: ' + full.dealt);
    assert.ok(full.down, 'and knock them down');
    const over = blast(5);
    assert.ok(over.dealt < 90, 'stacks stop at three: ' + over.dealt);
  }
  {
    // 长按: holding O past the fuse keeps her lit; letting go sets it off; 2.1 s after the cast it goes anyway.
    const g = newGame(ch, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 400; p2.x = 480; p1.facing = 1; p2.facing = -1;
    g.keyDown('KeyO');
    run(g, 1.4);
    assert.equal(p2.hp, p2.data.hp, 'held: nothing has gone off at 1.4 s');
    assert.equal(p1.attack?.skill.fx, 'cherry-bomb', 'and she is still lit');
    assert.ok(g.effects.some(e => e.type === 'cherry-eager'), 'the eager rings show the hold');
    const before = p1.hp;
    hit(g, p2, p1, p2.data.skills[0], { hit: new Set() });
    assert.ok(before - p1.hp < 16, 'still half damage while held: ' + (before - p1.hp));
    g.keyUp('KeyO');
    run(g, .1);
    assert.ok(p2.data.hp - p2.hp > 45, 'letting go sets it off, one stack bigger: ' + (p2.data.hp - p2.hp));
    run(g, .6);
    assert.equal(p1.attack, null, 'and she settles as usual');
    const g2 = newGame(ch, at('test-heavy')); const [q1, q2] = g2.fighters; dummy(g2);
    q1.x = 400; q2.x = 480; q1.facing = 1; q2.facing = -1;
    g2.keyDown('KeyO');
    run(g2, 2.0);
    assert.equal(q2.hp, q2.data.hp, 'held to 2.0 s');
    run(g2, .2);
    const capped = q2.data.hp - q2.hp;
    assert.ok(capped > 48 && capped < 58, 'gone off by 2.2 s even still held, one bonus stack: ' + capped);
  }
  {
    // A guard does not stop the blast; three stacks plus the full hold stay at three.
    const g = newGame(ch, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 400; p2.x = 480; p1.facing = 1; p2.facing = -1;
    g.keyDown('KeyO');
    run(g, .1);
    for (let i = 0; i < 3; i++) { hit(g, p2, p1, p2.data.skills[0], { hit: new Set() }); run(g, .1); }
    let low = Infinity;
    for (let i = 0; i < Math.round(2.4 / STEP); i++) { p2.blocking = true; p2.guard = 100; g.step(STEP); low = Math.min(low, p2.hp); }
    const lost = p2.data.hp - low;
    assert.ok(lost > 70 && lost < 90, 'a guard does not catch it, and the bonus does not pass three: ' + lost);
  }
  // L: the call, the haul, the drums
  const assemble = (prep: (g: FightGame, p1: ReturnType<FightGame['fighterById']> & object, p2: ReturnType<FightGame['fighterById']> & object) => void) => {
    const g = newGame(ch, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 200; p2.x = 820; p1.facing = 1; p2.facing = -1;
    p1.energy = 150;
    prep(g, p1, p2);
    assert.ok(g.attack(p1, 5), 'the call goes out');
    const hp = p2.hp;
    let board = 0;
    for (let i = 0; i < Math.round(3 / STEP); i++) {
      g.step(STEP);
      const e = g.effects.find(x => x.type === 'league-count');
      if (e) board = e.n ?? 0;
    }
    return { dealt: hp - p2.hp, board, gap: Math.abs(p2.x - p1.x) };
  };
  {
    const plain = assemble(() => {});
    assert.ok(plain.dealt > 150 && plain.dealt < 210, 'the drums and the cymbal: ' + plain.dealt);
    assert.equal(plain.board, 6, 'the board rolls to a hundred million');
    // A dodging or invulnerable foe slips the call half the time.
    let slips = 0, caught = 0;
    for (let i = 0; i < 12; i++) {
      const r = assemble((g, _p1, p2) => { for (let k = 0; k < i * 3; k++) g.random(); p2.invuln = 5; });
      if (r.dealt === 0) { slips++; assert.equal(r.board, -1, 'a slipped call leaves the crowd cardboard'); }
      else caught++;
    }
    assert.ok(slips >= 2 && caught >= 2, 'a dodge is a coin toss: slipped ' + slips + ', caught ' + caught);
    const recruit = assemble((_g, p1, p2) => { addMod(p2, 'recruit', 10, { from: p1.id }); p2.invuln = 5; });
    assert.ok(recruit.dealt > plain.dealt * 1.08, 'a 部下 must come, and takes more: ' + recruit.dealt + ' vs ' + plain.dealt);
  }
  {
    // A live 跟班 is placed by the super. The trot used to walk them off the spot on the same step she set it,
    // and which write won depended on who was stepped first.
    const g = newGame(ch, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 200; p2.x = 820; p1.facing = 1; p2.facing = -1;
    p1.energy = 150;
    addMod(p2, 'follow', 10, { from: p1.id, v: 4 });
    assert.ok(g.attack(p1, 5), 'the call goes out on her 跟班');
    let saw = false, off = 0;
    for (let i = 0; i < Math.round(2.2 / STEP); i++) {
      g.step(STEP);
      if (p1.attack?.mode === ASSEMBLE.drum) {
        saw = true;
        off = Math.max(off, Math.abs(p2.x - (p1.x + p1.facing * ASSEMBLE_STOP)));
      }
    }
    assert.ok(saw, 'the drums come out on a follower');
    assert.ok(off < 2, 'a follower stays on the spot: ' + off);
  }
}

// chieri mirror: two 千樱梨 who each took the other's cheers must not hand the same energy back and forth
// (that recursion overflowed the stack and froze the mirror match); a CPU mirror runs clean.
{
  const ch = at('chieri');
  const g = newGame(ch, ch); const [p1, p2] = g.fighters;
  addMod(p1, 'cheer', 5, { thief: p2 });
  addMod(p2, 'cheer', 5, { thief: p1 });
  const e1 = p1.energy, e2 = p2.energy;
  gainEnergy(p1, 10);
  assert.equal(p1.energy, e1, 'her gain is taken');
  assert.ok(p2.energy - e2 > 9, 'and lands on the other once, not back again: ' + (p2.energy - e2));
  for (const seed of [2, 4]) {
    const m = new FightGame([ROSTER[ch], ROSTER[ch]], { mode: 'cpu', difficulty: 2, stage: STAGES[0], audio: silent, random: rng(seed), controllers: [null, null] });
    for (let i = 0; i < Math.round(40 / STEP); i++) { m.step(STEP); for (const f of m.fighters) f.energy = Math.max(f.energy, 60); }
  }
}

// fx sweep: every 梅里千樱梨 effect and her two status marks over their whole life, on a canvas that throws on
// a negative radius like a real one.
{
  const bad = (what: string, v: number) => { if (!(v >= 0)) throw Error(`FAIL: ${what} got a negative radius ${v}`); };
  const grad = { addColorStop() {} };
  const ctx = new Proxy({ globalAlpha: 1, fillStyle: '#fff', strokeStyle: '#fff', lineWidth: 1, globalCompositeOperation: 'source-over' } as Record<string, unknown>, {
    get(o, key: string) {
      if (key in o) return o[key];
      if (key === 'arc') return (_x: number, _y: number, r: number) => bad('arc', r);
      if (key === 'ellipse') return (_x: number, _y: number, rx: number, ry: number) => { bad('ellipse', rx); bad('ellipse', ry); };
      if (key === 'roundRect') return (_x: number, _y: number, w: number, h: number, r: number) => { bad('roundRect', w); bad('roundRect', h); bad('roundRect', r); };
      if (key === 'createRadialGradient' || key === 'createLinearGradient') return () => grad;
      if (key === 'measureText') return () => ({ width: 60 });
      return () => {};
    },
    set(o, key: string, v) { o[key] = v; return true; },
  }) as unknown as CanvasRenderingContext2D;
  const types: [string, number, Partial<{ n: number; tx: number; ty: number; radius: number; hit: boolean; heavy: boolean }>][] = [
    ['chieri-syllable', .7, { n: 0 }], ['chieri-syllable', .7, { n: 2 }], ['chieri-first', 1.1, {}], ['chieri-bang', .5, {}],
    ['entrance-dust', .45, {}], ['entrance-quake', .5, { radius: 112 }], ['entrance-cymbal', .75, {}], ['chieri-spot', 5, {}],
    ['cheer-steal', .6, { n: 5, tx: -200, ty: -30 }], ['recruit-shake', .45, { hit: true }], ['recruit-join', .8, { n: 4 }],
    ['cherry-fuse', .74, { n: 0 }], ['cherry-fuse', .74, { n: 3, heavy: true }], ['cherry-eager', 1.5, { n: 0 }], ['cherry-eager', 1.5, { n: 3 }], ['cherry-swell', .35, { n: 2 }],
    ['cherry-boom', .9, { radius: 130, n: 0 }], ['cherry-boom', .9, { radius: 232, n: 3 }], ['cherry-shout', .9, { n: 3 }], ['cherry-smoke', .8, {}],
    ['assemble-call', .8, {}], ['assemble-rope', .42, { tx: 600, ty: 10 }], ['chieri-drumhead', .42, { n: 4 }], ['assemble-cymbal', .8, {}],
    ['league-crowd', 3.1, { n: 3 }], ['league-crowd', 3.1, { n: -1 }], ['league-count', 3.3, { n: 0 }], ['league-count', 3.3, { n: 6 }], ['league-count', 3.3, { n: -1 }],
    ['follow-flag@apply', .6, {}], ['follow-flag@expire', .6, {}],
  ];
  for (const [type, life, extra] of types) {
    for (let i = 0; i <= 40; i++) {
      const e = { type, x: 400, y: FLOOR, color: '#FF55AA', life: life * (1 - i / 40), max: life, dir: -1, ...extra };
      if (type.includes('@')) assert.ok(drawStatusEffect(ctx, e), type + ' is a status one-shot');
      else assert.ok(drawChieriFx(ctx, e, i % 2 === 1), type + ' is drawn by chieriFx');
    }
  }
  const body = { x: 400, y: FLOOR, facing: 1, walk: 1, data: ROSTER[at('chieri')], root: 0, rootMark: '', mods: [
    { kind: 'follow', left: 1, mark: 'follow-flag', v: 4 }, { kind: 'recruit', left: 5, mark: 'recruit-badge' },
  ] } as unknown as Parameters<typeof drawStatusAuras>[1];
  for (let i = 0; i < 60; i++) drawStatusAuras(ctx, body, i * .05);
  assert.ok(STATUS_MARKS[DEFAULT_MARK.follow], '跟班 wears its flag by default');
}

// yomogi: 脑子里是番长，身体是底层人类. The gauge is her heart: a foe near her and a foe facing her make it race,
// being alone calms it; it beats faster tier by tier; from 失控 up a foe walking at her walks slower (帝王引擎式误会);
// full, it bursts round her chest — a knockdown, no guard — and rests at the reset. K reaches further the faster it
// beats; U slips through to their back and punches when her own heartbeat scares her (lighter if they turn first);
// I is a slap on a tap and a fist when held, harder on the beat; O curls up, races the heart and bursts it on
// whoever comes near; L raises her shadow, which punches on her heartbeat and slaps, then the oxygen can.
{
  const yo = at('yomogi');
  const data = ROSTER[yo];
  assert.ok(at('yomogi') === at('chieri') + 1, 'right after 千樱梨 on the roster');
  assert.ok(data.heart && data.gauge?.max === 100 && !data.gauge.head, 'her gauge is the heart and floats no bar');
  const arm = (f: { data: { trait: string } }) => f.data.trait === 'armor' ? .95 : 1;
  const fresh = (p1x = 300, p2x = 400) => {
    const g = newGame(yo, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = p1x; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    p1.gauge = 0; p1.heartRest = 0;
    return { g, p1, p2 };
  };
  // the heart: races near a foe who faces her, calms alone, beats by tier
  {
    const { g, p1, p2 } = fresh(300, 400);
    run(g, 1);
    assert.ok(p1.gauge > 9 && p1.gauge < 13, 'near and watched, about 11 a second: ' + p1.gauge.toFixed(1));
    p2.x = 900;
    const was = p1.gauge;
    run(g, 1);
    assert.ok(was - p1.gauge > 8, 'alone it calms: ' + (was - p1.gauge).toFixed(1));
    p1.gauge = 50; p1.heartBeats = 0; p2.x = 900;
    const beats0 = p1.heartBeats;
    run(g, 1.5);
    assert.ok(heartTier(70) === 2 && heartTier(90) === 3 && heartTier(10) === 0 && heartTier(30) === 1, 'four tiers');
    assert.ok(p1.heartBeats - beats0 >= 2, 'the heart beats on its own clock: ' + (p1.heartBeats - beats0));
  }
  // the dread: from 失控 up a foe walking at her walks slower
  {
    const { g, p1, p2 } = fresh(300, 500);
    p1.gauge = 40;
    assert.equal(dreadMul(g, p2, -1), 1, '紧张 puts no dread on them');
    p1.gauge = 70;
    assert.equal(dreadMul(g, p2, -1), .85, '失控: walking at her, the legs go');
    assert.equal(dreadMul(g, p2, 1), 1, 'walking away is free');
    p2.x = 800;
    assert.equal(dreadMul(g, p2, -1), 1, 'out of reach, no dread');
  }
  // the burst: full, it goes off round her chest, knocks them down through a guard, and rests at the reset
  {
    const { g, p1, p2 } = fresh(300, 390);
    p2.blocking = true;
    const hp = p2.hp;
    p1.gauge = 99.95;
    run(g, .1);
    assert.ok(g.effects.some(e => e.type === 'yomogi-burst'), 'the heart bursts');
    assert.ok(hp - p2.hp > 30, 'it lands through the guard: ' + (hp - p2.hp));
    assert.ok(p2.knocked > 0, 'and knocks them down');
    assert.ok(p1.gauge <= 31 && p1.heartRest > 0, 'the heart falls to the reset and rests: ' + p1.gauge.toFixed(1));
    p2.x = 340;
    run(g, 1);
    assert.ok(p1.gauge <= 30.001, 'it cannot climb while it rests: ' + p1.gauge.toFixed(2));
  }
  // K: the scream reaches further the faster her heart
  {
    const reach: number[] = [];
    for (const v of [0, 90]) {
      const { g, p1 } = fresh(300, 900);
      p1.gauge = v;
      g.attack(p1, 1);
      run(g, .3);
      const e = g.effects.find(x => x.type === 'yomogi-shriek');
      reach.push(e?.radius ?? 0);
    }
    assert.ok(reach[0] > 0 && reach[1] > reach[0] * 1.25, 'wider at 爆表: ' + reach);
  }
  // U: through to their back; the punch when they have not turned, lighter when they have
  for (const turned of [false, true]) {
    const { g, p1, p2 } = fresh(300, 440);
    const hp = p2.hp;
    assert.ok(g.attack(p1, 2), 'the slip comes out');
    run(g, .4);
    assert.ok(p1.x > p2.x, 'she is behind them: ' + p1.x.toFixed(0) + ' vs ' + p2.x.toFixed(0));
    assert.equal(p1.facing, -1, 'facing their back');
    if (turned) p2.facing = 1;
    let cried = false;
    for (let i = 0; i < Math.round(.7 / STEP); i++) { g.step(STEP); if (g.effects.some(e => e.type === 'yomogi-reflex' && !!e.heavy === turned)) cried = true; }
    const lost = hp - p2.hp;
    if (turned) assert.ok(lost > 18 && lost < 34, 'caught: the punch is lighter: ' + lost);
    else assert.ok(lost > 36 && lost < 56, 'unseen: the full backhand: ' + lost);
    assert.ok(cried, turned ? '被发现了！' : '呀——！');
  }
  // I: a tap is the slap (handprint), a held key the fist (further); on the beat it lands harder
  {
    const { g, p1, p2 } = fresh(300, 390);
    p1.heartPhase = .5;
    const hp = p2.hp;
    g.attack(p1, 3);
    run(g, .4);
    assert.ok(Math.abs((hp - p2.hp) - 45 * arm(p2)) < 1.5, 'the slap: ' + (hp - p2.hp));
    assert.ok(g.effects.some(e => e.type === 'yomogi-handprint' && e.follow === p2.id), 'a handprint on their cheek');
  }
  {
    const { g, p1, p2 } = fresh(300, 390);
    const key = CONTROLS[p1.controller ?? 0].attacks[3];
    g.keys.add(key);
    const hp = p2.hp, x = p2.x;
    p1.heartPhase = .5;
    g.attack(p1, 3);
    run(g, .4);
    g.keys.delete(key);
    assert.ok(Math.abs((hp - p2.hp) - 55 * arm(p2)) < 1.5, 'held: the fist: ' + (hp - p2.hp));
    assert.ok(!g.effects.some(e => e.type === 'yomogi-handprint'), 'a fist leaves no handprint');
    assert.ok(p2.x - x > 30, 'and shoves them off: ' + (p2.x - x).toFixed(0));
  }
  {
    const s = data.skills[3];
    const { g, p1, p2 } = fresh(300, 390);
    const hp = p2.hp;
    g.attack(p1, 3);
    // Pin the pump right on the active frame.
    for (let i = 0; i < Math.round(.4 / STEP); i++) { if (p1.attack && p1.attack.t < s.start + STEP) p1.heartPhase = 0; g.step(STEP); }
    assert.ok(Math.abs((hp - p2.hp) - Math.round(45 * 1.3) * arm(p2)) < 1.5, 'on the beat: ' + (hp - p2.hp));
  }
  // O: curled up the heart races; a foe who comes near sets it off; nobody comes and she gets up still pounding
  {
    const { g, p1, p2 } = fresh(300, 900);
    g.attack(p1, 4);
    run(g, .3);
    assert.ok(p1.gauge > 14, 'the heart races in the crouch: ' + p1.gauge.toFixed(1));
    p2.x = 400;
    const hp = p2.hp;
    run(g, .1);
    assert.ok(hp - p2.hp >= 40, 'they walked in: it goes off: ' + (hp - p2.hp));
    assert.ok(p2.knocked > 0 && p1.gauge <= 31, 'knocked down; her heart falls back');
  }
  {
    const { g, p1 } = fresh(300, 900);
    g.attack(p1, 4);
    run(g, 1.9);
    assert.equal(p1.attack, null, 'nobody came: the move ends');
    assert.ok(p1.gauge > 50, 'and her heart stays up: ' + p1.gauge.toFixed(1));
    assert.ok(!g.effects.some(e => e.type === 'yomogi-burst'), 'nothing went off');
  }
  // L: the shadow rises, punches five times on her heartbeat and slaps; then the oxygen can
  {
    const { g, p1, p2 } = fresh(300, 620);
    p1.energy = 180;
    p1.hp = 700;
    const hp = p2.hp;
    assert.ok(g.attack(p1, 5), 'the super comes out');
    for (let i = 0; i < Math.round(1.5 / STEP) && !g.effects.some(e => e.type === 'yomogi-banchou'); i++) g.step(STEP);
    assert.ok(g.effects.some(e => e.type === 'yomogi-banchou') && g.effects.some(e => e.type === 'yomogi-cord'), 'her shadow stands up, tied to her heart');
    assert.ok(p1.gauge > 99, 'her heart is full and does not burst');
    for (let i = 0; i < Math.round(5 / STEP) && p1.attack; i++) g.step(STEP);
    const panels = g.effects.filter(e => e.type === 'yomogi-panel');
    assert.ok(hp - p2.hp > 100, 'five punches and the slap: ' + (hp - p2.hp));
    assert.equal(p1.attack, null, 'the super is over');
    assert.ok(p1.gauge < 10, 'the oxygen can: her heart drops to nothing: ' + p1.gauge.toFixed(1));
    assert.ok(p1.hp >= 718, 'and she heals: ' + p1.hp);
    assert.ok(panels.length <= 6, 'no more than six panels');
    run(g, 1.2);
    assert.ok(!g.effects.some(e => e.type === 'yomogi-banchou' || e.type === 'yomogi-cord' || e.type === 'yomogi-focus'), 'the shadow has sunk and the cord let go');
  }
  // L cut short: the shadow and the cord do not hang on screen
  {
    const { g, p1 } = fresh(300, 620);
    p1.energy = 180;
    g.attack(p1, 5);
    run(g, 1.4);
    assert.ok(g.effects.some(e => e.type === 'yomogi-banchou'), 'the shadow is up');
    p1.attack = null;
    run(g, 1.2);
    assert.ok(!g.effects.some(e => e.type === 'yomogi-banchou' || e.type === 'yomogi-cord' || e.type === 'yomogi-focus'), 'cut short, it sinks by itself');
  }
  {
    const v = ROSTER[at('yomogi')].view;
    assert.ok(v.kind === 'sprite' && v.height === YOMOGI_BODY.height && (v.lift ?? 0) === YOMOGI_BODY.lift, 'the shadow is drawn at her own sprite size');
  }
  // Online: a lockstep resync rebuilds f.attack as a new object mid-move. U, O and L keep their state on the Attack
  // and the synced effects, so each one still finishes (L used to clamp its clock forever).
  for (const [key, wait] of [[2, .3], [4, .2], [5, 1.3]] as const) {
    const { g, p1 } = fresh(300, key === 4 ? 900 : 560);
    p1.energy = 180;
    g.attack(p1, key);
    run(g, wait);
    const a = p1.attack!;
    p1.attack = { ...a, hit: new Set(a.hit) };
    for (let i = 0; i < Math.round(5 / STEP) && p1.attack; i++) g.step(STEP);
    assert.equal(p1.attack, null, 'move ' + key + ' finishes after a resync');
  }
  // U: one afterimage per 1/10 s bucket while she slips through, not one per 1/120 s step
  {
    const { g, p1 } = fresh(300, 440);
    g.attack(p1, 2);
    let ghosts = 0;
    const seen = new Set<object>();
    for (let i = 0; i < Math.round(.4 / STEP); i++) { g.step(STEP); for (const e of g.effects) if (e.type === 'ghost' && e.fighter === p1.id && !seen.has(e)) { seen.add(e); ghosts++; } }
    assert.ok(ghosts >= 1 && ghosts <= 3, 'a few afterimages on the slip: ' + ghosts);
  }
  // CPU: two of her play clean for a while
  for (const seed of [3, 5]) {
    const m = new FightGame([ROSTER[yo], ROSTER[yo]], { mode: 'cpu', difficulty: 2, stage: STAGES[0], audio: silent, random: rng(seed), controllers: [null, null] });
    for (let i = 0; i < Math.round(30 / STEP); i++) { m.step(STEP); for (const f of m.fighters) f.energy = Math.max(f.energy, 60); }
  }
}

// fx sweep: every 矢仓蓬咲 effect over its whole life, and the heart at every tier, on a canvas that throws on a
// negative radius like a real one.
{
  const bad = (what: string, v: number) => { if (!(v >= 0)) throw Error(`FAIL: ${what} got a negative radius ${v}`); };
  const grad = { addColorStop() {} };
  const ctx = new Proxy({ globalAlpha: 1, fillStyle: '#fff', strokeStyle: '#fff', lineWidth: 1, globalCompositeOperation: 'source-over' } as Record<string, unknown>, {
    get(o, key: string) {
      if (key in o) return o[key];
      if (key === 'arc') return (_x: number, _y: number, r: number) => bad('arc', r);
      if (key === 'ellipse') return (_x: number, _y: number, rx: number, ry: number) => { bad('ellipse', rx); bad('ellipse', ry); };
      if (key === 'roundRect') return (_x: number, _y: number, w: number, h: number, r: number) => { bad('roundRect', w); bad('roundRect', h); bad('roundRect', r); };
      if (key === 'createRadialGradient') return (_x0: number, _y0: number, r0: number, _x1: number, _y1: number, r1: number) => { bad('gradient', r0); bad('gradient', r1); return grad; };
      if (key === 'createLinearGradient') return () => grad;
      if (key === 'measureText') return () => ({ width: 60 });
      return () => {};
    },
    set(o, key: string, v) { o[key] = v; return true; },
  }) as unknown as CanvasRenderingContext2D;
  const types: [string, number, Partial<{ n: number; radius: number; hit: boolean; heavy: boolean; t0: number; age: number; vx: number; tx: number; ty: number; until: number }>][] = [
    ['yomogi-thump', .55, { n: 1 }], ['yomogi-thump', .55, { n: 3 }], ['yomogi-sweat', .5, { n: 3 }],
    ['yomogi-burst', .8, { radius: 150, hit: true }], ['yomogi-shy', .5, {}], ['yomogi-shriek', .5, { radius: 126, n: 0 }], ['yomogi-shriek', .5, { radius: 164, n: 3 }],
    ['yomogi-hide', .45, {}], ['yomogi-reflex', .4, { hit: true }], ['yomogi-reflex', .4, { heavy: true }],
    ['yomogi-palm', .32, { hit: true, n: 1 }], ['yomogi-palm', .32, { heavy: true, hit: true }], ['yomogi-tone', .2, { n: 1 }], ['yomogi-handprint', 3, { heavy: true }],
    ['yomogi-radar', 1.1, { radius: 150 }], ['yomogi-rise', .65, {}], ['yomogi-scare', .55, {}],
    ['yomogi-banchou', 6, { n: 2, t0: .1, age: .3, vx: 900, until: -1 }], ['yomogi-banchou', 6, { heavy: true, t0: 1, age: 1.05, tx: -120, until: -1 }], ['yomogi-banchou', 6, { age: 2, until: 1.4 }],
    ['yomogi-cord', 6, { tx: 200, ty: 10, t0: .5, age: .55, until: -1 }], ['yomogi-cord', 6, { tx: 0, ty: 0 }], ['yomogi-cord', 6, { tx: 200, ty: 10, age: 2, until: 1.9 }],
    ['yomogi-focus', 6, { tx: 600, ty: 340, age: 1, until: -1 }], ['yomogi-focus', 6, { age: 2, until: 1.8 }], ['yomogi-bighand', .7, { hit: true }], ['yomogi-impact', .3, { n: 0 }], ['yomogi-impact', .3, { n: 4 }], ['yomogi-dizzy', .7, { n: 1 }],
    ['yomogi-panel', .5, { n: 0 }], ['yomogi-panel', .5, { n: 4 }], ['yomogi-panel', .8, { n: 5, heavy: true, hit: true }], ['yomogi-oxygen', .9, {}],
  ];
  for (const [type, life, extra] of types) {
    for (let i = 0; i <= 40; i++) {
      const e = { type, x: 400, y: FLOOR, color: '#448888', life: life * (1 - i / 40), max: life, dir: i % 2 ? 1 : -1, ...extra };
      assert.ok(drawYomogiFx(ctx, e, i % 2 === 1), type + ' is drawn by yomogiFx');
    }
  }
  for (const v of [0, 30, 60, 90, 100]) {
    for (let i = 0; i < 24; i++) {
      const f = { x: 400, y: FLOOR, facing: i % 2 ? 1 : -1, hp: 1, gauge: v, heartPhase: i / 24, heartBeats: i, data: ROSTER[at('yomogi')] } as unknown as Parameters<typeof drawHeartFront>[1];
      drawHeartBack(ctx, f, i * .05, i % 2 === 1);
      drawHeartFront(ctx, f, i * .05);
    }
  }
}

// result screen (LIVE REPORT): the deciding K.O. hands over quickly, and the report reads the match from the viewer's seat
{
  const g = newGame(at('test-fast'), at('test-heavy'));
  for (let r = 0; r < 2; r++) {
    if (r) run(g, 2.4 + 2.3);
    g.fighters[1].hp = 0;
    g.step(STEP);
    assert.equal(g.phase, 'roundend', 'a K.O. ends the round');
  }
  assert.equal(g.roundLog.length, 2, 'every decided round is logged');
  run(g, 1.55);
  assert.equal(g.phase, 'finished', 'the deciding round reaches the result in about 1.5s, not the 2.4s between rounds');
  assert.equal(humanTeam(g), 0, 'slot 0 is the human in a CPU match');
  const won = buildReport(g, 0);
  assert.equal(won.win, true);
  assert.deepEqual(won.score, [2, 0], 'winner rounds first');
  assert.equal(won.seal, 1, 'a CPU opponent stamps its difficulty');
  assert.equal(won.winners[0].id, 'test-fast');
  assert.equal(won.losers[0].hp, 0);
  const lost = buildReport(g, 1);
  assert.equal(lost.win, false, 'the other seat reads it as a loss');
  assert.equal(lost.tag, '', 'a loss carries no ribbon');
  assert.equal(lost.rank, 'C', 'a zero-hp shutout loss reaches rank C through buildReport');
  g.wins[1] = 1;
  assert.equal(buildReport(g, 1).rank, 'B', 'winning one round earns B even when the last round ends at zero hp');
  g.wins[1] = 0;
  assert.equal(buildReport(g, 0, true).seal, 'online', 'online matches stamp 联机');
  assert.equal(rankOf(true, 100, [2, 0], 30, 15), 'S');
  assert.equal(rankOf(true, 8, [2, 1], 27, 15), 'A');
  assert.equal(rankOf(false, 0, [0, 2], 5, 0), 'C');
  assert.equal(rankOf(false, 30, [0, 2], 5, 0), 'B', 'a timeout loss with hp left tops out at B');

  // online: the guest's copy survives the wire and is checked field by field; anything off drops to the text screen
  const wired = sanitizeReport(dec(JSON.parse(JSON.stringify(enc(buildReport(g, 1, true), undefined)))));
  assert.ok(wired && wired.win === false && wired.winners[0].id === 'test-fast', 'a real report survives enc/dec and sanitizing');
  assert.equal(sanitizeReport({ ...lost, seal: 99 }), null, 'unknown seal is rejected');
  assert.equal(sanitizeReport({ ...lost, rank: '<img>' }), null, 'rank is a closed set');
  assert.equal(sanitizeReport({ ...lost, winners: [{ id: 'nobody', hp: 50 }] }), null, 'faces must be on the roster');
  assert.equal(sanitizeReport({ ...lost, stage: 'x'.repeat(200) }), null, 'long text is rejected');
  assert.equal(sanitizeReport('junk'), null);
  assert.equal(sanitizeReport({ ...lost, combo: 1e9 })?.combo, 9999, 'numbers are clamped');
  assert.equal(sanitizeReport({ ...lost, musou: { kills: 100, bosses: 2 } })?.musou, undefined, 'a peer report cannot add local Musou data');

  // a sliver of life reads as 1%, not 0%
  const sliver = newGame(at('test-fast'), at('test-heavy'));
  sliver.fighters[0].hp = sliver.fighters[0].data.hp * .003;
  sliver.fighters[1].hp = 0;
  sliver.winnerTeam = 0;
  assert.equal(buildReport(sliver, 0).winHp, 1, 'a living winner never shows 0%');

  // 2v2: both faces on each side, the ally CPU does not turn it into a versus, a spectated match stamps 观战
  const team = new FightGame([ROSTER[at('test-fast')], ROSTER[at('test-heavy')], ROSTER[at('test-fast')], ROSTER[at('test-heavy')]],
    { mode: 'team', difficulty: 2, stage: STAGES[0], audio: silent, random: rng(7) });
  team.winnerTeam = 0;
  const tr = buildReport(team, humanTeam(team));
  assert.equal(tr.winners.length, 2, 'both teammates are on the poster');
  assert.equal(tr.seal, 2, 'a CPU ally still means a CPU match');
  for (const f of team.fighters) f.controller = null;
  assert.equal(buildReport(team, humanTeam(team)).seal, 'watch', 'nobody at the keys is a spectated match');
  assert.equal(buildReport(team, humanTeam(team)).win, null, 'a spectated match has no 你赢了');
}

// Finishers follow lethal hits, not roster order, and survive lockstep resyncs.
for (const order of [[2, 3], [3, 2]]) {
  const chars = ['test-fast', 'test-heavy', 'test-fast', 'test-heavy'].map(id => ROSTER[at(id)]);
  const g = new FightGame(chars, { mode: 'team', difficulty: 1, stage: STAGES[0], audio: silent, controllers: [0, 0, 1, 1] });
  run(g, 2.3);
  const attacker = g.fighters[0];
  for (const [i, slot] of order.entries()) {
    const victim = g.fighters[slot];
    victim.hp = 1;
    hit(g, attacker, victim, { ...attacker.data.skills[0], damage: 100, name: 'KO ' + i }, { hit: new Set() });
  }
  const copy = new FightGame(chars, { mode: 'team', difficulty: 1, stage: STAGES[0], audio: silent });
  loadGame(copy, new Rng(1), dumpGame(g, new Rng(7)));
  copy.hitstop = 0;
  copy.step(STEP);
  assert.equal(copy.roundLog[0]?.fin, 'KO 1', 'the final KO wins attribution in either slot order, including after resync');
  g.resetRound();
  assert.deepEqual(g.roundFin, ['', ''], 'a new round clears finisher attribution');
  run(g, 2.3);
  hit(g, g.fighters[0], g.fighters[order[0]], { ...attacker.data.skills[0], damage: 9999, name: 'early KO' }, { hit: new Set() });
  g.fighters[order[1]].hp = 0;
  g.hitstop = 0;
  g.step(STEP);
  assert.equal(g.roundLog[0]?.fin, '', 'an unattributed final death never borrows an earlier teammates finisher');
}

// Both reflection paths contribute actual hp lost; surviving a lethal hit is not a KO.
{
  const g = newGame();
  const defender = dummy(g), attacker = g.fighters[0];
  defender.thorns = .5;
  addMod(defender, 'reflect', 5, { v: .5 });
  attacker.hp = 10;
  hit(g, attacker, defender, attacker.data.skills[0], { hit: new Set() });
  assert.equal(g.dealt[defender.team], 10, 'combined thorns and reflection count only the attackers remaining hp');
  assert.equal(g.roundFin[attacker.team], '', 'reflection does not claim the attackers own move as its finisher');
  const saved = newGame();
  const victim = dummy(saved), source = saved.fighters[0];
  victim.hp = 10;
  victim.deathSave = 1;
  hit(saved, source, victim, source.data.skills[0], { hit: new Set() });
  assert.equal(victim.hp, 1, 'death save still leaves one hp');
  assert.equal(saved.dealt[source.team], 9, 'damage statistics exclude the hp retained by death save');
  assert.equal(saved.roundFin[victim.team], '', 'death save does not record a premature finisher');
}

// Stamp book: highest difficulty at which each opponent was defeated; v1 recorded the player instead.
{
  const store = new Map<string, string>();
  const g = globalThis as unknown as { localStorage?: unknown };
  const saved = g.localStorage;
  g.localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); } };
  const legacy = JSON.stringify({ uika: { d: 2, rank: 'S' } });
  store.set('mf.stamps.v1', legacy);
  assert.equal(stampOf('uika'), -1, 'legacy player-character clears cannot prove which opponent was defeated');
  assert.equal(stampOf('viola'), -1, 'no stamp yet');
  assert.equal(recordClear('viola', 1, 'A'), true, 'first 标准 clear is a first');
  assert.equal(recordClear('viola', 0, 'S'), false, 'a lower tier never replaces or celebrates');
  assert.equal(recordClear('viola', 1, 'S'), false, 'same tier again is not a first');
  assert.equal(readStamps().viola.rank, 'S', 'but a better rank at the same tier is kept');
  assert.equal(recordClear('viola', 2, 'B'), true, 'a higher tier is a new first');
  assert.equal(stampOf('viola'), 2);
  // Another tab saves after this page cached its book. The next write must preserve its gains.
  store.set('mf.stamps.v2', JSON.stringify({ viola: { d: 2, rank: 'S' }, tomori: { d: 2, rank: 'S' }, mizuho: { d: 2 } }));
  assert.equal(stampOf('mizuho'), -1, 'old hidden-character stamps do not count');
  assert.equal(recordClear('mizuho', 2, 'S'), false, 'hidden characters cannot receive stamps');
  assert.equal(recordClear('mutsumi', 1, 'A'), true);
  const persisted = JSON.parse(store.get('mf.stamps.v2')!);
  assert.equal(persisted.tomori.d, 2, 'a stale page cannot erase another tabs character');
  assert.equal(persisted.mizuho.d, 2, 'ordinary saves preserve historical stamps excluded from the public book');
  assert.equal(persisted.viola.rank, 'S', 'a stale page preserves another tabs improved rank');
  assert.equal(recordClear('viola', 1, 'S'), false, 'another tabs higher tier cannot be downgraded');
  store.set('mf.stamps.v2', JSON.stringify({ ...persisted, uika: { d: 0, rank: 'A' } }));
  assert.equal(stampOf('uika'), 0, 'reads also refresh when another tab changes storage');

  store.delete('mf.stamps.v2');
  const match = (ids: string[], options: Partial<GameOptions> = {}) => new FightGame(ids.map(id => ROSTER[at(id)]), {
    mode: ids.length === 4 ? 'team' : 'cpu', difficulty: 1, roundsToWin: 1, stage: STAGES[0], audio: silent, random: rng(7), ...options,
  });
  const finish = (m: FightGame, winner = 0) => {
    m.phase = 'fight';
    for (const f of m.fighters) if (f.team !== winner) f.hp = 0;
    m.step(STEP);
    run(m, 1.55);
    assert.equal(m.phase, 'finished', 'the award fixture completes a real match');
  };
  // Use the engine's actual onEnd entry: the production award function must see a finished match.
  let first = false;
  const solo = match(['uika', 'tomori'], { onEnd: () => { first = recordMatchClear(solo, buildReport(solo, humanTeam(solo))); } });
  finish(solo);
  assert.equal(first, true, 'a first opponent clear is awarded from onEnd');
  assert.equal(stampOf('tomori'), 1, 'playing Uika and beating Tomori stamps Tomori');
  assert.equal(stampOf('uika'), -1, 'winning does not stamp the players selected character');
  assert.equal(store.get('mf.stamps.v1'), legacy, 'old records remain intact in their original storage');
  const repeat = match(['umiri', 'tomori']);
  finish(repeat);
  const repeated = buildReport(repeat, humanTeam(repeat));
  assert.equal(recordMatchClear(repeat, repeated), false, 'switching the players character does not create another first clear');
  assert.ok(!repeated.tag.startsWith('首次'), 'a repeated opponent clear has no first-clear ribbon');
  for (const [difficulty, expectedFirst] of [[2, true], [0, false]] as const) {
    const again = match(['umiri', 'tomori'], { difficulty });
    finish(again);
    const report = buildReport(again, humanTeam(again));
    assert.equal(recordMatchClear(again, report), expectedFirst, 'only a higher difficulty renews an opponent stamp');
    assert.equal(stampOf('tomori'), 2, 'lower difficulty cannot replace an opponents gold stamp');
    if (expectedFirst) assert.equal(report.tag, '首次 · 大师');
  }

  const team = match(['uika', 'mutsumi', 'umiri', 'anon']);
  finish(team);
  for (const [id, flag] of [['soyo', 'minion'], ['taki', 'echo']] as const) {
    team.fighters.push({ ...team.fighters[2], id: team.fighters.length, data: ROSTER[at(id)], [flag]: true });
  }
  assert.equal(recordMatchClear(team, buildReport(team, humanTeam(team))), true);
  assert.equal(stampOf('umiri'), 1, '2v2 stamps the first CPU opponent');
  assert.equal(stampOf('anon'), 1, '2v2 stamps the second CPU opponent');
  assert.equal(stampOf('mutsumi'), -1, 'an allied CPU never receives an opponent stamp');
  assert.equal(stampOf('uika'), -1, 'the winning player still receives no stamp for their own character');
  assert.equal(stampOf('soyo'), -1, 'a summoned enemy never earns an extra roster stamp');
  assert.equal(stampOf('taki'), -1, 'an enemy echo never earns an extra roster stamp');
  const right = match(['soyo', 'taki', 'uika', 'mutsumi'], { controllers: [null, null, 0, 1] });
  finish(right, 1);
  assert.equal(recordMatchClear(right, buildReport(right, humanTeam(right))), true, 'two humans on the right team can earn opponent stamps');
  assert.equal(stampOf('soyo'), 1, 'the losing left-team opponent is stamped');
  assert.equal(stampOf('taki'), 1, 'both left-team opponents are stamped');
  assert.equal(stampOf('mutsumi'), -1, 'the human teammate is not stamped');
  const twins = match(['uika', 'mutsumi', 'rana', 'rana']);
  finish(twins);
  assert.equal(recordMatchClear(twins, buildReport(twins, humanTeam(twins))), true);
  assert.equal(stampOf('rana'), 1, 'duplicate CPU characters share one stamp');
  assert.equal(recordMatchClear(twins, buildReport(twins, humanTeam(twins))), false, 'duplicate CPU characters cannot create another first');
  const mirror = match(['rana', 'rana']);
  finish(mirror);
  assert.equal(recordMatchClear(mirror, buildReport(mirror, humanTeam(mirror))), false, 'a mirror match still uses the defeated characters existing stamp');
  const hidden = match(['uika', 'mizuho']);
  finish(hidden);
  const hiddenReport = buildReport(hidden, humanTeam(hidden));
  assert.equal(recordMatchClear(hidden, hiddenReport), false, 'beating a hidden character awards no stamp');
  assert.ok(!hiddenReport.tag.startsWith('首次'), 'a hidden opponent alone cannot award a first-clear ribbon');
  const mixed = match(['uika', 'mutsumi', 'mizuho', 'viola']);
  finish(mixed);
  assert.equal(recordMatchClear(mixed, buildReport(mixed, humanTeam(mixed))), true, 'a public opponent in a mixed team still earns a stamp');
  assert.equal(stampOf('viola'), 1);
  assert.equal(stampOf('mizuho'), -1);

  const unfinished = match(['uika', 'hina']);
  unfinished.winnerTeam = 0;
  assert.equal(recordMatchClear(unfinished, buildReport(unfinished, 0)), false, 'an unfinished round cannot award a stamp');
  const lost = match(['uika', 'hina']);
  finish(lost, 1);
  assert.equal(recordMatchClear(lost, buildReport(lost, humanTeam(lost))), false, 'losing the match awards nothing');
  for (const options of [
    { mode: 'training' }, { mode: 'challenge' }, { controllers: [null, null] }, { controllers: [0, 1] },
    { netRole: 'host' }, { netRole: 'guest' }, { netRole: 'lock' },
  ] satisfies Partial<GameOptions>[]) {
    const excluded = match(['uika', 'hina'], options);
    excluded.phase = 'finished';
    excluded.winnerTeam = 0;
    assert.equal(recordMatchClear(excluded, buildReport(excluded, 0)), false, 'training, challenge, spectating, PvP and online do not award CPU stamps');
  }
  assert.equal(stampOf('hina'), -1, 'all excluded match paths leave the unearned opponent unstamped');
  const host = { innerHTML: '', querySelectorAll: () => [] } as unknown as HTMLElement;
  for (const layout of ['flat', 'band'] as const) {
    renderStampBook(host, layout);
    const cells = [...host.innerHTML.matchAll(/<figure\b[^>]*>[\s\S]*?<\/figure>/g)].map(m => m[0]);
    const cell = (id: string) => cells.find(html => html.includes(`data-id="${id}"`)) ?? '';
    assert.equal(cells.length, PUBLIC_ROSTER.length, 'only public characters count toward book completion');
    assert.equal(cell('mizuho'), '', 'the hidden character has no stamp-book slot');
    assert.ok(cell('tomori').includes('大师'), 'both stamp-book layouts show the defeated opponents highest difficulty');
    assert.ok(cell('uika').includes('is-empty'), 'both layouts keep the players unearned character empty');
  }
  g.localStorage = { getItem: () => { throw Error('blocked'); }, setItem: () => { throw Error('blocked'); } };
  assert.equal(recordClear('viola', 2, 'S'), true, 'private mode does not break the result screen');
  assert.equal(stampOf('viola'), 2, 'blocked storage still keeps the stamp for this session');
  g.localStorage = saved;
  assert.ok(miniSeal(2).split('★').length - 1 === 3, 'a 大师 stamp carries three stars');
}

// First-shop gift stays Sakiko and Anon. Adding another finale to the catalog must not widen this list.
{
  assert.deepEqual(giftOptions().map(i => i.id), ['finale:sakiko', 'finale:anon'], 'the first gift only offers Sakiko and Anon');
}

// Character skin system: view/asset overrides, nested idle paths, viewKey mirror isolation, avatar/portrait fallbacks, and catalog integrity.
{
  const anonBase = ROSTER_BY_ID.get('anon')!;
  const soyoBase = ROSTER_BY_ID.get('soyo')!;
  const misakiBase = ROSTER_BY_ID.get('misaki')!;
  const fakeAnon: CharSkin = {
    id: 'anon-xmas-test', char: 'anon', name: '圣诞测试', price: 300,
    view: { common: '/sprites/anon/xmas/common.png', special: '/sprites/anon/xmas/special.png', extras: ['/sprites/anon/xmas/bell.png'] },
    avatar: '/avatars/anon-xmas-test.png',
    portrait: 'anon-xmas-test',
  };
  const fakeSoyo: CharSkin = {
    id: 'soyo-xmas-test', char: 'soyo', name: '圣诞素世测试', price: 300,
    view: { common: '/sprites/soyo/xmas/common.png', special: '/sprites/soyo/xmas/special.png', frenzy: '/sprites/soyo/xmas/frenzy.png', lift: 5 },
  };
  const fakeMisaki: CharSkin = {
    id: 'misaki-xmas-test', char: 'misaki', name: '圣诞美咲测试', price: 300,
    view: { common: '/sprites/misaki/xmas/common.png', alt: { common: '/sprites/misaki/xmas/michelle.png', special: '/sprites/misaki/xmas/michelle-special.png' } },
  };
  const reg = new Map<string, CharSkin>([fakeAnon, fakeSoyo, fakeMisaki].map(s => [s.id, s]));

  // Applying a skin overrides sheets while keeping base extras/stats intact; mismatched char is ignored.
  const dressedAnon = applySkin(anonBase, fakeAnon.id, reg);
  assert.equal(dressedAnon.skin, fakeAnon.id, 'dressed character records its skin id');
  assert.equal(applySkin(anonBase, fakeSoyo.id, reg), anonBase, 'a skin belonging to another character is ignored');
  assert.ok(dressedAnon.view.kind === 'sprite' && dressedAnon.view.common === '/sprites/anon/xmas/common.png' && dressedAnon.view.special === '/sprites/anon/xmas/special.png', 'skin overrides common and special sheets');
  assert.ok(dressedAnon.view.kind === 'sprite' && dressedAnon.view.extras?.includes('/sprites/anon/guitar.png') && dressedAnon.view.extras?.includes('/sprites/anon/xmas/bell.png'), 'skin extras merge with base extras');
  const dressedSoyo = applySkin(soyoBase, fakeSoyo.id, reg);
  assert.ok(dressedSoyo.view.kind === 'sprite' && dressedSoyo.view.frenzy === '/sprites/soyo/xmas/frenzy.png' && dressedSoyo.view.lift === 5, 'frenzy sheet and lift override apply');
  const dressedMisaki = applySkin(misakiBase, fakeMisaki.id, reg);
  assert.equal(dressedMisaki.forms?.alt.common, '/sprites/misaki/xmas/michelle.png', 'alt form sheets override without dropping skills');
  assert.equal(dressedMisaki.forms?.alt.skills.length, misakiBase.forms?.alt.skills.length);

  // Asset preloading, lite plans, and nested idle paths.
  const srcs = assetsFor([dressedAnon, dressedSoyo], STAGES[0]);
  assert.ok(srcs.includes('/sprites/anon/xmas/common.png') && srcs.includes('/sprites/anon/guitar.png') && srcs.includes('/sprites/soyo/xmas/frenzy.png'), 'assetsFor includes skin sheets and base props');
  const lite = liteFight([dressedSoyo], STAGES[0], () => false, true);
  assert.ok(lite.need.includes('/sprites/soyo/xmas/common-lite.webp') && lite.rest.includes('/sprites/soyo/xmas/frenzy-lite.webp'), 'liteFight resolves half-size copies for skin sheets');
  assert.equal(portraitSrc('/sprites/anon/xmas/common.png'), '/sprites/anon/xmas/idle.png', 'nested skin common sheet crops to nested idle.png');
  assert.equal(portraitSrc('/sprites/misaki/xmas/michelle.png'), '/sprites/misaki/xmas/michelle-idle.png', 'nested alt sheet crops to nested -idle.png');

  // Mirror match isolation: same character id with different skins resolve distinct views & report skins.
  const views = new Map<string, { id: string }>([['anon', { id: 'base' }], [viewKey(dressedAnon), { id: 'xmas' }]]);
  assert.ok(viewOf(views, dressedAnon) !== viewOf(views, anonBase), 'mirror match distinguishes skinned and base views');
  assert.equal(viewOf(views, applySkinDef(anonBase, { ...fakeAnon, id: 'missing-view' })), views.get('anon'), 'missing skin view safely falls back to base view');
  const mirrorGame = new FightGame([dressedAnon, anonBase], { mode: 'cpu', difficulty: 1, controllers: [0, null], stage: STAGES[0], audio: { play() {} } });
  const rep = buildReport(mirrorGame, 0);
  assert.equal([...rep.winners, ...rep.losers].find(f => f.skin === fakeAnon.id)?.skin, fakeAnon.id, 'match report keeps skin id on the dressed fighter');

  // Avatar/portrait resolution & validation.
  assert.equal(avatarPath(dressedAnon, undefined, reg), '/avatars/anon-xmas-test.png');
  assert.deepEqual(avatarFallbackChain(dressedAnon, undefined, reg), ['/avatars/anon-xmas-test.png', '/avatars/anon.png', '/avatars/placeholder.png']);
  assert.deepEqual(avatarFallbackChain(dressedSoyo, undefined, reg), ['/avatars/soyo.png', '/avatars/placeholder.png'], 'skin without custom avatar uses base avatar directly');
  assert.equal(portraitKey(dressedAnon, undefined, reg), 'anon-xmas-test');
  assert.equal(portraitKey(dressedSoyo, undefined, reg), 'soyo');
  assert.equal(validSkinFor('anon', fakeAnon.id, reg), fakeAnon.id);
  assert.equal(validSkinFor('soyo', fakeAnon.id, reg), '', 'cross-character skin is rejected');
  assert.equal(skinIdFromItem(skinItemId(fakeAnon.id), reg), fakeAnon.id);

  // Slot guard: equipping another character's item in skin:soyo does not leak; unwear clears the slot.
  equip('skin:soyo', 'frame:gold');
  assert.equal(current('skin', 'skin:soyo'), undefined, 'mismatched kind or slot is never returned as current skin');
  unwear({ id: 'skin:soyo-xmas-test', kind: 'skin', name: 'x', char: 'soyo' });
  assert.equal(equipped('skin:soyo'), undefined, 'unwear clears the character skin slot');

  // Live catalog guard: every registered skin in CHAR_SKINS must be valid and point to existing public files.
  const fs = process.getBuiltinModule('fs');
  const seenSkinIds = new Set<string>();
  for (const s of CHAR_SKINS) {
    assert.ok(/^[a-z0-9_-]{1,48}$/i.test(s.id), `skin id ${s.id} must match inventory item id format`);
    assert.ok(!seenSkinIds.has(s.id), `duplicate skin id: ${s.id}`);
    seenSkinIds.add(s.id);
    assert.ok(PLAYABLE.some(c => c.id === s.char), `skin ${s.id} references unknown character ${s.char}`);
    assert.ok(s.price != null || !!s.source, `skin ${s.id} must set price or source`);
    const paths = [s.view.common, s.view.special, s.view.frenzy, s.view.king, s.view.world, s.view.box, ...(s.view.extras ?? []), s.view.alt?.common, s.view.alt?.special, s.avatar, s.art].filter((p): p is string => !!p);
    for (const p of paths) {
      assert.ok(fs.statSync('public' + p).size > 0, `skin ${s.id} asset missing: public${p}`);
    }
  }
}

// Save file: a corrupt section is skipped alone, unknown future sections ride along, merging never loses progress.
{
  const store = new Map<string, string>();
  const g = globalThis as unknown as { localStorage?: unknown };
  const prev = g.localStorage;
  g.localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); } };
  assert.equal(planImport('{oops'), 'not-json');
  assert.equal(planImport(JSON.stringify({ game: 'other', sections: {} })), 'not-save');
  store.set('mf.stamps.v2', JSON.stringify({ tomori: { d: 2, rank: 'S' } }));
  const file = JSON.stringify({ game: SAVE_GAME, format: 1, sections: {
    stamps: { v: 1, data: { tomori: { d: 0, rank: 'C' }, viola: { d: 1, rank: 'A' }, 'bad id!': { d: 2 } } },
    wallet: { v: 1, data: 'junk' },
    future: { v: 3, data: { keep: true } },
  } });
  const plan = planImport('\uFEFF' + file);
  if (typeof plan !== 'object') throw Error('a valid save file must plan an import, got ' + plan);
  assert.equal(plan.fresh, false, 'a device with stamps is not fresh');
  assert.equal(plan.broken, 1, 'the junk wallet section is counted as broken');
  assert.equal(plan.used, 2, 'stamps and the unknown section are still imported');
  assert.deepEqual(plan.apply(), [], 'the valid sections are saved');
  const book = JSON.parse(store.get('mf.stamps.v2')!);
  assert.deepEqual(book, { tomori: { d: 2, rank: 'S' }, viola: { d: 1, rank: 'A' } }, 'import keeps the higher local stamp, adds new ones, drops bad ids');
  const out = JSON.parse(exportSave());
  assert.deepEqual(out.sections.future, { v: 3, data: { keep: true } }, 'a section from a newer version survives the next export');
  assert.deepEqual(out.sections.stamps.data, book);
  g.localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (k === 'mf.stamps.v2') throw new Error('storage quota');
      store.set(k, v);
    },
  };
  const partial = planImport(JSON.stringify({ game: SAVE_GAME, sections: {
    stamps: { v: 1, data: { viola: { d: 2 } } },
    future: { v: 4, data: { keep: true } },
  } }));
  if (typeof partial !== 'object') throw Error('a valid save file must plan an import');
  assert.deepEqual(partial.apply(), ['印章'], 'a rejected section is reported while other sections save');
  assert.deepEqual(JSON.parse(store.get('mf.stamps.v2')!), book, 'a failed write leaves local progress intact');
  assert.equal(JSON.parse(exportSave()).sections.future.v, 4, 'unrelated sections still save');
  const back = planImport(JSON.stringify(out));
  assert.ok(typeof back === 'object' && back.broken === 0 && back.used >= 2, 'an exported save imports back cleanly');
  equip('frame', 'frame:gold');
  const gear = planImport(JSON.stringify({ game: SAVE_GAME, format: 1, sections: {
    inventory: { v: 1, data: { owned: ['frame:neon'], equipped: { theme: 'theme:winter' }, flags: [] } },
  } }));
  if (typeof gear !== 'object') throw Error('inventory save must plan');
  gear.apply();
  assert.equal(equipped('frame'), undefined, 'imported equipment replaces the local loadout, including slots the file left empty');
  assert.equal(equipped('theme'), 'theme:winter');
  equip('theme', undefined);
  g.localStorage = prev;
  const w = globalThis as unknown as { addEventListener?: unknown };
  const handlers: ((e: { key: string | null }) => void)[] = [];
  w.addEventListener = (_: string, fn: (e: { key: string | null }) => void) => { handlers.push(fn); };
  let reread = 0;
  onOtherTab('mf.wallet', () => reread++);
  for (const key of ['mf.wallet', 'mf.other', null]) handlers.forEach(h => h({ key }));
  assert.equal(reread, 2, 'another tab writing this key (or clearing storage) makes the cached save reread; other keys do not');
  delete w.addEventListener;
}

// lock: RAS 的 LOCK（朝日六花）。U takes the glasses off into the costume (the king sheet + frenzy.skills): in it U puts
// them back on and I is the louder shout; the form's end starts a 10 s recast. A knockdown just before buys 3 s more.
// I leaves them 沉默 (no U I O L, J still fine). O: she hops back and MASKING rides past into them. L: the scream
// holds the stage, five headbangs and the star go through a guard, and the glasses come back on with the costume off.
{
  const lo = at('lock');
  const data = ROSTER[lo];
  assert.ok(lo === at('masking') + 1, 'LOCK sits right after MASKING in RAS');
  assert.ok(data.view.kind === 'sprite' && !!data.view.king && data.view.extras?.includes('/sprites/masking/special.png'), 'stage sheet and MASKING preload');
  assert.ok(Math.abs(data.skills[5].duration - LOCK_LIVE_END) < 1e-6, 'L lasts exactly its timeline: ' + data.skills[5].duration + ' vs ' + LOCK_LIVE_END);
  const fresh = (p1x = 300, p2x = 420) => {
    const g = newGame(lo, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = p1x; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  const unseal = (g: FightGame, p1: Fighter) => { assert.ok(g.attack(p1, 2), 'U casts'); run(g, .9); };
  // U into the costume; I there is the roar; U again takes it off and starts the recast
  {
    const { g, p1, p2 } = fresh(300, 400);
    const hp = p2.hp;
    unseal(g, p1);
    assert.ok(p1.king && p1.frenzy > 6.5 && p1.frenzy <= 8, 'U puts the costume on for about 8 s: ' + p1.frenzy.toFixed(2));
    assert.ok(hp > p2.hp, 'the ring shoves the one next to her');
    assert.equal(skillsOf(p1)[3].fx, 'lock-roar', 'in costume I is the roar');
    assert.equal(skillsOf(p1)[2].fx, 'lock-reseal', 'in costume U puts the glasses back on');
    assert.ok(g.canAttack(p1, 3), 'U I O L stay open in the costume');
    run(g, .2);
    assert.ok(g.attack(p1, 2), 'the glasses go back on');
    run(g, .6);
    assert.ok(!p1.king && p1.frenzy === 0, 'the costume is off');
    assert.ok(p1.cooldowns[2] > 9, 'and U waits the recast: ' + p1.cooldowns[2].toFixed(2));
  }
  // the costume runs out on its own: the recast starts there too
  {
    const { g, p1 } = fresh(300, 700);
    unseal(g, p1);
    run(g, 8.4);
    assert.ok(!p1.king, 'the costume comes off when the clock runs out');
    assert.ok(p1.cooldowns[2] > 9, 'and the recast starts: ' + p1.cooldowns[2].toFixed(2));
  }
  // 不同意我就不回去: knocked down, she gets up and the costume runs 3 s longer
  {
    const { g, p1 } = fresh(300, 700);
    p1.knocked = .2;
    run(g, .5);
    assert.ok(p1.knocked === 0, 'she is back up');
    unseal(g, p1);
    assert.ok(p1.frenzy > 9.5, 'the comeback costume runs longer: ' + p1.frenzy.toFixed(2));
    assert.ok(!lockComeback(p1), 'unseal consumes the comeback window');
  }
  // The comeback window survives state restoration, and expires on the shared mod clock.
  {
    const { g, p1 } = fresh(300, 700);
    p1.knocked = .2;
    run(g, .5);
    assert.ok(lockComeback(p1), 'getting up opens the comeback window');
    const { g: restored } = fresh(300, 700);
    loadGame(restored, new Rng(1), dumpGame(g, new Rng(1)));
    assert.ok(lockComeback(restored.fighters[0]), 'the comeback window is restored with the fighter');
    unseal(restored, restored.fighters[0]);
    assert.ok(restored.fighters[0].frenzy > 9.5, 'restored comeback still strengthens U');
    run(g, 3.1);
    assert.ok(!lockComeback(p1), 'the comeback window expires after 3 seconds');
    unseal(g, p1);
    assert.ok(p1.frenzy <= 8, 'an expired comeback does not strengthen U');
  }
  // I: the shout leaves them 沉默 — no U, J still fine
  {
    const { g, p1, p2 } = fresh(300, 420);
    const hp = p2.hp;
    g.attack(p1, 3);
    run(g, .9);
    assert.ok(hp > p2.hp, 'I lands: ' + (hp - p2.hp));
    assert.ok(hasStatus(p2, 'silence'), 'I leaves them 沉默');
    assert.ok(p2.mods.some(m => m.kind === 'silence' && m.mark === 'hush'), 'in the neutral hush look');
    assert.ok(!!STATUS_MARKS.hush, 'the hush look is registered');
    p2.stun = 0; p2.knocked = 0;
    assert.ok(!g.canAttack(p2, 2), '沉默 shuts U');
    assert.ok(g.canAttack(p2, 0), 'J still comes out');
    run(g, 2.2);
    assert.ok(!hasStatus(p2, 'silence') && g.canAttack(p2, 2), '沉默 wears off');
  }
  // O: she hops back, MASKING rides past her into them; a jump clears the bike
  {
    const { g, p1, p2 } = fresh(300, 520);
    const hp = p2.hp, x0 = p1.x;
    g.attack(p1, 4);
    let rode = false;
    for (let i = 0; i < 200 && p1.attack; i++) { g.step(STEP); if (g.effects.some(e => e.type === 'lock-rescue-ride')) rode = true; }
    assert.ok(rode, 'MASKING rides in');
    assert.ok(p1.x < x0 - 60, 'LOCK hops back: ' + (x0 - p1.x).toFixed(0));
    assert.ok(hp - p2.hp >= 40, 'the bike hits them: ' + (hp - p2.hp));
    run(g, .3);
    assert.ok(!g.effects.some(e => e.type === 'lock-rescue-ride'), 'MASKING leaves with the move');
  }
  {
    const { g, p1, p2 } = fresh(300, 520);
    const hp = p2.hp;
    g.attack(p1, 4);
    for (let i = 0; i < 200 && p1.attack; i++) { p2.y = FLOOR - 160; p2.vy = 0; g.step(STEP); }
    assert.equal(p2.hp, hp, 'a jump clears the bike');
  }
  // L: through a guard, the star knocks them down; cast in costume, it ends the costume
  {
    const { g, p1, p2 } = fresh(300, 520);
    p1.energy = 200;
    const hp = p2.hp;
    assert.ok(g.attack(p1, 5), 'L casts at 150');
    const beats = new Set<object>();
    for (let i = 0; i < 600 && p1.attack; i++) {
      p2.blocking = true;
      g.step(STEP);
      for (const e of g.effects) if (e.type === 'lock-scream' || e.type === 'lock-bang' || e.type === 'lock-star') beats.add(e);
    }
    assert.equal(beats.size, 7, 'L emits one scream, five headbangs and one star');
    assert.ok(hp - p2.hp > 150, 'the set goes through a guard: ' + (hp - p2.hp));
    assert.ok(p2.knocked > 0 || p2.y < FLOOR, 'the star knocks them down');
    run(g, .5);
    assert.ok(!g.effects.some(e => e.type === 'lock-dim' || e.type === 'lock-galaxy'), 'the lights come back up');
  }
  {
    const { g, p1 } = fresh(300, 520);
    unseal(g, p1);
    p1.energy = 200;
    assert.ok(g.attack(p1, 5), 'L casts in costume');
    assert.ok(p1.attack!.t >= .39, 'in costume the intro is skipped');
    let lt = 0;
    for (let i = 0; i < 600 && p1.attack; i++) { g.step(STEP); lt = p1.attack?.t ?? lt; if (p1.attack && p1.attack.t > LOCK_LIVE_BOW + .05) break; }
    assert.ok(!p1.king, 'the bow takes the costume off');
  }
  {
    const { g, p1 } = fresh(300, 700);
    p1.energy = 200;
    assert.ok(g.attack(p1, 5), 'L starts before the interruption');
    run(g, 1);
    assert.ok(g.effects.some(e => e.type === 'lock-galaxy'), 'the stage lights are running');
    p1.attack = null;
    run(g, .5);
    assert.ok(!g.effects.some(e => e.type === 'lock-dim' || e.type === 'lock-galaxy'), 'an interrupted L leaves no stage lights');
  }
}

// masking: RAS 的鼓手 MASKING。U rides the bike through bodies and skids; I pinches cheeks and leaves them
// blushing (混乱, the 'blush' look); O plays an off-grid fill and a crash; L carries a body on the bike's nose
// to the wall and kicks it from the seat — no guard holds it, a jump clears it.
{
  const ma = at('masking');
  const data = ROSTER[ma];
  assert.ok(ma === at('chuchu') + 1, 'MASKING sits right after CHU² in RAS');
  assert.ok(!data.skills.some(s => s.name.includes('狂犬')), '狂犬 stays out of the move names');
  assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes('/sprites/masking/bike.png') && data.view.extras.includes('/sprites/masking/lock.png'), 'bike and LOCK preload');
  const fresh = (p1x = 300, p2x = 480) => {
    const g = newGame(ma, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = p1x; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  // U: through the body, the skid behind it, the bike gone afterwards
  {
    const { g, p1, p2 } = fresh(300, 480);
    const hp = p2.hp;
    g.attack(p1, 2);
    let rode = false;
    for (let i = 0; i < 240 && p1.attack; i++) { g.step(STEP); if (g.effects.some(e => e.type === 'masking-bike')) rode = true; }
    assert.ok(rode, 'U puts her on the bike');
    assert.ok(p1.x > p2.x, 'U goes through them: ' + p1.x.toFixed(0) + ' vs ' + p2.x.toFixed(0));
    assert.ok(hp - p2.hp > 60, 'clipped on the way and swept by the skid: ' + (hp - p2.hp));
    run(g, .3);
    assert.ok(!g.effects.some(e => e.type === 'masking-bike'), 'the bike leaves with the move');
  }
  {
    const { g, p1, p2 } = fresh(300, 480);
    const hp = p2.hp;
    g.attack(p1, 2);
    for (let i = 0; i < 240 && p1.attack; i++) { p2.y = FLOOR - 160; p2.vy = 0; g.step(STEP); }
    assert.equal(p2.hp, hp, 'U rides under a jump');
  }
  // I: three pinches and the pat; they are left 混乱 in the blush look
  {
    const { g, p1, p2 } = fresh(300, 380);
    const hp = p2.hp;
    g.attack(p1, 3);
    run(g, 1.6);
    assert.ok(hp - p2.hp > 50, 'I pinches and pats: ' + (hp - p2.hp));
    assert.ok(hasStatus(p2, 'confuse'), 'I leaves them 混乱');
    assert.ok(p2.mods.some(m => m.kind === 'confuse' && m.mark === 'blush'), 'worn as a blush');
    assert.ok(!!STATUS_MARKS.blush, 'the blush look is registered');
  }
  // O: six jabs off the grid and the crash; the fills are never evenly spaced
  {
    const { g, p1, p2 } = fresh(300, 390);
    const hp = p2.hp;
    g.attack(p1, 4);
    run(g, 1.6);
    assert.ok(hp - p2.hp > 70, 'O lands the fill and the crash: ' + (hp - p2.hp));
    assert.ok(g.effects.some(e => e.type === 'masking-crash') || p2.knocked > 0 || p2.y < FLOOR, 'the crash goes off');
    for (const fill of FILLS) {
      const gaps = fill.slice(1).map((t, i) => +(t - fill[i]).toFixed(3));
      assert.ok(new Set(gaps).size > 2, 'a fill is syncopated, not a steady beat: ' + gaps);
    }
  }
  // L: through a guard, carried to the wall, kicked from the seat
  {
    const { g, p1, p2 } = fresh(300, 460);
    p1.energy = 200;
    p2.blocking = true;
    const hp = p2.hp;
    assert.ok(g.attack(p1, 5), 'L casts at 180');
    let leapt = false, lock = false;
    for (let i = 0; i < 480 && p1.attack; i++) {
      p2.blocking = true;
      g.step(STEP);
      if (p1.attack?.mode === METEOR.leap) leapt = true;
      if (g.effects.some(e => e.type === 'masking-lock')) lock = true;
    }
    assert.ok(lock, 'LOCK rides on the back seat');
    assert.ok(leapt, 'she leaps off the seat');
    assert.ok(p2.x > X_MAX - 40, 'carried to the wall: ' + p2.x.toFixed(0));
    assert.ok(hp - p2.hp > 180, 'the guard does not hold the bike: ' + (hp - p2.hp));
    assert.equal(p1.y, FLOOR, 'she lands');
    run(g, .3);
    assert.ok(!g.effects.some(e => e.type === 'masking-bike' || e.type === 'masking-lock'), 'bike and LOCK go with the move');
  }
  {
    const { g, p1, p2 } = fresh(300, 460);
    p1.energy = 200;
    const hp = p2.hp;
    g.attack(p1, 5);
    for (let i = 0; i < 480 && p1.attack; i++) { p2.y = FLOOR - 170; p2.vy = 0; g.step(STEP); }
    assert.ok(hp - p2.hp === 0, 'a jump clears the bike and the kick lands on empty floor: ' + (hp - p2.hp));
  }
}

// tae: 花园多惠。U goes down a rabbit hole and comes up under the foe (step off it to dodge, no guard holds it);
// I cuffs them (定身, the 'cuffs' look), longer when caught mid-move; O sends five hopping rabbits along the floor
// (a jump clears them); L opens a warren round them — the rabbits carry them up, 小欧 throws them to the top and
// her rabbit kick knocks them down; a guard holds the rabbits until it breaks, never 小欧 or the kick.
{
  const ta = at('tae');
  const data = ROSTER[ta];
  assert.ok(ta === at('arisa') + 1, '花园多惠 sits with Poppin\'Party, after 有咲');
  assert.ok(data.view.kind === 'sprite' && !data.view.extras?.length, 'every rabbit is drawn in code: no prop pictures');
  assert.ok(!!STATUS_MARKS.cuffs, 'the cuffs look is registered');
  const fresh = (p1x = 300, p2x = 480) => {
    const g = newGame(ta, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = p1x; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  // U: under the floor and up out of a hole on the foe; hidden while under; no guard holds it
  {
    const { g, p1, p2 } = fresh(300, 520);
    const hp = p2.hp;
    p2.blocking = true;
    g.attack(p1, 2);
    let hidden = false, flew = false;
    for (let i = 0; i < 240 && p1.attack; i++) {
      p2.blocking = p2.stun <= 0 && p2.y >= FLOOR;
      g.step(STEP);
      if (violetHidden(p1)) hidden = true;
      if (p2.y < FLOOR - 40) flew = true;
    }
    assert.ok(hidden, 'U hides her underground');
    assert.ok(Math.abs(p1.x - 520) < 40, 'she comes up where they stood: ' + p1.x.toFixed(0));
    assert.ok(hp - p2.hp > 30, 'the pop lands through a guard: ' + (hp - p2.hp));
    assert.ok(flew, 'and throws them into the air');
  }
  {
    const { g, p1, p2 } = fresh(300, 520);
    const hp = p2.hp;
    g.attack(p1, 2);
    for (let i = 0; i < 240 && p1.attack; i++) {
      g.step(STEP);
      if (p1.attack?.mode === BURROW.under) p2.x = 760;
    }
    assert.equal(p2.hp, hp, 'stepping off the ears dodges U');
  }
  // I: cuffed (定身, 'cuffs'); caught mid-move is longer
  {
    const { g, p1, p2 } = fresh(300, 390);
    const hp = p2.hp;
    g.attack(p1, 3);
    let root = 0;
    for (let i = 0; i < 160 && p1.attack; i++) { g.step(STEP); root = Math.max(root, p2.root); }
    assert.ok(hp - p2.hp > 20, 'I lands: ' + (hp - p2.hp));
    assert.ok(root > 1.8 && root <= 2.01, 'a plain catch roots 2 s: ' + root.toFixed(2));
    assert.equal(p2.rootMark, 'cuffs', 'worn as cuffs');
  }
  {
    const { g, p1, p2 } = fresh(300, 390);
    g.attack(p1, 3);
    let root = 0;
    for (let i = 0; i < 160 && p1.attack; i++) {
      // Swinging the other way, so the swing never reaches her: only the timing is tested.
      p2.facing = 1;
      if (!p2.attack && p2.root <= 0) g.attack(p2, 1);
      g.step(STEP);
      root = Math.max(root, p2.root);
    }
    assert.ok(root > 2.8, '现行犯: caught mid-move roots longer: ' + root.toFixed(2));
  }
  // O: five rabbits along the floor; a jump clears them
  {
    const { g, p1, p2 } = fresh(300, 620);
    const hp = p2.hp;
    g.attack(p1, 4);
    let most = 0;
    for (let i = 0; i < 300; i++) { g.step(STEP); most = Math.max(most, g.projectiles.filter(q => q.fx === 'tae-rabbit').length); }
    assert.ok(most >= 3, 'the rabbits hop out one after another: ' + most);
    assert.ok(hp - p2.hp > 40, 'they land: ' + (hp - p2.hp));
  }
  {
    const { g, p1, p2 } = fresh(300, 620);
    const hp = p2.hp;
    g.attack(p1, 4);
    for (let i = 0; i < 300; i++) { p2.y = FLOOR - 170; p2.vy = 0; g.step(STEP); }
    assert.equal(p2.hp, hp, 'a jump clears the rabbits');
  }
  // L: the warren carries them up, 小欧 and the kick; through a guard once it breaks
  {
    const { g, p1, p2 } = fresh(300, 520);
    p1.energy = p1.energyMax;
    const hp = p2.hp;
    assert.ok(g.attack(p1, 5), 'the warren casts at full meter');
    let top = 0, dived = false;
    for (let i = 0; i < 600 && p1.attack; i++) {
      g.step(STEP);
      top = Math.max(top, FLOOR - p2.y);
      if (p1.attack?.mode === WARREN.dive) dived = true;
    }
    assert.ok(dived, 'she goes down a hole of her own');
    assert.ok(top > 180, '小欧 throws them up high: ' + top.toFixed(0));
    assert.ok(hp - p2.hp > 170, 'the warren, 小欧 and the kick: ' + (hp - p2.hp));
    assert.equal(p1.y, FLOOR, 'she lands');
    run(g, .5);
    assert.ok(!g.effects.some(e => e.fighter === p1.id && (e.type === 'tae-warren' || e.type === 'tae-moon' || e.type === 'tae-crown')), 'the warren, the moon and the crown go with the move');
  }
  {
    const { g, p1 } = fresh(300, 520);
    const { g: copy } = fresh(300, 520);
    const rng1 = new Rng(7), rng2 = new Rng(7);
    p1.energy = p1.energyMax;
    assert.ok(g.attack(p1, 5), 'the warren starts before a resync');
    for (let i = 0; i < 400 && p1.attack?.shots !== 3; i++) g.step(STEP);
    assert.equal(p1.attack?.shots, 3, 'the resync arrives on the third rabbit');
    loadGame(copy, rng2, dumpGame(g, rng1));
    for (let i = 0; i < 400 && p1.attack; i++) {
      g.step(STEP); copy.step(STEP);
      assert.equal(hashGame(copy, rng2), hashGame(g, rng1), 'the resumed warren matches at step ' + i);
    }
    assert.ok(!p1.attack && !copy.fighters[0].attack, 'both warrens finish');
  }
  {
    const { g, p1, p2 } = fresh(300, 520);
    p1.energy = p1.energyMax;
    const hp = p2.hp;
    g.attack(p1, 5);
    for (let i = 0; i < 600 && p1.attack; i++) {
      p2.blocking = p2.stun <= 0 && p2.y >= FLOOR && p2.root <= 0;
      g.step(STEP);
    }
    assert.ok(hp - p2.hp > 120, 'a guard holds the rabbits only until it breaks; 小欧 and the kick go through: ' + (hp - p2.hp));
  }
  // Kept effects: the crown leaves her when she goes down the hole; a cut-short L or I leaves nothing behind.
  {
    const { g, p1 } = fresh(300, 520);
    p1.energy = p1.energyMax;
    g.attack(p1, 5);
    let crownWhileUp = false;
    for (let i = 0; i < 600 && p1.attack; i++) {
      g.step(STEP);
      if (p1.attack?.mode === WARREN.rise && g.effects.some(e => e.type === 'tae-crown' && e.fighter === p1.id)) crownWhileUp = true;
    }
    assert.ok(!crownWhileUp, 'the crown is gone by the time she comes up out of her hole');
  }
  {
    const { g, p1 } = fresh(300, 520);
    p1.energy = p1.energyMax;
    g.attack(p1, 5);
    run(g, 1.2);
    assert.ok(g.effects.some(e => e.type === 'tae-warren' && e.fighter === p1.id), 'the warren is open mid-move');
    p1.attack = null;
    run(g, .6);
    assert.ok(!g.effects.some(e => e.fighter === p1.id && e.type.startsWith('tae-')), 'a cut-short L takes its warren, moon and crown with it');
  }
  {
    const { g, p1 } = fresh(300, 700);
    g.attack(p1, 3);
    run(g, .15);
    p1.attack = null;
    run(g, .3);
    assert.ok(!g.effects.some(e => e.type === 'tae-siren'), 'a cut-short I takes its siren with it');
  }
}

// saaya: 山吹沙绫。U steps in and pats three times, then 定身 in the 'sleepy' look (a jump clears it); I leaves a
// dough that rises and pops them up (ground only, one at a time); O breathes fire while the key is held, a tick every
// 0.15 s, and the 4th clean tick in a row 烧焦 in the 'saaya-toast' look; the fire bakes her dough and pops it early;
// L kneads them (the 'knead' squash), rolls them flat, pushes them into the oven and 叮 — harder when already 烧焦.
{
  const sa = at('saaya');
  const data = ROSTER[sa];
  assert.ok(sa === at('tae') + 1, '山吹沙绫 sits with Poppin\'Party, after 多惠');
  assert.ok(data.view.kind === 'sprite' && data.view.height === 181 && data.view.extras?.includes('/sprites/saaya/oven.png'), 'the oven is her one prop picture');
  assert.ok(!!STATUS_MARKS.sleepy && !!STATUS_MARKS['saaya-toast']?.body, 'the sleepy and toasted looks are registered');
  const fresh = (p1x = 300, p2x = 400) => {
    const g = newGame(sa, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = p1x; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  const live = (f: { mods: { kind: string; left: number; mark?: string }[] }, kind: string, mark?: string) =>
    f.mods.some(m => m.kind === kind && m.left > 0 && (mark === undefined || m.mark === mark));
  // 重装样本's armour takes 5% off every hit.
  const near = (dmg: number, base: number) => Math.abs(dmg - base * .95) < .6;
  const burnt = (f: Fighter) => f.mods.some(m => m.kind === 'burn' && m.left > 0 && m.mark === 'saaya-toast');
  // U: the faster, longer dash still completes all three pats after catching at long range.
  for (const dir of [-1, 1] as const) {
    const { g, p1, p2 } = fresh(dir === 1 ? 200 : 700, dir === 1 ? 600 : 300);
    p1.facing = dir; p2.facing = dir === 1 ? -1 : 1;
    const hp = p2.hp;
    g.attack(p1, 2);
    let pats = 0, root = 0;
    for (let i = 0; i < 220 && p1.attack; i++) {
      g.step(STEP);
      pats = Math.max(pats, g.effects.filter(e => e.type === 'saaya-pat').length);
      root = Math.max(root, p2.root);
    }
    assert.equal(pats, 3, 'long-range U completes three pats in either direction');
    assert.ok(near(hp - p2.hp, 24) && root > 1.8, 'a distant catch keeps its damage and sleep');
  }
  {
    const { g, p1, p2 } = fresh(200, 800);
    g.attack(p1, 2);
    run(g, .32);
    assert.ok(p1.x - 200 > 80, 'U now closes quickly after its wind-up');
    run(g, 1.2);
    assert.ok(p1.x - 200 >= 350 && p1.x - 200 <= 375, 'U dashes roughly 360 pixels when it misses');
    assert.equal(p2.hp, p2.data.hp, 'U still cannot grab beyond its full travel and reach');
  }
  // U: three pats, then asleep
  {
    const { g, p1, p2 } = fresh(300, 380);
    const hp = p2.hp;
    g.attack(p1, 2);
    let root = 0, pats = 0;
    for (let i = 0; i < 200 && p1.attack; i++) { g.step(STEP); root = Math.max(root, p2.root); pats = Math.max(pats, g.effects.filter(e => e.type === 'saaya-pat').length); }
    assert.ok(near(hp - p2.hp, 24), 'one 24 on the third pat: ' + (hp - p2.hp).toFixed(1));
    assert.equal(pats, 3, 'three pats');
    assert.ok(root > 1.8 && root <= 2.01, 'asleep 2 s: ' + root.toFixed(2));
    assert.equal(p2.rootMark, 'sleepy', 'worn as sleepy');
  }
  {
    const { g, p1, p2 } = fresh(300, 380);
    const hp = p2.hp;
    g.attack(p1, 2);
    for (let i = 0; i < 200; i++) { p2.y = FLOOR - 170; p2.vy = 0; g.step(STEP); }
    assert.equal(p2.hp, hp, 'a jump clears the pats');
  }
  // I: the dough rises and pops them up; a jump clears it; one at a time
  {
    const { g, p1, p2 } = fresh(300, 450);
    const hp = p2.hp;
    g.attack(p1, 3);
    let popAt = 0, flew = false;
    for (let i = 0; i < 360; i++) {
      g.step(STEP);
      if (!popAt && g.effects.some(e => e.type === 'saaya-pop')) popAt = i * STEP;
      if (p2.y < FLOOR - 40) flew = true;
    }
    assert.ok(popAt > 1.6 && popAt < 1.9, 'it pops after rising: ' + popAt.toFixed(2));
    assert.ok(near(hp - p2.hp, 30), 'the pop: ' + (hp - p2.hp).toFixed(1));
    assert.ok(flew, 'and throws them up');
  }
  {
    const { g, p1, p2 } = fresh(300, 450);
    const hp = p2.hp;
    g.attack(p1, 3);
    run(g, .7);
    p1.cooldowns[3] = 0;
    assert.ok(!g.attack(p1, 3), 'one dough on the field');
    for (let i = 0; i < 240; i++) { p2.y = FLOOR - 120; p2.vy = 0; g.step(STEP); }
    assert.equal(p2.hp, hp, 'a jump clears the dough');
  }
  // O: held, it ticks every 0.15 s and 烧焦 on the 4th; a tap lasts .8 s; a guard keeps the 烧焦 off
  {
    const { g, p1, p2 } = fresh(300, 460);
    const key = CONTROLS[p1.controller!].attacks[4];
    g.attack(p1, 4);
    g.keys.add(key);
    let ticks = 0, burnAt = -1, breathing = 0;
    const hp0 = p2.hp;
    for (let i = 0; i < 300 && p1.attack; i++) {
      const before = p2.hp;
      g.step(STEP);
      if (p2.hp < before && !burnt(p2)) ticks++;
      if (burnAt < 0 && burnt(p2)) burnAt = ticks + 1;
      if (p1.attack?.mode === 1) breathing += STEP;
      if (p1.attack?.mode === 1) assert.equal(p1.vx, 0, 'she stands still while she breathes fire');
    }
    g.keys.delete(key);
    assert.equal(burnAt, 4, 'the 4th tick in a row 烧焦');
    assert.ok(breathing > 1.15 && breathing < 1.4, 'held, the fire lasts its full 1.2 s (plus the hitstops): ' + breathing.toFixed(2));
    assert.ok(hp0 - p2.hp > 40, 'eight ticks of fire (with combo decay) and the first 烧焦 ticks: ' + (hp0 - p2.hp).toFixed(1));
    run(g, 1);
    assert.ok(!g.effects.some(e => e.type === 'saaya-fire'), 'the fire goes with the breath');
  }
  {
    const { g, p1, p2 } = fresh(300, 460);
    const hp = p2.hp;
    g.attack(p1, 4);
    while (!p1.attack?.shots) g.step(STEP);
    const hits = p1.attack!.hit;
    assert.ok(near(hp - p2.hp, 30), 'the first fire pulse hits for 30: ' + (hp - p2.hp).toFixed(1));
    const first = p2.hp;
    while (p1.attack && p1.attack.shots < 2) g.step(STEP);
    assert.equal(p1.attack!.hit, hits, 'fire reuses its per-cast hit set across pulses');
    assert.ok(first - p2.hp > 0 && first - p2.hp < 8, 'later pulses keep their 8 base damage');
    for (let i = 0; i < 300 && p1.attack; i++) g.step(STEP);
    assert.ok(burnt(p2), 'the sustained tap can reach four consecutive hits and burn');
  }
  // Input duration sets a fixed cooldown tier; automatic tap fire never upgrades itself.
  for (const releaseAt of [0, .2, .3, .6, 2]) {
    const { g, p1 } = fresh(300, 1000);
    const key = CONTROLS[p1.controller!].attacks[4];
    if (releaseAt) g.keys.add(key);
    g.attack(p1, 4);
    let clock = 0, fireTime = 0;
    for (let i = 0; i < 300 && p1.attack; i++) {
      if (clock >= releaseAt) g.keys.delete(key);
      if (p1.attack.mode === 1) fireTime += STEP;
      g.step(STEP);
      clock += STEP;
    }
    g.keys.delete(key);
    const held = releaseAt >= .25;
    assert.ok(Math.abs(p1.cooldowns[4] + clock - (held ? 8 : 2)) < .04,
      `release at ${releaseAt}: cooldown is ${held ? 8 : 2} from cast, saw ${p1.cooldowns[4] + clock}`);
    assert.ok(Math.abs(fireTime - (releaseAt === 2 ? 1.2 : .8)) < .03,
      `release at ${releaseAt}: fire lasts at least .8, saw ${fireTime}`);
  }
  {
    const { g, p1, p2 } = fresh(300, 460);
    p1.controller = null;
    g.attack(p1, 4);
    for (let i = 0; i < 300 && p1.attack; i++) { p2.blocking = true; g.step(STEP); }
    assert.ok(!burnt(p2), 'a guard holds the fire and keeps the 烧焦 off');
  }
  // The fire bakes the dough: early, golden, bigger
  {
    const g = new FightGame([data, data, ROSTER[at('test-heavy')], ROSTER[at('test-heavy')]], {
      mode: 'team', difficulty: 1, stage: STAGES[0], audio: silent, random: rng(7), controllers: [0, 1, 1, 1],
    });
    run(g, 2.3);
    const [p1, partner, p2, other] = g.fighters;
    p1.x = 300; partner.x = 310; p2.x = 460; other.x = 900;
    p1.facing = 1; partner.facing = 1; p2.facing = -1;
    g.keys.add(CONTROLS[0].attacks[4]); g.keys.add(CONTROLS[1].attacks[4]);
    g.attack(p1, 4); g.attack(partner, 4);
    run(g, 1);
    const streaks = p2.mods.filter(m => m.kind === 'stoke' && m.left > 0);
    assert.equal(streaks.length, 2, 'two Saayas keep independent fire streaks on the same target');
    assert.ok(streaks.every(m => (m.v ?? 0) >= 4), 'neither caster resets the other caster\'s streak');
    g.keys.clear();
  }
  {
    const { g, p1, p2 } = fresh(300, 455);
    const hp = p2.hp;
    g.attack(p1, 3);
    run(g, .65);
    const dough = g.projectiles.find(q => q.fx === 'saaya-dough');
    assert.ok(dough?.settled, 'the dough is down');
    p1.controller = null;
    g.attack(p1, 4);
    let baked = false, bakedAt = 0;
    for (let i = 0; i < 120 && !bakedAt; i++) {
      g.step(STEP);
      if (dough!.wave === 1) baked = true;
      if (g.effects.some(e => e.type === 'saaya-pop' && e.hit)) bakedAt = .65 + i * STEP;
    }
    assert.ok(baked && bakedAt > 0 && bakedAt < 1.4, 'the fire bakes it and it pops early: ' + bakedAt.toFixed(2));
    assert.ok(hp - p2.hp >= 60 * .95, 'the baked pop doubles its base damage: ' + (hp - p2.hp).toFixed(1));
  }
  for (const ignite of [false, true]) {
    // Beyond both the ordinary pop and the fire cone, but inside the enlarged baked pop.
    const { g, p1, p2 } = fresh(300, 640);
    const hp = p2.hp;
    g.attack(p1, 3);
    run(g, .65);
    if (ignite) g.attack(p1, 4);
    run(g, 1.5);
    assert.ok(ignite ? near(hp - p2.hp, 60) : p2.hp === hp,
      `distant ground target: baked pop alone hits for double damage (${hp - p2.hp})`);
  }
  // L: kneaded flat, into the oven, 叮; already 烧焦 is 25% more; a jump clears the lunge; a cut-short bake lets go
  const bake = (pre?: (p2: Fighter) => void) => {
    const { g, p1, p2 } = fresh(300, 460);
    pre?.(p2);
    p1.energy = 200;
    const hp = p2.hp;
    assert.ok(g.attack(p1, 5), 'L casts at 130');
    let flat = 1, oven = false, down = false;
    for (let i = 0; i < 600 && p1.attack; i++) {
      g.step(STEP);
      flat = Math.min(flat, kneadSquash(p2)?.y ?? 1);
      if (g.effects.some(e => e.type === 'saaya-oven')) oven = true;
      if (p2.knocked > 0) down = true;
    }
    return { g, p1, p2, dmg: hp - p2.hp, flat, oven, down };
  };
  {
    const { p2, dmg, flat, oven, down } = bake();
    assert.ok(flat <= .36, 'rolled flat: ' + flat.toFixed(2));
    assert.ok(oven, 'into the oven');
    assert.ok(down, 'and out knocked down');
    assert.ok(near(dmg, 3 * 12 + 2 * 12 + 100), 'three presses, two roasts and 叮: ' + dmg.toFixed(1));
    assert.ok(!live(p2, 'knead') && live(p2, 'look', 'saaya-toast'), 'out of the oven toasted');
  }
  {
    // Already 烧焦 (a burn that does no damage, so only the bake is counted).
    const { dmg } = bake(p2 => addMod(p2, 'burn', 9, { v: 0, every: .5, acc: .5, mark: 'saaya-toast' }));
    assert.ok(near(dmg, 3 * 15 + 2 * 15 + 125), 'already 烧焦: 25% more: ' + dmg.toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh(300, 460);
    p1.energy = 200;
    const hp = p2.hp;
    g.attack(p1, 5);
    for (let i = 0; i < 600 && p1.attack; i++) { if (i < 90) { p2.y = FLOOR - 170; p2.vy = 0; } g.step(STEP); }
    assert.equal(p2.hp, hp, 'a jump clears the lunge');
  }
  {
    const { g, p1, p2 } = fresh(300, 460);
    p1.energy = 200;
    g.attack(p1, 5);
    run(g, 1.8);
    assert.ok(g.effects.some(e => e.type === 'saaya-oven' && e.fighter === p1.id), 'the oven is in mid-bake');
    assert.ok(kneadSquash(p2), 'and they are flat');
    p1.attack = null;
    run(g, .6);
    assert.ok(!g.effects.some(e => e.fighter === p1.id && (e.type === 'saaya-oven' || e.type === 'saaya-warm' || e.type === 'saaya-sign')), 'a cut-short bake takes its oven, light and sign with it');
    assert.equal(kneadSquash(p2), undefined, 'and lets them spring back');
  }
}

// Saaya effects must remain finite and balanced at both quality levels, including disappearing fire.
{
  let depth = 0;
  const methods = new Map<string, (...args: unknown[]) => unknown>();
  const ctx = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
    get(o, key: string) {
      if (key in o) return o[key];
      if (!methods.has(key)) methods.set(key, (...args: unknown[]) => {
        for (const value of args) if (typeof value === 'number') assert.ok(Number.isFinite(value), `Saaya ${key} stays finite`);
        if (key === 'save') depth++;
        if (key === 'restore') depth--;
        if (key === 'arc') assert.ok(Number(args[2]) >= 0, 'Saaya arc radius');
        if (key === 'ellipse') assert.ok(Number(args[2]) >= 0 && Number(args[3]) >= 0, 'Saaya ellipse radii');
        if (key === 'createLinearGradient' || key === 'createRadialGradient') return { addColorStop() {} };
      });
      return methods.get(key);
    },
  }) as unknown as CanvasRenderingContext2D;
  for (const lite of [false, true]) for (const dir of [-1, 1]) {
    for (const type of ['pat', 'splat', 'pop', 'puff', 'fire', 'pyro', 'smoke', 'warm', 'sign', 'oven', 'flour', 'ding']) {
      for (let i = 0; i <= 24; i++) {
        const e = { type: 'saaya-' + type, x: 450, y: FLOOR, color: '#FFCC11', max: 1, life: 1 - i / 24, age: i / 24, radius: 181, dir, tx: i / 24 - .2, hit: true };
        assert.ok(drawSaayaFx(ctx, e, lite), `Saaya draws ${type}`);
        assert.equal(depth, 0, 'Saaya restores the canvas after every effect');
      }
    }
    const g = newGame(at('saaya'), at('test-heavy')); dummy(g);
    g.attack(g.fighters[0], 3); run(g, .7);
    const p = g.projectiles[0];
    assert.ok(!!p && drawSaayaShot(ctx, p, lite), 'Saaya draws her dough');
    assert.equal(depth, 0, 'Saaya restores the canvas after her dough');
  }
}

// himari: 上原绯玛丽。U lunges, grabs both shoulders and shakes four times, 混乱 in the 'himari-shake' look; I is 一呼零应 —
// nobody answers, everyone in front (in the air too, through a guard) is 禁足 in the 'himari-awkward' look and she is
// stuck a while herself, one 委屈 each time (at most 3); O slides a scale along the floor: 减速 on them, faster her;
// L is 一呼百应 — two shouts a jump clears, four answers, the sunset wave that knocks down, heavier for each 委屈.
{
  const hi = at('himari');
  const data = ROSTER[hi];
  assert.ok(hi === at('moca') + 1, '上原绯玛丽 sits with Afterglow, after 摩卡');
  assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes('/sprites/himari/friends.png'), 'the four friends are one preloaded sheet');
  for (const mark of ['himari-shake', 'himari-awkward', 'himari-calorie']) assert.ok(!!STATUS_MARKS[mark], 'her look is registered: ' + mark);
  const fresh = (p2x = 520) => {
    const g = newGame(hi, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  const live = (f: { mods: { kind: string; left: number; mark?: string }[] }, kind: string, mark?: string) =>
    f.mods.some(m => m.kind === kind && m.left > 0 && (mark == null || m.mark === mark));
  const grief = (f: { mods: { kind: string; left: number; v?: number }[] }) => f.mods.find(m => m.kind === 'grievance' && m.left > 0)?.v ?? 0;
  // U: the shake, then 混乱
  {
    const { g, p1, p2 } = fresh(380);
    const hp = p2.hp;
    g.attack(p1, 2);
    let dizzy = 0;
    for (let i = 0; i < 480; i++) { g.step(STEP); if (live(p2, 'confuse', 'himari-shake')) dizzy += STEP; }
    assert.ok(hp - p2.hp > 20, 'four shakes land: ' + (hp - p2.hp).toFixed(1));
    assert.ok(dizzy > 1.4 && dizzy < 1.7, 'and leave about 1.5 s of 混乱: ' + dizzy.toFixed(2));
  }
  {
    const { g, p1, p2 } = fresh(350);
    g.attack(p1, 2);
    run(g, .24);
    assert.equal(p1.attack?.hold, p2.id, 'the grab latched');
    p2.invuln = .48;
    run(g, .05);
    assert.equal(p1.attack?.hold, -1, 'an invulnerable target is released immediately');
  }
  // I: through a guard, in her look; she is stuck past the silence; one 委屈 a time, at most three
  {
    const { g, p1, p2 } = fresh();
    g.attack(p1, 3);
    let held = 0, look = false, busy = 0;
    for (let i = 0; i < 360; i++) {
      p2.blocking = true;
      g.step(STEP);
      if (p2.root > 0) { held += STEP; if (p2.rootMark === 'himari-awkward') look = true; }
      if (p1.attack) busy += STEP;
    }
    assert.ok(held > 1.5 && held < 1.75, 'the silence holds about 1.6 s through a guard: ' + held.toFixed(2));
    assert.ok(look, 'in her awkward look');
    assert.ok(busy > 1.2 && busy < 1.35, 'and she is stuck about 0.8 s past it herself: ' + busy.toFixed(2));
    assert.equal(grief(p1), 1, 'one 委屈');
    for (let k = 0; k < 4; k++) { p1.cooldowns[3] = 0; g.attack(p1, 3); run(g, 1.4); }
    assert.equal(grief(p1), 3, '委屈 tops out at three');
  }
  {
    const { g, p1, p2 } = fresh();
    p2.y -= 80; p2.vy = -300;
    g.attack(p1, 3);
    let held = 0;
    for (let i = 0; i < 240; i++) { g.step(STEP); if (p2.root > 0) held += STEP; }
    assert.ok(held > 1.5, 'a body in the air is frozen too: ' + held.toFixed(2));
  }
  {
    const { g, p1, p2 } = fresh();
    addMod(p2, 'brace', 2);
    g.attack(p1, 3);
    run(g, .65);
    assert.equal(p2.root, 0, 'armour prevents the root');
    assert.equal(p2.rootMark, '', 'armour also prevents the stone look');
    assert.ok(!g.effects.some(e => e.type === 'himari-reply' || e.type === 'himari-awkward@apply'), 'a resisted shout has no root effects');
    assert.equal(grief(p1), 1, 'a resisted shout still adds 委屈');
  }
  {
    const { g, p1, p2 } = fresh();
    p2.root = 2;
    p2.rootMark = 'cuffs';
    g.attack(p1, 3);
    run(g, .65);
    assert.equal(p2.rootMark, 'cuffs', 'an existing root keeps its own look');
    assert.ok(!g.effects.some(e => e.type === 'himari-reply'), 'an existing root gains no reply bubble');
  }
  // O: 减速 on them, lighter her
  {
    const { g, p1, p2 } = fresh(600);
    g.attack(p1, 4);
    let slow = 0, light = 0;
    for (let i = 0; i < 720; i++) { g.step(STEP); if (live(p2, 'slow', 'himari-calorie')) slow += STEP; if (live(p1, 'speed')) light += STEP; }
    assert.ok(slow > 3.8 && slow < 4.3, 'the calories stay about 4 s: ' + slow.toFixed(2));
    assert.ok(light > 3.8 && light < 4.3, 'and she is light as long: ' + light.toFixed(2));
  }
  // L: through a guard, a knockdown at the end, 委屈 spent and worth more
  {
    const { g, p1 } = fresh();
    assert.equal(p1.energyMax, 180);
    p1.energy = 179;
    assert.equal(g.attack(p1, 5), false, '179 energy cannot cast 一呼百应');
    p1.energy = 180;
    assert.equal(g.attack(p1, 5), true, '180 energy casts 一呼百应');
    assert.equal(p1.energy, 0, '一呼百应 spends the full 180 energy');
  }
  const ult = (stacks: number, jumpAt = -1) => {
    const { g, p1, p2 } = fresh();
    p1.energy = p1.energyMax;
    if (stacks) addMod(p1, 'grievance', 999, { v: stacks });
    const hp = p2.hp;
    g.attack(p1, 5);
    let down = false, early = 0;
    for (let i = 0; i < 480; i++) {
      if (i === 120) early = hp - p2.hp;
      if (i === jumpAt) p2.vy = -720;
      else if (jumpAt < 0) p2.blocking = p2.stun <= 0 && p2.knocked <= 0;
      g.step(STEP);
      if (p2.knocked > 0) down = true;
    }
    return { dmg: hp - p2.hp, down, left: grief(p1), early };
  };
  const plain = ult(0), sore = ult(3), hop = ult(0, 25);
  assert.ok(plain.down && plain.dmg > 110, 'the answers knock down through a guard: ' + plain.dmg.toFixed(1));
  assert.ok(sore.dmg - plain.dmg > 15 && sore.left === 0, 'three 委屈 hit harder and are spent: ' + (sore.dmg - plain.dmg).toFixed(1));
  assert.ok(plain.early > 20 && hop.early === 0, 'an early jump clears her own two shouts: ' + plain.early.toFixed(1) + ' / ' + hop.early.toFixed(1));
}

// tomoe: 宇田川巴。U puts on the hyottoko mask, sneaks (untouchable) behind the foe and punches through a guard; I is the
// 壁咚 — a grab that roots 1.4 s in the 'tomoe-heart' look; O roars them back through a guard and cuts their damage
// (削弱, curse mark 'tomoe-scold') with armour through the bow; L (150 气) carries them on the shrine poles to the
// wall, three rams, and an uppercut that knocks down.
{
  const to = at('tomoe');
  const data = ROSTER[to];
  assert.ok(to === at('himari') + 1, '宇田川巴 sits with Afterglow, after 绯玛丽');
  assert.ok(data.view.kind === 'sprite' && data.view.height === 190 && data.view.extras?.includes('/sprites/tomoe/hyottoko.png') && data.view.extras.includes('/sprites/tomoe/mikoshi.png'), 'the mask and the shrine are preloaded pictures');
  assert.ok(!!STATUS_MARKS['tomoe-heart'], 'her 定身 look is registered');
  const fresh = (p2x = 520) => {
    const g = newGame(to, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  // U: behind them, through a guard, and untouchable on the way
  {
    const { g, p1, p2 } = fresh(560);
    const hp = p2.hp;
    g.attack(p1, 2);
    run(g, .4);
    assert.ok(p1.invuln > 0, 'the sneak cannot be touched');
    for (let i = 0; i < 240; i++) { p2.blocking = true; g.step(STEP); }
    assert.ok(p1.x > p2.x - 5 || p1.facing === -1, 'she comes up behind them: ' + p1.x.toFixed(0) + ' vs ' + p2.x.toFixed(0));
    assert.ok(hp - p2.hp > 20, 'the punch from behind ignores the guard: ' + (hp - p2.hp).toFixed(1));
  }
  // I: the 壁咚 roots about 1.4 s in her look
  {
    const { g, p1, p2 } = fresh(400);
    g.attack(p1, 3);
    let held = 0, look = false;
    for (let i = 0; i < 360; i++) { g.step(STEP); if (p2.root > 0) { held += STEP; if (p2.rootMark === 'tomoe-heart') look = true; } }
    assert.ok(held > 1.25 && held < 1.55, 'the 壁咚 holds about 1.4 s: ' + held.toFixed(2));
    assert.ok(look, 'in her heart look');
  }
  // O: through a guard, 削弱 for about 5 s; a jump clears it
  {
    const { g, p1, p2 } = fresh(450);
    const hp = p2.hp;
    g.attack(p1, 4);
    let cut = 0;
    for (let i = 0; i < 840; i++) { p2.blocking = true; g.step(STEP); if (p2.mods.some(m => m.kind === 'dmgDealt' && m.left > 0 && m.mark === 'tomoe-scold')) cut += STEP; }
    assert.ok(hp - p2.hp > 20, 'the roar goes through a guard: ' + (hp - p2.hp).toFixed(1));
    assert.ok(cut > 4.7 && cut < 5.3, 'the scolding lasts about 5 s: ' + cut.toFixed(2));
  }
  {
    const { g, p1, p2 } = fresh(450);
    const hp = p2.hp;
    g.attack(p1, 4);
    run(g, .1);
    p2.vy = -720;
    run(g, .5);
    assert.equal(hp, p2.hp, 'a jump clears the roar');
  }
  // L: 150 气, carried to the wall, knocked down
  {
    const { g, p1, p2 } = fresh();
    assert.equal(p1.energyMax, 150);
    p1.energy = 149;
    assert.equal(g.attack(p1, 5), false, '149 energy cannot cast 神轿出巡');
    p1.energy = 150;
    const hp = p2.hp;
    assert.equal(g.attack(p1, 5), true, '150 energy casts 神轿出巡');
    let down = false;
    for (let i = 0; i < 480; i++) { g.step(STEP); if (p2.knocked > 0) down = true; }
    assert.ok(down && hp - p2.hp > 90, 'three rams and the uppercut knock down: ' + (hp - p2.hp).toFixed(1));
  }
  // Every picture draws and restores the canvas, and every effect her moves spawn is one of hers.
  {
    let depth = 0;
    const methods = new Map<string, (...args: unknown[]) => unknown>();
    const ctx = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
      get(o, key: string) {
        if (key in o) return o[key];
        if (!methods.has(key)) methods.set(key, (...args: unknown[]) => {
          for (const value of args) if (typeof value === 'number') assert.ok(Number.isFinite(value), `Tomoe ${key} stays finite`);
          if (key === 'save') depth++;
          if (key === 'restore') depth--;
          if (key === 'arc') assert.ok(Number(args[2]) >= 0, 'Tomoe arc radius');
          if (key === 'ellipse') assert.ok(Number(args[2]) >= 0 && Number(args[3]) >= 0, 'Tomoe ellipse radii');
          if (key === 'createLinearGradient' || key === 'createRadialGradient') return { addColorStop() {} };
        });
        return methods.get(key);
      },
    }) as unknown as CanvasRenderingContext2D;
    const seen = new Set<string>();
    for (const slot of [2, 3, 4, 5]) {
      const { g, p1 } = fresh(520);
      p1.energy = 200;
      g.attack(p1, slot);
      for (let i = 0; i < 480; i++) { g.step(STEP); for (const e of g.effects) if (e.type.startsWith('tomoe-') && !e.type.endsWith('@expire')) seen.add(e.type); }
    }
    for (const type of ['mask', 'mask-on', 'pop', 'sneak', 'step', 'mask-fly', 'arc', 'wall', 'manga', 'shine', 'heart@apply', 'crest', 'roar', 'bow', 'night', 'lanterns', 'mikoshi', 'dust', 'ram', 'confetti', 'upper', 'firework']) {
      assert.ok(seen.has('tomoe-' + type), 'her moves spawn tomoe-' + type);
    }
    seen.add('tomoe-scold-aura');
    for (const lite of [false, true]) for (const dir of [-1, 1]) for (const type of seen) {
      for (let i = 0; i <= 24; i++) {
        const e = { type, x: 450, y: FLOOR, color: '#BB0033', max: 1.3, life: 1.3 - i * 1.3 / 24, age: i * .05, radius: 190, dir, n: i % 3, hit: i % 2 === 0, t0: .2 };
        assert.ok(drawTomoeFx(ctx, e, lite), `Tomoe draws ${type}`);
        assert.equal(depth, 0, 'Tomoe restores the canvas after ' + type);
      }
    }
  }
}

// tsugumi: 羽泽鸫。U grabs and 纱夜 / 日菜 squeeze twice (the last roots 1 s); I throws the tray out and back (both
// passes hit); O sends seven light keys along the floor (a launch, a jump clears it); L (100 气) brings her 努力 stars
// down as small meteors and one big one that knocks down, heavier for every star. 努力家: each U / I / O hit lights a
// star (at most 7), a knockdown costs one, L spends them; three U / I / O inside 6 s and she stalls with a fever.
{
  const ts = at('tsugumi');
  const data = ROSTER[ts];
  assert.ok(ts === at('tomoe') + 1, '羽泽鸫 sits with Afterglow, after 巴');
  assert.equal(SHORT_NAMES.tsugumi, '鸫');
  assert.ok(data.view.kind === 'sprite' && ['/sprites/tsugumi/tray.png', '/sprites/sayo/common.png', '/sprites/hina/common.png'].every(x => data.view.kind === 'sprite' && data.view.extras?.includes(x)), 'the tray and both sisters are preloaded');
  const fresh = (p2x = 520) => {
    const g = newGame(ts, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  // U: two squeezes, then a root; one star
  {
    const { g, p1, p2 } = fresh(380);
    const hp = p2.hp;
    g.attack(p1, 2);
    let held = 0, squeezed = false, sisters = 0;
    for (let i = 0; i < 360; i++) {
      g.step(STEP);
      if (p2.root > 0) held += STEP;
      if (p2.mods.some(m => m.kind === 'squeeze' && m.left > 0)) squeezed = true;
      sisters = Math.max(sisters, g.effects.filter(e => e.type === 'tsugumi-sister').length);
    }
    assert.ok(hp - p2.hp > 18, 'both squeezes land: ' + (hp - p2.hp).toFixed(1));
    assert.ok(held > .85 && held < 1.15, 'and root about 1 s: ' + held.toFixed(2));
    assert.ok(squeezed && sisters === 2, 'squeezed between two sisters');
    assert.equal(effortOf(p1), 1, 'one star for the move');
  }
  {
    const { g, p1, p2 } = fresh(380);
    p2.vy = -720;
    const hp = p2.hp;
    g.attack(p1, 2);
    run(g, 1.5);
    assert.equal(hp, p2.hp, 'a jump clears the grab');
  }
  // I: out and back, both passes land
  {
    const { g, p1, p2 } = fresh(560);
    const hp = p2.hp;
    g.attack(p1, 3);
    run(g, 2);
    assert.ok(hp - p2.hp > 24, 'the tray lands going out and coming back: ' + (hp - p2.hp).toFixed(1));
    assert.equal(effortOf(p1), 2, 'a star for each pass');
  }
  // O: the keys launch; a jump clears them
  {
    const { g, p1, p2 } = fresh(560);
    const hp = p2.hp;
    g.attack(p1, 4);
    let up = false, keys = 0;
    for (let i = 0; i < 240; i++) { g.step(STEP); if (p2.y < FLOOR - 20) up = true; keys = Math.max(keys, g.effects.filter(e => e.type === 'tsugumi-key').length); }
    assert.ok(hp - p2.hp > 20 && up, 'the keys throw them up: ' + (hp - p2.hp).toFixed(1));
    assert.ok(keys >= 5, 'the keys go down one after another: ' + keys);
  }
  {
    const { g, p1, p2 } = fresh(560);
    const hp = p2.hp;
    g.attack(p1, 4);
    run(g, .3);
    p2.vy = -720;
    run(g, .6);
    assert.equal(hp, p2.hp, 'a jump clears the keys');
  }
  // 努力家: at most seven; a knockdown costs one
  {
    const { g, p1 } = fresh();
    addMod(p1, 'effort', 999, { v: 9, acc: 0 });
    for (let k = 0; k < 2; k++) { p1.cooldowns[3] = 0; g.attack(p1, 3); run(g, 2); }
    assert.ok(effortOf(p1) <= 7, 'stars stop at seven');
    const before = effortOf(p1);
    p1.knocked = .5;
    g.step(STEP); g.step(STEP);
    assert.equal(effortOf(p1), before - 1, 'a knockdown costs one star');
    assert.ok(g.effects.some(e => e.type === 'tsugumi-sky'), 'her stars hang over the stage');
  }
  // 过劳: three moves inside 6 s, then a short stall once the third is over
  {
    const { g, p1 } = fresh(900);
    let stalled = false, fever = false;
    for (const slot of [3, 4, 3]) { p1.cooldowns[slot] = 0; g.attack(p1, slot); for (let i = 0; i < 150; i++) { g.step(STEP); if (!p1.attack && p1.stun > .3) stalled = true; if (g.effects.some(e => e.type === 'tsugumi-fever')) fever = true; } }
    assert.ok(stalled && fever, 'the third move overworks her');
  }
  {
    const { g, p1 } = fresh(900);
    let stalled = false;
    for (const slot of [3, 4]) { p1.cooldowns[slot] = 0; g.attack(p1, slot); for (let i = 0; i < 150; i++) { g.step(STEP); if (!p1.attack && p1.stun > .3) stalled = true; } }
    assert.ok(!stalled, 'two moves are fine');
  }
  // L: knocks down through a guard; the stars are spent and worth more
  const ult = (stars: number) => {
    const { g, p1, p2 } = fresh();
    p1.energy = p1.energyMax;
    if (stars) addMod(p1, 'effort', 999, { v: stars, acc: 0 });
    const hp = p2.hp;
    assert.equal(g.attack(p1, 5), true, '平凡之星 casts');
    let down = false;
    for (let i = 0; i < 360; i++) { p2.blocking = p2.stun <= 0 && p2.knocked <= 0; g.step(STEP); if (p2.knocked > 0) down = true; }
    return { dmg: hp - p2.hp, down, left: effortOf(p1) };
  };
  const plain = ult(0), full = ult(7);
  assert.ok(plain.down && plain.dmg > 65, 'the meteor knocks down through a guard: ' + plain.dmg.toFixed(1));
  assert.ok(full.dmg - plain.dmg > 15 && full.left === 0, 'seven stars hit harder and are spent: ' + (full.dmg - plain.dmg).toFixed(1));
  {
    const { g, p1, p2 } = fresh();
    p1.energy = p1.energyMax;
    const hp = p2.hp;
    g.attack(p1, 5);
    run(g, 1.05);
    p2.x = 900;
    run(g, 1.6);
    assert.equal(hp, p2.hp, 'walking off the marked spot clears the meteor');
  }
  // Every picture draws and restores the canvas.
  {
    let depth = 0;
    const methods = new Map<string, (...args: unknown[]) => unknown>();
    const ctx = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
      get(o, key: string) {
        if (key in o) return o[key];
        if (!methods.has(key)) methods.set(key, (...args: unknown[]) => {
          for (const value of args) if (typeof value === 'number') assert.ok(Number.isFinite(value), `Tsugumi ${key} stays finite`);
          if (key === 'save') depth++;
          if (key === 'restore') depth--;
          if (key === 'arc') assert.ok(Number(args[2]) >= 0, 'Tsugumi arc radius');
          if (key === 'ellipse') assert.ok(Number(args[2]) >= 0 && Number(args[3]) >= 0, 'Tsugumi ellipse radii');
          if (key === 'createLinearGradient' || key === 'createRadialGradient') return { addColorStop() {} };
        });
        return methods.get(key);
      },
    }) as unknown as CanvasRenderingContext2D;
    const seen = new Set<string>();
    for (const slot of [2, 3, 4, 5]) {
      const { g, p1, p2 } = fresh(slot === 2 ? 380 : 520);
      p1.energy = 200;
      g.attack(p1, slot);
      for (let i = 0; i < 360; i++) {
        g.step(STEP);
        for (const e of g.effects) if (e.type.startsWith('tsugumi-')) seen.add(e.type);
        for (const p of g.projectiles) if (p.fx === 'tsugumi-tray') { assert.ok(drawTsugumiShot(ctx, p, false), 'the tray draws'); assert.equal(depth, 0); }
      }
      p1.knocked = .5; g.step(STEP); g.step(STEP);
      for (const e of g.effects) if (e.type.startsWith('tsugumi-')) seen.add(e.type);
      void p2;
    }
    for (const type of ['sister', 'press', 'earn', 'sky', 'clang', 'slam', 'tear', 'key', 'chord', 'night', 'gather', 'meteor', 'spark', 'impact', 'lose']) {
      assert.ok(seen.has('tsugumi-' + type), 'her moves spawn tsugumi-' + type);
    }
    seen.add('tsugumi-fever');
    for (const lite of [false, true]) for (const dir of [-1, 1]) for (const type of seen) {
      for (let i = 0; i <= 24; i++) {
        const e = { type, x: 450, y: FLOOR, color: '#FFEE88', max: 1.3, life: 1.3 - i * 1.3 / 24, age: i * .05, radius: 181, dir, n: i % 8, hit: i % 2 === 0, t0: .3, tx: 120 };
        assert.ok(drawTsugumiFx(ctx, e, lite), `Tsugumi draws ${type}`);
        assert.equal(depth, 0, 'Tsugumi restores the canvas after ' + type);
      }
    }
  }
}

// nijika: 伊地知虹夏。U throws the triangle ahoge out and back (both passes hit); I slams both sticks down (close in
// knocks down, further out shoves and roots; a jump clears it); O is the rainbow roll (five strokes and a crash that
// launches, under 霸体); L (100 气) counts in four clicks, drops five stars on the beat and a big one that knocks down.
// 进攻姿态: U, I and O all inside 6 s → a short burst of speed.
{
  const nj = at('nijika');
  const data = ROSTER[nj];
  assert.ok(nj === at('bocchi') + 1, '伊地知虹夏 sits with 结束乐队, after 一里');
  assert.equal(SHORT_NAMES.nijika, '虹夏');
  const fresh = (p2x = 520) => {
    const g = newGame(nj, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  // U: out and back
  {
    const { g, p1, p2 } = fresh(560);
    const hp = p2.hp;
    g.attack(p1, 2);
    run(g, 2);
    assert.ok(hp - p2.hp > 24, 'the ahoge lands going out and coming back: ' + (hp - p2.hp).toFixed(1));
  }
  // I: close in knocks down; further out shoves and roots
  {
    const { g, p1, p2 } = fresh(380);
    const hp = p2.hp;
    g.attack(p1, 3);
    let down = false;
    for (let i = 0; i < 120; i++) { g.step(STEP); if (p2.knocked > 0) down = true; }
    assert.ok(down && hp - p2.hp > 40, 'close in the slam knocks down: ' + (hp - p2.hp).toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh(520);
    const hp = p2.hp;
    g.attack(p1, 3);
    let rooted = false;
    for (let i = 0; i < 120; i++) { g.step(STEP); if (p2.root > 0) rooted = true; }
    assert.ok(rooted && p2.knocked <= 0 && hp - p2.hp > 15 && hp - p2.hp < 30, 'further out it roots: ' + (hp - p2.hp).toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh(520);
    const hp = p2.hp;
    g.attack(p1, 3);
    run(g, .12);
    p2.vy = -720;
    run(g, .8);
    assert.equal(hp, p2.hp, 'a jump clears the slam');
  }
  {
    const { g, p1 } = fresh(520);
    p1.stun = .8;
    assert.equal(g.attack(p1, 3), true, '最大音量 breaks out of hitstun');
    assert.equal(p1.attack?.skill.fx, 'nijika-volume');
  }
  // O: five strokes and a launching crash, under 霸体; blocked it chips
  {
    const { g, p1, p2 } = fresh(390);
    const hp = p2.hp;
    g.attack(p1, 4);
    let up = false, beats = 0;
    for (let i = 0; i < 160; i++) {
      g.step(STEP);
      if (p2.y < FLOOR - 20) up = true;
      beats += g.effects.filter(e => e.type === 'nijika-beat' && e.life === e.max).length;
    }
    assert.ok(beats >= 8, 'ten strokes ring: ' + beats);
    assert.ok(hp - p2.hp > 45 && up, 'the roll lands and the crash launches: ' + (hp - p2.hp).toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh(390);
    const hp = p2.hp;
    g.attack(p1, 4);
    for (let i = 0; i < 160; i++) { p2.blocking = true; g.step(STEP); }
    assert.ok(hp - p2.hp < 20, 'a guard takes the roll as chip: ' + (hp - p2.hp).toFixed(1));
  }
  // 进攻姿态: U, I and O inside 6 s
  {
    const { g, p1 } = fresh(900);
    for (const slot of [2, 3]) { p1.cooldowns[slot] = 0; g.attack(p1, slot); run(g, 1.3); }
    assert.ok(!attackStance(p1), 'two moves are not enough');
    p1.cooldowns[4] = 0; g.attack(p1, 4);
    g.step(STEP);
    assert.ok(attackStance(p1) && g.effects.some(e => e.type === 'nijika-attack'), 'the third one lights 进攻姿态');
  }
  // L: the stars land on the beat and the big one knocks down; walking off the marks clears them
  {
    const { g, p1, p2 } = fresh();
    p1.energy = p1.energyMax;
    const hp = p2.hp;
    assert.equal(g.attack(p1, 5), true, '繁星的起拍 casts');
    let down = false, clicks = 0;
    for (let i = 0; i < 360; i++) {
      g.step(STEP);
      if (p2.knocked > 0) down = true;
      clicks += g.effects.filter(e => e.type === 'nijika-click' && e.life === e.max).length;
    }
    assert.ok(down && hp - p2.hp > 105, 'the stars and the big one land: ' + (hp - p2.hp).toFixed(1));
    assert.equal(clicks, 4, 'four clicks of the count-in');
  }
  {
    const { g, p1, p2 } = fresh();
    p1.energy = p1.energyMax;
    const hp = p2.hp;
    g.attack(p1, 5);
    // The attack clock, not the wall clock: hitstop holds it.
    for (let i = 0; i < 600 && (p1.attack?.t ?? 9) < 1.92; i++) g.step(STEP);
    const mid = p2.hp;
    p2.x = 900;
    run(g, 1.2);
    assert.ok(hp - mid > 0 && mid === p2.hp, 'walking off the last mark clears the big star');
  }
  // Every picture draws and restores the canvas.
  {
    let depth = 0;
    const methods = new Map<string, (...args: unknown[]) => unknown>();
    const ctx = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
      get(o, key: string) {
        if (key in o) return o[key];
        if (!methods.has(key)) methods.set(key, (...args: unknown[]) => {
          for (const value of args) if (typeof value === 'number') assert.ok(Number.isFinite(value), `Nijika ${key} stays finite`);
          if (key === 'save') depth++;
          if (key === 'restore') depth--;
          if (key === 'arc') assert.ok(Number(args[2]) >= 0, 'Nijika arc radius');
          if (key === 'ellipse') assert.ok(Number(args[2]) >= 0 && Number(args[3]) >= 0, 'Nijika ellipse radii');
          if (key === 'createLinearGradient' || key === 'createRadialGradient') return { addColorStop() {} };
        });
        return methods.get(key);
      },
    }) as unknown as CanvasRenderingContext2D;
    const view = { draw() {} } as unknown as Parameters<typeof drawNijikaRollBack>[2];
    const seen = new Set<string>();
    let rolled = false;
    for (const slot of [2, 3, 4, 5]) {
      const { g, p1 } = fresh(slot === 4 ? 390 : 520);
      p1.energy = 200;
      g.attack(p1, slot);
      for (let i = 0; i < 360; i++) {
        g.step(STEP);
        for (const e of g.effects) if (e.type.startsWith('nijika-')) seen.add(e.type);
        for (const p of g.projectiles) if (p.fx === 'nijika-ahoge') { assert.ok(drawNijikaShot(ctx, p, false), 'the ahoge draws'); assert.equal(depth, 0); }
        if (p1.attack?.skill.fx === 'nijika-roll') {
          for (const lite of [false, true]) drawNijikaRollBack(ctx, p1, view, FLOOR, 1, lite);
          assert.equal(depth, 0, 'the rainbow halo restores the canvas');
          rolled = true;
        }
      }
    }
    assert.ok(rolled, 'the roll was drawn');
    for (const type of ['chip', 'volume', 'boom', 'cymbals', 'beat', 'crash', 'starry', 'click', 'meteor', 'bigstar', 'ribbon']) {
      assert.ok(seen.has('nijika-' + type), 'her moves spawn nijika-' + type);
    }
    seen.add('nijika-attack');
    for (const lite of [false, true]) for (const dir of [-1, 1]) for (const type of seen) {
      for (let i = 0; i <= 24; i++) {
        const e = { type, x: 450, y: FLOOR, color: '#F9D648', max: 1.3, life: 1.3 - i * 1.3 / 24, age: i * .05, radius: 181, dir, n: i % 6, hit: i % 2 === 0, t0: .3, tx: 120 };
        assert.ok(drawNijikaFx(ctx, e, lite), `Nijika draws ${type}`);
        assert.equal(depth, 0, 'Nijika restores the canvas after ' + type);
      }
    }
  }
}

// kita: 喜多郁代。U lights the aura (it follows her; burns and slows whoever stands in it, a jump clears it); I runs off
// invulnerable, and a second press in the window rushes back and knocks down (pressed early counts; no press, she just
// laughs it off; the CPU comes back when chased); O is the ketchup heart (confuse); L (100 气) is the improvised solo:
// five waves under 霸体 and the aura going off at the end, with 一里 behind her for the last bars.
{
  const kt = at('kita');
  const data = ROSTER[kt];
  assert.ok(kt === at('nijika') + 1, '喜多郁代 sits with 结束乐队, after 虹夏');
  assert.ok(!data.hidden, 'the main band is public');
  assert.equal(SHORT_NAMES.kita, '郁代');
  assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes('/sprites/bocchi/special.png'), '一里 for the 彩蛋 is preloaded');
  const fresh = (p2x = 520) => {
    const g = newGame(kt, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  // U: the light follows her and burns whoever is in it
  {
    const { g, p1, p2 } = fresh(400);
    const hp = p2.hp;
    g.attack(p1, 2);
    let slowed = false;
    for (let i = 0; i < 360; i++) { g.step(STEP); if (p2.mods.some(m => m.kind === 'slow' && m.left > 0 && m.mark === 'kita-sun')) slowed = true; }
    assert.ok(slowed, 'the aura slows them');
    assert.ok(hp - p2.hp >= 24 && hp - p2.hp <= 35, 'four or five burns land: ' + (hp - p2.hp).toFixed(1));
    assert.ok(!p1.mods.some(m => m.kind === 'aura' && m.left > 0), 'the aura runs out');
  }
  {
    const { g, p1, p2 } = fresh(700);
    const hp = p2.hp;
    g.attack(p1, 2);
    run(g, 3);
    assert.equal(hp, p2.hp, 'out of the light nothing burns');
  }
  // I: runs off invulnerable; no press → no hit, the move ends early
  {
    const { g, p1, p2 } = fresh(400);
    const hp = p2.hp;
    g.attack(p1, 3);
    run(g, .25);
    assert.ok(p1.invuln > 0 && p1.x < 300, 'she backs off invulnerable');
    run(g, 1.6);
    assert.ok(p1.x < 150 && p1.x > 60, 'about 210 back: ' + p1.x.toFixed(0));
    assert.equal(hp, p2.hp, 'running off hits nobody');
    assert.equal(p1.attack, null, 'the move is over');
  }
  // I: a second press in the window rushes back and knocks down
  {
    const { g, p1, p2 } = fresh(340);
    const hp = p2.hp;
    g.attack(p1, 3);
    run(g, .45);
    assert.equal(p1.attack?.mode, 2, 'waiting for the second press');
    p1.queue.push({ index: 3, ttl: .2 });
    let down = false;
    for (let i = 0; i < 90; i++) { g.step(STEP); if (p2.knocked > 0) down = true; }
    assert.ok(down && hp - p2.hp > 40, 'pulled back in, she knocks them down: ' + (hp - p2.hp).toFixed(1));
  }
  // I: pressed during the run, she comes back as soon as it ends
  {
    const { g, p1, p2 } = fresh(340);
    const hp = p2.hp;
    g.attack(p1, 3);
    run(g, .2);
    p1.queue.push({ index: 3, ttl: .2 });
    run(g, .25);
    assert.equal(p1.attack?.mode, 3, 'an early press rushes at once');
    run(g, 1);
    assert.ok(hp - p2.hp > 40, 'and it lands');
  }
  // I: backed into the wall behind her, the rush still comes out (only the wall ahead stops it)
  {
    const { g, p1, p2 } = fresh(260);
    p1.x = 120;
    const hp = p2.hp;
    g.attack(p1, 3);
    run(g, .45);
    assert.ok(p1.x <= 60, 'she ran into the wall: ' + p1.x.toFixed(0));
    p1.queue.push({ index: 3, ttl: .2 });
    run(g, .6);
    assert.ok(p1.x > 120 && hp - p2.hp > 40, 'and rushes back out of it: ' + p1.x.toFixed(0) + ' / ' + (hp - p2.hp).toFixed(1));
  }
  // U: a recast replaces the light instead of stacking it; going down puts it out
  {
    const { g, p1 } = fresh(700);
    g.attack(p1, 2);
    run(g, .8);
    p1.cooldowns[2] = 0;
    g.attack(p1, 2);
    run(g, .4);
    assert.equal(g.effects.filter(e => e.type === 'kita-aura' && e.life > .2).length, 1, 'one light after a recast');
    p1.hp = 0;
    g.step(STEP);
    const left = g.effects.filter(e => e.type === 'kita-aura').map(e => e.life);
    assert.ok(left.every(l => l <= .3) && !p1.mods.some(m => m.kind === 'aura' && m.left > 0), 'the light goes out with her: ' + left.join(','));
  }
  // I: the CPU comes back when chased
  {
    const { g, p1, p2 } = fresh(340);
    p1.controller = null;
    g.attack(p1, 3);
    let rushed = false;
    for (let i = 0; i < 120; i++) { g.step(STEP); if (p1.attack?.mode === 3) rushed = true; }
    assert.ok(rushed, 'the CPU rushes back at someone close');
    void p2;
  }
  // O: the heart muddles
  {
    const { g, p1, p2 } = fresh(520);
    const hp = p2.hp;
    g.attack(p1, 4);
    let confused = false;
    for (let i = 0; i < 120; i++) { g.step(STEP); if (p2.mods.some(m => m.kind === 'confuse' && m.left > 0 && m.mark === 'kita-heart')) confused = true; }
    assert.ok(confused && hp - p2.hp > 20, 'the heart lands and muddles: ' + (hp - p2.hp).toFixed(1));
  }
  // L: five waves and the burst knock down; 一里 shows up
  {
    const { g, p1, p2 } = fresh();
    p1.energy = p1.energyMax;
    const hp = p2.hp;
    assert.equal(g.attack(p1, 5), true, '撑住舞台的即兴 casts');
    let down = false, duo = false;
    const waves = new Set<object>();
    for (let i = 0; i < 360; i++) {
      g.step(STEP);
      if (p2.knocked > 0) down = true;
      for (const e of g.effects) if (e.type === 'kita-wave') waves.add(e);
      if (g.effects.some(e => e.type === 'kita-duo')) duo = true;
    }
    assert.equal(waves.size, 5, 'five waves');
    assert.ok(duo, '一里 behind her');
    assert.ok(down && hp - p2.hp > 120, 'the waves and the burst land: ' + (hp - p2.hp).toFixed(1));
  }
  // Every picture draws and restores the canvas.
  {
    let depth = 0;
    const methods = new Map<string, (...args: unknown[]) => unknown>();
    const ctx = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
      get(o, key: string) {
        if (key in o) return o[key];
        if (!methods.has(key)) methods.set(key, (...args: unknown[]) => {
          for (const value of args) if (typeof value === 'number') assert.ok(Number.isFinite(value), `Kita ${key} stays finite`);
          if (key === 'save') depth++;
          if (key === 'restore') depth--;
          if (key === 'arc') assert.ok(Number(args[2]) >= 0, 'Kita arc radius');
          if (key === 'ellipse') assert.ok(Number(args[2]) >= 0 && Number(args[3]) >= 0, 'Kita ellipse radii');
          if (key === 'createLinearGradient' || key === 'createRadialGradient') return { addColorStop() {} };
        });
        return methods.get(key);
      },
    }) as unknown as CanvasRenderingContext2D;
    const seen = new Set<string>();
    for (const slot of [2, 3, 4, 5]) {
      const { g, p1 } = fresh(slot === 3 ? 340 : slot === 2 ? 400 : 520);
      p1.energy = 200;
      g.attack(p1, slot);
      for (let i = 0; i < 360; i++) {
        if (slot === 3 && i === 30) p1.queue.push({ index: 3, ttl: .2 });
        g.step(STEP);
        // 'kita-heart@apply' and friends are status looks; statusMarks.ts draws those.
        for (const e of g.effects) if (e.type.startsWith('kita-') && !e.type.includes('@')) seen.add(e.type);
        for (const p of g.projectiles) if (p.fx === 'kita-spell') { assert.ok(drawKitaShot(ctx, p, false), 'the heart draws'); assert.equal(depth, 0); }
      }
    }
    for (const type of ['aura', 'aura-glint', 'shine', 'burn', 'dust', 'rejoin', 'hug', 'spell-cast', 'heart-pop', 'stage', 'stage-front', 'wave', 'duo', 'finale']) {
      assert.ok(seen.has('kita-' + type), 'her moves spawn kita-' + type);
    }
    seen.add('kita-sweat');
    for (const lite of [false, true]) for (const dir of [-1, 1]) for (const type of seen) {
      for (let i = 0; i <= 24; i++) {
        const e = { type, x: 450, y: FLOOR, color: '#E4524E', max: 1.3, life: 1.3 - i * 1.3 / 24, age: i * .05, radius: 181, dir, n: i % 5, hit: i % 2 === 0, t0: .3 };
        assert.ok(drawKitaFx(ctx, e, lite), `Kita draws ${type}`);
        assert.equal(depth, 0, 'Kita restores the canvas after ' + type);
      }
    }
  }
}

// ryo: 山田凉。Her 气 is her wallet. U eats the weed by the road (60; broke under 30 气: 120 and a little regen; a hit while
// she chews chokes it off; the third meal in 10 s makes her sick: half, and 减速); I borrows 25 气 for good (40 from 一里)
// and its IOU skims half of every 气 the lender gains for 6 s (only 虹夏 can take it back); O shrugs a melee hit off in the window and chops back, then swings faster; L (100 气, the bar holds 150) spends
// everything: four low waves and the drop, harder for every 气 past the cost.
{
  const ry = at('ryo');
  const data = ROSTER[ry];
  assert.ok(ry === at('kita') + 1, '山田凉 sits with 结束乐队, after 喜多');
  assert.ok(!data.hidden, 'the main band is public');
  assert.equal(SHORT_NAMES.ryo, '凉');
  const fresh = (p2x = 520, foe = 'test-heavy') => {
    const g = newGame(ry, at(foe)); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  const swingAt = (g: FightGame, p2: Fighter) => { p2.cooldowns[1] = 0; p2.stun = 0; p2.attack = null; g.attack(p2, 1); };
  assert.equal(fresh().p1.energyMax, 150, 'her bar holds 150');
  // U: a meal heals; broke, it heals more and keeps healing; the third one makes her sick
  {
    const { g, p1 } = fresh(800);
    p1.hp = 500; p1.energy = 60;
    g.attack(p1, 2);
    run(g, 1.4);
    assert.equal(p1.hp, 560, 'a meal heals 60');
    p1.energy = 0; p1.cooldowns[2] = 0;
    g.attack(p1, 2);
    run(g, 4.4);
    assert.ok(p1.hp >= 705 && p1.hp <= 712, 'broke, it heals 120 and 30 more over time: ' + p1.hp.toFixed(1));
    p1.cooldowns[2] = 0;
    g.attack(p1, 2);
    run(g, 1.1);
    assert.ok(p1.mods.some(m => m.kind === 'slow' && m.left > 0 && m.mark === 'ryo-sick'), 'the third meal makes her sick');
    assert.ok(p1.hp >= 765 && p1.hp <= 775, 'and pays half: ' + p1.hp.toFixed(1));
  }
  // U: a hit while she chews chokes it off — no armour, no heal
  {
    const { g, p1, p2 } = fresh(380);
    p1.hp = 500;
    g.attack(p1, 2);
    run(g, .4);
    swingAt(g, p2);
    run(g, 1.2);
    assert.ok(p1.hp < 500, 'the hit landed and nothing was eaten: ' + p1.hp.toFixed(1));
  }
  // I: 30 and 25 气 for good; the IOU skims half of every 气 they gain for 6 s, and a hit on her takes nothing back
  {
    const { g, p1, p2 } = fresh(380);
    p1.energy = 0; p2.energy = 60;
    const hp = p2.hp;
    assert.equal(g.attack(p1, 3), true, '下次一定还 casts');
    run(g, 1.4);
    assert.ok(hp - p2.hp >= 28, 'the catch hurts: ' + (hp - p2.hp).toFixed(1));
    assert.ok(p1.energy >= 25, 'she has the 25: ' + p1.energy.toFixed(1));
    assert.ok(p2.mods.some(m => m.kind === 'skim' && m.left > 0) && p2.mods.some(m => m.kind === 'look' && m.mark === 'ryo-iou' && m.left > 0), 'the IOU is on the lender');
    const mine = p1.energy, theirs = p2.energy;
    gainEnergy(p2, 20);
    assert.ok(Math.abs(p2.energy - theirs - 10) < .01 && Math.abs(p1.energy - mine - 10) < .01, 'half of what they gain is hers');
    const hp1 = p1.hp, had = p1.energy;
    p2.x = p1.x + 70;
    swingAt(g, p2);
    run(g, 1);
    assert.ok(hp1 - p1.hp < 60 && p1.energy >= had, 'a hit on her takes nothing back: ' + (hp1 - p1.hp).toFixed(1));
  }
  // I: the IOU runs out after 6 s and the slip tears away
  {
    const { g, p1, p2 } = fresh(380);
    p2.energy = 60;
    g.attack(p1, 3);
    let gone = false;
    for (let i = 0; i < Math.round(8 / STEP); i++) { g.step(STEP); if (g.effects.some(e => e.type === 'ryo-default')) gone = true; }
    assert.ok(gone && !p2.mods.some(m => m.kind === 'skim' && m.left > 0), 'the note tears away');
    const before = p1.energy;
    gainEnergy(p2, 20);
    assert.equal(p1.energy, before, 'and the skim stops');
  }
  // I: an empty foe lends nothing; 彩蛋: 一里 lends 40, 虹夏 is the only one who collects
  {
    const { g, p1, p2 } = fresh(380);
    p2.energy = 0;
    const had = p1.energy;
    g.attack(p1, 3);
    run(g, 1.4);
    assert.ok(p1.energy - had < 5, 'nothing to borrow');
  }
  {
    const { g, p1, p2 } = fresh(380, 'bocchi');
    p1.energy = 0; p2.energy = 80;
    g.attack(p1, 3);
    run(g, 1.4);
    assert.ok(p1.energy >= 40, '一里 lends her more: ' + p1.energy.toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh(380, 'nijika');
    p1.energy = 0; p2.energy = 80;
    g.attack(p1, 3);
    run(g, 1.4);
    const had = p2.energy;
    p2.x = p1.x + 70;
    swingAt(g, p2);
    run(g, 1);
    assert.ok(p2.energy >= had + 25, '虹夏 takes it back: ' + p2.energy.toFixed(1));
    assert.ok(!p2.mods.some(m => m.kind === 'skim' && m.left > 0), 'and tears the note up');
  }
  // I: a grab — the guard does not stop it, a whiff ends early
  {
    const { g, p1, p2 } = fresh(380);
    p2.energy = 60; p2.blocking = true;
    g.attack(p1, 3);
    run(g, 1.4);
    assert.ok(p2.mods.some(m => m.kind === 'skim'), 'borrowed through the guard');
  }
  {
    const { g, p1 } = fresh(800);
    g.attack(p1, 3);
    run(g, 1.2);
    assert.equal(p1.attack, null, 'nobody to ask, the move is over');
  }
  // I and O wear 霸体: a jab into the reach does not stop the loan; O is back in 4 s
  {
    const { g, p1, p2 } = fresh(380);
    p2.energy = 60;
    p2.cooldowns[0] = 0; p2.stun = 0; p2.attack = null; g.attack(p2, 0);
    for (let i = 0; i < 6; i++) g.step(STEP);
    g.attack(p1, 3);
    run(g, 1.4);
    assert.ok(p2.mods.some(m => m.kind === 'skim' && m.left > 0), 'the jab does not stop her asking');
  }
  // O: a melee hit in the window does nothing; she chops back and swings faster
  {
    const { g, p1, p2 } = fresh(380);
    const hp1 = p1.hp, hp2 = p2.hp;
    g.attack(p1, 4);
    run(g, .15);
    swingAt(g, p2);
    run(g, 1.2);
    assert.equal(p1.hp, hp1, 'the weirdo takes it as a compliment');
    assert.ok(hp2 - p2.hp > 30, 'and chops back: ' + (hp2 - p2.hp).toFixed(1));
    assert.ok(p1.mods.some(m => m.kind === 'speed' && m.tag === 'ryo-weird' && m.left > 0), 'then swings faster');
  }
  {
    const { g, p1 } = fresh(800);
    g.attack(p1, 4);
    run(g, 1.1);
    assert.equal(p1.attack, null, 'nobody came, she drops the pose');
    assert.ok(!p1.mods.some(m => m.kind === 'speed' && m.tag === 'ryo-weird'), 'and gets nothing for it');
  }
  // L: casts at 100 and spends the whole bar; four waves and the drop knock down; more 气, more damage
  {
    const dealt: number[] = [];
    for (const bar of [100, 150]) {
      const { g, p1, p2 } = fresh(520);
      p1.energy = bar;
      const hp = p2.hp;
      assert.equal(g.attack(p1, 5), true, '倾家荡产的低音 casts at ' + bar);
      assert.equal(p1.energy, 0, 'every 气 is spent');
      let down = false;
      const waves = new Set<object>();
      for (let i = 0; i < 360; i++) {
        g.step(STEP);
        if (p2.knocked > 0) down = true;
        for (const e of g.effects) if (e.type === 'ryo-wave') waves.add(e);
      }
      assert.equal(waves.size, 4, 'four waves');
      assert.ok(down, 'the drop knocks down');
      dealt.push(hp - p2.hp);
    }
    assert.ok(dealt[0] > 110, 'it lands: ' + dealt[0].toFixed(1));
    assert.ok(dealt[1] > dealt[0] * 1.25, 'a full wallet hurts more: ' + dealt.map(d => d.toFixed(1)).join(' / '));
  }
  {
    const { g, p1 } = fresh();
    p1.energy = 99;
    assert.equal(g.attack(p1, 5), false, 'under 100 it does not come out');
  }
  // Every picture draws and restores the canvas.
  {
    let depth = 0;
    const methods = new Map<string, (...args: unknown[]) => unknown>();
    const ctx = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
      get(o, key: string) {
        if (key in o) return o[key];
        if (!methods.has(key)) methods.set(key, (...args: unknown[]) => {
          for (const value of args) if (typeof value === 'number') assert.ok(Number.isFinite(value), `Ryo ${key} stays finite`);
          if (key === 'save') depth++;
          if (key === 'restore') depth--;
          if (key === 'arc') assert.ok(Number(args[2]) >= 0, 'Ryo arc radius');
          if (key === 'ellipse') assert.ok(Number(args[2]) >= 0 && Number(args[3]) >= 0, 'Ryo ellipse radii');
          if (key === 'createLinearGradient' || key === 'createRadialGradient') return { addColorStop() {} };
        });
        return methods.get(key);
      },
    }) as unknown as CanvasRenderingContext2D;
    const seen = new Set<string>();
    const watch = (g: FightGame) => { for (const e of g.effects) if (e.type.startsWith('ryo-') && !e.type.includes('@')) seen.add(e.type); };
    for (const slot of [2, 3, 4, 5]) {
      const { g, p1, p2 } = fresh(slot === 5 ? 520 : 380, slot === 3 ? 'bocchi' : 'test-heavy');
      p1.energy = slot === 2 ? 0 : 150; p2.energy = 80;
      g.attack(p1, slot);
      for (let i = 0; i < 360; i++) {
        if (slot === 4 && i === 18) swingAt(g, p2);
        g.step(STEP);
        watch(g);
      }
      if (slot === 3) { for (let i = 0; i < Math.round(8 / STEP); i++) { g.step(STEP); watch(g); } }
    }
    {
      const { g, p1, p2 } = fresh(380, 'nijika');
      p2.energy = 80;
      g.attack(p1, 3);
      run(g, 1.4);
      p2.x = p1.x + 70;
      swingAt(g, p2);
      for (let i = 0; i < 120; i++) { g.step(STEP); watch(g); }
    }
    {
      const { g, p1, p2 } = fresh(380);
      p2.energy = 0;
      g.attack(p1, 3);
      for (let i = 0; i < 200; i++) { g.step(STEP); watch(g); }
      p1.cooldowns[2] = 0; p1.attack = null;
      for (let k = 0; k < 3; k++) { p1.cooldowns[2] = 0; g.attack(p1, 2); for (let i = 0; i < 170; i++) { g.step(STEP); watch(g); } }
    }
    for (const type of ['pluck', 'chew', 'bitter', 'heal', 'sick', 'ask', 'coins', 'repay', 'iou-stick', 'default', 'pocket', 'empty', 'bocchi', 'nijika',
      'aloof', 'blush', 'chop', 'pleased', 'sub', 'spend', 'wave', 'drop', 'leaf']) {
      assert.ok(seen.has('ryo-' + type), 'her moves spawn ryo-' + type);
    }
    for (const lite of [false, true]) for (const dir of [-1, 1]) for (const type of seen) {
      for (let i = 0; i <= 24; i++) {
        const e = { type, x: 450, y: FLOOR, color: '#3D5DAF', max: 1.3, life: 1.3 - i * 1.3 / 24, age: i * .05, radius: 181, dir, n: i % 5, hit: i % 2 === 0, tx: -120, ty: 10 };
        assert.ok(drawRyoFx(ctx, e, lite), `Ryo draws ${type}`);
        assert.equal(depth, 0, 'Ryo restores the canvas after ' + type);
      }
    }
    const f = fresh().p1;
    for (let k = 0; k <= 10; k++) {
      auraRyoIou(ctx, f, 181, 8 - k * .8, k * .3);
      auraRyoSick(ctx, f, 181, 2 - k * .2, k * .3, k % 2 === 0);
      assert.equal(depth, 0, 'the status looks restore the canvas');
    }
    assert.equal(drawRyoFx(ctx, { type: 'kita-aura', x: 0, y: 0, color: '', max: 1, life: 1 }), false, 'only her own');
  }
}

// nina: 井芹仁菜。U swings the ceiling light twice up close and throws it; I bursts spikes (霸体, breakout) and leaves
// 5 s of hedgehog: a melee swing at her is pricked back and every hit grows the spikes a level (30% → 40% → 50%);
// 不认输: under 30% health the hedgehog starts at the top level and does not flinch. O stands it out: a melee hit in
// the window costs half and earns the slap (grows with the health she has lost); nobody comes and she slaps anyway at half.
// L (100 气): alone in the rain, then the practice-room light: three screams of colour sweep forward and a light tide launches.
{
  const ni = at('nina');
  const data = ROSTER[ni];
  assert.ok(ni === at('ryo') + 1, '井芹仁菜 opens Girls Band Cry, after the 孤独摇滚！ cast');
  assert.equal(SHORT_NAMES.nina, '仁菜');
  assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes('/sprites/nina/lamp.png'), 'the lamp is preloaded');
  const fresh = (p2x = 520) => {
    const g = newGame(ni, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  const swingAt = (g: FightGame, p2: Fighter) => { p2.cooldowns[1] = 0; p2.stun = 0; p2.attack = null; g.attack(p2, 1); };
  // U: two swings up close, then the throw
  {
    const { g, p1, p2 } = fresh(390);
    const hp = p2.hp;
    g.attack(p1, 2);
    run(g, 1);
    assert.ok(hp - p2.hp > 24, 'both swings and the lamp land up close: ' + (hp - p2.hp).toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh(700);
    const hp = p2.hp;
    g.attack(p1, 2);
    run(g, 1.4);
    assert.ok(hp - p2.hp > 12 && hp - p2.hp < 22, 'from range only the thrown lamp lands: ' + (hp - p2.hp).toFixed(1));
  }
  // I: the burst, then the hedgehog pricks a swinger back and grows
  {
    const { g, p1, p2 } = fresh(390);
    const hp = p2.hp;
    g.attack(p1, 3);
    run(g, .5);
    assert.ok(hp - p2.hp > 20, 'the burst lands: ' + (hp - p2.hp).toFixed(1));
    assert.equal(thornLevel(p1), 1, 'the hedgehog starts at level one');
    run(g, .4);
    p2.x = p1.x + 80;
    const before = p2.hp;
    swingAt(g, p2);
    run(g, .5);
    assert.ok(before - p2.hp > 5, 'a swing at the hedgehog is paid back: ' + (before - p2.hp).toFixed(1));
    assert.equal(thornLevel(p1), 2, 'the hit grew the spikes');
    run(g, 5);
    assert.equal(thornLevel(p1), 0, 'the hedgehog wears off');
    assert.equal(p1.thorns, 0, 'and the thorns go back to nothing');
  }
  {
    const { g, p1 } = fresh(520);
    p1.stun = .8;
    assert.equal(g.attack(p1, 3), true, '正义之刺 breaks out of hitstun');
    assert.equal(p1.attack?.skill.fx, 'nina-thorns');
  }
  // 不认输
  {
    const { g, p1, p2 } = fresh(520);
    p1.hp = p1.data.hp * .2;
    g.attack(p1, 3);
    run(g, .9);
    assert.equal(thornLevel(p1), 3, 'low on health the spikes start at the top');
    p2.x = p1.x + 80;
    swingAt(g, p2);
    let flinched = false;
    for (let i = 0; i < 60; i++) { g.step(STEP); if (p1.stun > 0) flinched = true; }
    assert.ok(!flinched, '不认输: the hedgehog does not flinch');
  }
  // O: the counter slap, and the shove when nobody comes
  {
    const { g, p1, p2 } = fresh(380);
    const h1 = p1.hp, h2 = p2.hp;
    g.attack(p1, 4);
    run(g, .2);
    swingAt(g, p2);
    let up = false;
    for (let i = 0; i < 150; i++) { g.step(STEP); if (p2.y < FLOOR - 20) up = true; }
    assert.ok(h1 - p1.hp > 0, 'she takes some of it');
    assert.ok(h2 - p2.hp > 30 && up, 'and the slap launches: ' + (h2 - p2.hp).toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh(380);
    p1.hp = p1.data.hp * .3;
    const h2 = p2.hp;
    g.attack(p1, 4);
    run(g, .2);
    swingAt(g, p2);
    run(g, 1.2);
    assert.ok(h2 - p2.hp > 45, 'the slap grows with what she has lost: ' + (h2 - p2.hp).toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh(370);
    const hp = p2.hp;
    g.attack(p1, 4);
    run(g, 1.2);
    assert.ok(hp - p2.hp > 12 && hp - p2.hp < 25, 'nobody came: she slaps anyway, at half: ' + (hp - p2.hp).toFixed(1));
  }
  // L: three sweeps of light and the tide; the tide only goes forward
  {
    const { g, p1, p2 } = fresh();
    p1.energy = p1.energyMax;
    const hp = p2.hp;
    assert.equal(g.attack(p1, 5), true, '雨夜嘶吼 casts');
    let up = false, waves = 0, prisms = 0;
    for (let i = 0; i < 360; i++) {
      g.step(STEP);
      if (p2.y < FLOOR - 40) up = true;
      waves += g.effects.filter(e => e.type === 'nina-wave' && e.life === e.max).length;
      prisms += g.effects.filter(e => e.type === 'nina-prism' && e.life === e.max).length;
    }
    assert.equal(waves, 3, 'three sweeps of light');
    assert.equal(prisms, 4, 'a prism for each scream and the tide');
    assert.ok(up && hp - p2.hp > 100, 'the sweeps and the tide land: ' + (hp - p2.hp).toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh(200);
    p1.energy = p1.energyMax;
    const hp = p2.hp;
    g.attack(p1, 5);
    run(g, 2.8);
    assert.equal(hp, p2.hp, 'behind her the light never reaches');
  }
  // Every picture draws and restores the canvas.
  {
    let depth = 0;
    const methods = new Map<string, (...args: unknown[]) => unknown>();
    const ctx = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
      get(o, key: string) {
        if (key in o) return o[key];
        if (!methods.has(key)) methods.set(key, (...args: unknown[]) => {
          for (const value of args) if (typeof value === 'number') assert.ok(Number.isFinite(value), `Nina ${key} stays finite`);
          if (key === 'save') depth++;
          if (key === 'restore') depth--;
          if (key === 'arc') assert.ok(Number(args[2]) >= 0, 'Nina arc radius');
          if (key === 'ellipse') assert.ok(Number(args[2]) >= 0 && Number(args[3]) >= 0, 'Nina ellipse radii');
          if (key === 'createLinearGradient' || key === 'createRadialGradient') return { addColorStop() {} };
        });
        return methods.get(key);
      },
    }) as unknown as CanvasRenderingContext2D;
    const seen = new Set<string>();
    for (const slot of [2, 3, 4, 5]) {
      const { g, p1, p2 } = fresh(slot === 2 || slot === 4 ? 390 : 520);
      p1.energy = 200;
      g.attack(p1, slot);
      for (let i = 0; i < 400; i++) {
        if (i === 30 && slot === 4) swingAt(g, p2);
        if (i === 120 && slot === 3) { p2.x = p1.x + 80; swingAt(g, p2); }
        g.step(STEP);
        for (const e of g.effects) if (e.type.startsWith('nina-')) seen.add(e.type);
        for (const p of g.projectiles) if (p.fx === 'nina-lamp') { assert.ok(drawNinaShot(ctx, p, false), 'the lamp draws'); assert.equal(depth, 0); }
      }
    }
    for (const type of ['swing', 'flicker', 'lamp-break', 'spines', 'grow', 'prick', 'burst', 'glare', 'unbowed', 'slap', 'rain', 'spot', 'prism', 'wave', 'tide', 'pinky']) {
      assert.ok(seen.has('nina-' + type), 'her moves spawn nina-' + type);
    }
    seen.add('nina-shove');
    for (const lite of [false, true]) for (const dir of [-1, 1]) for (const type of seen) {
      for (let i = 0; i <= 24; i++) {
        const e = { type, x: 450, y: FLOOR, color: '#D90E2C', max: 1.3, life: 1.3 - i * 1.3 / 24, age: i * .05, radius: 181, dir, n: i % 3, hit: i % 2 === 0, t0: .4 };
        assert.ok(drawNinaFx(ctx, e, lite), `Nina draws ${type}`);
        assert.equal(depth, 0, 'Nina restores the canvas after ' + type);
      }
    }
  }
}

// momoka: 河原木桃香。U backs off untouchable and leaves the girl she was standing there; a foe who comes near (or the
// fuse) breaks it into diamond dust that chills. I: a snake at her feet, three beer cans thrown in a panic; where they
// land the foam chills. O: drunk for 6 s — one hit every 1.5 s slides off her; then she forgets (statuses gone, a short
// hangover). L (100 气): the blue light of episode 1, the nearest grounded foe shut in a box of light, three songs, the
// box breaks and launches; a foe in the air when it closes is not in it.
{
  const mo = at('momoka');
  const data = ROSTER[mo];
  assert.ok(mo === at('nina') + 1, '河原木桃香 follows 井芹仁菜');
  assert.equal(SHORT_NAMES.momoka, '桃香');
  assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes('/sprites/momoka/beer.png'), 'the can is preloaded');
  const fresh = (p2x = 520) => {
    const g = newGame(mo, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 400; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  const jab = (g: FightGame, p2: Fighter) => { p2.cooldowns[0] = 0; p2.stun = 0; p2.attack = null; g.attack(p2, 0); };
  // U: away untouched; the past waits, then breaks on whoever walks into it
  {
    const { g, p1, p2 } = fresh(700);
    const x0 = p1.x;
    g.attack(p1, 2);
    run(g, .4);
    assert.ok(x0 - p1.x > 180, 'she backs off: ' + (x0 - p1.x).toFixed(0));
    assert.equal(g.projectiles.filter(p => p.fx === 'momoka-past').length, 1, 'the past stays behind');
    const hp = p2.hp;
    p2.x = x0 + 40;
    run(g, .3);
    assert.ok(hp - p2.hp > 20, 'walking into it breaks it: ' + (hp - p2.hp).toFixed(1));
    assert.ok(p2.slow > 0, 'the diamond dust chills');
    assert.equal(g.projectiles.filter(p => p.fx === 'momoka-past').length, 0, 'and it is gone');
  }
  {
    const { g, p1, p2 } = fresh(700);
    const hp = p2.hp;
    g.attack(p1, 2);
    run(g, 2.5);
    assert.equal(hp, p2.hp, 'nobody near: it breaks on its own and reaches no one far off');
    assert.equal(g.projectiles.filter(p => p.fx === 'momoka-past').length, 0);
  }
  // I: three cans, foam on the floor
  {
    const { g, p1, p2 } = fresh(640);
    const hp = p2.hp;
    g.attack(p1, 3);
    let cans = 0;
    for (let i = 0; i < 240; i++) {
      g.step(STEP);
      cans = Math.max(cans, g.projectiles.filter(p => p.fx === 'momoka-snake').length);
    }
    assert.equal(cans, 3, 'three cans');
    assert.ok(hp - p2.hp > 6, 'a can lands on them: ' + (hp - p2.hp).toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh(900);
    g.attack(p1, 3);
    run(g, 1.1);
    const puddles = g.projectiles.filter(p => p.fx === 'momoka-snake' && p.settled);
    assert.equal(puddles.length, 3, 'every can leaves a puddle');
    p2.x = puddles[1].x;
    run(g, .1);
    assert.ok(p2.slow > 0, 'standing in the foam chills');
  }
  // O: one hit per beat slides off; then she forgets
  {
    const { g, p1, p2 } = fresh(470);
    g.attack(p1, 4);
    run(g, .7);
    const hp = p1.hp;
    jab(g, p2);
    run(g, .5);
    assert.equal(p1.hp, hp, 'the first hit sways off her');
    jab(g, p2);
    run(g, .5);
    assert.ok(p1.hp < hp, 'the next one inside the beat lands');
    p1.root = 1;
    run(g, 6);
    assert.ok(!p1.mods.some(m => m.kind === 'sway' && m.left > 0), 'sober again');
    assert.equal(p1.root, 0, 'and whatever held her is forgotten');
  }
  // L: the box closes, three songs, it breaks and launches; a jumper is not in it
  {
    const { g, p1, p2 } = fresh(700);
    p1.energy = p1.energyMax;
    const hp = p2.hp;
    assert.equal(g.attack(p1, 5), true, '空之箱 casts');
    let up = false;
    const songs = new Set<object>();
    for (let i = 0; i < 360; i++) {
      g.step(STEP);
      if (p2.y < FLOOR - 40) up = true;
      for (const e of g.effects) if (e.type === 'momoka-song') songs.add(e);
    }
    assert.equal(songs.size, 3, 'three songs');
    assert.ok(up && hp - p2.hp > 100, 'the box and the songs land: ' + (hp - p2.hp).toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh(700);
    p1.energy = p1.energyMax;
    const hp = p2.hp;
    g.attack(p1, 5);
    run(g, .36);
    p2.y = FLOOR - 160; p2.vy = -200;
    run(g, 2.4);
    assert.equal(hp, p2.hp, 'in the air when it closes: not in the box');
  }
  {
    const { g, p1, p2 } = fresh(200);
    p1.energy = p1.energyMax;
    const hp = p2.hp;
    g.attack(p1, 5);
    run(g, 2.6);
    assert.equal(hp, p2.hp, 'the box only closes ahead of her');
  }
  // Every picture draws and restores the canvas.
  {
    let depth = 0;
    const methods = new Map<string, (...args: unknown[]) => unknown>();
    const ctx = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
      get(o, key: string) {
        if (key in o) return o[key];
        if (!methods.has(key)) methods.set(key, (...args: unknown[]) => {
          for (const value of args) if (typeof value === 'number') assert.ok(Number.isFinite(value), `Momoka ${key} stays finite`);
          if (key === 'save') depth++;
          if (key === 'restore') depth--;
          if (key === 'arc') assert.ok(Number(args[2]) >= 0, 'Momoka arc radius');
          if (key === 'ellipse') assert.ok(Number(args[2]) >= 0 && Number(args[3]) >= 0, 'Momoka ellipse radii');
          if (key === 'roundRect') assert.ok(Number(args[2]) >= 0 && Number(args[3]) >= 0, 'Momoka roundRect size');
          if (key === 'createLinearGradient' || key === 'createRadialGradient') return { addColorStop() {} };
        });
        return methods.get(key);
      },
    }) as unknown as CanvasRenderingContext2D;
    const seen = new Set<string>();
    for (const slot of [2, 3, 4, 5]) {
      const { g, p1, p2 } = fresh(slot === 2 ? 700 : 560);
      p1.energy = 200;
      g.attack(p1, slot);
      for (let i = 0; i < 1000; i++) {
        if (slot === 2 && i === 60) p2.x = p1.x + 260;
        if (slot === 4 && i === 90) { p2.x = p1.x + 70; jab(g, p2); }
        g.step(STEP);
        for (const e of g.effects) if (e.type.startsWith('momoka-')) seen.add(e.type);
        for (const p of g.projectiles) if (p.fx.startsWith('momoka-')) { assert.ok(drawMomokaShot(ctx, p, false), 'her shots draw'); assert.equal(depth, 0); }
      }
    }
    for (const type of ['past', 'flee', 'dust', 'snake', 'shriek', 'foam', 'gulp', 'drunk', 'sway', 'hangover', 'night', 'column', 'box', 'song', 'voice', 'burst']) {
      assert.ok(seen.has('momoka-' + type), 'her moves spawn momoka-' + type);
    }
    seen.add('momoka-can-hit'); seen.add('momoka-beat');
    for (const lite of [false, true]) for (const dir of [-1, 1]) for (const type of seen) {
      for (let i = 0; i <= 24; i++) {
        const e = { type, x: 450, y: FLOOR, color: '#85C9DC', max: 1.3, life: 1.3 - i * 1.3 / 24, age: i * .05, radius: 181, dir, n: i % 3 };
        assert.ok(drawMomokaFx(ctx, e, lite), `Momoka draws ${type}`);
        assert.equal(depth, 0, 'Momoka restores the canvas after ' + type);
      }
    }
  }
}

// subaru: 安和昴。U: the crane stance, then a pounce into a grab (unblockable, knockdown) that reaches further on someone
// backing off or turned away; a miss sprawls. I: the smile — a stomp that roots (grounded only) and an elbow that comes
// either way. O: a chop guard — a melee swing in the window is parried (no damage) and answered with three chops; a shot
// is knocked away. L (100 气): the old film, the frame roots the nearest grounded foe, six beats, the Pleiades launch.
{
  const su = at('subaru');
  const data = ROSTER[su];
  assert.ok(su === at('momoka') + 1, '安和昴 follows 河原木桃香');
  assert.ok(!data.hidden, 'a main-band member is public');
  assert.equal(SHORT_NAMES.subaru, '昴');
  const fresh = (p2x = 520) => {
    const g = newGame(su, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 400; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  const jab = (g: FightGame, p2: Fighter) => { p2.cooldowns[0] = 0; p2.stun = 0; p2.attack = null; g.attack(p2, 0); };
  // U: the pounce catches at 200 and throws; facing away it reaches 260; a blocker is still caught; a miss sprawls long
  {
    const { g, p1, p2 } = fresh(580);
    p2.blocking = true;
    const hp = p2.hp;
    g.attack(p1, 2);
    run(g, 1.4);
    assert.ok(hp - p2.hp > 60, 'caught and thrown through a guard: ' + (hp - p2.hp).toFixed(1));
    assert.ok(p2.knocked > 0 || p2.y < FLOOR - 1 || p2.stun > 0, 'thrown down');
  }
  {
    const { g, p1, p2 } = fresh(700);
    const hp = p2.hp;
    g.attack(p1, 2);
    run(g, 1.4);
    assert.equal(hp, p2.hp, '300 away and facing her: out of reach');
  }
  {
    const { g, p1, p2 } = fresh(700);
    p2.facing = 1;
    const hp = p2.hp;
    g.attack(p1, 2);
    run(g, 1.4);
    assert.ok(hp - p2.hp > 60, 'back turned: the pounce goes further: ' + (hp - p2.hp).toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh(900);
    g.attack(p1, 2);
    run(g, .9);
    assert.ok(p1.attack, 'a miss stays down a long beat');
  }
  // I: the stomp roots and the elbow follows; jumping clears the stomp
  {
    const { g, p1, p2 } = fresh(480);
    const hp = p2.hp;
    g.attack(p1, 3);
    run(g, .26);
    assert.ok(p2.root > 0, 'the stomp roots');
    assert.ok(g.effects.some(e => e.type === 'subaru-pale'), 'and they go pale');
    run(g, .4);
    assert.ok(hp - p2.hp > 40, 'stomp and elbow: ' + (hp - p2.hp).toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh(480);
    g.attack(p1, 3);
    run(g, .12);
    p2.y = FLOOR - 120; p2.vy = -300;
    run(g, .12);
    assert.equal(p2.root, 0, 'a stomp cannot reach the air');
  }
  // O: a jab in the window is parried and answered; nothing came, nothing happens
  {
    const { g, p1, p2 } = fresh(470);
    g.attack(p1, 4);
    run(g, .1);
    const mine = p1.hp, theirs = p2.hp;
    jab(g, p2);
    run(g, .9);
    assert.equal(p1.hp, mine, 'the jab is parried');
    assert.ok(theirs - p2.hp > 40, 'three chops come back: ' + (theirs - p2.hp).toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh(470);
    const hp = p2.hp;
    g.attack(p1, 4);
    run(g, 1.3);
    assert.equal(hp, p2.hp, 'nobody swings: no chops');
  }
  // L: the frame roots, six beats and the burst; a jumper is not in the frame
  {
    const { g, p1, p2 } = fresh(760);
    p1.energy = p1.energyMax;
    const hp = p2.hp;
    assert.equal(g.attack(p1, 5), true, '找到想做的事了 casts');
    let up = false;
    const beats = new Set<object>();
    for (let i = 0; i < 380; i++) {
      g.step(STEP);
      if (p2.y < FLOOR - 40) up = true;
      for (const e of g.effects) if (e.type === 'subaru-beat') beats.add(e);
    }
    assert.equal(beats.size, 6, 'six beats');
    assert.ok(up && hp - p2.hp > 110, 'the whole super lands: ' + (hp - p2.hp).toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh(700);
    p1.energy = p1.energyMax;
    const hp = p2.hp;
    g.attack(p1, 5);
    run(g, .44);
    p2.y = FLOOR - 160; p2.vy = -200;
    run(g, 2.4);
    assert.equal(hp, p2.hp, 'in the air when the frame closes: not in the film');
  }
  // Every picture draws and restores the canvas.
  {
    let depth = 0;
    const methods = new Map<string, (...args: unknown[]) => unknown>();
    const ctx = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
      get(o, key: string) {
        if (key in o) return o[key];
        if (!methods.has(key)) methods.set(key, (...args: unknown[]) => {
          for (const value of args) if (typeof value === 'number') assert.ok(Number.isFinite(value), `Subaru ${key} stays finite`);
          if (key === 'save') depth++;
          if (key === 'restore') depth--;
          if (key === 'arc') assert.ok(Number(args[2]) >= 0, 'Subaru arc radius');
          if (key === 'ellipse') assert.ok(Number(args[2]) >= 0 && Number(args[3]) >= 0, 'Subaru ellipse radii');
          if (key === 'createLinearGradient' || key === 'createRadialGradient') return { addColorStop() {} };
        });
        return methods.get(key);
      },
    }) as unknown as CanvasRenderingContext2D;
    const seen = new Set<string>();
    for (const slot of [2, 3, 4, 5]) {
      const { g, p1, p2 } = fresh(slot === 2 ? 900 : slot === 5 ? 700 : 480);
      p1.energy = 200;
      g.attack(p1, slot);
      for (let i = 0; i < 400; i++) {
        if (slot === 4 && i === 10) jab(g, p2);
        g.step(STEP);
        for (const e of g.effects) if (e.type.startsWith('subaru-')) seen.add(e.type);
      }
    }
    for (const type of ['crane', 'pounce', 'sprawl', 'beam', 'stomp', 'pale', 'elbow', 'guard', 'clash', 'chop', 'film', 'script', 'tear', 'frame', 'flood', 'beat', 'stars', 'burst']) {
      assert.ok(seen.has('subaru-' + type), 'her moves spawn subaru-' + type);
    }
    seen.add('subaru-lock'); seen.add('subaru-throw');
    for (const lite of [false, true]) for (const dir of [-1, 1]) for (const type of seen) {
      for (let i = 0; i <= 24; i++) {
        const e = { type, x: 450, y: FLOOR, color: '#76BD53', max: 2.6, life: 2.6 - i * 2.6 / 24, age: i * .1, radius: 181, dir, n: i % 3 };
        assert.ok(drawSubaruFx(ctx, e, lite), `Subaru draws ${type}`);
        assert.equal(depth, 0, 'Subaru restores the canvas after ' + type);
      }
    }
  }
}

// tomo: 海老冢智。U: bouncing cream puff (confuse on hit; settles on floor so owner can walk up and eat for heal).
// I: 少主 glides along the floor (roots grounded, jumped over) while 千代丸 heals her on completion.
// O: 148cm hop scold — breakout radial burst that silences and deals bonus damage to confused targets.
// L (150 气): 心象的分形 — 5 rising fractal pillars + crystal burst that knocks down and silences.
{
  const tm = at('tomo');
  const data = ROSTER[tm];
  assert.ok(tm === at('subaru') + 1, '海老冢智 follows 安和昴');
  assert.ok(!data.hidden, 'a main-band member is public');
  assert.equal(SHORT_NAMES.tomo, '智');
  const fresh = (p2x = 560) => {
    const g = newGame(tm, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  // U: hits and confuses; a missed puff bounces and settles for self-heal pickup.
  {
    const { g, p1, p2 } = fresh(460);
    const hp = p2.hp;
    g.attack(p1, 2);
    run(g, .65);
    assert.ok(hp - p2.hp > 20, 'puff hits: ' + (hp - p2.hp).toFixed(1));
    assert.ok(hasStatus(p2, 'confuse'), 'puff confuses');
  }
  {
    const { g, p1, p2 } = fresh(900);
    p1.hp = 800;
    g.attack(p1, 2);
    run(g, 1.3);
    const puff = g.projectiles.find(p => p.fx === 'tomo-puff' && p.settled);
    assert.ok(puff, 'missed puff settles on the floor');
    p1.x = puff!.x;
    g.step(STEP);
    assert.ok(p1.hp > 800, 'walking onto dropped puff heals');
  }
  {
    const { g, p1, p2 } = fresh(440);
    const hp = p2.hp;
    g.attack(p1, 2);
    run(g, .32);
    p2.dodge = .3;
    run(g, .2);
    assert.equal(p2.hp, hp, 'dodging passes through the puff');
    assert.ok(g.projectiles.some(p => p.fx === 'tomo-puff' && p.life > 0), 'dodging does not pop the puff');
  }
  // I: heals owner, roots grounded enemy, misses jumped enemy.
  {
    const { g, p1, p2 } = fresh(480);
    p1.hp = 800;
    const hp = p2.hp;
    g.attack(p1, 3);
    run(g, .75);
    assert.ok(p1.hp > 800, '千代丸 heals on completion');
    assert.ok(hp - p2.hp > 20 && p2.root > 0, '少主 bites and roots');
  }
  {
    const { g, p1, p2 } = fresh(480);
    const hp = p2.hp;
    g.attack(p1, 3);
    run(g, .36);
    p2.y = FLOOR - 140; p2.vy = -120;
    run(g, .5);
    assert.equal(p2.hp, hp, 'jumping clears 少主');
  }
  // O: breakout out of stun, silences, and deals bonus damage to confused foes.
  {
    const { g, p1, p2 } = fresh(400);
    p1.stun = .6;
    assert.ok(g.canAttack(p1, 4), 'O is a breakout');
    const hp = p2.hp;
    g.attack(p1, 4);
    run(g, .4);
    const baseDmg = hp - p2.hp;
    assert.ok(baseDmg > 25 && hasStatus(p2, 'silence'), 'O hits and silences: ' + baseDmg.toFixed(1));
    const { g: g2, p1: q1, p2: q2 } = fresh(400);
    q2.mods.push({ kind: 'confuse', left: 2, mark: 'tomo-cream' });
    const hp2 = q2.hp;
    g2.attack(q1, 4);
    run(g2, .4);
    assert.ok(hp2 - q2.hp > baseDmg + 8, 'O deals bonus damage on confused foe');
  }
  // L: 5 fractal pillars + crystal burst knocks down and silences.
  {
    const { g, p1, p2 } = fresh(520);
    p1.energy = p1.energyMax;
    const hp = p2.hp;
    let pillars = 0, down = false;
    const seen = new Set<object>();
    g.attack(p1, 5);
    for (let i = 0; i < 260; i++) {
      g.step(STEP);
      for (const e of g.effects) if (e.type === 'tomo-pillar' && !seen.has(e)) { seen.add(e); pillars++; }
      if (p2.knocked > 0) down = true;
    }
    assert.equal(pillars, 5, 'five fractal pillars');
    assert.ok(down && hasStatus(p2, 'silence') && hp - p2.hp > 120, 'L lands full combo: ' + (hp - p2.hp).toFixed(1));
  }
  // L visual sync: a far foe is untouched until the later pillar reaches them.
  {
    const { g, p1, p2 } = fresh(750);
    p1.energy = p1.energyMax;
    const hp = p2.hp;
    g.attack(p1, 5);
    run(g, .7);
    assert.equal(p2.hp, hp, 'early pillars do not hit a distant foe before reaching them');
    run(g, .8);
    assert.ok(p2.hp < hp && hasStatus(p2, 'silence'), 'later pillar and crystal hit once they arrive');
  }
  // Canvas draw & restore check for all Tomo effects and projectiles.
  {
    let depth = 0;
    const methods = new Map<string, (...args: unknown[]) => unknown>();
    const ctx = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
      get(o, key: string) {
        if (key in o) return o[key];
        if (!methods.has(key)) methods.set(key, (...args: unknown[]) => {
          for (const value of args) if (typeof value === 'number') assert.ok(Number.isFinite(value), `Tomo ${key} stays finite`);
          if (key === 'save') depth++;
          if (key === 'restore') depth--;
          if (key === 'arc') assert.ok(Number(args[2]) >= 0, 'Tomo arc radius');
          if (key === 'ellipse') assert.ok(Number(args[2]) >= 0 && Number(args[3]) >= 0, 'Tomo ellipse radii');
          if (key === 'createLinearGradient' || key === 'createRadialGradient') return { addColorStop() {} };
        });
        return methods.get(key);
      },
    }) as unknown as CanvasRenderingContext2D;
    const seen = new Set<string>();
    for (const slot of [2, 3, 4, 5]) {
      const { g, p1 } = fresh(500);
      p1.energy = p1.energyMax;
      g.attack(p1, slot);
      for (let i = 0; i < 260; i++) {
        g.step(STEP);
        for (const e of g.effects) if (e.type.startsWith('tomo-') && !e.type.includes('@')) seen.add(e.type);
        for (const p of g.projectiles) if (p.fx.startsWith('tomo-')) {
          assert.ok(drawTomoShot(ctx, p, false), `Tomo draws shot ${p.fx}`);
          assert.equal(depth, 0, 'Tomo restores canvas after shot ' + p.fx);
        }
      }
    }
    seen.add('tomo-puff-bounce');
    seen.add('tomo-puff-eat');
    for (const lite of [false, true]) for (const dir of [-1, 1]) for (const type of seen) {
      for (let i = 0; i <= 12; i++) {
        const e = { type, x: 450, y: FLOOR, color: '#E34D8D', max: 1.5, life: 1.5 - i * .1, age: i * .1, radius: 181, dir, n: i % 5 };
        assert.ok(drawTomoFx(ctx, e, lite), `Tomo draws ${type}`);
        assert.equal(depth, 0, 'Tomo restores canvas after ' + type);
      }
      const zero = { type, x: 450, y: FLOOR, color: '#E34D8D', max: 0, life: 0, age: 0, radius: 181, dir, n: 0 };
      assert.ok(drawTomoFx(ctx, zero, lite), `Tomo handles zero max cleanly for ${type}`);
      assert.equal(depth, 0, 'Tomo restores canvas on zero max for ' + type);
    }
    for (const mark of ['tomo-cream@apply', 'tomo-hush@apply']) {
      for (let i = 0; i <= 6; i++) {
        const e = { type: mark, x: 450, y: FLOOR, color: '#E34D8D', max: .5, life: .5 - i * .07, age: i * .07 };
        assert.ok(drawStatusEffect(ctx, e), `Tomo status mark ${mark}`);
        assert.equal(depth, 0, 'Tomo restores canvas after ' + mark);
      }
    }
  }
}

// rupa: 卢帕。U: tray rush heals and grants energy on clean hit, cleared by jumping.
// I: polaroid shutter snap turns target into 跟班 and grants energy.
// O: breakout bold state boosts move speed and damage dealt while raising damage taken.
// L (125 气): Gibson SG bass rush + 4 slap/finale hits that knock down; bold state amplifies reach & finale.
{
  const rp = at('rupa');
  const data = ROSTER[rp];
  assert.ok(rp === at('tomo') + 1, '卢帕 follows 海老冢智');
  assert.ok(!data.hidden, 'a main-band member is public');
  assert.equal(SHORT_NAMES.rupa, '卢帕');
  const fresh = (p2x = 500) => {
    const g = newGame(rp, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  // U: tray rush hits grounded target, heals owner & adds meter; jumping clears it.
  {
    const { g, p1, p2 } = fresh(520);
    p1.hp = 800; p1.energy = 0;
    const hp = p2.hp;
    g.attack(p1, 2);
    run(g, .65);
    assert.ok(hp - p2.hp > 25 && p1.hp > 800 && p1.energy >= 16, 'U rush hits, heals, and grants meter');
  }
  {
    const { g, p1, p2 } = fresh(520);
    const hp = p2.hp;
    g.attack(p1, 2);
    run(g, .15);
    p2.y = FLOOR - 140; p2.vy = -120;
    run(g, .5);
    assert.equal(p2.hp, hp, 'jumping clears 特盛急送');
  }
  // I: polaroid shutter turns target into 跟班 and grants meter; noGain suppresses meter without crashing.
  {
    const { g, p1, p2 } = fresh(420);
    p1.energy = 0;
    const x0 = p1.x;
    g.attack(p1, 3);
    run(g, .45);
    assert.ok(hasStatus(p2, 'follow') && p1.energy >= 15 && p1.x > x0 + 60, 'I snap steps in, lays 跟班, and grants meter');

    const { g: g2, p1: q1 } = fresh(420);
    q1.energy = 0;
    q1.mods.push({ kind: 'noGain', left: 3 });
    g2.attack(q1, 3);
    run(g2, .45);
    assert.equal(q1.energy, 0, 'I snap respects noGain');
    assert.ok(!g2.texts.some(t => t.text.includes('气')), 'I snap does not show +气 text under noGain');
  }
  // O: breakout from stun, speeds up, raises damage dealt and damage taken.
  {
    const { g, p1, p2 } = fresh(390);
    p1.stun = .6;
    assert.ok(g.canAttack(p1, 4), 'O is a breakout');
    const hp = p2.hp;
    g.attack(p1, 4);
    run(g, .45);
    assert.ok(hp - p2.hp > 18, 'O radial burst lands');
    assert.ok(p1.sprint > 0 && p1.mods.some(m => m.kind === 'dmgDealt' && m.tag === 'rupa-bold') && p1.mods.some(m => m.kind === 'dmgTaken' && m.tag === 'rupa-bold'), 'O enters bold state');
  }
  // L: 4-hit melee bass combo knocks down; bold state amplifies finale damage.
  {
    const { g, p1, p2 } = fresh(520);
    p1.energy = p1.energyMax;
    const hp = p2.hp;
    let down = false;
    g.attack(p1, 5);
    for (let i = 0; i < 200; i++) { g.step(STEP); if (p2.knocked > 0) down = true; }
    const baseDmg = hp - p2.hp;
    assert.ok(down && baseDmg > 150, 'L melee bass lands 4-hit combo and knocks down: ' + baseDmg.toFixed(1));

    const { g: g2, p1: q1, p2: q2 } = fresh(580);
    q1.energy = q1.energyMax;
    q1.mods.push({ kind: 'look', left: 6, tag: 'rupa-bold', mark: 'rupa-bold' });
    q1.mods.push({ kind: 'dmgDealt', left: 6, v: .25, tag: 'rupa-bold' });
    const hp2 = q2.hp;
    g2.attack(q1, 5);
    run(g2, 1.5);
    assert.ok(hp2 - q2.hp > baseDmg + 30, 'bold state amplifies reach and damage');
  }
  // Canvas draw & restore check for all Rupa effects and status marks.
  {
    let depth = 0;
    const methods = new Map<string, (...args: unknown[]) => unknown>();
    const ctx = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
      get(o, key: string) {
        if (key in o) return o[key];
        if (!methods.has(key)) methods.set(key, (...args: unknown[]) => {
          for (const value of args) if (typeof value === 'number') assert.ok(Number.isFinite(value), `Rupa ${key} stays finite`);
          if (key === 'save') depth++;
          if (key === 'restore') depth--;
          if (key === 'arc') assert.ok(Number(args[2]) >= 0, 'Rupa arc radius');
          if (key === 'ellipse') assert.ok(Number(args[2]) >= 0 && Number(args[3]) >= 0, 'Rupa ellipse radii');
          if (key === 'createLinearGradient' || key === 'createRadialGradient') return { addColorStop() {} };
        });
        return methods.get(key);
      },
    }) as unknown as CanvasRenderingContext2D;
    const seen = new Set<string>();
    for (const slot of [2, 3, 4, 5]) {
      const { g, p1 } = fresh(430);
      p1.energy = p1.energyMax;
      g.attack(p1, slot);
      for (let i = 0; i < 200; i++) {
        g.step(STEP);
        for (const e of g.effects) if (e.type.startsWith('rupa-') && !e.type.includes('@')) seen.add(e.type);
      }
    }
    for (const lite of [false, true]) for (const dir of [-1, 1]) for (const type of seen) {
      for (let i = 0; i <= 10; i++) {
        const e = { type, x: 450, y: FLOOR, color: '#EEDA01', max: 1.5, life: 1.5 - i * .12, age: i * .12, radius: 181, dir, n: i % 3 };
        assert.ok(drawRupaFx(ctx, e, lite), `Rupa draws ${type}`);
        assert.equal(depth, 0, 'Rupa restores canvas after ' + type);
      }
      const zero = { type, x: 450, y: FLOOR, color: '#EEDA01', max: 0, life: 0, age: 0, radius: 181, dir, n: 0 };
      assert.ok(drawRupaFx(ctx, zero, lite), `Rupa handles zero max cleanly for ${type}`);
      assert.equal(depth, 0, 'Rupa restores canvas on zero max for ' + type);
    }
    const e = { type: 'rupa-fan@apply', x: 450, y: FLOOR, color: '#EEDA01', max: .5, life: .25, age: .25 };
    assert.ok(drawStatusEffect(ctx, e), 'Rupa status mark rupa-fan@apply');
    assert.equal(depth, 0, 'Rupa restores canvas after rupa-fan@apply');
    const dummyBody = { ...fresh().p2, mods: [{ kind: 'follow' as const, left: 1.5, mark: 'rupa-fan' }, { kind: 'look' as const, left: 4, tag: 'rupa-bold', mark: 'rupa-bold' }] };
    drawStatusAuras(ctx, dummyBody, .5);
    assert.equal(depth, 0, 'Rupa restores canvas after status auras');
  }
}

// kaoru: 濑田薰。U leaps at the spot chosen at take-off, faints at the top and drops on it (knockdown; walking out of
// the shadow clears it); I is a slow petal vortex that leaves 混乱, and a second one while still muddled adds a finger
// snap; O is a counter (a melee swing at her is taken by her fans, who stampede the swinger; nobody swings and they
// swoon, +15 气; 千圣 only gets half); L (100 气) shuts a giant rose round them, four petal cuts and a burst.
{
  const ka = at('kaoru');
  const data = ROSTER[ka];
  assert.ok(ka === at('kokoro') + 1, '濑田薰 sits with HHW, after 心');
  assert.equal(SHORT_NAMES.kaoru, '薰');
  assert.ok(data.view.kind === 'sprite' && data.view.height === 191 && data.view.extras?.includes('/sprites/kaoru/fans.png'), 'Kaoru uses a 191 px sprite height and preloads the fans');
  const fresh = (p2x = 520, foe = at('test-heavy')) => {
    const g = newGame(ka, foe); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  // U: the drop lands where the shadow was and knocks down; she lies a moment, then is back on her feet
  {
    const { g, p1, p2 } = fresh(560);
    const hp = p2.hp;
    g.attack(p1, 2);
    let down = false, high = FLOOR, lay = false;
    for (let i = 0; i < 300; i++) { g.step(STEP); high = Math.min(high, p1.y); if (p2.knocked > 0) down = true; if (p1.attack?.mode === 4) lay = true; }
    assert.ok(hp - p2.hp > 20 && down, 'the faint drops on them and knocks down: ' + (hp - p2.hp).toFixed(1));
    assert.ok(high < FLOOR - 200 && lay && p1.y === FLOOR && !p1.attack, 'up high, flat on the floor, then done');
  }
  {
    const { g, p1, p2 } = fresh(560);
    const hp = p2.hp;
    g.attack(p1, 2);
    run(g, .35);
    p2.x = 900;
    run(g, 2);
    assert.equal(hp, p2.hp, 'walking out of the shadow clears the drop');
  }
  // I: 混乱; a second one while still muddled adds the snap
  {
    const { g, p1, p2 } = fresh(520);
    let hp = p2.hp;
    g.attack(p1, 3);
    run(g, 1.6);
    const first = hp - p2.hp;
    assert.ok(first > 10 && p2.mods.some(m => m.kind === 'confuse' && m.left > 0), 'the quote lands and muddles them: ' + first.toFixed(1));
    hp = p2.hp;
    p1.cooldowns[3] = 0; p2.x = 420;
    g.attack(p1, 3);
    run(g, 1.4);
    assert.ok(hp - p2.hp > first + 6, 'still muddled: the snap adds to the second one: ' + (hp - p2.hp).toFixed(1));
  }
  // O: a swing at her is taken by the fans; nobody swings and they swoon for 气; 千圣 gets half
  const counter = (foe: number) => {
    const { g, p1, p2 } = fresh(370, foe);
    const hp1 = p1.hp, hp2 = p2.hp;
    g.attack(p1, 4);
    run(g, .2);
    g.attack(p2, 0);
    run(g, 1.6);
    assert.equal(p1.hp, hp1, 'she takes no damage from the swing');
    return hp2 - p2.hp;
  };
  const full = counter(at('test-heavy'));
  assert.ok(full > 18, 'the fans stampede the swinger: ' + full.toFixed(1));
  const shy = counter(at('chisato'));
  assert.ok(shy > 0 && shy < full * .7, '千圣 is the one they will not charge: ' + shy.toFixed(1));
  {
    const { g, p1 } = fresh(800);
    p1.energy = 0;
    g.attack(p1, 4);
    run(g, 1.6);
    assert.ok(p1.energy >= 15, 'nobody swings: they swoon and she gains 气 (' + p1.energy + ')');
  }
  // L: the rose shuts on them, cuts and the burst knock down; stepping out of the bloom clears it
  {
    const { g, p1, p2 } = fresh(440);
    p1.energy = 200;
    const hp = p2.hp;
    g.attack(p1, 5);
    let down = false;
    for (let i = 0; i < 400; i++) { g.step(STEP); if (p2.knocked > 0) down = true; }
    assert.ok(hp - p2.hp > 45 && down, 'the rose closes, the petals cut, the burst knocks down: ' + (hp - p2.hp).toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh(440);
    p1.energy = 200;
    const hp = p2.hp;
    g.attack(p1, 5);
    run(g, .5);
    p2.x = 900;
    run(g, 3);
    assert.equal(hp, p2.hp, 'out of the bloom before it shuts: nothing');
  }
  // Every picture draws and restores the canvas.
  {
    let depth = 0;
    const methods = new Map<string, (...args: unknown[]) => unknown>();
    const ctx = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
      get(o, key: string) {
        if (key in o) return o[key];
        if (!methods.has(key)) methods.set(key, (...args: unknown[]) => {
          for (const value of args) if (typeof value === 'number') assert.ok(Number.isFinite(value), `Kaoru ${key} stays finite`);
          if (key === 'save') depth++;
          if (key === 'restore') depth--;
          if (key === 'arc') assert.ok(Number(args[2]) >= 0, 'Kaoru arc radius');
          if (key === 'ellipse') assert.ok(Number(args[2]) >= 0 && Number(args[3]) >= 0, 'Kaoru ellipse radii');
          if (key === 'createLinearGradient' || key === 'createRadialGradient') return { addColorStop() {} };
        });
        return methods.get(key);
      },
    }) as unknown as CanvasRenderingContext2D;
    const seen = new Set<string>();
    for (const [slot, x, foe] of [[2, 560, at('test-heavy')], [3, 520, at('test-heavy')], [4, 800, at('test-heavy')], [5, 440, at('chisato')]] as const) {
      const { g, p1 } = fresh(x, foe);
      p1.energy = 200;
      g.attack(p1, slot);
      for (let i = 0; i < 360; i++) {
        g.step(STEP);
        for (const e of g.effects) if (e.type.startsWith('kaoru-') && !e.type.includes('@')) seen.add(e.type);
        for (const p of g.projectiles) if (p.fx === 'kaoru-quote') { assert.ok(drawKaoruShot(ctx, p, false), 'the quote draws'); assert.equal(depth, 0); }
      }
    }
    for (const type of ['flip', 'mark', 'birds', 'faint', 'land', 'pose', 'fans', 'swoon', 'spot', 'rose', 'snap', 'storm', 'bloom', 'blush']) {
      assert.ok(seen.has('kaoru-' + type), 'her moves spawn kaoru-' + type);
    }
    seen.add('kaoru-rush'); seen.add('kaoru-shy');
    for (const lite of [false, true]) for (const dir of [-1, 1]) for (const type of seen) {
      for (let i = 0; i <= 24; i++) {
        const e = { type, x: 450, y: FLOOR, color: '#AA33CC', max: 1.3, life: 1.3 - i * 1.3 / 24, radius: 120, dir, n: i % 4, hit: i % 2 === 0, t0: .3, tx: 120 * dir, ox: 8 * dir };
        assert.ok(drawKaoruFx(ctx, e, lite), `Kaoru draws ${type}`);
        assert.equal(depth, 0, 'Kaoru restores the canvas after ' + type);
      }
    }
  }
}

// maya: 大和麻弥。U alternates: odd casts send the 呼嘿嘿 wave that roots ~0.8 s in 'maya-shiver', even casts the 哦吼吼
// fan that knocks down; I is a grab that talks at them for two seconds and leaves 沉默 ('maya-gearhead'); O sends Leo
// along the floor (knockdown, a jump clears him) while she leaps back with invuln and bows on landing; L (150 气) puts
// up the console, the bass wave catches a body (a guard or a jump stops it), then nine beats, the last knocks down.
{
  const ma = at('maya');
  const data = ROSTER[ma];
  assert.ok(ma === at('chisato') + 1, '大和麻弥 sits with Pastel*Palettes, after 千圣');
  assert.equal(SHORT_NAMES.maya, '麻弥');
  assert.ok(data.skills[3].superArmor, '器材宅讲座 wears 霸体');
  assert.ok(data.skills[2].superArmor && data.skills[2].cd === 4, '双调怪笑 wears 霸体 on a 4 s cooldown');
  assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes('/sprites/maya/leo.png') && data.view.extras.includes('/sprites/maya/console.png'), 'Leo and the console are preloaded pictures');
  assert.ok(!!STATUS_MARKS['maya-shiver'] && !!STATUS_MARKS['maya-gearhead'], 'her 定身 and 沉默 looks are registered');
  const fresh = (p2x = 520) => {
    const g = newGame(ma, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  // U: the first cast roots in the shiver, the second knocks down; the movelist colour follows
  {
    const { g, p1, p2 } = fresh(560);
    assert.equal(RIMI_SCRIPTS['maya-laugh'] && SLOT_TINTS['maya-laugh']?.(p1), '#99DD88', 'the first laugh is the green one');
    g.attack(p1, 2);
    let held = 0, look = false;
    for (let i = 0; i < 240; i++) { g.step(STEP); if (p2.root > 0) { held += STEP; if (p2.rootMark === 'maya-shiver') look = true; } }
    assert.ok(held > .6 && held < 1, '呼嘿嘿 roots about 0.8 s: ' + held.toFixed(2));
    assert.ok(look, 'in the shiver');
    assert.equal(SLOT_TINTS['maya-laugh']?.(p1), '#ffa8c8', 'the next laugh is the pink one');
    p1.cooldowns[2] = 0;
    p2.x = p1.x + 150; p2.root = 0;
    const hp = p2.hp;
    g.attack(p1, 2);
    let down = false;
    for (let i = 0; i < 120; i++) { g.step(STEP); if (p2.knocked > 0) down = true; }
    assert.ok(down && hp - p2.hp > 15, '哦吼吼 knocks down: ' + (hp - p2.hp).toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh(560);
    const hp = p2.hp;
    g.attack(p1, 2);
    run(g, .25);
    p2.vy = -720;
    run(g, .9);
    assert.equal(hp, p2.hp, 'a jump clears the wave');
  }
  // I: talked at, five ticks, then 沉默 for about 3 s
  {
    const { g, p1, p2 } = fresh(390);
    const hp = p2.hp;
    g.attack(p1, 3);
    let quiet = 0;
    for (let i = 0; i < 840; i++) { g.step(STEP); if (p2.mods.some(m => m.kind === 'silence' && m.left > 0 && m.mark === 'maya-gearhead')) quiet += STEP; }
    assert.ok(hp - p2.hp > 14 && hp - p2.hp < 22, 'five ticks of 4 (the 重装样本 shrugs some off): ' + (hp - p2.hp).toFixed(1));
    assert.ok(quiet > 2.8 && quiet < 3.3, 'silenced about 3 s after the talk: ' + quiet.toFixed(2));
  }
  // O: she leaps back untouchable, Leo knocks them down, she bows on the floor
  {
    const { g, p1, p2 } = fresh(620);
    const x0 = p1.x, hp = p2.hp;
    g.attack(p1, 4);
    run(g, .2);
    assert.ok(p1.invuln > 0 && p1.y < FLOOR - 5, 'the startled leap is in the air and untouchable');
    let down = false, bowed = false;
    for (let i = 0; i < 240; i++) { g.step(STEP); if (p2.knocked > 0) down = true; if (p1.attack?.mode === 2) bowed = true; }
    assert.ok(p1.x < x0 - 120, 'she lands well back: ' + (x0 - p1.x).toFixed(0));
    assert.ok(bowed && p1.y >= FLOOR - .5, 'and bows on the floor');
    assert.ok(down && hp - p2.hp > 20, 'Leo knocks them down: ' + (hp - p2.hp).toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh(620);
    const hp = p2.hp;
    g.attack(p1, 4);
    run(g, .15);
    p2.vy = -760;
    run(g, .5);
    assert.equal(hp, p2.hp, 'a jump clears Leo');
  }
  // L: 150 气; the bass wave catches, nine beats, knocked down; a guard turns the wave and nothing follows
  {
    const { g, p1, p2 } = fresh();
    assert.equal(p1.energyMax, 150);
    p1.energy = 149;
    assert.equal(g.attack(p1, 5), false, '149 energy cannot cast the show');
    p1.energy = 150;
    const hp = p2.hp;
    assert.equal(g.attack(p1, 5), true, '150 energy casts the show');
    let down = false;
    for (let i = 0; i < 600; i++) { g.step(STEP); if (p2.knocked > 0) down = true; }
    assert.ok(down && hp - p2.hp > 140, 'nine beats and the spark fall: ' + (hp - p2.hp).toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh();
    p1.energy = 150;
    const hp = p2.hp;
    g.attack(p1, 5);
    for (let i = 0; i < 600; i++) { p2.blocking = true; g.step(STEP); }
    assert.ok(hp - p2.hp < 20, 'a guard stops the wave and the show plays to an empty stage: ' + (hp - p2.hp).toFixed(1));
  }
  {
    // The thump shoves a close foe back without holding them; guarding the moment the stun ends is in time.
    const { g, p1, p2 } = fresh(380);
    p1.energy = 150;
    const x0 = p2.x, hp = p2.hp;
    g.attack(p1, 5);
    run(g, .35);
    assert.ok(p2.x > x0 + 90, 'the thump shoves them back: ' + (p2.x - x0).toFixed(0));
    for (let i = 0; i < 600; i++) { if (p2.stun <= 0) p2.blocking = true; g.step(STEP); }
    assert.ok(hp - p2.hp < 20, 'a guard after the shove stops the show: ' + (hp - p2.hp).toFixed(1));
  }
  // Every picture draws and restores the canvas, and every effect her moves spawn is one of hers.
  {
    let depth = 0;
    const methods = new Map<string, (...args: unknown[]) => unknown>();
    const ctx = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
      get(o, key: string) {
        if (key in o) return o[key];
        if (!methods.has(key)) methods.set(key, (...args: unknown[]) => {
          for (const value of args) if (typeof value === 'number') assert.ok(Number.isFinite(value), `Maya ${key} stays finite`);
          if (key === 'save') depth++;
          if (key === 'restore') depth--;
          if (key === 'arc') assert.ok(Number(args[2]) >= 0, 'Maya arc radius');
          if (key === 'ellipse') assert.ok(Number(args[2]) >= 0 && Number(args[3]) >= 0, 'Maya ellipse radii');
          if (key === 'createLinearGradient' || key === 'createRadialGradient') return { addColorStop() {} };
        });
        return methods.get(key);
      },
    }) as unknown as CanvasRenderingContext2D;
    const seen = new Set<string>();
    const shots = new Set<string>();
    for (const slot of [2, 2, 3, 4, 5]) {
      const { g, p1, p2 } = fresh(slot === 3 ? 390 : 520);
      p1.energy = 200;
      if (slot === 2 && seen.has('maya-glint')) addMod(p1, 'laugh', 999, { v: 1 });
      g.attack(p1, slot);
      for (let i = 0; i < 600; i++) {
        g.step(STEP);
        for (const e of g.effects) if (e.type.startsWith('maya-') && !e.type.includes('@')) seen.add(e.type);
        for (const p of g.projectiles) if (p.fx.startsWith('maya-')) shots.add(p.fx);
      }
      void p2;
    }
    for (const type of ['glint', 'ohoho', 'orbit', 'chatter', 'sparkle-eyes', 'tick', 'steam', 'startle', 'bark', 'pounce', 'leo-off', 'sweat', 'dim', 'stagewave', 'repel', 'console', 'faders', 'bass', 'beam', 'laser', 'co2', 'spark', 'confetti']) {
      assert.ok(seen.has('maya-' + type), 'her moves spawn maya-' + type);
    }
    assert.ok(shots.has('maya-laugh') && shots.has('maya-leo-dog'), 'the wave and Leo fly as shots');
    for (const lite of [false, true]) for (const dir of [-1, 1]) for (const type of seen) {
      for (let i = 0; i <= 24; i++) {
        const e = { type, x: 450, y: FLOOR - 90, color: '#99DD88', max: 1.3, life: 1.3 - i * 1.3 / 24, age: i * .05, radius: 190, dir, n: i % 3 };
        assert.ok(drawMayaFx(ctx, e, lite), `Maya draws ${type}`);
        assert.equal(depth, 0, 'Maya restores the canvas after ' + type);
      }
    }
    for (const fx of shots) for (let i = 0; i <= 12; i++) {
      const p = { fx, x: 450, y: FLOOR - 90, vx: i % 2 ? 400 : -400, vy: 0, life: 1.2 - i * .1, age: i * .1 } as unknown as Parameters<typeof drawMayaShot>[1];
      assert.ok(drawMayaShot(ctx, p, undefined, i % 2 === 0), 'Maya draws the shot ' + fx);
      assert.equal(depth, 0, 'Maya restores the canvas after the shot ' + fx);
    }
  }
}

// hagumi: 北泽育美。U sprints to the wall and back, through a body each way (霸体, ground only); I pitches a hot
// croquette that 烧焦s, and a miss lies on the floor for her to eat (HP + 气); O rides 米歇尔 and runs them over
// (knocked down, ground only); L rains croquettes on a patch (eight hits) and buries them under a giant one.
{
  const hg = at('hagumi');
  const data = ROSTER[hg];
  assert.ok(hg === at('kaoru') + 1 && hg === at('kanon') - 1, '北泽育美 sits with HHW, between 薰 and 花音');
  assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes('/sprites/hagumi/croquette.png') && data.view.extras.includes('/sprites/misaki/michelle.png'), 'the croquette and 米歇尔 are preloaded pictures');
  assert.ok(data.skills[2].superArmor && data.skills[4].superArmor && data.skills[5].superArmor, 'U, O and L wear 霸体');
  const fresh = (p2x = 520) => {
    const g = newGame(hg, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  // U: there and back, a hit each way, home again
  {
    const { g, p1, p2 } = fresh(520);
    const hp = p2.hp;
    g.attack(p1, 2);
    let hits = 0, last = p2.hp;
    for (let i = 0; i < 300; i++) { g.step(STEP); if (p2.hp < last - .5) hits++; last = p2.hp; }
    assert.ok(hits >= 2 && hp - p2.hp > 35, 'the run hits on the way out and on the way back: ' + hits + ', ' + (hp - p2.hp).toFixed(1));
    assert.ok(Math.abs(p1.x - 300) < 90, 'she comes back to where she set off: ' + p1.x.toFixed(0));
    assert.equal(p1.attack, null, 'the run is over');
  }
  {
    const { g, p1, p2 } = fresh(520);
    const hp = p2.hp;
    g.attack(p1, 2);
    for (let i = 0; i < 300; i++) { p2.y = FLOOR - 160; p2.vy = 0; g.step(STEP); }
    assert.equal(hp, p2.hp, 'a body in the air is not run through');
  }
  // I: a hit 烧焦s; a miss lies on the floor and she eats it
  {
    const { g, p1, p2 } = fresh(560);
    g.attack(p1, 3);
    let burnt = false;
    for (let i = 0; i < 180; i++) { g.step(STEP); if (hasStatus(p2, 'burn')) burnt = true; }
    assert.ok(burnt, 'the croquette 烧焦s');
  }
  {
    const { g, p1, p2 } = fresh(120);
    g.attack(p1, 3);
    run(g, 1.4);
    const lying = g.projectiles.find(p => p.fx === 'hagumi-croquette' && p.settled);
    assert.ok(lying, 'a miss lies on the floor');
    assert.ok(lying!.x > 700, 'about two thirds of the stage away: ' + lying!.x.toFixed(0));
    p1.hp = 500;
    const energy = p1.energy;
    p1.x = lying!.x;
    run(g, .1);
    assert.ok(p1.hp >= 529 && p1.energy >= energy + 9, 'eating it gives HP and 气: ' + p1.hp + ', ' + p1.energy);
    assert.ok(!g.projectiles.some(p => p.fx === 'hagumi-croquette' && p.life > 0), 'and it is gone');
    void p2;
  }
  // O: 米歇尔 carries her into them, knocked down; she lands again
  {
    const { g, p1, p2 } = fresh(560);
    const hp = p2.hp;
    g.attack(p1, 4);
    let down = false, high = 0, bear = false;
    for (let i = 0; i < 300; i++) {
      g.step(STEP);
      if (p2.knocked > 0) down = true;
      high = Math.max(high, FLOOR - p1.y);
      if (g.effects.some(e => e.type === 'hagumi-michelle')) bear = true;
    }
    assert.ok(bear, '米歇尔 shows up');
    assert.ok(down && hp - p2.hp > 30, 'the charge knocks them down: ' + (hp - p2.hp).toFixed(1));
    assert.ok(high > 50, 'she rides up on its back: ' + high.toFixed(0));
    assert.equal(p1.y, FLOOR, 'and hops down to the floor');
  }
  // L: eight drops and the giant one; walking out of the patch dodges it
  {
    const { g, p1, p2 } = fresh(560);
    p1.energy = p1.energyMax;
    const hp = p2.hp;
    assert.equal(p1.energy, 180, 'the meter caps at 180');
    assert.equal(g.attack(p1, 5), true, '180 气 casts 可乐饼盛情难却');
    let down = false, pile = false, hits = 0, last = p2.hp;
    for (let i = 0; i < 480; i++) {
      g.step(STEP);
      if (p2.hp < last - .5) hits++;
      last = p2.hp;
      if (p2.knocked > 0) down = true;
      if (g.effects.some(e => e.type === 'hagumi-pile')) pile = true;
    }
    assert.ok(hits >= 9 && down && pile && hp - p2.hp > 150, 'the rain and the giant one land and bury them: ' + hits + ', ' + (hp - p2.hp).toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh(560);
    p1.energy = p1.energyMax;
    const hp = p2.hp;
    g.attack(p1, 5);
    run(g, .6);
    for (let i = 0; i < 480; i++) { p2.x = 900; g.step(STEP); }
    assert.equal(hp, p2.hp, 'out of the patch, nothing lands');
  }
  // Every picture draws and restores the canvas, and every effect her moves spawn is one of hers.
  {
    let depth = 0;
    const methods = new Map<string, (...args: unknown[]) => unknown>();
    const ctx = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
      get(o, key: string) {
        if (key in o) return o[key];
        if (!methods.has(key)) methods.set(key, (...args: unknown[]) => {
          for (const value of args) if (typeof value === 'number') assert.ok(Number.isFinite(value), `Hagumi ${key} stays finite`);
          if (key === 'save') depth++;
          if (key === 'restore') depth--;
          if (key === 'arc') assert.ok(Number(args[2]) >= 0, 'Hagumi arc radius');
          if (key === 'ellipse') assert.ok(Number(args[2]) >= 0 && Number(args[3]) >= 0, 'Hagumi ellipse radii');
          if (key === 'createLinearGradient' || key === 'createRadialGradient') return { addColorStop() {} };
        });
        return methods.get(key);
      },
    }) as unknown as CanvasRenderingContext2D;
    const seen = new Set<string>();
    for (const [slot, x] of [[2, 520], [3, 560], [3, 120], [4, 560], [5, 560]] as const) {
      const { g, p1 } = fresh(x);
      p1.energy = p1.energyMax;
      g.attack(p1, slot);
      for (let i = 0; i < 480; i++) {
        g.step(STEP);
        if (i === 200 && slot === 3 && x === 120) { const c = g.projectiles.find(p => p.settled); if (c) p1.x = c.x; }
        for (const e of g.effects) if (e.type.startsWith('hagumi-') && !e.type.endsWith('@expire')) seen.add(e.type);
      }
    }
    for (const type of ['kick', 'crow', 'speed', 'dust', 'skid', 'bump', 'pitch', 'crumbs', 'plop', 'munch', 'call', 'michelle', 'hop', 'sweat', 'michelle-off', 'shop', 'rain', 'bonk', 'giant', 'thud', 'pile']) {
      assert.ok(seen.has('hagumi-' + type), 'her moves spawn hagumi-' + type);
    }
    for (const lite of [false, true]) for (const dir of [-1, 1]) for (const type of seen) {
      for (let i = 0; i <= 24; i++) {
        const e = { type, x: 450, y: FLOOR, color: '#FF9922', max: 1.3, life: 1.3 - i * 1.3 / 24, age: i * .05, radius: 165, dir, n: i % 3, hit: i % 2 === 0, t0: .4 };
        assert.ok(drawHagumiFx(ctx, e, lite), `Hagumi draws ${type}`);
        assert.equal(depth, 0, 'Hagumi restores the canvas after ' + type);
      }
    }
    const { g } = fresh(560);
    for (const settled of [false, true]) for (let i = 0; i <= 12; i++) {
      const p = { owner: 0, x: 400, y: settled ? FLOOR - 8 : 360, vx: settled ? 0 : 820, vy: 0, life: 4 - i * .33, age: i * .1, skill: ROSTER[hg].skills[3], color: '#ffc75a', radius: 14, size: 44, fx: 'hagumi-croquette', attack: null as never, hit: new Set<number>(), trail: [{ x: 380, y: 360 }, { x: 390, y: 360 }], settled, face: 1 as const };
      assert.ok(drawHagumiShot(ctx, p, i % 2 === 0), 'Hagumi draws the croquette');
      assert.equal(depth, 0, 'Hagumi restores the canvas after the croquette');
    }
    void g;
  }
}

// Stage light must add energy at crossings, and illuminate only the casting fighter's silhouette.
{
  const modes: string[] = [];
  const stack: string[] = [];
  const bottoms: number[] = [];
  let matrix: number[] = [];
  const ctx = new Proxy({ globalAlpha: 1, globalCompositeOperation: 'source-over' } as Record<string, unknown>, {
    get(o, key: string) {
      if (key in o) return o[key];
      if (key === 'save') return () => stack.push(String(o.globalCompositeOperation));
      if (key === 'restore') return () => { o.globalCompositeOperation = stack.pop()!; };
      if (key === 'transform') return (...values: number[]) => { matrix = values; };
      if (key === 'drawImage') return (im: HTMLCanvasElement, x: number, _y: number, w: number, h: number) => {
        if (im.width !== 64 || im.height !== 256) return;
        for (const edge of [x, x + w]) bottoms.push(matrix[1] * edge + matrix[3] * h + matrix[5]);
        assert.ok(Number(o.globalAlpha) <= .3, 'five-colour beams have no overbright core');
      };
      return () => {};
    },
    set(o, key: string, value) {
      if (key === 'globalCompositeOperation') modes.push(String(value));
      o[key] = value; return true;
    },
  }) as unknown as CanvasRenderingContext2D;
  const previousDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const bakeContext = new Proxy({}, { get: (_o, key) => key === 'createLinearGradient' || key === 'createRadialGradient'
    ? () => ({ addColorStop() {} }) : () => {} });
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: () => ({ getContext: () => bakeContext }) } });
  try {
    for (const lite of [false, true]) for (const dir of [-1, 1]) for (const elapsed of [0, .1, .45, .9]) {
      modes.length = 0; bottoms.length = 0;
      drawTokoFx(ctx, { type: 'toko-five', x: 300, y: FLOOR, color: '#EE6666', max: .9, life: .9 - elapsed, dir }, lite);
      assert.ok(modes.length > 0 && modes.every(mode => mode === 'lighter'), 'five lights never paint over earlier light');
      assert.equal(ctx.globalCompositeOperation, 'source-over', 'light blend does not leak to later effects');
      assert.equal(bottoms.length, 10, 'five ordinary beams, each with two bottom corners');
      assert.ok(bottoms.every(y => Math.abs(y - FLOOR) < 1e-9), 'both bottom corners meet the floor at every sweep angle');
    }
  } finally {
    if (previousDocument) Object.defineProperty(globalThis, 'document', previousDocument);
    else Reflect.deleteProperty(globalThis, 'document');
  }
  const g = newGame(at('toko'), at('test-heavy')); dummy(g);
  const f = g.fighters[0];
  const paints: { alpha: number; tint?: string; rim?: string; mode: string }[] = [];
  const view: Parameters<typeof drawTokoSoloLight>[2] = {
    draw(c, _f, _x, _y, alpha, tint, rim) { paints.push({ alpha, tint, rim, mode: c.globalCompositeOperation }); },
  };
  drawTokoSoloLight(ctx, f, view, FLOOR, 1);
  assert.equal(paints.length, 0, 'idle body has no super lighting');
  f.energy = 200; assert.ok(g.attack(f, 5), 'Toko starts her super');
  f.attack!.t = 1;
  drawTokoSoloLight(ctx, f, view, FLOOR, 1);
  assert.ok(paints.some(p => p.rim && p.alpha > .25 && p.alpha < .5), 'casting body gets a restrained silhouette rim');
  assert.ok(paints.some(p => p.tint && p.alpha > .1 && p.alpha < .2), 'body light stays subtle enough to read the costume');
  assert.ok(paints.every(p => p.mode === 'screen'), 'body light preserves the underlying sprite detail');
  assert.equal(ctx.globalCompositeOperation, 'source-over');
}

// toko: 桐谷透子。U lunges, an arm round their shoulders and one flash: 定身, and her own damage up for a while; I is her own
// muddy note (减速 in the 'toko-mud' look, through a guard too) and then 纱夜's arrow from behind her; O is the laugh —
// 脆弱 on whoever stands in front, a jump clears it; L is a pillar from the sky, three floor waves a jump clears, and
// the five colours that knock down, on a guard plan that breaks at the fourth beat.
{
  const ti = at('toko');
  const data = ROSTER[ti];
  assert.ok(ti === at('mashiro') + 1, '桐谷透子 sits with Morfonica, after 真白');
  assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes('/sprites/sayo/special.png'), "纱夜's sheet is preloaded for 师父示范一下");
  assert.ok(!!STATUS_MARKS['toko-mud'], 'her 减速 look is registered');
  const fresh = (p2x = 520) => {
    const g = newGame(ti, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  const live = (f: { mods: { kind: string; left: number; mark?: string; tag?: string }[] }, kind: string, tag?: string) =>
    f.mods.some(m => m.kind === kind && m.left > 0 && (tag == null || m.tag === tag || m.mark === tag));
  // U: the picture
  {
    const { g, p1, p2 } = fresh(380);
    const hp = p2.hp;
    g.attack(p1, 2);
    let rooted = false, framed = false;
    for (let i = 0; i < 240; i++) {
      g.step(STEP);
      if (p2.root > 0) rooted = true;
      if (g.effects.some(e => e.type === 'toko-frame' && e.n === 1)) framed = true;
    }
    assert.ok(hp - p2.hp > 15, 'the flash lands: ' + (hp - p2.hp).toFixed(1));
    assert.ok(rooted && framed, 'they are held in the frame');
    assert.ok(live(p1, 'dmgDealt', 'toko-hype'), 'and she is worth more for a while');
  }
  {
    const { g, p1, p2 } = fresh(900);
    const hp = p2.hp;
    g.attack(p1, 2);
    run(g, 1.2);
    assert.equal(p2.hp, hp, 'out of reach the picture is of thin air');
    assert.ok(!live(p1, 'dmgDealt', 'toko-hype'), 'and nothing trends');
    assert.equal(p1.attack, null, 'she is free again');
  }
  // I: the mud, then the arrow
  {
    const { g, p1, p2 } = fresh(440);
    const hp = p2.hp;
    g.attack(p1, 3);
    let slowed = false, arrow = false, master = false;
    for (let i = 0; i < 300; i++) {
      g.step(STEP);
      if (live(p2, 'slow', 'toko-mud')) slowed = true;
      if (g.projectiles.some(p => p.fx === 'arrow' && p.owner === p1.id)) arrow = true;
      if (g.effects.some(e => e.type === 'toko-master')) master = true;
    }
    assert.ok(slowed, 'the muddy note sticks');
    assert.ok(master && arrow, '纱夜 steps in and shoots');
    assert.ok(hp - p2.hp > 30, 'both land: ' + (hp - p2.hp).toFixed(1));
  }
  // O: the laugh
  {
    const { g, p1, p2 } = fresh(480);
    g.attack(p1, 4);
    let frail = 0;
    for (let i = 0; i < 120; i++) { g.step(STEP); frail = Math.max(frail, p2.frail); }
    assert.ok(frail > 3.5 && Math.abs(p2.frailBonus - .25) < 1e-9, 'whoever is laughed at is 脆弱: ' + frail.toFixed(2));
    assert.ok(g.effects.some(e => e.type === 'toko-crack' && e.follow === p2.id), 'with the cracked shield over their head');
  }
  {
    const { g, p1, p2 } = fresh(480);
    const hp = p2.hp;
    g.attack(p1, 4);
    for (let i = 0; i < 120; i++) { if (i === 8) p2.vy = -720; g.step(STEP); }
    assert.equal(p2.hp, hp, 'a jump clears the laugh');
  }
  // L: the pillar, the waves, the five
  {
    const { g, p1 } = fresh();
    assert.equal(p1.energyMax, 120);
    p1.energy = 119;
    assert.equal(g.attack(p1, 5), false, '119 energy cannot cast it');
    p1.energy = 120;
    assert.equal(g.attack(p1, 5), true, '120 energy casts it');
  }
  const ult = (mode: 'stand' | 'jump' | 'block') => {
    const { g, p1, p2 } = fresh();
    if (mode === 'block') { g.keyDown('ArrowDown'); run(g, .1); }
    p1.energy = p1.energyMax;
    const hp = p2.hp;
    g.attack(p1, 5);
    let down = false, broke = false;
    for (let i = 0; i < 420; i++) {
      // Up through the three waves: in the air from just after the pillar until just after the last one.
      if (mode === 'jump' && (i === 96 || i === 138)) p2.vy = -720;
      g.step(STEP);
      if (p2.knocked > 0) down = true;
      if (p2.guardBroken > 0) broke = true;
    }
    return { dmg: hp - p2.hp, down, broke };
  };
  const plain = ult('stand'), hop = ult('jump'), held = ult('block');
  assert.ok(plain.down && plain.dmg > 90, 'all five beats land and knock down: ' + plain.dmg.toFixed(1));
  assert.ok(hop.down && hop.dmg < plain.dmg - 15, 'a jump clears waves, not the sky or the five: ' + hop.dmg.toFixed(1) + ' / ' + plain.dmg.toFixed(1));
  assert.ok(held.broke && held.down && held.dmg < plain.dmg, 'a held guard breaks on the last wave and the five land: ' + held.dmg.toFixed(1));
}

// nanami: 广町七深。U creeps in a bush and jumps out: 定身 in the 'nanami-fright' look, through a guard, ground only; I drops
// a crane claw on the shadow — whoever is still on it is lifted and dropped (knocked down), walking off dodges; O is a slow
// string of bubbles — 混乱 in the 'nanami-weird' look, a guard stops it; L is four floor strokes a jump clears and the
// butterfly that knocks down, on a guard plan that breaks at the fourth stroke; after it, J / K hit harder (全是 GOOD).
{
  const ni = at('nanami');
  const data = ROSTER[ni];
  assert.ok(ni === at('toko') + 1 && ni === at('tsukushi') - 1, '广町七深 sits with Morfonica, between 透子 and 筑紫');
  assert.ok(data.genius, 'the official site writes her as a genius');
  assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes('/sprites/nanami/bush.png') && data.view.extras.includes('/sprites/nanami/claw.png'), 'the bush and the claw are preloaded pictures');
  for (const m of ['nanami-weird', 'nanami-fright', 'nanami-genius']) assert.ok(!!STATUS_MARKS[m], m + ' look is registered');
  const fresh = (p2x = 520) => {
    const g = newGame(ni, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  const live = (f: { mods: { kind: string; left: number; mark?: string }[] }, kind: string, mark?: string) =>
    f.mods.some(m => m.kind === kind && m.left > 0 && (mark == null || m.mark === mark));
  // U: the bush creeps up and the scare roots them, guard or not; a body in the air is not scared
  for (const guard of [false, true]) {
    const { g, p1, p2 } = fresh(470);
    if (guard) { g.keyDown('ArrowDown'); run(g, .1); }
    const hp = p2.hp;
    g.attack(p1, 2);
    let rooted = false, bush = false, hidden = false;
    for (let i = 0; i < 220; i++) {
      g.step(STEP);
      if (p2.root > 0 && p2.rootMark === 'nanami-fright') rooted = true;
      if (g.effects.some(e => e.type === 'nanami-bush' && e.life > .3)) bush = true;
    }
    void hidden;
    assert.ok(bush, 'the bush shows up');
    assert.ok(rooted && hp - p2.hp > 8, 'the jump-out scares them stiff' + (guard ? ' through a guard' : '') + ': ' + (hp - p2.hp).toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh(470);
    const hp = p2.hp;
    g.attack(p1, 2);
    for (let i = 0; i < 220; i++) { p2.y = FLOOR - 150; p2.vy = 0; g.step(STEP); }
    assert.equal(p2.hp, hp, 'nobody in the air is scared');
  }
  // I: the claw lifts and drops; stepping off the shadow dodges it
  {
    const { g, p1, p2 } = fresh(640);
    const hp = p2.hp;
    g.attack(p1, 3);
    let lift = 0, down = false, claw = false;
    for (let i = 0; i < 300; i++) {
      g.step(STEP);
      lift = Math.max(lift, FLOOR - p2.y);
      if (p2.knocked > 0) down = true;
      if (g.effects.some(e => e.type === 'nanami-claw')) claw = true;
    }
    assert.ok(claw, 'the claw comes down');
    assert.ok(lift > 60, 'they are lifted: ' + lift.toFixed(0));
    assert.ok(down && hp - p2.hp > 25, 'and dropped: ' + (hp - p2.hp).toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh(640);
    const hp = p2.hp;
    g.attack(p1, 3);
    run(g, .4);
    for (let i = 0; i < 260; i++) { p2.x = 860; g.step(STEP); }
    assert.equal(p2.hp, hp, 'off the shadow, the claw closes on air');
  }
  // O: the bubbles 混乱; a guard stops them
  {
    const { g, p1, p2 } = fresh(560);
    const hp = p2.hp;
    g.attack(p1, 4);
    let muddled = false;
    for (let i = 0; i < 300; i++) { g.step(STEP); if (live(p2, 'confuse', 'nanami-weird')) muddled = true; }
    assert.ok(muddled && hp > p2.hp, 'the remark muddles them');
  }
  {
    const { g, p1, p2 } = fresh(560);
    g.keyDown('ArrowDown'); run(g, .1);
    g.attack(p1, 4);
    let longest = 0;
    for (let i = 0; i < 300; i++) {
      g.step(STEP);
      const m = p2.mods.find(x => x.kind === 'confuse' && x.left > 0);
      if (m) longest = Math.max(longest, m.left);
    }
    assert.ok(longest > .5 && longest <= 1.01, 'a guard only halves the remark: ' + longest.toFixed(2));
  }
  // 藏不住了: U, I and O each let one layer slip, three at most
  const tells = (f: { mods: { kind: string; left: number; tag?: string; v?: number }[] }) =>
    f.mods.find(m => m.kind === 'look' && m.tag === 'nanami-tell' && m.left > 0)?.v ?? 0;
  {
    const { g, p1, p2 } = fresh(470);
    g.attack(p1, 2);
    for (let i = 0; i < 220; i++) g.step(STEP);
    assert.equal(tells(p1), 1, 'a scare lets one layer slip');
    p1.cooldowns.fill(0); p2.x = 640; p2.root = 0;
    g.attack(p1, 3);
    for (let i = 0; i < 300; i++) g.step(STEP);
    assert.equal(tells(p1), 2, 'a catch lets another slip');
    p1.cooldowns.fill(0); p1.x = 300; p2.x = 560; p2.knocked = 0;
    run(g, .8);
    g.attack(p1, 4);
    for (let i = 0; i < 300; i++) g.step(STEP);
    assert.equal(tells(p1), 3, 'the remark lets the third slip');
    for (const m of [1, 2, 3]) assert.ok(!!STATUS_MARKS['nanami-tell' + m], 'nanami-tell' + m + ' look is registered');
  }
  // U: the bush eats three pokes — she stays in the move, and on the third jumps out on the spot; out of it, no armour left
  {
    const { g, p1, p2 } = fresh(800);
    g.attack(p1, 2);
    run(g, .25);
    const jab = ROSTER[at('test-heavy')].skills[0];
    for (let k = 0; k < 3; k++) {
      assert.ok(!!p1.attack && (p1.attack.mode ?? 0) === 0, 'still creeping before poke ' + (k + 1));
      p2.x = p1.x + (k < 2 ? 140 : 80);
      hit(g, p2, p1, jab, { hit: new Set<number>() });
      run(g, .1);
    }
    assert.ok(!!p1.attack && p1.attack.mode === 1, 'the third poke pops the bush instead of cutting the move');
    assert.equal(p1.attack!.endure, 0, 'out of the bush the armour is gone');
    let rooted = false;
    for (let i = 0; i < 60; i++) { g.step(STEP); if (p2.root > 0) rooted = true; }
    assert.ok(rooted, 'and the one who poked is scared stiff');
  }
  // L: armour only until the first stroke; the butterfly scales with the layers spent
  const ult = (mode: 'stand' | 'jump' | 'block', layers: number) => {
    const { g, p1, p2 } = fresh();
    if (mode === 'block') { g.keyDown('ArrowDown'); run(g, .1); }
    p1.energy = 130;
    if (layers) p1.mods.push({ kind: 'look', left: 999, tag: 'nanami-tell', v: layers, mark: 'nanami-tell' + layers });
    const hp = p2.hp;
    assert.equal(g.attack(p1, 5), true, '130 气 casts 不再假装普通');
    let down = false, broke = false, endure = 1;
    for (let i = 0; i < 420; i++) {
      // Held up through the four strokes (as if jumping over each), still in the air when the butterfly comes.
      const at = p1.attack?.t ?? 0;
      if (mode === 'jump' && at > .6 && at < 2) { p2.y = FLOOR - 150; p2.vy = 0; }
      g.step(STEP);
      if (p1.attack && p1.attack.t > .8) endure = Math.min(endure, p1.attack.endure);
      if (p2.knocked > 0) down = true;
      if (p2.guardBroken > 0) broke = true;
    }
    return { g, p1, dmg: hp - p2.hp, down, broke, endure, tell: tells(p1) };
  };
  const plain = ult('stand', 0), full = ult('stand', 3);
  assert.ok(plain.down && plain.dmg > 50 && plain.dmg < 90, 'bare: four strokes and a small butterfly: ' + plain.dmg.toFixed(1));
  assert.ok(full.down && full.dmg > plain.dmg + 40, 'three layers grow the butterfly: ' + full.dmg.toFixed(1));
  assert.equal(full.tell, 0, 'the super spends the layers');
  assert.equal(plain.endure, 0, 'the armour is gone from the first stroke');
  assert.ok(ult('jump', 0).dmg < 1, 'bare: a jump clears the strokes and the butterfly');
  assert.ok(ult('jump', 3).dmg > 50, 'full: the butterfly reaches the air');
  const heldBare = ult('block', 0), heldFull = ult('block', 3);
  assert.ok(!heldBare.broke && !heldBare.down, 'bare: a held guard takes all of it');
  assert.ok(heldFull.down, 'full: the butterfly goes through a guard');
  assert.ok(!plain.p1.mods.some(m => m.kind === 'look' && m.tag === 'nanami-genius' && m.left > 0), 'bare: no 全是 GOOD');
  assert.ok(full.p1.mods.some(m => m.kind === 'look' && m.tag === 'nanami-genius' && m.left > 0), 'full: she stops pretending after it');
  // 全是 GOOD: J hits harder while it holds
  const jab = (genius: boolean) => {
    const { g, p1, p2 } = fresh(380);
    if (genius) p1.mods.push({ kind: 'look', left: 8, tag: 'nanami-genius', mark: 'nanami-genius' });
    const hp = p2.hp;
    g.attack(p1, 0);
    run(g, .35);
    return hp - p2.hp;
  };
  const j0 = jab(false), j1 = jab(true);
  assert.ok(j0 > 0 && j1 > j0 * 1.1, 'a genius J hits harder: ' + j0.toFixed(1) + ' → ' + j1.toFixed(1));
  // Every picture draws and restores the canvas.
  {
    let depth = 0;
    const ctx = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
      get(o, key: string) {
        if (key in o) return o[key];
        if (key === 'save') return () => { depth++; };
        if (key === 'restore') return () => { depth--; };
        if (key === 'createLinearGradient' || key === 'createRadialGradient') return () => ({ addColorStop() {} });
        if (key === 'getTransform') return () => ({});
        return () => undefined;
      },
      set(o, key: string, v) { o[key] = v; return true; },
    }) as unknown as CanvasRenderingContext2D;
    const types = ['nanami-jk', 'nanami-bush', 'nanami-leaves', 'nanami-mark', 'nanami-claw', 'nanami-pin', 'nanami-canvas', 'nanami-stroke', 'nanami-butterfly'];
    for (const type of types) for (const n of [0, 1, 2, 3]) for (const life of [1.9, 1.2, .6, .1]) {
      assert.ok(drawNanamiFx(ctx, { type, x: 300, y: FLOOR, color: '#EE7744', max: 2, life, dir: 1, n, t0: .45, radius: 174 }), type + ' draws');
      assert.equal(depth, 0, type + ' restores the canvas');
    }
    assert.ok(!drawNanamiFx(ctx, { type: 'nanami-nope', x: 0, y: 0, color: '#fff', max: 1, life: 1 }), 'an unknown key falls through');
    assert.equal(depth, 0, 'the fall-through restores too');
  }
}

// chisato: 白鹭千圣。U draws 珍妮弗, who hops along the floor and bites: 混乱 in the 'chisato-doodle' look, a jump clears
// her; I is 铁壁微笑 — armour and 40% less damage while she moves, a vein per hp lost, and the third vein ends it with a
// free 垃圾分拣 at the nearest foe; O is that look — through a guard, 脆弱 and 驱邪 (日菜 shrugs off the 驱邪), a jump
// clears it; L beckons the foe in front over, sits them down (正坐: the standing cell, squashed), six bubbles and a 花丸.
{
  const ci = at('chisato');
  const data = ROSTER[ci];
  assert.ok(ci === at('eve') + 1, '白鹭千圣 sits with Pastel*Palettes, after 伊芙');
  assert.ok(!!STATUS_MARKS['chisato-doodle'], 'her 混乱 look is registered');
  const fresh = (foe = 'test-heavy', p2x = 560) => {
    const g = newGame(ci, at(foe)); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  const team = () => {
    const g = new FightGame([data, ROSTER[at('test-heavy')], ROSTER[at('aya')], ROSTER[at('test-fast')]], {
      mode: 'team', difficulty: 1, stage: STAGES[0], audio: silent, random: rng(7), controllers: [0, 0, 1, 1],
    });
    run(g, 2.3);
    const [p1, ally, aya, other] = g.fighters;
    p1.x = 300; ally.x = 150; aya.x = 420; other.x = 550;
    p1.facing = 1; aya.facing = -1; other.facing = -1;
    return { g, p1, aya, other };
  };
  const live = (f: { mods: { kind: string; left: number; mark?: string }[] }, kind: string, mark?: string) =>
    f.mods.some(m => m.kind === kind && m.left > 0 && (mark == null || m.mark === mark));
  // U: the bite, then 混乱; a jump clears the doodle
  {
    const { g, p1, p2 } = fresh();
    const hp = p2.hp;
    g.attack(p1, 2);
    let dizzy = 0;
    for (let i = 0; i < 360; i++) { g.step(STEP); if (live(p2, 'confuse', 'chisato-doodle')) dizzy += STEP; }
    assert.ok(hp - p2.hp > 15, '珍妮弗 bites: ' + (hp - p2.hp).toFixed(1));
    assert.ok(dizzy > 1.1 && dizzy < 1.35, 'and leaves about 1.2 s of 混乱: ' + dizzy.toFixed(2));
  }
  {
    const { g, p1, p2 } = fresh('test-heavy', 640);
    const hp = p2.hp;
    g.attack(p1, 2);
    for (let i = 0; i < 300; i++) { if (i === 50) p2.vy = -720; g.step(STEP); }
    assert.equal(p2.hp, hp, 'a jump clears the doodle');
  }
  {
    const { g, p1, p2 } = fresh('aya', 470);
    const old = addMod(p2, 'confuse', 5, { mark: 'dizzy-q' });
    g.attack(p1, 2);
    const guard = p2.guard;
    for (let i = 0; i < 120 && p2.guard === guard; i++) {
      p2.blocking = true; p2.blockLeft = .2;
      g.step(STEP);
    }
    assert.ok(p2.guard < guard && old.left < 5 && old.mark === 'dizzy-q', 'guarded Jennifer leaves existing confusion alone');
    assert.ok(!g.effects.some(e => e.type === 'chisato-aya'), 'guarded Jennifer skips the Aya reaction');
  }
  {
    const { g, p1, p2 } = fresh('aya', 470);
    g.attack(p1, 2);
    run(g, .7);
    const m = p2.mods.find(m => m.kind === 'confuse');
    assert.ok(m && m.left > 1.4 && m.mark === 'chisato-doodle', 'clean Jennifer applies the longer Aya duration');
    assert.ok(g.effects.some(e => e.type === 'chisato-aya'), 'clean Jennifer shows the Aya reaction');
  }
  // O: through a guard, 脆弱 and 驱邪; a jump clears it; 日菜 keeps her guard
  {
    const { g, p1, p2 } = fresh();
    g.attack(p1, 4);
    let purged = false;
    for (let i = 0; i < 60; i++) { p2.blocking = true; g.step(STEP); if (p2.purge > 0) purged = true; }
    assert.ok(p2.frail > 3 && p2.frailBonus === .2, 'the look lands 脆弱 through a guard: ' + p2.frail.toFixed(2));
    assert.ok(purged, 'and 驱邪');
    assert.ok(g.effects.some(e => e.type === 'chisato-trash'), 'with the rain cloud on them');
  }
  {
    const { g, p1, p2 } = fresh();
    p2.y = FLOOR - 140; p2.vy = -200;
    g.attack(p1, 4);
    run(g, .5);
    assert.equal(p2.frail, 0, 'a jump clears the look');
  }
  {
    const { g, p1, p2 } = fresh('hina');
    g.attack(p1, 4);
    run(g, .5);
    assert.ok(p2.frail > 0 && p2.purge === 0, '日菜 is 脆弱 but never 驱邪');
  }
  {
    const { g, p1, aya, other } = team();
    aya.y = FLOOR - 140; aya.vy = -200;
    g.attack(p1, 4);
    run(g, .4);
    assert.ok(aya.frail === 0 && other.frail > 0, 'the look skips the airborne foe and hits the grounded foe behind her');
  }
  // I: armour and less damage; the third vein snaps and she glares at them
  {
    const { g, p1, p2 } = fresh('test-heavy', 380);
    g.attack(p1, 3);
    run(g, .5);
    assert.ok(live(p1, 'brace') && live(p1, 'smile'), 'the smile is up');
    const jab = ROSTER[at('test-heavy')].skills[0];
    const before = p1.hp;
    hit(g, p2, p1, jab, { hit: new Set() });
    run(g, .15);
    assert.equal(p1.stun, 0, 'a jab does not stagger her');
    const cut = before - p1.hp;
    assert.ok(cut > 0 && cut < jab.damage * .65, 'and lands for less: ' + cut.toFixed(1));
    assert.equal(p1.mods.find(m => m.kind === 'smile' && m.left > 0)?.v, 1, 'one vein');
    for (let k = 0; k < 2; k++) { hit(g, p2, p1, jab, { hit: new Set() }); run(g, .15); }
    assert.ok(!live(p1, 'smile') && !live(p1, 'brace'), 'the third vein ends the smile');
    assert.ok(p2.frail > 0, 'and she gives them the look');
  }
  {
    const { g, p1, p2 } = fresh('aya', 380);
    g.attack(p1, 3);
    run(g, .5);
    hit(g, p2, p1, ROSTER[at('aya')].skills[0], { hit: new Set() });
    run(g, .15);
    assert.equal(p1.mods.find(m => m.kind === 'smile' && m.left > 0)?.v, 2, '彩 always gets two veins');
  }
  {
    const { g, p1, aya, other } = team();
    g.attack(p1, 3);
    run(g, .6);
    const jab = other.data.skills[0];
    hit(g, other, p1, jab, { hit: new Set() });
    hit(g, other, p1, jab, { hit: new Set() });
    assert.equal(p1.mods.find(m => m.kind === 'smile')?.v, 2, 'each same-step hit counts once even with Aya closer');
    hit(g, aya, p1, aya.data.skills[0], { hit: new Set() });
    run(g, .15);
    assert.ok(!live(p1, 'smile') && aya.frail > 0, 'the third vein schedules one return glare');
  }
  // L: 150 气; through a guard, the 正坐 squash, a knockdown at the 花丸; a jump clears the beckon
  {
    const { g, p1, p2 } = fresh('test-heavy', 480);
    assert.equal(p1.energyMax, 150);
    p1.energy = 150;
    const hp = p2.hp;
    assert.equal(g.attack(p1, 5), true, '150 energy casts the lecture');
    let squashed = false, down = false, seated = 0;
    for (let i = 0; i < 600; i++) {
      p2.blocking = p2.stun <= 0 && p2.knocked <= 0;
      g.step(STEP);
      const sq = lectureSquash(p2);
      if (sq && sq.y < .8) squashed = true;
      if (live(p2, 'lecture')) seated = Math.abs(p2.x - p1.x);
      if (p2.knocked > 0) down = true;
    }
    assert.ok(hp - p2.hp > 100 && down, 'six bubbles and the 花丸 knock down through a guard: ' + (hp - p2.hp).toFixed(1));
    assert.ok(squashed, 'sat down and squashed');
    assert.ok(seated > 70 && seated < 100, 'right in front of her: ' + seated.toFixed(0));
    assert.ok(!live(p2, 'lecture') && CHISATO_LECTURE_SPAN > 2, 'the 正坐 ends with the 花丸');
  }
  {
    const { g, p1, p2 } = fresh('test-heavy', 480);
    p1.energy = 150;
    const hp = p2.hp;
    g.attack(p1, 5);
    for (let i = 0; i < 300; i++) { if (i === 20) p2.vy = -720; g.step(STEP); }
    assert.equal(p2.hp, hp, 'a jump clears the beckon');
  }
  {
    const { g, p1, aya, other } = team();
    p1.energy = 150;
    assert.ok(g.attack(p1, 5), 'Chisato starts the lecture in a team fight');
    run(g, .7);
    assert.ok(lectureSquash(aya), 'Aya is seated before the interruption');
    const throwSkill = other.data.skills[4];
    assert.equal(throwSkill.type, 'grab');
    assert.ok(hit(g, other, p1, throwSkill, { hit: new Set() }), 'the third fighter lands a grab on Chisato');
    assert.equal(p1.attack, null, 'the third fighter interrupts the lecture');
    run(g, .4);
    assert.equal(lectureSquash(aya), undefined, 'interrupting the caster clears the target’s seated pose');
    assert.ok(!g.effects.some(e => ['chisato-split', 'chisato-cushion', 'chisato-sweat'].includes(e.type)), 'interrupted lecture effects finish fading');
  }
}

// lisa: 今井莉莎。U is the stock dash with a star trail; I sends a silver cat that clings to the face it reaches
// (混乱 in the 'lisa-cat' look, a scratch every 0.4 s, gone on a knockdown; a jump clears it); O puts a read on her —
// the first U / I / O a foe starts is cut off, cooled down anyway, and answered with a flick from in front of
// them; L lobs a cookie into the nearest mouth, and the mustard goes off LISA_FUSE later through anything, 烧焦.
{
  const li = at('lisa');
  const data = ROSTER[li];
  assert.ok(li === at('sayo') + 1, '今井莉莎 sits with Roselia, after 纱夜');
  assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes('/sprites/lisa/cat.png'), 'the cat is its own picture');
  assert.ok(!!STATUS_MARKS['lisa-cat'] && !!STATUS_MARKS['lisa-wasabi']?.body, 'both of her status looks are registered');
  const fresh = (foe = 'test-heavy', p2x = 600) => {
    const g = newGame(li, at(foe)); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  const live = (f: { mods: { kind: string; left: number; mark?: string }[] }, kind: string, mark?: string) =>
    f.mods.some(m => m.kind === kind && m.left > 0 && (mark == null || m.mark === mark));
  // I: the cat clings, confuses and scratches four times, then lets go
  {
    const { g, p1, p2 } = fresh();
    const hp = p2.hp;
    g.attack(p1, 3);
    let held = 0, confused = 0;
    for (let i = 0; i < 480; i++) { g.step(STEP); if (live(p2, 'cling')) held += STEP; if (live(p2, 'confuse', 'lisa-cat')) confused += STEP; }
    assert.ok(held > 1.9 && held < 2.2, 'the cat holds on about 2 s: ' + held.toFixed(2));
    assert.ok(confused > 1.9 && confused < 2.2, 'and the 混乱 lasts as long: ' + confused.toFixed(2));
    assert.ok(hp - p2.hp > 35, 'the pounce plus four scratches: ' + (hp - p2.hp).toFixed(1));
    assert.ok(!live(p2, 'cling') && !live(p2, 'confuse'), 'both go when it lets go');
  }
  {
    const { g, p1, p2 } = fresh();
    const hp = p2.hp;
    g.attack(p1, 3);
    for (let i = 0; i < 300; i++) { if (i === 60) p2.vy = -700; g.step(STEP); }
    assert.equal(p2.hp, hp, 'a jump clears the cat');
  }
  // O: a foe's U is cut off, cooled down anyway, and answered from in front of them
  {
    const { g, p1, p2 } = fresh('tae', 700);
    g.attack(p1, 4);
    for (let i = 0; i < 90; i++) g.step(STEP);
    assert.ok(live(p1, 'read'), 'the read is on her');
    assert.ok(!p1.attack, 'and she is free to act');
    const hp = p2.hp;
    assert.ok(g.attack(p2, 2), 'the foe starts a U');
    assert.ok(!p2.attack, 'it never comes out');
    assert.ok(p2.cooldowns[2] > 0, 'but it cools down');
    assert.ok(Math.abs(p1.x - (p2.x + p2.facing * 62)) < 1, 'she is in front of them');
    assert.ok(hp - p2.hp > 25 && p2.stun > .5, 'the flick lands and holds them');
    assert.ok(!live(p1, 'read'), 'one read, spent');
  }
  {
    const { g, p1, p2 } = fresh('viola', 520);
    assert.ok(g.attack(p1, 4), 'Lisa starts reading the next cast');
    run(g, .6);
    const hp = p2.hp;
    assert.ok(g.attack(p2, 3) && p2.attack?.skill.invuln === 'cast', 'the read cannot interrupt Violet');
    assert.equal(p2.hp, hp, 'the read cannot damage Violet');
    assert.ok(live(p1, 'read'), 'Lisa keeps the read for an interruptible cast');
  }
  {
    const { g, p1 } = fresh();
    g.attack(p1, 4);
    let t = 0;
    for (let i = 0; i < 720; i++) { g.step(STEP); if (live(p1, 'read')) t += STEP; }
    assert.ok(t > 3.8 && t < 4.3, 'an unused read runs out in about 4 s: ' + t.toFixed(2));
    assert.ok(!g.effects.some(e => e.type === 'lisa-thread' && e.life > .2), 'and its thread with it');
  }
  // L: the cookie, the fuse, the mustard (through a guard), 烧焦; a jump gets out from under the cookie
  {
    const { g, p1, p2 } = fresh();
    p1.energy = 200;
    const hp = p2.hp;
    g.attack(p1, 5);
    let fuse = 0, burnt = false, hpAtFuse = 0;
    for (let i = 0; i < 960; i++) {
      p2.blocking = p2.stun <= 0 && p2.knocked <= 0;
      g.step(STEP);
      if (live(p2, 'mustard')) { fuse += STEP; hpAtFuse = p2.hp; }
      if (live(p2, 'burn', 'lisa-wasabi')) burnt = true;
    }
    assert.ok(fuse > 1.4 && fuse < 1.7, 'the mustard waits about 1.5 s: ' + fuse.toFixed(2));
    assert.ok(hpAtFuse - p2.hp > 90, 'and goes off through a guard: ' + (hpAtFuse - p2.hp).toFixed(1));
    assert.ok(burnt, 'it burns after');
    assert.ok(hp - p2.hp > 140, 'the whole super: ' + (hp - p2.hp).toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh('viola', 520);
    p1.energy = p1.energyMax;
    assert.ok(g.attack(p1, 5), 'Lisa lobs the cookie at Viola');
    for (let i = 0; i < 480 && !p2.mods.some(m => m.kind === 'mustard' && m.left > 0 && (m.acc ?? 0) < .16); i++) g.step(STEP);
    assert.ok(live(p2, 'mustard'), 'Viola ate the cookie');
    assert.ok(g.attack(p2, 3), 'Viola is invulnerable when the fuse expires');
    const hp = p2.hp;
    run(g, .3);
    assert.equal(p2.hp, hp, 'mustard damage waits for Violet to end');
    assert.ok(live(p2, 'mustard'), 'the delayed blast is still armed');
    for (let i = 0; i < 240 && live(p2, 'mustard'); i++) g.step(STEP);
    assert.equal(hp - p2.hp, 95, 'the blast goes off after Violet with armor reduction');
    assert.ok(live(p2, 'burn', 'lisa-wasabi'), 'the deferred blast applies burn');
  }
  {
    const { g, p1, p2 } = fresh();
    p1.energy = 200;
    const hp = p2.hp;
    g.attack(p1, 5);
    for (let i = 0; i < 500; i++) { if (i === 70) p2.vy = -750; g.step(STEP); }
    assert.equal(p2.hp, hp, 'a jump gets out from under the cookie');
    assert.ok(!live(p2, 'mustard'), 'and there is no mustard');
  }
}

// kanon: 松原花音。U wanders to one of three random spots (untouchable on the way) and leaves footprints that 混乱 a
// foe who walks onto them ('kanon-maze', longer on 千圣); I is four ふぇぇ glyphs; O leaves one bobbing jellyfish that
// 定身s in the 'kanon-zap' look; L raises twelve little jellyfish and drops a big one that knocks down; at 30% hp or
// less U I O come out with 霸体 and 10% more damage (越慌越稳).
{
  const ka = at('kanon');
  const data = ROSTER[ka];
  assert.ok(ka === at('hagumi') + 1 && ka === at('misaki') - 1, '松原花音 sits with HHW, between 育美 and 美咲');
  assert.ok(data.view.kind === 'sprite' && data.view.height === 187 && data.view.extras?.includes('/sprites/kanon/jellyfish.png'), 'the jellyfish is her one prop picture');
  assert.ok(!!STATUS_MARKS['kanon-maze'] && !!STATUS_MARKS['kanon-zap'], 'the lost and stung looks are registered');
  const fresh = (p1x = 300, p2x = 500, foe = at('test-heavy')) => {
    const g = newGame(ka, foe); const [p1, p2] = g.fighters; dummy(g);
    p1.x = p1x; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  const confused = (f: Fighter) => f.mods.some(m => m.kind === 'confuse' && m.left > 0 && m.mark === 'kanon-maze');
  {
    const freshPt = wanderAt(120, 640, .42);
    const reused = { x: 0, dy: 0 };
    assert.equal(wanderAt(120, 640, .42, reused), reused, 'the walk can write into a point it is given');
    assert.equal(reused.x, freshPt.x, 'reused walk x matches a fresh point');
    assert.equal(reused.dy, freshPt.dy, 'reused walk depth matches a fresh point');
  }
  // U: every seed lands on one of the three spots, she cannot be hit on the way, and all three spots come up.
  {
    const seen = new Set<number>();
    for (let seed = 1; seed <= 24; seed++) {
      const g = new FightGame([ROSTER[ka], ROSTER[at('test-heavy')]], { mode: 'cpu', difficulty: 1, stage: STAGES[0], audio: silent, random: rng(Math.imul(seed, 2654435761) >>> 0) });
      run(g, 2.3);
      const [p1, p2] = g.fighters; dummy(g);
      p1.x = 300; p2.x = 500; p1.facing = 1;
      g.attack(p1, 2);
      let untouchable = true;
      for (let i = 0; i < 140 && p1.attack; i++) {
        g.step(STEP);
        const a = p1.attack;
        if (a && a.mode === 1 && a.t - a.tossAt < .4 && p1.invuln <= 0) untouchable = false;
      }
      assert.ok(untouchable, 'U: untouchable while she wanders');
      const d = p1.x - 300;
      const spot = Math.abs(p1.x - 590) < 1 ? 0 : Math.abs(d) <= 70.5 ? 1 : Math.abs(p1.x - 0) < 1 || Math.abs(d + 300) < 1 ? 2 : -1;
      assert.ok(spot >= 0 || p1.x === X_MIN, 'U lands behind the foe, near where she stood, or far away: ' + p1.x.toFixed(1));
      seen.add(spot);
      assert.ok(g.projectiles.some(p => p.fx === 'kanon-trail'), 'U leaves its footprints');
    }
    assert.equal(seen.size, 3, 'all three landings come up');
  }
  // U: the footprints 混乱 a foe who walks onto them, not one who stands still; 千圣 gets it longer.
  for (const foe of [at('test-heavy'), at('chisato')]) {
    const { g, p1, p2 } = fresh(300, 360, foe);
    g.attack(p1, 2);
    run(g, .8);
    assert.ok(!confused(p2), 'standing still on the trail does nothing');
    p2.vx = 200;
    run(g, STEP * 2);
    const m = p2.mods.find(x => x.kind === 'confuse' && x.left > 0);
    assert.ok(!!m && confused(p2), 'walking onto the trail gets them lost');
    if (foe === at('chisato')) assert.ok(m!.left > 2.3, '一起迷路了: 千圣 is lost longer, ' + m!.left.toFixed(2));
    else assert.ok(m!.left > 1.3 && m!.left <= 1.5, 'lost 1.5 s, ' + m!.left.toFixed(2));
  }
  // I: four glyphs, the first ふ.
  {
    const { g, p1 } = fresh(300, 900);
    g.attack(p1, 3);
    run(g, .6);
    const shots = g.projectiles.filter(p => p.fx === 'kanon-fuee');
    assert.equal(shots.length, 4, 'I: four glyphs');
    assert.deepEqual(shots.map(p => p.wave), [0, 1, 2, 3], 'in order');
    assert.ok(shots[3].size > shots[0].size, 'they grow down the line');
  }
  // O: one jellyfish, bobbing ahead of her; touching it roots in the 'kanon-zap' look; a second replaces the first.
  {
    const { g, p1, p2 } = fresh(300, 452);
    const hp = p2.hp;
    g.attack(p1, 4);
    let root = 0;
    for (let i = 0; i < 240; i++) { g.step(STEP); root = Math.max(root, p2.root); if (p2.rootMark === 'kanon-zap') break; }
    assert.ok(hp > p2.hp && root > .7, 'O stings and roots: ' + root.toFixed(2));
    assert.equal(p2.rootMark, 'kanon-zap', 'worn as the zap');
  }
  {
    const { g, p1 } = fresh(300, 900);
    g.attack(p1, 4); run(g, 1);
    p1.cooldowns[4] = 0;
    g.attack(p1, 4); run(g, 1);
    assert.equal(g.projectiles.filter(p => p.fx === 'kanon-jelly').length, 1, 'O: one jellyfish on the field');
  }
  // L: twelve little ones rise without a flinch, then the big one knocks down; a jump does not clear it.
  {
    const { g, p1, p2 } = fresh(300, 520);
    p1.energy = 200;
    g.attack(p1, 5);
    let small = 0, big = false;
    for (let i = 0; i < 600 && (p1.attack || g.projectiles.length); i++) {
      g.step(STEP);
      small = Math.max(small, g.projectiles.filter(p => p.fx === 'kanon-sea-small').length);
      if (p2.knocked > 0) big = true;
    }
    assert.ok(small >= 10, 'L: the little ones rise together, ' + small);
    assert.ok(big, 'the big one knocks down');
  }
  // 越慌越稳: at 30% hp U I O carry 霸体; above it they do not.
  for (const low of [false, true]) {
    const { g, p1 } = fresh(300, 900);
    p1.hp = p1.data.hp * (low ? .3 : .6);
    g.attack(p1, 3);
    assert.equal(p1.mods.some(m => m.kind === 'poise' && m.left > 0), low, low ? 'low hp: 霸体' : 'healthy: no 霸体');
    assert.equal(p1.attack!.skill.damage, low ? Math.round(9 * 1.1) : 9, 'and 10% more damage when low');
  }
  // Every picture draws and restores the canvas.
  {
    let depth = 0;
    const methods = new Map<string, (...args: unknown[]) => unknown>();
    const ctx = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
      get(o, key: string) {
        if (key in o) return o[key];
        if (!methods.has(key)) methods.set(key, (...args: unknown[]) => {
          for (const value of args) if (typeof value === 'number') assert.ok(Number.isFinite(value), `Kanon ${key} stays finite`);
          if (key === 'save') depth++;
          if (key === 'restore') depth--;
          if (key === 'arc') assert.ok(Number(args[2]) >= 0, 'Kanon arc radius');
          if (key === 'ellipse') assert.ok(Number(args[2]) >= 0 && Number(args[3]) >= 0, 'Kanon ellipse radii');
          if (key === 'createLinearGradient' || key === 'createRadialGradient') return { addColorStop() {} };
        });
        return methods.get(key);
      },
    }) as unknown as CanvasRenderingContext2D;
    for (const lite of [false, true]) for (const dir of [-1, 1]) {
      for (const type of ['pin', 'huh', 'stepped', 'chisato', 'cloud', 'bloom', 'sting', 'sea', 'hug', 'warn', 'shock', 'steady']) {
        for (let i = 0; i <= 24; i++) {
          const e = { type: 'kanon-' + type, x: 450, y: FLOOR, color: '#44DDFF', max: 1, life: 1 - i / 24, age: i / 24, radius: 181, dir };
          assert.ok(drawKanonFx(ctx, e, lite), `Kanon draws ${type}`);
          assert.equal(depth, 0, 'Kanon restores the canvas after every effect');
        }
      }
      for (const slot of [2, 3, 4, 5]) {
        const { g, p1 } = fresh(300, 900);
        p1.energy = 200;
        g.attack(p1, slot);
        for (let i = 0; i < 300; i++) {
          g.step(STEP);
          for (const p of g.projectiles) {
            assert.ok(drawKanonShot(ctx, p, lite), 'Kanon draws ' + p.fx);
            assert.equal(depth, 0, 'Kanon restores the canvas after ' + p.fx);
          }
        }
      }
    }
  }
}

// ako: 宇田川亚子。U is a spiral wave that roots (定身) in the 'ako-hypno' look; I's chant sticks for a moment with no
// armour — a hit then breaks it and gives back half the wait, otherwise 燐子 prompts, armour comes on and the orb
// knocks down; O is two little hits and, if one landed, 巴's heavy third; L sends eight homing spirits that do not
// flinch, then the big one drops and knocks down.
{
  const ak = at('ako');
  const data = ROSTER[ak];
  assert.ok(ak === at('lisa') + 1 && ak === at('rinko') - 1, '宇田川亚子 sits with Roselia, after 莉莎');
  assert.ok(data.view.kind === 'sprite' && data.view.height === 171 && data.view.extras?.includes('/sprites/ako/rinko.png') && data.view.extras.includes('/sprites/himari/friends.png'), '燐子 is her one new picture; 巴 is borrowed');
  assert.ok(!!STATUS_MARKS['ako-hypno'], 'the asleep look is registered');
  const fresh = (p1x = 300, p2x = 500) => {
    const g = newGame(ak, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = p1x; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  // U: roots for a second, worn as asleep.
  {
    const { g, p1, p2 } = fresh(300, 520);
    const hp = p2.hp;
    g.attack(p1, 2);
    let root = 0;
    for (let i = 0; i < 120; i++) { g.step(STEP); root = Math.max(root, p2.root); if (p2.rootMark === 'ako-hypno') break; }
    assert.ok(hp > p2.hp && root > .9, 'U hits and roots: ' + root.toFixed(2));
    assert.equal(p2.rootMark, 'ako-hypno', 'worn as asleep');
  }
  // I, left alone: no armour while stuck, armour after the prompt, and the orb knocks down.
  {
    const { g, p1, p2 } = fresh(300, 620);
    g.attack(p1, 3);
    run(g, (AKO_CHANT.stuckFrom + AKO_CHANT.stuckTo) / 2);
    assert.ok(p1.mods.some(m => m.kind === 'chant' && m.left > 0), 'I: stuck mid-line');
    assert.ok(!p1.mods.some(m => m.kind === 'poise' && m.left > 0), 'no armour while stuck');
    run(g, AKO_CHANT.stuckTo - (AKO_CHANT.stuckFrom + AKO_CHANT.stuckTo) / 2 + STEP * 3);
    assert.ok(p1.mods.some(m => m.kind === 'poise' && m.left > 0), '燐子 prompts: armour on');
    let down = false;
    for (let i = 0; i < 200; i++) { g.step(STEP); if (p2.knocked > 0) down = true; }
    assert.ok(down, 'the orb knocks down');
  }
  // I, hit while stuck: the cast is gone and half the wait comes back.
  {
    const { g, p1, p2 } = fresh(300, 380);
    const wait = data.skills[3].cd * p1.cdMul;
    g.attack(p1, 3);
    run(g, (AKO_CHANT.stuckFrom + AKO_CHANT.stuckTo) / 2);
    p2.cooldowns[0] = 0;
    g.attack(p2, 0);
    let broke = false;
    for (let i = 0; i < 40; i++) { g.step(STEP); if (!p1.attack || p1.attack.skill.fx !== 'ako-chant') { broke = true; break; } }
    run(g, .2);
    assert.ok(broke, 'a jab breaks the stuck chant');
    assert.ok(!g.projectiles.some(p => p.fx === 'ako-chant'), 'no orb goes out');
    assert.ok(p1.cooldowns[3] < wait * .5 && p1.cooldowns[3] > wait * .3, 'half the wait comes back: ' + p1.cooldowns[3].toFixed(2));
  }
  // O: 巴 comes only when one of the first two landed, and her third knocks down.
  {
    const { g, p1, p2 } = fresh(300, 400);
    g.attack(p1, 4);
    let tomoe = false, down = false;
    for (let i = 0; i < 90; i++) { g.step(STEP); if (g.effects.some(e => e.type === 'ako-tomoe')) tomoe = true; if (p2.knocked > 0) down = true; }
    assert.ok(tomoe && down, 'O: 巴 rises and knocks them down');
  }
  {
    const { g, p1 } = fresh(300, 900);
    g.attack(p1, 4);
    let tomoe = false;
    for (let i = 0; i < 90; i++) { g.step(STEP); if (g.effects.some(e => e.type === 'ako-tomoe')) tomoe = true; }
    assert.ok(!tomoe, 'O: a whiff leaves 巴 at home');
  }
  // L: eight spirits that home in without a flinch, then the big one knocks down.
  {
    const { g, p1, p2 } = fresh(300, 620);
    p1.energy = 200;
    g.attack(p1, 5);
    let spirits = 0, big = false, clear = false;
    for (let i = 0; i < 600 && (p1.attack || g.projectiles.length); i++) {
      g.step(STEP);
      spirits = Math.max(spirits, g.projectiles.filter(p => p.fx === 'ako-spirit').length);
      if (p2.knocked > 0) big = true;
      if (g.effects.some(e => e.type === 'ako-clear')) clear = true;
    }
    assert.ok(spirits >= 6, 'L: the spirits are out together, ' + spirits);
    assert.ok(big && clear, 'the big one knocks down: STAGE 1 CLEAR');
  }
  // Every picture draws and restores the canvas.
  {
    let depth = 0;
    const methods = new Map<string, (...args: unknown[]) => unknown>();
    const ctx = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
      get(o, key: string) {
        if (key in o) return o[key];
        if (!methods.has(key)) methods.set(key, (...args: unknown[]) => {
          for (const value of args) if (typeof value === 'number') assert.ok(Number.isFinite(value), `Ako ${key} stays finite`);
          if (key === 'save') depth++;
          if (key === 'restore') depth--;
          if (key === 'arc') assert.ok(Number(args[2]) >= 0, 'Ako arc radius');
          if (key === 'ellipse') assert.ok(Number(args[2]) >= 0 && Number(args[3]) >= 0, 'Ako ellipse radii');
          if (key === 'createLinearGradient' || key === 'createRadialGradient') return { addColorStop() {} };
        });
        return methods.get(key);
      },
    }) as unknown as CanvasRenderingContext2D;
    for (const lite of [false, true]) for (const dir of [-1, 1]) {
      for (const type of ['eye', 'circle', 'sigil', 'scroll', 'sweat', 'rinko', 'glint', 'relight', 'impact', 'fizzle', 'jab', 'tomoe', 'sister-hit', 'medals', 'dim', 'gate', 'nfo', 'nfo-circle', 'dmg', 'crit', 'warn', 'burst', 'clear']) {
        for (let i = 0; i <= 24; i++) {
          const e = { type: 'ako-' + type, x: 450, y: FLOOR, color: '#DD0088', max: 1.3, life: 1.3 - i * 1.3 / 24, age: 0, radius: 181, dir, n: i % 3, hit: i % 2 === 0, t0: type === 'eye' ? .3 : type === 'glint' || type === 'relight' ? .22 : undefined };
          assert.ok(drawAkoFx(ctx, e, lite), `Ako draws ${type}`);
          assert.equal(depth, 0, 'Ako restores the canvas after ' + type);
        }
      }
      for (const slot of [2, 3, 5]) {
        const { g, p1 } = fresh(300, 900);
        p1.energy = 200;
        g.attack(p1, slot);
        for (let i = 0; i < 300; i++) {
          g.step(STEP);
          for (const p of g.projectiles) {
            assert.ok(drawAkoShot(ctx, p, lite), 'Ako draws ' + p.fx);
            assert.equal(depth, 0, 'Ako restores the canvas after ' + p.fx);
          }
        }
      }
    }
  }
}

// rinko: 白金燐子。U drops a tent over her: half pace, a fifth of the damage, no flinch, no moves; when it runs out
// she flings it and it knocks down. I drops three 「……」 and the third silences ('rinko-hush'). O fires eight kaomoji,
// the last pushes back. L: keys run along the floor (a jump clears them); whoever they reach is held through five
// roses and the big one launches them.
{
  const rk = at('rinko');
  const data = ROSTER[rk];
  assert.ok(rk === at('ako') + 1 && rk === at('kokoro') - 1, '白金燐子 closes Roselia, after 亚子');
  assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes('/sprites/rinko/tent.png'), 'the tent is her one extra picture');
  assert.ok(!!STATUS_MARKS['rinko-hush'], 'the hush look is registered');
  assert.equal(data.skills[3].interval, RINKO_DOT_GAP, 'the bubble empties at the pace the dots drop');
  const fresh = (p1x = 300, p2x = 500) => {
    const g = newGame(rk, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = p1x; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  // U: in the tent she takes a fifth, nothing comes out, and the flung tent knocks down.
  {
    const { g, p1, p2 } = fresh(300, 520);
    g.attack(p1, 2);
    run(g, .5);
    assert.ok(p1.mods.some(m => m.kind === 'tent' && m.left > 0), 'U: in the tent');
    p1.cooldowns[0] = 0;
    assert.ok(!g.canAttack(p1, 0), 'nothing comes out of the tent');
    const before = p1.hp;
    hit(g, p2, p1, p2.data.skills[1], { hit: new Set() });
    const loss = before - p1.hp;
    assert.ok(loss > 0 && loss < 53 * p2.data.power * .3, 'a fifth of the kick gets through: ' + loss.toFixed(1));
    assert.ok(p1.stun <= 0 && p1.knocked <= 0, 'and it does not stagger her');
    let flung = false, down = false;
    for (let i = 0; i < 400; i++) { g.step(STEP); if (g.projectiles.some(p => p.fx === 'rinko-tent-fly')) flung = true; if (p2.knocked > 0) down = true; }
    assert.ok(flung && down, 'the tent is flung and knocks down');
    assert.ok(!p1.mods.some(m => m.kind === 'tent' && m.left > 0) && !p1.mods.some(m => m.tag === 'rinko-tent' && m.left > 0), 'out of the tent, the guard comes off');
    assert.ok(RINKO_TENT.time > 1, 'the tent lasts a while');
  }
  // I: the third dot silences in the hush look.
  {
    const { g, p1, p2 } = fresh(300, 560);
    g.attack(p1, 3);
    let silenced = false;
    for (let i = 0; i < 500; i++) { g.step(STEP); if (p2.mods.some(m => m.kind === 'silence' && m.left > 0 && m.mark === 'rinko-hush')) { silenced = true; break; } }
    assert.ok(silenced, 'I: the last 「……」 silences');
    p2.cooldowns[2] = 0;
    assert.ok(!g.canAttack(p2, 2), 'a silenced foe has no U');
  }
  // O: eight kaomoji, and some of them land.
  {
    const { g, p1, p2 } = fresh(300, 900);
    const hp = p2.hp;
    g.attack(p1, 4);
    let most = 0;
    for (let i = 0; i < 300; i++) { g.step(STEP); most = Math.max(most, g.projectiles.filter(p => p.fx === 'rinko-chat').length); }
    assert.ok(most >= 4 && p2.hp < hp, 'O: a barrage of kaomoji, and it hurts: ' + most + ' / ' + (hp - p2.hp).toFixed(0));
  }
  // L: the keys reach them, five roses hold them, the big one launches.
  {
    const { g, p1, p2 } = fresh(300, 620);
    p1.energy = 200;
    const hp = p2.hp;
    g.attack(p1, 5);
    let roses = 0, launched = false;
    for (let i = 0; i < 700 && (p1.attack || g.projectiles.length); i++) {
      g.step(STEP);
      roses = Math.max(roses, g.effects.filter(e => e.type === 'rinko-note').length);
      if (p2.y < FLOOR - 60) launched = true;
    }
    assert.ok(roses >= 3, 'L: the notes of the arpeggio land on them, ' + roses);
    assert.ok(launched, 'the big rose launches them');
    assert.ok(hp - p2.hp > 50, 'the keys, five roses and the big one all land: ' + (hp - p2.hp).toFixed(0));
  }
  // L: a jump clears the keys.
  {
    const { g, p1, p2 } = fresh(300, 620);
    p1.energy = 200;
    g.attack(p1, 5);
    let held = false;
    for (let i = 0; i < 700 && p1.attack; i++) {
      if (p1.attack.t > data.skills[5].start - .05 && p2.y >= FLOOR - .5 && p2.vy >= 0 && !held) { p2.vy = -900; p2.y = FLOOR - 1; }
      g.step(STEP);
      if (p1.attack?.mode === 2) held = true;
    }
    assert.ok(!held, 'L: jumping over the keys escapes the roses');
  }
  // Every picture draws and restores the canvas.
  {
    let depth = 0;
    const methods = new Map<string, (...args: unknown[]) => unknown>();
    const ctx = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
      get(o, key: string) {
        if (key in o) return o[key];
        if (!methods.has(key)) methods.set(key, (...args: unknown[]) => {
          for (const value of args) if (typeof value === 'number') assert.ok(Number.isFinite(value), `Rinko ${key} stays finite`);
          if (key === 'save') depth++;
          if (key === 'restore') depth--;
          if (key === 'arc') assert.ok(Number(args[2]) >= 0, 'Rinko arc radius');
          if (key === 'ellipse') assert.ok(Number(args[2]) >= 0 && Number(args[3]) >= 0, 'Rinko ellipse radii');
          if (key === 'createLinearGradient' || key === 'createRadialGradient') return { addColorStop() {} };
        });
        return methods.get(key);
      },
    }) as unknown as CanvasRenderingContext2D;
    for (const lite of [false, true]) for (const dir of [-1, 1]) {
      for (const type of ['tent', 'tent-drop', 'tent-fold', 'tent-crash', 'bubble', 'muster', 'hush-pop', 'chat', 'spot', 'shiver', 'chord', 'keyboard', 'ring', 'note', 'glass', 'petals', 'smile']) {
        for (let i = 0; i <= 24; i++) {
          const e = { type: 'rinko-' + type, x: 450, y: FLOOR, color: '#BBBBBB', max: 1.3, life: 1.3 - i * 1.3 / 24, age: 0, radius: 100, dir, n: i % 3, tx: dir * i * 20, t0: .4 };
          assert.ok(drawRinkoFx(ctx, e, lite), `Rinko draws ${type}`);
          assert.equal(depth, 0, 'Rinko restores the canvas after ' + type);
        }
      }
      for (const slot of [2, 3, 4, 5]) {
        const { g, p1 } = fresh(300, 900);
        p1.energy = 200;
        g.attack(p1, slot);
        for (let i = 0; i < 400; i++) {
          g.step(STEP);
          for (const p of g.projectiles) {
            assert.ok(drawRinkoShot(ctx, p, lite), 'Rinko draws ' + p.fx);
            assert.equal(depth, 0, 'Rinko restores the canvas after ' + p.fx);
          }
        }
      }
    }
  }
}


// rimi: 牛込里美。U sets down a TV and a ghost crawls out along the floor; the ankle it reaches is held ('rimi-hands').
// I throws four cornets; the ones that land lie there and she eats them (hp and 气). O drills forward and the spray
// chills ('rimi-choco'). L: a giant cornet rolls to the wall and back; whoever it rolls over is flattened and the
// second pass throws them.
{
  const ri = at('rimi');
  const data = ROSTER[ri];
  assert.ok(ri === at('saaya') + 1, '牛込里美 sits with Poppin\'Party, after 沙绫');
  assert.ok(data.view.kind === 'sprite' && data.view.height === 172, 'the smallest of Poppin\'Party');
  assert.ok(data.view.kind === 'sprite' && data.view.specialScale === RIMI_POSE, 'the specials play at the size her hand-held fx assume');
  for (const name of ['cornet', 'cornet-rimi', 'tv', 'ghost']) {
    assert.ok(data.view.kind === 'sprite' && !!data.view.extras?.includes(`/sprites/rimi/${name}.png`), name + ' is one of her prop pictures');
  }
  assert.ok(!!STATUS_MARKS['rimi-hands'] && !!STATUS_MARKS['rimi-choco'], 'the hands and the chocolate looks are registered');
  const fresh = (p1x = 300, p2x = 500) => {
    const g = newGame(ri, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = p1x; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  // U: the ghost crawls to them and holds the ankle; one on the field.
  {
    const { g, p1, p2 } = fresh(300, 620);
    g.attack(p1, 2);
    run(g, .5);
    assert.ok(g.projectiles.some(p => p.fx === 'rimi-tv'), 'U: the ghost is out');
    assert.ok(g.effects.some(e => e.type === 'rimi-tvset'), 'U: the TV is on the floor');
    run(g, .5);
    p1.cooldowns[2] = 0;
    assert.ok(!g.canAttack(p1, 2), 'U: one ghost on the field');
    let held = false;
    for (let i = 0; i < 900; i++) { g.step(STEP); if (p2.root > 0 && p2.rootMark === 'rimi-hands') { held = true; break; } }
    assert.ok(held, 'U: the ghost holds the ankle');
    assert.ok(!g.projectiles.some(p => p.fx === 'rimi-tv' && p.life > 0), 'U: and goes back into the TV');
  }
  // I: four cornets; the ones that miss lie on the floor, and she eats one.
  {
    const { g, p1 } = fresh(300, 900);
    g.attack(p1, 3);
    run(g, .4);
    assert.equal(g.projectiles.filter(p => p.fx === 'rimi-cornet').length, 4, 'I: four cornets');
    run(g, 1);
    const lying = g.projectiles.filter(p => p.fx === 'rimi-cornet' && p.settled && p.life > 0);
    assert.ok(lying.length >= 3, 'I: the misses lie on the floor, ' + lying.length);
    p1.hp -= 100; p1.energy = 0;
    const hp = p1.hp;
    p1.x = lying[0].x;
    run(g, .1);
    assert.ok(p1.hp >= hp + RIMI_TOSS.heal - .01 && p1.energy >= RIMI_TOSS.energy - .01, 'I: she eats it, hp and 气');
    run(g, RIMI_TOSS.settle + .2);
    assert.ok(!g.projectiles.some(p => p.fx === 'rimi-cornet' && p.life > 0), 'I: the rest go stale');
  }
  // I: a cornet that hits them breaks.
  {
    const { g, p1, p2 } = fresh(300, 560);
    const hp = p2.hp;
    g.attack(p1, 3);
    run(g, 1.5);
    assert.ok(p2.hp < hp, 'I: a cornet lands on them');
  }
  // O: the drill carries them and the spray chills in the chocolate look.
  {
    const { g, p1, p2 } = fresh(300, 400);
    const hp = p2.hp;
    g.attack(p1, 4);
    let chilled = false;
    for (let i = 0; i < 200; i++) { g.step(STEP); if (p2.mods.some(m => m.kind === 'slow' && m.left > 0 && m.mark === 'rimi-choco')) chilled = true; }
    assert.ok(chilled, 'O: the spray chills');
    assert.ok(hp - p2.hp > 40, 'O: the drill and the spray land: ' + (hp - p2.hp).toFixed(0));
    assert.ok(p1.x > 380, 'O: she drove forward');
  }
  // L: rolled over twice, flattened in between, thrown at the end; hidden while rolling, back out after.
  {
    const { g, p1, p2 } = fresh(300, 520);
    p1.energy = 200;
    const hp = p2.hp;
    g.attack(p1, 5);
    let flat = false, hidden = false, thrown = false, turned = false;
    for (let i = 0; i < 900 && p1.attack; i++) {
      g.step(STEP);
      if (p2.mods.some(m => m.kind === 'flat' && m.left > 0)) flat = true;
      if (p1.attack?.mode === 2) turned = true;
      if (p1.attack && RIMI_SCRIPTS['rimi-roll'].hideWhile?.(p1.attack)) hidden = true;
      if (p2.y < FLOOR - 60) thrown = true;
    }
    assert.ok(flat && hidden && turned, 'L: flattened, rolling hidden, turned at the wall');
    assert.ok(thrown, 'L: the second pass throws them');
    assert.ok(hp - p2.hp > 80, 'L: both passes land: ' + (hp - p2.hp).toFixed(0));
    assert.ok(!p2.mods.some(m => m.kind === 'flat' && m.left > 0), 'L: nobody stays flat after it');
    assert.ok(!p1.attack, 'L: the roll ends');
  }
  // L: the cornets on the floor are rolled up into the throw.
  {
    const plain = (() => {
      const { g, p1, p2 } = fresh(300, 520);
      p1.energy = 200; const hp = p2.hp; g.attack(p1, 5);
      for (let i = 0; i < 900 && p1.attack; i++) g.step(STEP);
      return hp - p2.hp;
    })();
    const { g, p1, p2 } = fresh(300, 900);
    g.attack(p1, 3);
    run(g, 1.4);
    p2.x = 520; p1.energy = 200; p1.cooldowns[5] = 0;
    const hp = p2.hp;
    g.attack(p1, 5);
    for (let i = 0; i < 900 && p1.attack; i++) g.step(STEP);
    assert.ok(!g.projectiles.some(p => p.fx === 'rimi-cornet' && p.life > 0), 'L: the cornets are rolled up');
    assert.ok(hp - p2.hp > plain, 'L: and the throw is harder for them: ' + (hp - p2.hp).toFixed(0) + ' > ' + plain.toFixed(0));
  }
  // Every picture draws and restores the canvas.
  {
    let depth = 0;
    const methods = new Map<string, (...args: unknown[]) => unknown>();
    const ctx = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
      get(o, key: string) {
        if (key in o) return o[key];
        if (!methods.has(key)) methods.set(key, (...args: unknown[]) => {
          for (const value of args) if (typeof value === 'number') assert.ok(Number.isFinite(value), `Rimi ${key} stays finite`);
          if (key === 'save') depth++;
          if (key === 'restore') depth--;
          if (key === 'arc') assert.ok(Number(args[2]) >= 0, 'Rimi arc radius');
          if (key === 'ellipse') assert.ok(Number(args[2]) >= 0 && Number(args[3]) >= 0, 'Rimi ellipse radii');
          if (key === 'createLinearGradient' || key === 'createRadialGradient') return { addColorStop() {} };
        });
        return methods.get(key);
      },
    }) as unknown as CanvasRenderingContext2D;
    for (const lite of [false, true]) for (const dir of [-1, 1]) {
      for (const type of ['tvdim', 'tvset', 'ghostpuff', 'cheer', 'crumb', 'plop', 'yum', 'drill', 'drillgo', 'grind', 'spray', 'drop', 'bite', 'poof', 'giant', 'squish', 'press', 'launch', 'slurp', 'wall', 'spit']) {
        for (let i = 0; i <= 24; i++) {
          const e = { type: 'rimi-' + type, x: 450, y: FLOOR, color: '#FF55BB', max: 1.3, life: 1.3 - i * 1.3 / 24, age: i * .07, radius: 100, dir, n: i % 3, tx: dir };
          assert.ok(drawRimiFx(ctx, e, lite), `Rimi draws ${type}`);
          assert.equal(depth, 0, 'Rimi restores the canvas after ' + type);
        }
      }
      for (const slot of [2, 3, 4, 5]) {
        const { g, p1 } = fresh(300, 900);
        p1.energy = 200;
        g.attack(p1, slot);
        for (let i = 0; i < 500; i++) {
          g.step(STEP);
          for (const p of g.projectiles) {
            assert.ok(drawRimiShot(ctx, p, lite), 'Rimi draws ' + p.fx);
            assert.equal(depth, 0, 'Rimi restores the canvas after ' + p.fx);
          }
        }
      }
    }
    const f = fresh().p2;
    for (const t of [0, .3, 1.1]) {
      STATUS_MARKS['rimi-hands'].aura(ctx, f, .5, t);
      STATUS_MARKS['rimi-choco'].aura(ctx, f, .5, t);
      assert.equal(depth, 0, 'Rimi marks restore the canvas');
    }
  }
}


// pareo: PAREO。U chases where the foe is now and dives (knockdown), a jump lets her run under; I puts on a
// Pastel*Palettes wig (a 'look' tagged pareo-wig with that member's buff; 丸山彩 always gets 彩粉), a hit in the spin
// leaves 日菜蓝 + 白 with no buff; O takes a melee hit for half, banks twice that as 气 and flying-kicks back (knockdown);
// L greys the world, the wave holds a floor body, the rush and the kick land; a jump over the wave skips it all.
{
  const pi = at('pareo');
  const data = ROSTER[pi];
  assert.ok(pi === at('lock') + 1, 'PAREO sits with RAISE A SUILEN, after LOCK');
  for (const mask of Object.values(PAREO_HAIR_MASKS)) {
    assert.ok(data.view.kind === 'sprite' && data.view.extras?.includes(mask), 'PAREO hair masks preload with the fighter');
  }
  // The same source colour must dye differently by region, while skin, alpha and outlines stay intact.
  for (let wig = 0; wig < PAREO_WIGS.length; wig++) {
    const original = new Uint8ClampedArray([184, 184, 184, 255, 184, 184, 184, 150, 255, 160, 195, 255, 10, 8, 12, 255]);
    const pixels = original.slice();
    recolorWigPixels(pixels, new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 0, 255, 255, 0, 0, 255]), wig);
    assert.ok(pixels.slice(0, 3).some((v, c) => v !== pixels[c + 4]), 'each wig maps the two hair regions to distinct colours');
    assert.deepEqual(pixels.slice(8), original.slice(8), 'unmarked pixels and dark outlines are untouched');
    assert.equal(pixels[7], 150, 'dye preserves antialiased alpha');
  }
  {
    const pixels = new Uint8ClampedArray([184, 184, 184, 255]);
    recolorWigPixels(pixels, new Uint8ClampedArray([64, 64, 0, 255]), 5);
    assert.ok(pixels[0] > 92 && pixels[2] > pixels[0], 'filtered region boundaries blend with the original');
  }
  for (const m of ['pareo-wig', 'pareo-wig-fail']) assert.ok(!!STATUS_MARKS[m], m + ' look is registered');
  const fresh = (p2x = 520, foe = at('test-heavy')) => {
    const g = newGame(pi, foe); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  const wig = (f: { mods: { kind: string; left: number; tag?: string; v?: number }[] }) =>
    f.mods.find(m => m.kind === 'look' && m.tag === 'pareo-wig' && m.left > 0)?.v;
  // U: the foe walks off after the cast and is still caught; a body held in the air is run under
  {
    const { g, p1, p2 } = fresh(560);
    const hp = p2.hp;
    g.attack(p1, 2);
    let down = false, ears = 0;
    for (let i = 0; i < 160; i++) {
      if (i < 30) p2.x += 2.5;
      g.step(STEP);
      if (p2.knocked > 0) down = true;
      if (g.effects.some(e => e.type === 'pareo-ears' && e.life > .2)) ears++;
    }
    assert.ok(ears * STEP > .3, 'the dog ears stay up for the run: ' + (ears * STEP).toFixed(2) + 's');
    assert.ok(down && hp - p2.hp > 15, 'the chase catches a foe on the move: ' + (hp - p2.hp).toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh(520);
    const hp = p2.hp;
    g.attack(p1, 2);
    for (let i = 0; i < 160; i++) { p2.y = FLOOR - 150; p2.vy = 0; g.step(STEP); }
    assert.equal(p2.hp, hp, 'a jump lets her run under');
  }
  // I: a wig with its buff; 丸山彩 across the stage means 彩粉; a hit in the spin leaves the half-done wig
  {
    const { g, p1 } = fresh(800, at('aya'));
    g.attack(p1, 3);
    run(g, .6);
    assert.equal(wig(p1), 0, 'for 丸山彩 the wig is 彩粉');
    assert.ok(p1.mods.some(m => m.kind === 'regen' && m.left > 0), '彩粉 heals');
  }
  {
    const { g, p1, p2 } = fresh(370);
    g.attack(p1, 3);
    run(g, .05);
    p2.facing = -1;
    g.attack(p2, 0);
    run(g, .6);
    assert.equal(wig(p1), 5, 'hit mid-spin: 日菜蓝 + 白');
    assert.ok(!p1.mods.some(m => m.tag === 'pareo-wig' && m.kind !== 'look' && m.left > 0), 'and no buff');
  }
  // O: a melee swing into open arms costs half, pays twice that in 气, and earns the flying kick
  {
    const { g, p1, p2 } = fresh(400);
    p1.energy = 0;
    g.attack(p1, 4);
    run(g, .1);
    const hp1 = p1.hp, hp2 = p2.hp;
    g.attack(p2, 1);
    let down = false;
    for (let i = 0; i < 150; i++) { g.step(STEP); if (p2.knocked > 0) down = true; }
    const taken = hp1 - p1.hp;
    assert.ok(taken > 0 && taken < 40, 'she takes half the kick: ' + taken.toFixed(1));
    assert.ok(p1.energy >= taken * 2 - 1, 'and banks twice that: ' + p1.energy.toFixed(1));
    assert.ok(down && hp2 > p2.hp, 'then kicks them down');
  }
  // L: grey, held, rushed, kicked; a jump over the wave skips the rest
  const ult = (jump: boolean) => {
    const { g, p1, p2 } = fresh(520);
    p1.energy = 150;
    const hp = p2.hp;
    assert.equal(g.attack(p1, 5), true, '150 气 casts 灰色重染');
    let down = false, gray = false, chu = false;
    for (let i = 0; i < 420; i++) {
      if (jump && (p1.attack?.t ?? 1) < .5) { p2.y = FLOOR - 150; p2.vy = 0; }
      g.step(STEP);
      if (p2.knocked > 0) down = true;
      if (g.effects.some(e => e.type === 'pareo-gray')) gray = true;
      if (g.effects.some(e => e.type === 'pareo-chu')) chu = true;
    }
    return { dmg: hp - p2.hp, down, gray, chu };
  };
  const plain = ult(false), hop = ult(true);
  assert.ok(plain.gray && plain.chu, 'the world goes grey and CHU² shows up');
  assert.ok(plain.down && plain.dmg > 90, 'the rush and the kick land: ' + plain.dmg.toFixed(1));
  assert.ok(hop.dmg < 1, 'over the wave, nothing lands: ' + hop.dmg.toFixed(1));
}

// 大厅 / 横屏版式的尺寸规则：
// - 横屏判定只在 mobile.ts：CSS 跟 html.ph-land / ph-port / lobby-mode / ph-phone 走，不再写 LANDSCAPE_PHONE 的媒体查询；
// - 大厅入口群是 400×311 的设计尺寸盒子，整体 scale(--lu)，盒子里不许有跟视口走的尺寸；
// - 大屏（PC / iPad 开大厅模式）后台页用桌面版式，不整体放大；大厅入口群用 zoom 按真实分辨率重排。
{
  const css = readFileSync('src/style.css', 'utf8');
  const mobile = readFileSync('src/ui/mobile.ts', 'utf8');
  assert.ok(!css.includes('@media (max-height: 540px) and (min-aspect-ratio: 4 / 3)'), 'landscape-phone CSS follows html.ph-land (mobile.ts), not its own media query');
  assert.ok(['ph-land', 'ph-port', 'lobby-mode'].every(c => mobile.includes(`'${c}'`)), 'mobile.ts owns the layout classes on <html>');
  assert.ok(/\.lb-deck \{[^}]*width: 400px; height: 311px;[^}]*transform: scale\(var\(--lu, 1\)\)/.test(css), 'lobby deck is a 400×311 design box scaled by --lu');
  assert.ok(!/hub-scaled|--hubs-/.test(css), 'hub pages are never scaled up as a picture: big screens get the desktop layout, crisp');
  const deck = css.split('\n').filter(l => /:where\(html\.lobby-mode\) \.(lb-|lobby)/.test(l) && /\d(vw|vh)\b|clamp\([^)]*v[wh]/.test(l));
  assert.deepEqual(deck, [], 'lobby deck sizes are design px, never viewport-relative');
}

// 角色短称（data/shortNames.ts）：每个角色都要有，取日文原名里的「名」，
// 所以一定是全名的结尾（高松灯 → 灯）。不许按字数截（name.slice(-2) 会得到「松灯」）。
{
  for (const c of GAME_ROSTER) {
    const s = SHORT_NAMES[c.id];
    assert.ok(s, `short name missing for ${c.id} (${c.name}): add it to src/data/shortNames.ts and the doc`);
    assert.ok(c.name.endsWith(s), `short name of ${c.name} must be the end of the full name (given name), got ${s}`);
  }
  const lobbySrc = readFileSync('src/ui/lobby.ts', 'utf8') + readFileSync('src/ui/select.ts', 'utf8');
  assert.ok(!/\.name\.slice\(-\d\)/.test(lobbySrc), 'short names come from shortName(), never from slicing the full name');
}

// 动效与加载：
// - 进后台页、开弹窗只做快速渐入 / 渐出：不从卡片铺开（clip-path）、没有入场级联、弹窗不放大；状态不等动画事件。
// - 「减少动态效果」只从 ui/motion.ts 读（开发工具能统一模拟）。
// - 加载闸的快进、超时和取消用 checkHub 验证。
{
  const css = readFileSync('src/style.css', 'utf8');
  const hubSrc = readFileSync('src/ui/hub.ts', 'utf8');
  assert.ok(!/clipPath|clip-path/.test(hubSrc), 'hub pages open with a quick fade, not a clip-path reveal from the tapped card');
  assert.ok(!/onfinish/.test(hubSrc), 'hub state never waits on an animation event (a page that is not rendering never fires it)');
  assert.ok(!/\.hub\.entering|\.mc-in\b|ab-in|fv-in/.test(css), 'no entry cascades on hub pages or their dialogs');
  const appear = css.match(/@keyframes dialog-appear \{[^\n]*\}/)?.[0] ?? '';
  assert.ok(appear && !/scale/.test(appear), 'dialogs fade in, they do not zoom');
  const ts = process.getBuiltinModule('fs').readdirSync('src', { recursive: true }).map(f => 'src/' + f.replace(/\\/g, '/')).filter(f => f.endsWith('.ts'));
  const leaks = ts.filter(f => f !== 'src/ui/motion.ts' && readFileSync(f, 'utf8').includes('prefers-reduced-motion'));
  assert.deepEqual(leaks, [], 'reduced motion is read only through ui/motion.ts (reducedMotion())');
  // 关上后台页是瞬间的：不渐出、不留计时器，隐藏和交还点击同步做完。渐出途中透明的后台页会吃掉点击（「按入口格没反应」）。
  const close = hubSrc.slice(hubSrc.indexOf('export function closeHub'), hubSrc.indexOf('export function bindHub'));
  assert.ok(!/fadeOut|animate\(|setTimeout|requestAnimationFrame/.test(close), 'closing the hub has no fade, animation or timer');
  assert.ok(/hub\.hidden = true;/.test(close) && /removeAttribute\('inert'\)/.test(close), 'closing the hub hides it and hands taps back to the lobby in the same tick');
}

// rui: 八潮瑠唯。U is one straight thrust — 脆弱 on a clean hit, a heavy 削防 on a guard, a jump clears it; I is the council
// seal (沉默 in the 'rui-seal' look); O is thrown and done (脱手技, a walk drops the recovery) while chocolate rains on the patch
// ahead on its own clock — a jump does not help, walking off does; L lays five
// strings that reach the air too, then the floor resonance that knocks down — a jump as the colour comes in clears it —
// on a plan that breaks at the fifth string.
// 绷住了: 混乱 never lands on her, and 透子's laugh frails her half as long.
{
  const ri = at('rui');
  const data = ROSTER[ri];
  assert.ok(ri === at('tsukushi') + 1, '八潮瑠唯 sits with Morfonica, after 筑紫');
  assert.ok(data.unfazed?.status.includes('confuse'), 'she does not crack');
  assert.ok(!!STATUS_MARKS['rui-seal'], 'her 沉默 look is registered');
  const fresh = (p2x = 520) => {
    const g = newGame(ri, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  // U: the thrust
  {
    const { g, p1, p2 } = fresh(500);
    const hp = p2.hp;
    g.attack(p1, 2);
    let frail = 0;
    for (let i = 0; i < 90; i++) { g.step(STEP); frail = Math.max(frail, p2.frail); }
    assert.ok(hp - p2.hp > 8, 'the point lands from range: ' + (hp - p2.hp).toFixed(1));
    assert.ok(frail > 2 && Math.abs(p2.frailBonus - .2) < 1e-9, 'and leaves them 脆弱: ' + frail.toFixed(2));
  }
  {
    const { g, p1, p2 } = fresh(500);
    g.keyDown('ArrowDown'); run(g, .1);
    const guard = p2.guard;
    g.attack(p1, 2);
    run(g, .6);
    assert.ok(guard - p2.guard >= 35, 'a guard holds it and pays: ' + (guard - p2.guard).toFixed(1));
    assert.equal(p2.frail, 0, 'no 脆弱 through a guard');
  }
  {
    const { g, p1, p2 } = fresh(500);
    const hp = p2.hp;
    p2.vy = -720; run(g, .06);
    g.attack(p1, 2);
    run(g, .75);
    assert.equal(p2.hp, hp, 'a jump clears the thrust');
  }
  // I: the seal
  {
    const { g, p1, p2 } = fresh(560);
    g.attack(p1, 3);
    let sealed = false;
    for (let i = 0; i < 180; i++) { g.step(STEP); if (p2.mods.some(m => m.kind === 'silence' && m.left > 0 && m.mark === 'rui-seal')) sealed = true; }
    assert.ok(sealed, 'the council seal silences them in her look');
    assert.ok(!g.canAttack(p2, 2), 'they cannot cast while sealed');
  }
  // O: the chocolate rain
  {
    const { g, p1, p2 } = fresh(560);
    const hp = p2.hp;
    g.attack(p1, 4);
    let airHit = false, last = p2.hp, shadow = false;
    for (let i = 0; i < 220; i++) {
      if (i === 70) p2.vy = -720;
      g.step(STEP);
      if (p2.hp < last && p2.y < FLOOR - 20) airHit = true;
      last = p2.hp;
      if (g.effects.some(e => e.type === 'rui-shadow')) shadow = true;
    }
    assert.ok(shadow, 'the shadow warns first');
    assert.ok(airHit, 'a jump does not get out from under it');
    assert.ok(hp - p2.hp > 25, 'the boxes land: ' + (hp - p2.hp).toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh(560);
    const hp = p2.hp;
    g.attack(p1, 4);
    run(g, .45);
    p2.x = 900;
    run(g, 1.3);
    assert.equal(p2.hp, hp, 'walking off the shadow clears it');
  }
  {
    const { g, p1, p2 } = fresh(560);
    const hp = p2.hp;
    g.attack(p1, 4);
    run(g, .36);
    assert.ok(p1.attack, 'right after the throw she is still in the pose');
    g.keyDown('KeyA'); run(g, .05);
    assert.equal(p1.attack, null, 'a walk drops the recovery at once');
    run(g, .3);
    g.keyUp('KeyA');
    assert.ok(p1.x < 300, 'and she walks away');
    run(g, 1.2);
    assert.ok(hp - p2.hp > 25, 'the rain keeps falling without her: ' + (hp - p2.hp).toFixed(1));
  }
  {
    const { g, p1 } = fresh(560);
    g.attack(p1, 4);
    run(g, .65);
    assert.equal(p1.attack, null, 'standing still she is free in well under a second');
  }
  // L: five strings and the resonance
  {
    const { g, p1 } = fresh();
    assert.equal(p1.energyMax, 120);
    p1.energy = 119;
    assert.equal(g.attack(p1, 5), false, '119 energy cannot cast it');
    p1.energy = 120;
    assert.equal(g.attack(p1, 5), true, '120 energy casts it');
  }
  const ult = (mode: 'stand' | 'jump' | 'block') => {
    const { g, p1, p2 } = fresh();
    if (mode === 'block') { g.keyDown('ArrowDown'); run(g, .1); }
    p1.energy = p1.energyMax;
    const hp = p2.hp;
    g.attack(p1, 5);
    let down = false, broke = false;
    for (let i = 0; i < 420; i++) {
      if (mode === 'jump' && i === 240) p2.vy = -720;
      g.step(STEP);
      if (p2.knocked > 0) down = true;
      if (p2.guardBroken > 0) broke = true;
    }
    return { dmg: hp - p2.hp, down, broke };
  };
  const plain = ult('stand'), hop = ult('jump'), held = ult('block');
  assert.ok(plain.down && plain.dmg > 80, 'every string and the resonance land: ' + plain.dmg.toFixed(1));
  assert.ok(!hop.down && hop.dmg < plain.dmg - 25 && hop.dmg > 40, 'the strings land in the air, a jump clears the resonance: ' + hop.dmg.toFixed(1) + ' / ' + plain.dmg.toFixed(1));
  assert.ok(held.broke && held.down && held.dmg < plain.dmg, 'a held guard breaks on the fifth string: ' + held.dmg.toFixed(1));
  // Every graphic draws through its whole life without NaN, and no blend mode leaks out.
  {
    const bad: string[] = [];
    const ctx = new Proxy({ globalAlpha: 1, globalCompositeOperation: 'source-over' } as Record<string, unknown>, {
      get(o, key: string) {
        if (key in o) return o[key];
        if (key === 'createLinearGradient' || key === 'createRadialGradient') return () => ({ addColorStop() {} });
        return (...args: unknown[]) => { if (args.some(v => typeof v === 'number' && !Number.isFinite(v))) bad.push(key); };
      },
      set(o, key: string, value) { if (typeof value === 'number' && !Number.isFinite(value)) bad.push(key); o[key] = value; return true; },
    }) as unknown as CanvasRenderingContext2D;
    const kinds: [string, number, Partial<Effect>][] = [
      ['rui-thrust', .32, { radius: 220 }], ['rui-pierce', .45, { n: 1 }], ['rui-shadow', 1.3, { radius: 110 }],
      ['rui-box', .9, { t0: .45, n: 0 }], ['rui-box', 1.2, { t0: .5, n: 1 }], ['rui-grey', 2.55, {}],
      ['rui-strings', 2.9, { radius: 560 }], ['rui-wave', .8, { radius: 560 }], ['unfazed', .5, {}],
    ];
    for (const lite of [false, true]) for (const dir of [-1, 1]) for (const [type, max, extra] of kinds) {
      for (let k = 0; k <= 20; k++) {
        assert.ok(drawRuiFx(ctx, { type, x: 400, y: FLOOR, color: '#669988', max, life: max * (1 - k / 20) + .001, dir, ...extra }, lite), type + ' is hers');
        assert.equal(ctx.globalCompositeOperation, 'source-over', type + ' leaves the blend mode alone');
      }
    }
    for (let k = 0; k < 10; k++) drawRuiShot(ctx, { fx: 'rui-seal', x: 400, y: 300, vx: 520, vy: 0, life: 1 - k / 10, age: k / 10, size: 46 } as never, false);
    auraRuiSeal(ctx, newGame(ri, at('test-heavy')).fighters[0], 181, 1, 3);
    assert.equal(bad.length, 0, 'no NaN reaches the canvas: ' + bad.join(','));
  }
  // 绷住了
  {
    const g = newGame(at('nanami'), ri); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 480; p1.facing = 1; p2.facing = -1;
    const hp = p2.hp;
    g.attack(p1, 4);
    let confused = false, shrug = false;
    for (let i = 0; i < 240; i++) { g.step(STEP); if (hasStatus(p2, 'confuse')) confused = true; if (g.effects.some(e => e.type === 'unfazed')) shrug = true; }
    assert.ok(p2.hp < hp && !confused && shrug, 'the bubbles hit her and she does not crack');
  }
  {
    const g = newGame(at('toko'), ri); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 480; p1.facing = 1; p2.facing = -1;
    g.attack(p1, 4);
    let frail = 0;
    for (let i = 0; i < 120; i++) { g.step(STEP); frail = Math.max(frail, p2.frail); }
    assert.ok(frail > 1.5 && frail <= 2.01, '透子 laughs and it lasts half as long: ' + frail.toFixed(2));
  }
}

// shiori: 香农栞（隐藏，■■■ / 编织者）。U puts a sigil under the nearest foe ahead and closes it: damage and 沉默
// (1.8 s; 2.6 s if they were swinging while it read them; stepping out of it dodges); I is the page barrier: a melee hit
// in the window is refused (no damage) and the hitter is pushed off with 削弱, a shot is stopped and goes back as a page;
// O is held: a tap is 俳句 (three petals), 0.6 s 颂诗 (fourteen pages), 1.2 s 巨典 (the book, knockdown, lets go by
// itself); L (200 气) is 圣典裁决: four acolytes cross the foe, then the verdict knocks down and silences.
{
  const sh = at('shiori');
  const data = ROSTER[sh];
  assert.ok(data.hidden, '编织者 are hidden characters');
  assert.equal(BAND_BY_ID.get('weavers')?.name, '■■■', 'the group is written as three black squares');
  assert.equal(BAND_BY_ID.get('weavers')?.trueName, '编织者', 'its true name is kept for the reveal');
  assert.equal(ipOf(data), 'moe-world');
  assert.equal(SHORT_NAMES.shiori, '栞');
  assert.ok(data.view.kind === 'sprite' && !data.view.extras?.length, 'everything past her two sheets is drawn in code');
  const fresh = (p2x = 520) => {
    const g = newGame(sh, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  const silenced = (f: Fighter) => f.mods.find(m => m.kind === 'silence' && m.left > 0 && m.mark === 'shiori-seal');
  // 悬浮: the float is a picture only — her body stays on the floor; the round opens on her settling down from above,
  // a knockdown drops her onto the floor, and her acolytes float at her own rest height.
  {
    const hv = data.view.kind === 'sprite' ? data.view.hover : undefined;
    if (!hv) throw Error('FAIL: Shiori has a hover profile');
    assert.ok(hv.lift > 0 && hv.aura === 'shiori-hover', 'she floats');
    assert.equal(hv.lift, SHIORI_HOVER_LIFT, 'acolytes float at her height');
    const { g, p1 } = fresh();
    stepHover(p1, g.age);
    assert.ok(hoverLift(p1) > hv.lift + 40, 'the round opens on her descent');
    for (let i = 0; i < 240; i++) { g.step(STEP); stepHover(p1, g.age); }
    assert.equal(p1.y, FLOOR, 'her body stays on the floor');
    assert.ok(Math.abs(hoverLift(p1) - hv.lift) <= hv.bob + 1, 'settled at rest height: ' + hoverLift(p1).toFixed(1));
    for (let i = 0; i < 30; i++) { p1.knocked = 1; g.step(STEP); stepHover(p1, g.age); }
    assert.ok(hoverLift(p1) < 1, 'knocked down, she lies on the floor: ' + hoverLift(p1).toFixed(2));
    // She never walks or crouches into a jump: the glide holds the first walk cell, a jump keeps her resting pose.
    const { p1: q } = fresh();
    q.walk = 1;
    assert.deepEqual([clipFor(q).col, clipFor(q).row], [1, 0], 'the glide holds the first walk cell');
    q.walk = 0; q.y = FLOOR - 100;
    assert.deepEqual([clipFor(q).col, clipFor(q).row], [0, 0], 'a jump keeps her resting pose');
  }
  // U: the seal lands and silences; swinging while it reads seals longer; walking out of it dodges.
  {
    const { g, p1, p2 } = fresh(480);
    const hp = p2.hp;
    g.attack(p1, 2);
    let most = 0;
    for (let i = 0; i < 120; i++) { g.step(STEP); most = Math.max(most, silenced(p2)?.left ?? 0); }
    assert.ok(hp - p2.hp > 20 && most > 1.6 && most <= 1.81, 'the seal lands: ' + (hp - p2.hp).toFixed(1) + ' / ' + most.toFixed(2));
    assert.equal(g.canAttack(p2, 2), false, '沉默 keeps U I O L in');
  }
  {
    const { g, p1, p2 } = fresh(480);
    g.attack(p1, 2);
    run(g, .1);
    g.attack(p2, 0);
    let most = 0;
    for (let i = 0; i < 120; i++) { g.step(STEP); most = Math.max(most, silenced(p2)?.left ?? 0); }
    assert.ok(most > 2.4, '触犯戒律 seals longer: ' + most.toFixed(2));
  }
  {
    const { g, p1, p2 } = fresh(480);
    g.attack(p1, 2);
    run(g, .05);
    p2.x = 700;
    for (let i = 0; i < 120; i++) g.step(STEP);
    assert.ok(!silenced(p2), 'out of the sigil, out of the seal');
  }
  // I: a melee hit is refused and the hitter pushed off weakened; a shot comes back as a page.
  {
    const { g, p1, p2 } = fresh(390);
    g.attack(p1, 3);
    run(g, .1);
    const mine = p1.hp;
    g.attack(p2, 0);
    let weak = false;
    for (let i = 0; i < 120; i++) { g.step(STEP); if (p2.mods.some(m => m.kind === 'dmgDealt' && m.left > 0 && m.mark === 'shiori-weak')) weak = true; }
    assert.equal(p1.hp, mine, 'the refused hit does no damage');
    assert.ok(weak && p2.x > 420, 'the hitter is pushed off and weakened');
  }
  {
    const g = newGame(sh, at('test-ranged')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = 700; p1.facing = 1; p2.facing = -1;
    g.attack(p2, 2);
    run(g, .2);
    g.attack(p1, 3);
    const mine = p1.hp, theirs = p2.hp;
    let page = false;
    for (let i = 0; i < 180; i++) { g.step(STEP); if (g.projectiles.some(p => p.fx === 'shiori-page' && p.owner === p1.id)) page = true; }
    assert.ok(page && p1.hp === mine, 'the shot is stopped and a page goes back');
    assert.ok(p2.hp < theirs, 'the page lands on the sender: ' + (theirs - p2.hp).toFixed(1));
  }
  // O: the stage follows how long the key is held.
  const pray = (hold: number, p2x = 520) => {
    const { g, p1, p2 } = fresh(p2x);
    const key = CONTROLS[p1.controller!].attacks[4];
    g.keys.add(key);
    g.attack(p1, 4);
    let stage = 0, knocked = false;
    const petals = new Set<object>(), pages = new Set<object>();
    const hp = p2.hp;
    for (let i = 0; i < 400; i++) {
      if (i * STEP >= hold) g.keys.delete(key);
      g.step(STEP);
      if (p1.attack?.skill.fx === 'shiori-prayer') stage = Math.max(stage, p1.attack.mode ?? 0);
      for (const p of g.projectiles) if (p.fx === 'shiori-haiku') petals.add(p); else if (p.fx === 'shiori-page') pages.add(p);
      if (p2.knocked > 0) knocked = true;
    }
    return { stage, petals: petals.size, pages: pages.size, knocked, lost: hp - p2.hp };
  };
  {
    const tap = pray(.05);
    assert.ok(tap.stage === 1 && tap.petals === 3 && tap.lost > 40, '俳句 is three petals: ' + JSON.stringify(tap));
    const sonnet = pray(.8, 420);
    assert.ok(sonnet.stage === 2 && sonnet.pages === 14 && sonnet.lost > 20, '颂诗 fans the pages: ' + JSON.stringify(sonnet));
    const tome = pray(5, 480);
    assert.ok(tome.stage === 3 && tome.knocked && tome.lost >= 85, '巨典 lets go by itself and knocks down: ' + JSON.stringify(tome));
  }
  {
    // A hit while she prays breaks it off.
    const { g, p1, p2 } = fresh(380);
    const key = CONTROLS[p1.controller!].attacks[4];
    g.keys.add(key);
    g.attack(p1, 4);
    run(g, .5);
    g.attack(p2, 1);
    for (let i = 0; i < 120; i++) g.step(STEP);
    assert.ok(!g.projectiles.some(p => p.owner === p1.id) && p1.attack?.skill.fx !== 'shiori-prayer', 'the prayer breaks off');
  }
  // L: four acolytes and the verdict; knockdown and 沉默.
  {
    const { g, p1, p2 } = fresh(640);
    p1.energy = p1.energyMax;
    assert.ok(p1.energyMax >= 200, 'the bar holds 200');
    const hp = p2.hp;
    assert.equal(g.attack(p1, 5), true, '圣典裁决 casts');
    const acolytes = new Set<object>();
    let down = false, sealed = false;
    for (let i = 0; i < 480; i++) {
      g.step(STEP);
      for (const e of g.effects) if (e.type === 'shiori-acolyte') acolytes.add(e);
      if (p2.knocked > 0) down = true;
      if (silenced(p2)) sealed = true;
    }
    assert.equal(acolytes.size, 4, 'four acolytes');
    assert.ok(down && sealed && hp - p2.hp > 160 && hp - p2.hp < 260, 'the verdict lands: ' + (hp - p2.hp).toFixed(1));
  }
  // Every picture draws and restores the canvas.
  {
    let depth = 0;
    const methods = new Map<string, (...args: unknown[]) => unknown>();
    const ctx = new Proxy({ globalAlpha: 1, globalCompositeOperation: 'source-over' } as Record<string, unknown>, {
      get(o, key: string) {
        if (key in o) return o[key];
        if (!methods.has(key)) methods.set(key, (...args: unknown[]) => {
          for (const value of args) if (typeof value === 'number') assert.ok(Number.isFinite(value), `Shiori ${key} stays finite`);
          if (key === 'save') depth++;
          if (key === 'restore') depth--;
          if (key === 'arc') assert.ok(Number(args[2]) >= 0, 'Shiori arc radius');
          if (key === 'ellipse') assert.ok(Number(args[2]) >= 0 && Number(args[3]) >= 0, 'Shiori ellipse radii');
          if (key === 'createLinearGradient' || key === 'createRadialGradient') return { addColorStop() {} };
        });
        return methods.get(key);
      },
    }) as unknown as CanvasRenderingContext2D;
    const seen = new Set<string>();
    for (const slot of [2, 3, 4, 5]) {
      const { g, p1, p2 } = fresh(slot === 3 ? 390 : 480);
      p1.energy = 200;
      g.attack(p1, slot);
      for (let i = 0; i < 420; i++) {
        if (slot === 3 && i === 12) g.attack(p2, 0);
        g.step(STEP);
        for (const e of g.effects) if (e.type.startsWith('shiori-') && !e.type.includes('@')) seen.add(e.type);
        for (const p of g.projectiles) if (p.fx.startsWith('shiori-')) { assert.ok(drawShioriShot(ctx, p, false), p.fx + ' draws'); assert.equal(depth, 0); }
      }
    }
    for (const type of ['sigil', 'cast-glow', 'seal-slam', 'bind', 'pages', 'refuse-flash', 'refuse-push', 'pray', 'charter', 'acolyte', 'acolyte-hit', 'gather', 'verdict', 'verdict-front']) {
      assert.ok(seen.has('shiori-' + type), 'her moves spawn shiori-' + type);
    }
    for (const type of ['shiori-pray-up', 'shiori-tome', 'shiori-weak-aura']) seen.add(type);
    for (const lite of [false, true]) for (const dir of [-1, 1]) for (const type of seen) {
      for (let i = 0; i <= 24; i++) {
        const e = { type, x: 450, y: FLOOR, color: '#D97757', max: 1.3, life: 1.3 - i * 1.3 / 24, age: i * .05, radius: type === 'shiori-acolyte' ? 300 * dir : 181, dir, n: i % 3, hit: i % 2 === 0, t0: .3 };
        assert.ok(drawShioriFx(ctx, e, lite), `Shiori draws ${type}`);
        assert.equal(depth, 0, 'Shiori restores the canvas after ' + type);
      }
    }
    const f = newGame(sh, at('test-heavy')).fighters[1];
    for (let i = 0; i <= 10; i++) auraShioriSeal(ctx, f, 181, 1.5 - i * .15, i * .1, i % 2 === 0);
    assert.equal(depth, 0, 'the seal look restores the canvas');
  }
}

// orimoe: 织萌（隐藏，■■■ / 编织者组；萌趣世界的神）。天灾型: U drops three warp threads on the foe's spot of the
// moment (霸体, the third knocks down; stepping off the lit thread dodges); I sends the shuttle across the whole floor
// (only a jump clears it); O throws a thread the whole stage at chest height and reels in whoever it catches (a guard
// snaps it); L (180 气) stops time for 2 s, sews eight stitches and settles them all at once when the tapestry tears.
// 造物主: immune to every status, half the knockback.
{
  const zm = at('orimoe');
  const data = ROSTER[zm];
  assert.ok(data.hidden && data.bands?.[0] === 'weavers', 'she sits with the weavers, hidden');
  assert.equal(SHORT_NAMES.orimoe, '织萌');
  assert.equal(data.unfazed?.status.length, 6, '造物主 shrugs off every status');
  assert.equal(data.knockTaken, .5, '造物主 takes half the knockback');
  const hv = data.view.kind === 'sprite' ? data.view.hover : undefined;
  assert.ok(hv && hv.lift === ORIMOE_HOVER_LIFT && hv.aura === 'orimoe-hover', 'she floats');
  const fresh = (p2x = 560) => {
    const g = newGame(zm, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  // 造物主: a status laid on her meets nothing.
  {
    const { g, p1, p2 } = fresh();
    for (const kind of ['confuse', 'silence', 'freeze'] as const) layStatus(g, p2, p1, { kind, time: 2 });
    assert.ok(!hasStatus(p1, 'confuse') && !hasStatus(p1, 'silence') && !hasStatus(p1, 'freeze'), 'no status sticks');
  }
  // U: standing still eats all three; the last knocks down. Walking off the first lit thread dodges it.
  {
    const { g, p1, p2 } = fresh(620);
    const hp = p2.hp;
    g.attack(p1, 2);
    let down = false;
    for (let i = 0; i < 180; i++) { g.step(STEP); if (p2.knocked > 0) down = true; }
    assert.ok(hp - p2.hp > 40 && hp - p2.hp < 60 && down, 'three warps land: ' + (hp - p2.hp).toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh(620);
    const hp = p2.hp;
    g.attack(p1, 2);
    run(g, ORIMOE_WARP.tell[0] + .05);
    p2.x = 820;
    run(g, ORIMOE_WARP.fall[0]);
    assert.equal(p2.hp, hp, 'off the lit thread, the first warp misses');
  }
  // I: a grounded foe anywhere on the floor is swept up; one held in the air over it is not.
  {
    const { g, p1, p2 } = fresh(860);
    const hp = p2.hp;
    g.attack(p1, 3);
    let up = false;
    for (let i = 0; i < 150; i++) { g.step(STEP); if (p2.y < FLOOR - 5) up = true; }
    assert.ok(hp - p2.hp > 20 && up, 'the weft sweeps them up across the stage: ' + (hp - p2.hp).toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh(860);
    const hp = p2.hp;
    g.attack(p1, 3);
    for (let i = 0; i < 150; i++) { p2.y = FLOOR - 120; p2.vy = 0; g.step(STEP); }
    assert.equal(p2.hp, hp, 'a jump clears the weft');
  }
  // O: caught across the stage and reeled in to her; a guard snaps the thread where it is.
  {
    const { g, p1, p2 } = fresh(820);
    const hp = p2.hp;
    g.attack(p1, 4);
    let down = false;
    let nearest = 999;
    for (let i = 0; i < 150; i++) { g.step(STEP); nearest = Math.min(nearest, Math.abs(p2.x - p1.x)); if (p2.knocked > 0) down = true; }
    assert.ok(nearest < 110 && down && hp - p2.hp > 25, 'reeled in and bloomed: ' + nearest.toFixed(0) + ' / ' + (hp - p2.hp).toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh(820);
    g.attack(p1, 4);
    for (let i = 0; i < 150; i++) { p2.blocking = true; p2.facing = -1; g.step(STEP); }
    assert.ok(Math.abs(p2.x - 820) < 40, 'a guard snaps the thread: ' + p2.x.toFixed(0));
  }
  // L: time stops for everyone but her (the clock too), then everything settles at once.
  {
    const { g, p1, p2 } = fresh(620);
    p1.energy = p1.energyMax;
    const hp = p2.hp;
    assert.equal(g.attack(p1, 5), true, '万象停织 casts');
    run(g, ORIMOE_WEAVE.stop + .1);
    assert.equal(g.timeStop, p1.id, 'time stops');
    const clock = g.time, x = p2.x;
    run(g, 1.5);
    assert.equal(g.time, clock, 'the round clock stops with it');
    assert.equal(p2.x, x, 'the foe is still');
    assert.equal(p2.hp, hp, 'the stitches only go on the bill');
    let down = false;
    for (let i = 0; i < 180; i++) { g.step(STEP); if (p2.knocked > 0) down = true; }
    assert.equal(g.timeStop, null, 'the tapestry tears');
    assert.ok(down && Math.abs(hp - p2.hp - weaveTotal(data.skills[5])) < 25, 'the bill settles at once: ' + (hp - p2.hp).toFixed(1));
  }
  // Every picture draws and restores the canvas.
  {
    let depth = 0;
    const methods = new Map<string, (...args: unknown[]) => unknown>();
    const ctx = new Proxy({ globalAlpha: 1, globalCompositeOperation: 'source-over' } as Record<string, unknown>, {
      get(o, key: string) {
        if (key in o) return o[key];
        if (!methods.has(key)) methods.set(key, (...args: unknown[]) => {
          for (const value of args) if (typeof value === 'number') assert.ok(Number.isFinite(value), `Orimoe ${key} stays finite`);
          if (key === 'save') depth++;
          if (key === 'restore') depth--;
          if (key === 'arc') assert.ok(Number(args[2]) >= 0, 'Orimoe arc radius');
          if (key === 'ellipse') assert.ok(Number(args[2]) >= 0 && Number(args[3]) >= 0, 'Orimoe ellipse radii');
          if (key === 'createLinearGradient' || key === 'createRadialGradient') return { addColorStop() {} };
        });
        return methods.get(key);
      },
    }) as unknown as CanvasRenderingContext2D;
    const seen = new Set<string>();
    for (const slot of [0, 1, 2, 3, 4, 5]) {
      const { g, p1, p2 } = fresh(slot <= 1 ? 480 : 700);
      p1.energy = p1.energyMax;
      g.attack(p1, slot);
      for (let i = 0; i < 540; i++) {
        g.step(STEP);
        for (const e of g.effects) if (e.type.startsWith('orimoe-')) seen.add(e.type);
        const a = p1.attack;
        if (g.timeStop !== null && a) {
          drawOrimoeStop(ctx, p1, a, p2, () => {}, i % 2 === 0);
          assert.equal(depth, 0, 'the stopped world restores the canvas');
        }
      }
    }
    for (const type of ['swing', 'warp-tell', 'warp', 'cast-glow', 'hush', 'weft-tell', 'weft', 'trip', 'reel', 'latch', 'bloom', 'weave-cast', 'rip']) {
      assert.ok(seen.has('orimoe-' + type), 'her moves spawn orimoe-' + type);
    }
    for (const type of ['orimoe-guard', 'orimoe-snap', 'orimoe-hover-land']) seen.add(type);
    for (const lite of [false, true]) for (const dir of [-1, 1]) for (const type of seen) {
      for (let i = 0; i <= 24; i++) {
        const e = { type, x: 450, y: FLOOR, color: '#F7A8C8', max: 1.3, life: 1.3 - i * 1.3 / 24, age: i * .05, radius: type.includes('weft') ? 900 : 110, dir, n: i % 4, hit: i % 2 === 0, heavy: i % 3 === 0, t0: .3, tx: 300 * dir, ty: -20 };
        assert.ok(drawOrimoeFx(ctx, e, lite), `Orimoe draws ${type}`);
        assert.equal(depth, 0, 'Orimoe restores the canvas after ' + type);
      }
    }
  }
}

await checkHub();
// 全身立绘：清单、产物、名册与皮肤目录对得上；必杀演出的定格默认关。
{
  const ids = Object.keys(PORTRAITS);
  const files = process.getBuiltinModule('fs').readdirSync('public/portraits', { recursive: true }).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5));
  assert.deepEqual([...files].sort(), [...ids].sort(), 'public/portraits holds exactly the portraits listed in portraits.gen.ts (run npm run portraits)');
  const known = new Set(GAME_ROSTER.map(c => c.id));
  for (const skin of CHAR_SKINS) {
    if (!skin.portrait) continue;
    assert.ok(PORTRAITS[skin.portrait], `skin ${skin.id} resolves its registered portrait`);
    known.add(skin.portrait);
  }
  assert.ok(ids.every(id => known.has(id)), 'every portrait belongs to a roster character or registered skin');
  // 主乐队的角色立绘没到位也公开（过场和特写会退回无人物版）：这里列着、等立绘；到了就从表里删掉。
  const portraitPending = new Set<string>();
  assert.ok([...portraitPending].every(id => !PORTRAITS[id]), 'a pending portrait that has arrived comes off the pending list');
  assert.ok(PLAYABLE.filter(c => !c.hidden && !portraitPending.has(c.id)).every(c => PORTRAITS[c.id]), 'every public playable character has a portrait');
  assert.ok(ids.every(id => /^[0-9a-f]{8}$/.test(PORTRAITS[id].h) && PORTRAITS[id].face.every(v => v > 0 && v < 1)), 'portrait fingerprints and face positions are well-formed');
  const g = new FightGame([ROSTER[0], ROSTER[1]], { mode: 'cpu', difficulty: 1, stage: STAGES[0], audio: { play() {} } });
  assert.ok(!g.options.ultFreeze, 'the L freeze is opt-in');
}
// tensora: 天素罗（隐藏，素世的梗形态）。U: stamp, then a run of half a screen into the first grounded body (further on chip
// fuel). I: strain (no armour — a hit is 耶不出来, half the wait back), an egg that hatches a chick which walks into the foe.
// O: crumbs ahead, heals and feeds the 胖度 gauge, fuels the next U. L (75 气): a floor ring of tear ripples, jumpable; every
// egg and chick of hers cries along. 胖宝宝: a full gauge is 大胖 (霸体) and then empties.
{
  const ts = at('tensora');
  const data = ROSTER[ts];
  assert.equal(groupOf(data), 'none:bang-dream', '天素罗 sits under BanG Dream! 无所属');
  assert.ok(data.hidden, 'a meme form stays hidden');
  assert.equal(SHORT_NAMES.tensora, '天素罗');
  assert.equal(data.skills[5].cost, 75, 'the cry is cheap');
  const fresh = (p2x = 520) => {
    const g = newGame(ts, at('test-heavy')); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  // U: 300 away is in reach; 480 is not, unless she ate a chip first
  {
    const { g, p1, p2 } = fresh(600);
    const hp = p2.hp;
    g.attack(p1, 2);
    run(g, 1);
    assert.ok(hp - p2.hp > 40, 'the run lands: ' + (hp - p2.hp).toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh(780);
    const hp = p2.hp;
    g.attack(p1, 2);
    run(g, 1);
    assert.equal(p2.hp, hp, 'half a screen is all she runs');
  }
  {
    const { g, p1, p2 } = fresh(780);
    p1.mods.push({ kind: 'chips', left: 5 });
    const hp = p2.hp;
    g.attack(p1, 2);
    run(g, 1);
    assert.ok(hp - p2.hp > 40, 'chip fuel runs further');
    assert.ok(!p1.mods.some(m => m.kind === 'chips' && m.left > 0), 'and burns the fuel');
  }
  // I: the egg, the hatch, the chick's bump; a hit while straining is 耶不出来
  {
    const { g, p1, p2 } = fresh(620);
    const hp = p2.hp;
    g.attack(p1, 3);
    run(g, .7);
    assert.equal(g.projectiles.filter(p => p.fx === 'tensora-egg').length, 1, 'one egg laid');
    run(g, 1.8);
    assert.equal(hp, p2.hp, 'an egg does not hurt anyone');
    run(g, 2.2);
    assert.ok(hp - p2.hp > 20, 'the chick walks into them: ' + (hp - p2.hp).toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh(380);
    g.attack(p1, 3);
    run(g, .2);
    p2.cooldowns[0] = 0; g.attack(p2, 0);
    run(g, .4);
    assert.ok(!g.projectiles.some(p => p.fx === 'tensora-egg'), 'no egg comes');
    assert.ok(g.effects.some(e => e.type === 'tensora-fizzle'), '耶不出来');
    assert.ok(p1.cooldowns[3] < data.skills[3].cd * .6, 'half the wait comes back: ' + p1.cooldowns[3].toFixed(2));
  }
  {
    const { g, p1 } = fresh(900);
    for (let i = 0; i < 3; i++) { p1.cooldowns[3] = 0; p1.attack = null; g.attack(p1, 3); run(g, .9); }
    assert.equal(g.projectiles.filter(p => p.fx === 'tensora-egg' && p.life > 0).length, 2, 'two of hers at most');
  }
  // O: heals, feeds the gauge, fuels the run
  {
    const { g, p1 } = fresh(900);
    p1.hp -= 100;
    const hp = p1.hp;
    g.attack(p1, 4);
    run(g, .8);
    assert.equal(p1.hp - hp, 30, 'the chip heals');
    assert.ok(p1.gauge >= 30, 'and fattens: ' + p1.gauge);
    assert.ok(p1.mods.some(m => m.kind === 'chips' && m.left > 0), 'and fuels the next run');
  }
  // L: the ring reaches a grounded foe; a jump clears it; an egg on the field cries along
  {
    const { g, p1, p2 } = fresh(600);
    p1.energy = 75;
    const hp = p2.hp;
    g.attack(p1, 5);
    run(g, 1.6);
    assert.ok(hp - p2.hp > 25, 'the ripples hit: ' + (hp - p2.hp).toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh(600);
    p1.energy = 75;
    const hp = p2.hp;
    g.attack(p1, 5);
    run(g, .66);
    p2.y = FLOOR - 120; p2.vy = -200;
    run(g, .3);
    assert.equal(p2.hp, hp, 'a jump clears the floor ring');
  }
  {
    const { g, p1 } = fresh(900);
    g.attack(p1, 3);
    run(g, .9);
    p1.energy = 75;
    g.attack(p1, 5);
    run(g, 1);
    assert.equal(g.effects.filter(e => e.type === 'tensora-sob').length, 1, 'the egg cries along');
  }
  {
    // Two of hers out; the older one pops just as the cry starts: the other still cries, once.
    const { g, p1 } = fresh(900);
    for (let i = 0; i < 2; i++) { p1.cooldowns[3] = 0; p1.attack = null; g.attack(p1, 3); run(g, .9); }
    p1.energy = 75;
    g.attack(p1, 5);
    run(g, .63);
    g.projectiles.filter(p => p.fx === 'tensora-egg').sort((p, q) => q.age - p.age)[0].life = 0;
    run(g, .45);
    assert.equal(g.effects.filter(e => e.type === 'tensora-sob').length, 1, 'only the one left cries');
    // The pose-bound pictures name her, or they vanish on the first frame.
    for (const e of g.effects) if (e.cast) assert.equal(e.fighter, p1.id, e.type + ' names its fighter');
  }
  // 胖宝宝: full gauge → 大胖 with 霸体, then it empties (and clears even if gauge rises near the end, without inflating ultLeft)
  {
    const { g, p1, p2 } = fresh(900);
    p1.gauge = 100;
    run(g, .1);
    assert.ok(p1.mods.some(m => m.kind === 'bigfat' && m.left > 0), '大胖');
    assert.ok(p1.poise > 0, '霸体 while 大胖');
    run(g, 7.85);
    p1.gauge += 15;
    run(g, .35);
    assert.equal(p1.gauge, 0, 'emptied after: ' + p1.gauge.toFixed(1));
    assert.ok(!p1.mods.some(m => m.kind === 'bigfat'), 'bigfat mod retired');
    // Popping 大胖 during 坏人类！ must not hold the L finisher window open for 8s.
    p1.gauge = 95;
    p1.energy = 75;
    p2.x = 500;
    g.attack(p1, 5);
    run(g, 1.0);
    assert.ok(p1.mods.some(m => m.kind === 'bigfat' && m.left > 0), 'L hit triggered 大胖');
    run(g, 1.5);
    assert.equal(p1.ultLeft, 0, '大胖 passive does not extend ultLeft: ' + p1.ultLeft);
  }
  // U stamp detaches if interrupted during windup; U knocks forward even when crossing center
  {
    const { g, p1, p2 } = fresh(332);
    g.attack(p1, 2);
    run(g, .05);
    const stamp = g.effects.find(e => e.type === 'tensora-stamp');
    assert.ok(stamp?.cast && stamp.fighter === p1.id, 'stamp is bound to cast');
    p2.cooldowns[0] = 0; g.attack(p2, 0);
    run(g, .2);
    assert.ok(!g.effects.some(e => e.type === 'tensora-stamp'), 'interrupted stamp fades away');
  }
  {
    const { g, p1, p2 } = fresh(290);
    const x0 = p2.x;
    g.attack(p1, 2);
    run(g, .5);
    assert.ok(p2.x > x0, 'crossing-center U still knocks forward: ' + p2.x);
  }
}

// morpheus: 莫菲丝（隐藏，明日方舟联动，BanG Dream! 无所属）。卡尔顿们: one at her side from the round start, at most three,
// a foe's swing pops one (it rams on the way out), each knockdown of hers calls another. U: a thread that ticks until they
// close in. I: a sleep root; any other hit wakes them with the 噩梦 bite, the clock running out does not; 丰川祥子 sleeps
// shorter. O: a ring of 卡尔顿 at their feet that bites and slows, and one stays. L: the dog pushes them into the wall,
// runs off and comes back in from the other side.
{
  const mo = at('morpheus');
  const data = ROSTER[mo];
  const fresh = (p2x = 600, foe = at('test-heavy')) => {
    const g = newGame(mo, foe); const [p1, p2] = g.fighters; dummy(g);
    p1.x = 300; p2.x = p2x; p1.facing = 1; p2.facing = -1;
    return { g, p1, p2 };
  };
  const karl = (g: FightGame) => g.projectiles.filter(p => p.fx === 'morpheus-karlton' && p.life > 0);
  // the first 卡尔顿
  {
    const { g } = fresh();
    assert.equal(karl(g).length, 1, 'one 卡尔顿 from the start');
    run(g, 2);
    assert.equal(karl(g).length, 1, 'and no more by itself');
  }
  // In a team, the fighter who lands the knockdown gets credit.
  {
    const foe = ROSTER[at('test-heavy')];
    const g = new FightGame([data, data, foe, foe], { mode: 'team', difficulty: 1, stage: STAGES[0], audio: silent, random: rng(7), controllers: [0, 0, 0, 0] });
    run(g, 2.3);
    const [p1, ally, target] = g.fighters;
    hit(g, p1, target, p1.data.skills[0], { hit: new Set() });
    const sweep = { ...ally.data.skills[1], react: { kind: 'knockdown', knocked: .7 } as const };
    hit(g, ally, target, sweep, { hit: new Set() });
    hit(g, ally, target, sweep, { hit: new Set() });
    g.step(STEP);
    assert.equal(karl(g).filter(p => p.owner === p1.id).length, 1, 'an ally knockdown adds no summon to a live combo');
    assert.equal(karl(g).filter(p => p.owner === ally.id).length, 2, 'only the ally gets a summon for this knockdown');

    const thread = p1.data.skills[2];
    hit(g, p1, target, thread, { hit: new Set() });
    hit(g, ally, target, thread, { hit: new Set() });
    const tethers = target.mods.filter(m => m.kind === 'tether' && m.left > 0);
    assert.deepEqual(tethers.map(m => m.from), [ally.id], 'a new tether replaces the old caster');
  }
  // U: tied, ticking; closing in cuts it
  {
    const { g, p1, p2 } = fresh(640);
    g.attack(p1, 2);
    run(g, .5);
    assert.ok(p2.mods.some(m => m.kind === 'tether' && m.left > 0), 'the thread ties them');
    const hp = p2.hp;
    run(g, 1);
    assert.ok(hp - p2.hp >= 6, 'the thread ticks: ' + (hp - p2.hp).toFixed(1));
    p2.x = p1.x + 80;
    run(g, .05);
    assert.ok(!p2.mods.some(m => m.kind === 'tether' && m.left > 0), 'closing in cuts it');
    assert.ok(!g.effects.some(e => e.type === 'morpheus-tether' && e.life > 0), 'and the line goes');
  }
  // I: asleep; another hit wakes them with the 噩梦 bite
  {
    const { g, p1, p2 } = fresh(560);
    g.projectiles.length = 0;
    g.attack(p1, 3);
    run(g, 1.2);
    assert.ok(p2.root > 0 && p2.rootMark === 'morpheus-dream', 'the bubble puts them to sleep');
    const hp = p2.hp;
    p1.x = p2.x - 90;
    p1.cooldowns[0] = 0;
    g.attack(p1, 0);
    run(g, .3);
    assert.equal(p2.root, 0, 'a hit wakes them');
    assert.ok(hp - p2.hp > 30, '噩梦: the jab and the wake both land: ' + (hp - p2.hp).toFixed(1));
    assert.ok(g.effects.some(e => e.type === 'morpheus-wake'), 'the spiral shatters');
  }
  {
    const { g, p1, p2 } = fresh(560);
    g.projectiles.length = 0;
    g.attack(p1, 3);
    run(g, 1.2);
    assert.ok(p2.root > 0, 'asleep');
    const hp = p2.hp;
    run(g, 2);
    assert.equal(p2.root, 0, 'wakes on the clock');
    assert.equal(p2.hp, hp, 'a sleep that runs out costs nothing');
  }
  {
    const { g, p1, p2 } = fresh(560, at('sakiko'));
    g.projectiles.length = 0;
    g.attack(p1, 3);
    run(g, 1.2);
    assert.ok(p2.root > 0 && p2.root < 1.6 * .75, '丰川祥子 sleeps shorter: ' + p2.root.toFixed(2));
  }
  // I through a guard: the guard takes the damage, not the sleep
  {
    const { g, p1, p2 } = fresh(560);
    g.projectiles.length = 0;
    p2.facing = -1;
    g.attack(p1, 3);
    const hp = p2.hp;
    for (let i = 0; i < Math.round(1.2 / STEP); i++) { if (p2.root <= 0) { p2.blocking = true; p2.blockLeft = .2; } g.step(STEP); }
    assert.ok(p2.root > 0 && p2.rootMark === 'morpheus-dream', 'asleep behind the guard');
    assert.ok(hp - p2.hp < 15, 'the guard took the damage: ' + (hp - p2.hp).toFixed(1));
  }
  {
    const { g, p1, p2 } = fresh();
    p2.guard = 1;
    p2.blocking = true;
    hit(g, p1, p2, p1.data.skills[3], { hit: new Set() });
    assert.ok(p2.guardBroken > 0 && p2.root > 0, 'a guard-breaking bubble still puts the target to sleep');
    p2.root = STEP / 2;
    hit(g, p1, p2, p1.data.skills[0], { hit: new Set() });
    assert.ok(g.effects.some(e => e.type === 'morpheus-wake'), 'a hit on the last fraction of sleep still triggers the nightmare');

    p2.blocking = true;
    p2.guard = 100;
    p2.guardBroken = 0;
    p2.parry = .1;
    hit(g, p1, p2, p1.data.skills[3], { hit: new Set() });
    assert.equal(p2.root, 0, 'a perfect block prevents the sleep');
  }
  // O: the ring bites and slows, and one stays
  {
    const { g, p1, p2 } = fresh(620);
    const hp = p2.hp;
    g.attack(p1, 4);
    run(g, 1.5);
    assert.ok(hp - p2.hp >= 14, 'the ring bites: ' + (hp - p2.hp).toFixed(1));
    assert.ok(p2.mods.some(m => m.kind === 'slow' && m.left > 0), 'and slows');
    run(g, 1);
    assert.equal(karl(g).length, 2, 'one of the ring stays');
  }
  // L: into the wall, off the screen, back in from the other side
  {
    const { g, p1, p2 } = fresh(520);
    p1.energy = 180;
    const hp = p2.hp;
    g.attack(p1, 5);
    let hidden = false, wall = false;
    for (let i = 0; i < Math.round(4 / STEP); i++) {
      g.step(STEP);
      if (violetHidden(p1)) hidden = true;
      if (Math.abs(p2.x - X_MAX) < 1) wall = true;
    }
    assert.ok(hidden, 'she is drawn on the dog, not on foot');
    assert.ok(wall, 'pushed into the wall');
    assert.ok(hp - p2.hp > 90, 'push and slam: ' + (hp - p2.hp).toFixed(1));
    assert.ok(p1.x < 400, 'back in from the other side: ' + p1.x.toFixed(0));
    assert.equal(p1.attack, null, 'and off the dog');
    assert.ok(!g.effects.some(e => e.type === 'morpheus-ride' && e.life > 0), 'the dog is gone');
    assert.equal(karl(g).length, 2, 'the knockdown called a 卡尔顿');
  }
  {
    const { g, p1, p2 } = fresh(900);
    p2.y = FLOOR - 200; p2.vy = 0;
    p1.energy = 180;
    g.attack(p1, 5);
    run(g, 4);
    assert.equal(p1.attack, null, 'a run that meets nobody still comes home');
    assert.ok(p1.x < 400, 'from the other side: ' + p1.x.toFixed(0));
  }
  // L through a guard: pushed all the same, the guard worn down on the way, the wall lands
  {
    const { g, p1, p2 } = fresh(X_MAX - 5);
    p1.x = X_MAX - 125;
    p1.energy = 180;
    g.keyDown(CONTROLS[1].block);
    g.step(STEP);
    g.attack(p1, 5);
    const seed = new Rng(1);
    for (let i = 0; i < Math.round(1.5 / STEP) && !violetHidden(p1); i++) g.step(STEP);
    assert.ok(violetHidden(p1), 'the ride reached its running pose');
    loadGame(g, seed, dumpGame(g, seed));
    for (let i = 0; i < Math.round(2 / STEP) && p2.knocked <= 0; i++) g.step(STEP);
    assert.ok(p2.guardBroken > 0 && p2.knocked > 0, 'a held guard breaks before the slam even when cornered');
    run(g, 2);
    assert.ok(p1.x < 400 && !p1.attack, 'the ride returns after restoring the active cast');
  }
  // a foe's swing pops a 卡尔顿 and it rams them
  {
    const { g, p1, p2 } = fresh(600);
    const k = karl(g)[0];
    k.ticked = 99;
    run(g, .5);
    p2.x = k.x - 70; p2.facing = 1;
    const hp = p2.hp;
    p2.cooldowns[0] = 0; g.attack(p2, 0);
    run(g, .2);
    assert.equal(karl(g).length, 0, 'popped');
    assert.ok(p2.hp < hp, 'and it rams them on the way out');
    void p1;
  }
  {
    const { g, p1, p2 } = fresh();
    const k = karl(g)[0];
    k.x = p1.x;
    k.y = FLOOR - 80;
    const skill = { ...p2.data.skills[0], type: 'projectile' as const, fx: 'probe-shot' };
    const q = { ...k, owner: p2.id, skill, fx: skill.fx, settled: false, hit: new Set<number>() };
    g.projectiles.push(q);
    const hp = p1.hp;
    g.step(STEP);
    assert.ok(!g.projectiles.includes(k) && !g.projectiles.includes(q), 'a shot and the Karlton it strikes are both removed');
    assert.equal(p1.hp, hp, 'the cancelled shot cannot hit the owner on the same step');
  }
}

// story mode: every stage resolves valid scenes/characters/scripts, battles step cleanly, and stage blocking stays finite
{
  const seenIds = new Set<string>();
  const stageIds = new Set(STAGES.map(s => s.id));
  for (const ch of CHAPTERS) {
    assert.ok(ch.stages.length > 0, `chapter ${ch.no} has stages`);
    for (const s of ch.stages) {
      assert.ok(!seenIds.has(s.id), `duplicate story stage id: ${s.id}`);
      seenIds.add(s.id);
      assert.ok(stageIds.has(s.scene), `${s.id} scene ${s.scene} exists`);
      for (const id of s.cast) assert.ok(GAME_ROSTER.some(c => c.id === id), `${s.id} cast ${id} exists`);

      const raw = readFileSync(`story/ch${ch.no}/${s.id}.md`, 'utf8');
      const sc = parseScript(raw);
      assert.equal(sc.id, s.id, `${s.id} script id matches`);
      assert.equal(sc.type, s.type, `${s.id} script type matches`);
      assert.equal(sc.scene, s.scene, `${s.id} script scene matches`);

      let cast: StageBody[] = [];
      const present = () => cast.filter(a => !a.leaving);
      const mk = (name: string, slot: string): StageBody => {
        const x = SLOT_X[slot] ?? 640;
        const a: StageBody = { name, x, to: x, face: x < 640 ? 1 : -1, pose: 'idle', leaving: false, revealed: false, lock: false, flip: null };
        cast = cast.filter(o => o.name !== name).concat(a);
        return a;
      };
      for (const o of sc.opening) mk(o.who, o.slot);
      openStage(cast);
      const allCmds = [...sc.pre, ...sc.post];
      for (let i = 0; i < allCmds.length; i++) {
        const c = allCmds[i];
        if (c.k === 'prop') {
          assert.ok(!!PROPS[c.name], `${s.id} prop ${c.name} exists`);
          assert.ok(PROP_VERBS.includes(c.verb), `${s.id} prop verb ${c.verb} valid`);
        } else if (c.k === 'fx') {
          if (c.verb === '收') assert.ok(FX_LASTING.includes(c.arg ?? ''), `${s.id} fx收 ${c.arg} valid`);
          else assert.ok(FX_NAMES.includes(c.verb), `${s.id} fx ${c.verb} valid`);
        } else if (c.k === 'act') {
          if (c.id) assert.ok(GAME_ROSTER.some(r => r.id === c.id), `${s.id} actor ${c.who} resolves`);
          if (c.verb === '走入') {
            const a = mk(c.who, c.arg ?? '中');
            stageEnter(present(), a, c.arg);
          } else {
            const a = present().find(o => o.name === c.who);
            if (a && c.verb !== '消散' && !(c.verb === '退场' && c.who === '墨提斯' && !c.arg)) {
              const target = (c.verb === '靠近' || c.verb === '背对' || c.verb === '面向') && c.arg ? present().find(o => o.name === c.arg) : undefined;
              stageBlock(present(), a, c.verb, c.arg, { target });
            } else if (a && (c.verb === '消散' || c.verb === '退场')) {
              a.leaving = true;
            }
          }
          if (allCmds[i + 1]?.k !== 'act') {
            for (const a of cast) a.x = a.to;
            cast = present();
            stageReaim(cast, (a, dir) => { a.face = dir; });
          }
          for (const a of cast) assert.ok(Number.isFinite(a.x) && Number.isFinite(a.to), `${s.id} actor ${a.name} stays finite`);
        } else if (c.k === 'line' && c.who && c.who !== '织萌' && c.who !== '薇欧拉' && c.who !== '？？？') {
          assert.ok(!!idOf(c.who), `${s.id} speaker ${c.who} resolves`);
        }
      }

      if (s.battle) {
        const usIds = s.battle.us ?? [...HEROES];
        const foes = storyFoes(s);
        assert.ok(usIds.length >= 1 && foes.length >= 1, `${s.id} has combatants`);
        assert.ok(['2v2', '2v1', '1v1', '1v2'].includes(formatOf(s.battle)), `${s.id} valid format`);
        for (const g of s.battle.goals) assert.ok(goalText(g).length > 0, `${s.id} goal text non-empty`);
        const us = usIds.map(id => ROSTER_BY_ID.get(id)!);
        const foeChars = foes.map(f => { const c = ROSTER_BY_ID.get(f.id)!; return f.hp !== 1 ? { ...c, hp: Math.round(c.hp * f.hp) } : c; });
        assert.ok(us.every(Boolean) && foeChars.every(Boolean), `${s.id} fighters exist in roster`);
        const duo = us.length + foeChars.length === 2;
        const g = new FightGame([...us, ...foeChars], {
          mode: duo ? 'cpu' : 'team',
          difficulty: difficultyOf(s),
          controllers: [0, ...us.slice(1).map(() => null), ...foeChars.map(() => null)],
          stage: STAGES.find(x => x.id === s.scene) ?? STAGES[0],
          mods: [s.battle.usMods ?? {}, ...us.slice(1).map(() => ({})), ...foes.map(f => f.mods)],
          allies: duo ? undefined : us.length,
          survive: s.battle.survive,
          roundTime: 99,
          roundsToWin: 1,
          audio: silent,
          random: rng(11),
        });
        run(g, .1);
        assert.equal(g.fighters.length, us.length + foeChars.length, `${s.id} match spawned all fighters`);
      }
    }
  }
}

// 音浪无双（src/musou/）：原生 FightGame 内核、真技能和乐器武器打杂兵、不暂停的排队抽卡、Boss 打倒后切歌、世界平移卷轴。
{
  const key = 'mf.musou.records.v1';
  const store = new Map<string, string>();
  const global = globalThis as unknown as { localStorage?: unknown };
  const prev = global.localStorage;
  global.localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) };
  try {
    const id = PLAYABLE[0].id;
    const run = { rank: 'B' as const, kills: 52, bosses: 1, streak: 12, level: 5, clear: false };
    store.set(key, JSON.stringify({ [id]: { ...run, kills: 'broken' } }));
    assert.equal(readMusouRecords()[id], undefined);
    assert.equal(recordMusouRun(id, run), true, 'a bad saved entry does not spoil a new best');
    const save = exportSave();
    store.set(key, JSON.stringify({ [id]: { ...run, kills: 22, streak: 20 } }));
    const plan = planImport(save);
    if (typeof plan === 'string') throw new Error(plan);
    assert.deepEqual(plan.apply(), []);
    assert.deepEqual(readMusouRecords()[id], { ...run, streak: 20 }, 'import keeps the best stat from each device');
  } finally {
    if (prev === undefined) delete global.localStorage;
    else global.localStorage = prev;
  }
}
{
  const lead = PLAYABLE[0];
  const songs = [{ track: -1, title: 'A', tag: 'hot' as const, bpm: 160, dur: 40 }, { track: -1, title: 'B', tag: 'dark' as const, bpm: 140, dur: 40 }];
  const g = new FightGame([lead], {
    mode: 'musou', difficulty: 1, controllers: [0], stage: STAGES[0],
    createMusou: g => new MusouDirector(g, { songs, first: 0, bosses: [PLAYABLE[1].id, PLAYABLE[2].id] }),
    audio: { play() {} }, random: rng(77),
  });
  const dir = g.musou!;
  assert.ok(dir, 'musou mode attaches MusouDirector to FightGame');
  assert.equal(g.phase, 'fight', 'musou starts directly in fight phase');
  run(g, 1.2);
  const mobs = g.fighters.filter(f => !!f.mob && f.hp > 0);
  assert.ok(mobs.length > 0, 'musou director spawns lightweight mobs');
  assert.equal(teamGlowOn(g), false, 'mobs do not trigger teamGlowOn rim on player');

  const p1 = g.fighters[0];
  for (const m of mobs) { m.x = 900; m.mob!.atkCd = 9; }
  p1.x = 480; p1.stun = 0; p1.knocked = 0; p1.facing = 1;
  const target = mobs[0];
  target.x = p1.x + 56; target.y = FLOOR; target.stun = 0;
  const hpBefore = target.hp;
  assert.ok(g.attack(p1, 0), 'player can cast real J attack in musou mode');
  run(g, .35);
  assert.ok(target.hp < hpBefore || !g.fighters.includes(target), 'real fighting skill damages a mob via combat.ts hit()');

  dir.build.stacks.set('w:' + dir.build.own, 5);
  dir.build.stacks.set('t:amp', 2);
  const beforeQ = dir.upgradeOffers;
  dir.pushUpgradeOffer(g);
  dir.pushUpgradeOffer(g);
  assert.equal(dir.upgradeOffers, beforeQ + 2, 'upgrade offers can stack while awaiting a pick');
  assert.equal(g.paused, false, 'an upgrade offer never pauses combat');
  const head = dir.pendingChoices()!;
  assert.ok(head.length === 3 && head.every(c => c.line.length > 0), 'each offer is three one-line cards');
  assert.equal(head[0].id, 'e:own', 'a ready evolution appears in the current offer');
  assert.ok(dir.pickUpgrade(g, head[0].id) && dir.upgradeOffers === beforeQ + 1, 'picking pops the head of the queue');
  assert.ok(dir.pendingChoices()?.every(c => c.id !== head[0].id), 'the next offer cannot repeat an evolution already picked');

  const build = createBuild('cone');
  assert.equal(build.stacks.get('w:cone'), 1, 'the instrument weapon starts at level 1');
  const dmgBefore = p1.dmgMul;
  applyUpgrade(g, p1, build, 't:amp');
  assert.ok(p1.dmgMul > dmgBefore, 'a stat card changes the real Fighter');
  assert.equal(rollUpgradeChoices(build, rng(11), 3).length, 3, 'rolls three distinct cards');

  // 世界平移：主角走出中间段，杂兵跟着整体平移。
  const before = dir.scrollX;
  const m0 = g.fighters.find(f => f.mob)!;
  const mx = m0.x;
  p1.x = 700;
  run(g, STEP);
  assert.ok(dir.scrollX > before && m0.x < mx + 1, 'walking out of the middle band scrolls the world');

  // Boss 在最后一段浪潮结束时出场，打倒后进入切歌过场，再到下半场。
  dir.songT = dir.plan.bossAt + .1;
  run(g, STEP * 2);
  const boss = dir.activeBoss();
  assert.ok(boss && boss.nightmare, 'a nightmare boss enters in the last chorus');
  boss!.hp = 0;
  run(g, STEP * 2);
  assert.equal(dir.phase, 'shift', 'downing the boss starts the song change');
  assert.ok(!g.fighters.some(f => f.mob && f.hp > 0), 'the song change clears the mobs');
  run(g, 3);
  assert.equal(dir.half, 1, 'the second half starts after the change');
  assert.equal(dir.song.title, 'B', 'the second half plays a song of another style');

  // P4 五项舞台危机行为检查：激光封空、啸叫扩音塔、移动聚光灯、空中高压电球与带电音箱、连砸引雷。
  const p4Lead = g.fighters[0];
  p4Lead.hp = p4Lead.data.hp; p4Lead.stun = 0; p4Lead.knocked = 0; p4Lead.invuln = 0;
  // 1. 高空激光：地面安全、空中受伤、打爆灯箱清场
  const net = dir.spawnLaserNet(g, p4Lead);
  net.phase = 'fire'; net.t = 0; net.hitCd = 0;
  p4Lead.y = FLOOR;
  const hpGround = p4Lead.hp;
  run(g, STEP * 3);
  assert.equal(p4Lead.hp, hpGround, 'firing laser net leaves grounded player unharmed');
  p4Lead.y = net.ys[0] + 65; p4Lead.invuln = 0;
  run(g, STEP * 2);
  assert.ok(p4Lead.hp < hpGround, 'firing laser net hits airborne player');
  dir.hitLaserNodes(g, net.nodes[0].x, net.nodes[0].y, 20, net.nodes[0].max + 50);
  assert.equal(net.phase, 'clear', 'breaking a laser emitter clears the net in an overload discharge');

  // 2. 啸叫扩音塔：超时过载扣血并掉热度；打爆反向充能
  dir.slowT = 0; g.hitstop = 0;
  p4Lead.hp = p4Lead.data.hp; p4Lead.y = FLOOR; p4Lead.invuln = 0;
  dir.heat = 3;
  const gi = dir.spawnGiant(g, p4Lead);
  gi.phase = 'stand'; gi.life = .02;
  const hpPreOverload = p4Lead.hp;
  run(g, STEP * 3);
  assert.equal(gi.phase, 'blown', 'expired giant tower enters overload blown phase');
  assert.ok(p4Lead.hp < hpPreOverload && dir.heat < 3, 'giant overload damages player and strips heat');
  dir.slowT = 0; g.hitstop = 0;
  const gi2 = dir.spawnGiant(g, p4Lead);
  gi2.phase = 'stand';
  const eBefore = p4Lead.energy;
  dir.hitGiants(g, gi2.x, 40, gi2.max + 100);
  assert.equal(gi2.phase, 'broken', 'damaging giant down breaks it');
  assert.ok(p4Lead.energy > eBefore, 'breaking giant grants ult energy');

  // 3. 移动聚光灯死线：圈内增伤 +0.3，离开超过 1.2s 受伤
  dir.slowT = 0; g.hitstop = 0; dir.gems.length = 0;
  p4Lead.x = 480; p4Lead.y = FLOOR; p4Lead.invuln = 0;
  run(g, STEP);
  const dmgBase = p4Lead.dmgMul;
  const solo = dir.spawnSolo(g, p4Lead);
  solo.x = 480; solo.vx = 0;
  run(g, STEP);
  assert.ok(p4Lead.dmgMul > dmgBase + .25, 'standing inside solo spotlight boosts dmgMul');
  p4Lead.x = 120;
  const hpPreOut = p4Lead.hp;
  run(g, 1.45);
  assert.ok(p4Lead.hp < hpPreOut, 'staying outside solo spotlight >1.2s triggers shadow drain');
  solo.t = solo.dur; run(g, STEP);

  // 4. 高压电球 + 带电音箱 + 连砸 3 下引雷
  p4Lead.x = 480; p4Lead.y = FLOOR - 180; p4Lead.vy = 0; p4Lead.invuln = 0;
  p4Lead.hp = p4Lead.data.hp;
  const orb = dir.spawnSkyOrb(g, p4Lead);
  orb.x = p4Lead.x; orb.y = p4Lead.y - 75; orb.vx = 0;
  const hpPreOrb = p4Lead.hp;
  run(g, STEP * 2);
  assert.ok(p4Lead.hp < hpPreOrb, 'passive jump into sky orb zaps player');
  const orb2 = dir.spawnSkyOrb(g, p4Lead);
  orb2.x = 480; orb2.y = FLOOR - 160;
  dir.hitOrbs(g, 480, FLOOR - 160, 40);
  assert.equal(orb2.phase, 'fall', 'attacking a sky orb drops it toward the floor');
  dir.orbs.length = 0;

  // 带电音箱反伤与冲锋破电
  dir.slowT = 0; g.hitstop = 0;
  p4Lead.x = 480; p4Lead.y = FLOOR - 200; p4Lead.vx = 0; p4Lead.vy = 0; p4Lead.invuln = 0; p4Lead.stun = 0; p4Lead.knocked = 0;
  const amp = dir['spawnMob'](g, p4Lead, 1, 'amp');
  amp.x = 490; amp.y = FLOOR; amp.mob!.thorns = 2;
  dir.slam = null; dir.slamChain = 0;
  assert.ok(dir.startSlam(p4Lead), 'player can start heavy slam');
  const hpPreThorn = p4Lead.hp;
  run(g, .35);
  assert.ok(p4Lead.hp < hpPreThorn, 'slamming a thorned amp triggers recoil shock');
  amp.hp = amp.data.hp; amp.mob!.thorns = 2;
  p4Lead.x = 440; p4Lead.y = FLOOR; p4Lead.facing = 1; p4Lead.stun = 0; dir.landLag = 0; dir.slam = null; dir.dashCharges = 2;
  assert.ok(dir.startDash(g, p4Lead), 'player can dash through thorned amp');
  run(g, .1);
  assert.equal(amp.mob!.thorns, 0, 'dashing breaks amp thorns');

  // 连砸第 3 下引雷
  dir.warns.length = 0; dir.slamChain = 2;
  p4Lead.x = 480; p4Lead.y = FLOOR - 200; p4Lead.vy = 0; p4Lead.stun = 0; dir.landLag = 0; dir.dash = null;
  const victim = dir['spawnMob'](g, p4Lead, 1, 'fan');
  victim.x = 495; victim.y = FLOOR;
  dir.startSlam(p4Lead);
  run(g, .35);
  assert.ok(dir.warns.length > 0, '3rd consecutive heavy slam spawns a pursuit rig warning');

  // 化解危机微量回血：受伤后打爆扩音塔与激光灯箱回少量血且不溢出，倒地不回。
  dir.slowT = 0; g.hitstop = 0;
  p4Lead.hp = Math.round(p4Lead.data.hp * .5);
  const hpBeforeCrisis = p4Lead.hp;
  const giHeal = dir.spawnGiant(g, p4Lead);
  giHeal.phase = 'stand';
  dir.hitGiants(g, giHeal.x, 40, giHeal.max + 100);
  const healed = p4Lead.hp - hpBeforeCrisis;
  assert.ok(healed > 0 && healed <= Math.round(p4Lead.data.hp * .06), 'breaking giant tower grants small controlled heal');
  p4Lead.hp = p4Lead.data.hp - 1;
  const netHeal = dir.spawnLaserNet(g, p4Lead);
  dir.hitLaserNodes(g, netHeal.nodes[0].x, netHeal.nodes[0].y, 20, netHeal.nodes[0].max + 50);
  assert.equal(p4Lead.hp, p4Lead.data.hp, 'crisis micro-heal clamps to max hp');
  p4Lead.hp = 0;
  const giDead = dir.spawnGiant(g, p4Lead);
  giDead.phase = 'stand';
  dir.hitGiants(g, giDead.x, 40, giDead.max + 100);
  assert.equal(p4Lead.hp, 0, 'crisis micro-heal does not revive a KO fighter');

  // QoL 收尾：窗口防秒杀闸门（1 HP 不回血）、强化重随、进化提示与构筑列表、升级防偷袭震退、长按 J 自动普攻。
  dir.slowT = 0; g.hitstop = 0;
  p4Lead.hp = p4Lead.data.hp; p4Lead.x = 480; p4Lead.y = FLOOR; p4Lead.invuln = 0; p4Lead.stun = 0; p4Lead.knocked = 0;
  run(g, STEP * 2);
  assert.ok(dir.gateArmed && dir.gateWindowT > 0, 'healthy HP >= 25% arms windowed one-shot gate');
  const killer = dir['spawnMob'](g, p4Lead, 1, 'fan');
  killer.x = 500; killer.y = FLOOR;
  dir['hurtLead'](g, p4Lead.data.hp - 10, killer.x, false, '连击段1');
  run(g, STEP * 2);
  assert.ok(p4Lead.hp > 0 && dir.gateWindowT > 0, 'window stays active briefly after heavy drop');
  p4Lead.invuln = 0;
  dir['hurtLead'](g, 9999, killer.x, false, '连击段2');
  assert.equal(p4Lead.hp, 1, 'windowed one-shot gate clamps multi-hit lethal damage to 1 HP');
  assert.ok(p4Lead.invuln >= .5 && !dir.gateArmed, 'gate grants brief invuln and disarms until healed >= 25%');
  p4Lead.invuln = 0;
  dir['hurtLead'](g, 50, killer.x, false, '补刀');
  assert.equal(p4Lead.hp, 0, 'subsequent hit below 25% with spent gate kills without free revive');

  p4Lead.hp = p4Lead.data.hp; p4Lead.invuln = 0;
  run(g, STEP * 2);
  const b2 = createBuild('cone');
  const h0 = evoHintFor(b2, 'w:cone');
  assert.ok(h0 && h0.partnerId === 't:amp' && h0.partnerHave === 0, 'evoHintFor reports unowned recipe partner');
  applyUpgrade(g, p4Lead, b2, 't:amp');
  const h1 = evoHintFor(b2, 'w:cone');
  assert.ok(h1 && h1.partnerHave === 1, 'evoHintFor updates partner stack state');
  assert.ok(listBuild(b2).length >= 2, 'listBuild lists active weapons and mods');

  dir.rerolls = 2;
  dir.pushUpgradeOffer(g);
  const preReroll = dir.pendingChoices()!.map(c => c.id).join(',');
  assert.ok(dir.rerollUpgrade(g), 'rerollUpgrade replaces active card choices');
  assert.equal(dir.rerolls, 1, 'rerollUpgrade consumes one reroll');
  assert.ok(dir.pendingChoices()!.map(c => c.id).join(',') !== preReroll, 'rerolled choices prefer new cards');
  assert.ok(dir.rerollUpgrade(g) && !dir.rerollUpgrade(g), 'reroll stops when rerolls hit 0');

  // 升级防偷袭震退 + 击倒精英吸星屑
  p4Lead.invuln = 0;
  const ambusher = dir['spawnMob'](g, p4Lead, 1, 'fan');
  ambusher.x = p4Lead.x + 55; ambusher.vx = 0;
  dir['gainXp'](g, dir.nextXp);
  assert.ok(p4Lead.invuln >= .4 && ambusher.vx > 100, 'leveling up shoves close mobs and grants brief invuln');
  dir.gems.push({ x: 40, y: FLOOR - 8, vx: 0, vy: 0, v: 2, t: 1 });
  dir.magnetAll(g, true);
  assert.ok(dir.gems.every(gm => gm.t >= 99), 'magnetAll marks all gems to fly to player');

  // 长按 J 自动连招（仅音浪无双）
  g.hitstop = 0; dir.slowT = 0; p4Lead.y = FLOOR; p4Lead.vy = 0; p4Lead.cooldowns[0] = 0; p4Lead.blocking = false; p4Lead.dodge = 0;
  p4Lead.attack = null; p4Lead.queue.length = 0; p4Lead.stun = 0; p4Lead.knocked = 0; dir.slam = null; dir.dash = null; dir.landLag = 0;
  g.keys.add('KeyJ');
  run(g, STEP * 2);
  const heldAtk = p4Lead.attack as { index: number } | null;
  assert.ok(!!heldAtk && heldAtk.index === 0, 'holding J in musou triggers continuous light attack');
  g.keys.delete('KeyJ');

  // 天地异象 · 烈日：手动触发→增伤生效与完整退场恢复、切歌清理、下半场后半保底自然触发
  p4Lead.hp = p4Lead.data.hp; p4Lead.invuln = 99; p4Lead.stun = 0; p4Lead.knocked = 0;
  dir.anomaly = null;
  const mulBase = p4Lead.dmgMul;
  const sunA = dir.triggerAnomaly(g, 'sun');
  assert.equal(sunA.phase, 'in', 'triggerAnomaly starts anomaly in fade-in phase');
  run(g, 3);
  assert.equal(sunA.phase, 'hold', 'sun anomaly advances into hold phase');
  assert.ok(p4Lead.dmgMul > mulBase + .05, 'sun anomaly applies slight damage boost during active phase');
  run(g, 18);
  assert.equal(dir.anomaly, null, 'sun anomaly clears cleanly after hold and fade-out');
  assert.ok(Math.abs(p4Lead.dmgMul - mulBase) < 1e-9, 'damage multiplier restores cleanly after sun anomaly ends');

  // 切歌清理异象与增伤
  dir.triggerAnomaly(g, 'sun');
  run(g, 2.6);
  assert.ok(p4Lead.dmgMul > mulBase + .05, 'sun anomaly boost active before song shift');
  dir.songT = dir.plan.bossAt + .1;
  run(g, STEP * 2);
  const shiftBoss = dir.activeBoss();
  assert.ok(shiftBoss, 'boss spawns for shift cleanup check');
  shiftBoss!.hp = 0;
  run(g, STEP * 2);
  assert.equal(dir.anomaly, null, 'bossDown clears active anomaly on song shift');
  assert.ok(Math.abs(p4Lead.dmgMul - mulBase) < 1e-9, 'bossDown restores anomaly damage boost on song shift');

  // 下半场后半程自然触发（含保底，无 DOM 环境，90 秒统一半场节奏表）
  const gAnom = new FightGame([lead], {
    mode: 'musou', difficulty: 1, controllers: [0], stage: STAGES[0],
    createMusou: g => new MusouDirector(g, {
      songs: [
        { track: -1, title: 'S1', tag: 'hot', bpm: 150, dur: 90 },
        { track: -1, title: 'S2', tag: 'dark', bpm: 150, dur: 90 },
      ],
      first: 0, bosses: [PLAYABLE[1].id, PLAYABLE[2].id],
    }),
    audio: { play() {} }, random: rng(99),
  });
  const dAnom = gAnom.musou!;
  assert.equal(dAnom.plan.bossAt, 76, '90s half plan places boss at 76s');
  assert.equal(dAnom.plan.chorus.length, 2, '90s half plan schedules two fever waves');
  dAnom.songT = dAnom.plan.bossAt + .1;
  run(gAnom, STEP * 2);
  const bAnom = dAnom.activeBoss()!;
  bAnom.hp = 0;
  run(gAnom, 3);
  assert.equal(dAnom.half, 1, 'second half reached for anomaly pity check');
  gAnom.fighters[0].invuln = 99;
  dAnom.songT = 90 * .55;
  for (let i = 0; i < 6 && !dAnom.anomaly; i++) run(gAnom, 4);
  assert.ok(dAnom.anomaly && dAnom.anomaly.kind === 'sun', 'sun anomaly triggers reliably in second half when unseen');

  // 场景物理玩具：共鸣弹球（抽飞升档/撞怪击飞/撞墙反弹/世界平移/切歌清理）与半空鼓点串（连续踩跳刷新二段跳与冲锋、压轴全清）
  dAnom.balls.length = 0; dAnom.padChains.length = 0;
  const b = dAnom.spawnBall();
  assert.equal(dAnom.balls.length, 1, 'spawnBall adds a stage ball');
  const ballMob = dAnom['spawnMob'](gAnom, gAnom.fighters[0], 1, 'fan');
  b.y = FLOOR - 60;
  ballMob.x = b.x + 90; ballMob.y = FLOOR; ballMob.stun = 0;
  const ballMobHp = ballMob.hp;
  dAnom.hitBalls(gAnom, gAnom.fighters[0], b.x, b.y, 40, false, true, 1);
  assert.ok(b.level >= 2 && b.vx > 500, 'hitBalls launches ball with increased level and speed');
  run(gAnom, .4);
  assert.ok(ballMob.hp < ballMobHp || !gAnom.fighters.includes(ballMob), 'launched ball damages and knocks back mobs along its path');
  b.x = X_MAX - 5; b.vx = 600; b.hitCd = 0;
  run(gAnom, STEP * 3);
  assert.ok(b.vx < 0, 'stage ball bounces off stage edge');
  const bxBeforeShift = b.x;
  dAnom['shiftWorld'](gAnom, 40);
  assert.ok(Math.abs(b.x - (bxBeforeShift - 40)) < 1e-6, 'shiftWorld translates stage ball coordinates');

  const leadToy = gAnom.fighters[0];
  leadToy.energy = 0;
  dAnom.airJumped = true;
  dAnom.dashCharges = 0;
  const ch = dAnom.spawnPadChain(gAnom, leadToy);
  assert.equal(ch.pads.length, 4, 'spawnPadChain creates four airborne pads');
  for (let i = 0; i < ch.pads.length; i++) {
    dAnom.airJumped = true;
    leadToy.x = ch.pads[i].x;
    leadToy.y = ch.pads[i].y + 70;
    leadToy.vy = 100;
    run(gAnom, STEP * 2);
    assert.equal(ch.pads[i].hit, true, `stepping onto pad ${i} triggers bounce`);
    assert.equal(dAnom.airJumped, false, `pad ${i} refreshes air jump`);
    assert.ok(leadToy.vy < -400, `pad ${i} launches player upward`);
  }
  assert.equal(ch.done, true, 'completing all pads marks chain done');
  assert.ok(leadToy.energy > 0 && dAnom.dashCharges > 0, 'completing pad chain grants ult charge and dash charge');
  run(gAnom, 1);
  assert.equal(dAnom.padChains.length, 0, 'completed pad chain cleans up after burst fade');

  // 动态黑胶评分：换招升档（产生彩色音轨）、连续复读同一招式不涨分并触发卡碟、换招立刻恢复、自然衰减与受伤扣分
  dAnom.setGroove(0);
  assert.equal(dAnom.grooveRank, 0, 'setGroove(0) resets groove rank');
  dAnom.addGroove('jab', 12);
  dAnom.addGroove('heavy', 12);
  dAnom.addGroove('skill', 12);
  dAnom.addGroove('dash', 12);
  dAnom.addGroove('slam', 12);
  const variedScore = dAnom.groove;
  assert.ok(variedScore > 65 && dAnom.grooveRank >= 3 && dAnom.grooveTracks.length === 5, 'alternating move types builds vinyl groove, rank, and tracks');
  dAnom.setGroove(40);
  dAnom.addGroove('jab', 10);
  const repStart = dAnom.groove;
  dAnom.addGroove('jab', 10);
  dAnom.addGroove('jab', 10);
  dAnom.addGroove('jab', 10);
  assert.ok(dAnom.grooveRepeat >= 3, 'repeating the same move accumulates repeat counter');
  const beforeCap = dAnom.groove;
  dAnom.addGroove('jab', 10);
  assert.equal(dAnom.groove, beforeCap, 'repeating 3+ times grants zero groove gain');
  assert.ok(dAnom.groove - repStart < 10, 'repeated move gives heavily diminished gain');
  dAnom.addGroove('toy', 12);
  assert.equal(dAnom.grooveRepeat, 0, 'switching move type resets repeat counter');
  assert.ok(dAnom.groove > beforeCap, 'switching move type restores groove gain');
  const gBeforeDecay = dAnom.groove;
  run(gAnom, 1);
  assert.ok(dAnom.groove < gBeforeDecay, 'groove decays smoothly during idle time');
  dAnom.setGroove(95);
  assert.equal(dAnom.grooveRank, 5, 'setGroove(95) reaches MAX/ENCORE rank');
}

// 卡牌模式（午夜电台）· 通用稀有牌、状态牌与杂讯、质变藏品及连携上限、地图连通与过载行为检查
{
  const sakiko = ROSTER_BY_ID.get('sakiko')!;
  const kasumi = ROSTER_BY_ID.get('kasumi')!;
  const subaru = ROSTER_BY_ID.get('subaru')!;
  const lCard = skillCard(sakiko, 5);
  const foeSpec = [{ char: kasumi, hp: 120 }, { mob: 'fan' as const, hp: 40 }];

  // 1) 通用稀有牌：encore 复读角色牌、cue 反转全体距离、chorus 满气出 L 并回响、solo X费、bow 降最贵卡为0费
  const b1 = new CardBattle(sakiko, 50, 50, [], lCard, foeSpec, rng(7));
  b1.draw = []; b1.discard = []; b1.energy = 3;
  const heroAtk = skillCard(sakiko, 0);
  const encore = genericCard('encore', false);
  b1.hand = [heroAtk, encore, genericCard('cue', false)];
  const hpBefore = b1.foes()[0].hp;
  b1.play(0, 1);
  const hpAfterHero = b1.foes()[0].hp;
  assert.ok(hpAfterHero < hpBefore, 'hero card deals damage before encore');
  b1.play(0, 1);
  assert.ok(b1.foes()[0].hp < hpAfterHero, 'encore replays the previous hero card');

  const d0Before = b1.foes()[0].dist, d1Before = b1.foes()[1].dist;
  b1.play(0, 1);
  assert.ok(b1.foes()[0].dist !== d0Before && b1.foes()[1].dist !== d1Before, 'cue flips distances of all living foes');
  assert.ok(b1.player.block > 0, 'cue grants block when foes change distance');

  // chorus + L 回响 & solo X 费 & bow 降费
  const b2 = new CardBattle(sakiko, 40, 50, [], lCard, [{ char: kasumi, hp: 200 }], rng(11));
  b2.draw = [skillCard(sakiko, 0), skillCard(sakiko, 1)]; b2.energy = 3;
  const heavyCard = skillCard(sakiko, 4);
  heavyCard.cost = 2;
  b2.hand = [genericCard('chorus', false), genericCard('bow', false), heavyCard];
  b2.play(0, 1);
  assert.equal(b2.player.qi, b2.player.qiMax, 'chorus fills qi gauge to max');
  assert.ok(b2.hand.some(c => c.slot === 5 && c.temp), 'chorus offers L ult card immediately');
  const hpBeforeL = b2.foes()[0].hp;
  const ultIdx = b2.hand.findIndex(c => c.slot === 5);
  const lActs = b2.play(ultIdx, 1);
  assert.ok(lActs.length >= 2 && b2.foes()[0].hp < hpBeforeL, 'chorus triggers L echo replay');
  b2.play(0, 1); // bow
  assert.equal(b2.cardCost(heavyCard), 0, 'bow reduces highest-cost card in hand to 0 for the turn');

  const bSolo = new CardBattle(sakiko, 50, 50, [], lCard, [{ char: kasumi, hp: 120 }], rng(13));
  bSolo.energy = 3;
  bSolo.hand = [genericCard('solo', false)];
  const soloActs = bSolo.play(0, 1);
  assert.equal(bSolo.energy, 0, 'solo spends all remaining energy');
  assert.equal(soloActs[0].segs.length, 6, 'solo hits X*2 segments');

  // 2) 状态牌不可打出 + 回合末扣血 + 雪花解码收音机销毁补抽伤敌
  const bSt = new CardBattle(sakiko, 50, 50, [], lCard, [{ char: kasumi, hp: 100 }], rng(17));
  const nerv = statusCard('nerves');
  bSt.hand = [nerv];
  assert.ok(bSt.canPlay(nerv, 1) !== '', 'nerves status card cannot be played');
  bSt.endTurn();
  assert.ok(bSt.player.hp <= 47, 'nerves deals self damage when left in hand at turn end');

  const bRadio = new CardBattle(
    sakiko, 50, 50,
    [statusCard('nerves'), statusCard('offkey'), skillCard(sakiko, 0), skillCard(sakiko, 0), skillCard(sakiko, 0), skillCard(sakiko, 0)],
    lCard, [{ char: kasumi, hp: 100 }], rng(19), { relics: ['static-radio'] },
  );
  assert.ok(bRadio.foes()[0].hp < 100 || bRadio.exhaust.length > 0, 'static-radio exhausts drawn status cards and blasts foes');

  // 3) 质变藏品连携：speaker-wall 弹射上限、gold-mic、burn-furnace 引爆、wall-matrix 跨回合保留架势、all-stage-pass 连锁上限、broken-tower 80% 双发
  const bSpk = new CardBattle(
    sakiko, 50, 50, [], lCard, [{ char: kasumi, hp: 150 }], rng(23),
    { relics: ['speaker-wall'] },
  );
  bSpk.hand = [genericCard('back', false)];
  const spkActs = bSpk.play(0, 1);
  const wallActs = spkActs.filter(a => a.fxId === 'speaker-wall');
  assert.ok(wallActs.length >= 1 && wallActs.length <= 3, 'speaker-wall triggers on distance shift and respects bounce chain cap');

  const bMic = new CardBattle(sakiko, 50, 50, [], lCard, [{ char: kasumi, hp: 150 }], rng(29), { relics: ['gold-mic'] });
  assert.ok(bMic.player.qiMax < lCard.qi, 'gold-mic lowers L qi threshold');
  bMic.player.qi = bMic.player.qiMax;
  const followAtk = skillCard(sakiko, 0);
  bMic.hand = [{ ...lCard, qi: bMic.player.qiMax, temp: true }, followAtk];
  bMic.play(0, 1);
  assert.ok(bMic.player.qi > 0 && bMic.cardCost(followAtk) === 0, 'gold-mic retains partial qi and makes next hero attack free');

  const bFurn = new CardBattle(sakiko, 50, 50, [], lCard, [{ char: kasumi, hp: 200 }], rng(31), { relics: ['burn-furnace'] });
  const conf = genericCard('confetti', false);
  bFurn.hand = [conf, { ...conf }, { ...conf }];
  bFurn.play(0, 1);
  bFurn.play(0, 1);
  const furnActs = bFurn.play(0, 1);
  assert.ok(furnActs.some(a => a.fxId === 'burn-furnace') && bFurn.foes()[0].hp < 170, 'burn-furnace detonates AoE burn once burn reaches threshold');

  const bWall = new CardBattle(subaru, 50, 50, [], skillCard(subaru, 5), [{ char: kasumi, hp: 120 }], rng(37), { relics: ['wall-matrix'] });
  const stanceCard = [2, 3, 4].map(i => skillCard(subaru, i)).find(c => c.kind === 'stance')!;
  bWall.hand = [stanceCard, genericCard('guard', false)];
  bWall.play(0, 1);
  bWall.play(0, 1);
  bWall.endTurn();
  assert.ok(bWall.player.stances.length > 0, 'wall-matrix keeps stances across turns');

  const assistA = { ...skillCard(kasumi, 2), assist: true };
  const assistB = { ...skillCard(subaru, 2), assist: true };
  const bPass = new CardBattle(sakiko, 50, 50, [], lCard, [{ char: kasumi, hp: 180 }], rng(41), { relics: ['all-stage-pass'] });
  bPass.draw = [assistB, { ...assistB }, { ...assistB }];
  bPass.hand = [assistA];
  const passActs = bPass.play(0, 1);
  assert.equal(passActs.filter(a => a.fxId === 'all-stage-pass').length, 1, 'all-stage-pass chains another teammate assist within chain cap');

  const bTower = new CardBattle(sakiko, 50, 50, [], lCard, [{ char: kasumi, hp: 180 }], rng(43), { relics: ['broken-tower'], noise: 85 });
  bTower.hand = [skillCard(sakiko, 0)];
  const towerActs = bTower.play(0, 1);
  assert.ok(towerActs.some(a => a.fxId === 'broken-tower'), 'broken-tower doubles first hero card at >=80% noise');

  // 4) 地图连通、杂讯 100% 过载标记与藏品不重复掉落
  const testRun = newRun('sakiko', rng(47));
  const normal = newRun('sakiko', rng(47), 1);
  const hard = newRun('sakiko', rng(47), 10);
  const match = normal.map.nodes.find(n => n.type === 'fight' && n.foes?.length)!;
  const step = newBattleStep(normal, match, true);
  const firstFight = restoreBattle(normal, match, step);
  const hardFight = restoreBattle(hard, match, newBattleStep(hard, match, true));
  assert.ok(firstFight.foes().every((f, i) => hardFight.foes()[i].maxHp > f.maxHp && hardFight.foes()[i].dmgMul === f.dmgMul),
    'difficulty raises the health of all foes, including the extra overclock foe');
  normal.map.currentId = match.id;
  match.done = true;
  const target = firstFight.foes()[0].id;
  const card = firstFight.hand.findIndex(c => !firstFight.canPlay(c, target));
  firstFight.play(card, target);
  step.actions.push({ card, target });
  firstFight.endTurn();
  step.actions.push('end');
  const savedRadio = parseRadioSave(null);
  savedRadio.active = saveRun(normal, step);
  const brokenRadio = JSON.parse(JSON.stringify(savedRadio));
  brokenRadio.active.run.map.edges.push([0, 1000]);
  assert.equal(parseRadioSave(JSON.stringify(brokenRadio)).active, null, 'a broken link discards only the active radio run');
  brokenRadio.active.run.map.edges.pop();
  brokenRadio.active.step.actions = null;
  assert.equal(parseRadioSave(JSON.stringify(brokenRadio)).active, null, 'an unreadable action log cannot resume a battle');
  const loadedRadio = parseRadioSave(JSON.stringify(savedRadio));
  const recovered = restoreRun(loadedRadio.active!);
  assert.equal(recovered.run.map.currentId, match.id, 'resume retains chosen map route');
  assert.equal(recovered.run.map.nodes.find(n => n.id === match.id)?.foes?.[0].char, match.foes?.[0].char,
    'saved map resolves enemies back to character data');
  assert.ok(recovered.step.kind === 'battle', 'resume retains the battle checkpoint');
  if (recovered.step.kind === 'battle') {
    const resumedFight = restoreBattle(recovered.run, match, recovered.step);
    assert.deepEqual(resumedFight, firstFight, 'continued battle restores every pile, unit and per-turn effect');
    assert.deepEqual(resumedFight.endTurn(), firstFight.endTurn(), 'future draws and enemy actions stay deterministic');
  }
  assert.equal(finishRadioRun(loadedRadio, normal, false), false, 'a loss clears the slot without unlocking a tier');
  assert.equal(loadedRadio.active, null, 'finished runs leave no resumable slot');
  assert.equal(finishRadioRun(loadedRadio, normal, true), true, 'winning the highest available tier unlocks the next one');
  assert.equal(finishRadioRun(loadedRadio, normal, true), false, 'winning an earlier tier again does not skip a tier');
  const map = generateMap('sakiko', [], rng(53));
  const startReach = reachableNodeIds(map);
  assert.ok(startReach.length >= 2, 'generated map offers multiple starting channels');
  const visited = new Set<number>(startReach);
  const queue = [...startReach];
  while (queue.length) {
    const cur = queue.shift()!;
    for (const [a, b] of map.edges) if (a === cur && !visited.has(b)) { visited.add(b); queue.push(b); }
  }
  assert.ok(visited.has(map.nodes[map.nodes.length - 1].id), 'map connects starting channels all the way to boss tower');

  assert.equal(addNoise(testRun, 40), false, 'noise below 100 does not trigger overload');
  assert.equal(addNoise(testRun, 60), true, 'noise reaching 100 triggers overload flag');
  const picks = rollRelicChoices(['fold-rail'], testRun.hero, testRun.deck, testRun.noise, 3, rng(59));
  assert.equal(picks.length, 3, 'rollRelicChoices returns 3 relics');
  assert.ok(new Set(picks.map(p => p.id)).size === 3 && !picks.some(p => p.id === 'fold-rail'), 'rollRelicChoices excludes owned and avoids duplicates');

  // 5) 5 层避战选关算法与连通性（多随机种子不变量）
  for (let i = 0; i < 60; i++) {
    const m1 = generateMap('sakiko', [], rng(1000 + i * 97777), 1);
    const c1 = analyzeMapCombats(m1.nodes, m1.edges);
    assert.equal(c1.minCombats, 1, 'floor 1 always guarantees a 1-combat avoidance path');

    const m4 = generateMap('sakiko', [], rng(4000 + i * 97777), 4);
    const c4 = analyzeMapCombats(m4.nodes, m4.edges);
    assert.ok(c4.minCombats >= 2, 'floor 4 enforces at least 2 combats on every path');

    const m5 = generateMap('sakiko', [], rng(5000 + i * 97777), 5);
    const c5 = analyzeMapCombats(m5.nodes, m5.edges);
    assert.ok(c5.minCombats === 1 && c5.maxCombats === 2, 'floor 5 sprint map preserves 1..2 combats');
  }
  const f2Mins = new Set<number>();
  for (let i = 0; i < 60; i++) {
    const m2 = generateMap('sakiko', [], rng(2000 + i * 97777), 2);
    const c2 = analyzeMapCombats(m2.nodes, m2.edges);
    assert.ok(c2.minCombats >= 1, 'floor 2 never permits 0-combat path');
    f2Mins.add(c2.minCombats);
  }
  assert.ok(f2Mins.has(1) && f2Mins.has(2), 'floor 2 probabilistically offers 1-combat or 2-combat minimum paths');

  // 6) 局内热度等级升级回血（前期快后期慢）与 5 层被动杂讯推进
  const lvRun = newRun('sakiko', rng(61));
  lvRun.hp = Math.floor(lvRun.maxHp * 0.4);
  const startMax = lvRun.maxHp;
  const lv1 = gainExp(lvRun, 30);
  assert.ok(lv1.levelsGained === 1 && lvRun.level === 2 && lv1.healed > 0 && lvRun.maxHp > startMax, 'early EXP levels up, increases maxHp and heals');
  const lvLate = gainExp(lvRun, 30);
  assert.equal(lvLate.levelsGained, 0, 'same 30 EXP does not reach LV.3 threshold (35 gap > 30)');

  const flRun = newRun('sakiko', rng(67));
  for (let f = 2; f <= 5; f++) {
    const adv = advanceFloor(flRun, rng(70 + f));
    assert.equal(adv.floor, f, 'advanceFloor steps cleanly from floor 1 to 5');
  }
  assert.equal(flRun.noise, 50, '5 floors of passive environmental noise sum to 50 without forcing overload');

  // 7) 电表倒转组合（嗜血安可 + 溢流电容 + 重低音血泵）局内外验证
  const revRun = newRun('sakiko', rng(71));
  revRun.relics.push('overflow-cap');
  revRun.hp = revRun.maxHp;
  const outOver = healRun(revRun, 12);
  assert.equal(outOver.maxHpGain, 12, 'overflow-cap converts out-of-battle overheal to maxHp');

  const bRev = new CardBattle(
    sakiko, 50, 50, [], lCard, [{ char: kasumi, hp: 200 }], rng(73),
    { relics: ['overflow-cap', 'blood-encore', 'subwoofer-heart'] },
  );
  assert.ok(bRev.player.buff >= 3 && bRev.player.block >= 12, 'subwoofer-heart converts initial maxHp into buff and block');
  bRev.player.qi = bRev.player.qiMax;
  bRev.hand = [{ ...lCard, qi: bRev.player.qiMax, temp: true }];
  const foeBeforeRev = bRev.foes()[0].hp;
  const revActs = bRev.play(0, 1);
  assert.ok(bRev.playerMaxHp > 50, 'overflow-cap raises in-battle maxHp on blood-encore overheal');
  assert.ok(revActs.some(a => a.fxId === 'subwoofer-heart') && bRev.foes()[0].hp < foeBeforeRev, 'subwoofer-heart fires piercing pulse when maxHp increases');

  // 8) 5 大 Boss 专属机制行为检查
  const bBeat = new CardBattle(sakiko, 50, 50, [], lCard, [{ char: kasumi, hp: 200, boss: true }], rng(79), { bossGimmick: 'beat-charge' });
  bBeat.hand = []; bBeat.draw = []; bBeat.endTurn(); // turn 1 -> picks turn 2
  bBeat.hand = []; bBeat.draw = []; bBeat.endTurn(); // turn 2 -> picks turn 3
  assert.equal(bBeat.foes()[0].intent?.genericId, 'boss-charge', 'beat-charge schedules heavy charge attack every 3rd turn');

  const bJam = new CardBattle(sakiko, 50, 50, [], lCard, [{ char: kasumi, hp: 200, boss: true }], rng(83), { bossGimmick: 'static-jam' });
  bJam.hand = []; bJam.draw = []; bJam.endTurn(); // turn 1 -> picks turn 2
  assert.equal(bJam.foes()[0].intent?.genericId, 'foe-jam-heavy', 'static-jam schedules heavy status jam on even turns');

  const bDuet = new CardBattle(
    sakiko, 60, 60, [], lCard,
    [{ char: kasumi, hp: 200, boss: true }, { char: subaru, hp: 200, boss: true }],
    rng(89), { bossGimmick: 'band-duet' },
  );
  const buffBeforeDuet = bDuet.foes()[0].buff;
  bDuet.hand = []; bDuet.draw = []; bDuet.endTurn();
  assert.ok(bDuet.foes()[0].buff > buffBeforeDuet, 'band-duet grants resonance buff when both bosses survive');

  const bCore = new CardBattle(sakiko, 60, 60, [], lCard, [{ char: kasumi, hp: 100, boss: true }], rng(97), { bossGimmick: 'signal-core' });
  bCore.foes()[0].hp = 45;
  bCore.hand = [skillCard(sakiko, 0)];
  const coreActs = bCore.play(0, 1);
  assert.ok(coreActs.some(a => a.texts.some(t => t.text.includes('二阶段'))) && bCore.foes()[0].block >= 24, 'signal-core triggers phase 2 buff and shield at <=50% HP');

  // 9) 全 75 名可玩角色：开局构筑、援护池（含初华双团、无乐队跨团互助）、全部 450 技能换算与战斗出牌
  assert.equal(CARD_ROSTER.length, PLAYABLE.length, 'card roster exposes every playable character');
  for (let idx = 0; idx < CARD_ROSTER.length; idx++) {
    const ch = CARD_ROSTER[idx];
    const r = newRun(ch.id, rng(1000 + idx));
    assert.ok(r.deck.length >= 10 && r.maxHp > 0 && heroTagOf(ch).length > 0, `${ch.id} creates a valid starting run`);
    const assists = assistCardsOf(ch, rng(2000 + idx));
    assert.ok(assists.length > 0, `${ch.id} receives valid assist cards`);
    const rews = rewardsFor(r, rng(3000 + idx));
    assert.equal(rews.length, 3, `${ch.id} rolls 3 distinct card rewards`);
    const shop = buildShop(r, rng(4000 + idx));
    assert.equal(shop.cards.length, 3, `${ch.id} populates 3 shop cards`);

    const foe = CARD_ROSTER[(idx + 1) % CARD_ROSTER.length];
    const bAll = new CardBattle(ch, 60, 60, r.deck, r.lCard, [{ char: foe, hp: 150 }], rng(5000 + idx));
    for (let slot = 0; slot < 6; slot++) {
      const card = skillCard(ch, slot);
      if (card.kind === 'atk' || card.kind === 'stance') assert.ok(card.dmg > 0 && card.hits > 0, `${ch.id}:${slot} has positive damage`);
      else if (card.kind === 'skill') assert.ok(card.words.length >= 1, `${ch.id}:${slot} skill has effect words`);
      else if (card.kind === 'power') assert.ok(card.words.some(w => w !== '持续'), `${ch.id}:${slot} power has active words`);

      bAll.energy = 10;
      bAll.foes()[0].dist = card.shape === 'grab' ? 'near' : bAll.foes()[0].dist;
      if (slot === 5) {
        bAll.player.qi = bAll.player.qiMax;
        bAll.hand = [{ ...card, qi: bAll.player.qiMax, temp: true }];
      } else {
        bAll.hand = [card];
      }
      assert.equal(bAll.canPlay(bAll.hand[0], 1), '', `${ch.id}:${slot} can be played`);
      const acts = bAll.play(0, 1);
      assert.ok(acts.length >= 1, `${ch.id}:${slot} resolves battle actions`);
    }
  }

  // 初华同时收录 Ave Mujica 与 sumimi（纯田真奈）援护；无乐队角色跨团且萌趣世界优先
  const uikaAssists = assistCardsOf(ROSTER_BY_ID.get('uika')!, rng(101));
  assert.ok(uikaAssists.some(c => c.charId === 'mana') && uikaAssists.some(c => c.charId === 'sakiko'), 'uika assist pool includes both sumimi and Ave Mujica');
  const mizuhoAssists = assistCardsOf(ROSTER_BY_ID.get('mizuho')!, rng(103));
  assert.ok(mizuhoAssists.some(c => c.charId === 'shiori' || c.charId === 'tensora' || c.charId === 'viola'), 'bandless moe-world hero prioritizes moe-world guest assists');

  // 能力牌首打保留眩晕/击退等进攻词、0伤突进把远距敌人拉近、架势反击不重复刷格挡
  const mana = ROSTER_BY_ID.get('mana')!;
  const bMana = new CardBattle(mana, 60, 60, [], skillCard(mana, 5), [{ char: kasumi, hp: 120 }], rng(107));
  bMana.player.qi = bMana.player.qiMax;
  bMana.hand = [{ ...skillCard(mana, 5), qi: bMana.player.qiMax, temp: true }];
  bMana.play(0, 1);
  assert.ok(bMana.foes()[0].st.stun > 0 && bMana.player.block > 0 && bMana.player.powers.length > 0, 'mana L stuns foe, grants block and registers power');

  const rana = ROSTER_BY_ID.get('rana')!;
  const bRana = new CardBattle(rana, 60, 60, [], skillCard(rana, 5), [{ char: kasumi, hp: 120 }], rng(109));
  bRana.foes()[0].dist = 'far';
  bRana.energy = 3;
  bRana.hand = [skillCard(rana, 3)];
  bRana.play(0, 1);
  assert.equal(bRana.foes()[0].dist, 'near', 'zero-damage dash card pulls target to near');

  const chisato = ROSTER_BY_ID.get('chisato')!;
  const bChisato = new CardBattle(chisato, 60, 60, [], skillCard(chisato, 5), [{ char: kasumi, hp: 120 }], rng(113));
  bChisato.energy = 3;
  bChisato.hand = [skillCard(chisato, 3)];
  bChisato.play(0, 1);
  const blockAfterCast = bChisato.player.block;
  bChisato.foes()[0].intent = skillCard(kasumi, 0);
  bChisato.endTurn();
  assert.ok(blockAfterCast > 0 && bChisato.foes()[0].hp < 120, 'stance blocks on cast and counters foe attack without stalling');

  // 小怪脸部中心锚点与精灵表帧数校验：每个小怪必须有有效 [fx, fy] 标记，且精灵表宽高比匹配帧数
  for (const kind of Object.keys(MOBS) as MobKind[]) {
    const [fx, fy] = MOBS[kind].face;
    assert.ok(fx > 0 && fx < 1 && fy > 0 && fy < 1, `mob ${kind} face anchor stays inside frame 0`);
    const png = readFileSync(`public/musou/mobs/${kind}.png`);
    const w = png.readUInt32BE(16), h = png.readUInt32BE(20);
    assert.equal(w / h, MOB_SHEET_FRAMES, `mob ${kind} spritesheet matches ${MOB_SHEET_FRAMES} square frames`);
    const html = mobFaceHtml(kind, `/musou/mobs/${kind}.png`);
    assert.ok(
      html.includes(`data-mob="${kind}"`) && html.includes(`data-fx="${fx}"`) && html.includes(`data-fy="${fy}"`)
        && html.includes(`--fx:${fx}`) && html.includes(`--fy:${fy}`) && html.includes(`--mob-frames:${MOB_SHEET_FRAMES}`),
      `mobFaceHtml emits face-center anchor markers for ${kind}`,
    );
  }

  // 10) 午夜电台特效行为：全部 25 张通用牌、Boss 机制均产出已登记的 fxId；多段通用攻击在导演中按时序分帧揭晓并同步血量
  const playableGenerics: GenericId[] = ['guard', 'step', 'back', ...COMMON_GENERIC_IDS, ...RARE_GENERIC_IDS, 'offkey'];
  for (const gid of playableGenerics) {
    const bf = new CardBattle(sakiko, 60, 60, [skillCard(sakiko, 0), skillCard(sakiko, 1)], lCard, [{ char: kasumi, hp: 200 }, { mob: 'fan', hp: 60 }], rng(127));
    bf.energy = 3;
    if (gid === 'encore') {
      bf.hand = [skillCard(sakiko, 0), genericCard(gid, false)];
      bf.play(0, 1);
      bf.energy = 3;
      const acts = bf.play(0, 1);
      assert.ok(acts.some(a => a.fxId && a.fxId in FX_META), `generic card ${gid} emits a registered VFX`);
    } else {
      bf.hand = [genericCard(gid, false)];
      const acts = bf.play(0, 1);
      assert.ok(acts.some(a => a.fxId && a.fxId in FX_META), `generic card ${gid} emits a registered VFX`);
    }
  }
  const bSoloDir = new CardBattle(sakiko, 60, 60, [], lCard, [{ char: kasumi, hp: 160 }], rng(131));
  bSoloDir.energy = 3;
  bSoloDir.hand = [genericCard('solo', false)];
  let dirSounds = 0;
  let dirIdle = false;
  let soloDir!: CardDirector;
  const gCard = new FightGame([sakiko], {
    mode: 'card', difficulty: 1, controllers: [null], stage: STAGES[0],
    audio: { play() { dirSounds++; } },
    createCard: g => (soloDir = new CardDirector(g, bSoloDir, {
      shown() {},
      idle() { dirIdle = true; },
      charOf: id => ROSTER_BY_ID.get(id),
      sound() { dirSounds++; },
      storySound() { dirSounds++; },
    })),
  });
  const soloActs2 = bSoloDir.play(0, 1);
  assert.equal(soloActs2[0].fxId, 'card-solo', 'solo emits card-solo VFX');
  soloDir.play(soloActs2);
  let midHp = 160;
  for (let i = 0; i < 40; i++) gCard.step(STEP);
  midHp = soloDir.shown[1].hp;
  assert.ok(midHp < 160 && midHp > bSoloDir.foes()[0].hp, 'staggered multi-hit reveals damage incrementally mid-animation');
  for (let i = 0; i < 180 && soloDir.busy(); i++) gCard.step(STEP);
  assert.ok(!soloDir.busy() && dirIdle && soloDir.shown[1].hp === bSoloDir.foes()[0].hp && dirSounds >= 4, 'CardDirector finishes multi-hit VFX cleanly with synced HP and audio');
}

// Toy 宿主判定、关注/本人验证响应解析、双轨关注领取与复用标记行为。
{
  assert.equal(isToyHost('www.bilibili.com'), true, 'bilibili host is a Toy host');
  assert.equal(isToyHost('www.bilibilitoy.com'), true, 'bilibilitoy iframe host is a Toy host');
  assert.equal(isToyHost('moefighters.com'), false, 'independent site is not a Toy host');
  assert.equal(isToyHost('notbilibilitoy.com'), false, 'lookalike bilibilitoy host is rejected');
  assert.equal(toyScriptWanted('www.bilibilitoy.com', true, false), true, 'bilibilitoy iframe loads the toy bridge');

  assert.equal(parseFollowResp({ status: 'ok', data: { isFollowing: true } }), 'following', 'following user passes');
  assert.equal(parseFollowResp({ status: 'ok', data: { isFollowing: false } }), 'not', 'non-follower is blocked');
  assert.equal(parseFollowResp({ status: 'self' }), 'following', 'explicit self status passes');
  assert.equal(parseFollowResp({ status: 'ok', data: { isAuthor: true } }), 'following', 'author flag passes');
  assert.equal(parseFollowResp({ status: 'unauthorized' }), 'guest', 'unauthorized maps to guest');
  assert.equal(parseFollowResp({ status: 'unsupported' }), 'ext', 'unsupported maps to external browser');
  assert.equal(parseFollowResp({ status: 'unavailable' }), 'error', 'unavailable never grants');
  assert.equal(parseFollowError({ type: 'not_logged_in' }), 'guest', 'not_logged_in rejection maps to guest');
  assert.equal(parseFollowError({ type: 'unsupported' }), 'ext', 'unsupported rejection maps to external browser');
  assert.equal(parseFollowError({ type: 'http_error' }), 'error', 'network error never grants');

  assert.equal(parseAuthorSelfResp({ nickname: ' 织萌 ' }, { status: 'ok', data: { nickname: '织萌' } }), 'author', 'matching nickname confirms author');
  assert.equal(parseAuthorSelfResp({ nickname: '路人' }, { status: 'ok', data: { nickname: '织萌' } }), 'not_author', 'different nickname fails author check');
  assert.equal(parseAuthorSelfResp({ nickname: '' }, { status: 'ok', data: { nickname: '' } }), 'error', 'empty nicknames never match');
  assert.equal(parseAuthorSelfResp({ nickname: '织萌' }, { status: 'unauthorized' }), 'guest', 'unauthorized author profile maps to guest');
  assert.equal(parseAuthorSelfResp({ nickname: '织萌' }, { status: 'unsupported' }), 'ext', 'unsupported author profile maps to ext');

  const followSkins = CHAR_SKINS.filter(s => s.followAuthor);
  assert.ok(followSkins.length > 0, 'at least one follow-author skin is registered');
  for (const s of followSkins) {
    const item = ITEM_BY_ID.get(skinItemId(s.id));
    assert.ok(item?.followAuthor && item.price != null, `${s.id} is exposed as a dual-track follow + shard item`);
  }
  const sample = followSkins[0];
  const sampleId = skinItemId(sample.id);
  const store = new Map<string, string>();
  const g = globalThis as unknown as { localStorage?: unknown };
  const prevStorage = g.localStorage;
  g.localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); } };
  const hadSample = owns(sampleId);
  const hadFlag = hasFollowVerified();
  const prevShards = shards();
  try {
    revoke(sampleId);
    clearFollowVerified();
    assert.equal(claimFollowItem('frame:gold'), 'unknown', 'non-follow item cannot be claimed via follow track');
    assert.equal(claimFollowItem(sampleId), 'ok', 'follow skin claims cleanly');
    assert.equal(owns(sampleId), true, 'claimed skin lands in inventory');
    assert.equal(equippedSkinId(sample.char), sample.id, 'claiming a skin auto-equips it');
    assert.equal(hasFollowVerified(), true, 'first claim persists reusable follow verification flag');
    assert.equal(claimFollowItem(sampleId), 'owned', 'claiming an already-owned follow skin is idempotent');

    // Buying a skin with shards also auto-equips it.
    revoke(sampleId);
    const price = sample.price ?? 0;
    if (shards() < price) earn(price - shards());
    assert.equal(buy(sampleId), 'ok', 'buying a skin with shards succeeds');
    assert.equal(equippedSkinId(sample.char), sample.id, 'buying a skin auto-equips it');
  } finally {
    if (!hadSample) revoke(sampleId);
    if (!hadFlag) clearFollowVerified();
    const diff = shards() - prevShards;
    if (diff > 0) spend(diff);
    else if (diff < 0) earn(-diff);
    if (prevStorage === undefined) delete g.localStorage;
    else g.localStorage = prevStorage;
  }
}
// Toy cloud storage restores durable progress without touching local settings or live runs.
{
  const { syncCloud } = await import('../src/save/cloud.ts');
  const { connectCloud } = await import('../src/save/cloudSession.ts');
  const { RADIO_SAVE_KEY } = await import('../src/cards/radioProgress.ts');
  const { restoreRadioUnlocks } = await import('../src/cards/save.ts');
  const g = globalThis as unknown as { localStorage?: unknown };
  const storage = g.localStorage;
  const local = new Map<string, string>();
  let remote: Record<string, string> = { other_feature: 'keep' };
  let writes = 0;
  const toy = {
    async getCloudStorage() { return { ...remote }; },
    async setCloudStorage(items: Record<string, string>) { writes++; remote = { ...remote, ...items }; },
    async removeCloudStorage(keys: string[]) { for (const key of keys) delete remote[key]; },
  };
  g.localStorage = { getItem: (key: string) => local.get(key) ?? null, setItem: (key: string, value: string) => { local.set(key, value); } };
  try {
    const session = await connectCloud(toy);
    writes = 0;
    const stamps = Object.fromEntries(PUBLIC_ROSTER.map(c => [c.id, { d: 2, rank: 'S' }]));
    local.set('mf.stamps.v2', JSON.stringify(stamps));
    local.set(RADIO_SAVE_KEY, JSON.stringify({ version: 1, difficulty: 3, unlocked: 4, collected: ['static-radio'], active: { local: 'only' } }));
    local.set('mf-challenge-run', 'local run');
    equip('frame', 'frame:gold');
    earn(20);
    const sent = await syncCloud(session);
    assert.ok(Object.keys(remote).length >= 4 && Object.keys(remote).length <= 128
      && Object.values(remote).every(v => new TextEncoder().encode(v).length <= 1024), 'multi-chunk cloud writes fit Toy limits');
    assert.equal(remote.other_feature, 'keep', 'cloud upsert preserves unrelated keys');
    const sentSections = JSON.parse(sent.payload);
    assert.deepEqual(sentSections.radio.data, { collected: ['static-radio'], unlocked: 4 }, 'only long-term radio progress is uploaded');
    assert.ok(!sentSections.inventory?.data.equipped && !sentSections.controls && !sent.payload.includes('local run'), 'settings and live endless runs stay local');
    await syncCloud(session);
    assert.equal(writes, 1, 'a matching cloud snapshot makes no write');

    const balance = shards();
    spend(7);
    await syncCloud(session);
    assert.equal(shards(), balance - 7, 'the stale cloud balance does not undo a local purchase');

    const active = JSON.stringify({ version: 1, difficulty: 1, unlocked: 1, collected: [], active: { local: 'continue' } });
    local.delete('mf.stamps.v2');
    local.set(RADIO_SAVE_KEY, active);
    assert.equal((await syncCloud(session)).restored, true, 'an existing cloud snapshot restores local progress');
    const restoredStamps = Object.entries(JSON.parse(local.get('mf.stamps.v2')!)).sort();
    assert.deepEqual(restoredStamps, Object.entries(stamps).sort(), 'the entire stamp collection round trips across chunks');
    const radio = parseRadioSave(active);
    restoreRadioUnlocks(radio);
    assert.deepEqual([radio.unlocked, radio.collected, radio.difficulty], [4, ['static-radio'], 1], 'radio recovery exposes unlocks and respects local difficulty');
    assert.equal(local.get(RADIO_SAVE_KEY), active, 'cloud recovery leaves the live radio checkpoint intact');
    assert.equal(local.get('mf-challenge-run'), 'local run', 'cloud recovery leaves the live endless checkpoint intact');
    assert.equal(equipped('frame'), 'frame:gold', 'cloud recovery leaves local equipment intact');

    const valid = { ...remote };
    const previousWrites = writes;
    const part = Object.keys(remote).find(key => key.startsWith('mf3_'))!;
    remote[part] = remote[part].slice(1);
    assert.ok(await syncCloud(session).then(() => false, () => true), 'a corrupt chunk blocks reconciliation');
    remote = { ...valid, mf_save: JSON.stringify({ v: 3 }) };
    assert.ok(await syncCloud(session).then(() => false, () => true), 'an unfamiliar cloud format blocks reconciliation');
    assert.equal(writes, previousWrites, 'damaged or newer cloud snapshots are never overwritten');

    remote = { ...valid };
    for (let i = Object.keys(remote).length; i < 128; i++) remote[`other_${i}`] = 'occupied';
    const moreStamps = Object.fromEntries(Array.from({ length: 100 }, (_, i) => [`future-${i}`, { d: 2, rank: 'S' }]));
    local.set('mf.stamps.v2', JSON.stringify({ ...stamps, ...moreStamps }));
    assert.ok(await syncCloud(session).then(() => false, () => true), 'a full Toy quota rejects growth instead of writing a partial save');
    assert.equal(writes, previousWrites, 'running out of cloud space preserves the last complete snapshot');
  } finally {
    if (storage === undefined) delete g.localStorage;
    else g.localStorage = storage;
  }
}
const toyRegression = './toy-save-regression.mjs';
await import(toyRegression);
console.log('selfcheck ok');
