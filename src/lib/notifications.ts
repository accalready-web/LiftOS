import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

const REST_CHANNEL_ID = 'rest-timer';

let handlerConfigured = false;

export function configureNotifications(): void {
  if (Platform.OS === 'web' || handlerConfigured) return;
  handlerConfigured = true;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export async function ensureNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') {
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      window.Notification.permission === 'default'
    ) {
      try {
        const perm = await window.Notification.requestPermission();
        return perm === 'granted';
      } catch {
        return false;
      }
    }
    return (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      window.Notification.permission === 'granted'
    );
  }

  configureNotifications();

  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(REST_CHANNEL_ID, {
        name: 'Rest Timer',
        importance: Notifications.AndroidImportance.HIGH,
        sound: 'default',
        vibrationPattern: [0, 250, 150, 250],
        enableVibrate: true,
      });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    if (existingStatus === 'granted') return true;

    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
}

export async function scheduleRestNotification(
  secondsFromNow: number,
  exerciseName?: string,
): Promise<string | null> {
  if (Platform.OS === 'web') {
    return null;
  }

  try {
    const hasPermission = await ensureNotificationPermissions();
    if (!hasPermission) return null;

    const safeSeconds = Math.max(1, Math.ceil(secondsFromNow));
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Rest Complete',
        body: exerciseName
          ? `Time for your next set of ${exerciseName}`
          : 'Time for your next set!',
        sound: 'default',
        ...(Platform.OS === 'android' ? { channelId: REST_CHANNEL_ID } : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: safeSeconds,
      },
    });

    return id;
  } catch {
    return null;
  }
}

export async function cancelScheduledNotification(
  notificationId: string | null | undefined,
): Promise<void> {
  if (Platform.OS === 'web' || !notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // Ignore if already delivered or cancelled
  }
}

/**
 * Play a gentle 2-tone chime via Web Audio API and show a browser notification
 * when running on Expo Web.
 */
export function triggerWebRestCompleteAlert(exerciseName?: string): void {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      const playTone = (freq: number, startOffset: number, duration: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + startOffset);
        gain.gain.setValueAtTime(0.18, now + startOffset);
        gain.gain.exponentialRampToValueAtTime(
          0.001,
          now + startOffset + duration,
        );
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + startOffset);
        osc.stop(now + startOffset + duration);
      };

      playTone(660, 0, 0.16);
      playTone(880, 0.18, 0.24);
    }
  } catch {
    // Ignore audio context autoplay restrictions
  }

  if (
    'Notification' in window &&
    window.Notification.permission === 'granted'
  ) {
    try {
      new window.Notification('Rest Complete', {
        body: exerciseName
          ? `Time for your next set of ${exerciseName}`
          : 'Time for your next set!',
      });
    } catch {
      // Ignore browser notification errors
    }
  }
}
