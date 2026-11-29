import { useEffect, useState } from 'react';
import Svg, { ClipPath, Defs, G, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import { bezier } from '@/lib/bezier';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  interpolateColor,
  SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { dur, ease } from '@/lib/motion';
import { C, F } from '@/lib/theme';

/* ---------------- Marchio: lettere che salgono, il punto cade come una goccia ---------------- */

function Letter({ ch, i, size }: { ch: string; i: number; size: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(120 + i * 70, withTiming(1, { duration: dur.reveal, easing: ease.out }));
  }, [i, p]);
  const a = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ translateY: (1 - p.value) * size * 0.35 }] }));
  return <Animated.Text style={[styles.mark, { fontSize: size, lineHeight: size * 1.05, letterSpacing: -size * 0.04 }, a]}>{ch}</Animated.Text>;
}

const DROP_DELAY = 560; // quando inizia a cadere
const FALL = 440; // durata della caduta (accelerata)
const IMPACT = DROP_DELAY + FALL;

/** Micro-goccia che schizza in alto e ricade con una traiettoria ad arco. */
function Splash({ size, vx, vy, delay, base }: { size: number; vx: number; vy: number; delay: number; base: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(IMPACT + delay, withTiming(1, { duration: 620, easing: Easing.linear }));
  }, [delay, t]);
  const a = useAnimatedStyle(() => {
    const k = t.value;
    return {
      opacity: k === 0 ? 0 : interpolate(k, [0, 0.08, 0.7, 1], [0, 1, 0.9, 0]),
      transform: [
        { translateX: vx * k },
        // parabola dalla base del punto: sale e ricade
        { translateY: base - vy * k + vy * 1.55 * k * k },
        { scale: interpolate(k, [0, 0.2, 1], [0.6, 1, 0.5]) },
      ],
    };
  });
  return <Animated.View style={[{ position: 'absolute', width: size, height: size, borderRadius: size, backgroundColor: C.dot }, a]} />;
}

export function Wordmark({ size = 104 }: { size?: number }) {
  const fall = useSharedValue(0); // 0 in alto, 1 a terra
  const squash = useSharedValue(0); // deformazione all'impatto
  const halo = useSharedValue(0);
  const dot = size * 0.19;

  useEffect(() => {
    fall.value = withDelay(DROP_DELAY, withTiming(1, { duration: FALL, easing: Easing.in(Easing.cubic) }));
    // schiacciamento rapido, poi rimbalzo elastico fino alla forma rotonda
    squash.value = withDelay(
      IMPACT,
      withSequence(withTiming(1, { duration: 70, easing: Easing.out(Easing.quad) }), withSpring(0, { duration: 650, dampingRatio: 0.32 }))
    );
    halo.value = withDelay(IMPACT, withTiming(1, { duration: 1100, easing: ease.out }));
  }, [fall, squash, halo]);

  const dotStyle = useAnimatedStyle(() => {
    const f = fall.value;
    const q = squash.value; // >0 schiacciato, <0 allungato (rimbalzo)
    const stretch = f < 1 ? interpolate(f, [0, 0.6, 1], [1, 1.18, 1.32]) : 1; // si allunga accelerando
    return {
      opacity: interpolate(f, [0, 0.12], [0, 1], 'clamp'),
      transform: [
        { translateY: (1 - f) * -size * 1.5 },
        { scaleY: (f < 1 ? stretch : 1) * (1 - q * 0.42) },
        { scaleX: (f < 1 ? 1 / Math.sqrt(stretch) : 1) * (1 + q * 0.38) },
      ],
    };
  });
  const haloStyle = useAnimatedStyle(() => ({
    opacity: interpolate(halo.value, [0, 0.05, 1], [0, 0.16, 0]),
    transform: [{ scale: 0.9 + halo.value * 1.5 }],
  }));

  const splashes = [
    { vx: -dot * 1.5, vy: dot * 2.6, size: dot * 0.24, delay: 0 },
    { vx: -dot * 0.6, vy: dot * 3.4, size: dot * 0.18, delay: 20 },
    { vx: dot * 0.7, vy: dot * 3.1, size: dot * 0.2, delay: 10 },
    { vx: dot * 1.6, vy: dot * 2.3, size: dot * 0.16, delay: 30 },
  ];

  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
      {'Sipp'.split('').map((ch, i) => (
        <Letter key={i} ch={ch} i={i} size={size} />
      ))}
      <View style={{ width: dot * 1.9, height: size * 1.05, alignItems: 'center' }}>
        <View style={{ position: 'absolute', bottom: size * 0.255, width: dot, height: dot, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View style={[{ position: 'absolute', width: dot, height: dot, borderRadius: dot, backgroundColor: C.dot }, haloStyle]} />
          {splashes.map((sp, i) => (
            <Splash key={i} {...sp} base={dot * 0.42} />
          ))}
          <Animated.View style={[{ width: dot, height: dot, borderRadius: dot / 2, backgroundColor: C.dot, transformOrigin: 'bottom' }, dotStyle]} />
        </View>
      </View>
    </View>
  );
}

/* ---------------- Calcolo: l'acqua riempie lo schermo, il punto respira ---------------- */

const CALC_MS = 2300;

/**
 * Nessuna percentuale o lista: mentre l'acqua sale fino a riempire lo schermo,
 * al centro resta solo il punto del marchio che respira e una riga discreta.
 * Testo e punto diventano bianchi quando l'acqua li raggiunge.
 */
export function Calculating({ surface, centerY }: { surface: SharedValue<number>; centerY: number }) {
  const breath = useSharedValue(0);
  const wet = useSharedValue(0);
  useEffect(() => {
    breath.value = withRepeat(withTiming(1, { duration: 900, easing: ease.inOut }), -1, true);
  }, [breath]);
  useAnimatedReaction(
    () => surface.value < centerY,
    (isWet, was) => {
      if (isWet !== was) wet.value = withTiming(isWet ? 1 : 0, { duration: 500, easing: ease.out });
    },
    [centerY]
  );
  const dotStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(wet.value, [0, 1], [C.dot, C.white]),
    transform: [{ scale: 1 + breath.value * 0.35 }],
  }));
  const ringStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(wet.value, [0, 1], ['rgba(10,149,255,0.35)', 'rgba(255,255,255,0.6)']),
    opacity: 1 - breath.value,
    transform: [{ scale: 1 + breath.value * 1.6 }],
  }));
  const textStyle = useAnimatedStyle(() => ({ color: interpolateColor(wet.value, [0, 1], [C.inkSoft, 'rgba(255,255,255,0.9)']) }));
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ width: 60, height: 60, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={[styles.ring, ringStyle]} />
        <Animated.View style={[styles.calcDot, dotStyle]} />
      </View>
      <Animated.Text style={[styles.calcText, textStyle]}>CALCOLO DEL TUO OBIETTIVO</Animated.Text>
    </View>
  );
}

