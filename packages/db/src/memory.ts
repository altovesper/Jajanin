import {
  type CartLine,
  type Fulfillment,
  type LedgerPosting,
  ORDER_RULES,
  type OrderAction,
  type OrderStatus,
  REFUNDED,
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
  topupReference,
} from "@jajanin/domain";
import type { Catalog, LedgerLine, LoadRow, OrderEventView, OrderView, TopupView } from "./queries";
import { DEMO_DATE, DEMO_NOW, type SeedRows, generateSeed, wib } from "./seed/generate";

// The same read models and commands as queries.ts and commands.ts, on seed
// rows in memory. The mobile app has no Postgres, so this is its database.
// Logic comes from @jajanin/domain in both paths; a test keeps the numbers
// identical to what Postgres returns.

export { DEMO_DATE, DEMO_NOW, generateSeed, wib };
export type { SeedRows };
export type { Catalog, LedgerLine, LoadRow, OrderEventView, OrderView, TopupView };

export class MemoryError extends Error {
  override name = "MemoryError";
}

export interface Viewer {
  userId: string;
  role: "buyer" | "driver" | "booth_staff" | "admin";
}

const iso = (d: Date | string | undefined | null) => (d instanceof Date ? d.toISOString() : d ? new Date(d).toISOString() : new Date(0).toISOString());
const hhmm = (v: string) => v.slice(0, 5);

/**
 * UUID v7 shape without crypto (Hermes has none by default). Deterministic on
 * purpose: the phone keeps a log of commands and replays it on start, and the
 * replay must hand out the same ids the first run did.
 */
function idFactory() {
  let n = 0;
  return (at: Date) => {
    n += 1;
    const time = at.getTime().toString(16).padStart(12, "0");
    const tail = (Math.imul(n, 2654435761) >>> 0).toString(16).padStart(8, "0") + n.toString(16).padStart(8, "0");
    return `${time.slice(0, 8)}-${time.slice(8, 12)}-7${tail.slice(0, 3)}-8${tail.slice(3, 6)}-${tail.slice(4, 16)}`;
  };
}

export class MemoryDb {
  readonly rows: SeedRows;
  readonly schoolId: string;
  private readonly newId = idFactory();

