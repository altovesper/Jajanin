import {
  type CartLine,
  type CheckoutProblem,
  type Fulfillment,
  type LedgerPosting,
  ORDER_RULES,
  type OrderAction,
  type OrderStatus,
  assertTopupAmount,
  checkoutProblems,
  codesMatch,
  handoverCode,
  holdPosting,
  ledgerEffect,
  nextStatus,
  nextTopupStatus,
  pickupCode,
  refundPosting,
  settlePosting,
  splitCart,
  topupPosting,
  topupReference,
} from "@jajanin/domain";
import { and, eq, inArray, sql } from "drizzle-orm";
import { type Session, type Tx, newId } from "./client";
import * as s from "./schema";

// Every write the apps make. Each runs inside withSession(), so Postgres RLS
// and the ledger triggers check it again: the domain decides, the database
// guards.

export class CommandError extends Error {
  override name = "CommandError";
}

export class CheckoutError extends CommandError {
  constructor(public problems: CheckoutProblem[]) {
    super("Pesanan belum bisa dibayar");
  }
}

const ACTOR_ROLE = { buyer: "buyer", booth: "booth_staff", driver: "driver", system: "admin" } as const;

async function walletId(tx: Tx, ownerType: "user" | "booth" | "school_escrow" | "school_cash", ownerId: string | null): Promise<string> {
  const rows = await tx.execute<{ id: string }>(
    ownerId
      ? sql`SELECT id FROM wallets WHERE owner_type = ${ownerType} AND owner_id = ${ownerId}`
      : sql`SELECT id FROM wallets WHERE owner_type = ${ownerType} AND owner_id IS NULL`,
  );
  const id = rows.rows[0]?.id;
  if (!id) throw new CommandError("Dompet tidak ditemukan");
  return id;
}

async function post(tx: Tx, session: Session, p: LedgerPosting, ref: { type: string; id: string }, memo: string, at: Date) {
  const txId = newId(at);
  await tx.insert(s.ledgerTransactions).values({
    id: txId,
    schoolId: session.schoolId,
    kind: p.kind,
    refType: ref.type,
    refId: ref.id,
    memo,
    createdBy: session.userId,
    createdAt: at,
  });
  await tx.insert(s.ledgerEntries).values(
    p.entries.map((e) => ({ id: newId(at), schoolId: session.schoolId, transactionId: txId, walletId: e.walletId, amountCoins: e.amountCoins, createdAt: at })),
  );
  return txId;
}

export async function myBalance(tx: Tx, session: Session): Promise<number> {
  const r = await tx.execute<{ b: number }>(
    sql`SELECT coalesce(sum(balance_coins), 0)::int AS b FROM wallet_balances WHERE owner_type = 'user' AND owner_id = ${session.userId}`,
  );
  return r.rows[0]?.b ?? 0;
}

export interface CheckoutInput {
  lines: Pick<CartLine, "menuItemId" | "qty" | "note">[];
  breakSlotId: string;
  fulfillment: Fulfillment;
  deliveryPointId: string | null;
  serviceDate: string;
  /** Demo clock, minutes since midnight WIB, for the cutoff check. */
  nowMinutes: number;
  at: Date;
}

