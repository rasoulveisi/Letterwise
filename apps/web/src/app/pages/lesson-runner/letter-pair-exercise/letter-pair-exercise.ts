import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import type { LetterPairExercise as Exercise } from '@letterwise/scripts/domain';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-letter-pair-exercise',
  templateUrl: './letter-pair-exercise.html',
  host: { class: 'flex w-full flex-col items-center' },
})
export class LetterPairExercise {
  readonly exercise = input.required<Exercise>();
  readonly selectedAnswer = input.required<string | null>();
  readonly optionSelected = output<string>();
}
