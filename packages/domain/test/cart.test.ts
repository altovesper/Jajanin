import { describe, expect, it } from "vitest";
import { type BreakSlot, type CartLine, checkoutProblems, deliveryFee, describeProblem, splitCart, toMinutes } from "../src";

const slot: BreakSlot = { id: "s1", name: "Istirahat 1", startsAt: "09:45", endsAt: "10:05", orderCutoffMinutes: 15 };
const lines: CartLine[] = [
  { menuItemId: "m1", boothId: "soto", name: "Soto Ayam", priceCoins: 12, qty: 1 },
  { menuItemId: "m2", boothId: "teh", name: "Es Teh", priceCoins: 3, qty: 2 },
  { menuItemId: "m3", boothId: "soto", name: "Kerupuk", priceCoins: 2, qty: 1 },
];

describe("cart split", () => {
  it("makes one order per booth", () => {
    const plan = splitCart(lines, "pickup");
    expect(plan.orders.map((o) => [o.boothId, o.subtotalCoins])).toEqual([["soto", 14], ["teh", 6]]);
    expect(plan.totalCoins).toBe(20);
    expect(plan.itemCount).toBe(4);
  });

  it("adds a delivery fee per order, at least 2 coins", () => {
    expect(deliveryFee(6)).toBe(2);
    expect(deliveryFee(34)).toBe(4);
    const plan = splitCart(lines, "delivery");
    expect(plan.orders.map((o) => o.deliveryFeeCoins)).toEqual([2, 2]);
    expect(plan.totalCoins).toBe(24);
  });

  it("lists what blocks paying", () => {
    const plan = splitCart(lines, "delivery");
    const problems = checkoutProblems({
      plan,
      slot,
      now: toMinutes("09:31"),
      fulfillment: "delivery",
      deliveryPointId: null,
      balanceCoins: 10,
      load: (id) => (id === "teh" ? { active: 20, max: 20 } : { active: 2, max: 20 }),
    });
    expect(problems.map((p) => p.kind)).toEqual(["slot_closed", "booth_full", "no_delivery_point", "insufficient"]);
    expect(describeProblem(problems[3]!)).toBe("Koinmu kurang 14 koin. Isi ulang dulu, lalu bayar lagi.");
  });

  it("passes a valid checkout", () => {
    const plan = splitCart(lines, "pickup");
    expect(
      checkoutProblems({ plan, slot, now: toMinutes("09:12"), fulfillment: "pickup", deliveryPointId: null, balanceCoins: 48, load: () => ({ active: 0, max: 20 }) }),
    ).toEqual([]);
  });
});
