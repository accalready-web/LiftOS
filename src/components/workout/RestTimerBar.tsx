import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Timer, X } from 'lucide-react-native';

import {
  FontSize,
  FontWeight,
  getColors,
  Layout,
  Spacing,
} from '@/constants/theme';
import { formatDuration } from '@/services/workoutService';
import { useSettingsStore } from '@/stores/useSettingsStore';

interface RestTimerBarProps {
  restEndAt: number | null;
  totalSeconds: number | null;
  onAdjust: (deltaSeconds: number) => void;
  onSkip: () => void;
  onComplete: () => void;
}

export function RestTimerBar({
  restEndAt,
  totalSeconds,
  onAdjust,
  onSkip,
  onComplete,
}: RestTimerBarProps) {
  const theme = useSettingsStore((s) => s.theme);
  const colors = getColors(theme);

  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const completedRef = useRef(false);

  useEffect(() => {
    if (!restEndAt) {
      setRemainingSeconds(0);
      completedRef.current = false;
      return;
    }

    completedRef.current = false;

    const tick = () => {
      const diffMs = restEndAt - Date.now();
      if (diffMs <= 0) {
        setRemainingSeconds(0);
        if (!completedRef.current) {
          completedRef.current = true;
          onComplete();
        }
        return;
      }
      setRemainingSeconds(Math.ceil(diffMs / 1000));
    };

    tick();
    const interval = setInterval(tick, 250);
    return () => clearInterval(interval);
  }, [restEndAt, onComplete]);

  if (!restEndAt || remainingSeconds <= 0) {
    return null;
  }

  const denominator = Math.max(1, totalSeconds ?? remainingSeconds);
  const progress = Math.min(1, Math.max(0, remainingSeconds / denominator));

  return (
    <View
      style={[
        styles.wrapper,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
      ]}
    >
      {/* Progress Track */}
      <View
        style={[
          styles.progressTrack,
          { backgroundColor: colors.surfaceElevated },
        ]}
      >
        <View
          style={[
            styles.progressFill,
            {
              backgroundColor: colors.primary,
              width: `${Math.round(progress * 100)}%`,
            },
          ]}
        />
      </View>

      <View style={styles.content}>
        <View style={styles.left}>
          <Timer size={18} color={colors.primary} />
          <View>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Rest Timer
            </Text>
            <Text style={[styles.timeText, { color: colors.textPrimary }]}>
              {formatDuration(remainingSeconds)}
            </Text>
          </View>
        </View>

        <View style={styles.actions}>
          <Pressable
            onPress={() => onAdjust(-15)}
            style={({ pressed }) => [
              styles.adjustBtn,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Text style={[styles.adjustText, { color: colors.textPrimary }]}>
              -15s
            </Text>
          </Pressable>

          <Pressable
            onPress={() => onAdjust(15)}
            style={({ pressed }) => [
              styles.adjustBtn,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Text style={[styles.adjustText, { color: colors.textPrimary }]}>
              +15s
            </Text>
          </Pressable>

          <Pressable
            onPress={onSkip}
            style={({ pressed }) => [
              styles.skipBtn,
              {
                backgroundColor: colors.primary,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <X size={14} color="#FFFFFF" />
            <Text style={styles.skipText}>Skip</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderTopWidth: 1,
    width: '100%',
    alignItems: 'center',
  },
  progressTrack: {
    width: '100%',
    height: 3,
  },
  progressFill: {
    height: '100%',
  },
  content: {
    width: '100%',
    maxWidth: Layout.workoutMaxWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  label: {
    fontSize: 10,
    fontWeight: FontWeight.semibold,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  timeText: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    fontVariant: ['tabular-nums'],
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  adjustBtn: {
    height: 36,
    paddingHorizontal: Spacing.md,
    borderRadius: Layout.radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adjustText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    fontVariant: ['tabular-nums'],
  },
  skipBtn: {
    height: 36,
    paddingHorizontal: Spacing.md,
    borderRadius: Layout.radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  skipText: {
    color: '#FFFFFF',
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
});
