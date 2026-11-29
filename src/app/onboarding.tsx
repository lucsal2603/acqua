import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Animated, { SharedValue, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '@/components/Backdrop';
import { Toggle } from '@/components/Controls';
import { Glass } from '@/components/Glass';
import { Icon } from '@/components/Icons';
import { PressableScale } from '@/components/PressableScale';
import { Reveal } from '@/components/Reveal';
import { T } from '@/components/Typo';
import { useCountUp } from '@/components/useCountUp';
import { Water } from '@/components/Water';
import { WaterText } from '@/components/WaterText';
import { ml } from '@/lib/format';
import { Activity, ACTIVITIES, computeGoal, Needs, NEEDS } from '@/lib/goal';
import { dur, ease, stagger } from '@/lib/motion';
import { askNotificationPermission } from '@/lib/reminders';
import { formatInterval, sipPlan } from '@/lib/plan';
import { DEFAULT_SETTINGS } from '@/lib/model';
import { useSipp } from '@/lib/store';
import { C, F } from '@/lib/theme';

const LEVELS = [0.2, 0.3, 0.42, 0.52, 0.6];

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const { updateSettings } = useSipp();
  const [step, setStep] = useState(0);
  const [weight, setWeight] = useState(70);
  const [activity, setActivity] = useState<Activity>('leggero');
  const [needs, setNeeds] = useState<Needs>({ caldo: false, gravidanza: false, allattamento: false });
  const [size, setSize] = useState({ w: 390, h: 844 });
  const goal = computeGoal(weight, activity, needs);

  const topLimit = insets.top + 40;
  const levelFor = (p: number) => size.h - (size.h - topLimit) * p;
  const surface = useSharedValue(size.h);
  useEffect(() => {
    surface.value = withTiming(levelFor(LEVELS[step]), { duration: step === 0 ? 1800 : dur.level + 200, easing: ease.soft });
  }, [step, size.h]); // eslint-disable-line react-hooks/exhaustive-deps

  // uscita del contenuto prima del cambio passo
  const fade = useSharedValue(1);
  const contentStyle = useAnimatedStyle(() => ({ opacity: fade.value, transform: [{ translateY: (1 - fade.value) * -10 }] }));
  const go = (next: number) => {
    fade.set(withTiming(0, { duration: 180, easing: ease.out }));
    setTimeout(() => {
      setStep(next);
      fade.set(1);
    }, 190);
  };

  const finish = async (reminders: boolean) => {
    if (reminders) await askNotificationPermission();
    updateSettings({ onboarded: true, weightKg: weight, activity, needs, reminders, manualGoal: null });
    router.replace('/');
  };

  const contentTop = insets.top + 64;

  return (
    <View style={styles.root} onLayout={(e: LayoutChangeEvent) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      <Backdrop />
      <Water width={size.w} height={size.h} surface={surface} />

      {/* avanzamento */}
      <View style={[styles.dots, { top: insets.top + 20 }]}>
        {LEVELS.map((_, i) => (
          <Dot key={i} active={i === step} done={i < step} />
        ))}
      </View>

      <Animated.View style={[styles.content, { top: contentTop }, contentStyle]} key={step}>
        {step === 0 && (
          <>
            <Reveal>
              <T variant="label" color={C.dot}>
                Benvenuto in Sipp
              </T>
            </Reveal>
            <Reveal delay={stagger * 2}>
              <T variant="display" size={64} style={{ marginTop: 14, lineHeight: 66 }}>
                Un sorso{'\n'}alla volta<T variant="display" size={64} color={C.dot}>.</T>
              </T>
            </Reveal>
            <Reveal delay={stagger * 4}>
              <T variant="body" size={17} style={{ marginTop: 20, lineHeight: 25, maxWidth: 330 }}>
                Un obiettivo su misura per te, promemoria che arrivano solo quando servono e piccoli traguardi da collezionare.
              </T>
            </Reveal>
          </>
        )}

        {step === 1 && (
          <>
            <Reveal>
              <T variant="label">1 · Il tuo corpo</T>
            </Reveal>
            <Reveal delay={stagger}>
              <T variant="title" size={44} style={{ marginTop: 12, lineHeight: 48 }}>
                Quanto pesi<T variant="title" size={44} color={C.dot}>?</T>
              </T>
            </Reveal>
            <Reveal delay={stagger * 2}>
              <T variant="body" style={{ marginTop: 10 }}>
                Serve solo a calcolare il tuo fabbisogno.
              </T>
            </Reveal>
            <Reveal delay={stagger * 3} style={styles.weightRow}>
              <BigButton icon="minus" onPress={() => setWeight((w) => Math.max(30, w - 1))} />
              <View style={{ alignItems: 'center', flex: 1 }}>
                <Counter value={weight} />
                <T variant="label">chilogrammi</T>
              </View>
              <BigButton icon="plus" onPress={() => setWeight((w) => Math.min(200, w + 1))} />
            </Reveal>
          </>
        )}

        {step === 2 && (
          <>
            <Reveal>
              <T variant="label">2 · Movimento</T>
            </Reveal>
            <Reveal delay={stagger}>
              <T variant="title" size={44} style={{ marginTop: 12, lineHeight: 48 }}>
                Quanto ti{'\n'}muovi<T variant="title" size={44} color={C.dot}>?</T>
              </T>
            </Reveal>
            <View style={{ marginTop: 24, gap: 10 }}>
              {ACTIVITIES.map((a, i) => {
                const on = activity === a.key;
                return (
                  <Reveal key={a.key} delay={stagger * (2 + i)}>
                    <PressableScale onPress={() => setActivity(a.key)} scaleTo={0.97}>
                      <Glass radius={22} style={styles.option}>
                        {on ? <View style={styles.optionOn} /> : null}
                        <View style={{ flex: 1 }}>
                          <T variant="headline" size={17} color={on ? C.white : C.ink}>
                            {a.label}
                          </T>
                          <T variant="body" size={13} color={on ? 'rgba(255,255,255,0.7)' : C.muted}>
                            {a.hint}
                          </T>
                        </View>
                        <T variant="label" color={on ? C.white : C.muted}>
                          {a.extra ? `+${a.extra} ml` : '—'}
                        </T>
                      </Glass>
                    </PressableScale>
                  </Reveal>
                );
              })}
            </View>
          </>
        )}

        {step === 3 && (
          <>
            <Reveal>
              <T variant="label">3 · Esigenze</T>
            </Reveal>
            <Reveal delay={stagger}>
              <T variant="title" size={44} style={{ marginTop: 12, lineHeight: 48 }}>
                Qualcosa da{'\n'}sapere<T variant="title" size={44} color={C.dot}>?</T>
              </T>
            </Reveal>
            <Reveal delay={stagger * 2}>
              <T variant="body" style={{ marginTop: 10 }}>
                Facoltativo. Puoi cambiarlo quando vuoi.
              </T>
            </Reveal>
            <Reveal delay={stagger * 3} style={{ marginTop: 22 }}>
              <Glass radius={24} style={{ paddingHorizontal: 18 }}>
                {NEEDS.map((n, i) => (
                  <View key={n.key} style={[styles.needRow, i > 0 && styles.needBorder]}>
                    <View style={{ flex: 1 }}>
                      <T variant="headline" size={17}>
                        {n.label}
                      </T>
                      <T variant="body" size={13} color={C.muted}>
                        +{n.extra} ml al giorno
                      </T>
                    </View>
                    <Toggle value={needs[n.key]} onChange={(v) => setNeeds({ ...needs, [n.key]: v })} />
                  </View>
                ))}
              </Glass>
            </Reveal>
          </>
        )}

        {step === 4 && <GoalReveal goal={goal.total} breakdown={goal} surface={surface} offsetY={0} />}
      </Animated.View>

      {/* azioni */}
      <View style={[styles.actions, { bottom: insets.bottom + 24 }]}>
        {step < 4 ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {step > 0 ? (
              <PressableScale onPress={() => go(step - 1)} scaleTo={0.9}>
                <Glass radius={999} interactive style={styles.back}>
                  <Icon name="chevronLeft" size={22} />
                </Glass>
              </PressableScale>
            ) : null}
            <PressableScale outerStyle={{ flex: 1 }} onPress={() => go(step + 1)} haptic="medium">
              <View style={styles.primary}>
                <T style={styles.primaryText}>{step === 0 ? 'Iniziamo' : step === 3 ? 'Calcola il mio obiettivo' : 'Continua'}</T>
              </View>
            </PressableScale>
          </View>
        ) : (
          <>
            <PressableScale onPress={() => finish(true)} haptic="medium">
              <View style={styles.primary}>
                <Icon name="bell" size={18} color={C.white} />
                <T style={styles.primaryText}>Attiva i promemoria</T>
              </View>
            </PressableScale>
            <PressableScale onPress={() => finish(false)} haptic="light" style={{ alignItems: 'center', paddingVertical: 14 }}>
              <T style={[styles.primaryText, { color: C.white, opacity: 0.9 }]}>Più tardi</T>
            </PressableScale>
          </>
        )}
      </View>
    </View>
  );
}

