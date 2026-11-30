import { addDays, dayKey, fromKey } from './dates';
import { caffeineOfDay, Log, realDrinks, sumDay } from './model';

export type Stats = {
  totalMl: number;
  drinks: number;
  daysLogged: number;
  goalDays: number;
  streak: number;
  bestStreak: number;
  earliestMinute: number; // minuto del giorno del sorso più mattutino
  biggestDrink: number;
  maxDrinksInDay: number;
  maxPct: number;
  goalWeekend: boolean; // sabato e domenica consecutivi a obiettivo
  balancedGoalDay: boolean; // obiettivo raggiunto bevendo mattina, pomeriggio e sera
  balancedDays: number;
  kindsTried: number; // bevande diverse registrate
  coffeeBreak: boolean; // obiettivo senza caffeina dopo aver registrato caffeina in passato
};

const reached = (log: Log, k: string) => {
  const d = log[k];
  return !!d && d.goal > 0 && sumDay(d) >= d.goal;
};

/** Giorni consecutivi a obiettivo fino a oggi (oggi conta solo se già raggiunto). */
export function currentStreak(log: Log, today = new Date()): number {
  let d = today;
  if (!reached(log, dayKey(d))) d = addDays(d, -1);
  let n = 0;
  while (reached(log, dayKey(d))) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

export function computeStats(log: Log): Stats {
  const keys = Object.keys(log).filter((k) => log[k].drinks.length > 0).sort();
  let totalMl = 0, drinks = 0, goalDays = 0, earliest = 24 * 60, biggest = 0, maxDrinks = 0, maxPct = 0;
  let best = 0, run = 0, prev: string | null = null;
  let balancedDays = 0;
  let goalWeekend = false, balanced = false, coffeeBreak = false, hadCaffeine = false;
  const kinds = new Set<string>();

  for (const k of keys) {
    const day = log[k];
    const total = sumDay(day);
    totalMl += total;
    const real = realDrinks(day);
    drinks += real.length;
    maxDrinks = Math.max(maxDrinks, real.length);
    if (day.goal > 0) maxPct = Math.max(maxPct, total / day.goal);
    for (const d of real) {
      kinds.add(d.kind ?? 'acqua');
      const dt = new Date(d.t);
      earliest = Math.min(earliest, dt.getHours() * 60 + dt.getMinutes());
      biggest = Math.max(biggest, d.ml);
    }
    const ok = reached(log, k);
    const caf = caffeineOfDay(day);
    if (ok && caf === 0 && hadCaffeine) coffeeBreak = true;
    if (caf > 0) hadCaffeine = true;
    if (ok) {
      goalDays++;
      run = prev && dayKey(addDays(fromKey(prev), 1)) === k ? run + 1 : 1;
      best = Math.max(best, run);
      prev = k;
      const date = fromKey(k);
      if (date.getDay() === 0 && reached(log, dayKey(addDays(date, -1)))) goalWeekend = true;
      const hours = real.map((d) => new Date(d.t).getHours());
      if (hours.some((h) => h < 12) && hours.some((h) => h >= 12 && h < 18) && hours.some((h) => h >= 18)) {
        balanced = true;
        balancedDays++;
      }
    }
  }

  return {
    totalMl,
    drinks,
    daysLogged: keys.length,
    goalDays,
    streak: currentStreak(log),
    bestStreak: best,
    earliestMinute: earliest,
    biggestDrink: biggest,
    maxDrinksInDay: maxDrinks,
    maxPct,
    goalWeekend,
    balancedGoalDay: balanced,
    balancedDays,
    kindsTried: kinds.size,
    coffeeBreak,
  };
}
