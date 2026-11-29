import * as Haptics from 'expo-haptics';
import { useEffect, useRef } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolateColor,
  SharedValue,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { LinearGradient as ExpoGradient } from 'expo-linear-gradient';
import { C, F } from '@/lib/theme';
import { useCountUp } from './useCountUp';

const APath = Animated.createAnimatedComponent(Path);
const AEllipse = Animated.createAnimatedComponent(Ellipse);

/** Forma della goccia (viewBox 200 × 240). */
const DROP = 'M100 10 C88 36 28 96 28 150 C28 192 60 228 100 228 C140 228 172 192 172 150 C172 96 112 36 100 10 Z';
const TOP = 22;
const BOTTOM = 228;
const EYE_Y = 140;
const MOUTH_Y = 157;
const PCT_Y = 196;
const TAU = Math.PI * 2;

const smooth = Easing.bezier(0.45, 0, 0.25, 1);

/* Durate delle "coreografie": ognuna è una sola curva continua guidata da 0 → 1. */
const POWER_MS = 1900;
const HOP_MS = 900;
const WIGGLE_MS = 1000;

/* ---------- funzioni di forma (worklet): niente giunture, niente scatti ---------- */
function clamp01(x: number) {
  'worklet';
  return Math.min(Math.max(x, 0), 1);
}
function smoothstep(a: number, b: number, x: number) {
  'worklet';
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}
/** campana morbida: 0 fuori da [a, b], 1 al centro */
function bell(a: number, b: number, x: number) {
  'worklet';
  if (x <= a || x >= b) return 0;
  return Math.sin(((x - a) / (b - a)) * Math.PI);
}
/** oscillazione smorzata che parte da 0 e si spegne */
function damped(x: number, cycles: number, decay: number) {
  'worklet';
  if (x <= 0 || x >= 1) return 0;
  return Math.exp(-decay * x) * Math.sin(x * cycles * TAU) * (1 - x);
}

/** Salto (p 0 → 1): accovacciata, volo, atterraggio con assestamento. */
function hopShape(p: number) {
  'worklet';
  const crouch = bell(0, 0.18, p);
  const q = clamp01((p - 0.18) / 0.46);
  const air = p > 0.18 && p < 0.64 ? Math.sin(q * Math.PI) : 0;
  const speed = p > 0.18 && p < 0.64 ? Math.abs(Math.cos(q * Math.PI)) * Math.sin(q * Math.PI * 1) : 0;
  const land = damped(clamp01((p - 0.64) / 0.36), 1.5, 3);
  return {
    ty: 3 * crouch - 22 * air,
    sy: 1 - 0.08 * crouch + 0.07 * speed - 0.07 * land,
    sx: 1 + 0.06 * crouch - 0.04 * speed + 0.05 * land,
  };
}

/** Carica (p 0 → 1): accovacciata, carica con tremolio, rilascio e salto. */
function powerShape(p: number) {
  'worklet';
  const crouch = smoothstep(0, 0.12, p) * (1 - smoothstep(0.66, 0.74, p));
  const charge = smoothstep(0.1, 0.62, p) * (1 - smoothstep(0.7, 0.8, p));
  const tremble = Math.sin(p * 170) * 1.5 * charge;
  const q = clamp01((p - 0.72) / 0.16);
  const air = p > 0.72 && p < 0.88 ? Math.sin(q * Math.PI) : 0;
  const land = damped(clamp01((p - 0.88) / 0.12), 1, 3);
  return {
    tx: tremble,
    ty: 5 * crouch - 26 * air,
    sy: 1 - 0.07 * crouch + 0.06 * air - 0.06 * land,
    sx: 1 + 0.05 * crouch - 0.03 * air + 0.05 * land,
    charge, // intensità dell'alone e della concentrazione
    release: bell(0.7, 0.98, p), // onda d'urto
  };
}

type Props = {
  progress: number;
  size?: number;
  showPercent?: boolean;
  /** incrementalo quando si beve: parte la carica */
  bump?: number;
  night?: boolean;
  idleSleepMs?: number;
  interactive?: boolean;
  intro?: boolean;
  id?: string;
};

/**
 * Sipp, la mascotte. Animata sul thread grafico con Reanimated.
 * Ogni coreografia (carica, salto, dondolio) è un'unica curva 0 → 1:
 * il movimento è continuo, senza cambi bruschi di velocità.
 */
