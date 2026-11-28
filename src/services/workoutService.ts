import { localDb } from '@/lib/storage';
import { getRoutineWithDetails } from '@/services/routineService';
import { generateUuid } from '@/utils/uuid';
import type {
  ActiveWorkoutDraft,
  ActiveWorkoutDraftExercise,
  ActiveWorkoutDraftSet,
  PreviousSetPerformance,
  WeightUnit,
  Workout,
  WorkoutExercise,
  WorkoutSet,
} from '@/types/database';

const KG_TO_LBS = 2.20462262185;

/**
 * Convert weight between kg and lbs, rounded to 1 decimal place.
 */
export function convertWeight(
  weight: number,
  from: WeightUnit,
  to: WeightUnit,
): number {
  if (!Number.isFinite(weight)) return 0;
  if (from === to) return Math.round(weight * 10) / 10;
  const converted = from === 'kg' ? weight * KG_TO_LBS : weight / KG_TO_LBS;
  return Math.round(converted * 10) / 10;
}

export function formatWeightValue(weight: number): string {
  const rounded = Math.round(weight * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

/**
 * Format a previous set performance string in the exercise's active unit.
 */
export function formatPreviousSet(
  prev: PreviousSetPerformance | undefined,
  targetUnit: WeightUnit,
): string {
  if (!prev) return '—';
  const weight = convertWeight(prev.weight, prev.weight_unit, targetUnit);
  return `${formatWeightValue(weight)} × ${prev.reps}`;
}

export interface DraftMetrics {
  totalSets: number;
  totalVolumeKg: number;
}

/**
 * Calculate completed set count and total volume in kg from an active draft.
 */
export function calculateDraftMetrics(
  exercises: ActiveWorkoutDraftExercise[],
): DraftMetrics {
  let totalSets = 0;
  let totalVolumeKg = 0;

  for (const ex of exercises) {
    for (const set of ex.sets) {
      if (!set.is_completed) continue;
      totalSets += 1;
      const w = parseFloat(set.weight);
      const r = parseInt(set.reps, 10);
      if (Number.isFinite(w) && w > 0 && Number.isFinite(r) && r > 0) {
        const weightKg = convertWeight(w, ex.weight_unit, 'kg');
        totalVolumeKg += weightKg * r;
      }
    }
  }

  return {
    totalSets,
    totalVolumeKg: Math.round(totalVolumeKg * 10) / 10,
  };
}

/**
 * Format elapsed seconds as mm:ss or hh:mm:ss.
 */
export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  if (hours > 0) {
    return `${hours}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

/**
 * Load previous set performance map for a list of exercise IDs.
 * Returns { [exerciseId]: { [setNumber]: PreviousSetPerformance } }.
 */
export async function getPreviousPerformancesMap(
  userId: string,
  exerciseIds: string[],
): Promise<Record<string, Record<number, PreviousSetPerformance>>> {
  const uniqueIds = Array.from(new Set(exerciseIds));
  const entries = await Promise.all(
    uniqueIds.map(async (exerciseId) => {
      const list = await localDb.getPreviousExercisePerformance(
        userId,
        exerciseId,
      );
      const bySetNumber: Record<number, PreviousSetPerformance> = {};
      for (const item of list) {
        bySetNumber[item.set_number] = item;
      }
      return [exerciseId, bySetNumber] as const;
    }),
  );

  return Object.fromEntries(entries);
}

/**
 * Build an ActiveWorkoutDraft pre-populated from a saved Routine.
 */
export async function buildDraftFromRoutine(
  userId: string,
  routineId: string,
  defaultUnit: WeightUnit,
  defaultRestSeconds: number,
): Promise<ActiveWorkoutDraft | null> {
  const routine = await getRoutineWithDetails(routineId);
  if (!routine) return null;

  const nowIso = new Date().toISOString();

  const exercises: ActiveWorkoutDraftExercise[] = routine.exercises.map(
    (re, idx) => {
      const unit = re.exercise?.preferred_weight_unit ?? defaultUnit;
      const sets: ActiveWorkoutDraftSet[] =
        re.sets.length > 0
          ? re.sets.map((rs, setIdx) => ({
              id: generateUuid(),
              set_number: setIdx + 1,
              set_type: rs.set_type,
              weight:
                rs.target_weight !== null ? String(rs.target_weight) : '',
              reps: rs.target_reps !== null ? String(rs.target_reps) : '',
              rpe: rs.target_rpe !== null ? String(rs.target_rpe) : '',
              rest_seconds:
                rs.rest_seconds !== null && rs.rest_seconds !== undefined
                  ? String(rs.rest_seconds)
                  : '',
              is_completed: false,
              completed_at: null,
            }))
          : [
              {
                id: generateUuid(),
                set_number: 1,
                set_type: 'normal',
                weight: '',
                reps: '',
                rpe: '',
                is_completed: false,
                completed_at: null,
              },
            ];

      return {
        id: generateUuid(),
        exercise_id: re.exercise_id,
        exercise_name: re.exercise?.name ?? 'Unknown Exercise',
        primary_muscle: re.exercise?.primary_muscle ?? 'other',
        equipment: re.exercise?.equipment ?? 'other',
        sort_order: idx,
        weight_unit: unit,
        rest_seconds: re.rest_seconds ?? defaultRestSeconds,
        notes: re.notes,
        sets,
      };
    },
  );

  return {
    id: generateUuid(),
    routine_id: routine.id,
    name: routine.name,
    notes: routine.notes ?? '',
    started_at: nowIso,
    exercises,
    rest_timer_end_at: null,
    rest_timer_total_seconds: null,
    scheduled_notification_id: null,
    updated_at: nowIso,
  };
}

/**
 * Commit an ActiveWorkoutDraft into persistent Local DB tables
 * (`workouts`, `workout_exercises`, `workout_sets`) and clear the draft.
 */
export async function commitActiveWorkout(
  userId: string,
  draft: ActiveWorkoutDraft,
): Promise<Workout> {
  const finishedAt = new Date().toISOString();
  const startedMs = new Date(draft.started_at).getTime();
  const finishedMs = new Date(finishedAt).getTime();
  const durationSeconds = Math.max(
    0,
    Math.floor((finishedMs - startedMs) / 1000),
  );

  const metrics = calculateDraftMetrics(draft.exercises);

  const workout: Workout = {
    id: draft.id,
    user_id: userId,
    routine_id: draft.routine_id,
    name: draft.name.trim() || 'Workout',
    notes: draft.notes.trim() || null,
    started_at: draft.started_at,
    finished_at: finishedAt,
    duration_seconds: durationSeconds,
    total_volume_kg: metrics.totalVolumeKg,
    total_sets: metrics.totalSets,
    created_at: finishedAt,
    updated_at: finishedAt,
    deleted_at: null,
    sync_status: 'pending',
  };

  await localDb.upsertWorkout(workout);

  let savedExerciseOrder = 0;
  for (const ex of draft.exercises) {
    const completedSets = ex.sets.filter((s) => s.is_completed);
    if (completedSets.length === 0) continue;

    const workoutExerciseId = generateUuid();
    const workoutExercise: WorkoutExercise = {
      id: workoutExerciseId,
      user_id: userId,
      workout_id: workout.id,
      exercise_id: ex.exercise_id,
      sort_order: savedExerciseOrder++,
      weight_unit: ex.weight_unit,
      rest_seconds: ex.rest_seconds,
      notes: ex.notes?.trim() || null,
      created_at: finishedAt,
      updated_at: finishedAt,
      deleted_at: null,
      sync_status: 'pending',
    };

    await localDb.upsertWorkoutExercise(workoutExercise);

    for (let i = 0; i < completedSets.length; i += 1) {
      const s = completedSets[i];
      const parsedWeight = parseFloat(s.weight);
      const parsedReps = parseInt(s.reps, 10);
      const parsedRpe = parseFloat(s.rpe);
      const parsedSetRest = s.rest_seconds ? parseInt(s.rest_seconds, 10) : NaN;

      const workoutSet: WorkoutSet = {
        id: s.id || generateUuid(),
        user_id: userId,
        workout_exercise_id: workoutExerciseId,
        set_number: i + 1,
        set_type: s.set_type,
        weight: Number.isFinite(parsedWeight) && parsedWeight >= 0 ? parsedWeight : 0,
        reps: Number.isFinite(parsedReps) && parsedReps >= 0 ? parsedReps : 0,
        rpe:
          Number.isFinite(parsedRpe) && parsedRpe >= 1 && parsedRpe <= 10
            ? parsedRpe
            : null,
        rest_seconds:
          s.set_type === 'warmup' &&
          Number.isFinite(parsedSetRest) &&
          parsedSetRest > 0
            ? parsedSetRest
            : null,
        is_completed: true,
        completed_at: s.completed_at ?? finishedAt,
        created_at: finishedAt,
        updated_at: finishedAt,
        deleted_at: null,
        sync_status: 'pending',
      };

      await localDb.upsertWorkoutSet(workoutSet);
    }
  }

  await localDb.clearActiveWorkoutDraft();
  return workout;
}
