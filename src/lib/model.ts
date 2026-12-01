import { caffeineOf, DrinkKind, hydration, QuickKey } from './drinks';
import type { Activity, Needs, Sex } from './goal';

/**
 * Una bevuta. `ml` è il volume (solo interno: l'utente vede bicchieri e contenitori).
 * `kind` assente = acqua. Campi facoltativi aggiunti nella versione 3, tutti compatibili
 * con i dati salvati prima:
 *  - `src`: da dove arriva (oggetto rapido, contenitore personale, riepilogo, inserimento a posteriori, correzione)
 *  - `cid`: il contenitore personale da cui si è bevuto
 *  - `est`: quantità stimata (per esempio "un sorso")
 * Le voci `src: 'fix'` sono correzioni del totale (possono essere negative): contano nel totale
 * ma non come bevute.
 */
export type DrinkSource = 'quick' | 'container' | 'recap' | 'manual' | 'fix' | 'widget' | 'notification' | 'watch';
export type Drink = { ml: number; t: number; kind?: DrinkKind; src?: DrinkSource; cid?: string; est?: boolean };
export type Day = { drinks: Drink[]; goal: number };
export type Log = Record<string, Day>; // chiave YYYY-MM-DD

/** Oggetti rapidi: non sono contenitori "tuoi", sono misure che tutti capiscono. */
export type { QuickKey };
export const QUICK_KEYS: QuickKey[] = ['sorso', 'bicchiere', 'tazza', 'bottiglietta', 'bottiglia', 'borraccia'];

/** Tipo (forma) di un contenitore personale. */
export type VesselType = 'bicchiere' | 'tazza' | 'bottiglietta' | 'bottiglia' | 'borraccia';

/** Un contenitore personale: lo configuri una volta, poi aggiorni solo quanto ne resta. */
export type Container = {
  id: string;
  name: string;
  type: VesselType;
  ml: number;
  /** quanto è pieno adesso, da 0 a 1 */
  level: number;
  /** ultimo aggiornamento del livello */
  t: number;
};

/** Come beve l'utente (domanda dell'onboarding). */
export type DrinkStyle = 'bicchiere' | 'sorsi' | 'borraccia' | 'misto';

export type Settings = {
  /** versione dello schema salvato */
  schema: 3;
  onboarded: boolean;
  /** per la base EFSA (donne e uomini hanno valori diversi); 'nd' = non indicato */
  sex: Sex;
  weightKg: number;
  /** l'utente ha indicato il peso (domanda facoltativa): se no, la base è quella EFSA */
  weightGiven: boolean;
  activity: Activity;
  needs: Needs;
  manualGoal: number | null; // null = calcolato
  reminders: boolean;
  wakeHour: number;
  sleepHour: number;
  /** capacità degli oggetti rapidi (ml, solo interni) */
  quick: Record<QuickKey, number>;
  /** oggetti rapidi mostrati in Oggi, nell'ordine scelto */
  quickShown: QuickKey[];
  /** contenitori personali */
  containers: Container[];
  drinkStyle: DrinkStyle[];
  /** giorno (YYYY-MM-DD) in cui il riepilogo serale è stato fatto o chiuso */
  recapDone?: string;
  /** promemoria serale per il riepilogo */
  recapReminder: boolean;
  /** messaggi quando non si apre l'app per un giorno o più */
  absenceNudges: boolean;
  /** l'invito a Sipp Plus è già stato mostrato (una volta sola, dopo il primo obiettivo) */
  plusInvited?: boolean;
  /** l'utente ha letto l'avviso per chi deve limitare i liquidi */
  restrictionNoted?: boolean;
};

export const DEFAULT_QUICK: Record<QuickKey, number> = {
  sorso: 30,
  bicchiere: 250,
  tazza: 250,
  bottiglietta: 500,
  bottiglia: 1000,
  borraccia: 750,
};

