import { ReactNode, useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dur, ease } from '@/lib/motion';
import { Glass } from './Glass';

/** Avviso in vetro che scende dall'alto. */
export function Toast({ show, children, bottom }: { show: boolean; children: ReactNode; bottom?: number }) {
  const insets = useSafeAreaInsets();
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withTiming(show ? 1 : 0, { duration: show ? dur.reveal : 260, easing: show ? ease.soft : ease.out });
  }, [show, v]);
  const style = useAnimatedStyle(() => ({
    opacity: v.value,
    transform: [{ translateY: (1 - v.value) * (bottom != null ? 28 : -36) }, { scale: 0.94 + 0.06 * v.value }],
  }));
  return (
    <Animated.View pointerEvents={show ? 'box-none' : 'none'} style={[styles.wrap, bottom != null ? { bottom } : { top: insets.top + 8 }, style]}>
      <Glass radius={999} interactive style={styles.pill}>
        {children}
      </Glass>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16, alignItems: 'center', zIndex: 50 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingLeft: 12, paddingRight: 10, minHeight: 52 },
});
