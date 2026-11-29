import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C } from '../theme';

type Props = {
  value: number;
  onChange: (v: number) => void;
  step: number;
  min: number;
  max: number;
  format?: (v: number) => string;
};

export function Stepper({ value, onChange, step, min, max, format }: Props) {
  const set = (v: number) => onChange(Math.max(min, Math.min(max, v)));
  return (
    <View style={styles.row}>
      <Pressable style={styles.btn} onPress={() => set(value - step)} hitSlop={8}>
        <Text style={styles.btnText}>−</Text>
      </Pressable>
      <Text style={styles.value}>{format ? format(value) : value}</Text>
      <Pressable style={styles.btn} onPress={() => set(value + step)} hitSlop={8}>
        <Text style={styles.btnText}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  btn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E3F0FB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { fontSize: 22, color: C.primary, fontWeight: '700', marginTop: -2 },
  value: { minWidth: 76, textAlign: 'center', fontSize: 17, fontWeight: '700', color: C.text },
});
