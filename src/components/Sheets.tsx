import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { ComponentRef, ReactNode, useEffect, useRef, useState } from 'react';
import { GestureResponderEvent, KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Beverage, bevArt, GLASS_ML, glassPhrase, glasses, levelWord, Portion, portionArt } from '@/lib/drinks';
import { article, Container, isFem, VESSEL_ART, withPrep } from '@/lib/model';
import { DrinkArt } from './DrinkArt';
import { dur, ease } from '@/lib/motion';
import { C, F } from '@/lib/theme';
import { Glass } from './Glass';
import { Icon } from './Icons';
import { PressableScale } from './PressableScale';
import { T } from './Typo';

/* ---------------- contenitore comune: pannello in vetro che sale dal basso ---------------- */

export function Sheet({ open, bottom, onClose, title, children }: { open: boolean; bottom: number; onClose: () => void; title: ReactNode; children: ReactNode }) {
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withTiming(open ? 1 : 0, { duration: open ? dur.reveal : 300, easing: open ? ease.soft : ease.out });
  }, [open, v]);
  const backdrop = useAnimatedStyle(() => ({ opacity: v.value }));
  const panel = useAnimatedStyle(() => ({ opacity: v.value > 0.01 ? 1 : 0, transform: [{ translateY: (1 - v.value) * 900 }] }));
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 40 }]} pointerEvents={open ? 'auto' : 'none'}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, backdrop]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Chiudi" />
      </Animated.View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[styles.kav, { paddingBottom: bottom }]} pointerEvents="box-none">
      <Animated.View style={[styles.panelWrap, panel]} accessibilityViewIsModal>
        <Glass radius={34} style={styles.panel}>
          <View style={styles.head}>
            <View style={{ flex: 1 }}>{title}</View>
            <PressableScale onPress={onClose} scaleTo={0.88} accessibilityLabel="Chiudi" hitSlop={6}>
              <View style={styles.close}>
                <Icon name="close" size={18} />
              </View>
            </PressableScale>
          </View>
          {children}
        </Glass>
      </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

/* ---------------- "Solo una parte?": cursore a tacche con il contenitore che si riempie ---------------- */

const STOPS = [
  { f: 0.15, label: 'Qualche sorso' },
  { f: 0.5, label: 'Metà' },
  { f: 0.8, label: 'Quasi tutta' },
  { f: 1, label: 'Tutta' },
];

function Vessel({ fill, tint }: { fill: number; tint: string }) {
  const h = useSharedValue(fill);
  useEffect(() => {
    h.value = withTiming(fill, { duration: 520, easing: ease.soft });
  }, [fill, h]);
  const water = useAnimatedStyle(() => ({ height: `${h.value * 100}%` }));
  return (
    <View style={styles.vesselWrap}>
      <View style={styles.vesselNeck} />
      <View style={styles.vessel}>
        <Animated.View style={[styles.vesselWater, water]}>
          <LinearGradient colors={[tint === C.dot ? C.waterTop : `${tint}AA`, tint]} style={StyleSheet.absoluteFill} />
        </Animated.View>
        <View style={styles.vesselShine} />
      </View>
    </View>
  );
}

