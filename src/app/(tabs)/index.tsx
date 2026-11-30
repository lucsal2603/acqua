import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { LayoutChangeEvent, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Easing, useDerivedValue, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TAB_BAR_SPACE } from '@/components/AppTabs';
import { Backdrop } from '@/components/Backdrop';
import { Celebration } from '@/components/Celebration';
import { DrinkArt } from '@/components/DrinkArt';
import { Glass } from '@/components/Glass';
import { Icon } from '@/components/Icons';
import { BubbleBatch, Bubbles, makeBubbleBatch } from '@/components/Effects';
import { Water } from '@/components/Water';
import { WaterText } from '@/components/WaterText';
import { PressableScale } from '@/components/PressableScale';
import { Toast } from '@/components/Toast';
import { T } from '@/components/Typo';
import { useClock } from '@/components/useClock';
import { useCountUp } from '@/components/useCountUp';
import { WeekStrip } from '@/components/WeekStrip';
import { BEVERAGES, bev, bevArt, caffeineOf, drinkArt, portionArt, DrinkKind, finishLabel, GLASS_ML, glasses, hydration, portionPhrase, waterPortions } from '@/lib/drinks';
import { BeverageSheet, PartialSheet, RecapSheet } from '@/components/Sheets';
import { dayLong, hhmm, monthName } from '@/lib/format';
import type { Drink } from '@/lib/model';
import { todaySips } from '@/lib/plan';
import { onRecapOpened } from '@/lib/reminders';
import { intro } from '@/lib/intro';
import { useSipp } from '@/lib/store';
import { dur, ease } from '@/lib/motion';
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
  const [picker, setPicker] = useState(false);
  const [heroH, setHeroH] = useState(300);
  const [recap, setRecap] = useState(false);
  const pick = (k: DrinkKind) => {
    setKind(k);
    const nb = bev(k);
    const list = k === 'acqua' ? waterPortions(settings.containers) : nb.portions;
    setPortionKey((list.find((p) => p.ml === nb.serving) ?? list[0]).key);
  };

  // acqua: riempie lo spazio tra la settimana (pieno) e la lastra dei controlli (vuoto)
  const [topLimit, setTopLimit] = useState(insets.top + 130);
  const [panelTop, setPanelTop] = useState(H - 360);
  const [measured, setMeasured] = useState(false);
  const levelFor = (p: number) => panelTop - (panelTop - topLimit) * (0.02 + 0.98 * Math.min(Math.max(p, 0), 1));
  const surface = useSharedValue(100_000);
  const surfaceNow = useDerivedValue(() => surface.value);
  const first = useRef(true);
  const waiting = useRef<(() => void) | null>(null);
  const [introDone, setIntroDone] = useState(0);
  useEffect(() => {
    if (!measured) return;
    const target = levelFor(pct);
    if (first.current) {
      // apertura: sale dal fondo, supera appena il livello e si assesta
      // (se c'è l'animazione d'entrata, aspetta che finisca: l'acqua passa dall'una all'altra)
      if (intro.isActive()) {
        surface.set(H);
        if (!waiting.current) waiting.current = intro.whenDone(() => setIntroDone((n) => n + 1));
        return;
      }
      first.current = false;
      const over = Math.min(Math.max((H - target) * 0.04, 8), 18);
      surface.set(H);
      surface.set(withDelay(
        150,
        withSequence(
          withTiming(target - over, { duration: 1500, easing: Easing.bezier(0.33, 0.05, 0.25, 1) }),
          withSpring(target, { duration: 900, dampingRatio: 0.4 })
        )
      ));
    } else {
      surface.set(withTiming(target, { duration: dur.level, easing: ease.soft }));
    }
  }, [pct, measured, topLimit, panelTop, H, introDone]); // eslint-disable-line react-hooks/exhaustive-deps
  const [bubbles, setBubbles] = useState<BubbleBatch[]>([]);

  // effetti
  const [celebrate, setCelebrate] = useState(false);
  const [undo, setUndo] = useState<(Drink & { phrase: string }) | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seq = useRef(0);

  const add = (fraction = 1) => {
    const before = total;
    const volume = Math.max(10, Math.round(portion.ml * fraction));
    const gained = hydration(volume, kind);
    const d = addDrink(volume, kind);
    const id = ++seq.current;
    const batch = makeBubbleBatch(id, W * (0.2 + 0.6 * ((id * 37) % 10) / 10), panelTop - levelFor(pct));
    setBubbles((x) => [...x, batch]);
    setTimeout(() => setBubbles((x) => x.filter((z) => z.id !== id)), 2600);
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (before < goal && before + gained >= goal) {
      setTimeout(() => setCelebrate(true), 900);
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
      if (before < goal && before + gained >= goal) setTimeout(() => setCelebrate(true), 800);
    }
  };
  useEffect(() => onRecapOpened(() => setRecap(true)), []);
  const evening = now.getHours() >= Math.max(18, settings.sleepHour - 4);
  const showRecapLink = evening && settings.recapDone !== today;

  const title = reached ? 'Ben fatto!' : total === 0 ? 'Buongiorno!' : pct < 0.5 ? 'Continua così!' : 'Ci sei quasi!';
  const goalGlasses = Math.round(goal / GLASS_ML);
  // il testo si adatta allo spazio tra la settimana e i controlli
  const extra = (showRecapLink ? 34 : 0) + (caffeine >= caffeineMax * 0.75 ? 24 : 0);
  const compact = heroH < 210 + extra;
  const bigSize = Math.max(44, Math.min(W * 0.3, 120, heroH - (compact ? 80 : 110) - extra));
  const bottomSpace = insets.bottom + TAB_BAR_SPACE;

  return (
    <View
      style={styles.root}
      onLayout={(e: LayoutChangeEvent) => {
        setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
        setMeasured(true);
      }}
    >
      <Backdrop />
      <Water width={W} height={H} surface={surfaceNow} />
      <Bubbles batches={bubbles} bottomY={panelTop - 6} />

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
        <View style={{ marginTop: 18 }} onLayout={(e: LayoutChangeEvent) => setTopLimit(e.nativeEvent.layout.y + e.nativeEvent.layout.height + 14)}>
          <WeekStrip log={log} today={today} goalToday={goal} totalToday={total} />
        </View>

        {/* progresso: testo grande, diventa bianco quando l'acqua lo copre */}
        <View style={styles.heroArea} onLayout={(e: LayoutChangeEvent) => setHeroH(e.nativeEvent.layout.height)}>
          <WaterText surface={surfaceNow} offsetY={0} dry={C.dot} wet={C.white} style={styles.title}>
            {title}
          </WaterText>
          {compact ? null : (
            <WaterText surface={surfaceNow} offsetY={0} dry={C.inkSoft} wet="rgba(255,255,255,0.9)" style={styles.drunk}>
              Oggi hai bevuto
            </WaterText>
          )}
          <View style={styles.amountRow}>
            <WaterText surface={surfaceNow} offsetY={0} dry={C.ink} wet={C.white} style={[styles.big, { fontSize: bigSize, lineHeight: bigSize * 1.02 }]}>
              {glasses(shown)}
            </WaterText>
            <WaterText surface={surfaceNow} offsetY={0} dry={C.inkSoft} wet="rgba(255,255,255,0.9)" style={[styles.goalText, { marginBottom: bigSize * 0.16 }]}>
              su {goalGlasses} bicchieri
            </WaterText>
          </View>
          {!reached && nextSip ? (
            <WaterText surface={surfaceNow} offsetY={0} dry={C.inkSoft} wet="rgba(255,255,255,0.9)" style={styles.next}>
              Prossimo bicchiere alle {hhmm(nextSip)}
            </WaterText>
          ) : null}
          {!reached && !nextSip && total > 0 ? (
            <WaterText surface={surfaceNow} offsetY={0} dry={C.inkSoft} wet="rgba(255,255,255,0.9)" style={styles.next}>
              Ne mancano {glasses(left)}
            </WaterText>
          ) : null}
          {showRecapLink ? (
            <Pressable onPress={() => setRecap(true)} hitSlop={8} accessibilityLabel="Fai il riepilogo di oggi">
              <WaterText surface={surfaceNow} offsetY={0} dry={C.dot} wet={C.white} style={styles.recapLink}>
                Fai il riepilogo di oggi
              </WaterText>
            </Pressable>
          ) : null}
          {caffeine >= caffeineMax * 0.75 ? (
            <WaterText surface={surfaceNow} offsetY={0} dry={caffeine > caffeineMax ? C.danger : C.flame} wet={C.white} style={styles.next}>
              Caffeina {caffeine} / {caffeineMax} mg
            </WaterText>
          ) : null}
        </View>

        {/* scegli e aggiungi, su una lastra di vetro sempre leggibile */}
        <Glass radius={30} style={styles.panel} onLayout={(e: LayoutChangeEvent) => setPanelTop(e.nativeEvent.layout.y)}>

        <View style={styles.panelTop}>
          <PressableScale onPress={() => setPicker(true)} scaleTo={0.95} accessibilityLabel={`Bevanda: ${b.label}. Cambia`}>
            <View style={styles.bevPill}>
              <DrinkArt name={bevArt(kind)} size={32} />
              <T style={styles.bevName}>{b.label}</T>
              <Icon name="chevronRight" size={16} color={C.muted} stroke={2} />
            </View>
          </PressableScale>
          <Pressable onPress={() => setPartial(true)} hitSlop={8} accessibilityLabel="Solo una parte">
            <T style={styles.subLink}>Solo una parte?</T>
          </Pressable>
        </View>
        <View style={styles.portions}>
          {portions.map((p) => {
            const on = p.key === portion.key;
            return (
              <PressableScale key={p.key} outerStyle={{ flex: 1 }} onPress={() => setPortionKey(p.key)} scaleTo={0.95} haptic="light" accessibilityLabel={p.label}>
                <View style={[styles.portion, on && styles.portionOn]}>
                  <DrinkArt name={portionArt(kind, p.key)} size={34} />
                  <T style={[styles.portionText, on && { color: C.dot }]} numberOfLines={1}>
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
        {kind !== 'acqua' && caffeineOf(portion.ml, kind) ? (
          <T style={[styles.hint, { textAlign: 'center', marginTop: 8 }]}>Caffeina {caffeineOf(portion.ml, kind)} mg</T>
        ) : null}
        </Glass>
      </View>


      <Toast show={!!undo}>
        <View style={styles.toastIcon}>{undo ? <DrinkArt name={drinkArt(undo.ml, undo.kind)} size={30} /> : null}</View>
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
      <BeverageSheet
        open={picker}
        bottom={bottomSpace - 6}
        value={kind}
        beverages={BEVERAGES}
        onClose={() => setPicker(false)}
        onPick={(k) => {
          pick(k);
          setPicker(false);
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
  heroArea: { flex: 1, justifyContent: 'center', paddingVertical: 12 },
  title: { fontFamily: F.bold, fontSize: 28, letterSpacing: -0.6 },
  drunk: { fontFamily: F.medium, fontSize: 17, marginTop: 4 },
  amountRow: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 2 },
  big: { fontFamily: F.heavy, letterSpacing: -4, includeFontPadding: false },
  goalText: { fontFamily: F.semibold, fontSize: 20, marginLeft: 10, marginBottom: 18 },
  next: { fontFamily: F.regular, fontSize: 16, marginTop: 4 },
  panel: { padding: 16, paddingTop: 14 },
  panelTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bevPill: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 42, paddingLeft: 6, paddingRight: 12, borderRadius: 21, backgroundColor: 'rgba(11,18,22,0.06)' },
  bevDot: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  bevName: { fontFamily: F.semibold, fontSize: 15, color: C.ink },
  portions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  portion: { height: 70, borderRadius: 20, backgroundColor: 'rgba(11,18,22,0.05)', alignItems: 'center', justifyContent: 'center', gap: 2, paddingHorizontal: 4, borderWidth: 2, borderColor: 'transparent' },
  portionOn: { backgroundColor: C.white, borderColor: C.dot },
  portionText: { fontFamily: F.semibold, fontSize: 12, color: C.ink },
  addBtn: { height: 58, borderRadius: 999, backgroundColor: C.dot, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, marginTop: 12 },
  addText: { fontFamily: F.semibold, fontSize: 17, color: C.white },
  subLink: { fontFamily: F.semibold, fontSize: 14, color: C.dot },
  recapLink: { fontFamily: F.semibold, fontSize: 15, marginTop: 12 },
  hint: { fontFamily: F.regular, fontSize: 13, color: C.muted },
  toastIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(10,149,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  undoBtn: { backgroundColor: C.ink, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 9 },
  undoText: { color: C.white, fontFamily: F.semibold, fontSize: 14 },
});
