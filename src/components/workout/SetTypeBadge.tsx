import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import {
  FontSize,
  FontWeight,
  getColors,
  Layout,
  SetTypeBadgeColors,
  type SetType,
} from '@/constants/theme';
import { useSettingsStore } from '@/stores/useSettingsStore';

interface SetTypeBadgeProps {
  setType: SetType;
  setNumber: number;
  onPress: () => void;
}

export function SetTypeBadge({
  setType,
  setNumber,
  onPress,
}: SetTypeBadgeProps) {
  const theme = useSettingsStore((s) => s.theme);
  const colors = getColors(theme);
  const badgeConfig = SetTypeBadgeColors[setType];

  const isNormal = setType === 'normal';
  const label = isNormal ? String(setNumber) : badgeConfig.label;
  const textColor = isNormal ? colors.textPrimary : badgeConfig.text;
  const bgColor = isNormal ? colors.surfaceElevated : badgeConfig.bg;

  return (
    <Pressable
      onPress={onPress}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={`Set ${setNumber}, type ${setType}. Tap to change type.`}
      style={({ pressed }) => [
        styles.badge,
        {
          backgroundColor: bgColor,
          borderRadius: Layout.radius.sm,
          opacity: pressed ? 0.75 : 1,
        },
      ]}
    >
      <Text style={[styles.label, { color: textColor }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badge: {
    minWidth: 36,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  label: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    fontVariant: ['tabular-nums'],
  },
});
