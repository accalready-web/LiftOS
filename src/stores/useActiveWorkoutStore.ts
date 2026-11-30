import { create } from 'zustand';

import {
  cancelScheduledNotification,
  scheduleRestNotification,
  triggerWebRestCompleteAlert,
} from '@/lib/notifications';
import { localDb } from '@/lib/storage';
import {
  buildDraftFromRoutine,
  commitActiveWorkout,
  convertWeight,
  formatWeightValue,
  getPreviousPerformancesMap,
} from '@/services/workoutService';
import { useSettingsStore } from '@/stores/useSettingsStore';
import type {
  ActiveWorkoutDraft,
  ActiveWorkoutDraftExercise,
  ActiveWorkoutDraftSet,
  Exercise,
  PreviousSetPerformance,
  SetType,
  WeightUnit,
  Workout,
} from '@/types/database';
import { generateUuid } from '@/utils/uuid';

const SET_TYPE_CYCLE: SetType[] = ['normal', 'warmup', 'dropset', 'failure'];

function persistDraft(draft: ActiveWorkoutDraft) {
  void localDb.saveActiveWorkoutDraft(draft);
}

interface ActiveWorkoutState {
  draft: ActiveWorkoutDraft | null;
  previousMap: Record<string, Record<number, PreviousSetPerformance>>;
  isHydrated: boolean;
  isSaving: boolean;

  hydrateDraft: (userId: string) => Promise<void>;
  startEmptyWorkout: (name?: string) => void;
  startFromRoutine: (userId: string, routineId: string) => Promise<boolean>;

  updateWorkoutMeta: (patch: { name?: string; notes?: string }) => void;
  addExercise: (userId: string, exercise: Exercise) => Promise<void>;
  removeExercise: (draftExerciseId: string) => void;
  moveExercise: (draftExerciseId: string, direction: 'up' | 'down') => void;
  setExerciseWeightUnit: (draftExerciseId: string, unit: WeightUnit) => void;
  setExerciseNotes: (draftExerciseId: string, notes: string) => void;

  addSet: (draftExerciseId: string) => void;
  removeSet: (draftExerciseId: string, setId: string) => void;
  updateSetField: (
    draftExerciseId: string,
    setId: string,
    field: 'weight' | 'reps' | 'rpe' | 'rest_seconds',
    value: string,
  ) => void;
  cycleSetType: (draftExerciseId: string, setId: string) => void;
  toggleSetCompleted: (draftExerciseId: string, setId: string) => void;
  fillSetFromPrevious: (
    draftExerciseId: string,
    setId: string,
    prev: PreviousSetPerformance,
  ) => void;

  finishWorkout: (userId: string) => Promise<Workout | null>;
  discardWorkout: () => Promise<void>;

  adjustRestTimer: (deltaSeconds: number) => Promise<void>;
  skipRestTimer: () => Promise<void>;
  completeRestTimer: () => void;
}

