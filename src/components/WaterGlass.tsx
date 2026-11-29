import { useEffect, useState } from 'react';
import { Animated, Easing, Text, View, StyleSheet } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Path, Rect } from 'react-native-svg';
import { C } from '../theme';

type Props = { total: number; goal: number; size?: number };

/** Cerchio che si riempie d'acqua in base alla percentuale raggiunta. */
export function WaterGlass({ total, goal, size = 240 }: Props) {
  const pct = goal > 0 ? Math.min(total / goal, 1) : 0;
  const [anim] = useState(() => new Animated.Value(pct));
  const [shown, setShown] = useState(pct);

  useEffect(() => {
    const id = anim.addListener(({ value }) => setShown(value));
    Animated.timing(anim, {
      toValue: pct,
      duration: 600,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
    return () => anim.removeListener(id);
  }, [anim, pct]);

  const r = size / 2;
  const inner = r - 8;
  const level = size - 8 - shown * (size - 16); // y della superficie
  const amp = shown > 0 && shown < 1 ? 6 : 0;
  const wave =
    `M0 ${level} ` +
    `Q ${size * 0.125} ${level - amp} ${size * 0.25} ${level} ` +
    `T ${size * 0.5} ${level} T ${size * 0.75} ${level} T ${size} ${level} ` +
    `L ${size} ${size} L 0 ${size} Z`;

  const percentLabel = Math.round((goal > 0 ? total / goal : 0) * 100);

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Defs>
          <ClipPath id="clip">
            <Circle cx={r} cy={r} r={inner} />
          </ClipPath>
        </Defs>
        <Circle cx={r} cy={r} r={r - 3} stroke={C.waterLight} strokeWidth={6} fill={C.card} />
        <Rect x={0} y={0} width={size} height={size} fill="#EAF4FD" clipPath="url(#clip)" />
        <Path d={wave} fill={C.water} clipPath="url(#clip)" />
      </Svg>
      {/* testo scuro sopra l'acqua, testo bianco "dentro" l'acqua */}
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <Label pct={percentLabel} total={total} goal={goal} />
      </View>
      <View style={[styles.waterClip, { height: size - level }]}>
        <View style={[styles.center, { position: 'absolute', bottom: 0, width: size, height: size }]}>
          <Label pct={percentLabel} total={total} goal={goal} white />
        </View>
      </View>
    </View>
  );
}

function Label({ pct, total, goal, white }: { pct: number; total: number; goal: number; white?: boolean }) {
  return (
    <>
      <Text style={[styles.pct, white && styles.onWater]}>{pct}%</Text>
      <Text style={[styles.ml, white && styles.onWater]}>
        {total} / {goal} ml
      </Text>
    </>
  );
}

const styles = StyleSheet.create({
  waterClip: { position: 'absolute', left: 0, right: 0, bottom: 0, overflow: 'hidden' },
  center: { alignItems: 'center', justifyContent: 'center' },
  pct: { fontSize: 52, fontWeight: '800', color: C.primaryDark },
  ml: { fontSize: 16, fontWeight: '600', color: C.muted, marginTop: 2 },
  onWater: { color: '#FFFFFF' },
});