export const DEFAULT_SETTINGS: Settings = {
  schema: 3,
  onboarded: false,
  sex: 'nd',
  weightKg: 70,
  weightGiven: false,
  activity: 'leggero',
  needs: { caldo: false, gravidanza: false, allattamento: false },
  manualGoal: null,
  reminders: true,
  wakeHour: 8,
  sleepHour: 23,
  quick: DEFAULT_QUICK,
  quickShown: ['sorso', 'bicchiere', 'bottiglietta', 'borraccia'],
  containers: [],
  drinkStyle: [],
  recapReminder: true,
  absenceNudges: true,
};

export type Unlocked = Record<string, number>; // id traguardo -> timestamp

/** ml che contano per l'obiettivo */
export const sumDay = (d?: Day) => (d ? Math.max(0, d.drinks.reduce((s, x) => s + hydration(x.ml, x.kind), 0)) : 0);
export const waterOfDay = (d?: Day) => (d ? Math.max(0, d.drinks.filter((x) => !x.kind || x.kind === 'acqua').reduce((s, x) => s + x.ml, 0)) : 0);
export const caffeineOfDay = (d?: Day) => (d ? d.drinks.reduce((s, x) => s + (x.ml > 0 ? caffeineOf(x.ml, x.kind) : 0), 0) : 0);
/** le bevute vere (senza le correzioni del totale) */
export const realDrinks = (d?: Day) => (d ? d.drinks.filter((x) => x.src !== 'fix') : []);

/* ---------------- migrazione e validazione ---------------- */

