import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import type { PhoneticSelectExercise as Exercise } from '@letterwise/scripts/domain';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-phonetic-select-exercise',
  templateUrl: './phonetic-select-exercise.html',
  host: { class: 'flex w-full flex-col items-center' },
})
export class PhoneticSelectExercise {
  readonly exercise = input.required<Exercise>();
  readonly selectedAnswer = input.required<string | null>();
  readonly optionSelected = output<string>();
}
