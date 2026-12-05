import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import type { WordBuilderExercise as Exercise } from '@letterwise/scripts/domain';

export interface WordToken {
  readonly id: number;
  readonly text: string;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-word-builder-exercise',
  templateUrl: './word-builder-exercise.html',
  host: { class: 'flex w-full flex-col items-center' },
})
export class WordBuilderExercise {
  readonly exercise = input.required<Exercise>();
  readonly assembledTokens = input.required<readonly WordToken[]>();
  readonly remainingTokens = input.required<readonly WordToken[]>();
  readonly tokenPicked = output<number>();
  readonly tokenRemoved = output<number>();
}