export function Mascot({
  progress,
  size = 180,
  showPercent = true,
  bump = 0,
  night = false,
  idleSleepMs = 25000,
  interactive = true,
  intro = true,
  id = 'm',
}: Props) {
  const full = progress >= 1;
  const target = Math.min(Math.max(progress, 0), 1);

  const level = useSharedValue(intro ? 0 : target);
  const phase = useSharedValue(0);
  const breathe = useSharedValue(0);
  const float = useSharedValue(0);
  const flick = useSharedValue(0); // tempo continuo per fiammelle e luccichii
  const blink = useSharedValue(0);
  const sleep = useSharedValue(night ? 1 : 0);
  const joy = useSharedValue(full ? 1 : 0);
  const surprise = useSharedValue(0);
  const gx = useSharedValue(0);
  const gy = useSharedValue(0);
  const zt = useSharedValue(0);
  const pu = useSharedValue(1); // carica 0 → 1 (1 = ferma)
  const hop = useSharedValue(1); // salto 0 → 1
  const wig = useSharedValue(1); // dondolio 0 → 1

  const asleep = useRef(night);
  const fullRef = useRef(full);
  const charging = useRef(false);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ---- quando si beve: carica (va dichiarato prima dell'effetto sul livello) ----
  const lastBump = useRef(bump);
  useEffect(() => {
    if (bump === lastBump.current) return;
    lastBump.current = bump;
    charging.current = true;
    if (asleep.current) {
      asleep.current = false;
      sleep.value = withTiming(0, { duration: 300 });
    }
    scheduleSleep();
    pu.value = withSequence(withTiming(0, { duration: 0 }), withTiming(1, { duration: POWER_MS, easing: Easing.linear }));
    joy.value = withSequence(
      withTiming(fullRef.current ? 1 : 0, { duration: 200 }),
      withDelay(POWER_MS * 0.66, withTiming(1, { duration: 260, easing: smooth })),
      withDelay(900, withTiming(fullRef.current ? 1 : 0, { duration: 600, easing: smooth }))
    );
    if (Platform.OS !== 'web') {
      [250, 550, 800, 1000, 1150].forEach((t, i) =>
        setTimeout(() => Haptics.impactAsync(i < 2 ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium), t)
      );
      setTimeout(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success), POWER_MS * 0.72);
    }
  }, [bump]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- livello dell'acqua ----
  useEffect(() => {
    if (charging.current) {
      // durante la carica l'acqua sale accelerando, poi si assesta al rilascio
      charging.current = false;
      level.value = withDelay(
        POWER_MS * 0.12,
        withSequence(
          withTiming(target + 0.012, { duration: POWER_MS * 0.62, easing: Easing.bezier(0.5, 0, 0.35, 1) }),
          withSpring(target, { duration: 900, dampingRatio: 0.55 })
        )
      );
    } else {
      level.value = withDelay(intro && level.value === 0 ? 250 : 0, withSpring(target, { duration: 1500, dampingRatio: 0.7 }));
    }
  }, [target]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- loop continui ----
  useEffect(() => {
    phase.value = withRepeat(withTiming(TAU, { duration: 3200, easing: Easing.linear }), -1, false);
    breathe.value = withRepeat(withTiming(1, { duration: 2600, easing: smooth }), -1, true);
    float.value = withRepeat(withTiming(1, { duration: 3200, easing: smooth }), -1, true);
    flick.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.linear }), -1, false);
    zt.value = withRepeat(withTiming(1, { duration: 2800, easing: Easing.linear }), -1, false);
  }, [phase, breathe, float, flick, zt]);

  useEffect(() => {
    fullRef.current = full;
    joy.value = withTiming(full ? 1 : 0, { duration: 700, easing: smooth });
  }, [full, joy]);

  // ---- sonno ----
  const fallAsleep = () => {
    if (asleep.current) return;
    asleep.current = true;
    gx.value = withTiming(0, { duration: 1400, easing: smooth });
    gy.value = withTiming(0.4, { duration: 1400, easing: smooth });
    sleep.value = withTiming(1, { duration: 2200, easing: smooth });
  };
  function scheduleSleep() {
    if (idleTimer.current) clearTimeout(idleTimer.current);
    if (idleSleepMs > 0) idleTimer.current = setTimeout(fallAsleep, idleSleepMs);
  }
  const wake = () => {
    if (!asleep.current) return false;
    asleep.current = false;
    sleep.value = withTiming(0, { duration: 520, easing: smooth });
    gy.value = withTiming(0, { duration: 520, easing: smooth });
    surprise.value = withSequence(withTiming(1, { duration: 220, easing: smooth }), withDelay(450, withTiming(0, { duration: 600, easing: smooth })));
    return true;
  };
  useEffect(() => {
    if (night) fallAsleep();
    else {
      wake();
      scheduleSleep();
    }
    return () => {
      if (idleTimer.current) clearTimeout(idleTimer.current);
    };
  }, [night]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- palpebre ----
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const close = withTiming(1, { duration: 110, easing: Easing.bezier(0.5, 0, 0.75, 0) });
    const open = withTiming(0, { duration: 180, easing: Easing.bezier(0.25, 1, 0.5, 1) });
    const loop = () => {
      timer = setTimeout(() => {
        if (!asleep.current) blink.value = Math.random() < 0.2 ? withSequence(close, open, withDelay(80, close), open) : withSequence(close, open);
        loop();
      }, 2500 + Math.random() * 3200);
    };
    loop();
    return () => clearTimeout(timer);
  }, [blink]);

  // ---- sguardo ----
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const loop = () => {
      timer = setTimeout(() => {
        if (!asleep.current) {
          const center = Math.random() < 0.35;
          const d = 700 + Math.random() * 500;
          gx.value = withTiming(center ? 0 : (Math.random() * 2 - 1) * 0.85, { duration: d, easing: smooth });
          gy.value = withTiming(center ? 0 : (Math.random() * 2 - 1) * 0.45, { duration: d, easing: smooth });
        }
        loop();
      }, 1900 + Math.random() * 2600);
    };
    loop();
    return () => clearTimeout(timer);
  }, [gx, gy]);

  // ---- tocco ----
  const onTap = () => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const wasAsleep = wake();
    scheduleSleep();
    if (wasAsleep) {
      hop.set(withSequence(withTiming(0, { duration: 0 }), withTiming(1, { duration: HOP_MS, easing: Easing.linear })));
      return;
    }
    wig.set(withSequence(withTiming(0, { duration: 0 }), withTiming(1, { duration: WIGGLE_MS, easing: Easing.linear })));
    joy.set(withSequence(withTiming(1, { duration: 260, easing: smooth }), withDelay(900, withTiming(fullRef.current ? 1 : 0, { duration: 600, easing: smooth }))));
  };

  // ---------------- stili animati ----------------
  const body = useAnimatedStyle(() => {
    const deep = 1 + sleep.value;
    const h = hopShape(hop.value);
    const pw = powerShape(pu.value);
    const w = damped(wig.value, 2.2, 2.5);
    return {
      transform: [
        { translateX: pw.tx },
        { translateY: h.ty + pw.ty + (float.value - 0.5) * 6 },
        { rotate: `${w * 11}deg` },
        { scaleX: h.sx * pw.sx * (1 - Math.abs(w) * 0.03) * (1 - breathe.value * 0.008 * deep) },
        { scaleY: h.sy * pw.sy * (1 + Math.abs(w) * 0.02) * (1 + breathe.value * 0.016 * deep) },
      ],
    };
  });

  // alone d'acqua che pulsa durante la carica
  const aura = useAnimatedStyle(() => {
    const pw = powerShape(pu.value);
    const pulse = 0.82 + 0.18 * Math.sin(flick.value * TAU * 3);
    return {
      opacity: pw.charge * pulse,
      transform: [{ scale: 0.95 + pw.charge * 0.18 + 0.03 * Math.sin(flick.value * TAU * 2) }],
    };
  });
  // onda d'urto al rilascio
  const shock = useAnimatedStyle(() => {
    const p = pu.value;
    const k = clamp01((p - 0.7) / 0.3);
    return {
      opacity: p > 0.7 && p < 1 ? (1 - k) * 0.7 : 0,
      transform: [{ scale: 0.7 + k * 1.3 }],
    };
  });

  const waterFront = useAnimatedProps(() => {
    const y = BOTTOM - (BOTTOM - TOP) * Math.min(Math.max(level.value, 0), 1.05);
    const charge = powerShape(pu.value).charge;
    const amp = 3.2 + charge * 3.5; // durante la carica l'acqua si agita
    let d = `M0 ${y}`;
    for (let x = 0; x <= 200; x += 10) d += ` L${x} ${y + Math.sin(x / 26 + phase.value * (1 + charge)) * amp}`;
    return { d: level.value > 0.004 ? `${d} L200 240 L0 240 Z` : 'M0 0' };
  });
  const waterBack = useAnimatedProps(() => {
    const y = BOTTOM - (BOTTOM - TOP) * Math.min(Math.max(level.value, 0), 1.05) - 4;
    const charge = powerShape(pu.value).charge;
    const amp = 3.2 + charge * 3;
    let d = `M0 ${y}`;
    for (let x = 0; x <= 200; x += 10) d += ` L${x} ${y + Math.sin(x / 30 - phase.value * (1 + charge) + 1.5) * amp}`;
    return { d: level.value > 0.004 ? `${d} L200 240 L0 240 Z` : 'M0 0' };
  });

  const eyeProps = (cx0: number) =>
    // eslint-disable-next-line react-hooks/rules-of-hooks
    useAnimatedProps(() => {
      const charge = powerShape(pu.value).charge;
      const open = (1 - blink.value) * (1 - sleep.value) * (1 - charge * 0.4);
      return {
        cx: cx0 + gx.value * 4.5 * (1 - charge),
        cy: EYE_Y + gy.value * 3 * (1 - charge) + charge * 1.5,
        ry: 0.9 + (8.4 + surprise.value * 2.6) * open,
        rx: 6.5 + surprise.value,
        opacity: 1 - joy.value * (1 - sleep.value),
      };
    });
  const eyeL = eyeProps(77);
  const eyeR = eyeProps(123);
  const shineProps = (cx0: number) =>
    // eslint-disable-next-line react-hooks/rules-of-hooks
    useAnimatedProps(() => {
      const charge = powerShape(pu.value).charge;
      return {
        cx: cx0 + gx.value * 5.5 * (1 - charge),
        cy: EYE_Y - 3.5 + gy.value * 3 * (1 - charge),
        opacity: (1 - blink.value) * (1 - sleep.value) * (1 - joy.value) * (1 - charge),
      };
    });
  const shineL = shineProps(79.5);
  const shineR = shineProps(125.5);

  const happyEyes = useAnimatedProps(() => {
    const k = joy.value * (1 - sleep.value);
    const ox = gx.value * 3;
    return { d: `M${68 + ox} ${EYE_Y + 2} q9 ${-11 * k} 18 0 M${114 + ox} ${EYE_Y + 2} q9 ${-11 * k} 18 0`, opacity: k };
  });
  const sleepyEyes = useAnimatedProps(() => ({
    d: `M69 ${EYE_Y + 1} q8 ${5 * sleep.value} 16 0 M115 ${EYE_Y + 1} q8 ${5 * sleep.value} 16 0`,
    opacity: sleep.value,
  }));
  // sopracciglia decise durante la carica
  const brows = useAnimatedProps(() => {
    const c = powerShape(pu.value).charge * (1 - joy.value);
    const t = 5 * c; // inclinazione
    return {
      d: `M64 ${EYE_Y - 16 - t} L88 ${EYE_Y - 13 + t * 0.6} M136 ${EYE_Y - 16 - t} L112 ${EYE_Y - 13 + t * 0.6}`,
      opacity: c,
    };
  });
  // bocca: sorriso, risata, "o" del sonno, bocca decisa nella carica
  const mouth = useAnimatedProps(() => {
    const j = joy.value;
    const s = sleep.value;
    const c = powerShape(pu.value).charge * (1 - j);
    const mix = (a: number, b: number, t: number) => a + (b - a) * t;
    let w = mix(11, 13.5, j);
    let up = mix(12, 2, j);
    let down = mix(12, 20, j);
    w = mix(w, 9, c);
    up = mix(up, 1, c);
    down = mix(down, 7, c);
    w = mix(w, 4.5, s);
    up = mix(up, -4.5, s);
    down = mix(down, 4.5, s);
    const cx = 100 + gx.value * 2.5 * (1 - c);
    const y = MOUTH_Y + gy.value * 2 * (1 - c);
    return { d: `M${cx - w} ${y} Q${cx} ${y + up} ${cx + w} ${y} Q${cx} ${y + down} ${cx - w} ${y} Z` };
  });
  const cheekL = useAnimatedProps(() => ({ cx: 62 + gx.value * 2.5, opacity: 0.55 + joy.value * 0.25 + powerShape(pu.value).charge * 0.3 }));
  const cheekR = useAnimatedProps(() => ({ cx: 138 + gx.value * 2.5, opacity: 0.55 + joy.value * 0.25 + powerShape(pu.value).charge * 0.3 }));

  const pctThreshold = (BOTTOM - (PCT_Y + 4)) / (BOTTOM - TOP);
  const pctStyle = useAnimatedStyle(() => ({
    color: interpolateColor(level.value, [pctThreshold - 0.03, pctThreshold + 0.03], [C.ink, C.white]),
  }));

  const h = size * 1.2;
  const content = (
    <View style={{ width: size, height: h }}>
      {/* alone e onda d'urto dietro la goccia */}
      <Animated.View pointerEvents="none" style={[styles.layer, aura]}>
        <Svg width={size} height={h} viewBox="-20 -20 240 280">
          <Defs>
            <RadialGradient id={`${id}-aura`} cx="50%" cy="58%" r="52%">
              <Stop offset="0.55" stopColor={C.aqua} stopOpacity={0.7} />
              <Stop offset="1" stopColor={C.aqua} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Path d={DROP} fill={`url(#${id}-aura)`} transform="translate(100 125) scale(1.32) translate(-100 -125)" />
        </Svg>
      </Animated.View>
      <Animated.View pointerEvents="none" style={[styles.layer, shock]}>
        <Svg width={size} height={h} viewBox="0 0 200 240">
          <Circle cx={100} cy={150} r={80} stroke={C.aqua} strokeWidth={4} fill="none" />
        </Svg>
      </Animated.View>
      <Flames size={size} pu={pu} flick={flick} />

      <Animated.View style={[{ width: size, height: h, transformOrigin: 'bottom' }, body]}>
        <Svg width={size} height={h} viewBox="0 0 200 240">
          <Defs>
            <ClipPath id={`${id}-clip`}>
              <Path d={DROP} />
            </ClipPath>
            <LinearGradient id={`${id}-water`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={C.waterTop} />
              <Stop offset="0.55" stopColor={C.waterMid} />
              <Stop offset="1" stopColor={C.waterDeep} />
            </LinearGradient>
            <RadialGradient id={`${id}-glass`} cx="40%" cy="35%" r="75%">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.95} />
              <Stop offset="1" stopColor="#D9ECFF" stopOpacity={0.9} />
            </RadialGradient>
          </Defs>
          <Path d={DROP} fill={`url(#${id}-glass)`} />
          <G clipPath={`url(#${id}-clip)`}>
            <APath animatedProps={waterBack} fill={C.aqua} opacity={0.55} />
            <APath animatedProps={waterFront} fill={`url(#${id}-water)`} />
          </G>
          <Path d="M66 70 C56 86 48 102 45 118" stroke="rgba(255,255,255,0.9)" strokeWidth={7} strokeLinecap="round" fill="none" />
          <Path d={DROP} fill="none" stroke="rgba(10,149,255,0.28)" strokeWidth={2.5} />

          <AEllipse animatedProps={cheekL} cy={161} rx={11} ry={7} fill="#FF8FA3" />
          <AEllipse animatedProps={cheekR} cy={161} rx={11} ry={7} fill="#FF8FA3" />
          <AEllipse animatedProps={eyeL} fill={C.ink} />
          <AEllipse animatedProps={eyeR} fill={C.ink} />
          <AEllipse animatedProps={shineL} rx={2.2} ry={2.6} fill="#FFFFFF" />
          <AEllipse animatedProps={shineR} rx={2.2} ry={2.6} fill="#FFFFFF" />
          <APath animatedProps={brows} stroke={C.ink} strokeWidth={5} strokeLinecap="round" fill="none" />
          <APath animatedProps={happyEyes} stroke={C.ink} strokeWidth={5} strokeLinecap="round" fill="none" />
          <APath animatedProps={sleepyEyes} stroke={C.ink} strokeWidth={4.5} strokeLinecap="round" fill="none" />
          <APath animatedProps={mouth} fill={C.ink} stroke={C.ink} strokeWidth={4.5} strokeLinejoin="round" strokeLinecap="round" />
        </Svg>
        {showPercent ? (
          <View pointerEvents="none" style={[styles.pctWrap, { top: (PCT_Y / 240) * h - size * 0.09, height: size * 0.18 }]}>
            <Percent value={progress} style={[styles.pct, { fontSize: size * 0.15 }, pctStyle]} />
          </View>
        ) : null}
        <Zzz size={size} sleep={sleep} t={zt} />
      </Animated.View>
    </View>
  );

  if (!interactive) return content;
  return (
    <Pressable onPress={onTap} accessibilityLabel="Sipp, la mascotte" accessibilityRole="button" hitSlop={10}>
      {content}
    </Pressable>
  );
}

