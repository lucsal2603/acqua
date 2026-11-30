/**
 * Cosa è gratis e cosa è Sipp Plus. Il gratuito resta completo: tutto ciò che serve per
 * bere meglio. Plus aggiunge approfondimenti e comodità. Dettagli in docs/SIPP-PLUS.md.
 */
export type Feature =
  | 'containers-unlimited' // più di FREE_CONTAINERS contenitori personali
  | 'insights-long' // tendenze su 30 e 90 giorni
  | 'export-csv'; // esportazione in CSV (il backup JSON resta sempre gratis)

export const FREE_CONTAINERS = 2;

/** Sempre gratuite. */
export const ALWAYS_FREE = [
  'registrazione rapida e fino a due contenitori personali',
  'obiettivo e promemoria',
  'storico, tendenze degli ultimi 7 giorni, serie e traguardi',
  'riepilogo serale',
  'backup e ripristino',
  'widget',
] as const;

/** Vantaggi mostrati nella schermata Plus: solo funzioni che esistono davvero. */
export const PLUS_BENEFITS: { icon: 'chart' | 'flask' | 'stack'; title: string; text: string }[] = [
  { icon: 'chart', title: 'Tendenze di 30 e 90 giorni', text: 'Media, costanza e fasce orarie su un mese o un trimestre.' },
  { icon: 'flask', title: 'Contenitori senza limiti', text: 'Borraccia dell’ufficio, quella della palestra, la bottiglia in macchina.' },
  { icon: 'stack', title: 'Esporta in CSV', text: 'Tutto lo storico in un foglio per Excel o Numbers.' },
];

export const canUse = (_f: Feature, plus: boolean): boolean => plus;
