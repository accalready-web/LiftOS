import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Pause, Play } from 'lucide-react-native';
import { VideoView, useVideoPlayer, type VideoSource } from 'expo-video';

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

function NativeMotionVideo({
  source,
  isPlaying,
}: {
  source: VideoSource;
  isPlaying: boolean;
}) {
  const player = useVideoPlayer(source, (instance) => {
    instance.loop = true;
    instance.muted = true;
    instance.play();
  });

  useEffect(() => {
    if (isPlaying) {
      player.play();
    } else {
      player.pause();
    }
  }, [isPlaying, player]);

  return (
    <VideoView
      player={player}
      style={[styles.mediaContain, styles.videoCropEdge]}
      contentFit="contain"
      nativeControls={false}
      surfaceType="textureView"
    />
  );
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
  const [videoLoading, setVideoLoading] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const localVideoAsset = EXERCISE_VIDEOS[exercise.id];
  const webVideoUri = useMemo(
    () => (Platform.OS === 'web' ? resolveWebVideoUri(localVideoAsset) : null),
    [localVideoAsset],
  );
  const hasNativeVideo = Platform.OS !== 'web' && Boolean(localVideoAsset);
  const hasVideo = Boolean(webVideoUri) || hasNativeVideo;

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
    setVideoLoading(Boolean(webVideoUri));
  }, [exercise.id, exercise.media_url, webVideoUri]);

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

  if (!webVideoUri && !(hasNativeVideo && localVideoAsset) && (frames.length === 0 || imageError)) {
    return (
      <View
        style={[
          styles.placeholderBox,
          { backgroundColor: colors.surfaceElevated },
        ]}
      >
        <Text style={[styles.placeholderText, { color: colors.textSecondary }]}>
          No demo media available
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.fullStage}>
      {webVideoUri ? (
        <>
          <video
            key={webVideoUri}
            ref={videoRef}
            src={webVideoUri}
            preload="auto"
            autoPlay
            loop
            muted
            playsInline
            onLoadedData={() => setVideoLoading(false)}
            onCanPlay={() => setVideoLoading(false)}
            onError={() => setVideoLoading(false)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              display: 'block',
              transform: 'scale(1.06)',
            }}
          />
          {videoLoading ? (
            <View style={styles.loadingOverlay} pointerEvents="none">
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          ) : null}
        </>
      ) : hasNativeVideo && localVideoAsset ? (
        <NativeMotionVideo
          key={exercise.id}
          source={localVideoAsset as VideoSource}
          isPlaying={isPlaying}
        />
      ) : (
        <>
          <Image
            source={{ uri: frames[frameIndex] ?? frames[0] }}
            style={styles.mediaContain}
            resizeMode="contain"
            onError={() => setImageError(true)}
          />
          {hasTwoFrames ? (
            <View style={styles.stepPill}>
              <Text style={styles.stepPillText}>
                {frameIndex === 0 ? '1 / 2' : '2 / 2'}
              </Text>
            </View>
          ) : null}
        </>
      )}

      {hasVideo ? <View style={styles.topWhiteMask} pointerEvents="none" /> : null}

      {showPlayToggle ? (
        <Pressable
          onPress={() => setIsPlaying((p) => !p)}
          style={styles.playOverlayBtn}
          accessibilityLabel={isPlaying ? 'Pause motion' : 'Play motion'}
        >
          {isPlaying ? (
            <Pause size={15} color="#FFFFFF" />
          ) : (
            <Play size={15} color="#FFFFFF" />
          )}
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fullStage: {
    width: '100%',
    height: 240,
    backgroundColor: '#FFFFFF',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  mediaContain: {
    width: '100%',
    height: '100%',
  },
  videoCropEdge: {
    transform: [{ scale: 1.06 }],
  },
  topWhiteMask: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 10,
    backgroundColor: '#FFFFFF',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
  },
  playOverlayBtn: {
    position: 'absolute',
    top: Spacing.md,
    right: Spacing.md,
    width: 34,
    height: 34,
    borderRadius: Layout.radius.full,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepPill: {
    position: 'absolute',
    bottom: 8,
    right: 10,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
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
    height: 160,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.md,
  },
  placeholderText: {
    fontSize: FontSize.xs,
    textAlign: 'center',
  },
});