export function PartialSheet({
  open,
  bottom,
  portion,
  beverage,
  onClose,
  onAdd,
}: {
  open: boolean;
  bottom: number;
  portion: Portion;
  beverage: Beverage;
  onClose: () => void;
  onAdd: (fraction: number) => void;
}) {
  const [i, setI] = useState(1);
  const tint = beverage.key === 'acqua' ? C.dot : beverage.tint;
  const thumb = useSharedValue(1 / 3);
  useEffect(() => {
    thumb.value = withTiming(i / 3, { duration: dur.base, easing: ease.soft });
  }, [i, thumb]);
  const [trackW, setTrackW] = useState(0);
  // cursore vero: si trascina o si tocca in un punto qualsiasi, e scatta sulla tacca più vicina
  const area = useRef<ComponentRef<typeof View>>(null);
  const left = useRef(0);
  const width = useRef(0);
  const current = useRef(i);
  const choose = (k: number) => {
    if (k === current.current) return;
    current.current = k;
    setI(k);
    if (Platform.OS !== 'web') Haptics.selectionAsync();
  };
  const fromX = (pageX: number) => {
    const usable = Math.max(width.current - 28, 1);
    const f = Math.min(Math.max((pageX - left.current - 14) / usable, 0), 1);
    choose(Math.round(f * 3));
  };
  const measure = () => area.current?.measureInWindow((x: number, _y: number, w: number) => {
    left.current = x;
    width.current = w;
  });

  const thumbStyle = useAnimatedStyle(() => ({ transform: [{ translateX: thumb.value * Math.max(trackW - 28, 0) }] }));
  const fillStyle = useAnimatedStyle(() => ({ width: thumb.value * Math.max(trackW - 28, 0) + 14 }));
  const name = portion.label.toLowerCase();
  return (
    <Sheet
      open={open}
      bottom={bottom}
      onClose={onClose}
      title={
        <T variant="title" size={26} style={{ lineHeight: 30 }}>
          Quanto ne hai bevuto<T variant="title" size={26} color={C.dot}>?</T>
        </T>
      }
    >
      <View style={{ alignItems: 'center', marginTop: 6 }}>
        <Vessel fill={STOPS[i].f} tint={tint} />
        <T variant="headline" size={20} style={{ marginTop: 14 }}>
          {STOPS[i].label}
        </T>
        <T variant="body" size={14} color={C.muted}>
          {i === 3 ? `tutta la ${name}` : `della ${name}`}
        </T>
      </View>
      {/* cursore a quattro tacche */}
      <View
        ref={area}
        style={{ marginTop: 18 }}
        onLayout={(e) => {
          setTrackW(e.nativeEvent.layout.width);
          measure();
        }}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(e: GestureResponderEvent) => {
          measure();
          fromX(e.nativeEvent.pageX);
        }}
        onResponderMove={(e: GestureResponderEvent) => fromX(e.nativeEvent.pageX)}
      >
        <View style={styles.track}>
          <Animated.View style={[styles.trackFill, { backgroundColor: tint }, fillStyle]} />
        </View>
        <Animated.View style={[styles.thumb, { borderColor: tint }, thumbStyle]} pointerEvents="none" />
        <View style={styles.stops}>
          {STOPS.map((s, k) => (
            <Pressable key={s.label} style={styles.stop} onPress={() => choose(k)} accessibilityLabel={s.label}>
              <T style={[styles.stopText, k === i && { color: C.ink, fontFamily: F.semibold }]}>{s.label}</T>
            </Pressable>
          ))}
        </View>
      </View>
      <PressableScale onPress={() => onAdd(STOPS[i].f)} haptic="medium">
        <View style={[styles.primary, { backgroundColor: C.dot }]}>
          <T style={styles.primaryText}>Aggiungi</T>
        </View>
      </PressableScale>
    </Sheet>
  );
}

/* ---------------- Livello di un contenitore personale ---------------- */

const levelStops = (fem: boolean) => [
  { f: 1, label: fem ? 'Piena' : 'Pieno' },
  { f: 0.75, label: 'Tre quarti' },
  { f: 0.5, label: 'Metà' },
  { f: 0.25, label: 'Un quarto' },
  { f: 0, label: fem ? 'Vuota' : 'Vuoto' },
];

/** Contenitore alto: si trascina l'acqua su o giù col dito. */
function LevelVessel({ level, fem, onChange }: { level: number; fem: boolean; onChange: (l: number) => void }) {
  const h = useSharedValue(level);
  useEffect(() => {
    h.value = withTiming(level, { duration: 260, easing: ease.soft });
  }, [level, h]);
  const water = useAnimatedStyle(() => ({ height: `${h.value * 100}%` }));
  const area = useRef<ComponentRef<typeof View>>(null);
  const top = useRef(0);
  const height = useRef(1);
  const last = useRef(level);
  const measure = () => area.current?.measureInWindow((_x: number, y: number, _w: number, hh: number) => {
    top.current = y;
    height.current = Math.max(hh, 1);
  });
  const fromY = (pageY: number) => {
    const f = 1 - (pageY - top.current) / height.current;
    const v = Math.round(Math.min(Math.max(f, 0), 1) * 20) / 20;
    if (v === last.current) return;
    // scatto leggero a ogni quarto, per sentire dove si è
    if (Platform.OS !== 'web' && Math.round(v * 4) !== Math.round(last.current * 4)) Haptics.selectionAsync();
    last.current = v;
    onChange(v);
  };
  return (
    <View
      ref={area}
      style={styles.levelVessel}
      onLayout={measure}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e: GestureResponderEvent) => {
        measure();
        last.current = level;
        fromY(e.nativeEvent.pageY);
      }}
      onResponderMove={(e: GestureResponderEvent) => fromY(e.nativeEvent.pageY)}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="Livello dell’acqua"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(level * 100), text: levelWord(level, fem) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => onChange(Math.min(1, Math.max(0, level + (e.nativeEvent.actionName === 'increment' ? 0.25 : -0.25))))}
    >
      <Animated.View style={[styles.levelWater, water]} pointerEvents="none">
        <LinearGradient colors={[C.waterTop, C.dot, '#0763D6']} style={StyleSheet.absoluteFill} />
        <View style={styles.levelSurface} />
      </Animated.View>
      {/* tacche dei quarti */}
      {[0.25, 0.5, 0.75].map((q) => (
        <View key={q} pointerEvents="none" style={[styles.levelTick, { bottom: `${q * 100}%` }]} />
      ))}
      <View style={styles.levelShine} pointerEvents="none" />
    </View>
  );
}

