import type { BreakSlot, DriverApplicationStatus, Fulfillment, LedgerKind, OrderStatus, TopupStatus, WalletOwnerType } from "@jajanin/domain";
import { sql } from "drizzle-orm";
import type { Tx } from "./client";

// Read models shared by both apps. The web runs these SQL queries inside an
// RLS session; the mobile app builds the same shapes from seed rows in
// memory.ts. Field names are the contract between the two.

export interface SchoolInfo {
  id: string;
  name: string;
  slug: string;
  city: string;
}

export interface SlotInfo extends BreakSlot {
  sortOrder: number;
}

export interface PointInfo {
  id: string;
  name: string;
  zone: string;
}

export interface BoothInfo {
  id: string;
  slug: string;
  name: string;
  kind: "food" | "drink";
  icon: string;
  tagline: string;
  /** "/menu/soto-ayam.webp", or null to fall back to the icon mark. */
  photoUrl: string | null;
  location: string;
  opensAt: string;
  closesAt: string;
  keeperName: string;
}

export interface MenuInfo {
  id: string;
  boothId: string;
  name: string;
  description: string;
  photoUrl: string | null;
  priceCoins: number;
  allergens: string[];
  tags: string[];
  isAvailable: boolean;
  sortOrder: number;
}

export interface Catalog {
  school: SchoolInfo;
  slots: SlotInfo[];
  points: PointInfo[];
  booths: BoothInfo[];
  menu: MenuInfo[];
}

export interface LoadRow {
  boothId: string;
  breakSlotId: string;
  active: number;
  max: number;
}

export interface OrderView {
  id: string;
  pickupCode: string;
  status: OrderStatus;
  fulfillment: Fulfillment;
  boothId: string;
  buyerId: string;
  buyerName: string;
  buyerClass: string;
  breakSlotId: string;
  serviceDate: string;
  deliveryPointId: string | null;
  subtotalCoins: number;
  deliveryFeeCoins: number;
  createdAt: string;
  updatedAt: string;
  items: { name: string; qty: number; priceCoins: number; note: string | null }[];
  driverId: string | null;
  driverName: string | null;
  /** Only filled for the buyer's own orders and admin. */
  handoverCode: string | null;
}

export interface OrderEventView {
  orderId: string;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  actorName: string | null;
  reason: string | null;
  at: string;
}

export interface LedgerLine {
  transactionId: string;
  kind: LedgerKind;
  memo: string;
  refType: string;
  refId: string;
  amountCoins: number;
  at: string;
}

export interface LedgerTransactionView {
  id: string;
  kind: LedgerKind;
  memo: string;
  refId: string;
  at: string;
  entries: { walletId: string; ownerType: WalletOwnerType; ownerName: string; amountCoins: number }[];
}

export interface WalletBalanceView {
  walletId: string;
  ownerType: WalletOwnerType;
  ownerId: string | null;
  ownerName: string;
  balanceCoins: number;
}

export interface TopupView {
  id: string;
  userId: string;
  userName: string;
  userClass: string;
  amountCoins: number;
  referenceCode: string;
  hasProof: boolean;
  status: TopupStatus;
  rejectReason: string | null;
  createdAt: string;
  paidAt: string | null;
  reviewedAt: string | null;
}

export interface ApplicationView {
  id: string;
  userId: string;
  userName: string;
  userClass: string;
  availableSlots: string[];
  motivation: string;
  status: DriverApplicationStatus;
  rejectReason: string | null;
  createdAt: string;
}

export interface DriverView {
  userId: string;
  name: string;
  classOrTitle: string;
  isOnline: boolean;
}

export interface SalesRow {
  boothId: string;
  serviceDate: string;
  orders: number;
  grossCoins: number;
}

/** Raw rows bring timestamps as "2026-12-21 01:44:00+00"; both apps use ISO strings. */
const iso = (v: unknown) => {
  if (v instanceof Date) return v.toISOString();
  const text = String(v).replace(" ", "T").replace(/([+-]\d{2})$/, "$1:00");
  return new Date(text).toISOString();
};
const hhmm = (v: string) => v.slice(0, 5);

