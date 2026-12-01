import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ArrowDown, ArrowUp, Calculator, Plus, Trash2 } from 'lucide-react-native';

import { formatRestClock } from '@/components/common/RestDurationInputs';
import { formatEquipmentLabel, formatMuscleLabel } from '@/constants/exercises';
import {
  FontSize,
  FontWeight,
  getColors,
  Layout,
  Spacing,
} from '@/constants/theme';
import { useSettingsStore } from '@/stores/useSettingsStore';
import type {
  ActiveWorkoutDraftExercise,
  PreviousSetPerformance,
  WeightUnit,
} from '@/types/database';

import { SetRow } from './SetRow';

interface ExerciseCardProps {
  exercise: ActiveWorkoutDraftExercise;
  previousBySet?: Record<number, PreviousSetPerformance>;
  isFirst: boolean;
  isLast: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemoveExercise: () => void;
  onToggleUnit: (unit: WeightUnit) => void;
  onOpenPlateCalc: () => void;
  onChangeNotes: (notes: string) => void;
  onAddSet: () => void;
  onRemoveSet: (setId: string) => void;
  onUpdateSetField: (
    setId: string,
    field: 'weight' | 'reps' | 'rpe' | 'rest_seconds',
    value: string,
  ) => void;
  onCycleSetType: (setId: string) => void;
  onToggleSetCompleted: (setId: string) => void;
  onFillSetFromPrevious: (setId: string, prev: PreviousSetPerformance) => void;
}

