import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { LayoutChangeEvent, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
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
import { BEVERAGES, bev, bevArt, caffeineOf, drinkArt, portionArt, DrinkKind, finishLabel, drunkGlasses, glassPhrase, goalGlasses, hydration, isEstimate, levelWord, portionPhrase, quickPortions } from '@/lib/drinks';
import { BeverageSheet, ContainerSheet, PartialSheet, RecapSheet } from '@/components/Sheets';
import { dayLong, hhmm, monthName } from '@/lib/format';
import { article, isFem, VESSEL_ART, withPrep } from '@/lib/model';
import type { Drink } from '@/lib/model';
import { todaySips } from '@/lib/plan';
import { onRecapOpened } from '@/lib/reminders';
import { intro } from '@/lib/intro';
import { UndoInfo, useSipp } from '@/lib/store';
import { usePlus } from '@/lib/plus';
import { router } from 'expo-router';
import { dur, ease } from '@/lib/motion';
import { C, F } from '@/lib/theme';

export default function Today() {
  const { total, goal, stats, settings, addDrink, addMany, today, todayDrinks, caffeine, caffeineMax, log, updateSettings, setDayTotal, setContainerLevel, finishContainer, undo: undoAction } = useSipp();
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
  const b = bev(kind);
  const quick = quickPortions(settings.quick, settings.quickShown);
  const containers = kind === 'acqua' ? settings.containers : [];
  const portions = kind === 'acqua' ? quick : b.portions;
  // all'inizio è scelto il primo contenitore personale, se c'è; altrimenti il bicchiere
  const [portionKey, setPortionKey] = useState<string>(settings.containers[0] ? `c:${settings.containers[0].id}` : 'bicchiere');
  const container = containers.find((c) => `c:${c.id}` === portionKey) ?? null;
  const portion = portions.find((p) => p.key === portionKey) ?? (container ? null : portions.find((p) => p.key === 'bicchiere') ?? portions[0]);
  const [partial, setPartial] = useState(false);
  const [levelSheet, setLevelSheet] = useState(false);
  const [picker, setPicker] = useState(false);
  const [heroH, setHeroH] = useState(300);
  const [recap, setRecap] = useState(false);
  const pick = (k: DrinkKind) => {
    setKind(k);
    const nb = bev(k);
    if (k === 'acqua') {
      setPortionKey(settings.containers[0] ? `c:${settings.containers[0].id}` : 'bicchiere');
      return;
    }
    setPortionKey((nb.portions.find((p) => p.ml === nb.serving) ?? nb.portions[0]).key);
  };
  const tiles = [
    ...containers.map((c) => ({ key: `c:${c.id}`, label: c.name, art: VESSEL_ART[c.type], level: c.level as number | null, a11y: `${c.name}, ${levelWord(c.level, isFem(c.name)).toLowerCase()}` })),
    ...portions.map((p) => ({ key: p.key, label: p.label, art: portionArt(kind, p.key), level: null as number | null, a11y: isEstimate(p.key) ? `${p.label}, quantità stimata` : p.label })),
  ];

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
  const { plus } = usePlus();
  // l'invito a Plus si decide quando parte la festa e si mostra una volta sola
  const [invitePlus, setInvitePlus] = useState(false);
  const startCelebration = () => {
    const first = !plus && !settings.plusInvited && settings.onboarded;
    setInvitePlus(first);
    if (first) updateSettings({ plusInvited: true });
    setCelebrate(true);
  };
  const [undo, setUndo] = useState<{ info: UndoInfo; phrase: string; art: ReturnType<typeof drinkArt> } | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seq = useRef(0);

  /** effetti comuni dopo una bevuta: bolle, vibrazione, festa se si arriva all'obiettivo, avviso con Annulla */
  const after = (gained: number, info: UndoInfo, phrase: string, art: ReturnType<typeof drinkArt>) => {
    const before = total;
    if (gained > 0) {
      const id = ++seq.current;
      const batch = makeBubbleBatch(id, W * (0.2 + 0.6 * ((id * 37) % 10) / 10), panelTop - levelFor(pct));
      setBubbles((x) => [...x, batch]);
      setTimeout(() => setBubbles((x) => x.filter((z) => z.id !== id)), 2600);
      if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      if (before < goal && before + gained >= goal) {
        setTimeout(startCelebration, 900);
        if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    }
    setUndo({ info, phrase, art });
    if (undoTimer.current) clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndo(null), 6000);
  };

  const add = (fraction = 1) => {
    if (!portion) return;
    const volume = Math.max(10, Math.round(portion.ml * fraction));
    const est = isEstimate(portion.key);
    const d = addDrink(volume, kind, { src: 'quick', est });
    const phrase =
      fraction < 1 ? `un po’ ${kind === 'acqua' ? 'd’acqua' : `di ${b.label.toLowerCase()}`}` : est ? 'un sorso, stimato' : portionPhrase(portion, b);
    after(hydration(volume, kind), { day: today, drinkT: d.t }, phrase, drinkArt(d.ml, d.kind));
  };

  const finish = () => {
    if (!container) return;
    const r = finishContainer(container.id);
    if (r.drink) after(r.drink.ml, r.undo, `${container.name} finit${isFem(container.name) ? 'a' : 'o'}, circa ${glassPhrase(r.drink.ml)}`, VESSEL_ART[container.type]);
  };

  const saveLevel = (level: number) => {
    setLevelSheet(false);
    if (!container || Math.abs(level - container.level) < 0.01) return;
    const name = container.name;
    const art = VESSEL_ART[container.type];
    setTimeout(() => {
      const r = setContainerLevel(container.id, level);
      if (r.drink) after(r.drink.ml, r.undo, `circa ${glassPhrase(r.drink.ml)} ${withPrep('da', name)}`, art);
      else after(0, r.undo, `${name}: ${levelWord(level, isFem(name)).toLowerCase()}`, art);
    }, 260);
  };

  const saveRecap = (items: { ml: number; key: string }[]) => {
    const now0 = Date.now();
    const drinks: Drink[] = items.map((it, i) => ({
      ml: it.ml,
      t: now0 - (i + 1) * 60_000,
      src: 'recap',
      ...(it.key.startsWith('c:') ? { cid: it.key.slice(2) } : {}),
    }));
    const before = total;
    const gained = drinks.reduce((s2, d) => s2 + d.ml, 0);
    addMany(drinks);
    updateSettings({ recapDone: today });
    setRecap(false);
    if (drinks.length && before < goal && before + gained >= goal) setTimeout(startCelebration, 800);
  };
  const correctTotal = (target: number) => {
    const before = total;
    setDayTotal(today, target);
    updateSettings({ recapDone: today });
    setRecap(false);
    if (before < goal && target >= goal) setTimeout(startCelebration, 800);
  };
  useEffect(() => onRecapOpened(() => setRecap(true)), []);
  const evening = now.getHours() >= Math.max(18, settings.sleepHour - 4);
  const showRecapLink = evening && settings.recapDone !== today;

  const title = reached ? 'Ben fatto!' : total === 0 ? 'Buongiorno!' : pct < 0.5 ? 'Continua così!' : 'Ci sei quasi!';
  const goalG = goalGlasses(goal);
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
              {drunkGlasses(shown, goal)}
            </WaterText>
            <WaterText surface={surfaceNow} offsetY={0} dry={C.inkSoft} wet="rgba(255,255,255,0.9)" style={[styles.goalText, { marginBottom: bigSize * 0.16 }]}>
              su {goalG} bicchieri
            </WaterText>
          </View>
          {!reached && nextSip ? (
            <WaterText surface={surfaceNow} offsetY={0} dry={C.inkSoft} wet="rgba(255,255,255,0.9)" style={styles.next}>
              Prossimo bicchiere alle {hhmm(nextSip)}
            </WaterText>
          ) : null}
          {!reached && !nextSip && total > 0 ? (
            <WaterText surface={surfaceNow} offsetY={0} dry={C.inkSoft} wet="rgba(255,255,255,0.9)" style={styles.next}>
              Ne mancano {goalGlasses(left)}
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
          {container ? (
            <Pressable onPress={() => setLevelSheet(true)} hitSlop={10} style={styles.subLinkHit} accessibilityRole="button" accessibilityLabel={`Quanto ne resta ${withPrep('in', container.name)}?`}>
              <T style={styles.subLink}>Quanto ne resta?</T>
            </Pressable>
          ) : portion && !isEstimate(portion.key) ? (
            <Pressable onPress={() => setPartial(true)} hitSlop={10} style={styles.subLinkHit} accessibilityRole="button" accessibilityLabel="Ne hai bevuto solo una parte">
              <T style={styles.subLink}>Solo una parte?</T>
            </Pressable>
          ) : null}
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          scrollEnabled={tiles.length > 4}
          style={styles.portionsScroll}
          contentContainerStyle={[styles.portions, tiles.length <= 4 && { flexGrow: 1 }]}
        >
          {tiles.map((p) => {
            const on = p.key === (container ? `c:${container.id}` : portion?.key);
            return (
              <PressableScale
                key={p.key}
                outerStyle={tiles.length <= 4 ? { flex: 1 } : { width: 78 }}
                onPress={() => setPortionKey(p.key)}
                scaleTo={0.95}
                haptic="light"
                accessibilityLabel={p.a11y}
                accessibilityState={{ selected: on }}
              >
                <View style={[styles.portion, on && styles.portionOn]}>
                  <DrinkArt name={p.art} size={34} />
                  <T style={[styles.portionText, on && { color: C.dot }]} numberOfLines={1}>
                    {p.label}
                  </T>
                  {p.level !== null ? (
                    <View style={styles.levelBar}>
                      <View style={[styles.levelFill, { width: `${Math.max(p.level, 0.04) * 100}%`, opacity: p.level > 0.02 ? 1 : 0.3 }]} />
                    </View>
                  ) : null}
                </View>
              </PressableScale>
            );
          })}
        </ScrollView>
        {container ? (
          <PressableScale onPress={finish} haptic="medium" accessibilityLabel={`Ho finito ${article(container.name)}`}>
            <View style={styles.addBtn}>
              <T style={styles.addText} numberOfLines={1}>Ho finito {article(container.name)}</T>
            </View>
          </PressableScale>
        ) : portion ? (
          <PressableScale onPress={() => add(1)} haptic="medium" accessibilityLabel={finishLabel(portion, b)}>
            <View style={styles.addBtn}>
              <T style={styles.addText}>{finishLabel(portion, b)}</T>
            </View>
          </PressableScale>
        ) : null}
        {container ? (
          <T style={[styles.hint, { textAlign: 'center', marginTop: 8 }]}>
            {container.level > 0.02
              ? `Ne resta: ${levelWord(container.level, isFem(container.name)).toLowerCase()}`
              : `${isFem(container.name) ? 'Risulta vuota' : 'Risulta vuoto'}: se l’hai riempit${isFem(container.name) ? 'a' : 'o'} e finit${isFem(container.name) ? 'a' : 'o'}, conta intera`}
          </T>
        ) : portion && isEstimate(portion.key) ? (
          <T style={[styles.hint, { textAlign: 'center', marginTop: 8 }]}>Un sorso è una stima: conta poco, ma conta</T>
        ) : kind !== 'acqua' && portion && caffeineOf(portion.ml, kind) ? (
          <T style={[styles.hint, { textAlign: 'center', marginTop: 8 }]}>Caffeina {caffeineOf(portion.ml, kind)} mg</T>
        ) : null}
        </Glass>
      </View>


      <Toast show={!!undo}>
        <View style={styles.toastIcon}>{undo ? <DrinkArt name={undo.art} size={30} /> : null}</View>
        <T variant="headline" size={15} style={{ flexShrink: 1 }} numberOfLines={2}>
          {undo ? (undo.info.drinkT !== undefined ? `+ ${undo.phrase}` : undo.phrase) : ''}
        </T>
        <Pressable
          onPress={() => {
            if (undo) undoAction(undo.info);
            setUndo(null);
          }}
          style={styles.undoBtn}
          accessibilityRole="button"
          accessibilityLabel="Annulla l’ultima registrazione"
        >
          <T style={styles.undoText}>Annulla</T>
        </Pressable>
      </Toast>

      {portion ? (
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
      ) : null}
      <ContainerSheet
        key={`${container?.id}-${levelSheet}`}
        open={levelSheet}
        bottom={bottomSpace - 6}
        container={container}
        onClose={() => setLevelSheet(false)}
        onSave={saveLevel}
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
      <RecapSheet
        key={`recap-${recap}`}
        open={recap}
        bottom={bottomSpace - 6}
        portions={quick}
        containers={settings.containers}
        totalMl={total}
        onClose={() => {
          setRecap(false);
          updateSettings({ recapDone: today });
        }}
        onAdd={saveRecap}
        onCorrect={correctTotal}
      />

      {celebrate ? (
        <Celebration
          total={total}
          goal={goal}
          onClose={() => setCelebrate(false)}
          bottom={bottomSpace + 12}
          onPlus={
            invitePlus
              ? () => {
                  setCelebrate(false);
                  router.push('/plus');
                }
              : undefined
          }
        />
      ) : null}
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
  portionsScroll: { marginTop: 12, marginHorizontal: -16, flexGrow: 0 },
  portions: { flexDirection: 'row', gap: 8, paddingHorizontal: 16 },
  levelBar: { position: 'absolute', left: 12, right: 12, bottom: 6, height: 3, borderRadius: 2, backgroundColor: 'rgba(11,18,22,0.08)', overflow: 'hidden' },
  levelFill: { height: 3, borderRadius: 2, backgroundColor: C.dot },
  subLinkHit: { minHeight: 44, justifyContent: 'center' },
  portion: { height: 70, borderRadius: 20, backgroundColor: 'rgba(11,18,22,0.05)', alignItems: 'center', justifyContent: 'center', gap: 2, paddingHorizontal: 4, borderWidth: 2, borderColor: 'transparent' },
  portionOn: { backgroundColor: C.white, borderColor: C.dot },
  portionText: { fontFamily: F.semibold, fontSize: 12, color: C.ink },
  addBtn: { height: 58, borderRadius: 999, backgroundColor: C.dot, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, marginTop: 12 },
  addText: { fontFamily: F.semibold, fontSize: 17, color: C.white },
  subLink: { fontFamily: F.semibold, fontSize: 14, color: C.azureDeep },
  recapLink: { fontFamily: F.semibold, fontSize: 15, marginTop: 12 },
  hint: { fontFamily: F.regular, fontSize: 13, color: C.muted },
  toastIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(10,149,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  undoBtn: { backgroundColor: C.ink, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 9 },
  undoText: { color: C.white, fontFamily: F.semibold, fontSize: 14 },
});
