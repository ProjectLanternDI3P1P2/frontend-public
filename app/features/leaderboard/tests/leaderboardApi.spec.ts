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
          entries: [{ ...row, ...metrics }],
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
        `https://gateway.example.test/api/leaderboard/v1/public?class=warrior&period=week&search=A+%26+B&sort=${sort}&page=2&pageSize=50`,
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

it("limits achievement data to the authenticated hero and strips private fields", async () => {
  const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
    Response.json({
      evidenceId: "private",
      asOf: null,
      items: [{ label: "Welcome", evidence: "private", playerId: "private" }],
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
      signal,
      cache: "no-store",
      headers: expect.objectContaining({ Authorization: "Bearer session" }),
    }),
  );
  expect(result.items[0]?.label).toBe("Welcome");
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
