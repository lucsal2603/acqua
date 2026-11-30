import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { BEVERAGES, bev, bevArt, caffeineOf, DrinkKind, glassPhrase, portionArt } from '@/lib/drinks';
import { hhmm } from '@/lib/format';
import type { Drink } from '@/lib/model';
import { C, F } from '@/lib/theme';
import { DrinkArt } from './DrinkArt';
import { Icon } from './Icons';
import { PressableScale } from './PressableScale';
import { Sheet } from './Sheets';
import { T } from './Typo';
import { useRepeatPress } from './useRepeatPress';

const MIN = 60_000;
const WATER_SIZES = [{ key: 'bicchiere', ml: 250 }, { key: 'bottiglietta', ml: 500 }, { key: 'borraccia', ml: 750 }, { key: 'bottiglia', ml: 1000 }];

/**
 * Aggiungere una bevuta a posteriori o modificarne una: bevanda, quantità e orario.
 * `initialT` arriva da chi apre il pannello (l'orologio non si legge durante il render).
 */
export function EntrySheet({
  open,
  bottom,
  dayStart,
  maxT,
  drink,
  initialT,
  onClose,
  onSave,
  onDelete,
}: {
  open: boolean;
  bottom: number;
  /** mezzanotte del giorno (ms) */
  dayStart: number;
  /** orario massimo consentito (adesso, se è oggi) */
  maxT: number;
  drink: Drink | null;
  initialT: number;
  onClose: () => void;
  onSave: (d: { ml: number; kind?: DrinkKind; t: number }) => void;
  onDelete?: () => void;
}) {
  const [kind, setKind] = useState<DrinkKind>(drink?.kind ?? 'acqua');
  const [mlv, setMl] = useState(drink?.ml ?? 250);
  const [t, setT] = useState(drink?.t ?? initialT);
  // valori correnti letti al volo durante la pressione prolungata
  const cur = useRef({ ml: mlv, t });
  useEffect(() => {
    cur.current = { ml: mlv, t };
  }, [mlv, t]);
  const setMlC = (v: number) => {
    const n = Math.max(10, Math.min(3000, v));
    cur.current.ml = n;
    setMl(n);
  };
  const lastMinute = Math.min(dayStart + 24 * 60 * MIN - MIN, maxT);
  const setTC = (v: number) => {
    const n = Math.max(dayStart, Math.min(lastMinute, v));
    cur.current.t = n;
    setT(n);
  };
  const mMinus = useRepeatPress(() => setMlC(cur.current.ml - 50));
  const mPlus = useRepeatPress(() => setMlC(cur.current.ml + 50));
  const tMinus = useRepeatPress(() => setTC(cur.current.t - 15 * MIN));
  const tPlus = useRepeatPress(() => setTC(cur.current.t + 15 * MIN));

  const fix = drink?.src === 'fix';
  const b = bev(kind);
  const presets = kind === 'acqua' ? WATER_SIZES.map((w) => ({ key: w.key, ml: w.ml, label: w.key[0].toUpperCase() + w.key.slice(1) })) : b.portions.map((p) => ({ key: p.key, ml: p.ml, label: p.label }));
  const caf = caffeineOf(mlv, kind);

  return (
    <Sheet
      open={open}
      bottom={bottom}
      onClose={onClose}
      title={
        <T variant="title" size={26} style={{ lineHeight: 30 }}>
          {fix ? 'Correzione' : drink ? 'Modifica' : 'Aggiungi'}
          <T variant="title" size={26} color={C.dot}>.</T>
        </T>
      }
    >
      {fix && drink ? (
        <T variant="body" size={15} style={{ marginBottom: 8 }}>
          Hai corretto il totale di questo giorno: {drink.ml > 0 ? 'aggiunti' : 'tolti'} circa {glassPhrase(Math.abs(drink.ml))}. Puoi eliminarla se non serve più.
        </T>
      ) : (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ marginHorizontal: -20, flexGrow: 0 }}>
            <View style={{ width: 12 }} />
            {BEVERAGES.map((x) => {
              const on = x.key === kind;
              return (
                <PressableScale
                  key={x.key}
                  onPress={() => {
                    setKind(x.key);
                    if (x.key !== kind) setMl(x.key === 'acqua' ? 250 : x.portions[0].ml);
                  }}
                  scaleTo={0.94}
                  accessibilityLabel={x.label}
                  accessibilityState={{ selected: on }}
                >
                  <View style={[styles.bev, on && styles.bevOn]}>
                    <DrinkArt name={bevArt(x.key)} size={32} />
                    <T style={[styles.bevText, on && { color: C.dot }]} numberOfLines={1}>
                      {x.label}
                    </T>
                  </View>
                </PressableScale>
              );
            })}
            <View style={{ width: 12 }} />
          </ScrollView>

          <View style={styles.chips}>
            {presets.map((p) => {
              const on = p.ml === mlv;
              return (
                <PressableScale key={p.key} onPress={() => setMl(p.ml)} scaleTo={0.94} accessibilityState={{ selected: on }}>
                  <View style={[styles.chip, on && styles.chipOn]}>
                    <DrinkArt name={portionArt(kind, p.key)} size={22} />
                    <T style={[styles.chipText, on && { color: C.white }]}>{p.label}</T>
                  </View>
                </PressableScale>
              );
            })}
          </View>

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <T variant="headline" size={16}>
                Quantità
              </T>
              <T variant="body" size={13} color={C.muted}>
                {kind === 'acqua' ? `circa ${glassPhrase(mlv)}, ${mlv} ml` : `${mlv} ml${caf ? `, caffeina ${caf} mg` : ''}`}
              </T>
            </View>
            <Round icon="minus" handlers={mMinus} label="Meno" />
            <Round icon="plus" handlers={mPlus} label="Di più" />
          </View>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <T variant="headline" size={16}>
                Orario
              </T>
              <T variant="body" size={13} color={C.muted}>
                {hhmm(t)}
              </T>
            </View>
            <Round icon="minus" handlers={tMinus} label="Un quarto d’ora prima" />
            <Round icon="plus" handlers={tPlus} label="Un quarto d’ora dopo" />
          </View>
        </>
      )}

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
        {drink && onDelete ? (
          <PressableScale outerStyle={{ flex: 1 }} onPress={onDelete} scaleTo={0.96}>
            <View style={[styles.btn, { backgroundColor: 'rgba(224,64,64,0.1)' }]}>
              <T style={[styles.btnText, { color: C.danger }]}>Elimina</T>
            </View>
          </PressableScale>
        ) : null}
        {!fix ? (
          <PressableScale outerStyle={{ flex: 1.5 }} onPress={() => onSave({ ml: mlv, kind: kind === 'acqua' ? undefined : kind, t })} haptic="medium">
            <View style={[styles.btn, { backgroundColor: C.dot }]}>
              <T style={[styles.btnText, { color: C.white }]}>{drink ? 'Salva' : 'Aggiungi'}</T>
            </View>
          </PressableScale>
        ) : null}
      </View>
    </Sheet>
  );
}

