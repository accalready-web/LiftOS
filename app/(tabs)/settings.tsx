import React, { useState } from 'react';
import {
  Alert,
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
  Download,
  LogIn,
  LogOut,
  Moon,
  RefreshCw,
  Sun,
  Upload,
  X,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  FontSize,
  FontWeight,
  getColors,
  Layout,
  Spacing,
} from '@/constants/theme';
import {
  exportAllDataAsJson,
  exportWorkoutsAsCsv,
  importFromCsv,
  importFromJson,
  shareOrDownloadExport,
} from '@/services/portabilityService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useSettingsStore } from '@/stores/useSettingsStore';

function showAlert(title: string, message: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.alert(`${title}\n${message}`);
  } else {
    Alert.alert(title, message);
  }
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const theme = useSettingsStore((s) => s.theme);
  const setTheme = useSettingsStore((s) => s.setTheme);
  const defaultWeightUnit = useSettingsStore((s) => s.defaultWeightUnit);
  const setDefaultWeightUnit = useSettingsStore((s) => s.setDefaultWeightUnit);
  const defaultRestSeconds = useSettingsStore((s) => s.defaultRestSeconds);
  const setDefaultRestSeconds = useSettingsStore(
    (s) => s.setDefaultRestSeconds,
  );
  const barbellWeightKg = useSettingsStore((s) => s.barbellWeightKg);
  const setBarbellWeightKg = useSettingsStore((s) => s.setBarbellWeightKg);
  const barbellWeightLbs = useSettingsStore((s) => s.barbellWeightLbs);
  const setBarbellWeightLbs = useSettingsStore((s) => s.setBarbellWeightLbs);
  const availablePlatesKg = useSettingsStore((s) => s.availablePlatesKg);
  const setAvailablePlatesKg = useSettingsStore((s) => s.setAvailablePlatesKg);
  const availablePlatesLbs = useSettingsStore((s) => s.availablePlatesLbs);
  const setAvailablePlatesLbs = useSettingsStore(
    (s) => s.setAvailablePlatesLbs,
  );
  const colors = getColors(theme);

  const session = useAuthStore((s) => s.session);
  const isLocalOnly = useAuthStore((s) => s.isLocalOnly);
  const syncStatus = useAuthStore((s) => s.syncStatus);
  const lastSyncedAt = useAuthStore((s) => s.lastSyncedAt);
  const syncError = useAuthStore((s) => s.syncError);
  const syncNow = useAuthStore((s) => s.syncNow);
  const signOut = useAuthStore((s) => s.signOut);
  const getActiveUserId = useAuthStore((s) => s.getActiveUserId);

  const [platesKgText, setPlatesKgText] = useState(
    availablePlatesKg.join(', '),
  );
  const [platesLbsText, setPlatesLbsText] = useState(
    availablePlatesLbs.join(', '),
  );
  const [importModalVisible, setImportModalVisible] = useState(false);
  const [importText, setImportText] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  const isSyncing = syncStatus === 'syncing';
  const canSync = Boolean(session?.user) && !isSyncing;

  const statusText =
    syncStatus === 'syncing'
      ? 'Syncing...'
      : syncStatus === 'synced'
        ? 'Synced'
        : syncStatus === 'error'
          ? 'Sync Error'
          : session
            ? 'Idle'
            : 'Local-Only (Offline)';

  const parsePlates = (raw: string): number[] =>
    raw
      .split(',')
      .map((s) => parseFloat(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0)
      .sort((a, b) => b - a);

  const handleExportJson = async () => {
    setIsBusy(true);
    try {
      const json = await exportAllDataAsJson(getActiveUserId());
      const dateTag = new Date().toISOString().slice(0, 10);
      await shareOrDownloadExport(
        `liftos-backup-${dateTag}.json`,
        json,
        'application/json',
      );
    } catch (err) {
      showAlert('Export Failed', String(err));
    } finally {
      setIsBusy(false);
    }
  };

  const handleExportCsv = async () => {
    setIsBusy(true);
    try {
      const csv = await exportWorkoutsAsCsv(getActiveUserId());
      const dateTag = new Date().toISOString().slice(0, 10);
      await shareOrDownloadExport(
        `liftos-workouts-${dateTag}.csv`,
        csv,
        'text/csv',
      );
    } catch (err) {
      showAlert('Export Failed', String(err));
    } finally {
      setIsBusy(false);
    }
  };

  const runImportContent = async (content: string) => {
    const trimmed = content.trim();
    if (!trimmed) return;
    setIsBusy(true);
    try {
      if (trimmed.startsWith('{')) {
        const res = await importFromJson(getActiveUserId(), trimmed);
        showAlert(
          'JSON Import Complete',
          `Imported ${res.importedWorkouts} workouts, ${res.importedRoutines} routines, ${res.importedExercises} custom exercises.`,
        );
      } else {
        const res = await importFromCsv(getActiveUserId(), trimmed);
        showAlert(
          'CSV Import Complete',
          `Imported ${res.importedWorkouts} workouts (${res.importedSets} sets).`,
        );
      }
      setImportModalVisible(false);
      setImportText('');
    } catch (err) {
      showAlert('Import Failed', err instanceof Error ? err.message : String(err));
    } finally {
      setIsBusy(false);
    }
  };

  const handlePickWebFile = () => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') {
      setImportModalVisible(true);
      return;
    }
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,.csv,application/json,text/csv';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          void runImportContent(reader.result);
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  const handleSignOut = async () => {
    await signOut();
    router.replace('/(auth)/login');
  };

  const restPresets = [60, 90, 120, 180];

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: colors.background, paddingTop: insets.top },
      ]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.column}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            Settings
          </Text>

          {/* Appearance */}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
              Appearance
            </Text>
            <View style={styles.segmentRow}>
              <Pressable
                onPress={() => setTheme('dark')}
                style={[
                  styles.segmentBtn,
                  {
                    backgroundColor:
                      theme === 'dark' ? colors.primary : colors.surfaceElevated,
                    borderColor:
                      theme === 'dark' ? colors.primary : colors.border,
                  },
                ]}
              >
                <Moon
                  size={15}
                  color={theme === 'dark' ? '#FFFFFF' : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.segmentText,
                    {
                      color:
                        theme === 'dark' ? '#FFFFFF' : colors.textSecondary,
                    },
                  ]}
                >
                  Dark
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setTheme('light')}
                style={[
                  styles.segmentBtn,
                  {
                    backgroundColor:
                      theme === 'light'
                        ? colors.primary
                        : colors.surfaceElevated,
                    borderColor:
                      theme === 'light' ? colors.primary : colors.border,
                  },
                ]}
              >
                <Sun
                  size={15}
                  color={theme === 'light' ? '#FFFFFF' : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.segmentText,
                    {
                      color:
                        theme === 'light' ? '#FFFFFF' : colors.textSecondary,
                    },
                  ]}
                >
                  Light
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Workout Defaults */}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
              Workout Defaults
            </Text>

            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Default Weight Unit
            </Text>
            <View style={styles.segmentRow}>
              {(['kg', 'lbs'] as const).map((unit) => {
                const active = defaultWeightUnit === unit;
                return (
                  <Pressable
                    key={unit}
                    onPress={() => setDefaultWeightUnit(unit)}
                    style={[
                      styles.segmentBtn,
                      {
                        backgroundColor: active
                          ? colors.primary
                          : colors.surfaceElevated,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        { color: active ? '#FFFFFF' : colors.textSecondary },
                      ]}
                    >
                      {unit.toUpperCase()}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Default Rest Timer
            </Text>
            <View style={styles.segmentRow}>
              {restPresets.map((sec) => {
                const active = defaultRestSeconds === sec;
                return (
                  <Pressable
                    key={sec}
                    onPress={() => setDefaultRestSeconds(sec)}
                    style={[
                      styles.segmentBtn,
                      {
                        backgroundColor: active
                          ? colors.primary
                          : colors.surfaceElevated,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        { color: active ? '#FFFFFF' : colors.textSecondary },
                      ]}
                    >
                      {sec}s
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Barbell & Plates */}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
              Barbell & Available Plates
            </Text>

            <View style={styles.twoCol}>
              <View style={styles.halfCol}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>
                  Barbell (kg)
                </Text>
                <TextInput
                  value={String(barbellWeightKg)}
                  onChangeText={(v) => {
                    const n = parseFloat(v);
                    if (Number.isFinite(n) && n >= 0) setBarbellWeightKg(n);
                  }}
                  keyboardType="decimal-pad"
                  style={[
                    styles.input,
                    {
                      color: colors.textPrimary,
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.border,
                    },
                  ]}
                />
              </View>

              <View style={styles.halfCol}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>
                  Barbell (lbs)
                </Text>
                <TextInput
                  value={String(barbellWeightLbs)}
                  onChangeText={(v) => {
                    const n = parseFloat(v);
                    if (Number.isFinite(n) && n >= 0) setBarbellWeightLbs(n);
                  }}
                  keyboardType="decimal-pad"
                  style={[
                    styles.input,
                    {
                      color: colors.textPrimary,
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.border,
                    },
                  ]}
                />
              </View>
            </View>

            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Available Plates (kg, comma-separated)
            </Text>
            <TextInput
              value={platesKgText}
              onChangeText={setPlatesKgText}
              onBlur={() => {
                const parsed = parsePlates(platesKgText);
                if (parsed.length > 0) {
                  setAvailablePlatesKg(parsed);
                  setPlatesKgText(parsed.join(', '));
                }
              }}
              style={[
                styles.input,
                {
                  color: colors.textPrimary,
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Available Plates (lbs, comma-separated)
            </Text>
            <TextInput
              value={platesLbsText}
              onChangeText={setPlatesLbsText}
              onBlur={() => {
                const parsed = parsePlates(platesLbsText);
                if (parsed.length > 0) {
                  setAvailablePlatesLbs(parsed);
                  setPlatesLbsText(parsed.join(', '));
                }
              }}
              style={[
                styles.input,
                {
                  color: colors.textPrimary,
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            />
          </View>

          {/* Cloud Sync */}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
              Cloud Sync
            </Text>
            <Text style={[styles.meta, { color: colors.textSecondary }]}>
              Status: {statusText}
            </Text>
            <Text style={[styles.meta, { color: colors.textSecondary }]}>
              Last synced:{' '}
              {lastSyncedAt ? new Date(lastSyncedAt).toLocaleString() : 'Never'}
            </Text>
            {syncError ? (
              <Text style={[styles.errorText, { color: colors.danger }]}>
                {syncError}
              </Text>
            ) : null}

            <Pressable
              onPress={() => void syncNow()}
              disabled={!canSync}
              style={[
                styles.actionBtn,
                {
                  backgroundColor: canSync
                    ? colors.primary
                    : colors.surfaceElevated,
                  opacity: canSync ? 1 : 0.6,
                },
              ]}
            >
              <RefreshCw
                size={16}
                color={canSync ? '#FFFFFF' : colors.textSecondary}
              />
              <Text
                style={[
                  styles.actionBtnText,
                  { color: canSync ? '#FFFFFF' : colors.textSecondary },
                ]}
              >
                {isSyncing ? 'Syncing...' : 'Sync Now'}
              </Text>
            </Pressable>
          </View>

          {/* Data Portability */}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
              Backup & Portability (JSON / CSV)
            </Text>
            <Text style={[styles.meta, { color: colors.textSecondary }]}>
              Export all LiftOS data as JSON, export workout history as CSV, or
              import from JSON / Hevy CSV.
            </Text>

            <View style={styles.segmentRow}>
              <Pressable
                onPress={() => void handleExportJson()}
                disabled={isBusy}
                style={[
                  styles.outlineActionBtn,
                  { borderColor: colors.border, backgroundColor: colors.surfaceElevated },
                ]}
              >
                <Download size={15} color={colors.textPrimary} />
                <Text
                  style={[styles.outlineBtnText, { color: colors.textPrimary }]}
                >
                  Export JSON
                </Text>
              </Pressable>

              <Pressable
                onPress={() => void handleExportCsv()}
                disabled={isBusy}
                style={[
                  styles.outlineActionBtn,
                  { borderColor: colors.border, backgroundColor: colors.surfaceElevated },
                ]}
              >
                <Download size={15} color={colors.textPrimary} />
                <Text
                  style={[styles.outlineBtnText, { color: colors.textPrimary }]}
                >
                  Export CSV
                </Text>
              </Pressable>
            </View>

            <Pressable
              onPress={handlePickWebFile}
              disabled={isBusy}
              style={[
                styles.outlineActionBtn,
                { borderColor: colors.primary, backgroundColor: `${colors.primary}15` },
              ]}
            >
              <Upload size={15} color={colors.primary} />
              <Text style={[styles.outlineBtnText, { color: colors.primary }]}>
                Import JSON / Hevy CSV
              </Text>
            </Pressable>
          </View>

          {/* Account */}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
              Account
            </Text>
            <Text style={[styles.meta, { color: colors.textSecondary }]}>
              {session?.user?.email
                ? `Signed in as ${session.user.email}`
                : isLocalOnly
                  ? 'Local-Only Offline Mode'
                  : 'Not signed in'}
            </Text>

            {session ? (
              <Pressable
                onPress={() => void handleSignOut()}
                style={[
                  styles.actionBtn,
                  { backgroundColor: colors.dangerMuted },
                ]}
              >
                <LogOut size={16} color={colors.danger} />
                <Text style={[styles.actionBtnText, { color: colors.danger }]}>
                  Log Out
                </Text>
              </Pressable>
            ) : (
              <Pressable
                onPress={() => router.push('/(auth)/login')}
                style={[styles.actionBtn, { backgroundColor: colors.primary }]}
              >
                <LogIn size={16} color="#FFFFFF" />
                <Text style={[styles.actionBtnText, { color: '#FFFFFF' }]}>
                  Sign In / Create Account
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      </ScrollView>

      {/* Paste Import Modal (Native / fallback) */}
      <Modal
        visible={importModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setImportModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
                Paste JSON or CSV
              </Text>
              <Pressable onPress={() => setImportModalVisible(false)}>
                <X size={20} color={colors.textSecondary} />
              </Pressable>
            </View>
            <TextInput
              value={importText}
              onChangeText={setImportText}
              placeholder="Paste LiftOS JSON backup or Hevy CSV contents here..."
              placeholderTextColor={colors.textSecondary}
              multiline
              style={[
                styles.pasteBox,
                {
                  color: colors.textPrimary,
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            />
            <Pressable
              onPress={() => void runImportContent(importText)}
              disabled={isBusy || !importText.trim()}
              style={[
                styles.actionBtn,
                {
                  backgroundColor: colors.primary,
                  opacity: isBusy || !importText.trim() ? 0.5 : 1,
                },
              ]}
            >
              <Text style={[styles.actionBtnText, { color: '#FFFFFF' }]}>
                {isBusy ? 'Importing...' : 'Import'}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxxxl,
    alignItems: 'center',
  },
  column: {
    width: '100%',
    maxWidth: 640,
    gap: Spacing.md,
  },
  title: {
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.bold,
    marginBottom: Spacing.xs,
  },
  card: {
    borderWidth: 1,
    borderRadius: Layout.radius.lg,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  cardTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
  label: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    marginTop: Spacing.xs,
  },
  meta: {
    fontSize: FontSize.sm,
  },
  errorText: {
    fontSize: FontSize.xs,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  segmentBtn: {
    flex: 1,
    height: 40,
    borderRadius: Layout.radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
  },
  segmentText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  twoCol: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  halfCol: {
    flex: 1,
    gap: Spacing.xs,
  },
  input: {
    height: 40,
    borderWidth: 1,
    borderRadius: Layout.radius.md,
    paddingHorizontal: Spacing.md,
    fontSize: FontSize.sm,
  },
  actionBtn: {
    height: 44,
    borderRadius: Layout.radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  actionBtnText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  outlineActionBtn: {
    flex: 1,
    height: 42,
    borderRadius: Layout.radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
  },
  outlineBtnText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 480,
    borderWidth: 1,
    borderRadius: Layout.radius.xl,
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pasteBox: {
    height: 180,
    borderWidth: 1,
    borderRadius: Layout.radius.md,
    padding: Spacing.md,
    fontSize: FontSize.xs,
    textAlignVertical: 'top',
  },
});
