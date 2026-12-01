import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Calendar, Clock, Dumbbell, History as HistoryIcon } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { WorkoutDetailView } from '@/components/history/WorkoutDetailView';
import {
  FontSize,
  FontWeight,
  getColors,
  Layout,
  Spacing,
} from '@/constants/theme';
import {
  deleteWorkout,
  getWorkoutWithDetails,
  listWorkouts,
  saveWorkoutAsRoutine,
  updateWorkoutDetails,
  type UpdateWorkoutInput,
  type WorkoutWithDetails,
} from '@/services/historyService';
import {
  convertWeight,
  formatDuration,
  formatWeightValue,
} from '@/services/workoutService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import type { Workout } from '@/types/database';

function showMessage(title: string, msg: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.alert(`${title}\n${msg}`);
  } else {
    Alert.alert(title, msg);
  }
}

export default function HistoryScreen() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= Layout.desktopBreakpoint;
  const insets = useSafeAreaInsets();

  const theme = useSettingsStore((s) => s.theme);
  const defaultWeightUnit = useSettingsStore((s) => s.defaultWeightUnit);
  const colors = getColors(theme);
  const getActiveUserId = useAuthStore((s) => s.getActiveUserId);
  const authUserId = useAuthStore((s) => s.user?.id ?? null);
  const lastSyncedAt = useAuthStore((s) => s.lastSyncedAt);

  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] =
    useState<WorkoutWithDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadWorkouts = useCallback(async () => {
    setIsLoading(true);
    try {
      const list = await listWorkouts(authUserId ?? getActiveUserId());
      setWorkouts(list);
      if (isDesktop && list.length > 0) {
        setSelectedId((prev) =>
          prev && list.some((w) => w.id === prev) ? prev : list[0].id,
        );
      } else if (list.length === 0) {
        setSelectedId(null);
        setSelectedDetail(null);
      }
    } finally {
      setIsLoading(false);
    }
  }, [authUserId, getActiveUserId, isDesktop, lastSyncedAt]);

  useFocusEffect(
    useCallback(() => {
      void loadWorkouts();
    }, [loadWorkouts]),
  );

  useEffect(() => {
    if (!isDesktop || !selectedId) {
      setSelectedDetail(null);
      return;
    }
    let cancelled = false;
    void (async () => {
      const detail = await getWorkoutWithDetails(selectedId);
      if (!cancelled) setSelectedDetail(detail);
    })();
    return () => {
      cancelled = true;
    };
  }, [isDesktop, selectedId]);

  const handleSelectWorkout = (w: Workout) => {
    if (isDesktop) {
      setSelectedId(w.id);
    } else {
      router.push(`/history/${w.id}` as never);
    }
  };

  const handleSaveEdits = async (patch: UpdateWorkoutInput) => {
    if (!selectedDetail) return;
    const updated = await updateWorkoutDetails(selectedDetail.id, patch);
    setSelectedDetail(updated);
    await loadWorkouts();
  };

  const handleSaveAsRoutine = async () => {
    if (!selectedDetail) return;
    const routine = await saveWorkoutAsRoutine(
      getActiveUserId(),
      selectedDetail.id,
    );
    if (routine) {
      showMessage('Saved as Routine', `"${routine.name}" added to Routines.`);
    }
  };

  const handleDelete = async () => {
    if (!selectedDetail) return;
    await deleteWorkout(selectedDetail.id);
    setSelectedId(null);
    setSelectedDetail(null);
    await loadWorkouts();
  };

  const renderItem = ({ item }: { item: Workout }) => {
    const active = isDesktop && item.id === selectedId;
    const vol = formatWeightValue(
      convertWeight(item.total_volume_kg, 'kg', defaultWeightUnit),
    );
    return (
      <Pressable
        onPress={() => handleSelectWorkout(item)}
        style={[
          styles.card,
          {
            backgroundColor: active ? `${colors.primary}18` : colors.surface,
            borderColor: active ? colors.primary : colors.border,
            borderRadius: Layout.radius.lg,
          },
        ]}
      >
        <View style={styles.cardTop}>
          <Text
            style={[styles.cardTitle, { color: colors.textPrimary }]}
            numberOfLines={1}
          >
            {item.name}
          </Text>
          <Text style={[styles.cardDate, { color: colors.textSecondary }]}>
            {new Date(item.started_at).toLocaleDateString()}
          </Text>
        </View>

        <View style={styles.cardMetaRow}>
          <View style={styles.metaItem}>
            <Clock size={13} color={colors.textSecondary} />
            <Text style={[styles.metaText, { color: colors.textSecondary }]}>
              {formatDuration(item.duration_seconds)}
            </Text>
          </View>
          <View style={styles.metaItem}>
            <Dumbbell size={13} color={colors.textSecondary} />
            <Text style={[styles.metaText, { color: colors.textSecondary }]}>
              {vol} {defaultWeightUnit}
            </Text>
          </View>
          <View style={styles.metaItem}>
            <Calendar size={13} color={colors.textSecondary} />
            <Text style={[styles.metaText, { color: colors.textSecondary }]}>
              {item.total_sets} sets
            </Text>
          </View>
        </View>
      </Pressable>
    );
  };

  const listColumn = (
    <View
      style={[
        styles.listColumn,
        isDesktop && {
          width: 340,
          borderRightWidth: 1,
          borderRightColor: colors.border,
        },
      ]}
    >
      <View
        style={[
          styles.header,
          { paddingTop: isDesktop ? Spacing.lg : insets.top + Spacing.md },
        ]}
      >
        <Text style={[styles.title, { color: colors.textPrimary }]}>
          History ({workouts.length})
        </Text>
      </View>

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : workouts.length === 0 ? (
        <View style={styles.centered}>
          <HistoryIcon size={40} color={colors.textSecondary} />
          <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
            No Workouts Yet
          </Text>
          <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
            Complete your first workout to see your training log here.
          </Text>
        </View>
      ) : (
        <FlatList
          data={workouts}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );

  if (!isDesktop) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {listColumn}
      </View>
    );
  }

  return (
    <View
      style={[
        styles.container,
        styles.desktopRow,
        { backgroundColor: colors.background },
      ]}
    >
      {listColumn}
      <View style={styles.detailColumn}>
        {selectedDetail ? (
          <WorkoutDetailView
            workout={selectedDetail}
            onSaveEdits={handleSaveEdits}
            onSaveAsRoutine={handleSaveAsRoutine}
            onDelete={handleDelete}
          />
        ) : (
          <View style={styles.centered}>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
              Select a workout to inspect or edit details
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  desktopRow: {
    flexDirection: 'row',
  },
  listColumn: {
    flex: 1,
  },
  detailColumn: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  title: {
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.bold,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxxxl,
    gap: Spacing.sm,
  },
  card: {
    borderWidth: 1,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  cardTitle: {
    flex: 1,
    fontSize: FontSize.base,
    fontWeight: FontWeight.bold,
  },
  cardDate: {
    fontSize: FontSize.xs,
  },
  cardMetaRow: {
    flexDirection: 'row',
    gap: Spacing.lg,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: FontSize.xs,
    fontVariant: ['tabular-nums'],
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxl,
    gap: Spacing.sm,
  },
  emptyTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
  emptySub: {
    fontSize: FontSize.sm,
    textAlign: 'center',
  },
});
