import * as Haptics from 'expo-haptics';
import { useRef, useState } from 'react';
import { LayoutChangeEvent, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TAB_BAR_SPACE } from '@/components/AppTabs';
import { Backdrop } from '@/components/Backdrop';
import { Celebration } from '@/components/Celebration';
import { Glass } from '@/components/Glass';
import { Icon } from '@/components/Icons';
import { Mascot } from '@/components/Mascot';
import { PressableScale } from '@/components/PressableScale';
import { Toast } from '@/components/Toast';
import { T } from '@/components/Typo';
import { useClock } from '@/components/useClock';
import { useCountUp } from '@/components/useCountUp';
import { WeekStrip } from '@/components/WeekStrip';
import { BEVERAGES, bev, caffeineOf, DrinkKind, GLASS_ML, glasses, hydration, portionPhrase } from '@/lib/drinks';
import { dayLong, hhmm, monthName } from '@/lib/format';
import type { Drink } from '@/lib/model';
import { todaySips } from '@/lib/plan';
import { useSipp } from '@/lib/store';
import { C, F } from '@/lib/theme';

export default function Today() {
  const { total, goal, stats, settings, addDrink, removeDrink, today, todayDrinks, caffeine, caffeineMax, log } = useSipp();
  const insets = useSafeAreaInsets();
  const [size, setSize] = useState({ w: 390, h: 844 });
  const W = size.w;
  const H = size.h;
  const now = useClock();

  const pct = goal > 0 ? total / goal : 0;
  const reached = total >= goal;
  const left = Math.max(goal - total, 0);
  const lastT = todayDrinks.length ? todayDrinks[todayDrinks.length - 1].t : null;
  const nextSip = todaySips(now, lastT, total, goal, settings)[0];
  const shown = useCountUp(total, 750, { startFrom: 0, firstDuration: 1300, firstDelay: 250 });
  const todayDate = new Date(today + 'T12:00:00');

  // bevanda e porzione scelte (niente ml: si sceglie il contenitore)
  const [kind, setKind] = useState<DrinkKind>('acqua');
  const [portionKey, setPortionKey] = useState('bicchiere');
  const b = bev(kind);
  const portion = b.portions.find((p) => p.key === portionKey) ?? b.portions[0];
  const pick = (k: DrinkKind) => {
    setKind(k);
    const nb = bev(k);
    setPortionKey((nb.portions.find((p) => p.ml === nb.serving) ?? nb.portions[0]).key);
  };

  // effetti
  const [float, setFloat] = useState({ n: 0, text: '' });
  const [celebrate, setCelebrate] = useState(false);
  const [undo, setUndo] = useState<(Drink & { phrase: string }) | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seq = useRef(0);

  const add = () => {
    const before = total;
    const gained = hydration(portion.ml, kind);
    const d = addDrink(portion.ml, kind);
    setFloat({ n: ++seq.current, text: '' });
    if (before < goal && before + gained >= goal) {
      setTimeout(() => setCelebrate(true), 700);
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setUndo({ ...d, phrase: portionPhrase(portion, b) });
    if (undoTimer.current) clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndo(null), 3800);
  };

  const title = reached ? 'Ben fatto!' : total === 0 ? 'Buongiorno!' : pct < 0.5 ? 'Continua così!' : 'Ci sei quasi!';
  const mascotSize = Math.min(W * 0.44, H * 0.24, 200);
  const hour = now.getHours();
  const night = hour >= settings.sleepHour || hour < settings.wakeHour;
  const goalGlasses = Math.round(goal / GLASS_ML);
  const bottomSpace = insets.bottom + TAB_BAR_SPACE;

  return (
    <View style={styles.root} onLayout={(e: LayoutChangeEvent) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      <Backdrop />

      <View style={{ flex: 1, paddingTop: insets.top + 14, paddingHorizontal: 20, paddingBottom: bottomSpace }}>
        {/* intestazione */}
        <View style={styles.header}>
          <T style={styles.date}>
            {dayLong(todayDate)} <T style={styles.dateRest}>{todayDate.getDate()} {monthName(todayDate.getMonth())}</T>
          </T>
          <Glass radius={999} style={styles.streak}>
            <Icon name="flame" size={17} color={C.flame} fill={stats.streak > 0 ? C.flame : undefined} stroke={1.6} />
            <T variant="number" size={16}>
              {stats.streak}
            </T>
          </Glass>
        </View>

        {/* settimana */}
        <View style={{ marginTop: 18 }}>
          <WeekStrip log={log} today={today} goalToday={goal} totalToday={total} />
        </View>

        {/* mascotte e progresso, centrati nello spazio libero */}
        <View style={styles.heroArea}>
        <View style={styles.hero}>
          <Mascot progress={pct} size={mascotSize} bump={float.n} night={night} />
          <View style={styles.heroText}>
            <T style={styles.title}>{title}</T>
            <T style={styles.drunk}>Oggi hai bevuto</T>
            <View style={styles.amountRow}>
              <T variant="number" size={34}>
                {glasses(shown)}
              </T>
              <T style={styles.goalText}>
                {' '}
                su {goalGlasses} bicchieri
              </T>
            </View>
            {!reached && nextSip ? <T style={styles.next}>Prossimo bicchiere alle {hhmm(nextSip)}</T> : null}
            {!reached && !nextSip && total > 0 ? <T style={styles.next}>Ne mancano {glasses(left)}</T> : null}
            {caffeine >= caffeineMax * 0.75 ? (
              <T style={[styles.next, { color: caffeine > caffeineMax ? C.danger : C.flame }]}>
                Caffeina {caffeine} / {caffeineMax} mg
              </T>
            ) : null}
          </View>
        </View>
        </View>

        {/* scegli e aggiungi */}
        <View>

        <T style={styles.section}>Cosa bevi</T>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={{ marginHorizontal: -20 }}>
          {BEVERAGES.map((x) => {
            const on = x.key === kind;
            return (
              <Pressable key={x.key} onPress={() => pick(x.key)} accessibilityLabel={x.label} style={styles.chipWrap}>
                <View style={[styles.chip, { backgroundColor: on ? C.dot : 'rgba(11,18,22,0.06)' }]}>
                  <Icon name={x.icon} size={24} color={on ? C.white : x.tint} stroke={1.7} />
                </View>
                <T style={[styles.chipLabel, on && { color: C.ink, fontFamily: F.semibold }]} numberOfLines={1}>
                  {x.label}
                </T>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.portions}>
          {b.portions.map((p) => {
            const on = p.key === portion.key;
            return (
              <PressableScale key={p.key} outerStyle={{ flex: 1 }} onPress={() => setPortionKey(p.key)} scaleTo={0.95} haptic="light" accessibilityLabel={p.label}>
                <View style={[styles.portion, on && styles.portionOn]}>
                  <Icon name={p.icon} size={22} color={on ? C.white : C.inkSoft} stroke={1.7} fill={p.icon === 'drop' && on ? C.white : undefined} />
                  <T style={[styles.portionText, on && { color: C.white }]} numberOfLines={1}>
                    {p.label}
                  </T>
                </View>
              </PressableScale>
            );
          })}
        </View>
        <PressableScale onPress={add} haptic="medium" accessibilityLabel={`Aggiungi ${portion.label}`}>
          <View style={styles.addBtn}>
            <Icon name="plus" size={20} color={C.white} stroke={2.4} />
            <T style={styles.addText}>Aggiungi</T>
          </View>
        </PressableScale>
        {kind !== 'acqua' ? (
          <T style={styles.hint}>
            Conta in parte per l’obiettivo{caffeineOf(portion.ml, kind) ? ` · caffeina ${caffeineOf(portion.ml, kind)} mg` : ''}
          </T>
        ) : null}
        </View>
      </View>


      <Toast show={!!undo}>
        <View style={[styles.toastIcon, undo?.kind ? { backgroundColor: bev(undo.kind).tint } : null]}>
          <Icon name={undo ? bev(undo.kind).icon : 'drop'} size={18} color={C.white} stroke={1.8} />
        </View>
        <T variant="headline" size={16}>
          {undo ? `+ ${undo.phrase}` : ''}
        </T>
        <Pressable
          onPress={() => {
            if (undo) removeDrink(today, undo.t);
            setUndo(null);
          }}
          style={styles.undoBtn}
        >
          <T style={styles.undoText}>Annulla</T>
        </Pressable>
      </Toast>

      {celebrate ? <Celebration total={total} goal={goal} onClose={() => setCelebrate(false)} bottom={bottomSpace + 12} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.paper, overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  date: { fontFamily: F.semibold, fontSize: 17, color: C.ink },
  dateRest: { fontFamily: F.regular, fontSize: 17, color: C.inkSoft },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 38 },
  heroArea: { flex: 1, justifyContent: 'center', minHeight: 180 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  heroText: { flex: 1 },
  title: { fontFamily: F.bold, fontSize: 26, color: C.dot, letterSpacing: -0.5 },
  drunk: { fontFamily: F.medium, fontSize: 16, color: C.inkSoft, marginTop: 4 },
  amountRow: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 10 },
  goalText: { fontFamily: F.medium, fontSize: 16, color: C.inkSoft, marginBottom: 4 },
  next: { fontFamily: F.regular, fontSize: 14, color: C.inkSoft, marginTop: 8 },
  section: { fontFamily: F.semibold, fontSize: 18, color: C.ink, letterSpacing: -0.2 },
  chips: { paddingHorizontal: 20, gap: 4, paddingTop: 12, paddingBottom: 4 },
  chipWrap: { alignItems: 'center', width: 66 },
  chip: { width: 54, height: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  chipLabel: { fontFamily: F.medium, fontSize: 11, color: C.muted, marginTop: 6 },
  portions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  portion: { height: 64, borderRadius: 18, backgroundColor: 'rgba(11,18,22,0.06)', alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 4 },
  portionOn: { backgroundColor: C.ink },
  portionText: { fontFamily: F.semibold, fontSize: 12, color: C.ink },
  addBtn: { height: 58, borderRadius: 999, backgroundColor: C.dot, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, marginTop: 12 },
  addText: { fontFamily: F.semibold, fontSize: 17, color: C.white },
  hint: { fontFamily: F.regular, fontSize: 12, color: C.muted, marginTop: 8, textAlign: 'center' },
  toastIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: C.dot, alignItems: 'center', justifyContent: 'center' },
  undoBtn: { backgroundColor: C.ink, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 9 },
  undoText: { color: C.white, fontFamily: F.semibold, fontSize: 14 },
});
