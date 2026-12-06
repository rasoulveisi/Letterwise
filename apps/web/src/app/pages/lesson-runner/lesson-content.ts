import { computed, inject, Injectable, resource } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { ARMENIAN_CURRICULUM } from '@letterwise/scripts/domain';
import { map } from 'rxjs';
import { CurriculumApiClient } from '../../learning/curriculum-api.client';
import { ScriptContextService } from '../script-shell/script-context.service';

@Injectable()
export class LessonContent {
  private readonly route = inject(ActivatedRoute);
  private readonly scriptContext = inject(ScriptContextService);
  private readonly api = inject(CurriculumApiClient);
  private readonly lessonId = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('lessonId'))),
  );

  readonly scriptId = computed(() => this.scriptContext.scriptId() ?? 'hy');
  private readonly local = computed(() => {
    if (this.scriptId() !== 'hy') return undefined;
    return ARMENIAN_CURRICULUM.flatMap((unit) => unit.lessons).find(
      (lesson) => lesson.id === this.lessonId(),
    );
  });

  private readonly remote = resource({
    params: () => {
      const lessonId = this.lessonId();
      if (!lessonId || this.local()) return undefined;
      return { scriptId: this.scriptId(), lessonId };
    },
    loader: async ({ params }) => {
      const curriculum = await this.api.getCurriculum(params.scriptId);
      return curriculum.units
        .flatMap((unit) => unit.lessons)
        .find((lesson) => lesson.id === params.lessonId && lesson.exercises.length > 0);
    },
  });

  readonly lesson = computed(
    () => this.local() ?? (this.remote.hasValue() ? this.remote.value() : undefined),
  );

  readonly error = computed(() => {
    if (this.lesson()) return null;
    if (!this.lessonId()) return 'No lesson was selected.';
    if (this.remote.error())
      return 'Could not load this lesson. Check your connection and try again.';
    return this.remote.status() === 'resolved' ? 'This lesson is not available.' : null;
  });
}
