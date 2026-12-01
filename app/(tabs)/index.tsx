import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import {
  FolderPlus,
  Pencil,
  Play,
  Plus,
  Trash2,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FolderModal } from '@/components/routine/FolderModal';
import { RoutineCard } from '@/components/routine/RoutineCard';
import {
  FontSize,
  FontWeight,
  getColors,
  Layout,
  Spacing,
} from '@/constants/theme';
import {
  createRoutineFolder,
  deleteRoutine,
  deleteRoutineFolder,
  duplicateRoutine,
  listRoutineFolders,
  listRoutinesWithSummary,
  renameRoutineFolder,
  reorderRoutines,
  type RoutineSummary,
} from '@/services/routineService';
import { useActiveWorkoutStore } from '@/stores/useActiveWorkoutStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import type { RoutineFolder } from '@/types/database';

type FolderFilter = 'all' | 'unfiled' | string;

export default function WorkoutHubScreen() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= Layout.desktopBreakpoint;
  const isWideDesktop = width >= 1140;
  const insets = useSafeAreaInsets();

  const theme = useSettingsStore((s) => s.theme);
  const colors = getColors(theme);
  const getActiveUserId = useAuthStore((s) => s.getActiveUserId);
  const syncNow = useAuthStore((s) => s.syncNow);
  const authUserId = useAuthStore((s) => s.user?.id ?? null);
  const lastSyncedAt = useAuthStore((s) => s.lastSyncedAt);
  const activeDraft = useActiveWorkoutStore((s) => s.draft);
  const startEmptyWorkout = useActiveWorkoutStore((s) => s.startEmptyWorkout);
  const startFromRoutine = useActiveWorkoutStore((s) => s.startFromRoutine);

  const [folders, setFolders] = useState<RoutineFolder[]>([]);
  const [routines, setRoutines] = useState<RoutineSummary[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<FolderFilter>('all');
  const [isLoading, setIsLoading] = useState(true);

  const [folderModalVisible, setFolderModalVisible] = useState(false);
  const [editingFolder, setEditingFolder] = useState<RoutineFolder | null>(null);

  const loadData = useCallback(async () => {
    const userId = authUserId ?? getActiveUserId();
    setIsLoading(true);
    try {
      const [loadedFolders, loadedRoutines] = await Promise.all([
        listRoutineFolders(userId),
        listRoutinesWithSummary(userId),
      ]);
      setFolders(loadedFolders);
      setRoutines(loadedRoutines);
    } finally {
      setIsLoading(false);
    }
  }, [authUserId, getActiveUserId, lastSyncedAt]);

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData]),
  );

  const folderNameMap = new Map(folders.map((f) => [f.id, f.name]));

  const filteredRoutines = routines.filter((r) => {
    if (selectedFolder === 'all') return true;
    if (selectedFolder === 'unfiled') return r.folder_id === null;
    return r.folder_id === selectedFolder;
  });

  const activeFolderObj =
    selectedFolder !== 'all' && selectedFolder !== 'unfiled'
      ? folders.find((f) => f.id === selectedFolder) ?? null
      : null;

  const launchWorkout = async (routine?: RoutineSummary) => {
    const startFresh = async () => {
      if (routine) {
        const ok = await startFromRoutine(getActiveUserId(), routine.id);
        if (!ok) return;
      } else {
        startEmptyWorkout();
      }
      router.push('/workout/active' as never);
    };

    if (!activeDraft) {
      await startFresh();
      return;
    }

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const replace = window.confirm(
        `You already have "${activeDraft.name}" in progress. Replace it with a new workout?`,
      );
      if (replace) {
        await startFresh();
      } else {
        router.push('/workout/active' as never);
      }
      return;
    }

    Alert.alert(
      'Workout in Progress',
      `You already have "${activeDraft.name}" in progress.`,
      [
        {
          text: 'Resume Current',
          onPress: () => router.push('/workout/active' as never),
        },
        {
          text: 'Start New',
          style: 'destructive',
          onPress: () => void startFresh(),
        },
        { text: 'Cancel', style: 'cancel' },
      ],
    );
  };

  const handleSaveFolder = async (name: string) => {
    const userId = getActiveUserId();
    if (editingFolder) {
      await renameRoutineFolder(userId, editingFolder.id, name);
    } else {
      const created = await createRoutineFolder(userId, name);
      setSelectedFolder(created.id);
    }
    await loadData();
    void syncNow();
  };

  const handleDeleteFolder = (folder: RoutineFolder) => {
    const performDelete = async () => {
      await deleteRoutineFolder(getActiveUserId(), folder.id);
      setSelectedFolder('all');
      await loadData();
      void syncNow();
    };

    if (Platform.OS === 'web') {
      if (
        typeof window !== 'undefined' &&
        window.confirm(
          `Delete folder "${folder.name}"? Routines inside will move to Unfiled.`,
        )
      ) {
        void performDelete();
      }
      return;
    }

    Alert.alert(
      'Delete Folder',
      `Delete "${folder.name}"? Routines inside will be kept as Unfiled.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => void performDelete(),
        },
      ],
    );
  };

  const handleDuplicateRoutine = async (routine: RoutineSummary) => {
    await duplicateRoutine(getActiveUserId(), routine.id);
    await loadData();
    void syncNow();
  };

  const handleDeleteRoutine = async (routine: RoutineSummary) => {
    await deleteRoutine(routine.id);
    await loadData();
    void syncNow();
  };

  const handleMoveRoutine = async (
    routine: RoutineSummary,
    direction: -1 | 1,
  ) => {
    const filteredIdx = filteredRoutines.findIndex((r) => r.id === routine.id);
    const targetFilteredIdx = filteredIdx + direction;
    if (
      filteredIdx < 0 ||
      targetFilteredIdx < 0 ||
      targetFilteredIdx >= filteredRoutines.length
    ) {
      return;
    }

    const swapTarget = filteredRoutines[targetFilteredIdx];
    const idxA = routines.findIndex((r) => r.id === routine.id);
    const idxB = routines.findIndex((r) => r.id === swapTarget.id);
    if (idxA < 0 || idxB < 0) return;

    const nextRoutines = [...routines];
    [nextRoutines[idxA], nextRoutines[idxB]] = [
      nextRoutines[idxB],
      nextRoutines[idxA],
    ];
    setRoutines(nextRoutines);

    await reorderRoutines(
      getActiveUserId(),
      nextRoutines.map((r) => r.id),
    );
    void syncNow();
  };

  const cardWidthStyle = isWideDesktop
    ? styles.cardThird
    : isDesktop
      ? styles.cardHalf
      : styles.cardFull;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          paddingTop: isDesktop ? 0 : insets.top,
        },
      ]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              Workout
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Launch a planned routine or create a new one
            </Text>
          </View>
        </View>

        {/* Routines Section Header */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Routines ({filteredRoutines.length})
          </Text>
          <View style={styles.sectionActions}>
            <Pressable
              onPress={() => {
                setEditingFolder(null);
                setFolderModalVisible(true);
              }}
              style={[
                styles.secondaryBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: Layout.radius.md,
                },
              ]}
            >
              <FolderPlus size={16} color={colors.textPrimary} />
              <Text
                style={[styles.secondaryBtnText, { color: colors.textPrimary }]}
              >
                Folder
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                const folderParam =
                  activeFolderObj !== null
                    ? `?folderId=${activeFolderObj.id}`
                    : '';
                router.push(`/routine/new${folderParam}` as never);
              }}
              style={[
                styles.secondaryBtn,
                {
                  backgroundColor: `${colors.primary}1A`,
                  borderColor: colors.primary,
                  borderRadius: Layout.radius.md,
                },
              ]}
            >
              <Plus size={16} color={colors.primary} />
              <Text
                style={[styles.secondaryBtnText, { color: colors.primary }]}
              >
                New Routine
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Folder Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.folderChips}
        >
          <FolderChip
            label="All"
            active={selectedFolder === 'all'}
            onPress={() => setSelectedFolder('all')}
          />
          <FolderChip
            label="Unfiled"
            active={selectedFolder === 'unfiled'}
            onPress={() => setSelectedFolder('unfiled')}
          />
          {folders.map((folder) => (
            <FolderChip
              key={folder.id}
              label={folder.name}
              active={selectedFolder === folder.id}
              onPress={() => setSelectedFolder(folder.id)}
            />
          ))}
        </ScrollView>

        {/* Selected Folder Management Bar */}
        {activeFolderObj ? (
          <View
            style={[
              styles.folderBar,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: Layout.radius.md,
              },
            ]}
          >
            <Text style={[styles.folderBarName, { color: colors.textPrimary }]}>
              Folder: {activeFolderObj.name}
            </Text>
            <View style={styles.folderBarActions}>
              <Pressable
                onPress={() => {
                  setEditingFolder(activeFolderObj);
                  setFolderModalVisible(true);
                }}
                style={styles.folderBarBtn}
              >
                <Pencil size={14} color={colors.textSecondary} />
                <Text
                  style={[styles.folderBarBtnText, { color: colors.textSecondary }]}
                >
                  Rename
                </Text>
              </Pressable>
              <Pressable
                onPress={() => handleDeleteFolder(activeFolderObj)}
                style={styles.folderBarBtn}
              >
                <Trash2 size={14} color={colors.danger} />
                <Text style={[styles.folderBarBtnText, { color: colors.danger }]}>
                  Delete
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {/* Routines Grid / List */}
        {isLoading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : filteredRoutines.length === 0 ? (
          <View
            style={[
              styles.emptyState,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: Layout.radius.lg,
              },
            ]}
          >
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              No routines here yet
            </Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
              Create a routine to plan your exercises, target sets, reps, and
              rest timers.
            </Text>
          </View>
        ) : (
          <View style={styles.grid}>
            {filteredRoutines.map((routine, index) => (
              <View key={routine.id} style={cardWidthStyle}>
                <RoutineCard
                  routine={routine}
                  folderName={
                    routine.folder_id
                      ? folderNameMap.get(routine.folder_id) ?? null
                      : null
                  }
                  canMoveUp={index > 0}
                  canMoveDown={index < filteredRoutines.length - 1}
                  onMoveUp={(r) => void handleMoveRoutine(r, -1)}
                  onMoveDown={(r) => void handleMoveRoutine(r, 1)}
                  onStart={(r) => void launchWorkout(r)}
                  onEdit={(r) => router.push(`/routine/${r.id}` as never)}
                  onDuplicate={(r) => void handleDuplicateRoutine(r)}
                  onDelete={(r) => void handleDeleteRoutine(r)}
                />
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <FolderModal
        visible={folderModalVisible}
        initialName={editingFolder?.name ?? ''}
        title={editingFolder ? 'Rename Folder' : 'New Folder'}
        onClose={() => setFolderModalVisible(false)}
        onSave={handleSaveFolder}
      />
    </View>
  );
}

function FolderChip({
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
  scrollContent: {
    padding: Spacing.lg,
    gap: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.bold,
  },
  subtitle: {
    fontSize: FontSize.sm,
    marginTop: 2,
  },
  emptyWorkoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 52,
    gap: Spacing.sm,
  },
  emptyWorkoutText: {
    color: '#FFFFFF',
    fontSize: FontSize.base,
    fontWeight: FontWeight.bold,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
  sectionActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    height: 36,
    gap: Spacing.xs,
  },
  secondaryBtnText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
  },
  folderChips: {
    gap: Spacing.xs,
  },
  chip: {
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
  },
  chipText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.medium,
  },
  folderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  folderBarName: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  folderBarActions: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  folderBarBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  folderBarBtnText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
  },
  centerBox: {
    padding: Spacing.xxxl,
    alignItems: 'center',
  },
  emptyState: {
    borderWidth: 1,
    padding: Spacing.xxl,
    alignItems: 'center',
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
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  cardFull: {
    width: '100%',
  },
  cardHalf: {
    width: '48.8%',
  },
  cardThird: {
    width: '32.2%',
  },
});
