import { describe, expect, it, vi } from "vitest";
import { createGatewayClient } from "~/shared/utils/gateway";
import { createLeaderboardApi } from "../api/leaderboardApi";
import { DEFAULT_RANKING_STATE } from "../leaderboardRules";
import { HeroClass, RankingPeriod, RankingSort } from "../types";
import { entry, ranking } from "./fixtures/leaderboardFixtures";

describe("leaderboard API", () => {
  it("requests the filtered and sorted public page and retains only the table fields", async () => {
    const row = entry(11, "player-identity");
    const { season, consolidatedAt } = ranking();
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({
        season,
        consolidatedAt,
        totalCount: 42,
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
      sort: RankingSort.LEVEL,
      page: 2,
    });

    expect(fetchImpl).toHaveBeenCalledWith(
      "https://gateway.example.test/api/leaderboard/v1/public?class=warrior&period=week&search=A+%26+B&sort=level&page=2&pageSize=10",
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
      totalCount: 42,
      page: 2,
      entries: [
        {
          rank: row.rank,
          rankDelta: row.rankDelta,
          heroId: row.heroId,
          heroName: row.heroName,
          heroClass: row.heroClass,
          level: row.level,
          totalXp: row.totalXp,
          playerName: row.playerName,
        },
      ],
    });
  });
});
