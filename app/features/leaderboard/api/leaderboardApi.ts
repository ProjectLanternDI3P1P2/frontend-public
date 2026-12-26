/**
 * Leaderboard capability's typed boundary to the API Gateway (ADR-FE-011).
 *
 * The backend owns the hero ranking contract at `/api/leaderboard/v1`.
 */
import type {
  AchievementScope,
  HeroAchievementsResponse,
  HeroExplorerResponse,
  HeroStatisticsResponse,
  LeaderboardApi,
  PlayerHero,
  PlayerProfile,
  ProfileQuery,
  PublicRankingResponse,
  RankingEntry,
  RankingHeroDetail,
  RankingQuery,
  RankingResponse,
} from "../types";
import { publicHeroVisual } from "../heroVisual";
import { publicProfile, publicRun, validProfileRef } from "../profileRules";
import { HERO_CLASS_LABELS } from "../leaderboardRules";
import { RankingPeriod, RankingSort } from "../types";
import { useGateway } from "~/shared/composables/useGateway";
import type { GatewayClient, GatewayRequest } from "~/shared/utils/gateway";
import { GatewayError } from "~/shared/utils/gateway";

const RANKING_HEROES = "leaderboard/heroes";

// During a rolling upgrade the gateway can still return a private account ID.
function safeEntry(entry: RankingEntry): RankingEntry {
  return {
    ...entry,
    ...(entry.visual && { visual: publicHeroVisual(entry.visual) }),
    playerId: entry.playerId === "me" ? "me" : null,
    profileRef: entry.profileRef && validProfileRef(entry.profileRef)
      ? entry.profileRef
      : null,
  };
}

// During a rolling upgrade, an older server may answer every filter with lifetime rows.
function checkPeriod(
  requested: RankingPeriod,
  response: RankingResponse | PublicRankingResponse,
) {
  if ((response.periodInfo?.kind ?? RankingPeriod.ALL_TIME) !== requested)
    throw new Error("Ranking period unavailable");
}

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
  async function getAchievements(
    expected: AchievementScope,
    path: string,
    signal?: AbortSignal,
  ): Promise<HeroAchievementsResponse> {
    const { items, asOf } = await client.get<HeroAchievementsResponse>(path, {
      signal,
      cache: "no-store",
    });
    return {
      asOf,
      items: items.map((item) => {
        // Only the original hero endpoint can return an unscoped definition.
        if ((item.scope ?? "hero") !== expected)
          throw new Error("Unexpected achievement scope");
        if (
          (item.heroClass != null && !Object.hasOwn(HERO_CLASS_LABELS, item.heroClass)) ||
          (item.classProgress != null && (
            !Array.isArray(item.classProgress) ||
            item.classProgress.some((code) => !Object.hasOwn(HERO_CLASS_LABELS, code))
          ))
        ) throw new Error("Unexpected achievement class");
        return {
          achievementId: item.achievementId,
          version: item.version,
          statKey: item.statKey,
          target: item.target,
          value: item.value,
          complete: item.complete,
          grantedAt: item.grantedAt,
          retired: item.retired,
          unlockRate: item.unlockRate,
          scope: expected,
          heroClass: item.heroClass,
          labelEn: item.labelEn,
          conditionEn: item.conditionEn,
          classProgress: item.classProgress,
        };
      }),
    };
  }

  async function getProfile(
    path: string,
    { page, heroId, outcome, party }: ProfileQuery,
    signal?: AbortSignal,
    anonymous = false,
  ) {
    return publicProfile(
      await client.get<PlayerProfile>(path, {
        ...(anonymous ? { token: null } : {}),
        cache: "no-store",
        query: {
          page,
          includeVisuals: true,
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
        if (
          !(error instanceof GatewayError) ||
          error.status !== 404 ||
          query.heroId
        ) {
          throw error;
        }
      }

      await client.post<{ publicHandle: string }>(
        "player/me/profile",
        undefined,
        { signal },
      );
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
      return client.get<PlayerHero[]>("player/me/heroes", { signal, cache: "no-store" });
    },

    getHeroExplorer(heroId, category, signal) {
      return client.get<HeroExplorerResponse>(
        `leaderboard/players/me/heroes/${encodeURIComponent(heroId)}/statistics/explorer`,
        { signal, cache: "no-store", query: { category, locale: "en" } },
      );
    },

    getHeroAchievements(heroId, signal) {
      return getAchievements(
        "hero",
        `leaderboard/players/me/heroes/${encodeURIComponent(heroId)}/achievements`,
        signal,
      );
    },

    getPlayerAchievements(signal) {
      return getAchievements("player", "leaderboard/players/me/achievements", signal);
    },

    async getHeroStatistics(
      playerId: string,
      heroId: string,
      signal?: AbortSignal,
    ): Promise<HeroStatisticsResponse> {
      const response = await client.get<HeroStatisticsResponse>(
        `leaderboard/players/${encodeURIComponent(playerId)}/heroes/${encodeURIComponent(heroId)}/statistics`,
        { signal, cache: "no-store" },
      );
      if (response.heroId !== heroId) throw new Error("Unexpected hero statistics response");
      return response;
    },

    async getRanking(
      query: RankingQuery,
      signal?: AbortSignal,
    ): Promise<RankingResponse> {
      const ranking = await client.get<RankingResponse>(RANKING_HEROES, {
        query: { ...toRankingRequestQuery(query), includeVisuals: true },
        signal,
        cache: "no-store",
      });
      checkPeriod(query.period, ranking);
      return {
        ...ranking,
        entries: ranking.entries.map(safeEntry),
        me: ranking.me.map(safeEntry),
      };
    },

    async getRankingHeroDetail(
      heroId: string,
      signal?: AbortSignal,
    ): Promise<RankingHeroDetail> {
      const detail = await client.get<RankingHeroDetail>(
        `${RANKING_HEROES}/${encodeURIComponent(heroId)}`,
        { signal, cache: "no-store", query: { includeVisuals: true } },
      );
      return {
        ...detail,
        ...(detail.visual && { visual: publicHeroVisual(detail.visual) }),
        playerId: detail.playerId === "me" ? "me" : null,
        lastRuns: detail.lastRuns.map(publicRun),
      };
    },

    async getPublicRanking(
      query: RankingQuery,
      signal?: AbortSignal,
    ): Promise<PublicRankingResponse> {
      const ranking = await client.get<PublicRankingResponse>(
        "leaderboard/public",
        {
          query: { ...toRankingRequestQuery(query), includeVisuals: true },
          signal,
          cache: "no-store",
        },
      );
      checkPeriod(query.period, ranking);
      const {
        catalogue,
        consolidatedAt,
        season,
        totalCount,
        entries,
        periodInfo,
      } = ranking;
      return {
        ...(periodInfo && {
          periodInfo: {
            kind: periodInfo.kind,
            startAt: periodInfo.startAt,
            endAt: periodInfo.endAt,
            complete: periodInfo.complete,
          },
        }),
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
            visual,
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
            ...(visual && { visual: publicHeroVisual(visual) }),
            ...(profileRef && validProfileRef(profileRef) ? { profileRef } : {}),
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
