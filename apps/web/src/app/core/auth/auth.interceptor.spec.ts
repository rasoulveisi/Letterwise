import { HttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { expect, it } from 'vitest';
import { environment } from '../../../environments/environment';
import { appConfig } from '../../app.config';
import { AuthService } from './auth.service';

const progressUrl = `${environment.apiBaseUrl}/progress/hy`;
const token = 'test-token';

it.each([
  { name: 'signed-in API request', url: progressUrl, token, header: `Bearer ${token}` },
  { name: 'guest API request', url: progressUrl, token: null, header: null },
  { name: 'external request', url: 'https://example.invalid/data', token, header: null },
  { name: 'neighboring path', url: `${environment.apiBaseUrl}-other/data`, token, header: null },
])('sets the expected authorization header for a $name', async ({ url, token, header }) => {
  TestBed.configureTestingModule({
    providers: [
      ...appConfig.providers,
      provideHttpClientTesting(),
      { provide: AuthService, useValue: { accessToken: () => token } },
    ],
  });

  const response = firstValueFrom(TestBed.inject(HttpClient).get(url));
  const http = TestBed.inject(HttpTestingController);
  const request = http.expectOne(url);
  expect(request.request.headers.get('Authorization')).toBe(header);

  request.flush(null);
  await response;
  http.verify();
});
