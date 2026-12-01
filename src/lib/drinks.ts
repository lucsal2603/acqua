import type { ArtName } from '@/components/DrinkArt';
import type { IconName } from '@/components/Icons';

export type DrinkKind = 'acqua' | 'espresso' | 'lungo' | 'cappuccino' | 'te' | 'latte' | 'succo' | 'cola';

export type Beverage = {
  key: DrinkKind;
  label: string;
  icon: IconName;
  /** quota del volume che conta per l'idratazione */
  factor: number;
  /** caffeina (mg) per la porzione di riferimento */
  caffeine: number;
  serving: number; // ml della porzione di riferimento
  /** porzioni comprensibili: nessuno sa quanti ml beve, ma sa cos'è un bicchiere */
  portions: Portion[];
  tint: string; // colore d'accento della bevanda
};

export type Portion = { key: string; label: string; ml: number; icon: IconName; phrase: string };

const P = (key: string, label: string, ml: number, icon: IconName, phrase: string): Portion => ({ key, label, ml, icon, phrase });

/**
 * Quanto conta ogni bevanda e quanta caffeina contiene (fonti in docs/FONTI.md).
 * - Idratazione: nello studio di Maughan et al. 2016 (Am J Clin Nutr) caffè, tè, cola e succo
 *   d'arancia non trattengono meno liquidi dell'acqua; il latte anzi ne trattiene di più.
 *   Per questo ogni bevanda conta per intero (factor 1): niente penalità inventate.
 * - Caffeina: valori indicativi EFSA (2015) per porzione: espresso 80 mg, caffè filtro 90 mg
 *   per 200 ml, tè nero 50 mg per 220 ml, cola 40 mg per 355 ml. Il contenuto reale varia molto
 *   (fino a sei volte tra un espresso e l'altro, Crozier et al. 2012): sono stime.
 *   Il cappuccino si prepara con un espresso, quindi ne ha la stessa caffeina.
 */
export const BEVERAGES: Beverage[] = [
  {
    key: 'acqua', label: 'Acqua', icon: 'glass', factor: 1, caffeine: 0, serving: 250, tint: '#0A95FF',
    portions: [P('sorso', 'Sorso', 30, 'drop', 'un sorso'), P('bicchiere', 'Bicchiere', 250, 'glass', 'un bicchiere'), P('bottiglietta', 'Bottiglietta', 500, 'bottle', 'una bottiglietta'), P('borraccia', 'Borraccia', 750, 'flask', 'una borraccia')],
  },
  {
    // la caffeina dipende dal caffè macinato, non dall'acqua: una tazzina è una dose
    key: 'espresso', label: 'Espresso', icon: 'espresso', factor: 1, caffeine: 80, serving: 30, tint: '#6B4A3A',
    portions: [P('tazzina', 'Tazzina', 30, 'espresso', 'una tazzina'), P('doppio', 'Doppio', 60, 'espresso', 'un doppio')],
  },
  {
    key: 'lungo', label: 'Caffè lungo', icon: 'cup', factor: 1, caffeine: 90, serving: 200, tint: '#7A5440',
    portions: [P('tazza', 'Tazza', 150, 'cup', 'una tazza'), P('tazza-grande', 'Tazza grande', 250, 'cup', 'una tazza grande')],
  },
  {
    key: 'cappuccino', label: 'Cappuccino', icon: 'cappuccino', factor: 1, caffeine: 80, serving: 150, tint: '#B07A52',
    portions: [P('tazza', 'Tazza', 150, 'cappuccino', 'una tazza'), P('tazza-grande', 'Tazza grande', 250, 'cappuccino', 'una tazza grande')],
  },
  {
    key: 'te', label: 'Tè', icon: 'tea', factor: 1, caffeine: 50, serving: 220, tint: '#C98A2B',
    portions: [P('tazza', 'Tazza', 250, 'tea', 'una tazza'), P('tazza-grande', 'Tazza grande', 350, 'tea', 'una tazza grande')],
  },
  {
    key: 'latte', label: 'Latte', icon: 'milk', factor: 1, caffeine: 0, serving: 250, tint: '#8AA4B8',
    portions: [P('bicchiere', 'Bicchiere', 200, 'glass', 'un bicchiere'), P('tazza', 'Tazza', 250, 'cup', 'una tazza')],
  },
  {
    key: 'succo', label: 'Succo', icon: 'juice', factor: 1, caffeine: 0, serving: 200, tint: '#F08A24',
    portions: [P('bicchiere', 'Bicchiere', 200, 'juice', 'un bicchiere'), P('brick', 'Brick', 330, 'milk', 'un brick')],
  },
  {
    key: 'cola', label: 'Cola', icon: 'can', factor: 1, caffeine: 40, serving: 355, tint: '#B3262E',
    portions: [P('lattina', 'Lattina', 330, 'can', 'una lattina'), P('bottiglietta', 'Bottiglietta', 500, 'bottle', 'una bottiglietta')],
  },
];

