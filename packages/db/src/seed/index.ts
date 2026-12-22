import { sql } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import type { Jajanin } from "../client";
import * as s from "../schema";
import { type SeedRows, generateSeed } from "./generate";

export { DEMO_DATE, DEMO_NOW, generateSeed, wib } from "./generate";
export type { SeedRows } from "./generate";

/** Loads the demo data as admin. Insert order follows foreign keys. */
export async function seed({ admin }: Jajanin, rows: SeedRows = generateSeed()): Promise<SeedRows> {
  const plan: [PgTable, unknown[]][] = [
    [s.schools, rows.schools],
    [s.users, rows.users],
    [s.userRoles, rows.userRoles],
    [s.booths, rows.booths],
    [s.boothMembers, rows.boothMembers],
    [s.menuItems, rows.menuItems],
    [s.breakSlots, rows.breakSlots],
    [s.boothSlotCapacities, rows.boothSlotCapacities],
    [s.deliveryPoints, rows.deliveryPoints],
    [s.wallets, rows.wallets],
    [s.ledgerTransactions, rows.ledgerTransactions],
    [s.ledgerEntries, rows.ledgerEntries],
    [s.checkouts, rows.checkouts],
    [s.orders, rows.orders],
    [s.orderItems, rows.orderItems],
    [s.orderEvents, rows.orderEvents],
    [s.driverApplications, rows.driverApplications],
    [s.driverProfiles, rows.driverProfiles],
    [s.deliveries, rows.deliveries],
    [s.topupRequests, rows.topupRequests],
    [s.auditLogs, rows.auditLogs],
  ];
  await admin.transaction(async (tx) => {
    // The generator builds every posting through the domain functions, and
    // the tests re-check the totals afterwards, so per-row triggers are
    // skipped for the bulk load. That keeps the first visit in the browser fast.
    await tx.execute(sql`SET LOCAL session_replication_role = replica`);
    for (const [table, values] of plan) {
      for (let i = 0; i < values.length; i += 500) {
        await tx.insert(table).values(values.slice(i, i + 500) as never);
      }
    }
  });
  return rows;
}
