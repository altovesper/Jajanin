import { toMinutes } from "@jajanin/domain";
import { sql } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import {
  AccessError,
  CheckoutError,
  DEMO_DATE,
  DEMO_NOW,
  type Jajanin,
  type Persona,
  type Session,
  applyOrderAction,
  claimDelivery,
  createDatabase,
  generateSeed,
  loadBalances,
  loadCatalog,
  loadOrders,
  loadPersonas,
  loadSlotLoads,
  loadTopups,
  markTopupPaid,
  myBalance,
  placeCheckout,
  requestTopup,
  reviewTopup,
  seed,
  sessionFor,
  wib,
  withSession,
} from "../src";

let db: Jajanin;
let rows: ReturnType<typeof generateSeed>;
let schoolId: string;
let personas: Persona[];
const at = () => wib(DEMO_DATE, DEMO_NOW);
const now = toMinutes(DEMO_NOW);

/** Drizzle wraps Postgres errors; the database's own message is in cause. */
async function failure(p: Promise<unknown>): Promise<string> {
  try {
    await p;
    return "no error";
  } catch (e) {
    return `${(e as Error).message} ${((e as Error).cause as Error | undefined)?.message ?? ""}`;
  }
}

const as = (name: string, role: Persona["role"]): Session => {
  const p = personas.find((x) => x.name === name && x.role === role);
  if (!p) throw new Error(`no persona ${name} ${role}`);
  return sessionFor(schoolId, p);
};

beforeAll(async () => {
  db = await createDatabase();
  rows = await seed(db);
  ({ schoolId, personas } = await loadPersonas(db, "sma-contoh-nusantara"));
}, 120_000);

describe("seed", () => {
  it("is deterministic", () => {
    expect(JSON.stringify(generateSeed())).toBe(JSON.stringify(rows));
  });

  it("has 17 booths with 6 to 7 menu items priced 1 to 15 coins", () => {
    const school = rows.schools[0]!.id;
    const booths = rows.booths.filter((b) => b.schoolId === school);
    expect(booths).toHaveLength(17);
    for (const b of booths) {
      const items = rows.menuItems.filter((m) => m.boothId === b.id);
      expect(items.length).toBeGreaterThanOrEqual(6);
      for (const m of items) expect(m.priceCoins).toBeLessThanOrEqual(15);
    }
  });

  it("keeps every coin accounted for: all wallets sum to zero, none negative", async () => {
    const r = await db.admin.execute<{ total: number; negative: number }>(sql`
      SELECT (SELECT sum(amount_coins) FROM ledger_entries)::int AS total,
             (SELECT count(*) FROM wallet_balances WHERE owner_type <> 'school_cash' AND balance_coins < 0)::int AS negative`);
    expect(r.rows[0]).toEqual({ total: 0, negative: 0 });
  });

  it("holds in escrow exactly what open orders are worth", async () => {
    const r = await db.admin.execute<{ escrow: number; open: number }>(sql`
      SELECT (SELECT balance_coins FROM wallet_balances WHERE owner_type = 'school_escrow' AND school_id = ${schoolId})::int AS escrow,
             (SELECT coalesce(sum(subtotal_coins + delivery_fee_coins), 0) FROM orders
               WHERE school_id = ${schoolId} AND status NOT IN ('completed', 'rejected', 'cancelled', 'expired'))::int AS open`);
    expect(r.rows[0]!.escrow).toBe(r.rows[0]!.open);
  });
});