export async function loadCatalog(tx: Tx): Promise<Catalog> {
  const school = (await tx.execute<SchoolInfo & Record<string, unknown>>(sql`SELECT id, name, slug, city FROM schools`)).rows[0];
  if (!school) throw new Error("Sekolah tidak ditemukan");
  const slots = (
    await tx.execute<{ id: string; name: string; starts_at: string; ends_at: string; order_cutoff_minutes: number; sort_order: number }>(
      sql`SELECT id, name, starts_at, ends_at, order_cutoff_minutes, sort_order FROM break_slots ORDER BY sort_order`,
    )
  ).rows.map((r) => ({ id: r.id, name: r.name, startsAt: hhmm(r.starts_at), endsAt: hhmm(r.ends_at), orderCutoffMinutes: r.order_cutoff_minutes, sortOrder: r.sort_order }));
  const points = (await tx.execute<PointInfo & Record<string, unknown>>(sql`SELECT id, name, zone FROM delivery_points WHERE archived_at IS NULL ORDER BY sort_order`)).rows;
  const booths = (
    await tx.execute<{
      id: string; slug: string; name: string; kind: "food" | "drink"; icon: string; tagline: string; photo_url: string | null; location: string; opens_at: string; closes_at: string; keeper: string;
    }>(sql`
      SELECT b.id, b.slug, b.name, b.kind, b.icon, b.tagline, b.photo_url, b.location, b.opens_at, b.closes_at,
             coalesce((SELECT u.name FROM booth_members m JOIN users u ON u.id = m.user_id WHERE m.booth_id = b.id ORDER BY m.role LIMIT 1), '') AS keeper
      FROM booths b WHERE b.archived_at IS NULL AND b.status = 'active'
      ORDER BY b.kind, b.name`)
  ).rows.map((r) => ({
    id: r.id, slug: r.slug, name: r.name, kind: r.kind, icon: r.icon, tagline: r.tagline, photoUrl: r.photo_url, location: r.location,
    opensAt: hhmm(r.opens_at), closesAt: hhmm(r.closes_at), keeperName: r.keeper,
  }));
  const menu = (
    await tx.execute<{
      id: string; booth_id: string; name: string; description: string; photo_url: string | null; price_coins: number; allergens: string[]; tags: string[]; is_available: boolean; sort_order: number;
    }>(sql`SELECT id, booth_id, name, description, photo_url, price_coins, allergens, tags, is_available, sort_order FROM menu_items WHERE archived_at IS NULL ORDER BY sort_order, id`)
  ).rows.map((r) => ({
    id: r.id, boothId: r.booth_id, name: r.name, description: r.description, photoUrl: r.photo_url, priceCoins: r.price_coins,
    allergens: r.allergens, tags: r.tags, isAvailable: r.is_available, sortOrder: r.sort_order,
  }));
  return { school, slots, points, booths, menu };
}

export async function loadSlotLoads(tx: Tx, serviceDate: string): Promise<LoadRow[]> {
  return (
    await tx.execute<{ booth_id: string; break_slot_id: string; active_orders: number; max_orders: number }>(
      sql`SELECT * FROM slot_load_on(${serviceDate}::date)`,
    )
  ).rows.map((r) => ({ boothId: r.booth_id, breakSlotId: r.break_slot_id, active: r.active_orders, max: r.max_orders }));
}

