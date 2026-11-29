import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { dur, ease } from '@/lib/motion';
import { C, F } from '@/lib/theme';
import { Icon } from './Icons';
import { T } from './Typo';
import { useCountUp } from './useCountUp';

/* ---------------- Marchio: lettere che salgono, il punto cade come una goccia ---------------- */

function Letter({ ch, i, size }: { ch: string; i: number; size: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(120 + i * 70, withTiming(1, { duration: dur.reveal, easing: ease.out }));
  }, [i, p]);
  const a = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ translateY: (1 - p.value) * size * 0.35 }] }));
  return <Animated.Text style={[styles.mark, { fontSize: size, lineHeight: size * 1.05, letterSpacing: -size * 0.04 }, a]}>{ch}</Animated.Text>;
}

export function Wordmark({ size = 104 }: { size?: number }) {
  const drop = useSharedValue(0);
  const ripple = useSharedValue(0);
  const dot = size * 0.19;
  useEffect(() => {
    // il punto cade dall'alto, rimbalza e lascia un'increspatura
    drop.value = withDelay(520, withSequence(withTiming(1, { duration: 420, easing: Easing.in(Easing.quad) }), withSpring(1, { duration: 500, dampingRatio: 0.4 })));
    ripple.value = withDelay(940, withTiming(1, { duration: 900, easing: ease.out }));
  }, [drop, ripple]);
  const dotStyle = useAnimatedStyle(() => ({
    opacity: interpolate(drop.value, [0, 0.15, 1], [0, 1, 1]),
    transform: [
      { translateY: (1 - drop.value) * -size * 1.4 },
      { scaleY: interpolate(drop.value, [0, 0.85, 1], [1.25, 1.1, 1]) },
    ],
  }));
  const rippleStyle = useAnimatedStyle(() => ({
    opacity: interpolate(ripple.value, [0, 0.1, 1], [0, 0.55, 0]),
    transform: [{ scaleX: 0.4 + ripple.value * 2.2 }, { scaleY: 0.4 + ripple.value * 0.9 }],
  }));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
      {'Sipp'.split('').map((ch, i) => (
        <Letter key={i} ch={ch} i={i} size={size} />
      ))}
      <View style={{ width: dot * 1.9, height: size * 1.05, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: size * 0.255 }}>
        <Animated.View style={[{ position: 'absolute', bottom: size * 0.255 - dot * 0.1, width: dot * 1.6, height: dot * 0.5, borderRadius: dot, borderWidth: 1.5, borderColor: C.dot }, rippleStyle]} />
        <Animated.View style={[{ width: dot, height: dot, borderRadius: dot / 2, backgroundColor: C.dot }, dotStyle]} />
      </View>
    </View>
  );
}

/* ---------------- Calcolo: percentuale, linea e lista che si spunta ---------------- */

const CALC_MS = 2400;

function Check({ delay }: { delay: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withTiming(1, { duration: dur.pop, easing: ease.pop }));
  }, [delay, p]);
  const a = useAnimatedStyle(() => ({ opacity: Math.min(p.value * 2, 1), transform: [{ scale: p.value }] }));
  return (
    <Animated.View style={[styles.check, a]}>
      <Icon name="check" size={12} color={C.white} stroke={2.6} />
    </Animated.View>
  );
}

function CalcRow({ label, value, delay }: { label: string; value: string; delay: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay - 260, withTiming(1, { duration: dur.reveal, easing: ease.out }));
  }, [delay, p]);
  const a = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ translateY: (1 - p.value) * 10 }] }));
  return (
    <Animated.View style={[styles.calcRow, a]}>
      <T variant="label" color={C.inkSoft} style={{ flex: 1 }}>
        {label}
      </T>
      <T variant="label" color={C.ink} style={{ marginRight: 12 }}>
        {value}
      </T>
      <Check delay={delay} />
    </Animated.View>
  );
}

