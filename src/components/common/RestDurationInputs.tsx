import React from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import {
  FontSize,
  FontWeight,
  getColors,
  Layout,
  Spacing,
} from '@/constants/theme';
import { useSettingsStore } from '@/stores/useSettingsStore';

export function formatRestClock(totalSeconds: number | null | undefined): string {
  const safe = Math.max(0, Math.round(totalSeconds ?? 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

interface RestDurationInputsProps {
  valueSeconds: string;
  defaultSeconds?: number;
  onChangeSeconds: (nextSeconds: string) => void;
  compact?: boolean;
}

/**
 * Two-field duration input (Minutes : Seconds) that reads/writes
 * total seconds as a string.
 */
export function RestDurationInputs({
  valueSeconds,
  defaultSeconds = 90,
  onChangeSeconds,
  compact = false,
}: RestDurationInputsProps) {
  const theme = useSettingsStore((s) => s.theme);
  const colors = getColors(theme);

  const trimmed = valueSeconds.trim();
  const hasValue = trimmed.length > 0;
  const parsedTotal = hasValue ? Math.max(0, parseInt(trimmed, 10) || 0) : 0;

  const minsValue = hasValue ? String(Math.floor(parsedTotal / 60)) : '';
  const secsValue = hasValue ? String(parsedTotal % 60) : '';

  const defaultMins = String(Math.floor(Math.max(0, defaultSeconds) / 60));
  const defaultSecs = String(Math.max(0, defaultSeconds) % 60).padStart(2, '0');

  const handleChangeMin = (raw: string) => {
    const clean = raw.replace(/[^0-9]/g, '');
    if (clean === '' && secsValue === '') {
      onChangeSeconds('');
      return;
    }
    const nextMin = parseInt(clean || '0', 10) || 0;
    const currentSec = hasValue ? parsedTotal % 60 : 0;
    onChangeSeconds(String(nextMin * 60 + currentSec));
  };

  const handleChangeSec = (raw: string) => {
    const clean = raw.replace(/[^0-9]/g, '');
    if (clean === '' && minsValue === '') {
      onChangeSeconds('');
      return;
    }
    const nextSec = Math.min(59, parseInt(clean || '0', 10) || 0);
    const currentMin = hasValue ? Math.floor(parsedTotal / 60) : 0;
    onChangeSeconds(String(currentMin * 60 + nextSec));
  };

  const boxStyle = [
    compact ? styles.inputCompact : styles.input,
    {
      backgroundColor: colors.background,
      borderColor: colors.border,
      color: colors.textPrimary,
      borderRadius: Layout.radius.sm,
    },
  ];

  return (
    <View style={styles.row}>
      <TextInput
        value={minsValue}
        onChangeText={handleChangeMin}
        keyboardType="number-pad"
        placeholder={defaultMins}
        placeholderTextColor={colors.textSecondary}
        selectTextOnFocus
        multiline={false}
        scrollEnabled={false}
        maxLength={2}
        style={boxStyle}
      />
      <Text style={[styles.unit, { color: colors.textSecondary }]}>m</Text>
      <Text style={[styles.colon, { color: colors.textSecondary }]}>:</Text>
      <TextInput
        value={secsValue}
        onChangeText={handleChangeSec}
        keyboardType="number-pad"
        placeholder={defaultSecs}
        placeholderTextColor={colors.textSecondary}
        selectTextOnFocus
        multiline={false}
        scrollEnabled={false}
        maxLength={2}
        style={boxStyle}
      />
      <Text style={[styles.unit, { color: colors.textSecondary }]}>s</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  input: {
    width: 46,
    height: 42,
    borderWidth: 1,
    paddingVertical: 0,
    paddingHorizontal: 2,
    textAlign: 'center',
    textAlignVertical: 'center',
    includeFontPadding: false,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    fontVariant: ['tabular-nums'],
  },
  inputCompact: {
    width: 42,
    height: 38,
    borderWidth: 1,
    paddingVertical: 0,
    paddingHorizontal: 2,
    textAlign: 'center',
    textAlignVertical: 'center',
    includeFontPadding: false,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    fontVariant: ['tabular-nums'],
  },
  unit: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.medium,
  },
  colon: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    marginHorizontal: 1,
  },
});
