import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, AppState, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { askPermission, scheduleReminders } from './src/notifications';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { TodayScreen } from './src/screens/TodayScreen';
import {
  dayKey,
  DEFAULT_SETTINGS,
  goalFromWeight,
  loadLog,
  loadSettings,
  Log,
  saveLog,
  saveSettings,
  Settings,
  streak,
} from './src/storage';
import { C } from './src/theme';

type Tab = 'oggi' | 'storico' | 'impostazioni';
const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'oggi', label: 'Oggi', icon: '💧' },
  { key: 'storico', label: 'Storico', icon: '📊' },
  { key: 'impostazioni', label: 'Impostazioni', icon: '⚙️' },
];

export default function App() {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [log, setLog] = useState<Log>({});
  const [tab, setTab] = useState<Tab>('oggi');
  const [today, setToday] = useState(dayKey());

  useEffect(() => {
    Promise.all([loadSettings(), loadLog()]).then(([s, l]) => {
      setSettings(s);
      setLog(l);
      setReady(true);
    });
    // aggiorna il giorno corrente quando l'app torna in primo piano (passaggio di mezzanotte)
    const sub = AppState.addEventListener('change', (st) => st === 'active' && setToday(dayKey()));
    const timer = setInterval(() => setToday(dayKey()), 60_000);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, []);

  const updateSettings = useCallback((s: Settings) => {
    setSettings(s);
    saveSettings(s);
    if (s.remindersOn) scheduleReminders(s);
  }, []);

  const updateLog = useCallback((l: Log) => {
    setLog(l);
    saveLog(l);
  }, []);

  const toggleReminders = async (on: boolean) => {
    if (on && Platform.OS !== 'web' && !(await askPermission())) return;
    const s = { ...settings, remindersOn: on };
    setSettings(s);
    saveSettings(s);
    scheduleReminders(s); // se spento, cancella quelli programmati
  };

  if (!ready) {
    return (
      <View style={[styles.root, styles.center]}>
        <ActivityIndicator color={C.primary} />
      </View>
    );
  }

  const entries = log[today] ?? [];

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SafeAreaView style={styles.root} edges={['top', 'left', 'right']}>
        {!settings.onboarded ? (
          <OnboardingScreen
            onDone={(kg) => updateSettings({ ...settings, weightKg: kg, goalMl: goalFromWeight(kg), onboarded: true })}
          />
        ) : (
          <>
            <View style={styles.content}>
              {tab === 'oggi' && (
                <TodayScreen
                  entries={entries}
                  goal={settings.goalMl}
                  streak={streak(log, settings.goalMl)}
                  onAdd={(ml) => {
                    const k = dayKey();
                    setToday(k);
                    updateLog({ ...log, [k]: [...(log[k] ?? []), { ml, time: Date.now() }] });
                  }}
                  onRemove={(i) => updateLog({ ...log, [today]: entries.filter((_, j) => j !== i) })}
                />
              )}
              {tab === 'storico' && <HistoryScreen log={log} goal={settings.goalMl} />}
              {tab === 'impostazioni' && (
                <SettingsScreen
                  settings={settings}
                  onChange={updateSettings}
                  onToggleReminders={toggleReminders}
                  onReset={() => updateLog({ ...log, [today]: [] })}
                />
              )}
            </View>
            <SafeAreaView edges={['bottom']} style={styles.tabBar}>
              {TABS.map((t) => (
                <Pressable key={t.key} style={styles.tab} onPress={() => setTab(t.key)}>
                  <Text style={[styles.tabIcon, tab !== t.key && styles.dim]}>{t.icon}</Text>
                  <Text style={[styles.tabLabel, tab === t.key && styles.tabLabelOn]}>{t.label}</Text>
                </Pressable>
              ))}
            </SafeAreaView>
          </>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  center: { alignItems: 'center', justifyContent: 'center' },
  content: { flex: 1 },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: C.card,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 8 },
  tabIcon: { fontSize: 22 },
  dim: { opacity: 0.45 },
  tabLabel: { fontSize: 12, color: C.muted, marginTop: 2, fontWeight: '600' },
  tabLabelOn: { color: C.primary, fontWeight: '800' },
});
