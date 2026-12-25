import { vi, type Mock } from "vitest";
import { RANKING_PAGE_SIZE } from "../../leaderboardRules";
import {
  HeroClass,
  RankingStatus,
  type HeroStatisticsResponse,
  type LeaderboardApi,
  type RankingEntry,
  type RankingResponse,
} from "../../types";

export const ME = "me-id";
export const NOW = new Date("2026-10-21T12:00:00Z");
export const THREE_MINUTES_AGO = "2026-10-21T11:57:00Z";

export function entry(
  rank: number,
  playerId: string | null = `p-${rank}`,
  overrides: Partial<RankingEntry> = {},
): RankingEntry {
  return {
    rank,
    rankDelta: 0,
    heroId: `hero-${rank}`,
    heroName: `Hero ${rank}`,
    heroClass: HeroClass.WARRIOR,
    level: 10,
    totalXp: 10_000 - rank,
    score: 10_500 - rank,
    runs: 20,
    winRate: 0.5,
    lastActivityAt: THREE_MINUTES_AGO,
    playerId,
    playerName: playerId === null ? null : `Player ${rank}`,
    ...overrides,
  };
}

export function ranking(
  overrides: Partial<RankingResponse> = {},
): RankingResponse {
  return {
    catalogue: [
      {
        key: "score",
        label: "Score",
        sortable: true,
        counted: false,
        multiplier: 1,
      },
      {
        key: "total-xp",
        label: "Total XP",
        sortable: true,
        counted: true,
        multiplier: 1,
      },
      {
        key: "level",
        label: "Level",
        sortable: true,
        counted: false,
        multiplier: 1,
      },
      {
        key: "win-rate",
        label: "Win rate",
        sortable: true,
        counted: false,
        multiplier: 1,
      },
      {
        key: "last-activity",
        label: "Last activity",
        sortable: true,
        counted: false,
        multiplier: 1,
      },
      {
        key: "dungeons_completed",
        label: "Dungeons won",
        sortable: true,
        counted: true,
        multiplier: 50,
      },
      {
        key: "games_completed",
        label: "Games completed",
        sortable: false,
        counted: false,
        multiplier: 1,
      },
    ],
    consolidatedAt: THREE_MINUTES_AGO,
    status: RankingStatus.LIVE,
    statusDetail: {
      lagSeconds: null,
      pendingCount: null,
      correctUpTo: null,
      rebuildProgress: null,
      snapshotAt: null,
      frozenAt: null,
      reason: null,
    },
    season: {
      id: "season-3",
      label: "Season 3",
      openedAt: "2026-09-21T12:00:00Z",
      previousSeasonId: "season-2",
    },
    page: 1,
    pageSize: RANKING_PAGE_SIZE,
    totalCount: 142,
    entries: Array.from({ length: RANKING_PAGE_SIZE }, (_, index) =>
      entry(index + 1),
    ),
    me: [],
    ...overrides,
  };
}

export function heroStatistics(
  overrides: Partial<HeroStatisticsResponse> = {},
): HeroStatisticsResponse {
  return {
    heroId: "hero-1",
    consolidatedAt: THREE_MINUTES_AGO,
    isConsolidating: false,
    statistics: [{ key: "games_played", value: 12 }],
    ...overrides,
  };
}

type LeaderboardApiMock = {
  [Method in keyof LeaderboardApi]: Mock<LeaderboardApi[Method]>;
};

export function apiStub(
  overrides: Partial<
    Record<keyof LeaderboardApi, ReturnType<typeof vi.fn>>
  > = {},
): LeaderboardApiMock {
  return {
    getOwnProfile: vi
      .fn<LeaderboardApi["getOwnProfile"]>()
      .mockRejectedValue(new Error("not stubbed")),
    getPlayerProfile: vi
      .fn<LeaderboardApi["getPlayerProfile"]>()
      .mockRejectedValue(new Error("not stubbed")),
    listPlayerHeroes: vi
      .fn<LeaderboardApi["listPlayerHeroes"]>()
      .mockResolvedValue([]),
    getHeroExplorer: vi
      .fn<LeaderboardApi["getHeroExplorer"]>()
      .mockImplementation(async (heroId, category) => ({
        heroId,
        category,
        asOf: null,
        items: [],
      })),
    getHeroAchievements: vi
      .fn<LeaderboardApi["getHeroAchievements"]>()
      .mockResolvedValue({ items: [], asOf: null }),
    getPlayerAchievements: vi
      .fn<LeaderboardApi["getPlayerAchievements"]>()
      .mockResolvedValue({ items: [], asOf: null }),
    getHeroStatistics: vi
      .fn<LeaderboardApi["getHeroStatistics"]>()
      .mockResolvedValue(heroStatistics()),
    getRanking: vi
      .fn<LeaderboardApi["getRanking"]>()
      .mockResolvedValue(ranking()),
    getRankingHeroDetail: vi
      .fn<LeaderboardApi["getRankingHeroDetail"]>()
      .mockRejectedValue(new Error("not stubbed")),
    getPublicRanking: vi
      .fn<LeaderboardApi["getPublicRanking"]>()
      .mockRejectedValue(new Error("not stubbed")),
    // Some overrides simulate malformed API responses to exercise error handling.
    ...(overrides as Partial<LeaderboardApiMock>),
  };
}
