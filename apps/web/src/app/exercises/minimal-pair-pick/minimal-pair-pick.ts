import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { latinScaffoldForHint } from '../../core/hint-policy';
import type { HintLevel } from '../../core/models';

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
