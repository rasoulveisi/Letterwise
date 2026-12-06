import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ARMENIAN_CURRICULUM } from '@letterwise/scripts/domain';
import { afterEach, expect, it, vi } from 'vitest';
import { ProgressService } from '../../progress/progress.service';
import { LessonRunner } from './lesson-runner';

afterEach(() => vi.restoreAllMocks());

it('shuffles lesson choices once per exercise and checks the selected answer by value', () => {
  TestBed.configureTestingModule({
    imports: [LessonRunner],
    providers: [provideRouter([]), { provide: ProgressService, useValue: {} }],
  });

  const fixture = TestBed.createComponent(LessonRunner);
  fixture.componentRef.setInput('lesson', ARMENIAN_CURRICULUM[0].lessons[0]);
  fixture.componentRef.setInput('scriptId', 'hy');
  const random = vi.spyOn(Math, 'random').mockReturnValue(0);
  const page: HTMLElement = fixture.nativeElement;
  const buttons = () => [...page.querySelectorAll('button')];
  const choices = () =>
    buttons()
      .map((button) => button.textContent.trim())
      .filter((label) => /^[ա-ֆ]$/.test(label));
  const click = (label: string) => {
    const button = buttons().find((button) => button.textContent.trim() === label);
    expect(button).toBeDefined();
    button?.click();
    fixture.detectChanges();
  };

  fixture.detectChanges();
  expect(choices()).toEqual(['ե', 'ի', 'տ', 'ա']);

  random.mockReturnValue(0.99);
  click('ա');
  expect(choices()).toEqual(['ե', 'ի', 'տ', 'ա']);
  click('Check');
  expect(page.textContent).toContain('Excellent!');

  click('Continue');
  expect(choices()).toEqual(['ե', 'ա', 'ի', 'ն']);
});
