import * as Haptics from 'expo-haptics';
import { useRef, useState } from 'react';
import { LayoutChangeEvent, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TAB_BAR_SPACE } from '@/components/AppTabs';
import { Backdrop } from '@/components/Backdrop';
import { Celebration } from '@/components/Celebration';
import { FloatLabel } from '@/components/Effects';
import { Glass } from '@/components/Glass';
import { Icon } from '@/components/Icons';
import { Mascot } from '@/components/Mascot';
import { PressableScale } from '@/components/PressableScale';
import { Toast } from '@/components/Toast';
import { T } from '@/components/Typo';
import { useClock } from '@/components/useClock';
import { useCountUp } from '@/components/useCountUp';
import { useRepeatPress } from '@/components/useRepeatPress';
import { WeekStrip } from '@/components/WeekStrip';
import { BEVERAGES, bev, caffeineOf, DrinkKind, hydration } from '@/lib/drinks';
import { dayLong, hhmm, ml, monthName } from '@/lib/format';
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

  // bevanda e quantità scelte
  const [kind, setKind] = useState<DrinkKind>('acqua');
  const [amount, setAmount] = useState(250);
  const amountRef = useRef(250);
  const stepOf = (k: DrinkKind) => (k === 'espresso' ? 30 : 50);
  const kindRef = useRef<DrinkKind>('acqua');
  const setAmt = (v: number) => {
    const st = stepOf(kindRef.current);
    const n = Math.max(st, Math.min(1500, v));
    amountRef.current = n;
    setAmount(n);
  };
  const pick = (k: DrinkKind) => {
    kindRef.current = k;
    setKind(k);
    setAmt(bev(k).serving);
  };
  const minus = useRepeatPress(() => setAmt(amountRef.current - stepOf(kindRef.current)));
  const plus = useRepeatPress(() => setAmt(amountRef.current + stepOf(kindRef.current)));

  // effetti
  const [float, setFloat] = useState({ n: 0, text: '' });
  const [celebrate, setCelebrate] = useState(false);
  const [undo, setUndo] = useState<Drink | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seq = useRef(0);

  const add = () => {
    const before = total;
    const gained = hydration(amount, kind);
    const d = addDrink(amount, kind);
    setFloat({ n: ++seq.current, text: `+${gained} ml` });
    if (before < goal && before + gained >= goal) {
      setTimeout(() => setCelebrate(true), 700);
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setUndo(d);
    if (undoTimer.current) clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndo(null), 3800);
  };

  const title = reached ? 'Ben fatto!' : total === 0 ? 'Buongiorno!' : pct < 0.5 ? 'Continua così!' : 'Ci sei quasi!';
  const mascotSize = Math.min(W * 0.44, H * 0.24, 200);
  const bottomSpace = insets.bottom + TAB_BAR_SPACE;
  const b = bev(kind);
  const [heroY, setHeroY] = useState(insets.top + 160);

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
        <View style={styles.heroArea} onLayout={(e: LayoutChangeEvent) => setHeroY(e.nativeEvent.layout.y + e.nativeEvent.layout.height / 2 - mascotSize * 0.7)}>
        <View style={styles.hero}>
          <Mascot progress={pct} size={mascotSize} />
          <View style={styles.heroText}>
            <T style={styles.title}>{title}</T>
            <T style={styles.drunk}>Oggi hai bevuto</T>
            <View style={styles.amountRow}>
              <T variant="number" size={30}>
                {ml(shown)}
              </T>
              <T style={styles.goalText}> / {ml(goal)} ml</T>
            </View>
            {!reached && nextSip ? <T style={styles.next}>Prossimo sorso alle {hhmm(nextSip)}</T> : null}
            {!reached && !nextSip && total > 0 ? <T style={styles.next}>Ti mancano {ml(left)} ml</T> : null}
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

        <View style={styles.addRow}>
          <Glass radius={999} style={styles.stepper}>
            <PressableScale {...minus} haptic="none" scaleTo={0.85} accessibilityLabel="Meno">
              <View style={styles.stepBtn}>
                <Icon name="minus" size={20} color={C.dot} stroke={2.2} />
              </View>
            </PressableScale>
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center' }}>
              <T variant="number" size={24}>
                {amount}
              </T>
              <T style={styles.mlUnit}> ml</T>
            </View>
            <PressableScale {...plus} haptic="none" scaleTo={0.85} accessibilityLabel="Più">
              <View style={[styles.stepBtn, { backgroundColor: C.white }]}>
                <Icon name="plus" size={20} color={C.dot} stroke={2.2} />
              </View>
            </PressableScale>
          </Glass>
          <PressableScale outerStyle={{ flex: 1 }} onPress={add} haptic="medium" accessibilityLabel={`Aggiungi ${amount} millilitri di ${b.label}`}>
            <View style={styles.addBtn}>
              <T style={styles.addText}>Aggiungi</T>
            </View>
          </PressableScale>
        </View>
        {kind !== 'acqua' ? (
          <T style={styles.hint}>
            Conta {Math.round(b.factor * 100)}% per l’obiettivo{caffeineOf(amount, kind) ? ` · caffeina ${caffeineOf(amount, kind)} mg` : ''}
          </T>
        ) : null}
        </View>
      </View>

      <FloatLabel trigger={float.n} text={float.text} x={20 + mascotSize * 0.25} y={heroY} color={C.dot} />

      <Toast show={!!undo} bottom={bottomSpace + 200}>
        <View style={[styles.toastIcon, undo?.kind ? { backgroundColor: bev(undo.kind).tint } : null]}>
          <Icon name={undo ? bev(undo.kind).icon : 'drop'} size={18} color={C.white} stroke={1.8} />
        </View>
        <T variant="headline" size={16}>
          {undo ? `${undo.ml} ml di ${bev(undo.kind).label.toLowerCase()}` : ''}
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
  addRow: { flexDirection: 'row', gap: 10, marginTop: 14, alignItems: 'center' },
  stepper: { flexDirection: 'row', alignItems: 'center', width: 196, height: 60, paddingHorizontal: 6, backgroundColor: 'rgba(10,149,255,0.10)' },
  stepBtn: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  mlUnit: { fontFamily: F.medium, fontSize: 15, color: C.inkSoft, marginBottom: 3 },
  addBtn: { height: 60, borderRadius: 999, backgroundColor: C.dot, alignItems: 'center', justifyContent: 'center' },
  addText: { fontFamily: F.semibold, fontSize: 17, color: C.white },
  hint: { fontFamily: F.regular, fontSize: 12, color: C.muted, marginTop: 8, textAlign: 'center' },
  toastIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: C.dot, alignItems: 'center', justifyContent: 'center' },
  undoBtn: { backgroundColor: C.ink, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 9 },
  undoText: { color: C.white, fontFamily: F.semibold, fontSize: 14 },
});