function GoalReveal({ goal, breakdown, surface, offsetY }: { goal: number; breakdown: { base: number; activity: number; needs: number }; surface: SharedValue<number>; offsetY: number }) {
  const shown = useCountUp(goal, 1400);
  // funzione (non componente) per non rimontare il testo a ogni fotogramma del contatore
  const w = (children: React.ReactNode, style: object, dry: string = C.ink, wet: string = C.white) => (
    <WaterText surface={surface} offsetY={offsetY} dry={dry} wet={wet} style={style}>
      {children}
    </WaterText>
  );
  return (
    <>
      <Reveal>
        {w('IL TUO OBIETTIVO', styles.label, C.muted, 'rgba(255,255,255,0.85)')}
      </Reveal>
      <Reveal delay={stagger * 2}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 10 }}>
          {w(ml(shown), styles.goalNumber)}
          {w('ml', styles.goalUnit)}
        </View>
      </Reveal>
      <Reveal delay={stagger * 4}>
        {w(
          `Ogni giorno: un sorso da circa ${sipPlan(goal, DEFAULT_SETTINGS).sipMl} ml ogni ${formatInterval(sipPlan(goal, DEFAULT_SETTINGS).intervalMin)}. Ti avvisiamo noi.`,
          styles.goalBody,
          C.inkSoft,
          'rgba(255,255,255,0.92)'
        )}
      </Reveal>
      <Reveal delay={stagger * 6} style={{ marginTop: 22 }}>
        <Glass radius={22} style={{ padding: 16, gap: 8 }}>
          {[
            ['Base · peso × 33 ml', ml(breakdown.base)],
            ['Attività fisica', `+${ml(breakdown.activity)}`],
            ['Esigenze', `+${ml(breakdown.needs)}`],
          ].map(([k, v]) => (
            <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <T variant="label" color={C.inkSoft}>
                {k}
              </T>
              <T variant="label" color={C.ink}>
                {v}
              </T>
            </View>
          ))}
        </Glass>
      </Reveal>
    </>
  );
}

