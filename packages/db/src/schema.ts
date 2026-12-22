import { sql } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  time,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

// Translation of docs/ERD.md. Every school-owned table carries school_id and
// is guarded by Row-Level Security (migrations/0001). Coins are never a
// column: balances are sums over ledger_entries.

const id = () => uuid("id").primaryKey();
const schoolId = () =>
  uuid("school_id")
    .notNull()
    .references(() => schools.id);
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

export const userStatus = pgEnum("user_status", ["active", "suspended"]);
export const appRole = pgEnum("app_role", ["buyer", "booth_staff", "driver", "admin"]);
export const boothKind = pgEnum("booth_kind", ["food", "drink"]);
export const boothStatus = pgEnum("booth_status", ["pending", "active", "paused", "suspended"]);
export const boothMemberRole = pgEnum("booth_member_role", ["owner", "staff"]);
export const fulfillment = pgEnum("fulfillment", ["pickup", "delivery"]);
export const orderStatus = pgEnum("order_status", [
  "paid",
  "accepted",
  "preparing",
  "ready",
  "awaiting_driver",
  "picked_up",
  "arrived",
  "completed",
  "rejected",
  "cancelled",
  "expired",
]);
export const driverApplicationStatus = pgEnum("driver_application_status", ["submitted", "approved", "rejected"]);
export const deliveryStatus = pgEnum("delivery_status", ["assigned", "picked_up", "arrived", "delivered", "cancelled"]);
export const walletOwnerType = pgEnum("wallet_owner_type", ["user", "booth", "school_escrow", "school_cash"]);
export const ledgerKind = pgEnum("ledger_kind", ["topup", "order_hold", "order_settle", "order_refund", "reversal"]);
export const topupStatus = pgEnum("topup_status", ["awaiting_payment", "pending_review", "approved", "rejected", "expired"]);

export const schools = pgTable("schools", {
  id: id(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  city: text("city").notNull(),
  coinValueIdr: integer("coin_value_idr").notNull().default(1000),
  settings: jsonb("settings").$type<{ topupMaxPerDay: number; minDeliveryFee: number; deliveryFeeRate: number }>().notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  archivedAt: timestamp("archived_at", { withTimezone: true }),
});

export const users = pgTable(
  "users",
  {
    id: id(),
    schoolId: schoolId(),
    name: text("name").notNull(),
    /** NIS for students, NIP for staff. */
    identifier: text("identifier").notNull(),
    classOrTitle: text("class_or_title").notNull(),
    avatarUrl: text("avatar_url"),
    status: userStatus("status").notNull().default("active"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
  },
  (t) => [unique("users_school_identifier").on(t.schoolId, t.identifier)],
);

export const userRoles = pgTable(
  "user_roles",
  {
    schoolId: schoolId(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    role: appRole("role").notNull(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.role] })],
);

export const booths = pgTable("booths", {
  id: id(),
  schoolId: schoolId(),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  kind: boothKind("kind").notNull(),
  /** Lucide icon key; the same mark is drawn on web and mobile. */
  icon: text("icon").notNull(),
  tagline: text("tagline").notNull(),
  photoUrl: text("photo_url"),
  location: text("location").notNull(),
  opensAt: time("opens_at").notNull(),
  closesAt: time("closes_at").notNull(),
  status: boothStatus("status").notNull().default("active"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  archivedAt: timestamp("archived_at", { withTimezone: true }),
});

export const boothMembers = pgTable(
  "booth_members",
  {
    schoolId: schoolId(),
    boothId: uuid("booth_id")
      .notNull()
      .references(() => booths.id),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    role: boothMemberRole("role").notNull().default("owner"),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.boothId, t.userId] })],
);

export const menuItems = pgTable(
  "menu_items",
  {
    id: id(),
    schoolId: schoolId(),
    boothId: uuid("booth_id")
      .notNull()
      .references(() => booths.id),
    name: text("name").notNull(),
    description: text("description").notNull(),
    priceCoins: integer("price_coins").notNull(),
    photoUrl: text("photo_url"),
    allergens: text("allergens").array().notNull().default(sql`'{}'::text[]`),
    tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
    /** null = no daily limit. */
    dailyStock: integer("daily_stock"),
    isAvailable: boolean("is_available").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
  },
  (t) => [index("menu_items_booth").on(t.boothId)],
);

