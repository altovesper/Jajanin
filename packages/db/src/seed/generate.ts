import {
  type Fulfillment,
  type LedgerPosting,
  type OrderStatus,
  deliveryFee,
  handoverCode,
  holdPosting,
  pickupCode,
  refundPosting,
  settlePosting,
  topupPosting,
  topupReference,
} from "@jajanin/domain";
import type { InferInsertModel, Table } from "drizzle-orm";
import type * as s from "../schema";
import { ADMIN, BOOTHS, BREAK_SLOTS, CLASSES, DELIVERY_POINTS, DEMO_SCHOOL, FIRST_NAMES, LAST_NAMES, OTHER_SCHOOL, TEACHERS } from "./catalog";
import { BOOTH_PHOTO, menuPhoto, photoUrl } from "./photos";

// Deterministic demo data: the same rows on every run, so screenshots and
// numbers on web and mobile always agree. The clock is fixed at
// Sen, 21 Des 2026 09.12 WIB, 18 minutes before Istirahat 1 closes.

export const DEMO_DATE = "2026-12-21";
export const DEMO_NOW = "09:12";
const HISTORY_DAYS = ["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18"];

type Insert<T extends Table> = InferInsertModel<T> & { id?: string };

export interface SeedRows {
  schools: Insert<typeof s.schools>[];
  users: Insert<typeof s.users>[];
  userRoles: Insert<typeof s.userRoles>[];
  booths: Insert<typeof s.booths>[];
  boothMembers: Insert<typeof s.boothMembers>[];
  menuItems: Insert<typeof s.menuItems>[];
  breakSlots: Insert<typeof s.breakSlots>[];
  boothSlotCapacities: Insert<typeof s.boothSlotCapacities>[];
  deliveryPoints: Insert<typeof s.deliveryPoints>[];
  wallets: Insert<typeof s.wallets>[];
  ledgerTransactions: Insert<typeof s.ledgerTransactions>[];
  ledgerEntries: Insert<typeof s.ledgerEntries>[];
  checkouts: Insert<typeof s.checkouts>[];
  orders: Insert<typeof s.orders>[];
  orderItems: Insert<typeof s.orderItems>[];
  orderEvents: Insert<typeof s.orderEvents>[];
  driverApplications: Insert<typeof s.driverApplications>[];
  driverProfiles: Insert<typeof s.driverProfiles>[];
  deliveries: Insert<typeof s.deliveries>[];
  topupRequests: Insert<typeof s.topupRequests>[];
  auditLogs: Insert<typeof s.auditLogs>[];
}

type Rng = () => number;

/** mulberry32: tiny, fast, good enough for fake lunches. */
function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T>(rng: Rng, list: readonly T[]): T => list[Math.floor(rng() * list.length)]!;
const int = (rng: Rng, min: number, max: number) => min + Math.floor(rng() * (max - min + 1));

/** UUID v7 from a timestamp, with seeded random bits instead of crypto. */
function uuidv7(ms: number, rng: Rng): string {
  const hex = (n: number, len: number) => Math.floor(n).toString(16).padStart(len, "0").slice(-len);
  const time = hex(ms, 12);
  const r = () => hex(rng() * 0x10000, 4);
  const variant = (0x8000 | (Math.floor(rng() * 0x4000) & 0x3fff)).toString(16);
  return `${time.slice(0, 8)}-${time.slice(8, 12)}-7${r().slice(1)}-${variant}-${r()}${r()}${r()}`;
}

/** Wall-clock time in WIB as a Date. */
export function wib(date: string, time: string): Date {
  return new Date(`${date}T${time}:00+07:00`);
}

const pad = (n: number) => String(n).padStart(2, "0");
const clock = (minutes: number) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

