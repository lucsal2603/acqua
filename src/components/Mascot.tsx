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
import Svg, { ClipPath, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { ease } from '@/lib/motion';
import { C, F } from '@/lib/theme';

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

const smooth = Easing.bezier(0.45, 0, 0.25, 1); // morbida in entrata e in uscita

type Props = {
  /** 0..1 (oltre 1 resta piena) */
  progress: number;
  size?: number;
  showPercent?: boolean;
  /** incrementalo per far saltellare la mascotte (es. quando si aggiunge da bere) */
  bump?: number;
  /** di notte dorme */
  night?: boolean;
  /** dopo quanti ms senza interazioni si addormenta (0 = mai) */
  idleSleepMs?: number;
  interactive?: boolean;
  intro?: boolean;
  id?: string;
};

/**
 * Sipp, la mascotte. Tutto è animato sul thread grafico (Reanimated):
 * respira, galleggia, sbatte le palpebre, si guarda intorno, sorride,
 * si addormenta e si sveglia al tocco. Nessun cambio è mai a scatti.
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

  // ---- valori animati ----
  const level = useSharedValue(intro ? 0 : target);
  const phase = useSharedValue(0); // onda
  const breathe = useSharedValue(0); // respiro 0..1
  const float = useSharedValue(0); // galleggiamento 0..1
  const blink = useSharedValue(0); // 1 = occhi chiusi
  const sleep = useSharedValue(night ? 1 : 0);
  const joy = useSharedValue(full ? 1 : 0); // occhi felici + bocca aperta
  const surprise = useSharedValue(0); // occhi spalancati al risveglio
  const gx = useSharedValue(0); // sguardo -1..1
  const gy = useSharedValue(0);
  const ty = useSharedValue(0); // salto
  const sx = useSharedValue(1); // schiaccia e allunga
  const sy = useSharedValue(1);
  const rot = useSharedValue(0); // dondolio
  const zt = useSharedValue(0); // "z" del sonno

  const asleep = useRef(night);
  const fullRef = useRef(full);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // livello dell'acqua: molla morbida con un leggero assestamento
  useEffect(() => {
    level.value = withDelay(intro && level.value === 0 ? 250 : 0, withSpring(target, { duration: 1500, dampingRatio: 0.6 }));
  }, [target]); // eslint-disable-line react-hooks/exhaustive-deps

  // loop continui
  useEffect(() => {
    phase.value = withRepeat(withTiming(TAU, { duration: 3200, easing: Easing.linear }), -1, false);
    breathe.value = withRepeat(withTiming(1, { duration: 2400, easing: smooth }), -1, true);
    float.value = withRepeat(withTiming(1, { duration: 2900, easing: smooth }), -1, true);
    zt.value = withRepeat(withTiming(1, { duration: 2600, easing: Easing.linear }), -1, false);
  }, [phase, breathe, float, zt]);

  // espressione di base: felice a obiettivo raggiunto
  useEffect(() => {
    fullRef.current = full;
    joy.value = withTiming(full ? 1 : 0, { duration: 600, easing: smooth });
  }, [full, joy]);

  // sonno: di notte o dopo un po' senza interazioni
  const fallAsleep = () => {
    if (asleep.current) return;
    asleep.current = true;
    gx.value = withTiming(0, { duration: 1200, easing: smooth });
    gy.value = withTiming(0.4, { duration: 1200, easing: smooth });
    sleep.value = withTiming(1, { duration: 1800, easing: smooth });
  };
  const scheduleSleep = () => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
    if (idleSleepMs > 0) idleTimer.current = setTimeout(fallAsleep, idleSleepMs);
  };
  const wake = () => {
    if (!asleep.current) return false;
    asleep.current = false;
    sleep.value = withTiming(0, { duration: 420, easing: ease.out });
    gy.value = withTiming(0, { duration: 420, easing: ease.out });
    surprise.value = withSequence(withTiming(1, { duration: 160, easing: ease.out }), withDelay(500, withTiming(0, { duration: 500, easing: smooth })));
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

  // palpebre: intervalli irregolari, ogni tanto doppio battito
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const close = withTiming(1, { duration: 90, easing: Easing.in(Easing.quad) });
    const open = withTiming(0, { duration: 160, easing: Easing.out(Easing.quad) });
    const loop = () => {
      timer = setTimeout(() => {
        if (!asleep.current) {
          blink.value = Math.random() < 0.22 ? withSequence(close, open, withDelay(90, close), open) : withSequence(close, open);
        }
        loop();
      }, 2300 + Math.random() * 3200);
    };
    loop();
    return () => clearTimeout(timer);
  }, [blink]);

  // sguardo: si guarda intorno con movimenti morbidi
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const loop = () => {
      timer = setTimeout(() => {
        if (!asleep.current) {
          const center = Math.random() < 0.3;
          const x = center ? 0 : (Math.random() * 2 - 1) * 0.9;
          const y = center ? 0 : (Math.random() * 2 - 1) * 0.5;
          const d = 520 + Math.random() * 380;
          gx.value = withTiming(x, { duration: d, easing: smooth });
          gy.value = withTiming(y, { duration: d, easing: smooth });
        }
        loop();
      }, 1700 + Math.random() * 2600);
    };
    loop();
    return () => clearTimeout(timer);
  }, [gx, gy]);

  // saltello quando si aggiunge da bere
  const hop = () => {
    ty.set(
      withSequence(
        withTiming(3, { duration: 110, easing: ease.out }),
        withTiming(-20, { duration: 240, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 230, easing: Easing.in(Easing.quad) }),
        withSpring(0, { duration: 400, dampingRatio: 0.5 })
      )
    );
    sy.set(
      withSequence(
        withTiming(0.9, { duration: 110, easing: ease.out }),
        withTiming(1.07, { duration: 200, easing: ease.out }),
        withTiming(1, { duration: 270, easing: smooth }),
        withTiming(0.92, { duration: 80, easing: ease.out }),
        withSpring(1, { duration: 500, dampingRatio: 0.4 })
      )
    );
    sx.set(
      withSequence(
        withTiming(1.08, { duration: 110, easing: ease.out }),
        withTiming(0.95, { duration: 200, easing: ease.out }),
        withTiming(1, { duration: 270, easing: smooth }),
        withTiming(1.07, { duration: 80, easing: ease.out }),
        withSpring(1, { duration: 500, dampingRatio: 0.4 })
      )
    );
  };
  const laugh = (ms: number) => {
    joy.set(withSequence(withTiming(1, { duration: 220, easing: ease.out }), withDelay(ms, withTiming(fullRef.current ? 1 : 0, { duration: 500, easing: smooth }))));
  };

  const lastBump = useRef(bump);
  useEffect(() => {
    if (bump === lastBump.current) return;
    lastBump.current = bump;
    wake();
    scheduleSleep();
    hop();
    laugh(900);
  }, [bump]); // eslint-disable-line react-hooks/exhaustive-deps

  // tocco: si sveglia, oppure ride e si dondola
  const onTap = () => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const wasAsleep = wake();
    scheduleSleep();
    if (wasAsleep) {
      hop();
      return;
    }
    laugh(1000);
    rot.set(
      withSequence(
        withTiming(-9, { duration: 110, easing: ease.out }),
        withTiming(8, { duration: 170, easing: smooth }),
        withTiming(-5, { duration: 150, easing: smooth }),
        withTiming(3, { duration: 130, easing: smooth }),
        withSpring(0, { duration: 500, dampingRatio: 0.5 })
      )
    );
    sy.set(withSequence(withTiming(0.94, { duration: 100, easing: ease.out }), withSpring(1, { duration: 600, dampingRatio: 0.35 })));
    sx.set(withSequence(withTiming(1.05, { duration: 100, easing: ease.out }), withSpring(1, { duration: 600, dampingRatio: 0.35 })));
  };

  // ---- stili e proprietà animate ----
  const body = useAnimatedStyle(() => {
    const deep = 1 + sleep.value; // dormendo respira più a fondo
    return {
      transform: [
        { translateY: ty.value + (float.value - 0.5) * 6 },
        { rotate: `${rot.value}deg` },
        { scaleX: sx.value * (1 - breathe.value * 0.008 * deep) },
        { scaleY: sy.value * (1 + breathe.value * 0.016 * deep) },
      ],
    };
  });

  const waterFront = useAnimatedProps(() => {
    const y = BOTTOM - (BOTTOM - TOP) * Math.min(Math.max(level.value, 0), 1.05);
    let d = `M0 ${y}`;
    for (let x = 0; x <= 200; x += 10) d += ` L${x} ${y + Math.sin(x / 26 + phase.value) * 3.2}`;
    return { d: level.value > 0.004 ? `${d} L200 240 L0 240 Z` : 'M0 0' };
  });
  const waterBack = useAnimatedProps(() => {
    const y = BOTTOM - (BOTTOM - TOP) * Math.min(Math.max(level.value, 0), 1.05) - 4;
    let d = `M0 ${y}`;
    for (let x = 0; x <= 200; x += 10) d += ` L${x} ${y + Math.sin(x / 30 - phase.value + 1.5) * 3.2}`;
    return { d: level.value > 0.004 ? `${d} L200 240 L0 240 Z` : 'M0 0' };
  });

  // occhi aperti: si chiudono con il battito e il sonno, spariscono quando è felice
  const openness = () => {
    'worklet';
    return (1 - blink.value) * (1 - sleep.value);
  };
  const eyeL = useAnimatedProps(() => ({
    cx: 77 + gx.value * 4.5,
    cy: EYE_Y + gy.value * 3,
    ry: 0.9 + (8.4 + surprise.value * 2.6) * openness(),
    rx: 6.5 + surprise.value * 1,
    opacity: 1 - joy.value * (1 - sleep.value),
  }));
  const eyeR = useAnimatedProps(() => ({
    cx: 123 + gx.value * 4.5,
    cy: EYE_Y + gy.value * 3,
    ry: 0.9 + (8.4 + surprise.value * 2.6) * openness(),
    rx: 6.5 + surprise.value * 1,
    opacity: 1 - joy.value * (1 - sleep.value),
  }));
  const shineL = useAnimatedProps(() => ({
    cx: 79.5 + gx.value * 5.5,
    cy: EYE_Y - 3.5 + gy.value * 3,
    opacity: openness() * (1 - joy.value),
  }));
  const shineR = useAnimatedProps(() => ({
    cx: 125.5 + gx.value * 5.5,
    cy: EYE_Y - 3.5 + gy.value * 3,
    opacity: openness() * (1 - joy.value),
  }));
  // occhi felici ^ ^
  const happyEyes = useAnimatedProps(() => {
    const k = joy.value * (1 - sleep.value);
    const lift = 11 * k;
    const ox = gx.value * 3;
    return {
      d: `M${68 + ox} ${EYE_Y + 2} q9 ${-lift} 18 0 M${114 + ox} ${EYE_Y + 2} q9 ${-lift} 18 0`,
      opacity: k,
    };
  });
  // occhi chiusi nel sonno ‿ ‿
  const sleepyEyes = useAnimatedProps(() => ({
    d: `M69 ${EYE_Y + 1} q8 ${5 * sleep.value} 16 0 M115 ${EYE_Y + 1} q8 ${5 * sleep.value} 16 0`,
    opacity: sleep.value,
  }));
  // bocca: si trasforma tra sorriso, risata e "o" del sonno
  const mouth = useAnimatedProps(() => {
    const j = joy.value;
    const s = sleep.value;
    const mix = (a: number, b: number, t: number) => a + (b - a) * t;
    const w = mix(mix(11, 13.5, j), 4.2 + breathe.value * 0.8, s);
    const up = mix(mix(12, 2, j), -4.2 - breathe.value * 0.8, s);
    const down = mix(mix(12, 20, j), 4.2 + breathe.value * 0.8, s);
    const cx = 100 + gx.value * 2.5;
    const y = MOUTH_Y + gy.value * 2;
    return {
      d: `M${cx - w} ${y} Q${cx} ${y + up} ${cx + w} ${y} Q${cx} ${y + down} ${cx - w} ${y} Z`,
    };
  });
  const cheekL = useAnimatedProps(() => ({ cx: 62 + gx.value * 2.5, opacity: 0.55 + joy.value * 0.25 }));
  const cheekR = useAnimatedProps(() => ({ cx: 138 + gx.value * 2.5, opacity: 0.55 + joy.value * 0.25 }));

  const pctThreshold = (BOTTOM - (PCT_Y + 4)) / (BOTTOM - TOP);
  const pctStyle = useAnimatedStyle(() => ({
    color: interpolateColor(level.value, [pctThreshold - 0.03, pctThreshold + 0.03], [C.ink, C.white]),
  }));

  const h = size * 1.2;
  const content = (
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
        <APath animatedProps={happyEyes} stroke={C.ink} strokeWidth={5} strokeLinecap="round" fill="none" />
        <APath animatedProps={sleepyEyes} stroke={C.ink} strokeWidth={4.5} strokeLinecap="round" fill="none" />
        <APath animatedProps={mouth} fill={C.ink} stroke={C.ink} strokeWidth={4.5} strokeLinejoin="round" strokeLinecap="round" />
      </Svg>
      {showPercent ? (
        <View pointerEvents="none" style={[styles.pctWrap, { top: (PCT_Y / 240) * h - size * 0.09, height: size * 0.18 }]}>
          <Animated.Text style={[styles.pct, { fontSize: size * 0.15 }, pctStyle]}>{Math.round(progress * 100)}%</Animated.Text>
        </View>
      ) : null}
      <Zzz size={size} sleep={sleep} t={zt} />
    </Animated.View>
  );

  if (!interactive) return content;
  return (
    <Pressable onPress={onTap} accessibilityLabel="Sipp, la mascotte" accessibilityRole="button" hitSlop={10}>
      {content}
    </Pressable>
  );
}

/** Le "z" che salgono mentre dorme. */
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
    const fade = k < 0.2 ? k / 0.2 : k > 0.75 ? (1 - k) / 0.25 : 1;
    return {
      opacity: sleep.value * fade,
      transform: [
        { translateX: Math.sin(k * Math.PI * 2) * size * 0.03 + k * size * 0.08 },
        { translateY: -k * size * 0.32 },
        { scale: 0.6 + k * 0.6 },
      ],
    };
  });
  return <Animated.Text style={[styles.z, { fontSize: size * 0.11 }, style]}>z</Animated.Text>;
}

const styles = StyleSheet.create({
  pctWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
  pct: { fontFamily: F.heavy, letterSpacing: -0.5 },
  z: { position: 'absolute', fontFamily: F.heavy, color: C.dot },
});
