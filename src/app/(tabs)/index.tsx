import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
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
import { BEVERAGES, bev, caffeineOf, DrinkKind, finishLabel, GLASS_ML, glasses, hydration, portionPhrase, waterPortions } from '@/lib/drinks';
import { PartialSheet, RecapSheet } from '@/components/Sheets';
import { dayLong, hhmm, monthName } from '@/lib/format';
import type { Drink } from '@/lib/model';
import { todaySips } from '@/lib/plan';
import { onRecapOpened } from '@/lib/reminders';
import { useSipp } from '@/lib/store';
import { C, F } from '@/lib/theme';

export default function Today() {
  const { total, goal, stats, settings, addDrink, addMany, removeDrink, today, todayDrinks, caffeine, caffeineMax, log, updateSettings } = useSipp();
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
  const portions = kind === 'acqua' ? waterPortions(settings.containers) : b.portions;
  const portion = portions.find((p) => p.key === portionKey) ?? portions[0];
  const [partial, setPartial] = useState(false);
  const [recap, setRecap] = useState(false);
  const pick = (k: DrinkKind) => {
    setKind(k);
    const nb = bev(k);
    const list = k === 'acqua' ? waterPortions(settings.containers) : nb.portions;
    setPortionKey((list.find((p) => p.ml === nb.serving) ?? list[0]).key);
  };

  // effetti
  const [float, setFloat] = useState({ n: 0, text: '' });
  const [celebrate, setCelebrate] = useState(false);
  const [undo, setUndo] = useState<(Drink & { phrase: string }) | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seq = useRef(0);

  const add = (fraction = 1) => {
    const before = total;
    const volume = Math.max(10, Math.round(portion.ml * fraction));
    const gained = hydration(volume, kind);
    const d = addDrink(volume, kind);
    setFloat({ n: ++seq.current, text: '' });
    if (before < goal && before + gained >= goal) {
      setTimeout(() => setCelebrate(true), 700);
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setUndo({ ...d, phrase: fraction < 1 ? `un po’ ${kind === 'acqua' ? 'd’acqua' : `di ${b.label.toLowerCase()}`}` : portionPhrase(portion, b) });
    if (undoTimer.current) clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndo(null), 3800);
  };

  const saveRecap = (counts: Record<string, number>) => {
    const list = waterPortions(settings.containers);
    const now0 = Date.now();
    const drinks: Drink[] = [];
    for (const p of list) for (let k = 0; k < (counts[p.key] ?? 0); k++) drinks.push({ ml: p.ml, t: now0 - (drinks.length + 1) * 60_000 });
    const before = total;
    const gained = drinks.reduce((s2, d) => s2 + d.ml, 0);
    addMany(drinks);
    updateSettings({ recapDone: today });
    setRecap(false);
    if (drinks.length) {
      setFloat({ n: ++seq.current, text: '' });
      if (before < goal && before + gained >= goal) setTimeout(() => setCelebrate(true), 800);
    }
  };
  useEffect(() => onRecapOpened(() => setRecap(true)), []);
  const evening = now.getHours() >= Math.max(18, settings.sleepHour - 4);
  const showRecapLink = evening && settings.recapDone !== today;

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
            {showRecapLink ? (
              <Pressable onPress={() => setRecap(true)} hitSlop={8} accessibilityLabel="Fai il riepilogo di oggi">
                <T style={styles.recapLink}>Fai il riepilogo di oggi →</T>
              </Pressable>
            ) : null}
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
          {portions.map((p) => {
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
        <PressableScale onPress={() => add(1)} haptic="medium" accessibilityLabel={finishLabel(portion, b)}>
          <View style={styles.addBtn}>
            <T style={styles.addText}>{finishLabel(portion, b)}</T>
          </View>
        </PressableScale>
        <View style={styles.subRow}>
          <Pressable onPress={() => setPartial(true)} hitSlop={8} accessibilityLabel="Solo una parte">
            <T style={styles.subLink}>Solo una parte?</T>
          </Pressable>
          {kind !== 'acqua' && caffeineOf(portion.ml, kind) ? <T style={styles.hint}>· caffeina {caffeineOf(portion.ml, kind)} mg</T> : null}
        </View>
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

      <PartialSheet
        key={`${kind}-${portion.key}-${partial}`}
        open={partial}
        bottom={bottomSpace - 6}
        portion={portion}
        beverage={b}
        onClose={() => setPartial(false)}
        onAdd={(f) => {
          setPartial(false);
          setTimeout(() => add(f), 260);
        }}
      />
      <RecapSheet open={recap} bottom={bottomSpace - 6} portions={waterPortions(settings.containers)} onClose={() => setRecap(false)} onSave={saveRecap} />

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
  subRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 10 },
  subLink: { fontFamily: F.semibold, fontSize: 14, color: C.dot },
  recapLink: { fontFamily: F.semibold, fontSize: 14, color: C.dot, marginTop: 10 },
  hint: { fontFamily: F.regular, fontSize: 13, color: C.muted },
  toastIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: C.dot, alignItems: 'center', justifyContent: 'center' },
  undoBtn: { backgroundColor: C.ink, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 9 },
  undoText: { color: C.white, fontFamily: F.semibold, fontSize: 14 },
});
