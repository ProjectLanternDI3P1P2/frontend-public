import { describe, expect, it } from "vitest";
import {
  formatBossCount,
  formatDate,
  formatNumber,
  formatXpGain,
  formatXpProgress,
  RUN_OUTCOME_LABELS,
  xpPercent,
} from "../rankingDetailRules";
import { RunOutcome } from "../types";

describe("rankingDetailRules", () => {
  it("xpPercent rounds and clamps to 0..100", () => {
    expect(xpPercent(1200, 3000)).toBe(40);
    expect(xpPercent(1, 3)).toBe(33);
    expect(xpPercent(0, 3000)).toBe(0);
    expect(xpPercent(24_999, 25_000)).toBe(99);
    expect(xpPercent(3000, 3000)).toBe(100);
    expect(xpPercent(5000, 3000)).toBe(100);
    expect(xpPercent(-10, 3000)).toBeNull();
    expect(xpPercent(10, 0)).toBeNull();
    expect(xpPercent(Number.NaN, 100)).toBeNull();
  });

  it("distinguishes confirmed zero, no coverage and legacy responses", () => {
    expect(formatBossCount(0, true)).toBe("0");
    expect(formatBossCount(0, false)).toBe("Unavailable");
    expect(formatBossCount(0)).toBe("Unknown");
    expect(formatBossCount(3)).toBe("3");
  });

  it("formats XP and counts", () => {
    expect(formatXpProgress(1200, 3000)).toBe("1,200 / 3,000 XP");
    expect(formatXpGain(340)).toBe("+340 XP");
    expect(formatXpGain(0)).toBe("0 XP");
    expect(formatNumber(Number.NaN)).toBe("Unavailable");
    expect(formatNumber(null)).toBe("Unavailable");
    expect(formatXpGain(null)).toBe("XP unavailable");
  });

  it("formatDate reads a UTC day and 'Unknown' for missing or invalid dates", () => {
    expect(formatDate("2026-03-04T23:30:00Z")).toBe("4 Mar 2026");
    expect(formatDate("not a date")).toBe("Unknown");
    expect(formatDate(null)).toBe("Unknown");
    expect(formatDate("")).toBe("Unknown");
  });

  it("labels every run outcome in text", () => {
    expect(Object.values(RunOutcome).map((o) => RUN_OUTCOME_LABELS[o])).toEqual(
      ["Victory", "Defeat", "Abandoned"],
    );
  });
});
