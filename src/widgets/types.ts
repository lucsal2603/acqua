export type SippWidgetProps = {
  day: string; // YYYY-MM-DD a cui si riferisce "total"
  total: number;
  goal: number;
  streak: number;
  pending: { ml: number; t: number }[]; // sorsi aggiunti dal widget, non ancora letti dall'app
};

export const EMPTY_WIDGET: SippWidgetProps = { day: '', total: 0, goal: 2000, streak: 0, pending: [] };
