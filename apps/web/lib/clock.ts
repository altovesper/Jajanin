import { DEMO_DATE, DEMO_NOW } from "@jajanin/db/memory";
import { toMinutes } from "@jajanin/domain";

// The demo lives on Sen, 21 Des 2026 at 09.12, 18 minutes before ordering
// for Istirahat 1 closes, so every visit and every screenshot looks the
// same. Writes still get distinct timestamps: real seconds since the page
// opened are added, capped so the clock never crosses the cutoff.

const opened = typeof performance !== "undefined" ? performance.now() : 0;
const MAX_DRIFT_MS = 15 * 60 * 1000;

export const DEMO_DAY = DEMO_DATE;
export const NOW_MINUTES = toMinutes(DEMO_NOW);

export function demoAt(): Date {
  const drift = Math.min(MAX_DRIFT_MS, (typeof performance !== "undefined" ? performance.now() : 0) - opened);
  return new Date(new Date(`${DEMO_DATE}T${DEMO_NOW}:00+07:00`).getTime() + drift);
}

/** "09.14" in WIB from an ISO timestamp. */
export function wibTime(isoString: string): string {
  const d = new Date(new Date(isoString).getTime() + 7 * 3600_000);
  return `${String(d.getUTCHours()).padStart(2, "0")}.${String(d.getUTCMinutes()).padStart(2, "0")}`;
}

/** "2026-12-21" in WIB from an ISO timestamp. */
export function wibDate(isoString: string): string {
  return new Date(new Date(isoString).getTime() + 7 * 3600_000).toISOString().slice(0, 10);
}