function Round({ icon, handlers, label }: { icon: 'plus' | 'minus'; handlers: { onPressIn: () => void; onPressOut: () => void; onPress: () => void }; label: string }) {
  return (
    <PressableScale {...handlers} haptic="none" scaleTo={0.86} accessibilityLabel={label} hitSlop={4}>
      <View style={[styles.round, icon === 'plus' && { backgroundColor: C.dot }]}>
        <Icon name={icon} size={18} color={icon === 'plus' ? C.white : C.dot} stroke={2.2} />
      </View>
    </PressableScale>
  );
}

/** Riga del registro: tutta toccabile per modificare. */
export function EntryRow({ children, onPress, label }: { children: React.ReactNode; onPress: () => void; label: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [{ opacity: pressed ? 0.6 : 1 }]}>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bev: { width: 80, height: 74, borderRadius: 20, alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: 'rgba(11,18,22,0.05)', borderWidth: 2, borderColor: 'transparent' },
  bevOn: { backgroundColor: C.white, borderColor: C.dot },
  bevText: { fontFamily: F.semibold, fontSize: 12, color: C.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: 8, paddingRight: 14, height: 40, borderRadius: 20, backgroundColor: 'rgba(11,18,22,0.06)' },
  chipOn: { backgroundColor: C.ink },
  chipText: { fontFamily: F.semibold, fontSize: 14, color: C.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16 },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(10,149,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  btn: { height: 56, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontFamily: F.semibold, fontSize: 17 },
});