const num = (v: unknown, min: number, max: number, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(Math.max(v, min), max) : fallback;

const VESSELS: VesselType[] = ['bicchiere', 'tazza', 'bottiglietta', 'bottiglia', 'borraccia'];

function cleanContainer(c: unknown, i: number): Container | null {
  if (!c || typeof c !== 'object') return null;
  const x = c as Record<string, unknown>;
  const type = VESSELS.includes(x.type as VesselType) ? (x.type as VesselType) : 'borraccia';
  return {
    id: typeof x.id === 'string' && x.id ? x.id : `c${i}-${type}`,
    name: typeof x.name === 'string' && x.name.trim() ? x.name.trim().slice(0, 24) : 'Borraccia',
    type,
    ml: Math.round(num(x.ml, 50, 3000, 750)),
    level: num(x.level, 0, 1, 1),
    t: num(x.t, 0, Number.MAX_SAFE_INTEGER, 0),
  };
}

/**
 * Porta impostazioni salvate da qualsiasi versione precedente allo schema 3.
 * Non perde mai dati: i valori sconosciuti o rotti tornano ai predefiniti.
 * v2: `containers` era { bicchiere, bottiglietta, borraccia } con le sole capacità.
 */
export function migrateSettings(raw: unknown): Settings {
  const s = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const quick = { ...DEFAULT_QUICK };
  let containers: Container[] = [];
  const old = s.containers;
  if (old && !Array.isArray(old) && typeof old === 'object') {
    const o = old as Record<string, unknown>;
    quick.bicchiere = Math.round(num(o.bicchiere, 50, 1000, quick.bicchiere));
    quick.bottiglietta = Math.round(num(o.bottiglietta, 100, 1500, quick.bottiglietta));
    quick.borraccia = Math.round(num(o.borraccia, 200, 3000, quick.borraccia));
  } else if (Array.isArray(old)) {
    containers = old.map(cleanContainer).filter((c): c is Container => !!c).slice(0, 8);
  }
  if (s.quick && typeof s.quick === 'object') {
    const q = s.quick as Record<string, unknown>;
    for (const k of QUICK_KEYS) quick[k] = Math.round(num(q[k], 10, 3000, quick[k]));
  }
  const shown = Array.isArray(s.quickShown) ? (s.quickShown as unknown[]).filter((k): k is QuickKey => QUICK_KEYS.includes(k as QuickKey)) : null;
  const needs = (s.needs && typeof s.needs === 'object' ? s.needs : {}) as Record<string, unknown>;
  const styles = Array.isArray(s.drinkStyle) ? (s.drinkStyle as unknown[]).filter((k): k is DrinkStyle => ['bicchiere', 'sorsi', 'borraccia', 'misto'].includes(k as string)) : [];
  const manual = typeof s.manualGoal === 'number' && Number.isFinite(s.manualGoal) ? Math.round(num(s.manualGoal, 500, 6000, 2000)) : null;
  return {
    schema: 3,
    onboarded: !!s.onboarded,
    sex: s.sex === 'donna' || s.sex === 'uomo' ? s.sex : 'nd',
    weightKg: Math.round(num(s.weightKg, 30, 200, 70)),
    // chi arriva dalla versione 2 aveva dato il peso nell'onboarding
    weightGiven: typeof s.weightGiven === 'boolean' ? s.weightGiven : s.schema !== 3 && !!s.onboarded && typeof s.weightKg === 'number',
    activity: ['sedentario', 'leggero', 'moderato', 'intenso'].includes(s.activity as string) ? (s.activity as Activity) : DEFAULT_SETTINGS.activity,
    needs: { caldo: !!needs.caldo, gravidanza: !!needs.gravidanza, allattamento: !!needs.allattamento },
    // senza peso l'obiettivo dev'essere manuale
    manualGoal: manual,
    reminders: s.reminders === undefined ? true : !!s.reminders,
    wakeHour: Math.round(num(s.wakeHour, 4, 12, 8)),
    sleepHour: Math.round(num(s.sleepHour, 19, 27, 23)),
    quick,
    quickShown: shown && shown.length ? shown : DEFAULT_SETTINGS.quickShown,
    containers,
    drinkStyle: styles,
    recapDone: typeof s.recapDone === 'string' ? s.recapDone : undefined,
    recapReminder: s.recapReminder === undefined ? true : !!s.recapReminder,
    absenceNudges: s.absenceNudges === undefined ? true : !!s.absenceNudges,
    restrictionNoted: !!s.restrictionNoted,
    plusInvited: !!s.plusInvited,
  };
}

const KINDS = ['acqua', 'espresso', 'lungo', 'cappuccino', 'te', 'latte', 'succo', 'cola'];
const SOURCES = ['quick', 'container', 'recap', 'manual', 'fix', 'widget', 'notification', 'watch'];

/** Ripulisce un registro (dall'archivio o da un backup importato). */
export function cleanLog(raw: unknown): Log {
  if (!raw || typeof raw !== 'object') return {};
  const out: Log = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !v || typeof v !== 'object') continue;
    const day = v as Record<string, unknown>;
    const drinks: Drink[] = [];
    for (const d of Array.isArray(day.drinks) ? day.drinks : []) {
      if (!d || typeof d !== 'object') continue;
      const x = d as Record<string, unknown>;
      if (typeof x.ml !== 'number' || typeof x.t !== 'number' || !Number.isFinite(x.ml) || !Number.isFinite(x.t)) continue;
      const src = SOURCES.includes(x.src as string) ? (x.src as DrinkSource) : undefined;
      // solo le correzioni possono essere negative
      if (x.ml <= 0 && src !== 'fix') continue;
      const item: Drink = { ml: Math.round(Math.max(-6000, Math.min(x.ml, 5000))), t: x.t };
      if (typeof x.kind === 'string' && KINDS.includes(x.kind) && x.kind !== 'acqua') item.kind = x.kind as DrinkKind;
      if (src) item.src = src;
      if (typeof x.cid === 'string') item.cid = x.cid;
      if (x.est === true) item.est = true;
      drinks.push(item);
    }
    drinks.sort((a, b) => a.t - b.t);
    out[k] = { drinks, goal: Math.round(num(day.goal, 0, 8000, 2000)) };
  }
  return out;
}

/* ---------------- backup ---------------- */

export type Backup = { app: 'sipp'; version: 3; exportedAt: string; settings: Settings; log: Log; unlocked: Unlocked };

export function makeBackup(settings: Settings, log: Log, unlocked: Unlocked): Backup {
  return { app: 'sipp', version: 3, exportedAt: new Date().toISOString(), settings, log, unlocked };
}

/** Legge un backup; lancia un errore leggibile se il file non è di Sipp. */
export function readBackup(text: string): { settings: Settings; log: Log; unlocked: Unlocked } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Il file non è un backup valido.');
  }
  const b = data as Partial<Backup>;
  if (!b || b.app !== 'sipp' || !b.log) throw new Error('Questo file non sembra un backup di Sipp.');
  const unlocked: Unlocked = {};
  if (b.unlocked && typeof b.unlocked === 'object') for (const [k, v] of Object.entries(b.unlocked)) if (typeof v === 'number') unlocked[k] = v;
  return { settings: { ...migrateSettings(b.settings), onboarded: true }, log: cleanLog(b.log), unlocked };
}

