import { z } from "zod";
import { deliveryFee } from "./ledger";
import type { Fulfillment } from "./orders";
import { type BreakSlot, canOrderFor, slotLoad } from "./slots";

// One order belongs to one booth. A cart with items from three booths
// becomes three orders under one checkout, each with its own code, status
// and kitchen capacity.

export const cartLineSchema = z.object({
  menuItemId: z.string().min(1),
  boothId: z.string().min(1),
  name: z.string().min(1),
  priceCoins: z.number().int().positive(),
  qty: z.number().int().min(1).max(20),
  note: z.string().max(80).optional(),
});
export type CartLine = z.infer<typeof cartLineSchema>;

export interface PlannedOrder {
  boothId: string;
  lines: CartLine[];
  subtotalCoins: number;
  deliveryFeeCoins: number;
  totalCoins: number;
}

export interface CheckoutPlan {
  orders: PlannedOrder[];
  totalCoins: number;
  itemCount: number;
}

/** Groups lines by booth, keeping the order the buyer added them in. */
export function splitCart(lines: readonly CartLine[], fulfillment: Fulfillment): CheckoutPlan {
  const byBooth = new Map<string, CartLine[]>();
  for (const line of lines) {
    const list = byBooth.get(line.boothId) ?? [];
    list.push(line);
    byBooth.set(line.boothId, list);
  }
  const orders = [...byBooth].map(([boothId, group]) => {
    const subtotalCoins = group.reduce((s, l) => s + l.priceCoins * l.qty, 0);
    const deliveryFeeCoins = fulfillment === "delivery" ? deliveryFee(subtotalCoins) : 0;
    return { boothId, lines: group, subtotalCoins, deliveryFeeCoins, totalCoins: subtotalCoins + deliveryFeeCoins };
  });
  return {
    orders,
    totalCoins: orders.reduce((s, o) => s + o.totalCoins, 0),
    itemCount: lines.reduce((s, l) => s + l.qty, 0),
  };
}

export type CheckoutProblem =
  | { kind: "empty" }
  | { kind: "slot_closed"; slotName: string }
  | { kind: "booth_full"; boothId: string }
  | { kind: "no_delivery_point" }
  | { kind: "insufficient"; shortBy: number };

export function describeProblem(p: CheckoutProblem, boothName?: (id: string) => string): string {
  switch (p.kind) {
    case "empty":
      return "Keranjangmu masih kosong.";
    case "slot_closed":
      return `Pemesanan untuk ${p.slotName} sudah ditutup. Pilih istirahat berikutnya.`;
    case "booth_full":
      return `${boothName?.(p.boothId) ?? "Booth ini"} sudah penuh di slot ini. Pindahkan ke istirahat lain atau hapus menunya.`;
    case "no_delivery_point":
      return "Pilih titik antar dulu supaya driver tahu harus ke mana.";
    case "insufficient":
      return `Koinmu kurang ${p.shortBy} koin. Isi ulang dulu, lalu bayar lagi.`;
  }
}

/** Everything that blocks paying, checked in the order the buyer can fix them. */
export function checkoutProblems(input: {
  plan: CheckoutPlan;
  slot: BreakSlot;
  now: number;
  fulfillment: Fulfillment;
  deliveryPointId: string | null;
  balanceCoins: number;
  /** Active orders and capacity per booth for this slot. */
  load: (boothId: string) => { active: number; max: number };
}): CheckoutProblem[] {
  const { plan } = input;
  if (plan.orders.length === 0) return [{ kind: "empty" }];
  const problems: CheckoutProblem[] = [];
  if (!canOrderFor(input.slot, input.now)) problems.push({ kind: "slot_closed", slotName: input.slot.name });
  for (const o of plan.orders) {
    const { active, max } = input.load(o.boothId);
    if (slotLoad(active, max).level === "full") problems.push({ kind: "booth_full", boothId: o.boothId });
  }
  if (input.fulfillment === "delivery" && !input.deliveryPointId) problems.push({ kind: "no_delivery_point" });
  if (plan.totalCoins > input.balanceCoins) problems.push({ kind: "insufficient", shortBy: plan.totalCoins - input.balanceCoins });
  return problems;
}
