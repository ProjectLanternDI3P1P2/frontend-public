import { describe, expect, it } from "vitest";
import { familiesOf, formatMeasurement, readExplorer } from "../explorerRules";
import type { ExplorerItem, StatisticUnit } from "../types";

describe("statistic formats", () => {
  const localDate = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });
  const localTime = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });
  const cases: [StatisticUnit, string, string | null][] = [
    ["number", "0", "0"],
    ["number", "159872148712312312398", "159,872,148,712,312,312,398"],
    ["number", "-31.0000000190", "−31"],
    ["gold", "9007199254740993.99", "9,007,199,254,740,994 gold"],
    ["gold", "0.00", "0 gold"],
    ["ratio", "0.125", "12.5%"],
    ["ratio", "1", "100%"],
    ["ratio", "0.71428571428571428571", "71.4%"],
    ["ratio", "0.00000000001", "0%"],
    ["ratio", "-1.07500", "−107.5%"],
    ["seconds", "0", "0s"],
    ["seconds", "59.7", "59.7s"],
    ["seconds", "3721.250", "1h 2m 1.3s"],
    ["date", "2026-03-26", localDate.format(Date.parse("2026-03-26"))],
    ["date", "2026-03-26 14:31:25.123456+00", localTime.format(Date.parse("2026-03-26T14:31:25Z"))],
    ["date", "2026-03-26T14:31:25+02:00", localTime.format(Date.parse("2026-03-26T12:31:25Z"))],
    ["date", "2026-03-26T14:31:25", localTime.format(Date.parse("2026-03-26T14:31:25Z"))],
    ["text", "Fire storm", "Fire storm"],
    ["date", "0", null],
    ["text", " ", null],
    ["seconds", "", null],
    ["ratio", "NaN", null],
    ["gold", "123 coins", null],
  ];
  it.each(cases)("formats %s value %s with display precision", (unit, input, expected) => {
    expect(formatMeasurement(input, unit)).toBe(expected);
  });
});

describe("catalogue integrity", () => {
  const item: ExplorerItem = {
    label: "Total XP",
    key: "total-xp",
    scope: "hero",
    category: 1,
    family: "Ranking",
    unit: "number",
    values: [{ label: null, value: "500" }],
    status: "available",
  };
  const read = (items: ExplorerItem[]) =>
    readExplorer({ heroId: "one", asOf: null, category: 1, items }, "one", 1);

  it("keeps catalogue order and uses keys without retaining values in navigation", () => {
    const level: ExplorerItem = { ...item, key: "level", label: "Level" };
    const response = read([
      {
        ...item, key: "latest_achievement", category: 17, family: "Achievements",
        status: "notRequested", values: [],
      },
      item,
      level,
    ]);
    expect(response.selected).toEqual([item, level]);
    expect(response.catalogue.map((row) => row.key)).toEqual(["latest_achievement", "total-xp", "level"]);
    expect(familiesOf(response.catalogue).map((family) => family.category)).toEqual([17, 1]);
    expect(response.catalogue[0]).not.toHaveProperty("values");
  });

  it("rejects foreign values, duplicate keys, invalid scopes and unrequested data", () => {
    expect(() => read([item, item])).toThrow();
    for (const patch of [
      { scope: "private" },
      { unit: "private" },
      { key: "" },
      { label: "" },
      { category: 2 },
      { category: 2, status: "notRequested" },
      { category: 18, status: "notRequested", values: [] },
      { values: [{ label: null, value: 0 }] },
      { status: "notRequested", values: [] },
    ]) {
      expect(() => read([{ ...item, ...patch } as ExplorerItem])).toThrow();
    }
  });
});