function Counter({ value }: { value: number }) {
  const v = Math.round(useCountUp(value, 300));
  return (
    <T variant="display" size={96} style={{ lineHeight: 100 }}>
      {v}
    </T>
  );
}

function BigButton({ icon, onPress }: { icon: 'plus' | 'minus'; onPress: () => void }) {
  return (
    <PressableScale onPress={onPress} scaleTo={0.86}>
      <Glass radius={999} interactive style={{ width: 58, height: 58, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={24} />
      </Glass>
    </PressableScale>
  );
}

function Dot({ active, done }: { active: boolean; done: boolean }) {
  const w = useSharedValue(active ? 22 : 6);
  useEffect(() => {
    w.value = withTiming(active ? 22 : 6, { duration: dur.base, easing: ease.soft });
  }, [active, w]);
  const a = useAnimatedStyle(() => ({ width: w.value }));
  return <Animated.View style={[styles.dot, a, { backgroundColor: active ? C.ink : done ? C.dot : 'rgba(11,18,22,0.15)' }]} />;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.paper, overflow: 'hidden' },
  dots: { position: 'absolute', left: 24, flexDirection: 'row', gap: 6 },
  dot: { height: 6, borderRadius: 3 },
  content: { position: 'absolute', left: 24, right: 24 },
  weightRow: { flexDirection: 'row', alignItems: 'center', marginTop: 36 },
  option: { flexDirection: 'row', alignItems: 'center', padding: 16, minHeight: 68 },
  optionOn: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 22, backgroundColor: C.ink },
  needRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16 },
  needBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(11,18,22,0.1)' },
  actions: { position: 'absolute', left: 24, right: 24 },
  back: { width: 58, height: 58, alignItems: 'center', justifyContent: 'center' },
  primary: { height: 58, borderRadius: 999, backgroundColor: C.ink, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  primaryText: { fontFamily: F.semibold, fontSize: 17, color: C.white },
  label: { fontFamily: F.mono, fontSize: 11, letterSpacing: 0.9 },
  goalNumber: { fontFamily: F.heavy, fontSize: 92, letterSpacing: -4, lineHeight: 96 },
  goalUnit: { fontFamily: F.semibold, fontSize: 24, marginLeft: 6, marginBottom: 14 },
  goalBody: { fontFamily: F.regular, fontSize: 17, lineHeight: 25, marginTop: 12, maxWidth: 330 },
});
