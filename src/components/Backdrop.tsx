import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { ease } from '@/lib/motion';
import { C } from '@/lib/theme';

function Blob({ size, color, x, y, dx, dy, duration }: { size: number; color: string; x: number; y: number; dx: number; dy: number; duration: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration, easing: ease.inOut }), -1, true);
  }, [duration, t]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: t.value * dx }, { translateY: t.value * dy }] }));
  const id = `blob${size}${x}`;
  return (
    <Animated.View style={[{ position: 'absolute', left: x, top: y, width: size, height: size }, style]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={0.55} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

/** Sfondo: carta fredda con luci azzurre che respirano lentamente. */
export function Backdrop() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient colors={['#F7FAFB', C.paper, '#E4F1F8']} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
      <Blob size={420} color="#9AD8FF" x={-160} y={-120} dx={40} dy={30} duration={18000} />
      <Blob size={360} color="#BDE7FF" x={180} y={260} dx={-50} dy={-40} duration={24000} />
      <Blob size={300} color="#D6F2FF" x={-60} y={560} dx={30} dy={-30} duration={21000} />
    </View>
  );
}
