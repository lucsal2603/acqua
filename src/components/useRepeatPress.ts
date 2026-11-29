import * as Haptics from 'expo-haptics';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

/**
 * Pressione prolungata con "rincorsa": un passo subito, poi dopo una breve pausa
 * ripete sempre più veloce finché si tiene premuto.
 */
export function useRepeatPress(onStep: () => void) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stepRef = useRef(onStep);
  useEffect(() => {
    stepRef.current = onStep;
  }, [onStep]);

  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  const tick = (n: number) => {
    stepRef.current();
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    // da 160 ms a 35 ms tra un passo e l'altro
    const delay = Math.max(35, 160 * Math.pow(0.86, n));
    timer.current = setTimeout(() => tick(n + 1), delay);
  };

  const start = () => {
    stop();
    stepRef.current();
    timer.current = setTimeout(() => tick(0), 380);
  };

  useEffect(() => stop, []);

  return { onPressIn: start, onPressOut: stop };
}
