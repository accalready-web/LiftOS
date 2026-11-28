import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  Dumbbell,
  Plus,
  Trash2,
  X,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CustomExerciseModal } from '@/components/exercise/CustomExerciseModal';
import { ExercisePicker } from '@/components/exercise/ExercisePicker';
import { ExerciseCard } from '@/components/workout/ExerciseCard';
import { PlateCalculatorModal } from '@/components/workout/PlateCalculatorModal';
import { RestTimerBar } from '@/components/workout/RestTimerBar';
import {
  FontSize,
  FontWeight,
  getColors,
  Layout,
  Spacing,
} from '@/constants/theme';
import {
  createCustomExercise,
  listExercises,
  type CustomExerciseInput,
} from '@/services/exerciseService';
import {
  calculateDraftMetrics,
  convertWeight,
  formatDuration,
  formatWeightValue,
} from '@/services/workoutService';
import { useActiveWorkoutStore } from '@/stores/useActiveWorkoutStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import type { EquipmentType, Exercise, MuscleGroup } from '@/types/database';

export default function ActiveWorkoutScreen() {
  const insets = useSafeAreaInsets();
  const theme = useSettingsStore((s) => s.theme);
  const defaultWeightUnit = useSettingsStore((s) => s.defaultWeightUnit);
  const colors = getColors(theme);
  const getActiveUserId = useAuthStore((s) => s.getActiveUserId);

  const draft = useActiveWorkoutStore((s) => s.draft);
  const previousMap = useActiveWorkoutStore((s) => s.previousMap);
  const isSaving = useActiveWorkoutStore((s) => s.isSaving);

  const startEmptyWorkout = useActiveWorkoutStore((s) => s.startEmptyWorkout);
  const updateWorkoutMeta = useActiveWorkoutStore((s) => s.updateWorkoutMeta);
  const addExercise = useActiveWorkoutStore((s) => s.addExercise);
  const removeExercise = useActiveWorkoutStore((s) => s.removeExercise);
  const moveExercise = useActiveWorkoutStore((s) => s.moveExercise);
  const setExerciseWeightUnit = useActiveWorkoutStore(
    (s) => s.setExerciseWeightUnit,
  );
  const setExerciseNotes = useActiveWorkoutStore((s) => s.setExerciseNotes);
  const addSet = useActiveWorkoutStore((s) => s.addSet);
  const removeSet = useActiveWorkoutStore((s) => s.removeSet);
  const updateSetField = useActiveWorkoutStore((s) => s.updateSetField);
  const cycleSetType = useActiveWorkoutStore((s) => s.cycleSetType);
  const toggleSetCompleted = useActiveWorkoutStore((s) => s.toggleSetCompleted);
  const fillSetFromPrevious = useActiveWorkoutStore(
    (s) => s.fillSetFromPrevious,
  );
  const finishWorkout = useActiveWorkoutStore((s) => s.finishWorkout);
  const discardWorkout = useActiveWorkoutStore((s) => s.discardWorkout);
  const adjustRestTimer = useActiveWorkoutStore((s) => s.adjustRestTimer);
  const skipRestTimer = useActiveWorkoutStore((s) => s.skipRestTimer);
  const completeRestTimer = useActiveWorkoutStore((s) => s.completeRestTimer);

  // Elapsed timer state
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (!draft) {
      setElapsedSeconds(0);
      return;
    }
    const updateElapsed = () => {
      const startedMs = new Date(draft.started_at).getTime();
      const diff = Math.max(0, Math.floor((Date.now() - startedMs) / 1000));
      setElapsedSeconds(diff);
    };
    updateElapsed();
    const timer = setInterval(updateElapsed, 1000);
    return () => clearInterval(timer);
  }, [draft?.started_at]);

  // Exercise Picker modal state
  const [pickerVisible, setPickerVisible] = useState(false);
  const [customModalVisible, setCustomModalVisible] = useState(false);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [isLoadingExercises, setIsLoadingExercises] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup | 'all'>(
    'all',
  );
  const [selectedEquipment, setSelectedEquipment] = useState<
    EquipmentType | 'all'
  >('all');

  // Finish Summary Modal state
  const [finishModalVisible, setFinishModalVisible] = useState(false);

  // Plate Calculator Modal state
  const [plateCalcExerciseId, setPlateCalcExerciseId] = useState<string | null>(
    null,
  );

  const loadExercises = useCallback(async () => {
    setIsLoadingExercises(true);
    try {
      const list = await listExercises({
        search: searchQuery,
        muscle: selectedMuscle,
        equipment: selectedEquipment,
      });
      setExercises(list);
    } finally {
      setIsLoadingExercises(false);
    }
  }, [searchQuery, selectedMuscle, selectedEquipment]);

  useEffect(() => {
    if (pickerVisible) {
      void loadExercises();
    }
  }, [pickerVisible, loadExercises]);

  const metrics = useMemo(
    () => calculateDraftMetrics(draft?.exercises ?? []),
    [draft?.exercises],
  );

  const displayVolume = useMemo(() => {
    const converted = convertWeight(
      metrics.totalVolumeKg,
      'kg',
      defaultWeightUnit,
    );
    return `${formatWeightValue(converted)} ${defaultWeightUnit}`;
  }, [metrics.totalVolumeKg, defaultWeightUnit]);

  const handleMinimize = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  const handleSelectExercise = async (ex: Exercise) => {
    await addExercise(getActiveUserId(), ex);
    setPickerVisible(false);
  };

  const handleSaveCustomExercise = async (input: CustomExerciseInput) => {
    const created = await createCustomExercise(getActiveUserId(), input);
    setCustomModalVisible(false);
    await loadExercises();
    await addExercise(getActiveUserId(), created);
    setPickerVisible(false);
  };

  const handleConfirmFinish = async () => {
    const saved = await finishWorkout(getActiveUserId());
    setFinishModalVisible(false);
    if (saved) {
      router.replace('/');
    }
  };

  const handleDiscard = () => {
    const performDiscard = async () => {
      await discardWorkout();
      router.replace('/');
    };

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm('Discard this active workout? All unsaved sets will be lost.')) {
        void performDiscard();
      }
      return;
    }

    Alert.alert(
      'Discard Workout',
      'Are you sure you want to discard this workout? All logged sets will be lost.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Discard',
          style: 'destructive',
          onPress: () => void performDiscard(),
        },
      ],
    );
  };

  if (!draft) {
    return (
      <View
        style={[
          styles.emptyContainer,
          { backgroundColor: colors.background, paddingTop: insets.top },
        ]}
      >
        <Dumbbell size={44} color={colors.textSecondary} />
        <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
          No Active Workout
        </Text>
        <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
          Start a quick session or pick a routine from the Workout tab.
        </Text>
        <View style={styles.emptyActions}>
          <Pressable
            onPress={() => startEmptyWorkout()}
            style={[
              styles.primaryBtn,
              { backgroundColor: colors.primary, borderRadius: Layout.radius.md },
            ]}
          >
            <Text style={styles.primaryBtnText}>Start Empty Workout</Text>
          </Pressable>
          <Pressable
            onPress={() => router.replace('/')}
            style={[
              styles.outlineBtn,
              { borderColor: colors.border, borderRadius: Layout.radius.md },
            ]}
          >
            <Text style={[styles.outlineBtnText, { color: colors.textPrimary }]}>
              Back to Workouts
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[
        styles.root,
        { backgroundColor: colors.background, paddingTop: insets.top },
      ]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Top Bar */}
      <View
        style={[
          styles.topBar,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.topBarInner}>
          <Pressable
            onPress={handleMinimize}
            hitSlop={8}
            accessibilityLabel="Minimize active workout"
            style={[
              styles.minimizeBtn,
              {
                backgroundColor: colors.surfaceElevated,
                borderRadius: Layout.radius.md,
              },
            ]}
          >
            <ChevronDown size={22} color={colors.textPrimary} />
          </Pressable>

          <View style={styles.timerWrap}>
            <Clock size={14} color={colors.primary} />
            <Text style={[styles.timerText, { color: colors.textPrimary }]}>
              {formatDuration(elapsedSeconds)}
            </Text>
          </View>

          <Pressable
            onPress={() => setFinishModalVisible(true)}
            style={({ pressed }) => [
              styles.finishBtn,
              {
                backgroundColor: colors.success,
                borderRadius: Layout.radius.md,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Text style={styles.finishBtnText}>Finish</Text>
          </Pressable>
        </View>
      </View>

      {/* Live Stats Bar */}
      <View
        style={[
          styles.statsBar,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.statsInner}>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Duration
            </Text>
            <Text style={[styles.statValue, { color: colors.textPrimary }]}>
              {formatDuration(elapsedSeconds)}
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Volume
            </Text>
            <Text style={[styles.statValue, { color: colors.textPrimary }]}>
              {displayVolume}
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Sets
            </Text>
            <Text style={[styles.statValue, { color: colors.textPrimary }]}>
              {metrics.totalSets}
            </Text>
          </View>
        </View>
      </View>

      {/* Scrollable Body */}
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + Spacing.xxxxl },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.contentColumn}>
          {/* Workout Name & Notes */}
          <TextInput
            value={draft.name}
            onChangeText={(name) => updateWorkoutMeta({ name })}
            placeholder="Workout Name"
            placeholderTextColor={colors.textSecondary}
            style={[styles.workoutNameInput, { color: colors.textPrimary }]}
          />
          <TextInput
            value={draft.notes}
            onChangeText={(notes) => updateWorkoutMeta({ notes })}
            placeholder="Add workout notes..."
            placeholderTextColor={colors.textSecondary}
            multiline
            style={[
              styles.workoutNotesInput,
              {
                color: colors.textSecondary,
                borderColor: colors.border,
              },
            ]}
          />

          {/* Exercises List */}
          {draft.exercises.length === 0 ? (
            <View
              style={[
                styles.noExercisesCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: Layout.radius.lg,
                },
              ]}
            >
              <Text
                style={[styles.noExercisesTitle, { color: colors.textPrimary }]}
              >
                Get Started
              </Text>
              <Text
                style={[
                  styles.noExercisesSub,
                  { color: colors.textSecondary },
                ]}
              >
                Add an exercise below to start logging your sets.
              </Text>
            </View>
          ) : (
            draft.exercises.map((ex, index) => (
              <ExerciseCard
                key={ex.id}
                exercise={ex}
                previousBySet={previousMap[ex.exercise_id]}
                isFirst={index === 0}
                isLast={index === draft.exercises.length - 1}
                onMoveUp={() => moveExercise(ex.id, 'up')}
                onMoveDown={() => moveExercise(ex.id, 'down')}
                onRemoveExercise={() => removeExercise(ex.id)}
                onToggleUnit={(unit) => setExerciseWeightUnit(ex.id, unit)}
                onOpenPlateCalc={() => setPlateCalcExerciseId(ex.id)}
                onChangeNotes={(notes) => setExerciseNotes(ex.id, notes)}
                onAddSet={() => addSet(ex.id)}
                onRemoveSet={(setId) => removeSet(ex.id, setId)}
                onUpdateSetField={(setId, field, value) =>
                  updateSetField(ex.id, setId, field, value)
                }
                onCycleSetType={(setId) => cycleSetType(ex.id, setId)}
                onToggleSetCompleted={(setId) =>
                  toggleSetCompleted(ex.id, setId)
                }
                onFillSetFromPrevious={(setId, prev) =>
                  fillSetFromPrevious(ex.id, setId, prev)
                }
              />
            ))
          )}

          {/* Add Exercise Button */}
          <Pressable
            onPress={() => setPickerVisible(true)}
            style={({ pressed }) => [
              styles.addExerciseBtn,
              {
                backgroundColor: colors.primary,
                borderRadius: Layout.radius.lg,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Plus size={20} color="#FFFFFF" />
            <Text style={styles.addExerciseText}>Add Exercise</Text>
          </Pressable>

          {/* Discard Workout Button */}
          <Pressable
            onPress={handleDiscard}
            style={({ pressed }) => [
              styles.discardBtn,
              {
                backgroundColor: colors.dangerMuted,
                borderRadius: Layout.radius.md,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Trash2 size={16} color={colors.danger} />
            <Text style={[styles.discardText, { color: colors.danger }]}>
              Discard Workout
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Sticky Rest Timer Bar */}
      <RestTimerBar
        restEndAt={draft.rest_timer_end_at}
        totalSeconds={draft.rest_timer_total_seconds}
        onAdjust={(delta) => void adjustRestTimer(delta)}
        onSkip={() => void skipRestTimer()}
        onComplete={completeRestTimer}
      />

      {/* Plate Calculator Modal */}
      {(() => {
        const targetEx = draft.exercises.find(
          (e) => e.id === plateCalcExerciseId,
        );
        const targetSet =
          targetEx?.sets.find((s) => !s.is_completed) ??
          targetEx?.sets[targetEx.sets.length - 1];
        return (
          <PlateCalculatorModal
            visible={plateCalcExerciseId !== null}
            initialWeight={targetSet?.weight ?? ''}
            initialUnit={targetEx?.weight_unit}
            onClose={() => setPlateCalcExerciseId(null)}
            onApplyWeight={
              targetEx && targetSet
                ? (w) => updateSetField(targetEx.id, targetSet.id, 'weight', w)
                : undefined
            }
          />
        );
      })()}

      {/* Exercise Picker Modal */}
      <Modal
        visible={pickerVisible}
        animationType="slide"
        onRequestClose={() => setPickerVisible(false)}
      >
        <View
          style={[
            styles.modalRoot,
            { backgroundColor: colors.background, paddingTop: insets.top },
          ]}
        >
          <View
            style={[
              styles.modalHeader,
              { borderBottomColor: colors.border, backgroundColor: colors.surface },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
              Add Exercise
            </Text>
            <Pressable
              onPress={() => setPickerVisible(false)}
              hitSlop={8}
              style={styles.modalCloseBtn}
            >
              <X size={22} color={colors.textPrimary} />
            </Pressable>
          </View>

          <ExercisePicker
            exercises={exercises}
            searchQuery={searchQuery}
            onChangeSearchQuery={setSearchQuery}
            selectedMuscle={selectedMuscle}
            onChangeMuscle={setSelectedMuscle}
            selectedEquipment={selectedEquipment}
            onChangeEquipment={setSelectedEquipment}
            onSelectExercise={(ex) => void handleSelectExercise(ex)}
            onPressCreateCustom={() => setCustomModalVisible(true)}
            isLoading={isLoadingExercises}
            actionLabel="Add"
          />
        </View>

        <CustomExerciseModal
          visible={customModalVisible}
          onClose={() => setCustomModalVisible(false)}
          onSave={handleSaveCustomExercise}
        />
      </Modal>

      {/* Finish Workout Summary Modal */}
      <Modal
        visible={finishModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setFinishModalVisible(false)}
      >
        <View style={styles.summaryBackdrop}>
          <View
            style={[
              styles.summaryCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: Layout.radius.xl,
              },
            ]}
          >
            <View style={styles.summaryIconWrap}>
              <CheckCircle2 size={36} color={colors.success} />
            </View>
            <Text style={[styles.summaryTitle, { color: colors.textPrimary }]}>
              Finish Workout?
            </Text>
            <Text style={[styles.summaryName, { color: colors.primary }]}>
              {draft.name.trim() || 'Workout'}
            </Text>

            <View
              style={[
                styles.summaryStatsBox,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderRadius: Layout.radius.md,
                },
              ]}
            >
              <View style={styles.summaryStat}>
                <Text
                  style={[
                    styles.summaryStatLabel,
                    { color: colors.textSecondary },
                  ]}
                >
                  Duration
                </Text>
                <Text
                  style={[
                    styles.summaryStatValue,
                    { color: colors.textPrimary },
                  ]}
                >
                  {formatDuration(elapsedSeconds)}
                </Text>
              </View>
              <View style={styles.summaryStat}>
                <Text
                  style={[
                    styles.summaryStatLabel,
                    { color: colors.textSecondary },
                  ]}
                >
                  Volume
                </Text>
                <Text
                  style={[
                    styles.summaryStatValue,
                    { color: colors.textPrimary },
                  ]}
                >
                  {displayVolume}
                </Text>
              </View>
              <View style={styles.summaryStat}>
                <Text
                  style={[
                    styles.summaryStatLabel,
                    { color: colors.textSecondary },
                  ]}
                >
                  Completed Sets
                </Text>
                <Text
                  style={[
                    styles.summaryStatValue,
                    { color: colors.textPrimary },
                  ]}
                >
                  {metrics.totalSets}
                </Text>
              </View>
            </View>

            {metrics.totalSets === 0 && (
              <Text style={[styles.warningText, { color: colors.warning }]}>
                No sets are marked complete (✓). Only completed sets are saved.
              </Text>
            )}

            <View style={styles.summaryActions}>
              <Pressable
                onPress={() => setFinishModalVisible(false)}
                disabled={isSaving}
                style={[
                  styles.summaryCancelBtn,
                  {
                    borderColor: colors.border,
                    borderRadius: Layout.radius.md,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.summaryCancelText,
                    { color: colors.textPrimary },
                  ]}
                >
                  Keep Training
                </Text>
              </Pressable>

              <Pressable
                onPress={() => void handleConfirmFinish()}
                disabled={isSaving}
                style={[
                  styles.summarySaveBtn,
                  {
                    backgroundColor: colors.success,
                    borderRadius: Layout.radius.md,
                    opacity: isSaving ? 0.6 : 1,
                  },
                ]}
              >
                <Text style={styles.summarySaveText}>
                  {isSaving ? 'Saving...' : 'Save Workout'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topBar: {
    borderBottomWidth: 1,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    alignItems: 'center',
  },
  topBarInner: {
    width: '100%',
    maxWidth: Layout.workoutMaxWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  minimizeBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  timerText: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    fontVariant: ['tabular-nums'],
  },
  finishBtn: {
    paddingHorizontal: Spacing.lg,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  finishBtnText: {
    color: '#FFFFFF',
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  statsBar: {
    borderBottomWidth: 1,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    alignItems: 'center',
  },
  statsInner: {
    width: '100%',
    maxWidth: Layout.workoutMaxWidth,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: FontSize.xs,
  },
  statValue: {
    fontSize: FontSize.base,
    fontWeight: FontWeight.bold,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    alignItems: 'center',
  },
  contentColumn: {
    width: '100%',
    maxWidth: Layout.workoutMaxWidth,
  },
  workoutNameInput: {
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.bold,
    paddingVertical: Spacing.xs,
  },
  workoutNotesInput: {
    fontSize: FontSize.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  noExercisesCard: {
    borderWidth: 1,
    padding: Spacing.xxl,
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  noExercisesTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    marginBottom: Spacing.xs,
  },
  noExercisesSub: {
    fontSize: FontSize.sm,
    textAlign: 'center',
  },
  addExerciseBtn: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  addExerciseText: {
    color: '#FFFFFF',
    fontSize: FontSize.base,
    fontWeight: FontWeight.bold,
  },
  discardBtn: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.lg,
  },
  discardText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxl,
    gap: Spacing.md,
  },
  emptyTitle: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
  },
  emptySubtitle: {
    fontSize: FontSize.sm,
    textAlign: 'center',
    maxWidth: 320,
  },
  emptyActions: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.sm,
  },
  primaryBtn: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  outlineBtn: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderWidth: 1,
  },
  outlineBtnText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  modalRoot: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
  modalCloseBtn: {
    padding: Spacing.xs,
  },
  summaryBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  summaryCard: {
    width: '100%',
    maxWidth: 420,
    borderWidth: 1,
    padding: Spacing.xxl,
    alignItems: 'center',
  },
  summaryIconWrap: {
    marginBottom: Spacing.sm,
  },
  summaryTitle: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
  },
  summaryName: {
    fontSize: FontSize.base,
    fontWeight: FontWeight.semibold,
    marginTop: 4,
    marginBottom: Spacing.lg,
  },
  summaryStatsBox: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    marginBottom: Spacing.md,
  },
  summaryStat: {
    alignItems: 'center',
  },
  summaryStatLabel: {
    fontSize: FontSize.xs,
  },
  summaryStatValue: {
    fontSize: FontSize.base,
    fontWeight: FontWeight.bold,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  warningText: {
    fontSize: FontSize.xs,
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  summaryActions: {
    width: '100%',
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.sm,
  },
  summaryCancelBtn: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryCancelText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  summarySaveBtn: {
    flex: 1,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summarySaveText: {
    color: '#FFFFFF',
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
});
