import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LessonContent } from './lesson-content';
import { LessonRunner } from './lesson-runner';

@Component({
  selector: 'app-lesson-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LessonRunner, RouterLink],
  providers: [LessonContent],
  templateUrl: './lesson-page.html',
  host: { class: 'flex min-h-0 flex-1 flex-col overflow-hidden' },
})
export class LessonPage {
  protected readonly content = inject(LessonContent);
  protected readonly lessons = computed(() => {
    const lesson = this.content.lesson();
    return lesson ? [lesson] : [];
  });
}