/** Pays for a cart: one hold, one order and one event per booth, all or nothing. */
export async function placeCheckout(tx: Tx, session: Session, input: CheckoutInput) {
  if (session.role !== "buyer") throw new CommandError("Hanya pembeli yang bisa memesan");
  const ids = input.lines.map((l) => l.menuItemId);
  const menu = ids.length ? await tx.select().from(s.menuItems).where(inArray(s.menuItems.id, ids)) : [];
  const byId = new Map(menu.map((m) => [m.id, m]));
  const unavailable = menu.filter((m) => !m.isAvailable);
  if (unavailable.length) throw new CommandError(`${unavailable[0]!.name} sedang habis. Hapus dari keranjang dulu.`);

  const lines: CartLine[] = input.lines.map((l) => {
    const m = byId.get(l.menuItemId);
    if (!m) throw new CommandError("Menu tidak ditemukan");
    return { menuItemId: m.id, boothId: m.boothId, name: m.name, priceCoins: m.priceCoins, qty: l.qty, ...(l.note ? { note: l.note } : {}) };
  });
  const plan = splitCart(lines, input.fulfillment);
  const [slot] = await tx.select().from(s.breakSlots).where(eq(s.breakSlots.id, input.breakSlotId));
  if (!slot) throw new CommandError("Slot istirahat tidak ditemukan");
  const loads = new Map(
    (
      await tx.execute<{ booth_id: string; active_orders: number; max_orders: number }>(
        sql`SELECT * FROM slot_load_on(${input.serviceDate}::date) WHERE break_slot_id = ${slot.id}`,
      )
    ).rows.map((r) => [r.booth_id, { active: r.active_orders, max: r.max_orders }]),
  );
  const balance = await myBalance(tx, session);
  const problems = checkoutProblems({
    plan,
    slot: { ...slot, startsAt: slot.startsAt.slice(0, 5), endsAt: slot.endsAt.slice(0, 5) },
    now: input.nowMinutes,
    fulfillment: input.fulfillment,
    deliveryPointId: input.deliveryPointId,
    balanceCoins: balance,
    load: (id) => loads.get(id) ?? { active: 0, max: 0 },
  });
  if (problems.length) throw new CheckoutError(problems);

  const buyerWallet = await walletId(tx, "user", session.userId);
  const escrow = await walletId(tx, "school_escrow", null);
  const checkoutId = newId(input.at);
  await tx.insert(s.checkouts).values({ id: checkoutId, schoolId: session.schoolId, buyerId: session.userId, totalCoins: plan.totalCoins, createdAt: input.at });

  const created: { id: string; boothId: string; pickupCode: string; totalCoins: number }[] = [];
  for (const o of plan.orders) {
    const orderId = newId(input.at);
    const holdTx = await post(
      tx,
      session,
      holdPosting({ buyerWalletId: buyerWallet, escrowWalletId: escrow, totalCoins: o.totalCoins }),
      { type: "order", id: orderId },
      "Bayar pesanan, koin ditahan",
      input.at,
    );
    const code = pickupCode(orderId);
    await tx.insert(s.orders).values({
      id: orderId,
      schoolId: session.schoolId,
      checkoutId,
      boothId: o.boothId,
      buyerId: session.userId,
      breakSlotId: slot.id,
      serviceDate: input.serviceDate,
      fulfillment: input.fulfillment,
      deliveryPointId: input.fulfillment === "delivery" ? input.deliveryPointId : null,
      pickupCode: code,
      status: "paid",
      subtotalCoins: o.subtotalCoins,
      deliveryFeeCoins: o.deliveryFeeCoins,
      holdTransactionId: holdTx,
      createdAt: input.at,
      updatedAt: input.at,
    });
    await tx.insert(s.orderItems).values(
      o.lines.map((l) => ({
        id: newId(input.at),
        schoolId: session.schoolId,
        orderId,
        menuItemId: l.menuItemId,
        nameSnapshot: l.name,
        priceSnapshot: l.priceCoins,
        qty: l.qty,
        note: l.note ?? null,
        createdAt: input.at,
      })),
    );
    await tx.insert(s.orderEvents).values({
      id: newId(input.at),
      schoolId: session.schoolId,
      orderId,
      fromStatus: null,
      toStatus: "paid",
      actorId: session.userId,
      at: input.at,
      createdAt: input.at,
    });
    created.push({ id: orderId, boothId: o.boothId, pickupCode: code, totalCoins: o.totalCoins });
  }
  return { checkoutId, orders: created, totalCoins: plan.totalCoins };
}

