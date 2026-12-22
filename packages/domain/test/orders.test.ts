import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  type Fulfillment,
  LedgerError,
  type LedgerEntryInput,
  ORDER_RULES,
  ORDER_STATUS_LABEL,
  type OrderAction,
  type OrderStatus,
  TERMINAL,
  TransitionError,
  assertBalanced,
  availableActions,
  balanceOf,
  balances,
  boardColumn,
  canApply,
  codesMatch,
  deliveryFee,
  handoverCode,
  holdPosting,
  ledgerEffect,
  nextStatus,
  orderActions,
  orderStatuses,
  pickupCode,
  refundPosting,
  reversalPosting,
  settlePosting,
  timelineFor,
  topupPosting,
} from "../src";

const W = { cash: "cash", escrow: "escrow", buyer: "buyer", booth: "booth", driver: "driver" };

/** Runs an order from payment through `actions`, posting to the ledger like the database does. */
function simulate(fulfillment: Fulfillment, subtotal: number, actions: OrderAction[]) {
  const fee = fulfillment === "delivery" ? deliveryFee(subtotal) : 0;
  const total = subtotal + fee;
  const entries: LedgerEntryInput[] = [];
  const post = (p: { entries: LedgerEntryInput[] }) => entries.push(...p.entries);

  post(topupPosting({ cashWalletId: W.cash, userWalletId: W.buyer, amountCoins: 100 }));
  post(holdPosting({ buyerWalletId: W.buyer, escrowWalletId: W.escrow, totalCoins: total }));
  let status: OrderStatus = "paid";
  const sums: number[] = [];
  for (const action of actions) {
    if (!canApply({ status, fulfillment }, action)) continue;
    status = nextStatus({ status, fulfillment }, action);
    const effect = ledgerEffect(status);
    if (effect === "settle") {
      post(
        settlePosting({
          escrowWalletId: W.escrow,
          boothWalletId: W.booth,
          subtotalCoins: subtotal,
          driverWalletId: fulfillment === "delivery" ? W.driver : null,
          deliveryFeeCoins: fee,
        }),
      );
    }
    if (effect === "refund") post(refundPosting({ buyerWalletId: W.buyer, escrowWalletId: W.escrow, totalCoins: total }));
    sums.push([...balances(entries).values()].reduce((a, b) => a + b, 0));
    expect(balanceOf(entries, W.escrow)).toBeGreaterThanOrEqual(0);
  }
  return { status, entries, total, fee, sums };
}

