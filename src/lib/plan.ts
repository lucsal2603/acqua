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

export type Reminder = { date: Date; title: string; body: string; recap?: boolean; kind?: 'sip' | 'recap' | 'absence' };

/**
 * Messaggi di assenza. Ogni apertura dell'app riprogramma tutto da capo, quindi
 * arrivano solo se nel frattempo Sipp non è stato aperto.
 * `day` = giorni dopo l'ultima apertura; `hour` = ora del messaggio.
 */
function absenceMessages(streak: number, goalGlasses: number): { day: number; hour: number; title: string; body: string }[] {
  return [
    {
      day: 1,
      hour: 16,
      title: 'Oggi non hai ancora segnato niente',
      body:
        streak > 1
          ? `Hai una serie di ${streak} giorni: un paio di bicchieri e la tieni viva.`
          : `Com’è andata con l’acqua? Bastano due tocchi per segnare i bicchieri di oggi.`,
    },
    { day: 2, hour: 11, title: 'Sono due giorni che non ci vediamo', body: `Il tuo obiettivo di ${goalGlasses} bicchieri ti aspetta. Inizia con uno.` },
    { day: 3, hour: 18, title: 'Tre giorni senza Sipp', body: 'Anche un solo bicchiere conta. Riprendiamo da stasera?' },
    { day: 7, hour: 11, title: 'È passata una settimana', body: 'Si riparte da un sorso, senza fretta. Sipp ti tiene il conto.' },
    { day: 14, hour: 11, title: 'Ci manchi un po’', body: 'Quando vuoi ricominciare, Sipp è qui. Non ti scriviamo più finché non torni.' },
  ];
}

/** Tutti i promemoria da programmare, entro il limite di sistema (iOS ne tiene 64). */
export function buildReminders(
  now: Date,
  s: Settings,
  goal: number,
  total: number,
  lastDrinkT: number | null,
  opts: { days?: number; cap?: number; streak?: number } = {}
): Reminder[] {
  const { days = 14, cap = 60, streak = 0 } = opts;
  const g = (mlValue: number) => {
    const n = Math.max(1, Math.round(mlValue / 250));
    return n === 1 ? 'un bicchiere' : `${n} bicchieri`;
  };
  const dayAt = (i: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
  const list: Reminder[] = [];

  // oggi: ogni volta che "tocca" bere
  for (const date of todaySips(now, lastDrinkT, total, goal, s)) {
    const behind = expectedBy(date, goal, s) - total;
    list.push({
      date,
      kind: 'sip',
      title: 'È ora di un bicchiere d’acqua 💧',
      body: behind > goal * 0.2 ? `Sei un po’ indietro: per rimetterti in pari servono ${g(behind)}.` : `Te ne mancano ${g(goal - total)} per oggi.`,
    });
  }

  // domani: promemoria normali (si può bere anche senza aprire l'app)
  const absence = s.absenceNudges ? absenceMessages(streak, Math.round(goal / 250)) : [];
  const nudge1 = absence.find((a) => a.day === 1);
  daySips(dayAt(1), goal, s).forEach((date, j) => {
    // niente promemoria a ridosso del messaggio di assenza
    if (nudge1 && Math.abs(date.getTime() - atHour(dayAt(1), nudge1.hour).getTime()) < 45 * MIN) return;
    list.push({
      date,
      kind: 'sip',
      title: j === 0 ? 'Buongiorno 💧' : 'È ora di un bicchiere d’acqua 💧',
      body: j === 0 ? 'Inizia la giornata con un bicchiere d’acqua.' : 'Un bicchiere adesso e resti in pari.',
    });
  });

  // assenza: un solo messaggio al giorno, dal giorno dopo in poi (i promemoria normali si fermano)
  for (const a of absence) {
    if (a.day > days) continue;
    // l'ora del messaggio resta dentro la giornata dell'utente
    const hour = Math.min(Math.max(a.hour, s.wakeHour + 1), s.sleepHour - 1);
    list.push({ date: atHour(dayAt(a.day), hour), kind: 'absence', title: a.title, body: a.body });
  }

  // riepilogo serale: oggi (se non fatto) e domani
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  for (let i = s.recapDone === todayKey ? 1 : 0; i <= 1; i++) {
    list.push({
      date: atHour(dayAt(i), s.sleepHour - 1.5),
      kind: 'recap',
      recap: true,
      title: 'Riepilogo di oggi',
      body: 'Quante volte hai riempito la borraccia? Tre tocchi e sei aggiornato.',
    });
  }

  return list
    .filter((r) => r.date.getTime() > now.getTime())
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, cap);
}