/** Percentuale che conta in avanti insieme all'acqua (solo questo pezzo si aggiorna). */
function Percent({ value, style }: { value: number; style: object }) {
  const v = useCountUp(value * 100, POWER_MS * 0.62, { startFrom: 0, firstDuration: 1500, firstDelay: 250 });
  return <Animated.Text style={style}>{Math.round(v)}%</Animated.Text>;
}

/* ---------- fiammelle d'energia che salgono durante la carica ---------- */

const FLAMES = [
  { x: 0.16, y: 0.72, h: 34, o: 0.0 },
  { x: 0.84, y: 0.7, h: 30, o: 0.35 },
  { x: 0.08, y: 0.5, h: 24, o: 0.6 },
  { x: 0.92, y: 0.48, h: 26, o: 0.15 },
  { x: 0.3, y: 0.9, h: 28, o: 0.8 },
  { x: 0.7, y: 0.92, h: 30, o: 0.5 },
  { x: 0.24, y: 0.3, h: 18, o: 0.25 },
  { x: 0.76, y: 0.28, h: 20, o: 0.7 },
];

function Flames({ size, pu, flick }: { size: number; pu: SharedValue<number>; flick: SharedValue<number> }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {FLAMES.map((f, i) => (
        <Flame key={i} f={f} size={size} pu={pu} flick={flick} white={i % 3 === 0} />
      ))}
    </View>
  );
}

