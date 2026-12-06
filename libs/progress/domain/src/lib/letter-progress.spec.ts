import { applyLetterResult } from './letter-progress';
import { emptyProgress } from './progress-domain';

it('creates a letter entry if it is missing', () => {
  const result = applyLetterResult(
    emptyProgress(),
    'ե',
    { correct: false, nextStreak: 0, nextHintLevel: 2 },
    10,
  );

  expect(result.letters['ե']).toEqual({
    consecutiveCorrect: 0,
    hintLevel: 2,
    wrongAnswers: 1,
    updatedAtMs: 10,
  });
});

it('keeps v1 practice progress compatible with older saved data', () => {
  const result = applyLetterResult(
    { version: 1, letters: { ե: { consecutiveCorrect: 2, hintLevel: 1, wrongAnswers: 1 } } },
    'ե',
    { correct: true, nextStreak: 3, nextHintLevel: 0 },
    10,
  );

  expect(result).toEqual({
    version: 1,
    letters: { ե: { consecutiveCorrect: 3, hintLevel: 0, wrongAnswers: 1 } },
  });
});
