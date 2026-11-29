import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { dayKey, Log, totalOf } from '../storage';
import { C } from '../theme';

const DAYS = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'];

export function HistoryScreen({ log, goal }: { log: Log; goal: number }) {
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return { label: DAYS[d.getDay()], total: totalOf(log[dayKey(d)]), today: i === 6 };
  });
  const max = Math.max(goal, ...week.map((w) => w.total));
  const avg = Math.round(week.reduce((s, w) => s + w.total, 0) / 7);
  const reached = week.filter((w) => w.total >= goal).length;
  const allTime = Object.values(log).reduce((s, e) => s + totalOf(e), 0);
  const goalLineBottom = (goal / max) * 180;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Storico</Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Ultimi 7 giorni</Text>
        <View style={styles.chart}>
          <View style={[styles.goalLine, { bottom: goalLineBottom + 22 }]}>
            <Text style={styles.goalLabel}>obiettivo</Text>
          </View>
          {week.map((w, i) => (
            <View key={i} style={styles.col}>
              <Text style={styles.barValue}>{w.total > 0 ? (w.total / 1000).toFixed(1) : ''}</Text>
              <View
                style={[
                  styles.bar,
                  { height: Math.max((w.total / max) * 180, 4) },
                  w.total >= goal ? styles.barDone : null,
                ]}
              />
              <Text style={[styles.day, w.today && styles.today]}>{w.label}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.stats}>
        <Stat value={`${(avg / 1000).toFixed(2)} L`} label="Media giornaliera" />
        <Stat value={`${reached}/7`} label="Obiettivi raggiunti" />
      </View>
      <View style={styles.stats}>
        <Stat value={`${(allTime / 1000).toFixed(1)} L`} label="Totale bevuto" />
        <Stat value={`${Object.keys(log).filter((k) => totalOf(log[k]) > 0).length}`} label="Giorni registrati" />
      </View>
    </ScrollView>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 40 },
  title: { fontSize: 30, fontWeight: '800', color: C.text, marginBottom: 16 },
  card: { backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.border, padding: 16 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: C.text, marginBottom: 12 },
  chart: { flexDirection: 'row', alignItems: 'flex-end', height: 230, position: 'relative' },
  goalLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderTopColor: C.success,
  },
  goalLabel: { position: 'absolute', right: 0, top: -16, fontSize: 10, color: C.success, fontWeight: '700' },
  col: { flex: 1, alignItems: 'center' },
  barValue: { fontSize: 11, color: C.muted, marginBottom: 4 },
  bar: { width: 22, borderRadius: 8, backgroundColor: C.waterLight },
  barDone: { backgroundColor: C.water },
  day: { marginTop: 6, fontSize: 12, color: C.muted, height: 16 },
  today: { color: C.primary, fontWeight: '800' },
  stats: { flexDirection: 'row', gap: 12, marginTop: 12 },
  stat: { flex: 1, backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.border, padding: 16 },
  statValue: { fontSize: 24, fontWeight: '800', color: C.primaryDark },
  statLabel: { fontSize: 13, color: C.muted, marginTop: 4 },
});
