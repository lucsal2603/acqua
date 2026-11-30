import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { intro } from '@/lib/intro';
import Svg, { Path } from 'react-native-svg';
import { C } from '@/lib/theme';
import { Wordmark } from './OnboardingParts';

const FLOOD_AT = 1550; // il punto si è posato: parte l'onda
const FLOOD_MS = 620;
const DRAIN_MS = 620;

/**
 * Entrata dell'app: il marchio compare, il punto cade e schizza, poi si allarga
 * in acqua che riempie lo schermo e scende scoprendo la home. Un tocco la salta.
 */
export function IntroOverlay({ onDone }: { onDone: () => void }) {
  const { width: W, height: H } = useWindowDimensions();
  const size = Math.min(W * 0.3, 128);
  const [dotCenter, setDotCenter] = useState<{ x: number; y: number } | null>(null);
  const flood = useSharedValue(0); // 0 → 1: il punto diventa acqua
  const drain = useSharedValue(0); // 0 → 1: l'acqua scende
  const mark = useSharedValue(1);
  const finished = useRef(false);

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    intro.end();
    onDone();
  };

  const runOut = (fromFlood: boolean) => {
    const drainAnim = withTiming(1, { duration: DRAIN_MS, easing: Easing.bezier(0.55, 0, 0.75, 0.4) }, (ok) => {
      if (ok) runOnJS(finish)();
    });
    if (fromFlood) drain.value = withDelay(FLOOD_AT + FLOOD_MS - 120, drainAnim); // scende appena lo schermo è coperto
    else drain.value = drainAnim;
  };

  useEffect(() => {
    intro.start();
    flood.value = withDelay(FLOOD_AT, withTiming(1, { duration: FLOOD_MS, easing: Easing.bezier(0.6, 0, 0.3, 1) }));
    mark.value = withDelay(FLOOD_AT + FLOOD_MS - 200, withTiming(0, { duration: 200 }));
    runOut(true);
    // rete di sicurezza: l'entrata non può mai bloccare l'app
    const t = setTimeout(finish, FLOOD_AT + FLOOD_MS + DRAIN_MS + 1500);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const skip = () => {
    flood.set(withTiming(1, { duration: 260, easing: Easing.out(Easing.quad) }));
    mark.set(withTiming(0, { duration: 160 }));
    drain.set(
      withDelay(
        200,
        withTiming(1, { duration: 420, easing: Easing.in(Easing.quad) }, (ok) => {
          if (ok) runOnJS(finish)();
        })
      )
    );
  };

  // cerchio d'acqua che parte dal punto e copre tutto lo schermo
  const reach = Math.hypot(W, H) * 1.05;
  const cx = dotCenter?.x ?? W / 2;
  const cy = dotCenter?.y ?? H / 2;
  const dot = size * 0.19;
  const circle = useAnimatedStyle(() => {
    const r = dot / 2 + (reach - dot / 2) * flood.value;
    return {
      width: r * 2,
      height: r * 2,
      borderRadius: r,
      transform: [{ translateX: cx - r }, { translateY: cy - r }],
      opacity: flood.value > 0.001 && flood.value < 0.985 ? 1 : 0,
    };
  });
  // appena lo schermo è coperto, il cerchio diventa una lastra d'acqua con il bordo a onda
  const waterSheet = useAnimatedStyle(() => ({
    opacity: flood.value >= 0.985 ? 1 : 0,
    transform: [{ translateY: drain.value * (H + 40) }],
  }));
  const sheet = useAnimatedStyle(() => ({
    // la carta resta finché l'acqua non ha coperto lo schermo
    opacity: flood.value < 0.98 ? 1 : 0,
  }));
  const markStyle = useAnimatedStyle(() => ({ opacity: mark.value }));
  // bordo a onda della lastra
  let crest = '';
  for (let x = 0; x <= W; x += 8) crest += `${x === 0 ? 'M' : ' L'}${x} ${(10 + Math.sin(x / 34) * 6).toFixed(1)}`;
  const wave = `${crest} L${W} 22 L0 22 Z`;

  return (
    <Pressable style={[StyleSheet.absoluteFill, { zIndex: 100 }]} onPress={skip} accessibilityLabel="Salta l'introduzione">
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: C.paper }, sheet]} pointerEvents="none" />
      <Animated.View style={[styles.markWrap, markStyle]} pointerEvents="none">
        <View
          onLayout={(e: LayoutChangeEvent) => {
            const { x, y, width, height } = e.nativeEvent.layout;
            // il punto sta in fondo a destra del marchio (vedi Wordmark)
            setDotCenter({ x: x + width - dot * 0.95, y: y + height - size * 0.255 - dot / 2 });
          }}
        >
          <Wordmark size={size} />
        </View>
      </Animated.View>
      <Animated.View style={[styles.circle, circle]} pointerEvents="none">
        <LinearGradient colors={[C.waterTop, C.waterMid, C.waterDeep]} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, waterSheet]} pointerEvents="none">
        <LinearGradient colors={[C.waterTop, C.waterMid, C.waterDeep]} style={StyleSheet.absoluteFill} />
        <Svg width={W} height={22} style={{ position: 'absolute', top: -20, left: 0 }}>
          <Path d={wave} fill={C.waterTop} />
          <Path d={crest} stroke="rgba(255,255,255,0.8)" strokeWidth={1.5} fill="none" />
        </Svg>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  markWrap: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  circle: { position: 'absolute', left: 0, top: 0, overflow: 'hidden', backgroundColor: C.waterMid },
});
