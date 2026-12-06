import { afterEach, describe, expect, it, vi } from 'vitest';
import { emptyProgress } from '@letterwise/progress/domain';
import { loadProgress, progressStorageKey, saveProgress } from './progress-storage';

describe('progress-storage', () => {
  const key = progressStorageKey('test');

  afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it('save and load round-trip', () => {
    const snapshot = {
      ...emptyProgress(),
      completedLessons: ['hy-u1-l1'],
      xp: 40,
      letters: { է: { hintLevel: 2, consecutiveCorrect: 1, wrongAnswers: 0, updatedAtMs: 10 } },
    } as const;
    saveProgress(key, snapshot);
    expect(loadProgress(key)).toMatchObject(snapshot);
  });
});
