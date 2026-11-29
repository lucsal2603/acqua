export type Activity = 'sedentario' | 'leggero' | 'moderato' | 'intenso';
export type Needs = { caldo: boolean; gravidanza: boolean; allattamento: boolean };

export const ACTIVITIES: { key: Activity; label: string; hint: string; extra: number }[] = [
  { key: 'sedentario', label: 'Sedentario', hint: 'Lavoro d’ufficio, nessun allenamento', extra: 0 },
  { key: 'leggero', label: 'Leggero', hint: '1–2 allenamenti a settimana', extra: 250 },
  { key: 'moderato', label: 'Moderato', hint: '3–4 allenamenti a settimana', extra: 500 },
  { key: 'intenso', label: 'Intenso', hint: '5+ allenamenti o lavoro fisico', extra: 800 },
];

export const NEEDS: { key: keyof Needs; label: string; hint: string; extra: number }[] = [
  { key: 'caldo', label: 'Clima caldo', hint: 'Temperature elevate o ambienti caldi', extra: 500 },
  { key: 'gravidanza', label: 'Gravidanza', hint: 'Fabbisogno aumentato', extra: 300 },
  { key: 'allattamento', label: 'Allattamento', hint: 'Fabbisogno aumentato', extra: 700 },
];

const round50 = (n: number) => Math.round(n / 50) * 50;

export type GoalBreakdown = { base: number; activity: number; needs: number; total: number };

/** Base 33 ml/kg + attività + esigenze individuali, arrotondato a 50 ml. */
export function computeGoal(weightKg: number, activity: Activity, needs: Needs): GoalBreakdown {
  const base = round50(weightKg * 33);
  const act = ACTIVITIES.find((a) => a.key === activity)?.extra ?? 0;
  const nd = NEEDS.reduce((s, n) => s + (needs[n.key] ? n.extra : 0), 0);
  return { base, activity: act, needs: nd, total: base + act + nd };
}
