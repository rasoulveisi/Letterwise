import type { CurriculumExercise } from '@letterwise/scripts/domain';

export function isCorrectAnswer(
  exercise: CurriculumExercise,
  selectedAnswer: string | null,
  assembledTokens: readonly string[],
): boolean {
  if (exercise.type !== 'WORD_BUILDER') {
    return selectedAnswer === exercise.correctAnswer;
  }

  const expectedTokens = exercise.correctAnswer;
  return (
    assembledTokens.length === expectedTokens.length &&
    assembledTokens.every((token, index) => token === expectedTokens[index])
  );
}
