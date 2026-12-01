import { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TAB_BAR_SPACE } from '@/components/AppTabs';
import { Backdrop } from '@/components/Backdrop';
import { Row, Stepper, Toggle } from '@/components/Controls';
import { Glass } from '@/components/Glass';
import { Icon } from '@/components/Icons';
import { PressableScale } from '@/components/PressableScale';
import { Reveal } from '@/components/Reveal';
import { T } from '@/components/Typo';
import { useCountUp } from '@/components/useCountUp';
import { ml } from '@/lib/format';
import { bev, BEVERAGES, goalGlasses, bevArt, caffeineLimit, caffeineOf, glassPhrase, levelWord, QUICK_INFO, QuickKey } from '@/lib/drinks';
import { capacityLabel, ContainerForm } from '@/components/ContainerForm';
import { Sheet } from '@/components/Sheets';
import { blankContainer, Container, isFem, logToCsv, QUICK_KEYS, VESSEL_ART } from '@/lib/model';
import { pickBackup, shareBackup, shareCsv } from '@/lib/backupFile';
import { router } from 'expo-router';
import { usePlus } from '@/lib/plus';
import { FREE_CONTAINERS } from '@/lib/features';
import { DrinkArt } from '@/components/DrinkArt';
import { formatInterval, sipPlan } from '@/lib/plan';
import { computeGoal, isFarAbove, NEEDS, RESTRICTION_NOTE, SEXES, sweatLimitKg } from '@/lib/goal';
import { stagger } from '@/lib/motion';
import { askNotificationPermission, sendTestNotification, TestResult } from '@/lib/reminders';
import { useSipp } from '@/lib/store';
import { C, F } from '@/lib/theme';

/** Misure proposte per gli oggetti rapidi (il sorso è una stima, si regola poco). */
const QUICK_SIZES: Record<QuickKey, number[]> = {
  sorso: [20, 30, 50],
  bicchiere: [200, 250, 300, 350],
  tazza: [200, 250, 350],
  bottiglietta: [330, 500, 750],
  bottiglia: [1000, 1500, 2000],
  borraccia: [500, 750, 1000],
};

const hour = (h: number) => `${String(h % 24).padStart(2, '0')}:00`;

