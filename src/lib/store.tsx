import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { Achievement, ACHIEVEMENTS, isUnlocked } from './achievements';
import { dayKey } from './dates';
import { computeGoal, GoalBreakdown, goalInput } from './goal';
import { caffeineLimit, DrinkKind, drunkGlasses, goalGlasses } from './drinks';
import { caffeineOfDay, cleanLog, Container, DEFAULT_SETTINGS, Drink, Log, makeBackup, migrateSettings, readBackup, Settings, sumDay, Unlocked } from './model';
import { onDrinkAction, pullPendingDrinks, syncReminders } from './reminders';
import { computeStats, Stats } from './stats';
import { pullWidgetDrinks, pushWidget } from './widget';
import { onWatchDrink, pullWatchDrinks, pushWatch } from './watch';
import { todaySips } from './plan';

// Le chiavi restano "v2": lo schema dentro è versionato (settings.schema) e migrato al caricamento.
const K = { settings: 'sipp.v2.settings', log: 'sipp.v2.log', unlocked: 'sipp.v2.unlocked' };

/** Opzioni di una bevuta: origine, contenitore, stima, orario (per gli inserimenti a posteriori). */
export type DrinkExtra = Pick<Drink, 'src' | 'cid' | 'est'> & { t?: number };

/** Ciò che serve per annullare l'ultima azione. */
export type UndoInfo = { day: string; drinkT?: number; container?: Container };

type Store = {
  ready: boolean;
  /** l'utente aveva già fatto l'onboarding quando l'app è stata aperta */
  launchOnboarded: boolean;
  settings: Settings;
  log: Log;
  unlocked: Unlocked;
  goal: number;
  breakdown: GoalBreakdown;
  today: string;
  todayDrinks: Drink[];
  total: number;
  caffeine: number;
  caffeineMax: number;
  stats: Stats;
  celebrations: Achievement[];
  consumeCelebration: () => void;
  addDrink: (ml: number, kind?: DrinkKind, extra?: DrinkExtra) => Drink;
  addMany: (drinks: Drink[]) => void;
  removeDrink: (day: string, t: number) => void;
  restoreDrink: (day: string, d: Drink) => void;
  /** modifica una voce (quantità, bevanda, orario: se cambia giorno la sposta) */
  updateDrink: (day: string, t: number, patch: Partial<Pick<Drink, 'ml' | 'kind' | 't'>>) => void;
  /** porta il totale di un giorno a `targetMl` con una voce di correzione */
  setDayTotal: (day: string, targetMl: number) => number;
  /** contenitori personali */
  setContainerLevel: (id: string, level: number) => { drink: Drink | null; undo: UndoInfo };
  finishContainer: (id: string) => { drink: Drink | null; undo: UndoInfo };
  refillContainer: (id: string, level?: number) => UndoInfo;
  saveContainer: (c: Container) => void;
  deleteContainer: (id: string) => void;
  undo: (u: UndoInfo) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  exportBackup: () => string;
  importBackup: (text: string) => Promise<void>;
  resetAll: () => Promise<void>;
};

const Ctx = createContext<Store | null>(null);

export function useSipp(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useSipp fuori da SippProvider');
  return s;
}

function insertDrinks(log: Log, drinks: Drink[], goal: number): Log {
  if (!drinks.length) return log;
  const next = { ...log };
  for (const d of drinks) {
    const k = dayKey(new Date(d.t));
    const day = next[k] ?? { drinks: [], goal };
    if (day.drinks.some((x) => x.t === d.t)) continue;
    next[k] = { ...day, drinks: [...day.drinks, d].sort((a, b) => a.t - b.t) };
  }
  return next;
}

/** Un orario libero nel registro: due voci non possono avere lo stesso istante. */
function freeTime(log: Log, t: number): number {
  const day = log[dayKey(new Date(t))];
  let x = Math.round(t);
  while (day?.drinks.some((d) => d.t === x)) x += 1;
  return x;
}

const clamp01 = (n: number) => Math.min(Math.max(n, 0), 1);
/** i livelli scattano a quarti di contenitore? no: si tiene la precisione del dito, arrotondata al 5% */
const snap = (n: number) => Math.round(clamp01(n) * 20) / 20;

