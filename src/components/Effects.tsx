import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { ease } from '@/lib/motion';
import { C } from '@/lib/theme';
import { T } from './Typo';

/* ---------- Bolle che salgono nell'acqua ---------- */

type BubbleItem = { x: number; size: number; rise: number; delay: number; drift: number; duration: number };
export type BubbleBatch = { id: number; items: BubbleItem[] };

/** Crea un gruppo di bolle (chiamare da un gestore di evento). */
export function makeBubbleBatch(id: number, originX: number, depth: number): BubbleBatch {
  const d = Math.max(depth, 40);
  return {
    id,
    items: Array.from({ length: 12 }, (_, i) => ({
      x: originX + (Math.random() - 0.5) * 90,
      size: 4 + Math.random() * 9,
      rise: d * (0.55 + Math.random() * 0.45),
      delay: i * 35 + Math.random() * 60,
      drift: 3 + Math.random() * 6,
      duration: 1500 + Math.random() * 700,
    })),
  };
}

function Bubble({ x, size, rise, delay, drift, duration }: BubbleItem) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withTiming(1, { duration, easing: ease.out }));
  }, [delay, duration, p]);
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(p.value, [0, 0.1, 0.75, 1], [0, 0.9, 0.6, 0]),
    transform: [
      { translateY: -rise * p.value },
      { translateX: Math.sin(p.value * Math.PI * 2) * drift },
      { scale: 0.6 + p.value * 0.5 },
    ],
  }));
  return <Animated.View style={[styles.bubble, { left: x, width: size, height: size, borderRadius: size / 2 }, style]} />;
}

export function Bubbles({ batches, bottomY }: { batches: BubbleBatch[]; bottomY: number }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {batches.map((b) => (
        <View key={b.id} style={[StyleSheet.absoluteFill, { top: bottomY }]}>
          {b.items.map((it, i) => (
            <Bubble key={i} {...it} />
          ))}
        </View>
      ))}
    </View>
  );
}

/* ---------- Gocce che esplodono quando raggiungi l'obiettivo ---------- */

type SparkItem = { angle: number; dist: number; size: number; color: string };
export type BurstData = { id: number; sparks: SparkItem[] };

export function makeBurst(id: number): BurstData {
  const colors = [C.dot, C.aqua, C.waterDeep, '#FFFFFF'];
  return {
    id,
    sparks: Array.from({ length: 18 }, (_, i) => ({
      angle: (i / 18) * Math.PI * 2 + Math.random() * 0.3,
      dist: 90 + Math.random() * 80,
      size: 5 + Math.random() * 7,
      color: colors[i % colors.length],
    })),
  };
}

function Spark({ angle, dist, size, color }: SparkItem) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(1, { duration: 1100, easing: ease.out });
  }, [p]);
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(p.value, [0, 0.15, 0.7, 1], [0, 1, 0.8, 0]),
    transform: [
      { translateX: Math.cos(angle) * dist * p.value },
      { translateY: Math.sin(angle) * dist * p.value + 30 * p.value * p.value },
      { scale: 1 - p.value * 0.4 },
    ],
  }));
  return <Animated.View style={[{ position: 'absolute', width: size, height: size, borderRadius: size, backgroundColor: color }, style]} />;
}

export function Burst({ data, x, y }: { data: BurstData | null; x: number; y: number }) {
  if (!data) return null;
  return (
    <View key={data.id} pointerEvents="none" style={{ position: 'absolute', left: x, top: y }}>
      {data.sparks.map((sp, i) => (
        <Spark key={i} {...sp} />
      ))}
    </View>
  );
}

/* ---------- "+250 ml" che sale e svanisce ---------- */

export function FloatLabel({ trigger, text, x, y, color = C.dot }: { trigger: number; text: string; x: number; y: number; color?: string }) {
  const p = useSharedValue(0);
  useEffect(() => {
    if (!trigger) return;
    p.value = 0;
    p.value = withTiming(1, { duration: 1000, easing: ease.out });
  }, [trigger, p]);
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(p.value, [0, 0.12, 0.65, 1], [0, 1, 1, 0]),
    transform: [{ translateY: -46 * p.value }, { scale: interpolate(p.value, [0, 0.2, 1], [0.8, 1.05, 1]) }],
  }));
  if (!trigger) return null;
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: x, top: y }, style]}>
      <T variant="number" size={22} color={color}>
        {text}
      </T>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    position: 'absolute',
    top: 0,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.85)',
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
});