/** Moves an order one step and does what the ledger needs at that step. */
export async function applyOrderAction(
  tx: Tx,
  session: Session,
  orderId: string,
  action: OrderAction,
  opts: { at: Date; reason?: string; code?: string },
): Promise<OrderStatus> {
  const rule = ORDER_RULES[action];
  if (session.role !== ACTOR_ROLE[rule.actor] && session.role !== "admin") {
    throw new CommandError(`"${rule.label}" bukan tugas peran ini`);
  }
  const [order] = await tx.select().from(s.orders).where(eq(s.orders.id, orderId)).for("update");
  if (!order) throw new CommandError("Pesanan tidak ditemukan atau bukan milikmu");
  if (action === "reject" && !opts.reason?.trim()) throw new CommandError("Tulis alasan penolakan supaya pembeli tahu");

  const delivery =
    order.fulfillment === "delivery" ? (await tx.select().from(s.deliveries).where(eq(s.deliveries.orderId, orderId)))[0] : undefined;
  if (rule.actor === "driver") {
    if (!delivery || delivery.driverId !== session.userId) throw new CommandError("Ambil tugas ini dulu sebelum mengubah statusnya");
  }
  if (action === "driver_handover") {
    if (!opts.code || !delivery || !codesMatch(delivery.handoverCode, opts.code)) {
      throw new CommandError("Kode serah tidak cocok. Minta pembeli membacakan kode di layarnya.");
    }
  }

  let status = nextStatus(order, action);
  const steps: { from: OrderStatus; to: OrderStatus; actor: string | null }[] = [{ from: order.status, to: status, actor: session.userId }];
  // A ready delivery order goes straight onto the drivers' list.
  if (status === "ready" && order.fulfillment === "delivery") {
    const released = nextStatus({ ...order, status }, "release_to_drivers");
    steps.push({ from: status, to: released, actor: null });
    status = released;
  }
  for (const step of steps) {
    await tx.update(s.orders).set({ status: step.to }).where(eq(s.orders.id, orderId));
    await tx.insert(s.orderEvents).values({
      id: newId(opts.at),
      schoolId: session.schoolId,
      orderId,
      fromStatus: step.from,
      toStatus: step.to,
      actorId: step.actor,
      reason: action === "reject" || action === "cancel" ? (opts.reason ?? null) : null,
      at: opts.at,
      createdAt: opts.at,
    });
  }

  if (delivery) {
    const next = { driver_pickup: "picked_up", driver_arrive: "arrived", driver_handover: "delivered" } as const;
    const to = next[action as keyof typeof next];
    if (to) {
      await tx
        .update(s.deliveries)
        .set({ status: to, updatedAt: opts.at, ...(to === "delivered" ? { deliveredAt: opts.at } : {}) })
        .where(eq(s.deliveries.id, delivery.id));
    }
  }

  const effect = ledgerEffect(status);
  const total = order.subtotalCoins + order.deliveryFeeCoins;
  const escrow = await walletId(tx, "school_escrow", null);
  if (effect === "settle") {
    await post(
      tx,
      session,
      settlePosting({
        escrowWalletId: escrow,
        boothWalletId: await walletId(tx, "booth", order.boothId),
        subtotalCoins: order.subtotalCoins,
        driverWalletId: delivery ? await walletId(tx, "user", delivery.driverId) : null,
        deliveryFeeCoins: order.deliveryFeeCoins,
      }),
      { type: "order", id: orderId },
      "Pesanan selesai, koin cair",
      opts.at,
    );
  } else if (effect === "refund") {
    await post(
      tx,
      session,
      refundPosting({ buyerWalletId: await walletId(tx, "user", order.buyerId), escrowWalletId: escrow, totalCoins: total }),
      { type: "order", id: orderId },
      "Koin dikembalikan utuh",
      opts.at,
    );
  }
  return status;
}

