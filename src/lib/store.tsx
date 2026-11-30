import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { Achievement, ACHIEVEMENTS, isUnlocked } from './achievements';
import { dayKey } from './dates';
import { computeGoal, GoalBreakdown } from './goal';
import { caffeineLimit, DrinkKind } from './drinks';
import { caffeineOfDay, DEFAULT_SETTINGS, Drink, Log, Settings, sumDay, Unlocked } from './model';
import { syncReminders } from './reminders';
import { computeStats, Stats } from './stats';
import { pullWidgetDrinks, pushWidget } from './widget';

const K = { settings: 'sipp.v2.settings', log: 'sipp.v2.log', unlocked: 'sipp.v2.unlocked' };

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
  addDrink: (ml: number, kind?: DrinkKind) => Drink;
  addMany: (drinks: Drink[]) => void;
  removeDrink: (day: string, t: number) => void;
  restoreDrink: (day: string, d: Drink) => void;
  updateSettings: (patch: Partial<Settings>) => void;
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
    () => computeGoal(settings.weightKg, settings.activity, settings.needs),
    [settings.weightKg, settings.activity, settings.needs]
  );
  const goal = settings.manualGoal ?? breakdown.total;

  const goalOf = (s: Settings) => s.manualGoal ?? computeGoal(s.weightKg, s.activity, s.needs).total;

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
      const st: Settings = s ? { ...DEFAULT_SETTINGS, ...JSON.parse(s) } : DEFAULT_SETTINGS;
      const lg: Log = l ? JSON.parse(l) : {};
      settingsRef.current = st;
      setSettings(st);
      setLaunchOnboarded(st.onboarded);
      unlockedRef.current = u ? JSON.parse(u) : {};
      setUnlocked(unlockedRef.current);
      // al primo caricamento i traguardi già maturati si sbloccano in silenzio
      commitLog(insertDrinks(lg, await pullWidgetDrinks(), goalOf(st)), false);
      setReady(true);
    })();
  }, [commitLog]);

  // Ritorno in primo piano: nuovo giorno e sorsi aggiunti dal widget
  useEffect(() => {
    const sub = AppState.addEventListener('change', async (st) => {
      if (st !== 'active') return;
      setToday(dayKey());
      setOpenTick((n) => n + 1);
      const fromWidget = await pullWidgetDrinks();
      if (fromWidget.length) commitLog(insertDrinks(logRef.current, fromWidget, goalOf(settingsRef.current)));
    });
    const timer = setInterval(() => setToday(dayKey()), 60_000);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, [commitLog]);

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
  }, [ready, settings, goal, total, today, stats.streak, todayDrinks, openTick]);

  const addDrink = useCallback(
    (ml: number, kind?: DrinkKind) => {
      const d: Drink = kind && kind !== 'acqua' ? { ml, t: Date.now(), kind } : { ml, t: Date.now() };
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
      commitLog(insertDrinks(logRef.current, drinks, goalOf(settingsRef.current)));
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
    celebrations, consumeCelebration, addDrink, addMany, removeDrink, restoreDrink, updateSettings, resetAll,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
