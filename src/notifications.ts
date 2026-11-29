import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import type { Settings } from './storage';

const MESSAGES = [
  'È ora di bere un bicchiere d’acqua 💧',
  'Un sorso adesso e il tuo corpo ti ringrazia 🙂',
  'Pausa acqua! Tieni il ritmo verso il tuo obiettivo 🎯',
  'Hai bevuto di recente? Prendi un bicchiere 🥤',
];

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function askPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const req = await Notifications.requestPermissionsAsync();
  return req.granted;
}

/** Programma un promemoria giornaliero ogni N ore tra sveglia e sonno. */
export async function scheduleReminders(s: Settings): Promise<void> {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!s.remindersOn) return;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('promemoria', {
      name: 'Promemoria acqua',
      importance: AndroidImportance.HIGH,
    });
  }

  let i = 0;
  for (let h = s.wakeHour + s.intervalHours; h < s.sleepHour; h += s.intervalHours) {
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Acqua', body: MESSAGES[i++ % MESSAGES.length] },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: h,
        minute: 0,
        channelId: 'promemoria',
      },
    });
  }
}
