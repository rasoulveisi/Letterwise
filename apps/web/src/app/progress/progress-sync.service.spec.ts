import { signal } from '@angular/core';
import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import type { AppProgressV2, ProgressResponse } from '@letterwise/progress/domain';
import { AuthService } from '../core/auth/auth.service';
import { ProgressApiClient } from './progress-api.client';
import { ProgressRepository } from './progress.repository';
import { ProgressSyncService } from './progress-sync.service';

describe('ProgressSyncService', () => {
  const localProgress: AppProgressV2 = {
    version: 2,
    completedLessons: [],
    xp: 0,
    hearts: 5,
    streakCount: 0,
    letters: {
      ա: { hintLevel: 0, consecutiveCorrect: 1, wrongAnswers: 0, updatedAtMs: 10 },
    },
  };

  afterEach(() => {
    TestBed.resetTestingModule();
    localStorage.clear();
    vi.useRealTimers();
  });

  function setupService({
    signedIn,
    api,
    repository,
  }: {
    signedIn: boolean;
    api: Partial<ProgressApiClient>;
    repository?: Partial<ProgressRepository>;
  }) {
    TestBed.configureTestingModule({
      providers: [
        { provide: PLATFORM_ID, useValue: 'browser' },
        { provide: AuthService, useValue: { signedIn: signal(signedIn) } },
        { provide: ProgressApiClient, useValue: api },
        ...(repository ? [{ provide: ProgressRepository, useValue: repository }] : []),
        ProgressSyncService,
      ],
    });

    return TestBed.inject(ProgressSyncService);
  }

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('does not trigger sync for guest users', async () => {
    const getProgress = vi.fn();
    const putProgress = vi.fn();
    const loadForSync = vi.fn();
    const save = vi.fn();

    const svc = setupService({
      signedIn: false,
      api: { getProgress, putProgress },
      repository: {
        knownLocalScriptIds: vi.fn(() => []),
        loadForSync,
        save,
      } as unknown as Partial<ProgressRepository>,
    });

    svc.connectScript(signal('hy'));
    svc.schedulePush('hy');

    expect(getProgress).not.toHaveBeenCalled();
    expect(putProgress).not.toHaveBeenCalled();
    expect(loadForSync).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
    expect(svc.status()).toBe('local');
  });

  it('syncs active script for signed-in users', async () => {
    const api = {
      getProgress: vi.fn().mockResolvedValue({
        scriptId: 'hy',
        progress: localProgress,
        updatedAt: new Date().toISOString(),
      }),
      putProgress: vi.fn().mockResolvedValue({
        scriptId: 'hy',
        progress: localProgress,
        updatedAt: new Date().toISOString(),
      }),
    };
    const loadForSync = vi.fn().mockReturnValue(localProgress);
    const save = vi.fn();

    const svc = setupService({
      signedIn: true,
      api,
      repository: {
        knownLocalScriptIds: vi.fn(() => []),
        loadForSync,
        save,
      } as unknown as Partial<ProgressRepository>,
    });

    svc.connectScript(signal('hy'));
    TestBed.tick();
    await vi.waitFor(() => expect(svc.status()).toBe('saved'));

    expect(api.getProgress).toHaveBeenCalledWith('hy');
    expect(loadForSync).toHaveBeenCalledWith('hy');
    expect(save).toHaveBeenCalledExactlyOnceWith('hy', localProgress);
    expect(api.putProgress).not.toHaveBeenCalled();
    expect(svc.status()).toBe('saved');
  });

  it('uploads device progress when the signed-in account has no saved snapshot', async () => {
    const completedOnDevice = {
      ...localProgress,
      completedLessons: ['hy-u1-l1'],
      xp: 40,
      hearts: 4,
      streakCount: 1,
    };
    const saved = { scriptId: 'hy', progress: completedOnDevice, updatedAt: 'saved-date' };
    const api = {
      getProgress: vi.fn().mockResolvedValue({ scriptId: 'hy', progress: null, updatedAt: null }),
      putProgress: vi.fn().mockResolvedValue(saved),
    };
    const svc = setupService({
      signedIn: true,
      api,
      repository: {
        knownLocalScriptIds: () => [],
        loadForSync: () => completedOnDevice,
        load: () => completedOnDevice,
        save: vi.fn(),
      },
    });

    svc.connectScript(signal('hy'));
    TestBed.tick();

    await vi.waitFor(() => expect(svc.status()).toBe('saved'), { timeout: 2_000 });
    expect(api.putProgress).toHaveBeenCalledExactlyOnceWith('hy', completedOnDevice);
  });

  it('keeps a new answer while an older upload is in flight', async () => {
    let finishFirstUpload!: (response: ProgressResponse) => void;
    const firstUpload = new Promise<ProgressResponse>((resolve) => {
      finishFirstUpload = resolve;
    });
    const latestProgress: AppProgressV2 = {
      ...localProgress,
      letters: {
        ...localProgress.letters,
        բ: { hintLevel: 0, consecutiveCorrect: 1, wrongAnswers: 0, updatedAtMs: 20 },
      },
    };
    const api = {
      getProgress: vi.fn().mockResolvedValue({
        scriptId: 'hy',
        progress: null,
        updatedAt: null,
      }),
      putProgress: vi.fn().mockReturnValueOnce(firstUpload).mockResolvedValue({
        scriptId: 'hy',
        progress: latestProgress,
        updatedAt: 'saved-date',
      }),
    };
    const sync = setupService({ signedIn: true, api });
    const repository = TestBed.inject(ProgressRepository);
    repository.save('hy', localProgress);

    sync.connectScript(signal('hy'));
    TestBed.tick();
    await vi.waitFor(
      () => expect(api.putProgress).toHaveBeenCalledExactlyOnceWith('hy', localProgress),
      { timeout: 2_000 },
    );
    vi.useFakeTimers();

    repository.save('hy', latestProgress);
    sync.schedulePush('hy');
    await vi.advanceTimersByTimeAsync(1_000);
    const uploadCountWhileWaiting = api.putProgress.mock.calls.length;

    finishFirstUpload({ scriptId: 'hy', progress: localProgress, updatedAt: 'saved-date' });
    await vi.advanceTimersByTimeAsync(0);

    expect(repository.load('hy')).toMatchObject(latestProgress);
    expect(uploadCountWhileWaiting).toBe(1);
    expect(sync.status()).toBe('pending');

    await vi.advanceTimersByTimeAsync(1_000);
    expect(api.putProgress).toHaveBeenCalledTimes(2);
    expect(api.putProgress).toHaveBeenLastCalledWith(
      'hy',
      expect.objectContaining({ letters: latestProgress.letters }),
    );
    expect(sync.status()).toBe('saved');
  });
});
