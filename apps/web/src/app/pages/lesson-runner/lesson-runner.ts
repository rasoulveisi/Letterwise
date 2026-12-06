import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  type OnInit,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import type { CurriculumExercise, CurriculumLesson } from '@letterwise/scripts/domain';
import { shuffle } from '../../learning/shuffle';
import { ProgressService } from '../../progress/progress.service';
import { DecodeCognateExercise } from './decode-cognate-exercise/decode-cognate-exercise';
import { LetterPairExercise } from './letter-pair-exercise/letter-pair-exercise';
import { PhoneticSelectExercise } from './phonetic-select-exercise/phonetic-select-exercise';
import { WordBuilderExercise, type WordToken } from './word-builder-exercise/word-builder-exercise';
import { isCorrectAnswer } from './lesson-answer';

import { LessonResult, type LessonResultData } from './lesson-result';

const STARTING_HEARTS = 5;
const COMPLETION_XP = 10;

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-lesson-runner',
  imports: [
    LetterPairExercise,
    PhoneticSelectExercise,
    DecodeCognateExercise,
    WordBuilderExercise,
    LessonResult,
  ],
  templateUrl: './lesson-runner.html',
  host: {
    class: 'flex min-h-0 flex-1 flex-col overflow-hidden',
  },
})
export class LessonRunner implements OnInit {
  readonly lesson = input.required<CurriculumLesson>();
  readonly scriptId = input.required<string>();

  private readonly router = inject(Router);
  private readonly progress = inject(ProgressService);

  protected readonly currentIndex = signal(0);
  protected readonly hearts = signal(STARTING_HEARTS);
  private readonly xpEarned = signal(0);
  private readonly outcome = signal<'playing' | 'complete' | 'out-of-hearts'>('playing');

  protected readonly result = computed<LessonResultData | null>(() => {
    switch (this.outcome()) {
      case 'out-of-hearts':
        return { kind: 'out-of-hearts', startingHearts: STARTING_HEARTS };
      case 'complete':
        return {
          kind: 'complete',
          xp: this.xpEarned() + COMPLETION_XP,
          streak: this.progress.streakCount(),
          accuracy: `${Math.max(20, Math.round((this.hearts() / STARTING_HEARTS) * 100))}%`,
        };
      case 'playing':
        return null;
    }
  });

  protected readonly totalExercises = computed(() => this.lesson().exercises.length);
  protected readonly currentExercise = signal<CurriculumExercise | null>(null);

  protected readonly selectedAnswer = signal<string | null>(null);
  protected readonly assembledTokens = signal<WordToken[]>([]);
  protected readonly remainingTokens = signal<WordToken[]>([]);
  protected readonly feedbackState = signal<'idle' | 'correct' | 'wrong'>('idle');

  protected readonly progressPercent = computed(() => {
    const total = this.totalExercises();
    return total > 0 ? Math.min(100, Math.round((this.currentIndex() / total) * 100)) : 0;
  });

  protected readonly isCheckDisabled = computed(() => {
    const exercise = this.currentExercise();
    if (!exercise) return true;
    if (exercise.type === 'WORD_BUILDER') {
      return this.assembledTokens().length === 0;
    }
    return this.selectedAnswer() === null;
  });

  protected readonly correctSolutionText = computed(() => {
    const exercise = this.currentExercise();
    if (!exercise) return '';
    if (exercise.type === 'WORD_BUILDER') {
      return exercise.correctAnswer.join('');
    }
    return exercise.correctAnswer;
  });

  ngOnInit(): void {
    this.startExercise(0);
  }

  protected selectOption(option: string): void {
    if (this.feedbackState() !== 'idle') return;
    this.selectedAnswer.set(option);
  }

  protected pickToken(id: number): void {
    if (this.feedbackState() !== 'idle') return;
    const remainingTokens = this.remainingTokens();
    const token = remainingTokens.find((token) => token.id === id);
    if (!token) return;
    this.remainingTokens.set(remainingTokens.filter((token) => token.id !== id));
    this.assembledTokens.update((tokens) => [...tokens, token]);
  }

  protected removeToken(id: number): void {
    if (this.feedbackState() !== 'idle') return;
    const assembledTokens = this.assembledTokens();
    const token = assembledTokens.find((token) => token.id === id);
    if (!token) return;
    this.assembledTokens.set(assembledTokens.filter((token) => token.id !== id));
    this.remainingTokens.update((tokens) => [...tokens, token]);
  }

  protected checkAnswer(): void {
    const exercise = this.currentExercise();
    if (!exercise || this.feedbackState() !== 'idle' || this.isCheckDisabled()) return;

    if (
      isCorrectAnswer(
        exercise,
        this.selectedAnswer(),
        this.assembledTokens().map((token) => token.text),
      )
    ) {
      this.feedbackState.set('correct');
      this.xpEarned.update((xp) => xp + 5);
    } else {
      this.feedbackState.set('wrong');
      this.hearts.update((hearts) => Math.max(0, hearts - 1));
    }
  }

  protected continueLesson(): void {
    if (this.hearts() <= 0) {
      this.outcome.set('out-of-hearts');
      return;
    }

    const nextIndex = this.currentIndex() + 1;
    if (nextIndex < this.totalExercises()) {
      this.startExercise(nextIndex);
      return;
    }

    this.outcome.set('complete');
    this.progress.recordLessonCompletion(
      this.lesson().id,
      this.xpEarned() + COMPLETION_XP,
      this.hearts(),
    );
  }

  protected retryLesson(): void {
    this.hearts.set(STARTING_HEARTS);
    this.xpEarned.set(0);
    this.outcome.set('playing');
    this.startExercise(0);
  }

  protected returnToPath(): void {
    void this.router.navigate(['/', this.scriptId(), 'path']);
  }

  private startExercise(index: number): void {
    this.currentIndex.set(index);
    this.selectedAnswer.set(null);
    this.feedbackState.set('idle');
    this.assembledTokens.set([]);
    const exercise = this.lesson().exercises[index] ?? null;
    this.currentExercise.set(
      exercise && exercise.type !== 'WORD_BUILDER'
        ? { ...exercise, options: shuffle(exercise.options) }
        : exercise,
    );
    this.remainingTokens.set(
      exercise?.type === 'WORD_BUILDER' ? exercise.tokens.map((text, id) => ({ id, text })) : [],
    );
  }
}