export function ContainerSheet({
  open,
  bottom,
  container,
  onClose,
  onSave,
}: {
  open: boolean;
  bottom: number;
  container: Container | null;
  onClose: () => void;
  onSave: (level: number) => void;
}) {
  const start = container?.level ?? 1;
  const [level, setLevel] = useState(start);
  if (!container) return <Sheet open={false} bottom={bottom} onClose={onClose} title={null}>{null}</Sheet>;
  const drank = Math.round((start - level) * container.ml);
  const fem = isFem(container.name);
  const info =
    Math.abs(level - start) < 0.01
      ? 'Trascina l’acqua o scegli un livello.'
      : drank > 0
        ? `Hai bevuto circa ${glassPhrase(drank)}.`
        : `Hai aggiunto acqua: un riempimento non conta come bevuto. Se prima avevi bevuto, salva prima il livello a cui eri arrivato.`;
  return (
    <Sheet
      open={open}
      bottom={bottom}
      onClose={onClose}
      title={
        <>
          <T variant="title" size={26} style={{ lineHeight: 30 }}>
            Quanto ne resta<T variant="title" size={26} color={C.dot}>?</T>
          </T>
          <T variant="body" size={14} color={C.muted} style={{ marginTop: 4 }}>
            {container.name}, prima: {levelWord(start, fem).toLowerCase()}
          </T>
        </>
      }
    >
      <View style={styles.levelRow}>
        <LevelVessel level={level} fem={fem} onChange={setLevel} />
        <View style={styles.levelStops}>
          {levelStops(fem).map((s) => {
            const on = Math.abs(level - s.f) < 0.01;
            return (
              <PressableScale key={s.label} onPress={() => setLevel(s.f)} scaleTo={0.94} haptic="light" accessibilityLabel={s.label}
                accessibilityState={{ selected: on }}>
                <View style={[styles.levelChip, on && styles.levelChipOn]}>
                  <T style={[styles.levelChipText, on && { color: C.white }]}>{s.label}</T>
                </View>
              </PressableScale>
            );
          })}
        </View>
      </View>
      <T variant="body" size={15} color={drank < 0 ? C.inkSoft : C.ink} style={{ marginTop: 14, minHeight: 40 }} accessibilityLiveRegion="polite">
        {info}
      </T>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <PressableScale outerStyle={{ flex: 1 }} onPress={() => setLevel(1)} scaleTo={0.96}>
          <View style={[styles.secondary]}>
            <T style={styles.secondaryText}>{fem ? 'L’ho riempita' : 'L’ho riempito'}</T>
          </View>
        </PressableScale>
        <PressableScale outerStyle={{ flex: 1.4 }} onPress={() => onSave(level)} haptic="medium" accessibilityLabel={`Salva il livello ${withPrep('di', container.name)}`}>
          <View style={[styles.primary, { marginTop: 0, backgroundColor: Math.abs(level - start) < 0.01 ? C.ink : C.dot }]}>
            <T style={styles.primaryText}>{Math.abs(level - start) < 0.01 ? 'Chiudi' : 'Salva'}</T>
          </View>
        </PressableScale>
      </View>
    </Sheet>
  );
}

/* ---------------- Riepilogo della sera ---------------- */

type RecapItem = { key: string; label: string; ml: number; art: ReturnType<typeof portionArt>; phrase: string };

