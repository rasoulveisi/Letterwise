import type { AppProgress, HintLevel, LetterProgressV1 } from './progress-domain';

export interface LetterOutcome {
  readonly correct: boolean;
  readonly nextStreak: number;
  readonly nextHintLevel: HintLevel;
}

export function applyLetterResult(
  state: AppProgress,
  letterKey: string,
  outcome: LetterOutcome,
  updatedAtMs: number,
): AppProgress {
  const previousWrongAnswers = state.letters[letterKey]?.wrongAnswers ?? 0;
  const letter: LetterProgressV1 = {
    hintLevel: outcome.nextHintLevel,
    consecutiveCorrect: outcome.nextStreak,
    wrongAnswers: previousWrongAnswers + (outcome.correct ? 0 : 1),
  };

  if (state.version === 2) {
    return { ...state, letters: { ...state.letters, [letterKey]: { ...letter, updatedAtMs } } };
  }

  return { ...state, letters: { ...state.letters, [letterKey]: letter } };
}
