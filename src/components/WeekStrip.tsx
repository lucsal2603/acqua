import { View, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { addDays, dayKey, fromKey, startOfWeek } from '@/lib/dates';
import { Log, sumDay } from '@/lib/model';
import { C, F } from '@/lib/theme';
import { T } from './Typo';

const WD = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];

/** La settimana corrente: ogni giorno è un cerchio che si chiude raggiungendo l'obiettivo. */
export function WeekStrip({ log, today, goalToday, totalToday }: { log: Log; today: string; goalToday: number; totalToday: number }) {
  const monday = startOfWeek(fromKey(today));
  const size = 42;
  const r = size / 2 - 2.5;
  const circ = 2 * Math.PI * r;
  return (
    <View style={styles.row}>
      {Array.from({ length: 7 }, (_, i) => {
        const d = addDays(monday, i);
        const k = dayKey(d);
        const isToday = k === today;
        const future = k > today;
        const total = isToday ? totalToday : sumDay(log[k]);
        const goal = isToday ? goalToday : log[k]?.goal ?? goalToday;
        const p = future || !goal ? 0 : Math.min(total / goal, 1);
        const done = p >= 1;
        return (
          <View key={k} style={styles.day}>
            <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
              <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
                {done ? <Circle cx={size / 2} cy={size / 2} r={r + 2} fill="rgba(10,149,255,0.12)" /> : null}
                {!future ? <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(11,18,22,0.08)" strokeWidth={3} fill="none" /> : null}
                {p > 0 ? (
                  <Circle
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    stroke={C.dot}
                    strokeWidth={3}
                    strokeLinecap="round"
                    fill="none"
                    strokeDasharray={`${circ * p} ${circ}`}
                    transform={`rotate(-90 ${size / 2} ${size / 2})`}
                  />
                ) : null}
              </Svg>
              <T style={[styles.num, { color: isToday ? C.dot : future ? C.muted : C.ink }]}>{d.getDate()}</T>
            </View>
            <T style={[styles.wd, isToday && { color: C.dot, fontFamily: F.semibold }]}>{WD[i]}</T>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { alignItems: 'center', gap: 4 },
  num: { fontFamily: F.bold, fontSize: 15 },
  wd: { fontFamily: F.medium, fontSize: 11, color: C.muted },
});
