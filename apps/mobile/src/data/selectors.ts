import type { MemoryDb } from "@jajanin/db/memory";
import { TERMINAL, canOrderFor, slotLoad } from "@jajanin/domain";
import { DEMO_DAY, NOW_MINUTES } from "./store";

// Small read helpers shared by several screens.

export function viewerOf(me: { id: string }, role: "buyer" | "driver" = "buyer") {
  return { userId: me.id, role } as const;
}

export function myTodayOrders(db: MemoryDb, userId: string) {
  return db.orders({ userId, role: "buyer" }, { serviceDate: DEMO_DAY, buyerId: userId });
}

export function activeOrders(db: MemoryDb, userId: string) {
  return myTodayOrders(db, userId).filter((o) => !TERMINAL.has(o.status));
}

export function openSlot(db: MemoryDb) {
  const slots = db.catalog().slots;
  return slots.find((s) => canOrderFor(s, NOW_MINUTES)) ?? null;
}

export function loadFor(db: MemoryDb, boothId: string, slotId: string) {
  const row = db.loads(DEMO_DAY).find((l) => l.boothId === boothId && l.breakSlotId === slotId);
  return slotLoad(row?.active ?? 0, row?.max ?? 0);
}

/** Cart lines with menu and booth, grouped per booth in display order. */
export function cartGroups(db: MemoryDb, cart: Record<string, number>) {
  const catalog = db.catalog();
  const menu = new Map(catalog.menu.map((m) => [m.id, m]));
  const groups = new Map<string, { boothId: string; lines: { id: string; name: string; priceCoins: number; qty: number }[]; subtotal: number }>();
  for (const [id, qty] of Object.entries(cart)) {
    const m = menu.get(id);
    if (!m || qty <= 0) continue;
    const g = groups.get(m.boothId) ?? { boothId: m.boothId, lines: [], subtotal: 0 };
    g.lines.push({ id, name: m.name, priceCoins: m.priceCoins, qty });
    g.subtotal += m.priceCoins * qty;
    groups.set(m.boothId, g);
  }
  return catalog.booths.filter((b) => groups.has(b.id)).map((b) => ({ booth: b, ...groups.get(b.id)! }));
}
