import { Platform, Share } from 'react-native';

import { localDb } from '@/lib/storage';
import { convertWeight } from '@/services/workoutService';
import { useSettingsStore } from '@/stores/useSettingsStore';
import type {
  Exercise,
  Routine,
  RoutineExercise,
  RoutineFolder,
  RoutineSet,
  SetType,
  Workout,
  WorkoutExercise,
  WorkoutSet,
} from '@/types/database';
import { generateUuid } from '@/utils/uuid';

export interface LiftOSBackup {
  app: 'LiftOS';
  version: 1;
  exportedAt: string;
  data: {
    exercises: Exercise[];
    routine_folders: RoutineFolder[];
    routines: Routine[];
    routine_exercises: RoutineExercise[];
    routine_sets: RoutineSet[];
    workouts: Workout[];
    workout_exercises: WorkoutExercise[];
    workout_sets: WorkoutSet[];
  };
}

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Parse RFC-4180 style CSV text into rows of string cells.
 */
function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  const normalized = csvText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  for (let i = 0; i < normalized.length; i += 1) {
    const ch = normalized[i];
    const next = normalized[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      if (row.some((c) => c.trim().length > 0)) {
        rows.push(row);
      }
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  row.push(cell);
  if (row.some((c) => c.trim().length > 0)) {
    rows.push(row);
  }

  return rows;
}

export async function exportAllDataAsJson(userId: string): Promise<string> {
  const [allExercises, folders, routines, workouts] = await Promise.all([
    localDb.getExercises(),
    localDb.getRoutineFolders(userId),
    localDb.getRoutines(userId),
    localDb.getWorkouts(userId),
  ]);

  const customExercises = allExercises.filter(
    (e) => e.is_custom && e.user_id === userId,
  );

  const routineExercises: RoutineExercise[] = [];
  const routineSets: RoutineSet[] = [];
  for (const r of routines) {
    const res = await localDb.getRoutineExercises(r.id);
    routineExercises.push(...res);
    for (const re of res) {
      const sets = await localDb.getRoutineSets(re.id);
      routineSets.push(...sets);
    }
  }

  const workoutExercises: WorkoutExercise[] = [];
  const workoutSets: WorkoutSet[] = [];
  for (const w of workouts) {
    const wes = await localDb.getWorkoutExercises(w.id);
    workoutExercises.push(...wes);
    for (const we of wes) {
      const sets = await localDb.getWorkoutSets(we.id);
      workoutSets.push(...sets);
    }
  }

  const backup: LiftOSBackup = {
    app: 'LiftOS',
    version: 1,
    exportedAt: new Date().toISOString(),
    data: {
      exercises: customExercises,
      routine_folders: folders,
      routines,
      routine_exercises: routineExercises,
      routine_sets: routineSets,
      workouts,
      workout_exercises: workoutExercises,
      workout_sets: workoutSets,
    },
  };

  return JSON.stringify(backup, null, 2);
}

export async function exportWorkoutsAsCsv(userId: string): Promise<string> {
  const [allExercises, workouts] = await Promise.all([
    localDb.getExercises({ includeDeleted: true }),
    localDb.getWorkouts(userId),
  ]);
  const exerciseMap = new Map(allExercises.map((e) => [e.id, e]));

  const headers = [
    'title',
    'start_time',
    'end_time',
    'description',
    'exercise_title',
    'superset_id',
    'exercise_notes',
    'set_index',
    'set_type',
    'weight_kg',
    'reps',
    'distance_km',
    'duration_seconds',
    'rpe',
  ];

  const lines: string[] = [headers.join(',')];
  const sortedWorkouts = [...workouts].sort(
    (a, b) =>
      new Date(b.started_at).getTime() - new Date(a.started_at).getTime(),
  );

  for (const w of sortedWorkouts) {
    const wes = (await localDb.getWorkoutExercises(w.id)).sort(
      (a, b) => a.sort_order - b.sort_order,
    );
    for (const we of wes) {
      const exName = exerciseMap.get(we.exercise_id)?.name ?? 'Exercise';
      const sets = (await localDb.getWorkoutSets(we.id)).sort(
        (a, b) => a.set_number - b.set_number,
      );
      for (let idx = 0; idx < sets.length; idx += 1) {
        const s = sets[idx];
        const weightKg = convertWeight(s.weight, we.weight_unit, 'kg');
        lines.push(
          [
            escapeCsvCell(w.name),
            escapeCsvCell(w.started_at),
            escapeCsvCell(w.finished_at),
            escapeCsvCell(w.notes),
            escapeCsvCell(exName),
            '',
            escapeCsvCell(we.notes),
            idx,
            escapeCsvCell(s.set_type),
            weightKg,
            s.reps,
            '',
            '',
            escapeCsvCell(s.rpe),
          ].join(','),
        );
      }
    }
  }

  return lines.join('\n');
}

export async function shareOrDownloadExport(
  filename: string,
  content: string,
  mimeType: string,
): Promise<void> {
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return;
  }

  await Share.share({
    title: filename,
    message: content,
  });
}

