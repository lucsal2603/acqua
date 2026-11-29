import { useEffect, useRef, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { dur, ease } from '@/lib/motion';
import { C, F } from '@/lib/theme';
import { Glass } from './Glass';
import { Icon } from './Icons';
import { PressableScale } from './PressableScale';
import { T } from './Typo';
import { useRepeatPress } from './useRepeatPress';

/* ---------- Controllo segmentato con indicatore che scivola ---------- */

export function Segmented<K extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: K; label: string }[];
  value: K;
  onChange: (k: K) => void;
}) {
  const [layouts, setLayouts] = useState<Record<string, { x: number; w: number }>>({});
  const x = useSharedValue(0);
  const w = useSharedValue(0);
  const ready = Object.keys(layouts).length === options.length;

  useEffect(() => {
    const l = layouts[value];
    if (!l) return;
    if (w.value === 0) {
      x.value = l.x;
      w.value = l.w;
    } else {
      x.value = withTiming(l.x, { duration: dur.base, easing: ease.soft });
      w.value = withTiming(l.w, { duration: dur.base, easing: ease.soft });
    }
  }, [value, layouts, x, w]);

  const ind = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }], width: w.value }));

  return (
    <Glass radius={999} style={styles.seg}>
      {ready ? <Animated.View style={[styles.indicator, ind]} /> : null}
      {options.map((o) => (
        <Pressable
          key={o.key}
          style={styles.segItem}
          onPress={() => onChange(o.key)}
          onLayout={(e: LayoutChangeEvent) => {
            const { x: lx, width } = e.nativeEvent.layout;
            setLayouts((prev) => ({ ...prev, [o.key]: { x: lx, w: width } }));
          }}
        >
          <T style={[styles.segText, value === o.key && { color: C.white }]}>{o.label}</T>
        </Pressable>
      ))}
    </Glass>
  );
}

/* ---------- Interruttore ---------- */

export function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  const p = useSharedValue(value ? 1 : 0);
  useEffect(() => {
    p.value = withTiming(value ? 1 : 0, { duration: dur.pop, easing: ease.soft });
  }, [value, p]);
  const track = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(p.value, [0, 1], ['rgba(11,18,22,0.10)', C.dot]) }));
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: 2 + p.value * 20 }] }));
  return (
    <Pressable onPress={() => onChange(!value)} hitSlop={8}>
      <Animated.View style={[styles.track, track]}>
        <Animated.View style={[styles.knob, knob]} />
      </Animated.View>
    </Pressable>
  );
}

/* ---------- Stepper ---------- */

export function Stepper({
  value,
  onChange,
  step,
  min,
  max,
  format,
}: {
  value: number;
  onChange: (v: number) => void;
  step: number;
  min: number;
  max: number;
  format: (v: number) => string;
}) {
  // valore corrente letto al volo durante la ripetizione
  const cur = useRef(value);
  useEffect(() => {
    cur.current = value;
  }, [value]);
  const set = (v: number) => {
    const n = Math.max(min, Math.min(max, v));
    cur.current = n;
    onChange(n);
  };
  const minus = useRepeatPress(() => set(cur.current - step));
  const plus = useRepeatPress(() => set(cur.current + step));
  return (
    <View style={styles.stepper}>
      <PressableScale {...minus} haptic="none" scaleTo={0.88} hitSlop={6}>
        <Glass radius={999} interactive style={styles.stepBtn}>
          <Icon name="minus" size={18} />
        </Glass>
      </PressableScale>
      <T variant="number" size={20} style={styles.stepValue}>
        {format(value)}
      </T>
      <PressableScale {...plus} haptic="none" scaleTo={0.88} hitSlop={6}>
        <Glass radius={999} interactive style={styles.stepBtn}>
          <Icon name="plus" size={18} />
        </Glass>
      </PressableScale>
    </View>
  );
}

/* ---------- Riga di impostazione ---------- */

export function Row({ title, hint, children, first }: { title: string; hint?: string; children?: React.ReactNode; first?: boolean }) {
  return (
    <View style={[styles.row, !first && styles.rowBorder]}>
      <View style={{ flex: 1, paddingRight: 12 }}>
        <T variant="headline" size={17}>
          {title}
        </T>
        {hint ? (
          <T variant="body" size={13} color={C.muted} style={{ marginTop: 2, lineHeight: 18 }}>
            {hint}
          </T>
        ) : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  seg: { flexDirection: 'row', padding: 4, alignSelf: 'flex-start' },
  indicator: { position: 'absolute', top: 4, bottom: 4, left: 0, borderRadius: 999, backgroundColor: C.ink },
  segItem: { paddingHorizontal: 18, paddingVertical: 9 },
  segText: { fontFamily: F.semibold, fontSize: 15, color: C.inkSoft },
  track: { width: 50, height: 30, borderRadius: 15, justifyContent: 'center' },
  knob: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: C.white,
    boxShadow: '0 2px 6px rgba(11,18,22,0.18)',
  },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  stepValue: { minWidth: 84, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, minHeight: 64 },
  rowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(11,18,22,0.1)' },
});
