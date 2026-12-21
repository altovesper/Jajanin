import { describe, expect, it } from "vitest";
import { TOPUP_STATUS_LABEL, TopupError, assertTopupAmount, nextTopupStatus, topupReference } from "../src";

describe("top-up", () => {
  it("only reviews what the buyer marked as paid", () => {
    expect(nextTopupStatus("awaiting_payment", "mark_paid")).toBe("pending_review");
    expect(nextTopupStatus("pending_review", "approve")).toBe("approved");
    expect(() => nextTopupStatus("awaiting_payment", "approve")).toThrow(TopupError);
    expect(TOPUP_STATUS_LABEL.pending_review).toBe("Menunggu validasi");
  });

  it("caps daily top-ups", () => {
    expect(() => assertTopupAmount(50, 100)).not.toThrow();
    expect(() => assertTopupAmount(150, 100)).toThrow("Sisa hari ini 100 koin");
  });

  it("makes distinct readable references", () => {
    const refs = new Set(Array.from({ length: 500 }, (_, i) => topupReference(i)));
    expect(refs.size).toBe(500);
    expect(topupReference(1)).toMatch(/^JJN-[A-HJKMNP-Z2-9]{4}$/);
  });
});
