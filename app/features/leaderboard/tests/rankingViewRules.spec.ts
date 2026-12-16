import { describe, expect, it } from "vitest";
import { formatLag, pageCount } from "../rankingViewRules";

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
