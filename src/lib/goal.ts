/**
 * Obiettivo giornaliero di BEVANDE (acqua e altre bevande, non il cibo).
 *
 * Fonti (dettagli e link in docs/FONTI.md):
 * - EFSA 2010, valori di riferimento per l'acqua: assunzione adeguata di acqua TOTALE
 *   2,0 L/die per le donne e 2,5 L/die per gli uomini, con clima e attività moderati;
 *   +300 mL in gravidanza, +700 mL in allattamento.
 * - ESPEN 2022: le bevande coprono circa l'80% dell'acqua totale, cioè circa 1,6 L (donne)
 *   e 2,0 L (uomini) di bevande al giorno.
 * - Attività fisica e caldo: nessuna linea guida dà un valore fisso (ACSM 2007: il fabbisogno
 *   è individuale). Le aggiunte qui sotto sono una STIMA PRUDENTE di Sipp, dichiarata come tale.
 * - Peso (facoltativo): se l'utente lo indica, la base è la regola pratica dei 30 mL per kg,
 *   l'estremo prudente della "30–35 mL/kg" diffusa in ambito clinico. Non è una raccomandazione
 *   ufficiale: le sue origini sono poco documentate (Vivanti 2012) e l'app la presenta come stima.
 *   È limitata tra 1,5 e 3 litri. Se il peso non c'è, la base è quella EFSA.
 */
export type Activity = 'sedentario' | 'leggero' | 'moderato' | 'intenso';
export type Needs = { caldo: boolean; gravidanza: boolean; allattamento: boolean };
export type Sex = 'donna' | 'uomo' | 'nd';

export const BASE: Record<Sex, number> = { donna: 1600, uomo: 2000, nd: 1800 };

export const SEXES: { key: Sex; label: string; hint: string }[] = [
  { key: 'donna', label: 'Donna', hint: 'Base EFSA: circa 1,6 litri di bevande' },
  { key: 'uomo', label: 'Uomo', hint: 'Base EFSA: circa 2 litri di bevande' },
  { key: 'nd', label: 'Preferisco non dirlo', hint: 'Usiamo una via di mezzo: 1,8 litri' },
];

export const ACTIVITIES: { key: Activity; label: string; hint: string; extra: number }[] = [
  { key: 'sedentario', label: 'Sedentario', hint: 'Lavoro d’ufficio, nessun allenamento', extra: 0 },
  { key: 'leggero', label: 'Leggero', hint: '1–2 allenamenti a settimana', extra: 0 },
  { key: 'moderato', label: 'Moderato', hint: '3–4 allenamenti a settimana', extra: 250 },
  { key: 'intenso', label: 'Intenso', hint: '5+ allenamenti o lavoro fisico', extra: 500 },
];

export const NEEDS: { key: keyof Needs; label: string; hint: string; extra: number; estimate: boolean }[] = [
  { key: 'caldo', label: 'Clima caldo', hint: 'Estate, ambienti caldi: stima di Sipp', extra: 250, estimate: true },
  { key: 'gravidanza', label: 'Gravidanza', hint: 'EFSA: 300 ml in più', extra: 300, estimate: false },
  { key: 'allattamento', label: 'Allattamento', hint: 'EFSA: 700 ml in più', extra: 700, estimate: false },
];

const round50 = (n: number) => Math.round(n / 50) * 50;

export type GoalBreakdown = { base: number; baseFrom: 'peso' | 'efsa'; activity: number; needs: number; total: number };

export const ML_PER_KG = 30;
export const WEIGHT_BASE_MIN = 1500;
export const WEIGHT_BASE_MAX = 3000;

/** Base dal peso: 30 mL/kg, arrotondata ai 50 mL e limitata tra 1,5 e 3 litri. */
export const weightBase = (kg: number) => Math.min(Math.max(round50(kg * ML_PER_KG), WEIGHT_BASE_MIN), WEIGHT_BASE_MAX);

export type GoalInput = { sex: Sex; weightKg: number | null; activity: Activity; needs: Needs };

/** I dati del calcolo presi dalle impostazioni (il peso conta solo se l'utente l'ha indicato). */
export const goalInput = (s: { sex: Sex; weightKg: number; weightGiven: boolean; activity: Activity; needs: Needs }): GoalInput => ({
  sex: s.sex,
  weightKg: s.weightGiven ? s.weightKg : null,
  activity: s.activity,
  needs: s.needs,
});

export function computeGoal({ sex, weightKg, activity, needs }: GoalInput): GoalBreakdown {
  const fromWeight = weightKg != null && weightKg > 0;
  const base = fromWeight ? weightBase(weightKg) : BASE[sex] ?? BASE.nd;
  const act = ACTIVITIES.find((a) => a.key === activity)?.extra ?? 0;
  const nd = NEEDS.reduce((s, n) => s + (needs[n.key] ? n.extra : 0), 0);
  return { base, baseFrom: fromWeight ? 'peso' : 'efsa', activity: act, needs: nd, total: round50(base + act + nd) };
}

/** Testo da mostrare a chi ha indicazioni mediche sui liquidi. */
export const RESTRICTION_NOTE =
  'Se hai scompenso cardiaco, una malattia renale avanzata o sei in dialisi, hai l’iponatriemia, o il medico ti ha indicato un limite di liquidi, segui le sue indicazioni: gli obiettivi di Sipp non valgono per te. Puoi comunque usare Sipp per annotare quanto bevi, impostando a mano il limite che ti è stato dato.';