/** Orders the session may see (RLS decides), newest first. */
export async function loadOrders(
  tx: Tx,
  filter: { serviceDate?: string; boothId?: string; buyerId?: string; statuses?: OrderStatus[]; awaitingDriverOnly?: boolean; driverId?: string; limit?: number } = {},
): Promise<OrderView[]> {
  const where = [sql`true`];
  if (filter.serviceDate) where.push(sql`o.service_date = ${filter.serviceDate}::date`);
  if (filter.boothId) where.push(sql`o.booth_id = ${filter.boothId}`);
  if (filter.buyerId) where.push(sql`o.buyer_id = ${filter.buyerId}`);
  if (filter.statuses?.length) where.push(sql`o.status::text IN (${sql.join(filter.statuses.map((x) => sql`${x}`), sql`, `)})`);
  if (filter.awaitingDriverOnly) where.push(sql`o.status = 'awaiting_driver' AND d.id IS NULL`);
  if (filter.driverId) where.push(sql`d.driver_id = ${filter.driverId}`);
  const rows = (
    await tx.execute<{
      id: string; pickup_code: string; status: OrderStatus; fulfillment: Fulfillment; booth_id: string; buyer_id: string; buyer_name: string; buyer_class: string;
      break_slot_id: string; service_date: string; delivery_point_id: string | null; subtotal_coins: number; delivery_fee_coins: number;
      created_at: string; updated_at: string; driver_id: string | null; driver_name: string | null; handover_code: string | null;
    }>(sql`
      SELECT o.id, o.pickup_code, o.status, o.fulfillment, o.booth_id, o.buyer_id, u.name AS buyer_name, u.class_or_title AS buyer_class,
             o.break_slot_id, o.service_date::text AS service_date, o.delivery_point_id, o.subtotal_coins, o.delivery_fee_coins,
             o.created_at, o.updated_at, d.driver_id, du.name AS driver_name,
             CASE WHEN o.buyer_id = app_user_id() OR app_role() = 'admin' THEN d.handover_code END AS handover_code
      FROM orders o
      JOIN users u ON u.id = o.buyer_id
      LEFT JOIN deliveries d ON d.order_id = o.id
      LEFT JOIN users du ON du.id = d.driver_id
      WHERE ${sql.join(where, sql` AND `)}
      ORDER BY o.created_at DESC, o.id DESC
      LIMIT ${filter.limit ?? 500}`)
  ).rows;
  if (rows.length === 0) return [];
  const items = (
    await tx.execute<{ order_id: string; name_snapshot: string; qty: number; price_snapshot: number; note: string | null }>(
      sql`SELECT order_id, name_snapshot, qty, price_snapshot, note FROM order_items
          WHERE order_id IN (${sql.join(rows.map((r) => sql`${r.id}`), sql`, `)}) ORDER BY created_at, id`,
    )
  ).rows;
  const byOrder = new Map<string, OrderView["items"]>();
  for (const i of items) {
    const list = byOrder.get(i.order_id) ?? [];
    list.push({ name: i.name_snapshot, qty: i.qty, priceCoins: i.price_snapshot, note: i.note });
    byOrder.set(i.order_id, list);
  }
  return rows.map((r) => ({
    id: r.id,
    pickupCode: r.pickup_code,
    status: r.status,
    fulfillment: r.fulfillment,
    boothId: r.booth_id,
    buyerId: r.buyer_id,
    buyerName: r.buyer_name,
    buyerClass: r.buyer_class,
    breakSlotId: r.break_slot_id,
    serviceDate: r.service_date,
    deliveryPointId: r.delivery_point_id,
    subtotalCoins: r.subtotal_coins,
    deliveryFeeCoins: r.delivery_fee_coins,
    createdAt: iso(r.created_at),
    updatedAt: iso(r.updated_at),
    items: byOrder.get(r.id) ?? [],
    driverId: r.driver_id,
    driverName: r.driver_name,
    handoverCode: r.handover_code,
  }));
}

export async function loadOrderEvents(tx: Tx, orderIds: string[]): Promise<OrderEventView[]> {
  if (orderIds.length === 0) return [];
  return (
    await tx.execute<{ order_id: string; from_status: OrderStatus | null; to_status: OrderStatus; actor: string | null; reason: string | null; at: string }>(sql`
      SELECT e.order_id, e.from_status, e.to_status, u.name AS actor, e.reason, e.at
      FROM order_events e LEFT JOIN users u ON u.id = e.actor_id
      WHERE e.order_id IN (${sql.join(orderIds.map((id) => sql`${id}`), sql`, `)})
      ORDER BY e.at, e.id`)
  ).rows.map((r) => ({ orderId: r.order_id, fromStatus: r.from_status, toStatus: r.to_status, actorName: r.actor, reason: r.reason, at: iso(r.at) }));
}

