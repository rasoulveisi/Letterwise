import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { HintLevel } from '@letterwise/progress/domain';
import { latinScaffoldForHint } from '../../learning/hint-policy';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-letter-pick',
  templateUrl: './letter-pick.html',
})
export class LetterPick {
  readonly targetLetter = input.required<string>();
  readonly latinFull = input.required<string>();
  readonly hintLevel = input.required<HintLevel>();
  readonly options = input.required<readonly string[]>();

  readonly chosen = output<string>();

  protected readonly scaffold = computed(() =>
    latinScaffoldForHint(this.targetLetter(), this.hintLevel(), this.latinFull()),
  );
}
