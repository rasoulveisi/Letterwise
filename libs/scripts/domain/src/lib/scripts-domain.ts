export type ScriptId = 'hy' | 'ru' | 'zh';

export interface ScriptMetadata {
  readonly id: ScriptId;
  readonly name: string;
  readonly nativeLabel: string;
  readonly tagline: string;
}

export const ALL_SCRIPT_METADATA = [
  {
    id: 'hy',
    name: 'Armenian',
    nativeLabel: 'Հայերեն',
    tagline: 'Learn the Armenian alphabet.',
  },
  {
    id: 'ru',
    name: 'Russian',
    nativeLabel: 'Русский',
    tagline: 'Learn the Russian alphabet.',
  },
  {
    id: 'zh',
    name: 'Chinese',
    nativeLabel: '中文',
    tagline: 'Learn core Chinese characters.',
  },
] as const satisfies readonly ScriptMetadata[];

export const KNOWN_SCRIPT_IDS = ALL_SCRIPT_METADATA.map(
  (script) => script.id,
) as readonly ScriptId[];

export function isKnownScriptId(id: string): id is ScriptId {
  return (KNOWN_SCRIPT_IDS as readonly string[]).includes(id);
}

export type ExerciseType = 'LETTER_PAIR' | 'PHONETIC_SELECT' | 'DECODE_COGNATE' | 'WORD_BUILDER';

export interface BaseExercise {
  id: string;
  type: ExerciseType;
  prompt: string;
}

export interface LetterPairExercise extends BaseExercise {
  type: 'LETTER_PAIR';
  target: string;
  options: readonly string[];
  correctAnswer: string;
}

export interface PhoneticSelectExercise extends BaseExercise {
  type: 'PHONETIC_SELECT';
  soundHint: string;
  options: readonly string[];
  correctAnswer: string;
}

export interface DecodeCognateExercise extends BaseExercise {
  type: 'DECODE_COGNATE';
  targetWord: string;
  pronunciation?: string;
  options: readonly string[];
  correctAnswer: string;
}

export interface WordBuilderExercise extends BaseExercise {
  type: 'WORD_BUILDER';
  targetWord: string;
  translation?: string;
  tokens: readonly string[];
  correctAnswer: readonly string[];
}

export type CurriculumExercise =
  | LetterPairExercise
  | PhoneticSelectExercise
  | DecodeCognateExercise
  | WordBuilderExercise;

export interface CurriculumLesson {
  id: string;
  unitId: string;
  title: string;
  orderIndex: number;
  exercises: readonly CurriculumExercise[];
}

export interface CurriculumUnit {
  id: string;
  scriptId: ScriptId;
  title: string;
  description: string;
  orderIndex: number;
  lessons: readonly CurriculumLesson[];
}

export interface CurriculumResponse {
  readonly units: readonly CurriculumUnit[];
}

export { ARMENIAN_CURRICULUM } from './armenian-curriculum';
