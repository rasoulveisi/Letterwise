import { TestBed } from '@angular/core/testing';
import { describe, expect, it, beforeEach } from 'vitest';
import { MinimalPairPick } from './minimal-pair-pick';

describe('MinimalPairPick', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MinimalPairPick],
    }).compileComponents();
  });

  it('emits chosen letter when clicking the matching glyph', () => {
    const fixture = TestBed.createComponent(MinimalPairPick);
    fixture.componentRef.setInput('glyphs', ['է', 'ե'] as const);
    fixture.componentRef.setInput('targetLetter', 'է');
    fixture.componentRef.setInput('latinFull', 'ē (eh)');
    fixture.componentRef.setInput('hintLevel', 2);
    let out = '';
    fixture.componentInstance.chosen.subscribe((c) => (out = c));
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const answer = [...page.querySelectorAll('button')].find(
      (button) => button.textContent.trim() === 'է',
    );
    expect(answer).toBeTruthy();
    answer?.click();
    expect(out).toBe('է');
  });
});
