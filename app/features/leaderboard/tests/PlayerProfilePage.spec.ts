import { mount } from "@vue/test-utils";
import { expect, it, vi } from "vitest";
import { createGatewayClient } from "~/shared/utils/gateway";
import PlayerProfileView from "../components/PlayerProfileView.vue";
import { createLeaderboardApi } from "../api/leaderboardApi";
import {
  parseProfileQuery,
  profileQueryParams,
  publicProfile,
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
  expect(page.get("h2").text()).toBe("Heroes (All time)");
  expect(page.get(".class-name").text()).toBe("Warrior, Level 12 (24,000 XP)");
  expect(page.text()).toContain("Highest level");
  expect(page.text()).toContain("Floor 4");
  expect(page.text()).toContain("Abandoned");
  expect(page.text()).toContain("+340 XP");
  await page.get("nav button:last-child").trigger("click");
  expect(page.emitted("change")?.[0]).toEqual([
    { heroId: "", party: "", outcome: "", page: 2 },
  ]);
  await page.setProps({ query: parseProfileQuery({ page: "2" }) });
  await page.get("#history-hero").setValue("hero-1");
  expect(page.emitted("change")?.[1]).toEqual([
    { heroId: "hero-1", party: "", outcome: "", page: 1 },
  ]);
  await page.setProps({
    query: parseProfileQuery({ heroId: "hero-1", page: "2" }),
  });
  await page.get("#history-outcome").setValue(RunOutcome.VICTORY);
  expect(page.emitted("change")?.[2]).toEqual([
    { heroId: "hero-1", party: "", outcome: "victory", page: 1 },
  ]);
  await page.setProps({ profile: { ...profile, runs: [], totalCount: 0 } });
  expect(page.text()).toContain("No runs match");
  page.unmount();
});

it("filters by initial party, resets paging and keeps other filters", async () => {
  const page = mount(PlayerProfileView, {
    props: {
      profile,
      query: parseProfileQuery({ heroId: "hero-1", outcome: "defeat", page: "2" }),
      loading: false,
    },
  });
  await page.get("#history-party").setValue("group");
  expect(page.emitted("change")?.[0]).toEqual([
    { heroId: "hero-1", outcome: "defeat", party: "group", page: 1 },
  ]);
  await page.setProps({ query: parseProfileQuery({ party: "solo" }) });
  await page.get("nav button:last-child").trigger("click");
  expect(page.emitted("change")?.[1]).toEqual([
    { heroId: "", outcome: "", party: "solo", page: 2 },
  ]);
  await page.setProps({ profile: { ...profile, runs: [], totalCount: 0 } });
  expect(page.text()).toContain("No runs match");
  page.unmount();
});

it("retains party size without exposing private teammates, IDs or unreported boss totals", () => {
  const teammates = [
    { heroName: "Rune", publicHandle: "bea-12345678", playerId: "private" },
    { heroName: "Oak", publicHandle: "dan-12345678" },
    { heroName: "private hero", publicHandle: "" },
    { heroName: "private UUID", publicHandle: "00000000-0000-0000-0000-000000000001" },
  ];
  const filtered = publicProfile({
    ...profile,
    bossesCovered: false,
    runs: [
      { ...profile.runs[0]!, partySize: 4, teammates },
      { ...profile.runs[1]!, partySize: 1 },
      profile.runs[2]!,
    ],
  });
  expect(JSON.stringify(filtered)).not.toContain("private");
  const page = mount(PlayerProfileView, {
    global: {
      stubs: { NuxtLink: { props: ["to"], template: '<a :href="to"><slot /></a>' } },
    },
    props: { profile: filtered, query: parseProfileQuery({}), loading: false },
  });
  const parties = page.findAll(".run-party");
  expect(parties[0]!.text()).toBe("Group of 4 (Rune, Oak)");
  expect(page.get('.runs a[href="/profiles/bea-12345678"]').text()).toBe("Rune");
  expect(parties[1]!.text()).toBe("Solo");
  expect(parties[2]!.text()).toBe("Party unknown");
  expect(page.findAll(".heroes dt").map(item => item.text())).toEqual([
    "Runs",
    "Win rate",
    "Dungeons completed",
  ]);
  expect(page.findAll(".heroes dd")).toHaveLength(3);
  page.unmount();
});

