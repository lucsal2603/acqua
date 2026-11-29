import type { Activity, Needs } from './goal';

export type Drink = { ml: number; t: number };
export type Day = { drinks: Drink[]; goal: number };
export type Log = Record<string, Day>; // chiave YYYY-MM-DD

export type Settings = {
  onboarded: boolean;
  weightKg: number;
  activity: Activity;
  needs: Needs;
  manualGoal: number | null; // null = calcolato
  reminders: boolean;
  wakeHour: number;
  sleepHour: number;
};

export const DEFAULT_SETTINGS: Settings = {
  onboarded: false,
  weightKg: 70,
  activity: 'leggero',
  needs: { caldo: false, gravidanza: false, allattamento: false },
  manualGoal: null,
  reminders: true,
  wakeHour: 8,
  sleepHour: 23,
};

export type Unlocked = Record<string, number>; // id traguardo -> timestamp

export const sumDay = (d?: Day) => (d ? d.drinks.reduce((s, x) => s + x.ml, 0) : 0);
