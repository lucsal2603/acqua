import type { IconName } from '@/components/Icons';

export const QUICK: { ml: number; label: string; icon: IconName }[] = [
  { ml: 150, label: 'Tazza', icon: 'cup' },
  { ml: 250, label: 'Bicchiere', icon: 'glass' },
  { ml: 500, label: 'Bottiglia', icon: 'bottle' },
  { ml: 750, label: 'Borraccia', icon: 'flask' },
];

export const iconFor = (ml: number): IconName => (ml <= 150 ? 'cup' : ml <= 300 ? 'glass' : ml <= 500 ? 'bottle' : 'flask');
