import { emptyProgress, type AppProgress } from '@letterwise/progress/domain';

export function progressStorageKey(scriptId: string): string {
  return `letterwise-v1-${scriptId}`;
}

interface ParsedProgressPayload {
  version?: number;
  letters?: Record<string, unknown>;
  completedLessons?: string[];
  xp?: number;
  hearts?: number;
  streakCount?: number;
  lastCompletedDate?: string;
}

export function loadProgress(key: string): AppProgress {
  const raw = globalThis.localStorage?.getItem(key);
  if (!raw) {
    return emptyProgress();
  }
  try {
    const parsed = JSON.parse(raw) as ParsedProgressPayload;
    if (
      (parsed?.version !== 1 && parsed?.version !== 2) ||
      typeof parsed?.letters !== 'object' ||
      parsed?.letters === null
    ) {
      return emptyProgress();
    }
    return {
      version: parsed.version,
      letters: { ...parsed.letters },
      completedLessons: parsed.completedLessons ?? [],
      xp: parsed.xp ?? 0,
      hearts: parsed.hearts ?? 5,
      streakCount: parsed.streakCount ?? 0,
      lastCompletedDate: parsed.lastCompletedDate,
    } as AppProgress;
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(key: string, state: AppProgress): void {
  globalThis.localStorage?.setItem(key, JSON.stringify(state));
}
