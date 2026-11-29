import { ReactNode, useEffect } from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { dur, ease } from '@/lib/motion';

/** Entrata morbida dal basso, con ritardo per creare cascate. */
export function Reveal({ delay = 0, distance = 18, children, style }: { delay?: number; distance?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withTiming(1, { duration: dur.reveal, easing: ease.out }));
  }, [delay, p]);
  const a = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ translateY: (1 - p.value) * distance }] }));
  return <Animated.View style={[a, style]}>{children}</Animated.View>;
}
