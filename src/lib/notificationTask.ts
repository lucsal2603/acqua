import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { dayKey } from './dates';
import { computeGoal } from './goal';
import { cleanLog, migrateSettings, sumDay } from './model';
import { handleActionInBackground, pullPendingDrinks, PENDING_KEY, syncReminders } from './reminders';

/**
 * Task in background per i tasti delle notifiche. Va definito presto, a livello di modulo
 * (doc Expo: registerTaskAsync). Su Android gira anche ad app chiusa quando si tocca un'azione.
 */
const TASK = 'sipp-notification-actions';

if (Platform.OS === 'android') {
  TaskManager.defineTask<Notifications.NotificationTaskPayload>(TASK, async ({ data }) => {
    if (!data || !('actionIdentifier' in data)) return;
    const d = await handleActionInBackground(data as Notifications.NotificationResponse);
    if (!d) return;
    // riprogramma i promemoria come se l'app fosse aperta: il prossimo parte da adesso
    try {
      const [s, l] = await Promise.all([AsyncStorage.getItem('sipp.v2.settings'), AsyncStorage.getItem('sipp.v2.log')]);
      const settings = migrateSettings(s ? JSON.parse(s) : {});
      const log = cleanLog(l ? JSON.parse(l) : {});
      const pending = JSON.parse((await AsyncStorage.getItem(PENDING_KEY)) ?? '[]') as { ml: number; t: number }[];
      const k = dayKey();
      const total = sumDay(log[k]) + pending.filter((x) => dayKey(new Date(x.t)) === k).reduce((a, x) => a + x.ml, 0);
      const goal = settings.manualGoal ?? computeGoal(settings.sex, settings.activity, settings.needs).total;
      await syncReminders(settings, goal, total, d.t);
    } catch {}
  });
  Notifications.registerTaskAsync(TASK).catch(() => {});
}

export { pullPendingDrinks };
