import type { Settings } from './model';

const MIN = 60_000;
const SIP = 250; // un bicchiere "tipo"

export type SipPlan = { sipMl: number; intervalMin: number; count: number };

/**
 * Ogni quanto bere: l'obiettivo diviso in bicchieri da ~250 ml,
 * distribuiti in modo uniforme tra sveglia e buonanotte.
 * Es. 2.550 ml, 08–23 → 10 sorsi da 250 ml, uno ogni 1 h 30 min.
 */
export function sipPlan(goal: number, s: Settings): SipPlan {
  const awake = Math.max((s.sleepHour - s.wakeHour) * 60, 60);
  const count = Math.max(1, Math.round(goal / SIP));
  const intervalMin = Math.max(20, Math.round(awake / count / 5) * 5);
  const sipMl = Math.max(50, Math.round(goal / count / 50) * 50);
  return { sipMl, intervalMin, count };
}

export function formatInterval(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : h === 1 ? '1 ora' : `${h} ore`;
}

export const atHour = (base: Date, hour: number) => {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  d.setMinutes(Math.round(hour * 60));
  return d;
};

/** Quanto "dovresti" aver bevuto a un certo orario, con un ritmo lineare tra sveglia e sonno. */
export function expectedBy(t: Date, goal: number, s: Settings): number {
  const wake = atHour(t, s.wakeHour).getTime();
  const sleep = atHour(t, s.sleepHour).getTime();
  const f = Math.min(Math.max((t.getTime() - wake) / (sleep - wake), 0), 1);
  return goal * f;
}

/**
 * Orari dei prossimi sorsi di oggi: uno ogni `intervalMin` a partire dall'ultimo
 * bicchiere (o dalla sveglia). Se sei in ritardo, il primo arriva tra pochi minuti.
 */
export function todaySips(now: Date, lastDrinkT: number | null, total: number, goal: number, s: Settings): Date[] {
  if (total >= goal) return [];
  const { intervalMin } = sipPlan(goal, s);
  const wake = atHour(now, s.wakeHour).getTime();
  const sleep = atHour(now, s.sleepHour).getTime();
  const anchor = lastDrinkT && lastDrinkT >= wake ? lastDrinkT : wake;
  let t = anchor + intervalMin * MIN;
  if (t <= now.getTime()) t = now.getTime() + 10 * MIN; // in ritardo: a breve
  const out: Date[] = [];
  while (t <= sleep - 15 * MIN && out.length < 20) {
    out.push(new Date(t));
    t += intervalMin * MIN;
  }
  return out;
}

/** Orari dei sorsi di un giorno intero futuro. */
export function daySips(day: Date, goal: number, s: Settings): Date[] {
  const { intervalMin } = sipPlan(goal, s);
  const sleep = atHour(day, s.sleepHour).getTime();
  const out: Date[] = [];
  for (let t = atHour(day, s.wakeHour).getTime() + 30 * MIN; t <= sleep - 15 * MIN; t += intervalMin * MIN) out.push(new Date(t));
  return out;
}

export type Reminder = { date: Date; title: string; body: string; recap?: boolean };

/** Tutti i promemoria da programmare (oggi + prossimi giorni), entro il limite di sistema. */
export function buildReminders(now: Date, s: Settings, goal: number, total: number, lastDrinkT: number | null, days = 3, cap = 60): Reminder[] {
  // in bicchieri: tutti sanno cos'è un bicchiere, pochi quanti ml bevono
  const g = (mlValue: number) => {
    const n = Math.max(1, Math.round(mlValue / 250));
    return n === 1 ? 'un bicchiere' : `${n} bicchieri`;
  };
  const list: Reminder[] = [];

  for (const date of todaySips(now, lastDrinkT, total, goal, s)) {
    const behind = expectedBy(date, goal, s) - total;
    list.push({
      date,
      title: 'È ora di un bicchiere d’acqua 💧',
      body:
        behind > goal * 0.2
          ? `Sei un po’ indietro: per rimetterti in pari servono ${g(behind)}.`
          : `Te ne mancano ${g(goal - total)} per oggi.`,
    });
  }
  for (let i = 1; i <= days; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    daySips(d, goal, s).forEach((date, j) =>
      list.push({
        date,
        title: j === 0 ? 'Buongiorno 💧' : 'È ora di un bicchiere d’acqua 💧',
        body: j === 0 ? 'Inizia la giornata con un bicchiere d’acqua.' : 'Un bicchiere adesso e resti in pari.',
      })
    );
  }
  // riepilogo serale: un'ora e mezza prima di dormire (oggi solo se non è già stato fatto)
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const recaps: Reminder[] = [];
  for (let i = s.recapDone === todayKey ? 1 : 0; i <= days; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    recaps.push({
      date: atHour(d, s.sleepHour - 1.5),
      title: 'Riepilogo di oggi',
      body: 'Quante volte hai riempito la borraccia? Tre tocchi e sei aggiornato.',
      recap: true,
    });
  }
  const future = (r: Reminder) => r.date.getTime() > now.getTime();
  return [...recaps.filter(future), ...list.filter(future)].slice(0, cap).sort((a, b) => a.date.getTime() - b.date.getTime());
}