export const breakSlots = pgTable("break_slots", {
  id: id(),
  schoolId: schoolId(),
  name: text("name").notNull(),
  startsAt: time("starts_at").notNull(),
  endsAt: time("ends_at").notNull(),
  orderCutoffMinutes: integer("order_cutoff_minutes").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const boothSlotCapacities = pgTable(
  "booth_slot_capacities",
  {
    schoolId: schoolId(),
    boothId: uuid("booth_id")
      .notNull()
      .references(() => booths.id),
    breakSlotId: uuid("break_slot_id")
      .notNull()
      .references(() => breakSlots.id),
    maxOrders: integer("max_orders").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [primaryKey({ columns: [t.boothId, t.breakSlotId] })],
);

export const deliveryPoints = pgTable("delivery_points", {
  id: id(),
  schoolId: schoolId(),
  name: text("name").notNull(),
  zone: text("zone").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: createdAt(),
  archivedAt: timestamp("archived_at", { withTimezone: true }),
});

export const wallets = pgTable(
  "wallets",
  {
    id: id(),
    schoolId: schoolId(),
    ownerType: walletOwnerType("owner_type").notNull(),
    /** users.id or booths.id; null for the school's own wallets. */
    ownerId: uuid("owner_id"),
    createdAt: createdAt(),
  },
  (t) => [unique("wallets_owner").on(t.schoolId, t.ownerType, t.ownerId)],
);

export const ledgerTransactions = pgTable(
  "ledger_transactions",
  {
    id: id(),
    schoolId: schoolId(),
    kind: ledgerKind("kind").notNull(),
    refType: text("ref_type").notNull(),
    refId: uuid("ref_id").notNull(),
    memo: text("memo").notNull(),
    createdBy: uuid("created_by").references(() => users.id),
    createdAt: createdAt(),
  },
  (t) => [index("ledger_transactions_ref").on(t.refType, t.refId)],
);

export const ledgerEntries = pgTable(
  "ledger_entries",
  {
    id: id(),
    schoolId: schoolId(),
    transactionId: uuid("transaction_id")
      .notNull()
      .references(() => ledgerTransactions.id),
    walletId: uuid("wallet_id")
      .notNull()
      .references(() => wallets.id),
    /** Signed; entries of one transaction sum to zero. */
    amountCoins: integer("amount_coins").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("ledger_entries_wallet").on(t.walletId), index("ledger_entries_tx").on(t.transactionId)],
);

export const checkouts = pgTable("checkouts", {
  id: id(),
  schoolId: schoolId(),
  buyerId: uuid("buyer_id")
    .notNull()
    .references(() => users.id),
  totalCoins: integer("total_coins").notNull(),
  createdAt: createdAt(),
});

export const orders = pgTable(
  "orders",
  {
    id: id(),
    schoolId: schoolId(),
    checkoutId: uuid("checkout_id")
      .notNull()
      .references(() => checkouts.id),
    boothId: uuid("booth_id")
      .notNull()
      .references(() => booths.id),
    buyerId: uuid("buyer_id")
      .notNull()
      .references(() => users.id),
    breakSlotId: uuid("break_slot_id")
      .notNull()
      .references(() => breakSlots.id),
    serviceDate: date("service_date").notNull(),
    fulfillment: fulfillment("fulfillment").notNull(),
    deliveryPointId: uuid("delivery_point_id").references(() => deliveryPoints.id),
    pickupCode: text("pickup_code").notNull(),
    status: orderStatus("status").notNull(),
    subtotalCoins: integer("subtotal_coins").notNull(),
    deliveryFeeCoins: integer("delivery_fee_coins").notNull().default(0),
    holdTransactionId: uuid("hold_transaction_id")
      .notNull()
      .references(() => ledgerTransactions.id),
    note: text("note"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("orders_booth_slot").on(t.boothId, t.breakSlotId, t.serviceDate), index("orders_buyer").on(t.buyerId)],
);

export const orderItems = pgTable("order_items", {
  id: id(),
  schoolId: schoolId(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id),
  menuItemId: uuid("menu_item_id")
    .notNull()
    .references(() => menuItems.id),
  nameSnapshot: text("name_snapshot").notNull(),
  priceSnapshot: integer("price_snapshot").notNull(),
  qty: integer("qty").notNull(),
  note: text("note"),
  createdAt: createdAt(),
});

export const orderEvents = pgTable(
  "order_events",
  {
    id: id(),
    schoolId: schoolId(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id),
    fromStatus: orderStatus("from_status"),
    toStatus: orderStatus("to_status").notNull(),
    actorId: uuid("actor_id").references(() => users.id),
    reason: text("reason"),
    at: timestamp("at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("order_events_order").on(t.orderId)],
);

export const driverApplications = pgTable("driver_applications", {
  id: id(),
  schoolId: schoolId(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  availableSlots: jsonb("available_slots").$type<string[]>().notNull(),
  photoUrl: text("photo_url"),
  motivation: text("motivation").notNull(),
  status: driverApplicationStatus("status").notNull().default("submitted"),
  reviewedBy: uuid("reviewed_by").references(() => users.id),
  rejectReason: text("reject_reason"),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const driverProfiles = pgTable("driver_profiles", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id),
  schoolId: schoolId(),
  isOnline: boolean("is_online").notNull().default(false),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const deliveries = pgTable("deliveries", {
  id: id(),
  schoolId: schoolId(),
  orderId: uuid("order_id")
    .notNull()
    .unique()
    .references(() => orders.id),
  driverId: uuid("driver_id")
    .notNull()
    .references(() => users.id),
  status: deliveryStatus("status").notNull().default("assigned"),
  handoverCode: text("handover_code").notNull(),
  commissionCoins: integer("commission_coins").notNull(),
  assignedAt: timestamp("assigned_at", { withTimezone: true }).notNull(),
  deliveredAt: timestamp("delivered_at", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const topupRequests = pgTable("topup_requests", {
  id: id(),
  schoolId: schoolId(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  amountCoins: integer("amount_coins").notNull(),
  referenceCode: text("reference_code").notNull().unique(),
  proofUrl: text("proof_url"),
  status: topupStatus("status").notNull(),
  reviewedBy: uuid("reviewed_by").references(() => users.id),
  rejectReason: text("reject_reason"),
  transactionId: uuid("transaction_id").references(() => ledgerTransactions.id),
  paidAt: timestamp("paid_at", { withTimezone: true }),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const notifications = pgTable("notifications", {
  id: id(),
  schoolId: schoolId(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  type: text("type").notNull(),
  payload: jsonb("payload").notNull(),
  readAt: timestamp("read_at", { withTimezone: true }),
  createdAt: createdAt(),
});

export const auditLogs = pgTable("audit_logs", {
  id: id(),
  schoolId: schoolId(),
  actorId: uuid("actor_id").references(() => users.id),
  action: text("action").notNull(),
  subjectType: text("subject_type").notNull(),
  subjectId: uuid("subject_id").notNull(),
  detail: jsonb("detail").notNull(),
  createdAt: createdAt(),
});
