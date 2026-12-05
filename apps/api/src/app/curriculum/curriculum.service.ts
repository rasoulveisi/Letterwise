import { Injectable, NotFoundException } from '@nestjs/common';
import {
  ARMENIAN_CURRICULUM,
  isKnownScriptId,
  type CurriculumExercise,
  type CurriculumLesson,
  type CurriculumResponse,
} from '@letterwise/scripts/domain';
import { SupabaseClientFactory } from '../supabase/supabase-client.factory';

interface CurriculumLessonRow {
  id: string;
  unit_id: string;
  title: string;
  order_index: number;
  exercises_json: CurriculumExercise[] | null;
}

@Injectable()
export class CurriculumService {
  constructor(private readonly supabaseFactory: SupabaseClientFactory) {}

  async getCurriculum(scriptId: string): Promise<CurriculumResponse> {
    if (!isKnownScriptId(scriptId)) throw new NotFoundException(`Unknown script: ${scriptId}`);
    if (scriptId !== 'hy') return { units: [] };

    try {
      const client = this.supabaseFactory.forAnonymous();
      const { data: units, error: unitsError } = await client
        .from('curriculum_units')
        .select('id, title, description, order_index')
        .eq('script_id', scriptId)
        .order('order_index', { ascending: true });

      if (unitsError || !units?.length) return { units: ARMENIAN_CURRICULUM };

      const { data: lessonRows, error: lessonsError } = await client
        .from('curriculum_lessons')
        .select('id, unit_id, title, order_index, exercises_json')
        .in(
          'unit_id',
          units.map((unit) => unit.id),
        )
        .order('order_index', { ascending: true })
        .returns<CurriculumLessonRow[]>();

      if (lessonsError || !lessonRows?.length) return { units: ARMENIAN_CURRICULUM };

      const lessons: CurriculumLesson[] = lessonRows.map((row) => ({
        id: row.id,
        unitId: row.unit_id,
        title: row.title,
        orderIndex: row.order_index,
        exercises: Array.isArray(row.exercises_json) ? row.exercises_json : [],
      }));

      return {
        units: units.map((unit) => ({
          id: unit.id,
          scriptId,
          title: unit.title,
          description: unit.description ?? '',
          orderIndex: unit.order_index,
          lessons: lessons.filter((lesson) => lesson.unitId === unit.id),
        })),
      };
    } catch {
      return { units: ARMENIAN_CURRICULUM };
    }
  }
}
