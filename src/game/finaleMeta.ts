import type { FinaleSpec } from '../data/types.ts';
import type { SfxKind } from './game.ts';

/** 终幕: how long the cut-in holds the match (s), how long a press is ignored after it starts
 *  (players are still mashing at the kill), and how long the 「再点一次跳过」 prompt waits. */
export const FINALE_TIME = 6.2;
/** 终幕 sound cues, seconds into the cut-in. Every lead-in shares this beat: it reveals the
 *  picture at 2.7 s (render/finaleLeads.ts), the picture holds, the slash exit starts at 5.65 s. */
/** 终幕 sound, kept sparse on purpose (2026-11-14): one long organ tone as the moon opens, the glass
 *  breaking at the break, silence everywhere else. sfx.ts still holds the other cues (finale() synth,
 *  FINALE_SAMPLES) and their recordings are archived in 素材/finale-sfx/. */
export const FINALE_SOUND = true;
export const FINALE_CUES: readonly (readonly [number, SfxKind])[] = [
  [0.3, 'finale-rise'],
  [2.35, 'finale-shatter'],
];
/** The cut-in's cues for this character: she may replace or silence a shared cue, and move the break's
 *  cue to her own reveal time (FinaleSpec.sfx). Sorted by time; a null kind plays nothing. */
export function finaleCues(spec?: FinaleSpec): [number, SfxKind | null][] {
  const own = spec?.sfx;
  return FINALE_CUES.map(([at, kind]): [number, SfxKind | null] => {
    if (own && kind === 'finale-rise' && 'rise' in own) return [at, own.rise ?? null];
    if (own && kind === 'finale-shatter') return [own.shatterAt ?? at, 'shatter' in own ? own.shatter ?? null : kind];
    return [at, kind];
  }).concat((own?.extra ?? []).map(([at, kind]): [number, SfxKind | null] => [at, kind])).sort((a, b) => a[0] - b[0]);
}
export const FINALE_DEAF = .8;
export const FINALE_HINT = 2;