export async function importFromJson(
  userId: string,
  rawJson: string,
): Promise<{
  importedExercises: number;
  importedRoutines: number;
  importedWorkouts: number;
}> {
  const parsed = JSON.parse(rawJson) as Partial<LiftOSBackup>;
  if (!parsed?.data || parsed.app !== 'LiftOS') {
    throw new Error('Invalid LiftOS JSON backup format.');
  }

  const d = parsed.data;

  for (const ex of d.exercises ?? []) {
    await localDb.upsertExercise({
      ...ex,
      user_id: userId,
      sync_status: 'pending',
    });
  }
  for (const folder of d.routine_folders ?? []) {
    await localDb.upsertRoutineFolder({
      ...folder,
      user_id: userId,
      sync_status: 'pending',
    });
  }
  for (const r of d.routines ?? []) {
    await localDb.upsertRoutine({
      ...r,
      user_id: userId,
      sync_status: 'pending',
    });
  }
  for (const re of d.routine_exercises ?? []) {
    await localDb.upsertRoutineExercise({
      ...re,
      user_id: userId,
      sync_status: 'pending',
    });
  }
  for (const rs of d.routine_sets ?? []) {
    await localDb.upsertRoutineSet({
      ...rs,
      user_id: userId,
      sync_status: 'pending',
    });
  }
  for (const w of d.workouts ?? []) {
    await localDb.upsertWorkout({
      ...w,
      user_id: userId,
      sync_status: 'pending',
    });
  }
  for (const we of d.workout_exercises ?? []) {
    await localDb.upsertWorkoutExercise({
      ...we,
      user_id: userId,
      sync_status: 'pending',
    });
  }
  for (const ws of d.workout_sets ?? []) {
    await localDb.upsertWorkoutSet({
      ...ws,
      user_id: userId,
      sync_status: 'pending',
    });
  }

  return {
    importedExercises: d.exercises?.length ?? 0,
    importedRoutines: d.routines?.length ?? 0,
    importedWorkouts: d.workouts?.length ?? 0,
  };
}

function mapCsvSetType(raw: string | undefined): SetType {
  const norm = (raw ?? '').trim().toLowerCase();
  if (norm === 'warmup' || norm === 'w') return 'warmup';
  if (norm === 'dropset' || norm === 'drop' || norm === 'd') return 'dropset';
  if (norm === 'failure' || norm === 'f') return 'failure';
  return 'normal';
}

function parseIsoOrFallback(raw: string | undefined, fallback: string): string {
  if (!raw?.trim()) return fallback;
  const d = new Date(raw.trim());
  return Number.isNaN(d.getTime()) ? fallback : d.toISOString();
}

/**
 * Import workouts from LiftOS or Hevy-compatible CSV.
 */
