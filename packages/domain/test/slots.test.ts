import { describe, expect, it } from "vitest";
import { type BreakSlot, canOrderFor, nextOpenSlot, slotLoad, slotState, toMinutes } from "../src";

const first: BreakSlot = { id: "s1", name: "Istirahat 1", startsAt: "09:45", endsAt: "10:05", orderCutoffMinutes: 15 };
const second: BreakSlot = { id: "s2", name: "Istirahat 2", startsAt: "12:00", endsAt: "12:30", orderCutoffMinutes: 20 };

describe("break slots", () => {
  it("closes ordering before the bell", () => {
    const s = slotState(first, toMinutes("09:12"));
    expect(s.phase).toBe("open");
    expect(s.headline).toBe("Pesan sebelum 09.30");
    expect(s.detail).toBe("18 menit lagi");
    expect(slotState(first, toMinutes("09:25")).phase).toBe("closing_soon");
    expect(slotState(first, toMinutes("09:30")).phase).toBe("closed");
    expect(slotState(first, toMinutes("09:50")).phase).toBe("serving");
    expect(slotState(first, toMinutes("10:05")).phase).toBe("over");
  });

  it("moves buyers to the next slot after cutoff", () => {
    expect(nextOpenSlot([second, first], toMinutes("09:00"))?.id).toBe("s1");
    expect(nextOpenSlot([first, second], toMinutes("09:31"))?.id).toBe("s2");
    expect(nextOpenSlot([first, second], toMinutes("11:40"))).toBeNull();
    expect(canOrderFor(second, toMinutes("11:39"))).toBe(true);
  });

  it("labels kitchen load", () => {
    expect(slotLoad(3, 20)).toMatchObject({ left: 17, level: "free", label: "17 tersisa" });
    expect(slotLoad(17, 20)).toMatchObject({ level: "busy", label: "Hampir penuh · 3 tersisa" });
    expect(slotLoad(20, 20)).toMatchObject({ left: 0, level: "full", label: "Penuh" });
    expect(slotLoad(25, 20).left).toBe(0);
  });
});
