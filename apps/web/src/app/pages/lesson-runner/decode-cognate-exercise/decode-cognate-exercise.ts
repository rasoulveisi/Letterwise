import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import type { DecodeCognateExercise as Exercise } from '@letterwise/scripts/domain';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-decode-cognate-exercise',
  templateUrl: './decode-cognate-exercise.html',
  host: { class: 'flex w-full flex-col items-center' },
})
export class DecodeCognateExercise {
  readonly exercise = input.required<Exercise>();
  readonly selectedAnswer = input.required<string | null>();
  readonly optionSelected = output<string>();
}