/** Ledger lines of the wallets this session owns (RLS), newest first. */
export async function loadMyLedger(tx: Tx, ownerType: "user" | "booth", ownerId: string, limit = 200): Promise<LedgerLine[]> {
  return (
    await tx.execute<{ transaction_id: string; kind: LedgerKind; memo: string; ref_type: string; ref_id: string; amount_coins: number; created_at: string }>(sql`
      SELECT e.transaction_id, t.kind, t.memo, t.ref_type, t.ref_id, e.amount_coins, e.created_at
      FROM ledger_entries e
      JOIN wallets w ON w.id = e.wallet_id
      JOIN ledger_transactions t ON t.id = e.transaction_id
      WHERE w.owner_type = ${ownerType} AND w.owner_id = ${ownerId}
      ORDER BY e.created_at DESC, e.id DESC
      LIMIT ${limit}`)
  ).rows.map((r) => ({
    transactionId: r.transaction_id, kind: r.kind, memo: r.memo, refType: r.ref_type, refId: r.ref_id, amountCoins: r.amount_coins, at: iso(r.created_at),
  }));
}

const OWNER_NAME = sql`
  CASE w.owner_type
    WHEN 'user' THEN (SELECT name FROM users WHERE id = w.owner_id)
    WHEN 'booth' THEN (SELECT name FROM booths WHERE id = w.owner_id)
    WHEN 'school_escrow' THEN 'Koin ditahan'
    ELSE 'Kas QRIS sekolah'
  END`;

export async function loadBalances(tx: Tx): Promise<WalletBalanceView[]> {
  return (
    await tx.execute<{ wallet_id: string; owner_type: WalletOwnerType; owner_id: string | null; owner_name: string; balance_coins: number }>(sql`
      SELECT b.wallet_id, b.owner_type, b.owner_id, ${OWNER_NAME} AS owner_name, b.balance_coins
      FROM wallet_balances b JOIN wallets w ON w.id = b.wallet_id
      ORDER BY b.owner_type, owner_name`)
  ).rows.map((r) => ({ walletId: r.wallet_id, ownerType: r.owner_type, ownerId: r.owner_id, ownerName: r.owner_name, balanceCoins: r.balance_coins }));
}

/** The school ledger, every transaction with its balanced lines (admin). */
export async function loadLedgerTransactions(tx: Tx, limit = 60, refIds?: string[]): Promise<LedgerTransactionView[]> {
  const where = refIds?.length ? sql`t.ref_id IN (${sql.join(refIds.map((id) => sql`${id}`), sql`, `)})` : sql`true`;
  const txs = (
    await tx.execute<{ id: string; kind: LedgerKind; memo: string; ref_id: string; created_at: string }>(
      sql`SELECT t.id, t.kind, t.memo, t.ref_id, t.created_at FROM ledger_transactions t WHERE ${where} ORDER BY t.created_at DESC, t.id DESC LIMIT ${limit}`,
    )
  ).rows;
  if (txs.length === 0) return [];
  const entries = (
    await tx.execute<{ transaction_id: string; wallet_id: string; owner_type: WalletOwnerType; owner_name: string; amount_coins: number }>(sql`
      SELECT e.transaction_id, e.wallet_id, w.owner_type, ${OWNER_NAME} AS owner_name, e.amount_coins
      FROM ledger_entries e JOIN wallets w ON w.id = e.wallet_id
      WHERE e.transaction_id IN (${sql.join(txs.map((t) => sql`${t.id}`), sql`, `)})
      ORDER BY e.amount_coins`)
  ).rows;
  return txs.map((t) => ({
    id: t.id,
    kind: t.kind,
    memo: t.memo,
    refId: t.ref_id,
    at: iso(t.created_at),
    entries: entries
      .filter((e) => e.transaction_id === t.id)
      .map((e) => ({ walletId: e.wallet_id, ownerType: e.owner_type, ownerName: e.owner_name, amountCoins: e.amount_coins })),
  }));
}

