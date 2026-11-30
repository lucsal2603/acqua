import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Container, VESSEL_ART, VESSEL_LABEL, VesselType } from '@/lib/model';
import { glassPhrase } from '@/lib/drinks';
import { C, F } from '@/lib/theme';
import { DrinkArt } from './DrinkArt';
import { PressableScale } from './PressableScale';
import { T } from './Typo';

const TYPES: VesselType[] = ['borraccia', 'bottiglia', 'bottiglietta', 'tazza', 'bicchiere'];

/** Capacità proposte per ogni forma: si sceglie quella scritta sull'etichetta o sul fondo. */
export const SIZES: Record<VesselType, number[]> = {
  bicchiere: [200, 250, 300, 400],
  tazza: [200, 250, 350, 450],
  bottiglietta: [330, 500, 750],
  bottiglia: [1000, 1500, 2000],
  borraccia: [500, 600, 750, 1000, 1500],
};

/** Le bottiglie vanno dalla piccola da 33 cl a quella da 2 litri: un'unica scelta, la forma segue la capacità. */
export const BOTTLE_SIZES = [330, 500, 750, 1000, 1500, 2000];
export const isBottle = (t: VesselType) => t === 'bottiglietta' || t === 'bottiglia';
export const bottleType = (ml: number): VesselType => (ml >= 1000 ? 'bottiglia' : 'bottiglietta');
export const sizesFor = (t: VesselType) => (isBottle(t) ? BOTTLE_SIZES : SIZES[t]);

export const capacityLabel = (ml: number) => (ml >= 1000 ? `${String(ml / 1000).replace('.', ',')} L` : `${ml} ml`);

/** Nome, forma e capacità di un contenitore personale. */
export function ContainerForm({ value, onChange }: { value: Container; onChange: (c: Container) => void }) {
  const sizes = sizesFor(value.type);
  return (
    <View style={{ gap: 14 }}>
      <View>
        <T style={styles.label}>Nome</T>
        <TextInput
          value={value.name}
          onChangeText={(name) => onChange({ ...value, name: name.slice(0, 24) })}
          placeholder="Per esempio: Borraccia blu"
          placeholderTextColor={C.muted}
          style={styles.input}
          maxLength={24}
          accessibilityLabel="Nome del contenitore"
          returnKeyType="done"
        />
      </View>
      <View>
        <T style={styles.label}>Forma</T>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {TYPES.map((t) => {
            const on = value.type === t;
            return (
              <PressableScale
                key={t}
                onPress={() => {
                  // cambiando forma, se il nome era quello predefinito segue la forma
                  const generic = Object.values(VESSEL_LABEL).includes(value.name);
                  const ml = sizesFor(t).includes(value.ml) ? value.ml : SIZES[t][Math.min(1, SIZES[t].length - 1)];
                  onChange({ ...value, type: t, ml, name: generic || !value.name ? VESSEL_LABEL[t] : value.name });
                }}
                scaleTo={0.94}
                accessibilityLabel={VESSEL_LABEL[t]}
                accessibilityState={{ selected: on }}
              >
                <View style={[styles.type, on && styles.typeOn]}>
                  <DrinkArt name={VESSEL_ART[t]} size={34} />
                  <T style={[styles.typeText, on && { color: C.dot }]}>{VESSEL_LABEL[t]}</T>
                </View>
              </PressableScale>
            );
          })}
        </ScrollView>
      </View>
      <View>
        <T style={styles.label}>Quanto contiene</T>
        <View style={styles.chips}>
          {sizes.map((o) => {
            const on = value.ml === o;
            return (
              <PressableScale key={o} onPress={() => {
                const type = isBottle(value.type) ? bottleType(o) : value.type;
                const generic = Object.values(VESSEL_LABEL).includes(value.name);
                onChange({ ...value, ml: o, type, name: generic ? VESSEL_LABEL[type] : value.name });
              }} scaleTo={0.92} accessibilityState={{ selected: on }}>
                <View style={[styles.chip, on && styles.chipOn]}>
                  <T style={[styles.chipText, on && { color: C.white }]}>{capacityLabel(o)}</T>
                </View>
              </PressableScale>
            );
          })}
        </View>
        <T style={styles.hint}>Di solito è scritto sull’etichetta o sul fondo. Corrisponde a circa {glassPhrase(value.ml)}.</T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontFamily: F.semibold, fontSize: 14, color: C.inkSoft, marginBottom: 8 },
  input: { height: 50, borderRadius: 16, paddingHorizontal: 16, backgroundColor: 'rgba(11,18,22,0.05)', fontFamily: F.medium, fontSize: 17, color: C.ink },
  type: { width: 92, height: 82, borderRadius: 20, alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: 'rgba(11,18,22,0.05)', borderWidth: 2, borderColor: 'transparent' },
  typeOn: { backgroundColor: C.white, borderColor: C.dot },
  typeText: { fontFamily: F.semibold, fontSize: 12, color: C.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 16, height: 40, borderRadius: 20, backgroundColor: 'rgba(11,18,22,0.06)', justifyContent: 'center' },
  chipOn: { backgroundColor: C.ink },
  chipText: { fontFamily: F.semibold, fontSize: 15, color: C.ink },
  hint: { fontFamily: F.regular, fontSize: 13, color: C.muted, marginTop: 8, lineHeight: 18 },
});
