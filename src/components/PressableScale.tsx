import * as Haptics from 'expo-haptics';
import { Platform, Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { dur, ease } from '@/lib/motion';

type Props = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  /** stile del contenitore esterno (es. flex: 1 in una riga) */
  outerStyle?: StyleProp<ViewStyle>;
  scaleTo?: number;
  haptic?: 'light' | 'medium' | 'none';
};

/** Pressione con compressione rapida e rilascio elastico. */
export function PressableScale({ style, outerStyle, scaleTo = 0.94, haptic = 'light', onPressIn, onPressOut, children, ...rest }: Props) {
  const s = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Pressable
      {...rest}
      style={outerStyle}
      onPressIn={(e) => {
        s.set(withTiming(scaleTo, { duration: dur.micro, easing: ease.out }));
        if (haptic !== 'none' && Platform.OS !== 'web') {
          Haptics.impactAsync(haptic === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
        }
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        s.set(withTiming(1, { duration: dur.pop, easing: ease.pop }));
        onPressOut?.(e);
      }}
    >
      <Animated.View style={[a, style]}>{children as React.ReactNode}</Animated.View>
    </Pressable>
  );
}
