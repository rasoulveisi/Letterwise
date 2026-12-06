import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { CurriculumResponse } from '@letterwise/scripts/domain';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class CurriculumApiClient {
  private readonly http = inject(HttpClient);

  getCurriculum(scriptId: string): Promise<CurriculumResponse> {
    return firstValueFrom(
      this.http.get<CurriculumResponse>(`${environment.apiBaseUrl}/curriculum/${scriptId}`),
    );
  }
}
