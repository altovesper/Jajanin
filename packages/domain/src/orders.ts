// Order state machine as pure data and functions. The database stores the
// same statuses; every change also becomes an order_events row. There is no
// "created" status: an order only exists once its coins are held.

export const orderStatuses = [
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
] as const;
export type OrderStatus = (typeof orderStatuses)[number];

export const fulfillments = ["pickup", "delivery"] as const;
export type Fulfillment = (typeof fulfillments)[number];

export const FULFILLMENT_LABEL: Record<Fulfillment, string> = {
  pickup: "Ambil sendiri",
  delivery: "Diantar",
};

/** Same words on web and mobile, FONDASI.md section 6. */
export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  paid: "Dibayar",
  accepted: "Diterima",
  preparing: "Disiapkan",
  ready: "Siap diambil",
  awaiting_driver: "Menunggu driver",
  picked_up: "Dibawa driver",
  arrived: "Tiba",
  completed: "Selesai",
  rejected: "Ditolak",
  cancelled: "Dibatalkan",
  expired: "Kedaluwarsa",
};

/** Colour family per status; each app maps it to its own token. */
export type StatusTone = "new" | "progress" | "ready" | "moving" | "done" | "refunded";
export const ORDER_STATUS_TONE: Record<OrderStatus, StatusTone> = {
  paid: "new",
  accepted: "progress",
  preparing: "progress",
  ready: "ready",
  awaiting_driver: "moving",
  picked_up: "moving",
  arrived: "moving",
  completed: "done",
  rejected: "refunded",
  cancelled: "refunded",
  expired: "refunded",
};

export const orderActions = [
  "accept",
  "reject",
  "cancel",
  "expire",
  "start",
  "mark_ready",
  "release_to_drivers",
  "hand_to_buyer",
  "driver_pickup",
  "driver_arrive",
  "driver_handover",
] as const;
export type OrderAction = (typeof orderActions)[number];

export type Actor = "buyer" | "booth" | "driver" | "system";

interface Rule {
  from: OrderStatus;
  to: OrderStatus;
  actor: Actor;
  fulfillment?: Fulfillment;
  /** Button text, verb first. */
  label: string;
}

export const ORDER_RULES: Record<OrderAction, Rule> = {
  accept: { from: "paid", to: "accepted", actor: "booth", label: "Terima" },
  reject: { from: "paid", to: "rejected", actor: "booth", label: "Tolak" },
  cancel: { from: "paid", to: "cancelled", actor: "buyer", label: "Batalkan pesanan" },
  expire: { from: "paid", to: "expired", actor: "system", label: "Tandai kedaluwarsa" },
  start: { from: "accepted", to: "preparing", actor: "booth", label: "Mulai siapkan" },
  mark_ready: { from: "preparing", to: "ready", actor: "booth", label: "Tandai siap" },
  release_to_drivers: { from: "ready", to: "awaiting_driver", actor: "system", fulfillment: "delivery", label: "Panggil driver" },
  hand_to_buyer: { from: "ready", to: "completed", actor: "booth", fulfillment: "pickup", label: "Serahkan" },
  driver_pickup: { from: "awaiting_driver", to: "picked_up", actor: "driver", fulfillment: "delivery", label: "Sudah diambil" },
  driver_arrive: { from: "picked_up", to: "arrived", actor: "driver", fulfillment: "delivery", label: "Sudah tiba" },
  driver_handover: { from: "arrived", to: "completed", actor: "driver", fulfillment: "delivery", label: "Serahkan" },
};

export const TERMINAL: ReadonlySet<OrderStatus> = new Set(["completed", "rejected", "cancelled", "expired"]);
export const REFUNDED: ReadonlySet<OrderStatus> = new Set(["rejected", "cancelled", "expired"]);

/** Statuses that still use a slot's kitchen capacity. */
export const ACTIVE: ReadonlySet<OrderStatus> = new Set(["paid", "accepted", "preparing", "ready", "awaiting_driver", "picked_up", "arrived"]);

export class TransitionError extends Error {
  override name = "TransitionError";
}

export interface OrderLike {
  status: OrderStatus;
  fulfillment: Fulfillment;
}

export function canApply(order: OrderLike, action: OrderAction): boolean {
  const rule = ORDER_RULES[action];
  return rule.from === order.status && (!rule.fulfillment || rule.fulfillment === order.fulfillment);
}

/** Next status, or a TransitionError that says why not in plain words. */
export function nextStatus(order: OrderLike, action: OrderAction): OrderStatus {
  const rule = ORDER_RULES[action];
  if (rule.fulfillment && rule.fulfillment !== order.fulfillment) {
    throw new TransitionError(`"${rule.label}" hanya untuk pesanan ${FULFILLMENT_LABEL[rule.fulfillment].toLowerCase()}`);
  }
  if (rule.from !== order.status) {
    throw new TransitionError(`Pesanan berstatus ${ORDER_STATUS_LABEL[order.status]}, tidak bisa "${rule.label}"`);
  }
  return rule.to;
}

export function availableActions(order: OrderLike, actor?: Actor): OrderAction[] {
  return orderActions.filter((a) => canApply(order, a) && (!actor || ORDER_RULES[a].actor === actor));
}

/** What the ledger must do when an order reaches `status`. */
export function ledgerEffect(status: OrderStatus): "settle" | "refund" | null {
  if (status === "completed") return "settle";
  if (REFUNDED.has(status)) return "refund";
  return null;
}

/** The ordered steps a buyer sees on the status timeline. */
export function timelineFor(fulfillment: Fulfillment): OrderStatus[] {
  return fulfillment === "pickup"
    ? ["paid", "accepted", "preparing", "ready", "completed"]
    : ["paid", "accepted", "preparing", "awaiting_driver", "picked_up", "arrived", "completed"];
}

/** Booth board column for a status, or null when it is off the board. */
export type BoardColumn = "new" | "preparing" | "ready";
export function boardColumn(status: OrderStatus): BoardColumn | null {
  if (status === "paid") return "new";
  if (status === "accepted" || status === "preparing") return "preparing";
  if (status === "ready" || status === "awaiting_driver") return "ready";
  return null;
}

// Short codes. No 0/O, 1/I/L so they read aloud at a busy counter.
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Four-character pickup code shown big on the buyer's ticket. */
export function pickupCode(seed: string): string {
  let h = hash(seed);
  let out = "";
  for (let i = 0; i < 4; i++) {
    out += CODE_ALPHABET[h % CODE_ALPHABET.length];
    h = (Math.floor(h / CODE_ALPHABET.length) ^ hash(`${seed}:${i}`)) >>> 0;
  }
  return out;
}

/** Four-digit handover code the buyer reads to the driver. */
export function handoverCode(seed: string): string {
  return String(hash(`handover:${seed}`) % 10_000).padStart(4, "0");
}

export function codesMatch(expected: string, typed: string): boolean {
  return expected.toUpperCase() === typed.trim().toUpperCase();
}
