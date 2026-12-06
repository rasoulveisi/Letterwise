import type { LearnStep } from './learn-step-types';
import { allLetters, romanHintFor } from '../../learning/script-helpers';
import type { ScriptDefinition } from '../../learning/script-types';
import { shuffle } from '../../learning/shuffle';

export type { LearnStep } from './learn-step-types';

/**
 * Learning path: full script grid → confusable pairs → one guided match per grapheme.
 */
export function buildLearnSteps(def: ScriptDefinition): LearnStep[] {
  const steps: LearnStep[] = [{ kind: 'alphabet-overview' }];
  for (const p of def.confusablePairs) {
    steps.push({
      kind: 'pair-intro',
      pairId: p.id,
      glyphs: p.glyphs,
      latinHints: p.latinHints,
    });
  }
  const letters = allLetters(def);
  for (const letter of letters) {
    const otherLetters = letters.filter((candidate) => candidate !== letter);
    const alternatives = shuffle(otherLetters).slice(0, 3);
    const options = shuffle([letter, ...alternatives]);
    steps.push({
      kind: 'match-letter',
      targetLetter: letter,
      latinFull: romanHintFor(def, letter),
      options,
    });
  }
  return steps;
}
