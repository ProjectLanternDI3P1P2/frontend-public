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
      const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
        Response.json({
          catalogue,
          season,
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
