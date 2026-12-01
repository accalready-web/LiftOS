import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ArrowLeft, PlayCircle, Plus, Search, X } from 'lucide-react-native';
import { Image, type ImageSource } from 'expo-image';

import { EXERCISE_THUMBS } from '@/constants/exerciseThumbs';

import {
  EQUIPMENT_TYPES,
  formatEquipmentLabel,
  formatMuscleLabel,
  MUSCLE_GROUPS,
  MUSCLE_SECTIONS,
} from '@/constants/exercises';
import { ExerciseMotionPreview } from './ExerciseMotionPreview';
import { MuscleGroupIcon } from './MuscleGroupIcon';
import {
  FontSize,
  FontWeight,
  getColors,
  Layout,
  Spacing,
} from '@/constants/theme';
import { useSettingsStore } from '@/stores/useSettingsStore';
import type { EquipmentType, Exercise, MuscleGroup } from '@/types/database';

export interface ExercisePickerProps {
  exercises: Exercise[];
  selectedExerciseId?: string | null;
  searchQuery: string;
  onChangeSearchQuery: (q: string) => void;
  selectedMuscle: MuscleGroup | 'all';
  onChangeMuscle: (m: MuscleGroup | 'all') => void;
  selectedEquipment: EquipmentType | 'all';
  onChangeEquipment: (e: EquipmentType | 'all') => void;
  onSelectExercise: (exercise: Exercise) => void;
  onPressCreateCustom?: () => void;
  isLoading?: boolean;
  actionLabel?: string;
}

