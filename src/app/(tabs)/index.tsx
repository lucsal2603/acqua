import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { LayoutChangeEvent, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Easing, useDerivedValue, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TAB_BAR_SPACE } from '@/components/AppTabs';
import { Backdrop } from '@/components/Backdrop';
import { BubbleBatch, Bubbles, Burst, BurstData, FloatLabel, makeBubbleBatch, makeBurst } from '@/components/Effects';
import { Glass } from '@/components/Glass';
import { Icon } from '@/components/Icons';
import { PressableScale } from '@/components/PressableScale';
import { DrinkSheet } from '@/components/DrinkSheet';
import { Toast } from '@/components/Toast';
import { T } from '@/components/Typo';
import { useCountUp } from '@/components/useCountUp';
import { Water } from '@/components/Water';
import { WaterText } from '@/components/WaterText';
import { useClock } from '@/components/useClock';
import { QUICK } from '@/lib/drinkIcon';
import { bev, caffeineOf, DrinkKind, hydration } from '@/lib/drinks';
import { dayLong, hhmm, ml, monthName } from '@/lib/format';
import { dur, ease } from '@/lib/motion';
import { expectedBy, sipPlan, todaySips } from '@/lib/plan';
import { useSipp } from '@/lib/store';
import { C, F } from '@/lib/theme';
import type { Drink } from '@/lib/model';

const MIN_LEVEL = 0.035;
const INTRO_RISE = 1500; // ms: né troppo veloce né troppo lento
const INTRO_DELAY = 150;
const INTRO_CURVE: [number, number, number, number] = [0.33, 0.05, 0.25, 1];

