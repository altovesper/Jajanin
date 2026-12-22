import { beforeAll, describe, expect, it } from "vitest";
import {
  DEMO_DATE,
  type Jajanin,
  type Persona,
  createDatabase,
  loadCatalog,
  loadMyLedger,
  loadOrders,
  loadPersonas,
  loadSlotLoads,
  seed,
  sessionFor,
  withSession,
} from "../src";
import { MemoryDb, generateSeed } from "../src/memory";

let db: Jajanin;
let mem: MemoryDb;
let schoolId: string;
let personas: Persona[];

beforeAll(async () => {
  db = await createDatabase();
  await seed(db);
  ({ schoolId, personas } = await loadPersonas(db, "sma-contoh-nusantara"));
  mem = new MemoryDb(generateSeed());
}, 120_000);

const persona = (name: string, role: Persona["role"]) => personas.find((p) => p.name === name && p.role === role)!;

describe("memory view matches Postgres", () => {
  it("has the same catalog", async () => {
    const p = persona("Nadia Putri", "buyer");
    const fromDb = await withSession(db, sessionFor(schoolId, p), (tx) => loadCatalog(tx));
    expect(mem.catalog()).toEqual(fromDb);
  });

  it("has the same slot loads", async () => {
    const p = persona("Nadia Putri", "buyer");
    const fromDb = await withSession(db, sessionFor(schoolId, p), (tx) => loadSlotLoads(tx, DEMO_DATE));
    const key = (l: { boothId: string; breakSlotId: string }) => `${l.boothId}:${l.breakSlotId}`;
    expect([...mem.loads(DEMO_DATE)].sort((a, b) => (key(a) < key(b) ? -1 : 1))).toEqual([...fromDb].sort((a, b) => (key(a) < key(b) ? -1 : 1)));
  });

  it("shows the buyer the same orders and wallet lines", async () => {
    const p = persona("Nadia Putri", "buyer");
    const s = sessionFor(schoolId, p);
    const [orders, ledger] = await withSession(db, s, async (tx) => [await loadOrders(tx, { buyerId: p.userId }), await loadMyLedger(tx, "user", p.userId)] as const);
    expect(mem.orders({ userId: p.userId, role: "buyer" }, { buyerId: p.userId })).toEqual(orders);
    expect(mem.ledger("user", p.userId)).toEqual(ledger);
  });

  it("shows the driver the same open tasks", async () => {
    const p = persona("Raka Aditya", "driver");
    const fromDb = await withSession(db, sessionFor(schoolId, p), (tx) => loadOrders(tx, { awaitingDriverOnly: true }));
    expect(mem.orders({ userId: p.userId, role: "driver" }, { awaitingDriverOnly: true })).toEqual(fromDb);
  });
});