export const bev = (k?: DrinkKind): Beverage => BEVERAGES.find((b) => b.key === (k ?? 'acqua')) ?? BEVERAGES[0];

/** ml che contano per l'obiettivo */
export const hydration = (ml: number, k?: DrinkKind) => Math.round(ml * bev(k).factor);

/** mg di caffeina */
export const caffeineOf = (ml: number, k?: DrinkKind) => {
  const b = bev(k);
  return b.caffeine ? Math.round((b.caffeine * ml) / b.serving) : 0;
};

export type QuickKey = 'sorso' | 'bicchiere' | 'tazza' | 'bottiglietta' | 'bottiglia' | 'borraccia';

export const QUICK_INFO: Record<QuickKey, { label: string; phrase: string; art: ArtName; icon: IconName }> = {
  sorso: { label: 'Sorso', phrase: 'un sorso', art: 'sip', icon: 'drop' },
  bicchiere: { label: 'Bicchiere', phrase: 'un bicchiere', art: 'glass', icon: 'glass' },
  tazza: { label: 'Tazza', phrase: 'una tazza', art: 'waterMug', icon: 'cup' },
  bottiglietta: { label: 'Bottiglietta', phrase: 'una bottiglietta', art: 'bottle', icon: 'bottle' },
  bottiglia: { label: 'Bottiglia', phrase: 'una bottiglia', art: 'bigBottle', icon: 'bottle' },
  borraccia: { label: 'Borraccia', phrase: 'una borraccia', art: 'flask', icon: 'flask' },
};

/** Gli oggetti rapidi per l'acqua, con le capacità scelte dall'utente. */
export function quickPortions(sizes: Record<QuickKey, number>, shown: QuickKey[]): Portion[] {
  return shown.map((k) => P(k, QUICK_INFO[k].label, sizes[k], QUICK_INFO[k].icon, QUICK_INFO[k].phrase));
}

/** Il sorso non si misura: è una stima, e lo diciamo. */
export const isEstimate = (portionKey: string) => portionKey === 'sorso';

/** Testo del pulsante principale: "Ho bevuto un bicchiere", "Ho finito la borraccia". */
export function finishLabel(p: Portion, b: Beverage): string {
  if (b.key !== 'acqua') return `Aggiungi ${p.phrase}`;
  if (p.key === 'sorso') return 'Ho bevuto un sorso';
  if (p.key === 'bicchiere' || p.key === 'tazza') return `Ho bevuto ${p.phrase}`;
  return `Ho finito la ${p.label.toLowerCase()}`;
}

/** Un bicchiere "tipo": l'unità che tutti capiscono. */
export const GLASS_ML = 250;

/** 1330 ml -> "5": bicchieri interi, la precisione la dà la percentuale */
export function glasses(mlValue: number): string {
  return String(Math.round(mlValue / GLASS_ML));
}