export function generateSeed(): SeedRows {
  const rng = mulberry32(20261221);
  const setup = wib("2026-12-01", "07:00");
  const newId = (at: Date = setup) => uuidv7(at.getTime(), rng);

  const rows: SeedRows = {
    schools: [], users: [], userRoles: [], booths: [], boothMembers: [], menuItems: [], breakSlots: [], boothSlotCapacities: [],
    deliveryPoints: [], wallets: [], ledgerTransactions: [], ledgerEntries: [], checkouts: [], orders: [], orderItems: [], orderEvents: [],
    driverApplications: [], driverProfiles: [], deliveries: [], topupRequests: [], auditLogs: [],
  };

  const settings = { topupMaxPerDay: 200, minDeliveryFee: 2, deliveryFeeRate: 0.1 };
  const schoolId = newId();
  rows.schools.push({ id: schoolId, ...DEMO_SCHOOL, coinValueIdr: 1000, settings, createdAt: setup });

  // --- People -------------------------------------------------------------
  let nis = 24001;
  const addUser = (name: string, classOrTitle: string, roles: ("buyer" | "booth_staff" | "driver" | "admin")[], identifier?: string) => {
    const id = newId();
    rows.users.push({ id, schoolId, name, identifier: identifier ?? String(nis++), classOrTitle, createdAt: setup });
    for (const role of roles) rows.userRoles.push({ schoolId, userId: id, role, createdAt: setup });
    return id;
  };

  const adminId = addUser(ADMIN[0], ADMIN[1], ["admin"], "198703122010011004");
  const nadiaId = addUser("Nadia Putri", "XI IPA 2", ["buyer"]);
  const rakaId = addUser("Raka Aditya", "XII IPS 1", ["buyer", "driver"]);

  const buyers: string[] = [nadiaId, rakaId];
  const usedNames = new Set(["Nadia Putri", "Raka Aditya"]);
  for (let i = 0; buyers.length < 46; i++) {
    const name = `${FIRST_NAMES[i % FIRST_NAMES.length]} ${LAST_NAMES[(i * 7 + 3 + Math.floor(i / FIRST_NAMES.length)) % LAST_NAMES.length]}`;
    if (usedNames.has(name)) continue;
    usedNames.add(name);
    buyers.push(addUser(name, CLASSES[i % CLASSES.length]!, ["buyer"]));
  }
  TEACHERS.forEach(([name, title], i) => buyers.push(addUser(name, title, ["buyer"], `19800${i}1020080120${i}`)));

  // Approved drivers: Raka plus five; three more applied.
  const drivers = [rakaId, buyers[5]!, buyers[9]!, buyers[14]!, buyers[22]!, buyers[31]!];
  for (const d of drivers.slice(1)) rows.userRoles.push({ schoolId, userId: d, role: "driver", createdAt: setup });
  for (const d of drivers) {
    rows.driverApplications.push({
      id: newId(),
      schoolId,
      userId: d,
      availableSlots: ["Istirahat 1", "Istirahat 2"],
      motivation: "Mau bantu teman yang piket dan menambah uang jajan.",
      status: "approved",
      reviewedBy: adminId,
      reviewedAt: wib("2026-12-07", "08:00"),
      createdAt: wib("2026-12-05", "10:00"),
    });
    rows.driverProfiles.push({ userId: d, schoolId, isOnline: d === rakaId || rng() < 0.6, lastSeenAt: wib(DEMO_DATE, "09:05"), createdAt: setup });
  }
  const applicants: [number, string, "submitted" | "rejected", string | null][] = [
    [17, "Kelas saya dekat kantin, bisa antar cepat waktu Istirahat 2.", "submitted", null],
    [26, "Saya sudah biasa menitip belanja teman sekelas.", "submitted", null],
    [38, "Ingin coba jadi driver.", "rejected", "Jadwal ekstrakurikuler bentrok dengan Istirahat 2."],
  ];
  for (const [idx, motivation, status, reason] of applicants) {
    rows.driverApplications.push({
      id: newId(),
      schoolId,
      userId: buyers[idx]!,
      availableSlots: idx === 17 ? ["Istirahat 2"] : ["Istirahat 1", "Istirahat 2"],
      motivation,
      status,
      reviewedBy: status === "rejected" ? adminId : null,
      rejectReason: reason,
      reviewedAt: status === "rejected" ? wib("2026-12-18", "13:00") : null,
      createdAt: status === "rejected" ? wib("2026-12-17", "12:40") : wib("2026-12-21", idx === 17 ? "06:52" : "07:31"),
    });
  }

  // --- Places and time ----------------------------------------------------
  const slotIds = BREAK_SLOTS.map((slot, i) => {
    const id = newId();
    rows.breakSlots.push({ id, schoolId, ...slot, sortOrder: i, createdAt: setup });
    return id;
  });
  const pointIds = DELIVERY_POINTS.map(([name, zone], i) => {
    const id = newId();
    rows.deliveryPoints.push({ id, schoolId, name, zone, sortOrder: i, createdAt: setup });
    return id;
  });
  const pointByClass = new Map(DELIVERY_POINTS.map(([name], i) => [name.replace("Kelas ", ""), pointIds[i]!]));

  // --- Booths and menus ---------------------------------------------------
  interface BoothInfo {
    id: string;
    slug: string;
    menu: { id: string; name: string; price: number; best: boolean }[];
    capacity: [number, number];
  }
  const booths: BoothInfo[] = BOOTHS.map((b, bi) => {
    const id = newId();
    rows.booths.push({
      id,
      schoolId,
      name: b.name,
      slug: b.slug,
      kind: b.kind,
      icon: b.icon,
      tagline: b.tagline,
      photoUrl: photoUrl(BOOTH_PHOTO[b.slug]),
      location: b.location,
      opensAt: b.kind === "drink" ? "06:30" : "07:00",
      closesAt: "13:30",
      status: "active",
      createdAt: setup,
    });
    const keeper = addUser(b.keeper[0], `${b.keeper[1]} · ${b.name}`, ["booth_staff"], `B${pad(bi + 1)}`);
    rows.boothMembers.push({ schoolId, boothId: id, userId: keeper, role: "owner", createdAt: setup });
    const menu = b.menu.map((line, mi) => {
      const [name, price, description, tags, allergens] = line.split("|") as [string, string, string, string?, string?];
      const itemId = newId();
      const tagList = (tags ?? "").split(",").filter(Boolean);
      rows.menuItems.push({
        id: itemId,
        schoolId,
        boothId: id,
        name,
        description,
        priceCoins: Number(price),
        photoUrl: photoUrl(menuPhoto(name)),
        allergens: (allergens ?? "").split(",").filter(Boolean),
        tags: tagList,
        dailyStock: tagList.includes("best seller") ? 60 : null,
        // One item sold out today, so the board and menus show the state.
        isAvailable: !(b.slug === "nasi-uduk-komplit" && mi === 2),
        sortOrder: mi,
        createdAt: setup,
      });
      return { id: itemId, name, price: Number(price), best: tagList.includes("best seller") };
    });
    b.capacity.forEach((max, si) =>
      rows.boothSlotCapacities.push({ schoolId, boothId: id, breakSlotId: slotIds[si]!, maxOrders: max, createdAt: setup }),
    );
    return { id, slug: b.slug, menu, capacity: b.capacity };
  });

  // --- Wallets ------------------------------------------------------------
  const walletOf = new Map<string, string>();
  const addWallet = (ownerType: "user" | "booth" | "school_escrow" | "school_cash", ownerId: string | null) => {
    const id = newId();
    rows.wallets.push({ id, schoolId, ownerType, ownerId, createdAt: setup });
    walletOf.set(ownerId ?? ownerType, id);
    return id;
  };
  const escrow = addWallet("school_escrow", null);
  const cash = addWallet("school_cash", null);
  for (const u of rows.users) addWallet("user", u.id!);
  for (const b of booths) addWallet("booth", b.id);

  const balance = new Map<string, number>();
  const post = (p: LedgerPosting, refType: string, refId: string, memo: string, at: Date, by: string | null) => {
    const txId = newId(at);
    rows.ledgerTransactions.push({ id: txId, schoolId, kind: p.kind, refType, refId, memo, createdBy: by, createdAt: at });
    for (const e of p.entries) {
      rows.ledgerEntries.push({ id: newId(at), schoolId, transactionId: txId, walletId: e.walletId, amountCoins: e.amountCoins, createdAt: at });
      balance.set(e.walletId, (balance.get(e.walletId) ?? 0) + e.amountCoins);
    }
    return txId;
  };

  let topupSeq = 1;
  const approvedTopup = (userId: string, amount: number, date: string, time: string) => {
    const id = newId(wib(date, time));
    const createdAt = wib(date, time);
    const reviewedAt = wib(date, clock(Math.min(toMin(time) + 25, 12 * 60)));
    const txId = post(
      topupPosting({ cashWalletId: cash, userWalletId: walletOf.get(userId)!, amountCoins: amount }),
      "topup_request",
      id,
      `Isi ulang ${amount} koin`,
      reviewedAt,
      adminId,
    );
    rows.topupRequests.push({
      id,
      schoolId,
      userId,
      amountCoins: amount,
      referenceCode: topupReference(topupSeq++),
      status: "approved",
      reviewedBy: adminId,
      transactionId: txId,
      paidAt: createdAt,
      reviewedAt,
      createdAt,
    });
    rows.auditLogs.push({
      id: newId(reviewedAt),
      schoolId,
      actorId: adminId,
      action: "topup.approve",
      subjectType: "topup_request",
      subjectId: id,
      detail: { amountCoins: amount },
      createdAt: reviewedAt,
    });
  };

  // Everyone starts the fortnight with coins.
  buyers.forEach((b, i) => approvedTopup(b, [50, 100, 50, 20, 100][i % 5]!, "2026-12-11", clock(6 * 60 + 30 + (i % 50))));

  // --- Orders -------------------------------------------------------------
  const addOrder = (input: {
    date: string;
    slot: 0 | 1;
    booth: BoothInfo;
    buyer: string;
    fulfillment: Fulfillment;
    status: OrderStatus;
    placedAt: string;
    driver?: string;
    items?: { item: BoothInfo["menu"][number]; qty: number }[];
  }) => {
    const items =
      input.items ??
      (() => {
        const n = rng() < 0.65 ? 1 : 2;
        const chosen = new Map<string, { item: BoothInfo["menu"][number]; qty: number }>();
        for (let k = 0; k < n; k++) {
          const item = rng() < 0.55 ? input.booth.menu.find((m) => m.best) ?? pick(rng, input.booth.menu) : pick(rng, input.booth.menu);
          const prev = chosen.get(item.id);
          chosen.set(item.id, { item, qty: (prev?.qty ?? 0) + 1 });
        }
        return [...chosen.values()];
      })();
    const subtotal = items.reduce((sum, i) => sum + i.item.price * i.qty, 0);
    const fee = input.fulfillment === "delivery" ? deliveryFee(subtotal) : 0;
    const total = subtotal + fee;
    const buyerWallet = walletOf.get(input.buyer)!;

    // Top up first when a buyer runs low, the way a real student would.
    if ((balance.get(buyerWallet) ?? 0) < total) approvedTopup(input.buyer, total > 40 ? 100 : 50, input.date, "06:40");

    const placed = wib(input.date, input.placedAt);
    const orderId = newId(placed);
    const checkoutId = newId(placed);
    rows.checkouts.push({ id: checkoutId, schoolId, buyerId: input.buyer, totalCoins: total, createdAt: placed });
    const holdTx = post(
      holdPosting({ buyerWalletId: buyerWallet, escrowWalletId: escrow, totalCoins: total }),
      "order",
      orderId,
      "Bayar pesanan, koin ditahan",
      placed,
      input.buyer,
    );
    const point =
      input.fulfillment === "delivery"
        ? (pointByClass.get(rows.users.find((u) => u.id === input.buyer)!.classOrTitle) ?? pick(rng, pointIds))
        : null;
    rows.orders.push({
      id: orderId,
      schoolId,
      checkoutId,
      boothId: input.booth.id,
      buyerId: input.buyer,
      breakSlotId: slotIds[input.slot]!,
      serviceDate: input.date,
      fulfillment: input.fulfillment,
      deliveryPointId: point,
      pickupCode: pickupCode(orderId),
      status: input.status,
      subtotalCoins: subtotal,
      deliveryFeeCoins: fee,
      holdTransactionId: holdTx,
      createdAt: placed,
      updatedAt: placed,
    });
    for (const { item, qty } of items) {
      rows.orderItems.push({
        id: newId(placed),
        schoolId,
        orderId,
        menuItemId: item.id,
        nameSnapshot: item.name,
        priceSnapshot: item.price,
        qty,
        createdAt: placed,
      });
    }

    // Replay the path to the target status, one event per step.
    const path: OrderStatus[] =
      input.status === "rejected" || input.status === "cancelled" || input.status === "expired"
        ? ["paid", input.status]
        : (input.fulfillment === "pickup"
            ? (["paid", "accepted", "preparing", "ready", "completed"] as OrderStatus[])
            : (["paid", "accepted", "preparing", "ready", "awaiting_driver", "picked_up", "arrived", "completed"] as OrderStatus[])
          );
    const stop = path.indexOf(input.status);
    const slotStart = toMin(BREAK_SLOTS[input.slot]!.startsAt);
    let t = toMin(input.placedAt);
    const nowCap = input.date === DEMO_DATE ? toMin(DEMO_NOW) : 24 * 60;
    for (let k = 0; k <= stop; k++) {
      const to = path[k]!;
      if (k > 0) {
        const late = to === "completed" || to === "picked_up" || to === "arrived";
        t = late ? Math.max(t + 1, slotStart + (k % 4)) : Math.min(t + int(rng, 1, 6), nowCap - 1);
      }
      const actor =
        to === "paid" || to === "cancelled"
          ? input.buyer
          : to === "picked_up" || to === "arrived" || (to === "completed" && input.fulfillment === "delivery")
            ? input.driver!
            : to === "expired" || to === "awaiting_driver"
              ? null
              : rows.boothMembers.find((m) => m.boothId === input.booth.id)!.userId;
      rows.orderEvents.push({
        id: newId(wib(input.date, clock(t))),
        schoolId,
        orderId,
        fromStatus: k === 0 ? null : path[k - 1]!,
        toStatus: to,
        actorId: actor,
        reason: to === "rejected" ? "Bahan habis untuk slot ini" : to === "cancelled" ? "Salah pilih menu" : null,
        at: wib(input.date, clock(t)),
        createdAt: wib(input.date, clock(t)),
      });
    }
    const doneAt = wib(input.date, clock(t));
    rows.orders.at(-1)!.updatedAt = doneAt;

    if (input.fulfillment === "delivery" && input.driver && path.indexOf("awaiting_driver") <= stop && stop >= path.indexOf("awaiting_driver")) {
      const delivered = input.status === "completed";
      rows.deliveries.push({
        id: newId(doneAt),
        schoolId,
        orderId,
        driverId: input.driver,
        status: delivered ? "delivered" : input.status === "arrived" ? "arrived" : input.status === "picked_up" ? "picked_up" : "assigned",
        handoverCode: handoverCode(orderId),
        commissionCoins: fee,
        assignedAt: wib(input.date, clock(Math.max(toMin(input.placedAt) + 2, t - 3))),
        deliveredAt: delivered ? doneAt : null,
        createdAt: doneAt,
      });
    }

    if (input.status === "completed") {
      post(
        settlePosting({
          escrowWalletId: escrow,
          boothWalletId: walletOf.get(input.booth.id)!,
          subtotalCoins: subtotal,
          driverWalletId: input.fulfillment === "delivery" ? walletOf.get(input.driver!)! : null,
          deliveryFeeCoins: fee,
        }),
        "order",
        orderId,
        "Pesanan selesai, koin cair",
        doneAt,
        null,
      );
    } else if (input.status === "rejected" || input.status === "cancelled" || input.status === "expired") {
      post(refundPosting({ buyerWalletId: buyerWallet, escrowWalletId: escrow, totalCoins: total }), "order", orderId, "Koin dikembalikan utuh", doneAt, null);
    }
    return orderId;
  };

  // A school week of finished orders, for sales recaps and reports.
  for (const date of HISTORY_DAYS) {
    for (const slot of [0, 1] as const) {
      for (const booth of booths) {
        const n = int(rng, Math.round(booth.capacity[slot] * 0.35), Math.round(booth.capacity[slot] * 0.7));
        for (let k = 0; k < n; k++) {
          const roll = rng();
          const fulfillment: Fulfillment = rng() < 0.32 ? "delivery" : "pickup";
          const status: OrderStatus = roll < 0.025 ? "rejected" : roll < 0.05 ? "cancelled" : roll < 0.06 ? "expired" : "completed";
          addOrder({
            date,
            slot,
            booth,
            buyer: pick(rng, buyers),
            fulfillment,
            status,
            placedAt: clock(int(rng, slot === 0 ? 6 * 60 + 40 : 9 * 60 + 50, toMin(BREAK_SLOTS[slot]!.startsAt) - BREAK_SLOTS[slot]!.orderCutoffMinutes - 1)),
            ...(fulfillment === "delivery" ? { driver: pick(rng, drivers) } : {}),
          });
        }
      }
    }
  }

  // Mid-week top-ups that the admin already approved.
  buyers.slice(0, 20).forEach((b, i) => approvedTopup(b, i % 3 === 0 ? 50 : 20, "2026-12-16", clock(7 * 60 + i)));

  // --- Today, 09.12 -------------------------------------------------------
  const byslug = (slug: string) => booths.find((b) => b.slug === slug)!;
  const today = (input: Omit<Parameters<typeof addOrder>[0], "date">) => addOrder({ date: DEMO_DATE, ...input });

  // Nadia's own orders: roti bakar to her class, already in the oven.
  const roti = byslug("roti-bakar");
  today({ slot: 0, booth: roti, buyer: nadiaId, fulfillment: "delivery", status: "preparing", placedAt: "08:41", items: [{ item: roti.menu[0]!, qty: 1 }] });
  const teh = byslug("es-teh");
  today({ slot: 1, booth: teh, buyer: nadiaId, fulfillment: "pickup", status: "paid", placedAt: "08:44", items: [{ item: teh.menu[0]!, qty: 2 }] });

  // Raka already carries one task for Istirahat 1.
  const kentang = byslug("gorengan-kentang");
  today({ slot: 0, booth: kentang, buyer: buyers[12]!, fulfillment: "delivery", status: "awaiting_driver", placedAt: "08:05", driver: rakaId });

  // Kitchen load per booth for Istirahat 1, chosen so the board tells a story:
  // Bakso is full, Soto is nearly full, most others are comfortable.
  const loadPlan: Record<string, number> = { "bakso-urat": 18, "soto-ayam": 17, "nasi-ayam-geprek": 15, "siomay-batagor": 10 };
  for (const booth of booths) {
    const target = loadPlan[booth.slug] ?? int(rng, 4, 9);
    const existing = rows.orders.filter((o) => o.boothId === booth.id && o.serviceDate === DEMO_DATE && o.breakSlotId === slotIds[0]).length;
    for (let k = existing; k < target; k++) {
      const roll = rng();
      const fulfillment: Fulfillment = rng() < 0.3 ? "delivery" : "pickup";
      const status: OrderStatus =
        roll < 0.3 ? "paid" : roll < 0.48 ? "accepted" : roll < 0.8 ? "preparing" : fulfillment === "delivery" ? "awaiting_driver" : "ready";
      const unclaimed = status === "awaiting_driver" && rng() < 0.7;
      today({
        slot: 0,
        booth,
        buyer: pick(rng, buyers.slice(2)),
        fulfillment,
        status,
        placedAt: clock(int(rng, 7 * 60, 9 * 60 + 8)),
        ...(fulfillment === "delivery" && !unclaimed ? { driver: pick(rng, drivers.slice(1)) } : {}),
      });
    }
    // Early birds for Istirahat 2.
    for (let k = 0; k < int(rng, 1, 5); k++) {
      const fulfillment: Fulfillment = rng() < 0.3 ? "delivery" : "pickup";
      today({ slot: 1, booth, buyer: pick(rng, buyers.slice(2)), fulfillment, status: "paid", placedAt: clock(int(rng, 7 * 60, 9 * 60 + 10)) });
    }
  }
  // One order turned away this morning.
  today({ slot: 0, booth: byslug("sate-taichan"), buyer: buyers[20]!, fulfillment: "pickup", status: "rejected", placedAt: "07:22" });

  // Top-ups waiting for Pak Dimas this morning.
  const pending: [number, number, string, boolean][] = [
    [0, 50, "07:58", true],
    [6, 20, "08:12", true],
    [11, 100, "08:20", true],
    [19, 50, "08:33", false],
    [27, 20, "08:47", true],
    [33, 50, "09:01", true],
    [40, 10, "09:09", false],
  ];
  for (const [idx, amount, time, proof] of pending) {
    const at = wib(DEMO_DATE, time);
    rows.topupRequests.push({
      id: newId(at),
      schoolId,
      userId: buyers[idx]!,
      amountCoins: amount,
      referenceCode: topupReference(topupSeq++),
      proofUrl: proof ? "sample://bukti-transfer.png" : null,
      status: "pending_review",
      paidAt: wib(DEMO_DATE, clock(toMin(time) + 2)),
      createdAt: at,
    });
  }
  // And one the admin turned down yesterday, so the history has every state.
  rows.topupRequests.push({
    id: newId(wib("2026-12-18", "08:10")),
    schoolId,
    userId: buyers[8]!,
    amountCoins: 50,
    referenceCode: topupReference(topupSeq++),
    status: "rejected",
    reviewedBy: adminId,
    rejectReason: "Nominal di bukti transfer 20.000, bukan 50.000. Ajukan ulang dengan nominal 20 koin.",
    paidAt: wib("2026-12-18", "08:12"),
    reviewedAt: wib("2026-12-18", "08:40"),
    createdAt: wib("2026-12-18", "08:10"),
  });

  addOtherSchool(rows, rng);
  return rows;
}

