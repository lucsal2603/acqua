import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';
import type { Drink, Settings } from './model';
import { buildReminders } from './plan';

export { expectedBy } from './plan';

const CHANNEL = 'sipp-promemoria';

/**
 * Notifiche con pulsanti. Categoria e azioni: niente ":" o "-" negli identificativi (doc Expo).
 * - "Ho bevuto un bicchiere": su Android registra in background, senza aprire l'app
 *   (task in notificationTask.ts); su iOS il tasto apre Sipp un istante e registra lì,
 *   perché Expo esegue il task di risposta in background solo su Android.
 * - "Tra 15 minuti" (solo Android): ripropone il promemoria più tardi.
 */
export const SIP_CATEGORY = 'sipp_sorso';
export const ACTION_DRANK = 'bevuto';
export const ACTION_LATER = 'dopo';
export const PENDING_KEY = 'sipp.v2.pending';

async function setupCategory() {
  await Notifications.setNotificationCategoryAsync(SIP_CATEGORY, [
    { identifier: ACTION_DRANK, buttonTitle: 'Ho bevuto un bicchiere', options: { opensAppToForeground: Platform.OS === 'ios' } },
    ...(Platform.OS === 'android' ? [{ identifier: ACTION_LATER, buttonTitle: 'Tra 15 minuti', options: { opensAppToForeground: false } }] : []),
  ]);
}

/** Istante in cui è arrivata la notifica: lo usiamo come orario della bevuta (ed evita doppioni). */
const deliveredAt = (res: Notifications.NotificationResponse) => {
  const d = res.notification.date;
  if (!d) return Date.now();
  return Math.round(d < 1e12 ? d * 1000 : d);
};

/** Bevuta dal pulsante della notifica, con il bicchiere impostato dall'utente. */
async function drinkFromResponse(res: Notifications.NotificationResponse): Promise<Drink> {
  let ml = 250;
  try {
    const raw = await AsyncStorage.getItem('sipp.v2.settings');
    const q = raw ? JSON.parse(raw)?.quick?.bicchiere : null;
    if (typeof q === 'number' && q > 0) ml = q;
  } catch {}
  return { ml, t: deliveredAt(res), src: 'notification' };
}

/** Gestisce un tasto della notifica fuori dall'app: la bevuta va in coda, l'app la unisce all'apertura. */
export async function handleActionInBackground(res: Notifications.NotificationResponse): Promise<Drink | null> {
  const id = res.notification.request.identifier;
  if (res.actionIdentifier === ACTION_DRANK) {
    const d = await drinkFromResponse(res);
    const raw = await AsyncStorage.getItem(PENDING_KEY);
    const list: Drink[] = raw ? JSON.parse(raw) : [];
    if (!list.some((x) => x.t === d.t)) list.push(d);
    await AsyncStorage.setItem(PENDING_KEY, JSON.stringify(list));
    await Notifications.dismissNotificationAsync(id).catch(() => {});
    return d;
  }
  if (res.actionIdentifier === ACTION_LATER) {
    const c = res.notification.request.content;
    await Notifications.dismissNotificationAsync(id).catch(() => {});
    await Notifications.scheduleNotificationAsync({
      content: { title: c.title ?? 'Un bicchiere d’acqua?', body: c.body ?? '', categoryIdentifier: SIP_CATEGORY, data: { type: 'sip' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 15 * 60, channelId: CHANNEL },
    });
  }
  return null;
}

/** Bevute registrate dalle notifiche mentre l'app era chiusa (la coda si svuota). */
export async function pullPendingDrinks(): Promise<Drink[]> {
  try {
    const raw = await AsyncStorage.getItem(PENDING_KEY);
    if (!raw) return [];
    await AsyncStorage.removeItem(PENDING_KEY);
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list.filter((d) => typeof d?.ml === 'number' && typeof d?.t === 'number') : [];
  } catch {
    return [];
  }
}

/** Tasti premuti con l'app aperta (o che l'hanno aperta, su iOS). */
export function onDrinkAction(cb: (d: Drink) => void): () => void {
  const handle = async (res: Notifications.NotificationResponse | null | undefined) => {
    if (!res) return;
    if (res.actionIdentifier === ACTION_DRANK) {
      cb(await drinkFromResponse(res));
      Notifications.dismissNotificationAsync(res.notification.request.identifier).catch(() => {});
    } else if (res.actionIdentifier === ACTION_LATER) {
      await handleActionInBackground(res);
    }
  };
  // avvio a freddo dal tasto della notifica
  Notifications.getLastNotificationResponseAsync()
    .then(async (r) => {
      await handle(r);
      if (r) Notifications.clearLastNotificationResponseAsync().catch(() => {});
    })
    .catch(() => {});
  const sub = Notifications.addNotificationResponseReceivedListener((r) => {
    handle(r);
  });
  return () => sub.remove();
}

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
    await setupCategory();
    for (const r of buildReminders(new Date(), s, goal, totalToday, lastDrinkT, { streak })) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: r.title,
          body: r.body,
          data: r.recap ? { type: 'recap' } : { type: r.kind ?? 'sip' },
          // i pulsanti solo sui promemoria per bere
          ...(r.kind === 'sip' ? { categoryIdentifier: SIP_CATEGORY } : {}),
        },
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
    content: { title: 'Funziona', body: 'Da ora ti ricordiamo noi quando bere.' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 3, channelId: CHANNEL },
  });
  return 'ok';
}
