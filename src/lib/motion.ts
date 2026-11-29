import { Easing } from 'react-native-reanimated';

/**
 * Linguaggio di movimento (ispirato ad animorio.com):
 * - out: uscita morbida e decisa per rivelazioni e livelli
 * - pop: micro-interazioni con leggero rimbalzo
 * - ambient: loop lenti e quasi impercettibili
 */
export const ease = {
  out: Easing.bezier(0.23, 1, 0.32, 1),
  pop: Easing.bezier(0.34, 1.9, 0.45, 1),
  soft: Easing.bezier(0.2, 1.15, 0.3, 1),
  inOut: Easing.bezier(0.37, 0, 0.63, 1),
};

export const dur = {
  micro: 180,
  pop: 320,
  base: 450,
  reveal: 620,
  level: 1100,
};

export const stagger = 45;
