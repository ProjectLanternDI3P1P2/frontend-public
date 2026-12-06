import { describe, expect, it, vi } from "vitest";
import { createGatewayClient } from "~/shared/utils/gateway";
import { createLeaderboardApi } from "../api/leaderboardApi";
import { DEFAULT_RANKING_STATE } from "../leaderboardRules";
import { HeroClass, RankingPeriod, RankingSort } from "../types";
import {
  entry,
  ranking,
  THREE_MINUTES_AGO,
} from "./fixtures/leaderboardFixtures";

describe("leaderboard API", () => {
  it.each([
    [RankingSort.LEVEL, {}],
    [RankingSort.WIN_RATE, { runs: 20, winRate: 0.5 }],
    [RankingSort.LAST_ACTIVITY, { lastActivityAt: THREE_MINUTES_AGO }],
  ])(
    "requests %s and retains the matching public metrics",
    async (sort, metrics) => {
      const row = entry(51, "player-identity", { rankDelta: null, isNew: true });
      const { season, consolidatedAt } = ranking();
      const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
        Response.json({
          season,
          consolidatedAt,
          totalCount: 92,
          page: 2,
          entries: [row],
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
            playerName: row.playerName,
            ...metrics,
          },
        ],
      });
    },
  );
});
