import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '@/components/Backdrop';
import { Toggle } from '@/components/Controls';
import { Glass } from '@/components/Glass';
import { Icon } from '@/components/Icons';
import { Bottles, CALCULATING_MS, Calculating, Wordmark } from '@/components/OnboardingParts';
import { PressableScale } from '@/components/PressableScale';
import { Reveal } from '@/components/Reveal';
import { T } from '@/components/Typo';
import { useCountUp } from '@/components/useCountUp';
import { useRepeatPress } from '@/components/useRepeatPress';
import { Water } from '@/components/Water';
import { Activity, ACTIVITIES, computeGoal, Needs, NEEDS } from '@/lib/goal';
import { DEFAULT_SETTINGS } from '@/lib/model';
import { dur, ease, stagger } from '@/lib/motion';
import { formatInterval, sipPlan } from '@/lib/plan';
import { askNotificationPermission } from '@/lib/reminders';
import { useSipp } from '@/lib/store';
import { C, F } from '@/lib/theme';

/** Livello dell'acqua per passo: 0 benvenuto, 1 peso, 2 attività, 3 esigenze, 4 calcolo, 5 obiettivo. */
const LEVELS = [0.2, 0.3, 0.4, 0.5, 1.06, 0.22];
const DOTS = 5;
const STEP_DELAY = 200; // l'acqua parte poco dopo il cambio di contenuto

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
    const target = levelFor(LEVELS[step]);
    if (step === 4) {
      // calcolo: riempie lo schermo con un movimento continuo
      surface.value = withDelay(STEP_DELAY, withTiming(target, { duration: CALCULATING_MS - STEP_DELAY, easing: ease.inOut }));
      return;
    }
    // ogni passo: breve attesa, salita morbida, supera appena il livello e rimbalza
    const from = surface.get();
    const delta = target - from;
    const over = Math.min(Math.max(Math.abs(delta) * 0.05, 6), 16) * Math.sign(delta);
    surface.value = withDelay(
      step === 0 ? 150 : STEP_DELAY,
      withSequence(
        withTiming(target + over, { duration: step === 0 ? 1600 : 1200, easing: Easing.bezier(0.33, 0.05, 0.25, 1) }),
        withSpring(target, { duration: 900, dampingRatio: 0.36 })
      )
    );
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

  // il calcolo passa da solo al risultato
  useEffect(() => {
    if (step !== 4) return;
    const t = setTimeout(() => go(5), CALCULATING_MS);
    return () => clearTimeout(t);
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  const finish = async (reminders: boolean) => {
    if (reminders) await askNotificationPermission();
    updateSettings({ onboarded: true, weightKg: weight, activity, needs, reminders, manualGoal: null });
    router.replace('/');
  };

  const minus = useRepeatPress(() => setWeight((w) => Math.max(30, w - 1)));
  const plus = useRepeatPress(() => setWeight((w) => Math.min(200, w + 1)));
  const plan = sipPlan(goal.total, DEFAULT_SETTINGS);
  const contentTop = insets.top + 64;

  return (
    <View style={styles.root} onLayout={(e: LayoutChangeEvent) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      <Backdrop />
      <Water width={size.w} height={size.h} surface={surface} />

      {/* avanzamento (nascosto sul benvenuto) */}
      {step > 0 && step !== 4 ? (
        <View style={[styles.dots, { top: insets.top + 20 }]}>
          {Array.from({ length: DOTS }, (_, i) => {
            const at = Math.min(step - 1, DOTS - 1);
            return <Dot key={i} active={i === at} done={i < at} />;
          })}
        </View>
      ) : null}

      <Animated.View style={[styles.content, { top: step === 0 ? size.h * 0.28 : contentTop }, contentStyle]} key={step}>
        {step === 0 && (
          <View>
            <Wordmark size={Math.min(size.w * 0.27, 112)} />
            <Reveal delay={900}>
              <T variant="headline" size={24} style={{ marginTop: 18, lineHeight: 30, letterSpacing: -0.4 }}>
                Bevi meglio, un sorso alla volta.
              </T>
            </Reveal>
            <Reveal delay={1000}>
              <T variant="body" size={16} style={{ marginTop: 10, lineHeight: 23, maxWidth: 330 }}>
                Il tuo obiettivo d’acqua su misura, promemoria al momento giusto e i tuoi progressi giorno dopo giorno.
              </T>
            </Reveal>
          </View>
        )}

        {step === 1 && (
          <>
            <Reveal delay={stagger}>
              <T variant="title" size={44} style={{ lineHeight: 48 }} dot>
                Il tuo peso
              </T>
            </Reveal>
            <Reveal delay={stagger * 2}>
              <T variant="body" style={{ marginTop: 10 }}>
                Usato solo per calcolare il fabbisogno giornaliero.
              </T>
            </Reveal>
            <Reveal delay={stagger * 3} style={styles.weightRow}>
              <BigButton icon="minus" handlers={minus} />
              <View style={{ alignItems: 'center', flex: 1 }}>
                <T variant="display" size={96} style={{ lineHeight: 100 }}>
                  {weight}
                </T>
                <T variant="label">chilogrammi</T>
              </View>
              <BigButton icon="plus" handlers={plus} />
            </Reveal>
            <Reveal delay={stagger * 4}>
              <T variant="label" size={10} style={{ textAlign: 'center', marginTop: 18 }}>
                Tieni premuto per scorrere più veloce
              </T>
            </Reveal>
          </>
        )}

        {step === 2 && (
          <>
            <Reveal delay={stagger}>
              <T variant="title" size={44} style={{ lineHeight: 48 }} dot>
                Livello di attività
              </T>
            </Reveal>
            <Reveal delay={stagger * 2}>
              <T variant="body" style={{ marginTop: 10 }}>
                Considera una settimana tipo.
              </T>
            </Reveal>
            <View style={{ marginTop: 22, gap: 10 }}>
              {ACTIVITIES.map((a, i) => {
                const on = activity === a.key;
                return (
                  <Reveal key={a.key} delay={stagger * (3 + i)}>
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
                        <View style={[styles.radio, on && styles.radioOn]}>{on ? <View style={styles.radioDot} /> : null}</View>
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
            <Reveal delay={stagger}>
              <T variant="title" size={44} style={{ lineHeight: 48 }} dot>
                Esigenze particolari
              </T>
            </Reveal>
            <Reveal delay={stagger * 2}>
              <T variant="body" style={{ marginTop: 10 }}>
                Facoltativo. Ognuna aumenta il fabbisogno giornaliero.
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
                        {n.hint}
                      </T>
                    </View>
                    <Toggle value={needs[n.key]} onChange={(v) => setNeeds({ ...needs, [n.key]: v })} />
                  </View>
                ))}
              </Glass>
            </Reveal>
          </>
        )}

        {step === 4 && (
          <View style={{ marginTop: size.h * 0.5 - contentTop - 50 }}>
            <Calculating surface={surface} centerY={size.h * 0.5} />
          </View>
        )}

        {step === 5 && <GoalReveal goal={goal.total} glasses={plan.count} interval={formatInterval(plan.intervalMin)} />}
      </Animated.View>

      {/* azioni */}
      {step !== 4 ? (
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
                  <T style={styles.primaryText}>{step === 0 ? 'Inizia' : step === 3 ? 'Calcola il mio obiettivo' : 'Continua'}</T>
                </View>
              </PressableScale>
            </View>
          ) : (
            <Reveal delay={1500}>
              <PressableScale onPress={() => finish(true)} haptic="medium">
                <View style={styles.primary}>
                  <Icon name="bell" size={18} color={C.white} />
                  <T style={styles.primaryText}>Attiva i promemoria</T>
                </View>
              </PressableScale>
              <PressableScale onPress={() => finish(false)} haptic="light" style={{ alignItems: 'center', paddingVertical: 14 }}>
                <T style={[styles.primaryText, { color: C.white, opacity: 0.9 }]}>Non ora</T>
              </PressableScale>
            </Reveal>
          )}
        </View>
      ) : null}
    </View>
  );
}

/** Obiettivo raccontato in bottiglie da 1 litro, con l'invito ai promemoria. */
function GoalReveal({ goal, glasses, interval }: { goal: number; glasses: number; interval: string }) {
  const shown = useCountUp(goal / 1000, 1200, { startFrom: 0, firstDuration: 1200, firstDelay: 200 });
  const bottles = Math.ceil(goal / 1000 - 0.04);
  return (
    <>
      <Reveal delay={stagger}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
          <T variant="display" size={88} style={{ lineHeight: 92 }}>
            {shown.toFixed(1).replace('.', ',')}
          </T>
          <T variant="headline" size={24} style={{ marginLeft: 8, marginBottom: 14 }}>
            litri al giorno
          </T>
        </View>
      </Reveal>
      <Reveal delay={stagger * 3} style={{ marginTop: 22 }}>
        <Bottles goal={goal} />
        <T variant="label" style={{ marginTop: 12 }}>
          Circa {bottles} {bottles === 1 ? 'bottiglia' : 'bottiglie'} da 1 litro
        </T>
      </Reveal>
      <Reveal delay={1300} style={{ marginTop: 24 }}>
        <Glass radius={24} style={styles.remind}>
          <View style={styles.bell}>
            <Icon name="bell" size={20} color={C.white} />
          </View>
          <View style={{ flex: 1 }}>
            <T variant="headline" size={16}>
              Ci pensiamo noi a ricordartelo
            </T>
            <T variant="body" size={13} color={C.muted} style={{ lineHeight: 18, marginTop: 2 }}>
              {glasses} bicchieri al giorno, uno ogni {interval}.
            </T>
          </View>
        </Glass>
      </Reveal>
    </>
  );
}

function BigButton({ icon, handlers }: { icon: 'plus' | 'minus'; handlers: { onPressIn: () => void; onPressOut: () => void } }) {
  return (
    <PressableScale {...handlers} haptic="none" scaleTo={0.86} accessibilityLabel={icon === 'plus' ? 'Aumenta' : 'Diminuisci'}>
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
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: 'rgba(11,18,22,0.2)', alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderColor: C.white },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: C.white },
  needRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16 },
  needBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(11,18,22,0.1)' },
  actions: { position: 'absolute', left: 24, right: 24 },
  back: { width: 58, height: 58, alignItems: 'center', justifyContent: 'center' },
  primary: { height: 58, borderRadius: 999, backgroundColor: C.ink, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  primaryText: { fontFamily: F.semibold, fontSize: 17, color: C.white },
  remind: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  bell: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.dot, alignItems: 'center', justifyContent: 'center' },
});
