import type { AppProgressV2 } from './progress-domain';

const DAY_MS = 86_400_000;

export function applyLessonCompletion(
  state: AppProgressV2,
  lessonId: string,
  xpGained: number,
  hearts: number,
  now = Date.now(),
) {
  const completedLessons = state.completedLessons ?? [];
  const today = new Date(now).toISOString().slice(0, 10);
  const yesterday = new Date(now - DAY_MS).toISOString().slice(0, 10);
  const previousStreak = state.streakCount ?? 0;

  let streakCount = 1;
  if (state.lastCompletedDate === today) {
    streakCount = Math.max(previousStreak, 1);
  } else if (state.lastCompletedDate === yesterday) {
    streakCount = previousStreak + 1;
  }

  return {
    ...state,
    completedLessons: completedLessons.includes(lessonId)
      ? completedLessons
      : [...completedLessons, lessonId],
    xp: (state.xp ?? 0) + xpGained,
    hearts,
    streakCount,
    lastCompletedDate: today,
  };
}
