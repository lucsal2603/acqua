import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { addDays } from './dates';
import { ml } from './format';
import type { Settings } from './model';

const CHANNEL = 'sipp-promemoria';
const MIN = 60_000;

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export async function askNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

const at = (base: Date, hour: number) => {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  d.setMinutes(Math.round(hour * 60));
  return d;
};

/** Quanto "dovresti" aver bevuto a un certo orario, con un ritmo lineare tra sveglia e sonno. */
export function expectedBy(t: Date, goal: number, s: Settings): number {
  const wake = at(t, s.wakeHour).getTime();
  const sleep = at(t, s.sleepHour).getTime();
  const f = Math.min(Math.max((t.getTime() - wake) / (sleep - wake), 0), 1);
  return goal * f;
}

/**
 * Promemoria intelligenti: per oggi si programmano notifiche solo negli orari in cui,
 * senza nuovi sorsi, saresti indietro rispetto al tuo ritmo. Ogni sorso registrato
 * riprogramma tutto, quindi se bevi abbastanza le notifiche non arrivano.
 * Per i giorni successivi restano pochi richiami leggeri, sostituiti appena apri l'app.
 */
export async function syncReminders(s: Settings, goal: number, totalToday: number, lastDrinkT: number | null) {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!s.reminders || !s.onboarded) return;
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) return;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: 'Promemoria Sipp',
        importance: AndroidImportance.DEFAULT,
      });
    }

    const now = new Date();
    const schedule = (date: Date, title: string, body: string) =>
      Notifications.scheduleNotificationAsync({
        content: { title, body },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL },
      });

    // Oggi
    if (totalToday < goal) {
      const sleep = at(now, s.sleepHour).getTime() - 30 * MIN;
      let t = Math.max(now.getTime() + 30 * MIN, (lastDrinkT ?? 0) + 75 * MIN, at(now, s.wakeHour).getTime() + 60 * MIN);
      t = Math.ceil(t / (15 * MIN)) * 15 * MIN;
      let count = 0;
      while (t < sleep && count < 5) {
        const deficit = expectedBy(new Date(t), goal, s) - totalToday;
        if (deficit >= 150) {
          const left = goal - totalToday;
          const body =
            deficit > goal * 0.35
              ? `Sei indietro di ${ml(deficit)} ml sul tuo ritmo. Un bicchiere adesso fa la differenza.`
              : `Ti mancano ${ml(left)} ml. Un sorso ora e resti in pari.`;
          await schedule(new Date(t), 'Un sorso?', body);
          count++;
          t += 100 * MIN;
        } else {
          t += 30 * MIN;
        }
      }
    }

    // Prossimi giorni: richiami leggeri
    for (let i = 1; i <= 3; i++) {
      const d = addDays(now, i);
      const span = s.sleepHour - s.wakeHour;
      await schedule(at(d, s.wakeHour + 0.75), 'Buongiorno', 'Inizia la giornata con un bicchiere d’acqua.');
      await schedule(at(d, s.wakeHour + span * 0.5), 'Metà giornata', `Sei a buon punto? Il tuo obiettivo è ${ml(goal)} ml.`);
      await schedule(at(d, s.sleepHour - 2.5), 'Ultimo tratto', 'Ancora un paio di sorsi prima di sera.');
    }
  } catch {
    // le notifiche non sono disponibili (es. Expo Go senza permessi): l'app funziona comunque
  }
}
