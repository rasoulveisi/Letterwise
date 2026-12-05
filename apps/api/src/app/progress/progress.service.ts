import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import {
  readLessonCompletion,
  readProgress,
  readProgressRequest,
  type LessonCompleteResponse,
} from '@letterwise/progress/contracts';
import {
  applyLessonCompletion,
  mergeProgressV2,
  type AppProgressV2,
  type ProgressResponse,
} from '@letterwise/progress/domain';
import { isKnownScriptId, KNOWN_SCRIPT_IDS } from '@letterwise/scripts/domain';
import { SupabaseClientFactory } from '../supabase/supabase-client.factory';
import type { ProgressListResponse, ProgressRow } from './progress.types';

@Injectable()
export class ProgressService {
  constructor(private readonly supabaseFactory: SupabaseClientFactory) {}

  async getOne(accessToken: string, userId: string, scriptId: string): Promise<ProgressResponse> {
    this.assertScriptId(scriptId);
    const row = await this.selectOne(accessToken, userId, scriptId);
    if (!row) {
      return { scriptId, progress: null, updatedAt: null };
    }
    return {
      scriptId,
      progress: this.parseStoredProgress(row.progress),
      updatedAt: row.updated_at,
    };
  }

  async getAll(accessToken: string, userId: string): Promise<ProgressListResponse> {
    const client = this.supabaseFactory.forUserToken(accessToken);
    const { data, error } = await client
      .from('user_script_progress')
      .select('user_id,script_id,progress,updated_at')
      .eq('user_id', userId)
      .in('script_id', [...KNOWN_SCRIPT_IDS]);

    if (error) {
      throw new InternalServerErrorException(error.message);
    }

    return {
      items: ((data as ProgressRow[] | null) ?? [])
        .filter((row) => isKnownScriptId(row.script_id))
        .map((row) => ({
          scriptId: row.script_id,
          progress: this.parseStoredProgress(row.progress),
          updatedAt: row.updated_at,
        })),
    };
  }

  async upsert(
    accessToken: string,
    userId: string,
    scriptId: string,
    body: unknown,
  ): Promise<ProgressResponse> {
    this.assertScriptId(scriptId);
    const incoming = readProgressRequest(body);
    if (!incoming) throw new BadRequestException('Invalid progress payload');

    const existing = await this.selectOne(accessToken, userId, scriptId);
    const remote = existing ? this.parseStoredProgress(existing.progress) : null;
    const merged = mergeProgressV2(remote, incoming as AppProgressV2);
    const client = this.supabaseFactory.forUserToken(accessToken);

    const { data, error } = await client
      .from('user_script_progress')
      .upsert(
        {
          user_id: userId,
          script_id: scriptId,
          progress: merged,
        },
        { onConflict: 'user_id,script_id' },
      )
      .select('user_id,script_id,progress,updated_at')
      .single();

    if (error) {
      throw new InternalServerErrorException(error.message);
    }
    if (!data) {
      throw new InternalServerErrorException('Progress upsert returned no row');
    }

    const row = data as ProgressRow;
    return {
      scriptId: row.script_id,
      progress: this.parseStoredProgress(row.progress),
      updatedAt: row.updated_at,
    };
  }

  async completeLesson(
    accessToken: string,
    userId: string,
    scriptId: string,
    body: unknown,
  ): Promise<LessonCompleteResponse> {
    const completion = readLessonCompletion(body);
    if (!completion) throw new BadRequestException('Invalid lesson complete payload');
    this.assertScriptId(scriptId);

    const existing = await this.selectOne(accessToken, userId, scriptId);
    const progress: AppProgressV2 = existing
      ? this.parseStoredProgress(existing.progress)
      : { version: 2, letters: {} };
    const updatedProgress = applyLessonCompletion(
      progress,
      completion.lessonId,
      completion.xpGained ?? 10,
      completion.hearts ?? progress.hearts ?? 5,
    );
    const { completedLessons, xp, streakCount, hearts } = updatedProgress;
    const client = this.supabaseFactory.forUserToken(accessToken);

    const upsertPayloadWithColumns = {
      user_id: userId,
      script_id: scriptId,
      progress: updatedProgress,
      completed_lessons: completedLessons,
      xp,
      hearts,
      streak_count: streakCount,
    };

    const { error: upsertError } = await client
      .from('user_script_progress')
      .upsert(upsertPayloadWithColumns, { onConflict: 'user_id,script_id' });

    if (upsertError) {
      const fallback = await client.from('user_script_progress').upsert(
        {
          user_id: userId,
          script_id: scriptId,
          progress: updatedProgress,
        },
        { onConflict: 'user_id,script_id' },
      );

      if (fallback.error) {
        throw new InternalServerErrorException(fallback.error.message);
      }
    }

    return {
      completedLessons,
      xp,
      streakCount,
      hearts,
    };
  }

  private async selectOne(
    accessToken: string,
    userId: string,
    scriptId: string,
  ): Promise<ProgressRow | null> {
    const client = this.supabaseFactory.forUserToken(accessToken);
    const { data, error } = await client
      .from('user_script_progress')
      .select('user_id,script_id,progress,updated_at')
      .eq('user_id', userId)
      .eq('script_id', scriptId)
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException(error.message);
    }

    return (data as ProgressRow | null) ?? null;
  }

  private assertScriptId(scriptId: string): void {
    if (!isKnownScriptId(scriptId)) {
      throw new NotFoundException('Unknown script');
    }
  }

  private parseStoredProgress(progress: unknown): AppProgressV2 {
    const snapshot = readProgress(progress);
    if (!snapshot) {
      throw new InternalServerErrorException('Stored progress is malformed');
    }
    return snapshot as AppProgressV2;
  }
}
