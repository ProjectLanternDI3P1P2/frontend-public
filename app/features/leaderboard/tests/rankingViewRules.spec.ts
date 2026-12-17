import { describe, expect, it } from "vitest";
import { formatLag, pageCount, podiumEntries } from "../rankingViewRules";
import { entry } from "./fixtures/leaderboardFixtures";

describe("pageCount", () => {
  it("counts partial pages and keeps the first page for empty results", () => {
    expect(pageCount(0, 50)).toBe(1);
    expect(pageCount(100, 50)).toBe(2);
    expect(pageCount(101, 50)).toBe(3);
  });

  it("falls back to one page for invalid counts and page sizes", () => {
    for (const invalid of [-1, 0, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(pageCount(100, invalid)).toBe(1);
      expect(pageCount(invalid, 50)).toBe(1);
    }
  });
});

describe("formatLag", () => {
  it("omits zero minutes on the hour and shows the remainder otherwise", () => {
    expect(formatLag(59)).toBe("59 seconds");
    expect(formatLag(60)).toBe("1 min");
    expect(formatLag(3600)).toBe("1 h");
    expect(formatLag(7500)).toBe("2 h 5 min");
  });
});

describe("podiumEntries", () => {
  const top = [entry(1), entry(2), entry(3), entry(4)];

  it("takes the first three of the first page, ties included", () => {
    expect(podiumEntries(top, 1).map(({ rank }) => rank)).toEqual([1, 2, 3]);
    expect(podiumEntries([entry(1), entry(1), entry(3)], 1)).toHaveLength(3);
  });

  it("leaves everyone in the table when the first three are not all there", () => {
    expect(podiumEntries(top.slice(0, 2), 1)).toEqual([]);
    expect(podiumEntries(top, 2)).toEqual([]);
    expect(podiumEntries([entry(51), entry(52), entry(53)], 1)).toEqual([]);
  });
});