export const CALCULATING_MS = CALC_MS + 300;

/* ---------------- Bottiglie da 1 litro che si riempiono ---------------- */

const BOTTLE = 'M23 7 H37 V19 C37 27 55 31 55 47 V133 Q55 145 43 145 H17 Q5 145 5 133 V47 C5 31 23 27 23 19 Z';
const SOFT = bezier(0.2, 1.12, 0.3, 1); // sale e si assesta appena oltre

/** Avanzamento animato in JS (funziona ovunque, anche dentro gli SVG). */
function useFill(target: number, delay: number, duration = 1100) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = Date.now() + delay;
    const tick = () => {
      const p = Math.min(Math.max((Date.now() - start) / duration, 0), 1);
      setV(target * SOFT(p));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, delay, duration]);
  return v;
}

function Bottle({ fill, delay, id, height = 132 }: { fill: number; delay: number; id: string; height?: number }) {
  const f = useFill(fill, delay);
  const top = 24; // dove l'acqua è "piena" (sotto il collo)
  const bottom = 145;
  const y = bottom - (bottom - top) * f;
  // superficie con una piccola onda
  let wave = `M0 ${y}`;
  for (let x = 0; x <= 60; x += 4) wave += ` L${x} ${(y + Math.sin((x / 60) * Math.PI * 2) * 1.6).toFixed(2)}`;
  wave += ' L60 150 L0 150 Z';
  const width = (height * 60) / 150;
  return (
    <Svg width={width} height={height} viewBox="0 0 60 150">
      <Defs>
        <ClipPath id={`${id}-clip`}>
          <Path d={BOTTLE} />
        </ClipPath>
        <SvgGradient id={`${id}-water`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={C.waterTop} />
          <Stop offset="0.5" stopColor={C.waterMid} />
          <Stop offset="1" stopColor={C.waterDeep} />
        </SvgGradient>
        <SvgGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.85} />
          <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0.45} />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0.7} />
        </SvgGradient>
      </Defs>
      {/* vetro */}
      <Path d={BOTTLE} fill={`url(#${id}-glass)`} />
      {/* acqua */}
      <G clipPath={`url(#${id}-clip)`}>
        {f > 0.001 ? <Path d={wave} fill={`url(#${id}-water)`} /> : null}
        {f > 0.001 ? <Path d={wave.split(' L60 150')[0]} stroke="rgba(255,255,255,0.8)" strokeWidth={1.2} fill="none" /> : null}
      </G>
      {/* riflesso e tacche */}
      <Path d="M11 54 V124" stroke="rgba(255,255,255,0.75)" strokeWidth={3} strokeLinecap="round" />
      {[0.25, 0.5, 0.75].map((q) => (
        <Path key={q} d={`M55 ${bottom - (bottom - top) * q} h-6`} stroke="rgba(11,18,22,0.22)" strokeWidth={1.2} strokeLinecap="round" />
      ))}
      {/* contorno */}
      <Path d={BOTTLE} fill="none" stroke="rgba(11,18,22,0.2)" strokeWidth={1.4} />
      <Path d="M21.5 7 H38.5" stroke="rgba(11,18,22,0.35)" strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

/** Rappresenta l'obiettivo in bottiglie da 1 litro: piene, l'ultima in proporzione. */
export function Bottles({ goal }: { goal: number }) {
  const full = Math.floor(goal / 1000);
  const rest = (goal % 1000) / 1000;
  const fills = [...Array.from({ length: full }, () => 1), ...(rest > 0.04 ? [rest] : [])];
  return (
    <View style={{ flexDirection: 'row', gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
      {fills.map((f, i) => (
        <Bottle key={i} id={`b${i}`} fill={f} delay={300 + i * 330} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  calcDot: { width: 16, height: 16, borderRadius: 8 },
  ring: { position: 'absolute', width: 16, height: 16, borderRadius: 8, borderWidth: 1.5 },
  calcText: { fontFamily: F.mono, fontSize: 11, letterSpacing: 1.4, marginTop: 14 },
  mark: { fontFamily: F.heavy, color: C.ink, includeFontPadding: false },
});

export { Text };