export async function loadTopups(tx: Tx, filter: { statuses?: TopupStatus[]; userId?: string; limit?: number } = {}): Promise<TopupView[]> {
  const where = [sql`true`];
  if (filter.statuses?.length) where.push(sql`t.status::text IN (${sql.join(filter.statuses.map((x) => sql`${x}`), sql`, `)})`);
  if (filter.userId) where.push(sql`t.user_id = ${filter.userId}`);
  return (
    await tx.execute<{
      id: string; user_id: string; name: string; class_or_title: string; amount_coins: number; reference_code: string; proof_url: string | null;
      status: TopupStatus; reject_reason: string | null; created_at: string; paid_at: string | null; reviewed_at: string | null;
    }>(sql`
      SELECT t.id, t.user_id, u.name, u.class_or_title, t.amount_coins, t.reference_code, t.proof_url, t.status, t.reject_reason, t.created_at, t.paid_at, t.reviewed_at
      FROM topup_requests t JOIN users u ON u.id = t.user_id
      WHERE ${sql.join(where, sql` AND `)}
      ORDER BY t.created_at DESC LIMIT ${filter.limit ?? 100}`)
  ).rows.map((r) => ({
    id: r.id, userId: r.user_id, userName: r.name, userClass: r.class_or_title, amountCoins: r.amount_coins, referenceCode: r.reference_code,
    hasProof: !!r.proof_url, status: r.status, rejectReason: r.reject_reason, createdAt: iso(r.created_at),
    paidAt: r.paid_at ? iso(r.paid_at) : null, reviewedAt: r.reviewed_at ? iso(r.reviewed_at) : null,
  }));
}

export async function loadApplications(tx: Tx): Promise<ApplicationView[]> {
  return (
    await tx.execute<{
      id: string; user_id: string; name: string; class_or_title: string; available_slots: string[]; motivation: string; status: DriverApplicationStatus;
      reject_reason: string | null; created_at: string;
    }>(sql`
      SELECT a.id, a.user_id, u.name, u.class_or_title, a.available_slots, a.motivation, a.status, a.reject_reason, a.created_at
      FROM driver_applications a JOIN users u ON u.id = a.user_id
      ORDER BY (a.status = 'submitted') DESC, a.created_at DESC`)
  ).rows.map((r) => ({
    id: r.id, userId: r.user_id, userName: r.name, userClass: r.class_or_title, availableSlots: r.available_slots, motivation: r.motivation,
    status: r.status, rejectReason: r.reject_reason, createdAt: iso(r.created_at),
  }));
}

export async function loadDrivers(tx: Tx): Promise<DriverView[]> {
  return (
    await tx.execute<{ user_id: string; name: string; class_or_title: string; is_online: boolean }>(sql`
      SELECT p.user_id, u.name, u.class_or_title, p.is_online FROM driver_profiles p JOIN users u ON u.id = p.user_id ORDER BY u.name`)
  ).rows.map((r) => ({ userId: r.user_id, name: r.name, classOrTitle: r.class_or_title, isOnline: r.is_online }));
}

/** Completed sales per booth per day (RLS: admin sees all, booth staff their own). */
export async function loadSales(tx: Tx): Promise<SalesRow[]> {
  return (
    await tx.execute<{ booth_id: string; service_date: string; orders: number; gross_coins: number }>(
      sql`SELECT booth_id, service_date::text AS service_date, orders, gross_coins FROM booth_daily_sales ORDER BY service_date`,
    )
  ).rows.map((r) => ({ boothId: r.booth_id, serviceDate: r.service_date, orders: r.orders, grossCoins: r.gross_coins }));
}

/** People the demo can act as, for the role switcher. Admin connection only. */
export interface Persona {
  userId: string;
  name: string;
  classOrTitle: string;
  role: "buyer" | "booth_staff" | "driver" | "admin";
  boothId: string | null;
}
