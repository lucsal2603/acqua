/**
 * Architettura per una futura versione Sipp Plus. OGGI È TUTTO GRATUITO:
 * nessun paywall, nessun pagamento, nessuna pubblicità. Questo file serve solo a
 * sapere in anticipo quali funzioni potrebbero diventare Plus, così il giorno in cui
 * servirà basterà collegare `hasPlus()` a un acquisto vero (StoreKit / Google Play Billing,
 * per esempio tramite RevenueCat) senza toccare il resto dell'app.
 * Dettagli e prezzi ipotizzati in docs/SIPP-PLUS.md.
 */
export type Feature =
  | 'containers-multiple' // più di due contenitori personali
  | 'insights-advanced' // tendenze su mesi, fasce orarie dettagliate
  | 'themes' // temi e icone alternative
  | 'health-sync' // Apple Salute / Health Connect
  | 'export-csv'; // esportazione in CSV (il backup JSON resta sempre gratis)

/** Funzioni che resteranno sempre gratuite: tutto ciò che serve per bere meglio. */
export const ALWAYS_FREE = [
  'registrazione rapida e contenitori',
  'obiettivo personale e promemoria',
  'storico, serie e traguardi',
  'riepilogo serale',
  'backup e ripristino',
  'widget base',
] as const;

/** Nessun utente ha Plus finché non esiste un acquisto reale. */
export const hasPlus = (): boolean => false;

/** Oggi ogni funzione è disponibile a tutti. */
export const canUse = (_f: Feature): boolean => true;
