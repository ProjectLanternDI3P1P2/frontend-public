/**
 * Leaderboard capability's typed boundary to the API Gateway (ADR-FE-011).
 *
 * The backend owns the hero ranking contract at `/api/leaderboard/v1`.
 */
import type {
  HeroStatisticsResponse,
  LeaderboardApi,
  PlayerHero,
  PlayerProfile,
  ProfileQuery,
  PublicRankingResponse,
  RankingHeroDetail,
  RankingQuery,
  RankingResponse,
} from "../types";
import { publicProfile, publicRun } from "../profileRules";
import { RankingSort } from "../types";
import { useGateway } from "~/shared/composables/useGateway";
import type { GatewayClient, GatewayRequest } from "~/shared/utils/gateway";
import { GatewayError } from "~/shared/utils/gateway";

const RANKING_HEROES = "leaderboard/heroes";

/** `class` is left out for "all classes" (`null`), `search` when blank. */
export function toRankingRequestQuery(
  query: RankingQuery,
): NonNullable<GatewayRequest["query"]> {
  const search = query.search.trim();
  return {
    ...(query.heroClass ? { class: query.heroClass } : {}),
    period: query.period,
    ...(search ? { search } : {}),
    ...(query.sort === RankingSort.SCORE ? {} : { sort: query.sort }),
    page: query.page,
    pageSize: query.pageSize,
  };
}

/** Kept framework-free for unit tests; pages go through `useLeaderboardApi()`. */
export function createLeaderboardApi(client: GatewayClient): LeaderboardApi {
  async function getProfile(
    path: string,
    { page, heroId, outcome, party }: ProfileQuery,
    signal?: AbortSignal,
    anonymous = false,
  ) {
    return publicProfile(
      await client.get<PlayerProfile>(path, {
        ...(anonymous ? { token: null } : {}),
        query: {
          page,
          ...(heroId ? { heroId } : {}),
          ...(outcome ? { outcome } : {}),
          ...(party ? { party } : {}),
        },
        signal,
      }),
    );
  }

  return {
    async getOwnProfile(query, signal) {
      const path = "leaderboard/players/me/profile";
      try {
        return await getProfile(path, query, signal);
      } catch (error) {
        if (!(error instanceof GatewayError) || error.status !== 404 || query.heroId) {
          throw error;
        }
      }

      await client.post<{ publicHandle: string }>("player/me/profile", undefined, { signal });
      return getProfile(path, query, signal);
    },
    getPlayerProfile(reference, query, signal) {
      return getProfile(
        `leaderboard/public/players/${encodeURIComponent(reference)}`,
        query,
        signal,
        true,
      );
    },

    listPlayerHeroes(signal?: AbortSignal): Promise<PlayerHero[]> {
      return client.get<PlayerHero[]>("player/me/heroes", { signal });
    },

    getHeroStatistics(
      playerId: string,
      heroId: string,
      signal?: AbortSignal,
    ): Promise<HeroStatisticsResponse> {
      return client.get<HeroStatisticsResponse>(
        `leaderboard/players/${encodeURIComponent(playerId)}/heroes/${encodeURIComponent(heroId)}/statistics`,
        { signal },
      );
    },

    getRanking(
      query: RankingQuery,
      signal?: AbortSignal,
    ): Promise<RankingResponse> {
      return client.get<RankingResponse>(RANKING_HEROES, {
        query: toRankingRequestQuery(query),
        signal,
      });
    },

    async getRankingHeroDetail(
      heroId: string,
      signal?: AbortSignal,
    ): Promise<RankingHeroDetail> {
      const detail = await client.get<RankingHeroDetail>(
        `${RANKING_HEROES}/${encodeURIComponent(heroId)}`,
        { signal },
      );
      return { ...detail, lastRuns: detail.lastRuns.map(publicRun) };
    },

    async getPublicRanking(
      query: RankingQuery,
      signal?: AbortSignal,
    ): Promise<PublicRankingResponse> {
      const { catalogue, consolidatedAt, season, totalCount, entries } =
        await client.get<PublicRankingResponse>("leaderboard/public", {
          query: toRankingRequestQuery(query),
          signal,
        });
      return {
        catalogue,
        consolidatedAt,
        season,
        totalCount,
        page: query.page,
        // Keep only the public table fields in the rendered Nuxt payload.
        entries: entries.map(
          ({
            rank,
            rankDelta,
            isNew,
            heroId,
            heroName,
            heroClass,
            level,
            totalXp,
            score,
            sortValue,
            playerName,
            profileRef,
            runs,
            winRate,
            lastActivityAt,
          }) => ({
            rank,
            rankDelta,
            ...(isNew ? { isNew } : {}),
            heroId,
            heroName,
            heroClass,
            level,
            totalXp,
            score,
            sortValue,
            playerName,
            ...(profileRef ? { profileRef } : {}),
            ...(query.sort === RankingSort.WIN_RATE ? { runs, winRate } : {}),
            ...(query.sort === RankingSort.LAST_ACTIVITY
              ? { lastActivityAt }
              : {}),
          }),
        ),
      };
    },
  };
}

export function useLeaderboardApi(
  options: { authenticated?: boolean } = {},
): LeaderboardApi {
  return createLeaderboardApi(useGateway(options));
}
