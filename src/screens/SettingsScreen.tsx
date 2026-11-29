import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Stepper } from '../components/Stepper';
import { goalFromWeight, Settings } from '../storage';
import { C } from '../theme';

type Props = {
  settings: Settings;
  onChange: (s: Settings) => void;
  onToggleReminders: (on: boolean) => void;
  onReset: () => void;
};

const INTERVALS = [1, 2, 3, 4];
const hour = (h: number) => `${String(h).padStart(2, '0')}:00`;

export function SettingsScreen({ settings: s, onChange, onToggleReminders, onReset }: Props) {
  const setWeight = (kg: number) =>
    onChange({ ...s, weightKg: kg, goalMl: s.customGoal ? s.goalMl : goalFromWeight(kg) });

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Impostazioni</Text>

      <Text style={styles.section}>Obiettivo</Text>
      <View style={styles.card}>
        <Row label="Peso">
          <Stepper value={s.weightKg} onChange={setWeight} step={1} min={30} max={200} format={(v) => `${v} kg`} />
        </Row>
        <Row label="Calcolo automatico" border>
          <Switch
            value={!s.customGoal}
            onValueChange={(auto) =>
              onChange({ ...s, customGoal: !auto, goalMl: auto ? goalFromWeight(s.weightKg) : s.goalMl })
            }
            trackColor={{ true: C.primary, false: '#CCD6E0' }}
          />
        </Row>
        <Row label="Obiettivo" border>
          <Stepper
            value={s.goalMl}
            onChange={(v) => onChange({ ...s, goalMl: v, customGoal: true })}
            step={100}
            min={500}
            max={6000}
            format={(v) => `${v} ml`}
          />
        </Row>
        <Text style={styles.hint}>Il calcolo automatico usa circa 33 ml per kg di peso corporeo.</Text>
      </View>

      <Text style={styles.section}>Promemoria</Text>
      <View style={styles.card}>
        <Row label="Attiva promemoria">
          <Switch
            value={s.remindersOn}
            onValueChange={onToggleReminders}
            trackColor={{ true: C.primary, false: '#CCD6E0' }}
          />
        </Row>
        <Row label="Ogni" border>
          <View style={styles.chips}>
            {INTERVALS.map((h) => (
              <Pressable
                key={h}
                onPress={() => onChange({ ...s, intervalHours: h })}
                style={[styles.chip, s.intervalHours === h && styles.chipOn]}
              >
                <Text style={[styles.chipText, s.intervalHours === h && styles.chipTextOn]}>{h}h</Text>
              </Pressable>
            ))}
          </View>
        </Row>
        <Row label="Sveglia" border>
          <Stepper value={s.wakeHour} onChange={(v) => onChange({ ...s, wakeHour: v })} step={1} min={4} max={s.sleepHour - 2} format={hour} />
        </Row>
        <Row label="Sonno" border>
          <Stepper value={s.sleepHour} onChange={(v) => onChange({ ...s, sleepHour: v })} step={1} min={s.wakeHour + 2} max={24} format={hour} />
        </Row>
        {Platform.OS === 'web' && (
          <Text style={styles.hint}>Le notifiche funzionano solo sull&apos;app per telefono.</Text>
        )}
      </View>

      <Pressable style={styles.reset} onPress={onReset}>
        <Text style={styles.resetText}>Azzera il registro di oggi</Text>
      </Pressable>
    </ScrollView>
  );
}

function Row({ label, children, border }: { label: string; children: React.ReactNode; border?: boolean }) {
  return (
    <View style={[styles.row, border && styles.rowBorder]}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 40 },
  title: { fontSize: 30, fontWeight: '800', color: C.text },
  section: { fontSize: 14, fontWeight: '700', color: C.muted, textTransform: 'uppercase', marginTop: 24, marginBottom: 8 },
  card: { backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.border, paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, minHeight: 56 },
  rowBorder: { borderTopWidth: 1, borderTopColor: C.border },
  label: { fontSize: 16, color: C.text, fontWeight: '600' },
  hint: { fontSize: 12, color: C.muted, paddingBottom: 12 },
  chips: { flexDirection: 'row', gap: 6 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 14, backgroundColor: '#EEF3F8' },
  chipOn: { backgroundColor: C.primary },
  chipText: { fontWeight: '700', color: C.muted },
  chipTextOn: { color: '#fff' },
  reset: { marginTop: 28, alignItems: 'center', padding: 14 },
  resetText: { color: C.danger, fontWeight: '700', fontSize: 15 },
});
