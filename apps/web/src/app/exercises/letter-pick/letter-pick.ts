import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { latinScaffoldForHint } from '../../core/hint-policy';
import type { HintLevel } from '../../core/models';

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