export function SippProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [launchOnboarded, setLaunchOnboarded] = useState(false);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [log, setLog] = useState<Log>({});
  const [unlocked, setUnlocked] = useState<Unlocked>({});
  const [today, setToday] = useState(dayKey());
  const [celebrations, setCelebrations] = useState<Achievement[]>([]);
  const [openTick, setOpenTick] = useState(0);

  // Copie sincrone per i gestori di evento (tocchi rapidi, callback asincrone)
  const logRef = useRef<Log>({});
  const unlockedRef = useRef<Unlocked>({});
  const settingsRef = useRef<Settings>(DEFAULT_SETTINGS);

  const breakdown = useMemo(
    () => computeGoal(goalInput(settings)),
    [settings]
  );
  const goal = settings.manualGoal ?? breakdown.total;

  const goalOf = (s: Settings) => s.manualGoal ?? computeGoal(goalInput(s)).total;

  /** Applica un nuovo log: salva, e sblocca i traguardi raggiunti. */
  const commitLog = useCallback((next: Log, celebrate = true) => {
    logRef.current = next;
    setLog(next);
    AsyncStorage.setItem(K.log, JSON.stringify(next));
    const st = computeStats(next);
    const fresh = ACHIEVEMENTS.filter((a) => !unlockedRef.current[a.id] && isUnlocked(a, st));
    if (!fresh.length) return;
    const now = Date.now();
    const u = { ...unlockedRef.current, ...Object.fromEntries(fresh.map((a) => [a.id, now])) };
    unlockedRef.current = u;
    setUnlocked(u);
    AsyncStorage.setItem(K.unlocked, JSON.stringify(u));
    if (celebrate) setCelebrations((c) => [...c, ...fresh]);
  }, []);

  const commitSettings = useCallback((next: Settings) => {
    settingsRef.current = next;
    setSettings(next);
    AsyncStorage.setItem(K.settings, JSON.stringify(next));
  }, []);

  // Caricamento iniziale
  useEffect(() => {
    (async () => {
      const [s, l, u] = await Promise.all([K.settings, K.log, K.unlocked].map((k) => AsyncStorage.getItem(k)));
      // dati rotti o di versioni precedenti: si migrano senza perdere nulla
      const parse = (x: string | null) => {
        try {
          return x ? JSON.parse(x) : null;
        } catch {
          return null;
        }
      };
      const st: Settings = s ? migrateSettings(parse(s)) : DEFAULT_SETTINGS;
      const lg: Log = cleanLog(parse(l));
      if (s) AsyncStorage.setItem(K.settings, JSON.stringify(st));
      settingsRef.current = st;
      setSettings(st);
      setLaunchOnboarded(st.onboarded);
      unlockedRef.current = parse(u) ?? {};
      setUnlocked(unlockedRef.current);
      // al primo caricamento i traguardi già maturati si sbloccano in silenzio
      const external = [...(await pullWidgetDrinks()), ...(await pullPendingDrinks()), ...pullWatchDrinks()];
      // l'obiettivo di oggi segue sempre il calcolo attuale (i giorni passati restano com'erano)
      const tk = dayKey();
      if (lg[tk] && lg[tk].goal !== goalOf(st)) lg[tk] = { ...lg[tk], goal: goalOf(st) };
      commitLog(insertDrinks(lg, external, goalOf(st)), false);
      setReady(true);
    })();
  }, [commitLog]);

  // Ritorno in primo piano: nuovo giorno e sorsi aggiunti dal widget
  useEffect(() => {
    const sub = AppState.addEventListener('change', async (st) => {
      if (st !== 'active') return;
      setToday(dayKey());
      setOpenTick((n) => n + 1);
      // bevute arrivate da fuori: widget, tasti delle notifiche, Apple Watch
      const external = [...(await pullWidgetDrinks()), ...(await pullPendingDrinks()), ...pullWatchDrinks()];
      if (external.length) commitLog(insertDrinks(logRef.current, external, goalOf(settingsRef.current)));
    });
    const timer = setInterval(() => setToday(dayKey()), 60_000);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, [commitLog]);

  // "Ho bevuto un bicchiere" dalla notifica con l'app aperta: stesso orario = nessun doppione
  useEffect(() => {
    if (!ready) return;
    return onDrinkAction((d) => {
      setToday(dayKey());
      commitLog(insertDrinks(logRef.current, [d], goalOf(settingsRef.current)));
    });
  }, [ready, commitLog]);

  // bicchieri segnati sull'Apple Watch con l'app aperta
  useEffect(() => {
    if (!ready) return;
    return onWatchDrink(() => {
      const fromWatch = pullWatchDrinks();
      if (!fromWatch.length) return;
      setToday(dayKey());
      commitLog(insertDrinks(logRef.current, fromWatch, goalOf(settingsRef.current)));
    });
  }, [ready, commitLog]);

  const stats = useMemo(() => computeStats(log), [log]);
  const todayDrinks = useMemo(() => log[today]?.drinks ?? [], [log, today]);
  const total = sumDay(log[today]);
  const caffeine = caffeineOfDay(log[today]);
  const caffeineMax = caffeineLimit(settings.needs);

  // Promemoria intelligenti e widget seguono i dati (sistemi esterni)
  useEffect(() => {
    if (!ready) return;
    const last = todayDrinks.length ? todayDrinks[todayDrinks.length - 1].t : null;
    syncReminders(settings, goal, total, last, stats.streak);
    pushWidget({ day: today, total, goal, streak: stats.streak });
    const next = settings.reminders ? todaySips(new Date(), last, total, goal, settings)[0] : undefined;
    pushWatch({
      day: today,
      drunk: drunkGlasses(total, goal),
      goalGlasses: goalGlasses(goal),
      total,
      goal,
      glassMl: settings.quick.bicchiere,
      next: next ? next.getTime() : 0,
      watchT: todayDrinks.reduce((m, d) => (d.src === 'watch' ? Math.max(m, d.t) : m), 0),
    });
  }, [ready, settings, goal, total, today, stats.streak, todayDrinks, openTick]);

  const addDrink = useCallback(
    (ml: number, kind?: DrinkKind, extra?: DrinkExtra) => {
      const t = freeTime(logRef.current, extra?.t ?? Date.now());
      const d: Drink = { ml: Math.round(ml), t };
      if (kind && kind !== 'acqua') d.kind = kind;
      if (extra?.src) d.src = extra.src;
      if (extra?.cid) d.cid = extra.cid;
      if (extra?.est) d.est = true;
      setToday(dayKey());
      commitLog(insertDrinks(logRef.current, [d], goalOf(settingsRef.current)));
      return d;
    },
    [commitLog]
  );

  const addMany = useCallback(
    (drinks: Drink[]) => {
      if (!drinks.length) return;
      setToday(dayKey());
      let l = logRef.current;
      const fixed = drinks.map((d) => {
        const x = { ...d, t: freeTime(l, d.t) };
        l = insertDrinks(l, [x], goalOf(settingsRef.current));
        return x;
      });
      commitLog(insertDrinks(logRef.current, fixed, goalOf(settingsRef.current)));
    },
    [commitLog]
  );

  const removeDrink = useCallback(
    (day: string, t: number) => {
      const l = logRef.current;
      if (!l[day]) return;
      commitLog({ ...l, [day]: { ...l[day], drinks: l[day].drinks.filter((x) => x.t !== t) } });
    },
    [commitLog]
  );

  const restoreDrink = useCallback(
    (_day: string, d: Drink) => commitLog(insertDrinks(logRef.current, [d], goalOf(settingsRef.current))),
    [commitLog]
  );

  const updateDrink = useCallback(
    (day: string, t: number, patch: Partial<Pick<Drink, 'ml' | 'kind' | 't'>>) => {
      const l = logRef.current;
      const old = l[day]?.drinks.find((x) => x.t === t);
      if (!old) return;
      const without: Log = { ...l, [day]: { ...l[day], drinks: l[day].drinks.filter((x) => x.t !== t) } };
      const next: Drink = { ...old, ...patch, ml: Math.max(1, Math.round(patch.ml ?? old.ml)) };
      if (next.kind === 'acqua') delete next.kind;
      next.t = freeTime(without, next.t);
      commitLog(insertDrinks(without, [next], l[day]?.goal ?? goalOf(settingsRef.current)));
    },
    [commitLog]
  );

  const setDayTotal = useCallback(
    (day: string, targetMl: number) => {
      const l = logRef.current;
      const current = sumDay(l[day]);
      const delta = Math.round(targetMl - current);
      if (!delta) return 0;
      // la correzione cade alla fine della giornata registrata (o adesso, se è oggi)
      const isToday = day === dayKey();
      const base = isToday ? Date.now() : new Date(day + 'T21:00:00').getTime();
      const fix: Drink = { ml: delta, t: freeTime(l, base), src: 'fix' };
      commitLog(insertDrinks(l, [fix], l[day]?.goal ?? goalOf(settingsRef.current)));
      return delta;
    },
    [commitLog]
  );

  /* ---------- contenitori personali ---------- */

  const patchContainer = useCallback(
    (id: string, patch: Partial<Container>) => {
      const s0 = settingsRef.current;
      commitSettings({ ...s0, containers: s0.containers.map((c) => (c.id === id ? { ...c, ...patch, t: Date.now() } : c)) });
    },
    [commitSettings]
  );

  const setContainerLevel = useCallback(
    (id: string, level: number) => {
      const c = settingsRef.current.containers.find((x) => x.id === id);
      const undoInfo: UndoInfo = { day: dayKey(), container: c };
      if (!c) return { drink: null, undo: undoInfo };
      const next = snap(level);
      const drank = Math.round((c.level - next) * c.ml);
      patchContainer(id, { level: next });
      // il livello scende: hai bevuto la differenza. Sale: l'hai riempito (non conta come bevuto)
      if (drank >= 10) {
        const d = addDrink(drank, 'acqua', { src: 'container', cid: id });
        return { drink: d, undo: { ...undoInfo, drinkT: d.t } };
      }
      return { drink: null, undo: undoInfo };
    },
    [addDrink, patchContainer]
  );

  const finishContainer = useCallback(
    (id: string) => {
      const c = settingsRef.current.containers.find((x) => x.id === id);
      const undoInfo: UndoInfo = { day: dayKey(), container: c };
      if (!c) return { drink: null, undo: undoInfo };
      // se risultava già vuoto, nel frattempo l'hai riempito: conta un contenitore intero
      const ml = Math.round((c.level > 0.02 ? c.level : 1) * c.ml);
      patchContainer(id, { level: 0 });
      const d = addDrink(ml, 'acqua', { src: 'container', cid: id });
      return { drink: d, undo: { ...undoInfo, drinkT: d.t } };
    },
    [addDrink, patchContainer]
  );

  const refillContainer = useCallback(
    (id: string, level = 1) => {
      const c = settingsRef.current.containers.find((x) => x.id === id);
      patchContainer(id, { level: snap(level) });
      return { day: dayKey(), container: c };
    },
    [patchContainer]
  );

  const saveContainer = useCallback(
    (c: Container) => {
      const s0 = settingsRef.current;
      const exists = s0.containers.some((x) => x.id === c.id);
      commitSettings({ ...s0, containers: exists ? s0.containers.map((x) => (x.id === c.id ? c : x)) : [...s0.containers, c] });
    },
    [commitSettings]
  );

  const deleteContainer = useCallback(
    (id: string) => {
      const s0 = settingsRef.current;
      commitSettings({ ...s0, containers: s0.containers.filter((x) => x.id !== id) });
    },
    [commitSettings]
  );

  const undo = useCallback(
    (u: UndoInfo) => {
      if (u.drinkT !== undefined) removeDrink(u.day, u.drinkT);
      if (u.container) {
        const prev = u.container;
        const s0 = settingsRef.current;
        commitSettings({ ...s0, containers: s0.containers.map((c) => (c.id === prev.id ? prev : c)) });
      }
    },
    [removeDrink, commitSettings]
  );

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      const next = { ...settingsRef.current, ...patch };
      commitSettings(next);
      // l'obiettivo di oggi segue le impostazioni
      const k = dayKey();
      const g = goalOf(next);
      const l = logRef.current;
      if (l[k] && l[k].goal !== g) commitLog({ ...l, [k]: { ...l[k], goal: g } });
    },
    [commitSettings, commitLog]
  );

  const consumeCelebration = useCallback(() => setCelebrations((c) => c.slice(1)), []);

  const exportBackup = useCallback(
    () => JSON.stringify(makeBackup(settingsRef.current, logRef.current, unlockedRef.current), null, 1),
    []
  );

  const importBackup = useCallback(
    async (text: string) => {
      const b = readBackup(text); // lancia se il file non va bene: nulla viene toccato
      unlockedRef.current = b.unlocked;
      setUnlocked(b.unlocked);
      await AsyncStorage.setItem(K.unlocked, JSON.stringify(b.unlocked));
      commitSettings(b.settings);
      commitLog(b.log, false);
      setToday(dayKey());
    },
    [commitLog, commitSettings]
  );

  const resetAll = useCallback(async () => {
    await AsyncStorage.multiRemove([K.settings, K.log, K.unlocked]);
    logRef.current = {};
    unlockedRef.current = {};
    settingsRef.current = DEFAULT_SETTINGS;
    setSettings(DEFAULT_SETTINGS);
    setLog({});
    setUnlocked({});
  }, []);

  const value: Store = {
    ready, launchOnboarded, settings, log, unlocked, goal, breakdown, today, todayDrinks, total, caffeine, caffeineMax, stats,
    celebrations, consumeCelebration, addDrink, addMany, removeDrink, restoreDrink, updateDrink, setDayTotal,
    setContainerLevel, finishContainer, refillContainer, saveContainer, deleteContainer, undo,
    updateSettings, exportBackup, importBackup, resetAll,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
