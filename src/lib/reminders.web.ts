import type { Settings } from './model';
import { buildReminders } from './plan';

export { expectedBy } from './plan';

/**
 * Notifiche sul web.
 * - Si mostrano tramite il service worker (sw.js): è l'unico metodo accettato da
 *   Chrome su Android e da Safari su iPhone (quest'ultimo solo con il sito aggiunto alla Home).
 * - Arrivano finché la pagina è aperta, anche in un'altra scheda; ad app chiusa servono
 *   le notifiche di sistema dell'app installata.
 */
let timers: ReturnType<typeof setTimeout>[] = [];

const base = () => (typeof location !== 'undefined' && location.pathname.startsWith('/acqua') ? '/acqua/' : '/');
const supported = () => typeof window !== 'undefined' && 'Notification' in window;

let registration: Promise<ServiceWorkerRegistration | null> | null = null;
function getRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (registration) return registration;
  registration =
    typeof navigator !== 'undefined' && 'serviceWorker' in navigator
      ? navigator.serviceWorker.register(`${base()}sw.js`, { scope: base() }).then(() => navigator.serviceWorker.ready).catch(() => null)
      : Promise.resolve(null);
  return registration;
}

/** Rende il sito installabile (manifest e icona per la schermata Home). */
function installable() {
  if (typeof document === 'undefined' || document.querySelector('link[rel="manifest"]')) return;
  const add = (rel: string, href: string) => {
    const l = document.createElement('link');
    l.rel = rel;
    l.href = `${base()}${href}`;
    document.head.appendChild(l);
  };
  add('manifest', 'manifest.json');
  add('apple-touch-icon', 'apple-touch-icon.png');
  const meta = document.createElement('meta');
  meta.name = 'apple-mobile-web-app-capable';
  meta.content = 'yes';
  document.head.appendChild(meta);
}
if (typeof window !== 'undefined') {
  installable();
  getRegistration();
}

async function show(title: string, body: string, recap = false): Promise<boolean> {
  if (!supported() || Notification.permission !== 'granted') return false;
  const options: NotificationOptions = { body, icon: `${base()}icon-192.png`, badge: `${base()}icon-192.png`, tag: recap ? 'sipp-recap' : 'sipp', data: { type: recap ? 'recap' : 'sip' } };
  try {
    const reg = await getRegistration();
    if (reg) await reg.showNotification(title, options);
    else new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}

export async function askNotificationPermission(): Promise<boolean> {
  if (!supported()) return false;
  await getRegistration();
  if (Notification.permission === 'granted') return true;
  return (await Notification.requestPermission()) === 'granted';
}

export type TestResult = 'ok' | 'denied' | 'unsupported' | 'ios-home';

/** Notifica di prova immediata, con un esito leggibile per l'utente. */
export async function sendTestNotification(): Promise<TestResult> {
  const ios = typeof navigator !== 'undefined' && /iPhone|iPad|iPod/.test(navigator.userAgent);
  const standalone = typeof window !== 'undefined' && (window.matchMedia?.('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone);
  if (!supported()) return ios && !standalone ? 'ios-home' : 'unsupported';
  if (!(await askNotificationPermission())) return 'denied';
  return (await show('Funziona', 'Da ora ti ricordiamo noi quando bere.')) ? 'ok' : 'denied';
}

export async function syncReminders(s: Settings, goal: number, totalToday: number, lastDrinkT: number | null, streak = 0) {
  timers.forEach(clearTimeout);
  timers = [];
  if (!supported() || !s.reminders || !s.onboarded || Notification.permission !== 'granted') return;
  const now = Date.now();
  // i timer del browser restano affidabili solo a breve: teniamo le prossime 24 ore
  for (const r of buildReminders(new Date(), s, goal, totalToday, lastDrinkT, { days: 1, streak })) {
    const delay = r.date.getTime() - now;
    if (delay > 24 * 3600_000) continue;
    timers.push(setTimeout(() => void show(r.title, r.body, r.recap), delay));
  }
}

/** Toccando la notifica del riepilogo il sito si apre con ?riepilogo=1. */
export function onRecapOpened(cb: () => void): () => void {
  if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('riepilogo') === '1') {
    setTimeout(cb, 600);
    history.replaceState(null, '', location.pathname);
  }
  return () => {};
}

/** Sul web i tasti nelle notifiche non sono gestiti: nessuna coda da unire. */
export const pullPendingDrinks = async (): Promise<import('./model').Drink[]> => [];
export const onDrinkAction = (_cb: (d: import('./model').Drink) => void): (() => void) => () => {};