export default function Profilo() {
  const insets = useSafeAreaInsets();
  const { settings: s, log, updateSettings, goal, breakdown, total, stats, resetAll, saveContainer, deleteContainer, exportBackup, importBackup } = useSipp();
  const { plus } = usePlus();
  const [editing, setEditing] = useState<Container | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [backupMsg, setBackupMsg] = useState<string | null>(null);
  const openEditor = (c?: Container) => {
    // oltre i contenitori gratuiti serve Plus (chi li aveva già li tiene)
    if (!c && !plus && s.containers.length >= FREE_CONTAINERS) {
      router.push('/plus');
      return;
    }
    setEditing(c ?? blankContainer());
    setEditOpen(true);
  };
  const isNew = !!editing && !s.containers.some((c) => c.id === editing.id);
  const toggleQuick = (k: QuickKey) => {
    const on = s.quickShown.includes(k);
    if (on && s.quickShown.length <= 1) return; // almeno un oggetto resta
    const next = on ? s.quickShown.filter((x) => x !== k) : QUICK_KEYS.filter((x) => x === k || s.quickShown.includes(x));
    updateSettings({ quickShown: next });
  };
  const doExport = async () => {
    try {
      const r = await shareBackup(exportBackup());
      setBackupMsg(r === 'ok' ? 'Backup pronto: conservalo dove preferisci (File, Drive, email).' : 'La condivisione non è disponibile su questo dispositivo.');
    } catch {
      setBackupMsg('Non è stato possibile creare il backup. Riprova.');
    }
  };
  const doCsv = async () => {
    if (!plus) {
      router.push('/plus');
      return;
    }
    try {
      await shareCsv(logToCsv(log, (k) => bev(k as Parameters<typeof bev>[0]).label));
      setBackupMsg('Storico esportato in CSV.');
    } catch {
      setBackupMsg('Non è stato possibile esportare. Riprova.');
    }
  };
  const doImport = async () => {
    try {
      const text = await pickBackup();
      if (text == null) return;
      const go = async () => {
        try {
          await importBackup(text);
          setBackupMsg('Dati ripristinati.');
        } catch (e) {
          setBackupMsg(e instanceof Error ? e.message : 'File non valido.');
        }
      };
      const q = 'I dati attuali verranno sostituiti da quelli del backup.';
      if (Platform.OS === 'web') {
        if (window.confirm(q)) await go();
      } else {
        Alert.alert('Ripristina il backup', q, [
          { text: 'Annulla', style: 'cancel' },
          { text: 'Ripristina', style: 'destructive', onPress: go },
        ]);
      }
    } catch {
      setBackupMsg('Non è stato possibile leggere il file.');
    }
  };
  const shownGoal = useCountUp(goal, 600);
  const manual = s.manualGoal != null;
  const reference = computeGoal(s).total;
  const plan = sipPlan(goal, s);
  const [test, setTest] = useState<TestResult | 'sending' | null>(null);
  const runTest = async () => {
    setTest('sending');
    const r = await sendTestNotification();
    setTest(r);
    if (r === 'ok') updateSettings({ reminders: true }); // riprogramma i promemoria con il permesso appena dato
  };
  const testMessage: Record<TestResult, string> = {
    ok: 'Inviata. Se non la vedi, controlla che le notifiche di Sipp siano attive nelle impostazioni del telefono.',
    denied: 'Le notifiche sono bloccate. Attivale per Sipp nelle impostazioni del telefono (o del browser) e riprova.',
    'ios-home': 'Su iPhone le notifiche del sito funzionano solo dalla Home: tocca Condividi, poi “Aggiungi alla schermata Home”, apri Sipp da lì e riprova.',
    unsupported: 'Questo browser non supporta le notifiche. Prova con Chrome o con l’app installata.',
  };

  const confirmReset = () => {
    const go = () => resetAll();
    if (Platform.OS === 'web') {
      if (window.confirm('Cancellare tutti i dati di Sipp?')) go();
      return;
    }
    Alert.alert('Cancella tutti i dati', 'Storico, traguardi e impostazioni verranno eliminati.', [
      { text: 'Annulla', style: 'cancel' },
      { text: 'Cancella', style: 'destructive', onPress: go },
    ]);
  };

  return (
    <View style={styles.root}>
      <Backdrop />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 18, paddingBottom: insets.bottom + TAB_BAR_SPACE + 40, paddingHorizontal: 24 }} showsVerticalScrollIndicator={false}>
        <Reveal>
          <T variant="title" dot>
            Profilo
          </T>
        </Reveal>

        {/* Obiettivo */}
        <Reveal delay={stagger} style={{ marginTop: 22 }}>
          <Glass radius={30} style={{ padding: 22 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
              <T variant="display" size={64} style={{ lineHeight: 68 }}>
                {ml(shownGoal)}
              </T>
              <T variant="headline" size={20} style={{ marginLeft: 6, marginBottom: 10 }}>
                ml al giorno
              </T>
            </View>
            <T variant="body" size={15} style={{ marginTop: 2 }}>
              Circa {goalGlasses(goal)} bicchieri d’acqua
            </T>
            <View style={styles.breakdown}>
              {manual ? (
                <Line k="Scelto da te" v={`${ml(goal)} ml`} />
              ) : (
                <>
                  <Line
                    k={`Acqua totale EFSA${s.sex === 'nd' ? ', media' : `, ${s.sex}`}${breakdown.extra ? (s.needs.allattamento ? ', allattamento' : ', gravidanza') : ''}`}
                    v={`${ml(breakdown.totalWater)}`}
                  />
                  <Line k="Dal cibo, circa 20%" v={`−${ml(breakdown.totalWater - breakdown.total)}`} />
                  <Line k="Da bere" v={`${ml(breakdown.total)}`} />
                </>
              )}
            </View>
          </Glass>
        </Reveal>

        <Reveal delay={stagger * 1.5} style={{ marginTop: 14 }}>
          <PressableScale onPress={() => router.push('/plus')} scaleTo={0.98} accessibilityRole="button" accessibilityLabel={plus ? 'Sipp Plus attivo' : 'Scopri Sipp Plus'}>
            <Glass radius={24} style={styles.plusCard}>
              <View style={styles.plusIcon}>
                <Icon name="spark" size={20} color={C.white} />
              </View>
              <View style={{ flex: 1 }}>
                <T variant="headline" size={16}>
                  Sipp Plus
                </T>
                <T variant="body" size={13} color={C.muted}>
                  {plus ? 'Attivo. Grazie per sostenere Sipp.' : 'Tendenze lunghe, contenitori senza limiti, CSV'}
                </T>
              </View>
              <Icon name="chevronRight" size={16} color={C.muted} stroke={2} />
            </Glass>
          </PressableScale>
        </Reveal>

        <Section title="Per il calcolo" delay={stagger * 2}>
          <Glass radius={26} style={styles.card}>
            <View style={{ paddingTop: 16, paddingBottom: 14 }}>
              <T variant="body" size={13} color={C.muted} style={{ lineHeight: 18 }}>
                I valori EFSA sono diversi per donne e uomini.
              </T>
              <View style={[styles.contChips, { marginTop: 10 }]}>
                {SEXES.map((x) => {
                  const on = s.sex === x.key;
                  return (
                    <PressableScale key={x.key} onPress={() => updateSettings({ sex: x.key })} scaleTo={0.94} accessibilityState={{ selected: on }}>
                      <View style={[styles.contChip, on && styles.contChipOn]}>
                        <T style={[styles.contChipText, on && { color: C.white }]}>{x.label}</T>
                      </View>
                    </PressableScale>
                  );
                })}
              </View>
            </View>
            {NEEDS.map((n) => (
              <Row key={n.key} title={n.label} hint={n.hint}>
                <Toggle value={s.needs[n.key]} onChange={(v) => updateSettings({ needs: { ...s.needs, [n.key]: v } })} />
              </Row>
            ))}
            <Row title="Obiettivo manuale" hint="Ignora il riferimento e scegli tu. Usalo se il medico ti ha dato un limite di liquidi.">
              <Toggle value={manual} onChange={(v) => updateSettings({ manualGoal: v ? goal : null })} />
            </Row>
            {manual ? (
              <Row title="Quantità" hint={isFarAbove(goal, reference) ? `Molto sopra il riferimento EFSA (${ml(reference)} ml). Se non è un’indicazione del medico, valuta di abbassarlo.` : `Riferimento EFSA: ${ml(reference)} ml.`}>
                <Stepper value={s.manualGoal ?? goal} onChange={(v) => updateSettings({ manualGoal: v })} step={100} min={500} max={5000} format={(v) => `${ml(v)} ml`} />
              </Row>
            ) : null}
          </Glass>
        </Section>

        <Section title="Sport e caldo" delay={stagger * 2.3}>
          <Glass radius={26} style={styles.card}>
            <T variant="body" size={14} color={C.inkSoft} style={{ paddingTop: 16, lineHeight: 20 }}>
              Il riferimento vale con clima e attività moderati. Quando sudi molto ti serve di più, ma quanto dipende da te: nessuna linea guida dà un numero uguale per tutti. Il modo affidabile è pesarti prima e dopo l’attività e bere per recuperare il peso perso, senza mai superarlo.
            </T>
            <Row title="Il tuo peso" hint={s.weightGiven ? `Durante l’attività non perdere più di ${String(sweatLimitKg(s.weightKg)).replace('.', ',')} kg (2% del peso, ACSM). Non cambia l’obiettivo.` : 'Facoltativo: serve solo per questo consiglio.'}>
              {s.weightGiven ? (
                <Stepper value={s.weightKg} onChange={(v) => updateSettings({ weightKg: v })} step={1} min={30} max={200} format={(v) => `${v} kg`} />
              ) : (
                <PressableScale onPress={() => updateSettings({ weightGiven: true })} scaleTo={0.94} accessibilityLabel="Indica il peso">
                  <View style={styles.smallBtn}>
                    <T style={styles.smallBtnText}>Indica</T>
                  </View>
                </PressableScale>
              )}
            </Row>
            {s.weightGiven ? (
              <Pressable onPress={() => updateSettings({ weightGiven: false })} hitSlop={6} style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start', marginBottom: 6 }} accessibilityRole="button">
                <T style={styles.addLink}>Togli il peso</T>
              </Pressable>
            ) : null}
          </Glass>
        </Section>

        <Section title="I tuoi contenitori" delay={stagger * 2.5}>
          <Glass radius={26} style={styles.card}>
            <T variant="body" size={13} color={C.muted} style={{ paddingTop: 14, lineHeight: 18 }}>
              La borraccia o la bottiglia che usi ogni giorno. Lo imposti una volta, poi segni solo quanto ne resta.
            </T>
            {s.containers.map((c, i) => (
              <Pressable key={c.id} onPress={() => openEditor(c)} style={[styles.contRow, styles.contItem, i >= 0 && styles.contBorder]} accessibilityRole="button" accessibilityLabel={`${c.name}, ${capacityLabel(c.ml)}. Modifica`}>
                <DrinkArt name={VESSEL_ART[c.type]} size={34} />
                <View style={{ flex: 1 }}>
                  <T variant="headline" size={16}>
                    {c.name}
                  </T>
                  <T variant="body" size={13} color={C.muted}>
                    {capacityLabel(c.ml)}, circa {glassPhrase(c.ml)}. Ora: {levelWord(c.level, isFem(c.name)).toLowerCase()}
                  </T>
                </View>
                <Icon name="chevronRight" size={16} color={C.muted} stroke={2} />
              </Pressable>
            ))}
            <Pressable onPress={() => openEditor()} style={[styles.contRow, styles.contItem, styles.contBorder]} accessibilityRole="button">
              <View style={styles.addRound}>
                <Icon name="plus" size={16} color={C.white} stroke={2.2} />
              </View>
              <T style={[styles.addLink, { flex: 1 }]}>{s.containers.length ? 'Aggiungi un altro contenitore' : 'Aggiungi il tuo contenitore'}</T>
              {!plus && s.containers.length >= FREE_CONTAINERS ? <PlusBadge /> : null}
            </Pressable>
          </Glass>
        </Section>

        <Section title="Oggetti rapidi" delay={stagger * 2.7}>
          <Glass radius={26} style={styles.card}>
            <T variant="body" size={13} color={C.muted} style={{ paddingTop: 14, lineHeight: 18 }}>
              Quelli che vedi in Oggi. Scegli quali mostrare e quanto contengono di solito.
            </T>
            {QUICK_KEYS.map((k, i) => {
              const on = s.quickShown.includes(k);
              return (
                <View key={k} style={[styles.contRow, i > 0 && styles.contBorder]}>
                  <View style={styles.contHead}>
                    <DrinkArt name={QUICK_INFO[k].art} size={30} />
                    <T variant="headline" size={16} style={{ flex: 1 }}>
                      {QUICK_INFO[k].label}
                      {k === 'sorso' ? <T variant="body" size={13} color={C.muted}>  stima</T> : null}
                    </T>
                    <Toggle value={on} onChange={() => toggleQuick(k)} />
                  </View>
                  {on ? (
                    <View style={styles.contChips}>
                      {QUICK_SIZES[k].map((o) => {
                        const sel = s.quick[k] === o;
                        return (
                          <PressableScale key={o} onPress={() => updateSettings({ quick: { ...s.quick, [k]: o } })} scaleTo={0.92} accessibilityState={{ selected: sel }}>
                            <View style={[styles.contChip, sel && styles.contChipOn]}>
                              <T style={[styles.contChipText, sel && { color: C.white }]}>{capacityLabel(o)}</T>
                            </View>
                          </PressableScale>
                        );
                      })}
                    </View>
                  ) : null}
                </View>
              );
            })}
          </Glass>
        </Section>

        <Reveal delay={stagger * 3.5} style={{ marginTop: 14 }}>
          <View style={styles.note}>
            <Icon name="drop" size={18} color={C.inkSoft} />
            <T variant="body" size={13} color={C.inkSoft} style={{ flex: 1, lineHeight: 19 }}>
              L’obiettivo è il valore di riferimento EFSA per adulti sani: copre il fabbisogno della grande maggioranza delle persone, ma non è un consiglio medico. {RESTRICTION_NOTE}
            </T>
          </View>
        </Reveal>

        <Section title="Promemoria" delay={stagger * 4}>
          <Glass radius={26} style={styles.card}>
            <Row
              title="Promemoria"
              hint={`Un bicchiere ogni ${formatInterval(plan.intervalMin)}. Se bevi prima, il conto riparte da lì; a obiettivo raggiunto si fermano.`}
              first
            >
              <Toggle
                value={s.reminders}
                onChange={async (v) => {
                  if (v) await askNotificationPermission();
                  updateSettings({ reminders: v });
                }}
              />
            </Row>
            <Row title="Se non apri Sipp" hint="Un messaggio dopo un giorno, due, tre e una settimana di assenza. Mai più di uno al giorno.">
              <Toggle value={s.absenceNudges} onChange={(v) => updateSettings({ absenceNudges: v })} />
            </Row>
            <Row title="Notifica di prova" hint={test && test !== 'sending' ? testMessage[test] : 'Controlla che i promemoria ti arrivino.'}>
              <PressableScale onPress={runTest} scaleTo={0.94} accessibilityLabel="Invia una notifica di prova">
                <View style={styles.testBtn}>
                  <Icon name="bell" size={16} color={C.white} />
                  <T style={styles.testText}>{test === 'sending' ? 'Invio…' : 'Invia'}</T>
                </View>
              </PressableScale>
            </Row>
            <Row title="Sveglia">
              <Stepper value={s.wakeHour} onChange={(v) => updateSettings({ wakeHour: v })} step={1} min={4} max={s.sleepHour - 6} format={hour} />
            </Row>
            <Row title="Buonanotte">
              <Stepper value={s.sleepHour} onChange={(v) => updateSettings({ sleepHour: v })} step={1} min={s.wakeHour + 6} max={24} format={hour} />
            </Row>
          </Glass>
        </Section>

        <Section title="Bevande e caffeina" delay={stagger * 5}>
          <Glass radius={26} style={styles.card}>
            <Row
              title="Limite di caffeina"
              hint={`Indicazione EFSA: 400 mg al giorno per gli adulti, 200 mg in gravidanza o allattamento.`}
              first
            >
              <T variant="number" size={20}>
                {caffeineLimit(s.needs)} mg
              </T>
            </Row>
            <View style={styles.bevHead}>
              <T variant="label" style={{ flex: 1 }}>
                Bevanda
              </T>
              <T variant="label" style={styles.bevCol}>
                Caffeina
              </T>
            </View>
            {BEVERAGES.filter((b) => b.caffeine > 0).map((b) => (
              <View key={b.key} style={styles.bevRow}>
                <View style={styles.bevIcon}>
                  <DrinkArt name={bevArt(b.key)} size={30} />
                </View>
                <T variant="body" size={15} color={C.ink} style={{ flex: 1 }}>
                  {b.label}, {b.portions[0].label.toLowerCase()}
                </T>
                <T variant="label" color={C.ink} style={styles.bevCol}>
                  {caffeineOf(b.portions[0].ml, b.key)} mg
                </T>
              </View>
            ))}
            <T variant="body" size={12} color={C.muted} style={{ paddingVertical: 14, lineHeight: 17 }}>
              Stime EFSA: la caffeina reale cambia molto da un caffè all’altro. Tutte le bevande contano per intero verso l’obiettivo: caffè, tè e cola idratano come l’acqua (Maughan e colleghi, 2016). Una dose singola oltre 200 mg, o 100 mg vicino al sonno, può disturbare.
            </T>
          </Glass>
        </Section>

        <Section title="Widget" delay={stagger * 6}>
          <Glass radius={26} style={[styles.card, { flexDirection: 'row', alignItems: 'center', paddingVertical: 18, gap: 18 }]}>
            <WidgetPreview total={total} goal={goal} streak={stats.streak} />
            <View style={{ flex: 1 }}>
              <T variant="headline" size={17}>
                Sipp sulla Home
              </T>
              <T variant="body" size={13} color={C.muted} style={{ marginTop: 4, lineHeight: 18 }}>
                Tieni premuto sulla schermata Home, tocca Modifica e poi Aggiungi widget. Su iPhone puoi registrare un bicchiere direttamente dal widget.
              </T>
            </View>
          </Glass>
        </Section>

        <Section title="I tuoi dati" delay={stagger * 6.5}>
          <Glass radius={26} style={styles.card}>
            <Row title="Esporta un backup" hint="Un file con storico, contenitori e impostazioni. I dati restano solo sul tuo dispositivo: nessun account, nessun server." first>
              <PressableScale onPress={doExport} scaleTo={0.94}>
                <View style={styles.smallBtn}>
                  <T style={styles.smallBtnText}>Esporta</T>
                </View>
              </PressableScale>
            </Row>
            <Row title="Esporta in CSV" hint="Tutto lo storico in un foglio per Excel o Numbers.">
              <PressableScale onPress={doCsv} scaleTo={0.94} accessibilityLabel={plus ? 'Esporta in CSV' : 'Esporta in CSV, funzione di Sipp Plus'}>
                {plus ? (
                  <View style={styles.smallBtn}>
                    <T style={styles.smallBtnText}>Esporta</T>
                  </View>
                ) : (
                  <PlusBadge />
                )}
              </PressableScale>
            </Row>
            <Row title="Ripristina da un backup" hint={backupMsg ?? 'Sostituisce i dati attuali con quelli del file.'}>
              <PressableScale onPress={doImport} scaleTo={0.94}>
                <View style={[styles.smallBtn, { backgroundColor: 'rgba(10,149,255,0.12)' }]}>
                  <T style={[styles.smallBtnText, { color: C.dot }]}>Scegli file</T>
                </View>
              </PressableScale>
            </Row>
          </Glass>
        </Section>

        <Reveal delay={stagger * 7} style={{ marginTop: 28, alignItems: 'center' }}>
          <Pressable onPress={confirmReset} hitSlop={10}>
            <T style={styles.reset}>Cancella tutti i dati</T>
          </Pressable>
          <T variant="label" size={12} style={{ marginTop: 14 }}>
            Sipp, un sorso alla volta
          </T>
        </Reveal>
      </ScrollView>

      <Sheet
        open={editOpen}
        bottom={insets.bottom + TAB_BAR_SPACE - 6}
        onClose={() => setEditOpen(false)}
        title={
          <T variant="title" size={26} style={{ lineHeight: 30 }}>
            {isNew ? 'Nuovo contenitore' : 'Il tuo contenitore'}
            <T variant="title" size={26} color={C.dot}>.</T>
          </T>
        }
      >
        {editing ? <ContainerForm value={editing} onChange={setEditing} /> : null}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
          {!isNew && editing ? (
            <PressableScale
              outerStyle={{ flex: 1 }}
              onPress={() => {
                deleteContainer(editing.id);
                setEditOpen(false);
              }}
              scaleTo={0.96}
              accessibilityLabel={`Elimina ${editing.name}`}
            >
              <View style={[styles.sheetBtn, { backgroundColor: 'rgba(224,64,64,0.1)' }]}>
                <T style={[styles.sheetBtnText, { color: C.danger }]}>Elimina</T>
              </View>
            </PressableScale>
          ) : null}
          <PressableScale
            outerStyle={{ flex: 1.5 }}
            onPress={() => {
              if (editing) saveContainer({ ...editing, name: editing.name.trim() || 'Borraccia' });
              setEditOpen(false);
            }}
            haptic="medium"
          >
            <View style={[styles.sheetBtn, { backgroundColor: C.dot }]}>
              <T style={[styles.sheetBtnText, { color: C.white }]}>{isNew ? 'Aggiungi' : 'Salva'}</T>
            </View>
          </PressableScale>
        </View>
      </Sheet>
    </View>
  );
}