describe("row-level security", () => {
  it("shows a buyer only their own orders and wallet", async () => {
    const nadia = as("Nadia Putri", "buyer");
    const [orders, balances] = await withSession(db, nadia, async (tx) => [await loadOrders(tx), await loadBalances(tx)] as const);
    expect(orders.length).toBeGreaterThan(0);
    expect(new Set(orders.map((o) => o.buyerId))).toEqual(new Set([nadia.userId]));
    expect(balances.filter((b) => b.balanceCoins !== 0 && b.ownerId !== nadia.userId).every((b) => b.ownerType !== "user")).toBe(true);
    expect(balances.find((b) => b.ownerId === nadia.userId)!.balanceCoins).toBeGreaterThan(0);
  });

  it("shows booth staff only their booth's orders", async () => {
    const sri = as("Bu Sri Wahyuni", "booth_staff");
    const orders = await withSession(db, sri, (tx) => loadOrders(tx, { serviceDate: DEMO_DATE }));
    const catalog = await withSession(db, sri, (tx) => loadCatalog(tx));
    expect(orders.filter((o) => o.breakSlotId === catalog.slots[0]!.id && o.status !== "rejected")).toHaveLength(17);
    expect(new Set(orders.map((o) => o.boothId))).toEqual(new Set([sri.boothId]));
  });

  it("never shows another school's rows, even by id", async () => {
    const other = rows.schools.find((s) => s.slug === "smp-contoh-harapan")!.id;
    const visible = await withSession(db, as("Pak Dimas Prasetyo", "admin"), async (tx) => {
      const r = await tx.execute<{ n: number }>(sql`
        SELECT (SELECT count(*) FROM users WHERE school_id = ${other})
             + (SELECT count(*) FROM booths WHERE school_id = ${other})
             + (SELECT count(*) FROM ledger_entries WHERE school_id = ${other})
             + (SELECT count(*) FROM topup_requests WHERE school_id = ${other}) AS n`);
      return Number(r.rows[0]!.n);
    });
    expect(visible).toBe(0);
  });

  it("refuses to write into another school", async () => {
    const other = rows.schools.find((s) => s.slug === "smp-contoh-harapan")!.id;
    await expect(
      withSession(db, as("Pak Dimas Prasetyo", "admin"), (tx) =>
        tx.execute(sql`INSERT INTO delivery_points (id, school_id, name, zone) VALUES (gen_random_uuid(), ${other}, 'Titipan', 'x')`),
      ),
    ).rejects.toThrow();
  });

  it("rejects a role the person does not have", async () => {
    const nadia = as("Nadia Putri", "buyer");
    await expect(withSession(db, { ...nadia, role: "admin" }, async () => 1)).rejects.toThrow(AccessError);
  });

  it("lets a buyer mark a top-up paid but not approve it", async () => {
    const nadia = as("Nadia Putri", "buyer");
    const { id } = await withSession(db, nadia, (tx) => requestTopup(tx, nadia, 20, at()));
    await withSession(db, nadia, (tx) => markTopupPaid(tx, nadia, id, at(), true));
    await expect(
      withSession(db, nadia, (tx) => tx.execute(sql`UPDATE topup_requests SET status = 'approved' WHERE id = ${id}`)),
    ).rejects.toThrow();
    const before = await withSession(db, nadia, (tx) => myBalance(tx, nadia));
    const admin = as("Pak Dimas Prasetyo", "admin");
    await withSession(db, admin, (tx) => reviewTopup(tx, admin, id, { approve: true }, at()));
    expect(await withSession(db, nadia, (tx) => myBalance(tx, nadia))).toBe(before + 20);
  });
});

describe("ledger guards", () => {
  it("rejects an unbalanced posting at commit", async () => {
    const admin = as("Pak Dimas Prasetyo", "admin");
    await expect(
      withSession(db, admin, async (tx) => {
        const w = (await tx.execute<{ id: string }>(sql`SELECT id FROM wallets WHERE owner_type = 'school_cash'`)).rows[0]!.id;
        await tx.execute(sql`INSERT INTO ledger_transactions (id, school_id, kind, ref_type, ref_id, memo)
                             VALUES ('00000000-0000-7000-8000-000000000001', ${schoolId}, 'topup', 'test', gen_random_uuid(), 'x')`);
        await tx.execute(sql`INSERT INTO ledger_entries (id, school_id, transaction_id, wallet_id, amount_coins)
                             VALUES (gen_random_uuid(), ${schoolId}, '00000000-0000-7000-8000-000000000001', ${w}, -5)`);
      }),
    ).rejects.toSatisfy((e: Error) => /tidak seimbang/.test(`${e.message} ${(e.cause as Error | undefined)?.message}`));
  });

  it("never lets a ledger line be edited or deleted", async () => {
    expect(await failure(db.admin.execute(sql`UPDATE ledger_entries SET amount_coins = 1 WHERE id = (SELECT id FROM ledger_entries LIMIT 1)`))).toMatch(
      /tidak bisa diubah/,
    );
  });

  it("refuses an illegal status jump", async () => {
    const order = rows.orders.find((o) => o.status === "paid" && o.schoolId === schoolId)!;
    expect(await failure(db.admin.execute(sql`UPDATE orders SET status = 'completed' WHERE id = ${order.id}`))).toMatch(/tidak bisa berpindah/);
  });
});

