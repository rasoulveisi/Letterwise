import { isPlatformBrowser } from '@angular/common';
import { computed, DestroyRef, inject, Injectable, linkedSignal, PLATFORM_ID } from '@angular/core';
import {
  applyLessonCompletion,
  applyLetterResult,
  createMonotonicTimestamp,
  emptyProgress,
  toProgressV2,
  type AppProgress,
  type LetterOutcome,
} from '@letterwise/progress/domain';
import { ScriptContextService } from '../pages/script-shell/script-context.service';
import { ProgressRepository } from './progress.repository';
import { ProgressSyncService } from './progress-sync.service';

const nextProgressTimestamp = createMonotonicTimestamp();

@Injectable()
export class ProgressService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly scriptContext = inject(ScriptContextService);
  private readonly repository = inject(ProgressRepository);
  private readonly sync = inject(ProgressSyncService);

  private readonly progress = linkedSignal<AppProgress>(() => {
    const scriptId = this.scriptContext.scriptId();
    return scriptId && this.isBrowser ? this.repository.load(scriptId) : emptyProgress();
  });

  readonly state = this.progress.asReadonly();
  readonly completedLessons = computed(() => {
    const progress = this.state();
    return progress.version === 2 ? (progress.completedLessons ?? []) : [];
  });
  readonly xp = computed(() => {
    const progress = this.state();
    return progress.version === 2 ? (progress.xp ?? 0) : 0;
  });
  readonly hearts = computed(() => {
    const progress = this.state();
    return progress.version === 2 ? (progress.hearts ?? 5) : 5;
  });
  readonly streakCount = computed(() => {
    const progress = this.state();
    return progress.version === 2 ? (progress.streakCount ?? 0) : 0;
  });

  constructor() {
    if (this.isBrowser) {
      inject(DestroyRef).onDestroy(this.sync.connectScript(this.scriptContext.scriptId));
    }
  }

  recordLetterOutcome(letterKey: string, outcome: LetterOutcome): void {
    const scriptId = this.scriptContext.scriptId();
    if (!scriptId || !this.isBrowser) return;

    const next = applyLetterResult(this.state(), letterKey, outcome, nextProgressTimestamp());
    this.saveProgress(scriptId, next);
  }

  recordLessonCompletion(lessonId: string, xpGained = 15, hearts = 5): void {
    const scriptId = this.scriptContext.scriptId();
    if (!scriptId || !this.isBrowser) return;

    const next = applyLessonCompletion(toProgressV2(this.state()), lessonId, xpGained, hearts);
    this.saveProgress(scriptId, next);
  }

  private saveProgress(scriptId: string, progress: AppProgress): void {
    this.progress.set(progress);
    this.repository.save(scriptId, progress);
    if (progress.version === 2) this.sync.schedulePush(scriptId);
  }
}