/** A driver takes a delivery off the shared list. First come, first served. */
export async function claimDelivery(tx: Tx, session: Session, orderId: string, at: Date) {
  if (session.role !== "driver") throw new CommandError("Hanya driver yang bisa mengambil tugas");
  const [profile] = await tx.select().from(s.driverProfiles).where(eq(s.driverProfiles.userId, session.userId));
  if (!profile?.isOnline) throw new CommandError("Nyalakan Siap antar dulu untuk mengambil tugas");
  const [order] = await tx.select().from(s.orders).where(eq(s.orders.id, orderId)).for("update");
  if (!order || order.status !== "awaiting_driver") throw new CommandError("Tugas ini sudah tidak tersedia");
  const taken = await tx.select({ id: s.deliveries.id }).from(s.deliveries).where(eq(s.deliveries.orderId, orderId));
  if (taken.length) throw new CommandError("Tugas ini sudah diambil driver lain");
  await tx.insert(s.deliveries).values({
    id: newId(at),
    schoolId: session.schoolId,
    orderId,
    driverId: session.userId,
    status: "assigned",
    handoverCode: handoverCode(orderId),
    commissionCoins: order.deliveryFeeCoins,
    assignedAt: at,
    createdAt: at,
  });
}

export async function setDriverOnline(tx: Tx, session: Session, online: boolean, at: Date) {
  await tx.update(s.driverProfiles).set({ isOnline: online, lastSeenAt: at, updatedAt: at }).where(eq(s.driverProfiles.userId, session.userId));
}

// --- Top-ups ----------------------------------------------------------------

export async function requestTopup(tx: Tx, session: Session, amountCoins: number, at: Date) {
  const id = newId(at);
  const reference = topupReference(Number.parseInt(id.slice(-6), 16));
  await tx.insert(s.topupRequests).values({
    id,
    schoolId: session.schoolId,
    userId: session.userId,
    amountCoins,
    referenceCode: reference,
    status: "awaiting_payment",
    createdAt: at,
    updatedAt: at,
  });
  return { id, referenceCode: reference };
}

export async function markTopupPaid(tx: Tx, session: Session, topupId: string, at: Date, withProof: boolean) {
  const [t] = await tx.select().from(s.topupRequests).where(eq(s.topupRequests.id, topupId));
  if (!t) throw new CommandError("Permintaan isi ulang tidak ditemukan");
  await tx
    .update(s.topupRequests)
    .set({ status: nextTopupStatus(t.status, "mark_paid"), paidAt: at, updatedAt: at, proofUrl: withProof ? "sample://bukti-transfer.png" : null })
    .where(eq(s.topupRequests.id, topupId));
}

export async function reviewTopup(
  tx: Tx,
  session: Session,
  topupId: string,
  decision: { approve: true } | { approve: false; reason: string },
  at: Date,
) {
  if (session.role !== "admin") throw new CommandError("Hanya admin sekolah yang memvalidasi isi ulang");
  const [t] = await tx.select().from(s.topupRequests).where(eq(s.topupRequests.id, topupId)).for("update");
  if (!t) throw new CommandError("Permintaan isi ulang tidak ditemukan");
  if (decision.approve) {
    const day = at.toISOString().slice(0, 10);
    const approved = await tx.execute<{ n: number }>(
      sql`SELECT coalesce(sum(amount_coins), 0)::int AS n FROM topup_requests
          WHERE user_id = ${t.userId} AND status = 'approved' AND (reviewed_at AT TIME ZONE 'Asia/Jakarta')::date = ${day}::date`,
    );
    assertTopupAmount(t.amountCoins, approved.rows[0]?.n ?? 0);
    const status = nextTopupStatus(t.status, "approve");
    const txId = await post(
      tx,
      session,
      topupPosting({ cashWalletId: await walletId(tx, "school_cash", null), userWalletId: await walletId(tx, "user", t.userId), amountCoins: t.amountCoins }),
      { type: "topup_request", id: t.id },
      `Isi ulang ${t.amountCoins} koin`,
      at,
    );
    await tx.update(s.topupRequests).set({ status, reviewedBy: session.userId, reviewedAt: at, transactionId: txId, updatedAt: at }).where(eq(s.topupRequests.id, t.id));
  } else {
    if (!decision.reason.trim()) throw new CommandError("Tulis alasan penolakan supaya pembeli bisa memperbaiki");
    const status = nextTopupStatus(t.status, "reject");
    await tx
      .update(s.topupRequests)
      .set({ status, reviewedBy: session.userId, reviewedAt: at, rejectReason: decision.reason, updatedAt: at })
      .where(eq(s.topupRequests.id, t.id));
  }
  await tx.insert(s.auditLogs).values({
    id: newId(at),
    schoolId: session.schoolId,
    actorId: session.userId,
    action: decision.approve ? "topup.approve" : "topup.reject",
    subjectType: "topup_request",
    subjectId: t.id,
    detail: decision.approve ? { amountCoins: t.amountCoins } : { amountCoins: t.amountCoins, reason: decision.reason },
    createdAt: at,
  });
}


