import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { HintLevel } from '@letterwise/progress/domain';
import { latinScaffoldForHint } from '../../learning/hint-policy';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-minimal-pair-pick',
  templateUrl: './minimal-pair-pick.html',
})
export class MinimalPairPick {
  readonly glyphs = input.required<readonly [string, string]>();
  readonly targetLetter = input.required<string>();
  readonly latinFull = input.required<string>();
  readonly hintLevel = input.required<HintLevel>();

  readonly chosen = output<string>();

  protected readonly scaffold = computed(() =>
    latinScaffoldForHint(this.targetLetter(), this.hintLevel(), this.latinFull()),
  );
}
