import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Pause, Play } from 'lucide-react-native';

import { EXERCISE_VIDEOS } from '@/constants/exerciseVideos';
import {
  FontSize,
  FontWeight,
  getColors,
  Layout,
  Spacing,
} from '@/constants/theme';
import { useSettingsStore } from '@/stores/useSettingsStore';
import type { Exercise } from '@/types/database';
import { MuscleGroupIcon } from './MuscleGroupIcon';

function resolveWebVideoUri(assetModule: unknown): string | null {
  if (!assetModule) return null;
  if (typeof assetModule === 'string') return assetModule;
  if (typeof assetModule === 'object') {
    const obj = assetModule as Record<string, unknown>;
    if (typeof obj.uri === 'string') return obj.uri;
    if (typeof obj.default === 'string') return obj.default;
  }
  return null;
}

interface ExerciseMotionPreviewProps {
  exercise: Exercise;
}

/**
 * Displays a side-by-side 3D anatomical muscle target (offline) and
 * either a looping local MP4 motion video (when mapped in `EXERCISE_VIDEOS`)
 * or 2-frame real exercise demonstration photos (`media_url`).
 */
export function ExerciseMotionPreview({ exercise }: ExerciseMotionPreviewProps) {
  const theme = useSettingsStore((s) => s.theme);
  const colors = getColors(theme);
  const [isPlaying, setIsPlaying] = useState(true);
  const [frameIndex, setFrameIndex] = useState<0 | 1>(0);
  const [imageError, setImageError] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const localVideoAsset = EXERCISE_VIDEOS[exercise.id];
  const webVideoUri = useMemo(
    () => (Platform.OS === 'web' ? resolveWebVideoUri(localVideoAsset) : null),
    [localVideoAsset],
  );
  const hasVideo = Boolean(webVideoUri);

  const frames = useMemo(() => {
    if (hasVideo) return [];
    const url = exercise.media_url?.trim();
    if (!url) return [];
    if (url.endsWith('/0.jpg')) {
      return [url, url.replace(/\/0\.jpg$/, '/1.jpg')];
    }
    return [url];
  }, [exercise.media_url, hasVideo]);

  const hasTwoFrames = frames.length === 2;

  useEffect(() => {
    setImageError(false);
    setFrameIndex(0);
    setIsPlaying(true);
  }, [exercise.id, exercise.media_url]);

  useEffect(() => {
    if (!hasTwoFrames || !isPlaying) return;
    const timer = setInterval(() => {
      setFrameIndex((prev) => (prev === 0 ? 1 : 0));
    }, 1050);
    return () => clearInterval(timer);
  }, [hasTwoFrames, isPlaying]);

  useEffect(() => {
    if (Platform.OS !== 'web' || !videoRef.current) return;
    if (isPlaying) {
      void videoRef.current.play().catch(() => {});
    } else {
      videoRef.current.pause();
    }
  }, [isPlaying, webVideoUri]);

  const showPlayToggle = hasVideo || hasTwoFrames;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: Layout.radius.lg,
        },
      ]}
    >
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            Motion & Target Muscle
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {hasVideo
              ? 'วิดีโอสาธิตการเคลื่อนไหว (Loop)'
              : hasTwoFrames
                ? frameIndex === 0
                  ? 'จังหวะเริ่มต้น (Start Position)'
                  : 'จังหวะออกแรง (Peak / End)'
                : 'กล้ามเนื้อเป้าหมายและท่าทาง'}
          </Text>
        </View>

        {showPlayToggle ? (
          <Pressable
            onPress={() => setIsPlaying((p) => !p)}
            style={[
              styles.playBtn,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
                borderRadius: Layout.radius.full,
              },
            ]}
            accessibilityLabel={isPlaying ? 'Pause motion' : 'Play motion'}
          >
            {isPlaying ? (
              <Pause size={14} color={colors.textPrimary} />
            ) : (
              <Play size={14} color={colors.primary} />
            )}
          </Pressable>
        ) : null}
      </View>

      <View
        style={[
          styles.stage,
          {
            backgroundColor: colors.background,
            borderColor: colors.border,
            borderRadius: Layout.radius.md,
          },
        ]}
      >
        {/* Left: 3D Anatomical Muscle Target */}
        <View style={styles.anatomyCol}>
          <MuscleGroupIcon muscle={exercise.primary_muscle} size={76} />
          <Text style={styles.anatomyLabel}>Target Muscle</Text>
        </View>

        {/* Right: Video Motion OR 2-Frame Demo Photo */}
        <View style={styles.photoCol}>
          {hasVideo && webVideoUri ? (
            <View style={styles.photoFrame}>
              <video
                ref={videoRef}
                src={webVideoUri}
                autoPlay
                loop
                muted
                playsInline
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  display: 'block',
                }}
              />
            </View>
          ) : frames.length > 0 && !imageError ? (
            <View style={styles.photoFrame}>
              <Image
                source={{ uri: frames[frameIndex] ?? frames[0] }}
                style={styles.photoImage}
                resizeMode="cover"
                onError={() => setImageError(true)}
              />
              {hasTwoFrames ? (
                <View style={styles.stepPill}>
                  <Text style={styles.stepPillText}>
                    {frameIndex === 0 ? '1 / 2' : '2 / 2'}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : (
            <View
              style={[
                styles.placeholderBox,
                { backgroundColor: colors.surfaceElevated },
              ]}
            >
              <Text style={[styles.placeholderText, { color: colors.textSecondary }]}>
                {localVideoAsset
                  ? 'Video preview available on Web / expo-video'
                  : 'No demo media available'}
              </Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  headerLeft: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: FontSize.base,
    fontWeight: FontWeight.semibold,
  },
  subtitle: {
    fontSize: FontSize.xs,
  },
  playBtn: {
    width: 32,
    height: 32,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stage: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    padding: Spacing.md,
    gap: Spacing.md,
  },
  anatomyCol: {
    alignItems: 'center',
    gap: Spacing.xs,
  },
  anatomyLabel: {
    color: '#F97316',
    fontSize: 11,
    fontWeight: FontWeight.semibold,
  },
  photoCol: {
    flex: 1,
  },
  photoFrame: {
    width: '100%',
    height: 180,
    borderRadius: Layout.radius.md,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    position: 'relative',
  },
  photoImage: {
    width: '100%',
    height: '100%',
  },
  stepPill: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Layout.radius.full,
  },
  stepPillText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: FontWeight.semibold,
  },
  placeholderBox: {
    width: '100%',
    height: 180,
    borderRadius: Layout.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.md,
  },
  placeholderText: {
    fontSize: FontSize.xs,
    textAlign: 'center',
  },
});
