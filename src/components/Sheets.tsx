import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { ComponentRef, ReactNode, useEffect, useRef, useState } from 'react';
import { GestureResponderEvent, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Beverage, bevArt, Portion, portionArt } from '@/lib/drinks';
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
      <Animated.View style={[styles.panelWrap, { bottom }, panel]}>
        <Glass radius={34} style={styles.panel}>
          <View style={styles.head}>
            <View style={{ flex: 1 }}>{title}</View>
            <PressableScale onPress={onClose} scaleTo={0.88}>
              <View style={styles.close}>
                <Icon name="close" size={18} />
              </View>
            </PressableScale>
          </View>
          {children}
        </Glass>
      </Animated.View>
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

/* ---------------- Riepilogo della sera: quante volte hai riempito i tuoi contenitori ---------------- */

export function RecapSheet({
  open,
  bottom,
  portions,
  onClose,
  onSave,
}: {
  open: boolean;
  bottom: number;
  portions: Portion[];
  onClose: () => void;
  onSave: (counts: Record<string, number>) => void;
}) {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const set = (k: string, d: number) => setCounts((c) => ({ ...c, [k]: Math.max(0, Math.min(20, (c[k] ?? 0) + d)) }));
  const any = Object.values(counts).some((n) => n > 0);
  return (
    <Sheet
      open={open}
      bottom={bottom}
      onClose={onClose}
      title={
        <>
          <T variant="title" size={26} style={{ lineHeight: 30 }}>
            Riepilogo di oggi<T variant="title" size={26} color={C.dot}>.</T>
          </T>
          <T variant="body" size={14} color={C.muted} style={{ marginTop: 4 }}>
            Oltre a quello che hai già segnato, quante volte hai…
          </T>
        </>
      }
    >
      <View style={{ gap: 10, marginTop: 4 }}>
        {portions.map((p) => {
          const n = counts[p.key] ?? 0;
          return (
            <View key={p.key} style={styles.recapRow}>
              <View style={styles.recapIcon}>
                <DrinkArt name={portionArt('acqua', p.key)} size={32} />
              </View>
              <T variant="headline" size={16} style={{ flex: 1 }}>
                {p.key === 'bicchiere' ? 'bevuto un bicchiere' : `finito una ${p.label.toLowerCase()}`}
              </T>
              <PressableScale onPress={() => set(p.key, -1)} scaleTo={0.85} accessibilityLabel={`Meno ${p.label}`}>
                <View style={[styles.round, n === 0 && { opacity: 0.35 }]}>
                  <Icon name="minus" size={16} color={C.dot} stroke={2.2} />
                </View>
              </PressableScale>
              <T variant="number" size={20} style={{ width: 30, textAlign: 'center' }}>
                {n}
              </T>
              <PressableScale onPress={() => set(p.key, 1)} scaleTo={0.85} accessibilityLabel={`Più ${p.label}`}>
                <View style={[styles.round, { backgroundColor: C.dot }]}>
                  <Icon name="plus" size={16} color={C.white} stroke={2.2} />
                </View>
              </PressableScale>
            </View>
          );
        })}
      </View>
      <PressableScale
        onPress={() => {
          onSave(counts);
          setCounts({});
        }}
        haptic="medium"
      >
        <View style={[styles.primary, { backgroundColor: any ? C.dot : C.ink }]}>
          <T style={styles.primaryText}>{any ? 'Aggiorna la giornata' : 'Ho già segnato tutto'}</T>
        </View>
      </PressableScale>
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
  panelWrap: { position: 'absolute', left: 10, right: 10 },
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
