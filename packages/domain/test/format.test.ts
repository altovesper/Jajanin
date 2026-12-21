import { describe, expect, it } from "vitest";
import { addDays, formatCoins, formatCoinsSigned, formatDate, formatMinutesLeft, formatNumber, formatPercent, formatRupiah, formatTime } from "../src";

describe("Indonesian formats", () => {
  it("writes coins as a word, never as K", () => {
    expect(formatCoins(12)).toBe("12 koin");
    expect(formatCoins(1204)).toBe("1.204 koin");
    expect(formatCoinsSigned(-7)).toBe("-7 koin");
    expect(formatCoinsSigned(3)).toBe("+3 koin");
  });

  it("formats money, numbers, percent, dates and times", () => {
    expect(formatRupiah(12_500)).toBe("Rp12.500");
    expect(formatNumber(1204)).toBe("1.204");
    expect(formatPercent(0.125)).toBe("12,5%");
    expect(formatDate("2026-12-21", { weekday: true })).toBe("Sen, 21 Des 2026");
    expect(formatTime("09:30")).toBe("09.30");
    expect(formatTime(7 * 60 + 5)).toBe("07.05");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("says how long is left in words", () => {
    expect(formatMinutesLeft(18)).toBe("18 menit lagi");
    expect(formatMinutesLeft(65)).toBe("1 jam 5 menit lagi");
    expect(formatMinutesLeft(120)).toBe("2 jam lagi");
    expect(formatMinutesLeft(0)).toBe("sudah lewat");
  });
});
