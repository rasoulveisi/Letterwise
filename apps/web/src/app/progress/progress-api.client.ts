import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { AppProgressV2, ProgressResponse } from '@letterwise/progress/domain';
import { environment } from '../../environments/environment';
import { AuthService } from '../core/auth/auth.service';

@Injectable({ providedIn: 'root' })
export class ProgressApiClient {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly baseUrl = environment.apiBaseUrl;

  getProgress(scriptId: string): Promise<ProgressResponse> {
    return this.withAuthRetry(() =>
      firstValueFrom(this.http.get<ProgressResponse>(`${this.baseUrl}/progress/${scriptId}`)),
    );
  }

  putProgress(scriptId: string, progress: AppProgressV2): Promise<ProgressResponse> {
    return this.withAuthRetry(() =>
      firstValueFrom(
        this.http.put<ProgressResponse>(`${this.baseUrl}/progress/${scriptId}`, { progress }),
      ),
    );
  }

  private async withAuthRetry<T>(request: () => Promise<T>): Promise<T> {
    try {
      return await request();
    } catch (error) {
      if (
        !(error instanceof HttpErrorResponse) ||
        error.status !== 401 ||
        !(await this.auth.refreshSession())
      ) {
        throw error;
      }
      try {
        return await request();
      } catch (retryError) {
        if (retryError instanceof HttpErrorResponse && retryError.status === 401) {
          await this.auth.signOut();
        }
        throw retryError;
      }
    }
  }
}
