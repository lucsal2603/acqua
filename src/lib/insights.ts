import { addDays, dayKey, fromKey } from './dates';
import { Log, realDrinks, Settings, sumDay, waterOfDay } from './model';

export type Insights = {
  days: number; // giorni considerati (fino a oggi)
  logged: number; // giorni con almeno una registrazione
  avg: number; // ml medi nei giorni registrati
  prevAvg: number | null; // stessa media nel periodo precedente
  goalDays: number;
  goalPct: number; // 0..1 dei giorni registrati
  bestWeekday: number | null; // 0 = domenica
  weakBand: 'mattina' | 'pomeriggio' | 'sera' | null;
  waterShare: number; // 0..1
};

const WEEKDAYS = ['la domenica', 'il lunedì', 'il martedì', 'il mercoledì', 'il giovedì', 'il venerdì', 'il sabato'];
export const weekdayName = (d: number) => WEEKDAYS[d];

/** Tendenze degli ultimi `span` giorni (oggi compreso), confrontate con i `span` precedenti. */
export function computeInsights(log: Log, today: string, s: Pick<Settings, 'wakeHour' | 'sleepHour'>, span = 7): Insights {
  const end = fromKey(today);
  const keys = Array.from({ length: span }, (_, i) => dayKey(addDays(end, -i)));
  const prevKeys = Array.from({ length: span }, (_, i) => dayKey(addDays(end, -span - i)));
  const loggedKeys = keys.filter((k) => realDrinks(log[k]).length > 0);
  const totals = loggedKeys.map((k) => sumDay(log[k]));
  const avg = totals.length ? totals.reduce((a, b) => a + b, 0) / totals.length : 0;
  const prevLogged = prevKeys.filter((k) => realDrinks(log[k]).length > 0);
  const prevAvg = prevLogged.length >= 3 ? prevLogged.reduce((a, k) => a + sumDay(log[k]), 0) / prevLogged.length : null;
  const goalDays = loggedKeys.filter((k) => log[k].goal > 0 && sumDay(log[k]) >= log[k].goal).length;

  // giorno della settimana più costante: miglior percentuale media sulle ultime 8 settimane
  const byWd: number[][] = Array.from({ length: 7 }, () => []);
  for (let i = 0; i < Math.max(56, span); i++) {
    const d = addDays(end, -i);
    const day = log[dayKey(d)];
    if (!day || !realDrinks(day).length || !day.goal) continue;
    byWd[d.getDay()].push(Math.min(sumDay(day) / day.goal, 1.2));
  }
  let bestWeekday: number | null = null;
  let bestScore = 0;
  byWd.forEach((v, wd) => {
    if (v.length < 2) return;
    const m = v.reduce((a, b) => a + b, 0) / v.length;
    if (m > bestScore) {
      bestScore = m;
      bestWeekday = wd;
    }
  });

  // fascia oraria più debole: ml per ora di veglia in ciascuna fascia (ultimi 14 giorni)
  const bands = { mattina: [s.wakeHour, 12], pomeriggio: [12, 18], sera: [18, s.sleepHour] } as const;
  const amount = { mattina: 0, pomeriggio: 0, sera: 0 };
  let counted = 0;
  for (let i = 0; i < Math.max(14, span); i++) {
    const day = log[dayKey(addDays(end, -i))];
    const drinks = realDrinks(day);
    if (!drinks.length) continue;
    counted++;
    for (const d of drinks) {
      const h = new Date(d.t).getHours() + new Date(d.t).getMinutes() / 60;
      for (const [b, [from, to]] of Object.entries(bands)) if (h >= from && h < to) amount[b as keyof typeof amount] += d.ml;
    }
  }
  let weakBand: Insights['weakBand'] = null;
  if (counted >= 3) {
    const rate = (Object.keys(bands) as (keyof typeof bands)[]).map((b) => ({ b, r: amount[b] / Math.max(bands[b][1] - bands[b][0], 1) }));
    rate.sort((a, b) => a.r - b.r);
    // solo se la differenza è netta
    if (rate[2].r > 0 && rate[0].r < rate[2].r * 0.5) weakBand = rate[0].b;
  }

  const all = loggedKeys.reduce((a, k) => a + sumDay(log[k]), 0);
  const water = loggedKeys.reduce((a, k) => a + waterOfDay(log[k]), 0);
  return {
    days: span,
    logged: loggedKeys.length,
    avg,
    prevAvg,
    goalDays,
    goalPct: loggedKeys.length ? goalDays / loggedKeys.length : 0,
    bestWeekday,
    weakBand,
    waterShare: all ? Math.min(water / all, 1) : 1,
  };
}
