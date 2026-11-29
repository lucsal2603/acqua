import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { GLASS_ML, glasses } from '@/lib/drinks';
import { dur, ease } from '@/lib/motion';
import { C, F } from '@/lib/theme';
import { Burst, BurstData, makeBurst } from './Effects';
import { Icon } from './Icons';
import { PressableScale } from './PressableScale';
import { T } from './Typo';

/** Schermata di festa quando si raggiunge l'obiettivo del giorno. */
export function Celebration({ total, goal, onClose, bottom }: { total: number; goal: number; onClose: () => void; bottom: number }) {
  const { width, height } = useWindowDimensions();
  const v = useSharedValue(0);
  const pop = useSharedValue(0);
  const [burst, setBurst] = useState<BurstData | null>(null);
  useEffect(() => {
    v.value = withTiming(1, { duration: dur.base, easing: ease.out });
    pop.value = withDelay(120, withTiming(1, { duration: 700, easing: ease.pop }));
    const t = setTimeout(() => setBurst(makeBurst(Date.now())), 420);
    return () => clearTimeout(t);
  }, [v, pop]);
  const bg = useAnimatedStyle(() => ({ opacity: v.value }));
  const mascot = useAnimatedStyle(() => ({ transform: [{ scale: 0.6 + pop.value * 0.4 }], opacity: Math.min(pop.value * 2, 1) }));
  const text = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ translateY: (1 - v.value) * 16 }] }));
  const size = Math.min(width * 0.42, 180);
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { zIndex: 60 }, bg]}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: C.paper }]} />
      <LinearGradient colors={['#E6F3FF', C.paper, '#D6ECFF']} style={StyleSheet.absoluteFill} />
      <View style={[styles.center, { paddingTop: height * 0.12 }]}>
        <Animated.View style={[mascot, { width: size, height: size, borderRadius: size / 2, overflow: 'hidden', boxShadow: '0 20px 50px rgba(10,149,255,0.35)' }]}>
          <LinearGradient colors={[C.waterTop, C.waterMid, C.waterDeep]} style={StyleSheet.absoluteFill} />
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="check" size={size * 0.46} color={C.white} stroke={2.4} />
          </View>
        </Animated.View>
        <Burst data={burst} x={width / 2 - 24} y={size * 0.55} />
        <Animated.View style={[{ alignItems: 'center', marginTop: 40 }, text]}>
          <T style={styles.title}>Ben fatto!</T>
          <T style={styles.sub}>Obiettivo di oggi raggiunto</T>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 22 }}>
            <T variant="number" size={32}>
              {glasses(total)}
            </T>
            <T variant="body" size={18} color={C.inkSoft} style={{ marginLeft: 6, marginBottom: 4 }}>
              su {Math.round(goal / GLASS_ML)} bicchieri
            </T>
          </View>
        </Animated.View>
      </View>
      <View style={[styles.actions, { bottom }]}>
        <PressableScale onPress={onClose} haptic="light">
          <View style={styles.btn}>
            <T style={styles.btnText}>Continua</T>
          </View>
        </PressableScale>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center' },
  title: { fontFamily: F.bold, fontSize: 32, color: C.dot, letterSpacing: -0.6 },
  sub: { fontFamily: F.semibold, fontSize: 20, color: C.ink, marginTop: 10 },
  actions: { position: 'absolute', left: 24, right: 24 },
  btn: { height: 58, borderRadius: 999, backgroundColor: C.dot, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontFamily: F.semibold, fontSize: 17, color: C.white },
});