export function ExerciseCard({
  exercise,
  previousBySet,
  isFirst,
  isLast,
  onMoveUp,
  onMoveDown,
  onRemoveExercise,
  onToggleUnit,
  onOpenPlateCalc,
  onChangeNotes,
  onAddSet,
  onRemoveSet,
  onUpdateSetField,
  onCycleSetType,
  onToggleSetCompleted,
  onFillSetFromPrevious,
}: ExerciseCardProps) {
  const theme = useSettingsStore((s) => s.theme);
  const colors = getColors(theme);
  const [noteHeight, setNoteHeight] = useState<number | undefined>(undefined);

  const nextUnit: WeightUnit = exercise.weight_unit === 'kg' ? 'lbs' : 'kg';

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: Layout.radius.lg,
        },
      ]}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.titleWrap}>
          <Text
            style={[styles.title, { color: colors.primary }]}
            numberOfLines={2}
          >
            {exercise.exercise_name}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {formatMuscleLabel(exercise.primary_muscle)} •{' '}
            {formatEquipmentLabel(exercise.equipment)} • Rest{' '}
            {formatRestClock(exercise.rest_seconds ?? 90)}
          </Text>
        </View>

        <View style={styles.headerActions}>
          {/* Plate Calculator */}
          <Pressable
            onPress={onOpenPlateCalc}
            hitSlop={6}
            style={styles.iconBtn}
            accessibilityLabel="Open plate calculator"
          >
            <Calculator size={16} color={colors.textSecondary} />
          </Pressable>

          {/* Weight Unit Toggle */}
          <Pressable
            onPress={() => onToggleUnit(nextUnit)}
            style={[
              styles.unitPill,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.unitText, { color: colors.textPrimary }]}>
              {exercise.weight_unit.toUpperCase()}
            </Text>
          </Pressable>

          {!isFirst && (
            <Pressable
              onPress={onMoveUp}
              hitSlop={6}
              style={styles.iconBtn}
              accessibilityLabel="Move exercise up"
            >
              <ArrowUp size={16} color={colors.textSecondary} />
            </Pressable>
          )}

          {!isLast && (
            <Pressable
              onPress={onMoveDown}
              hitSlop={6}
              style={styles.iconBtn}
              accessibilityLabel="Move exercise down"
            >
              <ArrowDown size={16} color={colors.textSecondary} />
            </Pressable>
          )}

          <Pressable
            onPress={onRemoveExercise}
            hitSlop={6}
            style={styles.iconBtn}
            accessibilityLabel="Remove exercise"
          >
            <Trash2 size={16} color={colors.danger} />
          </Pressable>
        </View>
      </View>

      {/* Optional Notes */}
      <TextInput
        value={exercise.notes ?? ''}
        onChangeText={onChangeNotes}
        onContentSizeChange={(e) => {
          const nextHeight = Math.max(
            32,
            Math.ceil(e.nativeEvent.contentSize.height),
          );
          if (nextHeight !== noteHeight) {
            setNoteHeight(nextHeight);
          }
        }}
        placeholder="Add exercise note..."
        placeholderTextColor={colors.textSecondary}
        multiline
        scrollEnabled={false}
        textAlignVertical="top"
        style={[
          styles.noteInput,
          Platform.OS === 'web'
            ? {
                height: Math.max(
                  32,
                  noteHeight ??
                    (exercise.notes
                      ? exercise.notes.split('\n').length * 20 + 12
                      : 32),
                ),
              }
            : { minHeight: 32 },
          {
            color: colors.textPrimary,
            borderBottomColor: colors.border,
          },
        ]}
      />

      {/* Table Column Headers */}
      <View style={styles.tableHeader}>
        <Text style={[styles.colHeader, styles.colSet, { color: colors.textSecondary }]}>
          SET
        </Text>
        <Text style={[styles.colHeader, styles.colPrev, { color: colors.textSecondary }]}>
          PREVIOUS
        </Text>
        <Text style={[styles.colHeader, styles.colInput, { color: colors.textSecondary }]}>
          {exercise.weight_unit.toUpperCase()}
        </Text>
        <Text style={[styles.colHeader, styles.colInput, { color: colors.textSecondary }]}>
          REPS
        </Text>
        <Text style={[styles.colHeader, styles.colRpe, { color: colors.textSecondary }]}>
          RPE
        </Text>
        <Text style={[styles.colHeader, styles.colCheck, { color: colors.textSecondary }]}>
          ✓
        </Text>
        <View style={styles.removeSpacer} />
      </View>

      {/* Sets */}
      <View style={styles.setsList}>
        {exercise.sets.map((s) => (
          <SetRow
            key={s.id}
            setItem={s}
            weightUnit={exercise.weight_unit}
            defaultRestSeconds={exercise.rest_seconds}
            previous={previousBySet?.[s.set_number]}
            canRemove={exercise.sets.length > 1}
            onCycleType={() => onCycleSetType(s.id)}
            onFillPrevious={(prev) => onFillSetFromPrevious(s.id, prev)}
            onChangeField={(field, val) => onUpdateSetField(s.id, field, val)}
            onToggleCompleted={() => onToggleSetCompleted(s.id)}
            onRemove={() => onRemoveSet(s.id)}
          />
        ))}
      </View>

      {/* Add Set */}
      <Pressable
        onPress={onAddSet}
        style={({ pressed }) => [
          styles.addSetBtn,
          {
            backgroundColor: colors.surfaceElevated,
            borderRadius: Layout.radius.md,
            opacity: pressed ? 0.8 : 1,
          },
        ]}
      >
        <Plus size={16} color={colors.textPrimary} />
        <Text style={[styles.addSetText, { color: colors.textPrimary }]}>
          Add Set
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  titleWrap: {
    flex: 1,
  },
  title: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
  subtitle: {
    fontSize: FontSize.xs,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  unitPill: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Layout.radius.sm,
    borderWidth: 1,
  },
  unitText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
  },
  iconBtn: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noteInput: {
    fontSize: FontSize.sm,
    paddingVertical: Spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    marginBottom: Spacing.sm,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.xs,
    paddingBottom: Spacing.xs,
    gap: Spacing.xs,
  },
  colHeader: {
    fontSize: 10,
    fontWeight: FontWeight.bold,
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  colSet: {
    width: 38,
  },
  colPrev: {
    flex: 1.1,
    minWidth: 58,
  },
  colInput: {
    flex: 1,
    minWidth: 52,
  },
  colRpe: {
    width: 44,
  },
  colCheck: {
    width: Layout.minTouchTarget,
  },
  removeSpacer: {
    width: 24,
  },
  setsList: {
    gap: 2,
  },
  addSetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    height: 40,
    marginTop: Spacing.sm,
  },
  addSetText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
});