export function ExercisePicker({
  exercises,
  selectedExerciseId,
  searchQuery,
  onChangeSearchQuery,
  selectedMuscle,
  onChangeMuscle,
  selectedEquipment,
  onChangeEquipment,
  onSelectExercise,
  onPressCreateCustom,
  isLoading = false,
  actionLabel,
}: ExercisePickerProps) {
  const theme = useSettingsStore((s) => s.theme);
  const colors = getColors(theme);
  const [previewExercise, setPreviewExercise] = useState<Exercise | null>(null);

  const showMuscleGrid =
    selectedMuscle === 'all' &&
    selectedEquipment === 'all' &&
    searchQuery.trim().length === 0;

  const sections = useMemo(() => {
    const grouped = new Map<MuscleGroup, Exercise[]>();
    for (const ex of exercises) {
      const list = grouped.get(ex.primary_muscle);
      if (list) {
        list.push(ex);
      } else {
        grouped.set(ex.primary_muscle, [ex]);
      }
    }

    return MUSCLE_GROUPS.flatMap((m) => {
      const data = grouped.get(m.value);
      if (!data || data.length === 0) return [];
      return [{ muscle: m.value, title: m.label, data }];
    });
  }, [exercises]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Search + Create Custom */}
      <View style={styles.searchRow}>
        <View
          style={[
            styles.searchBox,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: Layout.radius.md,
            },
          ]}
        >
          <Search size={18} color={colors.textSecondary} />
          <TextInput
            value={searchQuery}
            onChangeText={onChangeSearchQuery}
            placeholder="Search exercises..."
            placeholderTextColor={colors.textSecondary}
            style={[styles.searchInput, { color: colors.textPrimary }]}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searchQuery.length > 0 ? (
            <Pressable
              onPress={() => onChangeSearchQuery('')}
              hitSlop={8}
              accessibilityLabel="Clear search"
            >
              <X size={16} color={colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>

        {onPressCreateCustom ? (
          <Pressable
            onPress={onPressCreateCustom}
            style={[
              styles.createButton,
              {
                backgroundColor: colors.primary,
                borderRadius: Layout.radius.md,
              },
            ]}
          >
            <Plus size={18} color="#FFFFFF" />
            <Text style={styles.createButtonText}>Custom</Text>
          </Pressable>
        ) : null}
      </View>

      {/* Muscle Filter Chips */}
      <View style={styles.chipWrap}>
        <FilterChip
          label="All Muscles"
          active={selectedMuscle === 'all'}
          onPress={() => onChangeMuscle('all')}
        />
        {MUSCLE_GROUPS.map((m) => (
          <FilterChip
            key={m.value}
            label={m.label}
            active={selectedMuscle === m.value}
            onPress={() =>
              onChangeMuscle(selectedMuscle === m.value ? 'all' : m.value)
            }
          />
        ))}
      </View>

      {/* Equipment Filter Chips */}
      <View style={styles.chipWrap}>
        <FilterChip
          label="All Equipment"
          active={selectedEquipment === 'all'}
          onPress={() => onChangeEquipment('all')}
        />
        {EQUIPMENT_TYPES.map((eq) => (
          <FilterChip
            key={eq.value}
            label={eq.label}
            active={selectedEquipment === eq.value}
            onPress={() =>
              onChangeEquipment(selectedEquipment === eq.value ? 'all' : eq.value)
            }
          />
        ))}
      </View>

      {/* Selected Muscle Back Bar */}
      {selectedMuscle !== 'all' ? (
        <View
          style={[
            styles.backBar,
            {
              borderBottomColor: colors.border,
              backgroundColor: colors.background,
            },
          ]}
        >
          <Pressable
            onPress={() => onChangeMuscle('all')}
            style={({ pressed }) => [
              styles.backButton,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
                borderRadius: Layout.radius.full,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <ArrowLeft size={15} color={colors.primary} />
            <Text style={[styles.backBarText, { color: colors.primary }]}>
              All Muscle Groups
            </Text>
          </Pressable>

          <View
            style={[
              styles.currentMusclePill,
              {
                backgroundColor: `${colors.primary}1A`,
                borderRadius: Layout.radius.full,
              },
            ]}
          >
            <Text style={[styles.backBarCurrent, { color: colors.primary }]}>
              {formatMuscleLabel(selectedMuscle)}
            </Text>
          </View>
        </View>
      ) : null}

      {/* Muscle Grid OR Exercise List */}
      {isLoading ? (
        <View style={styles.centerState}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : showMuscleGrid ? (
        <ScrollView
          contentContainerStyle={styles.gridScrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {MUSCLE_SECTIONS.map((sec) => (
            <View key={sec.title} style={styles.gridSection}>
              <Text
                style={[styles.gridSectionTitle, { color: colors.textPrimary }]}
              >
                {sec.title}
              </Text>
              <View style={styles.gridWrap}>
                {sec.muscles.map((m) => (
                  <Pressable
                    key={m.value}
                    onPress={() => onChangeMuscle(m.value)}
                    style={({ pressed }) => [
                      styles.muscleCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        borderRadius: Layout.radius.lg,
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <MuscleGroupIcon muscle={m.value} size={46} />
                    <Text
                      style={[
                        styles.muscleCardLabel,
                        { color: colors.textPrimary },
                      ]}
                      numberOfLines={2}
                    >
                      {m.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
        </ScrollView>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          stickySectionHeadersEnabled={false}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          renderSectionHeader={({ section }) => (
            <View style={styles.sectionHeader}>
              <Text
                style={[styles.sectionHeaderText, { color: colors.textSecondary }]}
              >
                {section.title}
              </Text>
              <View
                style={[
                  styles.sectionCountBadge,
                  { backgroundColor: colors.surfaceElevated },
                ]}
              >
                <Text
                  style={[
                    styles.sectionCountText,
                    { color: colors.textSecondary },
                  ]}
                >
                  {section.data.length}
                </Text>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.centerState}>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                No exercises found
              </Text>
              <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                Try another search or filter, or create a custom exercise.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const isSelected = selectedExerciseId === item.id;
            const thumbSource = EXERCISE_THUMBS[item.id] as
              | ImageSource
              | undefined;
            return (
              <Pressable
                onPress={() => onSelectExercise(item)}
                style={[
                  styles.row,
                  {
                    backgroundColor: isSelected
                      ? `${colors.primary}18`
                      : colors.surface,
                    borderColor: isSelected ? colors.primary : colors.border,
                    borderRadius: Layout.radius.md,
                  },
                ]}
              >
                {thumbSource ? (
                  <View
                    style={[
                      styles.thumbWrap,
                      { borderColor: colors.border },
                    ]}
                  >
                    <Image
                      source={thumbSource}
                      style={styles.thumbImage}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                    />
                  </View>
                ) : (
                  <MuscleGroupIcon muscle={item.primary_muscle} size={42} />
                )}
                <View style={styles.rowMain}>
                  <View style={styles.titleRow}>
                    <Text
                      style={[styles.rowTitle, { color: colors.textPrimary }]}
                      numberOfLines={1}
                    >
                      {item.name}
                    </Text>
                    {item.is_custom ? (
                      <View
                        style={[
                          styles.customBadge,
                          { backgroundColor: `${colors.primary}22` },
                        ]}
                      >
                        <Text
                          style={[
                            styles.customBadgeText,
                            { color: colors.primary },
                          ]}
                        >
                          Custom
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <Text
                    style={[styles.rowMeta, { color: colors.textSecondary }]}
                    numberOfLines={1}
                  >
                    {formatMuscleLabel(item.primary_muscle)} ·{' '}
                    {formatEquipmentLabel(item.equipment)}
                    {item.preferred_weight_unit
                      ? ` · ${item.preferred_weight_unit}`
                      : ''}
                  </Text>
                </View>

                {actionLabel ? (
                  <View style={styles.rowActions}>
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation?.();
                        setPreviewExercise(item);
                      }}
                      hitSlop={6}
                      accessibilityLabel={`Preview ${item.name} motion`}
                      style={[
                        styles.previewIconBtn,
                        {
                          borderColor: colors.border,
                          backgroundColor: colors.background,
                        },
                      ]}
                    >
                      <PlayCircle size={16} color={colors.primary} />
                    </Pressable>
                    <View
                      style={[
                        styles.actionPill,
                        { backgroundColor: `${colors.primary}1A` },
                      ]}
                    >
                      <Text
                        style={[
                          styles.actionPillText,
                          { color: colors.primary },
                        ]}
                      >
                        {actionLabel}
                      </Text>
                    </View>
                  </View>
                ) : null}
              </Pressable>
            );
          }}
        />
      )}

      {/* Motion Preview Modal */}
      <Modal
        visible={previewExercise !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewExercise(null)}
      >
        <View style={styles.previewOverlay}>
          <View
            style={[
              styles.previewCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: Layout.radius.lg,
              },
            ]}
          >
            {previewExercise ? (
              <>
                <View
                  style={[
                    styles.previewHeader,
                    { borderBottomColor: colors.border },
                  ]}
                >
                  <View style={styles.previewHeaderText}>
                    <Text
                      style={[
                        styles.previewTitle,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {previewExercise.name}
                    </Text>
                    <Text
                      style={[
                        styles.previewMeta,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {formatMuscleLabel(previewExercise.primary_muscle)} ·{' '}
                      {formatEquipmentLabel(previewExercise.equipment)}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => setPreviewExercise(null)}
                    hitSlop={8}
                    style={styles.previewCloseBtn}
                  >
                    <X size={20} color={colors.textSecondary} />
                  </Pressable>
                </View>

                <ScrollView
                  contentContainerStyle={styles.previewBody}
                  showsVerticalScrollIndicator={false}
                >
                  <ExerciseMotionPreview exercise={previewExercise} />
                  {previewExercise.instructions ? (
                    <View style={styles.previewInstructions}>
                      <Text
                        style={[
                          styles.previewSectionLabel,
                          { color: colors.textSecondary },
                        ]}
                      >
                        Instructions
                      </Text>
                      <Text
                        style={[
                          styles.previewInstructionText,
                          { color: colors.textPrimary },
                        ]}
                      >
                        {previewExercise.instructions}
                      </Text>
                    </View>
                  ) : null}
                </ScrollView>

                {actionLabel ? (
                  <View
                    style={[
                      styles.previewFooter,
                      { borderTopColor: colors.border },
                    ]}
                  >
                    <Pressable
                      onPress={() => {
                        const chosen = previewExercise;
                        setPreviewExercise(null);
                        onSelectExercise(chosen);
                      }}
                      style={[
                        styles.previewAddBtn,
                        {
                          backgroundColor: colors.primary,
                          borderRadius: Layout.radius.md,
                        },
                      ]}
                    >
                      <Text style={styles.previewAddBtnText}>
                        {actionLabel}
                      </Text>
                    </Pressable>
                  </View>
                ) : null}
              </>
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

function FilterChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const theme = useSettingsStore((s) => s.theme);
  const colors = getColors(theme);
  const [previewExercise, setPreviewExercise] = useState<Exercise | null>(null);

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: active ? colors.primary : colors.surface,
          borderColor: active ? colors.primary : colors.border,
          borderRadius: Layout.radius.full,
        },
      ]}
    >
      <Text
        style={[
          styles.chipText,
          { color: active ? '#FFFFFF' : colors.textSecondary },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    height: 44,
    gap: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: FontSize.base,
    height: '100%',
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
    paddingHorizontal: Spacing.md,
    gap: Spacing.xs,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xs,
    gap: Spacing.xs,
  },
  chip: {
    borderWidth: 1,
    paddingHorizontal: Spacing.sm + 2,
    height: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.medium,
    lineHeight: 16,
  },
  listContent: {
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xs,
  },
  sectionHeaderText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  sectionCountBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Layout.radius.full,
  },
  sectionCountText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
  },
  backBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
  },
  currentMusclePill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
  },
  backBarText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
  },
  backBarCurrent: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  gridScrollContent: {
    padding: Spacing.lg,
    gap: Spacing.xl,
  },
  gridSection: {
    gap: Spacing.md,
  },
  gridSectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  muscleCard: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderWidth: 1,
    minHeight: 72,
  },
  muscleCardLabel: {
    flex: 1,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    padding: Spacing.md,
    minHeight: Layout.minTouchTarget + 12,
    gap: Spacing.md,
  },
  rowMain: {
    flex: 1,
    gap: Spacing.xxs,
  },
  thumbWrap: {
    width: 42,
    height: 42,
    borderRadius: Layout.radius.sm,
    borderWidth: 1,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  rowTitle: {
    fontSize: FontSize.base,
    fontWeight: FontWeight.semibold,
    flexShrink: 1,
  },
  customBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Layout.radius.sm,
  },
  customBadgeText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
  },
  rowMeta: {
    fontSize: FontSize.xs,
  },
  rowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  previewIconBtn: {
    width: 32,
    height: 32,
    borderWidth: 1,
    borderRadius: Layout.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionPill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    borderRadius: Layout.radius.sm,
  },
  actionPillText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
  },
  previewOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  previewCard: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '88%',
    borderWidth: 1,
    overflow: 'hidden',
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
  },
  previewHeaderText: {
    flex: 1,
    gap: 2,
  },
  previewTitle: {
    fontSize: FontSize.base,
    fontWeight: FontWeight.bold,
  },
  previewMeta: {
    fontSize: FontSize.xs,
  },
  previewCloseBtn: {
    padding: 4,
  },
  previewBody: {
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  previewInstructions: {
    gap: Spacing.xs,
  },
  previewSectionLabel: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  previewInstructionText: {
    fontSize: FontSize.sm,
    lineHeight: 20,
  },
  previewFooter: {
    padding: Spacing.md,
    borderTopWidth: 1,
  },
  previewAddBtn: {
    paddingVertical: Spacing.sm + 2,
    alignItems: 'center',
  },
  previewAddBtnText: {
    color: '#FFFFFF',
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxxl,
    gap: Spacing.xs,
  },
  emptyTitle: {
    fontSize: FontSize.base,
    fontWeight: FontWeight.semibold,
  },
  emptySub: {
    fontSize: FontSize.sm,
    textAlign: 'center',
  },
});
