import { SvgXml } from 'react-native-svg';
import { TabIconName, tabIconXml } from './tabIconSvg';

export function TabIcon({ name, active, color, size = 24 }: { name: TabIconName; active: boolean; color: string; size?: number }) {
  return <SvgXml xml={tabIconXml(name, active, color)} width={size} height={size} />;
}
