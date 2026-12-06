import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest';
import { PLATFORM_ID } from '@angular/core';
import { HY_SCRIPT } from '../learning/scripts/hy.script';
import { ProgressService } from './progress.service';
import { loadProgress, progressStorageKey } from './progress-storage';
import { ScriptContextService } from '../pages/script-shell/script-context.service';
import { ProgressSyncService } from './progress-sync.service';

describe('ProgressService', () => {
  const schedulePush = vi.fn();

  afterEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  beforeEach(() => {
    schedulePush.mockClear();
    const ctx = {
      scriptId: signal<string | undefined>('hy'),
      definition: signal(HY_SCRIPT),
    } as unknown as ScriptContextService;
    TestBed.configureTestingModule({
      providers: [
        { provide: PLATFORM_ID, useValue: 'browser' },
        { provide: ScriptContextService, useValue: ctx },
        {
          provide: ProgressSyncService,
          useValue: {
            connectScript: () => () => undefined,
            schedulePush,
          },
        },
        ProgressService,
      ],
    });
  });

  it('loads empty state when storage empty', () => {
    const svc = TestBed.inject(ProgressService);
    expect(svc.state().letters).toEqual({});
  });

  it('recordLetterOutcome updates hint and streak', () => {
    const svc = TestBed.inject(ProgressService);
    svc.recordLetterOutcome('է', { correct: true, nextStreak: 3, nextHintLevel: 1 });
    expect(svc.state().letters['է']?.hintLevel).toBe(1);
    expect(svc.state().letters['է']?.consecutiveCorrect).toBe(3);
  });

  it('persists to localStorage when browser', () => {
    const svc = TestBed.inject(ProgressService);
    svc.recordLetterOutcome('ե', { correct: false, nextStreak: 0, nextHintLevel: 2 });
    const raw = localStorage.getItem(progressStorageKey('hy'));
    expect(raw).toBeTruthy();
    expect(JSON.parse(raw!).letters['ե'].wrongAnswers).toBeGreaterThanOrEqual(1);
  });

  it('queues one sync for a completed lesson and preserves its progress during practice', () => {
    const progress = TestBed.inject(ProgressService);
    progress.recordLessonCompletion('hy-u1-l1', 40, 4);

    expect(schedulePush).toHaveBeenCalledExactlyOnceWith('hy');
    progress.recordLetterOutcome('ե', { correct: true, nextStreak: 1, nextHintLevel: 2 });

    expect(progress.completedLessons()).toEqual(['hy-u1-l1']);
    expect(progress.xp()).toBe(40);
    expect(loadProgress(progressStorageKey('hy'))).toMatchObject({
      completedLessons: ['hy-u1-l1'],
      xp: 40,
      hearts: 4,
      streakCount: 1,
      letters: { ե: { consecutiveCorrect: 1 } },
    });
  });
});
