import { Platform } from 'react-native';
import SippWidget, { type SippWidgetProps } from '@/widgets/SippWidget';
import type { Drink } from './model';

/** Sorsi aggiunti dal widget (iOS) mentre l'app era chiusa. */
export async function pullWidgetDrinks(): Promise<Drink[]> {
  if (Platform.OS !== 'ios') return [];
  try {
    const tl = await SippWidget.getTimeline();
    const last = tl[tl.length - 1]?.props as SippWidgetProps | undefined;
    return last?.pending ?? [];
  } catch {
    return [];
  }
}

export function pushWidget(p: Omit<SippWidgetProps, 'pending'>) {
  try {
    SippWidget.updateSnapshot({ ...p, pending: [] });
  } catch {
    // widget non disponibile (Expo Go)
  }
}
