import { describe, expect, it, vi } from "vitest";
import { createGatewayClient } from "~/shared/utils/gateway";
import {
  createLeaderboardApi,
  toRankingRequestQuery,
} from "../api/leaderboardApi";
import {
  DEFAULT_RANKING_STATE,
  parseRankingQuery,
  toRouteQuery,
} from "../leaderboardRules";
import { HeroClass, RankingPeriod, RankingSort } from "../types";
import {
  entry,
  ranking,
  THREE_MINUTES_AGO,
} from "./fixtures/leaderboardFixtures";

describe("leaderboard API", () => {
  it("lets the server choose the default and preserves explicit sort keys", () => {
    expect(parseRankingQuery({}).sort).toBe("score");
    expect(toRankingRequestQuery(DEFAULT_RANKING_STATE)).not.toHaveProperty(
      "sort",
    );
    expect(toRouteQuery(DEFAULT_RANKING_STATE)).toEqual({});
    for (const sort of [
      "total-xp",
      "dungeons_completed",
      "games_completed",
      "unknown",
    ]) {
      const query = parseRankingQuery({ sort });
      expect(toRouteQuery(query)).toEqual({ sort });
      expect(toRankingRequestQuery(query).sort).toBe(sort);
    }
  });

  it.each([
    ["dungeons_completed", { sortValue: 0 }],
    [RankingSort.LEVEL, {}],
    [RankingSort.WIN_RATE, { runs: 20, winRate: 0.5 }],
    [RankingSort.LAST_ACTIVITY, { lastActivityAt: THREE_MINUTES_AGO }],
  ])(
    "requests %s and retains the matching public metrics",
    async (sort, metrics) => {
      const row = entry(51, "player-identity", {
        profileRef: "ari-12345678",
        rankDelta: null,
        isNew: true,
      });
      const visual = {
        appearance: { gender: "male", skinTone: 8, hairStyle: "bald", hairColor: null },
        equipment: [{ type: "SWORD", name: "Moonblade", rarity: "Rare", visualKey: "sword" }],
      };
      const { season, consolidatedAt, catalogue } = ranking();
      const periodInfo = {
        kind: RankingPeriod.WEEK,
        startAt: "2026-03-23T00:00:00Z",
        endAt: "2026-03-30T00:00:00Z",
        complete: true,
      };
      const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
        Response.json({
          catalogue,
          season,
          periodInfo: { ...periodInfo, privateEvidence: "private" },
          consolidatedAt,
          totalCount: 92,
          page: 2,
          entries: [{
            ...row,
            ...metrics,
            visual: {
              appearance: { ...visual.appearance, playerId: "private" },
              equipment: visual.equipment.map((item) => ({ ...item, itemInstanceId: "private" })),
            },
          }],
          top: [row],
          podium: [row],
        }),
      );
      const api = createLeaderboardApi(
        createGatewayClient({
          baseUrl: "https://gateway.example.test",
          apiVersion: "v1",
          fetchImpl,
        }),
      );

      const result = await api.getPublicRanking({
        ...DEFAULT_RANKING_STATE,
        heroClass: HeroClass.WARRIOR,
        period: RankingPeriod.WEEK,
        search: " A & B ",
        sort,
        page: 2,
      });

      expect(fetchImpl).toHaveBeenCalledWith(
        `https://gateway.example.test/api/leaderboard/v1/public?class=warrior&period=week&search=A+%26+B&sort=${sort}&page=2&pageSize=50&includeVisuals=true`,
        expect.objectContaining({
          method: "GET",
        }),
      );
      expect(fetchImpl.mock.calls[0]?.[1]?.headers).not.toHaveProperty(
        "Authorization",
      );
      expect(result).toEqual({
        catalogue,
        season,
        periodInfo,
        consolidatedAt,
        totalCount: 92,
        page: 2,
        entries: [
          {
            rank: row.rank,
            rankDelta: row.rankDelta,
            isNew: true,
            heroId: row.heroId,
            heroName: row.heroName,
            heroClass: row.heroClass,
            level: row.level,
            totalXp: row.totalXp,
            score: row.score,
            playerName: row.playerName,
            profileRef: row.profileRef,
            visual,
            ...metrics,
          },
        ],
      });
    },
  );
});

it.each(["getRanking", "getPublicRanking"] as const)(
  "rejects an unconfirmed week from %s",
  async (method) => {
    const api = createLeaderboardApi(
      createGatewayClient({
        baseUrl: "/",
        apiVersion: "v1",
        fetchImpl: async () => Response.json(ranking()),
      }),
    );
    await expect(
      api[method]({ ...DEFAULT_RANKING_STATE, period: RankingPeriod.WEEK }),
    ).rejects.toThrow("Ranking period unavailable");
  },
);

it("keeps English achievement copy for the authenticated hero", async () => {
  const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
    Response.json({
      evidenceId: "private",
      asOf: null,
      items: [{
        label: "Bienvenue",
        labelEn: "Welcome",
        conditionFr: "Terminer une partie.",
        conditionEn: "Finish a run.",
        evidence: "private",
        playerId: "private",
      }],
    }),
  );
  const api = createLeaderboardApi(
    createGatewayClient({
      baseUrl: "/",
      apiVersion: "v1",
      getToken: () => "session",
      fetchImpl,
    }),
  );
  const signal = new AbortController().signal;
  const result = await api.getHeroAchievements("hero/one", signal);
  expect(fetchImpl).toHaveBeenCalledWith(
    "/api/leaderboard/v1/players/me/heroes/hero%2Fone/achievements",
    expect.objectContaining({
      signal: expect.any(AbortSignal),
      cache: "no-store",
      headers: expect.objectContaining({ Authorization: "Bearer session" }),
    }),
  );
  expect(result.items[0]).toMatchObject({ labelEn: "Welcome", conditionEn: "Finish a run." });
  expect(result.items[0]).not.toHaveProperty("label");
  expect(result.items[0]).not.toHaveProperty("conditionFr");
  expect(JSON.stringify(result)).not.toContain("private");
});

