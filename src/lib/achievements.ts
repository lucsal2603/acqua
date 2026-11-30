import type { Stats } from './stats';

export type Glyph = 'drop' | 'target' | 'flame' | 'sunrise' | 'wave' | 'bottle' | 'stack' | 'crown' | 'calendar' | 'balance' | 'ocean' | 'spark' | 'bean' | 'cappuccino';

export type Achievement = {
  id: string;
  title: string;
  desc: string;
  glyph: Glyph;
  progress: (s: Stats) => [current: number, target: number];
};

const flag = (b: boolean): [number, number] => [b ? 1 : 0, 1];

/**
 * Traguardi: premiano la costanza, mai la quantità. Nessun premio per bere molto più
 * dell'obiettivo o grandi volumi in poco tempo (rimossi "Oltre il bordo" e "Grande sete").
 */
export const ACHIEVEMENTS: Achievement[] = [
  { id: 'primo-sorso', title: 'Primo sorso', desc: 'Registra il tuo primo bicchiere', glyph: 'drop', progress: (s) => [Math.min(s.drinks, 1), 1] },
  { id: 'centro', title: 'Centro', desc: 'Raggiungi l’obiettivo per la prima volta', glyph: 'target', progress: (s) => [Math.min(s.goalDays, 1), 1] },
  { id: 'tre-di-fila', title: 'Tre di fila', desc: '3 giorni consecutivi a obiettivo', glyph: 'flame', progress: (s) => [Math.min(s.bestStreak, 3), 3] },
  { id: 'settimana', title: 'Settimana piena', desc: '7 giorni consecutivi a obiettivo', glyph: 'calendar', progress: (s) => [Math.min(s.bestStreak, 7), 7] },
  { id: 'mattiniero', title: 'Mattiniero', desc: 'Bevi un bicchiere prima delle 8:00', glyph: 'sunrise', progress: (s) => flag(s.earliestMinute < 8 * 60) },
  { id: 'due-settimane', title: 'Due settimane', desc: 'Annota quello che bevi per 14 giorni', glyph: 'bottle', progress: (s) => [Math.min(s.daysLogged, 14), 14] },
  { id: 'costante', title: 'Costante', desc: '8 sorsi registrati in un giorno', glyph: 'stack', progress: (s) => [Math.min(s.maxDrinksInDay, 8), 8] },
  { id: 'equilibrio', title: 'Equilibrio', desc: 'Obiettivo raggiunto bevendo mattina, pomeriggio e sera', glyph: 'balance', progress: (s) => flag(s.balancedGoalDay) },
  { id: 'weekend', title: 'Weekend fresco', desc: 'Obiettivo sabato e domenica', glyph: 'spark', progress: (s) => flag(s.goalWeekend) },
  { id: 'assaggiatore', title: 'Assaggiatore', desc: 'Registra 5 bevande diverse', glyph: 'cappuccino', progress: (s) => [Math.min(s.kindsTried, 5), 5] },
  { id: 'pausa-caffe', title: 'Pausa caffè', desc: 'Una giornata a obiettivo senza caffeina', glyph: 'bean', progress: (s) => flag(s.coffeeBreak) },
  { id: 'ritmo', title: 'Ritmo', desc: 'Obiettivo raggiunto bevendo mattina, pomeriggio e sera per 3 giorni', glyph: 'wave', progress: (s) => [Math.min(s.balancedDays, 3), 3] },
  { id: 'dieci-litri', title: 'Dieci litri', desc: '10 litri bevuti in totale', glyph: 'drop', progress: (s) => [Math.min(Math.floor(s.totalMl / 1000), 10), 10] },
  { id: 'cento-litri', title: 'Cento litri', desc: '100 litri bevuti in totale', glyph: 'ocean', progress: (s) => [Math.min(Math.floor(s.totalMl / 1000), 100), 100] },
  { id: 'marea', title: 'Marea', desc: '30 giorni consecutivi a obiettivo', glyph: 'crown', progress: (s) => [Math.min(s.bestStreak, 30), 30] },
];

export const isUnlocked = (a: Achievement, s: Stats) => {
  const [c, t] = a.progress(s);
  return c >= t;
};
