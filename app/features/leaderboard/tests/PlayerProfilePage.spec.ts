import { mount } from "@vue/test-utils";
import { expect, it, vi } from "vitest";
import { createGatewayClient } from "~/shared/utils/gateway";
import PlayerProfileView from "../components/PlayerProfileView.vue";
import { createLeaderboardApi } from "../api/leaderboardApi";
import {
  parseProfileQuery,
  profileQueryParams,
  rankingProfilePath,
  validProfileRef,
} from "../profileRules";
import { RunOutcome, type PlayerProfile } from "../types";
import { heroDetail } from "./fixtures/rankingDetailFixtures";

const profile: PlayerProfile = {
  displayName: "Ari",
  publicHandle: "ari-12345678",
  newGamePlusLevel: 1,
  completedSessionCount: 18,
  isDemo: false,
  heroes: [
    {
      heroId: "hero-1",
      name: "Brakka",
      className: "Warrior",
      level: 12,
      totalXp: 24000,
      rank: 7,
      runs: 23,
      victories: 12,
      bossesDefeated: 14,
    },
  ],
  runs: heroDetail().lastRuns,
  page: 1,
  pageSize: 20,
  totalCount: 23,
};

it("shows heroes and full history without a session and resets pagination when filtering", async () => {
  const page = mount(PlayerProfileView, {
    props: { profile, query: parseProfileQuery({}), loading: false },
  });
  expect(page.get("h1").text()).toBe("Ari");
  expect(page.text()).toContain("24,000 XP");
  expect(page.text()).toContain("Highest level");
  expect(page.text()).toContain("Floor 4");
  expect(page.text()).toContain("Abandoned");
  expect(page.text()).toContain("+340 XP");
  await page.get("nav button:last-child").trigger("click");
  expect(page.emitted("change")?.[0]).toEqual([
    { heroId: "", outcome: "", page: 2 },
  ]);
  await page.setProps({ query: parseProfileQuery({ page: "2" }) });
  await page.get("#history-hero").setValue("hero-1");
  expect(page.emitted("change")?.[1]).toEqual([
    { heroId: "hero-1", outcome: "", page: 1 },
  ]);
  await page.setProps({
    query: parseProfileQuery({ heroId: "hero-1", page: "2" }),
  });
  await page.get("#history-outcome").setValue(RunOutcome.VICTORY);
  expect(page.emitted("change")?.[2]).toEqual([
    { heroId: "hero-1", outcome: "victory", page: 1 },
  ]);
  await page.setProps({ profile: { ...profile, runs: [], totalCount: 0 } });
  expect(page.text()).toContain("No runs match");
  page.unmount();
});

it("opens a first profile with no heroes or history", () => {
  const page = mount(PlayerProfileView, {
    props: {
      profile: {
        ...profile,
        newGamePlusLevel: 0,
        completedSessionCount: 0,
        heroes: [],
        runs: [],
        totalCount: 0,
      },
      query: parseProfileQuery({}),
      loading: false,
    },
  });
  expect(page.get("h1").text()).toBe("Ari");
  expect(page.text()).toContain("No active heroes.");
  expect(page.text()).toContain("No runs recorded yet.");
  page.unmount();
});

it("keeps the session and extra response fields out of public requests and HTML", async () => {
  const fetchImpl = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(
      Response.json({
        ...profile,
        email: "private",
        heroes: [{ ...profile.heroes[0], playerId: "private" }],
        runs: profile.runs.map((run) => ({ ...run, sessionId: "private" })),
      }),
    )
    .mockResolvedValueOnce(
      Response.json({ publicHandle: profile.publicHandle }),
    );
  const api = createLeaderboardApi(
    createGatewayClient({
      baseUrl: "https://test.invalid",
      apiVersion: "v1",
      getToken: () => "signed-in",
      fetchImpl,
    }),
  );
  const query = parseProfileQuery({
    heroId: "hero-1",
    outcome: "victory",
    page: "2",
  });
  expect(await api.getPlayerProfile("ari-12345678", query)).toEqual(profile);
  expect(fetchImpl.mock.calls[0]?.[0]).toBe(
    "https://test.invalid/api/leaderboard/v1/public/players/ari-12345678?page=2&heroId=hero-1&outcome=victory",
  );
  expect(fetchImpl.mock.calls[0]?.[1]?.headers).not.toHaveProperty(
    "Authorization",
  );
  expect(await api.getOwnProfileRef()).toBe("ari-12345678");
  expect(fetchImpl.mock.calls[1]?.[0]).toBe(
    "https://test.invalid/api/player/v1/me/profile",
  );
  expect(fetchImpl.mock.calls[1]?.[1]?.method).toBe("POST");
  expect(fetchImpl.mock.calls[1]?.[1]?.body).toBeUndefined();
  expect(fetchImpl.mock.calls[1]?.[1]?.headers).toHaveProperty(
    "Authorization",
    "Bearer signed-in",
  );
});

it("keeps only supported history filters and stable profile links", () => {
  expect(
    profileQueryParams(
      parseProfileQuery({ heroId: "hero-1", outcome: "defeat", page: "3" }),
    ),
  ).toEqual({ heroId: "hero-1", outcome: "defeat", page: "3" });
  expect(
    profileQueryParams(
      parseProfileQuery({ page: "-1", outcome: "bad", heroId: ["other"] }),
    ),
  ).toEqual({});
  expect(
    rankingProfilePath({ profileRef: "Alix-12345678", playerId: "me" }),
  ).toBe("/profiles/alix-12345678");
  expect(rankingProfilePath({ playerId: "me" })).toBe(
    "/leaderboard/players/me",
  );
  expect(rankingProfilePath({ profileRef: null })).toBeNull();
  expect(validProfileRef("00000000-0000-0000-0000-000000000001")).toBe(true);
  for (const ref of ["ME", "..", "a/b", "a".repeat(33), ""])
    expect(validProfileRef(ref)).toBe(false);
});
