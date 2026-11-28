import type { WeightUnit } from '@/types/settings';

export interface PlateCount {
  weight: number;
  count: number;
}

export interface PlateCalculationResult {
  targetWeight: number;
  barbellWeight: number;
  perSide: PlateCount[];
  achievedWeight: number;
  remainderPerSide: number;
  isExact: boolean;
}

export interface PlateVisual {
  color: string;
  textColor: string;
  height: number;
  width: number;
}

/**
 * Calculate how many plates of each denomination are needed per side
 * of a barbell to reach `targetWeight`.
 */
export function calculatePlatesPerSide(
  targetWeight: number,
  barbellWeight: number,
  availablePlates: number[],
): PlateCalculationResult {
  const safeTarget = Number.isFinite(targetWeight) ? Math.max(0, targetWeight) : 0;
  const safeBar = Number.isFinite(barbellWeight) ? Math.max(0, barbellWeight) : 0;

  if (safeTarget <= safeBar) {
    return {
      targetWeight: safeTarget,
      barbellWeight: safeBar,
      perSide: [],
      achievedWeight: safeBar,
      remainderPerSide: 0,
      isExact: safeTarget === safeBar,
    };
  }

  // Use centi-units (× 100) to avoid floating point precision issues (e.g. 1.25 kg)
  const sortedPlates = [...availablePlates]
    .filter((p) => Number.isFinite(p) && p > 0)
    .sort((a, b) => b - a);

  let remainingCenti = Math.round(((safeTarget - safeBar) / 2) * 100);
  const perSide: PlateCount[] = [];
  let loadedPerSideCenti = 0;

  for (const plate of sortedPlates) {
    const plateCenti = Math.round(plate * 100);
    if (plateCenti <= 0 || remainingCenti < plateCenti) continue;

    const count = Math.floor(remainingCenti / plateCenti);
    if (count > 0) {
      perSide.push({ weight: plate, count });
      loadedPerSideCenti += count * plateCenti;
      remainingCenti -= count * plateCenti;
    }
  }

  const achievedWeight =
    Math.round((safeBar + (loadedPerSideCenti * 2) / 100) * 100) / 100;
  const remainderPerSide = Math.round((remainingCenti / 100) * 100) / 100;

  return {
    targetWeight: safeTarget,
    barbellWeight: safeBar,
    perSide,
    achievedWeight,
    remainderPerSide,
    isExact: remainingCenti === 0,
  };
}

/**
 * Standard IPF-inspired plate colors and relative dimensions for visual display.
 */
export function getPlateVisual(weight: number, unit: WeightUnit): PlateVisual {
  if (unit === 'kg') {
    if (weight >= 25) return { color: '#EF4444', textColor: '#FFFFFF', height: 92, width: 22 };
    if (weight >= 20) return { color: '#3B82F6', textColor: '#FFFFFF', height: 92, width: 20 };
    if (weight >= 15) return { color: '#EAB308', textColor: '#111827', height: 82, width: 18 };
    if (weight >= 10) return { color: '#22C55E', textColor: '#FFFFFF', height: 72, width: 16 };
    if (weight >= 5) return { color: '#E2E8F0', textColor: '#0F172A', height: 58, width: 15 };
    if (weight >= 2.5) return { color: '#334155', textColor: '#FFFFFF', height: 48, width: 14 };
    return { color: '#94A3B8', textColor: '#0F172A', height: 40, width: 12 };
  }

  // lbs
  if (weight >= 45) return { color: '#3B82F6', textColor: '#FFFFFF', height: 92, width: 22 };
  if (weight >= 35) return { color: '#EAB308', textColor: '#111827', height: 84, width: 20 };
  if (weight >= 25) return { color: '#22C55E', textColor: '#FFFFFF', height: 76, width: 18 };
  if (weight >= 10) return { color: '#E2E8F0', textColor: '#0F172A', height: 62, width: 16 };
  if (weight >= 5) return { color: '#334155', textColor: '#FFFFFF', height: 50, width: 14 };
  return { color: '#94A3B8', textColor: '#0F172A', height: 40, width: 12 };
}
