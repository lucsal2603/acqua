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
  sizes: number[];
  tint: string; // colore d'accento della bevanda
};

/**
 * Valori indicativi. Le bevande con caffeina idratano quasi come l'acqua se moderate,
 * per questo contano in parte; la caffeina va invece tenuta d'occhio.
 */
export const BEVERAGES: Beverage[] = [
  { key: 'acqua', label: 'Acqua', icon: 'glass', factor: 1, caffeine: 0, serving: 250, sizes: [150, 250, 500, 750], tint: '#0A95FF' },
  { key: 'espresso', label: 'Espresso', icon: 'espresso', factor: 0.8, caffeine: 65, serving: 30, sizes: [30, 60], tint: '#6B4A3A' },
  { key: 'lungo', label: 'Caffè lungo', icon: 'cup', factor: 0.8, caffeine: 80, serving: 150, sizes: [150, 250], tint: '#7A5440' },
  { key: 'cappuccino', label: 'Cappuccino', icon: 'cappuccino', factor: 0.85, caffeine: 65, serving: 150, sizes: [150, 250], tint: '#B07A52' },
  { key: 'te', label: 'Tè', icon: 'tea', factor: 0.9, caffeine: 40, serving: 250, sizes: [200, 250, 350], tint: '#C98A2B' },
  { key: 'latte', label: 'Latte', icon: 'milk', factor: 0.9, caffeine: 0, serving: 250, sizes: [200, 250], tint: '#8AA4B8' },
  { key: 'succo', label: 'Succo', icon: 'juice', factor: 0.85, caffeine: 0, serving: 200, sizes: [200, 330], tint: '#F08A24' },
  { key: 'cola', label: 'Cola', icon: 'can', factor: 0.8, caffeine: 32, serving: 330, sizes: [330, 500], tint: '#B3262E' },
];

export const bev = (k?: DrinkKind): Beverage => BEVERAGES.find((b) => b.key === (k ?? 'acqua')) ?? BEVERAGES[0];

/** ml che contano per l'obiettivo */
export const hydration = (ml: number, k?: DrinkKind) => Math.round(ml * bev(k).factor);

/** mg di caffeina */
export const caffeineOf = (ml: number, k?: DrinkKind) => {
  const b = bev(k);
  return b.caffeine ? Math.round((b.caffeine * ml) / b.serving) : 0;
};

/** Limite giornaliero indicativo (EFSA): 400 mg per gli adulti, 200 mg in gravidanza o allattamento. */
export const caffeineLimit = (needs: { gravidanza: boolean; allattamento: boolean }) =>
  needs.gravidanza || needs.allattamento ? 200 : 400;
