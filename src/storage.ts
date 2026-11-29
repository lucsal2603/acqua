import AsyncStorage from '@react-native-async-storage/async-storage';

export type Entry = { ml: number; time: number };
export type Log = Record<string, Entry[]>; // chiave: YYYY-MM-DD

export type Settings = {
  weightKg: number;
  goalMl: number;
  customGoal: boolean;
  remindersOn: boolean;
  intervalHours: number;
  wakeHour: number;
  sleepHour: number;
  onboarded: boolean;
};

export const DEFAULT_SETTINGS: Settings = {
  weightKg: 70,
  goalMl: goalFromWeight(70),
  customGoal: false,
  remindersOn: false,
  intervalHours: 2,
  wakeHour: 8,
  sleepHour: 22,
  onboarded: false,
};

const SETTINGS_KEY = 'acqua.settings.v1';
const LOG_KEY = 'acqua.log.v1';

/** 33 ml per kg, arrotondato a 50 ml. */
export function goalFromWeight(kg: number): number {
  return Math.round((kg * 33) / 50) * 50;
}

export function dayKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function totalOf(entries: Entry[] | undefined): number {
  return (entries ?? []).reduce((s, e) => s + e.ml, 0);
}

export async function loadSettings(): Promise<Settings> {
  const raw = await AsyncStorage.getItem(SETTINGS_KEY);
  return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
}

export async function saveSettings(s: Settings): Promise<void> {
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}

export async function loadLog(): Promise<Log> {
  const raw = await AsyncStorage.getItem(LOG_KEY);
  return raw ? JSON.parse(raw) : {};
}

export async function saveLog(log: Log): Promise<void> {
  await AsyncStorage.setItem(LOG_KEY, JSON.stringify(log));
}

/** Giorni consecutivi (fino a oggi) in cui l'obiettivo è stato raggiunto. */
export function streak(log: Log, goalMl: number): number {
  let count = 0;
  const d = new Date();
  // se oggi non è ancora completo, si parte da ieri
  if (totalOf(log[dayKey(d)]) < goalMl) d.setDate(d.getDate() - 1);
  while (totalOf(log[dayKey(d)]) >= goalMl) {
    count++;
    d.setDate(d.getDate() - 1);
  }
  return count;
}
