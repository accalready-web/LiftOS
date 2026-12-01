import type { EquipmentType, MuscleGroup } from '@/types/database';

export interface OptionItem<T extends string> {
  value: T;
  label: string;
}

export const MUSCLE_GROUPS: OptionItem<MuscleGroup>[] = [
  { value: 'core', label: 'Abdominals' },
  { value: 'biceps', label: 'Biceps' },
  { value: 'chest', label: 'Chest' },
  { value: 'forearms', label: 'Forearms' },
  { value: 'lats', label: 'Lats' },
  { value: 'lower_back', label: 'Lower Back' },
  { value: 'neck', label: 'Neck' },
  { value: 'shoulders', label: 'Shoulders' },
  { value: 'traps', label: 'Traps' },
  { value: 'triceps', label: 'Triceps' },
  { value: 'upper_back', label: 'Upper Back' },
  { value: 'abductors', label: 'Abductors' },
  { value: 'adductors', label: 'Adductors' },
  { value: 'calves', label: 'Calves' },
  { value: 'glutes', label: 'Glutes' },
  { value: 'hamstrings', label: 'Hamstrings' },
  { value: 'quads', label: 'Quadriceps' },
  { value: 'full_body', label: 'Full Body' },
  { value: 'cardio', label: 'Cardio' },
  { value: 'other', label: 'Other' },
];

export interface MuscleSection {
  title: string;
  muscles: OptionItem<MuscleGroup>[];
}

export const MUSCLE_SECTIONS: MuscleSection[] = [
  {
    title: 'Upper Body',
    muscles: MUSCLE_GROUPS.filter((m) =>
      [
        'core',
        'biceps',
        'chest',
        'forearms',
        'lats',
        'lower_back',
        'neck',
        'shoulders',
        'traps',
        'triceps',
        'upper_back',
      ].includes(m.value),
    ),
  },
  {
    title: 'Lower Body',
    muscles: MUSCLE_GROUPS.filter((m) =>
      [
        'abductors',
        'adductors',
        'calves',
        'glutes',
        'hamstrings',
        'quads',
      ].includes(m.value),
    ),
  },
  {
    title: 'Other & Conditioning',
    muscles: MUSCLE_GROUPS.filter((m) =>
      ['full_body', 'cardio', 'other'].includes(m.value),
    ),
  },
];

export const EQUIPMENT_TYPES: OptionItem<EquipmentType>[] = [
  { value: 'barbell', label: 'Barbell' },
  { value: 'dumbbell', label: 'Dumbbell' },
  { value: 'cable', label: 'Cable' },
  { value: 'machine', label: 'Machine' },
  { value: 'bodyweight', label: 'Bodyweight' },
  { value: 'kettlebell', label: 'Kettlebell' },
  { value: 'bands', label: 'Bands' },
  { value: 'other', label: 'Other' },
];

const MUSCLE_LABEL_MAP = new Map(MUSCLE_GROUPS.map((m) => [m.value, m.label]));
const EQUIPMENT_LABEL_MAP = new Map(EQUIPMENT_TYPES.map((e) => [e.value, e.label]));

export function formatMuscleLabel(muscle: MuscleGroup): string {
  return MUSCLE_LABEL_MAP.get(muscle) ?? muscle;
}

export function formatEquipmentLabel(equipment: EquipmentType): string {
  return EQUIPMENT_LABEL_MAP.get(equipment) ?? equipment;
}
