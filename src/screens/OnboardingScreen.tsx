import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Stepper } from '../components/Stepper';
import { goalFromWeight } from '../storage';
import { C } from '../theme';

export function OnboardingScreen({ onDone }: { onDone: (weightKg: number) => void }) {
  const [kg, setKg] = useState(70);
  const goal = goalFromWeight(kg);
  return (
    <View style={styles.container}>
      <Text style={styles.drop}>💧</Text>
      <Text style={styles.title}>Benvenuto in Sipp</Text>
      <Text style={styles.tagline}>Un sorso alla volta.</Text>
      <Text style={styles.subtitle}>Quanto pesi? Calcoliamo quanta acqua dovresti bere ogni giorno.</Text>

      <View style={styles.card}>
        <Stepper value={kg} onChange={setKg} step={1} min={30} max={200} format={(v) => `${v} kg`} />
        <Text style={styles.goal}>{(goal / 1000).toFixed(2)} L</Text>
        <Text style={styles.goalLabel}>il tuo obiettivo giornaliero</Text>
      </View>

      <Pressable style={styles.btn} onPress={() => onDone(kg)}>
        <Text style={styles.btnText}>Inizia</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 28, justifyContent: 'center', alignItems: 'center' },
  drop: { fontSize: 72 },
  title: { fontSize: 32, fontWeight: '800', color: C.text, marginTop: 8 },
  tagline: { fontSize: 16, color: C.primary, fontWeight: '700', marginTop: 4 },
  subtitle: { fontSize: 16, color: C.muted, textAlign: 'center', marginTop: 8, lineHeight: 22 },
  card: {
    backgroundColor: C.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: C.border,
    padding: 24,
    alignItems: 'center',
    alignSelf: 'stretch',
    marginTop: 32,
  },
  goal: { fontSize: 44, fontWeight: '800', color: C.primaryDark, marginTop: 20 },
  goalLabel: { color: C.muted, marginTop: 2 },
  btn: { backgroundColor: C.primary, borderRadius: 16, paddingVertical: 16, alignSelf: 'stretch', alignItems: 'center', marginTop: 32 },
  btnText: { color: '#fff', fontSize: 18, fontWeight: '800' },
});
