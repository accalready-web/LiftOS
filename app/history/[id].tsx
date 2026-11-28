import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { WorkoutDetailView } from '@/components/history/WorkoutDetailView';
import { FontSize, FontWeight, getColors, Spacing } from '@/constants/theme';
import {
  deleteWorkout,
  getWorkoutWithDetails,
  saveWorkoutAsRoutine,
  updateWorkoutDetails,
  type UpdateWorkoutInput,
  type WorkoutWithDetails,
} from '@/services/historyService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useSettingsStore } from '@/stores/useSettingsStore';

export default function HistoryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const theme = useSettingsStore((s) => s.theme);
  const colors = getColors(theme);
  const getActiveUserId = useAuthStore((s) => s.getActiveUserId);

  const [workout, setWorkout] = useState<WorkoutWithDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const load = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    try {
      const detail = await getWorkoutWithDetails(id);
      setWorkout(detail);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSaveEdits = async (patch: UpdateWorkoutInput) => {
    if (!workout) return;
    const updated = await updateWorkoutDetails(workout.id, patch);
    setWorkout(updated);
  };

  const handleSaveAsRoutine = async () => {
    if (!workout) return;
    const routine = await saveWorkoutAsRoutine(getActiveUserId(), workout.id);
    if (routine) {
      const msg = `"${routine.name}" added to Routines.`;
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.alert(msg);
      } else {
        Alert.alert('Saved as Routine', msg);
      }
    }
  };

  const handleDelete = async () => {
    if (!workout) return;
    await deleteWorkout(workout.id);
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/history');
    }
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.background, paddingTop: insets.top },
      ]}
    >
      <View
        style={[
          styles.topBar,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        <Pressable
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace('/(tabs)/history')
          }
          hitSlop={8}
          style={styles.backBtn}
        >
          <ArrowLeft size={20} color={colors.textPrimary} />
          <Text style={[styles.backText, { color: colors.textPrimary }]}>
            History
          </Text>
        </Pressable>
      </View>

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : !workout ? (
        <View style={styles.centered}>
          <Text style={{ color: colors.textSecondary }}>Workout not found.</Text>
        </View>
      ) : (
        <WorkoutDetailView
          workout={workout}
          onSaveEdits={handleSaveEdits}
          onSaveAsRoutine={handleSaveAsRoutine}
          onDelete={handleDelete}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    borderBottomWidth: 1,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  backText: {
    fontSize: FontSize.base,
    fontWeight: FontWeight.semibold,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
