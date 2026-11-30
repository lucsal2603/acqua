/**
 * Stato dell'animazione d'entrata: la schermata Oggi aspetta che finisca
 * prima di far salire la sua acqua, così i due movimenti si passano il testimone.
 */
let active = false;
const listeners = new Set<() => void>();

export const intro = {
  isActive: () => active,
  start() {
    active = true;
  },
  end() {
    if (!active) return;
    active = false;
    listeners.forEach((l) => l());
    listeners.clear();
  },
  /** chiama `cb` appena l'entrata è finita (subito se non è in corso) */
  whenDone(cb: () => void) {
    if (!active) cb();
    else listeners.add(cb);
    return () => listeners.delete(cb);
  },
};
