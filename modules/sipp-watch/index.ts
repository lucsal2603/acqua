import { NativeModule, requireOptionalNativeModule } from 'expo';

export type WatchState = {
  /** giorno a cui si riferiscono i dati (YYYY-MM-DD) */
  day: string;
  /** bicchieri bevuti e obiettivo, già calcolati come nell'app */
  drunk: number;
  goalGlasses: number;
  /** ml totali e obiettivo, per la percentuale */
  total: number;
  goal: number;
  /** capacità del bicchiere dell'utente */
  glassMl: number;
  /** prossimo promemoria (ms), 0 se non c'è */
  next: number;
  /** istante dell'ultimo bicchiere arrivato dall'orologio già registrato (ms): l'orologio non lo conta due volte */
  watchT: number;
};

export type WatchDrink = { ml: number; t: number; src?: string };

type Events = { onWatchDrink: () => void };

declare class SippWatchNative extends NativeModule<Events> {
  isSupported(): boolean;
  update(state: WatchState): void;
  takePending(): WatchDrink[];
}

/** null su Android, sul web e in Expo Go: lì l'orologio non c'è */
export default requireOptionalNativeModule<SippWatchNative>('SippWatch');