it("drops private identifiers from legacy authenticated rankings and preserves the ownership marker", async () => {
  const privateId = "00000000-0000-0000-0000-000000000001";
  const api = createLeaderboardApi(createGatewayClient({
    baseUrl: "/",
    apiVersion: "v1",
    fetchImpl: vi.fn().mockResolvedValue(Response.json(ranking({
      entries: [
        entry(1, privateId, { profileRef: privateId }),
        entry(2, privateId, { profileRef: "ari-12345678" }),
      ],
      me: [entry(3, "me")],
    }))),
  }));
  const result = await api.getRanking(DEFAULT_RANKING_STATE);
  expect(JSON.stringify(result)).not.toContain(privateId);
  expect(result.entries[0]?.profileRef).toBeNull();
  expect(result.entries[1]?.profileRef).toBe("ari-12345678");
  expect(result.me[0]?.playerId).toBe("me");
});

it("requests one explorer category for the signed-in hero with credentials and no cache", async () => {
  const response = { heroId: "hero/one", category: 17, asOf: null, items: [] };
  const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(Response.json(response));
  const api = createLeaderboardApi(createGatewayClient({
    baseUrl: "/",
    apiVersion: "v1",
    getToken: () => "session",
    fetchImpl,
  }));
  const signal = new AbortController().signal;
  expect(await api.getHeroExplorer("hero/one", 17, signal)).toEqual(response);
  expect(fetchImpl).toHaveBeenCalledWith(
    "/api/leaderboard/v1/players/me/heroes/hero%2Fone/statistics/explorer?category=17&locale=en",
    expect.objectContaining({
      signal: expect.any(AbortSignal),
      cache: "no-store",
      headers: expect.objectContaining({ Authorization: "Bearer session" }),
    }),
  );
});

it("keeps the private roster out of caches and rejects an overview for another hero", async () => {
  const fetchImpl = vi.fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json([{ id: "selected" }]))
    .mockResolvedValueOnce(Response.json({ heroId: "other", statistics: [] }));
  const api = createLeaderboardApi(createGatewayClient({
    baseUrl: "/",
    apiVersion: "v1",
    getToken: () => "session",
    fetchImpl,
  }));
  expect(await api.listPlayerHeroes()).toEqual([{ id: "selected" }]);
  expect(fetchImpl).toHaveBeenCalledWith(
    "/api/player/v1/me/heroes",
    expect.objectContaining({ cache: "no-store" }),
  );
  await expect(api.getHeroStatistics("me", "selected")).rejects.toThrow("Unexpected hero");
});

it("reads account achievements without a hero or owner ID and retains only display fields", async () => {
  const item = {
    achievementId: "all_classes_victory",
    scope: "player",
    heroClass: null,
    labelEn: "Master of three classes",
    conditionEn: "Win with all three classes.",
    classProgress: [HeroClass.MAGE],
    statKey: "classes_with_win",
    target: 3,
    version: 1,
    value: 1,
    complete: true,
    grantedAt: null,
    unlockRate: 0.00005,
    retired: false,
  };
  const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(Response.json({
    asOf: null,
    playerId: "internal",
    items: [{
      ...item,
      label: "Maître des trois classes",
      conditionFr: "Gagner avec les trois classes.",
      proof: "private",
      evidenceId: "private",
      heroId: "private",
    }],
  }));
  const api = createLeaderboardApi(createGatewayClient({
    baseUrl: "/",
    apiVersion: "v1",
    getToken: () => "session",
    fetchImpl,
  }));
  const signal = new AbortController().signal;
  expect(await api.getPlayerAchievements(signal)).toEqual({ asOf: null, items: [item] });
  expect(fetchImpl).toHaveBeenCalledWith(
    "/api/leaderboard/v1/players/me/achievements",
    expect.objectContaining({
      signal: expect.any(AbortSignal),
      cache: "no-store",
      headers: expect.objectContaining({ Authorization: "Bearer session" }),
    }),
  );
});

it("rejects swapped scopes and only accepts a legacy publication from the hero URL", async () => {
  const fetchImpl = vi.fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ items: [{ scope: "player" }] }))
    .mockResolvedValueOnce(Response.json({ items: [{ scope: "hero" }] }))
    .mockResolvedValueOnce(Response.json({ items: [{ label: "Legacy" }] }));
  const api = createLeaderboardApi(createGatewayClient({
    baseUrl: "/",
    apiVersion: "v1",
    getToken: () => "session",
    fetchImpl,
  }));
  await expect(api.getHeroAchievements("first")).rejects.toThrow("Unexpected achievement scope");
  await expect(api.getPlayerAchievements()).rejects.toThrow("Unexpected achievement scope");
  await expect(api.getPlayerAchievements()).rejects.toThrow("Unexpected achievement scope");
});

it.each([
  { classProgress: "mage" },
  { classProgress: ["mage", "private"] },
  { heroClass: "unknown" },
])("rejects invalid achievement classes without displaying an invented class", async (item) => {
  const api = createLeaderboardApi(createGatewayClient({
    baseUrl: "/",
    apiVersion: "v1",
    fetchImpl: vi.fn().mockResolvedValue(Response.json({ items: [item] })),
  }));
  await expect(api.getHeroAchievements("first")).rejects.toThrow("Unexpected achievement class");
});