export async function importFromCsv(
  userId: string,
  rawCsv: string,
): Promise<{ importedWorkouts: number; importedSets: number }> {
  const rows = parseCsvRows(rawCsv);
  if (rows.length < 2) {
    throw new Error('CSV file has no data rows.');
  }

  const headerRow = rows[0].map((h) => h.trim().toLowerCase());
  const col = (name: string) => headerRow.indexOf(name);

  const titleIdx = col('title');
  const startIdx = col('start_time');
  const endIdx = col('end_time');
  const descIdx = col('description');
  const exTitleIdx = col('exercise_title');
  const exNotesIdx = col('exercise_notes');
  const setTypeIdx = col('set_type');
  const weightKgIdx = col('weight_kg');
  const weightLbsIdx = col('weight_lbs');
  const repsIdx = col('reps');
  const rpeIdx = col('rpe');

  if (titleIdx < 0 || exTitleIdx < 0) {
    throw new Error(
      'CSV must include "title" and "exercise_title" columns (Hevy/LiftOS format).',
    );
  }

  const existingExercises = await localDb.getExercises();
  const exerciseByName = new Map(
    existingExercises.map((e) => [e.name.trim().toLowerCase(), e]),
  );
  const { defaultRestSeconds } = useSettingsStore.getState();

  interface GroupedRow {
    title: string;
    startTime: string;
    endTime: string;
    description: string | null;
    exercises: Map<
      string,
      {
        notes: string | null;
        sets: {
          setType: SetType;
          weightKg: number;
          reps: number;
          rpe: number | null;
        }[];
      }
    >;
  }

  const workoutsMap = new Map<string, GroupedRow>();
  const nowIso = new Date().toISOString();

  for (let r = 1; r < rows.length; r += 1) {
    const cells = rows[r];
    const title = (cells[titleIdx] ?? '').trim() || 'Imported Workout';
    const startTime = parseIsoOrFallback(cells[startIdx], nowIso);
    const endTime = parseIsoOrFallback(cells[endIdx], startTime);
    const key = `${title}__${startTime}`;

    let group = workoutsMap.get(key);
    if (!group) {
      group = {
        title,
        startTime,
        endTime,
        description: descIdx >= 0 ? cells[descIdx]?.trim() || null : null,
        exercises: new Map(),
      };
      workoutsMap.set(key, group);
    }

    const exTitle = (cells[exTitleIdx] ?? '').trim();
    if (!exTitle) continue;

    let exGroup = group.exercises.get(exTitle);
    if (!exGroup) {
      exGroup = {
        notes: exNotesIdx >= 0 ? cells[exNotesIdx]?.trim() || null : null,
        sets: [],
      };
      group.exercises.set(exTitle, exGroup);
    }

    let weightKg = 0;
    if (weightKgIdx >= 0 && cells[weightKgIdx]) {
      const parsedKg = parseFloat(cells[weightKgIdx]);
      if (Number.isFinite(parsedKg)) weightKg = parsedKg;
    } else if (weightLbsIdx >= 0 && cells[weightLbsIdx]) {
      const parsedLbs = parseFloat(cells[weightLbsIdx]);
      if (Number.isFinite(parsedLbs)) {
        weightKg = convertWeight(parsedLbs, 'lbs', 'kg');
      }
    }

    const reps = repsIdx >= 0 ? parseInt(cells[repsIdx] ?? '0', 10) || 0 : 0;
    const rpeVal = rpeIdx >= 0 ? parseFloat(cells[rpeIdx] ?? '') : NaN;
    const rpe =
      Number.isFinite(rpeVal) && rpeVal >= 1 && rpeVal <= 10 ? rpeVal : null;

    exGroup.sets.push({
      setType: setTypeIdx >= 0 ? mapCsvSetType(cells[setTypeIdx]) : 'normal',
      weightKg: Math.max(0, weightKg),
      reps: Math.max(0, reps),
      rpe,
    });
  }

  let importedWorkouts = 0;
  let importedSets = 0;

  for (const group of workoutsMap.values()) {
    const workoutId = generateUuid();
    const startMs = new Date(group.startTime).getTime();
    const endMs = new Date(group.endTime).getTime();
    const durationSeconds = Math.max(0, Math.floor((endMs - startMs) / 1000));

    let totalVolumeKg = 0;
    let totalSets = 0;
    let sortOrder = 0;

    for (const [exTitle, exData] of group.exercises.entries()) {
      let ex = exerciseByName.get(exTitle.toLowerCase());
      if (!ex) {
        ex = {
          id: generateUuid(),
          user_id: userId,
          name: exTitle,
          primary_muscle: 'other',
          secondary_muscles: [],
          equipment: 'other',
          instructions: [],
          media_url: null,
          is_custom: true,
          preferred_weight_unit: null,
          created_at: nowIso,
          updated_at: nowIso,
          deleted_at: null,
          sync_status: 'pending',
        };
        await localDb.upsertExercise(ex);
        exerciseByName.set(exTitle.toLowerCase(), ex);
      }

      const weId = generateUuid();
      await localDb.upsertWorkoutExercise({
        id: weId,
        user_id: userId,
        workout_id: workoutId,
        exercise_id: ex.id,
        sort_order: sortOrder++,
        weight_unit: 'kg',
        rest_seconds: defaultRestSeconds,
        notes: exData.notes,
        created_at: nowIso,
        updated_at: nowIso,
        deleted_at: null,
        sync_status: 'pending',
      });

      for (let i = 0; i < exData.sets.length; i += 1) {
        const s = exData.sets[i];
        await localDb.upsertWorkoutSet({
          id: generateUuid(),
          user_id: userId,
          workout_exercise_id: weId,
          set_number: i + 1,
          set_type: s.setType,
          weight: s.weightKg,
          reps: s.reps,
          rpe: s.rpe,
          is_completed: true,
          completed_at: group.endTime,
          created_at: nowIso,
          updated_at: nowIso,
          deleted_at: null,
          sync_status: 'pending',
        });
        totalSets += 1;
        importedSets += 1;
        totalVolumeKg += s.weightKg * s.reps;
      }
    }

    await localDb.upsertWorkout({
      id: workoutId,
      user_id: userId,
      routine_id: null,
      name: group.title,
      notes: group.description,
      started_at: group.startTime,
      finished_at: group.endTime,
      duration_seconds: durationSeconds,
      total_volume_kg: Math.round(totalVolumeKg * 10) / 10,
      total_sets: totalSets,
      created_at: nowIso,
      updated_at: nowIso,
      deleted_at: null,
      sync_status: 'pending',
    });

    importedWorkouts += 1;
  }

  return { importedWorkouts, importedSets };
}
