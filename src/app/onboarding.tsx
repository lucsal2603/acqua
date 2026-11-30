import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { LayoutChangeEvent, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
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
import { capacityLabel, SIZES } from '@/components/ContainerForm';
import { DrinkArt } from '@/components/DrinkArt';
import { Activity, ACTIVITIES, computeGoal, Needs, NEEDS, RESTRICTION_NOTE, Sex, SEXES } from '@/lib/goal';
import { glassPhrase } from '@/lib/drinks';
import { blankContainer, Container, DEFAULT_SETTINGS, DrinkStyle, QuickKey, VESSEL_ART } from '@/lib/model';
import { dur, ease, stagger } from '@/lib/motion';
import { formatInterval, sipPlan } from '@/lib/plan';
import { askNotificationPermission } from '@/lib/reminders';
import { useSipp } from '@/lib/store';
import { C, F } from '@/lib/theme';

type Step = 'welcome' | 'style' | 'containers' | 'weight' | 'profile' | 'manual' | 'activity' | 'needs' | 'calc' | 'goal';

/** Livello dell'acqua per passo: sale un poco a ogni domanda, riempie lo schermo durante il calcolo. */
const LEVELS: Record<Step, number> = { welcome: 0.2, style: 0.26, containers: 0.32, weight: 0.36, profile: 0.4, manual: 0.44, activity: 0.44, needs: 0.5, calc: 1.06, goal: 0.22 };
const STEP_DELAY = 200; // l'acqua parte poco dopo il cambio di contenuto

const STYLES: { key: DrinkStyle; label: string; hint: string; art: 'glass' | 'bottle' | 'flask' | 'waterMug' }[] = [
  { key: 'bicchiere', label: 'Con il bicchiere', hint: 'A casa, al lavoro, a tavola', art: 'glass' },
  { key: 'sorsi', label: 'Dalla bottiglia, a piccoli sorsi', hint: 'La bottiglietta sempre a portata', art: 'bottle' },
  { key: 'borraccia', label: 'Con la borraccia', hint: 'La riempio e la porto con me', art: 'flask' },
  { key: 'misto', label: 'Un po’ di tutto', hint: 'Dipende dalla giornata', art: 'waterMug' },
];

/** Contenitori proposti in base a come bevi. */
function draftsFor(style: DrinkStyle[]): Container[] {
  const out: Container[] = [];
  if (style.includes('borraccia') || style.includes('misto')) out.push(blankContainer('borraccia', 750, 'Borraccia'));
  if (style.includes('sorsi')) out.push(blankContainer('bottiglietta', 500, 'Bottiglia'));
  return out;
}

/** Oggetti rapidi in Oggi: pochi, perché i tuoi contenitori vengono prima. */
function quickFor(style: DrinkStyle[], containers: number): QuickKey[] {
  if (containers) return ['sorso', 'bicchiere', 'bottiglietta'];
  if (style.length === 1 && style[0] === 'bicchiere') return ['sorso', 'bicchiere', 'tazza', 'bottiglietta'];
  return DEFAULT_SETTINGS.quickShown;
}

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const { updateSettings } = useSipp();
  const [step, setStep] = useState<Step>('welcome');
  const [style, setStyle] = useState<DrinkStyle[]>([]);
  const [drafts, setDrafts] = useState<Container[]>([]);
  const [sex, setSex] = useState<Sex>('nd');
  const [weight, setWeight] = useState(70);
  const [weightGiven, setWeightGiven] = useState(true);
  const [manual, setManual] = useState<number | null>(null);
  const [activity, setActivity] = useState<Activity>('leggero');
  const [needs, setNeeds] = useState<Needs>({ caldo: false, gravidanza: false, allattamento: false });
  const [size, setSize] = useState({ w: 390, h: 844 });
  const computed = computeGoal({ sex, weightKg: weightGiven ? weight : null, activity, needs });
  const goalMl = manual ?? computed.total;

  const flow: Step[] = [
    'welcome',
    'style',
    ...(drafts.length ? (['containers'] as Step[]) : []),
    'weight',
    // senza peso si chiede il profilo per la base EFSA
    ...(weightGiven ? [] : (['profile'] as Step[])),
    ...(manual !== null ? (['manual'] as Step[]) : (['activity', 'needs', 'calc'] as Step[])),
    'goal',
  ];
  const questions: Step[] = flow.filter((x) => x !== 'welcome' && x !== 'calc' && x !== 'goal');

  const topLimit = insets.top + 40;
  const levelFor = (p: number) => size.h - (size.h - topLimit) * p;
  const surface = useSharedValue(size.h);
  useEffect(() => {
    const target = levelFor(LEVELS[step]);
    if (step === 'calc') {
      // calcolo: riempie lo schermo con un movimento continuo
      surface.value = withDelay(STEP_DELAY, withTiming(target, { duration: CALCULATING_MS - STEP_DELAY, easing: ease.inOut }));
      return;
    }
    // ogni passo: breve attesa, poi l'acqua si sposta e si ferma morbida sul livello (senza rimbalzo)
    surface.value = withDelay(
      step === 'welcome' ? 150 : STEP_DELAY,
      withTiming(target, { duration: step === 'welcome' ? 1600 : 1300, easing: Easing.bezier(0.33, 0.05, 0.2, 1) })
    );
  }, [step, size.h]); // eslint-disable-line react-hooks/exhaustive-deps

  // uscita del contenuto prima del cambio passo
  const fade = useSharedValue(1);
  const contentStyle = useAnimatedStyle(() => ({ opacity: fade.value, transform: [{ translateY: (1 - fade.value) * -10 }] }));
  const go = (next: Step) => {
    fade.set(withTiming(0, { duration: 180, easing: ease.out }));
    setTimeout(() => {
      setStep(next);
      fade.set(1);
    }, 190);
  };
  const forward = () => {
    if (step === 'style') {
      // i contenitori proposti seguono le risposte (quelli già modificati restano)
      const fresh = draftsFor(style).map((d) => drafts.find((x) => x.type === d.type) ?? d);
      setDrafts(fresh);
      go(fresh.length ? 'containers' : 'weight');
      return;
    }
    if (step === 'weight') {
      setWeightGiven(true);
      go(manual !== null ? 'manual' : 'activity');
      return;
    }
    go(flow[flow.indexOf(step) + 1] ?? 'goal');
  };
  const skipWeight = () => {
    setWeightGiven(false);
    go('profile');
  };
  const back = () => {
    if (step === 'manual') {
      setManual(null);
      go(weightGiven ? 'weight' : 'profile');
      return;
    }
    go(flow[flow.indexOf(step) - 1] ?? 'welcome');
  };

  // il calcolo passa da solo al risultato
  useEffect(() => {
    if (step !== 'calc') return;
    const t = setTimeout(() => go('goal'), CALCULATING_MS);
    return () => clearTimeout(t);
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  const finish = async (reminders: boolean) => {
    if (reminders) await askNotificationPermission();
    const containers = drafts.map((d) => ({ ...d, name: d.name.trim() || 'Borraccia' }));
    updateSettings({
      onboarded: true,
      sex,
      weightKg: weight,
      weightGiven,
      activity,
      needs,
      reminders,
      manualGoal: manual,
      drinkStyle: style,
      containers,
      quickShown: quickFor(style, containers.length),
    });
    router.replace('/');
  };

  const wMinus = useRepeatPress(() => setWeight((w) => Math.max(30, w - 1)));
  const wPlus = useRepeatPress(() => setWeight((w) => Math.min(200, w + 1)));
  const minus = useRepeatPress(() => setManual((v) => Math.max(500, (v ?? 2000) - 100)));
  const plus = useRepeatPress(() => setManual((v) => Math.min(5000, (v ?? 2000) + 100)));
  const plan = sipPlan(goalMl, DEFAULT_SETTINGS);
  const contentTop = insets.top + 64;
  const scrollMax = size.h - contentTop - insets.bottom - 120;
  const at = questions.indexOf(step);

  return (
    <View style={styles.root} onLayout={(e: LayoutChangeEvent) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      <Backdrop />
      <Water width={size.w} height={size.h} surface={surface} />

      {/* avanzamento (nascosto sul benvenuto) */}
      {at >= 0 ? (
        <View style={[styles.dots, { top: insets.top + 20 }]} accessible accessibilityLabel={`Domanda ${at + 1} di ${questions.length}`}>
          {questions.map((q, i) => (
            <Dot key={q} active={i === at} done={i < at} />
          ))}
        </View>
      ) : null}

      <Animated.View style={[styles.content, { top: step === 'welcome' ? size.h * 0.28 : contentTop }, contentStyle]} key={step}>
        {step === 'welcome' && (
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

        {step === 'style' && (
          <>
            <Reveal delay={stagger}>
              <T variant="title" size={40} style={{ lineHeight: 44 }}>
                Come bevi durante la giornata<T variant="title" size={40} color={C.dot}>?</T>
              </T>
            </Reveal>
            <Reveal delay={stagger * 2}>
              <T variant="body" style={{ marginTop: 10 }}>
                Puoi sceglierne più di una.
              </T>
            </Reveal>
            <View style={{ marginTop: 20, gap: 10 }}>
              {STYLES.map((o, i) => {
                const on = style.includes(o.key);
                return (
                  <Reveal key={o.key} delay={stagger * (3 + i)}>
                    <PressableScale
                      onPress={() => setStyle(on ? style.filter((x) => x !== o.key) : [...style, o.key])}
                      scaleTo={0.97}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: on }}
                      accessibilityLabel={`${o.label}. ${o.hint}`}
                    >
                      <Glass radius={22} style={styles.option}>
                        {on ? <View style={styles.optionOn} /> : null}
                        {/* su web le View sono "position: relative": l'illustrazione va in una View per restare sopra lo sfondo scuro */}
                        <View>
                          <DrinkArt name={o.art} size={38} />
                        </View>
                        <View style={{ flex: 1, marginLeft: 10 }}>
                          <T variant="headline" size={16} color={on ? C.white : C.ink}>
                            {o.label}
                          </T>
                          <T variant="body" size={13} color={on ? 'rgba(255,255,255,0.7)' : C.muted}>
                            {o.hint}
                          </T>
                        </View>
                        <View style={[styles.check, on && styles.checkOn]}>{on ? <Icon name="check" size={14} color={C.ink} stroke={2.6} /> : null}</View>
                      </Glass>
                    </PressableScale>
                  </Reveal>
                );
              })}
            </View>
          </>
        )}

        {step === 'containers' && (
          <>
            <Reveal delay={stagger}>
              <T variant="title" size={40} style={{ lineHeight: 44 }} dot>
                {drafts.length > 1 ? 'I tuoi contenitori' : drafts[0]?.type === 'borraccia' ? 'La tua borraccia' : 'La tua bottiglia'}
              </T>
            </Reveal>
            <Reveal delay={stagger * 2}>
              <T variant="body" style={{ marginTop: 10, lineHeight: 22 }}>
                Quanto contiene? Lo imposti una volta: poi ti basta dire quanto ne resta.
              </T>
            </Reveal>
            <ScrollView style={{ maxHeight: scrollMax - 90, marginTop: 18 }} contentContainerStyle={{ gap: 12 }} showsVerticalScrollIndicator={false}>
              {drafts.map((d, i) => (
                <Reveal key={d.id} delay={stagger * (3 + i)}>
                  <Glass radius={24} style={{ padding: 16, gap: 12 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <DrinkArt name={VESSEL_ART[d.type]} size={40} />
                      <TextInput
                        value={d.name}
                        onChangeText={(name) => setDrafts(drafts.map((x) => (x.id === d.id ? { ...x, name: name.slice(0, 24) } : x)))}
                        style={styles.nameInput}
                        maxLength={24}
                        accessibilityLabel="Nome del contenitore"
                      />
                    </View>
                    <View style={styles.chips}>
                      {SIZES[d.type].map((o) => {
                        const on = d.ml === o;
                        return (
                          <PressableScale key={o} onPress={() => setDrafts(drafts.map((x) => (x.id === d.id ? { ...x, ml: o } : x)))} scaleTo={0.92} accessibilityState={{ selected: on }}>
                            <View style={[styles.chip, on && styles.chipOn]}>
                              <T style={[styles.chipText, on && { color: C.white }]}>{capacityLabel(o)}</T>
                            </View>
                          </PressableScale>
                        );
                      })}
                    </View>
                    <T variant="body" size={13} color={C.muted}>
                      Circa {glassPhrase(d.ml)}. Di solito è scritto sull’etichetta o sul fondo.
                    </T>
                  </Glass>
                </Reveal>
              ))}
            </ScrollView>
          </>
        )}

        {step === 'weight' && (
          <>
            <Reveal delay={stagger}>
              <T variant="title" size={44} style={{ lineHeight: 48 }} dot>
                Il tuo peso
              </T>
            </Reveal>
            <Reveal delay={stagger * 2}>
              <T variant="body" style={{ marginTop: 10, lineHeight: 22 }}>
                Facoltativo. Serve solo a stimare l’obiettivo e resta sul tuo telefono.
              </T>
            </Reveal>
            <Reveal delay={stagger * 3} style={styles.weightRow}>
              <BigButton icon="minus" handlers={wMinus} />
              <View style={{ alignItems: 'center', flex: 1 }} accessible accessibilityRole="adjustable" accessibilityLabel={`Peso: ${weight} chilogrammi`}>
                <T variant="display" size={96} style={{ lineHeight: 100 }}>
                  {weight}
                </T>
                <T variant="body" size={15}>
                  chilogrammi
                </T>
              </View>
              <BigButton icon="plus" handlers={wPlus} />
            </Reveal>
            <Reveal delay={stagger * 4}>
              <T variant="body" size={13} color={C.muted} style={{ textAlign: 'center', marginTop: 16 }}>
                Tieni premuto per scorrere più veloce.
              </T>
            </Reveal>
            <Reveal delay={stagger * 5} style={{ alignItems: 'center', marginTop: 18 }}>
              <Pressable onPress={skipWeight} style={styles.skip} accessibilityRole="button" accessibilityLabel="Preferisco non dirlo, salta la domanda">
                <T style={styles.link}>Preferisco non dirlo</T>
              </Pressable>
            </Reveal>
          </>
        )}

        {step === 'profile' && (
          <>
            <Reveal delay={stagger}>
              <T variant="title" size={40} style={{ lineHeight: 44 }} dot>
                Per chi calcoliamo
              </T>
            </Reveal>
            <Reveal delay={stagger * 2}>
              <T variant="body" style={{ marginTop: 10, lineHeight: 22 }}>
                Senza il peso partiamo dalle raccomandazioni europee (EFSA), diverse per donne e uomini.
              </T>
            </Reveal>
            <View style={{ marginTop: 20, gap: 10 }}>
              {SEXES.map((o, i) => {
                const on = sex === o.key;
                return (
                  <Reveal key={o.key} delay={stagger * (3 + i)}>
                    <PressableScale onPress={() => setSex(o.key)} scaleTo={0.97} accessibilityRole="radio" accessibilityState={{ selected: on }}>
                      <Glass radius={22} style={styles.option}>
                        {on ? <View style={styles.optionOn} /> : null}
                        <View style={{ flex: 1 }}>
                          <T variant="headline" size={17} color={on ? C.white : C.ink}>
                            {o.label}
                          </T>
                          <T variant="body" size={13} color={on ? 'rgba(255,255,255,0.7)' : C.muted}>
                            {o.hint}
                          </T>
                        </View>
                        <View style={[styles.radio, on && styles.radioOn]}>{on ? <View style={styles.radioDot} /> : null}</View>
                      </Glass>
                    </PressableScale>
                  </Reveal>
                );
              })}
            </View>
            <Reveal delay={stagger * 6}>
              <Pressable
                onPress={() => {
                  setManual(computed.total);
                  go('manual');
                }}
                style={{ paddingVertical: 14, minHeight: 44 }}
                accessibilityRole="button"
              >
                <T style={styles.link}>Preferisco scegliere io l’obiettivo</T>
              </Pressable>
            </Reveal>
          </>
        )}

        {step === 'manual' && (
          <>
            <Reveal delay={stagger}>
              <T variant="title" size={40} style={{ lineHeight: 44 }} dot>
                Il tuo obiettivo
              </T>
            </Reveal>
            <Reveal delay={stagger * 2}>
              <T variant="body" style={{ marginTop: 10, lineHeight: 22 }}>
                Quanto vuoi bere ogni giorno, in tutto. Se il medico ti ha dato un limite, usa quello.
              </T>
            </Reveal>
            <Reveal delay={stagger * 3} style={styles.weightRow}>
              <BigButton icon="minus" handlers={minus} />
              <View style={{ alignItems: 'center', flex: 1 }} accessible accessibilityLabel={`${((manual ?? 2000) / 1000).toFixed(1).replace('.', ',')} litri`}>
                <T variant="display" size={88} style={{ lineHeight: 92 }}>
                  {((manual ?? 2000) / 1000).toFixed(1).replace('.', ',')}
                </T>
                <T variant="body" size={15}>
                  litri, circa {Math.round((manual ?? 2000) / 250)} bicchieri
                </T>
              </View>
              <BigButton icon="plus" handlers={plus} />
            </Reveal>
            <Reveal delay={stagger * 4}>
              <T variant="body" size={13} color={C.muted} style={{ textAlign: 'center', marginTop: 18 }}>
                Tieni premuto per scorrere più veloce. Lo cambi quando vuoi dal Profilo.
              </T>
            </Reveal>
          </>
        )}

        {step === 'activity' && (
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

        {step === 'needs' && (
          <>
            <Reveal delay={stagger}>
              <T variant="title" size={44} style={{ lineHeight: 48 }} dot>
                Esigenze particolari
              </T>
            </Reveal>
            <Reveal delay={stagger * 2}>
              <T variant="body" style={{ marginTop: 10 }}>
                Facoltativo. Ognuna aumenta un po’ l’obiettivo.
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
            <Reveal delay={stagger * 4} style={{ marginTop: 14 }}>
              <T variant="body" size={12} color={C.inkSoft} style={{ lineHeight: 17 }}>
                {RESTRICTION_NOTE}
              </T>
            </Reveal>
          </>
        )}

        {step === 'calc' && (
          <View style={{ marginTop: size.h * 0.5 - contentTop - 50 }}>
            <Calculating surface={surface} centerY={size.h * 0.5} />
          </View>
        )}

        {step === 'goal' && <GoalReveal goal={goalMl} manual={manual !== null} fromWeight={computed.baseFrom === 'peso'} glasses={plan.count} interval={formatInterval(plan.intervalMin)} />}
      </Animated.View>

      {/* azioni */}
      {step !== 'calc' ? (
        <View style={[styles.actions, { bottom: insets.bottom + 24 }]}>
          {step !== 'goal' ? (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {step !== 'welcome' ? (
                <PressableScale onPress={back} scaleTo={0.9} accessibilityLabel="Indietro">
                  <Glass radius={999} interactive style={styles.back}>
                    <Icon name="chevronLeft" size={22} />
                  </Glass>
                </PressableScale>
              ) : null}
              <PressableScale outerStyle={{ flex: 1 }} onPress={forward} haptic="medium">
                <View style={styles.primary}>
                  <T style={styles.primaryText}>
                    {step === 'welcome' ? 'Inizia' : step === 'needs' ? 'Calcola il mio obiettivo' : step === 'style' && !style.length ? 'Salta' : 'Continua'}
                  </T>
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
function GoalReveal({ goal, manual, fromWeight, glasses, interval }: { goal: number; manual: boolean; fromWeight: boolean; glasses: number; interval: string }) {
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
        <T variant="headline" size={16} style={{ marginTop: 12 }}>
          Circa {bottles} {bottles === 1 ? 'bottiglia' : 'bottiglie'} da 1 litro
        </T>
        <T variant="body" size={13} color={C.inkSoft} style={{ marginTop: 8, lineHeight: 18 }}>
          {manual
            ? 'Scelto da te. Lo cambi quando vuoi dal Profilo.'
            : fromWeight
              ? 'Una stima per adulti sani: 30 ml per kg di peso, una regola pratica. Lo cambi quando vuoi dal Profilo.'
              : 'Una stima per adulti sani, basata sulle raccomandazioni EFSA. Lo cambi quando vuoi dal Profilo.'}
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

function BigButton({ icon, handlers }: { icon: 'plus' | 'minus'; handlers: { onPressIn: () => void; onPressOut: () => void; onPress: () => void } }) {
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
  check: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, borderColor: 'rgba(11,18,22,0.2)', alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: C.white, borderColor: C.white },
  link: { fontFamily: F.semibold, fontSize: 15, color: C.azureDeep },
  skip: { minHeight: 44, paddingHorizontal: 18, justifyContent: 'center' },
  nameInput: { flex: 1, height: 44, borderRadius: 14, paddingHorizontal: 12, backgroundColor: 'rgba(11,18,22,0.05)', fontFamily: F.semibold, fontSize: 17, color: C.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, height: 38, borderRadius: 19, backgroundColor: 'rgba(11,18,22,0.06)', justifyContent: 'center' },
  chipOn: { backgroundColor: C.ink },
  chipText: { fontFamily: F.semibold, fontSize: 14, color: C.ink },
  remind: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  bell: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.dot, alignItems: 'center', justifyContent: 'center' },
});