export default function Today() {
  const { total, goal, stats, settings, addDrink, removeDrink, today, todayDrinks, caffeine, caffeineMax } = useSipp();
  const insets = useSafeAreaInsets();
  const [size, setSize] = useState({ w: 390, h: 844 });
  const [measured, setMeasured] = useState(false);
  const W = size.w;
  const H = size.h;
  const topLimit = insets.top + 58;

  const pct = goal > 0 ? total / goal : 0;
  const levelFor = (p: number) => H - (H - topLimit) * (MIN_LEVEL + (1 - MIN_LEVEL) * Math.min(Math.max(p, 0), 1));

  // Livello dell'acqua (in px dall'alto). Prima della misura resta fuori schermo.
  const surface = useSharedValue(100_000);
  const first = useRef(true);
  useEffect(() => {
    if (!measured) return;
    const target = levelFor(pct);
    if (first.current) {
      first.current = false;
      // Apertura: l'acqua sale dal fondo, supera di poco il livello e ricade con un piccolo rimbalzo
      const rise = H - target;
      const over = Math.min(Math.max(rise * 0.045, 8), 20, rise * 0.35);
      surface.value = H;
      surface.value = withDelay(
        INTRO_DELAY,
        withSequence(
          withTiming(target - over, { duration: INTRO_RISE, easing: Easing.bezier(...INTRO_CURVE) }),
          withSpring(target, { duration: 1000, dampingRatio: 0.36 })
        )
      );
    } else {
      surface.value = withTiming(target, { duration: dur.level, easing: ease.soft });
    }
  }, [pct, H, topLimit, measured]); // eslint-disable-line react-hooks/exhaustive-deps

  const surfaceNow = useDerivedValue(() => surface.value);

  // Effetti
  const [bubbles, setBubbles] = useState<BubbleBatch[]>([]);
  const [float, setFloat] = useState({ n: 0, text: '', x: 0 });
  const [burst, setBurst] = useState<BurstData | null>(null);
  const seq = useRef(0);
  const [undo, setUndo] = useState<Drink | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // all'apertura il numero sale da 0 insieme all'acqua
  const shown = useCountUp(total, 750, {
    startFrom: 0,
    firstDuration: INTRO_RISE,
    firstDelay: INTRO_DELAY + 30,
    firstCurve: INTRO_CURVE,
  });
  const now = useClock();
  const expected = expectedBy(now, goal, settings);
  const pacePct = goal > 0 ? expected / goal : 0;
  const ahead = total >= expected;
  const left = Math.max(goal - total, 0);
  const reached = total >= goal;
  const todayDate = new Date(today + 'T12:00:00');
  const lastT = todayDrinks.length ? todayDrinks[todayDrinks.length - 1].t : null;
  const nextSip = todaySips(now, lastT, total, goal, settings)[0];
  const plan = sipPlan(goal, settings);

  // pannello "Cosa bevi?"
  const [sheet, setSheet] = useState<{ open: boolean; key: number; kind: DrinkKind; ml?: number }>({ open: false, key: 0, kind: 'acqua' });
  const openSheet = (kind: DrinkKind, amount?: number) => setSheet((s) => ({ open: true, key: s.key + 1, kind, ml: amount }));
  const closeSheet = () => setSheet((s) => ({ ...s, open: false }));

  const add = (volume: number, x: number, kind: DrinkKind = 'acqua') => {
    const before = total;
    const amount = hydration(volume, kind);
    const d = addDrink(volume, kind);
    const id = ++seq.current;
    const batch = makeBubbleBatch(id, x, H - levelFor(pct) - 30);
    setBubbles((b) => [...b, batch]);
    setTimeout(() => setBubbles((b) => b.filter((z) => z.id !== id)), 2600);
    setFloat({ n: id, text: `+${amount}`, x });
    if (before < goal && before + amount >= goal) {
      const burstData = makeBurst(id);
      setTimeout(() => setBurst(burstData), 350);
      setTimeout(() => setBurst(null), 1700);
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setUndo(d);
    if (undoTimer.current) clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndo(null), 3800);
  };

  const status = (() => {
    if (reached) return pct >= 1.5 ? 'Oltre il bordo. Ottimo lavoro.' : 'Hai completato la giornata.';
    if (total === 0) return 'Inizia con un bicchiere d’acqua.';
    if (ahead) return 'Sei in anticipo sul tuo ritmo.';
    return `Un po’ indietro: ${ml(expected - total)} ml per rimetterti in pari.`;
  })();

  const heroTop = insets.top + 86;
  const displaySize = Math.min(W * 0.3, 128);

  const heroText = (
    <View style={[styles.hero, { top: heroTop }]} pointerEvents="none">
      <View style={styles.numberRow}>
        <WaterText
          surface={surfaceNow}
          offsetY={0}
          dry={C.ink}
          wet={C.white}
          style={[styles.display, { fontSize: displaySize, lineHeight: displaySize * 1.02, letterSpacing: -displaySize * 0.045 }]}
        >
          {ml(shown)}
        </WaterText>
        <WaterText
          surface={surfaceNow}
          offsetY={0}
          dry={C.ink}
          wet={C.white}
          style={[styles.unit, { marginBottom: displaySize * 0.16 }]}
        >
          ml
        </WaterText>
      </View>
      <WaterText surface={surfaceNow} offsetY={0} dry={C.muted} wet="rgba(255,255,255,0.85)" style={styles.meta}>
        DI {ml(goal)} ML · {Math.round(pct * 100)}%
      </WaterText>
      <View style={{ flexDirection: 'row', marginTop: 22 }}>
        <WaterText surface={surfaceNow} offsetY={0} dry={C.ink} wet={C.white} style={styles.headline}>
          {reached ? 'Obiettivo raggiunto' : `Ancora ${ml(left)} ml`}
        </WaterText>
        <WaterText surface={surfaceNow} offsetY={0} dry={C.dot} wet={C.white} style={styles.headline}>
          .
        </WaterText>
      </View>
      <WaterText
        surface={surfaceNow}
        offsetY={0}
        dry={C.inkSoft}
        wet="rgba(255,255,255,0.9)"
        style={[styles.status, { maxWidth: W * 0.8 }]}
      >
        {status}
      </WaterText>
      {nextSip ? (
        <WaterText surface={surfaceNow} offsetY={0} dry={C.dot} wet={C.white} style={[styles.meta, { marginTop: 14 }]}>
          PROSSIMO SORSO {hhmm(nextSip)} · {plan.sipMl} ML
        </WaterText>
      ) : null}
      {caffeine > 0 ? (
        <WaterText
          surface={surfaceNow}
          offsetY={0}
          dry={caffeine > caffeineMax ? C.danger : caffeine >= caffeineMax * 0.75 ? C.flame : C.inkSoft}
          wet={C.white}
          style={[styles.meta, { marginTop: 6 }]}
        >
          CAFFEINA {caffeine} / {caffeineMax} MG
          {caffeine > caffeineMax ? ' · LIMITE SUPERATO' : caffeine >= caffeineMax * 0.75 ? ' · QUASI AL LIMITE' : ''}
        </WaterText>
      ) : null}
    </View>
  );

  const paceY = levelFor(pacePct);
  const floatY = H - insets.bottom - TAB_BAR_SPACE - 92 - 40;
  const showPace = !reached && pacePct > 0.04 && pacePct < 0.98;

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

      {/* Linea del ritmo: dove dovresti essere a quest'ora */}
      {showPace ? (
        <View pointerEvents="none" style={[styles.pace, { top: paceY }]}>
          <View style={[styles.paceLine, { borderColor: ahead ? 'rgba(255,255,255,0.55)' : 'rgba(11,18,22,0.22)' }]} />
          <T variant="label" size={9} color={ahead ? 'rgba(255,255,255,0.9)' : C.muted} style={styles.paceLabel}>
            ritmo
          </T>
        </View>
      ) : null}

      {heroText}

      {/* Intestazione */}
      <View style={[styles.header, { top: insets.top + 14 }]}>
        <Glass radius={999} style={styles.dateChip}>
          <T style={styles.dateDay}>{dayLong(todayDate)}</T>
          <T style={styles.dateRest}>
            {todayDate.getDate()} {monthName(todayDate.getMonth())}
          </T>
        </Glass>
        <Glass radius={999} style={styles.streak}>
          <Icon name="flame" size={17} color={C.flame} fill={stats.streak > 0 ? C.flame : undefined} stroke={1.6} />
          <T variant="number" size={16}>
            {stats.streak}
          </T>
        </Glass>
      </View>

      <FloatLabel
        trigger={float.n}
        text={float.text}
        x={float.x - 24}
        y={floatY}
        color={floatY > levelFor(pct) ? C.white : C.ink}
      />
      <Burst data={burst} x={W / 2} y={heroTop + displaySize * 0.5} />
      <Bubbles batches={bubbles} bottomY={H - 16} />

      {/* Aggiunta rapida */}
      <View style={[styles.quick, { bottom: insets.bottom + TAB_BAR_SPACE }]}>
        {QUICK.map((q, i) => (
          <PressableScale
            key={q.ml}
            outerStyle={{ flex: 1 }}
            haptic="medium"
            onPress={() => add(q.ml, 16 + ((W - 32) / 5) * (i + 0.5))}
            onLongPress={() => openSheet('acqua', q.ml)}
            delayLongPress={350}
            accessibilityLabel={`Aggiungi ${q.ml} millilitri`}
          >
            <Glass radius={24} interactive variant="regular" style={styles.tile}>
              <Icon name={q.icon} size={24} color={C.ink} stroke={1.6} />
              <View style={styles.tileAmount}>
                <T variant="number" size={19}>
                  {q.ml}
                </T>
                <T variant="label" size={8} color={C.muted} style={{ marginLeft: 1, marginBottom: 3 }}>
                  ml
                </T>
              </View>
            </Glass>
          </PressableScale>
        ))}
        <PressableScale outerStyle={{ flex: 1 }} onPress={() => openSheet('espresso')} accessibilityLabel="Altre bevande">
          <Glass radius={24} interactive variant="regular" style={styles.tile}>
            <Icon name="espresso" size={24} color={bev('espresso').tint} stroke={1.6} />
            <T style={styles.moreText}>Altro</T>
          </Glass>
        </PressableScale>
      </View>

      <Toast show={!!undo && !sheet.open} bottom={insets.bottom + TAB_BAR_SPACE + 92 + 14}>
        <View style={[styles.toastIcon, undo?.kind ? { backgroundColor: bev(undo.kind).tint } : null]}>
          {undo?.kind ? (
            <Icon name={bev(undo.kind).icon} size={18} color={C.white} stroke={1.8} />
          ) : (
            <Icon name="drop" size={18} color={C.white} fill={C.white} />
          )}
        </View>
        <View>
          <T variant="headline" size={16}>
            {undo ? (undo.kind ? `${bev(undo.kind).label} aggiunto` : `${undo.ml} ml aggiunti`) : ''}
          </T>
          {undo?.kind && caffeineOf(undo.ml, undo.kind) > 0 ? (
            <T variant="label" size={10} color={caffeine > caffeineMax ? C.danger : caffeine >= caffeineMax * 0.75 ? C.flame : C.muted}>
              Caffeina oggi {caffeine} / {caffeineMax} mg
            </T>
          ) : null}
        </View>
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

      <DrinkSheet
        key={sheet.key}
        open={sheet.open}
        initial={{ kind: sheet.kind, ml: sheet.ml }}
        bottomInset={insets.bottom + TAB_BAR_SPACE - 6}
        caffeineToday={caffeine}
        caffeineMax={caffeineMax}
        onClose={closeSheet}
        onAdd={(v, k) => {
          closeSheet();
          setTimeout(() => add(v, W - 16 - (W - 32) / 10, k), 250);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.paper, overflow: 'hidden' },
  header: { position: 'absolute', left: 24, right: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 38 },
  dateChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, height: 38 },
  dateDay: { fontFamily: F.semibold, fontSize: 15, color: C.ink },
  dateRest: { fontFamily: F.regular, fontSize: 15, color: C.inkSoft },
  hero: { position: 'absolute', left: 24, right: 24 },
  numberRow: { flexDirection: 'row', alignItems: 'flex-end' },
  display: { fontFamily: F.heavy, includeFontPadding: false },
  unit: { fontFamily: F.semibold, fontSize: 26, marginLeft: 6 },
  meta: { fontFamily: F.mono, fontSize: 11, letterSpacing: 0.9, marginTop: 6 },
  headline: { fontFamily: F.semibold, fontSize: 22, letterSpacing: -0.3 },
  status: { fontFamily: F.regular, fontSize: 15, lineHeight: 21, marginTop: 4 },
  pace: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', alignItems: 'center' },
  paceLine: { flex: 1, borderTopWidth: 1, borderStyle: 'dashed', marginLeft: 24 },
  paceLabel: { marginHorizontal: 10 },
  quick: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', gap: 8 },
  tile: { height: 92, alignItems: 'center', justifyContent: 'center', gap: 6 },
  moreText: { fontFamily: F.semibold, fontSize: 14, color: C.ink },
  tileAmount: { flexDirection: 'row', alignItems: 'flex-end' },
  toastIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: C.dot, alignItems: 'center', justifyContent: 'center' },
  undoBtn: { backgroundColor: C.ink, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 9, marginLeft: 4 },
  undoText: { color: C.white, fontFamily: F.semibold, fontSize: 14 },
});
