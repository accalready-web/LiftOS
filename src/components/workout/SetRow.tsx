import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Check, Timer, X } from 'lucide-react-native';

import {
  formatRestClock,
  RestDurationInputs,
} from '@/components/common/RestDurationInputs';

import {
  FontSize,
  FontWeight,
  getColors,
  Layout,
  Spacing,
} from '@/constants/theme';
import { formatPreviousSet } from '@/services/workoutService';
import { useSettingsStore } from '@/stores/useSettingsStore';
import type {
  ActiveWorkoutDraftSet,
  PreviousSetPerformance,
  WeightUnit,
} from '@/types/database';

import { SetTypeBadge } from './SetTypeBadge';

interface SetRowProps {
  setItem: ActiveWorkoutDraftSet;
  weightUnit: WeightUnit;
  defaultRestSeconds?: number | null;
  previous?: PreviousSetPerformance;
  canRemove: boolean;
  onCycleType: () => void;
  onFillPrevious: (prev: PreviousSetPerformance) => void;
  onChangeField: (
    field: 'weight' | 'reps' | 'rpe' | 'rest_seconds',
    value: string,
  ) => void;
  onToggleCompleted: () => void;
  onRemove: () => void;
}

export function SetRow({
  setItem,
  weightUnit,
  defaultRestSeconds,
  previous,
  canRemove,
  onCycleType,
  onFillPrevious,
  onChangeField,
  onToggleCompleted,
  onRemove,
}: SetRowProps) {
  const theme = useSettingsStore((s) => s.theme);
  const colors = getColors(theme);

  const prevLabel = formatPreviousSet(previous, weightUnit);
  const completed = setItem.is_completed;

  return (
    <View>
      <View
        style={[
          styles.row,
          {
            backgroundColor: completed ? colors.successMuted : 'transparent',
            borderRadius: Layout.radius.sm,
          },
        ]}
      >
      {/* Set Type / Number */}
      <View style={styles.colSet}>
        <SetTypeBadge
          setType={setItem.set_type}
          setNumber={setItem.set_number}
          onPress={onCycleType}
        />
      </View>

      {/* Previous Performance (tap to fill) */}
      <Pressable
        onPress={() => {
          if (previous) onFillPrevious(previous);
        }}
        disabled={!previous}
        style={styles.colPrev}
      >
        <Text
          style={[
            styles.prevText,
            {
              color: previous ? colors.textSecondary : colors.border,
            },
          ]}
          numberOfLines={1}
        >
          {prevLabel}
        </Text>
      </Pressable>

      {/* Weight */}
      <View style={styles.colInput}>
        <TextInput
          value={setItem.weight}
          onChangeText={(v) => onChangeField('weight', v)}
          placeholder={previous ? String(previous.weight) : '0'}
          placeholderTextColor={colors.textSecondary}
          keyboardType="decimal-pad"
          selectTextOnFocus
          multiline={false}
          scrollEnabled={false}
          style={[
            styles.input,
            {
              color: colors.textPrimary,
              backgroundColor: completed
                ? 'rgba(255,255,255,0.06)'
                : colors.surfaceElevated,
              borderColor: completed ? colors.success : colors.border,
            },
          ]}
        />
      </View>

      {/* Reps */}
      <View style={styles.colInput}>
        <TextInput
          value={setItem.reps}
          onChangeText={(v) => onChangeField('reps', v)}
          placeholder={previous ? String(previous.reps) : '0'}
          placeholderTextColor={colors.textSecondary}
          keyboardType="number-pad"
          selectTextOnFocus
          multiline={false}
          scrollEnabled={false}
          style={[
            styles.input,
            {
              color: colors.textPrimary,
              backgroundColor: completed
                ? 'rgba(255,255,255,0.06)'
                : colors.surfaceElevated,
              borderColor: completed ? colors.success : colors.border,
            },
          ]}
        />
      </View>

      {/* RPE */}
      <View style={styles.colRpe}>
        <TextInput
          value={setItem.rpe}
          onChangeText={(v) => onChangeField('rpe', v)}
          placeholder="—"
          placeholderTextColor={colors.textSecondary}
          keyboardType="decimal-pad"
          selectTextOnFocus
          multiline={false}
          scrollEnabled={false}
          style={[
            styles.input,
            {
              color: colors.textPrimary,
              backgroundColor: completed
                ? 'rgba(255,255,255,0.06)'
                : colors.surfaceElevated,
              borderColor: completed ? colors.success : colors.border,
            },
          ]}
        />
      </View>

      {/* Complete Toggle (44x44dp minimum touch target) */}
      <Pressable
        onPress={onToggleCompleted}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: completed }}
        accessibilityLabel={`Complete set ${setItem.set_number}`}
        style={({ pressed }) => [
          styles.checkButton,
          {
            backgroundColor: completed ? colors.success : colors.surfaceElevated,
            borderColor: completed ? colors.success : colors.border,
            opacity: pressed ? 0.8 : 1,
          },
        ]}
      >
        <Check
          size={18}
          color={completed ? '#FFFFFF' : colors.textSecondary}
          strokeWidth={2.5}
        />
      </Pressable>

      {/* Remove Set */}
      {canRemove ? (
        <Pressable
          onPress={onRemove}
          hitSlop={6}
          accessibilityLabel={`Remove set ${setItem.set_number}`}
          style={styles.removeButton}
        >
          <X size={14} color={colors.textSecondary} />
        </Pressable>
      ) : (
        <View style={styles.removeSpacer} />
      )}
      </View>

      {setItem.set_type === 'warmup' ? (
        <View style={styles.warmupRestRow}>
          <Timer size={12} color={colors.textSecondary} />
          <Text style={[styles.warmupRestLabel, { color: colors.textSecondary }]}>
            Warm-up Rest:
          </Text>
          <RestDurationInputs
            compact
            valueSeconds={setItem.rest_seconds ?? ''}
            defaultSeconds={defaultRestSeconds ?? 90}
            onChangeSeconds={(v) => onChangeField('rest_seconds', v)}
          />
        </View>
      ) : (
        <View style={styles.warmupRestRow}>
          <Timer size={12} color={colors.textSecondary} />
          <Text style={[styles.warmupRestLabel, { color: colors.textSecondary }]}>
            Rest: {formatRestClock(defaultRestSeconds ?? 90)}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.xs,
    gap: Spacing.xs,
  },
  colSet: {
    width: 38,
    alignItems: 'center',
  },
  colPrev: {
    flex: 1.1,
    minWidth: 58,
    paddingVertical: Spacing.sm,
    paddingHorizontal: 2,
    justifyContent: 'center',
  },
  prevText: {
    fontSize: FontSize.xs,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  colInput: {
    flex: 1,
    minWidth: 52,
  },
  colRpe: {
    width: 44,
  },
  input: {
    height: 42,
    borderWidth: 1,
    borderRadius: Layout.radius.sm,
    paddingVertical: 0,
    paddingHorizontal: 4,
    textAlign: 'center',
    textAlignVertical: 'center',
    includeFontPadding: false,
    fontSize: FontSize.base,
    fontWeight: FontWeight.semibold,
    fontVariant: ['tabular-nums'],
  },
  checkButton: {
    width: Layout.minTouchTarget,
    height: Layout.minTouchTarget,
    borderRadius: Layout.radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeButton: {
    width: 24,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeSpacer: {
    width: 24,
  },
  warmupRestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingLeft: 46,
    paddingBottom: Spacing.xs,
  },
  warmupRestLabel: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.medium,
  },
  warmupRestInput: {
    width: 64,
    height: 30,
    borderWidth: 1,
    borderRadius: Layout.radius.sm,
    textAlign: 'center',
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    fontVariant: ['tabular-nums'],
  },
});