export function Calculating({ rows }: { rows: [string, string][] }) {
  const pct = Math.round(useCountUp(100, CALC_MS, { startFrom: 0, firstDuration: CALC_MS, firstCurve: [0.45, 0, 0.25, 1] }));
  const line = useSharedValue(0);
  useEffect(() => {
    line.value = withTiming(1, { duration: CALC_MS, easing: Easing.bezier(0.45, 0, 0.25, 1) });
  }, [line]);
  const lineStyle = useAnimatedStyle(() => ({ width: `${line.value * 100}%` }));
  const step = CALC_MS / (rows.length + 0.6);
  return (
    <View>
      <T variant="title" size={44} style={{ lineHeight: 48 }}>
        Calcolo del tuo{'\n'}obiettivo<T variant="title" size={44} color={C.dot}>…</T>
      </T>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 28 }}>
        <T variant="display" size={88} style={{ lineHeight: 92 }}>
          {pct}
        </T>
        <T variant="headline" size={24} style={{ marginLeft: 4, marginBottom: 14 }}>
          %
        </T>
      </View>
      <View style={styles.track}>
        <Animated.View style={[styles.trackFill, lineStyle]} />
      </View>
      <View style={{ marginTop: 22, gap: 12 }}>
        {rows.map(([l, v], i) => (
          <CalcRow key={l} label={l} value={v} delay={step * (i + 1)} />
        ))}
      </View>
    </View>
  );
}

export const CALCULATING_MS = CALC_MS + 450;

/* ---------------- Bottiglie da 1 litro che si riempiono ---------------- */

function Bottle({ fill, delay, height = 118 }: { fill: number; delay: number; height?: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withTiming(fill, { duration: 900, easing: ease.soft }));
  }, [fill, delay, p]);
  const bodyH = height - 22;
  const water = useAnimatedStyle(() => ({ height: p.value * (bodyH - 6) }));
  return (
    <View style={{ alignItems: 'center', width: 52 }}>
      <View style={styles.cap} />
      <View style={styles.neck} />
      <View style={[styles.body, { height: bodyH }]}>
        <Animated.View style={[styles.water, water]}>
          <LinearGradient colors={[C.waterTop, C.waterMid, C.waterDeep]} style={StyleSheet.absoluteFill} />
        </Animated.View>
        <View style={styles.shine} />
        <View style={[styles.tick, { top: bodyH * 0.5 }]} />
      </View>
    </View>
  );
}

/** Rappresenta l'obiettivo in bottiglie da 1 litro: piene, l'ultima in proporzione. */
export function Bottles({ goal }: { goal: number }) {
  const full = Math.floor(goal / 1000);
  const rest = (goal % 1000) / 1000;
  const fills = [...Array.from({ length: full }, () => 1), ...(rest > 0.04 ? [rest] : [])];
  return (
    <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
      {fills.map((f, i) => (
        <Bottle key={i} fill={f} delay={250 + i * 380} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  mark: { fontFamily: F.heavy, color: C.ink, includeFontPadding: false },
  check: { width: 22, height: 22, borderRadius: 11, backgroundColor: C.dot, alignItems: 'center', justifyContent: 'center' },
  calcRow: { flexDirection: 'row', alignItems: 'center', paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: 'rgba(11,18,22,0.12)' },
  track: { height: 3, borderRadius: 2, backgroundColor: 'rgba(11,18,22,0.08)', overflow: 'hidden', marginTop: 10 },
  trackFill: { height: 3, borderRadius: 2, backgroundColor: C.ink },
  cap: { width: 20, height: 8, borderRadius: 3, backgroundColor: C.ink },
  neck: { width: 16, height: 14, borderLeftWidth: 1.5, borderRightWidth: 1.5, borderColor: 'rgba(11,18,22,0.25)', backgroundColor: 'rgba(255,255,255,0.6)' },
  body: {
    width: 52,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(11,18,22,0.25)',
    backgroundColor: 'rgba(255,255,255,0.65)',
    overflow: 'hidden',
    justifyContent: 'flex-end',
    padding: 3,
  },
  water: { width: '100%', borderRadius: 12, overflow: 'hidden' },
  shine: { position: 'absolute', left: 7, top: 10, bottom: 10, width: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.55)' },
  tick: { position: 'absolute', right: 0, width: 8, height: 1.5, backgroundColor: 'rgba(11,18,22,0.25)' },
});

export { Text };
