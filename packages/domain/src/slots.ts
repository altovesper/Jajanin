import { formatMinutesLeft, formatTime, toMinutes } from "./format";

// Orders are placed for a break slot, not for "now". Each slot closes for
// new orders a few minutes before the bell so kitchens can cook, and each
// booth caps how many orders it takes per slot.

export interface BreakSlot {
  id: string;
  name: string;
  /** "09:45" */
  startsAt: string;
  endsAt: string;
  orderCutoffMinutes: number;
  sortOrder?: number;
}

export type SlotPhase = "open" | "closing_soon" | "closed" | "serving" | "over";

export interface SlotState {
  phase: SlotPhase;
  /** Minutes since midnight when ordering closes. */
  cutoffAt: number;
  minutesToCutoff: number;
  /** "Pesan sebelum 09.30" */
  headline: string;
  /** "18 menit lagi" */
  detail: string;
}

/** Ordering closes `orderCutoffMinutes` before the slot starts. */
export function cutoffMinutes(slot: BreakSlot): number {
  return toMinutes(slot.startsAt) - slot.orderCutoffMinutes;
}

/** Where a slot stands at `now` (minutes since midnight, school time). */
export function slotState(slot: BreakSlot, now: number): SlotState {
  const cutoffAt = cutoffMinutes(slot);
  const start = toMinutes(slot.startsAt);
  const end = toMinutes(slot.endsAt);
  const minutesToCutoff = cutoffAt - now;
  const window = `${formatTime(slot.startsAt)}–${formatTime(slot.endsAt)}`;

  if (now < cutoffAt) {
    return {
      phase: minutesToCutoff <= 10 ? "closing_soon" : "open",
      cutoffAt,
      minutesToCutoff,
      headline: `Pesan sebelum ${formatTime(cutoffAt)}`,
      detail: formatMinutesLeft(minutesToCutoff),
    };
  }
  if (now < start) {
    return { phase: "closed", cutoffAt, minutesToCutoff, headline: "Pemesanan ditutup", detail: `Dapur menyiapkan untuk ${window}` };
  }
  if (now < end) {
    return { phase: "serving", cutoffAt, minutesToCutoff, headline: "Sedang istirahat", detail: `Ambil sampai ${formatTime(slot.endsAt)}` };
  }
  return { phase: "over", cutoffAt, minutesToCutoff, headline: "Sudah lewat", detail: window };
}

export function canOrderFor(slot: BreakSlot, now: number): boolean {
  const phase = slotState(slot, now).phase;
  return phase === "open" || phase === "closing_soon";
}

/** The first slot still taking orders, in time order. */
export function nextOpenSlot<T extends BreakSlot>(slots: readonly T[], now: number): T | null {
  return [...slots].sort((a, b) => toMinutes(a.startsAt) - toMinutes(b.startsAt)).find((s) => canOrderFor(s, now)) ?? null;
}

export type LoadLevel = "free" | "busy" | "full";

export interface SlotLoad {
  active: number;
  max: number;
  left: number;
  ratio: number;
  level: LoadLevel;
  /** "7 tersisa", "Hampir penuh · 3 tersisa", "Penuh" */
  label: string;
}

/** Kitchen load for one booth in one slot. Busy from 80% so buyers spread out early. */
export function slotLoad(active: number, max: number): SlotLoad {
  const left = Math.max(0, max - active);
  const ratio = max === 0 ? 1 : Math.min(1, active / max);
  const level: LoadLevel = left === 0 ? "full" : ratio >= 0.8 ? "busy" : "free";
  const label = level === "full" ? "Penuh" : level === "busy" ? `Hampir penuh · ${left} tersisa` : `${left} tersisa`;
  return { active, max, left, ratio, level, label };
}
