import type { Settings } from './model';
import { buildReminders } from './plan';

export { expectedBy } from './plan';

/**
 * Sul web le notifiche arrivano solo finché la pagina è aperta (anche in un'altra scheda).
 * Sull'app installata sono notifiche di sistema vere e proprie.
 */
let timers: ReturnType<typeof setTimeout>[] = [];

const supported = () => typeof window !== 'undefined' && 'Notification' in window;

export async function askNotificationPermission(): Promise<boolean> {
  if (!supported()) return false;
  if (Notification.permission === 'granted') return true;
  return (await Notification.requestPermission()) === 'granted';
}

export async function syncReminders(s: Settings, goal: number, totalToday: number, lastDrinkT: number | null) {
  timers.forEach(clearTimeout);
  timers = [];
  if (!supported() || !s.reminders || !s.onboarded || Notification.permission !== 'granted') return;
  const now = Date.now();
  // i timer del browser non vanno oltre ~24 giorni; teniamo solo le prossime 24 ore
  for (const r of buildReminders(new Date(), s, goal, totalToday, lastDrinkT, 1)) {
    const delay = r.date.getTime() - now;
    if (delay > 24 * 3600_000) continue;
    timers.push(
      setTimeout(() => {
        try {
          new Notification(r.title, { body: r.body, icon: '/acqua/favicon.ico', tag: 'sipp' });
        } catch {
          // alcuni browser (es. Safari su iPhone fuori dalla Home) non le supportano
        }
      }, delay)
    );
  }
}

export function onRecapOpened(_cb: () => void): () => void {
  return () => {};
}
