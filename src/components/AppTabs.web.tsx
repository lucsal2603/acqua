import { usePathname } from 'expo-router';
import { TabList, TabSlot, Tabs, TabTrigger, TabTriggerSlotProps } from 'expo-router/ui';
import { ComponentRef, Ref, useEffect } from 'react';
import { Pressable, StyleSheet, View, ViewProps } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { dur, ease } from '@/lib/motion';
import { C, F } from '@/lib/theme';
import { Glass } from './Glass';
import { TabIcon } from './TabIcon';
import type { TabIconName } from './tabIconSvg';
import { T } from './Typo';

export const TAB_BAR_SPACE = 104;

const ITEMS: { name: string; href: '/' | '/storico' | '/traguardi' | '/profilo'; label: string; icon: TabIconName }[] = [
  { name: 'index', href: '/', label: 'Oggi', icon: 'oggi' },
  { name: 'storico', href: '/storico', label: 'Storico', icon: 'storico' },
  { name: 'traguardi', href: '/traguardi', label: 'Traguardi', icon: 'traguardi' },
  { name: 'profilo', href: '/profilo', label: 'Profilo', icon: 'profilo' },
];
const ITEM_W = 78;

type ViewRef = Ref<ComponentRef<typeof View>>;
type BtnProps = Omit<TabTriggerSlotProps, 'ref'> & { label: string; icon: TabIconName; ref?: ViewRef };
function TabButton({ isFocused, label, icon, ref, ...rest }: BtnProps) {
  return (
    <Pressable ref={ref} {...rest} style={styles.item}>
      <TabIcon name={icon} active={!!isFocused} size={23} color={isFocused ? C.white : C.inkSoft} />
      <T style={[styles.label, { color: isFocused ? C.white : C.inkSoft }]}>{label}</T>
    </Pressable>
  );
}

function Bar({ children, style, ref, ...rest }: Omit<ViewProps, 'ref'> & { ref?: ViewRef }) {
  const path = usePathname();
  const idx = Math.max(0, ITEMS.findIndex((i) => (i.href === '/' ? path === '/' : path.startsWith(i.href))));
  const x = useSharedValue(idx * ITEM_W);
  useEffect(() => {
    x.value = withTiming(idx * ITEM_W, { duration: dur.base, easing: ease.soft });
  }, [idx, x]);
  const ind = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <View ref={ref} {...rest} style={styles.wrap} pointerEvents="box-none">
      <Glass radius={999} style={styles.bar}>
        <Animated.View style={[styles.indicator, ind]} />
        {children}
      </Glass>
    </View>
  );
}

/** Sul web: barra flottante in vetro che imita la tab bar Liquid Glass di iOS. */
export default function AppTabs() {
  return (
    // altezza piena: senza, sul web le liste si allungano invece di scorrere
    <Tabs style={styles.fill}>
      <TabSlot style={styles.fill} />
      <TabList asChild>
        <Bar>
          {ITEMS.map((i) => (
            <TabTrigger key={i.name} name={i.name} href={i.href} asChild>
              <TabButton label={i.label} icon={i.icon} />
            </TabTrigger>
          ))}
        </Bar>
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, minHeight: 0, overflow: 'hidden' },
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 22, alignItems: 'center' },
  bar: { flexDirection: 'row', padding: 6 },
  indicator: { position: 'absolute', left: 6, top: 6, bottom: 6, width: ITEM_W, borderRadius: 999, backgroundColor: C.ink },
  item: { width: ITEM_W, height: 56, alignItems: 'center', justifyContent: 'center', gap: 2 },
  label: { fontFamily: F.semibold, fontSize: 11, letterSpacing: 0.1 },
});
