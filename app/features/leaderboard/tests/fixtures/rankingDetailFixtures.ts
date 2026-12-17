import { HeroClass, RunOutcome, type RankingHeroDetail } from "../../types";

export function heroDetail(
  overrides: Partial<RankingHeroDetail> = {},
): RankingHeroDetail {
  return {
    heroId: "hero-1",
    heroName: "Brakka",
    heroClass: HeroClass.WARRIOR,
    level: 12,
    ngTier: 2,
    createdAt: "2026-03-04T10:00:00Z",
    xpIntoLevel: 1200,
    xpForNextLevel: 3000,
    lastRuns: [
      {
        outcome: RunOutcome.VICTORY,
        heroId: "hero-1",
        finalFloor: 4,
        xp: 340,
        endedAt: "2026-10-21T11:57:00Z",
      },
      {
        outcome: RunOutcome.DEFEAT,
        heroId: "hero-1",
        finalFloor: 2,
        xp: 80,
        endedAt: "2026-10-20T11:00:00Z",
      },
      {
        outcome: RunOutcome.ABANDONED,
        heroId: "hero-1",
        finalFloor: 1,
        xp: 0,
        endedAt: "2026-10-19T11:00:00Z",
      },
    ],
    bossesDefeated: 9,
    deepestFloor: 4,
    playerId: "player-1",
    ...overrides,
  };
}
