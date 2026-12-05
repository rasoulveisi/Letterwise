import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { provideRouter, Router } from '@angular/router';
import { routes } from './app.routes';
import { describe, expect, it, beforeEach } from 'vitest';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes)],
    }).compileComponents();
  });

  async function openHome(): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/');
    await fixture.whenStable();
    return fixture.nativeElement;
  }

  it('shows the Letterwise home page', async () => {
    expect((await openHome()).textContent).toContain('Letterwise');
  });

  it('offers all three scripts', async () => {
    const home = await openHome();
    for (const script of ['Armenian', 'Russian', 'Chinese']) {
      expect(
        [...home.querySelectorAll('a')].some((link) => link.textContent.includes(script)),
      ).toBe(true);
    }
  });
});
