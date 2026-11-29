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
 * Valori indicativi. Le bevande con caffeina idratano quasi come l'acqua se moderate,
 * per questo contano in parte; la caffeina va invece tenuta d'occhio.
 */
export const BEVERAGES: Beverage[] = [
  {
    key: 'acqua', label: 'Acqua', icon: 'glass', factor: 1, caffeine: 0, serving: 250, tint: '#0A95FF',
    portions: [P('sorso', 'Sorso', 50, 'drop', 'un sorso'), P('bicchiere', 'Bicchiere', 250, 'glass', 'un bicchiere'), P('bottiglietta', 'Bottiglietta', 500, 'bottle', 'una bottiglietta'), P('borraccia', 'Borraccia', 750, 'flask', 'una borraccia')],
  },
  {
    key: 'espresso', label: 'Espresso', icon: 'espresso', factor: 0.8, caffeine: 65, serving: 30, tint: '#6B4A3A',
    portions: [P('tazzina', 'Tazzina', 30, 'espresso', 'una tazzina'), P('doppio', 'Doppio', 60, 'espresso', 'un doppio')],
  },
  {
    key: 'lungo', label: 'Caffè lungo', icon: 'cup', factor: 0.8, caffeine: 80, serving: 150, tint: '#7A5440',
    portions: [P('tazza', 'Tazza', 150, 'cup', 'una tazza'), P('tazza-grande', 'Tazza grande', 250, 'cup', 'una tazza grande')],
  },
  {
    key: 'cappuccino', label: 'Cappuccino', icon: 'cappuccino', factor: 0.85, caffeine: 65, serving: 150, tint: '#B07A52',
    portions: [P('tazza', 'Tazza', 150, 'cappuccino', 'una tazza'), P('tazza-grande', 'Tazza grande', 250, 'cappuccino', 'una tazza grande')],
  },
  {
    key: 'te', label: 'Tè', icon: 'tea', factor: 0.9, caffeine: 40, serving: 250, tint: '#C98A2B',
    portions: [P('tazza', 'Tazza', 250, 'tea', 'una tazza'), P('tazza-grande', 'Tazza grande', 350, 'tea', 'una tazza grande')],
  },
  {
    key: 'latte', label: 'Latte', icon: 'milk', factor: 0.9, caffeine: 0, serving: 250, tint: '#8AA4B8',
    portions: [P('bicchiere', 'Bicchiere', 200, 'glass', 'un bicchiere'), P('tazza', 'Tazza', 250, 'cup', 'una tazza')],
  },
  {
    key: 'succo', label: 'Succo', icon: 'juice', factor: 0.85, caffeine: 0, serving: 200, tint: '#F08A24',
    portions: [P('bicchiere', 'Bicchiere', 200, 'juice', 'un bicchiere'), P('brick', 'Brick', 330, 'milk', 'un brick')],
  },
  {
    key: 'cola', label: 'Cola', icon: 'can', factor: 0.8, caffeine: 32, serving: 330, tint: '#B3262E',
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

/** I contenitori d'acqua dell'utente, con le capacità impostate nel Profilo. */
export function waterPortions(c: { bicchiere: number; bottiglietta: number; borraccia: number }): Portion[] {
  return [
    P('bicchiere', 'Bicchiere', c.bicchiere, 'glass', 'un bicchiere'),
    P('bottiglietta', 'Bottiglietta', c.bottiglietta, 'bottle', 'una bottiglietta'),
    P('borraccia', 'Borraccia', c.borraccia, 'flask', 'una borraccia'),
  ];
}

/** Testo del pulsante principale: "Ho bevuto un bicchiere", "Ho finito la borraccia". */
export function finishLabel(p: Portion, b: Beverage): string {
  if (b.key !== 'acqua') return `Aggiungi ${p.phrase}`;
  if (p.key === 'bicchiere') return 'Ho bevuto un bicchiere';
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

/** Limite giornaliero indicativo (EFSA): 400 mg per gli adulti, 200 mg in gravidanza o allattamento. */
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
  const map: Record<string, ArtName> = {
    'acqua:bicchiere': 'glass',
    'acqua:bottiglietta': 'bottle',
    'acqua:borraccia': 'flask',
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
  if (!k || k === 'acqua') return ml <= 300 ? 'glass' : ml <= 600 ? 'bottle' : 'flask';
  if (k === 'espresso' && ml >= 60) return 'doppio';
  return bevArt(k);
}
