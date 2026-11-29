import { NativeTabs } from 'expo-router/native-tabs';
import { Platform } from 'react-native';
import { C } from '@/lib/theme';

/** Spazio da lasciare in basso per la barra delle tab. */
export const TAB_BAR_SPACE = Platform.OS === 'ios' ? 92 : 20;

/** Tab native: su iOS 26 la barra è Liquid Glass di sistema; icone disegnate su misura (assets/tabs). */
export default function AppTabs() {
  return (
    <NativeTabs tintColor={C.dot} minimizeBehavior="onScrollDown">
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Oggi</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={{ default: require('../../assets/tabs/oggi.png'), selected: require('../../assets/tabs/oggi-on.png') }} renderingMode="template" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="storico">
        <NativeTabs.Trigger.Label>Storico</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={{ default: require('../../assets/tabs/storico.png'), selected: require('../../assets/tabs/storico-on.png') }} renderingMode="template" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="traguardi">
        <NativeTabs.Trigger.Label>Traguardi</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={{ default: require('../../assets/tabs/traguardi.png'), selected: require('../../assets/tabs/traguardi-on.png') }} renderingMode="template" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profilo">
        <NativeTabs.Trigger.Label>Profilo</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={{ default: require('../../assets/tabs/profilo.png'), selected: require('../../assets/tabs/profilo-on.png') }} renderingMode="template" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
