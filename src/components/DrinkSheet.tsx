import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { BEVERAGES, bev, caffeineOf, DrinkKind, hydration } from '@/lib/drinks';
import { ml } from '@/lib/format';
import { dur, ease } from '@/lib/motion';
import { C, F } from '@/lib/theme';
import { Glass } from './Glass';
import { Icon } from './Icons';
import { PressableScale } from './PressableScale';
import { T } from './Typo';

type Props = {
  open: boolean;
  initial: { kind: DrinkKind; ml?: number };
  bottomInset: number;
  caffeineToday: number;
  caffeineMax: number;
  onClose: () => void;
  onAdd: (ml: number, kind: DrinkKind) => void;
};

/** Pannello in vetro per scegliere bevanda e porzione. */
export function DrinkSheet({ open, initial, bottomInset, caffeineToday, caffeineMax, onClose, onAdd }: Props) {
  const [kind, setKind] = useState<DrinkKind>(initial.kind);
  const [size, setSize] = useState(initial.ml ?? bev(initial.kind).serving);
  const v = useSharedValue(0);

  useEffect(() => {
    v.value = withTiming(open ? 1 : 0, { duration: open ? dur.reveal : 300, easing: open ? ease.soft : ease.out });
  }, [open, v]);

  const backdrop = useAnimatedStyle(() => ({ opacity: v.value }));
  // chiuso: completamente fuori schermo e invisibile
  const panel = useAnimatedStyle(() => ({ opacity: v.value > 0.01 ? 1 : 0, transform: [{ translateY: (1 - v.value) * 900 }] }));

  const b = bev(kind);
  const pick = (k: DrinkKind) => {
    setKind(k);
    const nb = bev(k);
    setSize(nb.sizes.includes(nb.serving) ? nb.serving : nb.sizes[0]);
  };
  const caf = caffeineOf(size, kind);
  const after = caffeineToday + caf;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={open ? 'auto' : 'none'}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, backdrop]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Chiudi" />
      </Animated.View>
      <Animated.View style={[styles.panelWrap, { bottom: bottomInset }, panel]}>
        <Glass radius={34} style={styles.panel}>
          <View style={styles.head}>
            <T variant="title" size={30} style={{ lineHeight: 34 }}>
              Cosa bevi<T variant="title" size={30} color={C.dot}>?</T>
            </T>
            <PressableScale onPress={onClose} scaleTo={0.88}>
              <View style={styles.close}>
                <Icon name="close" size={18} />
              </View>
            </PressableScale>
          </View>

          <View style={styles.grid}>
            {BEVERAGES.map((x) => {
              const on = x.key === kind;
              return (
                <PressableScale key={x.key} outerStyle={styles.cell} onPress={() => pick(x.key)} scaleTo={0.9} accessibilityLabel={x.label}>
                  <View style={[styles.bubble, { backgroundColor: on ? x.tint : `${x.tint}1A` }]}>
                    <Icon name={x.icon} size={26} color={on ? C.white : x.tint} stroke={1.7} />
                  </View>
                  <T style={[styles.cellLabel, on && { color: C.ink, fontFamily: F.semibold }]} numberOfLines={1}>
                    {x.label}
                  </T>
                </PressableScale>
              );
            })}
          </View>

          <View style={styles.sizes}>
            {b.sizes.map((s) => {
              const on = s === size;
              return (
                <Pressable key={s} onPress={() => setSize(s)} style={[styles.size, on && styles.sizeOn]}>
                  <T style={[styles.sizeText, on && { color: C.white }]}>{s} ml</T>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.info}>
            <View style={styles.infoRow}>
              <T variant="label">Conta per l’obiettivo</T>
              <T variant="label" color={C.ink}>
                +{ml(hydration(size, kind))} ml{b.factor < 1 ? ` · ${Math.round(b.factor * 100)}%` : ''}
              </T>
            </View>
            {caf > 0 ? (
              <View style={styles.infoRow}>
                <T variant="label">Caffeina</T>
                <T variant="label" color={after > caffeineMax ? C.danger : after >= caffeineMax * 0.75 ? C.flame : C.ink}>
                  +{caf} mg · oggi {after} / {caffeineMax} mg
                </T>
              </View>
            ) : null}
          </View>

          <PressableScale onPress={() => onAdd(size, kind)} haptic="medium">
            <View style={styles.add}>
              <T style={styles.addText}>Aggiungi {b.label.toLowerCase()}</T>
            </View>
          </PressableScale>
        </Glass>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: 'rgba(11,18,22,0.28)' },
  panelWrap: { position: 'absolute', left: 10, right: 10 },
  panel: { padding: 20, paddingBottom: 18 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  close: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(11,18,22,0.06)', alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 },
  cell: { width: '25%', alignItems: 'center' },
  bubble: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  cellLabel: { fontFamily: F.medium, fontSize: 12, color: C.inkSoft, marginTop: 6 },
  sizes: { flexDirection: 'row', gap: 8, marginTop: 20 },
  size: { paddingHorizontal: 16, height: 38, borderRadius: 19, backgroundColor: 'rgba(11,18,22,0.06)', justifyContent: 'center' },
  sizeOn: { backgroundColor: C.ink },
  sizeText: { fontFamily: F.semibold, fontSize: 15, color: C.ink },
  info: { marginTop: 16, gap: 6 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between' },
  add: { height: 56, borderRadius: 999, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center', marginTop: 18 },
  addText: { fontFamily: F.semibold, fontSize: 17, color: C.white },
});
