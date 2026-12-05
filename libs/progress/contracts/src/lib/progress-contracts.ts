interface ProgressSnapshot extends Record<string, unknown> {
  readonly version: 2;
  readonly letters: Readonly<Record<string, unknown>>;
  readonly completedLessons?: readonly string[];
  readonly xp?: number;
  readonly hearts?: number;
  readonly streakCount?: number;
  readonly lastCompletedDate?: string;
}

export interface LessonCompleteRequest {
  readonly lessonId: string;
  readonly xpGained?: number;
  readonly hearts?: number;
}

export interface LessonCompleteResponse {
  readonly completedLessons: readonly string[];
  readonly xp: number;
  readonly streakCount: number;
  readonly hearts: number;
}

export function readProgress(value: unknown): ProgressSnapshot | null {
  if (!isRecord(value) || value['version'] !== 2 || !isRecord(value['letters'])) return null;

  const { completedLessons, xp, hearts, streakCount, lastCompletedDate } = value;
  if (!isOptionalStringList(completedLessons)) return null;
  if (![xp, hearts, streakCount].every(isOptionalNumber)) return null;
  if (lastCompletedDate !== undefined && typeof lastCompletedDate !== 'string') return null;

  return value as ProgressSnapshot;
}

export function readProgressRequest(value: unknown): ProgressSnapshot | null {
  return isRecord(value) ? readProgress(value['progress']) : null;
}

export function readLessonCompletion(value: unknown): LessonCompleteRequest | null {
  if (!isRecord(value)) return null;

  const { lessonId, xpGained, hearts } = value;
  if (typeof lessonId !== 'string' || !isOptionalNumber(xpGained) || !isOptionalNumber(hearts)) {
    return null;
  }

  return { lessonId, xpGained, hearts };
}

function isOptionalStringList(value: unknown): boolean {
  return (
    value === undefined || (Array.isArray(value) && value.every((item) => typeof item === 'string'))
  );
}

function isOptionalNumber(value: unknown): value is number | undefined {
  return value === undefined || (typeof value === 'number' && Number.isFinite(value));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
