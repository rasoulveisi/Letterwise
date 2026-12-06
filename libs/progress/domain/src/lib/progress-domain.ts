export type HintLevel = 0 | 1 | 2;

export interface LetterProgressV1 {
  readonly hintLevel: HintLevel;
  readonly consecutiveCorrect: number;
  readonly wrongAnswers: number;
}

export interface LetterProgressV2 extends LetterProgressV1 {
  readonly updatedAtMs: number;
}

export interface AppProgressV1 {
  readonly version: 1;
  readonly letters: Readonly<Record<string, LetterProgressV1>>;
}

export interface AppProgressV2 {
  readonly version: 2;
  readonly letters: Readonly<Record<string, LetterProgressV2>>;
  readonly completedLessons?: readonly string[];
  readonly xp?: number;
  readonly hearts?: number;
  readonly streakCount?: number;
  readonly lastCompletedDate?: string;
}

export type AppProgress = AppProgressV1 | AppProgressV2;

export interface ProgressResponse {
  readonly scriptId: string;
  readonly progress: AppProgressV2 | null;
  readonly updatedAt: string | null;
}

type MaybeTimestampedLetter = LetterProgressV1 & Partial<Pick<LetterProgressV2, 'updatedAtMs'>>;

export function emptyProgress(): AppProgressV2 {
  return { version: 2, letters: {}, completedLessons: [], xp: 0, hearts: 5, streakCount: 0 };
}

export function toProgressV2(progress: AppProgress, updatedAtMs = Date.now()): AppProgressV2 {
  return progress.version === 2 ? progress : migrateV1ToV2(progress, updatedAtMs);
}

export function migrateV1ToV2(progress: AppProgressV1, updatedAtMs: number): AppProgressV2 {
  return {
    version: 2,
    letters: Object.fromEntries(
      Object.entries(progress.letters).map(([key, letter]) => [key, { ...letter, updatedAtMs }]),
    ),
  };
}

export function mergeProgressV2(
  remote: AppProgressV2 | null | undefined,
  local: AppProgressV2,
): AppProgressV2 {
  const letters: Record<string, LetterProgressV2> = {};
  const keys = new Set([...Object.keys(remote?.letters ?? {}), ...Object.keys(local.letters)]);

  for (const key of keys) {
    const remoteLetter = remote?.letters[key] as MaybeTimestampedLetter | undefined;
    const localLetter = local.letters[key] as MaybeTimestampedLetter | undefined;

    letters[key] = chooseLetter(remoteLetter, localLetter) as LetterProgressV2;
  }

  const completedLessons = Array.from(
    new Set([...(remote?.completedLessons ?? []), ...(local.completedLessons ?? [])]),
  );
  const xp = Math.max(remote?.xp ?? 0, local.xp ?? 0);
  const streakCount = Math.max(remote?.streakCount ?? 0, local.streakCount ?? 0);
  const hearts = local.hearts ?? remote?.hearts ?? 5;
  const lastCompletedDate = local.lastCompletedDate ?? remote?.lastCompletedDate;

  return {
    version: 2,
    letters,
    completedLessons,
    xp,
    streakCount,
    hearts,
    ...(lastCompletedDate !== undefined ? { lastCompletedDate } : {}),
  };
}

export function createMonotonicTimestamp(now: () => number = () => Date.now()): () => number {
  let lastIssued = 0;

  return () => {
    const next = Math.max(now(), lastIssued + 1);
    lastIssued = next;
    return next;
  };
}

export function progressV2Equals(
  left: AppProgressV2 | null | undefined,
  right: AppProgressV2 | null | undefined,
): boolean {
  if (!left || !right) {
    return left === right;
  }

  if (
    left.xp !== right.xp ||
    left.hearts !== right.hearts ||
    left.streakCount !== right.streakCount ||
    left.lastCompletedDate !== right.lastCompletedDate ||
    left.completedLessons?.length !== right.completedLessons?.length ||
    left.completedLessons?.some((lessonId, index) => lessonId !== right.completedLessons?.[index])
  ) {
    return false;
  }

  const letters = Object.entries(left.letters);
  return (
    letters.length === Object.keys(right.letters).length &&
    letters.every(([key, letter]) => {
      const other = right.letters[key];
      return (
        other !== undefined &&
        letter.hintLevel === other.hintLevel &&
        letter.consecutiveCorrect === other.consecutiveCorrect &&
        letter.wrongAnswers === other.wrongAnswers &&
        letter.updatedAtMs === other.updatedAtMs
      );
    })
  );
}

function chooseLetter(
  remoteLetter: MaybeTimestampedLetter | undefined,
  localLetter: MaybeTimestampedLetter | undefined,
): MaybeTimestampedLetter {
  if (!remoteLetter) {
    return localLetter as MaybeTimestampedLetter;
  }
  if (!localLetter) {
    return remoteLetter;
  }

  const remoteTimestamp = remoteLetter.updatedAtMs;
  const localTimestamp = localLetter.updatedAtMs;

  if (typeof remoteTimestamp !== 'number' && typeof localTimestamp !== 'number') {
    return localLetter;
  }
  if (typeof remoteTimestamp !== 'number' || typeof localTimestamp !== 'number') {
    return remoteLetter;
  }
  if (localTimestamp > remoteTimestamp) {
    return localLetter;
  }
  return remoteLetter;
}
