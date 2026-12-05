import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

export type LessonResultData =
  | { kind: 'out-of-hearts'; startingHearts: number }
  | { kind: 'complete'; xp: number; streak: number; accuracy: string };

@Component({
  selector: 'app-lesson-result',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './lesson-result.html',
  host: { class: 'flex min-h-0 flex-1 flex-col' },
})
export class LessonResult {
  readonly result = input.required<LessonResultData>();
  readonly retry = output<void>();
  readonly back = output<void>();
}
