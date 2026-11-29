import { NativeTabs } from 'expo-router/native-tabs';
import { Platform } from 'react-native';
import { C } from '@/lib/theme';

/** Spazio da lasciare in basso per la barra delle tab. */
export const TAB_BAR_SPACE = Platform.OS === 'ios' ? 92 : 20;

/** Tab native: su iOS 26 la barra è Liquid Glass di sistema. */
export default function AppTabs() {
  return (
    <NativeTabs tintColor={C.dot} minimizeBehavior="onScrollDown">
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Oggi</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'drop', selected: 'drop.fill' }} md="water_drop" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="storico">
        <NativeTabs.Trigger.Label>Storico</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="chart.bar.xaxis" md="bar_chart" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="traguardi">
        <NativeTabs.Trigger.Label>Traguardi</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'trophy', selected: 'trophy.fill' }} md="emoji_events" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profilo">
        <NativeTabs.Trigger.Label>Profilo</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'person.crop.circle', selected: 'person.crop.circle.fill' }} md="person" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
