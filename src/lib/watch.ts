import SippWatch, { type WatchState } from '../../modules/sipp-watch';
import type { Drink } from './model';

/** Manda all'Apple Watch lo stato del giorno (solo iPhone con l'app per l'orologio installata). */
export function pushWatch(state: WatchState) {
  try {
    SippWatch?.update(state);
  } catch {
    // orologio non disponibile
  }
}

/** Bicchieri segnati dal polso mentre l'app sul telefono era chiusa o in background. */
export function pullWatchDrinks(): Drink[] {
  try {
    const list = SippWatch?.takePending() ?? [];
    return list
      .filter((d) => typeof d.ml === 'number' && d.ml > 0 && typeof d.t === 'number')
      .map((d) => ({ ml: Math.round(d.ml), t: Math.round(d.t), src: 'watch' as const }));
  } catch {
    return [];
  }
}

/** Avvisa quando arriva un bicchiere dall'orologio con l'app aperta. */
export function onWatchDrink(cb: () => void): () => void {
  try {
    const sub = SippWatch?.addListener('onWatchDrink', cb);
    return () => sub?.remove();
  } catch {
    return () => {};
  }
}
