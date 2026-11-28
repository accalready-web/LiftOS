import React, { useEffect, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  BookmarkPlus,
  Calendar,
  Clock,
  Dumbbell,
  Layers,
  Pencil,
  Save,
  Trash2,
  X,
} from 'lucide-react-native';

import {
  FontSize,
  FontWeight,
  getColors,
  Layout,
  SetTypeBadgeColors,
  Spacing,
} from '@/constants/theme';
import {
  type UpdateWorkoutSetInput,
  type WorkoutWithDetails,
} from '@/services/historyService';
import {
  convertWeight,
  formatDuration,
  formatWeightValue,
} from '@/services/workoutService';
import { useSettingsStore } from '@/stores/useSettingsStore';

interface WorkoutDetailViewProps {
  workout: WorkoutWithDetails;
  onSaveEdits: (patch: {
    name: string;
    notes: string | null;
    sets: UpdateWorkoutSetInput[];
  }) => Promise<void>;
  onSaveAsRoutine: () => Promise<void>;
  onDelete: () => Promise<void>;
}

export function WorkoutDetailView({
  workout,
  onSaveEdits,
  onSaveAsRoutine,
  onDelete,
}: WorkoutDetailViewProps) {
  const theme = useSettingsStore((s) => s.theme);
  const defaultWeightUnit = useSettingsStore((s) => s.defaultWeightUnit);
  const colors = getColors(theme);

  const [isEditing, setIsEditing] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [nameInput, setNameInput] = useState(workout.name);
  const [notesInput, setNotesInput] = useState(workout.notes ?? '');
  const [setDrafts, setSetDrafts] = useState<
    Record<string, { weight: string; reps: string; rpe: string }>
  >({});

  useEffect(() => {
    setIsEditing(false);
    setNameInput(workout.name);
    setNotesInput(workout.notes ?? '');
    const map: Record<string, { weight: string; reps: string; rpe: string }> =
      {};
    for (const ex of workout.exercises) {
      for (const s of ex.sets) {
        map[s.id] = {
          weight: String(s.weight),
          reps: String(s.reps),
          rpe: s.rpe !== null ? String(s.rpe) : '',
        };
      }
    }
    setSetDrafts(map);
  }, [workout]);

  const displayVolume = formatWeightValue(
    convertWeight(workout.total_volume_kg, 'kg', defaultWeightUnit),
  );

  const handleSave = async () => {
    setIsBusy(true);
    try {
      const sets: UpdateWorkoutSetInput[] = Object.entries(setDrafts).map(
        ([id, val]) => {
          const w = parseFloat(val.weight);
          const r = parseInt(val.reps, 10);
          const rpeVal = parseFloat(val.rpe);
          return {
            id,
            weight: Number.isFinite(w) && w >= 0 ? w : 0,
            reps: Number.isFinite(r) && r >= 0 ? r : 0,
            rpe:
              Number.isFinite(rpeVal) && rpeVal >= 1 && rpeVal <= 10
                ? rpeVal
                : null,
          };
        },
      );
      await onSaveEdits({
        name: nameInput,
        notes: notesInput || null,
        sets,
      });
      setIsEditing(false);
    } finally {
      setIsBusy(false);
    }
  };

  const handleConfirmDelete = () => {
    const run = async () => {
      setIsBusy(true);
      try {
        await onDelete();
      } finally {
        setIsBusy(false);
      }
    };

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm(`Delete "${workout.name}" from history?`)) {
        void run();
      }
      return;
    }

    Alert.alert(
      'Delete Workout',
      `Delete "${workout.name}" from your history?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => void run() },
      ],
    );
  };

  const handleSaveRoutine = async () => {
    setIsBusy(true);
    try {
      await onSaveAsRoutine();
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={styles.titleBlock}>
          {isEditing ? (
            <TextInput
              value={nameInput}
              onChangeText={setNameInput}
              style={[
                styles.nameInput,
                {
                  color: colors.textPrimary,
                  borderColor: colors.border,
                  backgroundColor: colors.surfaceElevated,
                },
              ]}
            />
          ) : (
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              {workout.name}
            </Text>
          )}
          <View style={styles.dateRow}>
            <Calendar size={13} color={colors.textSecondary} />
            <Text style={[styles.dateText, { color: colors.textSecondary }]}>
              {new Date(workout.started_at).toLocaleString()}
            </Text>
          </View>
        </View>

        <View style={styles.actionRow}>
          {isEditing ? (
            <>
              <Pressable
                onPress={() => setIsEditing(false)}
                disabled={isBusy}
                style={[
                  styles.iconBtn,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                <X size={16} color={colors.textPrimary} />
              </Pressable>
              <Pressable
                onPress={() => void handleSave()}
                disabled={isBusy}
                style={[
                  styles.saveBtn,
                  { backgroundColor: colors.success, opacity: isBusy ? 0.6 : 1 },
                ]}
              >
                <Save size={15} color="#FFFFFF" />
                <Text style={styles.saveBtnText}>Save</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Pressable
                onPress={() => void handleSaveRoutine()}
                disabled={isBusy}
                style={[
                  styles.pillBtn,
                  {
                    backgroundColor: `${colors.primary}18`,
                    borderColor: colors.primary,
                  },
                ]}
              >
                <BookmarkPlus size={15} color={colors.primary} />
                <Text style={[styles.pillBtnText, { color: colors.primary }]}>
                  Save as Routine
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setIsEditing(true)}
                style={[
                  styles.iconBtn,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
                accessibilityLabel="Edit workout"
              >
                <Pencil size={16} color={colors.textPrimary} />
              </Pressable>

              <Pressable
                onPress={handleConfirmDelete}
                disabled={isBusy}
                style={[
                  styles.iconBtn,
                  {
                    backgroundColor: colors.dangerMuted,
                    borderColor: colors.danger,
                  },
                ]}
                accessibilityLabel="Delete workout"
              >
                <Trash2 size={16} color={colors.danger} />
              </Pressable>
            </>
          )}
        </View>
      </View>

      {/* Summary Stats */}
      <View
        style={[
          styles.statsCard,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: Layout.radius.lg,
          },
        ]}
      >
        <View style={styles.statBox}>
          <Clock size={16} color={colors.primary} />
          <Text style={[styles.statValue, { color: colors.textPrimary }]}>
            {formatDuration(workout.duration_seconds)}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
            Duration
          </Text>
        </View>

        <View style={styles.statBox}>
          <Dumbbell size={16} color={colors.primary} />
          <Text style={[styles.statValue, { color: colors.textPrimary }]}>
            {displayVolume} {defaultWeightUnit}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
            Volume
          </Text>
        </View>

        <View style={styles.statBox}>
          <Layers size={16} color={colors.primary} />
          <Text style={[styles.statValue, { color: colors.textPrimary }]}>
            {workout.total_sets}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
            Sets
          </Text>
        </View>
      </View>

      {/* Notes */}
      {isEditing ? (
        <TextInput
          value={notesInput}
          onChangeText={setNotesInput}
          placeholder="Workout notes..."
          placeholderTextColor={colors.textSecondary}
          multiline
          style={[
            styles.notesInput,
            {
              color: colors.textPrimary,
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        />
      ) : workout.notes ? (
        <View
          style={[
            styles.notesCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.notesText, { color: colors.textSecondary }]}>
            {workout.notes}
          </Text>
        </View>
      ) : null}

      {/* Exercises */}
      {workout.exercises.length === 0 ? (
        <View
          style={[
            styles.emptyExercises,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            No completed exercises logged in this session.
          </Text>
        </View>
      ) : (
        workout.exercises.map((ex) => (
          <View
            key={ex.id}
            style={[
              styles.exCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: Layout.radius.lg,
              },
            ]}
          >
            <View style={styles.exHeader}>
              <Text style={[styles.exName, { color: colors.primary }]}>
                {ex.exercise?.name ?? 'Exercise'}
              </Text>
              <Text style={[styles.exUnit, { color: colors.textSecondary }]}>
                {ex.weight_unit.toUpperCase()}
              </Text>
            </View>

            {ex.sets.map((s) => {
              const badge = SetTypeBadgeColors[s.set_type];
              const isNormal = s.set_type === 'normal';
              const draft = setDrafts[s.id] ?? {
                weight: String(s.weight),
                reps: String(s.reps),
                rpe: s.rpe !== null ? String(s.rpe) : '',
              };

              return (
                <View
                  key={s.id}
                  style={[
                    styles.setRow,
                    { borderTopColor: colors.border },
                  ]}
                >
                  <View
                    style={[
                      styles.setBadge,
                      {
                        backgroundColor: isNormal
                          ? colors.surfaceElevated
                          : badge.bg,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.setBadgeText,
                        { color: isNormal ? colors.textPrimary : badge.text },
                      ]}
                    >
                      {isNormal ? String(s.set_number) : badge.label}
                    </Text>
                  </View>

                  {isEditing ? (
                    <View style={styles.editInputs}>
                      <TextInput
                        value={draft.weight}
                        onChangeText={(v) =>
                          setSetDrafts((prev) => ({
                            ...prev,
                            [s.id]: { ...draft, weight: v },
                          }))
                        }
                        keyboardType="decimal-pad"
                        style={[
                          styles.setInput,
                          {
                            color: colors.textPrimary,
                            backgroundColor: colors.surfaceElevated,
                            borderColor: colors.border,
                          },
                        ]}
                      />
                      <Text style={{ color: colors.textSecondary }}>×</Text>
                      <TextInput
                        value={draft.reps}
                        onChangeText={(v) =>
                          setSetDrafts((prev) => ({
                            ...prev,
                            [s.id]: { ...draft, reps: v },
                          }))
                        }
                        keyboardType="number-pad"
                        style={[
                          styles.setInput,
                          {
                            color: colors.textPrimary,
                            backgroundColor: colors.surfaceElevated,
                            borderColor: colors.border,
                          },
                        ]}
                      />
                      <TextInput
                        value={draft.rpe}
                        onChangeText={(v) =>
                          setSetDrafts((prev) => ({
                            ...prev,
                            [s.id]: { ...draft, rpe: v },
                          }))
                        }
                        placeholder="RPE"
                        placeholderTextColor={colors.textSecondary}
                        keyboardType="decimal-pad"
                        style={[
                          styles.rpeInput,
                          {
                            color: colors.textPrimary,
                            backgroundColor: colors.surfaceElevated,
                            borderColor: colors.border,
                          },
                        ]}
                      />
                    </View>
                  ) : (
                    <View style={styles.setDisplay}>
                      <Text
                        style={[styles.setMainText, { color: colors.textPrimary }]}
                      >
                        {formatWeightValue(s.weight)} {ex.weight_unit} × {s.reps}{' '}
                        reps
                      </Text>
                      {s.rpe !== null && (
                        <Text
                          style={[
                            styles.setRpeText,
                            { color: colors.textSecondary },
                          ]}
                        >
                          RPE {s.rpe}
                        </Text>
                      )}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxxxl,
  },
  headerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  titleBlock: {
    flex: 1,
    minWidth: 200,
  },
  title: {
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.bold,
  },
  nameInput: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    borderWidth: 1,
    borderRadius: Layout.radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  dateText: {
    fontSize: FontSize.xs,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: Spacing.md,
    borderRadius: Layout.radius.md,
    borderWidth: 1,
  },
  pillBtnText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: Layout.radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: Spacing.md,
    borderRadius: Layout.radius.md,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  statsCard: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderWidth: 1,
    paddingVertical: Spacing.md,
    marginBottom: Spacing.md,
  },
  statBox: {
    alignItems: 'center',
    gap: 4,
  },
  statValue: {
    fontSize: FontSize.base,
    fontWeight: FontWeight.bold,
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    fontSize: FontSize.xs,
  },
  notesCard: {
    borderWidth: 1,
    borderRadius: Layout.radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  notesText: {
    fontSize: FontSize.sm,
  },
  notesInput: {
    borderWidth: 1,
    borderRadius: Layout.radius.md,
    padding: Spacing.md,
    fontSize: FontSize.sm,
    marginBottom: Spacing.md,
  },
  emptyExercises: {
    borderWidth: 1,
    borderRadius: Layout.radius.lg,
    padding: Spacing.xl,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: FontSize.sm,
  },
  exCard: {
    borderWidth: 1,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  exHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  exName: {
    fontSize: FontSize.base,
    fontWeight: FontWeight.bold,
  },
  exUnit: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  setBadge: {
    width: 30,
    height: 28,
    borderRadius: Layout.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setBadgeText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  setDisplay: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  setMainText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    fontVariant: ['tabular-nums'],
  },
  setRpeText: {
    fontSize: FontSize.xs,
  },
  editInputs: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  setInput: {
    width: 64,
    height: 36,
    borderWidth: 1,
    borderRadius: Layout.radius.sm,
    textAlign: 'center',
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  rpeInput: {
    width: 52,
    height: 36,
    borderWidth: 1,
    borderRadius: Layout.radius.sm,
    textAlign: 'center',
    fontSize: FontSize.xs,
    marginLeft: 'auto',
  },
});
