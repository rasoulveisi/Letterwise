import { signal } from '@angular/core';
import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { HY_SCRIPT } from '../../learning/scripts/hy.script';
import { ProgressService } from '../../progress/progress.service';
import { ScriptContextService } from '../script-shell/script-context.service';
import { Session } from './session';

describe('Session', () => {
  beforeEach(async () => {
    const ctx = {
      scriptId: signal<string | undefined>('hy'),
      definition: signal(HY_SCRIPT),
    } as unknown as ScriptContextService;
    await TestBed.configureTestingModule({
      imports: [Session],
      providers: [
        provideRouter([]),
        { provide: PLATFORM_ID, useValue: 'browser' },
        { provide: ScriptContextService, useValue: ctx },
        ProgressService,
      ],
    }).compileComponents();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    localStorage.clear();
  });

  it('shows completion after answering all eight practice questions', async () => {
    const fixture = TestBed.createComponent(Session);
    fixture.detectChanges();
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;

    for (let question = 0; question < 8; question++) {
      const answer = page.querySelector('button');
      expect(answer).toBeTruthy();
      answer?.click();
      await fixture.whenStable();
    }

    expect(page.textContent).toContain('Session complete');
  });
});
