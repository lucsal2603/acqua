import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TAB_BAR_SPACE } from '@/components/AppTabs';
import { Backdrop } from '@/components/Backdrop';
import { Segmented } from '@/components/Controls';
import { Glass } from '@/components/Glass';
import { Icon } from '@/components/Icons';
import { PressableScale } from '@/components/PressableScale';
import { Reveal } from '@/components/Reveal';
import { Toast } from '@/components/Toast';
import { T } from '@/components/Typo';
import { addDays, dayKey, fromKey, startOfWeek } from '@/lib/dates';
import { dayLong, hhmm, liters, ml, monthName } from '@/lib/format';
import type { Drink, Log } from '@/lib/model';
import { caffeineOfDay, realDrinks, sumDay, waterOfDay } from '@/lib/model';
import { computeInsights, weekdayName } from '@/lib/insights';
import { EntryRow, EntrySheet } from '@/components/EntrySheet';
import { router } from 'expo-router';
import { usePlus } from '@/lib/plus';
import { bev, drinkArt, glassPhrase, hydration } from '@/lib/drinks';
import { DrinkArt } from '@/components/DrinkArt';
import { dur, ease, stagger } from '@/lib/motion';
import { useSipp } from '@/lib/store';
import { C, F } from '@/lib/theme';

type Mode = 'giorno' | 'settimana' | 'mese';
const MODES: { key: Mode; label: string }[] = [
  { key: 'giorno', label: 'Giorno' },
  { key: 'settimana', label: 'Settimana' },
  { key: 'mese', label: 'Mese' },
];
const WD = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];

type Editing = { day: string; drink: Drink | null; initialT: number; maxT: number };

/** "Adesso" per chi apre il pannello (fuori dal render). */
function openFor(day: string, drink: Drink | null, today: string): Editing {
  const now = Date.now();
  const start = fromKey(day).getTime();
  const initialT = day === today ? now : start + 13 * 3_600_000; // altri giorni: alle 13
  return { day, drink, initialT, maxT: day === today ? now : start + 86_400_000 - 60_000 };
}

export default function Storico() {
  const insets = useSafeAreaInsets();
  const { today, addDrink, updateDrink, removeDrink, restoreDrink } = useSipp();
  const [mode, setMode] = useState<Mode>('settimana');
  const [editing, setEditing] = useState<Editing | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [removed, setRemoved] = useState<{ day: string; d: Drink } | null>(null);
  useEffect(() => {
    if (!removed) return;
    const t = setTimeout(() => setRemoved(null), 5000);
    return () => clearTimeout(t);
  }, [removed]);
  const edit = (day: string, drink: Drink | null) => {
    setEditing(openFor(day, drink, today));
    setEditOpen(true);
  };
  const remove = (day: string, d: Drink) => {
    removeDrink(day, d.t);
    setRemoved({ day, d });
  };
  const bottom = insets.bottom + TAB_BAR_SPACE - 6;
  return (
    <View style={styles.root}>
      <Backdrop />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 18, paddingBottom: insets.bottom + TAB_BAR_SPACE + 40 }} showsVerticalScrollIndicator={false}>
        <View style={styles.pad}>
          <Reveal>
            <T variant="title" dot>
              Storico
            </T>
          </Reveal>
          <Reveal delay={stagger} style={{ marginTop: 18 }}>
            <Segmented options={MODES} value={mode} onChange={setMode} />
          </Reveal>
        </View>
        <View key={mode} style={{ marginTop: 22 }}>
          {mode === 'giorno' ? <DayView onEdit={edit} onRemove={remove} /> : mode === 'settimana' ? <WeekView /> : <MonthView />}
        </View>
        <View style={[styles.pad, { marginTop: 26 }]}>
          <TrendCard />
        </View>
      </ScrollView>

      {editing ? (
        <EntrySheet
          key={`${editing.day}-${editing.drink?.t ?? 'new'}-${editing.initialT}`}
          open={editOpen}
          bottom={bottom}
          dayStart={fromKey(editing.day).getTime()}
          maxT={editing.maxT}
          drink={editing.drink}
          initialT={editing.initialT}
          onClose={() => setEditOpen(false)}
          onSave={(d) => {
            if (editing.drink) updateDrink(editing.day, editing.drink.t, { ml: d.ml, kind: d.kind ?? 'acqua', t: d.t });
            else addDrink(d.ml, d.kind, { src: 'manual', t: d.t });
            setEditOpen(false);
          }}
          onDelete={
            editing.drink
              ? () => {
                  if (editing.drink) remove(editing.day, editing.drink);
                  setEditOpen(false);
                }
              : undefined
          }
        />
      ) : null}

      <Toast show={!!removed} bottom={insets.bottom + TAB_BAR_SPACE + 12}>
        <T variant="headline" size={16} style={{ marginLeft: 6 }}>
          {removed ? (removed.d.src === 'fix' ? 'Correzione eliminata' : `${removed.d.kind ? bev(removed.d.kind).label : 'Acqua'}: voce eliminata`) : ''}
        </T>
        <Pressable
          style={styles.undoBtn}
          onPress={() => {
            if (removed) restoreDrink(removed.day, removed.d);
            setRemoved(null);
          }}
          accessibilityRole="button"
        >
          <T style={styles.undoText}>Annulla</T>
        </Pressable>
      </Toast>
    </View>
  );
}