export function RecapSheet({
  open,
  bottom,
  portions,
  containers,
  totalMl,
  onClose,
  onAdd,
  onCorrect,
}: {
  open: boolean;
  bottom: number;
  portions: Portion[];
  containers: Container[];
  totalMl: number;
  onClose: () => void;
  /** aggiunge le bevute dimenticate */
  onAdd: (items: { ml: number; key: string; est?: boolean }[]) => void;
  /** porta il totale di oggi a questo valore (ml) */
  onCorrect: (targetMl: number) => void;
}) {
  const [mode, setMode] = useState<'add' | 'fix'>('add');
  const [counts, setCounts] = useState<Record<string, number>>({});
  const startGlasses = Math.round(totalMl / GLASS_ML);
  const [target, setTarget] = useState<number | null>(null);
  const tg = target ?? startGlasses;
  const items: RecapItem[] = [
    ...containers.map((c) => ({ key: `c:${c.id}`, label: c.name, ml: c.ml, art: VESSEL_ART[c.type], phrase: `finito ${article(c.name)}` })),
    ...portions
      .filter((p) => p.key !== 'sorso')
      .map((p) => ({ key: p.key, label: p.label, ml: p.ml, art: portionArt('acqua', p.key), phrase: p.key === 'bicchiere' || p.key === 'tazza' ? `bevuto ${p.phrase}` : `finito ${p.phrase}` })),
  ].slice(0, 5);
  const set = (k: string, d: number) => setCounts((c) => ({ ...c, [k]: Math.max(0, Math.min(20, (c[k] ?? 0) + d)) }));
  const added = items.reduce((s, it) => s + (counts[it.key] ?? 0) * it.ml, 0);
  const any = added > 0;
  const reset = () => {
    setCounts({});
    setTarget(null);
    setMode('add');
  };
  const diff = tg - startGlasses;

  return (
    <Sheet
      open={open}
      bottom={bottom}
      onClose={() => {
        reset();
        onClose();
      }}
      title={
        <T variant="title" size={26} style={{ lineHeight: 30 }}>
          Riepilogo di oggi<T variant="title" size={26} color={C.dot}>.</T>
        </T>
      }
    >
      <View style={styles.modeRow}>
        {(
          [
            { k: 'add', label: 'Ho dimenticato qualcosa' },
            { k: 'fix', label: 'Correggi il totale' },
          ] as const
        ).map((m) => (
          <Pressable key={m.k} onPress={() => setMode(m.k)} style={[styles.modeBtn, mode === m.k && styles.modeBtnOn]} accessibilityRole="tab" accessibilityState={{ selected: mode === m.k }}>
            <T style={[styles.modeText, mode === m.k && { color: C.ink }]}>{m.label}</T>
          </Pressable>
        ))}
      </View>

      {mode === 'add' ? (
        <>
          <T variant="body" size={14} color={C.muted} style={{ marginBottom: 10 }}>
            Solo quello che non hai già segnato. Quante volte hai…
          </T>
          <View style={{ gap: 10 }}>
            {items.map((it) => {
              const n = counts[it.key] ?? 0;
              return (
                <View key={it.key} style={styles.recapRow}>
                  <View style={styles.recapIcon}>
                    <DrinkArt name={it.art} size={32} />
                  </View>
                  <T variant="headline" size={16} style={{ flex: 1 }} numberOfLines={2}>
                    {it.phrase}
                  </T>
                  <PressableScale onPress={() => set(it.key, -1)} scaleTo={0.85} accessibilityLabel={`Meno ${it.label}`}>
                    <View style={[styles.round, n === 0 && { opacity: 0.35 }]}>
                      <Icon name="minus" size={16} color={C.dot} stroke={2.2} />
                    </View>
                  </PressableScale>
                  <T variant="number" size={20} style={{ width: 30, textAlign: 'center' }}>
                    {n}
                  </T>
                  <PressableScale onPress={() => set(it.key, 1)} scaleTo={0.85} accessibilityLabel={`Più ${it.label}`}>
                    <View style={[styles.round, { backgroundColor: C.dot }]}>
                      <Icon name="plus" size={16} color={C.white} stroke={2.2} />
                    </View>
                  </PressableScale>
                </View>
              );
            })}
          </View>
          <View style={styles.preview}>
            <T variant="body" size={14} color={C.inkSoft}>
              {any
                ? `Da ${glasses(totalMl)} a ${glasses(totalMl + added)} bicchieri oggi.`
                : `Finora hai segnato ${glasses(totalMl)} bicchieri.`}
            </T>
          </View>
          <PressableScale
            onPress={() => {
              const list = items.flatMap((it) => Array.from({ length: counts[it.key] ?? 0 }, () => ({ ml: it.ml, key: it.key })));
              onAdd(list);
              reset();
            }}
            haptic="medium"
          >
            <View style={[styles.primary, { backgroundColor: any ? C.dot : C.ink }]}>
              <T style={styles.primaryText}>{any ? 'Aggiungi alla giornata' : 'Ho già segnato tutto'}</T>
            </View>
          </PressableScale>
        </>
      ) : (
        <>
          <T variant="body" size={14} color={C.muted} style={{ marginBottom: 14 }}>
            Ricordi meglio il totale? Scegli quanti bicchieri hai bevuto in tutto oggi: sistemiamo noi la differenza.
          </T>
          <View style={styles.fixRow}>
            <PressableScale onPress={() => setTarget(Math.max(0, tg - 1))} scaleTo={0.85} accessibilityLabel="Un bicchiere in meno">
              <View style={[styles.roundBig, tg === 0 && { opacity: 0.35 }]}>
                <Icon name="minus" size={20} color={C.dot} stroke={2.2} />
              </View>
            </PressableScale>
            <View style={{ alignItems: 'center', minWidth: 120 }}>
              <T variant="number" size={48}>
                {tg}
              </T>
              <T variant="body" size={14} color={C.muted}>
                {tg === 1 ? 'bicchiere' : 'bicchieri'} in tutto
              </T>
            </View>
            <PressableScale onPress={() => setTarget(Math.min(40, tg + 1))} scaleTo={0.85} accessibilityLabel="Un bicchiere in più">
              <View style={[styles.roundBig, { backgroundColor: C.dot }]}>
                <Icon name="plus" size={20} color={C.white} stroke={2.2} />
              </View>
            </PressableScale>
          </View>
          <View style={styles.preview}>
            <T variant="body" size={14} color={C.inkSoft} accessibilityLiveRegion="polite">
              {diff === 0
                ? `Il totale resta ${startGlasses} bicchieri.`
                : `Da ${startGlasses} a ${tg} bicchieri: ${diff > 0 ? 'aggiungiamo' : 'togliamo'} ${Math.abs(diff) === 1 ? 'un bicchiere' : `${Math.abs(diff)} bicchieri`} come correzione. Le voci che hai già segnato restano.`}
            </T>
          </View>
          <PressableScale
            onPress={() => {
              if (diff !== 0) onCorrect(tg * GLASS_ML);
              else onAdd([]);
              reset();
            }}
            haptic="medium"
          >
            <View style={[styles.primary, { backgroundColor: diff !== 0 ? C.dot : C.ink }]}>
              <T style={styles.primaryText}>{diff !== 0 ? 'Correggi il totale' : 'Va bene così'}</T>
            </View>
          </PressableScale>
        </>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  bevGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 16, marginTop: 6, marginBottom: 6 },
  bevCell: { width: '25%' },
  bevBubble: { width: 64, height: 64, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(11,18,22,0.04)', borderWidth: 2, borderColor: 'transparent' },
  bevBubbleOn: { backgroundColor: C.white, borderColor: C.dot },
  bevLabel: { fontFamily: F.medium, fontSize: 12, color: C.inkSoft, marginTop: 6 },
  backdrop: { backgroundColor: 'rgba(11,18,22,0.28)' },
  kav: { flex: 1, justifyContent: 'flex-end' },
  panelWrap: { marginHorizontal: 10 },
  panel: { padding: 20, paddingBottom: 18 },
  head: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12, gap: 12 },
  close: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(11,18,22,0.06)', alignItems: 'center', justifyContent: 'center' },
  vesselWrap: { alignItems: 'center' },
  vesselNeck: { width: 30, height: 12, borderTopLeftRadius: 6, borderTopRightRadius: 6, borderWidth: 2, borderBottomWidth: 0, borderColor: 'rgba(11,18,22,0.18)' },
  vessel: { width: 86, height: 120, borderRadius: 24, borderWidth: 2, borderColor: 'rgba(11,18,22,0.18)', backgroundColor: 'rgba(255,255,255,0.7)', overflow: 'hidden', justifyContent: 'flex-end' },
  vesselWater: { width: '100%' },
  vesselShine: { position: 'absolute', left: 10, top: 14, bottom: 14, width: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.6)' },
  track: { height: 8, borderRadius: 4, backgroundColor: 'rgba(11,18,22,0.08)', marginHorizontal: 14, marginTop: 10, overflow: 'hidden' },
  // l'area del cursore è alta per essere facile da prendere col dito
  trackFill: { height: 8, borderRadius: 4, marginLeft: -14 },
  thumb: { position: 'absolute', top: 0, left: 0, width: 28, height: 28, borderRadius: 14, backgroundColor: C.white, borderWidth: 3, boxShadow: '0 2px 8px rgba(11,18,22,0.18)' },
  stops: { flexDirection: 'row', marginTop: 12 },
  stop: { flex: 1, alignItems: 'center', paddingVertical: 6 },
  stopText: { fontFamily: F.medium, fontSize: 12, color: C.muted },
  primary: { height: 56, borderRadius: 999, alignItems: 'center', justifyContent: 'center', marginTop: 18 },
  primaryText: { fontFamily: F.semibold, fontSize: 17, color: C.white },
  recapRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  recapIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: 'rgba(10,149,255,0.08)', alignItems: 'center', justifyContent: 'center' },
  round: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(10,149,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  roundBig: { width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(10,149,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  fixRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 18 },
  preview: { marginTop: 14, padding: 12, borderRadius: 16, backgroundColor: 'rgba(11,18,22,0.04)' },
  modeRow: { flexDirection: 'row', padding: 4, borderRadius: 999, backgroundColor: 'rgba(11,18,22,0.06)', marginBottom: 14 },
  modeBtn: { flex: 1, minHeight: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  modeBtnOn: { backgroundColor: C.white, boxShadow: '0 1px 4px rgba(11,18,22,0.12)' },
  modeText: { fontFamily: F.semibold, fontSize: 13, color: C.muted, textAlign: 'center' },
  levelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 22, marginTop: 4 },
  levelVessel: { width: 110, height: 200, borderRadius: 30, borderWidth: 2, borderColor: 'rgba(11,18,22,0.16)', backgroundColor: 'rgba(255,255,255,0.75)', overflow: 'hidden', justifyContent: 'flex-end' },
  levelWater: { width: '100%' },
  levelSurface: { position: 'absolute', top: 0, left: 0, right: 0, height: 3, backgroundColor: 'rgba(255,255,255,0.55)' },
  levelTick: { position: 'absolute', right: 0, width: 14, height: 2, backgroundColor: 'rgba(11,18,22,0.18)' },
  levelShine: { position: 'absolute', left: 12, top: 18, bottom: 18, width: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.55)' },
  levelStops: { gap: 8 },
  levelChip: { minWidth: 112, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(11,18,22,0.06)', paddingHorizontal: 14 },
  levelChipOn: { backgroundColor: C.dot },
  levelChipText: { fontFamily: F.semibold, fontSize: 15, color: C.ink },
  secondary: { height: 56, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(10,149,255,0.12)' },
  secondaryText: { fontFamily: F.semibold, fontSize: 16, color: C.dot },
});

/* ---------------- scelta della bevanda ---------------- */

export function BeverageSheet({
  open,
  bottom,
  value,
  beverages,
  onClose,
  onPick,
}: {
  open: boolean;
  bottom: number;
  value: string;
  beverages: Beverage[];
  onClose: () => void;
  onPick: (key: Beverage['key']) => void;
}) {
  return (
    <Sheet
      open={open}
      bottom={bottom}
      onClose={onClose}
      title={
        <T variant="title" size={26} style={{ lineHeight: 30 }}>
          Cosa bevi<T variant="title" size={26} color={C.dot}>?</T>
        </T>
      }
    >
      <View style={styles.bevGrid}>
        {beverages.map((x) => {
          const on = x.key === value;
          return (
            <PressableScale key={x.key} outerStyle={styles.bevCell} onPress={() => onPick(x.key)} scaleTo={0.9} accessibilityLabel={x.label}>
              <View style={{ alignItems: 'center' }}>
                <View style={[styles.bevBubble, on && styles.bevBubbleOn]}>
                  <DrinkArt name={bevArt(x.key)} size={46} />
                </View>
                <T style={[styles.bevLabel, on && { color: C.ink, fontFamily: F.semibold }]} numberOfLines={1}>
                  {x.label}
                </T>
              </View>
            </PressableScale>
          );
        })}
      </View>
    </Sheet>
  );
}
