import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Calculator, X } from 'lucide-react-native';

import {
  FontSize,
  FontWeight,
  getColors,
  Layout,
  Spacing,
} from '@/constants/theme';
import { useSettingsStore } from '@/stores/useSettingsStore';
import type { WeightUnit } from '@/types/settings';
import {
  calculatePlatesPerSide,
  getPlateVisual,
} from '@/utils/plateCalculator';

interface PlateCalculatorModalProps {
  visible: boolean;
  initialWeight?: string;
  initialUnit?: WeightUnit;
  onClose: () => void;
  onApplyWeight?: (weight: string) => void;
}

export function PlateCalculatorModal({
  visible,
  initialWeight = '',
  initialUnit,
  onClose,
  onApplyWeight,
}: PlateCalculatorModalProps) {
  const theme = useSettingsStore((s) => s.theme);
  const defaultUnit = useSettingsStore((s) => s.defaultWeightUnit);
  const barbellWeightKg = useSettingsStore((s) => s.barbellWeightKg);
  const barbellWeightLbs = useSettingsStore((s) => s.barbellWeightLbs);
  const availablePlatesKg = useSettingsStore((s) => s.availablePlatesKg);
  const availablePlatesLbs = useSettingsStore((s) => s.availablePlatesLbs);
  const colors = getColors(theme);

  const [unit, setUnit] = useState<WeightUnit>(initialUnit ?? defaultUnit);
  const [targetInput, setTargetInput] = useState(initialWeight || '60');
  const [barbellInput, setBarbellInput] = useState(String(barbellWeightKg));

  useEffect(() => {
    if (!visible) return;
    const activeUnit = initialUnit ?? defaultUnit;
    setUnit(activeUnit);
    setBarbellInput(
      String(activeUnit === 'kg' ? barbellWeightKg : barbellWeightLbs),
    );
    if (initialWeight && parseFloat(initialWeight) > 0) {
      setTargetInput(initialWeight);
    } else {
      setTargetInput(activeUnit === 'kg' ? '60' : '135');
    }
  }, [
    visible,
    initialWeight,
    initialUnit,
    defaultUnit,
    barbellWeightKg,
    barbellWeightLbs,
  ]);

  const handleSwitchUnit = (nextUnit: WeightUnit) => {
    if (nextUnit === unit) return;
    setUnit(nextUnit);
    setBarbellInput(
      String(nextUnit === 'kg' ? barbellWeightKg : barbellWeightLbs),
    );
  };

  const targetNum = parseFloat(targetInput) || 0;
  const barbellNum = parseFloat(barbellInput) || 0;
  const availablePlates =
    unit === 'kg' ? availablePlatesKg : availablePlatesLbs;

  const result = useMemo(
    () => calculatePlatesPerSide(targetNum, barbellNum, availablePlates),
    [targetNum, barbellNum, availablePlates],
  );

  const barbellPresets = unit === 'kg' ? [20, 15, 10] : [45, 35, 15];

  const visualPlates = useMemo(() => {
    const items: { key: string; weight: number }[] = [];
    result.perSide.forEach((p) => {
      for (let i = 0; i < p.count; i += 1) {
        items.push({ key: `${p.weight}-${i}`, weight: p.weight });
      }
    });
    return items;
  }, [result.perSide]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: Layout.radius.xl,
            },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Calculator size={20} color={colors.primary} />
              <Text style={[styles.title, { color: colors.textPrimary }]}>
                Plate Calculator
              </Text>
            </View>
            <Pressable onPress={onClose} hitSlop={8}>
              <X size={22} color={colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Unit Toggle */}
            <View style={styles.unitRow}>
              {(['kg', 'lbs'] as const).map((u) => {
                const active = unit === u;
                return (
                  <Pressable
                    key={u}
                    onPress={() => handleSwitchUnit(u)}
                    style={[
                      styles.unitBtn,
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
                        styles.unitBtnText,
                        { color: active ? '#FFFFFF' : colors.textSecondary },
                      ]}
                    >
                      {u.toUpperCase()}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Target Weight Input */}
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
              Target Weight ({unit})
            </Text>
            <View style={styles.targetRow}>
              <Pressable
                onPress={() =>
                  setTargetInput(
                    String(Math.max(0, targetNum - (unit === 'kg' ? 2.5 : 5))),
                  )
                }
                style={[
                  styles.stepBtn,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text style={[styles.stepText, { color: colors.textPrimary }]}>
                  -{unit === 'kg' ? '2.5' : '5'}
                </Text>
              </Pressable>

              <TextInput
                value={targetInput}
                onChangeText={setTargetInput}
                keyboardType="decimal-pad"
                selectTextOnFocus
                style={[
                  styles.targetInput,
                  {
                    color: colors.textPrimary,
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              />

              <Pressable
                onPress={() =>
                  setTargetInput(
                    String(targetNum + (unit === 'kg' ? 2.5 : 5)),
                  )
                }
                style={[
                  styles.stepBtn,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text style={[styles.stepText, { color: colors.textPrimary }]}>
                  +{unit === 'kg' ? '2.5' : '5'}
                </Text>
              </Pressable>
            </View>

            {/* Barbell Weight Presets */}
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
              Barbell Weight ({unit})
            </Text>
            <View style={styles.presetRow}>
              {barbellPresets.map((preset) => {
                const active = barbellNum === preset;
                return (
                  <Pressable
                    key={preset}
                    onPress={() => setBarbellInput(String(preset))}
                    style={[
                      styles.presetChip,
                      {
                        backgroundColor: active
                          ? `${colors.primary}22`
                          : colors.surfaceElevated,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.presetText,
                        { color: active ? colors.primary : colors.textPrimary },
                      ]}
                    >
                      {preset} {unit}
                    </Text>
                  </Pressable>
                );
              })}

              <TextInput
                value={barbellInput}
                onChangeText={setBarbellInput}
                keyboardType="decimal-pad"
                selectTextOnFocus
                style={[
                  styles.barbellCustomInput,
                  {
                    color: colors.textPrimary,
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              />
            </View>

            {/* Visual Barbell Preview (One Side) */}
            <View
              style={[
                styles.visualBox,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text
                style={[styles.visualCaption, { color: colors.textSecondary }]}
              >
                Per Side ({result.achievedWeight} {unit} total)
              </Text>

              <View style={styles.barbellRow}>
                {/* Bar shaft */}
                <View style={styles.barShaft} />
                {/* Collar */}
                <View style={styles.barCollar} />
                {/* Plates */}
                {visualPlates.length === 0 ? (
                  <Text
                    style={[
                      styles.noPlatesText,
                      { color: colors.textSecondary },
                    ]}
                  >
                    Bar only
                  </Text>
                ) : (
                  visualPlates.map((item) => {
                    const v = getPlateVisual(item.weight, unit);
                    return (
                      <View
                        key={item.key}
                        style={[
                          styles.plateBlock,
                          {
                            backgroundColor: v.color,
                            height: v.height,
                            width: v.width,
                          },
                        ]}
                      >
                        <Text
                          style={[styles.plateLabel, { color: v.textColor }]}
                          numberOfLines={1}
                        >
                          {item.weight}
                        </Text>
                      </View>
                    );
                  })
                )}
                {/* Sleeve tip */}
                <View style={styles.barSleeveTip} />
              </View>
            </View>

            {/* Breakdown List */}
            <View style={styles.breakdown}>
              {result.perSide.length === 0 ? (
                <Text
                  style={[
                    styles.breakdownEmpty,
                    { color: colors.textSecondary },
                  ]}
                >
                  {targetNum < barbellNum
                    ? `Target is below barbell weight (${barbellNum} ${unit}).`
                    : 'No plates needed.'}
                </Text>
              ) : (
                result.perSide.map((p) => {
                  const v = getPlateVisual(p.weight, unit);
                  return (
                    <View
                      key={p.weight}
                      style={[
                        styles.breakdownRow,
                        { borderBottomColor: colors.border },
                      ]}
                    >
                      <View style={styles.breakdownLeft}>
                        <View
                          style={[
                            styles.colorDot,
                            { backgroundColor: v.color },
                          ]}
                        />
                        <Text
                          style={[
                            styles.breakdownWeight,
                            { color: colors.textPrimary },
                          ]}
                        >
                          {p.weight} {unit}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.breakdownCount,
                          { color: colors.primary },
                        ]}
                      >
                        × {p.count} per side
                      </Text>
                    </View>
                  );
                })
              )}

              {!result.isExact && result.remainderPerSide > 0 && (
                <Text style={[styles.remainderNote, { color: colors.warning }]}>
                  Closest achievable: {result.achievedWeight} {unit} (short by{' '}
                  {result.remainderPerSide} {unit} per side with available
                  plates)
                </Text>
              )}
            </View>
          </ScrollView>

          {/* Footer Actions */}
          <View style={styles.footer}>
            <Pressable
              onPress={onClose}
              style={[
                styles.closeBtn,
                { borderColor: colors.border, borderRadius: Layout.radius.md },
              ]}
            >
              <Text style={[styles.closeBtnText, { color: colors.textPrimary }]}>
                Close
              </Text>
            </Pressable>

            {onApplyWeight && (
              <Pressable
                onPress={() => {
                  onApplyWeight(String(result.achievedWeight));
                  onClose();
                }}
                style={[
                  styles.applyBtn,
                  {
                    backgroundColor: colors.primary,
                    borderRadius: Layout.radius.md,
                  },
                ]}
              >
                <Text style={styles.applyBtnText}>
                  Use {result.achievedWeight} {unit}
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '90%',
    borderWidth: 1,
    padding: Spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  title: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
  unitRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  unitBtn: {
    flex: 1,
    height: 36,
    borderRadius: Layout.radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unitBtnText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  fieldLabel: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    marginBottom: Spacing.xs,
  },
  targetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  stepBtn: {
    height: 44,
    paddingHorizontal: Spacing.md,
    borderRadius: Layout.radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    fontVariant: ['tabular-nums'],
  },
  targetInput: {
    flex: 1,
    height: 44,
    borderRadius: Layout.radius.md,
    borderWidth: 1,
    textAlign: 'center',
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    fontVariant: ['tabular-nums'],
  },
  presetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: Spacing.lg,
  },
  presetChip: {
    height: 36,
    paddingHorizontal: Spacing.md,
    borderRadius: Layout.radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
  },
  barbellCustomInput: {
    width: 58,
    height: 36,
    borderRadius: Layout.radius.sm,
    borderWidth: 1,
    textAlign: 'center',
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    marginLeft: 'auto',
  },
  visualBox: {
    borderWidth: 1,
    borderRadius: Layout.radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  visualCaption: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  barbellRow: {
    height: 100,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  barShaft: {
    width: 34,
    height: 10,
    backgroundColor: '#64748B',
    borderTopLeftRadius: 4,
    borderBottomLeftRadius: 4,
  },
  barCollar: {
    width: 8,
    height: 24,
    backgroundColor: '#94A3B8',
    borderRadius: 2,
  },
  barSleeveTip: {
    width: 18,
    height: 14,
    backgroundColor: '#64748B',
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
  },
  plateBlock: {
    borderRadius: 3,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 1,
  },
  plateLabel: {
    fontSize: 9,
    fontWeight: FontWeight.bold,
  },
  noPlatesText: {
    fontSize: FontSize.xs,
    paddingHorizontal: Spacing.sm,
  },
  breakdown: {
    marginBottom: Spacing.md,
  },
  breakdownEmpty: {
    fontSize: FontSize.sm,
    textAlign: 'center',
    paddingVertical: Spacing.sm,
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  breakdownLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  colorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  breakdownWeight: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  breakdownCount: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  remainderNote: {
    fontSize: FontSize.xs,
    marginTop: Spacing.sm,
    textAlign: 'center',
  },
  footer: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  closeBtn: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  applyBtn: {
    flex: 1.5,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyBtnText: {
    color: '#FFFFFF',
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
});