export const useActiveWorkoutStore = create<ActiveWorkoutState>((set, get) => ({
  draft: null,
  previousMap: {},
  isHydrated: false,
  isSaving: false,

  hydrateDraft: async (userId) => {
    try {
      const existing = await localDb.getActiveWorkoutDraft();
      if (!existing) {
        set({ draft: null, previousMap: {}, isHydrated: true });
        return;
      }
      const exerciseIds = existing.exercises.map((e) => e.exercise_id);
      const previousMap =
        exerciseIds.length > 0
          ? await getPreviousPerformancesMap(userId, exerciseIds)
          : {};
      set({ draft: existing, previousMap, isHydrated: true });
    } catch {
      set({ isHydrated: true });
    }
  },

  startEmptyWorkout: (name) => {
    const nowIso = new Date().toISOString();
    const draft: ActiveWorkoutDraft = {
      id: generateUuid(),
      routine_id: null,
      name: name?.trim() || 'Quick Workout',
      notes: '',
      started_at: nowIso,
      exercises: [],
      rest_timer_end_at: null,
      rest_timer_total_seconds: null,
      scheduled_notification_id: null,
      updated_at: nowIso,
    };
    set({ draft, previousMap: {} });
    persistDraft(draft);
  },

  startFromRoutine: async (userId, routineId) => {
    const { defaultWeightUnit, defaultRestSeconds } = useSettingsStore.getState();
    const draft = await buildDraftFromRoutine(
      userId,
      routineId,
      defaultWeightUnit,
      defaultRestSeconds,
    );
    if (!draft) return false;

    const exerciseIds = draft.exercises.map((e) => e.exercise_id);
    const previousMap =
      exerciseIds.length > 0
        ? await getPreviousPerformancesMap(userId, exerciseIds)
        : {};

    set({ draft, previousMap });
    persistDraft(draft);
    return true;
  },

  updateWorkoutMeta: (patch) => {
    const current = get().draft;
    if (!current) return;
    const next: ActiveWorkoutDraft = {
      ...current,
      ...patch,
      updated_at: new Date().toISOString(),
    };
    set({ draft: next });
    persistDraft(next);
  },

  addExercise: async (userId, exercise) => {
    const current = get().draft;
    if (!current) return;

    const { defaultWeightUnit, defaultRestSeconds } = useSettingsStore.getState();
    const newExercise: ActiveWorkoutDraftExercise = {
      id: generateUuid(),
      exercise_id: exercise.id,
      exercise_name: exercise.name,
      primary_muscle: exercise.primary_muscle,
      equipment: exercise.equipment,
      sort_order: current.exercises.length,
      weight_unit: exercise.preferred_weight_unit ?? defaultWeightUnit,
      rest_seconds: defaultRestSeconds,
      notes: null,
      sets: [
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
      ],
    };

    const next: ActiveWorkoutDraft = {
      ...current,
      exercises: [...current.exercises, newExercise],
      updated_at: new Date().toISOString(),
    };

    set({ draft: next });
    persistDraft(next);

    if (!get().previousMap[exercise.id]) {
      const loaded = await getPreviousPerformancesMap(userId, [exercise.id]);
      set((state) => ({
        previousMap: { ...state.previousMap, ...loaded },
      }));
    }
  },

  removeExercise: (draftExerciseId) => {
    const current = get().draft;
    if (!current) return;
    const filtered = current.exercises
      .filter((e) => e.id !== draftExerciseId)
      .map((e, idx) => ({ ...e, sort_order: idx }));

    const next: ActiveWorkoutDraft = {
      ...current,
      exercises: filtered,
      updated_at: new Date().toISOString(),
    };
    set({ draft: next });
    persistDraft(next);
  },

  moveExercise: (draftExerciseId, direction) => {
    const current = get().draft;
    if (!current) return;
    const idx = current.exercises.findIndex((e) => e.id === draftExerciseId);
    if (idx < 0) return;

    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= current.exercises.length) return;

    const copy = [...current.exercises];
    [copy[idx], copy[targetIdx]] = [copy[targetIdx], copy[idx]];
    const reindexed = copy.map((e, i) => ({ ...e, sort_order: i }));

    const next: ActiveWorkoutDraft = {
      ...current,
      exercises: reindexed,
      updated_at: new Date().toISOString(),
    };
    set({ draft: next });
    persistDraft(next);
  },

  setExerciseWeightUnit: (draftExerciseId, unit) => {
    const current = get().draft;
    if (!current) return;
    const exercises = current.exercises.map((ex) => {
      if (ex.id !== draftExerciseId || ex.weight_unit === unit) return ex;
      const convertedSets = ex.sets.map((s) => {
        const parsed = parseFloat(s.weight);
        if (!Number.isFinite(parsed) || s.weight.trim() === '') return s;
        return {
          ...s,
          weight: formatWeightValue(convertWeight(parsed, ex.weight_unit, unit)),
        };
      });
      return { ...ex, weight_unit: unit, sets: convertedSets };
    });

    const next: ActiveWorkoutDraft = {
      ...current,
      exercises,
      updated_at: new Date().toISOString(),
    };
    set({ draft: next });
    persistDraft(next);
  },

  setExerciseNotes: (draftExerciseId, notes) => {
    const current = get().draft;
    if (!current) return;
    const exercises = current.exercises.map((ex) =>
      ex.id === draftExerciseId ? { ...ex, notes } : ex,
    );
    const next: ActiveWorkoutDraft = {
      ...current,
      exercises,
      updated_at: new Date().toISOString(),
    };
    set({ draft: next });
    persistDraft(next);
  },

  addSet: (draftExerciseId) => {
    const current = get().draft;
    if (!current) return;
    const exercises = current.exercises.map((ex) => {
      if (ex.id !== draftExerciseId) return ex;
      const prevSet = ex.sets[ex.sets.length - 1];
      const newSet: ActiveWorkoutDraftSet = {
        id: generateUuid(),
        set_number: ex.sets.length + 1,
        set_type: 'normal',
        weight: prevSet?.weight ?? '',
        reps: prevSet?.reps ?? '',
        rpe: '',
        is_completed: false,
        completed_at: null,
      };
      return { ...ex, sets: [...ex.sets, newSet] };
    });

    const next: ActiveWorkoutDraft = {
      ...current,
      exercises,
      updated_at: new Date().toISOString(),
    };
    set({ draft: next });
    persistDraft(next);
  },

  removeSet: (draftExerciseId, setId) => {
    const current = get().draft;
    if (!current) return;
    const exercises = current.exercises.map((ex) => {
      if (ex.id !== draftExerciseId) return ex;
      const remaining = ex.sets
        .filter((s) => s.id !== setId)
        .map((s, idx) => ({ ...s, set_number: idx + 1 }));
      return { ...ex, sets: remaining };
    });

    const next: ActiveWorkoutDraft = {
      ...current,
      exercises,
      updated_at: new Date().toISOString(),
    };
    set({ draft: next });
    persistDraft(next);
  },

  updateSetField: (draftExerciseId, setId, field, value) => {
    const current = get().draft;
    if (!current) return;
    const exercises = current.exercises.map((ex) => {
      if (ex.id !== draftExerciseId) return ex;
      return {
        ...ex,
        sets: ex.sets.map((s) =>
          s.id === setId ? { ...s, [field]: value } : s,
        ),
      };
    });

    const next: ActiveWorkoutDraft = {
      ...current,
      exercises,
      updated_at: new Date().toISOString(),
    };
    set({ draft: next });
    persistDraft(next);
  },

  cycleSetType: (draftExerciseId, setId) => {
    const current = get().draft;
    if (!current) return;
    const exercises = current.exercises.map((ex) => {
      if (ex.id !== draftExerciseId) return ex;
      return {
        ...ex,
        sets: ex.sets.map((s) => {
          if (s.id !== setId) return s;
          const idx = SET_TYPE_CYCLE.indexOf(s.set_type);
          const nextType = SET_TYPE_CYCLE[(idx + 1) % SET_TYPE_CYCLE.length];
          return { ...s, set_type: nextType };
        }),
      };
    });

    const next: ActiveWorkoutDraft = {
      ...current,
      exercises,
      updated_at: new Date().toISOString(),
    };
    set({ draft: next });
    persistDraft(next);
  },

  toggleSetCompleted: (draftExerciseId, setId) => {
    const current = get().draft;
    if (!current) return;
    const previousMap = get().previousMap;
    const { defaultRestSeconds } = useSettingsStore.getState();

    let nextRestEndAt = current.rest_timer_end_at;
    let nextRestTotal = current.rest_timer_total_seconds;
    let startedRestSeconds: number | null = null;
    let startedExerciseName: string | undefined;

    const exercises = current.exercises.map((ex) => {
      if (ex.id !== draftExerciseId) return ex;
      return {
        ...ex,
        sets: ex.sets.map((s) => {
          if (s.id !== setId) return s;
          const completing = !s.is_completed;
          let nextWeight = s.weight;
          let nextReps = s.reps;

          if (completing) {
            const prev = previousMap[ex.exercise_id]?.[s.set_number];
            if (!nextWeight.trim() && prev) {
              nextWeight = formatWeightValue(
                convertWeight(prev.weight, prev.weight_unit, ex.weight_unit),
              );
            }
            if (!nextReps.trim() && prev) {
              nextReps = String(prev.reps);
            }
            const parsedWarmupRest =
              s.set_type === 'warmup' && s.rest_seconds
                ? parseInt(s.rest_seconds, 10)
                : NaN;
            const restSec =
              Number.isFinite(parsedWarmupRest) && parsedWarmupRest > 0
                ? parsedWarmupRest
                : (ex.rest_seconds ?? defaultRestSeconds);
            if (restSec > 0) {
              nextRestEndAt = Date.now() + restSec * 1000;
              nextRestTotal = restSec;
              startedRestSeconds = restSec;
              startedExerciseName = ex.exercise_name;
            }
          }

          return {
            ...s,
            weight: nextWeight,
            reps: nextReps,
            is_completed: completing,
            completed_at: completing ? new Date().toISOString() : null,
          };
        }),
      };
    });

    const next: ActiveWorkoutDraft = {
      ...current,
      exercises,
      rest_timer_end_at: nextRestEndAt,
      rest_timer_total_seconds: nextRestTotal,
      updated_at: new Date().toISOString(),
    };
    set({ draft: next });
    persistDraft(next);

    if (startedRestSeconds !== null) {
      const prevNotifId = current.scheduled_notification_id;
      void (async () => {
        try {
          await cancelScheduledNotification(prevNotifId);
          const newNotifId = await scheduleRestNotification(
            startedRestSeconds,
            startedExerciseName,
          );
          const latest = get().draft;
          if (latest && latest.id === next.id && latest.rest_timer_end_at === nextRestEndAt) {
            const withNotif: ActiveWorkoutDraft = {
              ...latest,
              scheduled_notification_id: newNotifId,
            };
            set({ draft: withNotif });
            persistDraft(withNotif);
          }
        } catch {
          // Ignore notification scheduling failures (e.g. Expo Go / missing permissions)
        }
      })();
    }
  },

  fillSetFromPrevious: (draftExerciseId, setId, prev) => {
    const current = get().draft;
    if (!current) return;
    const exercises = current.exercises.map((ex) => {
      if (ex.id !== draftExerciseId) return ex;
      const converted = formatWeightValue(
        convertWeight(prev.weight, prev.weight_unit, ex.weight_unit),
      );
      return {
        ...ex,
        sets: ex.sets.map((s) =>
          s.id === setId
            ? {
                ...s,
                weight: converted,
                reps: String(prev.reps),
                rpe: prev.rpe !== null ? String(prev.rpe) : s.rpe,
              }
            : s,
        ),
      };
    });

    const next: ActiveWorkoutDraft = {
      ...current,
      exercises,
      updated_at: new Date().toISOString(),
    };
    set({ draft: next });
    persistDraft(next);
  },

  finishWorkout: async (userId) => {
    const current = get().draft;
    if (!current || get().isSaving) return null;

    set({ isSaving: true });
    try {
      await cancelScheduledNotification(current.scheduled_notification_id);
      const saved = await commitActiveWorkout(userId, current);
      set({ draft: null, previousMap: {}, isSaving: false });
      return saved;
    } catch (error) {
      set({ isSaving: false });
      throw error;
    }
  },

  discardWorkout: async () => {
    const current = get().draft;
    await cancelScheduledNotification(current?.scheduled_notification_id);
    await localDb.clearActiveWorkoutDraft();
    set({ draft: null, previousMap: {} });
  },

  adjustRestTimer: async (deltaSeconds) => {
    const current = get().draft;
    if (!current || !current.rest_timer_end_at) return;

    await cancelScheduledNotification(current.scheduled_notification_id);

    const nextEndAt = current.rest_timer_end_at + deltaSeconds * 1000;
    const remainingSec = Math.ceil((nextEndAt - Date.now()) / 1000);

    if (remainingSec <= 0) {
      const cleared: ActiveWorkoutDraft = {
        ...current,
        rest_timer_end_at: null,
        rest_timer_total_seconds: null,
        scheduled_notification_id: null,
        updated_at: new Date().toISOString(),
      };
      set({ draft: cleared });
      persistDraft(cleared);
      return;
    }

    const nextTotal = Math.max(
      remainingSec,
      (current.rest_timer_total_seconds ?? remainingSec) + deltaSeconds,
    );
    const newNotifId = await scheduleRestNotification(remainingSec);

    const updated: ActiveWorkoutDraft = {
      ...current,
      rest_timer_end_at: nextEndAt,
      rest_timer_total_seconds: nextTotal,
      scheduled_notification_id: newNotifId,
      updated_at: new Date().toISOString(),
    };
    set({ draft: updated });
    persistDraft(updated);
  },

  skipRestTimer: async () => {
    const current = get().draft;
    if (!current) return;
    await cancelScheduledNotification(current.scheduled_notification_id);
    const cleared: ActiveWorkoutDraft = {
      ...current,
      rest_timer_end_at: null,
      rest_timer_total_seconds: null,
      scheduled_notification_id: null,
      updated_at: new Date().toISOString(),
    };
    set({ draft: cleared });
    persistDraft(cleared);
  },

  completeRestTimer: () => {
    const current = get().draft;
    if (!current) return;
    triggerWebRestCompleteAlert();
    const cleared: ActiveWorkoutDraft = {
      ...current,
      rest_timer_end_at: null,
      rest_timer_total_seconds: null,
      scheduled_notification_id: null,
      updated_at: new Date().toISOString(),
    };
    set({ draft: cleared });
    persistDraft(cleared);
  },
}));