it("keeps measured zeroes and hides hero rows without a measurement", async () => {
  const hero = { ...profile.heroes[0]!, runs: 0, victories: 0, bossesDefeated: 0 };
  const page = mount(PlayerProfileView, {
    props: { profile: { ...profile, heroes: [hero] }, query: parseProfileQuery({}), loading: false },
  });
  const labels = () => page.findAll(".heroes dt").map(item => item.text());
  expect(labels()).toEqual(["Runs", "Dungeons completed"]);
  expect(page.findAll(".heroes dd").map(item => item.text())).toEqual(["0", "0"]);

  await page.setProps({
    profile: { ...profile, heroes: [{ ...hero, runs: 1 }], bossesCovered: true },
  });
  expect(labels()).toEqual(["Runs", "Win rate", "Dungeons completed", "Bosses defeated"]);
  expect(page.findAll(".heroes dd").map(item => item.text())).toEqual(["1", "0.0%", "0", "0"]);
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

it("distinguishes an unknown party or NG+ tier from an explicit zero", async () => {
  const page = mount(PlayerProfileView, {
    props: {
      profile: {
        ...profile,
        newGamePlusLevel: null,
        runs: [{ ...profile.runs[0]!, partySize: null }],
      },
      query: parseProfileQuery({}),
      loading: false,
    },
  });
  expect(page.get(".overview .ui-stat__value").text()).toBe("Unavailable");
  expect(page.text()).toContain("Party unknown");
  await page.setProps({ profile: { ...profile, newGamePlusLevel: 0 } });
  expect(page.get(".overview .ui-stat__value").text()).toBe("0");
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
    .mockResolvedValueOnce(Response.json(profile));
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
    party: "group",
    page: "2",
  });
  expect(await api.getPlayerProfile("ari-12345678", query)).toEqual(profile);
  expect(fetchImpl.mock.calls[0]?.[0]).toBe(
    "https://test.invalid/api/leaderboard/v1/public/players/ari-12345678?page=2&includeVisuals=true&heroId=hero-1&outcome=victory&party=group",
  );
  expect(fetchImpl.mock.calls[0]?.[1]?.headers).not.toHaveProperty(
    "Authorization",
  );
  expect(await api.getOwnProfile(query)).toEqual(profile);
  expect(fetchImpl.mock.calls[1]?.[0]).toBe(
    "https://test.invalid/api/leaderboard/v1/players/me/profile?page=2&includeVisuals=true&heroId=hero-1&outcome=victory&party=group",
  );
  expect(fetchImpl.mock.calls[1]?.[1]?.method).toBe("GET");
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
  expect(profileQueryParams(parseProfileQuery({ party: "solo" }))).toEqual({ party: "solo" });
  expect(profileQueryParams(parseProfileQuery({ party: "group" }))).toEqual({ party: "group" });
  expect(profileQueryParams(parseProfileQuery({ party: "all" }))).toEqual({});
  expect(
    rankingProfilePath({ profileRef: "Alix-12345678", playerId: "me" }),
  ).toBe("/profiles/alix-12345678");
  expect(rankingProfilePath({ playerId: "me" })).toBeNull();
  expect(rankingProfilePath({ profileRef: null })).toBeNull();
  const id = "00000000-0000-0000-0000-000000000001";
  expect(validProfileRef(id)).toBe(false);
  expect(rankingProfilePath({ playerId: id })).toBeNull();
  expect(rankingProfilePath({ playerId: "private", profileRef: null })).toBeNull();
  expect(rankingProfilePath({ profileRef: id })).toBeNull();
  for (const ref of ["ME", "..", "a/b", "a".repeat(33), ""])
    expect(validProfileRef(ref)).toBe(false);
});
