import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Image, type ImageSource } from 'expo-image';

import type { MuscleGroup } from '@/types/database';

const MUSCLE_IMAGES: Record<MuscleGroup, ImageSource> = {
  chest: require('../../../assets/muscles/chest.jpg'),
  back: require('../../../assets/muscles/back.jpg'),
  lats: require('../../../assets/muscles/lats.jpg'),
  upper_back: require('../../../assets/muscles/upper_back.jpg'),
  lower_back: require('../../../assets/muscles/lower_back.jpg'),
  traps: require('../../../assets/muscles/traps.jpg'),
  neck: require('../../../assets/muscles/neck.jpg'),
  shoulders: require('../../../assets/muscles/shoulders.jpg'),
  biceps: require('../../../assets/muscles/biceps.jpg'),
  triceps: require('../../../assets/muscles/triceps.jpg'),
  forearms: require('../../../assets/muscles/forearms.jpg'),
  core: require('../../../assets/muscles/core.jpg'),
  quads: require('../../../assets/muscles/quads.jpg'),
  abductors: require('../../../assets/muscles/abductors.jpg'),
  adductors: require('../../../assets/muscles/adductors.jpg'),
  hamstrings: require('../../../assets/muscles/hamstrings.jpg'),
  glutes: require('../../../assets/muscles/glutes.jpg'),
  calves: require('../../../assets/muscles/calves.jpg'),
  full_body: require('../../../assets/muscles/full_body.jpg'),
  cardio: require('../../../assets/muscles/full_body.jpg'),
  other: require('../../../assets/muscles/full_body.jpg'),
};

interface MuscleGroupIconProps {
  muscle: MuscleGroup;
  size?: number;
}

/**
 * Renders a circular realistic 3D anatomical thumbnail with the target
 * muscle highlighted in vibrant orange.
 */
export function MuscleGroupIcon({ muscle, size = 48 }: MuscleGroupIconProps) {
  return (
    <View
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
        },
      ]}
    >
      <Image
        source={MUSCLE_IMAGES[muscle] ?? MUSCLE_IMAGES.full_body}
        style={{ width: size, height: size, borderRadius: size / 2 }}
        contentFit="cover"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
