import { describe, expect, it } from "vitest";
import { STATISTICS_CATALOGUE } from "../statisticsCatalogue";
import {
  formatConsolidationAge,
  formatCount,
  formatProgressAge,
  groupHeroStatistics,
  parseConsolidationDate,
} from "../statisticsRules";
import { StatisticCategory } from "../types";

const NOW = new Date("2026-10-21T12:00:00Z");

describe("statistics catalogue", () => {
  it("holds about fifteen unique keys spread over the four categories", () => {
    const keys = STATISTICS_CATALOGUE.map((definition) => definition.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys.length).toBeGreaterThanOrEqual(12);
    expect(new Set(STATISTICS_CATALOGUE.map((d) => d.category))).toEqual(
      new Set(Object.values(StatisticCategory)),
    );
  });
});

describe("groupHeroStatistics", () => {
  it("groups reported catalogue statistics by category, in catalogue order", () => {
    const groups = groupHeroStatistics({
      statistics: [
        { key: "combats_won", value: 4 },
        { key: "games_played", value: 12 },
      ],
    });

    expect(groups.map((group) => group.label)).toEqual(["Games", "Combat"]);
    expect(groups.flatMap((group) => group.statistics)).toHaveLength(2);
    const values = Object.fromEntries(
      groups.flatMap((group) => group.statistics).map((s) => [s.key, s.value]),
    );
    expect(values.games_played).toBe(12);
    expect(values.combats_won).toBe(4);
    expect(values.chests_opened).toBeUndefined();
  });

  it("leaves unavailable statistics absent when the response is empty", () => {
    for (const response of [null, undefined, { statistics: [] }]) {
      const all = groupHeroStatistics(response).flatMap(
        (group) => group.statistics,
      );
      expect(all).toHaveLength(0);
    }
  });

  it("ignores unknown keys and invalid values", () => {
    const all = groupHeroStatistics({
      statistics: [
        { key: "unknown", value: 9 },
        { key: "games_played", value: Number.NaN },
        { key: "rooms_explored", value: -3 },
      ],
    }).flatMap((group) => group.statistics);

    expect(all.some((statistic) => statistic.key === "unknown")).toBe(false);
    expect(all).toHaveLength(0);
  });
});

describe("formatConsolidationAge", () => {
  it.each([
    [null, "Not consolidated yet"],
    ["not a date", "Not consolidated yet"],
    ["2026-10-21T11:59:30Z", "Updated just now"],
    ["2026-10-21T12:00:30Z", "Updated just now"],
    ["2026-10-21T11:57:00Z", "Updated 3 min ago"],
    ["2026-10-21T09:30:00Z", "Updated 2 h ago"],
    ["2026-10-20T11:00:00Z", "Updated 1 day ago"],
    ["2026-10-18T11:00:00Z", "Updated 3 days ago"],
  ])("%s → %s", (consolidatedAt, label) => {
    expect(formatConsolidationAge(consolidatedAt, NOW)).toBe(label);
  });
});

describe("formatProgressAge", () => {
  it.each([
    [0, "Updated just now"],
    [9, "Updated just now"],
    [10, "Updated 10 min ago"],
    [59, "Updated 50 min ago"],
    [60, "Updated 1 h ago"],
    [299, "Updated 4 h ago"],
    [1_439, "Updated 23 h ago"],
    [1_440, "Updated 1 day ago"],
    [2_999, "Updated 2 days ago"],
  ])("formats %i minutes as %s", (minutes, label) => {
    expect(formatProgressAge(new Date(NOW.getTime() - minutes * 60_000), NOW)).toBe(label);
  });
});

describe("parseConsolidationDate", () => {
  it("returns a date only for a valid ISO value", () => {
    expect(parseConsolidationDate("2026-10-21T11:57:00Z")?.toISOString()).toBe(
      "2026-10-21T11:57:00.000Z",
    );
    expect(parseConsolidationDate("not a date")).toBeNull();
    expect(parseConsolidationDate("")).toBeNull();
    expect(parseConsolidationDate(null)).toBeNull();
  });
});

describe("formatCount", () => {
  it("groups thousands", () => {
    expect(formatCount(12450)).toBe("12,450");
    expect(formatCount(0)).toBe("0");
  });
});
