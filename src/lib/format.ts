/** 1330 -> "1.330" */
export function ml(n: number): string {
  const v = Math.round(n);
  const sign = v < 0 ? '-' : '';
  return sign + String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** 2300 -> "2,3 L" */
export function liters(n: number, digits = 1): string {
  return `${(n / 1000).toLocaleString('it-IT', { minimumFractionDigits: digits, maximumFractionDigits: digits })} L`;
}

export function hhmm(t: number | Date): string {
  const d = typeof t === 'number' ? new Date(t) : t;
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

const DAYS = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'];
const MONTHS = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

export const dayShort = (d: Date) => DAYS[d.getDay()].slice(0, 3);
export const dayLong = (d: Date) => DAYS[d.getDay()];
export const monthName = (m: number) => MONTHS[m];
export const dateLabel = (d: Date) => `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
