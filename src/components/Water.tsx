import { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, SharedValue, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { C } from '@/lib/theme';

function wavePath(width: number, lambda: number, amp: number, depth: number) {
  const step = 6;
  let d = `M0 ${amp}`;
  for (let x = step; x <= width; x += step) {
    d += ` L${x} ${(amp + amp * Math.sin((2 * Math.PI * x) / lambda)).toFixed(2)}`;
  }
  return { body: `${d} L${width} ${depth} L0 ${depth} Z`, crest: d };
}

type LayerProps = {
  width: number;
  height: number;
  lambda: number;
  amp: number;
  duration: number;
  colors: [string, string, string];
  surface: SharedValue<number>;
  lift?: number;
  reverse?: boolean;
  crest?: boolean;
  id: string;
};

function WaveLayer({ width, height, lambda, amp, duration, colors, surface, lift = 0, reverse, crest, id }: LayerProps) {
  const total = width + lambda;
  const depth = height + amp * 2 + 40;
  const paths = useMemo(() => wavePath(total, lambda, amp, depth), [total, lambda, amp, depth]);
  const x = useSharedValue(0);

  useEffect(() => {
    x.value = withRepeat(withTiming(-lambda, { duration, easing: Easing.linear }), -1, false);
  }, [lambda, duration, x]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: reverse ? -lambda - x.value : x.value }, { translateY: surface.value - amp - lift }],
  }));

  return (
    <Animated.View pointerEvents="none" style={[styles.layer, { width: total, height: depth }, style]}>
      <Svg width={total} height={depth}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors[0]} />
            <Stop offset="0.45" stopColor={colors[1]} />
            <Stop offset="1" stopColor={colors[2]} />
          </LinearGradient>
        </Defs>
        <Path d={paths.body} fill={`url(#${id})`} />
        {crest ? <Path d={paths.crest} stroke="rgba(255,255,255,0.75)" strokeWidth={1.5} fill="none" /> : null}
      </Svg>
    </Animated.View>
  );
}

/** Acqua a tutto schermo: due onde in parallasse che si muovono di continuo. */
export function Water({ width, height, surface }: { width: number; height: number; surface: SharedValue<number> }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <WaveLayer
        id="back"
        width={width}
        height={height}
        lambda={width * 0.9}
        amp={9}
        duration={9000}
        colors={['rgba(127,208,255,0.55)', 'rgba(34,162,255,0.45)', 'rgba(7,99,214,0.4)']}
        surface={surface}
        lift={7}
        reverse
      />
      <WaveLayer
        id="front"
        width={width}
        height={height}
        lambda={width * 1.25}
        amp={7}
        duration={6200}
        colors={[C.waterTop, C.waterMid, C.waterDeep]}
        surface={surface}
        crest
      />
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', left: 0, top: 0 },
});