/* ---------------- contenitori ---------------- */

export const newContainerId = () => `c${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`;

export const VESSEL_LABEL: Record<VesselType, string> = {
  bicchiere: 'Bicchiere',
  tazza: 'Tazza',
  bottiglietta: 'Bottiglietta',
  bottiglia: 'Bottiglia',
  borraccia: 'Borraccia',
};

/** "la borraccia", "il bicchiere" */
export function article(name: string): string {
  let n = name.trim();
  // "Borraccia rossa" -> "borraccia rossa"; i nomi propri ("Stanley") restano come sono
  const [w, ...rest] = n.split(' ');
  if (['bicchiere', 'tazza', 'bottiglietta', 'bottiglia', 'borraccia', 'thermos', 'caraffa'].includes(w.toLowerCase())) n = [w.toLowerCase(), ...rest].join(' ');
  const low = n.toLowerCase();
  if (/^[aeiou]/.test(low)) return `l’${n}`;
  // il genere lo decide la prima parola ("Borraccia blu" è femminile)
  const head = low.split(' ')[0];
  const fem = /a$/.test(head) || /(ione|tà)$/.test(head);
  if (fem) return `la ${n}`;
  if (/^(s[bcdfgklmnpqrstvz]|z|gn|ps|x|y)/.test(low)) return `lo ${n}`;
  return `il ${n}`;
}

/** Illustrazione per il tipo di contenitore. */
export const VESSEL_ART: Record<VesselType, 'glass' | 'waterMug' | 'bottle' | 'bigBottle' | 'flask'> = {
  bicchiere: 'glass',
  tazza: 'waterMug',
  bottiglietta: 'bottle',
  bottiglia: 'bigBottle',
  borraccia: 'flask',
};

/** "dalla borraccia", "nel bicchiere", "dell’acqua": preposizione articolata davanti al nome */
export function withPrep(prep: 'di' | 'da' | 'in', name: string): string {
  const a = article(name);
  const stem = { di: 'de', da: 'da', in: 'ne' }[prep];
  if (a.startsWith('l’')) return `${stem}ll’${a.slice(2)}`;
  if (a.startsWith('il ')) return `${stem}l ${a.slice(3)}`;
  if (a.startsWith('lo ')) return `${stem}llo ${a.slice(3)}`;
  return `${stem}lla ${a.slice(3)}`;
}

/** il nome è femminile? ("borraccia", "tazza", "bottiglia") */
export const isFem = (name: string) => article(name).startsWith('la ') || /a$/.test(name.trim().toLowerCase().split(' ')[0]);

/** Un contenitore nuovo con i valori più comuni (fuori dal render: usa l'orologio). */
export const blankContainer = (type: VesselType = 'borraccia', ml = 750, name?: string): Container => ({
  id: newContainerId(),
  name: name ?? VESSEL_LABEL[type],
  type,
  ml,
  level: 1,
  t: Date.now(),
});

/** Storico in CSV (separatore ";" e virgola decimale, come vuole Excel in italiano). */
export function logToCsv(log: Log, label: (k?: string) => string): string {
  const SRC: Record<string, string> = { quick: 'rapido', container: 'contenitore', recap: 'riepilogo', manual: 'aggiunto dopo', fix: 'correzione', widget: 'widget', notification: 'notifica', watch: 'Apple Watch' };
  const rows = ['data;ora;bevanda;ml;origine;stima'];
  for (const k of Object.keys(log).sort()) {
    for (const d of log[k].drinks) {
      const t = new Date(d.t);
      const hh = `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;
      rows.push([k, hh, d.src === 'fix' ? 'correzione del totale' : label(d.kind), d.ml, SRC[d.src ?? ''] ?? '', d.est ? 'sì' : ''].join(';'));
    }
  }
  return '\uFEFF' + rows.join('\r\n');
}
