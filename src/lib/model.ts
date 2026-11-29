import { caffeineOf, DrinkKind, hydration } from './drinks';
import type { Activity, Needs } from './goal';

/** `ml` è il volume bevuto; `kind` assente = acqua (compatibile con i dati esistenti). */
export type Drink = { ml: number; t: number; kind?: DrinkKind };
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
  /** capacità dei TUOI contenitori: si imposta una volta, poi basta "borraccia finita" */
  containers: Containers;
  /** giorno (YYYY-MM-DD) in cui il riepilogo serale è stato fatto o chiuso */
  recapDone?: string;
  /** messaggi quando non si apre l'app per un giorno o più */
  absenceNudges: boolean;
};

export type Containers = { bicchiere: number; bottiglietta: number; borraccia: number };

export const DEFAULT_SETTINGS: Settings = {
  onboarded: false,
  weightKg: 70,
  activity: 'leggero',
  needs: { caldo: false, gravidanza: false, allattamento: false },
  manualGoal: null,
  reminders: true,
  wakeHour: 8,
  sleepHour: 23,
  containers: { bicchiere: 250, bottiglietta: 500, borraccia: 750 },
  absenceNudges: true,
};

export type Unlocked = Record<string, number>; // id traguardo -> timestamp

/** ml che contano per l'obiettivo (le bevande non-acqua contano in parte) */
export const sumDay = (d?: Day) => (d ? d.drinks.reduce((s, x) => s + hydration(x.ml, x.kind), 0) : 0);
export const waterOfDay = (d?: Day) => (d ? d.drinks.filter((x) => !x.kind || x.kind === 'acqua').reduce((s, x) => s + x.ml, 0) : 0);
export const caffeineOfDay = (d?: Day) => (d ? d.drinks.reduce((s, x) => s + caffeineOf(x.ml, x.kind), 0) : 0);