function toMin(time: string): number {
  const [h, m] = time.split(":").map(Number) as [number, number];
  return h * 60 + m;
}

/** A small second school with its own people, booth and coins. Only for isolation tests. */
function addOtherSchool(rows: SeedRows, rng: Rng) {
  const at = wib("2026-12-01", "07:00");
  const newId = () => uuidv7(at.getTime(), rng);
  const schoolId = newId();
  rows.schools.push({ id: schoolId, ...OTHER_SCHOOL, coinValueIdr: 1000, settings: { topupMaxPerDay: 100, minDeliveryFee: 2, deliveryFeeRate: 0.1 }, createdAt: at });
  const admin = newId();
  const student = newId();
  const keeper = newId();
  rows.users.push(
    { id: admin, schoolId, name: "Bu Hartini", identifier: "H-ADM", classOrTitle: "Admin sekolah", createdAt: at },
    { id: student, schoolId, name: "Arga Mahendra", identifier: "H-001", classOrTitle: "VIII-B", createdAt: at },
    { id: keeper, schoolId, name: "Pak Darto", identifier: "H-B01", classOrTitle: "Pemilik booth · Kantin Harapan", createdAt: at },
  );
  rows.userRoles.push(
    { schoolId, userId: admin, role: "admin", createdAt: at },
    { schoolId, userId: student, role: "buyer", createdAt: at },
    { schoolId, userId: keeper, role: "booth_staff", createdAt: at },
  );
  const booth = newId();
  rows.booths.push({
    id: booth, schoolId, name: "Kantin Harapan", slug: "kantin-harapan", kind: "food", icon: "utensils", tagline: "Satu-satunya kantin",
    location: "Belakang aula", opensAt: "07:00", closesAt: "12:30", status: "active", createdAt: at,
  });
  rows.boothMembers.push({ schoolId, boothId: booth, userId: keeper, role: "owner", createdAt: at });
  const item = newId();
  rows.menuItems.push({ id: item, schoolId, boothId: booth, name: "Nasi Rames", description: "Nasi, sayur, lauk", priceCoins: 10, createdAt: at });
  const slot = newId();
  rows.breakSlots.push({ id: slot, schoolId, name: "Istirahat", startsAt: "10:00", endsAt: "10:20", orderCutoffMinutes: 15, createdAt: at });
  rows.boothSlotCapacities.push({ schoolId, boothId: booth, breakSlotId: slot, maxOrders: 20, createdAt: at });
  const cash = newId();
  const wallet = newId();
  rows.wallets.push(
    { id: newId(), schoolId, ownerType: "school_escrow", ownerId: null, createdAt: at },
    { id: cash, schoolId, ownerType: "school_cash", ownerId: null, createdAt: at },
    { id: wallet, schoolId, ownerType: "user", ownerId: student, createdAt: at },
    { id: newId(), schoolId, ownerType: "booth", ownerId: booth, createdAt: at },
  );
  const tx = newId();
  const topup = newId();
  rows.ledgerTransactions.push({ id: tx, schoolId, kind: "topup", refType: "topup_request", refId: topup, memo: "Isi ulang 30 koin", createdBy: admin, createdAt: at });
  rows.ledgerEntries.push(
    { id: newId(), schoolId, transactionId: tx, walletId: cash, amountCoins: -30, createdAt: at },
    { id: newId(), schoolId, transactionId: tx, walletId: wallet, amountCoins: 30, createdAt: at },
  );
  rows.topupRequests.push({
    id: topup, schoolId, userId: student, amountCoins: 30, referenceCode: "HRP-0001", status: "approved", reviewedBy: admin, transactionId: tx,
    paidAt: at, reviewedAt: at, createdAt: at,
  });
}
