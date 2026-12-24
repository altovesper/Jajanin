import { DEMO_DATE, MemoryDb, generateSeed } from "@jajanin/db/memory";
import { REFUNDED, cutoffMinutes } from "@jajanin/domain";

// Every number on the landing page is computed from the same seed the app
// runs on, at build time, so the page and the app can never disagree.

export interface LandingData {
  schoolName: string;
  booths: number;
  foodBooths: number;
  menus: number;
  weekOrders: number;
  weekCoins: number;
  weekDays: number;
  deliveryShare: number;
  slotOneShare: number;
  ledgerTransactions: number;
  ledgerSum: number;
  medianReadyMinutes: number;
  drivers: number;
  topBooth: { name: string; orders: number };
  /** Every booth with its load for the first break today, for the kiosk row. */
  kiosks: { id: string; name: string; kind: "food" | "drink"; photo: string | null; active: number; max: number }[];
  slotOne: { name: string; startsAt: string; cutoff: number };
}

export function loadLandingData(): LandingData {
  const rows = generateSeed();
  const db = new MemoryDb(rows);
  const catalog = db.catalog();
  const mine = <T extends { schoolId: string }>(list: T[]) => list.filter((r) => r.schoolId === db.schoolId);
  const slotOne = catalog.slots[0]!.id;

  const week = mine(rows.orders).filter((o) => o.serviceDate !== DEMO_DATE && !REFUNDED.has(o.status!));
  const days = new Set(week.map((o) => o.serviceDate)).size;
  const byBooth = new Map<string, number>();
  for (const o of week) byBooth.set(o.boothId, (byBooth.get(o.boothId) ?? 0) + 1);
  const [topId, topOrders] = [...byBooth].sort((a, b) => b[1] - a[1])[0]!;

  // Minutes from paying to being ready, per completed order.
  const events = mine(rows.orderEvents);
  const readyMinutes: number[] = [];
  for (const o of week) {
    const paid = events.find((e) => e.orderId === o.id && e.toStatus === "paid");
    const ready = events.find((e) => e.orderId === o.id && (e.toStatus === "ready" || e.toStatus === "awaiting_driver"));
    if (paid && ready) readyMinutes.push((new Date(ready.at!).getTime() - new Date(paid.at!).getTime()) / 60000);
  }
  readyMinutes.sort((a, b) => a - b);

  const entries = mine(rows.ledgerEntries);
  const todayLoads = db.loads(DEMO_DATE);
  const firstSlot = catalog.slots[0]!;
  return {
    schoolName: catalog.school.name,
    booths: catalog.booths.length,
    foodBooths: catalog.booths.filter((b) => b.kind === "food").length,
    menus: catalog.menu.length,
    weekOrders: week.length,
    weekCoins: week.reduce((a, o) => a + o.subtotalCoins + (o.deliveryFeeCoins ?? 0), 0),
    weekDays: days,
    deliveryShare: week.filter((o) => o.fulfillment === "delivery").length / Math.max(1, week.length),
    slotOneShare: week.filter((o) => o.breakSlotId === slotOne).length / Math.max(1, week.length),
    ledgerTransactions: mine(rows.ledgerTransactions).length,
    ledgerSum: entries.reduce((a, e) => a + e.amountCoins, 0),
    medianReadyMinutes: Math.round(readyMinutes[Math.floor(readyMinutes.length / 2)] ?? 0),
    drivers: mine(rows.driverProfiles).length,
    topBooth: { name: catalog.booths.find((b) => b.id === topId)?.name ?? "", orders: topOrders },
    kiosks: catalog.booths.map((b) => {
      const l = todayLoads.find((r) => r.boothId === b.id && r.breakSlotId === slotOne);
      return { id: b.id, name: b.name, kind: b.kind, photo: b.photoUrl ? b.photoUrl.replace("/menu/", "/menu/cover-") : null, active: l?.active ?? 0, max: l?.max ?? 0 };
    }),
    slotOne: { name: firstSlot.name, startsAt: firstSlot.startsAt, cutoff: cutoffMinutes(firstSlot) },
  };
}
