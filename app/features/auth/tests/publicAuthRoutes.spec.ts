import { describe, expect, it } from "vitest";
import { publicAuthRedirect } from "../publicAuthRoutes";

describe("public account route guard", () => {
  const statistics = {
    path: "/account/statistics",
    fullPath: "/account/statistics?hero=one#measurement-score",
    query: { hero: "one" },
  };

  it("keeps the full destination for anonymous visitors", () => {
    expect(publicAuthRedirect(statistics, false)).toEqual({
      path: "/auth",
      query: { redirect: statistics.fullPath },
    });
    expect(publicAuthRedirect(statistics, true)).toBeUndefined();
  });

  it("keeps the leaderboard and public profiles open to guests", () => {
    for (const path of ["/leaderboard", "/profiles/sahra-12345678"]) {
      expect(
        publicAuthRedirect({ path, fullPath: path, query: {} }, false),
      ).toBeUndefined();
    }
  });

  it("returns authenticated visitors from the sign-in page to their destination", () => {
    const route = {
      path: "/auth",
      fullPath: "/auth",
      query: { redirect: statistics.fullPath },
    };
    expect(publicAuthRedirect(route, false)).toBeUndefined();
    expect(publicAuthRedirect(route, true)).toBe(statistics.fullPath);
  });

  it.each([
    "https://other.invalid",
    "//other.invalid",
    "/\\other.invalid",
    "/account/..//other.invalid",
    "/auth/?redirect=/account",
  ])("returns home when the sign-in destination is %s", (redirect) => {
    expect(
      publicAuthRedirect(
        { path: "/auth", fullPath: "/auth", query: { redirect } },
        true,
      ),
    ).toBe("/");
  });
});