/* ----------------------------- TENDENZE ----------------------------- */

const SPANS = [7, 30, 90] as const;

/** Titolo della sezione con la scelta del periodo: 30 e 90 giorni sono Sipp Plus. */
function TrendHead({ span, setSpan }: { span: number; setSpan: (n: number) => void }) {
  const { plus } = usePlus();
  return (
    <View style={styles.trendHead}>
      <T variant="label" style={{ marginLeft: 4, flex: 1 }}>
        Tendenze
      </T>
      {SPANS.map((n) => {
        const on = span === n;
        const locked = n > 7 && !plus;
        return (
          <Pressable
            key={n}
            onPress={() => (locked ? router.push('/plus') : setSpan(n))}
            style={[styles.spanChip, on && styles.spanChipOn]}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${n} giorni${locked ? ', Sipp Plus' : ''}`}
          >
            {locked ? <Icon name="lock" size={11} color={C.muted} stroke={2.2} /> : null}
            <T style={[styles.spanText, on && { color: C.white }]}>{n} g</T>
          </Pressable>
        );
      })}
    </View>
  );
}

function TrendCard() {
  const { log, today, settings } = useSipp();
  const [span, setSpan] = useState(7);
  const i = computeInsights(log, today, settings, span);
  const periodo = span === 7 ? 'negli ultimi 7 giorni' : `negli ultimi ${span} giorni`;
  const prima = span === 7 ? 'della settimana prima' : `dei ${span} giorni prima`;
  if (i.logged < 2) {
    return (
      <Reveal delay={stagger * 9}>
        <TrendHead span={span} setSpan={setSpan} />
        <Glass radius={24} style={{ padding: 18 }}>
          <T variant="body" size={15}>
            Dopo qualche giorno di registrazioni qui trovi le tue abitudini: media, costanza e i momenti della giornata in cui bevi meno.
          </T>
        </Glass>
      </Reveal>
    );
  }
  const avgG = Math.round(i.avg / 250);
  const diff = i.prevAvg != null ? Math.round((i.avg - i.prevAvg) / 250) : null;
  const lines: { icon: 'chart' | 'target' | 'calendar' | 'sunrise' | 'drop'; text: string }[] = [
    {
      icon: 'chart',
      text: `In media ${avgG === 1 ? 'un bicchiere' : `${avgG} bicchieri`} al giorno ${periodo}${diff ? `, ${diff > 0 ? `${diff} in più` : `${-diff} in meno`} ${prima}` : diff === 0 ? `, come ${span === 7 ? 'la settimana prima' : 'nel periodo prima'}` : ''}.`,
    },
    { icon: 'target', text: `Obiettivo raggiunto in ${i.goalDays} giorni su ${i.logged} registrati (${Math.round(i.goalPct * 100)}%).` },
  ];
  if (i.bestWeekday !== null) lines.push({ icon: 'calendar', text: `Il giorno in cui sei più costante è ${weekdayName(i.bestWeekday)}.` });
  if (i.weakBand) lines.push({ icon: 'sunrise', text: `Bevi meno ${i.weakBand === 'sera' ? 'la sera' : i.weakBand === 'mattina' ? 'la mattina' : 'il pomeriggio'}: un bicchiere in quella fascia fa la differenza.` });
  if (i.waterShare < 0.98) lines.push({ icon: 'drop', text: `${Math.round(i.waterShare * 100)}% acqua, ${100 - Math.round(i.waterShare * 100)}% altre bevande.` });
  return (
    <Reveal delay={stagger * 9}>
      <TrendHead span={span} setSpan={setSpan} />
      <Glass radius={24} style={{ paddingHorizontal: 18 }}>
        {lines.map((l, k) => (
          <View key={k} style={[styles.trend, k > 0 && styles.entryBorder]}>
            <View style={styles.trendIcon}>
              <Icon name={l.icon} size={18} color={C.dot} />
            </View>
            <T variant="body" size={15} color={C.ink} style={{ flex: 1, lineHeight: 21 }}>
              {l.text}
            </T>
          </View>
        ))}
      </Glass>
    </Reveal>
  );
}

/* ------------------------------------------------------------------ */

function Nav({ label, sub, onPrev, onNext, canNext }: { label: string; sub?: string; onPrev: () => void; onNext: () => void; canNext: boolean }) {
  return (
    <View style={styles.nav}>
      <PressableScale onPress={onPrev} scaleTo={0.88}>
        <Glass radius={999} interactive style={styles.navBtn}>
          <Icon name="chevronLeft" size={20} />
        </Glass>
      </PressableScale>
      <View style={{ alignItems: 'center' }}>
        <T variant="headline" size={18}>
          {label}
        </T>
        {sub ? <T variant="label">{sub}</T> : null}
      </View>
      <PressableScale onPress={canNext ? onNext : undefined} scaleTo={0.88} haptic={canNext ? 'light' : 'none'}>
        <Glass radius={999} interactive style={[styles.navBtn, !canNext && { opacity: 0.35 }]}>
          <Icon name="chevronRight" size={20} />
        </Glass>
      </PressableScale>
    </View>
  );
}

function Stat({ value, label, delay }: { value: string; label: string; delay: number }) {
  return (
    <Reveal delay={delay} style={{ flex: 1 }}>
      <Glass radius={22} style={styles.stat}>
        <T variant="number" size={26}>
          {value}
        </T>
        <T variant="label" style={{ marginTop: 4 }}>
          {label}
        </T>
      </Glass>
    </Reveal>
  );
}

const OTHER_TOP = '#E7C8A6';
const OTHER_BOTTOM = '#B98A62';

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
      <T variant="label" size={12}>
        {label}
      </T>
    </View>
  );
}

/** Ciambella del giorno: quanto conta ogni bevanda, con la quota d'acqua al centro. */
function Donut({ drinks, caffeine }: { drinks: Drink[]; caffeine: number }) {
  const byKind = new Map<string, number>();
  for (const d of drinks) byKind.set(d.kind ?? 'acqua', (byKind.get(d.kind ?? 'acqua') ?? 0) + hydration(d.ml, d.kind));
  const parts = [...byKind.entries()].map(([k, v]) => ({ b: bev(k as Drink['kind']), v })).sort((a, b) => b.v - a.v);
  const sum = parts.reduce((s2, p) => s2 + p.v, 0) || 1;
  const size = 132;
  const r = 50;
  const stroke = 18;
  const circ = 2 * Math.PI * r;
  const gap = parts.length > 1 ? 3 : 0;
  const lens = parts.map((p) => (p.v / sum) * circ);
  const starts = lens.map((_, i) => lens.slice(0, i).reduce((a, b) => a + b, 0));
  const water = byKind.get('acqua') ?? 0;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
          {parts.map((p, i) => (
              <Circle
                key={p.b.key}
                cx={size / 2}
                cy={size / 2}
                r={r}
                stroke={p.b.tint}
                strokeWidth={stroke}
                fill="none"
                strokeDasharray={`${Math.max(lens[i] - gap, 1)} ${circ}`}
                strokeDashoffset={-starts[i]}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
              />
          ))}
        </Svg>
        <T variant="number" size={22}>
          {Math.round((water / sum) * 100)}%
        </T>
        <T variant="body" size={12} color={C.muted}>
          acqua
        </T>
      </View>
      <View style={{ flex: 1, gap: 8 }}>
        {parts.map((p) => (
          <View key={p.b.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: p.b.tint }} />
            <T variant="body" size={14} color={C.ink} style={{ flex: 1 }}>
              {p.b.label}
            </T>
            <T variant="body" size={14} color={C.inkSoft}>
              {ml(p.v)} ml
            </T>
          </View>
        ))}
        {caffeine > 0 ? (
          <T variant="body" size={12} color={C.flame} style={{ marginTop: 2 }}>
            Caffeina {caffeine} mg
          </T>
        ) : null}
      </View>
    </View>
  );
}

/* ----------------------------- GIORNO ----------------------------- */

function DayView({ onEdit, onRemove }: { onEdit: (day: string, d: Drink | null) => void; onRemove: (day: string, d: Drink) => void }) {
  const { log, today, settings } = useSipp();
  const [key, setKey] = useState(today);
  const day = log[key];
  const drinks = day?.drinks ?? [];
  const real = realDrinks(day);
  const total = sumDay(day);
  const goal = day?.goal ?? 0;
  const date = fromKey(key);
  const isToday = key === today;

  // per ora, da sveglia a sonno
  const hours = Array.from({ length: settings.sleepHour - settings.wakeHour + 1 }, (_, i) => settings.wakeHour + i);
  const perHour = hours.map((h) => real.filter((d) => new Date(d.t).getHours() === h)
    .reduce((s, d) => s + hydration(d.ml, d.kind), 0));
  const maxH = Math.max(500, ...perHour);
  const g = Math.round(total / 250);

  return (
    <View>
      <View style={styles.pad}>
        <Reveal delay={stagger * 2}>
          <Nav
            label={isToday ? 'Oggi' : dayLong(date)}
            sub={`${date.getDate()} ${monthName(date.getMonth())}`}
            onPrev={() => setKey(dayKey(addDays(date, -1)))}
            onNext={() => setKey(dayKey(addDays(date, 1)))}
            canNext={!isToday}
          />
        </Reveal>

        <Reveal delay={stagger * 3} style={{ marginTop: 26 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
            <T variant="display" size={72}>
              {g}
            </T>
            <T variant="headline" size={20} style={{ marginLeft: 8, marginBottom: 12 }}>
              {g === 1 ? 'bicchiere' : 'bicchieri'}
            </T>
          </View>
          <T variant="body" size={16} color={C.inkSoft}>
            {goal ? `Circa ${liters(total)} litri, il ${Math.round((total / goal) * 100)}% dell’obiettivo` : 'Nessun dato'}
          </T>
        </Reveal>
        {total > 0 ? (
          <Reveal delay={stagger * 3.5} style={{ marginTop: 18 }}>
            <Glass radius={26} style={{ padding: 18 }}>
              <Donut drinks={real} caffeine={caffeineOfDay(day)} />
            </Glass>
          </Reveal>
        ) : null}

        <Reveal delay={stagger * 4} style={{ marginTop: 22 }}>
          <Glass radius={24} style={{ padding: 18 }}>
            <View style={styles.hourChart}>
              {perHour.map((v, i) => (
                <View key={i} style={styles.hourCol}>
                  <Bar value={v / maxH} height={96} width={8} delay={i * 22} />
                </View>
              ))}
            </View>
            <View style={styles.hourAxis}>
              {hours.map((h, i) => (
                <T key={h} variant="label" size={11} style={styles.hourLabel}>
                  {i % 3 === 0 ? String(h).padStart(2, '0') : ''}
                </T>
              ))}
            </View>
          </Glass>
        </Reveal>

        <Reveal delay={stagger * 5} style={styles.logHead}>
          <T variant="label">{real.length === 1 ? 'Una bevuta' : `${real.length} bevute`}</T>
          <Pressable onPress={() => onEdit(key, null)} hitSlop={8} style={styles.addLink} accessibilityRole="button" accessibilityLabel={`Aggiungi una bevuta a ${isToday ? 'oggi' : `${dayLong(date)} ${date.getDate()}`}`}>
            <Icon name="plus" size={16} color={C.dot} stroke={2.2} />
            <T style={styles.addText}>Aggiungi</T>
          </Pressable>
        </Reveal>
        {drinks.length === 0 ? (
          <Reveal delay={stagger * 6}>
            <T variant="body">Nessuna bevuta registrata in questo giorno. Se te ne sei dimenticato, puoi aggiungerla qui.</T>
          </Reveal>
        ) : (
          <Reveal delay={stagger * 6}>
            <Glass radius={24} style={{ paddingHorizontal: 18 }}>
              {[...drinks].reverse().map((d, i) => {
                const fix = d.src === 'fix';
                const title = fix ? 'Correzione del totale' : d.kind ? bev(d.kind).label : 'Acqua';
                const sub = fix
                  ? `${d.ml > 0 ? '+' : '−'} ${glassPhrase(Math.abs(d.ml))}`
                  : `${d.est ? 'circa ' : ''}${glassPhrase(d.ml)}${d.src === 'manual' ? ', aggiunta dopo' : d.src === 'recap' ? ', dal riepilogo' : ''}`;
                return (
                  <EntryRow key={d.t} onPress={() => onEdit(key, d)} label={`${title}, ${sub}, alle ${hhmm(d.t)}. Modifica`}>
                    <View style={[styles.entry, i > 0 && styles.entryBorder]}>
                      <View style={styles.entryIcon}>
                        {fix ? <Icon name="undo" size={18} color={C.dot} /> : <DrinkArt name={drinkArt(d.ml, d.kind)} size={32} />}
                      </View>
                      <View style={{ flex: 1 }}>
                        <T variant="headline" size={17}>
                          {title}
                        </T>
                        <T variant="body" size={13} color={C.muted}>
                          {sub}
                        </T>
                      </View>
                      <T variant="label" size={13} style={{ marginRight: 12 }}>
                        {hhmm(d.t)}
                      </T>
                      <Pressable hitSlop={12} onPress={() => onRemove(key, d)} accessibilityRole="button" accessibilityLabel={`Elimina ${title.toLowerCase()} delle ${hhmm(d.t)}`} style={styles.delBtn}>
                        <Icon name="close" size={16} color={C.muted} />
                      </Pressable>
                    </View>
                  </EntryRow>
                );
              })}
            </Glass>
          </Reveal>
        )}
      </View>
    </View>
  );
}

/** Barra verticale arrotondata che si riempie dal basso. */
function Bar({ value, height, width, delay }: { value: number; height: number; width: number; delay: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withTiming(Math.min(value, 1), { duration: dur.reveal + 200, easing: ease.out }));
  }, [value, delay, p]);
  const a = useAnimatedStyle(() => ({ height: Math.max(p.value * height, value > 0 ? width : 0) }));
  return (
    <View style={{ height, width, borderRadius: width, backgroundColor: 'rgba(11,18,22,0.05)', justifyContent: 'flex-end', overflow: 'hidden' }}>
      <Animated.View style={[{ width, borderRadius: width, backgroundColor: C.dot }, a]} />
    </View>
  );
}

/* ---------------------------- SETTIMANA ---------------------------- */

function Tube({ total, other = 0, goal, isToday, future, label, delay }: { total: number; other?: number; goal: number; isToday: boolean; future: boolean; label: string; delay: number }) {
  const H = 190;
  const pct = goal > 0 ? total / goal : 0;
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withTiming(Math.min(pct, 1.15), { duration: 900, easing: ease.out }));
  }, [pct, delay, p]);
  const fill = useAnimatedStyle(() => ({ height: (p.value / 1.15) * H }));
  const reached = pct >= 1;
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <View style={{ height: 18, justifyContent: 'center' }}>
        {reached ? (
          <View style={styles.check}>
            <Icon name="check" size={10} color={C.white} stroke={2.6} />
          </View>
        ) : null}
      </View>
      <View style={[styles.tube, { height: H }, future && { opacity: 0.4 }]}>
        <Animated.View style={[styles.tubeFill, fill]}>
          <LinearGradient colors={[C.waterTop, C.waterMid, C.waterDeep]} style={StyleSheet.absoluteFill} />
          {other > 0 && total > 0 ? (
            <LinearGradient colors={[OTHER_TOP, OTHER_BOTTOM]} style={[styles.tubeOther, { height: `${Math.min(other / total, 1) * 100}%` }]} />
          ) : null}
          <View style={styles.tubeShine} />
        </Animated.View>
        <View style={[styles.tubeGoal, { bottom: H / 1.15 }]} />
      </View>
      <T variant="label" size={12} color={isToday ? C.ink : C.muted} style={{ marginTop: 10, fontFamily: isToday ? F.bold : F.medium }}>
        {label}
      </T>
      {isToday ? <View style={styles.todayDot} /> : <View style={{ height: 5, marginTop: 4 }} />}
    </View>
  );
}

function WeekView() {
  const { log, today } = useSipp();
  const [anchor, setAnchor] = useState(startOfWeek(fromKey(today)));
  const days = Array.from({ length: 7 }, (_, i) => addDays(anchor, i));
  const keys = days.map(dayKey);
  const totals = keys.map((k) => sumDay(log[k]));
  const others = keys.map((k, i) => totals[i] - waterOfDay(log[k]));
  const caffeines = keys.map((k) => caffeineOfDay(log[k]));
  const goals = keys.map((k) => log[k]?.goal ?? 0);
  const past = keys.filter((k) => k <= today);
  const avg = past.length ? totals.slice(0, past.length).reduce((a, b) => a + b, 0) / past.length : 0;
  const reached = keys.filter((k, i) => goals[i] && totals[i] >= goals[i]).length;
  const best = Math.max(...totals);
  const sum = totals.reduce((a, b) => a + b, 0);
  const end = days[6];
  const isCurrent = keys.includes(today);
  const refGoal = Math.max(...goals, 1);

  return (
    <View style={styles.pad}>
      <Reveal delay={stagger * 2}>
        <Nav
          label={isCurrent ? 'Questa settimana' : `${days[0].getDate()}–${end.getDate()} ${monthName(end.getMonth())}`}
          sub={isCurrent ? `${days[0].getDate()}–${end.getDate()} ${monthName(end.getMonth())}` : undefined}
          onPrev={() => setAnchor(addDays(anchor, -7))}
          onNext={() => setAnchor(addDays(anchor, 7))}
          canNext={!isCurrent}
        />
      </Reveal>
      <Reveal delay={stagger * 3} style={{ marginTop: 22 }}>
        <Glass radius={28} style={{ paddingVertical: 18, paddingHorizontal: 10 }}>
          <View style={{ flexDirection: 'row' }}>
            {days.map((d, i) => (
              <Tube
                key={keys[i]}
                total={totals[i]}
                other={others[i]}
                goal={goals[i] || refGoal}
                isToday={keys[i] === today}
                future={keys[i] > today}
                label={WD[i]}
                delay={i * 60}
              />
            ))}
          </View>
          {others.some((o) => o > 0) ? (
            <View style={styles.legend}>
              <Legend color={C.waterMid} label="Acqua" />
              <Legend color={OTHER_BOTTOM} label="Altre bevande" />
            </View>
          ) : null}
        </Glass>
      </Reveal>
      <View style={styles.statRow}>
        <Stat value={liters(avg, 2)} label="Media al giorno" delay={stagger * 5} />
        <Stat value={`${reached}/7`} label="Obiettivi" delay={stagger * 6} />
      </View>
      <View style={styles.statRow}>
        <Stat value={liters(sum)} label="Totale" delay={stagger * 7} />
        <Stat value={liters(best, 2)} label="Giorno migliore" delay={stagger * 8} />
      </View>
      {others.some((o) => o > 0) || caffeines.some((c) => c > 0) ? (
        <View style={styles.statRow}>
          <Stat
            value={`${sum ? Math.round((others.reduce((a, b) => a + b, 0) / sum) * 100) : 0}%`}
            label="Da altre bevande"
            delay={stagger * 9}
          />
          <Stat
            value={`${past.length ? Math.round(caffeines.slice(0, past.length).reduce((a, b) => a + b, 0) / past.length) : 0} mg`}
            label="Caffeina media"
            delay={stagger * 10}
          />
        </View>
      ) : null}
    </View>
  );
}

/* ------------------------------ MESE ------------------------------ */

function DayCell({ k, log, today, size, delay }: { k: string | null; log: Log; today: string; size: number; delay: number }) {
  const p = useSharedValue(0);
  const total = k ? sumDay(log[k]) : 0;
  const goal = k ? log[k]?.goal ?? 0 : 0;
  const pct = goal ? Math.min(total / goal, 1) : 0;
  useEffect(() => {
    p.value = withDelay(delay, withTiming(pct, { duration: 800, easing: ease.out }));
  }, [pct, delay, p]);
  const a = useAnimatedStyle(() => ({ height: p.value * size }));
  if (!k) return <View style={{ width: size, height: size }} />;
  const future = k > today;
  const reached = pct >= 1;
  return (
    <View
      style={[
        styles.cell,
        { width: size, height: size, borderRadius: size / 2 },
        k === today && { borderWidth: 1.5, borderColor: C.ink },
        future && { opacity: 0.35 },
      ]}
    >
      <Animated.View style={[styles.cellFill, a]}>
        <LinearGradient colors={[C.waterTop, C.waterMid]} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <T style={[styles.cellText, { color: reached ? C.white : C.ink }]}>{Number(k.slice(8))}</T>
    </View>
  );
}

function MonthView() {
  const { log, today, stats } = useSipp();
  const { width } = useWindowDimensions();
  const t = fromKey(today);
  const [ym, setYm] = useState({ y: t.getFullYear(), m: t.getMonth() });
  const first = new Date(ym.y, ym.m, 1);
  const daysIn = new Date(ym.y, ym.m + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const cells: (string | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: daysIn }, (_, i) => dayKey(new Date(ym.y, ym.m, i + 1))),
  ];
  const isCurrent = ym.y === t.getFullYear() && ym.m === t.getMonth();
  const size = Math.min(Math.floor((Math.min(width, 520) - 48 - 36 - 6 * 8) / 7), 44);

  const monthKeys = cells.filter((c): c is string => !!c && c <= today);
  const totals = monthKeys.map((k) => sumDay(log[k]));
  const sum = totals.reduce((a, b) => a + b, 0);
  const logged = totals.filter((x) => x > 0).length;
  const reached = monthKeys.filter((k) => log[k] && sumDay(log[k]) >= log[k].goal).length;

  return (
    <View style={styles.pad}>
      <Reveal delay={stagger * 2}>
        <Nav
          label={`${monthName(ym.m).replace(/^./, (c) => c.toUpperCase())}`}
          sub={String(ym.y)}
          onPrev={() => setYm(ym.m === 0 ? { y: ym.y - 1, m: 11 } : { y: ym.y, m: ym.m - 1 })}
          onNext={() => setYm(ym.m === 11 ? { y: ym.y + 1, m: 0 } : { y: ym.y, m: ym.m + 1 })}
          canNext={!isCurrent}
        />
      </Reveal>
      <Reveal delay={stagger * 3} style={{ marginTop: 22 }}>
        <Glass radius={28} style={{ padding: 18 }}>
          <View style={styles.grid}>
            {WD.map((d, i) => (
              <View key={i} style={{ width: size, alignItems: 'center' }}>
                <T variant="label" size={12}>
                  {d}
                </T>
              </View>
            ))}
          </View>
          <View style={[styles.grid, { marginTop: 10, rowGap: 8 }]}>
            {cells.map((k, i) => (
              <DayCell key={i} k={k} log={log} today={today} size={size} delay={i * 14} />
            ))}
          </View>
        </Glass>
      </Reveal>
      <View style={styles.statRow}>
        <Stat value={liters(sum)} label="Totale del mese" delay={stagger * 5} />
        <Stat value={logged ? liters(sum / logged, 2) : '—'} label="Media al giorno" delay={stagger * 6} />
      </View>
      <View style={styles.statRow}>
        <Stat value={`${reached}`} label="Giorni a obiettivo" delay={stagger * 7} />
        <Stat value={`${stats.bestStreak}`} label="Serie record" delay={stagger * 8} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.paper },
  pad: { paddingHorizontal: 24 },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  navBtn: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  stat: { padding: 18, minHeight: 92, justifyContent: 'space-between' },
  statRow: { flexDirection: 'row', gap: 12, marginTop: 12 },
  hourChart: { flexDirection: 'row', alignItems: 'flex-end', height: 96 },
  hourCol: { flex: 1, alignItems: 'center' },
  hourAxis: { flexDirection: 'row', marginTop: 8 },
  hourLabel: { flex: 1, textAlign: 'center' },
  entry: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  entryBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(11,18,22,0.1)' },
  entryIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(10,149,255,0.1)', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  logHead: { marginTop: 26, marginBottom: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  addLink: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, paddingHorizontal: 4 },
  addText: { fontFamily: F.semibold, fontSize: 15, color: C.azureDeep },
  delBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(11,18,22,0.05)' },
  trendHead: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  spanChip: { flexDirection: 'row', alignItems: 'center', gap: 3, minHeight: 32, paddingHorizontal: 10, borderRadius: 16, backgroundColor: 'rgba(11,18,22,0.06)' },
  spanChipOn: { backgroundColor: C.ink },
  spanText: { fontFamily: F.semibold, fontSize: 13, color: C.ink },
  trend: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  trendIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(10,149,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  undoBtn: { backgroundColor: C.ink, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 9 },
  undoText: { color: C.white, fontFamily: F.semibold, fontSize: 14 },
  tube: { width: 30, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.6)', borderWidth: 1, borderColor: 'rgba(11,18,22,0.06)', overflow: 'hidden', justifyContent: 'flex-end' },
  tubeFill: { width: '100%', borderRadius: 15, overflow: 'hidden' },
  tubeOther: { position: 'absolute', left: 0, right: 0, top: 0 },
  legend: { flexDirection: 'row', justifyContent: 'center', gap: 18, marginTop: 12, flexWrap: 'wrap' },
  splitBar: { flexDirection: 'row', height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: 'rgba(11,18,22,0.06)' },
  tubeShine: { position: 'absolute', left: 5, top: 6, bottom: 6, width: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.35)' },
  tubeGoal: { position: 'absolute', left: 6, right: 6, height: 2, borderRadius: 1, backgroundColor: 'rgba(11,18,22,0.18)' },
  check: { width: 16, height: 16, borderRadius: 8, backgroundColor: C.success, alignItems: 'center', justifyContent: 'center' },
  todayDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: C.dot, marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 8, justifyContent: 'flex-start' },
  cell: { backgroundColor: 'rgba(11,18,22,0.045)', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  cellFill: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  cellText: { fontFamily: F.semibold, fontSize: 13 },
});