/** "un bicchiere d'acqua", "una tazzina di espresso" */
export function portionPhrase(p: Portion, b: Beverage): string {
  if (b.key === 'acqua') return `${p.phrase} d’acqua`;
  return `${p.phrase} di ${b.label.toLowerCase()}`;
}

/**
 * Limite giornaliero indicativo (EFSA 2015): 400 mg per gli adulti sani, 200 mg in gravidanza
 * o allattamento. Dose singola fino a 200 mg; già 100 mg vicino al sonno possono disturbarlo.
 */
export const caffeineLimit = (needs: { gravidanza: boolean; allattamento: boolean }) =>
  needs.gravidanza || needs.allattamento ? 200 : 400;

/* ---------- illustrazioni ---------- */

const BEV_ART: Record<DrinkKind, ArtName> = {
  acqua: 'glass',
  espresso: 'espresso',
  lungo: 'mug',
  cappuccino: 'cappuccino',
  te: 'tea',
  latte: 'milk',
  succo: 'juice',
  cola: 'can',
};

export const bevArt = (k?: DrinkKind): ArtName => BEV_ART[k ?? 'acqua'];

export function portionArt(k: DrinkKind, portionKey: string): ArtName {
  if (k === 'acqua' && portionKey in QUICK_INFO) return QUICK_INFO[portionKey as QuickKey].art;
  const map: Record<string, ArtName> = {
    'espresso:doppio': 'doppio',
    'latte:bicchiere': 'milkGlass',
    'latte:tazza': 'mug',
    'succo:brick': 'brick',
    'cola:bottiglietta': 'colaBottle',
  };
  return map[`${k}:${portionKey}`] ?? bevArt(k);
}

/** Illustrazione di un sorso registrato (per l'acqua si deduce dal volume). */
export function drinkArt(ml: number, k?: DrinkKind): ArtName {
  if (!k || k === 'acqua') return ml < 80 ? 'sip' : ml <= 300 ? 'glass' : ml <= 600 ? 'bottle' : ml <= 800 ? 'flask' : 'bigBottle';
  if (k === 'espresso' && ml >= 60) return 'doppio';
  return bevArt(k);
}

/** 380 ml -> "un bicchiere e mezzo": a mezzi bicchieri, mai ml. */
export function glassPhrase(mlValue: number): string {
  const halves = Math.round((mlValue / GLASS_ML) * 2);
  if (halves <= 0) return mlValue > 0 ? 'qualche sorso' : 'niente';
  if (halves === 1) return 'mezzo bicchiere';
  const whole = Math.floor(halves / 2);
  const half = halves % 2 === 1;
  const base = whole === 1 ? 'un bicchiere' : `${whole} bicchieri`;
  return half ? `${base} e mezzo` : base;
}

/** "Piena", "Tre quarti", "Metà"... per leggere un livello senza guardare il colore */
export function levelWord(level: number, fem = true): string {
  const e = fem ? 'a' : 'o';
  if (level >= 0.95) return `Pien${e}`;
  if (level >= 0.7) return 'Tre quarti';
  if (level >= 0.4) return 'Metà';
  if (level >= 0.12) return 'Un quarto';
  if (level > 0.02) return `Quasi vuot${e}`;
  return `Vuot${e}`;
}

/**
 * Bicchieri dell'obiettivo: arrotondati per eccesso, così "N bicchieri" basta davvero
 * a raggiungerlo (1,6 L = 7 bicchieri da 250 ml, non 6).
 */
export const goalGlasses = (goal: number) => Math.max(1, Math.ceil(goal / GLASS_ML - 0.05));

/** Bicchieri bevuti mostrati accanto all'obiettivo: mai "pieno" se non lo è, mai "7 su 6". */
export function drunkGlasses(total: number, goal: number): number {
  const g = goalGlasses(goal);
  const n = Math.round(total / GLASS_ML);
  return total >= goal ? Math.max(n, g) : Math.min(n, g - 1);
}
