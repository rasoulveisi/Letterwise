import { applyLessonCompletion } from '@letterwise/progress/domain';
import { computed, DestroyRef, inject, Injectable, PLATFORM_ID, linkedSignal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import type { AppProgress, HintLevel } from '../core/models';
import {
  applyLetterResult,
  emptyProgress,
  migrateProgressForSync,
  nextProgressTimestamp,
} from '../core/progress-storage';
import { AuthService } from './auth.service';
import { ProgressApiClient } from './progress-api.client';
import { ProgressRepository } from './progress.repository';
import { ProgressSyncService } from './progress-sync.service';
import { ScriptContextService } from './script-context.service';

export interface LetterOutcome {
  readonly correct: boolean;
  readonly nextStreak: number;
  readonly nextHintLevel: HintLevel;
}

@Injectable()
export class ProgressService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly ctx = inject(ScriptContextService);
  private readonly sync = inject(ProgressSyncService);
  private readonly api = inject(ProgressApiClient, { optional: true });
  private readonly auth = inject(AuthService, { optional: true });
  private readonly repository = inject(ProgressRepository);

  readonly state = linkedSignal<AppProgress>(() => {
    const scriptId = this.ctx.scriptId();
    return scriptId && isPlatformBrowser(this.platformId)
      ? this.repository.load(scriptId)
      : emptyProgress();
  });

  readonly completedLessons = computed(() => {
    const p = this.state();
    return (p.version === 2 ? p.completedLessons : []) ?? [];
  });
  readonly xp = computed(() => {
    const p = this.state();
    return p.version === 2 ? (p.xp ?? 0) : 0;
  });
  readonly hearts = computed(() => {
    const p = this.state();
    return p.version === 2 ? (p.hearts ?? 5) : 5;
  });
  readonly streakCount = computed(() => {
    const p = this.state();
    return p.version === 2 ? (p.streakCount ?? 0) : 0;
  });

  constructor() {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    inject(DestroyRef).onDestroy(this.sync.connectScript(this.ctx.scriptId));
  }

  recordLetterOutcome(letterKey: string, outcome: LetterOutcome): void {
    const id = this.ctx.scriptId();
    if (!id || !isPlatformBrowser(this.platformId)) {
      return;
    }
    const next = applyLetterResult(this.state(), letterKey, {
      ...outcome,
      updatedAtMs: nextProgressTimestamp(),
    });
    this.state.set(next);
    this.repository.save(id, next);
    if (next.version === 2) {
      this.sync.schedulePush(id);
    }
  }

  recordLessonCompletion(lessonId: string, xpGained = 15, hearts = 5): void {
    const id = this.ctx.scriptId();
    if (!id || !isPlatformBrowser(this.platformId)) return;
    const next = applyLessonCompletion(
      migrateProgressForSync(this.state()),
      lessonId,
      xpGained,
      hearts,
    );
    this.state.set(next);
    this.repository.save(id, next);
    this.sync.schedulePush(id);
    if (this.auth?.signedIn() && this.sync.status() !== 'offline' && this.api) {
      void this.submitLessonCompletion(id, lessonId, xpGained, hearts);
    }
  }

  private async submitLessonCompletion(
    scriptId: string,
    lessonId: string,
    xpGained: number,
    hearts: number,
  ): Promise<void> {
    try {
      await this.api?.completeLesson(scriptId, { lessonId, xpGained, hearts });
    } catch {
      this.sync.schedulePush(scriptId);
    }
  }
}
