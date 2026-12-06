import { ChangeDetectionStrategy, Component, computed, inject, resource } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  ARMENIAN_CURRICULUM,
  type CurriculumLesson,
  type CurriculumUnit,
} from '@letterwise/scripts/domain';
import { CurriculumApiClient } from '../../learning/curriculum-api.client';
import { ProgressService } from '../../progress/progress.service';
import { ScriptContextService } from '../script-shell/script-context.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-curriculum-path',
  imports: [RouterLink],
  templateUrl: './curriculum-path.html',
  host: {
    class: 'flex min-h-0 flex-1 flex-col overflow-hidden',
  },
})
export class CurriculumPath {
  private readonly router = inject(Router);
  protected readonly ctx = inject(ScriptContextService);
  protected readonly progress = inject(ProgressService);
  private readonly api = inject(CurriculumApiClient);

  private readonly curriculum = resource({
    params: () => this.ctx.scriptId(),
    loader: ({ params: scriptId }) => this.api.getCurriculum(scriptId),
  });

  protected readonly units = computed(() => {
    const remoteUnits = this.curriculum.hasValue() ? this.curriculum.value().units : [];
    return remoteUnits.length
      ? remoteUnits
      : this.ctx.scriptId() === 'hy'
        ? ARMENIAN_CURRICULUM
        : [];
  });

  protected readonly allLessons = computed(() => this.units().flatMap((unit) => unit.lessons));

  protected isLessonCompleted(lessonId: string): boolean {
    return this.progress.completedLessons().includes(lessonId);
  }

  protected isLessonUnlocked(lessonId: string): boolean {
    const lessons = this.allLessons();
    const index = lessons.findIndex((lesson) => lesson.id === lessonId);
    return index <= 0 || this.isLessonCompleted(lessons[index - 1].id);
  }

  protected isLessonCurrent(lessonId: string): boolean {
    return this.isLessonUnlocked(lessonId) && !this.isLessonCompleted(lessonId);
  }

  protected isUnitCompleted(unit: Pick<CurriculumUnit, 'lessons'>): boolean {
    if (!unit.lessons.length) return false;
    return unit.lessons.every((lesson) => this.isLessonCompleted(lesson.id));
  }

  protected isUnitUnlocked(unit: Pick<CurriculumUnit, 'lessons'>): boolean {
    return unit.lessons.length > 0 && this.isLessonUnlocked(unit.lessons[0].id);
  }

  protected onNodeClick(lesson: CurriculumLesson): void {
    if (!this.isLessonUnlocked(lesson.id)) return;
    const scriptId = this.ctx.scriptId() ?? 'hy';
    void this.router.navigate(['/', scriptId, 'lesson', lesson.id]);
  }
}
