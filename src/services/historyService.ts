import { localDb } from '@/lib/storage';
import { saveRoutineWithDetails } from '@/services/routineService';
import { convertWeight } from '@/services/workoutService';
import type {
  Exercise,
  Routine,
  Workout,
  WorkoutExercise,
  WorkoutSet,
} from '@/types/database';

export interface WorkoutExerciseWithDetails extends WorkoutExercise {
  exercise: Exercise | null;
  sets: WorkoutSet[];
}

export interface WorkoutWithDetails extends Workout {
  exercises: WorkoutExerciseWithDetails[];
}

export interface UpdateWorkoutSetInput {
  id: string;
  weight: number;
  reps: number;
  rpe: number | null;
}

export interface UpdateWorkoutInput {
  name: string;
  notes: string | null;
  sets: UpdateWorkoutSetInput[];
}

export async function listWorkouts(userId: string): Promise<Workout[]> {
  const workouts = await localDb.getWorkouts(userId);
  return [...workouts].sort(
    (a, b) =>
      new Date(b.started_at).getTime() - new Date(a.started_at).getTime(),
  );
}

export async function getWorkoutWithDetails(
  workoutId: string,
): Promise<WorkoutWithDetails | null> {
  const workout = await localDb.getWorkoutById(workoutId);
  if (!workout) return null;

  const [allExercises, workoutExercises] = await Promise.all([
    localDb.getExercises({ includeDeleted: true }),
    localDb.getWorkoutExercises(workoutId),
  ]);

  const exerciseMap = new Map(allExercises.map((e) => [e.id, e]));
  const sortedExercises = [...workoutExercises].sort(
    (a, b) => a.sort_order - b.sort_order,
  );

  const hydrated: WorkoutExerciseWithDetails[] = await Promise.all(
    sortedExercises.map(async (we) => {
      const sets = await localDb.getWorkoutSets(we.id);
      return {
        ...we,
        exercise: exerciseMap.get(we.exercise_id) ?? null,
        sets: [...sets].sort((a, b) => a.set_number - b.set_number),
      };
    }),
  );

  return {
    ...workout,
    exercises: hydrated,
  };
}

export async function updateWorkoutDetails(
  workoutId: string,
  input: UpdateWorkoutInput,
): Promise<WorkoutWithDetails | null> {
  const detail = await getWorkoutWithDetails(workoutId);
  if (!detail) return null;

  const now = new Date().toISOString();
  const patchMap = new Map(input.sets.map((s) => [s.id, s]));

  let totalVolumeKg = 0;
  let totalSets = 0;

  for (const ex of detail.exercises) {
    for (const s of ex.sets) {
      const patch = patchMap.get(s.id);
      const nextWeight = patch ? patch.weight : s.weight;
      const nextReps = patch ? patch.reps : s.reps;
      const nextRpe = patch ? patch.rpe : s.rpe;

      if (patch) {
        const updatedSet: WorkoutSet = {
          ...s,
          weight: nextWeight,
          reps: nextReps,
          rpe: nextRpe,
          updated_at: now,
          sync_status: 'pending',
        };
        await localDb.upsertWorkoutSet(updatedSet);
      }

      if (s.is_completed) {
        totalSets += 1;
        if (nextWeight > 0 && nextReps > 0) {
          totalVolumeKg +=
            convertWeight(nextWeight, ex.weight_unit, 'kg') * nextReps;
        }
      }
    }
  }

  const updatedWorkout: Workout = {
    id: detail.id,
    user_id: detail.user_id,
    routine_id: detail.routine_id,
    name: input.name.trim() || detail.name,
    notes: input.notes?.trim() || null,
    started_at: detail.started_at,
    finished_at: detail.finished_at,
    duration_seconds: detail.duration_seconds,
    total_volume_kg: Math.round(totalVolumeKg * 10) / 10,
    total_sets: totalSets,
    created_at: detail.created_at,
    updated_at: now,
    deleted_at: detail.deleted_at,
    sync_status: 'pending',
  };

  await localDb.upsertWorkout(updatedWorkout);
  return getWorkoutWithDetails(workoutId);
}

export async function deleteWorkout(workoutId: string): Promise<void> {
  const now = new Date().toISOString();
  const workoutExercises = await localDb.getWorkoutExercises(workoutId);

  for (const we of workoutExercises) {
    const sets = await localDb.getWorkoutSets(we.id);
    for (const s of sets) {
      await localDb.softDeleteWorkoutSet(s.id, now);
    }
    await localDb.softDeleteWorkoutExercise(we.id, now);
  }

  await localDb.softDeleteWorkout(workoutId, now);
}

export async function saveWorkoutAsRoutine(
  userId: string,
  workoutId: string,
): Promise<Routine | null> {
  const detail = await getWorkoutWithDetails(workoutId);
  if (!detail) return null;

  return saveRoutineWithDetails(userId, {
    folder_id: null,
    name: detail.name,
    notes: detail.notes,
    exercises: detail.exercises.map((ex) => ({
      exercise_id: ex.exercise_id,
      rest_seconds: ex.rest_seconds,
      notes: ex.notes,
      sets: ex.sets.map((s) => ({
        set_type: s.set_type,
        target_weight: s.weight > 0 ? s.weight : null,
        target_reps: s.reps > 0 ? s.reps : null,
        target_reps_max: null,
        target_rpe: s.rpe,
      })),
    })),
  });
}
