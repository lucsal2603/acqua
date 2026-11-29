import { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { WaterGlass } from '../components/WaterGlass';
import type { Entry } from '../storage';
import { C } from '../theme';

type Props = {
  entries: Entry[];
  goal: number;
  streak: number;
  onAdd: (ml: number) => void;
  onRemove: (index: number) => void;
};

const QUICK = [
  { ml: 150, label: 'Tazza', icon: '☕' },
  { ml: 250, label: 'Bicchiere', icon: '🥛' },
  { ml: 330, label: 'Lattina', icon: '🥤' },
  { ml: 500, label: 'Bottiglia', icon: '🍶' },
];

function hhmm(t: number) {
  const d = new Date(t);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function confirm(msg: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(msg)) onYes();
    return;
  }
  Alert.alert('Elimina', msg, [
    { text: 'Annulla', style: 'cancel' },
    { text: 'Elimina', style: 'destructive', onPress: onYes },
  ]);
}

export function TodayScreen({ entries, goal, streak, onAdd, onRemove }: Props) {
  const [custom, setCustom] = useState('');
  const total = entries.reduce((s, e) => s + e.ml, 0);
  const left = Math.max(goal - total, 0);

  const addCustom = () => {
    const n = parseInt(custom, 10);
    if (n > 0 && n <= 3000) {
      onAdd(n);
      setCustom('');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Oggi</Text>
        <View style={styles.streak}>
          <Text style={styles.streakText}>🔥 {streak} {streak === 1 ? 'giorno' : 'giorni'}</Text>
        </View>
      </View>

      <View style={styles.glassWrap}>
        <WaterGlass total={total} goal={goal} />
        <Text style={styles.left}>
          {left > 0 ? `Ti mancano ${left} ml` : 'Obiettivo raggiunto! 🎉'}
        </Text>
      </View>

      <View style={styles.quick}>
        {QUICK.map((q) => (
          <Pressable
            key={q.ml}
            style={({ pressed }) => [styles.quickBtn, pressed && styles.pressed]}
            onPress={() => onAdd(q.ml)}
          >
            <Text style={styles.quickIcon}>{q.icon}</Text>
            <Text style={styles.quickMl}>{q.ml} ml</Text>
            <Text style={styles.quickLabel}>{q.label}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.customRow}>
        <TextInput
          style={styles.input}
          value={custom}
          onChangeText={(t) => setCustom(t.replace(/[^0-9]/g, ''))}
          placeholder="Altra quantità (ml)"
          placeholderTextColor={C.muted}
          keyboardType="number-pad"
          onSubmitEditing={addCustom}
          maxLength={4}
        />
        <Pressable style={styles.addBtn} onPress={addCustom}>
          <Text style={styles.addBtnText}>Aggiungi</Text>
        </Pressable>
      </View>

      <Text style={styles.section}>Registro di oggi</Text>
      {entries.length === 0 ? (
        <Text style={styles.empty}>Nessun bicchiere ancora. Inizia ora! 💧</Text>
      ) : (
        <View style={styles.card}>
          {[...entries]
            .map((e, i) => ({ e, i }))
            .reverse()
            .map(({ e, i }, k) => (
              <View key={e.time} style={[styles.entry, k > 0 && styles.entryBorder]}>
                <Text style={styles.entryMl}>💧 {e.ml} ml</Text>
                <Text style={styles.entryTime}>{hhmm(e.time)}</Text>
                <Pressable hitSlop={10} onPress={() => confirm(`Eliminare ${e.ml} ml delle ${hhmm(e.time)}?`, () => onRemove(i))}>
                  <Text style={styles.remove}>✕</Text>
                </Pressable>
              </View>
            ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 40 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 30, fontWeight: '800', color: C.text },
  streak: { backgroundColor: '#FFF1E0', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  streakText: { color: '#C2620A', fontWeight: '700' },
  glassWrap: { alignItems: 'center', marginVertical: 24 },
  left: { marginTop: 14, fontSize: 16, color: C.muted, fontWeight: '600' },
  quick: { flexDirection: 'row', gap: 10 },
  quickBtn: {
    flex: 1,
    backgroundColor: C.card,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.border,
  },
  pressed: { backgroundColor: '#E3F0FB', transform: [{ scale: 0.97 }] },
  quickIcon: { fontSize: 26 },
  quickMl: { fontSize: 15, fontWeight: '800', color: C.primaryDark, marginTop: 4 },
  quickLabel: { fontSize: 12, color: C.muted, marginTop: 2 },
  customRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  input: {
    flex: 1,
    minWidth: 0,
    backgroundColor: C.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: C.text,
  },
  addBtn: { backgroundColor: C.primary, borderRadius: 14, paddingHorizontal: 18, justifyContent: 'center' },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  section: { fontSize: 18, fontWeight: '800', color: C.text, marginTop: 28, marginBottom: 10 },
  empty: { color: C.muted, fontSize: 15 },
  card: { backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.border, paddingHorizontal: 16 },
  entry: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  entryBorder: { borderTopWidth: 1, borderTopColor: C.border },
  entryMl: { flex: 1, fontSize: 16, fontWeight: '600', color: C.text },
  entryTime: { color: C.muted, marginRight: 16 },
  remove: { color: C.danger, fontSize: 16, fontWeight: '700' },
});