describe("order state machine", () => {
  it("has a label for every status and every action rule points at real statuses", () => {
    for (const s of orderStatuses) expect(ORDER_STATUS_LABEL[s]).toBeTruthy();
    for (const a of orderActions) {
      expect(orderStatuses).toContain(ORDER_RULES[a].from);
      expect(orderStatuses).toContain(ORDER_RULES[a].to);
    }
  });

  it("walks the pickup path to completion", () => {
    const r = simulate("pickup", 14, ["accept", "start", "mark_ready", "hand_to_buyer"]);
    expect(r.status).toBe("completed");
    expect(balanceOf(r.entries, W.booth)).toBe(14);
    expect(balanceOf(r.entries, W.buyer)).toBe(86);
    expect(balanceOf(r.entries, W.escrow)).toBe(0);
  });

  it("walks the delivery path and pays the driver the fee", () => {
    const r = simulate("delivery", 34, ["accept", "start", "mark_ready", "release_to_drivers", "driver_pickup", "driver_arrive", "driver_handover"]);
    expect(r.status).toBe("completed");
    expect(r.fee).toBe(4);
    expect(balanceOf(r.entries, W.driver)).toBe(4);
    expect(balanceOf(r.entries, W.booth)).toBe(34);
    expect(balanceOf(r.entries, W.buyer)).toBe(100 - 38);
  });

  it("refuses actions from the wrong status or for the wrong fulfillment", () => {
    expect(() => nextStatus({ status: "paid", fulfillment: "pickup" }, "mark_ready")).toThrow('tidak bisa "Tandai siap"');
    expect(() => nextStatus({ status: "ready", fulfillment: "pickup" }, "release_to_drivers")).toThrow(TransitionError);
    expect(() => nextStatus({ status: "completed", fulfillment: "pickup" }, "cancel")).toThrow(TransitionError);
  });

  it("only lets the buyer cancel before the booth accepts", () => {
    expect(availableActions({ status: "paid", fulfillment: "pickup" }, "buyer")).toEqual(["cancel"]);
    expect(availableActions({ status: "accepted", fulfillment: "pickup" }, "buyer")).toEqual([]);
  });

  it("puts statuses in the right board column and timeline", () => {
    expect(boardColumn("paid")).toBe("new");
    expect(boardColumn("preparing")).toBe("preparing");
    expect(boardColumn("awaiting_driver")).toBe("ready");
    expect(boardColumn("picked_up")).toBeNull();
    expect(timelineFor("pickup").at(-1)).toBe("completed");
    expect(timelineFor("delivery")).toContain("arrived");
  });

  it("property: coins always come back whole on cancel, reject or expiry, and the ledger always balances", () => {
    fc.assert(
      fc.property(
        fc.constantFrom<Fulfillment>("pickup", "delivery"),
        fc.integer({ min: 1, max: 60 }),
        fc.array(fc.constantFrom(...orderActions), { maxLength: 14 }),
        (fulfillment, subtotal, actions) => {
          const r = simulate(fulfillment, subtotal, actions);
          for (const s of r.sums) expect(s).toBe(0);
          const buyer = balanceOf(r.entries, W.buyer);
          if (r.status === "rejected" || r.status === "cancelled" || r.status === "expired") {
            expect(buyer).toBe(100);
            expect(balanceOf(r.entries, W.booth)).toBe(0);
            expect(balanceOf(r.entries, W.escrow)).toBe(0);
          } else if (r.status === "completed") {
            expect(buyer).toBe(100 - r.total);
            expect(balanceOf(r.entries, W.booth) + balanceOf(r.entries, W.driver)).toBe(r.total);
            expect(balanceOf(r.entries, W.escrow)).toBe(0);
          } else {
            expect(TERMINAL.has(r.status)).toBe(false);
            expect(balanceOf(r.entries, W.escrow)).toBe(r.total);
          }
        },
      ),
      { numRuns: 500 },
    );
  });
});

describe("ledger postings", () => {
  it("rejects unbalanced, fractional or empty postings", () => {
    expect(() => assertBalanced({ kind: "topup", entries: [{ walletId: "a", amountCoins: 5 }, { walletId: "b", amountCoins: -4 }] })).toThrow(
      "tidak seimbang",
    );
    expect(() => assertBalanced({ kind: "topup", entries: [{ walletId: "a", amountCoins: 1.5 }, { walletId: "b", amountCoins: -1.5 }] })).toThrow(
      LedgerError,
    );
    expect(() => topupPosting({ cashWalletId: "c", userWalletId: "u", amountCoins: 0 })).toThrow(LedgerError);
  });

  it("reverses a posting exactly", () => {
    const p = topupPosting({ cashWalletId: "c", userWalletId: "u", amountCoins: 20 });
    const entries = [...p.entries, ...reversalPosting(p).entries];
    expect(balanceOf(entries, "u")).toBe(0);
    expect(balanceOf(entries, "c")).toBe(0);
  });

  it("will not pay a delivery fee without a driver", () => {
    expect(() =>
      settlePosting({ escrowWalletId: "e", boothWalletId: "b", subtotalCoins: 10, driverWalletId: null, deliveryFeeCoins: 2 }),
    ).toThrow(LedgerError);
  });
});

describe("codes", () => {
  it("makes stable, readable codes", () => {
    expect(pickupCode("order-1")).toBe(pickupCode("order-1"));
    expect(pickupCode("order-1")).toMatch(/^[A-HJKMNP-Z2-9]{4}$/);
    expect(handoverCode("order-1")).toMatch(/^\d{4}$/);
    expect(codesMatch("K7QA", " k7qa ")).toBe(true);
    const codes = new Set(Array.from({ length: 300 }, (_, i) => pickupCode(`o-${i}`)));
    for (const c of codes) expect(c).toMatch(/^[A-HJKMNP-Z2-9]{4}$/);
    expect(codes.size).toBeGreaterThan(290);
  });
});
