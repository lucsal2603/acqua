/**
 * Obiettivo giornaliero di BEVANDE. Solo valori ufficiali, nessuna stima inventata.
 * Fonti e link in docs/FONTI.md.
 *
 * 1. EFSA 2010, assunzione adeguata di acqua TOTALE (bevande + cibo) per adulti sani,
 *    con clima e attività fisica moderati: donne 2,0 L/die, uomini 2,5 L/die;
 *    gravidanza +300 mL, allattamento +700 mL.
 * 2. ESPEN 2022: le bevande coprono circa l'80% dell'acqua totale.
 * => obiettivo di bevande = 80% dell'acqua totale EFSA, arrotondato ai 50 mL.
 *    Donna 1,6 L, uomo 2,0 L, gravidanza 1,85 L, allattamento 2,15 L.
 *    "Preferisco non dirlo": media dei due valori EFSA (2,25 L totali, 1,8 L di bevande).
 *
 * Cosa NON entra nel calcolo, perché nessuna fonte autorevole dà un numero:
 * - il peso (le regole "30–35 mL per kg" hanno origini poco documentate, Vivanti 2012);
 * - attività fisica e caldo (ACSM 2007: il fabbisogno è individuale e si misura pesandosi).
 * Per questi casi l'app dà indicazioni, non aggiunge millilitri a caso.
 */
export type Activity = 'sedentario' | 'leggero' | 'moderato' | 'intenso'; // tenuto per compatibilità dei dati
export type Needs = { caldo: boolean; gravidanza: boolean; allattamento: boolean };
export type Sex = 'donna' | 'uomo' | 'nd';

/** Acqua totale EFSA (mL/die) */
export const EFSA_TOTAL: Record<Sex, number> = { donna: 2000, uomo: 2500, nd: 2250 };
export const EFSA_EXTRA = { gravidanza: 300, allattamento: 700 };
/** Quota dalle bevande (ESPEN 2022) */
export const BEVERAGE_SHARE = 0.8;

export const SEXES: { key: Sex; label: string; hint: string }[] = [
  { key: 'donna', label: 'Donna', hint: 'Riferimento EFSA: 1,6 litri di bevande' },
  { key: 'uomo', label: 'Uomo', hint: 'Riferimento EFSA: 2 litri di bevande' },
  { key: 'nd', label: 'Preferisco non dirlo', hint: 'Media dei due valori EFSA: 1,8 litri' },
];

/** Solo le esigenze con un valore ufficiale (EFSA). */
export const NEEDS: { key: 'gravidanza' | 'allattamento'; label: string; hint: string }[] = [
  { key: 'gravidanza', label: 'Gravidanza', hint: 'EFSA: 300 ml di acqua in più al giorno' },
  { key: 'allattamento', label: 'Allattamento', hint: 'EFSA: 700 ml di acqua in più al giorno' },
];

const round50 = (n: number) => Math.round(n / 50) * 50;

export type GoalBreakdown = {
  /** acqua totale di riferimento EFSA (bevande + cibo) */
  totalWater: number;
  /** di cui dalle bevande: è l'obiettivo */
  total: number;
  sex: Sex;
  extra: number; // mL di acqua totale aggiunti per gravidanza o allattamento
};

export type GoalInput = { sex: Sex; needs: Pick<Needs, 'gravidanza' | 'allattamento'> };

export const goalInput = (s: { sex: Sex; needs: Needs }): GoalInput => ({ sex: s.sex, needs: s.needs });

export function computeGoal({ sex, needs }: GoalInput): GoalBreakdown {
  // gravidanza e allattamento non si sommano: vale il valore più alto
  const extra = needs.allattamento ? EFSA_EXTRA.allattamento : needs.gravidanza ? EFSA_EXTRA.gravidanza : 0;
  const totalWater = (EFSA_TOTAL[sex] ?? EFSA_TOTAL.nd) + extra;
  return { totalWater, total: round50(totalWater * BEVERAGE_SHARE), sex, extra };
}

/**
 * Sport e caldo (ACSM 2007): evitare di perdere più del 2% del peso corporeo per sudorazione.
 * Pesarsi prima e dopo l'allenamento dice quanto liquido reintegrare. Restituisce i kg (2% del peso).
 */
export const sweatLimitKg = (weightKg: number) => Math.round(weightKg * 0.02 * 10) / 10;

/** Un obiettivo scelto a mano molto sopra il riferimento merita una parola (non un divieto). */
export const isFarAbove = (goal: number, reference: number) => goal > reference * 1.5;

/** Testo da mostrare a chi ha indicazioni mediche sui liquidi. */
export const RESTRICTION_NOTE =
  'Se hai scompenso cardiaco, una malattia renale avanzata o sei in dialisi, hai l’iponatriemia, o il medico ti ha indicato un limite di liquidi, segui le sue indicazioni: gli obiettivi di Sipp non valgono per te. Puoi comunque usare Sipp per annotare quanto bevi, impostando a mano il limite che ti è stato dato.';