function PlusBadge() {
  return (
    <View style={styles.plusBadge}>
      <Icon name="lock" size={12} color={C.azureDeep} stroke={2.2} />
      <T style={styles.plusBadgeText}>Plus</T>
    </View>
  );
}

function Section({ title, delay, children }: { title: string; delay: number; children: React.ReactNode }) {
  return (
    <Reveal delay={delay} style={{ marginTop: 28 }}>
      <T variant="label" style={{ marginBottom: 10, marginLeft: 4 }}>
        {title}
      </T>
      {children}
    </Reveal>
  );
}

function Line({ k, v }: { k: string; v: string }) {
  return (
    <View style={styles.line}>
      <T variant="label" color={C.inkSoft}>
        {k}
      </T>
      <View style={styles.leader} />
      <T variant="label" color={C.ink}>
        {v}
      </T>
    </View>
  );
}

function WidgetPreview({ total, goal, streak }: { total: number; goal: number; streak: number }) {
  const pct = goal ? Math.min(total / goal, 1) : 0;
  const L = (n: number) => (n / 1000).toFixed(1).replace('.', ',');
  return (
    <View style={styles.widget}>
      <LinearGradient colors={[C.waterTop, C.waterMid, C.waterDeep]} start={{ x: 0, y: 0 }} end={{ x: 0.4, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <T style={styles.wBrand}>Sipp</T>
        {streak > 0 ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            <Icon name="flame" size={11} color={C.white} fill={C.white} />
            <T style={styles.wBrand}>{streak}</T>
          </View>
        ) : null}
      </View>
      <View style={{ flex: 1 }} />
      <T style={styles.wNum}>{L(total)}</T>
      <T style={styles.wSub}>di {L(goal)} L</T>
      <View style={styles.wTrack}>
        <View style={[styles.wFill, { width: `${pct * 100}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.paper },
  card: { paddingHorizontal: 18 },
  breakdown: { marginTop: 16, gap: 8 },
  line: { flexDirection: 'row', alignItems: 'center' },
  leader: { flex: 1, height: 1, borderBottomWidth: 1, borderStyle: 'dotted', borderColor: 'rgba(11,18,22,0.2)', marginHorizontal: 8, marginTop: 2 },
  activityGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 16 },
  activityCell: { width: '48.5%' },
  activity: { borderRadius: 18, padding: 12, backgroundColor: 'rgba(11,18,22,0.04)', minHeight: 70 },
  activityOn: { backgroundColor: C.ink },
  activityTitle: { fontFamily: F.semibold, fontSize: 15, color: C.ink },
  activityHint: { fontFamily: F.regular, fontSize: 12, color: C.muted, marginTop: 2, lineHeight: 16 },
  widget: { width: 104, height: 104, borderRadius: 24, overflow: 'hidden', padding: 11 },
  wBrand: { fontFamily: F.heavy, fontSize: 11, color: C.white },
  wNum: { fontFamily: F.heavy, fontSize: 26, color: C.white, letterSpacing: -1, lineHeight: 28 },
  wSub: { fontFamily: F.semibold, fontSize: 10, color: 'rgba(255,255,255,0.85)' },
  wTrack: { height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.35)', marginTop: 6, overflow: 'hidden' },
  wFill: { height: 4, borderRadius: 2, backgroundColor: C.white },
  testBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 14, borderRadius: 19, backgroundColor: C.dot },
  testText: { fontFamily: F.semibold, fontSize: 14, color: C.white },
  contRow: { paddingVertical: 14, gap: 10 },
  contItem: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60 },
  addRound: { width: 34, height: 34, borderRadius: 17, backgroundColor: C.dot, alignItems: 'center', justifyContent: 'center' },
  addLink: { fontFamily: F.semibold, fontSize: 16, color: C.azureDeep },
  smallBtn: { height: 40, paddingHorizontal: 16, borderRadius: 20, backgroundColor: C.dot, alignItems: 'center', justifyContent: 'center' },
  smallBtnText: { fontFamily: F.semibold, fontSize: 14, color: C.white },
  sheetBtn: { height: 56, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  sheetBtnText: { fontFamily: F.semibold, fontSize: 17 },
  contBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(11,18,22,0.1)' },
  contHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  contChips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  contChip: { paddingHorizontal: 14, height: 36, borderRadius: 18, backgroundColor: 'rgba(11,18,22,0.06)', justifyContent: 'center' },
  contChipOn: { backgroundColor: C.ink },
  contChipText: { fontFamily: F.semibold, fontSize: 14, color: C.ink },
  bevHead: { flexDirection: 'row', paddingTop: 14, paddingBottom: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(11,18,22,0.1)' },
  bevRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 7 },
  bevIcon: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  bevCol: { width: 72, textAlign: 'right' },
  plusCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  plusIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.dot, alignItems: 'center', justifyContent: 'center' },
  plusBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 32, paddingHorizontal: 12, borderRadius: 16, backgroundColor: 'rgba(10,149,255,0.12)' },
  plusBadgeText: { fontFamily: F.semibold, fontSize: 13, color: C.azureDeep },
  note: { flexDirection: 'row', gap: 10, padding: 16, borderRadius: 22, backgroundColor: 'rgba(11,18,22,0.04)' },
  reset: { fontFamily: F.semibold, fontSize: 15, color: C.danger },
});
