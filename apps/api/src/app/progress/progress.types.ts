import type { ProgressResponse } from '@letterwise/progress/domain';

export interface ProgressRow {
  readonly user_id: string;
  readonly script_id: string;
  readonly progress: unknown;
  readonly updated_at: string;
}

export interface ProgressListResponse {
  readonly items: readonly ProgressResponse[];
}