  constructor(rows: SeedRows, schoolSlug = "sma-contoh-nusantara") {
    // Copy every table so commands never touch the cached seed.
    this.rows = Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, (v as object[]).map((r) => ({ ...r }))])) as unknown as SeedRows;
    const school = this.rows.schools.find((s) => s.slug === schoolSlug);
    if (!school) throw new MemoryError("Sekolah demo tidak ditemukan");
    this.schoolId = school.id!;
  }

  private mine<T extends { schoolId: string }>(list: T[]): T[] {
    return list.filter((r) => r.schoolId === this.schoolId);
  }

  // --- Reads --------------------------------------------------------------

  catalog(): Catalog {
    const school = this.rows.schools.find((s) => s.id === this.schoolId)!;
    const users = new Map(this.rows.users.map((u) => [u.id!, u]));
    return {
      school: { id: school.id!, name: school.name, slug: school.slug, city: school.city },
      slots: this.mine(this.rows.breakSlots)
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        .map((s) => ({ id: s.id!, name: s.name, startsAt: hhmm(s.startsAt), endsAt: hhmm(s.endsAt), orderCutoffMinutes: s.orderCutoffMinutes, sortOrder: s.sortOrder ?? 0 })),
      points: this.mine(this.rows.deliveryPoints)
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        .map((p) => ({ id: p.id!, name: p.name, zone: p.zone })),
      booths: this.mine(this.rows.booths)
        .filter((b) => (b.status ?? "active") === "active")
        .sort((a, b) => (a.kind === b.kind ? (a.name < b.name ? -1 : 1) : a.kind === "food" ? -1 : 1))
        .map((b) => ({
          id: b.id!,
          slug: b.slug,
          name: b.name,
          kind: b.kind,
          icon: b.icon,
          tagline: b.tagline,
          photoUrl: b.photoUrl ?? null,
          location: b.location,
          opensAt: hhmm(b.opensAt),
          closesAt: hhmm(b.closesAt),
          keeperName: users.get(this.rows.boothMembers.find((m) => m.boothId === b.id)?.userId ?? "")?.name ?? "",
        })),
      menu: this.mine(this.rows.menuItems)
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || (a.id! < b.id! ? -1 : 1))
        .map((m) => ({
          id: m.id!,
          boothId: m.boothId,
          name: m.name,
          description: m.description,
          photoUrl: m.photoUrl ?? null,
          priceCoins: m.priceCoins,
          allergens: m.allergens ?? [],
          tags: m.tags ?? [],
          isAvailable: m.isAvailable ?? true,
          sortOrder: m.sortOrder ?? 0,
        })),
    };
  }

  loads(serviceDate: string): LoadRow[] {
    return this.mine(this.rows.boothSlotCapacities).map((c) => ({
      boothId: c.boothId,
      breakSlotId: c.breakSlotId,
      active: this.rows.orders.filter(
        (o) => o.boothId === c.boothId && o.breakSlotId === c.breakSlotId && o.serviceDate === serviceDate && !REFUNDED.has(o.status),
      ).length,
      max: c.maxOrders,
    }));
  }

  /** Mirrors the RLS rule in can_see_order(). */
  private canSee(o: SeedRows["orders"][number], v: Viewer): boolean {
    if (v.role === "admin") return true;
    if (o.buyerId === v.userId) return true;
    if (v.role === "driver") return o.status === "awaiting_driver" || this.rows.deliveries.some((d) => d.orderId === o.id && d.driverId === v.userId);
    return false;
  }

  orders(
    viewer: Viewer,
    filter: { serviceDate?: string; buyerId?: string; awaitingDriverOnly?: boolean; driverId?: string; statuses?: OrderStatus[] } = {},
  ): OrderView[] {
    const users = new Map(this.rows.users.map((u) => [u.id!, u]));
    const deliveries = new Map(this.rows.deliveries.map((d) => [d.orderId, d]));
    return this.mine(this.rows.orders)
      .filter((o) => this.canSee(o, viewer))
      .filter((o) => !filter.serviceDate || o.serviceDate === filter.serviceDate)
      .filter((o) => !filter.buyerId || o.buyerId === filter.buyerId)
      .filter((o) => !filter.statuses || filter.statuses.includes(o.status))
      .filter((o) => !filter.awaitingDriverOnly || (o.status === "awaiting_driver" && !deliveries.has(o.id!)))
      .filter((o) => !filter.driverId || deliveries.get(o.id!)?.driverId === filter.driverId)
      .sort((a, b) => (iso(b.createdAt) === iso(a.createdAt) ? (b.id! < a.id! ? -1 : 1) : iso(b.createdAt) < iso(a.createdAt) ? -1 : 1))
      .map((o) => {
        const d = deliveries.get(o.id!);
        const buyer = users.get(o.buyerId)!;
        return {
          id: o.id!,
          pickupCode: o.pickupCode,
          status: o.status,
          fulfillment: o.fulfillment,
          boothId: o.boothId,
          buyerId: o.buyerId,
          buyerName: buyer.name,
          buyerClass: buyer.classOrTitle,
          breakSlotId: o.breakSlotId,
          serviceDate: o.serviceDate,
          deliveryPointId: o.deliveryPointId ?? null,
          subtotalCoins: o.subtotalCoins,
          deliveryFeeCoins: o.deliveryFeeCoins ?? 0,
          createdAt: iso(o.createdAt),
          updatedAt: iso(o.updatedAt),
          items: this.rows.orderItems
            .filter((i) => i.orderId === o.id)
            .sort((a, b) => (iso(a.createdAt) === iso(b.createdAt) ? (a.id! < b.id! ? -1 : 1) : iso(a.createdAt) < iso(b.createdAt) ? -1 : 1))
            .map((i) => ({ name: i.nameSnapshot, qty: i.qty, priceCoins: i.priceSnapshot, note: i.note ?? null })),
          driverId: d?.driverId ?? null,
          driverName: d ? users.get(d.driverId)!.name : null,
          handoverCode: d && (o.buyerId === viewer.userId || viewer.role === "admin") ? d.handoverCode : null,
        };
      });
  }

  events(orderIds: string[]): OrderEventView[] {
    const users = new Map(this.rows.users.map((u) => [u.id!, u]));
    const set = new Set(orderIds);
    return this.rows.orderEvents
      .filter((e) => set.has(e.orderId))
      .sort((a, b) => (iso(a.at) === iso(b.at) ? (a.id! < b.id! ? -1 : 1) : iso(a.at) < iso(b.at) ? -1 : 1))
      .map((e) => ({
        orderId: e.orderId,
        fromStatus: e.fromStatus ?? null,
        toStatus: e.toStatus,
        actorName: e.actorId ? (users.get(e.actorId)?.name ?? null) : null,
        reason: e.reason ?? null,
        at: iso(e.at),
      }));
  }

  private wallet(ownerType: "user" | "booth" | "school_escrow" | "school_cash", ownerId: string | null): string {
    const w = this.rows.wallets.find((x) => x.schoolId === this.schoolId && x.ownerType === ownerType && (x.ownerId ?? null) === ownerId);
    if (!w) throw new MemoryError("Dompet tidak ditemukan");
    return w.id!;
  }

  balance(ownerType: "user" | "booth", ownerId: string): number {
    const id = this.wallet(ownerType, ownerId);
    return this.rows.ledgerEntries.reduce((sum, e) => (e.walletId === id ? sum + e.amountCoins : sum), 0);
  }

  escrowBalance(): number {
    const id = this.wallet("school_escrow", null);
    return this.rows.ledgerEntries.reduce((sum, e) => (e.walletId === id ? sum + e.amountCoins : sum), 0);
  }

  ledger(ownerType: "user" | "booth", ownerId: string, limit = 200): LedgerLine[] {
    const id = this.wallet(ownerType, ownerId);
    const txs = new Map(this.rows.ledgerTransactions.map((t) => [t.id!, t]));
    return this.rows.ledgerEntries
      .filter((e) => e.walletId === id)
      .sort((a, b) => (iso(b.createdAt) === iso(a.createdAt) ? (b.id! < a.id! ? -1 : 1) : iso(b.createdAt) < iso(a.createdAt) ? -1 : 1))
      .slice(0, limit)
      .map((e) => {
        const t = txs.get(e.transactionId)!;
        return { transactionId: t.id!, kind: t.kind, memo: t.memo, refType: t.refType, refId: t.refId, amountCoins: e.amountCoins, at: iso(e.createdAt) };
      });
  }

  topups(userId: string): TopupView[] {
    const u = this.rows.users.find((x) => x.id === userId)!;
    return this.rows.topupRequests
      .filter((t) => t.userId === userId)
      .sort((a, b) => (iso(b.createdAt) < iso(a.createdAt) ? -1 : 1))
      .map((t) => ({
        id: t.id!,
        userId,
        userName: u.name,
        userClass: u.classOrTitle,
        amountCoins: t.amountCoins,
        referenceCode: t.referenceCode,
        hasProof: !!t.proofUrl,
        status: t.status,
        rejectReason: t.rejectReason ?? null,
        createdAt: iso(t.createdAt),
        paidAt: t.paidAt ? iso(t.paidAt) : null,
        reviewedAt: t.reviewedAt ? iso(t.reviewedAt) : null,
      }));
  }

  user(userId: string) {
    const u = this.rows.users.find((x) => x.id === userId);
    if (!u) throw new MemoryError("Pengguna tidak ditemukan");
    const roles = this.rows.userRoles.filter((r) => r.userId === userId).map((r) => r.role);
    return { id: u.id!, name: u.name, classOrTitle: u.classOrTitle, identifier: u.identifier, roles };
  }

  findUser(name: string) {
    const u = this.mine(this.rows.users).find((x) => x.name === name);
    if (!u) throw new MemoryError(`Pengguna ${name} tidak ditemukan`);
    return this.user(u.id!);
  }

  driver(userId: string) {
    const profile = this.rows.driverProfiles.find((p) => p.userId === userId);
    const application = this.rows.driverApplications.filter((a) => a.userId === userId).at(-1);
    return {
      isDriver: !!profile,
      isOnline: profile?.isOnline ?? false,
      application: application ? { status: application.status ?? "submitted", rejectReason: application.rejectReason ?? null, createdAt: iso(application.createdAt) } : null,
      completedCount: this.rows.deliveries.filter((d) => d.driverId === userId && d.status === "delivered").length,
    };
  }

  // --- Commands -------------------------------------------------------------

  private post(p: LedgerPosting, ref: { type: string; id: string }, memo: string, at: Date, by: string | null) {
    const txId = this.newId(at);
    this.rows.ledgerTransactions.push({ id: txId, schoolId: this.schoolId, kind: p.kind, refType: ref.type, refId: ref.id, memo, createdBy: by, createdAt: at });
    for (const e of p.entries) {
      this.rows.ledgerEntries.push({ id: this.newId(at), schoolId: this.schoolId, transactionId: txId, walletId: e.walletId, amountCoins: e.amountCoins, createdAt: at });
    }
    // Same rule the database trigger enforces.
    for (const e of p.entries) {
      const w = this.rows.wallets.find((x) => x.id === e.walletId)!;
      if ((w.ownerType === "user" || w.ownerType === "booth") && this.rows.ledgerEntries.filter((x) => x.walletId === w.id).reduce((s, x) => s + x.amountCoins, 0) < 0) {
        throw new MemoryError("Saldo koin tidak cukup");
      }
    }
    return txId;
  }

  placeCheckout(
    buyerId: string,
    input: { lines: { menuItemId: string; qty: number; note?: string }[]; breakSlotId: string; fulfillment: Fulfillment; deliveryPointId: string | null; nowMinutes: number; at: Date; serviceDate?: string },
  ) {
    const serviceDate = input.serviceDate ?? DEMO_DATE;
    const menu = new Map(this.rows.menuItems.map((m) => [m.id!, m]));
    const lines: CartLine[] = input.lines.map((l) => {
      const m = menu.get(l.menuItemId);
      if (!m) throw new MemoryError("Menu tidak ditemukan");
      if (m.isAvailable === false) throw new MemoryError(`${m.name} sedang habis. Hapus dari keranjang dulu.`);
      return { menuItemId: m.id!, boothId: m.boothId, name: m.name, priceCoins: m.priceCoins, qty: l.qty, ...(l.note ? { note: l.note } : {}) };
    });
    const plan = splitCart(lines, input.fulfillment);
    const slot = this.catalog().slots.find((s) => s.id === input.breakSlotId);
    if (!slot) throw new MemoryError("Slot istirahat tidak ditemukan");
    const loads = this.loads(serviceDate).filter((l) => l.breakSlotId === slot.id);
    const problems = checkoutProblems({
      plan,
      slot,
      now: input.nowMinutes,
      fulfillment: input.fulfillment,
      deliveryPointId: input.deliveryPointId,
      balanceCoins: this.balance("user", buyerId),
      load: (id) => loads.find((l) => l.boothId === id) ?? { active: 0, max: 0 },
    });
    if (problems.length) return { ok: false as const, problems };

    const buyerWallet = this.wallet("user", buyerId);
    const escrow = this.wallet("school_escrow", null);
    const checkoutId = this.newId(input.at);
    this.rows.checkouts.push({ id: checkoutId, schoolId: this.schoolId, buyerId, totalCoins: plan.totalCoins, createdAt: input.at });
    const ids: string[] = [];
    for (const o of plan.orders) {
      const orderId = this.newId(input.at);
      const holdTx = this.post(holdPosting({ buyerWalletId: buyerWallet, escrowWalletId: escrow, totalCoins: o.totalCoins }), { type: "order", id: orderId }, "Bayar pesanan, koin ditahan", input.at, buyerId);
      this.rows.orders.push({
        id: orderId,
        schoolId: this.schoolId,
        checkoutId,
        boothId: o.boothId,
        buyerId,
        breakSlotId: slot.id,
        serviceDate,
        fulfillment: input.fulfillment,
        deliveryPointId: input.fulfillment === "delivery" ? input.deliveryPointId : null,
        pickupCode: pickupCode(orderId),
        status: "paid",
        subtotalCoins: o.subtotalCoins,
        deliveryFeeCoins: o.deliveryFeeCoins,
        holdTransactionId: holdTx,
        createdAt: input.at,
        updatedAt: input.at,
      });
      for (const l of o.lines) {
        this.rows.orderItems.push({ id: this.newId(input.at), schoolId: this.schoolId, orderId, menuItemId: l.menuItemId, nameSnapshot: l.name, priceSnapshot: l.priceCoins, qty: l.qty, note: l.note ?? null, createdAt: input.at });
      }
      this.rows.orderEvents.push({ id: this.newId(input.at), schoolId: this.schoolId, orderId, fromStatus: null, toStatus: "paid", actorId: buyerId, at: input.at, createdAt: input.at });
      ids.push(orderId);
    }
    return { ok: true as const, orderIds: ids, totalCoins: plan.totalCoins };
  }

  applyAction(actorId: string | null, orderId: string, action: OrderAction, opts: { at: Date; reason?: string; code?: string }): OrderStatus {
    const order = this.rows.orders.find((o) => o.id === orderId);
    if (!order) throw new MemoryError("Pesanan tidak ditemukan");
    const delivery = this.rows.deliveries.find((d) => d.orderId === orderId);
    if (ORDER_RULES[action].actor === "driver" && (!delivery || delivery.driverId !== actorId)) throw new MemoryError("Ambil tugas ini dulu");
    if (action === "driver_handover" && (!delivery || !opts.code || !codesMatch(delivery.handoverCode, opts.code))) {
      throw new MemoryError("Kode serah tidak cocok. Minta pembeli membacakan kode di layarnya.");
    }
    let status = nextStatus(order, action);
    const steps: [OrderStatus, OrderStatus, string | null][] = [[order.status, status, actorId]];
    if (status === "ready" && order.fulfillment === "delivery") {
      const released = nextStatus({ ...order, status }, "release_to_drivers");
      steps.push([status, released, null]);
      status = released;
    }
    for (const [from, to, actor] of steps) {
      this.rows.orderEvents.push({ id: this.newId(opts.at), schoolId: this.schoolId, orderId, fromStatus: from, toStatus: to, actorId: actor, reason: opts.reason ?? null, at: opts.at, createdAt: opts.at });
    }
    order.status = status;
    order.updatedAt = opts.at;
    if (delivery) {
      const next = { driver_pickup: "picked_up", driver_arrive: "arrived", driver_handover: "delivered" } as const;
      const to = next[action as keyof typeof next];
      if (to) {
        delivery.status = to;
        if (to === "delivered") delivery.deliveredAt = opts.at;
      }
    }
    const effect = ledgerEffect(status);
    const escrow = this.wallet("school_escrow", null);
    const fee = order.deliveryFeeCoins ?? 0;
    if (effect === "settle") {
      this.post(
        settlePosting({
          escrowWalletId: escrow,
          boothWalletId: this.wallet("booth", order.boothId),
          subtotalCoins: order.subtotalCoins,
          driverWalletId: delivery ? this.wallet("user", delivery.driverId) : null,
          deliveryFeeCoins: fee,
        }),
        { type: "order", id: orderId },
        "Pesanan selesai, koin cair",
        opts.at,
        actorId,
      );
    } else if (effect === "refund") {
      this.post(refundPosting({ buyerWalletId: this.wallet("user", order.buyerId), escrowWalletId: escrow, totalCoins: order.subtotalCoins + fee }), { type: "order", id: orderId }, "Koin dikembalikan utuh", opts.at, actorId);
    }
    return status;
  }

  claim(driverId: string, orderId: string, at: Date) {
    const order = this.rows.orders.find((o) => o.id === orderId);
    if (!order || order.status !== "awaiting_driver") throw new MemoryError("Tugas ini sudah tidak tersedia");
    if (this.rows.deliveries.some((d) => d.orderId === orderId)) throw new MemoryError("Tugas ini sudah diambil driver lain");
    if (!this.driver(driverId).isOnline) throw new MemoryError("Nyalakan Siap antar dulu untuk mengambil tugas");
    this.rows.deliveries.push({
      id: this.newId(at),
      schoolId: this.schoolId,
      orderId,
      driverId,
      status: "assigned",
      handoverCode: handoverCode(orderId),
      commissionCoins: order.deliveryFeeCoins ?? 0,
      assignedAt: at,
      createdAt: at,
    });
  }

  setOnline(driverId: string, online: boolean, at: Date) {
    const p = this.rows.driverProfiles.find((x) => x.userId === driverId);
    if (!p) throw new MemoryError("Kamu belum terdaftar sebagai driver");
    p.isOnline = online;
    p.lastSeenAt = at;
  }

  requestTopup(userId: string, amountCoins: number, at: Date) {
    const id = this.newId(at);
    const referenceCode = topupReference(this.rows.topupRequests.length + 1000);
    this.rows.topupRequests.push({ id, schoolId: this.schoolId, userId, amountCoins, referenceCode, status: "awaiting_payment", createdAt: at });
    return { id, referenceCode };
  }

  markTopupPaid(topupId: string, at: Date, withProof: boolean) {
    const t = this.rows.topupRequests.find((x) => x.id === topupId);
    if (!t) throw new MemoryError("Permintaan isi ulang tidak ditemukan");
    t.status = nextTopupStatus(t.status, "mark_paid");
    t.paidAt = at;
    t.proofUrl = withProof ? "sample://bukti-transfer.png" : null;
  }

  /** The admin's side, used on the phone only by the demo simulator. */
  approveTopup(topupId: string, at: Date) {
    const t = this.rows.topupRequests.find((x) => x.id === topupId);
    if (!t) throw new MemoryError("Permintaan isi ulang tidak ditemukan");
    t.status = nextTopupStatus(t.status, "approve");
    const admin = this.rows.userRoles.find((r) => r.schoolId === this.schoolId && r.role === "admin")!.userId;
    t.reviewedBy = admin;
    t.reviewedAt = at;
    t.transactionId = this.post(
      { kind: "topup", entries: [{ walletId: this.wallet("school_cash", null), amountCoins: -t.amountCoins }, { walletId: this.wallet("user", t.userId), amountCoins: t.amountCoins }] },
      { type: "topup_request", id: t.id! },
      `Isi ulang ${t.amountCoins} koin`,
      at,
      admin,
    );
  }

  applyDriverApplication(userId: string, slots: string[], motivation: string, at: Date) {
    this.rows.driverApplications.push({ id: this.newId(at), schoolId: this.schoolId, userId, availableSlots: slots, motivation, status: "submitted", createdAt: at });
  }
}
