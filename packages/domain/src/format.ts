import { type IsoDate, dayOfWeek } from "./dates";

const whole = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const WEEKDAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

/** 1 koin = Rp1.000 in the demo school. Kept here so both apps agree. */
export const COIN_VALUE_IDR = 1_000;

/** "12 koin". Always the word, never "12 K". */
export function formatCoins(amount: number): string {
  return `${whole.format(Math.round(amount))} koin`;
}

/** "+12 koin" / "-12 koin" for ledger lines. */
export function formatCoinsSigned(amount: number): string {
  const sign = amount > 0 ? "+" : amount < 0 ? "-" : "";
  return `${sign}${formatCoins(Math.abs(amount))}`;
}

/** Rp12.500, -Rp3.000 */
export function formatRupiah(amount: number): string {
  const sign = amount < 0 ? "-" : "";
  return `${sign}Rp${whole.format(Math.abs(Math.round(amount)))}`;
}

/** 1.204 */
export function formatNumber(value: number): string {
  return whole.format(value);
}

/** 12,5% from a 0..1 ratio. */
export function formatPercent(ratio: number): string {
  return `${decimal.format(ratio * 100)}%`;
}

/** 20 Des 2026, or Sen, 20 Des 2026 with the weekday. */
export function formatDate(date: IsoDate, options: { weekday?: boolean } = {}): string {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const base = `${d} ${MONTHS[m - 1]} ${y}`;
  return options.weekday ? `${WEEKDAYS[dayOfWeek(date)]}, ${base}` : base;
}

/** "09:45" or minutes since midnight -> "09.45". */
export function formatTime(time: string | number): string {
  const minutes = typeof time === "number" ? time : toMinutes(time);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}.${String(m).padStart(2, "0")}`;
}

/** "HH:MM" -> minutes since midnight. */
export function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number) as [number, number];
  return h * 60 + m;
}

/** "18 menit lagi", "1 jam 5 menit lagi". */
export function formatMinutesLeft(minutes: number): string {
  if (minutes <= 0) return "sudah lewat";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} menit lagi`;
  return m === 0 ? `${h} jam lagi` : `${h} jam ${m} menit lagi`;
}