// --- Admin and booth settings ------------------------------------------------

export async function reviewDriverApplication(
  tx: Tx,
  session: Session,
  applicationId: string,
  decision: { approve: true } | { approve: false; reason: string },
  at: Date,
) {
  if (session.role !== "admin") throw new CommandError("Hanya admin sekolah yang menyetujui driver");
  const [a] = await tx.select().from(s.driverApplications).where(eq(s.driverApplications.id, applicationId));
  if (!a || a.status !== "submitted") throw new CommandError("Pendaftaran ini sudah diproses");
  await tx
    .update(s.driverApplications)
    .set({
      status: decision.approve ? "approved" : "rejected",
      reviewedBy: session.userId,
      reviewedAt: at,
      rejectReason: decision.approve ? null : decision.reason,
      updatedAt: at,
    })
    .where(eq(s.driverApplications.id, a.id));
  if (decision.approve) {
    await tx.insert(s.userRoles).values({ schoolId: session.schoolId, userId: a.userId, role: "driver", createdAt: at }).onConflictDoNothing();
    await tx.insert(s.driverProfiles).values({ userId: a.userId, schoolId: session.schoolId, isOnline: false, createdAt: at }).onConflictDoNothing();
  }
  await tx.insert(s.auditLogs).values({
    id: newId(at),
    schoolId: session.schoolId,
    actorId: session.userId,
    action: decision.approve ? "driver.approve" : "driver.reject",
    subjectType: "driver_application",
    subjectId: a.id,
    detail: decision.approve ? {} : { reason: decision.reason },
    createdAt: at,
  });
}

export async function setMenuAvailable(tx: Tx, session: Session, menuItemId: string, available: boolean, at: Date) {
  const r = await tx
    .update(s.menuItems)
    .set({ isAvailable: available, updatedAt: at })
    .where(and(eq(s.menuItems.id, menuItemId), eq(s.menuItems.boothId, session.boothId ?? "")));
  if ((r.affectedRows ?? 0) === 0) throw new CommandError("Menu ini bukan milik booth-mu");
}

export async function setSlotCapacity(tx: Tx, session: Session, breakSlotId: string, maxOrders: number, at: Date) {
  if (!Number.isInteger(maxOrders) || maxOrders < 0 || maxOrders > 99) throw new CommandError("Kapasitas antara 0 sampai 99 pesanan");
  const r = await tx
    .update(s.boothSlotCapacities)
    .set({ maxOrders, updatedAt: at })
    .where(and(eq(s.boothSlotCapacities.breakSlotId, breakSlotId), eq(s.boothSlotCapacities.boothId, session.boothId ?? "")));
  if ((r.affectedRows ?? 0) === 0) throw new CommandError("Slot ini bukan milik booth-mu");
}

