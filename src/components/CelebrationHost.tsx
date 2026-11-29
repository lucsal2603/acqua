import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { useSipp } from '@/lib/store';
import { C } from '@/lib/theme';
import { Medallion } from './Medallion';
import { Toast } from './Toast';
import { T } from './Typo';

/** Mostra uno alla volta i traguardi appena sbloccati. */
export function CelebrationHost() {
  const { celebrations, consumeCelebration, settings } = useSipp();
  const current = settings.onboarded ? celebrations[0] : undefined;
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!current) return;
    const enter = setTimeout(() => {
      setShow(true);
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }, 700);
    const leave = setTimeout(() => setShow(false), 4200);
    const next = setTimeout(consumeCelebration, 4700);
    return () => {
      clearTimeout(enter);
      clearTimeout(leave);
      clearTimeout(next);
    };
  }, [current, consumeCelebration]);

  if (!current) return null;
  return (
    <Toast show={show}>
      <Medallion glyph={current.glyph} unlocked size={38} />
      <View style={{ paddingRight: 10 }}>
        <T variant="label" color={C.dot} size={10}>
          Traguardo sbloccato
        </T>
        <T variant="headline" size={16}>
          {current.title}
        </T>
      </View>
    </Toast>
  );
}
