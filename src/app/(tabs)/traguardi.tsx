import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TAB_BAR_SPACE } from '@/components/AppTabs';
import { Backdrop } from '@/components/Backdrop';
import { Glass } from '@/components/Glass';
import { Icon } from '@/components/Icons';
import { Medallion } from '@/components/Medallion';
import { Reveal } from '@/components/Reveal';
import { T } from '@/components/Typo';
import { useCountUp } from '@/components/useCountUp';
import { ACHIEVEMENTS } from '@/lib/achievements';
import { addDays, dayKey, fromKey } from '@/lib/dates';
import { dayShort, monthName } from '@/lib/format';
import { sumDay } from '@/lib/model';
import { stagger } from '@/lib/motion';
import { useSipp } from '@/lib/store';
import { C } from '@/lib/theme';

export default function Traguardi() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { stats, unlocked, log, today } = useSipp();
  const count = ACHIEVEMENTS.filter((a) => unlocked[a.id]).length;
  const streak = Math.round(useCountUp(stats.streak, 900));
  const cardW = (Math.min(width, 560) - 48 - 12) / 2;

  // ultimi 7 giorni
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(fromKey(today), i - 6);
    const k = dayKey(d);
    const day = log[k];
    return { d, done: !!day && sumDay(day) >= day.goal, isToday: k === today };
  });

  // sbloccati prima, poi per avanzamento
  const list = [...ACHIEVEMENTS].sort((a, b) => {
    const ua = unlocked[a.id] ? 1 : 0;
    const ub = unlocked[b.id] ? 1 : 0;
    if (ua !== ub) return ub - ua;
    const [ca, ta] = a.progress(stats);
    const [cb, tb] = b.progress(stats);
    return cb / tb - ca / ta;
  });

  return (
    <View style={styles.root}>
      <Backdrop />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 18, paddingBottom: insets.bottom + TAB_BAR_SPACE + 40, paddingHorizontal: 24 }} showsVerticalScrollIndicator={false}>
        <Reveal>
          <T variant="title" dot>
            Traguardi
          </T>
        </Reveal>
        <Reveal delay={stagger}>
          <T variant="label" style={{ marginTop: 8 }}>
            {count} di {ACHIEVEMENTS.length} sbloccati
          </T>
        </Reveal>

        {/* Serie */}
        <Reveal delay={stagger * 2} style={{ marginTop: 22 }}>
          <Glass radius={30} style={styles.streakCard}>
            <View style={styles.streakTop}>
              <View style={styles.flame}>
                <Icon name="flame" size={30} color={C.flame} fill={stats.streak > 0 ? C.flame : undefined} stroke={1.6} />
              </View>
              <View style={{ flex: 1, marginLeft: 16 }}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
                  <T variant="display" size={56} style={{ lineHeight: 58 }}>
                    {streak}
                  </T>
                  <T variant="headline" size={18} style={{ marginLeft: 8, marginBottom: 9 }}>
                    {stats.streak === 1 ? 'giorno di fila' : 'giorni di fila'}
                  </T>
                </View>
                <T variant="label">Record · {stats.bestStreak} giorni</T>
              </View>
            </View>
            <View style={styles.weekRow}>
              {week.map((w, i) => (
                <View key={i} style={{ alignItems: 'center', gap: 6 }}>
                  <View
                    style={[
                      styles.weekDot,
                      w.done && { backgroundColor: C.dot, borderColor: C.dot },
                      w.isToday && !w.done && { borderColor: C.ink, borderStyle: 'dashed' },
                    ]}
                  >
                    {w.done ? <Icon name="check" size={14} color={C.white} stroke={2.4} /> : null}
                  </View>
                  <T variant="label" size={9} color={w.isToday ? C.ink : C.muted}>
                    {dayShort(w.d)}
                  </T>
                </View>
              ))}
            </View>
          </Glass>
        </Reveal>

        <Reveal delay={stagger * 3} style={{ marginTop: 28, marginBottom: 12 }}>
          <T variant="label">Collezione</T>
        </Reveal>
        <View style={styles.grid}>
          {list.map((a, i) => {
            const at = unlocked[a.id];
            const [cur, tot] = a.progress(stats);
            const pr = Math.min(cur / tot, 1);
            const d = at ? new Date(at) : null;
            return (
              <Reveal key={a.id} delay={stagger * (4 + i)} style={{ width: cardW }}>
                <Glass radius={26} style={styles.card}>
                  <Medallion glyph={a.glyph} unlocked={!!at} size={54} progress={pr} />
                  <T variant="headline" size={16} style={{ marginTop: 14 }} color={at ? C.ink : C.inkSoft}>
                    {a.title}
                  </T>
                  <T variant="body" size={13} color={C.muted} style={{ marginTop: 3, lineHeight: 17 }}>
                    {a.desc}
                  </T>
                  <View style={{ flex: 1 }} />
                  {d ? (
                    <T variant="label" size={10} color={C.dot} style={{ marginTop: 12 }}>
                      {d.getDate()} {monthName(d.getMonth()).slice(0, 3)} {d.getFullYear()}
                    </T>
                  ) : (
                    <View style={{ marginTop: 12 }}>
                      <View style={styles.progressTrack}>
                        <View style={[styles.progressFill, { width: `${pr * 100}%` }]} />
                      </View>
                      <T variant="label" size={10} style={{ marginTop: 6 }}>
                        {tot > 1 ? `${cur} / ${tot}` : 'Da sbloccare'}
                      </T>
                    </View>
                  )}
                </Glass>
              </Reveal>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.paper },
  streakCard: { padding: 20 },
  streakTop: { flexDirection: 'row', alignItems: 'center' },
  flame: { width: 62, height: 62, borderRadius: 31, backgroundColor: C.flameSoft, alignItems: 'center', justifyContent: 'center' },
  weekRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20 },
  weekDot: { width: 32, height: 32, borderRadius: 16, borderWidth: 1.5, borderColor: 'rgba(11,18,22,0.12)', alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: { padding: 16, minHeight: 210 },
  progressTrack: { height: 4, borderRadius: 2, backgroundColor: 'rgba(11,18,22,0.08)', overflow: 'hidden' },
  progressFill: { height: 4, borderRadius: 2, backgroundColor: C.dot },
});