function Flame({ f, size, pu, flick, white }: { f: (typeof FLAMES)[number]; size: number; pu: SharedValue<number>; flick: SharedValue<number>; white: boolean }) {
  const h = size * 1.2;
  const style = useAnimatedStyle(() => {
    const charge = powerShape(pu.value).charge;
    const k = (flick.value * 1.6 + f.o) % 1; // ciclo di salita
    const fade = Math.sin(k * Math.PI);
    return {
      opacity: charge * fade,
      transform: [{ translateY: -k * size * 0.32 }, { scaleY: 0.6 + fade * 0.6 }, { scaleX: 1 - fade * 0.2 }],
    };
  });
  const w = white ? 5 : 8;
  return (
    <Animated.View
      style={[{ position: 'absolute', left: f.x * size - w / 2, top: f.y * h - f.h, width: w, height: f.h, borderRadius: w, overflow: 'hidden' }, style]}
    >
      {/* scia d'energia: piena alla base, sfuma verso l'alto */}
      <ExpoGradient
        colors={white ? ['rgba(255,255,255,0)', 'rgba(255,255,255,0.95)'] : ['rgba(127,208,255,0)', 'rgba(34,162,255,0.85)']}
        style={StyleSheet.absoluteFill}
      />
    </Animated.View>
  );
}

/* ---------- le "z" del sonno ---------- */

function Zzz({ size, sleep, t }: { size: number; sleep: SharedValue<number>; t: SharedValue<number> }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { left: size * 0.68, top: size * 0.05 }]}>
      {[0, 1, 2].map((i) => (
        <ZLetter key={i} i={i} size={size} sleep={sleep} t={t} />
      ))}
    </View>
  );
}

function ZLetter({ i, size, sleep, t }: { i: number; size: number; sleep: SharedValue<number>; t: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const k = (t.value + i / 3) % 1;
    const fade = Math.sin(k * Math.PI);
    return {
      opacity: sleep.value * fade,
      transform: [
        { translateX: Math.sin(k * TAU) * size * 0.03 + k * size * 0.08 },
        { translateY: -k * size * 0.32 },
        { scale: 0.6 + k * 0.6 },
      ],
    };
  });
  return <Animated.Text style={[styles.z, { fontSize: size * 0.11 }, style]}>z</Animated.Text>;
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 },
  pctWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
  pct: { fontFamily: F.heavy, letterSpacing: -0.5 },
  z: { position: 'absolute', fontFamily: F.heavy, color: C.dot },
});
