import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';
import type { Settings } from './model';
import { buildReminders } from './plan';

export { expectedBy } from './plan';

const CHANNEL = 'sipp-promemoria';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function askNotificationPermission(): Promise<boolean> {
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/**
 * Un promemoria ogni volta che "tocca" bere (vedi plan.ts). Ogni sorso registrato
 * riprogramma tutto: il conto riparte dall'ultimo bicchiere e, a obiettivo raggiunto,
 * per oggi non arriva più niente. iOS tiene al massimo 64 notifiche in coda.
 */
export async function syncReminders(s: Settings, goal: number, totalToday: number, lastDrinkT: number | null, streak = 0) {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!s.reminders || !s.onboarded) return;
    if (!(await Notifications.getPermissionsAsync()).granted) return;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: 'Promemoria Sipp',
        importance: AndroidImportance.HIGH,
      });
    }
    for (const r of buildReminders(new Date(), s, goal, totalToday, lastDrinkT, { streak })) {
      await Notifications.scheduleNotificationAsync({
        content: { title: r.title, body: r.body, data: r.recap ? { type: 'recap' } : {} },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.date, channelId: CHANNEL },
      });
    }
  } catch {
    // notifiche non disponibili (es. Expo Go): l'app funziona comunque
  }
}

/** Toccando la notifica del riepilogo si apre direttamente il pannello. */
export function onRecapOpened(cb: () => void): () => void {
  const sub = Notifications.addNotificationResponseReceivedListener((res) => {
    if (res.notification.request.content.data?.type === 'recap') cb();
  });
  return () => sub.remove();
}

export type TestResult = 'ok' | 'denied' | 'unsupported' | 'ios-home';

/** Notifica di prova: arriva dopo 3 secondi, anche ad app chiusa. */
export async function sendTestNotification(): Promise<TestResult> {
  if (!(await askNotificationPermission())) return 'denied';
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Promemoria Sipp', importance: AndroidImportance.HIGH });
  }
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Funziona 💧', body: 'Da ora ti ricordiamo noi quando bere.' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 3, channelId: CHANNEL },
  });
  return 'ok';
}