describe("order flow", () => {
  it("runs buyer, booth and driver end to end, and pays everyone from escrow", async () => {
    const nadia = as("Nadia Putri", "buyer");
    const catalog = await withSession(db, nadia, (tx) => loadCatalog(tx));
    const geprek = catalog.booths.find((b) => b.slug === "nasi-ayam-geprek")!;
    const item = catalog.menu.find((m) => m.boothId === geprek.id && m.isAvailable)!;
    const teh = catalog.menu.find((m) => m.name === "Es Teh Manis")!;
    const point = catalog.points.find((p) => p.name === "Kelas XI IPA 2")!;
    const before = await withSession(db, nadia, (tx) => myBalance(tx, nadia));

    const result = await withSession(db, nadia, (tx) =>
      placeCheckout(tx, nadia, {
        lines: [{ menuItemId: item.id, qty: 1 }, { menuItemId: teh.id, qty: 1 }],
        breakSlotId: catalog.slots[0]!.id,
        fulfillment: "delivery",
        deliveryPointId: point.id,
        serviceDate: DEMO_DATE,
        nowMinutes: now,
        at: at(),
      }),
    );
    expect(result.orders).toHaveLength(2);
    expect(await withSession(db, nadia, (tx) => myBalance(tx, nadia))).toBe(before - result.totalCoins);

    const order = result.orders.find((o) => o.boothId === geprek.id)!;
    const booth = as("Mbak Wulan Sari", "booth_staff");
    for (const action of ["accept", "start", "mark_ready"] as const) {
      await withSession(db, booth, (tx) => applyOrderAction(tx, booth, order.id, action, { at: at() }));
    }
    const raka = as("Raka Aditya", "driver");
    const tasks = await withSession(db, raka, (tx) => loadOrders(tx, { awaitingDriverOnly: true }));
    expect(tasks.map((t) => t.id)).toContain(order.id);
    await withSession(db, raka, (tx) => claimDelivery(tx, raka, order.id, at()));
    await withSession(db, raka, (tx) => applyOrderAction(tx, raka, order.id, "driver_pickup", { at: at() }));
    await withSession(db, raka, (tx) => applyOrderAction(tx, raka, order.id, "driver_arrive", { at: at() }));
    await expect(
      withSession(db, raka, (tx) => applyOrderAction(tx, raka, order.id, "driver_handover", { at: at(), code: "0000x" })),
    ).rejects.toThrow(/tidak cocok/);
    const mine = await withSession(db, nadia, (tx) => loadOrders(tx, { buyerId: nadia.userId }));
    const code = mine.find((o) => o.id === order.id)!.handoverCode!;
    const rakaBefore = await withSession(db, raka, (tx) => myBalance(tx, raka));
    const status = await withSession(db, raka, (tx) => applyOrderAction(tx, raka, order.id, "driver_handover", { at: at(), code }));
    expect(status).toBe("completed");
    const fee = mine.find((o) => o.id === order.id)!.deliveryFeeCoins;
    expect(await withSession(db, raka, (tx) => myBalance(tx, raka))).toBe(rakaBefore + fee);
  });

  it("gives every coin back when the buyer cancels", async () => {
    const nadia = as("Nadia Putri", "buyer");
    const catalog = await withSession(db, nadia, (tx) => loadCatalog(tx));
    const item = catalog.menu.find((m) => m.name === "Jus Alpukat")!;
    const before = await withSession(db, nadia, (tx) => myBalance(tx, nadia));
    const { orders } = await withSession(db, nadia, (tx) =>
      placeCheckout(tx, nadia, {
        lines: [{ menuItemId: item.id, qty: 2 }],
        breakSlotId: catalog.slots[1]!.id,
        fulfillment: "pickup",
        deliveryPointId: null,
        serviceDate: DEMO_DATE,
        nowMinutes: now,
        at: at(),
      }),
    );
    await withSession(db, nadia, (tx) => applyOrderAction(tx, nadia, orders[0]!.id, "cancel", { at: at(), reason: "Salah pilih" }));
    expect(await withSession(db, nadia, (tx) => myBalance(tx, nadia))).toBe(before);
  });

  it("turns buyers away from a full slot, in the domain and in the database", async () => {
    const nadia = as("Nadia Putri", "buyer");
    const catalog = await withSession(db, nadia, (tx) => loadCatalog(tx));
    const bakso = catalog.booths.find((b) => b.slug === "bakso-urat")!;
    const loads = await withSession(db, nadia, (tx) => loadSlotLoads(tx, DEMO_DATE));
    const load = loads.find((l) => l.boothId === bakso.id && l.breakSlotId === catalog.slots[0]!.id)!;
    expect(load.active).toBe(load.max);
    const item = catalog.menu.find((m) => m.boothId === bakso.id)!;
    await expect(
      withSession(db, nadia, (tx) =>
        placeCheckout(tx, nadia, {
          lines: [{ menuItemId: item.id, qty: 1 }],
          breakSlotId: catalog.slots[0]!.id,
          fulfillment: "pickup",
          deliveryPointId: null,
          serviceDate: DEMO_DATE,
          nowMinutes: now,
          at: at(),
        }),
      ),
    ).rejects.toBeInstanceOf(CheckoutError);
  });

  it("lists the admin's validation queue", async () => {
    const admin = as("Pak Dimas Prasetyo", "admin");
    const pending = await withSession(db, admin, (tx) => loadTopups(tx, { statuses: ["pending_review"] }));
    expect(pending.length).toBe(7);
  });
});
