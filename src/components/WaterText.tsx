import { ComponentRef, ReactNode, useRef, useState } from 'react';
import { StyleProp, Text, TextStyle } from 'react-native';
import Animated, { interpolateColor, SharedValue, useAnimatedReaction, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { ease } from '@/lib/motion';

/**
 * Testo che cambia colore quando l'acqua lo sommerge: appena la superficie supera
 * il centro della riga, sfuma dal colore "asciutto" a quello "bagnato".
 * La posizione è misurata sullo schermo; `offsetY` è la Y (nello schermo) dell'origine
 * a cui si riferisce `surface` (0 per le schermate a tutto schermo).
 */
export function WaterText({
  surface,
  offsetY,
  dry,
  wet,
  style,
  children,
}: {
  surface: SharedValue<number>;
  offsetY: number;
  dry: string;
  wet: string;
  style?: StyleProp<TextStyle>;
  children: ReactNode;
}) {
  const [center, setCenter] = useState(-1e6);
  const ref = useRef<ComponentRef<typeof Text>>(null);
  const measure = () =>
    ref.current?.measureInWindow((_x: number, y: number, _w: number, h: number) => {
      setCenter(y - offsetY + h * 0.5);
    });
  // decisione netta (sommerso o no) con una dissolvenza: il colore non resta mai a metà
  const mix = useSharedValue(0);
  useAnimatedReaction(
    () => surface.value < center,
    (isWet, was) => {
      if (isWet !== was) mix.value = withTiming(isWet ? 1 : 0, { duration: 400, easing: ease.out });
    },
    [center]
  );
  const a = useAnimatedStyle(() => ({ color: interpolateColor(mix.value, [0, 1], [dry, wet]) }));
  return (
    <Animated.Text
      ref={ref}
      onLayout={() => {
        measure();
        // rimisura dopo le animazioni di entrata
        setTimeout(measure, 900);
      }}
      style={[style, a]}
    >
      {children}
    </Animated.Text>
  );
}

export { Text };
